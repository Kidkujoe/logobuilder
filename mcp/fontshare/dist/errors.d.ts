export declare const FONTSHARE_ERROR_CODES: readonly ["FAMILY_NOT_FOUND", "STYLE_NOT_FOUND", "PROVIDER_UNAVAILABLE", "PROVIDER_SCHEMA_CHANGED", "LICENSE_AMBIGUOUS", "DOWNLOAD_NOT_OFFICIAL", "DOWNLOAD_BLOCKED", "UNSAFE_PATH", "UNSUPPORTED_FONT_FORMAT", "HASH_MISMATCH", "FILE_EXISTS", "RENDER_REQUIRES_LOCAL_FONT", "INTERNAL_ERROR"];
export type FontshareErrorCode = (typeof FONTSHARE_ERROR_CODES)[number];
export declare const FONTSHARE_PUBLIC_MESSAGES: Readonly<{
    FAMILY_NOT_FOUND: string;
    STYLE_NOT_FOUND: string;
    PROVIDER_UNAVAILABLE: string;
    PROVIDER_SCHEMA_CHANGED: string;
    LICENSE_AMBIGUOUS: string;
    DOWNLOAD_NOT_OFFICIAL: string;
    DOWNLOAD_BLOCKED: string;
    UNSAFE_PATH: string;
    UNSUPPORTED_FONT_FORMAT: string;
    HASH_MISMATCH: string;
    FILE_EXISTS: string;
    RENDER_REQUIRES_LOCAL_FONT: string;
    INTERNAL_ERROR: string;
}>;
export type PublicFontshareErrorDetails = Readonly<{
    familyId?: string;
    styleId?: string;
    provider?: "api" | "official-site";
    licenseClass?: "OFL" | "ITF_FFL" | "AMBIGUOUS";
    retryable?: boolean;
    format?: "ttf" | "otf" | "woff" | "woff2";
    expectedHash?: string;
    actualHash?: string;
    maxBytes?: number;
    receivedBytes?: number;
}>;
export type FontshareErrorDetails = PublicFontshareErrorDetails;
export type FontshareErrorContext = Readonly<Record<string, unknown>>;
export declare class FontshareError extends Error {
    readonly code: FontshareErrorCode;
    readonly details: FontshareErrorDetails;
    constructor(code: FontshareErrorCode, message: string, context?: FontshareErrorContext);
    toJSON(): {
        code: FontshareErrorCode;
        message: string;
        details: FontshareErrorDetails;
    };
}
//# sourceMappingURL=errors.d.ts.map