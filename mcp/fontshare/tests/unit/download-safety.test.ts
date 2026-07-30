import { createHash } from "node:crypto";
import {
  access,
  lstat,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  brotliCompressSync,
  deflateSync,
} from "node:zlib";

import {
  afterEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from "vitest";

import {
  DEFAULT_ARCHIVE_LIMITS,
  PlacementError,
  atomicPlaceNoReplace,
  assertAllowedFontshareUrl,
  assertAllowedRedirect,
  checkNoOverwrite,
  consumeAtomicPlacementReceipt,
  detectFontFormat,
  readLimitedBody,
  resolveInsideProject,
  sha256,
  validateArchiveManifest,
  type AllowedFontshareUrl,
  type ArchiveEntry,
} from "../../src/downloads/safety.js";
import { validateRelativeProjectPath } from "../../src/downloads/path-safety.js";
import { FontshareError } from "../../src/errors.js";

const temporaryDirectories: string[] = [];

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), "fontshare-safety-"));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

function expectCode(code: FontshareError["code"]) {
  return expect.objectContaining({ code });
}

function fakeResponse(
  headers: ConstructorParameters<typeof Headers>[0],
  chunks: Uint8Array[],
) {
  const cancel = vi.fn(async () => undefined);
  const releaseLock = vi.fn();
  const remaining = [...chunks];
  const reader = {
    read: vi.fn(async () =>
      remaining.length === 0
        ? { done: true as const, value: undefined }
        : { done: false as const, value: remaining.shift()! },
    ),
    cancel,
    releaseLock,
  };
  return {
    response: {
      headers: new Headers(headers),
      body: { getReader: () => reader, cancel },
    } as unknown as Response,
    cancel,
    releaseLock,
  };
}

function operationSignal(): AbortSignal {
  return new AbortController().signal;
}

function sfnt(signature: number[], byteLength = 12): Uint8Array {
  const tableOffset = 28;
  const structuralLength = Math.max(byteLength, tableOffset + 1);
  const bytes = new Uint8Array(structuralLength);
  bytes.set(signature);
  bytes[4] = 0;
  bytes[5] = 1;
  bytes.set(new TextEncoder().encode("test"), 12);
  const header = new DataView(bytes.buffer);
  header.setUint32(20, tableOffset);
  header.setUint32(24, 1);
  return bytes;
}

function aligned4(value: number): number {
  return Math.ceil(value / 4) * 4;
}

type WoffEntryFixture = Readonly<{
  tag: string;
  data: Uint8Array;
  compress?: boolean;
  payload?: Uint8Array;
  originalLength?: number;
}>;

type WoffFixtureOptions = Readonly<{
  gapBeforeTables?: number;
  metadata?: Uint8Array;
  privateData?: Uint8Array;
  trailing?: Uint8Array;
}>;

function woffContainer(
  entries: readonly WoffEntryFixture[],
  options: WoffFixtureOptions = {},
): Uint8Array {
  const directoryEnd = 44 + entries.length * 20;
  let cursor = aligned4(directoryEnd) + (options.gapBeforeTables ?? 0);
  const tables = entries.map((entry) => {
    const payload =
      entry.payload ??
      (entry.compress === true
        ? deflateSync(entry.data)
        : entry.data);
    const table = {
      ...entry,
      offset: cursor,
      originalLength: entry.originalLength ?? entry.data.byteLength,
      payload,
    };
    cursor = aligned4(cursor + payload.byteLength);
    return table;
  });

  const metadataPayload =
    options.metadata === undefined
      ? undefined
      : deflateSync(options.metadata);
  const metadataOffset =
    metadataPayload === undefined ? 0 : cursor;
  if (metadataPayload !== undefined) {
    cursor += metadataPayload.byteLength;
  }

  const privateOffset =
    options.privateData === undefined ? 0 : aligned4(cursor);
  if (options.privateData !== undefined) {
    cursor = privateOffset + options.privateData.byteLength;
  }
  if (options.trailing !== undefined) {
    cursor += options.trailing.byteLength;
  }

  const bytes = new Uint8Array(cursor);
  bytes.set(new TextEncoder().encode("wOFF"));
  const header = new DataView(bytes.buffer);
  header.setUint32(4, 0x00010000);
  header.setUint32(8, bytes.byteLength);
  header.setUint16(12, entries.length);
  header.setUint32(
    16,
    12 +
      entries.length * 16 +
      tables.reduce(
        (total, table) => total + aligned4(table.originalLength),
        0,
      ),
  );
  header.setUint32(24, metadataOffset);
  header.setUint32(28, metadataPayload?.byteLength ?? 0);
  header.setUint32(32, options.metadata?.byteLength ?? 0);
  header.setUint32(36, privateOffset);
  header.setUint32(40, options.privateData?.byteLength ?? 0);

  for (const [index, table] of tables.entries()) {
    const record = 44 + index * 20;
    bytes.set(new TextEncoder().encode(table.tag), record);
    header.setUint32(record + 4, table.offset);
    header.setUint32(record + 8, table.payload.byteLength);
    header.setUint32(record + 12, table.originalLength);
    bytes.set(table.payload, table.offset);
  }
  if (metadataPayload !== undefined) {
    bytes.set(metadataPayload, metadataOffset);
  }
  if (options.privateData !== undefined) {
    bytes.set(options.privateData, privateOffset);
  }
  if (options.trailing !== undefined) {
    bytes.set(
      options.trailing,
      bytes.byteLength - options.trailing.byteLength,
    );
  }
  return bytes;
}

function webFont(
  signature: string,
  headerBytes: number,
  byteLength = headerBytes,
): Uint8Array {
  if (signature === "wOF2") {
    return woff2Container([
      { tagIndex: 0, transformVersion: 0 },
    ]);
  }
  return woffContainer([
    {
      tag: "test",
      data: new Uint8Array([1]),
    },
  ]);
}

type Woff2EntryFixture = Readonly<{
  tagIndex?: number;
  customTag?: string;
  transformVersion: number;
  originalLength?: number;
  transformedLength?: number;
  data?: Uint8Array;
}>;

type Woff2FixtureOptions = Readonly<{
  flavor?: number;
  fontData?: Uint8Array;
  totalSfntSize?: number;
}>;

function uintBase128(value: number): number[] {
  const encoded = [value & 0x7f];
  let remaining = Math.floor(value / 128);
  while (remaining > 0) {
    encoded.unshift((remaining & 0x7f) | 0x80);
    remaining = Math.floor(remaining / 128);
  }
  return encoded;
}

