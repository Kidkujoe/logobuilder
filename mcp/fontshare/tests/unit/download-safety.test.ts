import { createHash } from "node:crypto";
import {
  access,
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
  afterEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from "vitest";

import {
  DEFAULT_ARCHIVE_LIMITS,
  atomicPlaceNoReplace,
  assertAllowedFontshareUrl,
  assertAllowedRedirect,
  checkNoOverwrite,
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
      body: { getReader: () => reader },
    } as unknown as Response,
    cancel,
    releaseLock,
  };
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

function webFont(
  signature: string,
  headerBytes: number,
  byteLength = headerBytes,
): Uint8Array {
  if (signature === "wOF2") {
    const structuralLength = Math.max(byteLength, 51);
    const bytes = new Uint8Array(structuralLength);
    bytes.set(new TextEncoder().encode(signature));
    const header = new DataView(bytes.buffer);
    header.setUint32(8, structuralLength);
    header.setUint16(12, 1);
    header.setUint32(16, 32);
    header.setUint32(20, 1);
    bytes[48] = 0;
    bytes[49] = 1;
    bytes[50] = 1;
    return bytes;
  }
  const tableOffset = 64;
  const structuralLength = Math.max(byteLength, tableOffset + 1);
  const bytes = new Uint8Array(structuralLength);
  bytes.set(new TextEncoder().encode(signature));
  const header = new DataView(bytes.buffer);
  header.setUint32(8, structuralLength);
  header.setUint16(12, 1);
  header.setUint32(16, 32);
  bytes.set(new TextEncoder().encode("test"), 44);
  header.setUint32(48, tableOffset);
  header.setUint32(52, 1);
  header.setUint32(56, 1);
  return bytes;
}

type Woff2EntryFixture = Readonly<{
  tagIndex?: number;
  customTag?: string;
  transformVersion: number;
  originalLength?: number;
  transformedLength?: number;
}>;

function woff2Container(entries: readonly Woff2EntryFixture[]): Uint8Array {
  const directory: number[] = [];
  let totalSfntSize = 12 + entries.length * 16;
  for (const entry of entries) {
    const tagIndex = entry.tagIndex ?? 0x3f;
    directory.push((entry.transformVersion << 6) | tagIndex);
    if (tagIndex === 0x3f) {
      const customTag = entry.customTag ?? "cust";
      directory.push(...new TextEncoder().encode(customTag));
    }
    const originalLength = entry.originalLength ?? 1;
    directory.push(originalLength);
    totalSfntSize += Math.ceil(originalLength / 4) * 4;
    if (entry.transformedLength !== undefined) {
      directory.push(entry.transformedLength);
    }
  }

  const bytes = new Uint8Array(48 + directory.length + 1);
  bytes.set(new TextEncoder().encode("wOF2"));
  const header = new DataView(bytes.buffer);
  header.setUint32(8, bytes.byteLength);
  header.setUint16(12, entries.length);
  header.setUint32(16, totalSfntSize);
  header.setUint32(20, 1);
  bytes.set(directory, 48);
  bytes[bytes.byteLength - 1] = 1;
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
  it("accepts a body and declared content length exactly at the boundary", async () => {
    const { response, cancel, releaseLock } = fakeResponse(
      { "content-length": "4" },
      [new Uint8Array([1, 2]), new Uint8Array([3, 4])],
    );

    await expect(readLimitedBody(response, 4)).resolves.toEqual(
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

    await expect(readLimitedBody(response, 4)).rejects.toEqual(
      expectCode("DOWNLOAD_BLOCKED"),
    );
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels and releases a streamed body that crosses the limit", async () => {
    const { response, cancel, releaseLock } = fakeResponse({}, [
      new Uint8Array(4),
      new Uint8Array(1),
    ]);

    await expect(readLimitedBody(response, 4)).rejects.toEqual(
      expectCode("DOWNLOAD_BLOCKED"),
    );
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

      await expect(readLimitedBody(response, 4)).rejects.toEqual(
        expectCode("DOWNLOAD_BLOCKED"),
      );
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

    const error = await readLimitedBody(response, 4).catch(
      (caught: unknown) => caught,
    );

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

    const error = await readLimitedBody(response, 4).catch(
      (caught: unknown) => caught,
    );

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

    await expect(readLimitedBody(response, 4)).rejects.toEqual(
      expectCode("DOWNLOAD_BLOCKED"),
    );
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

    const error = await readLimitedBody(response, 4).catch(
      (caught: unknown) => caught,
    );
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
        }),
      ).resolves.toBe("placed");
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
      }),
    ).resolves.toBe("placed");
    await expect(readFile(destinationPath)).resolves.toEqual(Buffer.from(bytes));
    await expect(access(stagedPath)).rejects.toMatchObject({ code: "ENOENT" });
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
      }),
    ).resolves.toBe("already-present");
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
      }),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
    await expect(access(outsideStage)).resolves.toBeUndefined();
  });
});
