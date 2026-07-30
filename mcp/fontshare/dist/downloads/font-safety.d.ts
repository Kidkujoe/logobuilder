export type FontFormat = "ttf" | "otf" | "woff" | "woff2";
export declare const MAX_FONT_BINARY_BYTES: number;
/**
 * Performs bounded container-level structural validation only. Callers that
 * require a renderable font must additionally use a semantic font decoder.
 */
export declare function detectFontFormat(bytes: Uint8Array, maxBytes?: number): FontFormat;
export declare function sha256(bytes: Uint8Array): string;
//# sourceMappingURL=font-safety.d.ts.map