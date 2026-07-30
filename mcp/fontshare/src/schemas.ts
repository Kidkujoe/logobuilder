import { z } from "zod";

const normalizedText = z.string().trim().min(1);
const nonBlankString = z
  .string()
  .refine((value) => value.trim().length > 0, "String must not be blank");

function canonicalMetadataText(value: string): string {
  return value
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .split(/([\s-]+)/)
    .map((part) =>
      /^[\s-]+$/.test(part)
        ? part
        : `${part.charAt(0).toUpperCase()}${part.slice(1)}`,
    )
    .join("");
}

function compareCanonicalText(left: string, right: string): number {
  const normalizedLeft = left.toLowerCase();
  const normalizedRight = right.toLowerCase();
  if (normalizedLeft < normalizedRight) return -1;
  if (normalizedLeft > normalizedRight) return 1;
  return left < right ? -1 : left > right ? 1 : 0;
}

function isCanonicalMetadataList(values: readonly string[]): boolean {
  const expected = [
    ...new Set(values.map((value) => canonicalMetadataText(value))),
  ].sort(compareCanonicalText);
  return (
    expected.length === values.length &&
    expected.every((value, index) => value === values[index])
  );
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const HttpsUrlSchema = z
  .string()
  .url()
  .refine(isHttpsUrl, {
    message: "URL must use HTTPS",
  });

export const RetrievedAtSchema = z.string().datetime({ offset: true });

export const ProviderSchema = z.enum(["api", "official-site"]);

export const LicenseClassSchema = z.enum(["OFL", "ITF_FFL", "AMBIGUOUS"]);

export const LicenseEvidenceSchema = z
  .object({
    class: LicenseClassSchema,
    sourceUrl: HttpsUrlSchema,
    ambiguous: z.boolean(),
    redistributable: z.boolean().optional(),
    evidenceText: normalizedText.optional(),
    retrievedAt: RetrievedAtSchema.optional(),
  })
  .strict()
  .superRefine((license, context) => {
    if (license.ambiguous !== (license.class === "AMBIGUOUS")) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ambiguous"],
        message: "ambiguous must agree with the license class",
      });
    }

    const expectedRedistributable = license.class === "OFL";
    if (
      license.redistributable !== undefined &&
      license.redistributable !== expectedRedistributable
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["redistributable"],
        message: "redistributable must agree with the license class",
      });
    }
  });

export const FontFormatSchema = z.enum(["ttf", "otf", "woff", "woff2"]);

export const VariableAxisSchema = z
  .object({
    tag: z.string().regex(/^[A-Za-z0-9]{4}$/),
    name: normalizedText.optional(),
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
        message: "axis values must satisfy min <= default <= max",
      });
    }
  });

export const FontStyleSchema = z
  .object({
    id: normalizedText,
    name: normalizedText,
    weight: z.number().int().min(1).max(1000).optional(),
    width: z.number().int().min(1).max(9).optional(),
    slant: z.enum(["normal", "italic", "oblique"]).optional(),
    variable: z.boolean().optional(),
    axes: z.array(VariableAxisSchema).optional(),
    formats: z.array(FontFormatSchema).optional(),
    features: z.array(normalizedText).optional(),
    specimenUrl: HttpsUrlSchema.optional(),
    downloadUrl: HttpsUrlSchema.optional(),
  })
  .strict();

export const FontFamilySchema = z
  .object({
    id: normalizedText,
    name: normalizedText,
    styles: z.array(FontStyleSchema),
    familyUrl: HttpsUrlSchema,
    specimenUrl: HttpsUrlSchema.optional(),
    classification: normalizedText.optional(),
    foundry: normalizedText.optional(),
    weights: z.array(z.number().int().min(1).max(1000)).optional(),
    widths: z.array(z.number().int().min(1).max(9)).optional(),
    variableAxes: z.array(VariableAxisSchema).optional(),
    scripts: z.array(normalizedText).optional(),
    languages: z.array(normalizedText).optional(),
    features: z.array(normalizedText).optional(),
    license: LicenseEvidenceSchema,
    provider: ProviderSchema,
    retrievedAt: RetrievedAtSchema,
  })
  .strict();

