import { type FontFamily, type RenderSpecimenResult } from "../schemas.js";
import { atomicPlaceNoReplace, type AtomicPlacementResult } from "../downloads/overwrite-safety.js";
type PositionedGlyph = Readonly<{
    path: Readonly<{
        toSVG(): string;
    }>;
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
    place?: (options: Parameters<typeof atomicPlaceNoReplace>[0]) => Promise<AtomicPlacementResult>;
    deadlineMs?: number;
}>;
export declare function renderSpecimen(request: RenderSpecimenRequest, dependencies?: RenderSpecimenDependencies): Promise<RenderSpecimenResult>;
export {};
//# sourceMappingURL=specimen.d.ts.map