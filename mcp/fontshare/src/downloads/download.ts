import { createHash, randomUUID } from "node:crypto";
import {
  constants,
  type Stats,
} from "node:fs";
import {
  lstat,
  mkdir,
  open,
  readFile,
  realpath,
  unlink,
} from "node:fs/promises";
import path from "node:path";

import * as fontkit from "fontkit";
import { z } from "zod";
import * as yauzl from "yauzl";

import { FontshareError } from "../errors.js";
import {
  DownloadProvenanceSchema,
  DownloadFontResultSchema,
  FontFamilySchema,
  LicenseClassSchema,
  LicenseEvidenceSchema,
  RetrievedAtSchema,
  type DownloadFontResult,
  type DownloadedFile,
  type FontFamily,
  type FontStyle,
  type LicenseClass,
} from "../schemas.js";
import { verifyLicenseEvidence } from "../licensing/classify.js";
import { isCanonicalSilOfl11Document } from "../licensing/ofl-1.1.js";
import {
  DEFAULT_ARCHIVE_LIMITS,
  validateArchiveManifest,
  type ArchiveEntry,
  type ArchiveLimits,
} from "./archive-safety.js";
import {
  MAX_FONT_BINARY_BYTES,
  detectFontFormat,
  sha256,
  type FontFormat,
} from "./font-safety.js";
import {
  assertAllowedFontshareUrl,
  assertAllowedRedirect,
  readLimitedBody,
  type RedirectPolicy,
} from "./network-safety.js";
import {
  PlacementError,
  atomicPlaceNoReplace,
  checkNoOverwrite,
  consumeAtomicPlacementReceipt,
  type AtomicPlacementIdentity,
  type AtomicPlacementOptions,
  type AtomicPlacementResult,
} from "./overwrite-safety.js";
import {
  assertCanonicalExistingRoot,
  pathImplementationForRoot,
  resolveInsideProject,
  validateRelativeProjectPath,
} from "./path-safety.js";

export const DEFAULT_DOWNLOAD_DEADLINE_MS = 30_000;
export const MAX_DOWNLOAD_BYTES = 64 * 1024 * 1024;
const MAX_REDIRECT_HOPS = 3;
const MAX_NOTICE_BYTES = 1024 * 1024;
const MAX_CSS_ANCILLARY_BYTES = 256 * 1024;
const MAX_EOT_ANCILLARY_BYTES = 16 * 1024 * 1024;

const NoticeSchema = z
  .object({
    sourceName: z.string().trim().min(1),
    text: z.string().trim().min(1),
  })
  .strict();

export const LicenseMetadataSchema = z
  .object({
    familyId: z.string().trim().min(1),
    class: LicenseClassSchema.exclude(["AMBIGUOUS"]),
    sourceUrl: z.string().url().refine((value) => {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }),
    retrievedAt: RetrievedAtSchema,
    redistributable: z.boolean(),
    exclusionPolicy: z.enum([
      "bundle-with-notices",
      "exclude-font-binaries",
    ]),
    evidenceText: z.string().trim().min(1).optional(),
    notices: z.array(NoticeSchema),
  })
  .strict()
  .superRefine((metadata, context) => {
    const ofl = metadata.class === "OFL";
    if (
      metadata.redistributable !== ofl ||
      metadata.exclusionPolicy !==
        (ofl ? "bundle-with-notices" : "exclude-font-binaries")
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["exclusionPolicy"],
        message: "license packaging policy must match its class",
      });
    }
  });

export type LicenseMetadata = z.infer<typeof LicenseMetadataSchema>;

export type DownloadFontRequest = Readonly<{
  family: FontFamily;
  styleIds: readonly string[];
  projectRoot: string;
  destination?: string;
  licenseAcknowledgement: LicenseClass;
  signal: AbortSignal;
}>;

export type DownloadFontDependencies = Readonly<{
  fetch: typeof fetch;
  clock: () => Date;
  deadlineMs?: number;
  maxDownloadBytes?: number;
  archiveLimits?: ArchiveLimits;
  redirectPolicy?: RedirectPolicy;
  place?: (
    options: AtomicPlacementOptions,
  ) => Promise<AtomicPlacementResult>;
}>;

export type FontSemanticSummary = Readonly<{
  familyName: string;
  subfamilyName: string;
  postscriptName: string;
  glyphCount: number;
  characterCount: number;
}>;

type DecodedFontSemantics = FontSemanticSummary &
  Readonly<{
    fullName: string;
    format: FontFormat;
    weight?: number;
    width?: number;
    slant?: "normal" | "italic" | "oblique";
    italicAngle?: number;
    axes: Readonly<
      Record<
        string,
        Readonly<{
          name: string;
          min: number;
          default: number;
          max: number;
        }>
      >
    >;
    features: readonly string[];
  }>;

export type FontPackagingPolicy = Readonly<{
  includeBinaries: boolean;
  requiredNotices: string[];
  reason: string;
}>;

function isSubstantiveOflNotice(text: string): boolean {
  return isCanonicalSilOfl11Document(text);
}

type ExtractedFile = Readonly<{
  archiveName: string;
  bytes: Uint8Array;
}>;

type SelectedFont = ExtractedFile &
  Readonly<{
    outputName: string;
    format: FontFormat;
    styleId: string;
  }>;

type Stage = Readonly<{
  path: string;
  destinationPath: string;
  hash: string;
  bytes: number;
  identity: Stats;
}>;

type PlacedFile = Readonly<{
  path: string;
  hash: string;
  identity: AtomicPlacementIdentity;
}>;

type CommitFile = Readonly<{
  path: string;
  hash: string;
  identity: Stats;
  bytes: number;
  maxBytes: number;
}>;

function blocked(
  message: string,
  details: Readonly<Record<string, unknown>> = {},
): FontshareError {
  return new FontshareError("DOWNLOAD_BLOCKED", message, details);
}

function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error
    ? (error as { code?: unknown }).code
    : undefined;
}

function isMissing(error: unknown): boolean {
  return errorCode(error) === "ENOENT";
}

function sameIdentity(left: Stats, right: Stats): boolean {
  return (
    left.dev === right.dev &&
    left.ino === right.ino &&
    left.size === right.size &&
    left.mtimeMs === right.mtimeMs &&
    left.ctimeMs === right.ctimeMs &&
    left.isFile() &&
    right.isFile()
  );
}

function samePlacementIdentity(
  left: AtomicPlacementIdentity,
  right: Stats,
): boolean {
  return (
    left.dev === right.dev &&
    left.ino === right.ino &&
    left.size === right.size &&
    left.mtimeMs === right.mtimeMs &&
    left.ctimeMs === right.ctimeMs &&
    right.isFile()
  );
}

