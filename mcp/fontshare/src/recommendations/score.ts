import {
  RECOMMENDATION_SCORE_WEIGHTS,
  type LicensePreference,
  type FontComparison,
  type FontPairing,
  type FontRecommendation,
  type FontSummary,
  type RecommendationScores,
} from "../schemas.js";

export interface RecommendationBrief {
  readonly traits?: readonly string[];
  readonly desiredTraits?: readonly string[];
  readonly excludedTraits?: readonly string[];
  readonly useCases?: readonly string[];
  readonly requiredScripts?: readonly string[];
  readonly requiredLanguages?: readonly string[];
  readonly licensePreference?: LicensePreference;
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
  readonly packagingWarnings: string[];
}

export interface PairingOptions {
  readonly limit?: number;
  readonly candidatePoolLimit?: number;
}

export const DEFAULT_PAIRING_LIMIT = 10;
export const MAX_PAIRING_LIMIT = 50;
export const DEFAULT_PAIRING_CANDIDATE_POOL_LIMIT = 50;
export const MAX_PAIRING_CANDIDATE_POOL_LIMIT = 100;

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

const TRAIT_SIGNALS = new Map<TraitName, readonly string[]>([
  ["editorial", ["serif", "editorial"]],
  ["elegant", ["serif", "didone"]],
  ["expressive", ["display", "decorative"]],
  ["friendly", ["rounded", "soft"]],
  ["geometric", ["geometric"]],
  ["humanist", ["humanist"]],
  ["modern", ["geometric", "grotesk", "sans"]],
  ["neutral", ["grotesk", "neo-grotesk", "sans"]],
  ["technical", ["mono", "monospace", "geometric"]],
  ["traditional", ["serif", "old style", "transitional"]],
]);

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

const LICENSE_PREFERENCES = new Set<LicensePreference>([
  "any",
  "redistributable",
  "ofl-preferred",
  "local-use-allowed",
]);

