import { FontshareError } from "../errors.js";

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

const WINDOWS_DRIVE_PATTERN = /^[a-z]:/i;
const WINDOWS_DEVICE_NAME_PATTERN =
  /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i;

function blocked(message: string): FontshareError {
  return new FontshareError("DOWNLOAD_BLOCKED", message);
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
    throw blocked("The archive contains an unsafe entry name.");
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
    throw blocked("The archive entry path is ambiguous or unsafe.");
  }
  return `${segments.join("/")}${directory ? "/" : ""}`;
}

export function validateArchiveManifest(
  entries: readonly ArchiveEntry[],
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): ReadonlyArray<ValidatedArchiveEntry> {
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
    throw blocked("The archive contains too many entries.");
  }

  const destinations = new Map<string, ArchiveEntryKind>();
  const validated: ValidatedArchiveEntry[] = [];
  let totalBytes = 0;
  for (const entry of entries) {
    if (typeof entry !== "object" || entry === null) {
      throw blocked("The archive contains a malformed manifest entry.");
    }
    if (
      !Number.isSafeInteger(entry.compressedSize) ||
      entry.compressedSize < 0 ||
      !Number.isSafeInteger(entry.uncompressedSize) ||
      entry.uncompressedSize < 0
    ) {
      throw blocked("The archive contains invalid entry sizes.");
    }
    if (entry.kind !== "file" && entry.kind !== "directory") {
      throw blocked("The archive contains an unsupported entry type.");
    }

    const normalizedName = checkedArchiveName(entry.name);
    if (
      (entry.kind === "directory") !== normalizedName.endsWith("/") ||
      (entry.kind === "directory" &&
        (entry.compressedSize !== 0 || entry.uncompressedSize !== 0))
    ) {
      throw blocked(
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
      throw blocked("The archive contains colliding output paths.");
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
      throw blocked("The archive exceeded an extraction safety limit.");
    }
    validated.push(Object.freeze({ ...entry, normalizedName }));
  }
  return Object.freeze(validated);
}
