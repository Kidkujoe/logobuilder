import { describe, expect, it } from "vitest";

import {
  compareFamilies,
  rankCandidates,
  recommendPairings,
  scoreCandidate,
} from "../../src/recommendations/score.js";
import {
  CompareFontsResultSchema,
  RecommendFontsResultSchema,
  RecommendPairingsResultSchema,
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
    expect(scores.total).toBe(
      scores.traitFit * 0.35 +
        scores.useCaseFit * 0.2 +
        scores.legibility * 0.15 +
        scores.scriptCoverage * 0.15 +
        scores.licenseFit * 0.1 +
        scores.evidenceCompleteness * 0.05,
    );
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
});
