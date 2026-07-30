import { describe, expect, it } from "vitest";

import {
  CompareFontsResultSchema,
  DownloadedFileSchema,
  DownloadFontResultSchema,
  FontFamilySchema,
  GetEmbedCodeResultSchema,
  GetFontFamilyResultSchema,
  GetFontLicenseResultSchema,
  HttpsUrlSchema,
  LicenseClassSchema,
  LicenseEvidenceSchema,
  ListDownloadedFontsResultSchema,
  LocalFontInventoryEntrySchema,
  LocalInventoryFileSchema,
  RecommendFontsResultSchema,
  RecommendPairingsResultSchema,
  RenderSpecimenResultSchema,
  SearchFontsResultSchema,
  VariableAxisSchema,
} from "../../src/schemas.js";

const retrievedAt = "2026-07-29T00:00:00.000Z";
const sha256 = "a".repeat(64);
const otherSha256 = "b".repeat(64);

const evidencedFamily = {
  id: "satoshi",
  name: "Satoshi",
  styles: [],
  familyUrl: "https://www.fontshare.com/fonts/satoshi",
  license: {
    class: "ITF_FFL",
    sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
    ambiguous: false,
  },
  provider: "official-site",
  retrievedAt,
};

const license = {
  class: "OFL",
  sourceUrl: "https://openfontlicense.org/",
  ambiguous: false,
  redistributable: true,
  retrievedAt,
};

const style = {
  id: "satoshi-regular",
  name: "Regular",
  weight: 400,
  variable: true,
  axes: [{ tag: "wght", min: 300, default: 400, max: 900 }],
  formats: ["woff2"],
};

const family = {
  id: "satoshi",
  name: "Satoshi",
  styles: [style],
  familyUrl: "https://www.fontshare.com/fonts/satoshi",
  variableAxes: style.axes,
  license,
  provider: "official-site",
  retrievedAt,
};

const summary = {
  id: family.id,
  name: family.name,
  familyUrl: family.familyUrl,
  variableAxes: family.variableAxes,
  license,
  provider: family.provider,
  retrievedAt,
  styleCount: 1,
};

const secondarySummary = {
  ...summary,
  id: "general-sans",
  name: "General Sans",
  familyUrl: "https://www.fontshare.com/fonts/general-sans",
};

const scores = {
  traitFit: 90,
  useCaseFit: 80,
  legibility: 75,
  scriptCoverage: 100,
  licenseFit: 100,
  evidenceCompleteness: 90,
  total: 86,
};

const downloadedFile = {
  relativePath: ".fonts/fontshare/Satoshi/Satoshi-Regular.woff2",
  format: "woff2",
  bytes: 2048,
  hash: { algorithm: "sha256", value: sha256 },
};

const provenance = {
  familyId: family.id,
  familyName: family.name,
  styleIds: [style.id],
  sourceUrl: family.familyUrl,
  provider: family.provider,
  downloadedAt: retrievedAt,
  license,
  files: [downloadedFile],
};

const validInventoryFile = {
  ...downloadedFile,
  status: "valid",
  actualBytes: downloadedFile.bytes,
  actualHash: downloadedFile.hash,
};

const inventoryEntry = {
  directory: ".fonts/fontshare/Satoshi",
  provenance,
  files: [validInventoryFile],
  warnings: [],
};

