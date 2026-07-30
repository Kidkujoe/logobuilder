import { createHash } from "node:crypto";
import {
  brotliDecompressSync,
  inflateSync,
} from "node:zlib";

import { FontshareError } from "../errors.js";

export type FontFormat = "ttf" | "otf" | "woff" | "woff2";

export const MAX_FONT_BINARY_BYTES = 32 * 1024 * 1024;

type ByteRange = Readonly<{ start: number; end: number }>;
type DecompressionResult = Readonly<{
  buffer: Uint8Array;
  engine: Readonly<{ bytesWritten: number }>;
}>;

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
const HHEA_TAG = tagValue("hhea");
const MAXP_TAG = tagValue("maxp");
const TTCF_TAG = tagValue("ttcf");

type Woff2TransformKind = "null" | "transformed";

type Woff2TableRecord = Readonly<{
  tag: number;
  transformKind: Woff2TransformKind;
  streamOffset: number;
  streamLength: number;
}>;

function woff2TransformKind(
  tag: number,
  version: number,
): Woff2TransformKind | undefined {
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

function zeroFilled(
  bytes: Uint8Array,
  start: number,
  end: number,
): boolean {
  if (start < 0 || end < start || end > bytes.byteLength) {
    return false;
  }
  for (let index = start; index < end; index += 1) {
    if (bytes[index] !== 0) {
      return false;
    }
  }
  return true;
}

function validInflatedTable(
  bytes: Uint8Array,
  start: number,
  end: number,
  expectedLength: number,
): boolean {
  const compressed = bytes.subarray(start, end);
  try {
    const decoded = inflateSync(compressed, {
      info: true,
      maxOutputLength: expectedLength,
    }) as unknown as DecompressionResult;
    return (
      decoded.buffer.byteLength === expectedLength &&
      decoded.engine.bytesWritten === compressed.byteLength
    );
  } catch {
    return false;
  }
}

function decompressBrotliExactly(
  bytes: Uint8Array,
  start: number,
  end: number,
  expectedLength: number,
): Uint8Array | undefined {
  const compressed = bytes.subarray(start, end);
  try {
    const decoded = brotliDecompressSync(compressed, {
      info: true,
      maxOutputLength: expectedLength,
    }) as unknown as DecompressionResult;
    if (
      decoded.buffer.byteLength !== expectedLength ||
      decoded.engine.bytesWritten !== compressed.byteLength
    ) {
      return undefined;
    }
    return decoded.buffer;
  } catch {
    return undefined;
  }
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

function validWoff(bytes: Uint8Array, maxBytes: number): boolean {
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

  const records: Array<
    Readonly<{
      tag: number;
      range: ByteRange;
      compressedLength: number;
      originalLength: number;
    }>
  > = [];
  const tags = new Set<number>();
  let calculatedSfntSize = 12 + tables * 16;
  let previousTag = -1;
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
      tag <= previousTag ||
      offset % 4 !== 0 ||
      compressedLength === 0 ||
      originalLength === 0 ||
      compressedLength > originalLength ||
      range === undefined
    ) {
      return false;
    }
    tags.add(tag);
    previousTag = tag;
    records.push({
      tag,
      range,
      compressedLength,
      originalLength,
    });
    calculatedSfntSize += aligned4(originalLength);
    if (
      !Number.isSafeInteger(calculatedSfntSize) ||
      calculatedSfntSize > maxBytes
    ) {
      return false;
    }
  }
  if (totalSfntSize !== calculatedSfntSize) {
    return false;
  }

  let dataEnd = aligned4(directoryEnd);
  for (const record of [...records].sort(
    (left, right) => left.range.start - right.range.start,
  )) {
    if (record.range.start !== dataEnd) {
      return false;
    }
    if (
      record.compressedLength < record.originalLength &&
      !validInflatedTable(
        bytes,
        record.range.start,
        record.range.end,
        record.originalLength,
      )
    ) {
      return false;
    }
    if (
      record.compressedLength === record.originalLength &&
      record.range.end - record.range.start !== record.originalLength
    ) {
      return false;
    }
    const paddedEnd = aligned4(record.range.end);
    if (
      paddedEnd > length ||
      !zeroFilled(bytes, record.range.end, paddedEnd)
    ) {
      return false;
    }
    dataEnd = paddedEnd;
  }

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

  let finalEnd = dataEnd;
  if (metadata !== undefined) {
    if (metadata.start !== finalEnd) {
      return false;
    }
    finalEnd = metadata.end;
  }
  if (privateData !== undefined) {
    const privateStart = aligned4(finalEnd);
    if (
      privateData.start !== privateStart ||
      !zeroFilled(bytes, finalEnd, privateStart)
    ) {
      return false;
    }
    finalEnd = privateData.end;
  }
  return finalEnd === length;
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

function validWoff2(bytes: Uint8Array, maxBytes: number): boolean {
  if (bytes.byteLength < 48) {
    return false;
  }
  const header = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const length = header.getUint32(8);
  const flavor = header.getUint32(4);
  const tables = header.getUint16(12);
  const reserved = header.getUint16(14);
  const totalSfntSize = header.getUint32(16);
  const totalCompressedSize = header.getUint32(20);
  const minimumSfntSize = 12 + tables * 16;
  if (
    length !== bytes.byteLength ||
    flavor === TTCF_TAG ||
    tables < 1 ||
    tables > 4096 ||
    reserved !== 0 ||
    totalCompressedSize < 1 ||
    totalSfntSize < minimumSfntSize ||
    totalSfntSize % 4 !== 0 ||
    totalSfntSize > maxBytes
  ) {
    return false;
  }

  let cursor = 48;
  let referencedSfntSize = minimumSfntSize;
  let transformedStreamLength = 0;
  const tags = new Set<number>();
  const records: Woff2TableRecord[] = [];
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
    referencedSfntSize += aligned4(original.value);
    if (
      !Number.isSafeInteger(referencedSfntSize) ||
      referencedSfntSize > maxBytes
    ) {
      return false;
    }

    const transformKind = woff2TransformKind(tag, transformVersion);
    if (transformKind === undefined) {
      return false;
    }
    let streamLength = original.value;
    if (transformKind === "transformed") {
      const transformedLength = readUIntBase128(bytes, cursor);
      if (transformedLength === undefined) {
        return false;
      }
      if (
        (tag === LOCA_TAG && transformedLength.value !== 0) ||
        (tag !== LOCA_TAG && transformedLength.value === 0)
      ) {
        return false;
      }
      streamLength = transformedLength.value;
      cursor = transformedLength.next;
    }
    if (
      streamLength > maxBytes - transformedStreamLength
    ) {
      return false;
    }
    records.push({
      tag,
      transformKind,
      streamOffset: transformedStreamLength,
      streamLength,
    });
    transformedStreamLength += streamLength;
  }
  if (
    transformedStreamLength < 1 ||
    totalCompressedSize > length - cursor
  ) {
    return false;
  }

  const glyfIndex = records.findIndex((record) => record.tag === GLYF_TAG);
  const locaIndex = records.findIndex((record) => record.tag === LOCA_TAG);
  if ((glyfIndex === -1) !== (locaIndex === -1)) {
    return false;
  }
  if (glyfIndex !== -1 && locaIndex !== -1) {
    const glyf = records[glyfIndex]!;
    const loca = records[locaIndex]!;
    if (
      glyfIndex >= locaIndex ||
      glyf.transformKind !== loca.transformKind
    ) {
      return false;
    }
  }

  const hmtx = records.find(
    (record) =>
      record.tag === HMTX_TAG &&
      record.transformKind === "transformed",
  );
  if (
    hmtx !== undefined &&
    (glyfIndex === -1 ||
      locaIndex === -1 ||
      !tags.has(HHEA_TAG) ||
      !tags.has(MAXP_TAG))
  ) {
    return false;
  }

  const compressedEnd = cursor + totalCompressedSize;
  const decompressed = decompressBrotliExactly(
    bytes,
    cursor,
    compressedEnd,
    transformedStreamLength,
  );
  if (decompressed === undefined) {
    return false;
  }
  if (hmtx !== undefined) {
    const flags = decompressed[hmtx.streamOffset];
    if (
      flags === undefined ||
      flags === 0 ||
      (flags & 0xfc) !== 0
    ) {
      return false;
    }
  }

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
  if (metadata === undefined && privateData === undefined) {
    if (compressedEnd === length) {
      return true;
    }
    const paddedEnd = aligned4(compressedEnd);
    return (
      paddedEnd === length &&
      zeroFilled(bytes, compressedEnd, paddedEnd)
    );
  }

  let finalEnd = compressedEnd;
  if (metadata !== undefined) {
    const metadataStart = aligned4(finalEnd);
    if (
      metadata.start !== metadataStart ||
      !zeroFilled(bytes, finalEnd, metadataStart)
    ) {
      return false;
    }
    finalEnd = metadata.end;
  }
  if (privateData !== undefined) {
    const privateStart = aligned4(finalEnd);
    if (
      privateData.start !== privateStart ||
      !zeroFilled(bytes, finalEnd, privateStart)
    ) {
      return false;
    }
    finalEnd = privateData.end;
  }
  return finalEnd === length;
}

/**
 * Performs bounded container-level structural validation only. Callers that
 * require a renderable font must additionally use a semantic font decoder.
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
    validWoff(bytes, MAX_FONT_BINARY_BYTES)
  ) {
    return "woff";
  }
  if (
    hasMagic(bytes, [0x77, 0x4f, 0x46, 0x32]) &&
    validWoff2(bytes, MAX_FONT_BINARY_BYTES)
  ) {
    return "woff2";
  }
  throw unsupported();
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