function checkedPositiveInteger(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${label} must be a positive safe integer`);
  }
  return value;
}

function normalizeFamilyName(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (normalized === "") {
    throw new FontshareError(
      "UNSAFE_PATH",
      "The family name could not form a safe destination.",
    );
  }
  return normalized;
}

function comparisonToken(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function normalizedAxisTag(value: string): string | undefined {
  return /^[A-Za-z0-9]{4}$/.test(value)
    ? value.normalize("NFKC").toLowerCase()
    : undefined;
}

function styleMatchesFile(
  style: FontStyle,
  archiveName: string,
  familyName: string,
): boolean {
  const basename = path.posix.basename(
    archiveName,
    path.posix.extname(archiveName),
  );
  const candidate = comparisonToken(basename);
  return (
    candidate ===
    `${comparisonToken(familyName)}${expectedSemanticStyle(style)}`
  );
}

function expectedSemanticStyle(style: FontStyle): string {
  const name = comparisonToken(style.name);
  if (
    style.slant === "italic" &&
    !name.includes("italic")
  ) {
    return `${name}italic`;
  }
  if (
    style.slant === "oblique" &&
    !name.includes("oblique")
  ) {
    return `${name}oblique`;
  }
  return name;
}

const NORMAL_VARIABLE_SUBFAMILIES = new Set([
  "normal",
  "regular",
  "roman",
  "variable",
]);
const WIDTH_CLASS_PERCENT = new Map([
  [1, 50],
  [2, 62.5],
  [3, 75],
  [4, 87.5],
  [5, 100],
  [6, 112.5],
  [7, 125],
  [8, 150],
  [9, 200],
]);

/**
 * Performs bounded container validation and then forces fontkit's lazy
 * semantic decoding of names, cmap data, a glyph, and its outline.
 */
function decodeFontSemantics(
  bytes: Uint8Array,
): DecodedFontSemantics {
  const format = detectFontFormat(bytes);
  try {
    const font = fontkit.create(Buffer.from(bytes));
    if (!("familyName" in font)) {
      throw new Error("font collections are not accepted");
    }
    const familyName = font.familyName;
    const subfamilyName = font.subfamilyName;
    const postscriptName = font.postscriptName;
    const fullName = font.fullName;
    const glyphCount = font.numGlyphs;
    const characterSet = font.characterSet;
    if (
      typeof familyName !== "string" ||
      familyName.trim() === "" ||
      typeof subfamilyName !== "string" ||
      subfamilyName.trim() === "" ||
      typeof postscriptName !== "string" ||
      postscriptName.trim() === "" ||
      typeof fullName !== "string" ||
      fullName.trim() === "" ||
      !Number.isSafeInteger(glyphCount) ||
      glyphCount < 1 ||
      !Array.isArray(characterSet) ||
      characterSet.length < 1
    ) {
      throw new Error("required semantic font data was absent");
    }
    const glyphId = glyphCount > 1 ? 1 : 0;
    const glyph = font.getGlyph(glyphId);
    void glyph.advanceWidth;
    void glyph.path.toSVG();
    const expectedDecoderType =
      format === "woff"
        ? "WOFF"
        : format === "woff2"
          ? "WOFF2"
          : "TTF";
    if (font.type !== expectedDecoderType) {
      throw new Error("decoded container type disagreed with its signature");
    }
    const os2 =
      typeof font["OS/2"] === "object" && font["OS/2"] !== null
        ? font["OS/2"]
        : undefined;
    const selection = os2?.fsSelection;
    const slant =
      selection === undefined
        ? undefined
        : selection.italic && selection.oblique
          ? undefined
          : selection.oblique
            ? "oblique"
            : selection.italic
              ? "italic"
              : "normal";
    const variationAxes = font.variationAxes;
    const axes =
      typeof variationAxes === "object" && variationAxes !== null
        ? Object.fromEntries(
            Object.entries(variationAxes).map(([tag, axis]) => {
              if (
                axis === undefined ||
                typeof axis.name !== "string" ||
                !Number.isFinite(axis.min) ||
                !Number.isFinite(axis.default) ||
                !Number.isFinite(axis.max)
              ) {
                throw new Error("a variable axis was incomplete");
              }
              return [tag, Object.freeze({ ...axis })];
            }),
          )
        : {};
    const features = font.availableFeatures;
    if (
      !Array.isArray(features) ||
      !features.every((feature) => typeof feature === "string")
    ) {
      throw new Error("decoded feature data was invalid");
    }
    return Object.freeze({
      familyName,
      subfamilyName,
      postscriptName,
      fullName,
      glyphCount,
      characterCount: characterSet.length,
      format,
      ...(os2 === undefined
        ? {}
        : {
            weight: os2.usWeightClass,
            width: os2.usWidthClass,
            ...(slant === undefined ? {} : { slant }),
          }),
      ...(Number.isFinite(font.italicAngle)
        ? { italicAngle: font.italicAngle }
        : {}),
      axes: Object.freeze(axes),
      features: Object.freeze([...features]),
    });
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw new FontshareError(
      "UNSUPPORTED_FONT_FORMAT",
      "The font container could not be semantically decoded.",
    );
  }
}

export function validateFontSemantics(
  bytes: Uint8Array,
): FontSemanticSummary {
  const decoded = decodeFontSemantics(bytes);
  return Object.freeze({
    familyName: decoded.familyName,
    subfamilyName: decoded.subfamilyName,
    postscriptName: decoded.postscriptName,
    glyphCount: decoded.glyphCount,
    characterCount: decoded.characterCount,
  });
}

function assertSelectedStyleSemantics(
  semantics: DecodedFontSemantics,
  style: FontStyle,
  familyName: string,
  familyAxes: FontFamily["variableAxes"],
): void {
  const expectedStyle = expectedSemanticStyle(style);
  const familyToken = comparisonToken(familyName);
  const expectedIdentity = `${familyToken}${expectedStyle}`;
  const variableStyle =
    style.variable === true && style.slant !== undefined
      ? expectedStyle.replace(
          new RegExp(`${style.slant}$`),
          "",
        )
      : expectedStyle;
  const variableFamilyIdentity = `${familyToken}${variableStyle}`;
  const decodedFamily = comparisonToken(semantics.familyName);
  const decodedSubfamily = comparisonToken(semantics.subfamilyName);
  const decodedFullName = comparisonToken(semantics.fullName);
  const decodedPostscriptName = comparisonToken(
    semantics.postscriptName,
  );
  const variableSlant = style.slant ?? "normal";
  const variableSubfamilyAgrees =
    variableSlant === "normal"
      ? NORMAL_VARIABLE_SUBFAMILIES.has(decodedSubfamily)
      : decodedSubfamily === variableSlant ||
        decodedSubfamily === expectedStyle;
  const variableFullNamesAgree =
    variableSlant === "normal"
      ? [
          variableFamilyIdentity,
          `${variableFamilyIdentity}${decodedSubfamily}`,
        ].includes(decodedFullName) &&
        [
          variableFamilyIdentity,
          `${variableFamilyIdentity}${decodedSubfamily}`,
        ].includes(decodedPostscriptName)
      : decodedFullName === expectedIdentity &&
        decodedPostscriptName === expectedIdentity;
  const identityNamesAgree =
    style.variable === true
      ? decodedFamily === variableFamilyIdentity &&
        variableSubfamilyAgrees
      : (decodedFamily === familyToken &&
          decodedSubfamily === expectedStyle) ||
        (decodedFamily === expectedIdentity &&
          ["regular", "italic", "oblique"].includes(decodedSubfamily)) ||
        (decodedSubfamily !== "regular" &&
          `${decodedFamily}${decodedSubfamily}` === expectedIdentity);
  const fullAndPostscriptAgree =
    style.variable === true
      ? variableFullNamesAgree
      : decodedFullName === expectedIdentity &&
        decodedPostscriptName === expectedIdentity;
  if (
    !identityNamesAgree ||
    !fullAndPostscriptAgree
  ) {
    throw blocked(
      "A decoded font identity did not match the selected family and style.",
      { styleId: style.id },
    );
  }
  if (
    (style.weight !== undefined &&
      semantics.weight !== style.weight) ||
    (style.width !== undefined && semantics.width !== style.width)
  ) {
    throw blocked(
      "Decoded OS/2 metrics did not match the selected style.",
      { styleId: style.id },
    );
  }
  if (style.slant !== undefined) {
    const angle = semantics.italicAngle;
    const angleAgrees =
      style.slant === "normal"
        ? angle === 0
        : typeof angle === "number" && angle !== 0;
    const selectionAgrees =
      semantics.slant === style.slant ||
      (style.slant !== "normal" && semantics.slant === "normal");
    if (!selectionAgrees || !angleAgrees) {
      throw blocked(
        "Decoded OS/2 slant flags did not match the selected style.",
        { styleId: style.id },
      );
    }
  }
  if (
    style.formats !== undefined &&
    !style.formats.includes(semantics.format)
  ) {
    throw blocked(
      "The decoded container format was not declared for the selected style.",
      { styleId: style.id, format: semantics.format },
    );
  }
  const decodedAxes = Object.entries(semantics.axes);
  if (
    style.variable !== undefined &&
    style.variable !== (decodedAxes.length > 0)
  ) {
    throw blocked(
      "Decoded variable-font state did not match the selected style.",
      { styleId: style.id },
    );
  }
  const declaredAxes =
    style.axes ?? (style.variable === true ? familyAxes : undefined);
  if (declaredAxes !== undefined) {
    const decodedByNormalizedTag = new Map<
      string,
      DecodedFontSemantics["axes"][string]
    >();
    let decodedTagsAreExact = true;
    for (const [tag, axis] of decodedAxes) {
      const normalizedTag = normalizedAxisTag(tag);
      if (
        normalizedTag === undefined ||
        decodedByNormalizedTag.has(normalizedTag)
      ) {
        decodedTagsAreExact = false;
        break;
      }
      decodedByNormalizedTag.set(normalizedTag, axis);
    }
    const expectedTags = new Set<string>();
    const expectedWidthDefault =
      style.width === undefined
        ? undefined
        : WIDTH_CLASS_PERCENT.get(style.width);
    const weightAxis = decodedByNormalizedTag.get("wght");
    const widthAxis = decodedByNormalizedTag.get("wdth");
    const italicAxis = decodedByNormalizedTag.get("ital");
    const slantAxis = decodedByNormalizedTag.get("slnt");
    const styleAxisValuesAgree =
      (style.weight === undefined ||
        weightAxis === undefined ||
        weightAxis.default === style.weight) &&
      (expectedWidthDefault === undefined ||
        widthAxis === undefined ||
        widthAxis.default === expectedWidthDefault) &&
      (style.slant === undefined ||
        italicAxis === undefined ||
        (style.slant === "normal"
          ? italicAxis.default === 0
          : style.slant === "italic" &&
            italicAxis.default === 1)) &&
      (style.slant === undefined ||
        slantAxis === undefined ||
        (style.slant === "normal"
          ? slantAxis.default === 0
          : slantAxis.default !== 0));
    const axesAgree =
      decodedTagsAreExact &&
      decodedAxes.length === declaredAxes.length &&
      styleAxisValuesAgree &&
      declaredAxes.every((axis) => {
        const normalizedTag = normalizedAxisTag(axis.tag);
        if (
          normalizedTag === undefined ||
          expectedTags.has(normalizedTag)
        ) {
          return false;
        }
        expectedTags.add(normalizedTag);
        const decoded = decodedByNormalizedTag.get(normalizedTag);
        return (
          decoded !== undefined &&
          Number.isFinite(axis.min) &&
          Number.isFinite(axis.default) &&
          Number.isFinite(axis.max) &&
          Number.isFinite(decoded.min) &&
          Number.isFinite(decoded.default) &&
          Number.isFinite(decoded.max) &&
          decoded.min === axis.min &&
          decoded.max === axis.max &&
          axis.min <= axis.default &&
          axis.default <= axis.max &&
          axis.min <= decoded.default &&
          decoded.default <= axis.max
        );
      });
    if (!axesAgree) {
      throw blocked(
        "Decoded variable axes did not match the selected style.",
        { styleId: style.id },
      );
    }
  }
  if (
    style.features !== undefined &&
    !style.features.every((feature) =>
      semantics.features.includes(feature),
    )
  ) {
    throw blocked(
      "Decoded OpenType features did not match the selected style.",
      { styleId: style.id },
    );
  }
}

export function fontPackagingPolicy(
  input: LicenseMetadata,
): FontPackagingPolicy {
  const metadata = LicenseMetadataSchema.parse(input);
  const verified = verifyLicenseEvidence({
    class: metadata.class,
    sourceUrl: metadata.sourceUrl,
    ambiguous: false,
    redistributable: metadata.redistributable,
    ...(metadata.evidenceText === undefined
      ? {}
      : { evidenceText: metadata.evidenceText }),
    retrievedAt: metadata.retrievedAt,
  });
  if (verified.class === "ITF_FFL") {
    return Object.freeze({
      includeBinaries: false,
      requiredNotices: [],
      reason:
        "ITF_FFL font binaries must be excluded from redistributed packages.",
    });
  }
  const requiredNotices = metadata.notices
    .filter(
      (notice) =>
        isNoticeName(notice.sourceName) &&
        isSubstantiveOflNotice(notice.text),
    )
    .map((notice) => notice.sourceName)
    .sort((left, right) => left.localeCompare(right, "en"));
  return Object.freeze({
    includeBinaries: requiredNotices.length > 0,
    requiredNotices,
    reason:
      requiredNotices.length > 0
        ? "OFL binaries may be bundled only with official notices."
        : "OFL binaries require an official notice before bundling.",
  });
}

function verifiedRequest(
  request: DownloadFontRequest,
): DownloadFontRequest {
  const parsed = FontFamilySchema.safeParse(request.family);
  if (!parsed.success) {
    throw blocked("The font family payload failed runtime validation.");
  }
  const familyUrlMatch =
    /^https:\/\/www[.]fontshare[.]com\/fonts\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(
      parsed.data.familyUrl,
    );
  const slug = familyUrlMatch?.[1];
  if (
    slug === undefined ||
    parsed.data.id !== slug
  ) {
    throw blocked(
      "The family identifier and canonical Fontshare URL did not agree.",
      { familyId: parsed.data.id },
    );
  }
  if (parsed.data.provider !== "api") {
    throw new FontshareError(
      "DOWNLOAD_NOT_OFFICIAL",
      "The family download evidence did not come from the canonical API provider.",
      { familyId: parsed.data.id, provider: parsed.data.provider },
    );
  }
  const license = verifyLicenseEvidence(parsed.data.license);
  if (license.retrievedAt !== parsed.data.retrievedAt) {
    throw new FontshareError(
      "LICENSE_AMBIGUOUS",
      "The license evidence was not bound to the provider family observation.",
      { familyId: parsed.data.id },
    );
  }
  return {
    ...request,
    family: {
      ...parsed.data,
      license,
    },
  };
}

function selectStyles(request: DownloadFontRequest): {
  styles: FontStyle[];
  downloadUrl: string;
} {
  if (request.family.license.class === "AMBIGUOUS") {
    throw new FontshareError(
      "LICENSE_AMBIGUOUS",
      "Downloading requires unambiguous verified license evidence.",
      {
        familyId: request.family.id,
        licenseClass: request.family.license.class,
      },
    );
  }
  if (
    request.licenseAcknowledgement !== request.family.license.class
  ) {
    throw blocked(
      "The acknowledgement must exactly match the verified license class.",
      {
        familyId: request.family.id,
        licenseClass: request.family.license.class,
      },
    );
  }
  if (
    request.styleIds.length === 0 ||
    new Set(request.styleIds).size !== request.styleIds.length
  ) {
    throw new FontshareError(
      "STYLE_NOT_FOUND",
      "At least one unique font style must be explicitly selected.",
      { familyId: request.family.id },
    );
  }
  const styles = request.styleIds.map((styleId) => {
    const style = request.family.styles.find(
      (candidate) => candidate.id === styleId,
    );
    if (style === undefined) {
      throw new FontshareError(
        "STYLE_NOT_FOUND",
        "The explicitly selected font style is unavailable.",
        { familyId: request.family.id, styleId },
      );
    }
    return style;
  });
  const slug =
    /^https:\/\/www[.]fontshare[.]com\/fonts\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(
      request.family.familyUrl,
    )?.[1];
  if (slug === undefined) {
    throw new FontshareError(
      "DOWNLOAD_NOT_OFFICIAL",
      "No exact canonical family slug was verified.",
      { familyId: request.family.id },
    );
  }
  const expectedUrl =
    `https://api.fontshare.com/v2/fonts/download/${slug}`;
  if (
    !styles.every((style) => style.downloadUrl === expectedUrl)
  ) {
    throw new FontshareError(
      "DOWNLOAD_NOT_OFFICIAL",
      "No exact family-scoped official download URL was verified.",
      { familyId: request.family.id },
    );
  }
  try {
    return {
      styles,
      downloadUrl: assertAllowedFontshareUrl(expectedUrl),
    };
  } catch {
    throw new FontshareError(
      "DOWNLOAD_NOT_OFFICIAL",
      "No exact family-scoped official download URL was verified.",
      { familyId: request.family.id },
    );
  }
}

