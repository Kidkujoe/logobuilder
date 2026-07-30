import { createHash, randomUUID } from "node:crypto";
import {
  constants,
  type Stats,
} from "node:fs";
import {
  lstat,
  mkdir,
  open,
  readFile,
  realpath,
  unlink,
} from "node:fs/promises";
import path from "node:path";

import * as fontkit from "fontkit";
import { z } from "zod";
import * as yauzl from "yauzl";

import { FontshareError } from "../errors.js";
import {
  DownloadProvenanceSchema,
  DownloadFontResultSchema,
  LicenseClassSchema,
  LicenseEvidenceSchema,
  RetrievedAtSchema,
  type DownloadFontResult,
  type DownloadedFile,
  type FontFamily,
  type FontStyle,
  type LicenseClass,
} from "../schemas.js";
import {
  DEFAULT_ARCHIVE_LIMITS,
  validateArchiveManifest,
  type ArchiveEntry,
  type ArchiveLimits,
} from "./archive-safety.js";
import {
  MAX_FONT_BINARY_BYTES,
  detectFontFormat,
  sha256,
  type FontFormat,
} from "./font-safety.js";
import {
  assertAllowedFontshareUrl,
  assertAllowedRedirect,
  readLimitedBody,
  type RedirectPolicy,
} from "./network-safety.js";
import {
  atomicPlaceNoReplace,
  checkNoOverwrite,
  type AtomicPlacementOptions,
} from "./overwrite-safety.js";
import {
  assertCanonicalExistingRoot,
  pathImplementationForRoot,
  resolveInsideProject,
  validateRelativeProjectPath,
} from "./path-safety.js";

export const DEFAULT_DOWNLOAD_DEADLINE_MS = 30_000;
export const MAX_DOWNLOAD_BYTES = 64 * 1024 * 1024;
const MAX_REDIRECT_HOPS = 3;
const MAX_NOTICE_BYTES = 1024 * 1024;

const NoticeSchema = z
  .object({
    sourceName: z.string().trim().min(1),
    text: z.string().trim().min(1),
  })
  .strict();

export const LicenseMetadataSchema = z
  .object({
    familyId: z.string().trim().min(1),
    class: LicenseClassSchema.exclude(["AMBIGUOUS"]),
    sourceUrl: z.string().url().refine((value) => {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }),
    retrievedAt: RetrievedAtSchema,
    redistributable: z.boolean(),
    exclusionPolicy: z.enum([
      "bundle-with-notices",
      "exclude-font-binaries",
    ]),
    evidenceText: z.string().trim().min(1).optional(),
    notices: z.array(NoticeSchema),
  })
  .strict()
  .superRefine((metadata, context) => {
    const ofl = metadata.class === "OFL";
    if (
      metadata.redistributable !== ofl ||
      metadata.exclusionPolicy !==
        (ofl ? "bundle-with-notices" : "exclude-font-binaries")
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["exclusionPolicy"],
        message: "license packaging policy must match its class",
      });
    }
  });

export type LicenseMetadata = z.infer<typeof LicenseMetadataSchema>;

export type DownloadFontRequest = Readonly<{
  family: FontFamily;
  styleIds: readonly string[];
  projectRoot: string;
  destination?: string;
  licenseAcknowledgement: LicenseClass;
  signal: AbortSignal;
}>;

export type DownloadFontDependencies = Readonly<{
  fetch: typeof fetch;
  clock: () => Date;
  deadlineMs?: number;
  maxDownloadBytes?: number;
  archiveLimits?: ArchiveLimits;
  redirectPolicy?: RedirectPolicy;
  place?: (
    options: AtomicPlacementOptions,
  ) => Promise<"placed" | "already-present">;
}>;

export type FontSemanticSummary = Readonly<{
  familyName: string;
  subfamilyName: string;
  postscriptName: string;
  glyphCount: number;
  characterCount: number;
}>;

export type FontPackagingPolicy = Readonly<{
  includeBinaries: boolean;
  requiredNotices: string[];
  reason: string;
}>;

type ExtractedFile = Readonly<{
  archiveName: string;
  bytes: Uint8Array;
}>;

type SelectedFont = ExtractedFile &
  Readonly<{
    outputName: string;
    format: FontFormat;
    styleId: string;
  }>;