const resultCases = [
  [
    "search_fonts",
    SearchFontsResultSchema,
    { families: [summary], total: 1, warnings: [] },
  ],
  [
    "get_font_family",
    GetFontFamilyResultSchema,
    { family, warnings: [] },
  ],
  [
    "recommend_fonts",
    RecommendFontsResultSchema,
    {
      recommendations: [
        { family: summary, scores, rationale: ["Strong fit"], risks: [] },
      ],
      warnings: [],
    },
  ],
  [
    "recommend_pairings",
    RecommendPairingsResultSchema,
    {
      pairings: [
        {
          primary: summary,
          secondary: secondarySummary,
          score: 80,
          hierarchyAdvice: "Use Regular for supporting text.",
          contrastRationale: "Weight contrast establishes hierarchy.",
          risks: [],
        },
      ],
      warnings: [],
    },
  ],
  [
    "compare_fonts",
    CompareFontsResultSchema,
    {
      comparisons: [
        {
          family: secondarySummary,
          suitabilityScore: 90,
          strengths: ["Legible"],
          risks: [],
          unresolvedFields: [],
        },
        {
          family: summary,
          suitabilityScore: 85,
          strengths: ["Flexible"],
          risks: [],
          unresolvedFields: [],
        },
      ],
      intendedWordmark: "Confirmbee",
      warnings: [],
    },
  ],
  [
    "get_font_license",
    GetFontLicenseResultSchema,
    {
      familyId: family.id,
      familyName: family.name,
      license,
      permittedWorkflowSummary: "Permitted with the OFL notice.",
      redistributionWarning: "Retain the OFL notice.",
      warnings: [],
    },
  ],
  [
    "get_embed_code",
    GetEmbedCodeResultSchema,
    {
      familyId: family.id,
      embed: {
        html: "<link rel=\"stylesheet\">",
        setupUrl: family.familyUrl,
        availabilityWarning: "Remote availability may change.",
      },
      warnings: [],
    },
  ],
  [
    "render_specimen",
    RenderSpecimenResultSchema,
    {
      familyId: family.id,
      styleId: style.id,
      pngPath: "artifacts/specimen.png",
      svgPath: "artifacts/specimen.svg",
      fontHash: downloadedFile.hash,
      settings: {
        text: "Confirmbee",
        width: 1200,
        height: 400,
        foreground: "#111111",
        background: "#ffffff",
      },
      warnings: [],
    },
  ],
  [
    "download_font",
    DownloadFontResultSchema,
    {
      destination: ".fonts/fontshare/Satoshi",
      files: [downloadedFile],
      provenance,
      redistributable: true,
      alreadyPresent: false,
      warnings: [],
    },
  ],
  [
    "list_downloaded_fonts",
    ListDownloadedFontsResultSchema,
    {
      inventory: {
        projectRoot: "C:\\project",
        scannedAt: retrievedAt,
        families: [inventoryEntry],
      },
      warnings: [],
    },
  ],
] as const;

function expectIssue(
  result: ReturnType<typeof FontFamilySchema.safeParse>,
  path: Array<string | number>,
  code?: string,
): void {
  expect(result.success).toBe(false);
  if (result.success) {
    return;
  }

  expect(result.error.issues).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        path,
        ...(code === undefined ? {} : { code }),
      }),
    ]),
  );
}

describe("core family and license contracts", () => {
  it("parses the evidenced normalized family fixture", () => {
    expect(FontFamilySchema.parse(evidencedFamily)).toEqual(evidencedFamily);
  });

  it("accepts AMBIGUOUS as an explicit license class", () => {
    expect(LicenseClassSchema.parse("AMBIGUOUS")).toBe("AMBIGUOUS");
  });

  it("rejects a family without a name", () => {
    const { name: _name, ...familyWithoutName } = evidencedFamily;

    expectIssue(
      FontFamilySchema.safeParse(familyWithoutName),
      ["name"],
      "invalid_type",
    );
  });

  it("rejects ITF FFL evidence marked as redistributable", () => {
    expect(
      LicenseEvidenceSchema.safeParse({
        class: "ITF_FFL",
        sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
        ambiguous: false,
        redistributable: true,
      }).success,
    ).toBe(false);
  });
});

describe("primitive evidence contracts", () => {
  it.each(["not a URL", "https://[invalid", "http://example.com"])(
    "returns a failed safeParse result without throwing for %s",
    (value) => {
      expect(() => HttpsUrlSchema.safeParse(value)).not.toThrow();
      expect(HttpsUrlSchema.safeParse(value).success).toBe(false);
    },
  );

  it("rejects malformed evidence timestamps", () => {
    expectIssue(
      FontFamilySchema.safeParse({ ...family, retrievedAt: "29 July 2026" }),
      ["retrievedAt"],
      "invalid_string",
    );
  });

  it("rejects inconsistent variable-axis bounds at the default path", () => {
    const result = VariableAxisSchema.safeParse({
      tag: "wght",
      min: 900,
      default: 400,
      max: 300,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "custom", path: ["default"] }),
        ]),
      );
    }
  });

  it("does not normalize filesystem-bearing strings", () => {
    const relativePath = " .fonts/Font/File.woff2 ";

    expect(
      DownloadedFileSchema.parse({ ...downloadedFile, relativePath })
        .relativePath,
    ).toBe(relativePath);
  });
});

