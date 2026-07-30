import { z } from "zod";

import { FontshareError } from "../errors.js";
import { classifyLicense } from "../licensing/classify.js";
import {
  FontFamilySchema,
  FontSummarySchema,
  type FontFamily,
  type FontStyle,
  type FontSummary,
  type LicenseEvidence,
  type VariableAxis,
} from "../schemas.js";
import {
  ResponseTooLargeError,
  cancelResponseBody,
  readBoundedText,
} from "./http.js";

export const API_ORIGIN = "https://api.fontshare.com";
export const PROVIDER_TIMEOUT_MS = 5_000;
export const MAX_PROVIDER_RESPONSE_BYTES = 2 * 1024 * 1024;

const MAX_ATTEMPTS = 3;
const MAX_RETRY_AFTER_MS = 1_000;
const MAX_CATALOGUE_FONTS = 500;
const JSON_CONTENT_TYPE =
  /^(?:application\/json|application\/[^;]+\+json)(?:;|$)/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const upstreamSlugPattern = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/;
const cdnStyleFilePattern =
  /^\/\/cdn\.fontshare\.com\/wf\/[A-Z0-9]+\/[A-Z0-9]+\/[A-Z0-9]+$/i;
const MAX_LANGUAGES_FIELD_LENGTH = 20_000;

const nonBlank = z.string().trim().min(1);
const uuid = z.string().uuid();
const presentationText = (maximum: number) => z.string().max(maximum);

const upstreamPresentationLinkSchema = z
  .object({
    name: presentationText(200),
    url: presentationText(2_048).nullable(),
  })
  .strip();

const upstreamDesignerSchema = z
  .object({
    bio: presentationText(100_000),
    links: z.array(upstreamPresentationLinkSchema).max(100),
    name: nonBlank,
  })
  .strip();

const upstreamFontTagSchema = z
  .object({
    name: nonBlank,
  })
  .strip();

const upstreamStylePropertiesSchema = z
  .object({
    ascending_leading: z.number().finite().nullable().optional(),
    body_height: z.number().finite().nullable().optional(),
    cap_height: z.number().finite().nullable().optional(),
    descending_leading: z.number().finite().nullable().optional(),
    max_char_width: z.number().finite().nullable().optional(),
    x_height: z.number().finite().nullable().optional(),
    y_max: z.number().finite().nullable().optional(),
    y_min: z.number().finite().nullable().optional(),
  })
  .strip();

const upstreamAxisSchema = z
  .object({
    name: nonBlank,
    property: z.string().regex(/^[A-Za-z0-9]{4}$/),
    range_default: z.number().finite(),
    range_left: z.number().finite(),
    range_right: z.number().finite(),
  })
  .strict()
  .superRefine((axis, context) => {
    if (
      axis.range_left > axis.range_default ||
      axis.range_default > axis.range_right
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["range_default"],
        message: "Provider axis bounds are inconsistent",
      });
    }
  });

const upstreamFeatureSchema = z
  .object({
    name: nonBlank.nullable(),
    on_by_default: z.boolean(),
    tag: z.string().regex(/^[A-Za-z0-9]{4}$/),
  })
  .strict();

const upstreamWeightSchema = z
  .object({
    label: nonBlank,
    name: nonBlank,
    native_name: presentationText(500).nullable().optional(),
    number: z.number().int().min(1).max(1000),
    weight: z.number().int().min(0).max(1000),
  })
  .strict();

const upstreamStyleSchema = z
  .object({
    default: z.boolean(),
    file: z.string().regex(cdnStyleFilePattern),
    id: uuid,
    is_italic: z.boolean(),
    is_variable: z.boolean(),
    properties: upstreamStylePropertiesSchema.optional(),
    weight: upstreamWeightSchema,
  })
  .strict();

const upstreamPublisherSchema = z
  .object({
    id: uuid,
    name: nonBlank,
    bio: presentationText(100_000).optional(),
    email: presentationText(500).nullable().optional(),
    links: z.array(upstreamPresentationLinkSchema).max(100).optional(),
  })
  .strict();

