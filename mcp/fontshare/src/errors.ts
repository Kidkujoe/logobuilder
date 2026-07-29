export const FONTSHARE_ERROR_CODES = [
  "FAMILY_NOT_FOUND",
  "STYLE_NOT_FOUND",
  "PROVIDER_UNAVAILABLE",
  "PROVIDER_SCHEMA_CHANGED",
  "LICENSE_AMBIGUOUS",
  "DOWNLOAD_NOT_OFFICIAL",
  "DOWNLOAD_BLOCKED",
  "UNSAFE_PATH",
  "UNSUPPORTED_FONT_FORMAT",
  "HASH_MISMATCH",
  "FILE_EXISTS",
  "RENDER_REQUIRES_LOCAL_FONT",
  "INTERNAL_ERROR",
] as const;

export type FontshareErrorCode = (typeof FONTSHARE_ERROR_CODES)[number];

export const FONTSHARE_PUBLIC_MESSAGES = Object.freeze({
  FAMILY_NOT_FOUND: "The requested font family was not found.",
  STYLE_NOT_FOUND: "The requested font style was not found.",
  PROVIDER_UNAVAILABLE: "Fontshare data is temporarily unavailable.",
  PROVIDER_SCHEMA_CHANGED:
    "The Fontshare provider response could not be validated.",
  LICENSE_AMBIGUOUS: "The font license could not be verified.",
  DOWNLOAD_NOT_OFFICIAL: "No verified official download is available.",
  DOWNLOAD_BLOCKED: "The font download was blocked by a safety policy.",
  UNSAFE_PATH: "The requested path is outside the permitted project area.",
  UNSUPPORTED_FONT_FORMAT: "The font format is not supported.",
  HASH_MISMATCH: "The font file failed its integrity check.",
  FILE_EXISTS: "A different file already exists at the destination.",
  RENDER_REQUIRES_LOCAL_FONT:
    "Rendering requires a validated local font file.",
  INTERNAL_ERROR: "An unexpected Fontshare error occurred.",
} satisfies Record<FontshareErrorCode, string>);

export type PublicFontshareErrorDetails = Readonly<{
  familyId?: string;
  styleId?: string;
  provider?: "api" | "official-site";
  licenseClass?: "OFL" | "ITF_FFL" | "AMBIGUOUS";
  retryable?: boolean;
  format?: "ttf" | "otf" | "woff" | "woff2";
  expectedHash?: string;
  actualHash?: string;
  maxBytes?: number;
  receivedBytes?: number;
}>;

export type FontshareErrorDetails = PublicFontshareErrorDetails;
export type FontshareErrorContext = Readonly<Record<string, unknown>>;

const publicIdPattern = /^[a-z0-9][a-z0-9_-]{0,127}$/i;
const sha256Pattern = /^[a-f0-9]{64}$/i;

function publicErrorDetails(
  context: FontshareErrorContext,
): PublicFontshareErrorDetails {
  const details: {
    familyId?: string;
    styleId?: string;
    provider?: "api" | "official-site";
    licenseClass?: "OFL" | "ITF_FFL" | "AMBIGUOUS";
    retryable?: boolean;
    format?: "ttf" | "otf" | "woff" | "woff2";
    expectedHash?: string;
    actualHash?: string;
    maxBytes?: number;
    receivedBytes?: number;
  } = {};

  if (
    typeof context.familyId === "string" &&
    publicIdPattern.test(context.familyId)
  ) {
    details.familyId = context.familyId;
  }
  if (
    typeof context.styleId === "string" &&
    publicIdPattern.test(context.styleId)
  ) {
    details.styleId = context.styleId;
  }
  if (context.provider === "api" || context.provider === "official-site") {
    details.provider = context.provider;
  }
  if (
    context.licenseClass === "OFL" ||
    context.licenseClass === "ITF_FFL" ||
    context.licenseClass === "AMBIGUOUS"
  ) {
    details.licenseClass = context.licenseClass;
  }
  if (typeof context.retryable === "boolean") {
    details.retryable = context.retryable;
  }
  if (
    context.format === "ttf" ||
    context.format === "otf" ||
    context.format === "woff" ||
    context.format === "woff2"
  ) {
    details.format = context.format;
  }
  if (
    typeof context.expectedHash === "string" &&
    sha256Pattern.test(context.expectedHash)
  ) {
    details.expectedHash = context.expectedHash.toLowerCase();
  }
  if (
    typeof context.actualHash === "string" &&
    sha256Pattern.test(context.actualHash)
  ) {
    details.actualHash = context.actualHash.toLowerCase();
  }
  if (
    typeof context.maxBytes === "number" &&
    Number.isSafeInteger(context.maxBytes) &&
    context.maxBytes >= 0
  ) {
    details.maxBytes = context.maxBytes;
  }
  if (
    typeof context.receivedBytes === "number" &&
    Number.isSafeInteger(context.receivedBytes) &&
    context.receivedBytes >= 0
  ) {
    details.receivedBytes = context.receivedBytes;
  }

  return Object.freeze(details);
}

export class FontshareError extends Error {
  readonly code: FontshareErrorCode;
  readonly details: FontshareErrorDetails;

  constructor(
    code: FontshareErrorCode,
    message: string,
    context: FontshareErrorContext = {},
  ) {
    super(message);
    this.name = "FontshareError";
    this.code = code;
    this.details = publicErrorDetails(context);
  }

  toJSON(): {
    code: FontshareErrorCode;
    message: string;
    details: FontshareErrorDetails;
  } {
    return {
      code: this.code,
      message: FONTSHARE_PUBLIC_MESSAGES[this.code],
      details: this.details,
    };
  }
}