export const FontSummarySchema = FontFamilySchema.pick({
  id: true,
  name: true,
  familyUrl: true,
  specimenUrl: true,
  classification: true,
  foundry: true,
  weights: true,
  widths: true,
  variableAxes: true,
  scripts: true,
  languages: true,
  license: true,
  provider: true,
  retrievedAt: true,
})
  .extend({
    styleCount: z.number().int().nonnegative(),
  })
  .strict();

export const ProviderWarningCodeSchema = z.enum([
  "FAMILY_NOT_FOUND",
  "PROVIDER_UNAVAILABLE",
  "PROVIDER_SCHEMA_CHANGED",
  "PROVIDER_DISAGREEMENT",
  "INCOMPLETE_EVIDENCE",
]);

export const ProviderWarningSchema = z
  .object({
    code: ProviderWarningCodeSchema,
    message: normalizedText,
    provider: ProviderSchema,
    sourceUrl: HttpsUrlSchema.optional(),
    missingFields: z.array(normalizedText).optional(),
  })
  .strict();

export const FileHashSchema = z
  .object({
    algorithm: z.literal("sha256"),
    value: z.string().regex(/^[a-f0-9]{64}$/i),
  })
  .strict();

export const DownloadedFileSchema = z
  .object({
    relativePath: nonBlankString,
    format: FontFormatSchema,
    bytes: z.number().int().nonnegative(),
    hash: FileHashSchema,
  })
  .strict();

export const DownloadProvenanceSchema = z
  .object({
    familyId: normalizedText,
    familyName: normalizedText,
    styleIds: z.array(normalizedText).min(1),
    sourceUrl: HttpsUrlSchema,
    provider: ProviderSchema,
    downloadedAt: RetrievedAtSchema,
    license: LicenseEvidenceSchema,
    files: z.array(DownloadedFileSchema).min(1),
  })
  .strict();

export const InventoryFileStatusSchema = z.enum([
  "valid",
  "modified",
  "missing",
]);

const ValidInventoryFileSchema = DownloadedFileSchema.extend({
  status: z.literal("valid"),
  actualBytes: z.number().int().nonnegative(),
  actualHash: FileHashSchema,
}).strict();

const ModifiedInventoryFileSchema = DownloadedFileSchema.extend({
  status: z.literal("modified"),
  actualBytes: z.number().int().nonnegative(),
  actualHash: FileHashSchema,
}).strict();

const MissingInventoryFileSchema = DownloadedFileSchema.extend({
  status: z.literal("missing"),
}).strict();

export const LocalInventoryFileSchema = z
  .discriminatedUnion("status", [
    ValidInventoryFileSchema,
    ModifiedInventoryFileSchema,
    MissingInventoryFileSchema,
  ])
  .superRefine((file, context) => {
    if (file.status === "missing") {
      return;
    }

    const actualMatchesExpected =
      file.actualBytes === file.bytes &&
      file.actualHash.algorithm === file.hash.algorithm &&
      file.actualHash.value.toLowerCase() === file.hash.value.toLowerCase();

    if (
      (file.status === "valid" && !actualMatchesExpected) ||
      (file.status === "modified" && actualMatchesExpected)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["actualHash"],
        message:
          file.status === "valid"
            ? "a valid file's actual bytes and hash must match its expected record"
            : "a modified file's actual bytes or hash must differ from its expected record",
      });
    }
  });

type DownloadedFileRecord = {
  relativePath: string;
  format: "ttf" | "otf" | "woff" | "woff2";
  bytes: number;
  hash: {
    algorithm: "sha256";
    value: string;
  };
};

function downloadedFileRecordKeys(
  files: readonly DownloadedFileRecord[],
): string[] {
  return files
    .map(
      (file) =>
        [
          file.relativePath,
          file.format,
          file.bytes,
          file.hash.algorithm,
          file.hash.value.toLowerCase(),
        ].join("\u0000"),
    )
    .sort();
}

function hasMatchingDownloadedFileRecords(
  actual: readonly DownloadedFileRecord[],
  expected: readonly DownloadedFileRecord[],
): boolean {
  const actualKeys = downloadedFileRecordKeys(actual);
  const expectedKeys = downloadedFileRecordKeys(expected);

  return (
    actualKeys.length === expectedKeys.length &&
    actualKeys.every((key, index) => key === expectedKeys[index])
  );
}