type Stage = Readonly<{
  path: string;
  destinationPath: string;
  hash: string;
  bytes: number;
  identity: Stats;
}>;

type PlacedFile = Readonly<{
  path: string;
  hash: string;
  identity: Stats;
}>;

function blocked(
  message: string,
  details: Readonly<Record<string, unknown>> = {},
): FontshareError {
  return new FontshareError("DOWNLOAD_BLOCKED", message, details);
}

function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error
    ? (error as { code?: unknown }).code
    : undefined;
}

function isMissing(error: unknown): boolean {
  return errorCode(error) === "ENOENT";
}

function sameIdentity(left: Stats, right: Stats): boolean {
  return (
    left.dev === right.dev &&
    left.ino === right.ino &&
    left.size === right.size &&
    left.mtimeMs === right.mtimeMs &&
    left.ctimeMs === right.ctimeMs &&
    left.isFile() &&
    right.isFile()
  );
}

function sameInode(left: Stats, right: Stats): boolean {
  return (
    left.dev === right.dev &&
    left.ino === right.ino &&
    left.size === right.size &&
    left.isFile() &&
    right.isFile()
  );
}

function checkedPositiveInteger(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${label} must be a positive safe integer`);
  }
  return value;
}

function normalizeFamilyName(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (normalized === "") {
    throw new FontshareError(
      "UNSAFE_PATH",
      "The family name could not form a safe destination.",
    );
  }
  return normalized;
}

function comparisonToken(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function styleMatchesFile(style: FontStyle, archiveName: string): boolean {
  const basename = path.posix.basename(
    archiveName,
    path.posix.extname(archiveName),
  );
  const candidate = comparisonToken(basename);
  const familyPrefix = comparisonToken(style.id).replace(
    comparisonToken(style.name),
    "",
  );
  const styleId = comparisonToken(style.id);
  const styleName = comparisonToken(style.name);
  return (
    candidate.includes(styleId) ||
    (styleName !== "" &&
      candidate.includes(styleName) &&
      (familyPrefix === "" || candidate.includes(familyPrefix)))
  );
}

function expectedSemanticStyle(style: FontStyle): string {
  const name = comparisonToken(style.name);
  if (
    style.slant === "italic" &&
    !name.includes("italic")
  ) {
    return `${name}italic`;
  }
  if (
    style.slant === "oblique" &&
    !name.includes("oblique")
  ) {
    return `${name}oblique`;
  }
  return name;
}

/**
 * Performs bounded container validation and then forces fontkit's lazy
 * semantic decoding of names, cmap data, a glyph, and its outline.
 */
export function validateFontSemantics(
  bytes: Uint8Array,
): FontSemanticSummary {
  detectFontFormat(bytes);
  try {
    const font = fontkit.create(Buffer.from(bytes));
    if (!("familyName" in font)) {
      throw new Error("font collections are not accepted");
    }
    const familyName = font.familyName;
    const subfamilyName = font.subfamilyName;
    const postscriptName = font.postscriptName;
    const glyphCount = font.numGlyphs;
    const characterSet = font.characterSet;
    if (
      typeof familyName !== "string" ||
      familyName.trim() === "" ||
      typeof subfamilyName !== "string" ||
      subfamilyName.trim() === "" ||
      typeof postscriptName !== "string" ||
      postscriptName.trim() === "" ||
      !Number.isSafeInteger(glyphCount) ||
      glyphCount < 1 ||
      !Array.isArray(characterSet) ||
      characterSet.length < 1
    ) {
      throw new Error("required semantic font data was absent");
    }
    const glyphId = glyphCount > 1 ? 1 : 0;
    const glyph = font.getGlyph(glyphId);
    void glyph.advanceWidth;
    void glyph.path.toSVG();
    return Object.freeze({
      familyName,
      subfamilyName,
      postscriptName,
      glyphCount,
      characterCount: characterSet.length,
    });
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw new FontshareError(
      "UNSUPPORTED_FONT_FORMAT",
      "The font container could not be semantically decoded.",
    );
  }
}

export function fontPackagingPolicy(
  input: LicenseMetadata,
): FontPackagingPolicy {
  const metadata = LicenseMetadataSchema.parse(input);
  if (metadata.class === "ITF_FFL") {
    return Object.freeze({
      includeBinaries: false,
      requiredNotices: [],
      reason:
        "ITF_FFL font binaries must be excluded from redistributed packages.",
    });
  }
  const requiredNotices = metadata.notices
    .map((notice) => notice.sourceName)
    .sort((left, right) => left.localeCompare(right, "en"));
  return Object.freeze({
    includeBinaries: requiredNotices.length > 0,
    requiredNotices,
    reason:
      requiredNotices.length > 0
        ? "OFL binaries may be bundled only with official notices."
        : "OFL binaries require an official notice before bundling.",
  });
}

function selectStyles(request: DownloadFontRequest): {
  styles: FontStyle[];
  downloadUrl: string;
} {
  if (request.family.license.class === "AMBIGUOUS") {
    throw new FontshareError(
      "LICENSE_AMBIGUOUS",
      "Downloading requires unambiguous verified license evidence.",
      {
        familyId: request.family.id,
        licenseClass: request.family.license.class,
      },
    );
  }
  if (
    request.licenseAcknowledgement !== request.family.license.class
  ) {
    throw blocked(
      "The acknowledgement must exactly match the verified license class.",
      {
        familyId: request.family.id,
        licenseClass: request.family.license.class,
      },
    );
  }
  if (
    request.styleIds.length === 0 ||
    new Set(request.styleIds).size !== request.styleIds.length
  ) {
    throw new FontshareError(
      "STYLE_NOT_FOUND",
      "At least one unique font style must be explicitly selected.",
      { familyId: request.family.id },
    );
  }
  const styles = request.styleIds.map((styleId) => {
    const style = request.family.styles.find(
      (candidate) => candidate.id === styleId,
    );
    if (style === undefined) {
      throw new FontshareError(
        "STYLE_NOT_FOUND",
        "The explicitly selected font style is unavailable.",
        { familyId: request.family.id, styleId },
      );
    }
    return style;
  });
  const expectedUrl =
    `https://api.fontshare.com/v2/fonts/download/${request.family.id}`;
  if (
    !styles.every((style) => style.downloadUrl === expectedUrl)
  ) {
    throw new FontshareError(
      "DOWNLOAD_NOT_OFFICIAL",
      "No exact family-scoped official download URL was verified.",
      { familyId: request.family.id },
    );
  }
  try {
    return {
      styles,
      downloadUrl: assertAllowedFontshareUrl(expectedUrl),
    };
  } catch {
    throw new FontshareError(
      "DOWNLOAD_NOT_OFFICIAL",
      "No exact family-scoped official download URL was verified.",
      { familyId: request.family.id },
    );
  }
}

