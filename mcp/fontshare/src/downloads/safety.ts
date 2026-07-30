import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import path from "node:path";

import { FontshareError } from "../errors.js";

export type SafeProjectPath = Readonly<{
  absolutePath: string;
  relativePath: string;
  originalPath: string;
}>;

export type FontFormat = "ttf" | "otf" | "woff" | "woff2";

export type ArchiveEntryKind =
  | "file"
  | "directory"
  | "symlink"
  | "hardlink"
  | "device";

export type ArchiveEntry = Readonly<{
  name: string;
  kind: ArchiveEntryKind;
  compressedSize: number;
  uncompressedSize: number;
}>;

export type ValidatedArchiveEntry = ArchiveEntry &
  Readonly<{ normalizedName: string }>;

export type ArchiveLimits = Readonly<{
  maxEntries: number;
  maxEntryBytes: number;
  maxTotalBytes: number;
  maxCompressionRatio: number;
}>;

export const DEFAULT_ARCHIVE_LIMITS: ArchiveLimits = Object.freeze({
  maxEntries: 256,
  maxEntryBytes: 32 * 1024 * 1024,
  maxTotalBytes: 128 * 1024 * 1024,
  maxCompressionRatio: 100,
});

export const MAX_FONT_BINARY_BYTES = 32 * 1024 * 1024;

const DOWNLOAD_URL_PATTERN =
  /^https:\/\/api\.fontshare\.com\/v2\/fonts\/download\/(?!kit$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const WINDOWS_DRIVE_PATTERN = /^[a-z]:/i;
const WINDOWS_DEVICE_NAME_PATTERN =
  /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

function safetyError(
  code: "DOWNLOAD_BLOCKED" | "UNSAFE_PATH" | "UNSUPPORTED_FONT_FORMAT" | "FILE_EXISTS",
  message: string,
  details: Readonly<Record<string, unknown>> = {},
): FontshareError {
  return new FontshareError(code, message, details);
}

function isMissing(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "ENOENT"
  );
}

function pathIsInside(
  implementation: typeof path.posix | typeof path.win32,
  root: string,
  candidate: string,
  caseInsensitive: boolean,
): boolean {
  const relative = implementation.relative(root, candidate);
  const comparison = caseInsensitive ? relative.toLowerCase() : relative;
  return (
    comparison === "" ||
    (!comparison.startsWith(`..${implementation.sep}`) &&
      comparison !== ".." &&
      !implementation.isAbsolute(relative))
  );
}

async function canonicalizeExistingPath(
  root: string,
  candidate: string,
  implementation: typeof path.posix | typeof path.win32,
  caseInsensitive: boolean,
): Promise<{ root: string; candidate: string }> {
  let canonicalRoot: string;
  try {
    canonicalRoot = await realpath(root);
  } catch (error) {
    if (isMissing(error)) {
      return { root, candidate };
    }
    throw safetyError(
      "UNSAFE_PATH",
      "The project root could not be safely resolved.",
    );
  }

  let existing = candidate;
  const missingSegments: string[] = [];
  while (true) {
    try {
      const canonicalAncestor = await realpath(existing);
      const canonicalCandidate = implementation.resolve(
        canonicalAncestor,
        ...missingSegments,
      );
      if (
        !pathIsInside(
          implementation,
          canonicalRoot,
          canonicalCandidate,
          caseInsensitive,
        )
      ) {
        throw safetyError(
          "UNSAFE_PATH",
          "The requested path escapes the project through a filesystem link.",
        );
      }
      return { root: canonicalRoot, candidate: canonicalCandidate };
    } catch (error) {
      if (error instanceof FontshareError) {
        throw error;
      }
      if (!isMissing(error)) {
        throw safetyError(
          "UNSAFE_PATH",
          "The requested path could not be safely resolved.",
        );
      }
      const parent = implementation.dirname(existing);
      if (parent === existing) {
        throw safetyError(
          "UNSAFE_PATH",
          "The requested path has no safe existing ancestor.",
        );
      }
      missingSegments.unshift(implementation.basename(existing));
      existing = parent;
    }
  }
}