export const LocalFontInventoryEntrySchema = z
  .object({
    directory: nonBlankString,
    provenance: DownloadProvenanceSchema,
    files: z.array(LocalInventoryFileSchema).min(1),
    warnings: z.array(normalizedText),
  })
  .strict()
  .superRefine((entry, context) => {
    if (
      !hasMatchingDownloadedFileRecords(entry.files, entry.provenance.files)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["files"],
        message: "inventory files must match complete provenance file records",
      });
    }
  });

export const LocalFontInventorySchema = z
  .object({
    projectRoot: nonBlankString,
    scannedAt: RetrievedAtSchema,
    families: z.array(LocalFontInventoryEntrySchema),
  })
  .strict();

const warningsField = {
  warnings: z.array(ProviderWarningSchema),
};

export const SearchFontsResultSchema = z
  .object({
    families: z.array(FontSummarySchema),
    total: z.number().int().nonnegative(),
    ...warningsField,
  })
  .strict();

export const GetFontFamilyResultSchema = z
  .object({
    family: FontFamilySchema.optional(),
    officialUrl: HttpsUrlSchema.optional(),
    ...warningsField,
  })
  .strict()
  .superRefine((result, context) => {
    if (result.family === undefined && result.officialUrl === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["officialUrl"],
        message: "a family lookup must return a family or an official URL",
      });
    }
  });

export const RECOMMENDATION_SCORE_WEIGHTS = Object.freeze({
  traitFit: 0.35,
  useCaseFit: 0.2,
  legibility: 0.15,
  scriptCoverage: 0.15,
  licenseFit: 0.1,
  evidenceCompleteness: 0.05,
});

export const LicensePreferenceSchema = z.enum([
  "any",
  "redistributable",
  "ofl-preferred",
  "local-use-allowed",
]);

export interface RecommendationScoreComponents {
  readonly traitFit: number;
  readonly useCaseFit: number;
  readonly legibility: number;
  readonly scriptCoverage: number;
  readonly licenseFit: number;
  readonly evidenceCompleteness: number;
}

export function roundRecommendationScoreTotal(
  scores: RecommendationScoreComponents,
): number {
  const weightedTotal =
    scores.traitFit * RECOMMENDATION_SCORE_WEIGHTS.traitFit +
    scores.useCaseFit * RECOMMENDATION_SCORE_WEIGHTS.useCaseFit +
    scores.legibility * RECOMMENDATION_SCORE_WEIGHTS.legibility +
    scores.scriptCoverage *
      RECOMMENDATION_SCORE_WEIGHTS.scriptCoverage +
    scores.licenseFit * RECOMMENDATION_SCORE_WEIGHTS.licenseFit +
    scores.evidenceCompleteness *
      RECOMMENDATION_SCORE_WEIGHTS.evidenceCompleteness;
  return Math.round((weightedTotal + Number.EPSILON) * 100) / 100;
}

const RecommendationScoresObjectSchema = z
  .object({
    traitFit: z.number().min(0).max(100),
    useCaseFit: z.number().min(0).max(100),
    legibility: z.number().min(0).max(100),
    scriptCoverage: z.number().min(0).max(100),
    licenseFit: z.number().min(0).max(100),
    evidenceCompleteness: z.number().min(0).max(100),
    total: z.number().min(0).max(100),
  })
  .strict();

export const RecommendationScoresSchema = RecommendationScoresObjectSchema;

export const EngineRecommendationScoresSchema =
  RecommendationScoresObjectSchema.superRefine((scores, context) => {
    const expectedTotal = roundRecommendationScoreTotal(scores);
    if (scores.total !== expectedTotal) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["total"],
        message:
          "total must exactly equal the rounded exported weighted component formula",
      });
    }
  });

export const FontRecommendationSchema = z
  .object({
    family: FontSummarySchema,
    scores: RecommendationScoresSchema,
    rationale: z.array(normalizedText),
    risks: z.array(normalizedText),
    packagingWarning: normalizedText.optional(),
  })
  .strict();

