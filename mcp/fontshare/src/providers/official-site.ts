import { load } from "cheerio";

import { FontshareError } from "../errors.js";
import { classifyLicense } from "../licensing/classify.js";
import {
  FontFamilySchema,
  type FontFamily,
} from "../schemas.js";
import {
  MAX_PROVIDER_RESPONSE_BYTES,
  PROVIDER_TIMEOUT_MS,
  type ProviderClock,
} from "./fontshare-api.js";

const SITE_ORIGIN = "https://www.fontshare.com";
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const trustedLinkHosts = new Set([
  "www.fontshare.com",
  "fontshare.com",
  "api.fontshare.com",
  "cdn.fontshare.com",
]);

class ResponseTooLargeError extends Error {
  constructor(readonly receivedBytes: number) {
    super("Provider response exceeded the byte limit");
  }
}

export type OfficialFamilyEvidence = Readonly<{
  family: FontFamily;
  embedUrl?: string;
  downloadUrl?: string;
}>;

export type OfficialSiteProviderDependencies = Readonly<{
  fetch: typeof fetch;
  clock: ProviderClock;
}>;

function parseFamilyReference(reference: string): string {
  const normalized = reference.trim();
  if (slugPattern.test(normalized)) {
    return normalized;
  }

  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    throw new TypeError("Family reference must be a normalized slug or official URL");
  }

  if (
    url.protocol !== "https:" ||
    url.origin !== SITE_ORIGIN ||
    url.hostname !== "www.fontshare.com" ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new TypeError("Family URL must be an exact Fontshare HTTPS URL");
  }

  const match = /^\/fonts\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(url.pathname);
  if (match?.[1] === undefined) {
    throw new TypeError("Family URL must identify one Fontshare family");
  }
  return match[1];
}

function familyPageUrls(slug: string): readonly [string, string] {
  const canonicalUrl = `${SITE_ORIGIN}/fonts/${encodeURIComponent(slug)}`;
  return [canonicalUrl, `${canonicalUrl}/`];
}

function validateFinalUrl(response: Response, slug: string): void {
  if (response.url === "") {
    return;
  }
  const finalUrl = new URL(response.url);
  const allowedUrls = familyPageUrls(slug);
  const expectedPath = new URL(allowedUrls[0]).pathname;
  if (
    finalUrl.protocol !== "https:" ||
    finalUrl.origin !== SITE_ORIGIN ||
    finalUrl.hostname !== "www.fontshare.com" ||
    finalUrl.port !== "" ||
    finalUrl.username !== "" ||
    finalUrl.password !== "" ||
    finalUrl.search !== "" ||
    finalUrl.hash !== "" ||
    (finalUrl.pathname !== expectedPath && finalUrl.pathname !== `${expectedPath}/`) ||
    !allowedUrls.includes(finalUrl.href)
  ) {
    throw new FontshareError(
      "PROVIDER_UNAVAILABLE",
      "Fontshare redirected outside the trusted family page.",
      { provider: "official-site", retryable: false },
    );
  }
}

function trustedLink(
  candidate: string | undefined,
  baseUrl: string,
): string | undefined {
  if (candidate === undefined || candidate.trim() === "") {
    return undefined;
  }

  try {
    const url = new URL(candidate.trim(), baseUrl);
    if (
      url.protocol !== "https:" ||
      url.port !== "" ||
      url.username !== "" ||
      url.password !== "" ||
      !trustedLinkHosts.has(url.hostname)
    ) {
      return undefined;
    }
    return url.href;
  } catch {
    return undefined;
  }
}

function canonicalFamilyUrl(
  candidate: string | undefined,
  slug: string,
): string | undefined {
  const urlValue = trustedLink(candidate, SITE_ORIGIN);
  if (urlValue === undefined) {
    return undefined;
  }
  const url = new URL(urlValue);
  const allowedUrls = familyPageUrls(slug);
  return url.search === "" &&
    url.hash === "" &&
    url.hostname === "www.fontshare.com" &&
    (url.pathname === new URL(allowedUrls[0]).pathname ||
      url.pathname === new URL(allowedUrls[1]).pathname) &&
    allowedUrls.includes(url.href)
    ? allowedUrls[0]
    : undefined;
}

