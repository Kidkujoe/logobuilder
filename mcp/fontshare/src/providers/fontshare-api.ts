import { z } from "zod";

import { FontshareError } from "../errors.js";
import { classifyLicense } from "../licensing/classify.js";
import {
  FontFamilySchema,
  FontSummarySchema,
  type FontFamily,
  type FontSummary,
  type LicenseEvidence,
} from "../schemas.js";

export const API_ORIGIN = "https://api.fontshare.com";
export const PROVIDER_TIMEOUT_MS = 5_000;
export const MAX_PROVIDER_RESPONSE_BYTES = 2 * 1024 * 1024;

const MAX_ATTEMPTS = 3;
const JSON_CONTENT_TYPE = /^(?:application\/json|application\/[^;]+\+json)(?:;|$)/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const nonBlank = z.string().trim().min(1);
const httpsUrl = z
  .string()
  .url()
  .refine((value) => new URL(value).protocol === "https:");

const upstreamLicenseSchema = z
  .object({
    name: nonBlank.optional(),
    url: httpsUrl.optional(),
  })
  .strict();

const upstreamAxisSchema = z
  .object({
    tag: z.string().regex(/^[A-Za-z0-9]{4}$/),
    name: nonBlank.optional(),
    min: z.number().finite(),
    default: z.number().finite(),
    max: z.number().finite(),
  })
  .strict()
  .superRefine((axis, context) => {
    if (axis.min > axis.default || axis.default > axis.max) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["default"],
        message: "Provider axis bounds are inconsistent",
      });
    }
  });

const upstreamPresentationSchema = z
  .object({
    cardLabel: nonBlank.optional(),
  })
  .strict();

const upstreamSummarySchema = z
  .object({
    id: nonBlank,
    name: nonBlank,
    slug: z.string().regex(slugPattern),
    familyUrl: httpsUrl,
    specimenUrl: httpsUrl.optional(),
    classification: nonBlank.optional(),
    foundry: nonBlank.optional(),
    weights: z.array(z.number().int().min(1).max(1000)).optional(),
    widths: z.array(z.number().int().min(1).max(9)).optional(),
    variableAxes: z.array(upstreamAxisSchema).optional(),
    scripts: z.array(nonBlank).optional(),
    languages: z.array(nonBlank).optional(),
    styleCount: z.number().int().nonnegative(),
    license: upstreamLicenseSchema,
    presentation: upstreamPresentationSchema.optional(),
  })
  .strict();

const upstreamStyleSchema = z
  .object({
    id: nonBlank,
    name: nonBlank,
    weight: z.number().int().min(1).max(1000).optional(),
    width: z.number().int().min(1).max(9).optional(),
    slant: z.enum(["normal", "italic", "oblique"]).optional(),
    variable: z.boolean().optional(),
    axes: z.array(upstreamAxisSchema).optional(),
    formats: z.array(z.enum(["ttf", "otf", "woff", "woff2"])).optional(),
    features: z.array(nonBlank).optional(),
    specimenUrl: httpsUrl.optional(),
    downloadUrl: httpsUrl.optional(),
  })
  .strict();

const upstreamFamilySchema = z
  .object({
    id: nonBlank,
    name: nonBlank,
    slug: z.string().regex(slugPattern),
    familyUrl: httpsUrl,
    specimenUrl: httpsUrl.optional(),
    classification: nonBlank.optional(),
    foundry: nonBlank.optional(),
    weights: z.array(z.number().int().min(1).max(1000)).optional(),
    widths: z.array(z.number().int().min(1).max(9)).optional(),
    variableAxes: z.array(upstreamAxisSchema).optional(),
    scripts: z.array(nonBlank).optional(),
    languages: z.array(nonBlank).optional(),
    features: z.array(nonBlank).optional(),
    license: upstreamLicenseSchema,
    styles: z.array(upstreamStyleSchema),
    presentation: upstreamPresentationSchema.optional(),
  })
  .strict();