export const RecommendFontsResultSchema = z
  .object({
    recommendations: z.array(FontRecommendationSchema),
    ...warningsField,
  })
  .strict();

const prominentLicenseWarning =
  /ambiguous|block(?:ed|ing)?|do not (?:package|redistribute)|not redistributable|redistribution (?:is )?restricted/i;

export const EngineFontRecommendationSchema = z
  .object({
    family: FontSummarySchema,
    scores: EngineRecommendationScoresSchema,
    rationale: z.array(normalizedText).min(1),
    risks: z.array(normalizedText),
    packagingWarning: normalizedText,
  })
  .strict()
  .superRefine((recommendation, context) => {
    if (
      recommendation.family.license.class !== "OFL" &&
      (!prominentLicenseWarning.test(recommendation.packagingWarning) ||
        !recommendation.risks.some((risk) =>
          prominentLicenseWarning.test(risk),
        ))
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["packagingWarning"],
        message:
          "restrictive or ambiguous licenses require a prominent packaging warning and risk",
      });
    }
  });

export const EngineRecommendFontsResultSchema = z
  .object({
    recommendations: z.array(EngineFontRecommendationSchema),
    ...warningsField,
  })
  .strict();

export const SharedPairingCoverageSchema = z
  .object({
    scripts: z.array(normalizedText),
    languages: z.array(normalizedText),
    unresolvedFields: z.array(normalizedText),
  })
  .strict()
  .superRefine((coverage, context) => {
    (["scripts", "languages"] as const).forEach((field) => {
      if (!isCanonicalMetadataList(coverage[field])) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message:
            "shared coverage must be NFC-normalized, canonical, unique, and sorted",
        });
      }
    });
  });

const FontPairingObjectSchema = z
  .object({
    primary: FontSummarySchema,
    secondary: FontSummarySchema,
    score: z.number().min(0).max(100),
    hierarchyAdvice: normalizedText,
    contrastRationale: normalizedText,
    risks: z.array(normalizedText),
    sharedCoverage: SharedPairingCoverageSchema.optional(),
    packagingWarnings: z.array(normalizedText).optional(),
  })
  .strict();

export const FontPairingSchema = FontPairingObjectSchema
  .superRefine((pairing, context) => {
    if (pairing.primary.id === pairing.secondary.id) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["secondary", "id"],
        message: "primary and secondary families must be distinct",
      });
    }
  });

export const RecommendPairingsResultSchema = z
  .object({
    pairings: z.array(FontPairingSchema),
    ...warningsField,
  })
  .strict();

export const EngineFontPairingSchema = FontPairingObjectSchema.extend({
  sharedCoverage: SharedPairingCoverageSchema,
  packagingWarnings: z.array(normalizedText).min(1),
})
  .strict()
  .superRefine((pairing, context) => {
    if (pairing.primary.id === pairing.secondary.id) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["secondary", "id"],
        message: "primary and secondary families must be distinct",
      });
    }
    if (
      [pairing.primary, pairing.secondary].some(
        (family) => family.license.class !== "OFL",
      ) &&
      (!pairing.packagingWarnings.some((warning) =>
        prominentLicenseWarning.test(warning),
      ) ||
        !pairing.risks.some((risk) => prominentLicenseWarning.test(risk)))
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["packagingWarnings"],
        message:
          "restrictive or ambiguous pairings require prominent packaging warnings and risks",
      });
    }
  });

export const EngineRecommendPairingsResultSchema = z
  .object({
    pairings: z.array(EngineFontPairingSchema),
    ...warningsField,
  })
  .strict();

const ComparisonWeightRangeSchema = z
  .tuple([
    z.number().int().min(1).max(1000),
    z.number().int().min(1).max(1000),
  ])
  .refine(([minimum, maximum]) => minimum <= maximum, {
    message: "weight range must satisfy minimum <= maximum",
  });

