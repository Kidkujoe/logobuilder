import { createHash } from "node:crypto";

import { FontshareError } from "../errors.js";

export type FontFormat = "ttf" | "otf" | "woff" | "woff2";

export const MAX_FONT_BINARY_BYTES = 32 * 1024 * 1024;

type ByteRange = Readonly<{ start: number; end: number }>;

const WOFF2_KNOWN_TAGS = Object.freeze([
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
  "prep",
  "CFF ",
  "VORG",
  "EBDT",
  "EBLC",
  "gasp",
  "hdmx",
  "kern",
  "LTSH",
  "PCLT",
  "VDMX",
  "vhea",
  "vmtx",
  "BASE",
  "GDEF",
  "GPOS",
  "GSUB",
  "EBSC",
  "JSTF",
  "MATH",
  "CBDT",
  "CBLC",
  "COLR",
  "CPAL",
  "SVG ",
  "sbix",
  "acnt",
  "avar",
  "bdat",
  "bloc",
  "bsln",
  "cvar",
  "fdsc",
  "feat",
  "fmtx",
  "fvar",
  "gvar",
  "hsty",
  "just",
  "lcar",
  "mort",
  "morx",
  "opbd",
  "prop",
  "trak",
  "Zapf",
  "Silf",
  "Glat",
  "Gloc",
  "Feat",
  "Sill",
]);

function tagValue(tag: string): number {
  return (
    tag.charCodeAt(0) * 0x1000000 +
    tag.charCodeAt(1) * 0x10000 +
    tag.charCodeAt(2) * 0x100 +
    tag.charCodeAt(3)
  );
}

const GLYF_TAG = tagValue("glyf");
const LOCA_TAG = tagValue("loca");
const HMTX_TAG = tagValue("hmtx");

function woff2TransformKind(
  tag: number,
  version: number,
): "null" | "transformed" | undefined {
  if (tag === GLYF_TAG || tag === LOCA_TAG) {
    return version === 0
      ? "transformed"
      : version === 3
        ? "null"
        : undefined;
  }
  if (tag === HMTX_TAG) {
    return version === 0
      ? "null"
      : version === 1
        ? "transformed"
        : undefined;
  }
  return version === 0 ? "null" : undefined;
}

function unsupported(): FontshareError {
  return new FontshareError(
    "UNSUPPORTED_FONT_FORMAT",
    "The font container signature or structure was invalid.",
  );
}

function hasMagic(bytes: Uint8Array, magic: readonly number[]): boolean {
  return magic.every((byte, index) => bytes[index] === byte);
}

function aligned4(value: number): number {
  return Math.ceil(value / 4) * 4;
}

function validRange(
  start: number,
  length: number,
  containerLength: number,
  minimumStart = 0,
): ByteRange | undefined {
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(length) ||
    length < 0 ||
    start < minimumStart ||
    start > containerLength ||
    length > containerLength - start
  ) {
    return undefined;
  }
  return { start, end: start + length };
}

function rangesDoNotOverlap(ranges: readonly ByteRange[]): boolean {
  const sorted = [...ranges]
    .filter((range) => range.end > range.start)
    .sort((left, right) => left.start - right.start);
  return sorted.every(
    (range, index) =>
      index === 0 || range.start >= sorted[index - 1]!.end,
  );
}

function validSfnt(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) {
    return false;
  }
  const header = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const tables = header.getUint16(4);
  const directoryEnd = 12 + tables * 16;
  if (tables < 1 || tables > 4096 || directoryEnd > bytes.byteLength) {
    return false;
  }

  const ranges: ByteRange[] = [];
  const tags = new Set<number>();
  for (let index = 0; index < tables; index += 1) {
    const record = 12 + index * 16;
    const tag = header.getUint32(record);
    const offset = header.getUint32(record + 8);
    const length = header.getUint32(record + 12);
    const range = validRange(
      offset,
      length,
      bytes.byteLength,
      directoryEnd,
    );
    if (
      tags.has(tag) ||
      offset % 4 !== 0 ||
      length === 0 ||
      range === undefined
    ) {
      return false;
    }
    tags.add(tag);
    ranges.push(range);
  }
  return rangesDoNotOverlap(ranges);
}