const upstreamFontSchema = z
  .object({
    axes: z.array(upstreamAxisSchema),
    category: nonBlank,
    designers: z.array(upstreamDesignerSchema).max(100).optional(),
    display_publisher_as_designer: z.boolean().optional(),
    features: z.array(upstreamFeatureSchema),
    font_tags: z.array(upstreamFontTagSchema).max(100).optional(),
    id: uuid,
    inserted_at: z.string().datetime({ offset: true }).optional(),
    is_hot: z.boolean().optional(),
    is_new: z.boolean().optional(),
    is_shortlisted: z.boolean().nullable().optional(),
    is_top: z.boolean().optional(),
    languages: z.string().max(MAX_LANGUAGES_FIELD_LENGTH).nullable(),
    license_type: z.enum(["itf_ffl", "sil_ofl"]),
    name: nonBlank,
    native_name: presentationText(500).nullable().optional(),
    publisher: upstreamPublisherSchema.nullable(),
    related_families: z.null().optional(),
    script: nonBlank.nullable(),
    show_latin_metrics: z.boolean().optional(),
    slug: z.string().regex(upstreamSlugPattern),
    story: presentationText(100_000).optional(),
    styles: z.array(upstreamStyleSchema),
    trials_enabled: z.boolean().nullable().optional(),
    version: presentationText(100).optional(),
    views: z.number().int().nonnegative().optional(),
    views_recent: z.number().int().nonnegative().optional(),
  })
  .strict();

const upstreamListSchema = z
  .object({
    count: z.number().int().nonnegative(),
    count_total: z.number().int().nonnegative(),
    fonts: z.array(upstreamFontSchema),
    has_more: z.boolean(),
  })
  .strict()
  .superRefine((list, context) => {
    const ids = new Set<string>();
    const slugs = new Set<string>();
    list.fonts.forEach((font, index) => {
      if (ids.has(font.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fonts", index, "id"],
          message: "Provider font UUIDs must be unique",
        });
      }
      const publicSlug = font.slug.toLowerCase();
      if (slugs.has(publicSlug)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fonts", index, "slug"],
          message: "Provider font slugs must be unique after case folding",
        });
      }
      ids.add(font.id);
      slugs.add(publicSlug);
    });
  });

const upstreamDetailSchema = z
  .object({
    font: upstreamFontSchema,
  })
  .strict();

type UpstreamFont = z.infer<typeof upstreamFontSchema>;

type ProviderState = Readonly<{ stateKind: "fontshare-api-health" }>;
type ProviderHealth = { unhealthy: boolean; generation: number };

const health = new WeakMap<ProviderState, ProviderHealth>();

function newProviderState(): ProviderState {
  const state = Object.freeze({
    stateKind: "fontshare-api-health" as const,
  });
  health.set(state, { unhealthy: false, generation: 0 });
  return state;
}

const defaultState = newProviderState();

export function createFontshareApiProviderState(): ProviderState {
  return newProviderState();
}

export function resetFontshareApiProviderState(
  state: ProviderState = defaultState,
): void {
  const status = providerStatus(state);
  status.unhealthy = false;
  status.generation += 1;
}

function providerStatus(state: ProviderState): ProviderHealth {
  const status = health.get(state);
  if (status === undefined) {
    throw new TypeError("Invalid Fontshare API provider state");
  }
  return status;
}

class SchemaChangedError extends Error {}
class CircuitChangedError extends Error {}
class RedirectRejectedError extends Error {}

class TransientResponseError extends Error {
  constructor(readonly retryAfterMs?: number) {
    super("Provider returned a transient response");
  }
}

class NonRetryableResponseError extends Error {
  constructor() {
    super("Provider returned a non-retryable response");
  }
}

export type ProviderClock = () => Date;
export type ProviderSleep = (
  milliseconds: number,
  signal: AbortSignal,
) => Promise<void>;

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
  sourceComplete: true;
}>;

function canonicalSlug(value: string): string {
  if (!slugPattern.test(value)) {
    throw new TypeError("Family slug must already be canonical");
  }
  return value;
}