function operationSignal(
  callerSignal: AbortSignal,
  deadlineMs: number,
): Readonly<{
  signal: AbortSignal;
  dispose: () => void;
}> {
  if (!(callerSignal instanceof AbortSignal)) {
    throw blocked("A caller AbortSignal is required.");
  }
  const controller = new AbortController();
  const forwardAbort = () => controller.abort(callerSignal.reason);
  callerSignal.addEventListener("abort", forwardAbort, { once: true });
  if (callerSignal.aborted) {
    forwardAbort();
  }
  const timeout = setTimeout(
    () => controller.abort(new DOMException("Deadline", "AbortError")),
    checkedPositiveInteger(deadlineMs, "Download deadline"),
  );
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timeout);
      callerSignal.removeEventListener("abort", forwardAbort);
    },
  };
}

async function fetchArchive(
  initialUrl: string,
  dependencies: DownloadFontDependencies,
  signal: AbortSignal,
  maxDownloadBytes: number,
): Promise<Readonly<{ body: Uint8Array; sourceUrl: string }>> {
  let current = assertAllowedFontshareUrl(initialUrl);
  const visited = new Set<string>();
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    if (signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
    if (visited.has(current)) {
      throw blocked("The download redirect chain looped.");
    }
    visited.add(current);
    let response: Response;
    try {
      response = await dependencies.fetch(current, {
        method: "GET",
        redirect: "manual",
        signal,
      });
    } catch {
      throw blocked("The official download request was aborted or failed.");
    }
    if (response.url !== current) {
      await response.body?.cancel().catch(() => undefined);
      throw blocked(
        "The download response URL differed from its validated request.",
      );
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel().catch(() => undefined);
      if (location === null || hop === MAX_REDIRECT_HOPS) {
        throw blocked("The download redirect chain was invalid.");
      }
      current = assertAllowedRedirect(
        current,
        location,
        dependencies.redirectPolicy,
      );
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw blocked("The official download endpoint returned an error.");
    }
    const contentType =
      response.headers.get("content-type")?.split(";", 1)[0]?.trim() ?? "";
    if (
      contentType !== "application/zip" &&
      contentType !== "application/octet-stream"
    ) {
      await response.body?.cancel().catch(() => undefined);
      throw blocked("The official download did not return a ZIP archive.");
    }
    return {
      body: await readLimitedBody(response, maxDownloadBytes, signal),
      sourceUrl: current,
    };
  }
  throw blocked("The download redirect chain exceeded its hop limit.");
}

