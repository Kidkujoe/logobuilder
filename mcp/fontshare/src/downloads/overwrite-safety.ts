import { createHash } from "node:crypto";
import { constants, type Stats } from "node:fs";
import {
  link,
  lstat,
  open,
  realpath,
  unlink,
} from "node:fs/promises";
import path from "node:path";

import { FontshareError } from "../errors.js";
import { MAX_FONT_BINARY_BYTES } from "./font-safety.js";
import {
  assertCanonicalExistingRoot,
  pathImplementationForRoot,
  pathIsInside,
  validateRelativeProjectPath,
} from "./path-safety.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

export type AtomicPlacementOptions = Readonly<{
  projectRoot: string;
  stagedPath: string;
  destinationPath: string;
  expectedHash: string;
  signal: AbortSignal;
  maxBytes?: number;
}>;

export type AtomicPlacementIdentity = Readonly<{
  dev: number;
  ino: number;
  size: number;
  mtimeMs: number;
  ctimeMs: number;
}>;

export type AtomicPlacementReceipt = Readonly<{
  capability: "atomic-placement";
}>;

export type AtomicPlacementReceiptContext = Readonly<{
  projectRoot: string;
  destinationPath: string;
  expectedHash: string;
  stageIdentity: AtomicPlacementIdentity;
  preStateIdentity: AtomicPlacementIdentity | undefined;
}>;

export type AtomicPlacementResult =
  | Readonly<{
      outcome: "placed";
      receipt: AtomicPlacementReceipt;
    }>
  | Readonly<{
      outcome: "already-present";
    }>;

type PlacementReceiptMetadata = {
  canonicalDestinationPath: string;
  stageIdentity: AtomicPlacementIdentity;
  expectedHash: string;
  preStateToken: string;
  attemptNonce: object;
  identity: AtomicPlacementIdentity;
  consumed: boolean;
};

const placementReceiptMetadata =
  new WeakMap<object, PlacementReceiptMetadata>();
const ALREADY_PRESENT_RESULT: AtomicPlacementResult = Object.freeze({
  outcome: "already-present",
});

function placementIdentity(identity: Stats): AtomicPlacementIdentity {
  return Object.freeze({
    dev: identity.dev,
    ino: identity.ino,
    size: identity.size,
    mtimeMs: identity.mtimeMs,
    ctimeMs: identity.ctimeMs,
  });
}

function placementIdentityToken(
  identity: AtomicPlacementIdentity | undefined,
): string {
  return identity === undefined
    ? "absent"
    : [
        identity.dev,
        identity.ino,
        identity.size,
        identity.mtimeMs,
        identity.ctimeMs,
      ].join(":");
}

function samePlacementIdentity(
  left: AtomicPlacementIdentity,
  right: AtomicPlacementIdentity,
): boolean {
  return (
    left.dev === right.dev &&
    left.ino === right.ino &&
    left.size === right.size &&
    left.mtimeMs === right.mtimeMs &&
    left.ctimeMs === right.ctimeMs
  );
}

function issuePlacementReceipt(
  canonicalDestinationPath: string,
  expectedHash: string,
  stageIdentity: Stats,
  preStateIdentity: Stats | undefined,
  identity: Stats,
): Readonly<{
  receipt: AtomicPlacementReceipt;
  result: AtomicPlacementResult;
}> {
  const receipt: AtomicPlacementReceipt = Object.freeze({
    capability: "atomic-placement",
  });
  placementReceiptMetadata.set(receipt, {
    canonicalDestinationPath,
    stageIdentity: placementIdentity(stageIdentity),
    expectedHash,
    preStateToken: placementIdentityToken(
      preStateIdentity === undefined
        ? undefined
        : placementIdentity(preStateIdentity),
    ),
    attemptNonce: Object.freeze({}),
    identity: placementIdentity(identity),
    consumed: false,
  });
  return Object.freeze({
    receipt,
    result: Object.freeze({ outcome: "placed", receipt }),
  });
}

