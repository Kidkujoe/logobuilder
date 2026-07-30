import type {
  FontComparison,
  FontPairing,
  FontRecommendation,
  FontSummary,
  RecommendationScores,
} from "../schemas.js";

export interface RecommendationBrief {
  readonly traits?: readonly string[];
  readonly desiredTraits?: readonly string[];
  readonly excludedTraits?: readonly string[];
  readonly useCases?: readonly string[];
  readonly requiredScripts?: readonly string[];
  readonly requiredLanguages?: readonly string[];
}

export interface ScoredRecommendation extends FontRecommendation {
  readonly packagingWarning: string;
}

export interface NormalizedComparisonAttributes {
  readonly classification: string | null;
  readonly weightRange: [number, number] | null;
  readonly styleCount: number;
  readonly scripts: string[];
  readonly languages: string[];
}

export interface FamilyComparison extends FontComparison {
  readonly normalizedAttributes: NormalizedComparisonAttributes;
  readonly licensingDifference: string;
}

export interface SharedPairingCoverage {
  readonly scripts: string[];
  readonly languages: string[];
  readonly unresolvedFields: string[];
}

export interface RecommendedPairing extends FontPairing {
  readonly sharedCoverage: SharedPairingCoverage;
}

const SCORE_WEIGHTS = {
  traitFit: 0.35,
  useCaseFit: 0.2,
  legibility: 0.15,
  scriptCoverage: 0.15,
  licenseFit: 0.1,
  evidenceCompleteness: 0.05,
} as const;

type TraitName =
  | "editorial"
  | "elegant"
  | "expressive"
  | "friendly"
  | "geometric"
  | "humanist"
  | "modern"
  | "neutral"
  | "technical"
  | "traditional";

const TRAIT_SIGNALS: Readonly<Record<TraitName, readonly string[]>> = {
  editorial: ["serif", "editorial"],
  elegant: ["serif", "didone"],
  expressive: ["display", "decorative"],
  friendly: ["rounded", "soft"],
  geometric: ["geometric"],
  humanist: ["humanist"],
  modern: ["geometric", "grotesk", "sans"],
  neutral: ["grotesk", "neo-grotesk", "sans"],
  technical: ["mono", "monospace", "geometric"],
  traditional: ["serif", "old style", "transitional"],
};

type UseCaseName =
  | "body"
  | "display"
  | "editorial"
  | "packaging"
  | "signage"
  | "ui"
  | "wordmark";

const USE_CASES = new Set<UseCaseName>([
  "body",
  "display",
  "editorial",
  "packaging",
  "signage",
  "ui",
  "wordmark",
]);

