import { describe, expect, it } from "vitest";

import {
  compareFamilies,
  DEFAULT_PAIRING_LIMIT,
  rankCandidates,
  recommendPairings,
  scoreCandidate,
} from "../../src/recommendations/score.js";
import {
  CompareFontsResultSchema,
  EngineCompareFontsResultSchema,
  EngineRecommendationScoresSchema,
  EngineRecommendFontsResultSchema,
  EngineRecommendPairingsResultSchema,
  LicensePreferenceSchema,
  RECOMMENDATION_SCORE_WEIGHTS,
  RecommendFontsResultSchema,
  RecommendPairingsResultSchema,
  RecommendationScoresSchema,
  roundRecommendationScoreTotal,
  type FontSummary,
} from "../../src/schemas.js";

const retrievedAt = "2026-07-29T00:00:00.000Z";

function family(
  overrides: Partial<FontSummary> & Pick<FontSummary, "id" | "name">,
): FontSummary {
  return {
    familyUrl: `https://www.fontshare.com/fonts/${overrides.id}`,
    classification: "Geometric Sans",
    foundry: "Indian Type Foundry",
    weights: [400, 700],
    scripts: ["Latin"],
    languages: ["English"],
    license: {
      class: "OFL",
      sourceUrl: "https://openfontlicense.org/",
      ambiguous: false,
      redistributable: true,
      evidenceText: "SIL Open Font License 1.1",
      retrievedAt,
    },
    provider: "official-site",
    retrievedAt,
    styleCount: 2,
    ...overrides,
  };
}