function optionalBlock(
  offset: number,
  length: number,
  containerLength: number,
  minimumStart: number,
): ByteRange | undefined | false {
  if (offset === 0 && length === 0) {
    return undefined;
  }
  if (offset === 0 || length === 0) {
    return false;
  }
  return validRange(offset, length, containerLength, minimumStart) ?? false;
}

function validWoff(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 44) {
    return false;
  }
  const header = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const length = header.getUint32(8);
  const tables = header.getUint16(12);
  const reserved = header.getUint16(14);
  const totalSfntSize = header.getUint32(16);
  const directoryEnd = 44 + tables * 20;
  if (
    length !== bytes.byteLength ||
    tables < 1 ||
    tables > 4096 ||
    reserved !== 0 ||
    directoryEnd > length
  ) {
    return false;
  }

  const ranges: ByteRange[] = [];
  const tags = new Set<number>();
  let calculatedSfntSize = 12 + tables * 16;
  for (let index = 0; index < tables; index += 1) {
    const record = 44 + index * 20;
    const tag = header.getUint32(record);
    const offset = header.getUint32(record + 4);
    const compressedLength = header.getUint32(record + 8);
    const originalLength = header.getUint32(record + 12);
    const range = validRange(
      offset,
      compressedLength,
      length,
      aligned4(directoryEnd),
    );
    if (
      tags.has(tag) ||
      offset % 4 !== 0 ||
      compressedLength === 0 ||
      originalLength === 0 ||
      compressedLength > originalLength ||
      range === undefined
    ) {
      return false;
    }
    tags.add(tag);
    ranges.push(range);
    calculatedSfntSize += aligned4(originalLength);
  }
  if (
    totalSfntSize !== calculatedSfntSize ||
    !rangesDoNotOverlap(ranges)
  ) {
    return false;
  }

  const dataEnd = Math.max(directoryEnd, ...ranges.map((range) => range.end));
  const metadataOffset = header.getUint32(24);
  const metadataLength = header.getUint32(28);
  const metadataOriginalLength = header.getUint32(32);
  if (
    (metadataOffset === 0 &&
      (metadataLength !== 0 || metadataOriginalLength !== 0)) ||
    (metadataOffset !== 0 &&
      (metadataLength === 0 || metadataOriginalLength === 0))
  ) {
    return false;
  }
  const metadata = optionalBlock(
    metadataOffset,
    metadataLength,
    length,
    dataEnd,
  );
  const privateData = optionalBlock(
    header.getUint32(36),
    header.getUint32(40),
    length,
    dataEnd,
  );
  if (metadata === false || privateData === false) {
    return false;
  }
  const allRanges = [
    ...ranges,
    ...(metadata === undefined ? [] : [metadata]),
    ...(privateData === undefined ? [] : [privateData]),
  ];
  return rangesDoNotOverlap(allRanges);
}

function readUIntBase128(
  bytes: Uint8Array,
  start: number,
): Readonly<{ value: number; next: number }> | undefined {
  let value = 0;
  for (let count = 0; count < 5; count += 1) {
    const index = start + count;
    if (index >= bytes.byteLength) {
      return undefined;
    }
    const current = bytes[index]!;
    if (count === 0 && current === 0x80) {
      return undefined;
    }
    if ((value & 0xfe000000) !== 0) {
      return undefined;
    }
    value = value * 128 + (current & 0x7f);
    if ((current & 0x80) === 0) {
      return { value, next: index + 1 };
    }
  }
  return undefined;
}

