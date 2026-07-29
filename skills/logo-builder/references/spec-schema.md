# design-spec.json and validation-report.json

## design-spec.json

Every field below is required unless marked optional. The build script reads this file; the
validator reads this file. Nothing downstream should contain a number that isn't derivable
from here.

### `brand`, `concept`
`concept` is one sentence stating what the mark *is* and what it *means*. If you can't write it
in one sentence the concept isn't finished. It also becomes the first line of the brand spec
page, so write it for a human.

### `construction`
```json
{
  "base_unit": 6,
  "grid_note": "where and why the grid is departed from",
  "canvas": "the design canvas the geometry is expressed in",
  "derived": {"named_dimension": "value plus unit multiple"},
  "geometry": {"...": "explicit coordinates, enough to rebuild the mark from this section alone"},
  "angles_whole_numbers": true
}
```

**The grid rule.** Layout dimensions — positions, gaps, wordmark metrics, tier breakpoints —
are whole multiples of `base_unit`. Shape geometry often can't be: a regular hexagon's height
is width × sin(60°), a circle inscribed in a square touches at irrational tangents, anything at
60° has a √3 in it.

Handle it by defining the shape as a whole-number ratio close to the true one and recording the
deviation. A hexagon with half-width : shoulder : half-height of 8 : 4 : 7 is 1% flatter than
regular and every emitted coordinate is a whole number. Write that in `grid_note`. What you must
not do is claim the geometry is on-grid when it isn't — the spec is a contract, and a contract
that misdescribes the thing it governs is worse than one that documents a 1% compromise.

`geometry` has to be complete enough that someone could rebuild the mark from it with no other
input. If you find yourself writing "the ring", name its outer and inner coordinates.

### `optical_corrections`
```json
{"overshoot_pct": 1.5, "horizontal_thinning_pct": 3, "reversed_scale_pct": -2.5,
 "optical_center_nudge": "prose", "optical_center_nudge_px": 4, "applied": ["..."]}
```

Each correction is a number the build script consumes plus a line in `applied` saying what it
did. If a correction doesn't apply, say why — "no overshoot: the mark has no curved extremes"
is useful; silently omitting it looks like an oversight.

The three that matter most:
- **Overshoot** — round and pointed forms must exceed flat ones slightly or they read short.
  Skip it only when the mark has no curved or pointed extremes.
- **Horizontal thinning** — a horizontal bar reads heavier than a vertical of equal measure.
- **Reversed scale** — light spreads on dark. Draw the white variant slightly smaller.
- **Optical centre nudge** — bounding-box centring is not visual centring when mass is uneven.

### `colors`
Each palette entry: `hex`, `rgb`, `cmyk`, `usage_rule`. `accent_rule` states where an accent may
and may not appear — and if the answer is "never in the logo", say that, because a two-tone mark
breaks the one-colour and small-size tiers.

### `wordmark`
`font`, `weight`, `tracking_em`, `kerning` (name the shaping engine), `outlines: true`,
`x_height_rule`, `baseline_rule`. Express the height rule in design units tied to something in
the mark, so the two stay locked when either changes.

### `lockup`
```json
{"mark_to_cap_ratio": 1.45, "stacked_mark_to_cap_ratio": 1.95,
 "gap_horizontal": 30, "gap_vertical": 24, "clear_space_rule": ""}
```
Wrong mark-to-word proportion is the most common reason a logo looks amateur, and you cannot see
it until you render the two together. 1.4-1.6× cap height horizontal, 1.8-2.2× stacked is a sane
starting range — tune by eye, then record what you landed on so revisions don't drift.

`clear_space_rule` must be defined by a measurable element of the mark itself ("one ring
thickness", "the width of the counter"), never an arbitrary percentage. That way it scales
correctly and anyone can measure it off the artwork.

### `tiers`, `tier_breakpoints`, `variants`
Four tiers — `full_lockup`, `stacked_lockup`, `symbol`, `glyph` — unless the user waives one,
and then the waiver goes in the spec. The glyph tier carries its own geometry overrides: it is
redrawn thicker and simpler, not scaled down. Record the overrides and why.

### `export_matrix`
```json
{"svg": "all tiers x all variants",
 "png_transparent": [512, 1024, 2048],
 "jpg": {"sizes": [1024, 2048], "bg": "white for light variants, ink for the white variant"},
 "pdf": ["lockup_color", "symbol_color"],
 "icons": {"favicon_from": "glyph", "sizes": [16, 32, 180, 192], "appicon": 512}}
```

### `validation_checklist`
Copied into the spec so validation is self-contained:
`scale_16px`, `one_color`, `inversion`, `grayscale`, `blur_squint`, `mirror`, `rotation`,
`context_mockup`, `spelling`, `originality_screen`, `brand_fidelity`, `reference_fit`,
`font_license`, `font_language_coverage`, `visual_qa`.

---

## validation-report.json

```json
{
  "brand": "",
  "spec": "design-spec.json",
  "build_path": "A — programmatic construction, or B — image model via <backend>",
  "image_backend": "which backend, or 'none required'",
  "status": "PASS | BLOCKED",
  "blocking_items": ["checklist keys that failed or were not run"],
  "automated": [{"check": "", "pass": true, "note": "what was measured, not just 'ok'"}],
  "judged": [{"check": "", "result": "pass | fail | waived | NOT RUN", "note": ""}],
  "revision_rounds": 3,
  "next_action": "the single thing that unblocks delivery"
}
```

`status` is `BLOCKED` if any item failed **or was not run**. Not-run is not a pass. The
originality screen is normally the outstanding one, because reverse image search and trademark
registers need a human — its note should name the exact file to search and the exact trademark
classes, so the human can act on it without asking you anything.

Notes carry the value here. "pass" tells the user nothing; "at 6px blur the silhouette still
resolves to an open cell and a separate piece, the two elements do not merge" tells them what
was actually checked.
