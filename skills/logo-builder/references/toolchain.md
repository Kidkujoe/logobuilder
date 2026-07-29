# Path A toolchain

Probe once at the start of a run. The point isn't thoroughness for its own sake — it's that
finding out at Phase 7 that you can't produce a PNG means rebuilding your export stage from
scratch, and telling the user "install this" at minute five is far cheaper than at hour two.

## Probe

```bash
for c in python python3 node npm npx inkscape rsvg-convert magick potrace vtracer codex; do
  printf "%-14s " "$c"; command -v "$c" >/dev/null 2>&1 && command -v "$c" || echo MISSING
done
python -c "import cairosvg" 2>&1 | tail -1
python -c "import fontTools, uharfbuzz; print('fontTools + uharfbuzz ok')" 2>&1 | tail -1
node -e "console.log('sharp', require('sharp').versions.vips)" 2>&1 | tail -1
```

## What actually works, in order of preference

**SVG → PNG/JPG: `sharp` (Node).** `npm install sharp`. Ships prebuilt binaries with librsvg
statically linked, so it needs no system libraries and installs cleanly on Windows, macOS and
Linux. This is the reliable default.

Don't assume the classics are there. On a stock Windows box, `cairosvg` fails to import (needs
Cairo DLLs it doesn't bundle), Inkscape and ImageMagick and rsvg-convert are usually absent, and
`convert` resolves to the *Windows filesystem tool*, not ImageMagick — calling it does nothing
useful and the error is confusing. Use them if the probe finds them; don't plan around them.

**Wordmark outlining: `fontTools` + `uharfbuzz` (Python).** `pip install fonttools uharfbuzz`.
Both are pure wheels and install anywhere. See the kerning warning below.

**Vector PDF: `svglib` + `reportlab` (Python).** `pip install svglib reportlab`. Pure Python,
keeps the artwork as vectors. sharp cannot write PDF.

**Raster → vector (Path B only): `vtracer`, or `potrace` for 1-colour.** Neither is usually
preinstalled; `cargo install vtracer` or a package manager. If neither is available, say so
rather than shipping a traced raster pretending to be a vector.

**SVG minification: `npx svgo`.** No install needed.

## Finding fonts

```bash
# Windows
ls "$LOCALAPPDATA/Microsoft/Windows/Fonts/" /c/Windows/Fonts/
# macOS
ls ~/Library/Fonts /Library/Fonts /System/Library/Fonts
# Linux
fc-list : file family style
```

Users who care about design usually have good fonts installed already. Check before downloading.

## The kerning trap

fontTools gives you glyph outlines and advance widths. It does **not** apply the font's GPOS
kerning. Modern fonts (Inter, most Google fonts) put all their kerning in GPOS and leave the
legacy `kern` table empty, so a fontTools-only wordmark is silently unkerned — every pair
slightly wrong, no error, and nothing downstream flags it.

Shape with HarfBuzz, draw with fontTools. `scripts/wordmark.py` does this; use it.

## Cap height, not em size

Scale wordmarks by `OS/2.sCapHeight`, not by font size or bounding box. Cap height is what the
eye compares against the symbol's height, and it's the only measure that stays consistent when
you switch typefaces.