function operationSignal(
  callerSignal: AbortSignal,
  deadlineMs: number,
): Readonly<{
  signal: AbortSignal;
  dispose: () => void;
}> {
  if (!(callerSignal instanceof AbortSignal)) {
    throw blocked("A caller AbortSignal is required.");
  }
  const controller = new AbortController();
  const forwardAbort = () => controller.abort(callerSignal.reason);
  callerSignal.addEventListener("abort", forwardAbort, { once: true });
  if (callerSignal.aborted) {
    forwardAbort();
  }
  const timeout = setTimeout(
    () => controller.abort(new DOMException("Deadline", "AbortError")),
    checkedPositiveInteger(deadlineMs, "Download deadline"),
  );
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timeout);
      callerSignal.removeEventListener("abort", forwardAbort);
    },
  };
}

async function fetchArchive(
  initialUrl: string,
  dependencies: DownloadFontDependencies,
  signal: AbortSignal,
  maxDownloadBytes: number,
): Promise<Readonly<{ body: Uint8Array; sourceUrl: string }>> {
  let current = assertAllowedFontshareUrl(initialUrl);
  const visited = new Set<string>();
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    if (signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
    if (visited.has(current)) {
      throw blocked("The download redirect chain looped.");
    }
    visited.add(current);
    let response: Response;
    try {
      response = await dependencies.fetch(current, {
        method: "GET",
        headers: { accept: "application/zip" },
        redirect: "manual",
        signal,
      });
    } catch {
      throw blocked("The official download request was aborted or failed.");
    }
    if (response.url !== current) {
      await response.body?.cancel().catch(() => undefined);
      throw blocked(
        "The download response URL differed from its validated request.",
      );
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel().catch(() => undefined);
      if (location === null || hop === MAX_REDIRECT_HOPS) {
        throw blocked("The download redirect chain was invalid.");
      }
      current = assertAllowedRedirect(
        current,
        location,
        dependencies.redirectPolicy,
      );
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw blocked("The official download endpoint returned an error.");
    }
    const contentType =
      response.headers.get("content-type")?.split(";", 1)[0]?.trim() ?? "";
    if (
      contentType !== "application/zip" &&
      contentType !== "application/octet-stream"
    ) {
      await response.body?.cancel().catch(() => undefined);
      throw blocked("The official download did not return a ZIP archive.");
    }
    return {
      body: await readLimitedBody(response, maxDownloadBytes, signal),
      sourceUrl: current,
    };
  }
  throw blocked("The download redirect chain exceeded its hop limit.");
}