describe("scoreCandidate", () => {
  it("uses the exact documented component weights", () => {
    const recommendation = scoreCandidate(
      family({ id: "cabinet-grotesk", name: "Cabinet Grotesk" }),
      {
        traits: ["geometric"],
        useCases: ["wordmark"],
        requiredScripts: ["Latin"],
        requiredLanguages: ["English"],
      },
    );

    expect(recommendation).not.toBeNull();
    const scores = recommendation!.scores;
    expect(RECOMMENDATION_SCORE_WEIGHTS).toEqual({
      traitFit: 0.35,
      useCaseFit: 0.2,
      legibility: 0.15,
      scriptCoverage: 0.15,
      licenseFit: 0.1,
      evidenceCompleteness: 0.05,
    });
    expect(scores.total).toBe(roundRecommendationScoreTotal(scores));
  });

  it("hard-excludes a candidate missing an explicitly required script or language", () => {
    const candidate = family({
      id: "latin-only",
      name: "Latin Only",
      scripts: ["Latin"],
      languages: ["English"],
    });

    expect(
      scoreCandidate(candidate, { requiredScripts: ["Cyrillic"] }),
    ).toBeNull();
    expect(
      rankCandidates([candidate], { requiredLanguages: ["Polish"] }),
    ).toEqual([]);
  });

  it("applies an explicit, visible penalty for a controlled excluded trait", () => {
    const candidate = family({
      id: "round-family",
      name: "Round Family",
      classification: "Rounded Sans",
    });
    const baseline = scoreCandidate(candidate, { traits: ["modern"] })!;
    const excluded = scoreCandidate(candidate, {
      traits: ["modern"],
      excludedTraits: ["friendly"],
    })!;

    expect(excluded.scores.traitFit).toBeLessThan(
      baseline.scores.traitFit,
    );
    expect(excluded.risks.join(" ")).toMatch(/excluded trait.*friendly/i);
  });

  it("does not misclassify Sans Serif evidence as a serif trait", () => {
    const candidate = family({
      id: "public-sans",
      name: "Public Sans",
      classification: "Sans Serif",
    });

    expect(
      scoreCandidate(candidate, { traits: ["editorial"] })!.scores.traitFit,
    ).toBe(0);
  });

  it.each(["Serifed", "Monolithic Sansation", "Software Roundedness"])(
    "does not infer taxonomy traits from substrings in %s",
    (classification) => {
      const candidate = family({
        id: classification.toLowerCase().replace(/\s+/g, "-"),
        name: classification,
        classification,
      });

      expect(
        scoreCandidate(candidate, {
          traits: ["editorial", "friendly", "technical"],
        })!.scores.traitFit,
      ).toBe(0);
    },
  );

  it.each(["Mono", "Monospace"])(
    "recognizes exact %s taxonomy consistently for traits, UI, and legibility",
    (classification) => {
      const result = scoreCandidate(
        family({
          id: classification.toLowerCase(),
          name: classification,
          classification,
          weights: [400, 700],
        }),
        { traits: ["technical"], useCases: ["ui"] },
      )!;

      expect(result.scores.traitFit).toBe(100);
      expect(result.scores.useCaseFit).toBe(90);
      expect(result.scores.legibility).toBe(80);
    },
  );

  it("keeps a strong ITF FFL candidate eligible but warns against redistribution", () => {
    const candidate = family({
      id: "satoshi",
      name: "Satoshi",
      license: {
        class: "ITF_FFL",
        sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
        ambiguous: false,
        redistributable: false,
        evidenceText: "Indian Type Foundry Free Font License",
        retrievedAt,
      },
    });
    const result = scoreCandidate(candidate, {
      traits: ["geometric"],
      useCases: ["wordmark"],
    })!;

    expect(result.scores.licenseFit).toBeGreaterThan(0);
    expect(result.packagingWarning).toMatch(/do not package|not redistributable/i);
    expect(result.risks.join(" ")).toMatch(/redistribut/i);
  });

  it("scores ambiguous licensing lowest and blocks packaging", () => {
    const candidate = family({
      id: "unclear",
      name: "Unclear",
      license: {
        class: "AMBIGUOUS",
        sourceUrl: "https://www.fontshare.com/fonts/unclear",
        ambiguous: true,
      },
    });
    const result = scoreCandidate(candidate)!;

    expect(result.scores.licenseFit).toBe(0);
    expect(result.packagingWarning).toMatch(/blocked/i);
    expect(result.risks.join(" ")).toMatch(/ambiguous/i);
  });

  it("scores license fit against a controlled license preference without weakening warnings", () => {
    const candidate = family({
      id: "preference-itf",
      name: "Preference ITF",
      license: {
        class: "ITF_FFL",
        sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
        ambiguous: false,
        redistributable: false,
      },
    });
    const any = scoreCandidate(candidate, { licensePreference: "any" })!;
    const local = scoreCandidate(candidate, {
      licensePreference: "local-use-allowed",
    })!;
    const preferred = scoreCandidate(candidate, {
      licensePreference: "ofl-preferred",
    })!;
    const redistributable = scoreCandidate(candidate, {
      licensePreference: "redistributable",
    })!;

    expect(any.scores.licenseFit).toBe(100);
    expect(local.scores.licenseFit).toBeGreaterThan(
      preferred.scores.licenseFit,
    );
    expect(preferred.scores.licenseFit).toBeGreaterThan(
      redistributable.scores.licenseFit,
    );
    expect(redistributable.scores.licenseFit).toBe(0);
    expect(any.packagingWarning).toEqual(redistributable.packagingWarning);
    expect(any.risks).toEqual(redistributable.risks);
  });

  it("exposes a finite license preference vocabulary", () => {
    expect(
      ["any", "redistributable", "ofl-preferred", "local-use-allowed"].map(
        (value) => LicensePreferenceSchema.parse(value),
      ),
    ).toHaveLength(4);
    expect(LicensePreferenceSchema.safeParse("ignore-license").success).toBe(
      false,
    );
    expect(() =>
      scoreCandidate(family({ id: "invalid-pref", name: "Invalid Pref" }), {
        licensePreference: "ignore-license",
      } as never),
    ).toThrow(/license preference/i);
  });

  it("derives evidence completeness only from present normalized fields", () => {
    const complete = scoreCandidate(
      family({
        id: "complete",
        name: "Complete",
        specimenUrl: "https://www.fontshare.com/fonts/complete/specimen",
      }),
    )!;
    const sparse = scoreCandidate(
      family({
        id: "sparse",
        name: "Sparse",
        classification: undefined,
        foundry: undefined,
        weights: undefined,
        scripts: undefined,
        languages: undefined,
      }),
    )!;

    expect(complete.scores.evidenceCompleteness).toBe(100);
    expect(sparse.scores.evidenceCompleteness).toBeLessThan(
      complete.scores.evidenceCompleteness,
    );
    expect(sparse.scores.evidenceCompleteness).toBeGreaterThanOrEqual(0);
  });

  it("uses finite defaults and ignores unknown controlled-vocabulary words", () => {
    const candidate = family({
      id: "unknowns",
      name: "Unknowns",
      classification: undefined,
      weights: undefined,
      scripts: undefined,
      languages: undefined,
    });
    const baseline = scoreCandidate(candidate)!;
    const unknown = scoreCandidate(candidate, {
      traits: ["quantum-chic"],
      excludedTraits: ["anti-gravity"],
      useCases: ["telepathy"],
    })!;

    expect(unknown.scores).toEqual(baseline.scores);
    for (const value of Object.values(unknown.scores)) {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it.each(["constructor", "__proto__", "toString"])(
    "treats inherited-looking trait key %s as unknown",
    (hostileTrait) => {
      const candidate = family({ id: hostileTrait, name: hostileTrait });
      const baseline = scoreCandidate(candidate)!;
      const hostile = scoreCandidate(candidate, {
        traits: [hostileTrait],
        excludedTraits: [hostileTrait],
      })!;

      expect(hostile.scores).toEqual(baseline.scores);
      expect(hostile.risks.join(" ")).not.toMatch(/excluded trait/i);
    },
  );

  it("reports unmatched controlled traits instead of calling them neutral", () => {
    const result = scoreCandidate(
      family({
        id: "sentient-unmatched",
        name: "Sentient Unmatched",
        classification: "Serif",
      }),
      { traits: ["geometric"] },
    )!;

    expect(result.scores.traitFit).toBe(0);
    expect(result.rationale.join(" ")).toMatch(
      /requested traits? not evidenced: geometric/i,
    );
    expect(result.rationale.join(" ")).not.toMatch(/neutral trait/i);
  });

  it("uses an explicit neutral coverage score when no coverage is required", () => {
    const result = scoreCandidate(
      family({
        id: "no-coverage-evidence",
        name: "No Coverage Evidence",
        scripts: undefined,
        languages: undefined,
      }),
    )!;

    expect(result.scores.scriptCoverage).toBe(50);
    expect(result.rationale.join(" ")).toMatch(
      /no explicit script or language requirement.*neutral/i,
    );
    expect(result.rationale.join(" ")).not.toMatch(/coverage.*complete/i);
  });

  it("names only classification and weight evidence that actually informed style scoring", () => {
    const result = scoreCandidate(
      family({
        id: "missing-style-evidence",
        name: "Missing Style Evidence",
        classification: undefined,
        weights: undefined,
      }),
      { useCases: ["wordmark"] },
    )!;

    expect(result.rationale.join(" ")).toMatch(
      /classification and weight evidence unavailable/i,
    );
    expect(result.rationale.join(" ")).not.toMatch(
      /derived from normalized classification and weight evidence/i,
    );
  });

  it("states when explicit coverage requirements are satisfied", () => {
    const result = scoreCandidate(
      family({ id: "covered", name: "Covered" }),
      {
        requiredScripts: ["latin"],
        requiredLanguages: ["english"],
      },
    )!;

    expect(result.scores.scriptCoverage).toBe(100);
    expect(result.rationale.join(" ")).toMatch(
      /required scripts.*latin.*languages.*english.*evidenced/i,
    );
  });
});

describe("rankCandidates", () => {
  it("sorts deterministic ties by locale-independent family name order", () => {
    const candidates = [
      family({ id: "zulu", name: "Zulu" }),
      family({ id: "alpha", name: "Alpha" }),
      family({ id: "beta", name: "Beta" }),
    ];

    expect(rankCandidates(candidates).map((item) => item.family.name)).toEqual([
      "Alpha",
      "Beta",
      "Zulu",
    ]);
  });

  it("returns structurally equal results on repeated runs", () => {
    const candidates = [
      family({ id: "satoshi", name: "Satoshi" }),
      family({
        id: "sentient",
        name: "Sentient",
        classification: "Serif",
      }),
    ];
    const brief = {
      traits: ["modern"],
      useCases: ["wordmark"],
      requiredScripts: ["Latin"],
    } as const;

    expect(rankCandidates(candidates, brief)).toEqual(
      rankCandidates(candidates, brief),
    );
  });

  it("emits recommendations accepted by the strict result contract", () => {
    expect(
      RecommendFontsResultSchema.safeParse({
        recommendations: rankCandidates([
          family({ id: "contract", name: "Contract" }),
        ]),
        warnings: [],
      }).success,
    ).toBe(true);
  });
});

describe("recommendPairings", () => {
  const sans = family({
    id: "general-sans",
    name: "General Sans",
    classification: "Grotesk Sans",
    weights: [400, 500, 700],
  });
  const serif = family({
    id: "sentient",
    name: "Sentient",
    classification: "Serif",
    weights: [300, 400, 700],
  });
  const secondSans = family({
    id: "cabinet-grotesk",
    name: "Cabinet Grotesk",
    classification: "Grotesk Sans",
    weights: [400, 500, 700],
  });

  it("returns only distinct IDs and exposes hierarchy, contrast, and both licenses", () => {
    const [pair] = recommendPairings([sans, serif]);

    expect(pair).toBeDefined();
    expect(pair!.primary.id).not.toBe(pair!.secondary.id);
    expect(pair!.hierarchyAdvice.length).toBeGreaterThan(0);
    expect(pair!.contrastRationale.length).toBeGreaterThan(0);
    expect(pair!.primary.license).toEqual(sans.license);
    expect(pair!.secondary.license).toEqual(serif.license);
  });

  it("enforces required script and language coverage for both families", () => {
    const cyrillic = family({
      id: "cyrillic",
      name: "Cyrillic",
      scripts: ["Latin", "Cyrillic"],
      languages: ["English", "Ukrainian"],
    });

    expect(
      recommendPairings([sans, serif, cyrillic], {
        requiredScripts: ["Cyrillic"],
        requiredLanguages: ["Ukrainian"],
      }),
    ).toEqual([]);
  });

  it("rewards category contrast over otherwise equivalent same-category pairs", () => {
    const pairs = recommendPairings([sans, serif, secondSans]);
    const mixed = pairs.find(
      ({ primary, secondary }) =>
        new Set([primary.id, secondary.id]).has("sentient") &&
        new Set([primary.id, secondary.id]).has("general-sans"),
    );
    const same = pairs.find(
      ({ primary, secondary }) =>
        new Set([primary.id, secondary.id]).has("general-sans") &&
        new Set([primary.id, secondary.id]).has("cabinet-grotesk"),
    );

    expect(mixed!.score).toBeGreaterThan(same!.score);
  });

  it("treats normalized Sans Serif and Serif classifications as contrasting categories", () => {
    const sansSerif = family({
      id: "public-sans",
      name: "Public Sans",
      classification: "Sans Serif",
    });
    const [pair] = recommendPairings([sansSerif, serif]);

    expect(pair!.contrastRationale).toMatch(/sans versus serif/i);
  });

  it("uses the standard Monospace token in pairing category contrast", () => {
    const monospace = family({
      id: "standard-monospace",
      name: "Standard Monospace",
      classification: "Monospace",
    });
    const [pair] = recommendPairings([monospace, serif]);

    expect(pair!.contrastRationale).toMatch(
      /monospace versus serif|serif versus monospace/i,
    );
  });

  it("measures identical weight ranges without claiming weight contrast", () => {
    const primary = family({
      id: "same-range-a",
      name: "Same Range A",
      classification: "Sans",
      weights: [400, 700],
    });
    const secondary = family({
      id: "same-range-b",
      name: "Same Range B",
      classification: "Serif",
      weights: [400, 700],
    });
    const [pair] = recommendPairings([primary, secondary]);

    expect(pair!.contrastRationale).toMatch(
      /400–700.*400–700.*fully overlap.*no weight-range contrast/i,
    );
    expect(pair!.hierarchyAdvice).not.toMatch(/contrasting weight/i);
    expect(pair!.hierarchyAdvice).toMatch(/size|spacing|style/i);
  });

  it("rewards and explains genuinely separated weight ranges", () => {
    const light = family({
      id: "light-range",
      name: "Light Range",
      classification: "Sans",
      weights: [100, 200],
    });
    const heavy = family({
      id: "heavy-range",
      name: "Heavy Range",
      classification: "Serif",
      weights: [800, 900],
    });
    const same = family({
      id: "same-light-range",
      name: "Same Light Range",
      classification: "Serif",
      weights: [100, 200],
    });
    const pairs = recommendPairings([light, heavy, same]);
    const separated = pairs.find(
      ({ primary, secondary }) =>
        new Set([primary.id, secondary.id]).has("light-range") &&
        new Set([primary.id, secondary.id]).has("heavy-range"),
    )!;
    const overlapping = pairs.find(
      ({ primary, secondary }) =>
        new Set([primary.id, secondary.id]).has("light-range") &&
        new Set([primary.id, secondary.id]).has("same-light-range"),
    )!;

    expect(separated.score).toBeGreaterThan(overlapping.score);
    expect(separated.contrastRationale).toMatch(
      /100–200.*800–900.*do not overlap/i,
    );
    expect(separated.hierarchyAdvice).toMatch(/weight separation/i);
  });

  it("rejects pairs with evidenced but disjoint script or language coverage", () => {
    const disjoint = family({
      id: "disjoint",
      name: "Disjoint",
      scripts: ["Cyrillic"],
      languages: ["Ukrainian"],
    });

    expect(recommendPairings([sans, disjoint])).toEqual([]);
  });

  it("matches shared coverage case-insensitively and emits canonical coverage", () => {
    const primary = family({
      id: "case-primary",
      name: "Case Primary",
      scripts: [" latin ", "CYRILLIC"],
      languages: [" english ", "UKRAINIAN"],
    });
    const secondary = family({
      id: "case-secondary",
      name: "Case Secondary",
      scripts: ["cyrillic", "LATIN"],
      languages: ["ukrainian", "ENGLISH"],
      classification: "Serif",
    });
    const [pair] = recommendPairings([primary, secondary], {
      requiredScripts: ["latin", "CYRILLIC"],
      requiredLanguages: ["ENGLISH", "ukrainian"],
    });

    expect(pair!.sharedCoverage).toEqual({
      scripts: ["Cyrillic", "Latin"],
      languages: ["English", "Ukrainian"],
      unresolvedFields: [],
    });
    expect(pair!.contrastRationale).toMatch(
      /shared scripts: Cyrillic, Latin.*shared languages: English, Ukrainian/i,
    );
    expect(
      RecommendPairingsResultSchema.safeParse({
        pairings: [pair],
        warnings: [],
      }).success,
    ).toBe(true);
  });

  it("reports unresolved shared coverage when one side lacks evidence", () => {
    const unresolved = family({
      id: "unresolved-coverage",
      name: "Unresolved Coverage",
      scripts: undefined,
      languages: undefined,
    });
    const [pair] = recommendPairings([sans, unresolved]);

    expect(pair!.sharedCoverage.unresolvedFields).toEqual([
      "scripts",
      "languages",
    ]);
    expect(pair!.contrastRationale).toMatch(/coverage unresolved/i);
  });

  it("NFC-normalizes shared coverage and deduplicates candidate IDs", () => {
    const decomposed = family({
      id: "nfc-primary",
      name: "NFC Primary",
      scripts: ["Lati\u0301n"],
      languages: ["Espan\u0303ol"],
    });
    const duplicate = family({
      ...decomposed,
      name: "Duplicate NFC Primary",
    });
    const composed = family({
      id: "nfc-secondary",
      name: "NFC Secondary",
      classification: "Serif",
      scripts: ["Latín"],
      languages: ["Español"],
    });
    const pairings = recommendPairings([decomposed, duplicate, composed]);

    expect(pairings).toHaveLength(1);
    expect(pairings[0]!.sharedCoverage).toMatchObject({
      scripts: ["Latín"],
      languages: ["Español"],
    });
  });

  it("bounds a 100+ candidate catalogue to a deterministic requested top-k", () => {
    const candidates = Array.from({ length: 120 }, (_, index) =>
      family({
        id: `bounded-${index.toString().padStart(3, "0")}`,
        name: `Bounded ${index.toString().padStart(3, "0")}`,
        classification: index % 2 === 0 ? "Sans" : "Serif",
        weights: index % 3 === 0 ? [100, 300] : [500, 900],
      }),
    );
    const options = { limit: 7, candidatePoolLimit: 20 };

    const first = recommendPairings(candidates, {}, options);
    const second = recommendPairings(candidates, {}, options);

    expect(first).toHaveLength(7);
    expect(first).toEqual(second);
    expect(recommendPairings(candidates)).toHaveLength(DEFAULT_PAIRING_LIMIT);
    expect(() =>
      recommendPairings(candidates, {}, { limit: Number.POSITIVE_INFINITY }),
    ).toThrow(/finite.*limit/i);
  });
});

describe("compareFamilies", () => {
  const first = family({ id: "first", name: "First" });
  const second = family({
    id: "second",
    name: "Second",
    classification: "Serif",
    license: {
      class: "ITF_FFL",
      sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
      ambiguous: false,
      redistributable: false,
    },
  });

  it("rejects counts outside 2-5 and duplicate family IDs", () => {
    expect(() => compareFamilies([first])).toThrow(/2 to 5/i);
    expect(() =>
      compareFamilies([first, second, first, second, first, second]),
    ).toThrow(/2 to 5/i);
    expect(() => compareFamilies([first, first])).toThrow(/unique/i);
  });

  it("reports normalized attributes, suitability, licensing differences, and unresolved data", () => {
    const comparisons = compareFamilies([first, second]);

    expect(comparisons).toHaveLength(2);
    expect(comparisons[0]!.normalizedAttributes).toMatchObject({
      classification: "Geometric Sans",
      weightRange: [400, 700],
      styleCount: 2,
    });
    expect(comparisons[0]!.suitabilityScore).toBeGreaterThanOrEqual(0);
    expect(comparisons[1]!.licensingDifference).toMatch(/ITF_FFL|redistribut/i);
    expect(comparisons[1]!.unresolvedFields).toContain("license.evidenceText");
    expect(
      CompareFontsResultSchema.safeParse({
        comparisons,
        warnings: [],
      }).success,
    ).toBe(true);
  });

  it("canonically normalizes comparison attributes without mutating provider data", () => {
    const noisy = family({
      id: "noisy",
      name: "Noisy",
      classification: "  GEOMETRIC   sans  ",
      scripts: ["latin", " CYRILLIC ", "LATIN"],
      languages: ["zulu", " english ", "ENGLISH"],
    });
    const reordered = family({
      ...noisy,
      id: "reordered",
      name: "Reordered",
      scripts: ["LATIN", "cyrillic", "latin"],
      languages: ["ENGLISH", "ZULU", "english"],
    });
    const original = structuredClone(noisy);

    const noisyAttributes = compareFamilies([noisy, second])[0]!
      .normalizedAttributes;
    const reorderedAttributes = compareFamilies([reordered, second])[0]!
      .normalizedAttributes;

    expect(noisyAttributes).toMatchObject({
      classification: "Geometric Sans",
      scripts: ["Cyrillic", "Latin"],
      languages: ["English", "Zulu"],
    });
    expect(reorderedAttributes).toEqual(noisyAttributes);
    expect(noisy).toEqual(original);
  });

  it("NFC-normalizes comparison coverage values", () => {
    const decomposed = family({
      id: "comparison-nfc",
      name: "Comparison NFC",
      scripts: ["Lati\u0301n", "Latín"],
      languages: ["Espan\u0303ol", "Español"],
    });
    const attributes = compareFamilies([decomposed, second])[0]!
      .normalizedAttributes;

    expect(attributes.scripts).toEqual(["Latín"]);
    expect(attributes.languages).toEqual(["Español"]);
  });

  it("describes each license relative to the compared families", () => {
    const comparisons = compareFamilies([first, second]);

    expect(comparisons[0]!.licensingDifference).toMatch(
      /compared ITF_FFL.*OFL.*redistribut/i,
    );
    expect(comparisons[1]!.licensingDifference).toMatch(
      /compared OFL.*ITF_FFL.*not redistributable/i,
    );
    const sameClass = compareFamilies([
      first,
      family({ id: "third-ofl", name: "Third OFL" }),
    ]);
    expect(sameClass[0]!.licensingDifference).toMatch(
      /same OFL license class/i,
    );
  });
});

describe("strict deterministic-engine result contracts", () => {
  const ofl = family({ id: "schema-ofl", name: "Schema OFL" });
  const itf = family({
    id: "schema-itf",
    name: "Schema ITF",
    classification: "Serif",
    license: {
      class: "ITF_FFL",
      sourceUrl: "https://www.fontshare.com/licenses/itf-ffl",
      ambiguous: false,
      redistributable: false,
    },
  });

  it("keeps legacy totals unconstrained while requiring the exact rounded engine total", () => {
    const scores = scoreCandidate(ofl)!.scores;

    expect(RecommendationScoresSchema.safeParse(scores).success).toBe(true);
    expect(
      RecommendationScoresSchema.safeParse({
        ...scores,
        total: 86,
      }).success,
    ).toBe(true);
    expect(EngineRecommendationScoresSchema.safeParse(scores).success).toBe(
      true,
    );
    expect(
      EngineRecommendationScoresSchema.safeParse({
        ...scores,
        total: scores.total + 0.001,
      }).success,
    ).toBe(false);
    expect(
      EngineRecommendationScoresSchema.safeParse({
        ...scores,
        total: scores.total + 0.004,
      }).success,
    ).toBe(false);
  });

  it("requires engine recommendation packaging fields and prominent restrictive warnings", () => {
    const recommendation = scoreCandidate(itf)!;

    expect(
      EngineRecommendFontsResultSchema.safeParse({
        recommendations: [recommendation],
        warnings: [],
      }).success,
    ).toBe(true);
    const { packagingWarning: _warning, ...missingWarning } = recommendation;
    expect(
      EngineRecommendFontsResultSchema.safeParse({
        recommendations: [missingWarning],
        warnings: [],
      }).success,
    ).toBe(false);
    expect(
      EngineRecommendFontsResultSchema.safeParse({
        recommendations: [
          { ...recommendation, packagingWarning: "Fine.", risks: [] },
        ],
        warnings: [],
      }).success,
    ).toBe(false);
  });

  it("requires shared coverage, packaging warnings, and restrictive risks for engine pairings", () => {
    const [pairing] = recommendPairings([ofl, itf]);

    expect(
      EngineRecommendPairingsResultSchema.safeParse({
        pairings: [pairing],
        warnings: [],
      }).success,
    ).toBe(true);
    const {
      sharedCoverage: _coverage,
      packagingWarnings: _packaging,
      ...incomplete
    } = pairing!;
    expect(
      EngineRecommendPairingsResultSchema.safeParse({
        pairings: [incomplete],
        warnings: [],
      }).success,
    ).toBe(false);
    expect(
      EngineRecommendPairingsResultSchema.safeParse({
        pairings: [{ ...pairing!, risks: [], packagingWarnings: ["Fine."] }],
        warnings: [],
      }).success,
    ).toBe(false);
    expect(
      EngineRecommendPairingsResultSchema.safeParse({
        pairings: [
          {
            ...pairing!,
            sharedCoverage: {
              ...pairing!.sharedCoverage,
              scripts: ["latin", "Latin"],
            },
          },
        ],
        warnings: [],
      }).success,
    ).toBe(false);
  });

  it("requires normalized and licensing comparison fields for engine results", () => {
    const comparisons = compareFamilies([ofl, itf]);
    expect(
      EngineCompareFontsResultSchema.safeParse({
        comparisons,
        warnings: [],
      }).success,
    ).toBe(true);
    const {
      normalizedAttributes: _attributes,
      licensingDifference: _licensing,
      ...incomplete
    } = comparisons[0]!;
    expect(
      EngineCompareFontsResultSchema.safeParse({
        comparisons: [incomplete, comparisons[1]],
        warnings: [],
      }).success,
    ).toBe(false);
    expect(
      EngineCompareFontsResultSchema.safeParse({
        comparisons: [
          {
            ...comparisons[0]!,
            normalizedAttributes: {
              ...comparisons[0]!.normalizedAttributes,
              scripts: ["latin", "Latin"],
            },
          },
          comparisons[1],
        ],
        warnings: [],
      }).success,
    ).toBe(false);
  });
});
