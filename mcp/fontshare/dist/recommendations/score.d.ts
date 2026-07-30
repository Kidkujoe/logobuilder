import { type LicensePreference, type FontComparison, type FontPairing, type FontRecommendation, type FontSummary } from "../schemas.js";
export interface RecommendationBrief {
    readonly traits?: readonly string[];
    readonly desiredTraits?: readonly string[];
    readonly excludedTraits?: readonly string[];
    readonly useCases?: readonly string[];
    readonly requiredScripts?: readonly string[];
    readonly requiredLanguages?: readonly string[];
    readonly licensePreference?: LicensePreference;
}
export interface ScoredRecommendation extends FontRecommendation {
    readonly packagingWarning: string;
}
export interface NormalizedComparisonAttributes {
    readonly classification: string | null;
    readonly weightRange: [number, number] | null;
    readonly styleCount: number;
    readonly scripts: string[];
    readonly languages: string[];
}
export interface FamilyComparison extends FontComparison {
    readonly normalizedAttributes: NormalizedComparisonAttributes;
    readonly licensingDifference: string;
}
export interface SharedPairingCoverage {
    readonly scripts: string[];
    readonly languages: string[];
    readonly unresolvedFields: string[];
}
export interface RecommendedPairing extends FontPairing {
    readonly sharedCoverage: SharedPairingCoverage;
    readonly packagingWarnings: string[];
}
export interface PairingOptions {
    readonly limit?: number;
    readonly candidatePoolLimit?: number;
}
export declare const DEFAULT_PAIRING_LIMIT = 10;
export declare const MAX_PAIRING_LIMIT = 50;
export declare const DEFAULT_PAIRING_CANDIDATE_POOL_LIMIT = 50;
export declare const MAX_PAIRING_CANDIDATE_POOL_LIMIT = 100;
export declare function scoreCandidate(family: FontSummary, brief?: RecommendationBrief): ScoredRecommendation | null;
export declare function rankCandidates(candidates: readonly FontSummary[], brief?: RecommendationBrief): ScoredRecommendation[];
export declare function recommendPairings(candidates: readonly FontSummary[], brief?: RecommendationBrief, options?: PairingOptions): RecommendedPairing[];
export declare function compareFamilies(families: readonly FontSummary[], brief?: RecommendationBrief): FamilyComparison[];
//# sourceMappingURL=score.d.ts.map