export async function resolveInsideProject(
  projectRoot: string,
  requestedPath: string,
): Promise<SafeProjectPath> {
  if (
    typeof projectRoot !== "string" ||
    typeof requestedPath !== "string" ||
    projectRoot.includes("\0") ||
    requestedPath.includes("\0")
  ) {
    throw safetyError("UNSAFE_PATH", "Project paths must be valid text.");
  }

  const windows =
    WINDOWS_DRIVE_PATTERN.test(projectRoot) || projectRoot.startsWith("\\\\");
  const implementation = windows ? path.win32 : path.posix;
  const caseInsensitive = windows;

  if (
    projectRoot.startsWith("\\\\?\\") ||
    !implementation.isAbsolute(projectRoot) ||
    implementation.resolve(projectRoot) !== projectRoot
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The project root must be explicit, absolute, and resolved.",
    );
  }

  const hasForeignAbsoluteSyntax = windows
    ? requestedPath.startsWith("/") ||
      WINDOWS_DRIVE_PATTERN.test(requestedPath) ||
      requestedPath.startsWith("\\")
    : requestedPath.startsWith("/") ||
      requestedPath.includes("\\") ||
      WINDOWS_DRIVE_PATTERN.test(requestedPath);

  if (
    requestedPath === "" ||
    hasForeignAbsoluteSyntax ||
    implementation.isAbsolute(requestedPath) ||
    requestedPath.startsWith("\\\\?\\")
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The requested project path must be an unambiguous relative path.",
    );
  }

  const resolvedCandidate = implementation.resolve(projectRoot, requestedPath);
  if (
    !pathIsInside(
      implementation,
      projectRoot,
      resolvedCandidate,
      caseInsensitive,
    )
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The requested path is outside the project root.",
    );
  }

  const canonical = await canonicalizeExistingPath(
    projectRoot,
    resolvedCandidate,
    implementation,
    caseInsensitive,
  );
  const relativePath = implementation.relative(
    canonical.root,
    canonical.candidate,
  );
  if (
    relativePath === "" ||
    !pathIsInside(
      implementation,
      canonical.root,
      canonical.candidate,
      caseInsensitive,
    )
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The requested path must identify an item inside the project.",
    );
  }

  return Object.freeze({
    absolutePath: canonical.candidate,
    relativePath,
    originalPath: requestedPath,
  });
}

export function assertAllowedFontshareUrl(candidate: string): URL {
  if (
    typeof candidate !== "string" ||
    candidate.includes("\0") ||
    !DOWNLOAD_URL_PATTERN.test(candidate)
  ) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The download URL is not an exact approved Fontshare route.",
    );
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The download URL could not be validated.",
    );
  }
  if (
    url.href !== candidate ||
    url.protocol !== "https:" ||
    url.hostname !== "api.fontshare.com" ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The download URL failed the exact Fontshare allowlist.",
    );
  }
  return url;
}

export type RedirectPolicy = (
  current: Readonly<URL>,
  target: Readonly<URL>,
) => boolean;

export function assertAllowedRedirect(
  current: string,
  location: string,
  policy?: RedirectPolicy,
): URL {
  const currentUrl = assertAllowedFontshareUrl(current);
  let resolved: URL;
  try {
    resolved = new URL(location, currentUrl);
  } catch {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The redirect target could not be validated.",
    );
  }
  let target = assertAllowedFontshareUrl(resolved.href);
  let permitted = false;
  try {
    permitted = policy?.(currentUrl, target) === true;
  } catch {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The redirect policy could not safely validate the target.",
    );
  }
  if (!permitted) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "Fontshare download redirects are not approved by policy.",
    );
  }
  target = assertAllowedFontshareUrl(target.href);
  return target;
}

async function cancelBody(response: Response): Promise<void> {
  if (response.body === null) {
    return;
  }
  try {
    await response.body.cancel();
  } catch {
    // Cancellation is best effort; keep the stable safety error.
  }
}

