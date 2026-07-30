import { load } from "cheerio";

import { FontshareError } from "../errors.js";
import { classifyLicense } from "../licensing/classify.js";
import type { LicenseEvidence } from "../schemas.js";
import {
  MAX_PROVIDER_RESPONSE_BYTES,
  PROVIDER_TIMEOUT_MS,
  type ProviderClock,
} from "./fontshare-api.js";
import {
  ResponseReadError,
  ResponseTooLargeError,
  cancelResponseBody,
  readBoundedText,
} from "./http.js";

const SITE_ORIGIN = "https://www.fontshare.com";
const MAX_REDIRECT_HOPS = 3;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

function canonicalSlug(value: string): string {
  if (!slugPattern.test(value)) {
    throw new TypeError("Family slug must already be canonical");
  }
  return value;
}

function familyPageUrls(slug: string): readonly [string, string] {
  const canonicalUrl = `${SITE_ORIGIN}/fonts/${encodeURIComponent(slug)}`;
  return [canonicalUrl, `${canonicalUrl}/`];
}

function exactAllowedUrl(
  candidate: string,
  allowedUrls: readonly string[],
  baseUrl: string,
): string | undefined {
  try {
    const url = new URL(candidate, baseUrl);
    return allowedUrls.includes(url.href) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function validateFamilyUrl(url: URL, slug: string): void {
  const allowedUrls = familyPageUrls(slug);
  const expectedPaths = allowedUrls.map((value) => new URL(value).pathname);
  if (
    url.protocol !== "https:" ||
    url.origin !== SITE_ORIGIN ||
    url.hostname !== "www.fontshare.com" ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== "" ||
    !expectedPaths.includes(url.pathname) ||
    !allowedUrls.includes(url.href)
  ) {
    throw new FontshareError(
      "PROVIDER_UNAVAILABLE",
      "The official site redirect target was not the requested family page.",
      { provider: "official-site", retryable: false },
    );
  }
}

function approvedLicenseUrl(
  candidate: string | undefined,
  baseUrl: string,
): string | undefined {
  if (candidate === undefined) {
    return undefined;
  }
  return exactAllowedUrl(
    candidate,
    [
      "https://www.fontshare.com/licenses/itf-ffl",
      "https://www.fontshare.com/licenses/itf-ffl/",
      "https://openfontlicense.org/",
    ],
    baseUrl,
  );
}

function approvedPurposeUrl(
  candidate: string | undefined,
  purpose: "specimen" | "embed",
  slug: string,
  baseUrl: string,
): string | undefined {
  if (candidate === undefined) {
    return undefined;
  }
  const canonical = `${SITE_ORIGIN}/fonts/${encodeURIComponent(slug)}/${purpose}`;
  return exactAllowedUrl(candidate, [canonical, `${canonical}/`], baseUrl);
}

export class OfficialSiteProvider {
  readonly #fetch: typeof fetch;
  readonly #clock: ProviderClock;

  constructor(dependencies: OfficialSiteProviderDependencies) {
    this.#fetch = dependencies.fetch;
    this.#clock = dependencies.clock;
  }

  async getFamilyEvidence(reference: string): Promise<OfficialFamilyEvidence> {
    const slug = canonicalSlug(reference);
    const [officialUrl] = familyPageUrls(slug);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);

    try {
      const response = await this.#fetchFollowingSafeRedirects(
        officialUrl,
        slug,
        controller.signal,
      );
      if (response.status === 404) {
        await cancelResponseBody(response);
        throw new FontshareError(
          "FAMILY_NOT_FOUND",
          "The official Fontshare family page was not found.",
          {
            familyId: slug,
            provider: "official-site",
            retryable: false,
          },
        );
      }
      if (
        response.status === 408 ||
        response.status === 429 ||
        response.status >= 500
      ) {
        await cancelResponseBody(response);
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare family page was temporarily unavailable.",
          { provider: "official-site", retryable: true },
        );
      }
      if (!response.ok) {
        await cancelResponseBody(response);
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare family page returned a client error.",
          { provider: "official-site", retryable: false },
        );
      }
      const contentType = response.headers.get("content-type")?.trim() ?? "";
      if (!/^text\/html(?:;|$)/i.test(contentType)) {
        await cancelResponseBody(response);
        throw new FontshareError(
          "PROVIDER_SCHEMA_CHANGED",
          "The official Fontshare page did not return HTML.",
          { provider: "official-site", retryable: false },
        );
      }

      const html = await readBoundedText(
        response,
        MAX_PROVIDER_RESPONSE_BYTES,
      );
      return this.#extractEvidence(html, slug, officialUrl);
    } catch (error) {
      if (error instanceof FontshareError) {
        throw error;
      }
      if (error instanceof ResponseTooLargeError) {
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare page exceeded the safety limit.",
          {
            provider: "official-site",
            retryable: false,
            maxBytes: MAX_PROVIDER_RESPONSE_BYTES,
            receivedBytes: error.receivedBytes,
          },
        );
      }
      throw new FontshareError(
        "PROVIDER_UNAVAILABLE",
        "The official Fontshare page request failed within its deadline.",
        {
          provider: "official-site",
          retryable:
            controller.signal.aborted ||
            error instanceof ResponseReadError ||
            error instanceof TypeError ||
            (error instanceof DOMException && error.name === "AbortError"),
        },
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  async #fetchFollowingSafeRedirects(
    initialUrl: string,
    slug: string,
    signal: AbortSignal,
  ): Promise<Response> {
    let currentUrl = new URL(initialUrl);
    const visited = new Set<string>();

    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
      validateFamilyUrl(currentUrl, slug);
      if (visited.has(currentUrl.href)) {
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare redirect chain looped.",
          { provider: "official-site", retryable: false },
        );
      }
      visited.add(currentUrl.href);

      const response = await this.#fetch(currentUrl.href, {
        method: "GET",
        headers: { accept: "text/html" },
        redirect: "manual",
        signal,
      });
      if (response.url !== currentUrl.href) {
        await cancelResponseBody(response);
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official site response URL differed from its validated request.",
          { provider: "official-site", retryable: false },
        );
      }

      if (response.status < 300 || response.status >= 400) {
        return response;
      }

      const location = response.headers.get("location");
      await cancelResponseBody(response);
      if (location === null || hop === MAX_REDIRECT_HOPS) {
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare redirect chain was invalid or too long.",
          { provider: "official-site", retryable: false },
        );
      }

      let target: URL;
      try {
        target = new URL(location, currentUrl);
      } catch {
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare redirect target was invalid.",
          { provider: "official-site", retryable: false },
        );
      }
      validateFamilyUrl(target, slug);
      currentUrl = target;
    }

    throw new FontshareError(
      "PROVIDER_UNAVAILABLE",
      "The official Fontshare redirect chain exceeded its hop limit.",
      { provider: "official-site", retryable: false },
    );
  }

  #extractEvidence(
    html: string,
    slug: string,
    officialUrl: string,
  ): OfficialFamilyEvidence {
    const $ = load(html);
    const canonicalCandidate = $('link[rel~="canonical"]')
      .first()
      .attr("href");
    if (
      canonicalCandidate !== undefined &&
      exactAllowedUrl(
        canonicalCandidate,
        familyPageUrls(slug),
        officialUrl,
      ) === undefined
    ) {
      throw new FontshareError(
        "PROVIDER_SCHEMA_CHANGED",
        "The official page canonical metadata identified another resource.",
        { provider: "official-site", retryable: false },
      );
    }

    const binding = `[data-font-slug="${slug}"]`;
    const familyName = $(
      `meta[name="fontshare:family-name"]${binding}`,
    )
      .first()
      .attr("content")
      ?.trim();
    const licenseName = $(
      `meta[name="fontshare:license-name"]${binding}`,
    )
      .first()
      .attr("content")
      ?.trim();
    const licenseUrl = approvedLicenseUrl(
      $(`a[rel~="license"]${binding}`).first().attr("href"),
      officialUrl,
    );
    const specimenUrl = approvedPurposeUrl(
      $(`a[data-fontshare-purpose="specimen"]${binding}`)
        .first()
        .attr("href"),
      "specimen",
      slug,
      officialUrl,
    );
    const embedUrl = approvedPurposeUrl(
      $(`a[data-fontshare-purpose="embed"]${binding}`).first().attr("href"),
      "embed",
      slug,
      officialUrl,
    );
    const retrievedAt = this.#clock().toISOString();
    const license =
      licenseUrl === undefined
        ? undefined
        : {
            ...classifyLicense(licenseName, licenseUrl),
            retrievedAt,
          };

    const missingFields = [
      ...(familyName === undefined || familyName === ""
        ? ["familyName"]
        : []),
      ...(license === undefined ? ["license"] : []),
      "styles",
      ...(specimenUrl === undefined ? ["specimenUrl"] : []),
      ...(embedUrl === undefined ? ["embedUrl"] : []),
      "downloadUrl",
    ];

    return {
      officialUrl,
      retrievedAt,
      ...(familyName === undefined || familyName === ""
        ? {}
        : { familyName }),
      ...(license === undefined ? {} : { license }),
      ...(specimenUrl === undefined ? {} : { specimenUrl }),
      ...(embedUrl === undefined ? {} : { embedUrl }),
      missingFields,
    };
  }
}