describe("structured tool-result contracts", () => {
  it.each(resultCases)("accepts a known-valid %s result", (_name, schema, value) => {
    expect(schema.safeParse(value).success).toBe(true);
  });

  it("rejects unknown keys in strict result objects", () => {
    const result = SearchFontsResultSchema.safeParse({
      families: [summary],
      total: 1,
      warnings: [],
      rawProviderPayload: {},
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        code: "unrecognized_keys",
        path: [],
      });
    }
  });

  it("accepts an actionable incomplete family lookup without fabricating a family", () => {
    const result = GetFontFamilyResultSchema.safeParse({
      officialUrl: "https://www.fontshare.com/fonts/satoshi",
      warnings: [
        {
          code: "INCOMPLETE_EVIDENCE",
          message: "The official page lacks server-rendered family evidence.",
          provider: "official-site",
          sourceUrl: "https://www.fontshare.com/fonts/satoshi",
          missingFields: ["familyName", "styles", "license"],
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it.each(["FAMILY_NOT_FOUND", "PROVIDER_DISAGREEMENT"])(
    "accepts %s as a structured provider warning",
    (code) => {
      expect(
        SearchFontsResultSchema.safeParse({
          families: [],
          total: 0,
          warnings: [
            {
              code,
              message: "Provider evidence differs.",
              provider: "api",
            },
          ],
        }).success,
      ).toBe(true);
    },
  );

  it("rejects a pairing whose primary and secondary IDs are identical", () => {
    const result = RecommendPairingsResultSchema.safeParse({
      pairings: [
        {
          primary: summary,
          secondary: summary,
          score: 80,
          hierarchyAdvice: "Use Regular for supporting text.",
          contrastRationale: "Weight contrast establishes hierarchy.",
          risks: [],
        },
      ],
      warnings: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "custom",
            path: ["pairings", 0, "secondary", "id"],
          }),
        ]),
      );
    }
  });

  it("rejects duplicate family IDs in a comparison", () => {
    const comparison = {
      family: summary,
      suitabilityScore: 90,
      strengths: ["Legible"],
      risks: [],
      unresolvedFields: [],
    };
    const result = CompareFontsResultSchema.safeParse({
      comparisons: [comparison, { ...comparison }],
      warnings: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "custom",
            path: ["comparisons", 1, "family", "id"],
          }),
        ]),
      );
    }
  });
});

