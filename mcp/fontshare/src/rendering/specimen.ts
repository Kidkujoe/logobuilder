import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { create as createFont } from "fontkit";
import sharp from "sharp";

import { FontshareError } from "../errors.js";
import {
  RenderSpecimenResultSchema,
  type FontFamily,
  type RenderSpecimenResult,
} from "../schemas.js";
import {
  atomicPlaceNoReplace,
  type AtomicPlacementResult,
} from "../downloads/overwrite-safety.js";
import {
  assertCanonicalExistingRoot,
  resolveInsideProject,
  validateRelativeProjectPath,
  pathImplementationForRoot,
} from "../downloads/path-safety.js";
import { detectFontFormat } from "../downloads/font-safety.js";

const DEFAULT_DEADLINE_MS = 15_000;
const MAX_TEXT_LENGTH = 256;
const MAX_DIMENSION = 4096;
const COLOR_PATTERN =
  /^(?:#[0-9a-f]{3,8}|(?:rgb|rgba|hsl|hsla)\([^)]{1,80}\)|[a-z]{1,24})$/i;

type PositionedGlyph = Readonly<{
  path: Readonly<{ toSVG(): string }>;
}>;

type GlyphPosition = Readonly<{
  xAdvance: number;
  yAdvance: number;
  xOffset: number;
  yOffset: number;
}>;

export type RenderFont = Readonly<{
  unitsPerEm: number;
  ascent: number;
  descent: number;
  layout(text: string): Readonly<{
    glyphs: readonly PositionedGlyph[];
    positions: readonly GlyphPosition[];
    advanceWidth: number;
  }>;
}>;

export type RenderSpecimenRequest = Readonly<{
  family: FontFamily;
  styleId: string;
  projectRoot: string;
  fontRelativePath: string;
  outputRelativePath: string;
  text: string;
  width: number;
  height: number;
  foreground: string;
  background: string;
  tracking?: number;
  signal: AbortSignal;
}>;

export type RenderSpecimenDependencies = Readonly<{
  detectFormat?: (bytes: Uint8Array) => unknown;
  loadFont?: (bytes: Uint8Array) => RenderFont;
  renderPng?: (svg: Uint8Array) => Promise<Uint8Array>;
  place?: (
    options: Parameters<typeof atomicPlaceNoReplace>[0],
  ) => Promise<AtomicPlacementResult>;
  deadlineMs?: number;
}>;

function blocked(message: string): FontshareError {
  return new FontshareError("DOWNLOAD_BLOCKED", message);
}

function xml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function color(value: string, label: string): string {
  const normalized = value.trim();
  if (!COLOR_PATTERN.test(normalized)) {
    throw blocked(`${label} must be a bounded CSS colour.`);
  }
  return normalized;
}

function positiveDimension(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_DIMENSION) {
    throw blocked(`${label} must be an integer from 1 to ${MAX_DIMENSION}.`);
  }
  return value;
}

function operationSignal(parent: AbortSignal, deadlineMs: number): {
  signal: AbortSignal;
  dispose(): void;
} {
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs < 1) {
    throw blocked("Render deadline must be a positive integer.");
  }
  const controller = new AbortController();
  const abort = () => controller.abort(parent.reason);
  parent.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new Error("render deadline exceeded")),
    deadlineMs,
  );
  if (parent.aborted) abort();
  return {
    signal: controller.signal,
    dispose() {
      clearTimeout(timer);
      parent.removeEventListener("abort", abort);
    },
  };
}

