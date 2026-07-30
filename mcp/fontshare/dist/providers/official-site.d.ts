import type { LicenseEvidence } from "../schemas.js";
import { type ProviderClock } from "./fontshare-api.js";
export type OfficialFamilyEvidence = Readonly<{
    officialUrl: string;
    retrievedAt: string;
    familyName?: string;
    license?: LicenseEvidence;
    specimenUrl?: string;
    embedUrl?: string;
    downloadUrl?: string;
    missingFields: string[];
}>;
export type OfficialSiteProviderDependencies = Readonly<{
    fetch: typeof fetch;
    clock: ProviderClock;
}>;
export declare class OfficialSiteProvider {
    #private;
    constructor(dependencies: OfficialSiteProviderDependencies);
    getFamilyEvidence(reference: string): Promise<OfficialFamilyEvidence>;
}
//# sourceMappingURL=official-site.d.ts.map