function refreshPlacementReceipt(
  receipt: AtomicPlacementReceipt,
  identity: Stats,
): void {
  const metadata = placementReceiptMetadata.get(receipt);
  if (metadata !== undefined && !metadata.consumed) {
    metadata.identity = placementIdentity(identity);
  }
}

export async function consumeAtomicPlacementReceipt(
  receipt: unknown,
  context: AtomicPlacementReceiptContext,
): Promise<AtomicPlacementIdentity | undefined> {
  if (
    typeof receipt !== "object" ||
    receipt === null
  ) {
    return undefined;
  }
  const metadata = placementReceiptMetadata.get(receipt);
  if (
    metadata === undefined ||
    metadata.consumed ||
    metadata.expectedHash !== context.expectedHash ||
    !samePlacementIdentity(
      metadata.stageIdentity,
      context.stageIdentity,
    ) ||
    metadata.preStateToken !==
      placementIdentityToken(context.preStateIdentity)
  ) {
    return undefined;
  }
  try {
    const parent = await validateExistingDestinationParent(
      context.projectRoot,
      context.destinationPath,
    );
    const implementation = pathImplementationForRoot(
      context.projectRoot,
    );
    const canonicalDestinationPath = implementation.join(
      parent.parent,
      implementation.basename(context.destinationPath),
    );
    if (
      !platformPathsEqual(
        implementation,
        metadata.canonicalDestinationPath,
        canonicalDestinationPath,
      )
    ) {
      return undefined;
    }
    const currentIdentity = await lstat(context.destinationPath);
    if (
      !currentIdentity.isFile() ||
      currentIdentity.isSymbolicLink() ||
      !samePlacementIdentity(
        metadata.identity,
        placementIdentity(currentIdentity),
      )
    ) {
      return undefined;
    }
  } catch {
    return undefined;
  }
  metadata.consumed = true;
  return metadata.identity;
}

export class PlacementError extends FontshareError {
  readonly receipt: AtomicPlacementReceipt;

  constructor(
    failure: FontshareError,
    receipt: AtomicPlacementReceipt,
  ) {
    super(failure.code, failure.message, failure.details);
    this.name = "PlacementError";
    this.receipt = receipt;
  }
}

function safetyError(
  code:
    | "DOWNLOAD_BLOCKED"
    | "UNSAFE_PATH"
    | "HASH_MISMATCH"
    | "FILE_EXISTS",
  message: string,
  details: Readonly<Record<string, unknown>> = {},
): FontshareError {
  return new FontshareError(code, message, details);
}

function assertPlacementSignal(signal: AbortSignal): void {
  if (!(signal instanceof AbortSignal)) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "Atomic placement requires an operation AbortSignal.",
    );
  }
}

function throwIfPlacementAborted(signal: AbortSignal): void {
  if (signal.aborted) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "Atomic placement was aborted.",
    );
  }
}

function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error
    ? (error as { code?: unknown }).code
    : undefined;
}

function isMissing(error: unknown): boolean {
  return errorCode(error) === "ENOENT";
}

function checkedMaxBytes(maxBytes: number): number {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    throw new RangeError(
      "File inspection limit must be a non-negative safe integer",
    );
  }
  return maxBytes;
}

function assertHash(expectedHash: string): void {
  if (!SHA256_PATTERN.test(expectedHash)) {
    throw new TypeError("Expected hash must be a lowercase SHA-256 digest");
  }
}

