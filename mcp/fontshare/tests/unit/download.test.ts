import {
  access,
  copyFile,
  lstat,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { brotliCompressSync, deflateRawSync } from "node:zlib";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  downloadFont,
  fontPackagingPolicy,
  validateFontSemantics,
} from "../../src/downloads/download.js";
import {
  PlacementError,
  atomicPlaceNoReplace,
  consumeAtomicPlacementReceipt,
} from "../../src/downloads/overwrite-safety.js";
import { sha256 } from "../../src/downloads/font-safety.js";
import { FontshareError } from "../../src/errors.js";
import {
  SIL_OFL_1_1_BODY,
  SIL_OFL_1_1_TEXT,
} from "../../src/licensing/ofl-1.1.js";
import type { FontFamily } from "../../src/schemas.js";

const temporaryDirectories: string[] = [];
const OFL_NOTICE_TEXT = SIL_OFL_1_1_TEXT;
const REAL_HOLDER_OFL_NOTICE = [
  "Copyright (c) 2017 The Satoshi Project Authors (https://example.test/satoshi),",
  'with Reserved Font Name "Satoshi".',
  "",
  "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
  "This license is copied below, and is also available with a FAQ at:",
  "https://openfontlicense.org",
  "",
  SIL_OFL_1_1_BODY,
].join("\n");

async function projectDirectory(): Promise<string> {
  const parent = await mkdtemp(path.join(tmpdir(), "fontshare-download-"));
  temporaryDirectories.push(parent);
  const project = path.join(parent, "project");
  await mkdir(project);
  return project;
}

async function familyDirectoryForTest(
  projectRoot: string,
  familyName: string,
): Promise<string> {
  const directory = path.join(
    projectRoot,
    ".fonts",
    "fontshare",
    familyName,
  );
  await mkdir(directory, { recursive: true });
  return directory;
}

