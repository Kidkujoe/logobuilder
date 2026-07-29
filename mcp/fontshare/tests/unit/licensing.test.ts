import { describe, expect, it } from "vitest";

import { classifyLicense } from "../../src/licensing/classify.js";
import { LicenseEvidenceSchema } from "../../src/schemas.js";

const neutralSource = "https://catalog.example.test/licenses";
const oflSource = "https://openfontlicense.org";
const itfFflSource = "https://www.fontshare.com/licenses/itf-ffl";

describe("classifyLicense decision table", () => {
  it.each([
    {
      name: "canonical OFL text and matching URL",
      text: "SIL Open Font License 1.1",
      url: oflSource,
      expectedClass: "OFL",
    },
    {
      name: "canonical ITF FFL text and matching URL",
      text: "ITF Free Font License",
      url: itfFflSource,
      expectedClass: "ITF_FFL",
    },
    {
      name: "absent text and official OFL URL",
      text: undefined,
      url: oflSource,
      expectedClass: "OFL",
    },
    {
      name: "blank text and official ITF FFL URL",
      text: "",
      url: itfFflSource,
      expectedClass: "ITF_FFL",
    },
    {
      name: "canonical OFL text and neutral URL",
      text: "SIL Open Font License 1.1",
      url: neutralSource,
      expectedClass: "OFL",
    },
    {
      name: "canonical ITF FFL text and neutral URL",
      text: "ITF Free Font License",
      url: neutralSource,
      expectedClass: "ITF_FFL",
    },
    {
      name: "OFL text conflicting with ITF FFL URL",
      text: "SIL Open Font License 1.1",
      url: itfFflSource,
      expectedClass: "AMBIGUOUS",
    },
    {
      name: "ITF FFL text conflicting with OFL URL",
      text: "ITF Free Font License",
      url: oflSource,
      expectedClass: "AMBIGUOUS",
    },
    {
      name: "unknown supplied text with official OFL URL",
      text: "Proprietary license; redistribution prohibited",
      url: oflSource,
      expectedClass: "AMBIGUOUS",
    },
    {
      name: "unknown supplied text with official ITF FFL URL",
      text: "Free for personal and commercial use",
      url: itfFflSource,
      expectedClass: "AMBIGUOUS",
    },
    {
      name: "absent text and neutral URL",
      text: undefined,
      url: neutralSource,
      expectedClass: "AMBIGUOUS",
    },
  ] as const)("$name", ({ text, url, expectedClass }) => {
    const result = classifyLicense(text, url);

    expect(result).toMatchObject({
      class: expectedClass,
      ambiguous: expectedClass === "AMBIGUOUS",
      redistributable: expectedClass === "OFL",
    });
    expect(LicenseEvidenceSchema.parse(result)).toEqual(result);
  });

  it("sets redistributable only for vetted, unconflicted OFL evidence", () => {
    const cases = [
      {
        result: classifyLicense("SIL Open Font License 1.1", neutralSource),
        expected: true,
      },
      {
        result: classifyLicense(undefined, oflSource),
        expected: true,
      },
      {
        result: classifyLicense("ITF Free Font License", neutralSource),
        expected: false,
      },
      {
        result: classifyLicense("Unknown", oflSource),
        expected: false,
      },
      {
        result: classifyLicense("ITF Free Font License", oflSource),
        expected: false,
      },
      {
        result: classifyLicense("SIL Open Font License 1.1", itfFflSource),
        expected: false,
      },
    ] as const;

    for (const { result, expected } of cases) {
      expect(result.redistributable).toBe(expected);
      expect(result.redistributable).toBe(result.class === "OFL");
    }
  });
});