function sameFileIdentity(before: Stats, after: Stats): boolean {
  return (
    before.dev === after.dev &&
    before.ino === after.ino &&
    before.size === after.size &&
    before.mtimeMs === after.mtimeMs &&
    before.ctimeMs === after.ctimeMs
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

function platformPathsEqual(
  implementation: typeof path.posix | typeof path.win32,
  left: string,
  right: string,
): boolean {
  const normalizedLeft = implementation.normalize(left);
  const normalizedRight = implementation.normalize(right);
  return implementation === path.win32
    ? normalizedLeft.toLowerCase() === normalizedRight.toLowerCase()
    : normalizedLeft === normalizedRight;
}

async function pathsAliasSameDirectoryEntry(
  implementation: typeof path.posix | typeof path.win32,
  stagedPath: string,
  destinationPath: string,
  stageIdentity: Stats,
): Promise<boolean> {
  try {
    const destinationIdentity = await lstat(destinationPath);
    if (!sameInode(stageIdentity, destinationIdentity)) {
      return false;
    }
    const [canonicalStage, canonicalDestination] = await Promise.all([
      realpath(stagedPath),
      realpath(destinationPath),
    ]);
    return platformPathsEqual(
      implementation,
      canonicalStage,
      canonicalDestination,
    );
  } catch (error) {
    if (isMissing(error)) {
      return false;
    }
    throw safetyError(
      "UNSAFE_PATH",
      "The stage and destination identity could not be safely compared.",
    );
  }
}

async function hashOpenRegularFile(
  handle: Awaited<ReturnType<typeof open>>,
  before: Stats,
  maxBytes: number,
): Promise<string> {
  const opened = await handle.stat();
  if (!opened.isFile() || !sameFileIdentity(before, opened)) {
    throw safetyError(
      "FILE_EXISTS",
      "The inspected file changed before hashing.",
    );
  }
  if (opened.size > maxBytes) {
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The existing file exceeded its inspection byte limit.",
      { maxBytes, receivedBytes: opened.size },
    );
  }

  const hash = createHash("sha256");
  const buffer = Buffer.allocUnsafe(64 * 1024);
  let position = 0;
  while (position < opened.size) {
    const requested = Math.min(buffer.byteLength, opened.size - position);
    const { bytesRead } = await handle.read(
      buffer,
      0,
      requested,
      position,
    );
    if (bytesRead === 0) {
      throw safetyError(
        "FILE_EXISTS",
        "The inspected file shrank during hashing.",
      );
    }
    hash.update(buffer.subarray(0, bytesRead));
    position += bytesRead;
  }

  const growthProbe = Buffer.allocUnsafe(1);
  const { bytesRead: extraBytes } = await handle.read(
    growthProbe,
    0,
    1,
    opened.size,
  );
  const after = await handle.stat();
  if (extraBytes !== 0 || !sameFileIdentity(opened, after)) {
    throw safetyError(
      "FILE_EXISTS",
      "The inspected file changed during hashing.",
    );
  }
  return hash.digest("hex");
}

async function inspectExistingFile(
  destination: string,
  expectedHash: string,
  maxBytes: number,
): Promise<"absent" | "already-present"> {
  let before: Stats;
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

  let digest: string | undefined;
  let failure: unknown;
  try {
    digest = await hashOpenRegularFile(handle, before, maxBytes);
  } catch (error) {
    failure =
      error instanceof FontshareError
        ? error
        : safetyError(
            "FILE_EXISTS",
            "The existing destination could not be safely hashed.",
          );
  }
  try {
    await handle.close();
  } catch {
    failure ??= safetyError(
      "FILE_EXISTS",
      "The existing destination could not be safely closed.",
    );
  }
  if (failure !== undefined) {
    throw failure;
  }
  if (digest === expectedHash) {
    return "already-present";
  }
  throw safetyError(
    "FILE_EXISTS",
    "A different file already exists at the destination.",
  );
}

/**
 * Reports the file state observed during this call only.
 *
 * This is informational and must never authorize a later write. Use
 * atomicPlaceNoReplace for placement.
 */
export async function checkNoOverwrite(
  destination: string,
  expectedHash: string,
  maxBytes = MAX_FONT_BINARY_BYTES,
): Promise<"absent" | "already-present"> {
  assertHash(expectedHash);
  return inspectExistingFile(
    destination,
    expectedHash,
    checkedMaxBytes(maxBytes),
  );
}

async function validateExistingDestinationParent(
  projectRoot: string,
  destinationPath: string,
): Promise<Readonly<{ parent: string; parentStat: Stats }>> {
  const canonicalRoot = await assertCanonicalExistingRoot(projectRoot);
  const implementation = pathImplementationForRoot(canonicalRoot);
  if (
    !implementation.isAbsolute(destinationPath) ||
    implementation.resolve(destinationPath) !== destinationPath
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "Placement paths must be explicit, absolute, and resolved.",
    );
  }
  const relativeDestination = implementation.relative(
    canonicalRoot,
    destinationPath,
  );
  validateRelativeProjectPath(implementation, relativeDestination);
  if (!pathIsInside(implementation, canonicalRoot, destinationPath)) {
    throw safetyError(
      "UNSAFE_PATH",
      "The placement destination is outside the project root.",
    );
  }

  const parent = implementation.dirname(destinationPath);
  const relativeParent = implementation.relative(canonicalRoot, parent);
  let current = canonicalRoot;
  const segments =
    relativeParent === "" ? [] : relativeParent.split(implementation.sep);
  for (const segment of segments) {
    current = implementation.join(current, segment);
    let currentStat: Stats;
    try {
      currentStat = await lstat(current);
      const canonicalCurrent = await realpath(current);
      const pathsMatch =
        implementation === path.win32
          ? canonicalCurrent.toLowerCase() === current.toLowerCase()
          : canonicalCurrent === current;
      if (
        !currentStat.isDirectory() ||
        currentStat.isSymbolicLink() ||
        !pathsMatch
      ) {
        throw safetyError(
          "UNSAFE_PATH",
          "A destination parent is a filesystem link or reparse point.",
        );
      }
    } catch (error) {
      if (error instanceof FontshareError) {
        throw error;
      }
      throw safetyError(
        "UNSAFE_PATH",
        "Every destination parent must already exist and be canonical.",
      );
    }
  }

  try {
    const parentStat = await lstat(parent);
    if (!parentStat.isDirectory() || parentStat.isSymbolicLink()) {
      throw safetyError(
        "UNSAFE_PATH",
        "The destination parent is not a safe existing directory.",
      );
    }
    return { parent, parentStat };
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw safetyError(
      "UNSAFE_PATH",
      "The destination parent could not be safely inspected.",
    );
  }
}