describe("successful download contracts", () => {
  const successfulDownload = resultCases[8][2];
  const coherenceMutations: ReadonlyArray<
    readonly [
      string,
      (file: typeof downloadedFile) => typeof downloadedFile,
    ]
  > = [
    [
      "relative path",
      (file) => ({ ...file, relativePath: `${file.relativePath}.different` }),
    ],
    ["format", (file) => ({ ...file, format: "ttf" })],
    ["byte count", (file) => ({ ...file, bytes: file.bytes + 1 })],
    [
      "hash value",
      (file) => ({
        ...file,
        hash: { ...file.hash, value: otherSha256 },
      }),
    ],
  ];

  it("requires at least one selected style", () => {
    expect(
      DownloadFontResultSchema.safeParse({
        ...successfulDownload,
        provenance: { ...provenance, styleIds: [] },
      }).success,
    ).toBe(false);
  });

  it("requires at least one downloaded file", () => {
    expect(
      DownloadFontResultSchema.safeParse({
        ...successfulDownload,
        files: [],
        provenance: { ...provenance, files: [] },
      }).success,
    ).toBe(false);
  });

  it.each(coherenceMutations)(
    "requires result files to match provenance by %s",
    (_field, mutate) => {
      const result = DownloadFontResultSchema.safeParse({
        ...successfulDownload,
        files: [mutate(downloadedFile)],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ code: "custom", path: ["files"] }),
          ]),
        );
      }
    },
  );

  it("rejects a non-SHA-256 hash algorithm before coherence checking", () => {
    const result = DownloadFontResultSchema.safeParse({
      ...successfulDownload,
      files: [
        {
          ...downloadedFile,
          hash: { algorithm: "sha1", value: otherSha256 },
        },
      ],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "invalid_literal",
            path: ["files", 0, "hash", "algorithm"],
          }),
        ]),
      );
    }
  });

  it("rejects redistribution rights that contradict the provenance license", () => {
    expect(
      DownloadFontResultSchema.safeParse({
        ...successfulDownload,
        provenance: {
          ...provenance,
          license: {
            class: "ITF_FFL",
            sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
            ambiguous: false,
            redistributable: false,
          },
        },
        redistributable: true,
      }).success,
    ).toBe(false);
  });

  it("rejects downloads backed by an ambiguous license", () => {
    expect(
      DownloadFontResultSchema.safeParse({
        ...successfulDownload,
        provenance: {
          ...provenance,
          license: {
            class: "AMBIGUOUS",
            sourceUrl: family.familyUrl,
            ambiguous: true,
            redistributable: false,
          },
        },
        redistributable: false,
      }).success,
    ).toBe(false);
  });
});

describe("local inventory contracts", () => {
  const coherenceMutations: ReadonlyArray<
    readonly [
      string,
      (file: typeof downloadedFile) => typeof downloadedFile,
    ]
  > = [
    [
      "relative path",
      (file) => ({ ...file, relativePath: `${file.relativePath}.different` }),
    ],
    ["format", (file) => ({ ...file, format: "ttf" })],
    ["byte count", (file) => ({ ...file, bytes: file.bytes + 1 })],
    [
      "hash value",
      (file) => ({
        ...file,
        hash: { ...file.hash, value: otherSha256 },
      }),
    ],
  ];

  it("requires a valid file's actual hash to match its expected hash", () => {
    expect(
      LocalInventoryFileSchema.safeParse({
        ...validInventoryFile,
        actualHash: { algorithm: "sha256", value: otherSha256 },
      }).success,
    ).toBe(false);
  });

  it("requires a modified file's actual hash to differ", () => {
    expect(
      LocalInventoryFileSchema.safeParse({
        ...validInventoryFile,
        status: "modified",
      }).success,
    ).toBe(false);
  });

  it("accepts a modified file with a differing actual hash", () => {
    expect(
      LocalInventoryFileSchema.safeParse({
        ...validInventoryFile,
        status: "modified",
        actualHash: { algorithm: "sha256", value: otherSha256 },
      }).success,
    ).toBe(true);
  });

  it("forbids an actual hash for a missing file", () => {
    expect(
      LocalInventoryFileSchema.safeParse({
        ...validInventoryFile,
        status: "missing",
      }).success,
    ).toBe(false);
  });

  it("accepts a missing file without an actual hash", () => {
    const {
      actualHash: _actualHash,
      actualBytes: _actualBytes,
      ...fileWithoutActualHash
    } = validInventoryFile;

    expect(
      LocalInventoryFileSchema.safeParse({
        ...fileWithoutActualHash,
        status: "missing",
      }).success,
    ).toBe(true);
  });

  it.each(coherenceMutations)(
    "requires inventory files to match provenance by %s",
    (_field, mutate) => {
      const mutatedFile = mutate(downloadedFile);
      const result = LocalFontInventoryEntrySchema.safeParse({
        ...inventoryEntry,
        files: [
          {
            ...mutatedFile,
            status: "valid",
            actualBytes: mutatedFile.bytes,
            actualHash: mutatedFile.hash,
          },
        ],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ code: "custom", path: ["files"] }),
          ]),
        );
      }
    },
  );
});