function entryKind(entry: yauzl.Entry): ArchiveEntry["kind"] {
  const host = entry.versionMadeBy >>> 8;
  const encodedMode = entry.externalFileAttributes >>> 16;
  const mode = host === 3 || host === 19 ? encodedMode : 0;
  if (host !== 3 && host !== 19 && (encodedMode & 0o170000) !== 0) {
    return "hardlink";
  }
  const type = mode & 0o170000;
  if (type === 0o120000) return "symlink";
  if (type === 0o060000 || type === 0o020000) return "device";
  if (type !== 0 && type !== 0o040000 && type !== 0o100000) {
    return "hardlink";
  }
  return entry.fileName.endsWith("/") || type === 0o040000
    ? "directory"
    : "file";
}

async function readEntry(
  zipFile: yauzl.ZipFile,
  entry: yauzl.Entry,
  limits: ArchiveLimits,
  total: { bytes: number },
  signal: AbortSignal,
): Promise<Uint8Array> {
  const stream = await zipFile.openReadStreamPromise(entry);
  const chunks: Buffer[] = [];
  let entryBytes = 0;
  const abort = () => stream.destroy(new DOMException("Aborted", "AbortError"));
  signal.addEventListener("abort", abort, { once: true });
  try {
    for await (const rawChunk of stream) {
      if (signal.aborted) {
        throw blocked("The archive extraction was aborted.");
      }
      const chunk = Buffer.from(rawChunk as Uint8Array);
      entryBytes += chunk.byteLength;
      total.bytes += chunk.byteLength;
      const ratio =
        entry.compressedSize === 0
          ? entryBytes === 0
            ? 1
            : Number.POSITIVE_INFINITY
          : entryBytes / entry.compressedSize;
      if (
        entryBytes > limits.maxEntryBytes ||
        total.bytes > limits.maxTotalBytes ||
        ratio > limits.maxCompressionRatio
      ) {
        stream.destroy();
        throw blocked(
          "The archive exceeded an actual extraction safety limit.",
        );
      }
      chunks.push(chunk);
    }
  } catch (error) {
    if (error instanceof FontshareError) throw error;
    throw blocked("A ZIP entry could not be safely decompressed.");
  } finally {
    signal.removeEventListener("abort", abort);
  }
  if (entryBytes !== entry.uncompressedSize) {
    throw blocked(
      "A ZIP entry's actual decompressed size did not match its metadata.",
    );
  }
  return Buffer.concat(chunks, entryBytes);
}

