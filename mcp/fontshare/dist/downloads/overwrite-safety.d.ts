import { FontshareError } from "../errors.js";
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
export type AtomicPlacementResult = Readonly<{
    outcome: "placed";
    receipt: AtomicPlacementReceipt;
}> | Readonly<{
    outcome: "already-present";
}>;
export declare function consumeAtomicPlacementReceipt(receipt: unknown, context: AtomicPlacementReceiptContext): Promise<AtomicPlacementIdentity | undefined>;
export declare class PlacementError extends FontshareError {
    readonly receipt: AtomicPlacementReceipt;
    constructor(failure: FontshareError, receipt: AtomicPlacementReceipt);
}
/**
 * Reports the file state observed during this call only.
 *
 * This is informational and must never authorize a later write. Use
 * atomicPlaceNoReplace for placement.
 */
export declare function checkNoOverwrite(destination: string, expectedHash: string, maxBytes?: number): Promise<"absent" | "already-present">;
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
export declare function atomicPlaceNoReplace(options: AtomicPlacementOptions): Promise<AtomicPlacementResult>;
//# sourceMappingURL=overwrite-safety.d.ts.map