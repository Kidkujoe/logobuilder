import { FontshareError } from "../errors.js";

declare const allowedFontshareUrlBrand: unique symbol;

export type AllowedFontshareUrl = string & {
  readonly [allowedFontshareUrlBrand]: "AllowedFontshareUrl";
};

export type RedirectPolicy = (
  current: AllowedFontshareUrl,
  target: AllowedFontshareUrl,
) => boolean;

const DOWNLOAD_URL_PATTERN =
  /^https:\/\/api\.fontshare\.com\/v2\/fonts\/download\/(?!kit$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

function blocked(
  message: string,
  details: Readonly<Record<string, unknown>> = {},
): FontshareError {
  return new FontshareError("DOWNLOAD_BLOCKED", message, details);
}

/**
 * Returns an immutable canonical string. A network owner should retain this
 * branded value and parse it only at the fetch call boundary.
 */
export function assertAllowedFontshareUrl(
  candidate: string,
): AllowedFontshareUrl {
  if (
    typeof candidate !== "string" ||
    candidate.includes("\0") ||
    !DOWNLOAD_URL_PATTERN.test(candidate)
  ) {
    throw blocked(
      "The download URL is not an exact approved Fontshare route.",
    );
  }

  try {
    const url = new URL(candidate);
    if (
      url.href !== candidate ||
      url.protocol !== "https:" ||
      url.hostname !== "api.fontshare.com" ||
      url.port !== "" ||
      url.username !== "" ||
      url.password !== "" ||
      url.search !== "" ||
      url.hash !== ""
    ) {
      throw blocked(
        "The download URL failed the exact Fontshare allowlist.",
      );
    }
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw blocked("The download URL could not be validated.");
  }
  return candidate as AllowedFontshareUrl;
}

export function assertAllowedRedirect(
  current: string,
  location: string,
  policy?: RedirectPolicy,
): AllowedFontshareUrl {
  const currentUrl = assertAllowedFontshareUrl(current);
  let resolved: string;
  try {
    resolved = new URL(location, currentUrl).href;
  } catch {
    throw blocked("The redirect target could not be validated.");
  }
  const target = assertAllowedFontshareUrl(resolved);
  let permitted = false;
  try {
    permitted = policy?.(currentUrl, target) === true;
  } catch {
    throw blocked(
      "The redirect policy could not safely validate the target.",
    );
  }
  if (!permitted) {
    throw blocked(
      "Fontshare download redirects are not approved by policy.",
    );
  }
  return target;
}

function ignoreSettlement(operation: () => Promise<unknown>): void {
  try {
    void operation().catch(() => undefined);
  } catch {
    // Cleanup is best effort and must never mask the stable primary result.
  }
}

function cancelBody(response: Response): void {
  if (response.body !== null) {
    ignoreSettlement(() => response.body!.cancel());
  }
}

/**
 * Reads one download operation. Callers must pass the same AbortSignal used
 * for the operation's fetch so cancellation remains end-to-end.
 */
export async function readLimitedBody(
  response: Response,
  maxBytes: number,
  signal: AbortSignal,
): Promise<Uint8Array> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    throw new RangeError("Body byte limit must be a non-negative safe integer");
  }
  if (signal.aborted) {
    cancelBody(response);
    throw blocked("The download operation was aborted.", {
      maxBytes,
      receivedBytes: 0,
    });
  }

  const declared = response.headers.get("content-length");
  if (declared !== null) {
    if (!/^(?:0|[1-9][0-9]*)$/.test(declared)) {
      cancelBody(response);
      throw blocked("The download declared an invalid content length.", {
        maxBytes,
      });
    }
    const declaredBytes = Number(declared);
    if (!Number.isSafeInteger(declaredBytes) || declaredBytes > maxBytes) {
      cancelBody(response);
      throw blocked("The download exceeded its declared byte limit.", {
        maxBytes,
        receivedBytes: declaredBytes,
      });
    }
  }

  if (response.body === null) {
    if (declared !== null && declared !== "0") {
      throw blocked("The declared download body was unavailable.", {
        maxBytes,
        receivedBytes: 0,
      });
    }
    return new Uint8Array();
  }

  let reader: ReadableStreamDefaultReader<Uint8Array>;
  try {
    reader = response.body.getReader();
  } catch {
    cancelBody(response);
    throw blocked("The download body reader could not be safely acquired.", {
      maxBytes,
      receivedBytes: 0,
    });
  }

  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;
  let completed = false;
  let abortListener: (() => void) | undefined;
  const aborted = new Promise<never>((_resolve, reject) => {
    abortListener = () => {
      reject(
        blocked("The download operation was aborted.", {
          maxBytes,
          receivedBytes,
        }),
      );
    };
    signal.addEventListener("abort", abortListener, { once: true });
    if (signal.aborted) {
      abortListener();
    }
  });
  try {
    while (true) {
      const chunk = await Promise.race([reader.read(), aborted]);
      if (chunk.done) {
        completed = true;
        break;
      }
      receivedBytes += chunk.value.byteLength;
      if (receivedBytes > maxBytes) {
        throw blocked("The streamed download exceeded its byte limit.", {
          maxBytes,
          receivedBytes,
        });
      }
      chunks.push(chunk.value.slice());
    }
  } catch (error) {
    if (error instanceof FontshareError) {
      throw error;
    }
    throw blocked("The download body could not be safely read.", {
      maxBytes,
      receivedBytes,
    });
  } finally {
    if (abortListener !== undefined) {
      signal.removeEventListener("abort", abortListener);
    }
    if (!completed) {
      ignoreSettlement(() => reader.cancel());
    }
    try {
      reader.releaseLock();
    } catch {
      // Cleanup is best effort and cannot replace the stable read result.
    }
  }

  const body = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
