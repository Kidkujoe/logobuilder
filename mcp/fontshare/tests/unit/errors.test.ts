import { describe, expect, it } from "vitest";

import { FontshareError } from "../../src/errors.js";

describe("FontshareError public serialization", () => {
  it("serializes only allowlisted, validated public details", () => {
    const error = new FontshareError(
      "DOWNLOAD_BLOCKED",
      "Blocked C:\\Users\\Admin\\secret.ttf with fontshare-secret-token",
      {
        familyId: "satoshi",
        styleId: "satoshi-regular",
        provider: "official-site",
        licenseClass: "ITF_FFL",
        retryable: false,
        path: "C:\\Users\\Admin\\secret.ttf",
        token: "fontshare-secret-token",
        raw: { response: "private provider payload" },
      },
    );

    expect(error.details).toEqual({
      familyId: "satoshi",
      styleId: "satoshi-regular",
      provider: "official-site",
      licenseClass: "ITF_FFL",
      retryable: false,
    });

    expect(error.message).toContain("secret.ttf");

    const publicError = error.toJSON();
    expect(publicError.message).toBe(
      "The font download was blocked by a safety policy.",
    );

    const serialized = JSON.stringify(publicError);
    expect(serialized).not.toContain("secret.ttf");
    expect(serialized).not.toContain("fontshare-secret-token");
    expect(serialized).not.toContain("private provider payload");
  });
});