function entryKind(entry: yauzl.Entry): ArchiveEntry["kind"] {
  const host = entry.versionMadeBy >>> 8;
  const encodedMode = entry.externalFileAttributes >>> 16;
  const mode = host === 3 || host === 19 ? encodedMode : 0;
  if (host !== 3 && host !== 19 && (encodedMode & 0o170000) !== 0) {
    return "hardlink";
  }
  const type = mode & 0o170000;
  if (type === 0o120000) return "symlink";
  if (type === 0o060000 || type === 0o020000) return "device";
  if (type !== 0 && type !== 0o040000 && type !== 0o100000) {
    return "hardlink";
  }
  return entry.fileName.endsWith("/") || type === 0o040000
    ? "directory"
    : "file";
}

async function readEntry(
  zipFile: yauzl.ZipFile,
  entry: yauzl.Entry,
  limits: ArchiveLimits,
  total: { bytes: number },
  signal: AbortSignal,
): Promise<Uint8Array> {
  const stream = await zipFile.openReadStreamPromise(entry);
  const chunks: Buffer[] = [];
  let entryBytes = 0;
  const abort = () => stream.destroy(new DOMException("Aborted", "AbortError"));
  signal.addEventListener("abort", abort, { once: true });
  try {
    for await (const rawChunk of stream) {
      if (signal.aborted) {
        throw blocked("The archive extraction was aborted.");
      }
      const chunk = Buffer.from(rawChunk as Uint8Array);
      entryBytes += chunk.byteLength;
      total.bytes += chunk.byteLength;
      const ratio =
        entry.compressedSize === 0
          ? entryBytes === 0
            ? 1
            : Number.POSITIVE_INFINITY
          : entryBytes / entry.compressedSize;
      if (
        entryBytes > limits.maxEntryBytes ||
        total.bytes > limits.maxTotalBytes ||
        ratio > limits.maxCompressionRatio
      ) {
        stream.destroy();
        throw blocked(
          "The archive exceeded an actual extraction safety limit.",
        );
      }
      chunks.push(chunk);
    }
  } catch (error) {
    if (error instanceof FontshareError) throw error;
    throw blocked("A ZIP entry could not be safely decompressed.");
  } finally {
    signal.removeEventListener("abort", abort);
  }
  if (entryBytes !== entry.uncompressedSize) {
    throw blocked(
      "A ZIP entry's actual decompressed size did not match its metadata.",
    );
  }
  return Buffer.concat(chunks, entryBytes);
}

async function extractArchive(
  bytes: Uint8Array,
  limits: ArchiveLimits,
  signal: AbortSignal,
): Promise<ExtractedFile[]> {
  let zipFile: yauzl.ZipFile | undefined;
  try {
    zipFile = await yauzl.fromBufferPromise(Buffer.from(bytes), {
      lazyEntries: true,
      decodeStrings: true,
      validateEntrySizes: true,
      strictFileNames: true,
    });
    if (zipFile.entryCount > limits.maxEntries) {
      throw blocked("The archive contains too many entries.");
    }
    const entries: yauzl.Entry[] = [];
    const manifest: ArchiveEntry[] = [];
    for await (const entry of zipFile.eachEntry()) {
      const kind = entryKind(entry);
      entries.push(entry);
      manifest.push({
        name: entry.fileName,
        kind,
        compressedSize: entry.compressedSize,
        uncompressedSize: entry.uncompressedSize,
      });
    }
    const validated = validateArchiveManifest(manifest, limits);
    const total = { bytes: 0 };
    const extracted: ExtractedFile[] = [];
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index]!;
      if (validated[index]!.kind === "directory") continue;
      extracted.push({
        archiveName: validated[index]!.normalizedName,
        bytes: await readEntry(zipFile, entry, limits, total, signal),
      });
    }
    return extracted;
  } catch (error) {
    if (error instanceof FontshareError) throw error;
    throw blocked("The official ZIP archive was malformed or unsafe.");
  } finally {
    zipFile?.close();
  }
}