async function inspectStage(
  stagedPath: string,
  expectedHash: string,
  maxBytes: number,
  parentStat: Stats,
): Promise<Stats> {
  let before: Stats;
  try {
    before = await lstat(stagedPath);
  } catch {
    throw safetyError(
      "UNSAFE_PATH",
      "The staged file could not be safely inspected.",
    );
  }
  if (
    !before.isFile() ||
    before.isSymbolicLink() ||
    before.dev !== parentStat.dev
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The staged file must be a same-filesystem regular file.",
    );
  }

  const noFollow = constants.O_NOFOLLOW ?? 0;
  let handle: Awaited<ReturnType<typeof open>>;
  try {
    handle = await open(stagedPath, constants.O_RDONLY | noFollow);
  } catch {
    throw safetyError(
      "UNSAFE_PATH",
      "The staged file could not be safely opened.",
    );
  }
  let digest: string | undefined;
  let failure: unknown;
  try {
    digest = await hashOpenRegularFile(handle, before, maxBytes);
  } catch (error) {
    failure =
      error instanceof FontshareError
        ? error
        : safetyError(
            "DOWNLOAD_BLOCKED",
            "The staged file could not be safely hashed.",
          );
  }
  try {
    await handle.close();
  } catch {
    failure ??= safetyError(
      "DOWNLOAD_BLOCKED",
      "The staged file could not be safely closed.",
    );
  }
  if (failure !== undefined) {
    throw failure;
  }
  if (digest !== expectedHash) {
    throw safetyError(
      "HASH_MISMATCH",
      "The staged file did not match its expected digest.",
      { expectedHash, actualHash: digest },
    );
  }
  return before;
}

async function unlinkIfIdentity(
  target: string,
  identity: Stats,
): Promise<void> {
  try {
    const current = await lstat(target);
    if (!sameInode(current, identity)) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "Cleanup stopped because the staged filesystem identity changed.",
      );
    }
    await unlink(target);
  } catch (error) {
    if (isMissing(error)) {
      return;
    }
    if (error instanceof FontshareError) {
      throw error;
    }
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "The staged file could not be safely cleaned up.",
    );
  }
}