async function extractArchive(
  bytes: Uint8Array,
  limits: ArchiveLimits,
  signal: AbortSignal,
): Promise<ExtractedFile[]> {
  let zipFile: yauzl.ZipFile | undefined;
  try {
    zipFile = await yauzl.fromBufferPromise(Buffer.from(bytes), {
      lazyEntries: true,
      decodeStrings: true,
      validateEntrySizes: true,
      strictFileNames: true,
    });
    if (zipFile.entryCount > limits.maxEntries) {
      throw blocked("The archive contains too many entries.");
    }
    const entries: yauzl.Entry[] = [];
    const manifest: ArchiveEntry[] = [];
    for await (const entry of zipFile.eachEntry()) {
      const kind = entryKind(entry);
      entries.push(entry);
      manifest.push({
        name: entry.fileName,
        kind,
        compressedSize: entry.compressedSize,
        uncompressedSize: entry.uncompressedSize,
      });
    }
    const validated = validateArchiveManifest(manifest, limits);
    const total = { bytes: 0 };
    const extracted: ExtractedFile[] = [];
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index]!;
      if (validated[index]!.kind === "directory") continue;
      extracted.push({
        archiveName: validated[index]!.normalizedName,
        bytes: await readEntry(zipFile, entry, limits, total, signal),
      });
    }
    return extracted;
  } catch (error) {
    if (error instanceof FontshareError) throw error;
    throw blocked("The official ZIP archive was malformed or unsafe.");
  } finally {
    zipFile?.close();
  }
}

function isNoticeName(name: string): boolean {
  const basename = path.posix.basename(name);
  return (
    (/^(?:ffl|ofl|license|licence|notice)$/i.test(basename) ||
      /^(?:ffl|ofl|license|licence|notice)(?:[-_ ].*)?\.(?:txt|md)$/i.test(
        basename,
      )) &&
    !basename.includes("\0")
  );
}

function parseNotice(file: ExtractedFile): LicenseMetadata["notices"][number] {
  if (file.bytes.byteLength > MAX_NOTICE_BYTES) {
    throw blocked("A bundled license notice exceeded its byte limit.");
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true })
      .decode(file.bytes)
      .trim();
  } catch {
    throw blocked("A bundled license notice was not valid UTF-8 text.");
  }
  if (text === "" || text.includes("\0")) {
    throw blocked("A bundled license notice was empty or invalid.");
  }
  return { sourceName: path.posix.basename(file.archiveName), text };
}

function isDiscardedAncillary(
  file: ExtractedFile,
  familyName: string,
  familyStyles: readonly FontStyle[],
): boolean {
  const segments = file.archiveName.split("/");
  const basename = segments.at(-1)!;
  const extension = path.posix.extname(basename).toLowerCase();
  const stem = comparisonToken(
    basename.slice(0, basename.length - extension.length),
  );
  const family = comparisonToken(familyName);
  const archiveRoot = comparisonToken(segments[0]!);
  const familyArchiveRoot =
    archiveRoot === family || archiveRoot === `${family}complete`;
  const familyDirectories = segments
    .slice(1, -1)
    .map(comparisonToken);
  const firstWebDirectory =
    familyDirectories[0] === "fonts" ? 1 : 0;
  const webDirectory = familyDirectories[firstWebDirectory];
  const webTail = familyDirectories.slice(firstWebDirectory + 1);
  const webLocation =
    familyArchiveRoot &&
    (webDirectory === "web" || webDirectory === "webfonts") &&
    (webTail.length === 0 ||
      (webTail.length === 1 &&
        (webTail[0] === "fonts" || webTail[0] === "css")));
  const familyRootReadme =
    segments.length === 2 && familyArchiveRoot;
  const knownStyleIdentity = familyStyles.some(
    (style) => stem === `${family}${expectedSemanticStyle(style)}`,
  );

  if (
    extension === ".eot" &&
    webLocation &&
    knownStyleIdentity &&
    file.bytes.byteLength <= MAX_EOT_ANCILLARY_BYTES
  ) {
    return true;
  }
  if (
    extension === ".css" &&
    webLocation &&
    stem === family &&
    file.bytes.byteLength <= MAX_CSS_ANCILLARY_BYTES
  ) {
    return true;
  }
  return (
    (familyRootReadme || webLocation) &&
    /^readme(?:[-_ ].*)?\.(?:txt|md)$/i.test(basename) &&
    file.bytes.byteLength <= MAX_NOTICE_BYTES
  );
}

function selectedSourceOrder(file: SelectedFont): string {
  const directories = file.archiveName
    .split("/")
    .slice(0, -1)
    .map((segment) => segment.toLowerCase());
  const priority = directories.includes("desktop")
    ? "0"
    : directories.includes("web")
      ? "1"
      : "2";
  return `${priority}:${file.archiveName.normalize("NFC").toLowerCase()}`;
}

