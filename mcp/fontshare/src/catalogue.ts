import { FontshareError, FONTSHARE_PUBLIC_MESSAGES } from "./errors.js";
import type {
  GetFontFamilyResult,
  ProviderWarning,
  SearchFontsResult,
  FontSummary,
} from "./schemas.js";
import type {
  FontshareApiProvider,
  PairingOptions,
  SearchOptions,
} from "./providers/fontshare-api.js";
import type {
  OfficialFamilyEvidence,
  OfficialSiteProvider,
} from "./providers/official-site.js";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type CatalogueServiceDependencies = Readonly<{
  api: FontshareApiProvider;
  officialSite: OfficialSiteProvider;
}>;

export type CataloguePairingsResult = Readonly<{
  families: FontSummary[];
  warnings: ProviderWarning[];
}>;

type FallbackErrorCode =
  | "FAMILY_NOT_FOUND"
  | "PROVIDER_UNAVAILABLE"
  | "PROVIDER_SCHEMA_CHANGED";

type FallbackError = FontshareError & { code: FallbackErrorCode };

function normalizeFamilySlug(value: string): string {
  const slug = value.trim().toLowerCase();
  if (!slugPattern.test(slug)) {
    throw new TypeError("Family slug must contain letters, numbers, and hyphens");
  }
  return slug;
}

function isFallbackError(error: unknown): error is FallbackError {
  return (
    error instanceof FontshareError &&
    (error.code === "FAMILY_NOT_FOUND" ||
      error.code === "PROVIDER_UNAVAILABLE" ||
      error.code === "PROVIDER_SCHEMA_CHANGED")
  );
}

function apiWarning(error: FallbackError): ProviderWarning {
  return {
    code: error.code,
    message: FONTSHARE_PUBLIC_MESSAGES[error.code],
    provider: "api",
  };
}

function incompleteWarning(
  evidence: OfficialFamilyEvidence,
): ProviderWarning {
  return {
    code: "INCOMPLETE_EVIDENCE",
    message:
      "The official page is actionable but lacks server-rendered family evidence.",
    provider: "official-site",
    sourceUrl: evidence.officialUrl,
    missingFields: evidence.missingFields,
  };
}

function disagreementWarning(): ProviderWarning {
  return {
    code: "PROVIDER_DISAGREEMENT",
    message:
      "The API reported the family absent while the official page exposed family-specific evidence.",
    provider: "official-site",
  };
}

function hasPositiveFamilyIdentity(evidence: OfficialFamilyEvidence): boolean {
  return evidence.familyName !== undefined;
}

export class CatalogueService {
  readonly #api: FontshareApiProvider;
  readonly #officialSite: OfficialSiteProvider;

  constructor(dependencies: CatalogueServiceDependencies) {
    this.#api = dependencies.api;
    this.#officialSite = dependencies.officialSite;
  }

  async search(
    query: string,
    options: SearchOptions = {},
  ): Promise<SearchFontsResult> {
    const result = await this.#api.search(query, options);
    return {
      families: result.families,
      total: result.total,
      warnings: [
        {
          code: "INCOMPLETE_EVIDENCE",
          message:
            "Search is client-side over the provider's bounded complete catalogue snapshot.",
          provider: "api",
          missingFields: ["serverSideQuery"],
        },
      ],
    };
  }

  async getPairings(
    familySlug: string,
    options: PairingOptions = {},
  ): Promise<CataloguePairingsResult> {
    const slug = normalizeFamilySlug(familySlug);
    return {
      families: await this.#api.getPairings(slug, options),
      warnings: [],
    };
  }

  async getFamily(familySlug: string): Promise<GetFontFamilyResult> {
    const slug = normalizeFamilySlug(familySlug);
    try {
      return {
        family: await this.#api.getFamily(slug),
        warnings: [],
      };
    } catch (apiError) {
      if (!isFallbackError(apiError)) {
        throw apiError;
      }

      try {
        const evidence = await this.#officialSite.getFamilyEvidence(slug);
        if (
          apiError.code === "FAMILY_NOT_FOUND" &&
          !hasPositiveFamilyIdentity(evidence)
        ) {
          throw apiError;
        }
        const warnings = [apiWarning(apiError)];
        if (
          apiError.code === "FAMILY_NOT_FOUND" &&
          hasPositiveFamilyIdentity(evidence)
        ) {
          warnings.push(disagreementWarning());
        }
        warnings.push(incompleteWarning(evidence));
        return {
          officialUrl: evidence.officialUrl,
          warnings,
        };
      } catch (siteError) {
        if (siteError === apiError) {
          throw apiError;
        }
        if (!isFallbackError(siteError)) {
          throw siteError;
        }

        if (
          apiError.code === "FAMILY_NOT_FOUND" &&
          siteError.code === "FAMILY_NOT_FOUND"
        ) {
          throw new FontshareError(
            "FAMILY_NOT_FOUND",
            "Both providers established that the family is absent.",
            { familyId: slug, retryable: false },
          );
        }

        if (apiError.code === "PROVIDER_SCHEMA_CHANGED") {
          throw apiError;
        }
        if (
          apiError.code === "PROVIDER_UNAVAILABLE" &&
          siteError.code === "FAMILY_NOT_FOUND"
        ) {
          throw apiError;
        }
        if (
          apiError.code === "FAMILY_NOT_FOUND" &&
          siteError.code === "PROVIDER_SCHEMA_CHANGED"
        ) {
          throw siteError;
        }

        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "Neither provider could establish the requested family.",
          {
            familyId: slug,
            retryable:
              apiError.details.retryable === true ||
              siteError.details.retryable === true,
          },
        );
      }
    }
  }
}