const upstreamSearchSchema = z
  .object({
    data: z.array(upstreamSummarySchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

const upstreamFamilyResponseSchema = z
  .object({
    data: upstreamFamilySchema,
  })
  .strict();

const upstreamPairingsSchema = z
  .object({
    data: z.array(upstreamSummarySchema),
  })
  .strict();

type ProviderState = Readonly<{ stateKind: "fontshare-api-health" }>;

const health = new WeakMap<ProviderState, { unhealthy: boolean }>();

function newProviderState(): ProviderState {
  const state = Object.freeze({
    stateKind: "fontshare-api-health" as const,
  });
  health.set(state, { unhealthy: false });
  return state;
}

const defaultState = newProviderState();

export function createFontshareApiProviderState(): ProviderState {
  return newProviderState();
}

export function resetFontshareApiProviderState(
  state: ProviderState = defaultState,
): void {
  const status = health.get(state);
  if (status === undefined) {
    throw new TypeError("Invalid Fontshare API provider state");
  }
  status.unhealthy = false;
}

function providerStatus(state: ProviderState): { unhealthy: boolean } {
  const status = health.get(state);
  if (status === undefined) {
    throw new TypeError("Invalid Fontshare API provider state");
  }
  return status;
}

class SchemaChangedError extends Error {}

class ResponseTooLargeError extends Error {
  constructor(readonly receivedBytes: number) {
    super("Provider response exceeded the byte limit");
  }
}

class TransientResponseError extends Error {}

class NonRetryableResponseError extends Error {
  constructor(readonly status: number) {
    super("Provider returned a non-retryable response");
  }
}

export type ProviderClock = () => Date;
export type ProviderSleep = (milliseconds: number) => Promise<void>;

export type FontshareApiProviderDependencies = Readonly<{
  fetch: typeof fetch;
  clock: ProviderClock;
  sleep?: ProviderSleep;
  jitter?: () => number;
  state?: ProviderState;
}>;

export type SearchOptions = Readonly<{ limit?: number }>;
export type PairingOptions = Readonly<{ limit?: number }>;
export type CatalogueSearchPage = Readonly<{
  families: FontSummary[];
  total: number;
}>;

function normalizedSlug(value: string): string {
  const slug = value.trim().toLowerCase();
  if (!slugPattern.test(slug)) {
    throw new TypeError("Family slug must contain lowercase letters, numbers, and hyphens");
  }
  return slug;
}

function boundedInteger(
  value: number | undefined,
  defaultValue: number,
  maximum: number,
  label: string,
): number {
  const result = value ?? defaultValue;
  if (!Number.isFinite(result) || !Number.isInteger(result) || result < 1 || result > maximum) {
    throw new RangeError(`${label} must be an integer between 1 and ${maximum}`);
  }
  return result;
}

function timestamp(clock: ProviderClock): string {
  return clock().toISOString();
}

function licenseEvidence(
  license: z.infer<typeof upstreamLicenseSchema>,
  fallbackSource: string,
  retrievedAt: string,
): LicenseEvidence {
  return {
    ...classifyLicense(license.name, license.url ?? fallbackSource),
    retrievedAt,
  };
}

function normalizeSummary(
  value: z.infer<typeof upstreamSummarySchema>,
  retrievedAt: string,
): FontSummary {
  const summary = {
    id: value.id,
    name: value.name,
    familyUrl: value.familyUrl,
    ...(value.specimenUrl === undefined ? {} : { specimenUrl: value.specimenUrl }),
    ...(value.classification === undefined
      ? {}
      : { classification: value.classification }),
    ...(value.foundry === undefined ? {} : { foundry: value.foundry }),
    ...(value.weights === undefined ? {} : { weights: value.weights }),
    ...(value.widths === undefined ? {} : { widths: value.widths }),
    ...(value.variableAxes === undefined
      ? {}
      : { variableAxes: value.variableAxes }),
    ...(value.scripts === undefined ? {} : { scripts: value.scripts }),
    ...(value.languages === undefined ? {} : { languages: value.languages }),
    styleCount: value.styleCount,
    license: licenseEvidence(value.license, value.familyUrl, retrievedAt),
    provider: "api" as const,
    retrievedAt,
  };
  return FontSummarySchema.parse(summary);
}

function normalizeFamily(
  value: z.infer<typeof upstreamFamilySchema>,
  retrievedAt: string,
): FontFamily {
  const family = {
    id: value.id,
    name: value.name,
    styles: value.styles,
    familyUrl: value.familyUrl,
    ...(value.specimenUrl === undefined ? {} : { specimenUrl: value.specimenUrl }),
    ...(value.classification === undefined
      ? {}
      : { classification: value.classification }),
    ...(value.foundry === undefined ? {} : { foundry: value.foundry }),
    ...(value.weights === undefined ? {} : { weights: value.weights }),
    ...(value.widths === undefined ? {} : { widths: value.widths }),
    ...(value.variableAxes === undefined
      ? {}
      : { variableAxes: value.variableAxes }),
    ...(value.scripts === undefined ? {} : { scripts: value.scripts }),
    ...(value.languages === undefined ? {} : { languages: value.languages }),
    ...(value.features === undefined ? {} : { features: value.features }),
    license: licenseEvidence(value.license, value.familyUrl, retrievedAt),
    provider: "api" as const,
    retrievedAt,
  };
  return FontFamilySchema.parse(family);
}

async function readBoundedBody(response: Response): Promise<string> {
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
  let body = "";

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
    body += decoder.decode(chunk.value, { stream: true });
  }

  return body + decoder.decode();
}

function validateApiResponseUrl(response: Response, requestedUrl: URL): void {
  if (response.url === "") {
    return;
  }
  const finalUrl = new URL(response.url);
  if (
    finalUrl.protocol !== "https:" ||
    finalUrl.origin !== API_ORIGIN ||
    finalUrl.username !== "" ||
    finalUrl.password !== "" ||
    finalUrl.href !== requestedUrl.href
  ) {
    throw new NonRetryableResponseError(response.status);
  }
}

export class FontshareApiProvider {
  readonly #fetch: typeof fetch;
  readonly #clock: ProviderClock;
  readonly #sleep: ProviderSleep;
  readonly #jitter: () => number;
  readonly #state: ProviderState;

  constructor(dependencies: FontshareApiProviderDependencies) {
    this.#fetch = dependencies.fetch;
    this.#clock = dependencies.clock;
    this.#sleep = dependencies.sleep ?? (async (milliseconds) => {
      await new Promise((resolve) => setTimeout(resolve, milliseconds));
    });
    this.#jitter = dependencies.jitter ?? (() => Math.floor(Math.random() * 50));
    this.#state = dependencies.state ?? defaultState;
    providerStatus(this.#state);
  }

  async search(query: string, options: SearchOptions = {}): Promise<CatalogueSearchPage> {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length === 0 || normalizedQuery.length > 200) {
      throw new TypeError("Search query must contain between 1 and 200 characters");
    }
    const limit = boundedInteger(options.limit, 20, 100, "Search limit");
    const url = new URL("/v2/fonts", API_ORIGIN);
    url.searchParams.set("query", normalizedQuery);
    url.searchParams.set("limit", String(limit));
    const parsed = await this.#request(url, upstreamSearchSchema);
    const retrievedAt = timestamp(this.#clock);
    return {
      families: parsed.data.map((family) => normalizeSummary(family, retrievedAt)),
      total: parsed.total,
    };
  }

  async getFamily(familySlug: string): Promise<FontFamily> {
    const slug = normalizedSlug(familySlug);
    const url = new URL(`/v2/fonts/${encodeURIComponent(slug)}`, API_ORIGIN);
    const parsed = await this.#request(url, upstreamFamilyResponseSchema);
    return normalizeFamily(parsed.data, timestamp(this.#clock));
  }

  async getPairings(
    familySlug: string,
    options: PairingOptions = {},
  ): Promise<FontSummary[]> {
    const slug = normalizedSlug(familySlug);
    const limit = boundedInteger(options.limit, 5, 20, "Pairing limit");
    const url = new URL(
      `/v2/fonts/${encodeURIComponent(slug)}/pairings`,
      API_ORIGIN,
    );
    url.searchParams.set("limit", String(limit));
    const parsed = await this.#request(url, upstreamPairingsSchema);
    const retrievedAt = timestamp(this.#clock);
    return parsed.data.map((family) => normalizeSummary(family, retrievedAt));
  }

  async #request<T>(url: URL, schema: z.ZodType<T>): Promise<T> {
    if (providerStatus(this.#state).unhealthy) {
      throw new FontshareError(
        "PROVIDER_SCHEMA_CHANGED",
        "Fontshare API validation is disabled for this process after schema drift.",
        { provider: "api", retryable: false },
      );
    }

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      try {
        const body = await this.#fetchBody(url);
        let decoded: unknown;
        try {
          decoded = JSON.parse(body);
        } catch {
          throw new SchemaChangedError("Provider returned invalid JSON");
        }
        const result = schema.safeParse(decoded);
        if (!result.success) {
          throw new SchemaChangedError("Provider response failed schema validation");
        }
        return result.data;
      } catch (error) {
        if (error instanceof SchemaChangedError) {
          providerStatus(this.#state).unhealthy = true;
          throw new FontshareError(
            "PROVIDER_SCHEMA_CHANGED",
            "Fontshare API response failed strict validation.",
            { provider: "api", retryable: false },
          );
        }
        if (error instanceof ResponseTooLargeError) {
          throw new FontshareError(
            "PROVIDER_UNAVAILABLE",
            "Fontshare API response exceeded the safety limit.",
            {
              provider: "api",
              retryable: false,
              maxBytes: MAX_PROVIDER_RESPONSE_BYTES,
              receivedBytes: error.receivedBytes,
            },
          );
        }
        if (error instanceof NonRetryableResponseError) {
          const code = error.status === 404 ? "FAMILY_NOT_FOUND" : "PROVIDER_UNAVAILABLE";
          throw new FontshareError(code, "Fontshare API returned a client error.", {
            provider: "api",
            retryable: false,
          });
        }

        if (attempt === MAX_ATTEMPTS - 1) {
          throw new FontshareError(
            "PROVIDER_UNAVAILABLE",
            "Fontshare API request failed after bounded retries.",
            { provider: "api", retryable: true },
          );
        }
        const jitter = Math.max(0, Math.floor(this.#jitter()));
        await this.#sleep(100 * 2 ** attempt + jitter);
      }
    }

    throw new FontshareError("INTERNAL_ERROR", "Unreachable provider state");
  }

  async #fetchBody(url: URL): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);

    try {
      const response = await this.#fetch(url.href, {
        method: "GET",
        headers: { accept: "application/json" },
        redirect: "follow",
        signal: controller.signal,
      });
      validateApiResponseUrl(response, url);

      if (response.status === 429 || response.status >= 500) {
        await response.body?.cancel();
        throw new TransientResponseError();
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw new NonRetryableResponseError(response.status);
      }

      const contentType = response.headers.get("content-type")?.trim() ?? "";
      if (!JSON_CONTENT_TYPE.test(contentType)) {
        await response.body?.cancel();
        throw new SchemaChangedError("Provider returned a non-JSON response");
      }
      return await readBoundedBody(response);
    } finally {
      clearTimeout(timeout);
    }
  }
}