async function readBoundedHtml(response: Response): Promise<string> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength !== null) {
    const declaredBytes = Number(declaredLength);
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_PROVIDER_RESPONSE_BYTES) {
      throw new ResponseTooLargeError(declaredBytes);
    }
  }
  if (response.body === null) {
    return "";
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let receivedBytes = 0;
  let html = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) {
      break;
    }
    receivedBytes += chunk.value.byteLength;
    if (receivedBytes > MAX_PROVIDER_RESPONSE_BYTES) {
      await reader.cancel();
      throw new ResponseTooLargeError(receivedBytes);
    }
    html += decoder.decode(chunk.value, { stream: true });
  }
  return html + decoder.decode();
}

export class OfficialSiteProvider {
  readonly #fetch: typeof fetch;
  readonly #clock: ProviderClock;

  constructor(dependencies: OfficialSiteProviderDependencies) {
    this.#fetch = dependencies.fetch;
    this.#clock = dependencies.clock;
  }

  async getFamilyEvidence(reference: string): Promise<OfficialFamilyEvidence> {
    const slug = parseFamilyReference(reference);
    const requestUrl = new URL(`/fonts/${slug}`, SITE_ORIGIN).href;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);

    let response: Response;
    let html: string;
    try {
      response = await this.#fetch(requestUrl, {
        method: "GET",
        headers: { accept: "text/html" },
        redirect: "follow",
        signal: controller.signal,
      });
      validateFinalUrl(response, slug);
      if (!response.ok) {
        await response.body?.cancel();
        throw new FontshareError(
          "PROVIDER_UNAVAILABLE",
          "The official Fontshare family page was unavailable.",
          {
            provider: "official-site",
            retryable: response.status === 429 || response.status >= 500,
          },
        );
      }
      const contentType = response.headers.get("content-type")?.trim() ?? "";
      if (!/^text\/html(?:;|$)/i.test(contentType)) {
        await response.body?.cancel();
        throw new FontshareError(
          "PROVIDER_SCHEMA_CHANGED",
          "The official Fontshare page did not return HTML.",
          { provider: "official-site", retryable: false },
        );
      }
      html = await readBoundedHtml(response);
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
        "The official Fontshare page request failed.",
        { provider: "official-site", retryable: true },
      );
    } finally {
      clearTimeout(timeout);
    }

    const $ = load(html);
    const familyUrl = canonicalFamilyUrl(
      $('link[rel~="canonical"]').first().attr("href"),
      slug,
    );
    const name = $('meta[property="og:title"]').first().attr("content")?.trim();
    if (familyUrl === undefined || name === undefined || name === "") {
      throw new FontshareError(
        "PROVIDER_SCHEMA_CHANGED",
        "The official Fontshare page lacked explicit family metadata.",
        { provider: "official-site", retryable: false },
      );
    }

    const licenseText =
      $('meta[name="fontshare:license"]').first().attr("content")?.trim() ||
      $("[data-fontshare-license]").first().attr("data-fontshare-license")?.trim();
    const licenseUrl =
      trustedLink($('a[rel~="license"]').first().attr("href"), familyUrl) ??
      trustedLink($('link[rel~="license"]').first().attr("href"), familyUrl);
    const specimenUrl =
      trustedLink(
        $("[data-fontshare-specimen]").first().attr("href"),
        familyUrl,
      ) ??
      trustedLink(
        $('meta[name="fontshare:specimen-url"]').first().attr("content"),
        familyUrl,
      );
    const embedUrl =
      trustedLink(
        $('meta[name="fontshare:embed-url"]').first().attr("content"),
        familyUrl,
      ) ??
      trustedLink($("[data-fontshare-embed]").first().attr("href"), familyUrl);
    const downloadUrl =
      trustedLink(
        $("[data-fontshare-download]").first().attr("href"),
        familyUrl,
      ) ?? trustedLink($("a[download]").first().attr("href"), familyUrl);
    const retrievedAt = this.#clock().toISOString();

    const family = FontFamilySchema.parse({
      id: slug,
      name,
      styles: [],
      familyUrl,
      ...(specimenUrl === undefined ? {} : { specimenUrl }),
      license: {
        ...classifyLicense(licenseText, licenseUrl ?? familyUrl),
        retrievedAt,
      },
      provider: "official-site",
      retrievedAt,
    });

    return {
      family,
      ...(embedUrl === undefined ? {} : { embedUrl }),
      ...(downloadUrl === undefined ? {} : { downloadUrl }),
    };
  }
}