function woff2Container(
  entries: readonly Woff2EntryFixture[],
  options: Woff2FixtureOptions = {},
): Uint8Array {
  const directory: number[] = [];
  const tableData: number[] = [];
  let totalSfntSize = 12 + entries.length * 16;
  for (const entry of entries) {
    const tagIndex = entry.tagIndex ?? 0x3f;
    directory.push((entry.transformVersion << 6) | tagIndex);
    if (tagIndex === 0x3f) {
      const customTag = entry.customTag ?? "cust";
      directory.push(...new TextEncoder().encode(customTag));
    }
    const originalLength = entry.originalLength ?? 1;
    directory.push(...uintBase128(originalLength));
    totalSfntSize += Math.ceil(originalLength / 4) * 4;
    if (entry.transformedLength !== undefined) {
      directory.push(...uintBase128(entry.transformedLength));
      const transformedData =
        entry.data ??
        (tagIndex === 3 && entry.transformVersion === 1
          ? new Uint8Array([1])
          : new Uint8Array(entry.transformedLength));
      if (transformedData.byteLength !== entry.transformedLength) {
        throw new Error("Transformed fixture data length mismatch");
      }
      tableData.push(...transformedData);
    } else {
      const originalData =
        entry.data ?? new Uint8Array(originalLength);
      if (originalData.byteLength !== originalLength) {
        throw new Error("Original fixture data length mismatch");
      }
      tableData.push(...originalData);
    }
  }

  const decompressed = options.fontData ?? new Uint8Array(tableData);
  const compressed = brotliCompressSync(decompressed);
  const bytes = new Uint8Array(
    48 + directory.length + compressed.byteLength,
  );
  bytes.set(new TextEncoder().encode("wOF2"));
  const header = new DataView(bytes.buffer);
  header.setUint32(4, options.flavor ?? 0x00010000);
  header.setUint32(8, bytes.byteLength);
  header.setUint16(12, entries.length);
  header.setUint32(
    16,
    options.totalSfntSize ?? totalSfntSize,
  );
  header.setUint32(20, compressed.byteLength);
  bytes.set(directory, 48);
  bytes.set(compressed, 48 + directory.length);
  return bytes;
}

function appendWoff2Trailing(
  container: Uint8Array,
  trailing: Uint8Array,
): Uint8Array {
  const bytes = new Uint8Array(
    container.byteLength + trailing.byteLength,
  );
  bytes.set(container);
  bytes.set(trailing, container.byteLength);
  new DataView(bytes.buffer).setUint32(8, bytes.byteLength);
  return bytes;
}