describe("controlled license text classification", () => {
  it.each(["__proto__", "constructor", "toString"])(
    "treats inherited object key %s as unknown evidence",
    (licenseText) => {
      expect(() => classifyLicense(licenseText, neutralSource)).not.toThrow();
      expect(classifyLicense(licenseText, neutralSource)).toMatchObject({
        class: "AMBIGUOUS",
        ambiguous: true,
        redistributable: false,
      });
    },
  );

  it("conservatively handles arbitrary non-allowlisted evidence strings", () => {
    const arbitraryEvidence = [
      "hasOwnProperty",
      "valueOf",
      "__defineGetter__",
      "prototype",
      "[object Object]",
      "sil-open-font-license-1.1",
      "ITF_FREE_FONT_LICENSE",
      "SIL Open Font License 1.1\u200b",
      ...Array.from(
        { length: 8 },
        (_, index) => `arbitrary-license-token-${index.toString(16)}`,
      ),
    ];

    for (const licenseText of arbitraryEvidence) {
      expect(() => classifyLicense(licenseText, neutralSource)).not.toThrow();
      const result = classifyLicense(licenseText, neutralSource);
      expect(result.class).toBe("AMBIGUOUS");
      expect(result.redistributable).toBe(false);
    }
  });

  it.each([
    "SIL Open Font License 1.1",
    "  sil   OPEN font\nlicense 1.1  ",
    "Licensed under: SIL Open Font License 1.1",
    "licensed UNDER: itf FREE font LICENSE",
  ])("accepts a fully controlled canonical form: %s", (licenseText) => {
    expect(classifyLicense(licenseText, neutralSource).ambiguous).toBe(false);
  });

  it.each([
    "This font uses the SIL Open Font License 1.1",
    "Not licensed under the SIL Open Font License 1.1",
    "Previously licensed under the SIL Open Font License 1.1",
    "Unlike the SIL Open Font License 1.1, this license is proprietary",
    "Compare SIL Open Font License 1.1 with ITF Free Font License",
    "SIL Open Font License 1.1.1",
    "SIL Open Font License 1.1-beta",
    "©SIL Open Font License 1.1™",
    "SIL Open Font License 1.1 — redistribution prohibited",
    "Not the ITF Free Font License",
    "OFL",
    "Free license",
    "Free for personal and commercial use",
    "Proprietary; copying and redistribution are forbidden",
  ])("rejects non-canonical or misleading supplied text: %s", (licenseText) => {
    expect(classifyLicense(licenseText, neutralSource)).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      redistributable: false,
    });
  });

  it("stores normalized evidence text without inventing retrieval metadata", () => {
    expect(
      classifyLicense(
        "  Licensed   under: SIL Open\nFont License 1.1 ",
        neutralSource,
      ),
    ).toEqual({
      class: "OFL",
      sourceUrl: "https://catalog.example.test/licenses",
      ambiguous: false,
      redistributable: true,
      evidenceText: "Licensed under: SIL Open Font License 1.1",
    });
  });

  it("omits evidence text when the supplied text is empty", () => {
    expect(classifyLicense(" \n\t ", neutralSource)).toEqual({
      class: "AMBIGUOUS",
      sourceUrl: "https://catalog.example.test/licenses",
      ambiguous: true,
      redistributable: false,
    });
  });
});

describe("official license URL classification", () => {
  it.each([
    {
      input: "https://openfontlicense.org",
      canonical: "https://openfontlicense.org/",
      expectedClass: "OFL",
    },
    {
      input: "https://www.openfontlicense.org/",
      canonical: "https://www.openfontlicense.org/",
      expectedClass: "OFL",
    },
    {
      input: "https://fontshare.com/licenses/itf-ffl",
      canonical: "https://fontshare.com/licenses/itf-ffl",
      expectedClass: "ITF_FFL",
    },
    {
      input: "https://www.fontshare.com/licenses/itf-ffl/",
      canonical: "https://www.fontshare.com/licenses/itf-ffl/",
      expectedClass: "ITF_FFL",
    },
    {
      input: "  https://fontshare.com:443/licenses/itf-ffl  ",
      canonical: "https://fontshare.com/licenses/itf-ffl",
      expectedClass: "ITF_FFL",
    },
  ] as const)(
    "recognizes and canonicalizes $input",
    ({ input, canonical, expectedClass }) => {
      expect(classifyLicense(undefined, input)).toMatchObject({
        class: expectedClass,
        sourceUrl: canonical,
        ambiguous: false,
        redistributable: expectedClass === "OFL",
      });
    },
  );

  it.each([
    "https://user@fontshare.com/licenses/itf-ffl",
    "https://fontshare.com:444/licenses/itf-ffl",
    "https://fontshare.com.evil.test/licenses/itf-ffl",
    "https://cdn.fontshare.com/licenses/itf-ffl",
    "https://fontshare.com/licenses%2Fitf-ffl",
    "https://fontshare.com/licenses/%69tf-ffl",
    "https://fontshare.com/licenses/itf-ffl/extra",
    "https://fontshare.com/licenses/itf-ffl?source=footer",
    "https://fontshare.com/licenses/itf-ffl#terms",
    "https://openfontlicense.org/ofl-faq/",
    "https://openfontlicense.org/?source=footer",
    "https://user@openfontlicense.org/",
  ])("does not trust a non-exact official-looking URL: %s", (sourceUrl) => {
    expect(classifyLicense(undefined, sourceUrl)).toMatchObject({
      class: "AMBIGUOUS",
      ambiguous: true,
      redistributable: false,
    });
  });

  it.each([
    "http://www.fontshare.com/licenses/itf-ffl",
    "not a URL",
  ])("rejects an invalid evidence source: %s", (sourceUrl) => {
    expect(() => classifyLicense(undefined, sourceUrl)).toThrowError(/HTTPS/);
  });
});
