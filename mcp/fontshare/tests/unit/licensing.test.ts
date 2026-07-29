import { describe, expect, it } from "vitest";

import { classifyLicense } from "../../src/licensing/classify.js";
import { LicenseEvidenceSchema } from "../../src/schemas.js";

describe("classifyLicense", () => {
  it("classifies the authoritative SIL OFL name as redistributable", () => {
    const result = classifyLicense(
      "SIL Open Font License 1.1",
      "https://openfontlicense.org",
    );

    expect(result).toMatchObject({
      class: "OFL",
      ambiguous: false,
      redistributable: true,
    });
    expect(LicenseEvidenceSchema.parse(result)).toEqual(result);
  });

  it("classifies the authoritative ITF FFL name as non-redistributable", () => {
    const result = classifyLicense(
      "ITF Free Font License",
      "https://www.fontshare.com/licenses/itf-ffl",
    );

    expect(result).toMatchObject({
      class: "ITF_FFL",
      ambiguous: false,
      redistributable: false,
    });
    expect(LicenseEvidenceSchema.parse(result)).toEqual(result);
  });

  it.each(["Free license", "Free for personal and commercial use"])(
    "does not infer a license from generic wording: %s",
    (licenseText) => {
      const result = classifyLicense(
        licenseText,
        "https://www.fontshare.com",
      );

      expect(result).toMatchObject({
        class: "AMBIGUOUS",
        ambiguous: true,
        redistributable: false,
      });
      expect(LicenseEvidenceSchema.parse(result)).toEqual(result);
    },
  );

  it("normalizes case and whitespace when matching authoritative text", () => {
    expect(
      classifyLicense(
        " \tSiL   OPEN font\nlicense 1.1  ",
        "https://openfontlicense.org/",
      ),
    ).toMatchObject({
      class: "OFL",
      ambiguous: false,
      redistributable: true,
      evidenceText: "SiL OPEN font license 1.1",
    });
  });

  it("returns ambiguity when strong text evidence names both licenses", () => {
    expect(
      classifyLicense(
        "Available under the SIL Open Font License 1.1 or the ITF Free Font License",
        "https://www.fontshare.com/fonts/example",
      ),
    ).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      redistributable: false,
    });
  });

  it("does not treat the OFL acronym as authoritative evidence", () => {
    expect(
      classifyLicense(
        "OFL",
        "https://catalog.example.test/licenses/ofl",
      ),
    ).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      redistributable: false,
    });
  });

  it("does not trust hostname suffix tricks", () => {
    expect(
      classifyLicense(
        undefined,
        "https://fontshare.com.evil.test/licenses/itf-ffl",
      ),
    ).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      redistributable: false,
    });
  });

  it("rejects non-HTTPS source URLs instead of returning invalid evidence", () => {
    expect(() =>
      classifyLicense(
        undefined,
        "http://www.fontshare.com/licenses/itf-ffl",
      ),
    ).toThrowError(/HTTPS/);
  });

  it.each([
    "https://fontshare.com/licenses/itf-ffl",
    "https://www.fontshare.com/licenses/itf-ffl/",
    "https://www.fontshare.com/licenses/itf-ffl?source=footer",
  ])("recognizes the official Fontshare ITF FFL URL %s", (sourceUrl) => {
    expect(classifyLicense(undefined, sourceUrl)).toMatchObject({
      class: "ITF_FFL",
      ambiguous: false,
      redistributable: false,
    });
  });

  it("recognizes the official OFL domain without license text", () => {
    expect(
      classifyLicense("", "https://openfontlicense.org/ofl-faq/"),
    ).toMatchObject({
      class: "OFL",
      ambiguous: false,
      redistributable: true,
    });
  });

  it("keeps empty evidence text out of the schema-compatible result", () => {
    const result = classifyLicense("", "https://www.fontshare.com");

    expect(result).toEqual({
      class: "AMBIGUOUS",
      sourceUrl: "https://www.fontshare.com",
      ambiguous: true,
      redistributable: false,
    });
    expect(LicenseEvidenceSchema.parse(result)).toEqual(result);
  });

  it("returns ambiguity when authoritative text and URL evidence conflict", () => {
    expect(
      classifyLicense(
        "SIL Open Font License 1.1",
        "https://www.fontshare.com/licenses/itf-ffl",
      ),
    ).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      redistributable: false,
    });
  });
});