function abortAwareSleep(
  milliseconds: number,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Provider sleep aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Provider sleep aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function boundedInteger(
  value: number | undefined,
  defaultValue: number,
  maximum: number,
  label: string,
): number {
  const result = value ?? defaultValue;
  if (
    !Number.isFinite(result) ||
    !Number.isInteger(result) ||
    result < 1 ||
    result > maximum
  ) {
    throw new RangeError(`${label} must be an integer between 1 and ${maximum}`);
  }
  return result;
}

function familyUrl(slug: string): string {
  return `https://www.fontshare.com/fonts/${encodeURIComponent(slug.toLowerCase())}`;
}

function licenseEvidence(
  value: UpstreamFont["license_type"],
  retrievedAt: string,
): LicenseEvidence {
  const evidence =
    value === "itf_ffl"
      ? classifyLicense(
          "ITF Free Font License",
          "https://www.fontshare.com/licenses/itf-ffl",
        )
      : classifyLicense(
          "SIL Open Font License 1.1",
          "https://openfontlicense.org/",
        );
  return { ...evidence, retrievedAt };
}

function variableAxes(font: UpstreamFont): VariableAxis[] | undefined {
  if (font.axes.length === 0) {
    return undefined;
  }
  return font.axes.map((axis) => ({
    tag: axis.property,
    name: axis.name,
    min: axis.range_left,
    default: axis.range_default,
    max: axis.range_right,
  }));
}

function normalizedWeights(font: UpstreamFont): number[] | undefined {
  const values = [
    ...new Set(
      font.styles
        .map((style) => style.weight.weight)
        .filter((weight) => weight >= 1),
    ),
  ].sort((left, right) => left - right);
  return values.length === 0 ? undefined : values;
}

function normalizedLanguages(font: UpstreamFont): string[] | undefined {
  if (font.languages === null) {
    return undefined;
  }
  const languages = [
    ...new Set(
      font.languages
        .split(",")
        .map((language) => language.trim())
        .filter((language) => language.length > 0),
    ),
  ];
  return languages.length === 0 ? undefined : languages;
}

function normalizedStyles(font: UpstreamFont): FontStyle[] {
  const axes = variableAxes(font);
  const downloadUrl =
    `https://api.fontshare.com/v2/fonts/download/${font.slug.toLowerCase()}`;
  return font.styles.map((style) => {
    const weight = style.weight.weight;
    return {
      id: style.id,
      name: style.weight.label,
      ...(weight < 1 ? {} : { weight }),
      slant: style.is_italic ? ("italic" as const) : ("normal" as const),
      variable: style.is_variable,
      ...(style.is_variable && axes !== undefined ? { axes } : {}),
      downloadUrl,
    };
  });
}

function normalizeSummary(
  font: UpstreamFont,
  retrievedAt: string,
): FontSummary {
  const axes = variableAxes(font);
  const languages = normalizedLanguages(font);
  const weights = normalizedWeights(font);
  return FontSummarySchema.parse({
    id: font.slug.toLowerCase(),
    name: font.name,
    familyUrl: familyUrl(font.slug),
    classification: font.category,
    ...(font.publisher === null ? {} : { foundry: font.publisher.name }),
    ...(weights === undefined ? {} : { weights }),
    ...(axes === undefined ? {} : { variableAxes: axes }),
    ...(font.script === null ? {} : { scripts: [font.script] }),
    ...(languages === undefined ? {} : { languages }),
    styleCount: font.styles.length,
    license: licenseEvidence(font.license_type, retrievedAt),
    provider: "api",
    retrievedAt,
  });
}

function normalizeFamily(
  font: UpstreamFont,
  retrievedAt: string,
): FontFamily {
  const axes = variableAxes(font);
  const languages = normalizedLanguages(font);
  const weights = normalizedWeights(font);
  const features = font.features.map((feature) => feature.tag);
  return FontFamilySchema.parse({
    id: font.slug.toLowerCase(),
    name: font.name,
    styles: normalizedStyles(font),
    familyUrl: familyUrl(font.slug),
    classification: font.category,
    ...(font.publisher === null ? {} : { foundry: font.publisher.name }),
    ...(weights === undefined ? {} : { weights }),
    ...(axes === undefined ? {} : { variableAxes: axes }),
    ...(font.script === null ? {} : { scripts: [font.script] }),
    ...(languages === undefined ? {} : { languages }),
    ...(features.length === 0 ? {} : { features }),
    license: licenseEvidence(font.license_type, retrievedAt),
    provider: "api",
    retrievedAt,
  });
}

function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

function retryAfterMilliseconds(
  response: Response,
  clock: ProviderClock,
): number | undefined {
  if (response.status !== 429) {
    return undefined;
  }
  const value = response.headers.get("retry-after")?.trim();
  if (value === undefined || value === "") {
    return undefined;
  }
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(MAX_RETRY_AFTER_MS, Math.floor(seconds * 1000));
  }
  const retryAt = Date.parse(value);
  if (!Number.isFinite(retryAt)) {
    return undefined;
  }
  return Math.min(
    MAX_RETRY_AFTER_MS,
    Math.max(0, retryAt - clock().getTime()),
  );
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
    this.#sleep =
      dependencies.sleep ?? abortAwareSleep;
    this.#jitter =
      dependencies.jitter ?? (() => Math.floor(Math.random() * 50));
    this.#state = dependencies.state ?? defaultState;
    providerStatus(this.#state);
  }

  async search(
    query: string,
    options: SearchOptions = {},
  ): Promise<CatalogueSearchPage> {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery.length === 0 || normalizedQuery.length > 200) {
      throw new TypeError("Search query must contain between 1 and 200 characters");
    }
    const limit = boundedInteger(options.limit, 20, 100, "Search limit");
    const generation = this.#beginOperation();
    const list = await this.#list(generation);
    const matching = list.fonts.filter((font) =>
      [
        font.name,
        font.slug,
        font.category,
        font.publisher?.name ?? "",
      ]
        .join("\n")
        .toLowerCase()
        .includes(normalizedQuery),
    );
    const retrievedAt = this.#clock().toISOString();
    try {
      const families = matching
        .slice(0, limit)
        .map((font) => normalizeSummary(font, retrievedAt));
      this.#assertGeneration(generation);
      return { families, total: matching.length, sourceComplete: true };
    } catch (error) {
      if (error instanceof CircuitChangedError) {
        throw this.#schemaPublicError();
      }
      return this.#normalizationFailure(error, generation);
    }
  }

  async getFamily(familySlug: string): Promise<FontFamily> {
    const slug = canonicalSlug(familySlug);
    const generation = this.#beginOperation();
    const list = await this.#list(generation);
    const listed = list.fonts.find((font) => font.slug.toLowerCase() === slug);
    if (listed === undefined) {
      throw new FontshareError(
        "FAMILY_NOT_FOUND",
        "The requested family was absent from the complete API catalogue.",
        { familyId: slug, provider: "api", retryable: false },
      );
    }

    const url = new URL(`/v2/fonts/${listed.id}`, API_ORIGIN);
    const detail = await this.#request(url, upstreamDetailSchema, generation);
    if (
      detail.font.id !== listed.id ||
      detail.font.slug !== listed.slug ||
      detail.font.slug.toLowerCase() !== slug
    ) {
      return this.#normalizationFailure(
        new SchemaChangedError("Provider identity mismatch"),
        generation,
      );
    }
    try {
      const family = normalizeFamily(detail.font, this.#clock().toISOString());
      this.#assertGeneration(generation);
      return family;
    } catch (error) {
      if (error instanceof CircuitChangedError) {
        throw this.#schemaPublicError();
      }
      return this.#normalizationFailure(error, generation);
    }
  }

  async getPairings(
    familySlug: string,
    _options: PairingOptions = {},
  ): Promise<FontSummary[]> {
    canonicalSlug(familySlug);
    throw new FontshareError(
      "PROVIDER_UNAVAILABLE",
      "No verified official Fontshare pairing route is available.",
      { provider: "api", retryable: false },
    );
  }

  #beginOperation(): number {
    const status = providerStatus(this.#state);
    if (status.unhealthy) {
      throw this.#schemaPublicError();
    }
    return status.generation;
  }

  #assertGeneration(generation: number): void {
    const status = providerStatus(this.#state);
    if (status.unhealthy || status.generation !== generation) {
      throw new CircuitChangedError();
    }
  }

  #assertRequestGeneration(generation: number): void {
    try {
      this.#assertGeneration(generation);
    } catch {
      throw this.#schemaPublicError();
    }
  }

  #markSchemaChanged(generation: number): never {
    const status = providerStatus(this.#state);
    if (status.generation === generation) {
      status.unhealthy = true;
      status.generation += 1;
    }
    throw this.#schemaPublicError();
  }

  #schemaPublicError(): FontshareError {
    return new FontshareError(
      "PROVIDER_SCHEMA_CHANGED",
      "Fontshare API response failed strict core validation.",
      { provider: "api", retryable: false },
    );
  }

  #normalizationFailure(error: unknown, generation: number): never {
    if (error instanceof FontshareError) {
      throw error;
    }
    return this.#markSchemaChanged(generation);
  }

  async #list(
    generation: number,
  ): Promise<z.infer<typeof upstreamListSchema>> {
    const url = new URL("/v2/fonts", API_ORIGIN);
    const list = await this.#request(url, upstreamListSchema, generation);
    if (
      list.has_more ||
      list.count !== list.fonts.length ||
      list.count_total !== list.count ||
      list.count_total > MAX_CATALOGUE_FONTS
    ) {
      throw new FontshareError(
        "PROVIDER_UNAVAILABLE",
        "The API catalogue page is not complete enough for local filtering.",
        { provider: "api", retryable: false },
      );
    }
    this.#assertRequestGeneration(generation);
    return list;
  }

  async #request<T>(
    url: URL,
    schema: z.ZodType<T>,
    generation: number,
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);

    try {
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
        this.#assertRequestGeneration(generation);
        try {
          const body = await this.#fetchBody(url, controller.signal);
          let decoded: unknown;
          try {
            decoded = JSON.parse(body);
          } catch {
            throw new SchemaChangedError("Provider returned invalid JSON");
          }
          const parsed = schema.safeParse(decoded);
          if (!parsed.success) {
            throw new SchemaChangedError(
              "Provider response failed schema validation",
            );
          }
          this.#assertRequestGeneration(generation);
          return parsed.data;
        } catch (error) {
          if (error instanceof CircuitChangedError) {
            throw this.#schemaPublicError();
          }
          if (error instanceof SchemaChangedError) {
            return this.#markSchemaChanged(generation);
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
          if (
            error instanceof RedirectRejectedError ||
            error instanceof NonRetryableResponseError
          ) {
            throw new FontshareError(
              "PROVIDER_UNAVAILABLE",
              "Fontshare API returned a non-retryable response.",
              { provider: "api", retryable: false },
            );
          }

          if (controller.signal.aborted || attempt === MAX_ATTEMPTS - 1) {
            throw new FontshareError(
              "PROVIDER_UNAVAILABLE",
              "Fontshare API request failed within its bounded deadline.",
              { provider: "api", retryable: true },
            );
          }

          const retryAfter =
            error instanceof TransientResponseError
              ? error.retryAfterMs
              : undefined;
          const jitter = Math.min(
            50,
            Math.max(0, Math.floor(this.#jitter())),
          );
          try {
            await this.#sleep(
              retryAfter ?? 100 * 2 ** attempt + jitter,
              controller.signal,
            );
          } catch {
            throw new FontshareError(
              "PROVIDER_UNAVAILABLE",
              "Fontshare API retry wait failed within its bounded deadline.",
              { provider: "api", retryable: true },
            );
          }
          if (controller.signal.aborted) {
            throw new FontshareError(
              "PROVIDER_UNAVAILABLE",
              "Fontshare API request exceeded its deadline.",
              { provider: "api", retryable: true },
            );
          }
          this.#assertRequestGeneration(generation);
        }
      }
    } finally {
      clearTimeout(timeout);
    }

    throw new FontshareError("INTERNAL_ERROR", "Unreachable provider state");
  }

  async #fetchBody(url: URL, signal: AbortSignal): Promise<string> {
    const response = await this.#fetch(url.href, {
      method: "GET",
      headers: { accept: "application/json" },
      redirect: "manual",
      signal,
    });

    if (response.url !== url.href) {
      await cancelResponseBody(response);
      throw new RedirectRejectedError();
    }
    if (response.status >= 300 && response.status < 400) {
      await cancelResponseBody(response);
      throw new RedirectRejectedError();
    }
    if (isTransientStatus(response.status)) {
      const retryAfter = retryAfterMilliseconds(response, this.#clock);
      await cancelResponseBody(response);
      throw new TransientResponseError(retryAfter);
    }
    if (!response.ok) {
      await cancelResponseBody(response);
      throw new NonRetryableResponseError();
    }

    const contentType = response.headers.get("content-type")?.trim() ?? "";
    if (!JSON_CONTENT_TYPE.test(contentType)) {
      await cancelResponseBody(response);
      throw new SchemaChangedError("Provider returned a non-JSON response");
    }
    return readBoundedText(response, MAX_PROVIDER_RESPONSE_BYTES);
  }
}