afterEach(async () => {
  vi.useRealTimers();
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

function family(
  overrides: Partial<FontFamily> = {},
): FontFamily {
  return {
    id: "satoshi",
    name: "Satoshi",
    familyUrl: "https://www.fontshare.com/fonts/satoshi",
    styles: [
      {
        id: "satoshi-regular",
        name: "Regular",
        weight: 400,
        slant: "normal",
        formats: ["ttf"],
        downloadUrl:
          "https://api.fontshare.com/v2/fonts/download/satoshi",
      },
    ],
    license: {
      class: "OFL",
      sourceUrl: "https://openfontlicense.org/",
      ambiguous: false,
      redistributable: true,
      evidenceText: "SIL Open Font License 1.1",
      retrievedAt: "2026-07-30T08:00:00.000Z",
    },
    provider: "api",
    retrievedAt: "2026-07-30T08:00:00.000Z",
    ...overrides,
  };
}

function expectCode(code: FontshareError["code"]) {
  return expect.objectContaining({ code });
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

type ZipFixtureEntry = Readonly<{
  name: string;
  bytes: Uint8Array;
  compress?: boolean;
  unixMode?: number;
  creatorHost?: number;
  declaredUncompressedSize?: number;
}>;

function zip(entries: readonly ZipFixtureEntry[]): Uint8Array {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const source = Buffer.from(entry.bytes);
    const payload =
      entry.compress === true ? deflateRawSync(source) : source;
    const checksum = crc32(source);
    const declaredSize =
      entry.declaredUncompressedSize ?? source.byteLength;
    const local = Buffer.alloc(30 + name.byteLength);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(entry.compress === true ? 8 : 0, 8);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(payload.byteLength, 18);
    local.writeUInt32LE(declaredSize, 22);
    local.writeUInt16LE(name.byteLength, 26);
    name.copy(local, 30);
    localParts.push(local, payload);

    const central = Buffer.alloc(46 + name.byteLength);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(((entry.creatorHost ?? 3) << 8) | 20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(entry.compress === true ? 8 : 0, 10);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(payload.byteLength, 20);
    central.writeUInt32LE(declaredSize, 24);
    central.writeUInt16LE(name.byteLength, 28);
    central.writeUInt32LE(
      ((entry.unixMode ?? 0o100644) << 16) >>> 0,
      38,
    );
    central.writeUInt32LE(localOffset, 42);
    name.copy(central, 46);
    centralParts.push(central);
    localOffset += local.byteLength + payload.byteLength;
  }

  const centralOffset = localOffset;
  const centralSize = centralParts.reduce(
    (total, part) => total + part.byteLength,
    0,
  );
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(centralOffset, 16);
  return Buffer.concat([...localParts, ...centralParts, end]);
}

function utf16be(value: string): Buffer {
  return Buffer.from(
    [...value].flatMap((character) => [0, character.charCodeAt(0)]),
  );
}

function validPaddedWoff2(): Uint8Array {
  const directory = new Uint8Array([0, 1]);
  const compressed = brotliCompressSync(new Uint8Array([0]));
  const compressedEnd = 48 + directory.byteLength + compressed.byteLength;
  const length = Math.ceil(compressedEnd / 4) * 4;
  if (length === compressedEnd) {
    throw new Error("The WOFF2 fixture did not require alignment padding");
  }
  const bytes = new Uint8Array(length);
  bytes.set(new TextEncoder().encode("wOF2"));
  const header = new DataView(bytes.buffer);
  header.setUint32(4, 0x00010000);
  header.setUint32(8, bytes.byteLength);
  header.setUint16(12, 1);
  header.setUint32(16, 32);
  header.setUint32(20, compressed.byteLength);
  bytes.set(directory, 48);
  bytes.set(compressed, 48 + directory.byteLength);
  return bytes;
}

function validTtf(
  options: Readonly<{
    familyName?: string;
    styleName?: string;
    fullName?: string;
    postscriptName?: string;
    weight?: number;
    width?: number;
    slant?: "normal" | "italic" | "oblique";
    italicAngle?: number;
    vendorId?: string;
    axis?: Readonly<{
      tag: string;
      name: string;
      min: number;
      default: number;
      max: number;
    }>;
  }> = {},
): Uint8Array {
  const familyName = options.familyName ?? "Satoshi";
  const styleName = options.styleName ?? "Regular";
  const slant = options.slant ?? "normal";
  const tables = new Map<string, Buffer>();
  let table = Buffer.alloc(54);
  table.writeUInt32BE(0x00010000, 0);
  table.writeUInt32BE(0x00010000, 4);
  table.writeUInt32BE(0x5f0f3cf5, 12);
  table.writeUInt16BE(1000, 18);
  table.writeInt16BE(-200, 38);
  table.writeInt16BE(500, 40);
  table.writeInt16BE(800, 42);
  table.writeUInt16BE(8, 46);
  table.writeInt16BE(2, 48);
  tables.set("head", table);

  table = Buffer.alloc(36);
  table.writeUInt32BE(0x00010000, 0);
  table.writeInt16BE(800, 4);
  table.writeInt16BE(-200, 6);
  table.writeUInt16BE(500, 10);
  table.writeInt16BE(1, 18);
  table.writeUInt16BE(1, 34);
  tables.set("hhea", table);

  table = Buffer.alloc(32);
  table.writeUInt32BE(0x00010000, 0);
  table.writeUInt16BE(2, 4);
  tables.set("maxp", table);
  table = Buffer.alloc(6);
  table.writeUInt16BE(500, 0);
  tables.set("hmtx", table);
  table = Buffer.alloc(6);
  table.writeUInt16BE(5, 2);
  table.writeUInt16BE(10, 4);
  tables.set("loca", table);
  tables.set("glyf", Buffer.alloc(20));

  table = Buffer.alloc(44);
  table.writeUInt16BE(1, 2);
  table.writeUInt16BE(3, 4);
  table.writeUInt16BE(1, 6);
  table.writeUInt32BE(12, 8);
  table.writeUInt16BE(4, 12);
  table.writeUInt16BE(32, 14);
  table.writeUInt16BE(4, 18);
  table.writeUInt16BE(4, 20);
  table.writeUInt16BE(1, 22);
  table.writeUInt16BE(65, 26);
  table.writeUInt16BE(0xffff, 28);
  table.writeUInt16BE(65, 32);
  table.writeUInt16BE(0xffff, 34);
  table.writeInt16BE(-64, 36);
  table.writeInt16BE(1, 38);
  tables.set("cmap", table);

  table = Buffer.alloc(100);
  table.writeUInt16BE(4, 0);
  table.writeInt16BE(500, 2);
  table.writeUInt16BE(options.weight ?? 400, 4);
  table.writeUInt16BE(options.width ?? 5, 6);
  table.write(options.vendorId ?? "TEST", 58, 4, "ascii");
  table.writeUInt16BE(
    slant === "italic"
      ? 0x0001
      : slant === "oblique"
        ? 0x0200
        : 0x0040,
    62,
  );
  table.writeUInt16BE(65, 64);
  table.writeUInt16BE(65, 66);
  table.writeInt16BE(800, 68);
  table.writeInt16BE(-200, 70);
  table.writeUInt16BE(800, 74);
  table.writeUInt16BE(200, 76);
  tables.set("OS/2", table);

  const names: Array<readonly [number, Buffer]> = [
    [1, utf16be(familyName)],
    [2, utf16be(styleName)],
    [4, utf16be(options.fullName ?? `${familyName} ${styleName}`)],
    [
      6,
      utf16be(
        options.postscriptName ??
          `${familyName.replace(/\s+/g, "")}-${styleName.replace(/\s+/g, "")}`,
      ),
    ],
    ...(options.axis === undefined
      ? []
      : [[256, utf16be(options.axis.name)] as const]),
  ];
  const namesOffset = 6 + names.length * 12;
  const nameLength = names.reduce(
    (total, [, value]) => total + value.byteLength,
    0,
  );
  table = Buffer.alloc(namesOffset + nameLength);
  table.writeUInt16BE(names.length, 2);
  table.writeUInt16BE(namesOffset, 4);
  let recordOffset = 6;
  let stringOffset = 0;
  for (const [nameId, value] of names) {
    table.writeUInt16BE(3, recordOffset);
    table.writeUInt16BE(1, recordOffset + 2);
    table.writeUInt16BE(0x0409, recordOffset + 4);
    table.writeUInt16BE(nameId, recordOffset + 6);
    table.writeUInt16BE(value.byteLength, recordOffset + 8);
    table.writeUInt16BE(stringOffset, recordOffset + 10);
    value.copy(table, namesOffset + stringOffset);
    recordOffset += 12;
    stringOffset += value.byteLength;
  }
  tables.set("name", table);
  if (options.axis !== undefined) {
    table = Buffer.alloc(36);
    table.writeUInt32BE(0x00010000, 0);
    table.writeUInt16BE(16, 4);
    table.writeUInt16BE(2, 6);
    table.writeUInt16BE(1, 8);
    table.writeUInt16BE(20, 10);
    table.writeUInt16BE(0, 12);
    table.writeUInt16BE(8, 14);
    table.write(options.axis.tag, 16, 4, "ascii");
    table.writeInt32BE(options.axis.min * 65_536, 20);
    table.writeInt32BE(options.axis.default * 65_536, 24);
    table.writeInt32BE(options.axis.max * 65_536, 28);
    table.writeUInt16BE(256, 34);
    tables.set("fvar", table);
  }
  table = Buffer.alloc(32);
  table.writeUInt32BE(0x00030000, 0);
  table.writeInt32BE(
    (options.italicAngle ?? (slant === "normal" ? 0 : -12)) *
      65_536,
    4,
  );
  tables.set("post", table);

  const tags = [...tables.keys()].sort();
  const directoryBytes = 12 + tags.length * 16;
  const totalBytes =
    directoryBytes +
    [...tables.values()].reduce(
      (total, value) => total + Math.ceil(value.byteLength / 4) * 4,
      0,
    );
  const font = Buffer.alloc(totalBytes);
  font.writeUInt32BE(0x00010000, 0);
  font.writeUInt16BE(tags.length, 4);
  let offset = directoryBytes;
  tags.forEach((tag, index) => {
    const value = tables.get(tag)!;
    const record = 12 + index * 16;
    font.write(tag, record, 4, "ascii");
    font.writeUInt32BE(offset, record + 8);
    font.writeUInt32BE(value.byteLength, record + 12);
    value.copy(font, offset);
    offset += Math.ceil(value.byteLength / 4) * 4;
  });
  return font;
}

function validWoff(ttf = validTtf()): Uint8Array {
  const source = Buffer.from(ttf);
  const tableCount = source.readUInt16BE(4);
  const entries = Array.from({ length: tableCount }, (_unused, index) => {
    const record = 12 + index * 16;
    const length = source.readUInt32BE(record + 12);
    return {
      tag: source.subarray(record, record + 4),
      checksum: source.readUInt32BE(record + 4),
      sourceOffset: source.readUInt32BE(record + 8),
      length,
    };
  });
  const directoryBytes = 44 + tableCount * 20;
  const totalBytes =
    directoryBytes +
    entries.reduce(
      (total, entry) => total + Math.ceil(entry.length / 4) * 4,
      0,
    );
  const woff = Buffer.alloc(totalBytes);
  woff.write("wOFF", 0, 4, "ascii");
  woff.writeUInt32BE(0x00010000, 4);
  woff.writeUInt32BE(totalBytes, 8);
  woff.writeUInt16BE(tableCount, 12);
  woff.writeUInt32BE(source.byteLength, 16);
  let outputOffset = directoryBytes;
  entries.forEach((entry, index) => {
    const record = 44 + index * 20;
    entry.tag.copy(woff, record);
    woff.writeUInt32BE(outputOffset, record + 4);
    woff.writeUInt32BE(entry.length, record + 8);
    woff.writeUInt32BE(entry.length, record + 12);
    woff.writeUInt32BE(entry.checksum, record + 16);
    source
      .subarray(entry.sourceOffset, entry.sourceOffset + entry.length)
      .copy(woff, outputOffset);
    outputOffset += Math.ceil(entry.length / 4) * 4;
  });
  return woff;
}

function archiveResponse(
  body: Uint8Array,
  url = "https://api.fontshare.com/v2/fonts/download/satoshi",
  init: ResponseInit = {},
): Response {
  const response = new Response(body, {
    status: 200,
    headers: { "content-type": "application/zip" },
    ...init,
  });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

function regularArchive(
  font = validTtf(),
  extraEntries: readonly ZipFixtureEntry[] = [],
): Uint8Array {
  return zip([
    { name: "Satoshi-Regular.ttf", bytes: font, compress: true },
    {
      name: "OFL.txt",
      bytes: new TextEncoder().encode(OFL_NOTICE_TEXT),
    },
    ...extraEntries,
  ]);
}

describe("downloadFont preflight", () => {
  it("rejects ambiguous license evidence before fetching", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      downloadFont(
        {
          family: family({
            license: {
              class: "AMBIGUOUS",
              sourceUrl: "https://www.fontshare.com/fonts/satoshi",
              ambiguous: true,
            },
          }),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "AMBIGUOUS",
          signal: new AbortController().signal,
        },
        { fetch, clock: () => new Date("2026-07-30T09:00:00.000Z") },
      ),
    ).rejects.toEqual(expectCode("LICENSE_AMBIGUOUS"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("requires acknowledgement of the exact verified license class", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "ITF_FFL",
          signal: new AbortController().signal,
        },
        { fetch, clock: () => new Date("2026-07-30T09:00:00.000Z") },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("requires a family-scoped canonical official download URL", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();
    const noDownload = family({
      styles: [
        {
          id: "satoshi-regular",
          name: "Regular",
          weight: 400,
          slant: "normal",
          formats: ["ttf"],
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: noDownload,
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        { fetch, clock: () => new Date("2026-07-30T09:00:00.000Z") },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_NOT_OFFICIAL"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("binds the canonical provider identity to its family slug and download route", async () => {
    const projectRoot = await projectDirectory();
    const providerFamily = family({
      id: "satoshi",
      styles: [
        {
          id: "f76802dd-00eb-4073-b8bd-95c3827a1b55",
          name: "Regular",
          weight: 400,
          slant: "normal",
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => archiveResponse(regularArchive()),
    );

    await expect(
      downloadFont(
        {
          family: providerFamily,
          styleIds: ["f76802dd-00eb-4073-b8bd-95c3827a1b55"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("requires the API provider identity that supplied the verified download evidence", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      downloadFont(
        {
          family: family({ provider: "official-site" }),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_NOT_OFFICIAL"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a UUID asserted as the public family identity before fetching", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      downloadFont(
        {
          family: family({
            id: "20e9fcdc-1e41-4559-a43d-1ede0adc8896",
          }),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    "https://www.fontshare.com/fonts/not-satoshi",
    "https://www.fontshare.com/fonts/satoshi/",
    "https://fontshare.com/fonts/satoshi",
    "https://www.fontshare.com/fonts/satoshi?download=true",
  ])(
    "rejects a noncanonical or mismatched official family URL before fetching: %s",
    async (familyUrl) => {
      const projectRoot = await projectDirectory();
      const fetch = vi.fn<typeof globalThis.fetch>();

      await expect(
        downloadFont(
          {
            family: family({ familyUrl }),
            styleIds: ["satoshi-regular"],
            projectRoot,
            licenseAcknowledgement: "OFL",
            signal: new AbortController().signal,
          },
          {
            fetch,
            clock: () => new Date("2026-07-30T09:00:00.000Z"),
          },
        ),
      ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("runtime-validates the complete family object before fetching", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();
    const malformed = {
      ...family(),
      styles: "not-an-array",
    } as unknown as FontFamily;

    await expect(
      downloadFont(
        {
          family: malformed,
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a self-asserted license class that conflicts with its official source before fetching", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      downloadFont(
        {
          family: family({
            license: {
              class: "OFL",
              sourceUrl:
                "https://www.fontshare.com/licenses/itf-ffl",
              ambiguous: false,
              redistributable: true,
              evidenceText: "SIL Open Font License 1.1",
              retrievedAt: "2026-07-30T08:00:00.000Z",
            },
          }),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("LICENSE_AMBIGUOUS"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("requires timestamped provider license evidence before fetching", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();
    const missingRetrievedAt = family();
    delete missingRetrievedAt.license.retrievedAt;

    await expect(
      downloadFont(
        {
          family: missingRetrievedAt,
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("LICENSE_AMBIGUOUS"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("binds the license retrieval timestamp to the provider family observation", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();
    const mismatchedEvidence = family();
    mismatchedEvidence.license.retrievedAt =
      "2026-07-29T08:00:00.000Z";

    await expect(
      downloadFont(
        {
          family: mismatchedEvidence,
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("LICENSE_AMBIGUOUS"));
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("font semantic validation", () => {
  it("forces meaningful name, character-map, glyph, and outline access", () => {
    expect(validateFontSemantics(validTtf())).toEqual({
      familyName: "Satoshi",
      subfamilyName: "Regular",
      postscriptName: "Satoshi-Regular",
      glyphCount: 2,
      characterCount: 2,
    });
  });

  it("rejects a structurally plausible container with invalid font semantics", () => {
    const fake = new Uint8Array(29);
    fake.set([0x00, 0x01, 0x00, 0x00]);
    fake[5] = 1;
    fake.set(new TextEncoder().encode("test"), 12);
    const view = new DataView(fake.buffer);
    view.setUint32(20, 28);
    view.setUint32(24, 1);

    expect(() => validateFontSemantics(fake)).toThrow(
      expectCode("UNSUPPORTED_FONT_FORMAT"),
    );
  });
});

describe("downloadFont extraction and placement", () => {
  it("omits a narrow Accept header that the official archive endpoint rejects", async () => {
    const projectRoot = await projectDirectory();
    let observedAccept: string | null = null;
    const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
      observedAccept = new Headers(init?.headers).get("accept");
      return observedAccept === null
        ? archiveResponse(regularArchive(), undefined, {
            headers: { "content-type": "application/octet-stream" },
          })
        : archiveResponse(new Uint8Array(), undefined, { status: 406 });
    });

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
    expect(observedAccept).toBeNull();
  });

  it("downloads a selected style, persists complete metadata, and records an OFL notice", async () => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => archiveResponse(regularArchive()),
    );

    const result = await downloadFont(
      {
        family: family(),
        styleIds: ["satoshi-regular"],
        projectRoot,
        licenseAcknowledgement: "OFL",
        signal: new AbortController().signal,
      },
      {
        fetch,
        clock: () => new Date("2026-07-30T09:00:00.000Z"),
      },
    );

    expect(fetch).toHaveBeenCalledWith(
      "https://api.fontshare.com/v2/fonts/download/satoshi",
      expect.objectContaining({
        method: "GET",
        redirect: "manual",
        signal: expect.any(AbortSignal),
      }),
    );
    expect(result.destination).toBe(
      path.join(projectRoot, ".fonts", "fontshare", "satoshi"),
    );
    expect(result.files).toEqual([
      expect.objectContaining({
        relativePath: "Satoshi-Regular.ttf",
        format: "ttf",
        bytes: validTtf().byteLength,
        hash: {
          algorithm: "sha256",
          value: expect.stringMatching(/^[a-f0-9]{64}$/),
        },
      }),
    ]);
    expect(result.provenance).toEqual(
      expect.objectContaining({
        familyId: "satoshi",
        familyName: "Satoshi",
        styleIds: ["satoshi-regular"],
        sourceUrl:
          "https://api.fontshare.com/v2/fonts/download/satoshi",
        provider: "api",
        downloadedAt: "2026-07-30T09:00:00.000Z",
        files: result.files,
      }),
    );
    expect(result.redistributable).toBe(true);
    expect(result.alreadyPresent).toBe(false);
    expect(result.provenance.license.retrievedAt).toBe(
      "2026-07-30T08:00:00.000Z",
    );

    const metadata = JSON.parse(
      await readFile(
        path.join(result.destination, "provenance.json"),
        "utf8",
      ),
    );
    const license = JSON.parse(
      await readFile(
        path.join(result.destination, "license.json"),
        "utf8",
      ),
    );
    expect(metadata).toEqual(result.provenance);
    expect(license).toEqual(
      expect.objectContaining({
        familyId: "satoshi",
        class: "OFL",
        retrievedAt: "2026-07-30T08:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          {
            sourceName: "OFL.txt",
            text: OFL_NOTICE_TEXT,
          },
        ],
      }),
    );
    expect(fontPackagingPolicy(license)).toEqual({
      includeBinaries: true,
      requiredNotices: ["OFL.txt"],
      reason: "OFL binaries may be bundled only with official notices.",
    });
  });

  it("persists an explicit ITF_FFL binary exclusion without fabricating license text", async () => {
    const projectRoot = await projectDirectory();
    const bundledFfl = "Redacted Fontshare Free Font License text.";
    const itfFamily = family({
      license: {
        class: "ITF_FFL",
        sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
        ambiguous: false,
        redistributable: false,
        retrievedAt: "2026-07-30T08:00:00.000Z",
      },
    });

    const result = await downloadFont(
      {
        family: itfFamily,
        styleIds: ["satoshi-regular"],
        projectRoot,
        licenseAcknowledgement: "ITF_FFL",
        signal: new AbortController().signal,
      },
      {
        fetch: async () =>
          archiveResponse(
            regularArchive(validTtf(), [
              {
                name: "Satoshi_Complete/License/FFL.txt",
                bytes: new TextEncoder().encode(bundledFfl),
              },
            ]),
          ),
        clock: () => new Date("2026-07-30T09:00:00.000Z"),
      },
    );

    const metadata = JSON.parse(
      await readFile(
        path.join(result.destination, "license.json"),
        "utf8",
      ),
    );
    expect(metadata).toEqual(
      expect.objectContaining({
        class: "ITF_FFL",
        redistributable: false,
        exclusionPolicy: "exclude-font-binaries",
        notices: expect.arrayContaining([
          { sourceName: "FFL.txt", text: bundledFfl },
        ]),
      }),
    );
    expect(metadata).not.toHaveProperty("evidenceText");
    expect(result.redistributable).toBe(false);
    expect(result.warnings.join(" ")).toMatch(
      /excluded from redistributed packages/i,
    );
  });

  it("selects only explicitly requested styles and fails when a requested archive style is missing", async () => {
    const projectRoot = await projectDirectory();
    const twoStyles = family({
      styles: [
        family().styles[0]!,
        {
          id: "satoshi-bold",
          name: "Bold",
          weight: 700,
          slant: "normal",
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: twoStyles,
          styleIds: ["satoshi-bold"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("STYLE_NOT_FOUND"));
  });

  it.each([
    {
      name: "parent traversal",
      entry: {
        name: "../Satoshi-Regular.ttf",
        bytes: validTtf(),
      },
    },
    {
      name: "symlink",
      entry: {
        name: "Satoshi-Regular.ttf",
        bytes: new TextEncoder().encode("../outside"),
        unixMode: 0o120777,
      },
    },
    {
      name: "macOS symlink",
      entry: {
        name: "NOTICE.txt",
        bytes: new TextEncoder().encode("../outside"),
        unixMode: 0o120777,
        creatorHost: 19,
      },
    },
  ])("blocks a ZIP containing $name entries", async ({ entry }) => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(zip([entry])),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("enforces actual decompressed bytes when the ZIP metadata understates an entry", async () => {
    const projectRoot = await projectDirectory();
    const understated = zip([
      {
        name: "Satoshi-Regular.ttf",
        bytes: validTtf(),
        compress: true,
        declaredUncompressedSize: 1,
      },
    ]);

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(understated),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          archiveLimits: {
            maxEntries: 10,
            maxEntryBytes: 100,
            maxTotalBytes: 100,
            maxCompressionRatio: 100,
          },
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("blocks an archive whose compressed metadata exceeds the ratio policy", async () => {
    const projectRoot = await projectDirectory();
    const bomb = zip([
      {
        name: "Satoshi-Regular.ttf",
        bytes: validTtf(),
        compress: true,
      },
      {
        name: "NOTICE.txt",
        bytes: new Uint8Array(32 * 1024),
        compress: true,
      },
    ]);

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(bomb),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("blocks an archive before extraction when its entry count is over policy", async () => {
    const projectRoot = await projectDirectory();
    const tooMany = zip([
      { name: "Satoshi-Regular.ttf", bytes: validTtf() },
      { name: "NOTICE.txt", bytes: new Uint8Array([65]) },
    ]);

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(tooMany),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          archiveLimits: {
            maxEntries: 1,
            maxEntryBytes: 1024 * 1024,
            maxTotalBytes: 1024 * 1024,
            maxCompressionRatio: 100,
          },
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("rejects unexpected non-font binaries while permitting only license text notices", async () => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              regularArchive(validTtf(), [
                {
                  name: "installer.exe",
                  bytes: new Uint8Array([0x4d, 0x5a]),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("does not treat reserved notice prefixes with binary extensions as license notices", async () => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              regularArchive(validTtf(), [
                {
                  name: "NOTICE.exe",
                  bytes: new TextEncoder().encode("not a text notice"),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it.each([
    {
      label: "generic Fonts/WEB EOT",
      entry: {
        name: "Fonts/WEB/Satoshi-Regular.eot",
        bytes: new Uint8Array([0x4c, 0x50, 0x00, 0x00]),
      },
    },
    {
      label: "generic Fonts/Other/WEB CSS",
      entry: {
        name: "Fonts/Other/WEB/Satoshi.css",
        bytes: new TextEncoder().encode("/* untrusted */"),
      },
    },
    {
      label: "generic Fonts/WEB README",
      entry: {
        name: "Fonts/WEB/README.md",
        bytes: new TextEncoder().encode("Untrusted documentation."),
      },
    },
    {
      label: "archive-root README",
      entry: {
        name: "README.md",
        bytes: new TextEncoder().encode("Untrusted documentation."),
      },
    },
  ])("rejects a non-family-bound $label", async ({ entry }) => {
    const projectRoot = await projectDirectory();
    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(regularArchive(validTtf(), [entry])),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("accepts the redacted nested manifest layout used by official Fontshare archives", async () => {
    const projectRoot = await projectDirectory();
    const result = await downloadFont(
      {
        family: family(),
        styleIds: ["satoshi-regular"],
        projectRoot,
        licenseAcknowledgement: "OFL",
        signal: new AbortController().signal,
      },
      {
        fetch: async () =>
          archiveResponse(
            zip([
              {
                name: "Satoshi_Complete/Fonts/TTF/Satoshi-Regular.ttf",
                bytes: validTtf(),
              },
              {
                name: "Satoshi_Complete/Fonts/WEB/fonts/Satoshi-Regular.eot",
                bytes: new Uint8Array([0x4c, 0x50, 0, 0]),
              },
              {
                name: "Satoshi_Complete/Fonts/WEB/css/Satoshi.css",
                bytes: new TextEncoder().encode("/* redacted */"),
              },
              {
                name: "Satoshi_Complete/README.md",
                bytes: new TextEncoder().encode(
                  "Redacted official family documentation.",
                ),
              },
              {
                name: "Satoshi_Complete/OFL.txt",
                bytes: new TextEncoder().encode(OFL_NOTICE_TEXT),
              },
            ]),
          ),
        clock: () => new Date("2026-07-30T09:00:00.000Z"),
      },
    );

    expect(result.files.map((file) => file.relativePath)).toEqual([
      "Satoshi-Regular.ttf",
    ]);
  });

  it.each([
    {
      label: "executable suffix spoof",
      entry: {
        name: "Fonts/WEB/Satoshi-Regular.eot.exe",
        bytes: new Uint8Array([0x4d, 0x5a]),
      },
    },
    {
      label: "license-looking EOT",
      entry: {
        name: "Fonts/WEB/OFL.eot",
        bytes: new Uint8Array([0x4c, 0x50]),
      },
    },
    {
      label: "oversized family CSS",
      entry: {
        name: "Fonts/WEB/Satoshi.css",
        bytes: new Uint8Array(300 * 1024),
      },
    },
    {
      label: "family-prefix CSS collision",
      entry: {
        name: "Fonts/WEB/SatoshiPayload.css",
        bytes: new TextEncoder().encode("/* redacted */"),
      },
    },
    {
      label: "family-prefix EOT collision",
      entry: {
        name: "Fonts/WEB/SatoshiMalware.eot",
        bytes: new Uint8Array([0x4c, 0x50]),
      },
    },
    {
      label: "README outside a direct or web location",
      entry: {
        name: "Satoshi_Complete/docs/README.md",
        bytes: new TextEncoder().encode("Untrusted nested documentation."),
      },
    },
    {
      label: "README under a different family root",
      entry: {
        name: "Other_Complete/README.md",
        bytes: new TextEncoder().encode("Untrusted family documentation."),
      },
    },
    {
      label: "EOT under another family's web root",
      entry: {
        name: "Other_Complete/WEB/Satoshi-Regular.eot",
        bytes: new Uint8Array([0x4c, 0x50]),
      },
    },
    {
      label: "CSS under another family's web root",
      entry: {
        name: "Other_Complete/WEB/Satoshi.css",
        bytes: new TextEncoder().encode("/* untrusted */"),
      },
    },
    {
      label: "README under another family's web root",
      entry: {
        name: "Other_Complete/WEB/README.md",
        bytes: new TextEncoder().encode("Untrusted family documentation."),
      },
    },
  ])("blocks unsafe ancillary input: $label", async ({ entry }) => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(regularArchive(validTtf(), [entry])),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("rejects a semantically unrelated font renamed as the requested style", async () => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              regularArchive(
                validTtf({
                  familyName: "Unrelated",
                  styleName: "Regular",
                }),
              ),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("rejects an italic semantic subfamily renamed as a requested normal style", async () => {
    const projectRoot = await projectDirectory();
    const boldFamily = family({
      styles: [
        {
          id: "satoshi-bold",
          name: "Bold",
          weight: 700,
          slant: "normal",
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: boldFamily,
          styleIds: ["satoshi-bold"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Bold.ttf",
                  bytes: validTtf({ styleName: "Bold Italic" }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it.each([
    {
      label: "OS/2 weight",
      style: { weight: 700 },
      font: { weight: 400 },
    },
    {
      label: "OS/2 width",
      style: { width: 7 },
      font: { width: 5 },
    },
    {
      label: "declared format",
      style: {
        formats: ["woff"] as Array<"ttf" | "otf" | "woff" | "woff2">,
      },
      font: {},
    },
    {
      label: "variable axes",
      style: {
        variable: true,
        axes: [
          {
            tag: "wght",
            name: "Weight",
            min: 300,
            default: 400,
            max: 900,
          },
        ],
      },
      font: {},
    },
    {
      label: "PostScript identity",
      style: {},
      font: { postscriptName: "Unrelated-Regular" },
    },
    {
      label: "full-name identity",
      style: {},
      font: { fullName: "Unrelated Regular" },
    },
  ])(
    "rejects a renamed font whose decoded $label conflicts with selected metadata",
    async ({ style, font }) => {
      const projectRoot = await projectDirectory();
      const selectedFamily = family({
        styles: [
          {
            ...family().styles[0]!,
            ...style,
          },
        ],
      });

      await expect(
        downloadFont(
          {
            family: selectedFamily,
            styleIds: ["satoshi-regular"],
            projectRoot,
            licenseAcknowledgement: "OFL",
            signal: new AbortController().signal,
          },
          {
            fetch: async () =>
              archiveResponse(regularArchive(validTtf(font))),
            clock: () => new Date("2026-07-30T09:00:00.000Z"),
          },
        ),
      ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    },
  );

  it("rejects an italic label whose OS/2 selection remains normal", async () => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      styles: [
        {
          id: "satoshi-regular-italic",
          name: "Regular Italic",
          weight: 400,
          slant: "italic",
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["satoshi-regular-italic"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Regular-Italic.ttf",
                  bytes: validTtf({
                    styleName: "Regular Italic",
                    slant: "normal",
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("treats family-level features as catalogue metadata, not per-style requirements", async () => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family({ features: ["liga"] }),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
  });

  it("accepts a selected legacy non-RIBBI font whose family name carries the style", async () => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      styles: [
        {
          id: "satoshi-medium",
          name: "Medium",
          weight: 500,
          slant: "normal",
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["satoshi-medium"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Medium.ttf",
                  bytes: validTtf({
                    familyName: "Satoshi Medium",
                    styleName: "Regular",
                    fullName: "Satoshi Medium",
                    postscriptName: "Satoshi-Medium",
                    weight: 500,
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
  });

  it("accepts Poppins variable axes whose verified defaults differ within the same exact range", async () => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      id: "poppins",
      name: "Poppins",
      familyUrl: "https://www.fontshare.com/fonts/poppins",
      styles: [
        {
          id: "poppins-variable",
          name: "Variable",
          slant: "normal",
          variable: true,
          axes: [
            {
              tag: "WGHT",
              name: "Weight",
              min: 100,
              default: 660,
              max: 900,
            },
          ],
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/poppins",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["poppins-variable"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Poppins-Variable.ttf",
                  bytes: validTtf({
                    familyName: "Poppins Variable",
                    styleName: "Regular",
                    fullName: "Poppins Variable",
                    postscriptName: "Poppins-Variable",
                    axis: {
                      tag: "wght",
                      name: "Weight",
                      min: 100,
                      default: 100,
                      max: 900,
                    },
                  }),
                },
                {
                  name: "OFL.txt",
                  bytes: new TextEncoder().encode(OFL_NOTICE_TEXT),
                },
              ]),
              "https://api.fontshare.com/v2/fonts/download/poppins",
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
  });

  it.each([
    {
      label: "normal style with an arbitrary subfamily",
      slant: "normal" as const,
      subfamily: "Book",
    },
    {
      label: "italic style with a substring-only label",
      slant: "italic" as const,
      subfamily: "Arbitrary Italic Label",
    },
  ])("rejects a variable $label", async ({ slant, subfamily }) => {
    const projectRoot = await projectDirectory();
    const axis = {
      tag: "wght",
      name: "Weight",
      min: 300,
      default: 400,
      max: 900,
    };
    const styleName =
      slant === "normal" ? "Variable" : "Variable Italic";
    const selectedFamily = family({
      styles: [
        {
          id: `satoshi-${styleName.toLowerCase().replace(/\s+/g, "-")}`,
          name: "Variable",
          slant,
          variable: true,
          axes: [axis],
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: [selectedFamily.styles[0]!.id],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: `Satoshi-${styleName.replace(/\s+/g, "-")}.ttf`,
                  bytes: validTtf({
                    familyName: "Satoshi Variable",
                    styleName: subfamily,
                    fullName: `Satoshi Variable ${subfamily}`,
                    postscriptName:
                      `Satoshi-Variable-${subfamily.replace(/\s+/g, "-")}`,
                    slant,
                    axis,
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it.each([
    {
      label: "weight axis default",
      style: { weight: 500, slant: "normal" as const },
      declaredAxis: {
        tag: "wght",
        name: "Weight",
        min: 300,
        default: 500,
        max: 900,
      },
      decodedAxis: {
        tag: "wght",
        name: "Weight",
        min: 300,
        default: 400,
        max: 900,
      },
      font: { weight: 500, slant: "normal" as const },
    },
    {
      label: "width axis default",
      style: { width: 7, slant: "normal" as const },
      declaredAxis: {
        tag: "wdth",
        name: "Width",
        min: 75,
        default: 125,
        max: 150,
      },
      decodedAxis: {
        tag: "wdth",
        name: "Width",
        min: 75,
        default: 100,
        max: 150,
      },
      font: { width: 7, slant: "normal" as const },
    },
    {
      label: "slant axis default",
      style: { slant: "normal" as const },
      declaredAxis: {
        tag: "slnt",
        name: "Slant",
        min: -15,
        default: 0,
        max: 0,
      },
      decodedAxis: {
        tag: "slnt",
        name: "Slant",
        min: -15,
        default: -10,
        max: 0,
      },
      font: { slant: "normal" as const },
    },
  ])("rejects a variable $label that conflicts with the selected style", async ({
    style,
    declaredAxis,
    decodedAxis,
    font,
  }) => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      styles: [
        {
          id: "satoshi-variable",
          name: "Variable",
          variable: true,
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
          ...style,
          axes: [declaredAxis],
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["satoshi-variable"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Variable.ttf",
                  bytes: validTtf({
                    familyName: "Satoshi Variable",
                    styleName: "Regular",
                    fullName: "Satoshi Variable",
                    postscriptName: "Satoshi-Variable",
                    ...font,
                    axis: decodedAxis,
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it.each([
    {
      label: "tag mismatch",
      decodedAxis: {
        tag: "wdth",
        name: "Width",
        min: 100,
        default: 100,
        max: 900,
      },
    },
    {
      label: "range mismatch",
      decodedAxis: {
        tag: "wght",
        name: "Weight",
        min: 200,
        default: 200,
        max: 900,
      },
    },
    {
      label: "decoded default outside the verified range",
      decodedAxis: {
        tag: "wght",
        name: "Weight",
        min: 100,
        default: 950,
        max: 900,
      },
    },
  ])("rejects a Poppins variable axis $label", async ({ decodedAxis }) => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      id: "poppins",
      name: "Poppins",
      familyUrl: "https://www.fontshare.com/fonts/poppins",
      styles: [
        {
          id: "poppins-variable",
          name: "Variable",
          slant: "normal",
          variable: true,
          axes: [
            {
              tag: "wght",
              name: "Weight",
              min: 100,
              default: 660,
              max: 900,
            },
          ],
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/poppins",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["poppins-variable"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Poppins-Variable.ttf",
                  bytes: validTtf({
                    familyName: "Poppins Variable",
                    styleName: "Regular",
                    fullName: "Poppins Variable",
                    postscriptName: "Poppins-Variable",
                    axis: decodedAxis,
                  }),
                },
              ]),
              "https://api.fontshare.com/v2/fonts/download/poppins",
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it.each([
    { label: "outside its range", value: 950 },
    { label: "nonfinite", value: Number.POSITIVE_INFINITY },
  ])("rejects an API axis default that is $label", async ({ value }) => {
    const projectRoot = await projectDirectory();
    const fetch = vi.fn<typeof globalThis.fetch>();
    const selectedFamily = family({
      id: "poppins",
      name: "Poppins",
      familyUrl: "https://www.fontshare.com/fonts/poppins",
      styles: [
        {
          id: "poppins-variable",
          name: "Variable",
          slant: "normal",
          variable: true,
          axes: [
            {
              tag: "wght",
              name: "Weight",
              min: 100,
              default: value,
              max: 900,
            },
          ],
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/poppins",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["poppins-variable"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not reject an unselected official variable font before matching the requested file", async () => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Variable.ttf",
                  bytes: validTtf({
                    familyName: "Satoshi Variable",
                    styleName: "Regular",
                    fullName: "Satoshi Variable",
                    postscriptName: "Satoshi-Variable",
                  }),
                },
                {
                  name: "Satoshi-Regular.ttf",
                  bytes: validTtf(),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
  });

  it("does not reject an unselected padded WOFF2 before matching the requested file", async () => {
    const projectRoot = await projectDirectory();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Variable.woff2",
                  bytes: validPaddedWoff2(),
                },
                {
                  name: "Satoshi-Regular.ttf",
                  bytes: validTtf(),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
  });

  it("accepts a legacy italic whose name and italic angle agree when OS/2 selection is regular", async () => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      styles: [
        {
          id: "satoshi-black-italic",
          name: "Black Italic",
          weight: 900,
          slant: "italic",
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: selectedFamily,
          styleIds: ["satoshi-black-italic"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Satoshi-Black-Italic.ttf",
                  bytes: validTtf({
                    familyName: "Satoshi Black Italic",
                    styleName: "Regular",
                    fullName: "Satoshi Black Italic",
                    postscriptName: "Satoshi-BlackItalic",
                    weight: 900,
                    slant: "normal",
                    italicAngle: -9,
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
  });

  it.each([
    {
      label: "Light",
      decodedFamily: "Poppins",
      decodedSubfamily: "Light",
      weight: 300,
      slant: "normal" as const,
    },
    {
      label: "Medium",
      decodedFamily: "Poppins",
      decodedSubfamily: "Medium",
      weight: 500,
      slant: "normal" as const,
    },
    {
      label: "Bold Italic",
      decodedFamily: "Poppins Bold",
      decodedSubfamily: "Italic",
      weight: 700,
      slant: "italic" as const,
    },
  ])(
    "accepts a composed legacy identity for $label",
    async ({
      label,
      decodedFamily,
      decodedSubfamily,
      weight,
      slant,
    }) => {
      const projectRoot = await projectDirectory();
      const styleId = `poppins-${label.toLowerCase().replace(/\s+/g, "-")}`;
      const selectedFamily = family({
        id: "poppins",
        name: "Poppins",
        familyUrl: "https://www.fontshare.com/fonts/poppins",
        styles: [
          {
            id: styleId,
            name: label,
            weight,
            slant,
            formats: ["ttf"],
            downloadUrl:
              "https://api.fontshare.com/v2/fonts/download/poppins",
          },
        ],
      });
      const identity = `Poppins ${label}`;

      await expect(
        downloadFont(
          {
            family: selectedFamily,
            styleIds: [styleId],
            projectRoot,
            licenseAcknowledgement: "OFL",
            signal: new AbortController().signal,
          },
          {
            fetch: async () =>
              archiveResponse(
                zip([
                  {
                    name: `${identity.replace(/\s+/g, "-")}.ttf`,
                    bytes: validTtf({
                      familyName: decodedFamily,
                      styleName: decodedSubfamily,
                      fullName: identity,
                      postscriptName: identity.replace(/\s+/g, "-"),
                      weight,
                      slant,
                    }),
                  },
                  {
                    name: "OFL.txt",
                    bytes: new TextEncoder().encode(OFL_NOTICE_TEXT),
                  },
                ]),
                "https://api.fontshare.com/v2/fonts/download/poppins",
              ),
            clock: () => new Date("2026-07-30T09:00:00.000Z"),
          },
        ),
      ).resolves.toEqual(expect.objectContaining({ alreadyPresent: false }));
    },
  );

  it("collapses identical desktop and web duplicate selected outputs", async () => {
    const projectRoot = await projectDirectory();
    const axis = {
      tag: "wght",
      name: "Weight",
      min: 300,
      default: 400,
      max: 900,
    };
    const variableBytes = validTtf({
      familyName: "Satoshi Variable",
      styleName: "Regular",
      fullName: "Satoshi Variable",
      postscriptName: "Satoshi-Variable",
      axis,
    });
    const variableFamily = family({
      styles: [
        {
          id: "satoshi-variable",
          name: "Variable",
          slant: "normal",
          variable: true,
          axes: [axis],
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    const result = await downloadFont(
      {
        family: variableFamily,
        styleIds: ["satoshi-variable"],
        projectRoot,
        licenseAcknowledgement: "OFL",
        signal: new AbortController().signal,
      },
      {
        fetch: async () =>
          archiveResponse(
            zip([
              {
                name: "Fonts/WEB/satoshi-variable.ttf",
                bytes: variableBytes,
              },
              {
                name: "Fonts/Desktop/Satoshi-Variable.ttf",
                bytes: variableBytes,
              },
              {
                name: "OFL.txt",
                bytes: new TextEncoder().encode(OFL_NOTICE_TEXT),
              },
            ]),
          ),
        clock: () => new Date("2026-07-30T09:00:00.000Z"),
      },
    );

    expect(result.files).toHaveLength(1);
    expect(result.files[0]?.relativePath).toBe("Satoshi-Variable.ttf");
  });

  it("blocks conflicting desktop and web duplicate selected outputs", async () => {
    const projectRoot = await projectDirectory();
    const axis = {
      tag: "wght",
      name: "Weight",
      min: 300,
      default: 400,
      max: 900,
    };
    const fontOptions = {
      familyName: "Satoshi Variable",
      styleName: "Regular",
      fullName: "Satoshi Variable",
      postscriptName: "Satoshi-Variable",
      axis,
    };
    const variableFamily = family({
      styles: [
        {
          id: "satoshi-variable",
          name: "Variable",
          slant: "normal",
          variable: true,
          axes: [axis],
          formats: ["ttf"],
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });

    await expect(
      downloadFont(
        {
          family: variableFamily,
          styleIds: ["satoshi-variable"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              zip([
                {
                  name: "Fonts/Desktop/Satoshi-Variable.ttf",
                  bytes: validTtf(fontOptions),
                },
                {
                  name: "Fonts/WEB/Satoshi-Variable.ttf",
                  bytes: validTtf({
                    ...fontOptions,
                    vendorId: "ALT1",
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });

  it("keeps distinct declared formats for the same selected style", async () => {
    const projectRoot = await projectDirectory();
    const selectedFamily = family({
      styles: [
        {
          ...family().styles[0]!,
          formats: ["ttf", "woff"],
        },
      ],
    });
    const ttf = validTtf();
    const woff = validWoff(ttf);

    const result = await downloadFont(
      {
        family: selectedFamily,
        styleIds: ["satoshi-regular"],
        projectRoot,
        licenseAcknowledgement: "OFL",
        signal: new AbortController().signal,
      },
      {
        fetch: async () =>
          archiveResponse(
            zip([
              {
                name: "Fonts/Desktop/Satoshi-Regular.ttf",
                bytes: ttf,
              },
              {
                name: "Fonts/WEB/Satoshi-Regular.woff",
                bytes: woff,
              },
            ]),
          ),
        clock: () => new Date("2026-07-30T09:00:00.000Z"),
      },
    );

    expect(result.files.map((file) => file.relativePath)).toEqual([
      "Satoshi-Regular.ttf",
      "Satoshi-Regular.woff",
    ]);
  });

  it("never overwrites a different existing file", async () => {
    const projectRoot = await projectDirectory();
    const request = {
      family: family(),
      styleIds: ["satoshi-regular"],
      projectRoot,
      licenseAcknowledgement: "OFL" as const,
      signal: new AbortController().signal,
    };
    const dependencies = {
      fetch: async () => archiveResponse(regularArchive()),
      clock: () => new Date("2026-07-30T09:00:00.000Z"),
    };
    const first = await downloadFont(request, dependencies);
    const destination = path.join(
      first.destination,
      "Satoshi-Regular.ttf",
    );
    await unlink(destination);
    await writeFile(destination, "user-owned");

    await expect(downloadFont(request, dependencies)).rejects.toEqual(
      expectCode("FILE_EXISTS"),
    );
    await expect(readFile(destination, "utf8")).resolves.toBe(
      "user-owned",
    );
  });

  it("reports an identical complete download as already present", async () => {
    const projectRoot = await projectDirectory();
    const request = {
      family: family(),
      styleIds: ["satoshi-regular"],
      projectRoot,
      licenseAcknowledgement: "OFL" as const,
      signal: new AbortController().signal,
    };
    const firstDependencies = {
      fetch: async () => archiveResponse(regularArchive()),
      clock: () => new Date("2026-07-30T09:00:00.000Z"),
    };
    const laterDependencies = {
      fetch: firstDependencies.fetch,
      clock: () => new Date("2026-07-30T10:00:00.000Z"),
    };

    await expect(downloadFont(request, firstDependencies)).resolves.toEqual(
      expect.objectContaining({ alreadyPresent: false }),
    );
    await expect(downloadFont(request, laterDependencies)).resolves.toEqual(
      expect.objectContaining({
        alreadyPresent: true,
        provenance: expect.objectContaining({
          downloadedAt: "2026-07-30T09:00:00.000Z",
        }),
      }),
    );
  });

  it("rolls back a newly placed font when metadata cannot be placed", async () => {
    const projectRoot = await projectDirectory();
    const destination = await familyDirectoryForTest(
      projectRoot,
      "satoshi",
    );
    await writeFile(
      path.join(destination, "provenance.json"),
      "user-owned metadata",
    );

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("FILE_EXISTS"));
    await expect(
      access(path.join(destination, "Satoshi-Regular.ttf")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    await expect(
      readFile(path.join(destination, "provenance.json"), "utf8"),
    ).resolves.toBe("user-owned metadata");
  });

  it("rolls back only newly placed files when a later placement fails", async () => {
    const projectRoot = await projectDirectory();
    const twoStyles = family({
      styles: [
        family().styles[0]!,
        {
          id: "satoshi-bold",
          name: "Bold",
          weight: 700,
          downloadUrl:
            "https://api.fontshare.com/v2/fonts/download/satoshi",
        },
      ],
    });
    let placements = 0;
    const place: typeof atomicPlaceNoReplace = async (options) => {
      placements += 1;
      if (placements === 2) {
        throw new FontshareError(
          "DOWNLOAD_BLOCKED",
          "Injected later placement failure.",
        );
      }
      return atomicPlaceNoReplace(options);
    };

    await expect(
      downloadFont(
        {
          family: twoStyles,
          styleIds: ["satoshi-regular", "satoshi-bold"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              regularArchive(validTtf(), [
                {
                  name: "Satoshi-Bold.ttf",
                  bytes: validTtf({ styleName: "Bold", weight: 700 }),
                  compress: true,
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));

    await expect(
      access(
        path.join(
          projectRoot,
          ".fonts",
          "fontshare",
          "satoshi",
          "Satoshi-Regular.ttf",
        ),
      ),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("does not remove a replacement created during rollback", async () => {
    const projectRoot = await projectDirectory();
    const replacement = new TextEncoder().encode("replacement");
    let placements = 0;
    let firstDestination = "";
    const place: typeof atomicPlaceNoReplace = async (options) => {
      placements += 1;
      if (placements === 1) {
        firstDestination = options.destinationPath;
        return atomicPlaceNoReplace(options);
      }
      await unlink(firstDestination);
      await writeFile(firstDestination, replacement);
      throw new FontshareError(
        "DOWNLOAD_BLOCKED",
        "Injected later placement failure.",
      );
    };

    await expect(
      downloadFont(
        {
          family: family({
            styles: [
              family().styles[0]!,
              {
                id: "satoshi-bold",
                name: "Bold",
                weight: 700,
                downloadUrl:
                  "https://api.fontshare.com/v2/fonts/download/satoshi",
              },
            ],
          }),
          styleIds: ["satoshi-regular", "satoshi-bold"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              regularArchive(validTtf(), [
                {
                  name: "Satoshi-Bold.ttf",
                  bytes: validTtf({ styleName: "Bold", weight: 700 }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));

    await expect(readFile(firstDestination)).resolves.toEqual(
      Buffer.from(replacement),
    );
  });

  it("fails closed without deleting an identical replacement swapped immediately after placement", async () => {
    const projectRoot = await projectDirectory();
    let placements = 0;
    let replacementPath = "";
    const place: typeof atomicPlaceNoReplace = async (options) => {
      const outcome = await atomicPlaceNoReplace(options);
      placements += 1;
      if (placements === 1 && outcome.outcome === "placed") {
        replacementPath = options.destinationPath;
        const bytes = await readFile(replacementPath);
        await unlink(replacementPath);
        await writeFile(replacementPath, bytes);
      }
      return outcome;
    };

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    await expect(readFile(replacementPath)).resolves.toEqual(
      Buffer.from(validTtf()),
    );
  });

  it("revalidates an injected already-present placement result", async () => {
    const projectRoot = await projectDirectory();
    const place: typeof atomicPlaceNoReplace = async () => ({
      outcome: "already-present",
    });

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(
      expect.objectContaining({
        code: expect.stringMatching(/DOWNLOAD_BLOCKED|FILE_EXISTS/),
      }),
    );
  });

  it("rolls back a publication proved by an authentic placement error receipt", async () => {
    const projectRoot = await projectDirectory();
    let publishedDestination = "";
    const place: typeof atomicPlaceNoReplace = async (options) => {
      const result = await atomicPlaceNoReplace(options);
      if (result.outcome === "placed") {
        publishedDestination = options.destinationPath;
        throw new PlacementError(
          new FontshareError(
            "DOWNLOAD_BLOCKED",
            "Injected post-publication validation failure.",
          ),
          result.receipt,
        );
      }
      return result;
    };

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    await expect(access(publishedDestination)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it.each(["wrong-destination", "replay"] as const)(
    "rejects a %s authentic receipt without deleting a pre-existing destination",
    async (receiptState) => {
      const projectRoot = await projectDirectory();
      const destination = await familyDirectoryForTest(
        projectRoot,
        "satoshi",
      );
      const preExistingDestination = path.join(
        destination,
        "Satoshi-Regular.ttf",
      );
      const preExistingBytes = validTtf();
      await writeFile(preExistingDestination, preExistingBytes);

      const capabilityStage = path.join(destination, ".capability.stage");
      const capabilityDestination = path.join(
        destination,
        "capability.ttf",
      );
      await writeFile(capabilityStage, preExistingBytes);
      const capabilityStageIdentity = await lstat(capabilityStage);
      const capabilityResult = await atomicPlaceNoReplace({
        projectRoot,
        stagedPath: capabilityStage,
        destinationPath: capabilityDestination,
        expectedHash: sha256(preExistingBytes),
        signal: new AbortController().signal,
      });
      if (capabilityResult.outcome !== "placed") {
        throw new Error("Expected an authentic placement receipt");
      }
      if (receiptState === "replay") {
        await consumeAtomicPlacementReceipt(
          capabilityResult.receipt,
          {
            projectRoot,
            destinationPath: capabilityDestination,
            expectedHash: sha256(preExistingBytes),
            stageIdentity: capabilityStageIdentity,
            preStateIdentity: undefined,
          },
        );
      }
      const place: typeof atomicPlaceNoReplace = async () => ({
        outcome: "placed",
        receipt: capabilityResult.receipt,
      });

      await expect(
        downloadFont(
          {
            family: family(),
            styleIds: ["satoshi-regular"],
            projectRoot,
            licenseAcknowledgement: "OFL",
            signal: new AbortController().signal,
          },
          {
            fetch: async () => archiveResponse(regularArchive()),
            clock: () => new Date("2026-07-30T09:00:00.000Z"),
            place,
          },
        ),
      ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
      await expect(readFile(preExistingDestination)).resolves.toEqual(
        Buffer.from(preExistingBytes),
      );
    },
  );

  it("preserves an injected hard-link publication that omits its ownership receipt", async () => {
    const projectRoot = await projectDirectory();
    let firstDestination = "";
    const place: typeof atomicPlaceNoReplace = async (options) => {
      firstDestination = options.destinationPath;
      await atomicPlaceNoReplace(options);
      return { outcome: "already-present" };
    };

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(
      expect.objectContaining({
        code: "DOWNLOAD_BLOCKED",
        message: expect.stringMatching(/cleanup warning/i),
      }),
    );
    await expect(readFile(firstDestination)).resolves.toEqual(
      Buffer.from(validTtf()),
    );
  });

  it.each(["throw", "missing-proof", "forged-proof"] as const)(
    "preserves an injected same-byte publication with %s",
    async (report) => {
      const projectRoot = await projectDirectory();
      let firstDestination = "";
      const place: typeof atomicPlaceNoReplace = async (options) => {
        firstDestination = options.destinationPath;
        await copyFile(options.stagedPath, options.destinationPath);
        if (report === "throw") {
          throw new FontshareError(
            "DOWNLOAD_BLOCKED",
            "Injected publish-then-throw.",
          );
        }
        if (report === "missing-proof") {
          return { outcome: "placed" } as never;
        }
        return {
          outcome: "placed",
          receipt: {
            destinationPath: options.destinationPath,
            expectedHash: options.expectedHash,
          },
        } as never;
      };

      await expect(
        downloadFont(
          {
            family: family(),
            styleIds: ["satoshi-regular"],
            projectRoot,
            licenseAcknowledgement: "OFL",
            signal: new AbortController().signal,
          },
          {
            fetch: async () => archiveResponse(regularArchive()),
            clock: () => new Date("2026-07-30T09:00:00.000Z"),
            place,
          },
        ),
      ).rejects.toEqual(
        expect.objectContaining({
          code: "DOWNLOAD_BLOCKED",
          message: expect.stringMatching(/cleanup warning/i),
        }),
      );
      await expect(readFile(firstDestination)).resolves.toEqual(
        Buffer.from(validTtf()),
      );
    },
  );

  it("preserves a publication whose receipt pre-state does not match the caller attempt", async () => {
    const projectRoot = await projectDirectory();
    const destination = await familyDirectoryForTest(
      projectRoot,
      "satoshi",
    );
    const fontPath = path.join(destination, "Satoshi-Regular.ttf");
    await writeFile(fontPath, validTtf());
    let placements = 0;
    const place: typeof atomicPlaceNoReplace = async (options) => {
      placements += 1;
      if (placements === 1) {
        await unlink(options.destinationPath);
        return atomicPlaceNoReplace(options);
      }
      throw new FontshareError(
        "DOWNLOAD_BLOCKED",
        "Injected metadata placement failure.",
      );
    };

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(
      expect.objectContaining({
        code: "DOWNLOAD_BLOCKED",
        message: expect.stringMatching(/cleanup warning/i),
      }),
    );
    await expect(readFile(fontPath)).resolves.toEqual(
      Buffer.from(validTtf()),
    );
  });

  it("fails the final commit sweep when a later placement mutates an earlier font", async () => {
    const projectRoot = await projectDirectory();
    let placements = 0;
    let firstDestination = "";
    const mutation = new TextEncoder().encode("mutated-font");
    const place: typeof atomicPlaceNoReplace = async (options) => {
      const outcome = await atomicPlaceNoReplace(options);
      placements += 1;
      if (placements === 1) {
        firstDestination = options.destinationPath;
      }
      if (placements === 2) {
        await writeFile(firstDestination, mutation);
      }
      return outcome;
    };

    await expect(
      downloadFont(
        {
          family: family({
            styles: [
              family().styles[0]!,
              {
                id: "satoshi-bold",
                name: "Bold",
                weight: 700,
                slant: "normal",
                formats: ["ttf"],
                downloadUrl:
                  "https://api.fontshare.com/v2/fonts/download/satoshi",
              },
            ],
          }),
          styleIds: ["satoshi-regular", "satoshi-bold"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () =>
            archiveResponse(
              regularArchive(validTtf(), [
                {
                  name: "Satoshi-Bold.ttf",
                  bytes: validTtf({
                    styleName: "Bold",
                    weight: 700,
                  }),
                },
              ]),
            ),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    await expect(readFile(firstDestination)).resolves.toEqual(
      Buffer.from(mutation),
    );
    await expect(
      access(
        path.join(
          projectRoot,
          ".fonts",
          "fontshare",
          "satoshi",
          "Satoshi-Bold.ttf",
        ),
      ),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });
});

describe("download operation deadline and redirects", () => {
  it("honors an already-aborted caller signal without fetching", async () => {
    const projectRoot = await projectDirectory();
    const controller = new AbortController();
    controller.abort();
    const fetch = vi.fn<typeof globalThis.fetch>();

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: controller.signal,
        },
        {
          fetch,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("combines the caller signal with an operation-scoped deadline", async () => {
    const projectRoot = await projectDirectory();
    let observedSignal: AbortSignal | undefined;
    const fetch = vi.fn<typeof globalThis.fetch>(
      async (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          observedSignal = init?.signal as AbortSignal;
          observedSignal.addEventListener(
            "abort",
            () => reject(new DOMException("Aborted", "AbortError")),
            { once: true },
          );
        }),
    );
    const operation = downloadFont(
      {
        family: family(),
        styleIds: ["satoshi-regular"],
        projectRoot,
        licenseAcknowledgement: "OFL",
        signal: new AbortController().signal,
      },
      {
        fetch,
        clock: () => new Date("2026-07-30T09:00:00.000Z"),
        deadlineMs: 20,
      },
    );

    await expect(operation).rejects.toEqual(
      expectCode("DOWNLOAD_BLOCKED"),
    );
    expect(observedSignal?.aborted).toBe(true);
  });

  it("passes the operation signal to placement and rolls back publication on a post-place abort", async () => {
    const projectRoot = await projectDirectory();
    const controller = new AbortController();
    let observedSignal: AbortSignal | undefined;
    const place: typeof atomicPlaceNoReplace = async (options) => {
      observedSignal = options.signal;
      const outcome = await atomicPlaceNoReplace(options);
      controller.abort("placement boundary");
      return outcome;
    };

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: controller.signal,
        },
        {
          fetch: async () => archiveResponse(regularArchive()),
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
          place,
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
    expect(observedSignal).toBeInstanceOf(AbortSignal);
    expect(observedSignal).not.toBe(controller.signal);
    expect(observedSignal?.aborted).toBe(true);
    await expect(
      access(
        path.join(
          projectRoot,
          ".fonts",
          "fontshare",
          "satoshi",
          "Satoshi-Regular.ttf",
        ),
      ),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("defaults to denying even canonical download redirects", async () => {
    const projectRoot = await projectDirectory();
    const redirect = archiveResponse(new Uint8Array(), undefined, {
      status: 302,
      headers: {
        location:
          "https://api.fontshare.com/v2/fonts/download/satoshi",
      },
    });

    await expect(
      downloadFont(
        {
          family: family(),
          styleIds: ["satoshi-regular"],
          projectRoot,
          licenseAcknowledgement: "OFL",
          signal: new AbortController().signal,
        },
        {
          fetch: async () => redirect,
          clock: () => new Date("2026-07-30T09:00:00.000Z"),
        },
      ),
    ).rejects.toEqual(expectCode("DOWNLOAD_BLOCKED"));
  });
});

describe("font packaging policy", () => {
  it("always excludes ITF_FFL binaries", () => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "ITF_FFL",
        sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: false,
        exclusionPolicy: "exclude-font-binaries",
        notices: [],
      }),
    ).toEqual({
      includeBinaries: false,
      requiredNotices: [],
      reason:
        "ITF_FFL font binaries must be excluded from redistributed packages.",
    });
  });

  it("blocks OFL bundling when no official notice was supplied", () => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [],
      }).includeBinaries,
    ).toBe(false);
  });

  it("fails closed for self-asserted OFL metadata from an unapproved source", () => {
    expect(() =>
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://catalog.example.test/license",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        evidenceText: "SIL Open Font License 1.1",
        notices: [
          {
            sourceName: "OFL.txt",
            text: "SIL Open Font License 1.1 official notice.",
          },
        ],
      }),
    ).toThrow(expectCode("LICENSE_AMBIGUOUS"));
  });

  it("does not bundle OFL binaries with a placeholder notice", () => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          {
            sourceName: "OFL.txt",
            text:
              "SIL Open Font License 1.1 official bundled notice.",
          },
        ],
      }).includeBinaries,
    ).toBe(false);
  });

  it("does not treat marker-stuffed substitute text as the authoritative OFL", () => {
    const forged = [
      "SIL Open Font License Version 1.1",
      "Permission & Conditions",
      "Permission is hereby granted, free of charge",
      "Font Software",
      "Termination",
      "x".repeat(800),
    ].join("\n");

    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: forged }],
      }).includeBinaries,
    ).toBe(false);
  });

  it("accepts the official OFL placeholder document", () => {
    expect(
      fontPackagingPolicy({
        familyId: "poppins",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: OFL_NOTICE_TEXT }],
      }).includeBinaries,
    ).toBe(true);
  });

  it("accepts an exact OFL document with a real holder and reserved name", () => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          { sourceName: "OFL.txt", text: REAL_HOLDER_OFL_NOTICE },
        ],
      }).includeBinaries,
    ).toBe(true);
  });

  it("does not confuse a legitimate commercial-named holder with extra terms", () => {
    const commercialHolderNotice = REAL_HOLDER_OFL_NOTICE.replace(
      "The Satoshi Project Authors",
      "Commercial Type",
    );
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          { sourceName: "OFL.txt", text: commercialHolderNotice },
        ],
      }).includeBinaries,
    ).toBe(true);
  });

  it("accepts multiple controlled copyright entries on separate lines", () => {
    const multipleHolderNotice = REAL_HOLDER_OFL_NOTICE.replace(
      "Copyright (c) 2017",
      "Copyright (c) 2015 First Project Authors (first@example.test).\nCopyright (c) 2017",
    );
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          { sourceName: "OFL.txt", text: multipleHolderNotice },
        ],
      }).includeBinaries,
    ).toBe(true);
  });

  it("normalizes OFL Unicode, line endings, and trailing whitespace", () => {
    const portableDocument =
      `\uFEFF${REAL_HOLDER_OFL_NOTICE.replace(
        "Satoshi",
        "Ｓａｔｏｓｈｉ",
      ).replace(/\n/g, " \t\r\n")}\r\n\r\n`;

    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          { sourceName: "OFL.txt", text: portableDocument },
        ],
      }).includeBinaries,
    ).toBe(true);
  });

  it("rejects the canonical OFL body when its required preface is missing", () => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: SIL_OFL_1_1_BODY }],
      }).includeBinaries,
    ).toBe(false);
  });

  it("rejects an additional license condition in the OFL preface", () => {
    const withExtraCondition = REAL_HOLDER_OFL_NOTICE.replace(
      "\n\nThis Font Software is licensed",
      "\n\nUse is also restricted to non-commercial projects.\n\nThis Font Software is licensed",
    );

    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          { sourceName: "OFL.txt", text: withExtraCondition },
        ],
      }).includeBinaries,
    ).toBe(false);
  });

  it.each([
    {
      label: "copyright line",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        "(https://example.test/satoshi),",
        "(https://example.test/satoshi), use is restricted to non-commercial projects.",
      ),
    },
    {
      label: "reserved-name continuation",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        'with Reserved Font Name "Satoshi".',
        'with Reserved Font Name "Satoshi"; permission to redistribute is revoked.',
      ),
    },
  ])("rejects conflicting terms smuggled into an OFL $label", ({ notice }) => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: notice }],
      }).includeBinaries,
    ).toBe(false);
  });

  it.each([
    {
      label: "comma-delimited holder condition",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        "The Satoshi Project Authors",
        "The Satoshi Project Authors, personal use only",
      ),
    },
    {
      label: "condition disguised as a reserved name",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        '"Satoshi"',
        '"Satoshi, personal use only"',
      ),
    },
    {
      label: "non-HTTPS contact URL",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        "https://example.test/satoshi",
        "http://example.test/satoshi",
      ),
    },
    {
      label: "comma-delimited contact condition",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        "https://example.test/satoshi",
        "authors@example.test,personal-use-only",
      ),
    },
    {
      label: "comma-separated copyright years",
      notice: REAL_HOLDER_OFL_NOTICE.replace(
        "2017",
        "2017, 2019",
      ),
    },
  ])("rejects an OFL preface with a non-controlled $label", ({ notice }) => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: notice }],
      }).includeBinaries,
    ).toBe(false);
  });

  it("rejects an OFL document with a missing canonical body line", () => {
    const withMissingLine = REAL_HOLDER_OFL_NOTICE.replace(
      "This license becomes null and void if any of the above conditions are\nnot met.",
      "This license becomes null and void if any of the above conditions are",
    );

    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: withMissingLine }],
      }).includeBinaries,
    ).toBe(false);
  });

  it("rejects a long partial OFL assembled from only selected canonical clauses", () => {
    const partial = OFL_NOTICE_TEXT.replace(
      /The OFL allows the licensed fonts[\s\S]*?their derivatives[.]/,
      "This omitted preamble paragraph is replaced by filler. ".repeat(
        30,
      ),
    );
    expect(partial.length).toBeGreaterThan(3_000);

    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [{ sourceName: "OFL.txt", text: partial }],
      }).includeBinaries,
    ).toBe(false);
  });

  it("rejects an OFL document with additional conflicting terms", () => {
    expect(
      fontPackagingPolicy({
        familyId: "satoshi",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          {
            sourceName: "OFL.txt",
            text:
              `${OFL_NOTICE_TEXT}\nAdditional terms: the font may be relicensed.`,
          },
        ],
      }).includeBinaries,
    ).toBe(false);
  });

  it("rejects conflicting terms prepended before an otherwise canonical OFL body", () => {
    expect(
      fontPackagingPolicy({
        familyId: "poppins",
        class: "OFL",
        sourceUrl: "https://openfontlicense.org/",
        retrievedAt: "2026-07-30T09:00:00.000Z",
        redistributable: true,
        exclusionPolicy: "bundle-with-notices",
        notices: [
          {
            sourceName: "OFL.txt",
            text:
              `Additional terms: the font may be relicensed.\n${OFL_NOTICE_TEXT}`,
          },
        ],
      }).includeBinaries,
    ).toBe(false);
  });
});