function classifyExtractedFiles(
  files: readonly ExtractedFile[],
  styles: readonly FontStyle[],
  familyName: string,
  familyStyles: readonly FontStyle[],
  familyAxes: FontFamily["variableAxes"],
): Readonly<{
  selected: SelectedFont[];
  notices: LicenseMetadata["notices"];
}> {
  const selected: SelectedFont[] = [];
  const notices: LicenseMetadata["notices"] = [];
  const matchedStyles = new Set<string>();
  for (const file of files) {
    const extension = path.posix
      .extname(file.archiveName)
      .slice(1)
      .toLowerCase();
    if (
      extension === "ttf" ||
      extension === "otf" ||
      extension === "woff" ||
      extension === "woff2"
    ) {
      const format = detectFontFormat(file.bytes);
      if (format !== extension) {
        throw blocked(
          "A font container did not match its archive extension.",
          { format },
        );
      }
      const matches = styles.filter((style) =>
        styleMatchesFile(style, file.archiveName, familyName),
      );
      if (matches.length > 1) {
        throw blocked("A font file ambiguously matched multiple styles.");
      }
      if (matches.length === 1) {
        const style = matches[0]!;
        const semantics = decodeFontSemantics(file.bytes);
        if (semantics.format !== format) {
          throw blocked(
            "A decoded font format changed during validation.",
            { styleId: style.id, format },
          );
        }
        assertSelectedStyleSemantics(
          semantics,
          style,
          familyName,
          familyAxes,
        );
        const outputName = path.posix.basename(file.archiveName);
        const candidate: SelectedFont = {
          ...file,
          outputName,
          format,
          styleId: style.id,
        };
        const duplicateIndex = selected.findIndex(
          (current) =>
            current.outputName.normalize("NFC").toLowerCase() ===
            outputName.normalize("NFC").toLowerCase(),
        );
        if (duplicateIndex === -1) {
          selected.push(candidate);
        } else {
          const duplicate = selected[duplicateIndex]!;
          if (
            duplicate.format !== candidate.format ||
            duplicate.bytes.byteLength !== candidate.bytes.byteLength ||
            sha256(duplicate.bytes) !== sha256(candidate.bytes) ||
            !Buffer.from(duplicate.bytes).equals(
              Buffer.from(candidate.bytes),
            )
          ) {
            throw blocked(
              "Selected font output names had conflicting contents.",
            );
          }
          if (
            selectedSourceOrder(candidate) <
            selectedSourceOrder(duplicate)
          ) {
            selected[duplicateIndex] = candidate;
          }
        }
        matchedStyles.add(style.id);
      }
      continue;
    }
    if (isNoticeName(file.archiveName)) {
      notices.push(parseNotice(file));
      continue;
    }
    if (isDiscardedAncillary(file, familyName, familyStyles)) {
      continue;
    }
    throw blocked("The archive contained an unexpected non-font file.");
  }
  const missing = styles.find((style) => !matchedStyles.has(style.id));
  if (missing !== undefined) {
    throw new FontshareError(
      "STYLE_NOT_FOUND",
      "The selected style was absent from the official archive.",
      { styleId: missing.id },
    );
  }
  selected.sort((left, right) => {
    const styleOrder =
      styles.findIndex((style) => style.id === left.styleId) -
      styles.findIndex((style) => style.id === right.styleId);
    return styleOrder === 0
      ? left.outputName.localeCompare(right.outputName, "en")
      : styleOrder;
  });
  notices.sort((left, right) =>
    left.sourceName.localeCompare(right.sourceName, "en"),
  );
  return { selected, notices };
}

async function ensureSafeDirectory(
  projectRoot: string,
  requestedPath: string,
): Promise<string> {
  const safe = await resolveInsideProject(projectRoot, requestedPath);
  const implementation = pathImplementationForRoot(projectRoot);
  const segments = safe.relativePath.split(implementation.sep);
  let current = projectRoot;
  for (const segment of segments) {
    current = implementation.join(current, segment);
    try {
      await mkdir(current);
    } catch (error) {
      if (errorCode(error) !== "EEXIST") throw error;
    }
    const stat = await lstat(current);
    const canonical = await realpath(current);
    const equal =
      implementation === path.win32
        ? canonical.toLowerCase() === current.toLowerCase()
        : canonical === current;
    if (!stat.isDirectory() || stat.isSymbolicLink() || !equal) {
      throw new FontshareError(
        "UNSAFE_PATH",
        "The destination contains a filesystem link or non-directory.",
      );
    }
  }
  return current;
}

async function createStage(
  destinationDirectory: string,
  destinationPath: string,
  bytes: Uint8Array,
): Promise<Stage> {
  const stagePath = path.join(
    destinationDirectory,
    `.fontshare-stage-${randomUUID()}`,
  );
  const handle = await open(
    stagePath,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL,
    0o600,
  );
  let failure: unknown;
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } catch (error) {
    failure = error;
  }
  try {
    await handle.close();
  } catch (error) {
    failure ??= error;
  }
  if (failure !== undefined) {
    await unlink(stagePath).catch(() => undefined);
    throw blocked("A staged download file could not be safely written.");
  }
  return {
    path: stagePath,
    destinationPath,
    hash: sha256(bytes),
    bytes: bytes.byteLength,
    identity: await lstat(stagePath),
  };
}

async function cleanupStage(stage: Stage): Promise<void> {
  try {
    const current = await lstat(stage.path);
    if (sameIdentity(stage.identity, current)) {
      await unlink(stage.path);
    }
  } catch (error) {
    if (!isMissing(error)) {
      throw blocked(
        "Stage cleanup stopped because its filesystem identity changed.",
      );
    }
  }
}

async function rollbackPlaced(file: PlacedFile): Promise<void> {
  try {
    const before = await lstat(file.path);
    if (!samePlacementIdentity(file.identity, before)) return;
    const bytes = await readFile(file.path);
    const after = await lstat(file.path);
    if (
      sameIdentity(before, after) &&
      createHash("sha256").update(bytes).digest("hex") === file.hash
    ) {
      await unlink(file.path);
    }
  } catch (error) {
    if (!isMissing(error)) {
      throw blocked(
        "Rollback stopped because a placed file changed identity.",
      );
    }
  }
}

async function destinationChangedDuringPlacement(
  destinationPath: string,
  identityBeforePlacement: Stats | undefined,
): Promise<boolean> {
  try {
    const identity = await lstat(destinationPath);
    return (
      identityBeforePlacement === undefined ||
      !sameIdentity(identityBeforePlacement, identity)
    );
  } catch (error) {
    if (isMissing(error)) return false;
    throw blocked(
      "A placement destination could not be inspected after publication.",
    );
  }
}

function ambiguousPlacementError(): FontshareError {
  return blocked(
    "Cleanup warning: a placement destination appeared without a valid atomic ownership receipt and was preserved.",
  );
}