export const NormalizedComparisonAttributesSchema = z
  .object({
    classification: normalizedText.nullable(),
    weightRange: ComparisonWeightRangeSchema.nullable(),
    styleCount: z.number().int().nonnegative(),
    scripts: z.array(normalizedText),
    languages: z.array(normalizedText),
  })
  .strict()
  .superRefine((attributes, context) => {
    if (
      attributes.classification !== null &&
      attributes.classification !==
        canonicalMetadataText(attributes.classification)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["classification"],
        message: "classification must use canonical normalized form",
      });
    }
    (["scripts", "languages"] as const).forEach((field) => {
      if (!isCanonicalMetadataList(attributes[field])) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message:
            "comparison coverage must be NFC-normalized, canonical, unique, and sorted",
        });
      }
    });
  });

export const FontComparisonSchema = z
  .object({
    family: FontSummarySchema,
    suitabilityScore: z.number().min(0).max(100),
    strengths: z.array(normalizedText),
    risks: z.array(normalizedText),
    unresolvedFields: z.array(normalizedText),
    normalizedAttributes: NormalizedComparisonAttributesSchema.optional(),
    licensingDifference: normalizedText.optional(),
  })
  .strict();

export const CompareFontsResultSchema = z
  .object({
    comparisons: z.array(FontComparisonSchema).min(2).max(5),
    intendedWordmark: normalizedText.optional(),
    ...warningsField,
  })
  .strict()
  .superRefine((result, context) => {
    const seenFamilyIds = new Set<string>();

    result.comparisons.forEach((comparison, index) => {
      if (seenFamilyIds.has(comparison.family.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["comparisons", index, "family", "id"],
          message: "comparison family IDs must be unique",
        });
      }
      seenFamilyIds.add(comparison.family.id);
    });
  });

export const EngineFontComparisonSchema = z
  .object({
    family: FontSummarySchema,
    suitabilityScore: z.number().min(0).max(100),
    strengths: z.array(normalizedText),
    risks: z.array(normalizedText),
    unresolvedFields: z.array(normalizedText),
    normalizedAttributes: NormalizedComparisonAttributesSchema,
    licensingDifference: normalizedText,
  })
  .strict();

export const EngineCompareFontsResultSchema = z
  .object({
    comparisons: z.array(EngineFontComparisonSchema).min(2).max(5),
    intendedWordmark: normalizedText.optional(),
    ...warningsField,
  })
  .strict()
  .superRefine((result, context) => {
    const seenFamilyIds = new Set<string>();
    result.comparisons.forEach((comparison, index) => {
      if (seenFamilyIds.has(comparison.family.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["comparisons", index, "family", "id"],
          message: "comparison family IDs must be unique",
        });
      }
      seenFamilyIds.add(comparison.family.id);
    });
  });

export const GetFontLicenseResultSchema = z
  .object({
    familyId: normalizedText,
    familyName: normalizedText,
    license: LicenseEvidenceSchema,
    permittedWorkflowSummary: normalizedText,
    redistributionWarning: normalizedText,
    ...warningsField,
  })
  .strict();

export const EmbedCodeSchema = z
  .object({
    html: normalizedText.optional(),
    css: normalizedText.optional(),
    setupUrl: HttpsUrlSchema,
    availabilityWarning: normalizedText,
  })
  .strict();

export const GetEmbedCodeResultSchema = z
  .object({
    familyId: normalizedText,
    embed: EmbedCodeSchema,
    ...warningsField,
  })
  .strict();

export const RenderSettingsSchema = z
  .object({
    text: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    foreground: normalizedText,
    background: normalizedText,
    tracking: z.number().finite().optional(),
  })
  .strict();

export const RenderSpecimenResultSchema = z
  .object({
    familyId: normalizedText,
    styleId: normalizedText,
    pngPath: nonBlankString,
    svgPath: nonBlankString.optional(),
    fontHash: FileHashSchema,
    settings: RenderSettingsSchema,
    warnings: z.array(normalizedText),
  })
  .strict();

export const DownloadFontResultSchema = z
  .object({
    destination: nonBlankString,
    files: z.array(DownloadedFileSchema).min(1),
    provenance: DownloadProvenanceSchema,
    redistributable: z.boolean(),
    alreadyPresent: z.boolean(),
    warnings: z.array(normalizedText),
  })
  .strict()
  .superRefine((result, context) => {
    if (result.provenance.license.class === "AMBIGUOUS") {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["provenance", "license", "class"],
        message: "downloads require an unambiguous license",
      });
    }

    const expectedRedistributable =
      result.provenance.license.class === "OFL";
    if (result.redistributable !== expectedRedistributable) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["redistributable"],
        message: "redistributable must agree with the provenance license",
      });
    }

    if (
      !hasMatchingDownloadedFileRecords(
        result.files,
        result.provenance.files,
      )
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["files"],
        message: "result files must match complete provenance file records",
      });
    }
  });

