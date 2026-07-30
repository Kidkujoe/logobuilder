import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

import { FontshareError } from "../errors.js";

export type SafeProjectPath = Readonly<{
  absolutePath: string;
  relativePath: string;
  originalPath: string;
}>;

const WINDOWS_DRIVE_PATTERN = /^[a-z]:/i;
const WINDOWS_DEVICE_NAME_PATTERN =
  /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\..*)?$/i;

function unsafePath(message: string): FontshareError {
  return new FontshareError("UNSAFE_PATH", message);
}

function isMissing(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "ENOENT"
  );
}

export function pathImplementationForRoot(
  projectRoot: string,
): typeof path.posix | typeof path.win32 {
  return WINDOWS_DRIVE_PATTERN.test(projectRoot) ||
    projectRoot.startsWith("\\\\")
    ? path.win32
    : path.posix;
}

export function pathIsInside(
  implementation: typeof path.posix | typeof path.win32,
  root: string,
  candidate: string,
): boolean {
  const relative = implementation.relative(root, candidate);
  const comparison =
    implementation === path.win32 ? relative.toLowerCase() : relative;
  return (
    comparison === "" ||
    (!comparison.startsWith(`..${implementation.sep}`) &&
      comparison !== ".." &&
      !implementation.isAbsolute(relative))
  );
}

function pathsEqual(
  implementation: typeof path.posix | typeof path.win32,
  left: string,
  right: string,
): boolean {
  return implementation === path.win32
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
}

export function validateRelativeProjectPath(
  implementation: typeof path.posix | typeof path.win32,
  requestedPath: string,
): void {
  if (
    typeof requestedPath !== "string" ||
    requestedPath.length === 0 ||
    requestedPath.includes("\0") ||
    requestedPath.includes(":")
  ) {
    throw unsafePath("The requested project path is invalid or ambiguous.");
  }

  const windows = implementation === path.win32;
  const foreignOrAbsolute = windows
    ? requestedPath.includes("/") ||
      requestedPath.startsWith("\\") ||
      WINDOWS_DRIVE_PATTERN.test(requestedPath)
    : requestedPath.startsWith("/") ||
      requestedPath.includes("\\") ||
      WINDOWS_DRIVE_PATTERN.test(requestedPath);
  if (
    foreignOrAbsolute ||
    implementation.isAbsolute(requestedPath) ||
    requestedPath.startsWith("\\\\?\\") ||
    requestedPath.startsWith("\\\\.\\")
  ) {
    throw unsafePath(
      "The requested project path must be an unambiguous relative path.",
    );
  }

  const segments = requestedPath.split(implementation.sep);
  if (
    segments.some(
      (segment) =>
        segment === "" ||
        segment === "." ||
        segment === ".." ||
        (windows &&
          (segment.endsWith(".") ||
            segment.endsWith(" ") ||
            WINDOWS_DEVICE_NAME_PATTERN.test(segment))),
    )
  ) {
    throw unsafePath(
      "The requested project path contains an unsafe platform alias.",
    );
  }
}

export async function assertCanonicalExistingRoot(
  projectRoot: string,
): Promise<string> {
  if (
    typeof projectRoot !== "string" ||
    projectRoot.includes("\0")
  ) {
    throw unsafePath("The project root must be valid text.");
  }
  const implementation = pathImplementationForRoot(projectRoot);
  if (
    projectRoot.startsWith("\\\\?\\") ||
    projectRoot.startsWith("\\\\.\\") ||
    !implementation.isAbsolute(projectRoot) ||
    implementation.resolve(projectRoot) !== projectRoot
  ) {
    throw unsafePath(
      "The project root must be explicit, absolute, and resolved.",
    );
  }

  try {
    const rootStat = await lstat(projectRoot);
    if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
      throw unsafePath(
        "The project root must be an existing canonical directory.",
      );
    }
    const canonical = await realpath(projectRoot);
    if (!pathsEqual(implementation, canonical, projectRoot)) {
      throw unsafePath(
        "The project root must be supplied by its canonical filesystem path.",
      );
    }
    return canonical;
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw unsafePath(
      isMissing(error)
        ? "The project root must already exist."
        : "The project root could not be safely resolved.",
    );
  }
}

async function canonicalizeCandidate(
  root: string,
  candidate: string,
  implementation: typeof path.posix | typeof path.win32,
): Promise<string> {
  let existing = candidate;
  const missingSegments: string[] = [];
  while (true) {
    try {
      const canonicalAncestor = await realpath(existing);
      const canonicalCandidate = implementation.resolve(
        canonicalAncestor,
        ...missingSegments,
      );
      if (!pathIsInside(implementation, root, canonicalCandidate)) {
        throw unsafePath(
          "The requested path escapes the project through a filesystem link.",
        );
      }
      return canonicalCandidate;
    } catch (error) {
      if (error instanceof FontshareError) {
        throw error;
      }
      if (!isMissing(error)) {
        throw unsafePath(
          "The requested path could not be safely resolved.",
        );
      }
      const parent = implementation.dirname(existing);
      if (parent === existing) {
        throw unsafePath(
          "The requested path has no safe existing ancestor.",
        );
      }
      missingSegments.unshift(implementation.basename(existing));
      existing = parent;
    }
  }
}

/**
 * Resolves a project-relative path against the filesystem state observed now.
 *
 * This result is advisory and non-durable: it must never authorize a later
 * write. Callers placing a file must use atomicPlaceNoReplace, which
 * revalidates the destination immediately before its atomic operation.
 */
export async function resolveInsideProject(
  projectRoot: string,
  requestedPath: string,
): Promise<SafeProjectPath> {
  if (
    typeof projectRoot !== "string" ||
    typeof requestedPath !== "string"
  ) {
    throw unsafePath("Project paths must be valid text.");
  }
  const implementation = pathImplementationForRoot(projectRoot);
  validateRelativeProjectPath(implementation, requestedPath);
  const canonicalRoot = await assertCanonicalExistingRoot(projectRoot);
  const resolvedCandidate = implementation.resolve(
    canonicalRoot,
    requestedPath,
  );
  if (
    !pathIsInside(implementation, canonicalRoot, resolvedCandidate) ||
    pathsEqual(implementation, canonicalRoot, resolvedCandidate)
  ) {
    throw unsafePath("The requested path is outside the project root.");
  }

  const canonicalCandidate = await canonicalizeCandidate(
    canonicalRoot,
    resolvedCandidate,
    implementation,
  );
  const relativePath = implementation.relative(
    canonicalRoot,
    canonicalCandidate,
  );
  if (
    relativePath === "" ||
    !pathIsInside(implementation, canonicalRoot, canonicalCandidate)
  ) {
    throw unsafePath(
      "The requested path must identify an item inside the project.",
    );
  }

  return Object.freeze({
    absolutePath: canonicalCandidate,
    relativePath,
    originalPath: requestedPath,
  });
}
