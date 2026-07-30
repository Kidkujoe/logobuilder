import { readFile } from "node:fs/promises";

import { afterEach, describe, expect, it, vi } from "vitest";

import { FontshareError } from "../../src/errors.js";
import {
  API_ORIGIN,
  MAX_PROVIDER_RESPONSE_BYTES,
  PROVIDER_TIMEOUT_MS,
  FontshareApiProvider,
  createFontshareApiProviderState,
} from "../../src/providers/fontshare-api.js";
import { OfficialSiteProvider } from "../../src/providers/official-site.js";

const retrievedAt = "2026-07-30T12:34:56.000Z";
const clock = () => new Date(retrievedAt);
// Minimal redacted excerpts of live responses observed 2026-07-30.
const fixture = (name: string) =>
  readFile(new URL(`../fixtures/${name}`, import.meta.url), "utf8");

function responseAt(
  requestUrl: string,
  body: ConstructorParameters<typeof Response>[0],
  init: ResponseInit = {},
): Response {
  const result = new Response(body, init);
  Object.defineProperty(result, "url", { value: requestUrl });
  return result;
}

function jsonAt(
  requestUrl: string,
  value: unknown,
  init: ResponseInit = {},
): Response {
  return responseAt(requestUrl, JSON.stringify(value), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...Object.fromEntries(new Headers(init.headers).entries()),
    },
  });
}

function cancellableResponseAt(
  requestUrl: string,
  body: string,
  init: ResponseInit = {},
): { response: Response; cancelled: ReturnType<typeof vi.fn> } {
  const cancelled = vi.fn();
  const encoded = new TextEncoder().encode(body);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoded);
    },
    cancel() {
      cancelled();
    },
  });
  return {
    response: responseAt(requestUrl, stream, init),
    cancelled,
  };
}

async function parsedFixture(name: string): Promise<unknown> {
  return JSON.parse(await fixture(name));
}

