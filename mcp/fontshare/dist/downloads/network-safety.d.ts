declare const allowedFontshareUrlBrand: unique symbol;
export type AllowedFontshareUrl = string & {
    readonly [allowedFontshareUrlBrand]: "AllowedFontshareUrl";
};
export type RedirectPolicy = (current: AllowedFontshareUrl, target: AllowedFontshareUrl) => boolean;
/**
 * Returns an immutable canonical string. A network owner should retain this
 * branded value and parse it only at the fetch call boundary.
 */
export declare function assertAllowedFontshareUrl(candidate: string): AllowedFontshareUrl;
export declare function assertAllowedRedirect(current: string, location: string, policy?: RedirectPolicy): AllowedFontshareUrl;
/**
 * Reads one download operation. Callers must pass the same AbortSignal used
 * for the operation's fetch so cancellation remains end-to-end.
 */
export declare function readLimitedBody(response: Response, maxBytes: number, signal: AbortSignal): Promise<Uint8Array>;
export {};
//# sourceMappingURL=network-safety.d.ts.map