import { type LicenseEvidence } from "../schemas.js";
export declare function classifyLicense(licenseText: string | undefined, sourceUrl: string): LicenseEvidence;
/**
 * Treats caller-supplied license fields only as assertions and independently
 * derives the effective class from canonical, approved evidence.
 */
export declare function verifyLicenseEvidence(input: unknown): LicenseEvidence;
//# sourceMappingURL=classify.d.ts.map