/**
 * Atomically links a validated sibling stage into its final name without
 * replacement, then verifies the final identity and digest.
 *
 * Node cannot make a multi-call path walk durable against a hostile actor
 * with the same filesystem permissions. Parent and inode substitutions are
 * checked immediately before and after link(2), and the operation fails
 * closed when detected. A same-user actor can still race between those calls;
 * callers requiring protection from that actor need OS-level directory
 * handles/capabilities or a separate privilege boundary.
 */
export async function atomicPlaceNoReplace(
  options: AtomicPlacementOptions,
): Promise<AtomicPlacementResult> {
  const {
    projectRoot,
    stagedPath,
    destinationPath,
    expectedHash,
    signal,
    maxBytes = MAX_FONT_BINARY_BYTES,
  } = options;
  assertPlacementSignal(signal);
  throwIfPlacementAborted(signal);
  assertHash(expectedHash);
  const checkedBytes = checkedMaxBytes(maxBytes);

  const initialParent = await validateExistingDestinationParent(
    projectRoot,
    destinationPath,
  );
  const implementation = pathImplementationForRoot(projectRoot);
  if (
    !implementation.isAbsolute(stagedPath) ||
    implementation.resolve(stagedPath) !== stagedPath ||
    !platformPathsEqual(
      implementation,
      implementation.dirname(stagedPath),
      initialParent.parent,
    ) ||
    platformPathsEqual(implementation, stagedPath, destinationPath)
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The stage must be a distinct direct child of the destination parent.",
    );
  }
  const relativeStage = implementation.relative(projectRoot, stagedPath);
  validateRelativeProjectPath(implementation, relativeStage);
  const stageIdentity = await inspectStage(
    stagedPath,
    expectedHash,
    checkedBytes,
    initialParent.parentStat,
  );
  if (
    await pathsAliasSameDirectoryEntry(
      implementation,
      stagedPath,
      destinationPath,
      stageIdentity,
    )
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The stage and destination resolve to the same directory entry.",
    );
  }

  const finalParent = await validateExistingDestinationParent(
    projectRoot,
    destinationPath,
  );
  if (
    finalParent.parentStat.dev !== initialParent.parentStat.dev ||
    finalParent.parentStat.ino !== initialParent.parentStat.ino
  ) {
    throw safetyError(
      "UNSAFE_PATH",
      "The destination parent changed before atomic placement.",
    );
  }
  try {
    const currentStage = await lstat(stagedPath);
    if (!sameFileIdentity(stageIdentity, currentStage)) {
      throw safetyError(
        "UNSAFE_PATH",
        "The staged file changed before atomic placement.",
      );
    }
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw safetyError(
      "UNSAFE_PATH",
      "The staged file disappeared before atomic placement.",
    );
  }
  throwIfPlacementAborted(signal);

  let preStateIdentity: Stats | undefined;
  try {
    preStateIdentity = await lstat(destinationPath);
  } catch (error) {
    if (!isMissing(error)) {
      throw safetyError(
        "FILE_EXISTS",
        "The destination pre-state could not be safely captured.",
      );
    }
    preStateIdentity = undefined;
  }
  const canonicalDestinationPath = implementation.join(
    finalParent.parent,
    implementation.basename(destinationPath),
  );
  try {
    await link(stagedPath, destinationPath);
  } catch (error) {
    if (errorCode(error) === "EEXIST") {
      let outcome: "already-present" | undefined;
      let failure: unknown;
      try {
        const inspected = await inspectExistingFile(
          destinationPath,
          expectedHash,
          checkedBytes,
        );
        if (inspected === "already-present") {
          outcome = inspected;
        } else {
          failure = safetyError(
            "FILE_EXISTS",
            "The destination changed during atomic placement.",
          );
        }
      } catch (caught) {
        failure = caught;
      }
      try {
        await unlinkIfIdentity(stagedPath, stageIdentity);
      } catch (cleanupError) {
        failure ??= cleanupError;
      }
      if (failure !== undefined) {
        throw failure;
      }
      throwIfPlacementAborted(signal);
      return ALREADY_PRESENT_RESULT;
    }
    try {
      await unlinkIfIdentity(stagedPath, stageIdentity);
    } catch {
      // Preserve the stable placement failure.
    }
    throw safetyError(
      "DOWNLOAD_BLOCKED",
      "Atomic no-replace placement was unavailable.",
    );
  }

  let linkedIdentity: Stats;
  try {
    linkedIdentity = await lstat(destinationPath);
    if (
      linkedIdentity.isSymbolicLink() ||
      !sameInode(stageIdentity, linkedIdentity)
    ) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The final file identity did not match the validated stage.",
      );
    }
  } catch (error) {
    const issued = issuePlacementReceipt(
      canonicalDestinationPath,
      expectedHash,
      stageIdentity,
      preStateIdentity,
      stageIdentity,
    );
    const failure =
      error instanceof FontshareError
        ? error
        : safetyError(
            "DOWNLOAD_BLOCKED",
            "The published file identity could not be verified.",
          );
    throw new PlacementError(failure, issued.receipt);
  }
  const issued = issuePlacementReceipt(
    canonicalDestinationPath,
    expectedHash,
    stageIdentity,
    preStateIdentity,
    linkedIdentity,
  );

  try {
    if (signal.aborted) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "Atomic placement was aborted after publication.",
      );
    }
    const postLinkParent = await validateExistingDestinationParent(
      projectRoot,
      destinationPath,
    );
    if (
      postLinkParent.parentStat.dev !== finalParent.parentStat.dev ||
      postLinkParent.parentStat.ino !== finalParent.parentStat.ino
    ) {
      throw safetyError(
        "UNSAFE_PATH",
        "The destination parent changed during atomic placement.",
      );
    }
    let finalIdentity = await lstat(destinationPath);
    if (
      finalIdentity.isSymbolicLink() ||
      !sameInode(stageIdentity, finalIdentity)
    ) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The final file identity did not match the validated stage.",
      );
    }
    refreshPlacementReceipt(issued.receipt, finalIdentity);
    await inspectExistingFile(
      destinationPath,
      expectedHash,
      checkedBytes,
    );
    await unlinkIfIdentity(stagedPath, stageIdentity);
    let createdIdentity = await lstat(destinationPath);
    if (!sameInode(finalIdentity, createdIdentity)) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The created file identity changed before placement completed.",
      );
    }
    refreshPlacementReceipt(issued.receipt, createdIdentity);
    const settledParent = await validateExistingDestinationParent(
      projectRoot,
      destinationPath,
    );
    if (
      settledParent.parentStat.dev !== finalParent.parentStat.dev ||
      settledParent.parentStat.ino !== finalParent.parentStat.ino
    ) {
      throw safetyError(
        "UNSAFE_PATH",
        "The destination parent changed before placement completed.",
      );
    }
    await inspectExistingFile(destinationPath, expectedHash, checkedBytes);
    const verifiedIdentity = await lstat(destinationPath);
    if (!sameFileIdentity(createdIdentity, verifiedIdentity)) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "The created file identity changed during final verification.",
      );
    }
    createdIdentity = verifiedIdentity;
    finalIdentity = verifiedIdentity;
    refreshPlacementReceipt(issued.receipt, finalIdentity);
    if (signal.aborted) {
      throw safetyError(
        "DOWNLOAD_BLOCKED",
        "Atomic placement was aborted before completion.",
      );
    }
    return issued.result;
  } catch (error) {
    try {
      const currentIdentity = await lstat(destinationPath);
      if (sameInode(stageIdentity, currentIdentity)) {
        refreshPlacementReceipt(issued.receipt, currentIdentity);
      }
    } catch {
      // The receipt remains bound to its last verified identity.
    }
    const failure =
      error instanceof FontshareError
        ? error
        : safetyError(
            "DOWNLOAD_BLOCKED",
            "The published file could not be safely verified.",
          );
    throw new PlacementError(failure, issued.receipt);
  }
}
