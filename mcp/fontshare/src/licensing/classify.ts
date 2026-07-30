import { FontshareError } from "../errors.js";
import {
  LicenseEvidenceSchema,
  type LicenseEvidence,
} from "../schemas.js";

type EvidenceSignal = "OFL" | "ITF_FFL" | "UNKNOWN" | "ABSENT";
type LicenseDecision = LicenseEvidence["class"];

const TEXT_SIGNALS: ReadonlyMap<string, EvidenceSignal> = new Map([
  ["sil open font license 1.1", "OFL"],
  ["itf free font license", "ITF_FFL"],
  ["licensed under: sil open font license 1.1", "OFL"],
  ["licensed under: itf free font license", "ITF_FFL"],
]);

const OFL_URLS = new Set([
  "https://openfontlicense.org/",
  "https://www.openfontlicense.org/",
]);

const ITF_FFL_URLS = new Set([
  "https://fontshare.com/licenses/itf-ffl",
  "https://fontshare.com/licenses/itf-ffl/",
  "https://www.fontshare.com/licenses/itf-ffl",
  "https://www.fontshare.com/licenses/itf-ffl/",
]);

const APPROVED_LICENSE_URLS = new Map<string, Exclude<LicenseDecision, "AMBIGUOUS">>([
  ...[...OFL_URLS].map((url) => [url, "OFL"] as const),
  ...[...ITF_FFL_URLS].map((url) => [url, "ITF_FFL"] as const),
]);

const AMBIGUOUS: LicenseDecision = "AMBIGUOUS";

const DECISION_TABLE = {
  ABSENT: {
    ABSENT: AMBIGUOUS,
    UNKNOWN: AMBIGUOUS,
    OFL: "OFL",
    ITF_FFL: "ITF_FFL",
  },
  UNKNOWN: {
    ABSENT: AMBIGUOUS,
    UNKNOWN: AMBIGUOUS,
    OFL: AMBIGUOUS,
    ITF_FFL: AMBIGUOUS,
  },
  OFL: {
    ABSENT: "OFL",
    UNKNOWN: "OFL",
    OFL: "OFL",
    ITF_FFL: AMBIGUOUS,
  },
  ITF_FFL: {
    ABSENT: "ITF_FFL",
    UNKNOWN: "ITF_FFL",
    OFL: AMBIGUOUS,
    ITF_FFL: "ITF_FFL",
  },
} as const satisfies Record<
  EvidenceSignal,
  Record<EvidenceSignal, LicenseDecision>
>;

function parseHttpsSource(sourceUrl: string): URL {
  let url: URL;

  try {
    url = new URL(sourceUrl.trim());
  } catch {
    throw new TypeError("License source URL must be a valid HTTPS URL");
  }

  if (url.protocol !== "https:") {
    throw new TypeError("License source URL must use HTTPS");
  }

  return url;
}

function normalizeEvidenceText(
  licenseText: string | undefined,
): string | undefined {
  const normalized = licenseText?.trim().replace(/\s+/g, " ");
  return normalized === "" ? undefined : normalized;
}

function classifyText(evidenceText: string | undefined): EvidenceSignal {
  if (evidenceText === undefined) {
    return "ABSENT";
  }

  return TEXT_SIGNALS.get(evidenceText.toLowerCase()) ?? "UNKNOWN";
}

function classifyUrl(url: URL): EvidenceSignal {
  if (OFL_URLS.has(url.href)) {
    return "OFL";
  }

  if (ITF_FFL_URLS.has(url.href)) {
    return "ITF_FFL";
  }

  return "UNKNOWN";
}

export function classifyLicense(
  licenseText: string | undefined,
  sourceUrl: string,
): LicenseEvidence {
  const url = parseHttpsSource(sourceUrl);
  const evidenceText = normalizeEvidenceText(licenseText);
  const textSignal = classifyText(evidenceText);
  const urlSignal = classifyUrl(url);
  const decision = DECISION_TABLE[textSignal][urlSignal];

  return {
    class: decision,
    sourceUrl: url.href,
    ambiguous: decision === "AMBIGUOUS",
    redistributable: decision === "OFL",
    ...(evidenceText === undefined ? {} : { evidenceText }),
  };
}

/**
 * Treats caller-supplied license fields only as assertions and independently
 * derives the effective class from canonical, approved evidence.
 */
export function verifyLicenseEvidence(input: unknown): LicenseEvidence {
  const parsed = LicenseEvidenceSchema.safeParse(input);
  if (!parsed.success) {
    throw new FontshareError(
      "LICENSE_AMBIGUOUS",
      "License evidence was malformed or internally inconsistent.",
    );
  }

  let derived: LicenseEvidence;
  try {
    derived = classifyLicense(
      parsed.data.evidenceText,
      parsed.data.sourceUrl,
    );
  } catch {
    throw new FontshareError(
      "LICENSE_AMBIGUOUS",
      "License evidence did not use an approved canonical source.",
    );
  }

  const approvedClass = APPROVED_LICENSE_URLS.get(derived.sourceUrl);
  if (
    approvedClass === undefined ||
    parsed.data.sourceUrl !== derived.sourceUrl ||
    derived.class === "AMBIGUOUS" ||
    derived.class !== approvedClass ||
    parsed.data.class !== derived.class ||
    parsed.data.ambiguous ||
    parsed.data.retrievedAt === undefined ||
    (parsed.data.redistributable !== undefined &&
      parsed.data.redistributable !== derived.redistributable)
  ) {
    throw new FontshareError(
      "LICENSE_AMBIGUOUS",
      "License assertions conflicted with verified official evidence.",
      { licenseClass: parsed.data.class },
    );
  }

  return LicenseEvidenceSchema.parse({
    ...derived,
    ...(parsed.data.retrievedAt === undefined
      ? {}
      : { retrievedAt: parsed.data.retrievedAt }),
  });
}
