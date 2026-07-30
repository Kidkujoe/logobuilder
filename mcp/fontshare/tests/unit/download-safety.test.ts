import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_ARCHIVE_LIMITS,
  assertAllowedFontshareUrl,
  assertAllowedRedirect,
  checkNoOverwrite,
  detectFontFormat,
  readLimitedBody,
  resolveInsideProject,
  sha256,
  validateArchiveManifest,
  type ArchiveEntry,
} from "../../src/downloads/safety.js";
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
  const bytes = new Uint8Array(byteLength);
  bytes.set(signature);
  bytes[4] = 0;
  bytes[5] = 1;
  return bytes;
}

function webFont(
  signature: string,
  headerBytes: number,
  byteLength = headerBytes,
): Uint8Array {
  const bytes = new Uint8Array(byteLength);
  bytes.set(new TextEncoder().encode(signature));
  new DataView(bytes.buffer).setUint32(8, byteLength);
  new DataView(bytes.buffer).setUint16(12, 1);
  new DataView(bytes.buffer).setUint32(16, 12);
  return bytes;
}

describe("resolveInsideProject", () => {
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

  it("resolves POSIX paths and preserves the caller-visible provenance", async () => {
    await expect(
      resolveInsideProject("/srv/project", "fonts/safe.ttf"),
    ).resolves.toEqual({
      absolutePath: "/srv/project/fonts/safe.ttf",
      originalPath: "fonts/safe.ttf",
      relativePath: "fonts/safe.ttf",
    });
  });

  it("resolves Windows paths even when tested on another host", async () => {
    await expect(
      resolveInsideProject(
        String.raw`C:\workspace\project`,
        String.raw`fonts\safe.ttf`,
      ),
    ).resolves.toEqual({
      absolutePath: String.raw`C:\workspace\project\fonts\safe.ttf`,
      originalPath: String.raw`fonts\safe.ttf`,
      relativePath: String.raw`fonts\safe.ttf`,
    });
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
    const error = await resolveInsideProject("/srv/project", secret).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(FontshareError);
    expect(JSON.stringify((error as FontshareError).toJSON())).not.toContain(
      secret,
    );
  });
});

describe("Fontshare download URL policy", () => {
  it("accepts only the exact official family download route", () => {
    expect(
      assertAllowedFontshareUrl(
        "https://api.fontshare.com/v2/fonts/download/satoshi",
      ).href,
    ).toBe("https://api.fontshare.com/v2/fonts/download/satoshi");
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

    expect(assertAllowedRedirect(current, current, policy).href).toBe(current);
    expect(policy).toHaveBeenCalledOnce();
  });

  it("revalidates a redirect target after the caller policy inspects it", () => {
    const current =
      "https://api.fontshare.com/v2/fonts/download/satoshi";
    const policy = vi.fn((_source: Readonly<URL>, target: Readonly<URL>) => {
      (target as URL).hostname = "private.example";
      return true;
    });

    expect(() => assertAllowedRedirect(current, current, policy)).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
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
    expect(detectFontFormat(bytes, 20)).toBe("ttf");
  });

  it("rejects a valid-signature binary above the configured size boundary", () => {
    const bytes = sfnt([0x00, 0x01, 0x00, 0x00], 21);
    expect(() => detectFontFormat(bytes, 20)).toThrow(
      expectCode("DOWNLOAD_BLOCKED"),
    );
  });

  it.each([
    new Uint8Array(),
    new TextEncoder().encode("not-a-font"),
    new TextEncoder().encode("OTTO"),
    webFont("wOFF", 44).map((byte, index) => (index === 11 ? byte + 1 : byte)),
  ])("rejects truncated, forged, or unsupported content", (bytes) => {
    expect(() => detectFontFormat(bytes)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });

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

  it("accepts an empty regular file and a well-formed directory entry", () => {
    expect(
      validateArchiveManifest([
        file("fonts/", 0, 0),
        file("fonts/Empty.ttf", 0, 0),
      ].map((entry, index) =>
        index === 0 ? { ...entry, kind: "directory" as const } : entry,
      )),
    ).toHaveLength(2);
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
});