export async function readLimitedBody(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    throw new RangeError("Body byte limit must be a non-negative safe integer");
  }

  const declared = response.headers.get("content-length");
  if (declared !== null) {
    if (!/^(?:0|[1-9][0-9]*)$/.test(declared)) {
      await cancelBody(response);
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The download declared an invalid content length.",
        { maxBytes },
      );
    }
    const declaredBytes = Number(declared);
    if (!Number.isSafeInteger(declaredBytes) || declaredBytes > maxBytes) {
      await cancelBody(response);
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The download exceeded its declared byte limit.",
        { maxBytes, receivedBytes: declaredBytes },
      );
    }
  }

  if (response.body === null) {
    if (declared !== null && declared !== "0") {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The declared download body was unavailable.",
        { maxBytes, receivedBytes: 0 },
      );
    }
    return new Uint8Array();
  }

  let reader: ReadableStreamDefaultReader<Uint8Array>;
  try {
    reader = response.body.getReader();
  } catch {
    await cancelBody(response);
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The download body reader could not be safely acquired.",
      { maxBytes, receivedBytes: 0 },
    );
  }
  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;
  let completed = false;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        completed = true;
        break;
      }
      receivedBytes += chunk.value.byteLength;
      if (receivedBytes > maxBytes) {
        throw safetyError(
          "DOWNLOAD_BLOCKED",
          "The streamed download exceeded its byte limit.",
          { maxBytes, receivedBytes },
        );
      }
      chunks.push(chunk.value.slice());
    }
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The download body could not be safely read.",
      { maxBytes, receivedBytes },
    );
  } finally {
    if (!completed) {
      try {
        await reader.cancel();
      } catch {
        // Preserve the stable read/limit error.
      }
    }
    reader.releaseLock();
  }

  const body = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function hasMagic(bytes: Uint8Array, magic: readonly number[]): boolean {
  return magic.every((byte, index) => bytes[index] === byte);
}

function validSfnt(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) {
    return false;
  }
  const tables = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  ).getUint16(4);
  return tables >= 1 && tables <= 4096;
}

function validWebFont(bytes: Uint8Array, minimumHeaderBytes: number): boolean {
  if (bytes.byteLength < minimumHeaderBytes) {
    return false;
  }
  const header = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const declaredLength = header.getUint32(8);
  const tables = header.getUint16(12);
  const sfntSize = header.getUint32(16);
  return (
    declaredLength === bytes.byteLength &&
    tables >= 1 &&
    tables <= 4096 &&
    sfntSize >= 12
  );
}

