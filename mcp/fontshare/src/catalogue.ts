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
import type { OfficialSiteProvider } from "./providers/official-site.js";

export type CatalogueServiceDependencies = Readonly<{
  api: FontshareApiProvider;
  officialSite: OfficialSiteProvider;
}>;

export type CataloguePairingsResult = Readonly<{
  families: FontSummary[];
  warnings: ProviderWarning[];
}>;

function apiWarning(error: FontshareError): ProviderWarning {
  if (error.code === "PROVIDER_SCHEMA_CHANGED") {
    return {
      code: "PROVIDER_SCHEMA_CHANGED",
      message: "The API response schema changed; official-site evidence was used.",
      provider: "api",
    };
  }
  return {
    code: "PROVIDER_UNAVAILABLE",
    message: "The API was unavailable; official-site evidence was used.",
    provider: "api",
  };
}

function isSafeProviderFailure(error: unknown): error is FontshareError {
  return (
    error instanceof FontshareError &&
    (error.code === "PROVIDER_SCHEMA_CHANGED" ||
      error.code === "PROVIDER_UNAVAILABLE" ||
      error.code === "FAMILY_NOT_FOUND")
  );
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
    return { ...result, warnings: [] };
  }

  async getPairings(
    familySlug: string,
    options: PairingOptions = {},
  ): Promise<CataloguePairingsResult> {
    return {
      families: await this.#api.getPairings(familySlug, options),
      warnings: [],
    };
  }

  async getFamily(familySlug: string): Promise<GetFontFamilyResult> {
    try {
      return {
        family: await this.#api.getFamily(familySlug),
        warnings: [],
      };
    } catch (apiError) {
      if (!isSafeProviderFailure(apiError)) {
        throw apiError;
      }

      const warning = apiWarning(apiError);
      try {
        const evidence = await this.#officialSite.getFamilyEvidence(familySlug);
        return { family: evidence.family, warnings: [warning] };
      } catch (siteError) {
        if (!isSafeProviderFailure(siteError)) {
          throw siteError;
        }
        if (siteError.code === "PROVIDER_SCHEMA_CHANGED") {
          throw siteError;
        }
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          FONTSHARE_PUBLIC_MESSAGES.PROVIDER_UNAVAILABLE,
          {
            familyId: familySlug,
            retryable:
              apiError.details.retryable === true ||
              siteError.details.retryable === true,
          },
        );
      }
    }
  }
}