async function finalCommitSweep(
  files: readonly CommitFile[],
  signal: AbortSignal,
): Promise<void> {
  for (const file of files) {
    if (signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
    let before: Stats;
    try {
      before = await lstat(file.path);
    } catch {
      throw blocked(
        "A committed download file disappeared before completion.",
      );
    }
    if (
      !before.isFile() ||
      before.isSymbolicLink() ||
      before.size !== file.bytes ||
      !sameIdentity(file.identity, before)
    ) {
      throw blocked(
        "A committed download file changed before completion.",
      );
    }
    if (
      (await checkNoOverwrite(
        file.path,
        file.hash,
        file.maxBytes,
      )) !== "already-present"
    ) {
      throw blocked(
        "A committed download file failed final verification.",
      );
    }
    const after = await lstat(file.path);
    if (
      !sameIdentity(before, after) ||
      !sameIdentity(file.identity, after)
    ) {
      throw blocked(
        "A committed download file changed during final verification.",
      );
    }
    if (signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
  }
}

function metadataBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

async function readExistingJson(
  filePath: string,
): Promise<Readonly<{ value: unknown; commitFile: CommitFile }>> {
  const before = await lstat(filePath);
  if (
    !before.isFile() ||
    before.isSymbolicLink() ||
    before.size > MAX_NOTICE_BYTES
  ) {
    throw new Error("existing metadata was not a bounded regular file");
  }
  const handle = await open(
    filePath,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
  );
  let bytes: Buffer | undefined;
  let identity: Stats | undefined;
  let failure: unknown;
  try {
    const opened = await handle.stat();
    if (!sameIdentity(before, opened)) {
      throw new Error("existing metadata changed while opening");
    }
    bytes = await handle.readFile();
    const after = await handle.stat();
    if (
      bytes.byteLength > MAX_NOTICE_BYTES ||
      !sameIdentity(opened, after)
    ) {
      throw new Error("existing metadata changed while reading");
    }
    identity = after;
  } catch (error) {
    failure = error;
  }
  try {
    await handle.close();
  } catch (error) {
    failure ??= error;
  }
  if (
    failure !== undefined ||
    bytes === undefined ||
    identity === undefined
  ) {
    throw failure ?? new Error("existing metadata could not be read");
  }
  return {
    value: JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ),
    commitFile: {
      path: filePath,
      hash: createHash("sha256").update(bytes).digest("hex"),
      identity,
      bytes: bytes.byteLength,
      maxBytes: MAX_NOTICE_BYTES,
    },
  };
}

async function snapshotVerifiedExisting(
  filePath: string,
  hash: string,
  bytes: number,
  maxBytes: number,
): Promise<CommitFile> {
  const before = await lstat(filePath);
  if (
    !before.isFile() ||
    before.isSymbolicLink() ||
    before.size !== bytes
  ) {
    throw new Error("existing font was not the expected regular file");
  }
  if (
    (await checkNoOverwrite(filePath, hash, maxBytes)) !==
    "already-present"
  ) {
    throw new Error("existing font did not match its provenance");
  }
  const after = await lstat(filePath);
  if (!sameIdentity(before, after)) {
    throw new Error("existing font changed while being inspected");
  }
  return {
    path: filePath,
    hash,
    identity: after,
    bytes,
    maxBytes,
  };
}

function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function stableLicenseEvidence(
  license: FontFamily["license"],
): Readonly<Record<string, unknown>> {
  return {
    class: license.class,
    sourceUrl: license.sourceUrl,
    ambiguous: license.ambiguous,
    redistributable: license.redistributable,
    evidenceText: license.evidenceText,
  };
}

function downloadWarnings(metadata: LicenseMetadata): string[] {
  return metadata.class === "ITF_FFL"
    ? [
        "ITF_FFL font binaries are for local use and must be excluded from redistributed packages.",
      ]
    : !fontPackagingPolicy(metadata).includeBinaries
      ? [
          "No official OFL notice was present, so packaging remains blocked.",
        ]
      : [];
}

async function existingCompleteDownload(options: Readonly<{
  destination: string;
  request: DownloadFontRequest;
  styles: readonly FontStyle[];
  sourceUrl: string;
  files: readonly DownloadedFile[];
  notices: LicenseMetadata["notices"];
  signal: AbortSignal;
}>): Promise<DownloadFontResult | undefined> {
  try {
    const provenanceFile = await readExistingJson(
      path.join(options.destination, "provenance.json"),
    );
    const provenance = DownloadProvenanceSchema.parse(
      provenanceFile.value,
    );
    const licenseFile = await readExistingJson(
      path.join(options.destination, "license.json"),
    );
    const license = LicenseMetadataSchema.parse(
      licenseFile.value,
    );
    const expectedPolicy =
      options.request.family.license.class === "OFL"
        ? "bundle-with-notices"
        : "exclude-font-binaries";
    if (
      provenance.familyId !== options.request.family.id ||
      provenance.familyName !== options.request.family.name ||
      provenance.sourceUrl !== options.sourceUrl ||
      provenance.provider !== options.request.family.provider ||
      !sameJson(
        provenance.styleIds,
        options.styles.map((style) => style.id),
      ) ||
      !sameJson(provenance.files, options.files) ||
      !sameJson(
        stableLicenseEvidence(provenance.license),
        stableLicenseEvidence(options.request.family.license),
      ) ||
      license.familyId !== options.request.family.id ||
      license.class !== options.request.family.license.class ||
      license.sourceUrl !== options.request.family.license.sourceUrl ||
      license.redistributable !==
        (options.request.family.license.class === "OFL") ||
      license.exclusionPolicy !== expectedPolicy ||
      license.evidenceText !==
        options.request.family.license.evidenceText ||
      !sameJson(license.notices, options.notices)
    ) {
      return undefined;
    }
    const commitFiles: CommitFile[] = [
      provenanceFile.commitFile,
      licenseFile.commitFile,
    ];
    for (const file of options.files) {
      commitFiles.push(
        await snapshotVerifiedExisting(
          path.join(options.destination, file.relativePath),
          file.hash.value.toLowerCase(),
          file.bytes,
          MAX_FONT_BINARY_BYTES,
        ),
      );
    }
    await finalCommitSweep(commitFiles, options.signal);
    return DownloadFontResultSchema.parse({
      destination: options.destination,
      files: provenance.files,
      provenance,
      redistributable: license.redistributable,
      alreadyPresent: true,
      warnings: downloadWarnings(license),
    });
  } catch {
    return undefined;
  }
}

export async function downloadFont(
  request: DownloadFontRequest,
  dependencies: DownloadFontDependencies,
): Promise<DownloadFontResult> {
  const signalOwner = operationSignal(
    request.signal,
    dependencies.deadlineMs ?? DEFAULT_DOWNLOAD_DEADLINE_MS,
  );
  const limits = dependencies.archiveLimits ?? DEFAULT_ARCHIVE_LIMITS;
  const place = dependencies.place ?? atomicPlaceNoReplace;
  const stages: Stage[] = [];
  const placed: PlacedFile[] = [];
  const commitFiles: CommitFile[] = [];
  try {
    if (signalOwner.signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
    const verified = verifiedRequest(request);
    const projectRoot = await assertCanonicalExistingRoot(
      verified.projectRoot,
    );
    const { styles, downloadUrl } = selectStyles(verified);
    const archive = await fetchArchive(
      downloadUrl,
      dependencies,
      signalOwner.signal,
      checkedPositiveInteger(
        dependencies.maxDownloadBytes ?? MAX_DOWNLOAD_BYTES,
        "Download byte limit",
      ),
    );
    const extracted = await extractArchive(
      archive.body,
      limits,
      signalOwner.signal,
    );
    const classified = classifyExtractedFiles(
      extracted,
      styles,
      verified.family.name,
      verified.family.styles,
      verified.family.variableAxes,
    );
    const relativeDestination =
      verified.destination ??
      path.join(
        ".fonts",
        "fontshare",
        normalizeFamilyName(verified.family.name),
      );
    validateRelativeProjectPath(
      pathImplementationForRoot(projectRoot),
      relativeDestination,
    );
    const destination = await ensureSafeDirectory(
      projectRoot,
      relativeDestination,
    );
    const files: DownloadedFile[] = classified.selected.map((font) => ({
      relativePath: font.outputName,
      format: font.format,
      bytes: font.bytes.byteLength,
      hash: { algorithm: "sha256", value: sha256(font.bytes) },
    }));
    const existing = await existingCompleteDownload({
      destination,
      request: verified,
      styles,
      sourceUrl: archive.sourceUrl,
      files,
      notices: classified.notices,
      signal: signalOwner.signal,
    });
    if (existing !== undefined) return existing;
    const downloadedAt = dependencies.clock().toISOString();
    if (Number.isNaN(Date.parse(downloadedAt))) {
      throw blocked("The injected download clock returned an invalid date.");
    }
    const licenseEvidence = LicenseEvidenceSchema.parse(
      verified.family.license,
    );
    const provenance = {
      familyId: verified.family.id,
      familyName: verified.family.name,
      styleIds: styles.map((style) => style.id),
      sourceUrl: archive.sourceUrl,
      provider: verified.family.provider,
      downloadedAt,
      license: licenseEvidence,
      files,
    };
    const licenseMetadata = LicenseMetadataSchema.parse({
      familyId: verified.family.id,
      class: verified.family.license.class,
      sourceUrl: verified.family.license.sourceUrl,
      retrievedAt:
        verified.family.license.retrievedAt ??
        verified.family.retrievedAt,
      redistributable: verified.family.license.class === "OFL",
      exclusionPolicy:
        verified.family.license.class === "OFL"
          ? "bundle-with-notices"
          : "exclude-font-binaries",
      ...(verified.family.license.evidenceText === undefined
        ? {}
        : { evidenceText: verified.family.license.evidenceText }),
      notices: classified.notices,
    });
    const stagedValues = [
      ...classified.selected.map((font) => ({
        name: font.outputName,
        bytes: font.bytes,
        maxBytes: MAX_FONT_BINARY_BYTES,
      })),
      {
        name: "provenance.json",
        bytes: metadataBytes(provenance),
        maxBytes: MAX_NOTICE_BYTES,
      },
      {
        name: "license.json",
        bytes: metadataBytes(licenseMetadata),
        maxBytes: MAX_NOTICE_BYTES,
      },
    ];
    for (const value of stagedValues) {
      if (signalOwner.signal.aborted) {
        throw blocked("The download operation was aborted.");
      }
      stages.push(
        await createStage(
          destination,
          path.join(destination, value.name),
          value.bytes,
        ),
      );
    }
    let allAlreadyPresent = true;
    for (let index = 0; index < stages.length; index += 1) {
      if (signalOwner.signal.aborted) {
        throw blocked("The download operation was aborted.");
      }
      const stage = stages[index]!;
      let identityBeforePlacement: Stats | undefined;
      try {
        identityBeforePlacement = await lstat(stage.destinationPath);
      } catch (error) {
        if (!isMissing(error)) {
          throw blocked(
            "A placement destination could not be inspected before publication.",
          );
        }
        identityBeforePlacement = undefined;
      }
      const receiptContext = {
        projectRoot,
        destinationPath: stage.destinationPath,
        expectedHash: stage.hash,
        stageIdentity: stage.identity,
        preStateIdentity: identityBeforePlacement,
      };
      let placement: AtomicPlacementResult;
      try {
        placement = await place({
          projectRoot,
          stagedPath: stage.path,
          destinationPath: stage.destinationPath,
          expectedHash: stage.hash,
          signal: signalOwner.signal,
          maxBytes: stagedValues[index]!.maxBytes,
        });
      } catch (error) {
        if (error instanceof PlacementError) {
          const receiptIdentity =
            await consumeAtomicPlacementReceipt(
              error.receipt,
              receiptContext,
            );
          if (receiptIdentity !== undefined) {
            placed.push({
              path: stage.destinationPath,
              hash: stage.hash,
              identity: receiptIdentity,
            });
            throw error;
          }
        }
        if (
          await destinationChangedDuringPlacement(
            stage.destinationPath,
            identityBeforePlacement,
          )
        ) {
          throw ambiguousPlacementError();
        }
        throw error;
      }
      const destinationChanged =
        await destinationChangedDuringPlacement(
          stage.destinationPath,
          identityBeforePlacement,
        );
      if (
        typeof placement !== "object" ||
        placement === null ||
        !("outcome" in placement) ||
        (placement.outcome !== "placed" &&
          placement.outcome !== "already-present")
      ) {
        if (destinationChanged) throw ambiguousPlacementError();
        throw blocked(
          "A placement dependency returned an invalid ownership result.",
        );
      }
      let receiptIdentity: AtomicPlacementIdentity | undefined;
      if (placement.outcome === "placed") {
        receiptIdentity = await consumeAtomicPlacementReceipt(
          placement.receipt,
          receiptContext,
        );
        if (receiptIdentity === undefined) {
          if (destinationChanged) throw ambiguousPlacementError();
          throw blocked(
            "A placement dependency returned an invalid ownership receipt.",
          );
        }
        placed.push({
          path: stage.destinationPath,
          hash: stage.hash,
          identity: receiptIdentity,
        });
      } else if (destinationChanged) {
        throw ambiguousPlacementError();
      }
      const verified = await checkNoOverwrite(
        stage.destinationPath,
        stage.hash,
        stagedValues[index]!.maxBytes,
      );
      if (verified !== "already-present") {
        throw blocked(
          "A placement result did not identify a verified destination file.",
        );
      }
      const finalIdentity = await lstat(stage.destinationPath);
      if (placement.outcome === "placed") {
        if (
          receiptIdentity === undefined ||
          !samePlacementIdentity(receiptIdentity, finalIdentity)
        ) {
          throw blocked(
            "A newly placed file changed identity before it could be recorded.",
          );
        }
        allAlreadyPresent = false;
      }
      commitFiles.push({
        path: stage.destinationPath,
        hash: stage.hash,
        identity: finalIdentity,
        bytes: stage.bytes,
        maxBytes: stagedValues[index]!.maxBytes,
      });
      if (signalOwner.signal.aborted) {
        throw blocked("The download operation was aborted.");
      }
    }
    await finalCommitSweep(commitFiles, signalOwner.signal);
    if (signalOwner.signal.aborted) {
      throw blocked("The download operation was aborted.");
    }
    return DownloadFontResultSchema.parse({
      destination,
      files,
      provenance,
      redistributable: verified.family.license.class === "OFL",
      alreadyPresent: allAlreadyPresent,
      warnings:
        downloadWarnings(licenseMetadata),
    });
  } catch (error) {
    let rollbackFailure: unknown;
    for (const file of [...placed].reverse()) {
      try {
        await rollbackPlaced(file);
      } catch (caught) {
        rollbackFailure ??= caught;
      }
    }
    if (rollbackFailure !== undefined) throw rollbackFailure;
    if (error instanceof FontshareError) throw error;
    throw blocked("The font download failed closed.");
  } finally {
    signalOwner.dispose();
    for (const stage of stages) {
      await cleanupStage(stage);
    }
  }
}
