import { readFile } from "node:fs/promises";

import { describe, expect, it, vi } from "vitest";

import { CatalogueService } from "../../src/catalogue.js";
import {
  FontshareApiProvider,
  createFontshareApiProviderState,
} from "../../src/providers/fontshare-api.js";
import { OfficialSiteProvider } from "../../src/providers/official-site.js";

const retrievedAt = "2026-07-30T12:34:56.000Z";
const clock = () => new Date(retrievedAt);
const fixture = (name: string) =>
  readFile(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

function response(body: string, contentType: string, status = 200): Response {
  return new Response(body, { status, headers: { "content-type": contentType } });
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

describe("CatalogueService fallback orchestration", () => {
  it("falls back to official evidence after API schema rejection with a structured warning", async () => {
    const service = catalogue(
      async () =>
        response(
          JSON.stringify({ data: { renamedFamilyField: "private-shape" } }),
          "application/json",
        ),
      async () => response(await fixture("family-page.html"), "text/html"),
    );

    const result = await service.getFamily("satoshi");

    expect(result.family).toMatchObject({
      id: "satoshi",
      name: "Satoshi",
      provider: "official-site",
      retrievedAt,
      license: { class: "ITF_FFL", ambiguous: false, retrievedAt },
    });
    expect(result.warnings).toEqual([
      {
        code: "PROVIDER_SCHEMA_CHANGED",
        message: "The API response schema changed; official-site evidence was used.",
        provider: "api",
      },
    ]);
    expect(JSON.stringify(result)).not.toContain("private-shape");
  });

  it("does not turn missing official license evidence into a classification", async () => {
    const service = catalogue(
      async () => response("{\"unexpected\":true}", "application/json"),
      async () =>
        response(
          '<link rel="canonical" href="/fonts/satoshi"><meta property="og:title" content="Satoshi">',
          "text/html",
        ),
    );

    const result = await service.getFamily("satoshi");

    expect(result.family.license).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
    });
  });

  it("preserves schema-changed when an official link exists but family metadata is incomplete", async () => {
    const service = catalogue(
      async () => response("{\"unexpected\":true}", "application/json"),
      async () =>
        response('<link rel="canonical" href="/fonts/satoshi">', "text/html"),
    );

    await expect(service.getFamily("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
      details: { provider: "official-site", retryable: false },
    });
  });

  it("throws PROVIDER_UNAVAILABLE only when neither provider establishes the family", async () => {
    const apiFetch = vi.fn<typeof fetch>().mockResolvedValue(
      response("upstream unavailable secret", "application/json", 503),
    );
    const service = catalogue(
      apiFetch,
      async () => response("not found secret", "text/html", 404),
    );

    const error = await service.getFamily("satoshi").catch((caught: unknown) => caught);

    expect(apiFetch).toHaveBeenCalledTimes(3);
    expect(error).toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { familyId: "satoshi", retryable: true },
    });
    expect(JSON.stringify(error)).not.toContain("secret");
  });
});