export const ListDownloadedFontsResultSchema = z
  .object({
    inventory: LocalFontInventorySchema,
    warnings: z.array(normalizedText),
  })
  .strict();

export type Provider = z.infer<typeof ProviderSchema>;
export type LicenseClass = z.infer<typeof LicenseClassSchema>;
export type LicenseEvidence = z.infer<typeof LicenseEvidenceSchema>;
export type FontFormat = z.infer<typeof FontFormatSchema>;
export type VariableAxis = z.infer<typeof VariableAxisSchema>;
export type FontStyle = z.infer<typeof FontStyleSchema>;
export type FontFamily = z.infer<typeof FontFamilySchema>;
export type FontSummary = z.infer<typeof FontSummarySchema>;
export type ProviderWarning = z.infer<typeof ProviderWarningSchema>;
export type FileHash = z.infer<typeof FileHashSchema>;
export type DownloadedFile = z.infer<typeof DownloadedFileSchema>;
export type DownloadProvenance = z.infer<typeof DownloadProvenanceSchema>;
export type LocalInventoryFile = z.infer<typeof LocalInventoryFileSchema>;
export type LocalFontInventoryEntry = z.infer<
  typeof LocalFontInventoryEntrySchema
>;
export type LocalFontInventory = z.infer<typeof LocalFontInventorySchema>;
export type SearchFontsResult = z.infer<typeof SearchFontsResultSchema>;
export type GetFontFamilyResult = z.infer<typeof GetFontFamilyResultSchema>;
export type RecommendationScores = z.infer<
  typeof RecommendationScoresSchema
>;
export type EngineRecommendationScores = z.infer<
  typeof EngineRecommendationScoresSchema
>;
export type LicensePreference = z.infer<typeof LicensePreferenceSchema>;
export type FontRecommendation = z.infer<typeof FontRecommendationSchema>;
export type EngineFontRecommendation = z.infer<
  typeof EngineFontRecommendationSchema
>;
export type EngineRecommendFontsResult = z.infer<
  typeof EngineRecommendFontsResultSchema
>;
export type RecommendFontsResult = z.infer<
  typeof RecommendFontsResultSchema
>;
export type FontPairing = z.infer<typeof FontPairingSchema>;
export type EngineFontPairing = z.infer<typeof EngineFontPairingSchema>;
export type EngineRecommendPairingsResult = z.infer<
  typeof EngineRecommendPairingsResultSchema
>;
export type SharedPairingCoverage = z.infer<
  typeof SharedPairingCoverageSchema
>;
export type RecommendPairingsResult = z.infer<
  typeof RecommendPairingsResultSchema
>;
export type FontComparison = z.infer<typeof FontComparisonSchema>;
export type EngineFontComparison = z.infer<
  typeof EngineFontComparisonSchema
>;
export type EngineCompareFontsResult = z.infer<
  typeof EngineCompareFontsResultSchema
>;
export type NormalizedComparisonAttributes = z.infer<
  typeof NormalizedComparisonAttributesSchema
>;
export type CompareFontsResult = z.infer<typeof CompareFontsResultSchema>;
export type GetFontLicenseResult = z.infer<
  typeof GetFontLicenseResultSchema
>;
export type EmbedCode = z.infer<typeof EmbedCodeSchema>;
export type GetEmbedCodeResult = z.infer<typeof GetEmbedCodeResultSchema>;
export type RenderSettings = z.infer<typeof RenderSettingsSchema>;
export type RenderSpecimenResult = z.infer<
  typeof RenderSpecimenResultSchema
>;
export type DownloadFontResult = z.infer<typeof DownloadFontResultSchema>;
export type ListDownloadedFontsResult = z.infer<
  typeof ListDownloadedFontsResultSchema
>;
