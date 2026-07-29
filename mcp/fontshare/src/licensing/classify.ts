import type { LicenseEvidence } from "../schemas.js";

const OFL_PHRASE = /\bsil\s+open\s+font\s+license\s+1\.1\b/i;
const ITF_FFL_PHRASE = /\bitf\s+free\s+font\s+license\b/i;

const OFL_HOSTS = new Set(["openfontlicense.org", "www.openfontlicense.org"]);
const FONTSHARE_HOSTS = new Set(["fontshare.com", "www.fontshare.com"]);

function parseHttpsSource(sourceUrl: string): {
  sourceUrl: string;
  url: URL;
} {
  const normalizedSourceUrl = sourceUrl.trim();
  let url: URL;

  try {
    url = new URL(normalizedSourceUrl);
  } catch {
    throw new TypeError("License source URL must be a valid HTTPS URL");
  }

  if (url.protocol !== "https:") {
    throw new TypeError("License source URL must use HTTPS");
  }

  return { sourceUrl: normalizedSourceUrl, url };
}

function isStandardOfficialOrigin(url: URL): boolean {
  return (
    url.username === "" &&
    url.password === "" &&
    (url.port === "" || url.port === "443")
  );
}

function hasOfficialOflUrl(url: URL): boolean {
  return isStandardOfficialOrigin(url) && OFL_HOSTS.has(url.hostname);
}

function hasOfficialItfFflUrl(url: URL): boolean {
  if (!isStandardOfficialOrigin(url) || !FONTSHARE_HOSTS.has(url.hostname)) {
    return false;
  }

  return /^\/licenses\/itf-ffl\/?$/.test(url.pathname);
}

function normalizeEvidenceText(
  licenseText: string | undefined,
): string | undefined {
  const normalized = licenseText?.trim().replace(/\s+/g, " ");
  return normalized === "" ? undefined : normalized;
}

export function classifyLicense(
  licenseText: string | undefined,
  sourceUrl: string,
): LicenseEvidence {
  const source = parseHttpsSource(sourceUrl);
  const evidenceText = normalizeEvidenceText(licenseText);

  const hasOflEvidence =
    (evidenceText !== undefined && OFL_PHRASE.test(evidenceText)) ||
    hasOfficialOflUrl(source.url);
  const hasItfFflEvidence =
    (evidenceText !== undefined && ITF_FFL_PHRASE.test(evidenceText)) ||
    hasOfficialItfFflUrl(source.url);

  const evidence =
    evidenceText === undefined ? {} : { evidenceText };

  if (hasOflEvidence === hasItfFflEvidence) {
    return {
      class: "AMBIGUOUS",
      sourceUrl: source.sourceUrl,
      ambiguous: true,
      redistributable: false,
      ...evidence,
    };
  }

  if (hasOflEvidence) {
    return {
      class: "OFL",
      sourceUrl: source.sourceUrl,
      ambiguous: false,
      redistributable: true,
      ...evidence,
    };
  }

  return {
    class: "ITF_FFL",
    sourceUrl: source.sourceUrl,
    ambiguous: false,
    redistributable: false,
    ...evidence,
  };
}