function validWoff2(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 48) {
    return false;
  }
  const header = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const length = header.getUint32(8);
  const tables = header.getUint16(12);
  const reserved = header.getUint16(14);
  const totalSfntSize = header.getUint32(16);
  const totalCompressedSize = header.getUint32(20);
  if (
    length !== bytes.byteLength ||
    tables < 1 ||
    tables > 4096 ||
    reserved !== 0 ||
    totalCompressedSize < 1
  ) {
    return false;
  }

  let cursor = 48;
  let calculatedSfntSize = 12 + tables * 16;
  const tags = new Set<number>();
  for (let index = 0; index < tables; index += 1) {
    if (cursor >= length) {
      return false;
    }
    const flags = bytes[cursor++]!;
    const tagIndex = flags & 0x3f;
    const transformVersion = flags >> 6;
    let tag: number;
    if (tagIndex === 0x3f) {
      if (cursor + 4 > length) {
        return false;
      }
      tag = header.getUint32(cursor);
      cursor += 4;
    } else {
      const knownTag = WOFF2_KNOWN_TAGS[tagIndex];
      if (knownTag === undefined) {
        return false;
      }
      tag = tagValue(knownTag);
    }
    if (tags.has(tag)) {
      return false;
    }
    tags.add(tag);

    const original = readUIntBase128(bytes, cursor);
    if (original === undefined || original.value === 0) {
      return false;
    }
    cursor = original.next;
    calculatedSfntSize += aligned4(original.value);

    const transformKind = woff2TransformKind(tag, transformVersion);
    if (transformKind === undefined) {
      return false;
    }
    if (transformKind === "transformed") {
      const transformedLength = readUIntBase128(bytes, cursor);
      if (transformedLength === undefined) {
        return false;
      }
      if (tag === LOCA_TAG && transformedLength.value !== 0) {
        return false;
      }
      cursor = transformedLength.next;
    }
  }
  if (
    totalSfntSize !== calculatedSfntSize ||
    totalCompressedSize > length - cursor
  ) {
    return false;
  }

  const compressedEnd = cursor + totalCompressedSize;
  const metadataOffset = header.getUint32(28);
  const metadataLength = header.getUint32(32);
  const metadataOriginalLength = header.getUint32(36);
  if (
    (metadataOffset === 0 &&
      (metadataLength !== 0 || metadataOriginalLength !== 0)) ||
    (metadataOffset !== 0 &&
      (metadataLength === 0 || metadataOriginalLength === 0))
  ) {
    return false;
  }
  const metadata = optionalBlock(
    metadataOffset,
    metadataLength,
    length,
    compressedEnd,
  );
  const privateData = optionalBlock(
    header.getUint32(40),
    header.getUint32(44),
    length,
    compressedEnd,
  );
  if (metadata === false || privateData === false) {
    return false;
  }
  const trailing = [
    ...(metadata === undefined ? [] : [metadata]),
    ...(privateData === undefined ? [] : [privateData]),
  ];
  if (!rangesDoNotOverlap(trailing)) {
    return false;
  }
  const finalEnd = Math.max(
    compressedEnd,
    ...trailing.map((range) => range.end),
  );
  return finalEnd === length;
}

/**
 * Performs container-level structural validation. This does not validate
 * glyph semantics or decompress WOFF/WOFF2 payloads.
 */
export function detectFontFormat(
  bytes: Uint8Array,
  maxBytes = MAX_FONT_BINARY_BYTES,
): FontFormat {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("Font byte limit must be a positive safe integer");
  }
  if (bytes.byteLength > maxBytes) {
    throw new FontshareError(
      "DOWNLOAD_BLOCKED",
      "The font binary exceeded its byte limit.",
      { maxBytes, receivedBytes: bytes.byteLength },
    );
  }

  if (
    (hasMagic(bytes, [0x00, 0x01, 0x00, 0x00]) ||
      hasMagic(bytes, [0x74, 0x72, 0x75, 0x65])) &&
    validSfnt(bytes)
  ) {
    return "ttf";
  }
  if (
    hasMagic(bytes, [0x4f, 0x54, 0x54, 0x4f]) &&
    validSfnt(bytes)
  ) {
    return "otf";
  }
  if (
    hasMagic(bytes, [0x77, 0x4f, 0x46, 0x46]) &&
    validWoff(bytes)
  ) {
    return "woff";
  }
  if (
    hasMagic(bytes, [0x77, 0x4f, 0x46, 0x32]) &&
    validWoff2(bytes)
  ) {
    return "woff2";
  }
  throw unsupported();
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
