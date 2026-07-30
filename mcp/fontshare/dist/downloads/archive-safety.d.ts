export type ArchiveEntryKind = "file" | "directory" | "symlink" | "hardlink" | "device";
export type ArchiveEntry = Readonly<{
    name: string;
    kind: ArchiveEntryKind;
    compressedSize: number;
    uncompressedSize: number;
}>;
export type ValidatedArchiveEntry = ArchiveEntry & Readonly<{
    normalizedName: string;
}>;
export type ArchiveLimits = Readonly<{
    maxEntries: number;
    maxEntryBytes: number;
    maxTotalBytes: number;
    maxCompressionRatio: number;
}>;
export declare const DEFAULT_ARCHIVE_LIMITS: ArchiveLimits;
export declare function validateArchiveManifest(entries: readonly ArchiveEntry[], limits?: ArchiveLimits): ReadonlyArray<ValidatedArchiveEntry>;
//# sourceMappingURL=archive-safety.d.ts.map