function isNoticeName(name: string): boolean {
  const basename = path.posix.basename(name);
  return (
    (/^(?:ofl|license|licence|notice)$/i.test(basename) ||
      /^(?:ofl|license|licence|notice)(?:[-_ ].*)?\.(?:txt|md)$/i.test(
        basename,
      )) &&
    !basename.includes("\0")
  );
}

function parseNotice(file: ExtractedFile): LicenseMetadata["notices"][number] {
  if (file.bytes.byteLength > MAX_NOTICE_BYTES) {
    throw blocked("A bundled license notice exceeded its byte limit.");
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true })
      .decode(file.bytes)
      .trim();
  } catch {
    throw blocked("A bundled license notice was not valid UTF-8 text.");
  }
  if (text === "" || text.includes("\0")) {
    throw blocked("A bundled license notice was empty or invalid.");
  }
  return { sourceName: path.posix.basename(file.archiveName), text };
}

function classifyExtractedFiles(
  files: readonly ExtractedFile[],
  styles: readonly FontStyle[],
  familyName: string,
): Readonly<{
  selected: SelectedFont[];
  notices: LicenseMetadata["notices"];
}> {
  const selected: SelectedFont[] = [];
  const notices: LicenseMetadata["notices"] = [];
  const matchedStyles = new Set<string>();
  for (const file of files) {
    const extension = path.posix
      .extname(file.archiveName)
      .slice(1)
      .toLowerCase();
    if (
      extension === "ttf" ||
      extension === "otf" ||
      extension === "woff" ||
      extension === "woff2"
    ) {
      const format = detectFontFormat(file.bytes);
      const semantics = validateFontSemantics(file.bytes);
      if (
        comparisonToken(semantics.familyName) !==
        comparisonToken(familyName)
      ) {
        throw blocked(
          "A decoded font did not belong to the requested family.",
        );
      }
      if (format !== extension) {
        throw blocked(
          "A font container did not match its archive extension.",
          { format },
        );
      }
      const matches = styles.filter((style) =>
        styleMatchesFile(style, file.archiveName),
      );
      if (matches.length > 1) {
        throw blocked("A font file ambiguously matched multiple styles.");
      }
      if (matches.length === 1) {
        const style = matches[0]!;
        const semanticStyle = comparisonToken(semantics.subfamilyName);
        if (semanticStyle !== expectedSemanticStyle(style)) {
          throw blocked(
            "A decoded font did not match the requested style.",
            { styleId: style.id },
          );
        }
        const outputName = path.posix.basename(file.archiveName);
        if (
          selected.some(
            (candidate) =>
              candidate.outputName.normalize("NFC").toLowerCase() ===
              outputName.normalize("NFC").toLowerCase(),
          )
        ) {
          throw blocked("Selected font output names collided.");
        }
        selected.push({
          ...file,
          outputName,
          format,
          styleId: style.id,
        });
        matchedStyles.add(style.id);
      }
      continue;
    }
    if (isNoticeName(file.archiveName)) {
      notices.push(parseNotice(file));
      continue;
    }
    throw blocked("The archive contained an unexpected non-font file.");
  }
  const missing = styles.find((style) => !matchedStyles.has(style.id));
  if (missing !== undefined) {
    throw new FontshareError(
      "STYLE_NOT_FOUND",
      "The selected style was absent from the official archive.",
      { styleId: missing.id },
    );
  }
  selected.sort((left, right) => {
    const styleOrder =
      styles.findIndex((style) => style.id === left.styleId) -
      styles.findIndex((style) => style.id === right.styleId);
    return styleOrder === 0
      ? left.outputName.localeCompare(right.outputName, "en")
      : styleOrder;
  });
  notices.sort((left, right) =>
    left.sourceName.localeCompare(right.sourceName, "en"),
  );
  return { selected, notices };
}

