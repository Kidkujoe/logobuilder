import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import type { FontFamily } from "../../src/schemas.js";
import {
  renderSpecimen,
  type RenderFont,
} from "../../src/rendering/specimen.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

function family(redistributable = true): FontFamily {
  return {
    id: "satoshi",
    name: "Satoshi",
    styles: [{ id: "regular", name: "Regular", weight: 400 }],
    familyUrl: "https://www.fontshare.com/fonts/satoshi",
    license: {
      class: redistributable ? "OFL" : "ITF_FFL",
      sourceUrl: redistributable
        ? "https://openfontlicense.org/documents/OFL.txt"
        : "https://www.fontshare.com/licenses/itf-ffl",
      ambiguous: false,
      redistributable,
    },
    provider: "api",
    retrievedAt: "2026-07-30T10:00:00.000Z",
  };
}

function mockFont(): RenderFont {
  return {
    unitsPerEm: 1000,
    ascent: 800,
    descent: -200,
    layout(text) {
      return {
        advanceWidth: text.length * 500,
        glyphs: [...text].map(() => ({
          path: { toSVG: () => "M0 0L400 0L400 700L0 700Z" },
        })),
        positions: [...text].map(() => ({
          xAdvance: 500,
          yAdvance: 0,
          xOffset: 0,
          yOffset: 0,
        })),
      };
    },
  };
}

async function project(): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "fontshare-render-"));
  roots.push(root);
  await mkdir(path.join(root, ".fonts", "fontshare", "Satoshi"), {
    recursive: true,
  });
  // A minimal SFNT container accepted by the container validator is not
  // required here because the production semantic loader is injected.
  const font = new Uint8Array(28);
  font.set([0, 1, 0, 0]);
  new DataView(font.buffer).setUint16(4, 1);
  font.set(new TextEncoder().encode("name"), 12);
  new DataView(font.buffer).setUint32(20, 28);
  await writeFile(
    path.join(root, ".fonts", "fontshare", "Satoshi", "Regular.ttf"),
    font,
  );
  return root;
}

describe("renderSpecimen", () => {
  it("renders deterministic local SVG paths and PNG output for OFL", async () => {
    const root = await project();
    const result = await renderSpecimen(
      {
        family: family(),
        styleId: "regular",
        projectRoot: root,
        fontRelativePath: path.join(
          ".fonts",
          "fontshare",
          "Satoshi",
          "Regular.ttf",
        ),
        outputRelativePath: path.join("specimens", "confirmbee"),
        text: "Confirmbee",
        width: 1200,
        height: 400,
        foreground: "#1A1F36",
        background: "#ffffff",
        signal: new AbortController().signal,
      },
      {
        detectFormat: () => "ttf",
        loadFont: () => mockFont(),
        renderPng: async () => new Uint8Array([1, 2, 3]),
      },
    );
    expect(result.svgPath).toBeDefined();
    expect(await readFile(result.pngPath)).toEqual(Buffer.from([1, 2, 3]));
    const svg = await readFile(result.svgPath!, "utf8");
    expect(svg).toContain("<path");
    expect(svg).not.toContain("@font-face");
    expect(svg).not.toContain("data:font");
  });

  it("omits SVG for ITF FFL while retaining a local PNG", async () => {
    const root = await project();
    const result = await renderSpecimen(
      {
        family: family(false),
        styleId: "regular",
        projectRoot: root,
        fontRelativePath: path.join(
          ".fonts",
          "fontshare",
          "Satoshi",
          "Regular.ttf",
        ),
        outputRelativePath: path.join("specimens", "confirmbee"),
        text: "Confirmbee",
        width: 800,
        height: 300,
        foreground: "black",
        background: "white",
        signal: new AbortController().signal,
      },
      {
        detectFormat: () => "ttf",
        loadFont: () => mockFont(),
        renderPng: async () => new Uint8Array([4, 5]),
      },
    );
    expect(result.svgPath).toBeUndefined();
    expect(result.warnings.join(" ")).toContain("not redistributable");
    expect(await readFile(result.pngPath)).toEqual(Buffer.from([4, 5]));
  });

  it("rejects project escapes and missing styles", async () => {
    const root = await project();
    await expect(
      renderSpecimen(
        {
          family: family(),
          styleId: "missing",
          projectRoot: root,
          fontRelativePath: "../outside.ttf",
          outputRelativePath: "../outside",
          text: "Confirmbee",
          width: 800,
          height: 300,
          foreground: "black",
          background: "white",
          signal: new AbortController().signal,
        },
        { loadFont: () => mockFont() },
      ),
    ).rejects.toMatchObject({ code: "STYLE_NOT_FOUND" });
  });
});