function makeSvg(
  font: RenderFont,
  text: string,
  width: number,
  height: number,
  foreground: string,
  background: string,
  tracking: number,
): string {
  const run = font.layout(text);
  if (
    run.glyphs.length === 0 ||
    run.glyphs.length !== run.positions.length ||
    !Number.isFinite(font.unitsPerEm) ||
    font.unitsPerEm <= 0
  ) {
    throw blocked("The local font could not produce a valid glyph run.");
  }
  const naturalAdvance =
    run.positions.reduce((sum, item) => sum + item.xAdvance, 0) +
    tracking * Math.max(0, run.glyphs.length - 1);
  const verticalUnits = font.ascent - font.descent;
  if (
    !Number.isFinite(naturalAdvance) ||
    naturalAdvance <= 0 ||
    !Number.isFinite(verticalUnits) ||
    verticalUnits <= 0
  ) {
    throw blocked("The local font returned invalid layout metrics.");
  }
  const scale = Math.min(
    (width * 0.84) / naturalAdvance,
    (height * 0.62) / verticalUnits,
  );
  const renderedWidth = naturalAdvance * scale;
  let cursor = (width - renderedWidth) / 2;
  const baseline =
    (height + (font.ascent + font.descent) * scale) / 2;
  const paths: string[] = [];
  for (let index = 0; index < run.glyphs.length; index += 1) {
    const glyph = run.glyphs[index]!;
    const position = run.positions[index]!;
    const glyphPath = glyph.path.toSVG();
    if (glyphPath.length > 1_000_000) {
      throw blocked("A glyph path exceeded the render limit.");
    }
    const x = cursor + position.xOffset * scale;
    const y = baseline - position.yOffset * scale;
    paths.push(
      `<path d="${xml(glyphPath)}" transform="translate(${x.toFixed(4)} ${y.toFixed(4)}) scale(${scale.toFixed(8)} ${(-scale).toFixed(8)})"/>`,
    );
    cursor +=
      (position.xAdvance +
        (index + 1 < run.glyphs.length ? tracking : 0)) *
      scale;
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="100%" height="100%" fill="${xml(background)}"/>`,
    `<g fill="${xml(foreground)}">${paths.join("")}</g>`,
    "</svg>",
  ].join("");
}

async function stageAndPlace(
  projectRoot: string,
  destinationPath: string,
  bytes: Uint8Array,
  signal: AbortSignal,
  place: NonNullable<RenderSpecimenDependencies["place"]>,
): Promise<void> {
  const parent = path.dirname(destinationPath);
  await mkdir(parent, { recursive: true });
  const stagedPath = path.join(parent, `.render-${randomUUID()}.tmp`);
  await writeFile(stagedPath, bytes, { flag: "wx" });
  const expectedHash = createHash("sha256").update(bytes).digest("hex");
  try {
    const result = await place({
      projectRoot,
      stagedPath,
      destinationPath,
      expectedHash,
      maxBytes: bytes.byteLength,
      signal,
    });
    if (result.outcome !== "placed") {
      throw new FontshareError(
        "FILE_EXISTS",
        "The specimen output already exists.",
      );
    }
  } finally {
    await unlink(stagedPath).catch(() => undefined);
  }
}

export async function renderSpecimen(
  request: RenderSpecimenRequest,
  dependencies: RenderSpecimenDependencies = {},
): Promise<RenderSpecimenResult> {
  const owner = operationSignal(
    request.signal,
    dependencies.deadlineMs ?? DEFAULT_DEADLINE_MS,
  );
  try {
    const style = request.family.styles.find(
      (candidate) => candidate.id === request.styleId,
    );
    if (style === undefined) {
      throw new FontshareError("STYLE_NOT_FOUND", "Font style not found.");
    }
    const text = request.text.normalize("NFC");
    if (text.length < 1 || text.length > MAX_TEXT_LENGTH) {
      throw blocked(`Specimen text must contain 1-${MAX_TEXT_LENGTH} characters.`);
    }
    const width = positiveDimension(request.width, "Width");
    const height = positiveDimension(request.height, "Height");
    const foreground = color(request.foreground, "Foreground");
    const background = color(request.background, "Background");
    const tracking = request.tracking ?? 0;
    if (!Number.isFinite(tracking) || Math.abs(tracking) > 2000) {
      throw blocked("Tracking must be finite and within the render limit.");
    }
    const projectRoot = await assertCanonicalExistingRoot(
      request.projectRoot,
    );
    validateRelativeProjectPath(
      pathImplementationForRoot(projectRoot),
      request.fontRelativePath,
    );
    validateRelativeProjectPath(
      pathImplementationForRoot(projectRoot),
      request.outputRelativePath,
    );
    const fontPath = await resolveInsideProject(
      projectRoot,
      request.fontRelativePath,
    );
    const output = await resolveInsideProject(
      projectRoot,
      request.outputRelativePath,
    );
    if (owner.signal.aborted) throw blocked("Rendering was aborted.");
    const fontBytes = await readFile(fontPath.absolutePath);
    (dependencies.detectFormat ?? detectFontFormat)(fontBytes);
    const fontHash = createHash("sha256").update(fontBytes).digest("hex");
    const load =
      dependencies.loadFont ??
      ((bytes: Uint8Array) =>
        createFont(Buffer.from(bytes)) as unknown as RenderFont);
    const font = load(fontBytes);
    const svg = makeSvg(
      font,
      text,
      width,
      height,
      foreground,
      background,
      tracking,
    );
    const renderPng =
      dependencies.renderPng ??
      (async (svgBytes: Uint8Array) =>
        new Uint8Array(await sharp(svgBytes).png().toBuffer()));
    const svgBytes = new TextEncoder().encode(svg);
    const pngBytes = await renderPng(svgBytes);
    if (owner.signal.aborted) throw blocked("Rendering was aborted.");
    const extension = path.extname(output.absolutePath).toLowerCase();
    const base =
      extension === ".png" || extension === ".svg"
        ? output.absolutePath.slice(0, -extension.length)
        : output.absolutePath;
    const pngPath = `${base}.png`;
    const svgPath = `${base}.svg`;
    const place = dependencies.place ?? atomicPlaceNoReplace;
    await stageAndPlace(
      projectRoot,
      pngPath,
      pngBytes,
      owner.signal,
      place,
    );
    const warnings: string[] = [];
    let returnedSvgPath: string | undefined;
    if (request.family.license.redistributable) {
      await stageAndPlace(
        projectRoot,
        svgPath,
        svgBytes,
        owner.signal,
        place,
      );
      returnedSvgPath = svgPath;
    } else {
      warnings.push(
        "SVG was omitted because the selected font is not redistributable; use the local PNG specimen only.",
      );
    }
    return RenderSpecimenResultSchema.parse({
      familyId: request.family.id,
      styleId: style.id,
      pngPath,
      svgPath: returnedSvgPath,
      fontHash: { algorithm: "sha256", value: fontHash },
      settings: {
        text,
        width,
        height,
        foreground,
        background,
        tracking,
      },
      warnings,
    });
  } catch (error) {
    if (error instanceof FontshareError) throw error;
    throw blocked("The local font specimen could not be rendered.");
  } finally {
    owner.dispose();
  }
}