async function ensureSafeDirectory(
  projectRoot: string,
  requestedPath: string,
): Promise<string> {
  const safe = await resolveInsideProject(projectRoot, requestedPath);
  const implementation = pathImplementationForRoot(projectRoot);
  const segments = safe.relativePath.split(implementation.sep);
  let current = projectRoot;
  for (const segment of segments) {
    current = implementation.join(current, segment);
    try {
      await mkdir(current);
    } catch (error) {
      if (errorCode(error) !== "EEXIST") throw error;
    }
    const stat = await lstat(current);
    const canonical = await realpath(current);
    const equal =
      implementation === path.win32
        ? canonical.toLowerCase() === current.toLowerCase()
        : canonical === current;
    if (!stat.isDirectory() || stat.isSymbolicLink() || !equal) {
      throw new FontshareError(
        "UNSAFE_PATH",
        "The destination contains a filesystem link or non-directory.",
      );
    }
  }
  return current;
}

async function createStage(
  destinationDirectory: string,
  destinationPath: string,
  bytes: Uint8Array,
): Promise<Stage> {
  const stagePath = path.join(
    destinationDirectory,
    `.fontshare-stage-${randomUUID()}`,
  );
  const handle = await open(
    stagePath,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL,
    0o600,
  );
  let failure: unknown;
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } catch (error) {
    failure = error;
  }
  try {
    await handle.close();
  } catch (error) {
    failure ??= error;
  }
  if (failure !== undefined) {
    await unlink(stagePath).catch(() => undefined);
    throw blocked("A staged download file could not be safely written.");
  }
  return {
    path: stagePath,
    destinationPath,
    hash: sha256(bytes),
    bytes: bytes.byteLength,
    identity: await lstat(stagePath),
  };
}

async function cleanupStage(stage: Stage): Promise<void> {
  try {
    const current = await lstat(stage.path);
    if (sameIdentity(stage.identity, current)) {
      await unlink(stage.path);
    }
  } catch (error) {
    if (!isMissing(error)) {
      throw blocked(
        "Stage cleanup stopped because its filesystem identity changed.",
      );
    }
  }
}

async function rollbackPlaced(file: PlacedFile): Promise<void> {
  try {
    const before = await lstat(file.path);
    if (!sameIdentity(file.identity, before)) return;
    const bytes = await readFile(file.path);
    const after = await lstat(file.path);
    if (
      sameIdentity(before, after) &&
      createHash("sha256").update(bytes).digest("hex") === file.hash
    ) {
      await unlink(file.path);
    }
  } catch (error) {
    if (!isMissing(error)) {
      throw blocked(
        "Rollback stopped because a placed file changed identity.",
      );
    }
  }
}

function metadataBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

async function readExistingJson(filePath: string): Promise<unknown> {
  const before = await lstat(filePath);
  if (
    !before.isFile() ||
    before.isSymbolicLink() ||
    before.size > MAX_NOTICE_BYTES
  ) {
    throw new Error("existing metadata was not a bounded regular file");
  }
  const handle = await open(
    filePath,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
  );
  let bytes: Buffer | undefined;
  let failure: unknown;
  try {
    const opened = await handle.stat();
    if (!sameIdentity(before, opened)) {
      throw new Error("existing metadata changed while opening");
    }
    bytes = await handle.readFile();
    const after = await handle.stat();
    if (
      bytes.byteLength > MAX_NOTICE_BYTES ||
      !sameIdentity(opened, after)
    ) {
      throw new Error("existing metadata changed while reading");
    }
  } catch (error) {
    failure = error;
  }
  try {
    await handle.close();
  } catch (error) {
    failure ??= error;
  }
  if (failure !== undefined || bytes === undefined) {
    throw failure ?? new Error("existing metadata could not be read");
  }
  return JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes),
  );
}

function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function stableLicenseEvidence(
  license: FontFamily["license"],
): Readonly<Record<string, unknown>> {
  return {
    class: license.class,
    sourceUrl: license.sourceUrl,
    ambiguous: license.ambiguous,
    redistributable: license.redistributable,
    evidenceText: license.evidenceText,
  };
}

