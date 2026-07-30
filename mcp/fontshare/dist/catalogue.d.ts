import type { GetFontFamilyResult, ProviderWarning, SearchFontsResult, FontSummary } from "./schemas.js";
import type { FontshareApiProvider, PairingOptions, SearchOptions } from "./providers/fontshare-api.js";
import type { OfficialSiteProvider } from "./providers/official-site.js";
export type CatalogueServiceDependencies = Readonly<{
    api: FontshareApiProvider;
    officialSite: OfficialSiteProvider;
}>;
export type CataloguePairingsResult = Readonly<{
    families: FontSummary[];
    warnings: ProviderWarning[];
}>;
export declare class CatalogueService {
    #private;
    constructor(dependencies: CatalogueServiceDependencies);
    search(query: string, options?: SearchOptions): Promise<SearchFontsResult>;
    getPairings(familySlug: string, options?: PairingOptions): Promise<CataloguePairingsResult>;
    getFamily(familySlug: string): Promise<GetFontFamilyResult>;
}
//# sourceMappingURL=catalogue.d.ts.map