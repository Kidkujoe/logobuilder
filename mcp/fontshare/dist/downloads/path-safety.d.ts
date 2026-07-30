import path from "node:path";
export type SafeProjectPath = Readonly<{
    absolutePath: string;
    relativePath: string;
    originalPath: string;
}>;
export declare function pathImplementationForRoot(projectRoot: string): typeof path.posix | typeof path.win32;
export declare function pathIsInside(implementation: typeof path.posix | typeof path.win32, root: string, candidate: string): boolean;
export declare function validateRelativeProjectPath(implementation: typeof path.posix | typeof path.win32, requestedPath: string): void;
export declare function assertCanonicalExistingRoot(projectRoot: string): Promise<string>;
/**
 * Resolves a project-relative path against the filesystem state observed now.
 *
 * This result is advisory and non-durable: it must never authorize a later
 * write. Callers placing a file must use atomicPlaceNoReplace, which
 * revalidates the destination immediately before its atomic operation.
 */
export declare function resolveInsideProject(projectRoot: string, requestedPath: string): Promise<SafeProjectPath>;
//# sourceMappingURL=path-safety.d.ts.map