function clampScore(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function canonicalText(value: string): string {
  return normalize(value)
    .split(/([\s-]+)/)
    .map((part) =>
      /^[\s-]+$/.test(part)
        ? part
        : `${part.charAt(0).toUpperCase()}${part.slice(1)}`,
    )
    .join("");
}

function normalizedUnique(values: readonly string[] | undefined): string[] {
  return [
    ...new Set(
      (values ?? []).map(normalize).filter((value) => value.length > 0),
    ),
  ];
}

function canonicalUnique(values: readonly string[] | undefined): string[] {
  return normalizedUnique(values).map(canonicalText).sort(compareText);
}

function familySignals(family: FontSummary): string {
  return [family.classification]
    .filter((value): value is string => value !== undefined)
    .map(normalize)
    .join(" ");
}

function hasSignal(family: FontSummary, signal: string): boolean {
  const signals = familySignals(family);
  const isSans =
    signals.includes("sans") ||
    signals.includes("grotesk") ||
    signals.includes("neo-grotesk");
  if (signal === "sans") {
    return isSans;
  }
  if (signal === "serif") {
    return signals.includes("serif") && !isSans;
  }
  return signals.includes(signal);
}

function supportsAll(
  available: readonly string[] | undefined,
  required: readonly string[] | undefined,
): boolean {
  const requiredValues = normalizedUnique(required);
  if (requiredValues.length === 0) {
    return true;
  }
  const availableValues = new Set(normalizedUnique(available));
  return requiredValues.every((value) => availableValues.has(value));
}

function knownTraits(brief: RecommendationBrief): TraitName[] {
  return normalizedUnique([...(brief.traits ?? []), ...(brief.desiredTraits ?? [])])
    .filter((trait): trait is TraitName => trait in TRAIT_SIGNALS);
}

function matchedTraits(
  family: FontSummary,
  traits: readonly TraitName[],
): TraitName[] {
  return traits.filter((trait) =>
    TRAIT_SIGNALS[trait].some((signal) => hasSignal(family, signal)),
  );
}

function traitScore(
  family: FontSummary,
  brief: RecommendationBrief,
): { score: number; excludedMatches: TraitName[]; matches: TraitName[] } {
  const desired = knownTraits(brief);
  const matches = matchedTraits(family, desired);
  const base = desired.length === 0 ? 50 : (matches.length / desired.length) * 100;
  const excluded = normalizedUnique(brief.excludedTraits).filter(
    (trait): trait is TraitName => trait in TRAIT_SIGNALS,
  );
  const excludedMatches = matchedTraits(family, excluded);

  return {
    score: clampScore(base - excludedMatches.length * 40),
    excludedMatches,
    matches,
  };
}

function useCaseScoreFor(
  family: FontSummary,
  useCase: UseCaseName,
): number {
  const isSans = hasSignal(family, "sans");
  const isSerif = hasSignal(family, "serif");
  const isDisplay =
    hasSignal(family, "display") || hasSignal(family, "decorative");
  const isMono = hasSignal(family, "mono");
  const weightCount = new Set(family.weights ?? []).size;
  const rangeBonus = Math.min(15, Math.max(0, weightCount - 1) * 5);

  switch (useCase) {
    case "body":
      return clampScore((isSans || isSerif ? 75 : 45) + rangeBonus);
    case "display":
      return clampScore((isDisplay ? 90 : isSans || isSerif ? 70 : 45) + rangeBonus);
    case "editorial":
      return clampScore((isSerif ? 90 : isSans ? 65 : 45) + rangeBonus);
    case "packaging":
      return clampScore((isDisplay || isSerif || isSans ? 75 : 45) + rangeBonus);
    case "signage":
      return clampScore((isSans ? 85 : isSerif ? 65 : 45) + rangeBonus);
    case "ui":
      return clampScore((isSans || isMono ? 85 : isSerif ? 55 : 45) + rangeBonus);
    case "wordmark":
      return clampScore((isDisplay || isSans || isSerif ? 80 : 50) + rangeBonus);
  }
}

function useCaseScore(family: FontSummary, brief: RecommendationBrief): number {
  const useCases = normalizedUnique(brief.useCases).filter(
    (value): value is UseCaseName => USE_CASES.has(value as UseCaseName),
  );
  if (useCases.length === 0) {
    return 50;
  }
  return clampScore(
    useCases.reduce(
      (total, useCase) => total + useCaseScoreFor(family, useCase),
      0,
    ) / useCases.length,
  );
}

function legibilityAndRangeScore(family: FontSummary): number {
  let base = 50;
  if (hasSignal(family, "display") || hasSignal(family, "decorative")) {
    base = 45;
  } else if (hasSignal(family, "sans")) {
    base = 85;
  } else if (hasSignal(family, "serif")) {
    base = 80;
  } else if (hasSignal(family, "mono")) {
    base = 75;
  }

  const weightCount = new Set(family.weights ?? []).size;
  const rangeBonus =
    weightCount >= 4 ? 15 : weightCount === 3 ? 10 : weightCount === 2 ? 5 : 0;
  return clampScore(base + rangeBonus);
}

function licenseScore(family: FontSummary): number {
  switch (family.license.class) {
    case "OFL":
      return 100;
    case "ITF_FFL":
      return 55;
    case "AMBIGUOUS":
      return 0;
  }
}

function evidenceScore(family: FontSummary): number {
  const evidence = [
    family.classification,
    family.foundry,
    family.weights !== undefined && family.weights.length > 0,
    family.scripts !== undefined && family.scripts.length > 0,
    family.languages !== undefined && family.languages.length > 0,
    family.license.evidenceText,
    family.license.retrievedAt,
    family.specimenUrl,
  ];
  const present = evidence.filter(
    (value) =>
      value === true ||
      (typeof value === "string" && value.trim().length > 0),
  ).length;
  return (present / evidence.length) * 100;
}

function weightedTotal(scores: Omit<RecommendationScores, "total">): number {
  return clampScore(
    scores.traitFit * SCORE_WEIGHTS.traitFit +
      scores.useCaseFit * SCORE_WEIGHTS.useCaseFit +
      scores.legibility * SCORE_WEIGHTS.legibility +
      scores.scriptCoverage * SCORE_WEIGHTS.scriptCoverage +
      scores.licenseFit * SCORE_WEIGHTS.licenseFit +
      scores.evidenceCompleteness * SCORE_WEIGHTS.evidenceCompleteness,
  );
}

function licenseMessages(family: FontSummary): {
  packagingWarning: string;
  risk?: string;
} {
  switch (family.license.class) {
    case "OFL":
      return {
        packagingWarning:
          "Redistribution is permitted only when the applicable OFL conditions and notice are retained.",
      };
    case "ITF_FFL":
      return {
        packagingWarning:
          "Do not package or redistribute the font software; deliver outlined artwork and the official source link.",
        risk:
          "ITF_FFL font software is not redistributable to collaborators or in delivery packages.",
      };
    case "AMBIGUOUS":
      return {
        packagingWarning:
          "Packaging is blocked until the ambiguous license is resolved from authoritative evidence.",
        risk:
          "License evidence is ambiguous, so packaging and redistribution must remain blocked.",
      };
  }
}

export function scoreCandidate(
  family: FontSummary,
  brief: RecommendationBrief = {},
): ScoredRecommendation | null {
  if (
    !supportsAll(family.scripts, brief.requiredScripts) ||
    !supportsAll(family.languages, brief.requiredLanguages)
  ) {
    return null;
  }

  const traits = traitScore(family, brief);
  const license = licenseMessages(family);
  const components = {
    traitFit: traits.score,
    useCaseFit: useCaseScore(family, brief),
    legibility: legibilityAndRangeScore(family),
    scriptCoverage: 100,
    licenseFit: licenseScore(family),
    evidenceCompleteness: evidenceScore(family),
  };
  const risks = [
    ...traits.excludedMatches.map(
      (trait) =>
        `Matches explicitly excluded trait "${trait}"; trait fit includes a 40-point penalty.`,
    ),
    ...(license.risk === undefined ? [] : [license.risk]),
  ];
  const rationale = [
    traits.matches.length === 0
      ? "No controlled requested trait was evidenced; a neutral trait baseline was used."
      : `Evidenced requested traits: ${traits.matches.join(", ")}.`,
    `Use-case fit and legibility/style range were derived from normalized classification and weight evidence.`,
    `Required script and language evidence is complete for this candidate.`,
  ];

  return {
    family,
    scores: { ...components, total: weightedTotal(components) },
    rationale,
    risks,
    packagingWarning: license.packagingWarning,
  };
}

function compareText(left: string, right: string): number {
  const normalizedLeft = normalize(left);
  const normalizedRight = normalize(right);
  if (normalizedLeft < normalizedRight) {
    return -1;
  }
  if (normalizedLeft > normalizedRight) {
    return 1;
  }
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

export function rankCandidates(
  candidates: readonly FontSummary[],
  brief: RecommendationBrief = {},
): ScoredRecommendation[] {
  return candidates
    .map((family, index) => ({
      recommendation: scoreCandidate(family, brief),
      index,
    }))
    .filter(
      (
        item,
      ): item is { recommendation: ScoredRecommendation; index: number } =>
        item.recommendation !== null,
    )
    .sort((left, right) => {
      const totalDifference =
        right.recommendation.scores.total -
        left.recommendation.scores.total;
      if (totalDifference !== 0) {
        return totalDifference;
      }
      const evidenceDifference =
        right.recommendation.scores.evidenceCompleteness -
        left.recommendation.scores.evidenceCompleteness;
      if (evidenceDifference !== 0) {
        return evidenceDifference;
      }
      const nameDifference = compareText(
        left.recommendation.family.name,
        right.recommendation.family.name,
      );
      return nameDifference === 0 ? left.index - right.index : nameDifference;
    })
    .map(({ recommendation }) => recommendation);
}

function category(family: FontSummary): string {
  if (hasSignal(family, "mono")) return "monospace";
  if (hasSignal(family, "sans")) return "sans";
  if (hasSignal(family, "serif")) return "serif";
  if (hasSignal(family, "display") || hasSignal(family, "decorative")) {
    return "display";
  }
  return "unresolved";
}

function averageWeight(family: FontSummary): number {
  const weights = family.weights ?? [];
  if (weights.length === 0) {
    return 400;
  }
  return weights.reduce((total, weight) => total + weight, 0) / weights.length;
}

function pairingScore(primary: FontSummary, secondary: FontSummary): number {
  const primaryCategory = category(primary);
  const secondaryCategory = category(secondary);
  const categoryContrast =
    primaryCategory === "unresolved" || secondaryCategory === "unresolved"
      ? 40
      : primaryCategory === secondaryCategory
        ? 25
        : 90;
  const weightContrast = clampScore(
    30 + Math.abs(averageWeight(primary) - averageWeight(secondary)) / 4,
  );
  return clampScore(categoryContrast * 0.7 + weightContrast * 0.3);
}

function pairingLicenseRisks(
  primary: FontSummary,
  secondary: FontSummary,
): string[] {
  return [primary, secondary].flatMap((family) => {
    const risk = licenseMessages(family).risk;
    return risk === undefined ? [] : [`${family.name}: ${risk}`];
  });
}

function pairingCoverage(
  primary: FontSummary,
  secondary: FontSummary,
): { eligible: boolean; coverage: SharedPairingCoverage } {
  const primaryScripts = normalizedUnique(primary.scripts);
  const secondaryScripts = new Set(normalizedUnique(secondary.scripts));
  const primaryLanguages = normalizedUnique(primary.languages);
  const secondaryLanguages = new Set(normalizedUnique(secondary.languages));
  const scripts = primaryScripts
    .filter((script) => secondaryScripts.has(script))
    .map(canonicalText)
    .sort(compareText);
  const languages = primaryLanguages
    .filter((language) => secondaryLanguages.has(language))
    .map(canonicalText)
    .sort(compareText);
  const unresolvedFields = [
    ...(primaryScripts.length === 0 || secondaryScripts.size === 0
      ? ["scripts"]
      : []),
    ...(primaryLanguages.length === 0 || secondaryLanguages.size === 0
      ? ["languages"]
      : []),
  ];
  const scriptsEligible =
    unresolvedFields.includes("scripts") || scripts.length > 0;
  const languagesEligible =
    unresolvedFields.includes("languages") || languages.length > 0;
  return {
    eligible: scriptsEligible && languagesEligible,
    coverage: { scripts, languages, unresolvedFields },
  };
}

function sharedCoverageRationale(coverage: SharedPairingCoverage): string {
  const evidenced = [
    ...(coverage.scripts.length === 0
      ? []
      : [`Shared scripts: ${coverage.scripts.join(", ")}.`]),
    ...(coverage.languages.length === 0
      ? []
      : [`Shared languages: ${coverage.languages.join(", ")}.`]),
  ];
  const unresolved =
    coverage.unresolvedFields.length === 0
      ? []
      : [
          `Coverage unresolved for ${coverage.unresolvedFields.join(", ")} because one or both families lack evidence.`,
        ];
  return [...evidenced, ...unresolved].join(" ");
}

export function recommendPairings(
  candidates: readonly FontSummary[],
  brief: RecommendationBrief = {},
): RecommendedPairing[] {
  const eligible = rankCandidates(candidates, brief).map(
    ({ family }) => family,
  );
  const pairings: Array<RecommendedPairing & { readonly order: number }> = [];
  let order = 0;

  for (let primaryIndex = 0; primaryIndex < eligible.length; primaryIndex += 1) {
    const primary = eligible[primaryIndex];
    if (primary === undefined) continue;
    for (
      let secondaryIndex = primaryIndex + 1;
      secondaryIndex < eligible.length;
      secondaryIndex += 1
    ) {
      const secondary = eligible[secondaryIndex];
      if (secondary === undefined || primary.id === secondary.id) continue;
      const shared = pairingCoverage(primary, secondary);
      if (!shared.eligible) continue;
      const primaryCategory = category(primary);
      const secondaryCategory = category(secondary);
      pairings.push({
        primary,
        secondary,
        score: pairingScore(primary, secondary),
        hierarchyAdvice: `Use ${primary.name} for the primary voice and ${secondary.name} at a contrasting weight for supporting hierarchy.`,
        contrastRationale: `${primaryCategory} versus ${secondaryCategory} category contrast, with weight-range separation, determines this score. ${sharedCoverageRationale(shared.coverage)}`,
        risks: pairingLicenseRisks(primary, secondary),
        sharedCoverage: shared.coverage,
        order,
      });
      order += 1;
    }
  }

  return pairings
    .sort((left, right) => {
      const scoreDifference = right.score - left.score;
      if (scoreDifference !== 0) return scoreDifference;
      const primaryDifference = compareText(left.primary.name, right.primary.name);
      if (primaryDifference !== 0) return primaryDifference;
      const secondaryDifference = compareText(
        left.secondary.name,
        right.secondary.name,
      );
      return secondaryDifference === 0
        ? left.order - right.order
        : secondaryDifference;
    })
    .map(({ order: _order, ...pairing }) => pairing);
}

function unresolvedFields(family: FontSummary): string[] {
  const fields: Array<readonly [string, unknown]> = [
    ["classification", family.classification],
    ["foundry", family.foundry],
    ["weights", family.weights],
    ["scripts", family.scripts],
    ["languages", family.languages],
    ["license.evidenceText", family.license.evidenceText],
    ["license.retrievedAt", family.license.retrievedAt],
  ];
  return fields
    .filter(([, value]) => {
      if (value === undefined) return true;
      if (Array.isArray(value)) return value.length === 0;
      return false;
    })
    .map(([field]) => field);
}

function normalizedAttributes(
  family: FontSummary,
): NormalizedComparisonAttributes {
  const weights = [...new Set(family.weights ?? [])].sort(
    (left, right) => left - right,
  );
  const firstWeight = weights[0];
  const lastWeight = weights.at(-1);
  return {
    classification:
      family.classification === undefined
        ? null
        : canonicalText(family.classification),
    weightRange:
      firstWeight === undefined || lastWeight === undefined
        ? null
        : [firstWeight, lastWeight],
    styleCount: family.styleCount,
    scripts: canonicalUnique(family.scripts),
    languages: canonicalUnique(family.languages),
  };
}

function licensingDifference(family: FontSummary): string {
  switch (family.license.class) {
    case "OFL":
      return "OFL: font software may be redistributed subject to the applicable OFL conditions.";
    case "ITF_FFL":
      return "ITF_FFL: visual use may rank strongly, but font software is not redistributable.";
    case "AMBIGUOUS":
      return "AMBIGUOUS: packaging and redistribution are blocked pending authoritative evidence.";
  }
}

export function compareFamilies(
  families: readonly FontSummary[],
  brief: RecommendationBrief = {},
): FamilyComparison[] {
  if (families.length < 2 || families.length > 5) {
    throw new RangeError("Comparison requires 2 to 5 families.");
  }
  if (new Set(families.map(({ id }) => id)).size !== families.length) {
    throw new Error("Comparison family IDs must be unique.");
  }

  return families.map((family) => {
    const recommendation = scoreCandidate(family, brief);
    const missingRequirements = recommendation === null;
    const unresolved = unresolvedFields(family);
    return {
      family,
      suitabilityScore: recommendation?.scores.total ?? 0,
      strengths:
        recommendation?.rationale ??
        ["Normalized catalogue evidence is available for comparison."],
      risks: [
        ...(recommendation?.risks ?? []),
        ...(missingRequirements
          ? ["Missing an explicitly required script or language."]
          : []),
      ],
      unresolvedFields: unresolved,
      normalizedAttributes: normalizedAttributes(family),
      licensingDifference: licensingDifference(family),
    };
  });
}
