import { readFile } from "node:fs/promises";

import { afterEach, describe, expect, it, vi } from "vitest";

import { FontshareError } from "../../src/errors.js";
import {
  API_ORIGIN,
  MAX_PROVIDER_RESPONSE_BYTES,
  PROVIDER_TIMEOUT_MS,
  FontshareApiProvider,
  createFontshareApiProviderState,
  resetFontshareApiProviderState,
} from "../../src/providers/fontshare-api.js";
import { OfficialSiteProvider } from "../../src/providers/official-site.js";

const retrievedAt = "2026-07-30T12:34:56.000Z";
const clock = () => new Date(retrievedAt);
// API/HTML fixtures are minimal excerpts captured for boundary tests on 2026-07-30.
const fixture = (name: string) =>
  readFile(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

function response(
  body: ConstructorParameters<typeof Response>[0],
  init: ResponseInit & { url?: string } = {},
): Response {
  const { url, ...responseInit } = init;
  const result = new Response(body, responseInit);
  if (url !== undefined) {
    Object.defineProperty(result, "url", { value: url });
  }
  return result;
}

function jsonResponse(body: string, status = 200): Response {
  return response(body, {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function apiProvider(
  fetchImpl: typeof fetch,
  options: {
    sleep?: (milliseconds: number) => Promise<void>;
    jitter?: () => number;
  } = {},
): FontshareApiProvider {
  return new FontshareApiProvider({
    fetch: fetchImpl,
    clock,
    state: createFontshareApiProviderState(),
    sleep: options.sleep ?? (async () => undefined),
    jitter: options.jitter ?? (() => 0),
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("FontshareApiProvider normalization", () => {
  it("normalizes strict search data and discards allowed presentation fields", async () => {
    const provider = apiProvider(async () => jsonResponse(await fixture("api-search.json")));

    const result = await provider.search('sat & "oshi"', { limit: 7 });

    expect(result.total).toBe(1);
    expect(result.families).toEqual([
      {
        id: "satoshi",
        name: "Satoshi",
        familyUrl: "https://www.fontshare.com/fonts/satoshi",
        specimenUrl: "https://www.fontshare.com/fonts/satoshi/specimen",
        classification: "Geometric Sans",
        foundry: "Indian Type Foundry",
        weights: [300, 400, 500, 700, 900],
        widths: [5],
        scripts: ["Latin"],
        languages: ["English"],
        styleCount: 10,
        license: {
          class: "ITF_FFL",
          sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
          ambiguous: false,
          redistributable: false,
          evidenceText: "ITF Free Font License",
          retrievedAt,
        },
        provider: "api",
        retrievedAt,
      },
    ]);
    expect(result.families[0]).not.toHaveProperty("presentation");
  });

  it("normalizes family and pairing data into existing contracts", async () => {
    const familyBody = await fixture("api-family.json");
    const pairingBody = await fixture("api-pairings.json");
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(familyBody))
      .mockResolvedValueOnce(jsonResponse(pairingBody));
    const provider = apiProvider(fetchImpl);

    const family = await provider.getFamily("satoshi");
    const pairings = await provider.getPairings("satoshi", { limit: 3 });

    expect(family).toMatchObject({
      id: "satoshi",
      name: "Satoshi",
      provider: "api",
      retrievedAt,
      styles: [
        { id: "satoshi-regular", weight: 400, formats: ["woff2"] },
        { id: "satoshi-bold", weight: 700, formats: ["woff2"] },
      ],
    });
    expect(pairings).toEqual([
      expect.objectContaining({
        id: "general-sans",
        name: "General Sans",
        styleCount: 12,
        provider: "api",
        retrievedAt,
      }),
    ]);
  });

  it("uses only internally selected API paths and encodes query values", async () => {
    const requests: URL[] = [];
    const provider = apiProvider(async (input) => {
      requests.push(new URL(String(input)));
      return jsonResponse(await fixture("api-search.json"));
    });

    await provider.search("a&limit=999 / b", { limit: 4 });

    expect(API_ORIGIN).toBe("https://api.fontshare.com");
    expect(requests).toHaveLength(1);
    expect(requests[0]?.origin).toBe(API_ORIGIN);
    expect(requests[0]?.pathname).toBe("/v2/fonts");
    expect(requests[0]?.searchParams.get("query")).toBe("a&limit=999 / b");
    expect(requests[0]?.searchParams.get("limit")).toBe("4");
  });

  it.each([0, 101, Number.POSITIVE_INFINITY])(
    "rejects a non-finite search limit of %s without fetching",
    async (limit) => {
      const fetchImpl = vi.fn<typeof fetch>();
      const provider = apiProvider(fetchImpl);

      await expect(provider.search("satoshi", { limit })).rejects.toBeInstanceOf(
        RangeError,
      );
      expect(fetchImpl).not.toHaveBeenCalled();
    },
  );
});

describe("FontshareApiProvider strict transport", () => {
  it("rejects schema drift, redacts raw data, and opens its circuit", async () => {
    const secret = "secret-provider-body";
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse(JSON.stringify({ data: [{ renamed: secret }], total: 1 })),
    );
    const state = createFontshareApiProviderState();
    const provider = new FontshareApiProvider({
      fetch: fetchImpl,
      clock,
      state,
      sleep: async () => undefined,
      jitter: () => 0,
    });

    const first = await provider.search("satoshi").catch((error: unknown) => error);
    const second = await provider.search("general sans").catch((error: unknown) => error);

    expect(first).toBeInstanceOf(FontshareError);
    expect(first).toMatchObject({ code: "PROVIDER_SCHEMA_CHANGED" });
    expect(JSON.stringify(first)).not.toContain(secret);
    expect(String((first as Error).message)).not.toContain(secret);
    expect(second).toMatchObject({ code: "PROVIDER_SCHEMA_CHANGED" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    resetFontshareApiProviderState(state);
    await expect(provider.search("reset")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("accepts only JSON content types and does not retry mismatches", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(response("{}", { headers: { "content-type": "text/html" } }));
    const provider = apiProvider(fetchImpl);

    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects a redirect away from the internally selected API URL", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      response(await fixture("api-search.json"), {
        headers: { "content-type": "application/json" },
        url: `${API_ORIGIN}/v2/unselected-path`,
      }),
    );
    const provider = apiProvider(fetchImpl);

    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: false },
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects a response above 2 MiB without exposing its body", async () => {
    const secret = "never-leak-this";
    const body = secret.padEnd(MAX_PROVIDER_RESPONSE_BYTES + 1, "x");
    const provider = apiProvider(async () =>
      response(body, { headers: { "content-type": "application/json" } }),
    );

    const error = await provider.search("satoshi").catch((caught: unknown) => caught);

    expect(error).toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: {
        provider: "api",
        maxBytes: MAX_PROVIDER_RESPONSE_BYTES,
        receivedBytes: MAX_PROVIDER_RESPONSE_BYTES + 1,
      },
    });
    expect(JSON.stringify(error)).not.toContain(secret);
  });

  it("aborts timed-out requests after about five seconds and bounds retries", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("request body secret", "AbortError")),
          { once: true },
        );
      });
    });
    const provider = apiProvider(fetchImpl);

    const rejection = expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: true },
    });
    await vi.advanceTimersByTimeAsync(PROVIDER_TIMEOUT_MS * 3);

    await rejection;
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("retries transient responses with injected backoff and jitter", async () => {
    const sleeps: number[] = [];
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse("busy", 500))
      .mockResolvedValueOnce(jsonResponse(await fixture("api-search.json")));
    const provider = apiProvider(fetchImpl, {
      sleep: async (milliseconds) => {
        sleeps.push(milliseconds);
      },
      jitter: () => 7,
    });

    await expect(provider.search("satoshi")).resolves.toMatchObject({ total: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(sleeps).toEqual([107]);
  });

  it.each([400, 404])("does not retry HTTP %s", async (status) => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse("client-body-secret", status));
    const provider = apiProvider(fetchImpl);

    const error = await provider.getFamily("satoshi").catch((caught: unknown) => caught);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(error).toBeInstanceOf(FontshareError);
    expect(JSON.stringify(error)).not.toContain("client-body-secret");
  });
});