function downloadWarnings(metadata: LicenseMetadata): string[] {
  return metadata.class === "ITF_FFL"
    ? [
        "ITF_FFL font binaries are for local use and must be excluded from redistributed packages.",
      ]
    : metadata.notices.length === 0
      ? [
          "No official OFL notice was present, so packaging remains blocked.",
        ]
      : [];
}

async function existingCompleteDownload(options: Readonly<{
  destination: string;
  request: DownloadFontRequest;
  styles: readonly FontStyle[];
  sourceUrl: string;
  files: readonly DownloadedFile[];
  notices: LicenseMetadata["notices"];
}>): Promise<DownloadFontResult | undefined> {
  try {
    const provenance = DownloadProvenanceSchema.parse(
      await readExistingJson(
        path.join(options.destination, "provenance.json"),
      ),
    );
    const license = LicenseMetadataSchema.parse(
      await readExistingJson(path.join(options.destination, "license.json")),
    );
    const expectedPolicy =
      options.request.family.license.class === "OFL"
        ? "bundle-with-notices"
        : "exclude-font-binaries";
    if (
      provenance.familyId !== options.request.family.id ||
      provenance.familyName !== options.request.family.name ||
      provenance.sourceUrl !== options.sourceUrl ||
      provenance.provider !== options.request.family.provider ||
      !sameJson(
        provenance.styleIds,
        options.styles.map((style) => style.id),
      ) ||
      !sameJson(provenance.files, options.files) ||
      !sameJson(
        stableLicenseEvidence(provenance.license),
        stableLicenseEvidence(options.request.family.license),
      ) ||
      license.familyId !== options.request.family.id ||
      license.class !== options.request.family.license.class ||
      license.sourceUrl !== options.request.family.license.sourceUrl ||
      license.redistributable !==
        (options.request.family.license.class === "OFL") ||
      license.exclusionPolicy !== expectedPolicy ||
      license.evidenceText !==
        options.request.family.license.evidenceText ||
      !sameJson(license.notices, options.notices)
    ) {
      return undefined;
    }
    for (const file of options.files) {
      if (
        (await checkNoOverwrite(
          path.join(options.destination, file.relativePath),
          file.hash.value.toLowerCase(),
          MAX_FONT_BINARY_BYTES,
        )) !== "already-present"
      ) {
        return undefined;
      }
    }
    return DownloadFontResultSchema.parse({
      destination: options.destination,
      files: provenance.files,
      provenance,
      redistributable: license.redistributable,
      alreadyPresent: true,
      warnings: downloadWarnings(license),
    });
  } catch {
    return undefined;
  }
}