describe("resolveInsideProject", () => {
  it("returns a stable error for malformed runtime path input", async () => {
    await expect(
      resolveInsideProject(
        42 as unknown as string,
        path.join("fonts", "safe.ttf"),
      ),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it("requires an explicit absolute, already-resolved project root", async () => {
    await expect(
      resolveInsideProject("relative/project", "fonts/safe.ttf"),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
    await expect(
      resolveInsideProject("/srv/project/../project", "fonts/safe.ttf"),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
    await expect(
      resolveInsideProject(
        String.raw`C:\workspace\project\..\project`,
        String.raw`fonts\safe.ttf`,
      ),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it("resolves from an existing canonical root and preserves provenance", async () => {
    const project = await temporaryDirectory();
    await expect(
      resolveInsideProject(project, path.join("fonts", "safe.ttf")),
    ).resolves.toEqual({
      absolutePath: path.join(project, "fonts", "safe.ttf"),
      originalPath: path.join("fonts", "safe.ttf"),
      relativePath: path.join("fonts", "safe.ttf"),
    });
  });

  it("rejects a missing project root instead of treating lexical containment as canonical", async () => {
    const parent = await temporaryDirectory();
    const missing = path.join(parent, "missing");
    await expect(
      resolveInsideProject(missing, path.join("fonts", "safe.ttf")),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it("rejects a symlink project root because the caller did not supply its canonical path", async () => {
    const parent = await temporaryDirectory();
    const canonical = path.join(parent, "canonical");
    const linked = path.join(parent, "linked");
    await mkdir(canonical);
    await symlink(canonical, linked, "junction");

    await expect(
      resolveInsideProject(linked, path.join("fonts", "safe.ttf")),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it.each([
    "../project-evil/font.ttf",
    "../../escape.ttf",
    "/absolute/font.ttf",
    String.raw`\rooted\font.ttf`,
    String.raw`C:\other\font.ttf`,
    String.raw`C:drive-relative.ttf`,
    String.raw`\\server\share\font.ttf`,
    String.raw`\\?\C:\project\font.ttf`,
    String.raw`fonts\ambiguous.ttf`,
    "fonts/\0private.ttf",
  ])("rejects escaping or ambiguous POSIX input %j", async (candidate) => {
    await expect(
      resolveInsideProject("/srv/project", candidate),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it.each([
    String.raw`..\project-evil\font.ttf`,
    String.raw`..\..\escape.ttf`,
    String.raw`\absolute\font.ttf`,
    "/posix/absolute.ttf",
    String.raw`D:\other\font.ttf`,
    String.raw`D:drive-relative.ttf`,
    String.raw`\\server\share\font.ttf`,
    String.raw`\\?\C:\project\font.ttf`,
    "fonts/\0private.ttf",
  ])("rejects escaping or mismatched Windows input %j", async (candidate) => {
    await expect(
      resolveInsideProject(String.raw`C:\workspace\project`, candidate),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it("rejects a real symlink or reparse-point escape", async () => {
    const parent = await temporaryDirectory();
    const project = path.join(parent, "project");
    const outside = path.join(parent, "outside");
    await mkdir(project);
    await mkdir(outside);
    await symlink(outside, path.join(project, "linked"), "junction");

    await expect(
      resolveInsideProject(project, path.join("linked", "font.ttf")),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });

  it("does not expose rejected paths through public error details", async () => {
    const secret = "../private/token-font.ttf";
    const project = await temporaryDirectory();
    const error = await resolveInsideProject(project, secret).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(FontshareError);
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      secret,
    );
  });

  it.each([
    String.raw`\\.\PIPE\private`,
    String.raw`\\?\GLOBALROOT\Device\HarddiskVolumeShadowCopy1\secret`,
    String.raw`fonts\safe.ttf:private`,
    String.raw`CON`,
    String.raw`con.ttf`,
    String.raw`fonts\PRN.log`,
    String.raw`fonts\COM1.ttf`,
    String.raw`fonts\LPT9`,
    String.raw`COM¹`,
    String.raw`com².ttf`,
    String.raw`fonts\LPT³.log`,
    String.raw`fonts\com¹ `,
    String.raw`fonts\safe.ttf.`,
    String.raw`fonts\safe.ttf `,
    "fonts/CON.ttf",
    "fonts/safe.ttf.",
  ])("rejects Windows namespaces and aliasing path %j", (candidate) => {
    expect(() =>
      validateRelativeProjectPath(path.win32, candidate),
    ).toThrow(
      expectCode("UNSAFE_PATH"),
    );
  });
});

describe("Fontshare download URL policy", () => {
  it("accepts only the exact official family download route", () => {
    const approved = assertAllowedFontshareUrl(
      "https://api.fontshare.com/v2/fonts/download/satoshi",
    );
    expect(approved).toBe(
      "https://api.fontshare.com/v2/fonts/download/satoshi",
    );
    expect(typeof approved).toBe("string");
    expectTypeOf(approved).toEqualTypeOf<AllowedFontshareUrl>();
    expectTypeOf(approved).toMatchTypeOf<string>();
  });

  it.each([
    "http://api.fontshare.com/v2/fonts/download/satoshi",
    "https://user@api.fontshare.com/v2/fonts/download/satoshi",
    "https://api.fontshare.com:444/v2/fonts/download/satoshi",
    "https://api.fontshare.com:/v2/fonts/download/satoshi",
    "https://api.fontshare.com/v2/fonts/download/satoshi?",
    "https://api.fontshare.com/v2/fonts/download/satoshi#",
    "https://api.fontshare.com/v2/fonts/download/Satoshi",
    "https://api.fontshare.com/v2/fonts/download/kit",
    "https://api.fontshare.com/v2/fonts/download/kit?family=satoshi",
    "https://api.fontshare.com/v2/fonts/download/satoshi/extra",
    "https://api.fontshare.com/v2/fonts/download/../fonts",
    "https://api.fontshare.com/v2/fonts/download/%2e%2e",
    "https://api.fontshare.com/v2/fonts/download/satoshi%2fprivate",
    "https://api.fontshare.com/v2/fonts/download/satoshi%5cprivate",
    "https://api.fontshare.com.evil.test/v2/fonts/download/satoshi",
    "https://fontshare.com/v2/fonts/download/satoshi",
    "https://127.0.0.1/v2/fonts/download/satoshi",
    "https://[::1]/v2/fonts/download/satoshi",
    "https://169.254.169.254/v2/fonts/download/satoshi",
    "https://api.fontshare.com/v2/fonts/download/satoshi\0token",
  ])("rejects noncanonical or nonallowlisted URL %j", (candidate) => {
    expect(() => assertAllowedFontshareUrl(candidate)).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it("default-denies redirects, including same-host and same-route targets", () => {
    const current =
      "https://api.fontshare.com/v2/fonts/download/satoshi";
    for (const location of [
      current,
      "/v2/fonts/download/general-sans",
      "https://cdn.fontshare.com/private/font.zip",
      "https://api.fontshare.com.evil.test/v2/fonts/download/satoshi",
    ]) {
      expect(() => assertAllowedRedirect(current, location)).toThrow(
        expectCode("DOWNLOAD_BLOCKED"),
      );
    }
  });

  it("allows a revalidated redirect only through an explicit caller policy", () => {
    const current =
      "https://api.fontshare.com/v2/fonts/download/satoshi";
    const policy = vi.fn(() => true);

    expect(assertAllowedRedirect(current, current, policy)).toBe(current);
    expect(policy).toHaveBeenCalledOnce();
  });

  it("gives redirect policies immutable canonical string values", () => {
    const current =
      "https://api.fontshare.com/v2/fonts/download/satoshi";
    const policy = vi.fn((source: string, target: string) => {
      expect(typeof source).toBe("string");
      expect(typeof target).toBe("string");
      return true;
    });

    expect(assertAllowedRedirect(current, current, policy)).toBe(current);
  });

  it("turns redirect policy failures into a stable redacted error", () => {
    const current =
      "https://api.fontshare.com/v2/fonts/download/satoshi";
    const error = (() => {
      try {
        assertAllowedRedirect(current, current, () => {
          throw new Error("private redirect credential");
        });
      } catch (caught) {
        return caught;
      }
    })();

    expect(error).toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      "private redirect credential",
    );
  });
});

describe("readLimitedBody", () => {
  it("requires the operation AbortSignal in its public API", () => {
    expectTypeOf(readLimitedBody)
      .parameter(2)
      .toEqualTypeOf<AbortSignal>();
  });

  it("cancels a body when the operation is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const { response, cancel } = fakeResponse({}, []);

    await expect(
      readLimitedBody(response, 4, controller.signal),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("accepts a body and declared content length exactly at the boundary", async () => {
    const { response, cancel, releaseLock } = fakeResponse(
      { "content-length": "4" },
      [new Uint8Array([1, 2]), new Uint8Array([3, 4])],
    );

    await expect(
      readLimitedBody(response, 4, operationSignal()),
    ).resolves.toEqual(
      new Uint8Array([1, 2, 3, 4]),
    );
    expect(cancel).not.toHaveBeenCalled();
    expect(releaseLock).toHaveBeenCalledOnce();
  });

  it("cancels an oversized declared body before reading it", async () => {
    const cancel = vi.fn(async () => undefined);
    const response = {
      headers: new Headers({ "content-length": "5" }),
      body: { cancel },
    } as unknown as Response;

    await expect(
      readLimitedBody(response, 4, operationSignal()),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels and releases a streamed body that crosses the limit", async () => {
    const { response, cancel, releaseLock } = fakeResponse({}, [
      new Uint8Array(4),
      new Uint8Array(1),
    ]);

    await expect(
      readLimitedBody(response, 4, operationSignal()),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(cancel).toHaveBeenCalledOnce();
    expect(releaseLock).toHaveBeenCalledOnce();
  });

  it.each(["-1", "NaN", "4.5"])(
    "rejects an invalid content length %j and cancels",
    async (contentLength) => {
      const cancel = vi.fn(async () => undefined);
      const response = {
        headers: new Headers({ "content-length": contentLength }),
        body: { cancel },
      } as unknown as Response;

      await expect(
        readLimitedBody(response, 4, operationSignal()),
      ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
      expect(cancel).toHaveBeenCalledOnce();
    },
  );

  it("cancels, releases, and redacts a stream read failure", async () => {
    const cancel = vi.fn(async () => undefined);
    const releaseLock = vi.fn();
    const response = {
      headers: new Headers(),
      body: {
        getReader: () => ({
          read: async () => {
            throw new Error("private transport token");
          },
          cancel,
          releaseLock,
        }),
      },
    } as unknown as Response;

    const error = await readLimitedBody(
      response,
      4,
      operationSignal(),
    ).catch((caught: unknown) => caught);

    expect(error).toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      "private transport token",
    );
    expect(cancel).toHaveBeenCalledOnce();
    expect(releaseLock).toHaveBeenCalledOnce();
  });

  it("cancels and redacts a failure to acquire the body reader", async () => {
    const cancel = vi.fn(async () => undefined);
    const response = {
      headers: new Headers(),
      body: {
        getReader: () => {
          throw new Error("private body state");
        },
        cancel,
      },
    } as unknown as Response;

    const error = await readLimitedBody(
      response,
      4,
      operationSignal(),
    ).catch((caught: unknown) => caught);

    expect(error).toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      "private body state",
    );
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("does not await a cancellation promise that never settles", async () => {
    const cancel = vi.fn(() => new Promise<void>(() => undefined));
    const releaseLock = vi.fn();
    const response = {
      headers: new Headers(),
      body: {
        getReader: () => ({
          read: async () => ({
            done: false as const,
            value: new Uint8Array(5),
          }),
          cancel,
          releaseLock,
        }),
      },
    } as unknown as Response;

    await expect(
      readLimitedBody(response, 4, operationSignal()),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(cancel).toHaveBeenCalledOnce();
    expect(releaseLock).toHaveBeenCalledOnce();
  }, 250);

  it("does not let releaseLock failures mask a stable body error", async () => {
    const cancel = vi.fn(async () => undefined);
    const response = {
      headers: new Headers(),
      body: {
        getReader: () => ({
          read: async () => {
            throw new Error("private read failure");
          },
          cancel,
          releaseLock: () => {
            throw new Error("private release failure");
          },
        }),
      },
    } as unknown as Response;

    const error = await readLimitedBody(
      response,
      4,
      operationSignal(),
    ).catch((caught: unknown) => caught);
    expect(error).toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      "private release failure",
    );
  });
});

describe("font binary validation", () => {
  it.each([
    ["ttf", sfnt([0x00, 0x01, 0x00, 0x00])],
    ["ttf", sfnt([0x74, 0x72, 0x75, 0x65])],
    ["otf", sfnt([0x4f, 0x54, 0x54, 0x4f])],
    ["woff", webFont("wOFF", 44)],
    ["woff2", webFont("wOF2", 48)],
  ] as const)("detects a structurally valid %s signature", (format, bytes) => {
    expect(detectFontFormat(bytes)).toBe(format);
  });

  it("accepts a valid binary exactly at the configured size boundary", () => {
    const bytes = sfnt([0x00, 0x01, 0x00, 0x00], 20);
    expect(detectFontFormat(bytes, bytes.byteLength)).toBe("ttf");
  });

  it("rejects a valid-signature binary above the configured size boundary", () => {
    const bytes = sfnt([0x00, 0x01, 0x00, 0x00], 21);
    expect(() => detectFontFormat(bytes, bytes.byteLength - 1)).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it.each([
    new Uint8Array(),
    new TextEncoder().encode("not-a-font"),
    new TextEncoder().encode("OTTO"),
    sfnt([0x00, 0x01, 0x00, 0x00]).slice(0, 12),
    webFont("wOFF", 44).slice(0, 44),
    webFont("wOF2", 48).slice(0, 48),
    webFont("wOFF", 44).map((byte, index) => (index === 11 ? byte + 1 : byte)),
  ])("rejects truncated, forged, or unsupported content", (bytes) => {
    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects SFNT table ranges that overlap", () => {
    const bytes = new Uint8Array(46);
    bytes.set([0x00, 0x01, 0x00, 0x00]);
    const header = new DataView(bytes.buffer);
    header.setUint16(4, 2);
    bytes.set(new TextEncoder().encode("one1"), 12);
    header.setUint32(20, 44);
    header.setUint32(24, 2);
    bytes.set(new TextEncoder().encode("two2"), 28);
    header.setUint32(36, 44);
    header.setUint32(40, 2);

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects WOFF table offsets outside the container", () => {
    const bytes = webFont("wOFF", 44);
    new DataView(bytes.buffer).setUint32(48, 0xfffffff0);
    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("accepts valid compressed and uncompressed WOFF tables", () => {
    const bytes = woffContainer([
      {
        tag: "cmap",
        data: new Uint8Array([1, 2, 3]),
      },
      {
        tag: "name",
        data: new Uint8Array(64),
        compress: true,
      },
    ]);

    expect(detectFontFormat(bytes)).toBe("woff");
  });

  it.each([
    [
      "woff",
      woffContainer([
        {
          tag: "test",
          data: new Uint8Array(64),
          compress: true,
        },
      ]),
    ],
    [
      "woff2",
      woff2Container([
        {
          tagIndex: 0,
          transformVersion: 0,
          originalLength: 64,
        },
      ]),
    ],
  ] as const)(
    "treats the configured byte boundary as a %s container limit",
    (format, bytes) => {
      expect(detectFontFormat(bytes, bytes.byteLength)).toBe(format);
    },
  );

  it("accepts a WOFF with contiguous metadata and private blocks", () => {
    const bytes = woffContainer(
      [
        {
          tag: "test",
          data: new Uint8Array([1]),
        },
      ],
      {
        metadata: new TextEncoder().encode("<metadata/>"),
        privateData: new Uint8Array([4, 5, 6]),
      },
    );

    expect(detectFontFormat(bytes)).toBe("woff");
  });

  it("rejects arbitrary trailing bytes in a WOFF container", () => {
    const bytes = woffContainer(
      [
        {
          tag: "test",
          data: new Uint8Array([1]),
        },
      ],
      { trailing: new Uint8Array([0]) },
    );

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects nonzero WOFF table padding", () => {
    const bytes = webFont("wOFF", 44);
    const header = new DataView(bytes.buffer);
    const tableOffset = header.getUint32(48);
    bytes[tableOffset + 1] = 1;

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects gaps before WOFF font table data", () => {
    const bytes = woffContainer(
      [
        {
          tag: "test",
          data: new Uint8Array([1]),
        },
      ],
      { gapBeforeTables: 4 },
    );

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects an unsorted WOFF table directory", () => {
    const bytes = woffContainer([
      {
        tag: "name",
        data: new Uint8Array([1]),
      },
      {
        tag: "cmap",
        data: new Uint8Array([2]),
      },
    ]);

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects invalid zlib data in a compressed WOFF table", () => {
    const bytes = woffContainer([
      {
        tag: "test",
        data: new Uint8Array(64),
        payload: new Uint8Array([1, 2, 3, 4]),
      },
    ]);

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects a compressed WOFF table with the wrong origLength", () => {
    const bytes = woffContainer([
      {
        tag: "test",
        data: new Uint8Array(64),
        compress: true,
        originalLength: 65,
      },
    ]);

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it.each([0, 0xffffffff])(
    "rejects an invalid WOFF2 compressed payload size %i",
    (compressedSize) => {
      const bytes = webFont("wOF2", 48);
      new DataView(bytes.buffer).setUint32(20, compressedSize);
      expect(() => detectFontFormat(bytes)).toThrow(
        expectCode("UNSUPPORTED_FONT_FORMAT"),
      );
    },
  );

  it("rejects a WOFF2 table duplicated through known and custom tag encodings", () => {
    const bytes = woff2Container([
      { tagIndex: 0, transformVersion: 0 },
      { customTag: "cmap", transformVersion: 0 },
    ]);
    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it.each([
    [
      "missing loca",
      [
        {
          tagIndex: 10,
          transformVersion: 0,
          transformedLength: 1,
        },
      ],
    ],
    [
      "missing glyf",
      [
        {
          tagIndex: 11,
          transformVersion: 0,
          transformedLength: 0,
        },
      ],
    ],
    [
      "loca before glyf",
      [
        { tagIndex: 11, transformVersion: 3 },
        { tagIndex: 10, transformVersion: 3 },
      ],
    ],
    [
      "transformed glyf with null loca",
      [
        {
          tagIndex: 10,
          transformVersion: 0,
          transformedLength: 1,
        },
        { tagIndex: 11, transformVersion: 3 },
      ],
    ],
    [
      "null glyf with transformed loca",
      [
        { tagIndex: 10, transformVersion: 3 },
        {
          tagIndex: 11,
          transformVersion: 0,
          transformedLength: 0,
        },
      ],
    ],
  ] as const)("rejects a WOFF2 glyf/loca pair with %s", (_name, entries) => {
    expect(() => detectFontFormat(woff2Container(entries))).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it.each([
    [
      "glyf and loca",
      [
        { tagIndex: 2, transformVersion: 0 },
        { tagIndex: 4, transformVersion: 0 },
        {
          tagIndex: 3,
          transformVersion: 1,
          transformedLength: 1,
        },
      ],
    ],
    [
      "hhea",
      [
        { tagIndex: 10, transformVersion: 3 },
        { tagIndex: 11, transformVersion: 3 },
        { tagIndex: 4, transformVersion: 0 },
        {
          tagIndex: 3,
          transformVersion: 1,
          transformedLength: 1,
        },
      ],
    ],
    [
      "maxp",
      [
        { tagIndex: 10, transformVersion: 3 },
        { tagIndex: 11, transformVersion: 3 },
        { tagIndex: 2, transformVersion: 0 },
        {
          tagIndex: 3,
          transformVersion: 1,
          transformedLength: 1,
        },
      ],
    ],
  ] as const)(
    "rejects transformed WOFF2 hmtx without %s prerequisites",
    (_name, entries) => {
      expect(() => detectFontFormat(woff2Container(entries))).toThrow(
        expectCode("UNSUPPORTED_FONT_FORMAT"),
      );
    },
  );

  it.each([0, 4])(
    "rejects transformed WOFF2 hmtx flags 0x%s",
    (flags) => {
      const bytes = woff2Container([
        { tagIndex: 10, transformVersion: 3 },
        { tagIndex: 11, transformVersion: 3 },
        { tagIndex: 2, transformVersion: 0 },
        { tagIndex: 4, transformVersion: 0 },
        {
          tagIndex: 3,
          transformVersion: 1,
          transformedLength: 1,
          data: new Uint8Array([flags]),
        },
      ]);
      expect(() => detectFontFormat(bytes)).toThrow(
        expectCode("UNSUPPORTED_FONT_FORMAT"),
      );
    },
  );

  it("rejects invalid Brotli in the WOFF2 font-data block", () => {
    const bytes = woff2Container([
      { tagIndex: 0, transformVersion: 0 },
    ]);
    const header = new DataView(bytes.buffer);
    const compressedSize = header.getUint32(20);
    bytes.fill(0xff, bytes.byteLength - compressedSize);

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects a WOFF2 font-data block with the wrong decompressed length", () => {
    const bytes = woff2Container(
      [{ tagIndex: 0, transformVersion: 0 }],
      { fontData: new Uint8Array([1, 2]) },
    );

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("rejects unsupported WOFF2 font collections", () => {
    const bytes = woff2Container(
      [{ tagIndex: 0, transformVersion: 0 }],
      { flavor: 0x74746366 },
    );

    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

  it("treats bounded WOFF2 totalSfntSize as reference data", () => {
    const bytes = woff2Container(
      [{ tagIndex: 0, transformVersion: 0 }],
      { totalSfntSize: 36 },
    );

    expect(detectFontFormat(bytes)).toBe("woff2");
  });

  it("accepts exact zero padding through the aligned WOFF2 compressed end", () => {
    const base = woff2Container([
      { tagIndex: 0, transformVersion: 0 },
    ]);
    const paddingLength = aligned4(base.byteLength) - base.byteLength;
    expect(paddingLength).toBeGreaterThan(0);

    expect(
      detectFontFormat(
        appendWoff2Trailing(base, new Uint8Array(paddingLength)),
      ),
    ).toBe("woff2");
  });

  it.each([
    {
      label: "nonzero alignment padding",
      trailing: (paddingLength: number) => {
        const trailing = new Uint8Array(paddingLength);
        trailing[trailing.byteLength - 1] = 1;
        return trailing;
      },
    },
    {
      label: "excess zero trailing data",
      trailing: (paddingLength: number) =>
        new Uint8Array(paddingLength + 1),
    },
  ])("rejects WOFF2 $label", ({ trailing }) => {
    const base = woff2Container([
      { tagIndex: 0, transformVersion: 0 },
    ]);
    const paddingLength = aligned4(base.byteLength) - base.byteLength;
    expect(paddingLength).toBeGreaterThan(0);

    expect(() =>
      detectFontFormat(
        appendWoff2Trailing(base, trailing(paddingLength)),
      ),
    ).toThrow(expectCode("UNSUPPORTED_FONT_FORMAT"));
  });

  it("accepts an individually encoded WOFF2 pair with an intervening table", () => {
    const bytes = woff2Container([
      {
        tagIndex: 10,
        transformVersion: 0,
        transformedLength: 1,
      },
      { tagIndex: 0, transformVersion: 0 },
      {
        tagIndex: 11,
        transformVersion: 0,
        transformedLength: 0,
      },
    ]);

    expect(detectFontFormat(bytes)).toBe("woff2");
  });

  it.each([
    [10, 1],
    [10, 2],
    [11, 1],
    [11, 2],
    [3, 2],
    [3, 3],
  ] as const)(
    "rejects reserved WOFF2 transform for tag index %i at version %i",
    (tagIndex, transformVersion) => {
      const bytes = woff2Container([
        {
          tagIndex,
          transformVersion,
          ...(tagIndex === 3 ? { transformedLength: 1 } : {}),
        },
      ]);
      expect(() => detectFontFormat(bytes)).toThrow(
        expectCode("UNSUPPORTED_FONT_FORMAT"),
      );
    },
  );

  it.each([
    [
      "transformed glyf/loca pair",
      [
        {
          tagIndex: 10,
          transformVersion: 0,
          transformedLength: 1,
        },
        {
          tagIndex: 11,
          transformVersion: 0,
          transformedLength: 0,
        },
      ],
    ],
    [
      "null-transform glyf/loca pair",
      [
        { tagIndex: 10, transformVersion: 3 },
        { tagIndex: 11, transformVersion: 3 },
      ],
    ],
    [
      "transformed hmtx table",
      [
        { tagIndex: 10, transformVersion: 3 },
        { tagIndex: 11, transformVersion: 3 },
        { tagIndex: 2, transformVersion: 0 },
        { tagIndex: 4, transformVersion: 0 },
        {
          tagIndex: 3,
          transformVersion: 1,
          transformedLength: 1,
        },
      ],
    ],
  ] as const)("accepts a valid WOFF2 %s", (_name, entries) => {
    expect(detectFontFormat(woff2Container(entries))).toBe("woff2");
  });

  it.each([
    ["wOFF", 44, 32],
    ["wOF2", 48, 36],
  ] as const)(
    "rejects inconsistent %s metadata header fields",
    (signature, headerBytes, metadataOriginalLengthOffset) => {
      const bytes = webFont(signature, headerBytes);
      new DataView(bytes.buffer).setUint32(
        metadataOriginalLengthOffset,
        1,
      );
      expect(() => detectFontFormat(bytes)).toThrow(
        expectCode("UNSUPPORTED_FONT_FORMAT"),
      );
    },
  );

  it("computes deterministic lowercase SHA-256", () => {
    expect(sha256(new TextEncoder().encode("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("archive manifest validation", () => {
  const file = (
    name: string,
    compressedSize = 10,
    uncompressedSize = 100,
  ): ArchiveEntry => ({
    name,
    kind: "file",
    compressedSize,
    uncompressedSize,
  });

  it("accepts entries exactly at every configured boundary", () => {
    const limits = {
      maxEntries: 1,
      maxEntryBytes: 100,
      maxTotalBytes: 100,
      maxCompressionRatio: 10,
    };
    expect(validateArchiveManifest([file("fonts/Safe.ttf")], limits)).toEqual([
      {
        ...file("fonts/Safe.ttf"),
        normalizedName: "fonts/Safe.ttf",
      },
    ]);
  });

  it.each([
    "/absolute.ttf",
    String.raw`\absolute.ttf`,
    String.raw`C:\fonts\unsafe.ttf`,
    String.raw`C:unsafe.ttf`,
    String.raw`\\server\share\unsafe.ttf`,
    "../unsafe.ttf",
    "fonts/../../unsafe.ttf",
    String.raw`fonts\..\unsafe.ttf`,
    "fonts/\0unsafe.ttf",
    "fonts//unsafe.ttf",
    "fonts/./unsafe.ttf",
    "fonts/unsafe.ttf:stream",
    "fonts/CON.ttf",
    "fonts/COM¹.ttf",
    "fonts/com².log",
    "fonts/LPT³",
    "fonts/lpt¹ ",
  ])("rejects an unsafe archive name %j", (name) => {
    expect(() => validateArchiveManifest([file(name)])).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it.each(["symlink", "hardlink", "device"] as const)(
    "rejects %s archive entries",
    (kind) => {
      expect(() =>
        validateArchiveManifest([{ ...file("unsafe"), kind }]),
      ).toThrow(expectCode("DOWNLOAD_BLOCKED"));
    },
  );

  it("rejects duplicate normalized or case-folded output names", () => {
    expect(() =>
      validateArchiveManifest([
        file("fonts/Safe.ttf"),
        file("FONTS/safe.TTF"),
      ]),
    ).toThrow(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("rejects Unicode-normalized output collisions", () => {
    expect(() =>
      validateArchiveManifest([
        file("fonts/Caf\u00e9.ttf"),
        file("fonts/Cafe\u0301.ttf"),
      ]),
    ).toThrow(expectCode("DOWNLOAD_BLOCKED"));
  });

  it.each([
    [file("fonts"), file("fonts/Safe.ttf")],
    [file("fonts/Safe.ttf"), file("fonts")],
  ])(
    "rejects a regular file that collides with an archive path ancestor",
    (first, second) => {
      expect(() => validateArchiveManifest([first, second])).toThrow(
        expectCode("DOWNLOAD_BLOCKED"),
      );
    },
  );

  it.each([
    "fonts/Safe.ttf.",
    "fonts/Safe.ttf ",
    "fonts/CON ",
  ])("rejects a Windows-ambiguous archive name %j", (name) => {
    expect(() => validateArchiveManifest([file(name)])).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it("returns a stable error for a malformed archive entry name", () => {
    const malformed = {
      ...file("Safe.ttf"),
      name: 42,
    } as unknown as ArchiveEntry;
    expect(() => validateArchiveManifest([malformed])).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it("returns a stable error for a malformed archive entry object", () => {
    const malformed = null as unknown as ArchiveEntry;
    expect(() => validateArchiveManifest([malformed])).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it("accepts an empty regular file and a well-formed directory entry", () => {
    const validated = validateArchiveManifest([
      file("fonts/", 0, 0),
      file("fonts/Empty.ttf", 0, 0),
    ].map((entry, index) =>
      index === 0 ? { ...entry, kind: "directory" as const } : entry,
    ));
    expect(validated).toHaveLength(2);
    expect(Object.isFrozen(validated)).toBe(true);
    expect(validated.every((entry) => Object.isFrozen(entry))).toBe(true);
  });

  it.each([
    [
      [file("one.ttf"), file("two.ttf")],
      { ...DEFAULT_ARCHIVE_LIMITS, maxEntries: 1 },
    ],
    [
      [file("one.ttf", 1, 101)],
      { ...DEFAULT_ARCHIVE_LIMITS, maxEntryBytes: 100 },
    ],
    [
      [file("one.ttf", 10, 60), file("two.ttf", 10, 60)],
      { ...DEFAULT_ARCHIVE_LIMITS, maxTotalBytes: 100 },
    ],
    [
      [file("one.ttf", 9, 100)],
      { ...DEFAULT_ARCHIVE_LIMITS, maxCompressionRatio: 10 },
    ],
    [
      [file("one.ttf", 0, 1)],
      DEFAULT_ARCHIVE_LIMITS,
    ],
  ] as const)("rejects archive bomb limit violations", (entries, limits) => {
    expect(() =>
      validateArchiveManifest(entries as readonly ArchiveEntry[], limits),
    ).toThrow(expectCode("DOWNLOAD_BLOCKED"));
  });
});

describe("no-overwrite checks", () => {
  it("reports an absent destination without creating it", async () => {
    const directory = await temporaryDirectory();
    const destination = path.join(directory, "font.ttf");

    await expect(checkNoOverwrite(destination, sha256(new Uint8Array()))).resolves
      .toBe("absent");
  });

  it("reports an identical existing regular file as already present", async () => {
    const directory = await temporaryDirectory();
    const destination = path.join(directory, "font.ttf");
    const bytes = new TextEncoder().encode("same");
    await writeFile(destination, bytes);

    await expect(checkNoOverwrite(destination, sha256(bytes))).resolves.toBe(
      "already-present",
    );
  });

  it("rejects a differing existing file without exposing its path", async () => {
    const directory = await temporaryDirectory();
    const destination = path.join(directory, "private-token.ttf");
    await writeFile(destination, "existing");
    const expectedHash = createHash("sha256").update("new").digest("hex");

    const error = await checkNoOverwrite(destination, expectedHash).catch(
      (caught: unknown) => caught,
    );

    expect(error).toEqual(expectCode("FILE_EXISTS"));
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      destination,
    );
  });

  it("never follows a symlink or reparse point at the destination", async () => {
    const directory = await temporaryDirectory();
    const outside = path.join(directory, "outside");
    const destination = path.join(directory, "linked");
    await mkdir(outside);
    await symlink(outside, destination, "junction");

    await expect(
      checkNoOverwrite(destination, sha256(new Uint8Array())),
    ).rejects.toEqual(expectCode("FILE_EXISTS"));
  });

  it("rejects an existing directory as a conflicting destination", async () => {
    const directory = await temporaryDirectory();
    const destination = path.join(directory, "font.ttf");
    await mkdir(destination);

    await expect(
      checkNoOverwrite(destination, sha256(new Uint8Array())),
    ).rejects.toEqual(expectCode("FILE_EXISTS"));
  });

  it("bounds the bytes hashed during its informational inspection", async () => {
    const directory = await temporaryDirectory();
    const destination = path.join(directory, "font.ttf");
    const bytes = new TextEncoder().encode("too-large");
    await writeFile(destination, bytes);

    await expect(
      checkNoOverwrite(destination, sha256(bytes), bytes.byteLength - 1),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });
});

describe("atomicPlaceNoReplace", () => {
  it("rejects an already-aborted placement before publishing anything", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const bytes = new TextEncoder().encode("font");
    const controller = new AbortController();
    await mkdir(parent);
    await writeFile(stagedPath, bytes);
    controller.abort("deadline");

    await expect(
      atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(bytes),
        signal: controller.signal,
      }),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    await expect(access(destinationPath)).rejects.toMatchObject({
      code: "ENOENT",
    });
    await expect(access(stagedPath)).resolves.toBeUndefined();
  });

  it.runIf(process.platform === "win32")(
    "rejects a Windows case alias without unlinking the staged destination",
    async () => {
      const project = await temporaryDirectory();
      const parent = path.join(project, "fonts");
      const stagedPath = path.join(parent, "Case.stage");
      const destinationPath = path.join(parent, "case.STAGE");
      const bytes = new TextEncoder().encode("font");
      await mkdir(parent);
      await writeFile(stagedPath, bytes);

      await expect(
        atomicPlaceNoReplace({
          projectRoot: project,
          stagedPath,
          destinationPath,
          expectedHash: sha256(bytes),
          signal: new AbortController().signal,
        }),
      ).rejects.toEqual(expectCode("UNSAFE_PATH"));
      await expect(access(stagedPath)).resolves.toBeUndefined();
    },
  );

  it.runIf(process.platform === "win32")(
    "compares a Windows destination parent case-insensitively",
    async () => {
      const project = await temporaryDirectory();
      const parent = path.join(project, "Fonts");
      const stagedPath = path.join(parent.toUpperCase(), ".safe.stage");
      const destinationPath = path.join(parent, "safe.ttf");
      const bytes = new TextEncoder().encode("font");
      await mkdir(parent);
      await writeFile(stagedPath, bytes);

      await expect(
        atomicPlaceNoReplace({
          projectRoot: project,
          stagedPath,
          destinationPath,
          expectedHash: sha256(bytes),
          signal: new AbortController().signal,
        }),
      ).resolves.toEqual({
        outcome: "placed",
        receipt: expect.any(Object),
      });
      await expect(readFile(destinationPath)).resolves.toEqual(
        Buffer.from(bytes),
      );
    },
  );

  it("atomically places a validated staged file without overwriting", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const bytes = new TextEncoder().encode("font bytes");
    await mkdir(parent);
    await writeFile(stagedPath, bytes);

    await expect(
      atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(bytes),
        signal: new AbortController().signal,
      }),
    ).resolves.toEqual({
      outcome: "placed",
      receipt: expect.any(Object),
    });
    await expect(readFile(destinationPath)).resolves.toEqual(Buffer.from(bytes));
    await expect(access(stagedPath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("consumes an authentic placement receipt exactly once for its matching attempt", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const bytes = new TextEncoder().encode("font bytes");
    await mkdir(parent);
    await writeFile(stagedPath, bytes);
    const stageIdentity = await lstat(stagedPath);
    const result = await atomicPlaceNoReplace({
      projectRoot: project,
      stagedPath,
      destinationPath,
      expectedHash: sha256(bytes),
      signal: new AbortController().signal,
    });
    expect(result.outcome).toBe("placed");
    if (result.outcome !== "placed") {
      throw new Error("Expected an authentic placement receipt");
    }
    const context = {
      projectRoot: project,
      destinationPath,
      expectedHash: sha256(bytes),
      stageIdentity,
      preStateIdentity: undefined,
    };

    await expect(
      consumeAtomicPlacementReceipt(result.receipt, context),
    ).resolves.toEqual(expect.objectContaining({ size: bytes.byteLength }));
    await expect(
      consumeAtomicPlacementReceipt(result.receipt, context),
    ).resolves.toBeUndefined();
  });

  it("rejects a receipt for the wrong destination without consuming the matching capability", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const wrongDestinationPath = path.join(parent, "other.ttf");
    const bytes = new TextEncoder().encode("font bytes");
    await mkdir(parent);
    await writeFile(stagedPath, bytes);
    const stageIdentity = await lstat(stagedPath);
    const result = await atomicPlaceNoReplace({
      projectRoot: project,
      stagedPath,
      destinationPath,
      expectedHash: sha256(bytes),
      signal: new AbortController().signal,
    });
    if (result.outcome !== "placed") {
      throw new Error("Expected an authentic placement receipt");
    }

    await expect(
      consumeAtomicPlacementReceipt(result.receipt, {
        projectRoot: project,
        destinationPath: wrongDestinationPath,
        expectedHash: sha256(bytes),
        stageIdentity,
        preStateIdentity: undefined,
      }),
    ).resolves.toBeUndefined();
    await expect(
      consumeAtomicPlacementReceipt(result.receipt, {
        projectRoot: project,
        destinationPath,
        expectedHash: sha256(bytes),
        stageIdentity,
        preStateIdentity: undefined,
      }),
    ).resolves.toEqual(expect.objectContaining({ size: bytes.byteLength }));
  });

  it("carries an authentic receipt when validation fails after publication", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const bytes = new TextEncoder().encode("font bytes");
    const signal = new AbortController().signal;
    let abortedReads = 0;
    Object.defineProperty(signal, "aborted", {
      configurable: true,
      get: () => {
        abortedReads += 1;
        return abortedReads >= 3;
      },
    });
    await mkdir(parent);
    await writeFile(stagedPath, bytes);
    const stageIdentity = await lstat(stagedPath);

    let failure: unknown;
    try {
      await atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(bytes),
        signal,
      });
    } catch (error) {
      failure = error;
    }
    expect(failure).toBeInstanceOf(PlacementError);
    if (!(failure instanceof PlacementError)) {
      throw new Error("Expected a typed placement failure");
    }
    await expect(access(destinationPath)).resolves.toBeUndefined();
    await expect(
      consumeAtomicPlacementReceipt(failure.receipt, {
        projectRoot: project,
        destinationPath,
        expectedHash: sha256(bytes),
        stageIdentity,
        preStateIdentity: undefined,
      }),
    ).resolves.toEqual(expect.objectContaining({ size: bytes.byteLength }));
  });

  it("is idempotent for an identical existing destination and consumes the stage", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const bytes = new TextEncoder().encode("same");
    await mkdir(parent);
    await writeFile(stagedPath, bytes);
    await writeFile(destinationPath, bytes);

    await expect(
      atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(bytes),
        signal: new AbortController().signal,
      }),
    ).resolves.toEqual({ outcome: "already-present" });
    await expect(access(stagedPath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("never overwrites a different destination and safely consumes the stage", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(parent, ".safe.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const staged = new TextEncoder().encode("new");
    await mkdir(parent);
    await writeFile(stagedPath, staged);
    await writeFile(destinationPath, "existing");

    await expect(
      atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(staged),
        signal: new AbortController().signal,
      }),
    ).rejects.toEqual(expectCode("FILE_EXISTS"));
    await expect(readFile(destinationPath, "utf8")).resolves.toBe("existing");
    await expect(access(stagedPath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects a stage outside the destination parent without deleting it", async () => {
    const project = await temporaryDirectory();
    const parent = path.join(project, "fonts");
    const stagedPath = path.join(project, ".outside.stage");
    const destinationPath = path.join(parent, "safe.ttf");
    const bytes = new TextEncoder().encode("font");
    await mkdir(parent);
    await writeFile(stagedPath, bytes);

    await expect(
      atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(bytes),
        signal: new AbortController().signal,
      }),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
    await expect(access(stagedPath)).resolves.toBeUndefined();
  });

  it("rejects a symlinked destination parent without touching its staged file", async () => {
    const project = await temporaryDirectory();
    const outside = await temporaryDirectory();
    const linkedParent = path.join(project, "fonts");
    const stagedPath = path.join(linkedParent, ".safe.stage");
    const outsideStage = path.join(outside, ".safe.stage");
    const destinationPath = path.join(linkedParent, "safe.ttf");
    const bytes = new TextEncoder().encode("font");
    await writeFile(outsideStage, bytes);
    await symlink(outside, linkedParent, "junction");

    await expect(
      atomicPlaceNoReplace({
        projectRoot: project,
        stagedPath,
        destinationPath,
        expectedHash: sha256(bytes),
        signal: new AbortController().signal,
      }),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
    await expect(access(outsideStage)).resolves.toBeUndefined();
  });
});
