import { readFile } from "node:fs/promises";

import { describe, expect, it, vi } from "vitest";

import { CatalogueService } from "../../src/catalogue.js";
import {
  API_ORIGIN,
  FontshareApiProvider,
  createFontshareApiProviderState,
} from "../../src/providers/fontshare-api.js";
import { OfficialSiteProvider } from "../../src/providers/official-site.js";

const retrievedAt = "2026-07-30T12:34:56.000Z";
const clock = () => new Date(retrievedAt);
const fixture = (name: string) =>
  readFile(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

function responseAt(
  url: string,
  body: ConstructorParameters<typeof Response>[0],
  init: ResponseInit = {},
): Response {
  const result = new Response(body, init);
  Object.defineProperty(result, "url", { value: url });
  return result;
}

function jsonAt(url: string, value: unknown, status = 200): Response {
  return responseAt(url, JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function fixtureJson(name: string): Promise<unknown> {
  return JSON.parse(await fixture(name));
}

function catalogue(apiFetch: typeof fetch, siteFetch: typeof fetch): CatalogueService {
  return new CatalogueService({
    api: new FontshareApiProvider({
      fetch: apiFetch,
      clock,
      state: createFontshareApiProviderState(),
      sleep: async () => undefined,
      jitter: () => 0,
    }),
    officialSite: new OfficialSiteProvider({ fetch: siteFetch, clock }),
  });
}

describe("CatalogueService explicit provider matrix", () => {
  it("normalizes mixed-case input once and returns bound API detail", async () => {
    const apiFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      return url === `${API_ORIGIN}/v2/fonts`
        ? jsonAt(url, await fixtureJson("api-list.json"))
        : jsonAt(url, await fixtureJson("api-detail.json"));
    });
    const siteFetch = vi.fn<typeof fetch>();
    const service = catalogue(apiFetch, siteFetch);

    const result = await service.getFamily("  SaToShi  ");

    expect(result.family).toMatchObject({
      name: "Satoshi",
      familyUrl: "https://www.fontshare.com/fonts/satoshi",
    });
    expect(result.warnings).toEqual([]);
    expect(siteFetch).not.toHaveBeenCalled();
  });

  it("returns an actionable incomplete result after API schema drift and generic official shell", async () => {
    const listUrl = `${API_ORIGIN}/v2/fonts`;
    const siteUrl = "https://www.fontshare.com/fonts/satoshi";
    const service = catalogue(
      async () => jsonAt(listUrl, { renamed: true }),
      async () =>
        responseAt(siteUrl, await fixture("family-page.html"), {
          headers: { "content-type": "text/html" },
        }),
    );

    const result = await service.getFamily("satoshi");

    expect(result.family).toBeUndefined();
    expect(result.officialUrl).toBe(siteUrl);
    expect(result.warnings).toEqual([
      {
        code: "PROVIDER_SCHEMA_CHANGED",
        message: "The Fontshare provider response could not be validated.",
        provider: "api",
      },
      {
        code: "INCOMPLETE_EVIDENCE",
        message: "The official page is actionable but lacks server-rendered family evidence.",
        provider: "official-site",
        sourceUrl: siteUrl,
        missingFields: [
          "familyName",
          "license",
          "styles",
          "specimenUrl",
          "embedUrl",
          "downloadUrl",
        ],
      },
    ]);
  });

  it("preserves FAMILY_NOT_FOUND only when both providers establish absence", async () => {
    const list = (await fixtureJson("api-list.json")) as {
      count: number;
      count_total: number;
      fonts: Array<{ slug: string }>;
    };
    list.fonts = list.fonts.filter((font) => font.slug !== "satoshi");
    list.count = list.fonts.length;
    list.count_total = list.fonts.length;
    const service = catalogue(
      async (input) => jsonAt(String(input), list),
      async (input) =>
        responseAt(String(input), "missing", {
          status: 404,
          headers: { "content-type": "text/html" },
        }),
    );

    await expect(service.getFamily("satoshi")).rejects.toMatchObject({
      code: "FAMILY_NOT_FOUND",
      details: { familyId: "satoshi", retryable: false },
    });
  });

  it("preserves complete API absence when an unknown family returns the live generic SPA shell", async () => {
    const list = (await fixtureJson("api-list.json")) as {
      count: number;
      count_total: number;
      fonts: Array<{ slug: string }>;
    };
    list.fonts = list.fonts.filter((font) => font.slug !== "satoshi");
    list.count = list.fonts.length;
    list.count_total = list.fonts.length;
    const siteUrl = "https://www.fontshare.com/fonts/satoshi";
    const service = catalogue(
      async (input) => jsonAt(String(input), list),
      async () =>
        responseAt(siteUrl, await fixture("family-page.html"), {
          headers: { "content-type": "text/html" },
        }),
    );

    await expect(service.getFamily("satoshi")).rejects.toMatchObject({
      code: "FAMILY_NOT_FOUND",
      details: {
        familyId: "satoshi",
        provider: "api",
        retryable: false,
      },
    });
  });

  it("preserves API schema drift when official site establishes only absence", async () => {
    const service = catalogue(
      async (input) => jsonAt(String(input), { renamed: true }),
      async (input) =>
        responseAt(String(input), "missing", {
          status: 404,
          headers: { "content-type": "text/html" },
        }),
    );

    await expect(service.getFamily("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
      details: { provider: "api", retryable: false },
    });
  });

  it("labels API absence versus official family evidence as disagreement and incomplete", async () => {
    const list = (await fixtureJson("api-list.json")) as {
      count: number;
      count_total: number;
      fonts: Array<{ slug: string }>;
    };
    list.fonts = list.fonts.filter((font) => font.slug !== "satoshi");
    list.count = list.fonts.length;
    list.count_total = list.fonts.length;
    const siteUrl = "https://www.fontshare.com/fonts/satoshi";
    const html =
      '<meta name="fontshare:family-name" data-font-slug="satoshi" content="Satoshi">';
    const service = catalogue(
      async (input) => jsonAt(String(input), list),
      async () =>
        responseAt(siteUrl, html, { headers: { "content-type": "text/html" } }),
    );

    const result = await service.getFamily("satoshi");

    expect(result.warnings.map((warning) => warning.code)).toEqual([
      "FAMILY_NOT_FOUND",
      "PROVIDER_DISAGREEMENT",
      "INCOMPLETE_EVIDENCE",
    ]);
  });

  it("labels client-side bounded search and never claims server-side filtering", async () => {
    const service = catalogue(
      async (input) => jsonAt(String(input), await fixtureJson("api-list.json")),
      vi.fn<typeof fetch>(),
    );

    const result = await service.search("satoshi", { limit: 1 });

    expect(result).toMatchObject({ total: 1 });
    expect(result.warnings).toEqual([
      {
        code: "INCOMPLETE_EVIDENCE",
        message: "Search is client-side over the provider's bounded complete catalogue snapshot.",
        provider: "api",
        missingFields: ["serverSideQuery"],
      },
    ]);
  });

  it("returns controlled unsupported status for pairings", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const service = catalogue(fetchImpl, fetchImpl);

    await expect(service.getPairings(" SaToShi ")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: false },
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