export async function downloadFont(
  request: DownloadFontRequest,
  dependencies: DownloadFontDependencies,
): Promise<DownloadFontResult> {
  const signalOwner = operationSignal(
    request.signal,
    dependencies.deadlineMs ?? DEFAULT_DOWNLOAD_DEADLINE_MS,
  );
  const limits = dependencies.archiveLimits ?? DEFAULT_ARCHIVE_LIMITS;
  const place = dependencies.place ?? atomicPlaceNoReplace;
  const stages: Stage[] = [];
  const placed: PlacedFile[] = [];
  try {
    if (signalOwner.signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
    const projectRoot = await assertCanonicalExistingRoot(
      request.projectRoot,
    );
    const { styles, downloadUrl } = selectStyles(request);
    const archive = await fetchArchive(
      downloadUrl,
      dependencies,
      signalOwner.signal,
      checkedPositiveInteger(
        dependencies.maxDownloadBytes ?? MAX_DOWNLOAD_BYTES,
        "Download byte limit",
      ),
    );
    const extracted = await extractArchive(
      archive.body,
      limits,
      signalOwner.signal,
    );
    const classified = classifyExtractedFiles(
      extracted,
      styles,
      request.family.name,
    );
    const relativeDestination =
      request.destination ??
      path.join(
        ".fonts",
        "fontshare",
        normalizeFamilyName(request.family.name),
      );
    validateRelativeProjectPath(
      pathImplementationForRoot(projectRoot),
      relativeDestination,
    );
    const destination = await ensureSafeDirectory(
      projectRoot,
      relativeDestination,
    );
    const files: DownloadedFile[] = classified.selected.map((font) => ({
      relativePath: font.outputName,
      format: font.format,
      bytes: font.bytes.byteLength,
      hash: { algorithm: "sha256", value: sha256(font.bytes) },
    }));
    const existing = await existingCompleteDownload({
      destination,
      request,
      styles,
      sourceUrl: archive.sourceUrl,
      files,
      notices: classified.notices,
    });
    if (existing !== undefined) return existing;
    const downloadedAt = dependencies.clock().toISOString();
    if (Number.isNaN(Date.parse(downloadedAt))) {
      throw blocked("The injected download clock returned an invalid date.");
    }
    const licenseEvidence = LicenseEvidenceSchema.parse(
      request.family.license,
    );
    const provenance = {
      familyId: request.family.id,
      familyName: request.family.name,
      styleIds: styles.map((style) => style.id),
      sourceUrl: archive.sourceUrl,
      provider: request.family.provider,
      downloadedAt,
      license: licenseEvidence,
      files,
    };
    const licenseMetadata = LicenseMetadataSchema.parse({
      familyId: request.family.id,
      class: request.family.license.class,
      sourceUrl: request.family.license.sourceUrl,
      retrievedAt:
        request.family.license.retrievedAt ??
        request.family.retrievedAt,
      redistributable: request.family.license.class === "OFL",
      exclusionPolicy:
        request.family.license.class === "OFL"
          ? "bundle-with-notices"
          : "exclude-font-binaries",
      ...(request.family.license.evidenceText === undefined
        ? {}
        : { evidenceText: request.family.license.evidenceText }),
      notices: classified.notices,
    });
    const stagedValues = [
      ...classified.selected.map((font) => ({
        name: font.outputName,
        bytes: font.bytes,
        maxBytes: MAX_FONT_BINARY_BYTES,
      })),
      {
        name: "provenance.json",
        bytes: metadataBytes(provenance),
        maxBytes: MAX_NOTICE_BYTES,
      },
      {
        name: "license.json",
        bytes: metadataBytes(licenseMetadata),
        maxBytes: MAX_NOTICE_BYTES,
      },
    ];
    for (const value of stagedValues) {
      if (signalOwner.signal.aborted) {
        throw blocked("The download operation was aborted.");
      }
      stages.push(
        await createStage(
          destination,
          path.join(destination, value.name),
          value.bytes,
        ),
      );
    }
    let allAlreadyPresent = true;
    for (let index = 0; index < stages.length; index += 1) {
      if (signalOwner.signal.aborted) {
        throw blocked("The download operation was aborted.");
      }
      const stage = stages[index]!;
      const outcome = await place({
        projectRoot,
        stagedPath: stage.path,
        destinationPath: stage.destinationPath,
        expectedHash: stage.hash,
        maxBytes: stagedValues[index]!.maxBytes,
      });
      const verified = await checkNoOverwrite(
        stage.destinationPath,
        stage.hash,
        stagedValues[index]!.maxBytes,
      );
      if (verified !== "already-present") {
        throw blocked(
          "A placement result did not identify a verified destination file.",
        );
      }
      if (outcome === "placed") {
        const finalIdentity = await lstat(stage.destinationPath);
        if (!sameInode(stage.identity, finalIdentity)) {
          throw blocked(
            "A newly placed file changed identity before it could be recorded.",
          );
        }
        allAlreadyPresent = false;
        placed.push({
          path: stage.destinationPath,
          hash: stage.hash,
          identity: finalIdentity,
        });
      }
    }
    return DownloadFontResultSchema.parse({
      destination,
      files,
      provenance,
      redistributable: request.family.license.class === "OFL",
      alreadyPresent: allAlreadyPresent,
      warnings:
        downloadWarnings(licenseMetadata),
    });
  } catch (error) {
    let rollbackFailure: unknown;
    for (const file of [...placed].reverse()) {
      try {
        await rollbackPlaced(file);
      } catch (caught) {
        rollbackFailure ??= caught;
      }
    }
    if (rollbackFailure !== undefined) throw rollbackFailure;
    if (error instanceof FontshareError) throw error;
    throw blocked("The font download failed closed.");
  } finally {
    signalOwner.dispose();
    for (const stage of stages) {
      await cleanupStage(stage);
    }
  }
}