function apiProvider(
  fetchImpl: typeof fetch,
  options: {
    state?: ReturnType<typeof createFontshareApiProviderState>;
    sleep?: (milliseconds: number, signal: AbortSignal) => Promise<void>;
    jitter?: () => number;
  } = {},
): FontshareApiProvider {
  return new FontshareApiProvider({
    fetch: fetchImpl,
    clock,
    state: options.state ?? createFontshareApiProviderState(),
    sleep: options.sleep ?? (async () => undefined),
    jitter: options.jitter ?? (() => 0),
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("FontshareApiProvider observed contracts", () => {
  it("searches the complete bounded live list locally without sending query parameters", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      expect(url).toBe(`${API_ORIGIN}/v2/fonts`);
      expect(init).toMatchObject({ redirect: "manual" });
      return jsonAt(url, await parsedFixture("api-list.json"));
    });
    const provider = apiProvider(fetchImpl);

    const result = await provider.search("SAT", { limit: 1 });

    expect(result).toMatchObject({ total: 1, sourceComplete: true });
    expect(result.families).toEqual([
      expect.objectContaining({
        id: "satoshi",
        name: "Satoshi",
        familyUrl: "https://www.fontshare.com/fonts/satoshi",
        classification: "Sans",
        foundry: "Indian Type Foundry",
        styleCount: 2,
        weights: [400],
        scripts: ["latin"],
        provider: "api",
        retrievedAt,
        license: {
          class: "ITF_FFL",
          sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
          ambiguous: false,
          redistributable: false,
          evidenceText: "ITF Free Font License",
          retrievedAt,
        },
      }),
    ]);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("accepts observed presentation fields and strips only nested presentation decoration", async () => {
    const payload = (await parsedFixture("api-list.json")) as {
      fonts: Array<Record<string, unknown>>;
    };
    const first = payload.fonts[0] as {
      publisher: Record<string, unknown>;
      styles: Array<Record<string, unknown>>;
    };
    Object.assign(first, {
      designers: [
        {
          bio: "Observed designer biography",
          links: [{ name: "Website", url: "https://example.test" }],
          name: "Observed Designer",
          card_color: "private-decoration",
        },
      ],
      display_publisher_as_designer: false,
      font_tags: [{ name: "Branding", card_color: "private-decoration" }],
      inserted_at: "2021-03-12T20:49:05Z",
      is_hot: false,
      is_new: false,
      is_shortlisted: null,
      is_top: true,
      native_name: null,
      related_families: null,
      show_latin_metrics: true,
      story: "Observed presentation story",
      trials_enabled: true,
      version: "1.0",
      views: 100,
      views_recent: 10,
    });
    Object.assign(first.publisher, {
      bio: "Observed publisher biography",
      email: null,
      links: [{ name: "Website", url: "http://example.test" }],
    });
    first.styles[0]!.properties = {
      cap_height: 710,
      layout_card_color: "private-decoration",
    };
    (first.styles[0]!.weight as Record<string, unknown>).native_name = null;
    const fetchImpl = vi.fn<typeof fetch>(async (input) =>
      jsonAt(String(input), payload),
    );
    const provider = apiProvider(fetchImpl);

    const result = await provider.search("satoshi");

    expect(result.families[0]).not.toHaveProperty("preview");
    expect(JSON.stringify(result)).not.toContain("private-decoration");
    await expect(provider.search("satoshi")).resolves.toMatchObject({ total: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it.each(["license", "download_url", "slug_policy"])(
    "rejects unknown top-level core field %s and opens the circuit",
    async (field) => {
      const payload = (await parsedFixture("api-list.json")) as {
        fonts: Array<Record<string, unknown>>;
      };
      payload.fonts[0]![field] =
        field === "download_url"
          ? "https://example.test/private-font"
          : "private-core-evidence";
      const fetchImpl = vi.fn<typeof fetch>(async (input) =>
        jsonAt(String(input), payload),
      );
      const provider = apiProvider(fetchImpl);

      await expect(provider.search("satoshi")).rejects.toMatchObject({
        code: "PROVIDER_SCHEMA_CHANGED",
        details: { provider: "api", retryable: false },
      });
      await expect(provider.search("satoshi")).rejects.toMatchObject({
        code: "PROVIDER_SCHEMA_CHANGED",
      });
      expect(fetchImpl).toHaveBeenCalledOnce();
    },
  );

  it("normalizes a bounded comma-separated language list to unique trimmed values", async () => {
    const list = (await parsedFixture("api-list.json")) as {
      fonts: Array<Record<string, unknown>>;
    };
    const detail = (await parsedFixture("api-detail.json")) as {
      font: Record<string, unknown>;
    };
    const observedLanguages =
      " Afar, Afrikaans, Albanian, English, French, English , Vietnamese ";
    list.fonts[0]!.languages = observedLanguages;
    detail.font.languages = observedLanguages;
    const fetchImpl = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      return url === `${API_ORIGIN}/v2/fonts`
        ? jsonAt(url, list)
        : jsonAt(url, detail);
    });
    const provider = apiProvider(fetchImpl);

    await expect(provider.search("satoshi")).resolves.toMatchObject({
      families: [
        {
          languages: [
            "Afar",
            "Afrikaans",
            "Albanian",
            "English",
            "French",
            "Vietnamese",
          ],
        },
      ],
    });
    await expect(provider.getFamily("satoshi")).resolves.toMatchObject({
      languages: [
        "Afar",
        "Afrikaans",
        "Albanian",
        "English",
        "French",
        "Vietnamese",
      ],
    });
  });

  it("rejects a partial catalogue page instead of filtering incomplete data", async () => {
    const payload = (await parsedFixture("api-list.json")) as Record<string, unknown>;
    const provider = apiProvider(async (input) =>
      jsonAt(String(input), {
        ...payload,
        count_total: 3,
        has_more: true,
      }),
    );

    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: false },
    });
  });

  it("resolves a canonical slug to UUID before fetching and binding family detail", async () => {
    const requested: string[] = [];
    const fetchImpl = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      requested.push(url);
      return url === `${API_ORIGIN}/v2/fonts`
        ? jsonAt(url, await parsedFixture("api-list.json"))
        : jsonAt(url, await parsedFixture("api-detail.json"));
    });
    const provider = apiProvider(fetchImpl);

    const family = await provider.getFamily("satoshi");

    expect(requested).toEqual([
      `${API_ORIGIN}/v2/fonts`,
      `${API_ORIGIN}/v2/fonts/20e9fcdc-1e41-4559-a43d-1ede0adc8896`,
    ]);
    expect(family).toMatchObject({
      id: "satoshi",
      name: "Satoshi",
      familyUrl: "https://www.fontshare.com/fonts/satoshi",
      styles: [
        {
          id: "f76802dd-00eb-4073-b8bd-95c3827a1b55",
          name: "Regular",
          weight: 400,
          slant: "normal",
          variable: false,
        },
        {
          id: "472d820c-e6fb-4042-b165-5fef5b961ab1",
          name: "Variable",
          variable: true,
        },
      ],
      variableAxes: [
        { tag: "wght", name: "wght", min: 300, default: 660, max: 900 },
      ],
      features: ["ss04"],
      provider: "api",
      retrievedAt,
    });
    expect(family.styles[0]).toHaveProperty(
      "downloadUrl",
      "https://api.fontshare.com/v2/fonts/download/satoshi",
    );
  });

  it("normalizes the observed mixed-case upstream slug to the canonical public route", async () => {
    const list = (await parsedFixture("api-list.json")) as {
      fonts: Array<Record<string, unknown>>;
    };
    const detail = (await parsedFixture("api-detail.json")) as {
      font: Record<string, unknown>;
    };
    list.fonts[0]!.slug = "beVietnam-pro";
    list.fonts[0]!.name = "Be Vietnam Pro";
    detail.font.slug = "beVietnam-pro";
    detail.font.name = "Be Vietnam Pro";
    const fetchImpl = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      return url === `${API_ORIGIN}/v2/fonts`
        ? jsonAt(url, list)
        : jsonAt(url, detail);
    });
    const provider = apiProvider(fetchImpl);

    await expect(provider.getFamily("bevietnam-pro")).resolves.toMatchObject({
      name: "Be Vietnam Pro",
      familyUrl: "https://www.fontshare.com/fonts/bevietnam-pro",
    });
  });

  it.each([
    ["UUID", { id: "b1053935-ce3e-46a0-9eef-a1b74337212c" }],
    ["slug", { slug: "kihim" }],
  ])("rejects returned %s identity mismatch as schema drift", async (_field, patch) => {
    const detail = (await parsedFixture("api-detail.json")) as {
      font: Record<string, unknown>;
    };
    Object.assign(detail.font, patch);
    const fetchImpl = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      return url === `${API_ORIGIN}/v2/fonts`
        ? jsonAt(url, await parsedFixture("api-list.json"))
        : jsonAt(url, detail);
    });
    const provider = apiProvider(fetchImpl);

    await expect(provider.getFamily("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
  });

  it.each([
    "http://127.0.0.1/private",
    "https://example.com/font",
    "//cdn.fontshare.com.evil.test/wf/A/B/C",
    "//cdn.fontshare.com/wf/A/B/C?secret=true",
  ])("rejects a malicious core style URL: %s", async (file) => {
    const payload = (await parsedFixture("api-list.json")) as {
      fonts: Array<{ styles: Array<Record<string, unknown>> }>;
    };
    payload.fonts[0]!.styles[0]!.file = file;
    const provider = apiProvider(async (input) => jsonAt(String(input), payload));

    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
  });

  it("requires provider callers to supply a canonical slug", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const provider = apiProvider(fetchImpl);

    await expect(provider.getFamily(" Satoshi? ")).rejects.toBeInstanceOf(TypeError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns controlled unsupported status for unverified pairings without fetching", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const provider = apiProvider(fetchImpl);

    await expect(provider.getPairings("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: false },
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("FontshareApiProvider transport and circuit", () => {
  it("uses manual redirects, rejects them, and cancels the intermediate body", async () => {
    const requestUrl = `${API_ORIGIN}/v2/fonts`;
    const redirect = cancellableResponseAt(requestUrl, "redirect body", {
      status: 302,
      headers: { location: "http://169.254.169.254/latest/meta-data" },
    });
    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      expect(init?.redirect).toBe("manual");
      return redirect.response;
    });
    const provider = apiProvider(fetchImpl);

    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: false },
    });
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(redirect.cancelled).toHaveBeenCalledOnce();
  });

  it("cancels wrong-content-type and HTTP-error bodies without retrying 4xx", async () => {
    const url = `${API_ORIGIN}/v2/fonts`;
    const wrongType = cancellableResponseAt(url, "private html", {
      headers: { "content-type": "text/html" },
    });
    const clientError = cancellableResponseAt(url, "private 400 body", {
      status: 400,
      headers: { "content-type": "application/json" },
    });
    const wrongProvider = apiProvider(async () => wrongType.response);
    const fetchImpl = vi.fn<typeof fetch>(async () => clientError.response);
    const clientProvider = apiProvider(fetchImpl);

    await expect(wrongProvider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    await expect(clientProvider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { retryable: false },
    });
    expect(wrongType.cancelled).toHaveBeenCalledOnce();
    expect(clientError.cancelled).toHaveBeenCalledOnce();
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("treats 408 and 429 as transient and caps Retry-After", async () => {
    const sleeps: number[] = [];
    const url = `${API_ORIGIN}/v2/fonts`;
    const timeout = cancellableResponseAt(url, "timeout", {
      status: 408,
      headers: { "content-type": "application/json" },
    });
    const rateLimited = cancellableResponseAt(url, "rate limited", {
      status: 429,
      headers: {
        "content-type": "application/json",
        "retry-after": "999",
      },
    });
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(timeout.response)
      .mockResolvedValueOnce(rateLimited.response)
      .mockResolvedValueOnce(jsonAt(url, await parsedFixture("api-list.json")));
    const provider = apiProvider(fetchImpl, {
      sleep: async (milliseconds) => {
        sleeps.push(milliseconds);
      },
    });

    await expect(provider.search("satoshi")).resolves.toMatchObject({ total: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleeps).toEqual([100, 1_000]);
    expect(timeout.cancelled).toHaveBeenCalledOnce();
    expect(rateLimited.cancelled).toHaveBeenCalledOnce();
  });

  it("cancels a Content-Length oversized API response", async () => {
    const url = `${API_ORIGIN}/v2/fonts`;
    const oversized = cancellableResponseAt(url, "small body", {
      headers: {
        "content-type": "application/json",
        "content-length": String(MAX_PROVIDER_RESPONSE_BYTES + 1),
      },
    });
    const provider = apiProvider(async () => oversized.response);

    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { maxBytes: MAX_PROVIDER_RESPONSE_BYTES },
    });
    expect(oversized.cancelled).toHaveBeenCalledOnce();
  });

  it("bounds all timeout attempts under the operation deadline", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("private timeout", "AbortError")),
          { once: true },
        );
      });
    });
    const provider = apiProvider(fetchImpl);
    const rejection = expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { retryable: true },
    });

    await vi.advanceTimersByTimeAsync(PROVIDER_TIMEOUT_MS);
    await rejection;
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("aborts an injected retry sleeper at the shared operation deadline", async () => {
    vi.useFakeTimers();
    const url = `${API_ORIGIN}/v2/fonts`;
    let sleeperSignal: AbortSignal | undefined;
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      responseAt(url, "rate limited", {
        status: 429,
        headers: {
          "content-type": "application/json",
          "retry-after": "999",
        },
      }),
    );
    const provider = apiProvider(fetchImpl, {
      sleep: async (_milliseconds, signal) => {
        sleeperSignal = signal;
        await new Promise<void>((_resolve, reject) => {
          signal.addEventListener(
            "abort",
            () =>
              reject(
                new DOMException("private sleeper cancellation", "AbortError"),
              ),
            { once: true },
          );
        });
      },
    });
    const rejection = expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "api", retryable: true },
    });

    await vi.advanceTimersByTimeAsync(PROVIDER_TIMEOUT_MS);
    await rejection;
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(sleeperSignal?.aborted).toBe(true);
  });

  it("prevents a concurrent valid response from publishing after schema drift", async () => {
    const state = createFontshareApiProviderState();
    let releaseValid!: (response: Response) => void;
    const valid = new Promise<Response>((resolve) => {
      releaseValid = resolve;
    });
    const url = `${API_ORIGIN}/v2/fonts`;
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(async () => valid)
      .mockResolvedValueOnce(jsonAt(url, { renamed: true }));
    const provider = apiProvider(fetchImpl, { state });

    const pendingValid = provider.search("satoshi");
    await expect(provider.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    releaseValid(jsonAt(url, await parsedFixture("api-list.json")));
    await expect(pendingValid).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("rechecks circuit generation after sleep before retrying", async () => {
    const state = createFontshareApiProviderState();
    let releaseSleep!: () => void;
    const sleeping = new Promise<void>((resolve) => {
      releaseSleep = resolve;
    });
    const url = `${API_ORIGIN}/v2/fonts`;
    const transientFetch = vi.fn<typeof fetch>(async () =>
      responseAt(url, "busy", {
        status: 500,
        headers: { "content-type": "application/json" },
      }),
    );
    const transient = apiProvider(transientFetch, {
      state,
      sleep: async () => sleeping,
    });
    const drift = apiProvider(
      async () => jsonAt(url, { renamed: true }),
      { state },
    );

    const pending = transient.search("satoshi");
    await Promise.resolve();
    await expect(drift.search("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    releaseSleep();
    await expect(pending).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    expect(transientFetch).toHaveBeenCalledOnce();
  });
});

describe("OfficialSiteProvider manual redirects and evidence", () => {
  it("returns the official action URL and explicit missing fields for the live generic shell", async () => {
    const url = "https://www.fontshare.com/fonts/satoshi";
    const provider = new OfficialSiteProvider({
      fetch: async (_input, init) => {
        expect(init?.redirect).toBe("manual");
        return responseAt(url, await fixture("family-page.html"), {
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      },
      clock,
    });

    const evidence = await provider.getFamilyEvidence("satoshi");

    expect(evidence).toEqual({
      officialUrl: url,
      missingFields: [
        "familyName",
        "license",
        "styles",
        "specimenUrl",
        "embedUrl",
        "downloadUrl",
      ],
      retrievedAt,
    });
    expect(evidence).not.toHaveProperty("familyName");
  });

  it("uses only family-bound semantic selectors and approved purpose paths", async () => {
    const url = "https://www.fontshare.com/fonts/satoshi";
    const html = `
      <meta property="og:title" content="Wrong generic title">
      <meta name="fontshare:family-name" data-font-slug="satoshi" content="Satoshi">
      <meta name="fontshare:license-name" data-font-slug="satoshi" content="ITF Free Font License">
      <a rel="license" data-font-slug="satoshi" href="/licenses/itf-ffl">License</a>
      <a data-fontshare-purpose="specimen" data-font-slug="satoshi" href="/fonts/satoshi/specimen">Specimen</a>
      <a data-fontshare-purpose="embed" data-font-slug="satoshi" href="/fonts/satoshi/embed">Embed</a>
      <a data-fontshare-purpose="download" data-font-slug="satoshi" href="https://example.com/private">Download</a>
      <a data-fontshare-purpose="specimen" data-font-slug="kihim" href="/fonts/kihim/specimen">Other</a>
    `;
    const provider = new OfficialSiteProvider({
      fetch: async () =>
        responseAt(url, html, { headers: { "content-type": "text/html" } }),
      clock,
    });

    const evidence = await provider.getFamilyEvidence("satoshi");

    expect(evidence).toMatchObject({
      officialUrl: url,
      familyName: "Satoshi",
      specimenUrl: `${url}/specimen`,
      embedUrl: `${url}/embed`,
      license: {
        class: "ITF_FFL",
        sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
      },
    });
    expect(evidence).not.toHaveProperty("downloadUrl");
    expect(JSON.stringify(evidence)).not.toContain("example.com");
    expect(JSON.stringify(evidence)).not.toContain("kihim/specimen");
  });

  it.each([
    "http://127.0.0.1/private",
    "http://169.254.169.254/latest/meta-data",
    "https://www.fontshare.com/fonts/kihim",
    "https://www.fontshare.com/fonts/%73atoshi",
    "https://user@www.fontshare.com/fonts/satoshi",
    "https://www.fontshare.com:444/fonts/satoshi",
    "https://www.fontshare.com/fonts/satoshi?next=true",
    "https://www.fontshare.com/fonts/satoshi#next",
    "https://www.fontshare.com/fonts/satoshi?",
    "https://www.fontshare.com/fonts/satoshi#",
  ])("rejects an unsafe redirect before requesting its target: %s", async (location) => {
    const url = "https://www.fontshare.com/fonts/satoshi";
    const redirect = cancellableResponseAt(url, "redirect", {
      status: 302,
      headers: { location },
    });
    const fetchImpl = vi.fn<typeof fetch>(async () => redirect.response);
    const provider = new OfficialSiteProvider({ fetch: fetchImpl, clock });

    await expect(provider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "official-site", retryable: false },
    });
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(redirect.cancelled).toHaveBeenCalledOnce();
  });

  it("follows one validated trailing-slash redirect manually and cancels the intermediate body", async () => {
    const firstUrl = "https://www.fontshare.com/fonts/satoshi";
    const secondUrl = `${firstUrl}/`;
    const redirect = cancellableResponseAt(firstUrl, "redirect", {
      status: 308,
      headers: { location: "/fonts/satoshi/" },
    });
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(redirect.response)
      .mockResolvedValueOnce(
        responseAt(secondUrl, await fixture("family-page.html"), {
          headers: { "content-type": "text/html" },
        }),
      );
    const provider = new OfficialSiteProvider({ fetch: fetchImpl, clock });

    await expect(provider.getFamilyEvidence("satoshi")).resolves.toMatchObject({
      officialUrl: firstUrl,
    });
    expect(fetchImpl).toHaveBeenNthCalledWith(
      2,
      secondUrl,
      expect.objectContaining({ redirect: "manual" }),
    );
    expect(redirect.cancelled).toHaveBeenCalledOnce();
  });

  it("preserves one timeout deadline across a validated redirect chain", async () => {
    vi.useFakeTimers();
    const firstUrl = "https://www.fontshare.com/fonts/satoshi";
    const redirect = responseAt(firstUrl, null, {
      status: 302,
      headers: { location: "/fonts/satoshi/" },
    });
    const signals: AbortSignal[] = [];
    const fetchImpl = vi.fn<typeof fetch>(async (_input, init) => {
      signals.push(init!.signal as AbortSignal);
      if (signals.length === 1) {
        return redirect;
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("private timeout", "AbortError")),
          { once: true },
        );
      });
    });
    const provider = new OfficialSiteProvider({ fetch: fetchImpl, clock });
    const rejection = expect(
      provider.getFamilyEvidence("satoshi"),
    ).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { retryable: true },
    });

    await vi.advanceTimersByTimeAsync(PROVIDER_TIMEOUT_MS);
    await rejection;
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(signals[0]).toBe(signals[1]);
  });

  it.each([
    [404, "FAMILY_NOT_FOUND", false],
    [400, "PROVIDER_UNAVAILABLE", false],
    [429, "PROVIDER_UNAVAILABLE", true],
  ] as const)(
    "cancels an official-site HTTP %i body before returning %s",
    async (status, code, retryable) => {
      const url = "https://www.fontshare.com/fonts/satoshi";
      const result = cancellableResponseAt(url, "private error body", {
        status,
        headers: { "content-type": "text/html" },
      });
      const provider = new OfficialSiteProvider({
        fetch: async () => result.response,
        clock,
      });

      await expect(provider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
        code,
        details: { provider: "official-site", retryable },
      });
      expect(result.cancelled).toHaveBeenCalledOnce();
    },
  );

  it("cancels oversized and wrong-content-type official responses", async () => {
    const url = "https://www.fontshare.com/fonts/satoshi";
    const oversized = cancellableResponseAt(url, "small", {
      headers: {
        "content-type": "text/html",
        "content-length": String(MAX_PROVIDER_RESPONSE_BYTES + 1),
      },
    });
    const wrongType = cancellableResponseAt(url, "private json", {
      headers: { "content-type": "application/json" },
    });
    const oversizedProvider = new OfficialSiteProvider({
      fetch: async () => oversized.response,
      clock,
    });
    const wrongTypeProvider = new OfficialSiteProvider({
      fetch: async () => wrongType.response,
      clock,
    });

    await expect(oversizedProvider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { maxBytes: MAX_PROVIDER_RESPONSE_BYTES },
    });
    await expect(wrongTypeProvider.getFamilyEvidence("satoshi")).rejects.toMatchObject({
      code: "PROVIDER_SCHEMA_CHANGED",
    });
    expect(oversized.cancelled).toHaveBeenCalledOnce();
    expect(wrongType.cancelled).toHaveBeenCalledOnce();
  });

  it.each([
    ["network TypeError", new TypeError("private DNS failure")],
    [
      "AbortError",
      new DOMException("private socket cancellation", "AbortError"),
    ],
  ])("redacts %s fetch failures as retryable unavailability", async (_label, failure) => {
    const provider = new OfficialSiteProvider({
      fetch: async () => {
        throw failure;
      },
      clock,
    });

    const error = await provider.getFamilyEvidence("satoshi").catch(
      (caught: unknown) => caught,
    );

    expect(error).toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      details: { provider: "official-site", retryable: true },
    });
    expect(String((error as Error).message)).not.toContain("private");
  });

  it.each(["Satoshi", "satoshi?", "satoshi#"])(
    "rejects non-canonical slug input without fetching: %s",
    async (slug) => {
      const fetchImpl = vi.fn<typeof fetch>();
      const provider = new OfficialSiteProvider({ fetch: fetchImpl, clock });

      await expect(provider.getFamilyEvidence(slug)).rejects.toBeInstanceOf(TypeError);
      expect(fetchImpl).not.toHaveBeenCalled();
    },
  );
});

const liveContractTest =
  process.env.FONTSHARE_LIVE_CONTRACT === "1" ? it : it.skip;

liveContractTest(
  "matches the opt-in live read-only list/detail contract",
  async () => {
    const provider = new FontshareApiProvider({
      fetch: globalThis.fetch,
      clock: () => new Date(),
      state: createFontshareApiProviderState(),
    });

    const search = await provider.search("satoshi", { limit: 1 });
    expect(search.sourceComplete).toBe(true);
    expect(search.families[0]?.familyUrl).toBe(
      "https://www.fontshare.com/fonts/satoshi",
    );
    await expect(provider.getFamily("satoshi")).resolves.toMatchObject({
      name: "Satoshi",
      familyUrl: "https://www.fontshare.com/fonts/satoshi",
    });
  },
  20_000,
);