export function detectFontFormat(
  bytes: Uint8Array,
  maxBytes = MAX_FONT_BINARY_BYTES,
): FontFormat {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("Font byte limit must be a positive safe integer");
  }
  if (bytes.byteLength > maxBytes) {
    throw safetyError(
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
    validWebFont(bytes, 44)
  ) {
    return "woff";
  }
  if (
    hasMagic(bytes, [0x77, 0x4f, 0x46, 0x32]) &&
    validWebFont(bytes, 48)
  ) {
    return "woff2";
  }
  throw safetyError(
    "UNSUPPORTED_FONT_FORMAT",
    "The font binary signature or header was invalid.",
  );
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function checkedLimit(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${label} must be a positive safe integer`);
  }
  return value;
}

function checkedArchiveName(name: string): string {
  if (
    typeof name !== "string" ||
    name.length === 0 ||
    name.includes("\0") ||
    name.includes("\\") ||
    name.startsWith("/") ||
    WINDOWS_DRIVE_PATTERN.test(name) ||
    name.includes(":")
  ) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The archive contains an unsafe entry name.",
    );
  }

  const directory = name.endsWith("/");
  const withoutTrailingSlash = directory ? name.slice(0, -1) : name;
  const segments = withoutTrailingSlash.split("/");
  if (
    withoutTrailingSlash === "" ||
    segments.some(
      (segment) =>
        segment === "" ||
        segment === "." ||
        segment === ".." ||
        segment.endsWith(".") ||
        segment.endsWith(" ") ||
        WINDOWS_DEVICE_NAME_PATTERN.test(segment),
    )
  ) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The archive entry path is ambiguous or unsafe.",
    );
  }
  return `${segments.join("/")}${directory ? "/" : ""}`;
}

export function validateArchiveManifest(
  entries: readonly ArchiveEntry[],
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): ValidatedArchiveEntry[] {
  const maxEntries = checkedLimit(limits.maxEntries, "Archive entry limit");
  const maxEntryBytes = checkedLimit(
    limits.maxEntryBytes,
    "Archive entry byte limit",
  );
  const maxTotalBytes = checkedLimit(
    limits.maxTotalBytes,
    "Archive total byte limit",
  );
  if (
    !Number.isFinite(limits.maxCompressionRatio) ||
    limits.maxCompressionRatio < 1
  ) {
    throw new RangeError("Archive compression ratio limit must be at least one");
  }
  if (entries.length > maxEntries) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The archive contains too many entries.",
    );
  }

  const destinations = new Map<string, ArchiveEntryKind>();
  const validated: ValidatedArchiveEntry[] = [];
  let totalBytes = 0;
  for (const entry of entries) {
    if (
      !Number.isSafeInteger(entry.compressedSize) ||
      entry.compressedSize < 0 ||
      !Number.isSafeInteger(entry.uncompressedSize) ||
      entry.uncompressedSize < 0
    ) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The archive contains invalid entry sizes.",
      );
    }
    if (entry.kind !== "file" && entry.kind !== "directory") {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The archive contains an unsupported entry type.",
      );
    }

    const normalizedName = checkedArchiveName(entry.name);
    if (
      (entry.kind === "directory") !== normalizedName.endsWith("/") ||
      (entry.kind === "directory" &&
        (entry.compressedSize !== 0 || entry.uncompressedSize !== 0))
    ) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The archive entry type does not match its manifest name.",
      );
    }

    const collisionKey = normalizedName
      .replace(/\/$/, "")
      .normalize("NFC")
      .toLowerCase();
    const pathSegments = collisionKey.split("/");
    const hasFileAncestor = pathSegments
      .slice(0, -1)
      .some(
        (_segment, index) =>
          destinations.get(pathSegments.slice(0, index + 1).join("/")) ===
          "file",
      );
    const shadowsExistingPath =
      entry.kind === "file" &&
      [...destinations.keys()].some((name) =>
        name.startsWith(`${collisionKey}/`),
      );
    if (
      destinations.has(collisionKey) ||
      hasFileAncestor ||
      shadowsExistingPath
    ) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The archive contains colliding output paths.",
      );
    }
    destinations.set(collisionKey, entry.kind);

    totalBytes += entry.uncompressedSize;
    const compressionRatio =
      entry.compressedSize === 0
        ? entry.uncompressedSize === 0
          ? 1
          : Number.POSITIVE_INFINITY
        : entry.uncompressedSize / entry.compressedSize;
    if (
      entry.uncompressedSize > maxEntryBytes ||
      totalBytes > maxTotalBytes ||
      compressionRatio > limits.maxCompressionRatio
    ) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The archive exceeded an extraction safety limit.",
      );
    }
    validated.push(Object.freeze({ ...entry, normalizedName }));
  }
  return validated;
}

function sameFileIdentity(
  before: Awaited<ReturnType<typeof lstat>>,
  after: Awaited<ReturnType<typeof lstat>>,
): boolean {
  return (
    before.dev === after.dev &&
    before.ino === after.ino &&
    before.size === after.size &&
    before.mtimeMs === after.mtimeMs
  );
}

export async function checkNoOverwrite(
  destination: string,
  expectedHash: string,
): Promise<"absent" | "already-present"> {
  if (!SHA256_PATTERN.test(expectedHash)) {
    throw new TypeError("Expected hash must be a lowercase SHA-256 digest");
  }

  let before: Awaited<ReturnType<typeof lstat>>;
  try {
    before = await lstat(destination);
  } catch (error) {
    if (isMissing(error)) {
      return "absent";
    }
    throw safetyError(
      "FILE_EXISTS",
      "The destination could not be safely inspected.",
    );
  }
  if (!before.isFile() || before.isSymbolicLink()) {
    throw safetyError(
      "FILE_EXISTS",
      "A non-regular item already exists at the destination.",
    );
  }

  const noFollow = constants.O_NOFOLLOW ?? 0;
  let handle: Awaited<ReturnType<typeof open>>;
  try {
    handle = await open(destination, constants.O_RDONLY | noFollow);
  } catch {
    throw safetyError(
      "FILE_EXISTS",
      "The existing destination could not be safely opened.",
    );
  }

  try {
    const opened = await handle.stat();
    if (!opened.isFile() || !sameFileIdentity(before, opened)) {
      throw safetyError(
        "FILE_EXISTS",
        "The destination changed during the no-overwrite check.",
      );
    }
    const hash = createHash("sha256");
    const buffer = Buffer.allocUnsafe(64 * 1024);
    let position = 0;
    while (true) {
      const { bytesRead } = await handle.read(
        buffer,
        0,
        buffer.byteLength,
        position,
      );
      if (bytesRead === 0) {
        break;
      }
      hash.update(buffer.subarray(0, bytesRead));
      position += bytesRead;
    }
    const after = await handle.stat();
    if (!sameFileIdentity(before, after)) {
      throw safetyError(
        "FILE_EXISTS",
        "The destination changed during the no-overwrite check.",
      );
    }
    if (hash.digest("hex") === expectedHash) {
      return "already-present";
    }
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw safetyError(
      "FILE_EXISTS",
      "The existing destination could not be safely hashed.",
    );
  } finally {
    await handle.close();
  }

  throw safetyError(
    "FILE_EXISTS",
    "A different file already exists at the destination.",
  );
}