describe("OfficialSiteProvider evidence extraction", () => {
  it("extracts only explicit trusted canonical, license, specimen, embed, and download evidence", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      response(await fixture("family-page.html"), {
        headers: { "content-type": "text/html; charset=utf-8" },
        url: "https://www.fontshare.com/fonts/satoshi",
      }),
    );
    const provider = new OfficialSiteProvider({ fetch: fetchImpl, clock });

    const evidence = await provider.getFamilyEvidence("satoshi");

    expect(evidence).toEqual({
      family: {
        id: "satoshi",
        name: "Satoshi",
        styles: [],
        familyUrl: "https://www.fontshare.com/fonts/satoshi",
        specimenUrl: "https://www.fontshare.com/fonts/satoshi/specimen",
        license: {
          class: "ITF_FFL",
          sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
          ambiguous: false,
          redistributable: false,
          evidenceText: "ITF Free Font License",
          retrievedAt,
        },
        provider: "official-site",
        retrievedAt,
      },
      embedUrl: "https://www.fontshare.com/fonts/satoshi/embed",
      downloadUrl: "https://cdn.fontshare.com/satoshi.zip",
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://www.fontshare.com/fonts/satoshi",
      expect.objectContaining({ redirect: "follow", signal: expect.any(AbortSignal) }),
    );
  });

  it("leaves optional links missing and license ambiguous when explicit evidence is absent", async () => {
    const html =
      '<link rel="canonical" href="/fonts/satoshi"><meta property="og:title" content="Satoshi">';
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        response(html, { headers: { "content-type": "text/html" } }),
      clock,
    });

    const evidence = await provider.getFamilyEvidence("satoshi");

    expect(evidence).not.toHaveProperty("embedUrl");
    expect(evidence).not.toHaveProperty("downloadUrl");
    expect(evidence.family).not.toHaveProperty("specimenUrl");
    expect(evidence.family.license).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      sourceUrl: "https://www.fontshare.com/fonts/satoshi",
      retrievedAt,
    });
  });

  it.each([
    "http://www.fontshare.com/fonts/satoshi",
    "https://www.fontshare.com.evil.test/fonts/satoshi",
    "https://user@www.fontshare.com/fonts/satoshi",
    "https://www.fontshare.com:444/fonts/satoshi",
    "https://www.fontshare.com/licenses/itf-ffl",
  ])("rejects unsafe family references without fetching: %s", async (reference) => {
    const fetchImpl = vi.fn<typeof fetch>();
    const provider = new OfficialSiteProvider({ fetch: fetchImpl, clock });

    await expect(provider.getFamilyEvidence(reference)).rejects.toBeInstanceOf(
      TypeError,
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects a redirect to a suffix host", async () => {
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        response(await fixture("family-page.html"), {
          headers: { "content-type": "text/html" },
          url: "https://www.fontshare.com.evil.test/fonts/satoshi",
        }),
      clock,
    });

    await expect(provider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "official-site", retryable: false },
    });
  });

  it.each([
    ["query", "https://www.fontshare.com/fonts/satoshi?redirected=true"],
    ["fragment", "https://www.fontshare.com/fonts/satoshi#redirected"],
    ["bare query", "https://www.fontshare.com/fonts/satoshi?"],
    ["bare fragment", "https://www.fontshare.com/fonts/satoshi#"],
  ])("rejects a final redirect URL containing a %s", async (_kind, finalUrl) => {
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        response(await fixture("family-page.html"), {
          headers: { "content-type": "text/html" },
          url: finalUrl,
        }),
      clock,
    });

    await expect(provider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "official-site", retryable: false },
    });
  });

  it("drops suffix-host metadata links and rejects an untrusted canonical URL", async () => {
    const html = `
      <link rel="canonical" href="https://www.fontshare.com.evil.test/fonts/satoshi">
      <meta property="og:title" content="Satoshi">
      <a rel="license" href="https://www.fontshare.com.evil.test/licenses/itf-ffl">ITF</a>
      <a data-fontshare-download href="https://cdn.fontshare.com.evil.test/file.zip">Download</a>
    `;
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        response(html, { headers: { "content-type": "text/html" } }),
      clock,
    });

    await expect(provider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
  });

  it.each([
    ["query", "https://www.fontshare.com/fonts/satoshi?canonical=true"],
    ["fragment", "https://www.fontshare.com/fonts/satoshi#canonical"],
    ["bare query", "https://www.fontshare.com/fonts/satoshi?"],
    ["bare fragment", "https://www.fontshare.com/fonts/satoshi#"],
  ])("rejects canonical metadata containing a %s", async (_kind, canonicalUrl) => {
    const html = `
      <link rel="canonical" href="${canonicalUrl}">
      <meta property="og:title" content="Satoshi">
    `;
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        response(html, { headers: { "content-type": "text/html" } }),
      clock,
    });

    await expect(provider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
      details: { provider: "official-site", retryable: false },
    });
  });

  it("accepts one trailing slash and normalizes it to the canonical family URL", async () => {
    const html =
      '<link rel="canonical" href="/fonts/satoshi/"><meta property="og:title" content="Satoshi">';
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        response(html, {
          headers: { "content-type": "text/html" },
          url: "https://www.fontshare.com/fonts/satoshi/",
        }),
      clock,
    });

    await expect(provider.getFamilyEvidence("satoshi")).resolves.toMatchObject({
      family: { familyUrl: "https://www.fontshare.com/fonts/satoshi" },
    });
  });

  it("requires HTML and accepts a body exactly at the 2 MiB boundary", async () => {
    const prefix =
      '<link rel="canonical" href="/fonts/satoshi"><meta property="og:title" content="Satoshi">';
    const exactBody = prefix.padEnd(MAX_PROVIDER_RESPONSE_BYTES, " ");
    const exactProvider = new OfficialSiteProvider({
      fetch: async () =>
        response(exactBody, { headers: { "content-type": "text/html" } }),
      clock,
    });
    const wrongTypeProvider = new OfficialSiteProvider({
      fetch: async () =>
        response(prefix, { headers: { "content-type": "application/json" } }),
      clock,
    });

    await expect(exactProvider.getFamilyEvidence("satoshi")).resolves.toMatchObject({
      family: { id: "satoshi" },
    });
    await expect(wrongTypeProvider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
  });
});
