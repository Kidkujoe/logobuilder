import {
  mkdtemp,
  mkdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { listDownloadedFonts } from "../../src/downloads/inventory.js";
import { sha256 } from "../../src/downloads/font-safety.js";
import { FontshareError } from "../../src/errors.js";
import type {
  DownloadProvenance,
  DownloadedFile,
} from "../../src/schemas.js";

const temporaryDirectories: string[] = [];

async function projectDirectory(): Promise<string> {
  const parent = await mkdtemp(path.join(tmpdir(), "fontshare-inventory-"));
  temporaryDirectories.push(parent);
  const project = path.join(parent, "project");
  await mkdir(project);
  return project;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

function downloadedFile(
  relativePath: string,
  bytes: Uint8Array,
): DownloadedFile {
  return {
    relativePath,
    format: "ttf",
    bytes: bytes.byteLength,
    hash: { algorithm: "sha256", value: sha256(bytes) },
  };
}

function provenance(
  familyId: string,
  files: DownloadedFile[],
): DownloadProvenance {
  return {
    familyId,
    familyName: familyId.toUpperCase(),
    styleIds: [`${familyId}-regular`],
    sourceUrl: `https://api.fontshare.com/v2/fonts/download/${familyId}`,
    provider: "api",
    downloadedAt: "2026-07-30T09:00:00.000Z",
    license: {
      class: "OFL",
      sourceUrl: "https://openfontlicense.org/",
      ambiguous: false,
      redistributable: true,
      retrievedAt: "2026-07-30T09:00:00.000Z",
    },
    files,
  };
}

function license(familyId: string): object {
  return {
    familyId,
    class: "OFL",
    sourceUrl: "https://openfontlicense.org/",
    retrievedAt: "2026-07-30T09:00:00.000Z",
    redistributable: true,
    exclusionPolicy: "bundle-with-notices",
    notices: [{ sourceName: "OFL.txt", text: "Official OFL notice." }],
  };
}

async function writeMetadata(
  directory: string,
  metadata: DownloadProvenance,
  licenseMetadata: object = license(metadata.familyId),
): Promise<void> {
  await writeFile(
    path.join(directory, "provenance.json"),
    JSON.stringify(metadata),
  );
  await writeFile(
    path.join(directory, "license.json"),
    JSON.stringify(licenseMetadata),
  );
}

async function familyDirectory(
  projectRoot: string,
  name: string,
): Promise<string> {
  const directory = path.join(
    projectRoot,
    ".fonts",
    "fontshare",
    name,
  );
  await mkdir(directory, { recursive: true });
  return directory;
}

function expectCode(code: FontshareError["code"]) {
  return expect.objectContaining({ code });
}

describe("listDownloadedFonts", () => {
  it("reports valid, modified, and missing files in deterministic family order", async () => {
    const projectRoot = await projectDirectory();
    const validBytes = new TextEncoder().encode("valid-font");
    const expectedBytes = new TextEncoder().encode("expected-font");

    const zeta = await familyDirectory(projectRoot, "zeta");
    const zetaFile = downloadedFile("Zeta-Regular.ttf", validBytes);
    await writeFile(path.join(zeta, zetaFile.relativePath), validBytes);
    await writeMetadata(zeta, provenance("zeta", [zetaFile]));

    const alpha = await familyDirectory(projectRoot, "alpha");
    const alphaFile = downloadedFile("Alpha-Regular.ttf", expectedBytes);
    await writeFile(
      path.join(alpha, alphaFile.relativePath),
      "modified-font",
    );
    await writeMetadata(alpha, provenance("alpha", [alphaFile]));

    const middle = await familyDirectory(projectRoot, "middle");
    const middleFile = downloadedFile(
      "Middle-Regular.ttf",
      expectedBytes,
    );
    await writeMetadata(middle, provenance("middle", [middleFile]));

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory).toEqual({
      projectRoot,
      scannedAt: "2026-07-30T10:00:00.000Z",
      families: [
        expect.objectContaining({
          directory: path.join(".fonts", "fontshare", "alpha"),
          files: [
            expect.objectContaining({
              relativePath: "Alpha-Regular.ttf",
              status: "modified",
              actualHash: {
                algorithm: "sha256",
                value: sha256(
                  new TextEncoder().encode("modified-font"),
                ),
              },
            }),
          ],
        }),
        expect.objectContaining({
          directory: path.join(".fonts", "fontshare", "middle"),
          files: [
            expect.objectContaining({
              relativePath: "Middle-Regular.ttf",
              status: "missing",
            }),
          ],
        }),
        expect.objectContaining({
          directory: path.join(".fonts", "fontshare", "zeta"),
          files: [
            expect.objectContaining({
              relativePath: "Zeta-Regular.ttf",
              status: "valid",
              actualHash: zetaFile.hash,
            }),
          ],
        }),
      ],
    });
    expect(result.warnings).toEqual([]);
  });

  it("reports a matching hash as modified when the recorded byte count is wrong", async () => {
    const projectRoot = await projectDirectory();
    const directory = await familyDirectory(projectRoot, "wrong-size");
    const bytes = new TextEncoder().encode("font-bytes");
    const correct = downloadedFile("Wrong-Regular.ttf", bytes);
    const wrong = { ...correct, bytes: correct.bytes + 1 };
    await writeFile(path.join(directory, wrong.relativePath), bytes);
    await writeMetadata(directory, provenance("wrong-size", [wrong]));

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families[0]?.files).toEqual([
      expect.objectContaining({
        relativePath: "Wrong-Regular.ttf",
        bytes: wrong.bytes,
        actualBytes: bytes.byteLength,
        status: "modified",
        actualHash: correct.hash,
      }),
    ]);
  });

  it("reports malformed provenance and license metadata safely", async () => {
    const projectRoot = await projectDirectory();
    const broken = await familyDirectory(projectRoot, "broken");
    await writeFile(path.join(broken, "provenance.json"), "{");
    await writeFile(path.join(broken, "license.json"), "{}");
    const badLicense = await familyDirectory(projectRoot, "bad-license");
    const file = downloadedFile(
      "Bad-Regular.ttf",
      new TextEncoder().encode("font"),
    );
    await writeMetadata(
      badLicense,
      provenance("bad-license", [file]),
      { fabricated: "license" },
    );

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/bad-license.*malformed/i),
      expect.stringMatching(/broken.*malformed/i),
    ]);
  });

  it("excludes self-asserted license metadata from an unapproved source", async () => {
    const projectRoot = await projectDirectory();
    const directory = await familyDirectory(projectRoot, "unverified");
    const bytes = new TextEncoder().encode("font");
    const file = downloadedFile("Unverified-Regular.ttf", bytes);
    const unverifiedProvenance = provenance("unverified", [file]);
    unverifiedProvenance.license.sourceUrl =
      "https://catalog.example.test/license";
    await writeFile(path.join(directory, file.relativePath), bytes);
    await writeMetadata(directory, unverifiedProvenance, {
      ...license("unverified"),
      sourceUrl: "https://catalog.example.test/license",
    });

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/unverified.*malformed/i),
    ]);
  });

  it.each([
    ["provider", { provider: "official-site" }],
    [
      "download source",
      { sourceUrl: "https://api.fontshare.com/v2/fonts/download/other" },
    ],
    [
      "license retrieval timestamp",
      {
        license: {
          ...provenance("verified", []).license,
          retrievedAt: "2026-07-29T09:00:00.000Z",
        },
      },
    ],
  ])("marks forged or mismatched %s metadata malformed", async (_label, patch) => {
    const projectRoot = await projectDirectory();
    const directory = await familyDirectory(projectRoot, "verified");
    const bytes = new TextEncoder().encode("font");
    const file = downloadedFile("Verified-Regular.ttf", bytes);
    const forged = Object.assign(provenance("verified", [file]), patch);
    await writeFile(path.join(directory, file.relativePath), bytes);
    await writeMetadata(directory, forged);

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/verified.*malformed/i),
    ]);
  });

  it("requires the inventory family identity to remain a canonical API slug", async () => {
    const projectRoot = await projectDirectory();
    const directory = await familyDirectory(projectRoot, "uppercase");
    const bytes = new TextEncoder().encode("font");
    const file = downloadedFile("Uppercase-Regular.ttf", bytes);
    const metadata = provenance("Uppercase", [file]);
    await writeFile(path.join(directory, file.relativePath), bytes);
    await writeMetadata(directory, metadata);

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/uppercase.*malformed/i),
    ]);
  });

  it("does not follow a symlinked family directory", async () => {
    const projectRoot = await projectDirectory();
    const outside = path.join(path.dirname(projectRoot), "outside-family");
    await mkdir(outside);
    const bytes = new TextEncoder().encode("outside-font");
    const file = downloadedFile("Outside-Regular.ttf", bytes);
    await writeFile(path.join(outside, file.relativePath), bytes);
    await writeMetadata(outside, provenance("outside", [file]));
    const inventoryRoot = path.join(
      projectRoot,
      ".fonts",
      "fontshare",
    );
    await mkdir(inventoryRoot, { recursive: true });
    await symlink(outside, path.join(inventoryRoot, "linked"), "junction");

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/linked.*link/i),
    ]);
  });

  it("rejects provenance file paths that escape the family directory", async () => {
    const projectRoot = await projectDirectory();
    const escaped = await familyDirectory(projectRoot, "escaped");
    const bytes = new TextEncoder().encode("outside");
    const file = downloadedFile("../outside.ttf", bytes);
    await writeMetadata(escaped, provenance("escaped", [file]));

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/escaped.*unsafe path/i),
    ]);
  });

  it("never follows a symlinked font file", async () => {
    const projectRoot = await projectDirectory();
    const directory = await familyDirectory(projectRoot, "linked-font");
    const outside = path.join(path.dirname(projectRoot), "outside-font");
    const bytes = new TextEncoder().encode("outside-font");
    await mkdir(outside);
    await writeFile(path.join(outside, "payload.ttf"), bytes);
    const file = downloadedFile("Linked-Regular.ttf", bytes);
    await symlink(
      outside,
      path.join(directory, file.relativePath),
      "junction",
    );
    await writeMetadata(directory, provenance("linked-font", [file]));

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families[0]?.files).toEqual([
      expect.objectContaining({
        relativePath: "Linked-Regular.ttf",
        status: "missing",
      }),
    ]);
    expect(result.inventory.families[0]?.warnings).toEqual([
      expect.stringMatching(/symbolic link/i),
    ]);
  });

  it("never follows a symlink in an intermediate provenance path", async () => {
    const projectRoot = await projectDirectory();
    const directory = await familyDirectory(projectRoot, "nested-link");
    const outside = path.join(path.dirname(projectRoot), "outside-nested");
    await mkdir(outside);
    const bytes = new TextEncoder().encode("outside-font");
    await writeFile(path.join(outside, "Outside.ttf"), bytes);
    await symlink(outside, path.join(directory, "nested"), "junction");
    const file = downloadedFile(path.join("nested", "Outside.ttf"), bytes);
    await writeMetadata(directory, provenance("nested-link", [file]));

    const result = await listDownloadedFonts(
      { projectRoot },
      { clock: () => new Date("2026-07-30T10:00:00.000Z") },
    );

    expect(result.inventory.families).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(/nested-link.*unsafe path/i),
    ]);
  });

  it("requires a canonical existing project root", async () => {
    const projectRoot = await projectDirectory();
    const linkedRoot = path.join(path.dirname(projectRoot), "linked-root");
    await symlink(projectRoot, linkedRoot, "junction");

    await expect(
      listDownloadedFonts(
        { projectRoot: linkedRoot },
        { clock: () => new Date("2026-07-30T10:00:00.000Z") },
      ),
    ).rejects.toEqual(expectCode("UNSAFE_PATH"));
  });
});