function clampScore(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

function normalize(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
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

function taxonomyTokens(family: FontSummary): string[] {
  return familySignals(family).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function containsTokenSequence(
  available: readonly string[],
  requested: readonly string[],
): boolean {
  if (requested.length === 0 || requested.length > available.length) {
    return false;
  }
  return available.some((_, start) =>
    requested.every((token, offset) => available[start + offset] === token),
  );
}

function hasSignal(family: FontSummary, signal: string): boolean {
  const tokens = taxonomyTokens(family);
  const isSans =
    tokens.includes("sans") ||
    tokens.includes("grotesk") ||
    containsTokenSequence(tokens, ["neo", "grotesk"]);
  if (signal === "sans") {
    return isSans;
  }
  if (signal === "serif") {
    return tokens.includes("serif") && !isSans;
  }
  const requestedTokens = normalize(signal).match(/[\p{L}\p{N}]+/gu) ?? [];
  return containsTokenSequence(tokens, requestedTokens);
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
    .filter((trait): trait is TraitName =>
      TRAIT_SIGNALS.has(trait as TraitName),
    );
}

function matchedTraits(
  family: FontSummary,
  traits: readonly TraitName[],
): TraitName[] {
  return traits.filter((trait) =>
    (TRAIT_SIGNALS.get(trait) ?? []).some((signal) =>
      hasSignal(family, signal),
    ),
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
    (trait): trait is TraitName => TRAIT_SIGNALS.has(trait as TraitName),
  );
  const excludedMatches = matchedTraits(family, excluded);

  return {
    score: clampScore(base - excludedMatches.length * 40),
    excludedMatches,
    matches,
  };
}

function styleEvidenceRationale(family: FontSummary): string {
  const hasClassification =
    family.classification !== undefined &&
    family.classification.trim().length > 0;
  const hasWeights = family.weights !== undefined && family.weights.length > 0;
  if (hasClassification && hasWeights) {
    return "Use-case fit and legibility/style range use normalized classification and weight evidence.";
  }
  if (hasClassification) {
    return "Use-case fit and legibility use normalized classification evidence; weight-range evidence is unavailable.";
  }
  if (hasWeights) {
    return "Style-range scoring uses normalized weight evidence; classification evidence is unavailable.";
  }
  return "Classification and weight evidence unavailable; use-case and legibility/style scoring use controlled neutral fallbacks.";
}

function coverageRationale(brief: RecommendationBrief): string {
  const scripts = canonicalUnique(brief.requiredScripts);
  const languages = canonicalUnique(brief.requiredLanguages);
  if (scripts.length === 0 && languages.length === 0) {
    return "No explicit script or language requirement was supplied; coverage uses a neutral score.";
  }
  return `Required scripts (${scripts.join(", ") || "none"}) and languages (${languages.join(", ") || "none"}) are evidenced.`;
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

function licenseScore(
  family: FontSummary,
  preference: LicensePreference = "ofl-preferred",
): number {
  if (family.license.class === "AMBIGUOUS") {
    return 0;
  }
  if (family.license.class === "OFL") {
    return 100;
  }
  switch (preference) {
    case "any":
      return 100;
    case "local-use-allowed":
      return 85;
    case "ofl-preferred":
      return 55;
    case "redistributable":
      return 0;
  }
}

function resolvedLicensePreference(
  preference: LicensePreference | undefined,
): LicensePreference {
  if (preference === undefined) {
    return "ofl-preferred";
  }
  if (!LICENSE_PREFERENCES.has(preference)) {
    throw new RangeError("Unknown controlled license preference.");
  }
  return preference;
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
    scores.traitFit * RECOMMENDATION_SCORE_WEIGHTS.traitFit +
      scores.useCaseFit * RECOMMENDATION_SCORE_WEIGHTS.useCaseFit +
      scores.legibility * RECOMMENDATION_SCORE_WEIGHTS.legibility +
      scores.scriptCoverage *
        RECOMMENDATION_SCORE_WEIGHTS.scriptCoverage +
      scores.licenseFit * RECOMMENDATION_SCORE_WEIGHTS.licenseFit +
      scores.evidenceCompleteness *
        RECOMMENDATION_SCORE_WEIGHTS.evidenceCompleteness,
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
  const licensePreference = resolvedLicensePreference(
    brief.licensePreference,
  );
  if (
    !supportsAll(family.scripts, brief.requiredScripts) ||
    !supportsAll(family.languages, brief.requiredLanguages)
  ) {
    return null;
  }

  const traits = traitScore(family, brief);
  const requestedTraits = knownTraits(brief);
  const unmatchedTraits = requestedTraits.filter(
    (trait) => !traits.matches.includes(trait),
  );
  const license = licenseMessages(family);
  const hasCoverageRequirement =
    normalizedUnique(brief.requiredScripts).length > 0 ||
    normalizedUnique(brief.requiredLanguages).length > 0;
  const components = {
    traitFit: traits.score,
    useCaseFit: useCaseScore(family, brief),
    legibility: legibilityAndRangeScore(family),
    scriptCoverage: hasCoverageRequirement ? 100 : 50,
    licenseFit: licenseScore(
      family,
      licensePreference,
    ),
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
    requestedTraits.length === 0
      ? "No controlled trait requirement was supplied; trait fit uses a neutral baseline."
      : traits.matches.length === 0
        ? `Requested traits not evidenced: ${unmatchedTraits.join(", ")}.`
        : `Evidenced requested traits: ${traits.matches.join(", ")}.${
            unmatchedTraits.length === 0
              ? ""
              : ` Requested traits not evidenced: ${unmatchedTraits.join(", ")}.`
          }`,
    styleEvidenceRationale(family),
    coverageRationale(brief),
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
  resolvedLicensePreference(brief.licensePreference);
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

interface WeightContrastAssessment {
  readonly score: number;
  readonly rationale: string;
  readonly hierarchyAdvice: string;
}

function familyWeightRange(
  family: FontSummary,
): readonly [number, number] | null {
  const weights = [...new Set(family.weights ?? [])].sort(
    (left, right) => left - right,
  );
  const minimum = weights[0];
  const maximum = weights.at(-1);
  return minimum === undefined || maximum === undefined
    ? null
    : [minimum, maximum];
}

function weightContrast(
  primary: FontSummary,
  secondary: FontSummary,
): WeightContrastAssessment {
  const primaryRange = familyWeightRange(primary);
  const secondaryRange = familyWeightRange(secondary);
  if (primaryRange === null || secondaryRange === null) {
    return {
      score: 25,
      rationale:
        "Weight-range contrast is unresolved because one or both families lack weight evidence.",
      hierarchyAdvice:
        "Establish hierarchy with size, spacing, or style until both weight ranges are evidenced.",
    };
  }
  const [primaryMinimum, primaryMaximum] = primaryRange;
  const [secondaryMinimum, secondaryMaximum] = secondaryRange;
  const primaryLabel = `${primaryMinimum}–${primaryMaximum}`;
  const secondaryLabel = `${secondaryMinimum}–${secondaryMaximum}`;
  const overlapStart = Math.max(primaryMinimum, secondaryMinimum);
  const overlapEnd = Math.min(primaryMaximum, secondaryMaximum);
  if (overlapStart > overlapEnd) {
    const gap = overlapStart - overlapEnd;
    return {
      score: clampScore(70 + gap / 10),
      rationale: `Weight ranges ${primaryLabel} and ${secondaryLabel} do not overlap (${gap}-unit gap).`,
      hierarchyAdvice:
        "Use the measured weight separation to reinforce primary and secondary hierarchy.",
    };
  }
  const primarySpan = primaryMaximum - primaryMinimum;
  const secondarySpan = secondaryMaximum - secondaryMinimum;
  const overlapSpan = overlapEnd - overlapStart;
  const smallerSpan = Math.min(primarySpan, secondarySpan);
  const overlapRatio =
    smallerSpan === 0 ? 1 : clampScore((overlapSpan / smallerSpan) * 100) / 100;
  const unionSpan =
    Math.max(primaryMaximum, secondaryMaximum) -
    Math.min(primaryMinimum, secondaryMinimum);
  const centerDistance =
    Math.abs(
      (primaryMinimum + primaryMaximum) / 2 -
        (secondaryMinimum + secondaryMaximum) / 2,
    );
  const score =
    unionSpan === 0
      ? 0
      : clampScore((1 - overlapRatio) * 60 + (centerDistance / unionSpan) * 40);
  const fullyOverlap =
    primaryMinimum === secondaryMinimum &&
    primaryMaximum === secondaryMaximum;
  return {
    score,
    rationale: fullyOverlap
      ? `Weight ranges ${primaryLabel} and ${secondaryLabel} fully overlap; there is no weight-range contrast.`
      : `Weight ranges ${primaryLabel} and ${secondaryLabel} overlap from ${overlapStart}–${overlapEnd}; measured weight contrast is ${Math.round(score)} of 100.`,
    hierarchyAdvice:
      score >= 50
        ? "Use the measured weight separation to reinforce primary and secondary hierarchy."
        : "Weight ranges overlap; establish hierarchy with size, spacing, or style rather than weight alone.",
  };
}

function pairingScore(
  primary: FontSummary,
  secondary: FontSummary,
  weightAssessment: WeightContrastAssessment,
): number {
  const primaryCategory = category(primary);
  const secondaryCategory = category(secondary);
  const categoryContrast =
    primaryCategory === "unresolved" || secondaryCategory === "unresolved"
      ? 40
      : primaryCategory === secondaryCategory
        ? 25
        : 90;
  return clampScore(categoryContrast * 0.7 + weightAssessment.score * 0.3);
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

function pairingPackagingWarnings(
  primary: FontSummary,
  secondary: FontSummary,
): string[] {
  return [primary, secondary].map(
    (family) =>
      `${family.name}: ${licenseMessages(family).packagingWarning}`,
  );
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

function boundedPositiveInteger(
  value: number | undefined,
  fallback: number,
  maximum: number,
  label: string,
): number {
  const resolved = value ?? fallback;
  if (
    !Number.isFinite(resolved) ||
    !Number.isInteger(resolved) ||
    resolved < 1 ||
    resolved > maximum
  ) {
    throw new RangeError(
      `A finite positive integer ${label} no greater than ${maximum} is required.`,
    );
  }
  return resolved;
}

function deduplicateCandidateIds(
  candidates: readonly FontSummary[],
): FontSummary[] {
  const seenIds = new Set<string>();
  return candidates.filter((candidate) => {
    const normalizedId = normalize(candidate.id);
    if (seenIds.has(normalizedId)) {
      return false;
    }
    seenIds.add(normalizedId);
    return true;
  });
}

type OrderedPairing = RecommendedPairing & { readonly order: number };

function compareOrderedPairings(
  left: OrderedPairing,
  right: OrderedPairing,
): number {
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
}

export function recommendPairings(
  candidates: readonly FontSummary[],
  brief: RecommendationBrief = {},
  options: PairingOptions = {},
): RecommendedPairing[] {
  const limit = boundedPositiveInteger(
    options.limit,
    DEFAULT_PAIRING_LIMIT,
    MAX_PAIRING_LIMIT,
    "pairing limit",
  );
  const candidatePoolLimit = boundedPositiveInteger(
    options.candidatePoolLimit,
    DEFAULT_PAIRING_CANDIDATE_POOL_LIMIT,
    MAX_PAIRING_CANDIDATE_POOL_LIMIT,
    "candidate pool limit",
  );
  const eligible = rankCandidates(
    deduplicateCandidateIds(candidates),
    brief,
  )
    .slice(0, candidatePoolLimit)
    .map(({ family }) => family);
  const pairings: OrderedPairing[] = [];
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
      const weightAssessment = weightContrast(primary, secondary);
      pairings.push({
        primary,
        secondary,
        score: pairingScore(primary, secondary, weightAssessment),
        hierarchyAdvice: `${primary.name} remains the primary voice and ${secondary.name} the supporting voice. ${weightAssessment.hierarchyAdvice}`,
        contrastRationale: `${primaryCategory} versus ${secondaryCategory} category contrast. ${weightAssessment.rationale} ${sharedCoverageRationale(shared.coverage)}`,
        risks: pairingLicenseRisks(primary, secondary),
        sharedCoverage: shared.coverage,
        packagingWarnings: pairingPackagingWarnings(primary, secondary),
        order,
      });
      order += 1;
      pairings.sort(compareOrderedPairings);
      if (pairings.length > limit) {
        pairings.pop();
      }
    }
  }

  return pairings
    .sort(compareOrderedPairings)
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

function licensingDifference(
  family: FontSummary,
  comparedFamilies: readonly FontSummary[],
): string {
  const otherClasses = [
    ...new Set(
      comparedFamilies
        .filter((compared) => compared.id !== family.id)
        .map((compared) => compared.license.class),
    ),
  ].sort(compareText);
  if (
    otherClasses.length === 1 &&
    otherClasses[0] === family.license.class
  ) {
    return `Same ${family.license.class} license class as every compared family.`;
  }
  const comparedLabel =
    otherClasses.length === 0 ? "no other license classes" : otherClasses.join(", ");
  switch (family.license.class) {
    case "OFL":
      return `Compared ${comparedLabel} families, OFL permits redistribution subject to its conditions.`;
    case "ITF_FFL":
      return `Compared ${comparedLabel} families, ITF_FFL font software is not redistributable.`;
    case "AMBIGUOUS":
      return `Compared ${comparedLabel} families, AMBIGUOUS evidence blocks packaging and redistribution.`;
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
      licensingDifference: licensingDifference(family, families),
    };
  });
}
