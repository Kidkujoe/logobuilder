import { type FontFamily, type FontSummary } from "../schemas.js";
export declare const API_ORIGIN = "https://api.fontshare.com";
export declare const PROVIDER_TIMEOUT_MS = 5000;
export declare const MAX_PROVIDER_RESPONSE_BYTES: number;
type ProviderState = Readonly<{
    stateKind: "fontshare-api-health";
}>;
export declare function createFontshareApiProviderState(): ProviderState;
export declare function resetFontshareApiProviderState(state?: ProviderState): void;
export type ProviderClock = () => Date;
export type ProviderSleep = (milliseconds: number, signal: AbortSignal) => Promise<void>;
export type FontshareApiProviderDependencies = Readonly<{
    fetch: typeof fetch;
    clock: ProviderClock;
    sleep?: ProviderSleep;
    jitter?: () => number;
    state?: ProviderState;
}>;
export type SearchOptions = Readonly<{
    limit?: number;
}>;
export type PairingOptions = Readonly<{
    limit?: number;
}>;
export type CatalogueSearchPage = Readonly<{
    families: FontSummary[];
    total: number;
    sourceComplete: true;
}>;
export declare class FontshareApiProvider {
    #private;
    constructor(dependencies: FontshareApiProviderDependencies);
    search(query: string, options?: SearchOptions): Promise<CatalogueSearchPage>;
    getFamily(familySlug: string): Promise<FontFamily>;
    getPairings(familySlug: string, _options?: PairingOptions): Promise<FontSummary[]>;
}
export {};
//# sourceMappingURL=fontshare-api.d.ts.map