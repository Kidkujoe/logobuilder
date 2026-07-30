import { z } from "zod";
import { type DownloadFontResult, type FontFamily, type LicenseClass } from "../schemas.js";
import { type ArchiveLimits } from "./archive-safety.js";
import { type RedirectPolicy } from "./network-safety.js";
import { type AtomicPlacementOptions, type AtomicPlacementResult } from "./overwrite-safety.js";
export declare const DEFAULT_DOWNLOAD_DEADLINE_MS = 30000;
export declare const MAX_DOWNLOAD_BYTES: number;
export declare const LicenseMetadataSchema: z.ZodEffects<z.ZodObject<{
    familyId: z.ZodString;
    class: z.ZodEnum<["OFL", "ITF_FFL"]>;
    sourceUrl: z.ZodEffects<z.ZodString, string, string>;
    retrievedAt: z.ZodString;
    redistributable: z.ZodBoolean;
    exclusionPolicy: z.ZodEnum<["bundle-with-notices", "exclude-font-binaries"]>;
    evidenceText: z.ZodOptional<z.ZodString>;
    notices: z.ZodArray<z.ZodObject<{
        sourceName: z.ZodString;
        text: z.ZodString;
    }, "strict", z.ZodTypeAny, {
        text: string;
        sourceName: string;
    }, {
        text: string;
        sourceName: string;
    }>, "many">;
}, "strict", z.ZodTypeAny, {
    familyId: string;
    class: "OFL" | "ITF_FFL";
    sourceUrl: string;
    redistributable: boolean;
    retrievedAt: string;
    exclusionPolicy: "bundle-with-notices" | "exclude-font-binaries";
    notices: {
        text: string;
        sourceName: string;
    }[];
    evidenceText?: string | undefined;
}, {
    familyId: string;
    class: "OFL" | "ITF_FFL";
    sourceUrl: string;
    redistributable: boolean;
    retrievedAt: string;
    exclusionPolicy: "bundle-with-notices" | "exclude-font-binaries";
    notices: {
        text: string;
        sourceName: string;
    }[];
    evidenceText?: string | undefined;
}>, {
    familyId: string;
    class: "OFL" | "ITF_FFL";
    sourceUrl: string;
    redistributable: boolean;
    retrievedAt: string;
    exclusionPolicy: "bundle-with-notices" | "exclude-font-binaries";
    notices: {
        text: string;
        sourceName: string;
    }[];
    evidenceText?: string | undefined;
}, {
    familyId: string;
    class: "OFL" | "ITF_FFL";
    sourceUrl: string;
    redistributable: boolean;
    retrievedAt: string;
    exclusionPolicy: "bundle-with-notices" | "exclude-font-binaries";
    notices: {
        text: string;
        sourceName: string;
    }[];
    evidenceText?: string | undefined;
}>;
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
    place?: (options: AtomicPlacementOptions) => Promise<AtomicPlacementResult>;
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
export declare function validateFontSemantics(bytes: Uint8Array): FontSemanticSummary;
export declare function fontPackagingPolicy(input: LicenseMetadata): FontPackagingPolicy;
export declare function downloadFont(request: DownloadFontRequest, dependencies: DownloadFontDependencies): Promise<DownloadFontResult>;
//# sourceMappingURL=download.d.ts.map