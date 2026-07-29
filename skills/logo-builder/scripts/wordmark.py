"""Turn a brand name into properly kerned SVG outline paths.

Requires: pip install fonttools uharfbuzz

Why this exists: fontTools alone gives you outlines and advance widths but does NOT
apply the font's GPOS kerning. Modern fonts keep all their kerning in GPOS and leave
the legacy `kern` table empty, so a fontTools-only wordmark is silently unkerned —
every pair slightly wrong, no error raised, nothing downstream to catch it. HarfBuzz
shapes, fontTools draws.

Scaling is by cap height, not em size: cap height is what the eye compares against the
symbol's height, and it stays consistent across typefaces.

Library use:
    from wordmark import shape_wordmark
    runs, advance = shape_wordmark("Confirmbee", FONT, cap_height=42,
                                   tracking_em=-0.006, splits={7: "accent"})
    # runs = {"default": [svg fragments], "accent": [...]}, advance = total width

Command line, to eyeball it:
    python wordmark.py Confirmbee /path/to/Font.ttf out.svg
"""
import sys

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont


def shape_wordmark(text, font_path, cap_height=42, tracking_em=0.0, splits=None):
    """Shape `text` and return ({run_name: [svg fragments]}, total_advance).

    splits maps a character index to the run name that starts there, so a two-tone
    wordmark ("Confirm" dark + "bee" accent) is {7: "accent"}. Everything before the
    first split is "default".

    Coordinates come back in design units where the cap height equals `cap_height`,
    with the baseline at y=0 and the text growing upward — so place a run by
    translating to its baseline position.
    """
    splits = splits or {}
    blob = hb.Blob.from_file_path(str(font_path))
    face = hb.Face(blob)
    hb_font = hb.Font(face)
    upem = face.upem

    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf, {"kern": True, "liga": True})

    tt = TTFont(font_path)
    cap = getattr(tt["OS/2"], "sCapHeight", None) or tt["head"].unitsPerEm * 0.7
    scale = cap_height / cap
    glyph_set = tt.getGlyphSet()
    order = tt.getGlyphOrder()

    def run_for(cluster):
        name = "default"
        for at, run in sorted(splits.items()):
            if cluster >= at:
                name = run
        return name

    runs = {"default": []}
    for r in splits.values():
        runs.setdefault(r, [])

    x = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = SVGPathPen(glyph_set, ntos=lambda v: f"{v:.2f}")
        glyph_set[order[info.codepoint]].draw(pen)
        d = pen.getCommands()
        if d:
            gx = (x + pos.x_offset) * scale
            # font space is y-up, SVG is y-down, hence the negative y scale
            runs[run_for(info.cluster)].append(
                f'<g transform="translate({gx:.2f} 0) '
                f'scale({scale:.5f} {-scale:.5f})"><path d="{d}"/></g>')
        x += pos.x_advance + tracking_em * upem

    return runs, x * scale


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    text, font_path, out = sys.argv[1:4]
    runs, adv = shape_wordmark(text, font_path, cap_height=100, tracking_em=-0.006)
    body = "".join("".join(frags) for frags in runs.values())
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -110 {adv + 10:.0f} 140" '
           f'width="{adv + 10:.0f}" height="140"><g fill="#18181B">{body}</g></svg>')
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(svg)
    print(f"wrote {out} — advance {adv:.1f} units at cap height 100")
