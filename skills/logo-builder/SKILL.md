---
name: logo-builder
description: Use when creating, refining, evaluating, or exporting logos, brand marks, wordmarks, monograms, app icons, favicons, identity patterns, or responsive logo systems.
---

# Logo Builder (v5.0 — evidence-first, enforcer-gated, spec-first)

Nine phases: **Recon → Brief → Ideate → Direction → Concept → SPEC → Build → Validate → Export**.

The architectural rule: **the spec is the source of truth, written BEFORE building.** Everything
downstream is generated from `design-spec.json` and validated against it. If an output isn't in
the spec it shouldn't exist; if the spec requires it and it's missing or failing, the run is
BLOCKED — never silently ship a partial deliverable set.

The governance rule: **the primary designer never approves its own phase transition.** Read
`references/enforcer.md`, create `logo-run.json` from `references/run-ledger-schema.json`, and
spawn a separate read-only Logo Process Enforcer when subagents are available. Only its `PASS`
unlocks the next phase. Generic “continue,” “proceed,” or “let's go” language does not approve a
named artifact version, waive evidence, or unlock a phase.

## Two things to settle in the first five minutes

**1. Probe the toolchain.** Nothing is more wasteful than discovering at Phase 7 that you can't
turn an SVG into a PNG. See `references/toolchain.md` — probe once, record what you found, and
tell the user if something has to be installed. `scripts/raster.js` and `scripts/wordmark.py`
already solve the two jobs every run needs; use them instead of rewriting them.

**2. Name the human-only tasks out loud.** You cannot do a reverse image search or read a
trademark register. That means the **originality screen is a human task**, and it blocks the run
at Phase 7. Say so in Phase 1, not at the end — a blocked delivery is fine, a *surprise* blocked
delivery is not. Same for anything needing a physical Pantone book or a legal opinion.

## Image-generation backends (only if a phase needs an image model)

Phase 2 sheets and Phase 6 Path B need one. Both Claude Code and Codex can use all of these:

1. **Host-native ChatGPT Images / `gpt-image-2` tool** — use it when available and record the
   invocation and saved artifact. Do not replace it with HTML/CSS or inline SVG for speed.
2. **Codex CLI on a ChatGPT subscription** — if `codex` is installed and signed in, gpt-image-2
   works with no API key:
   ```bash
   codex exec -s workspace-write --skip-git-repo-check --enable image_generation \
     "Use the image generation tool to generate: [PROMPT]. Save it to [PATH].png"
   ```
   `--enable image_generation` is required (off by default since codex-cli 0.111.0). Never pass
   `--ephemeral` — the session isn't persisted and the image payload is lost. It gives you no
   output-dimension control and unreliable transparency, both harmless here because this skill
   mandates solid-white backgrounds and sets dimensions at the raster stage.
3. **Direct Images API** — if `OPENAI_API_KEY` is set, call it from the build script.
4. **Manual bridge** — no CLI, no key: hand the prompts to the user, they paste into ChatGPT and
   return the renders. Screenshots are fine.
5. **Inline SVG roughs** — last resort. These test geometry, not styling. Say so, and offer the
   manual bridge alongside.

Probe in this order and record evidence in `logo-run.json`. Inline SVG is allowed only when
higher-priority routes are unavailable or explicitly declined.

---

## Phase 0: Recon — look at what already exists

If the brand already has a logo, a website, or an app, **capture it and critique it before you
design anything.** Screenshot the site, sample the actual hex values out of the pixels rather
than trusting a description, and write two sentences on why the incumbent mark falls short.

This is close to free and it pays three ways: it hands you the real palette, it gives you a
concrete bar to beat, and it tells you which equity to *keep*. A rebrand that throws away a
recognisable colour or wordmark treatment for no reason is a downgrade dressed as a redesign.

If there is no incumbent, say so, then research before briefing. A new brand is not permission to
skip evidence.

Write an evidence table with `observed`, `source`, `design implication`, and `confidence`.
Separate observations from interpretations. Read the actual product copy, audience, workflow,
and proof points; never derive the brief from the company name. If browsing or rendering fails,
disclose the gap instead of claiming the site was reviewed.

Inspect every user-supplied visual reference. Extract shared traits—not assets to copy—covering
silhouette, visual weight, colour behaviour, typography, negative space, proportion, and energy.

Every run must include three research lanes:

1. **Category collision:** direct and adjacent brands used to identify conventions.
2. **Broad inspiration:** unrelated identities, packaging, editorial systems, product interfaces,
   art, or architecture used to extract form principles.
3. **Typography/form:** sourced references for letterform character, silhouette, negative space,
   proportion, rhythm, and motion.

Competitors are not the only or primary inspiration set. Inspect sources directly; search snippets,
unattributed images, and model memory do not count. Write `research/source-ledger.md`,
`research/comparison-matrix.md`, and `research/taste-board.*`; the enforcer must pass Recon.

When category saturation or collision screening would benefit from a broad brand corpus, read
`references/brand-corpus.md`. Use corpus marks as comparison evidence only, never as source
geometry or a substitute for trademark clearance.

When selecting or licensing typography, read `references/fontshare.md`. Use the bundled
Fontshare MCP when its ten tools are connected; otherwise use Fontshare's official site. Search,
recommend, compare, and inspect licensing before any explicit download. Do not invent MCP tools,
silently download files, or proxy restricted font binaries.

## Phase 1: Brand brief

Gather, or infer and then confirm: 1. **Name** (exact spelling and case), 2. **What it does**
(one sentence), 3. **Audience** and where the logo lives, 4. **Personality** (3-5 adjectives),
5. **Competitor logos** (differentiate, don't imitate), 6. **Constraints** (colours, symbols,
trademark, cultural sensitivities), 7. **Primary use case** (design for that surface first),
8. **Architecture** (standalone, or parent plus sub-brands — then you're designing a system).

Write `brand-brief.md` before ideation. Include the Recon evidence, product truth, audience,
emotional promise, use surfaces, personality, references, avoid list, and rejection criteria.
Record required writing systems/languages and the jurisdictions/media the font must support.
Explicitly record:

- **identity intent:** `refresh` (preserve recognition) or `reset` (permission to replace it);
- **colour intent:** `preserve`, `evolve`, or `replace`, with the observed palette listed.

Default an existing brand to `refresh` + `preserve/evolve`. Never replace its palette with trend
colours merely to make it feel like a startup. A colour reset requires explicit approval.
Version and show the concise brief, evidence table, and observable acceptance criteria. **Hard
gate here.** Generic momentum language is not approval. Record the named artifact version and
exact approval quote in `logo-run.json`.

Close the phase by listing the human-only tasks (see above) so nothing surprises anyone later.

## Phase 2: Ideate — diverge, and get past the obvious

The failure mode here is real and it is the single biggest quality risk in the whole process:
you expand the name into its two most obvious nouns, combine them the most obvious way, and
produce something that already exists a thousand times. "Confirm" becomes a checkmark. "Secure"
becomes a padlock or shield. "Cloud" becomes a cloud. "Connect" becomes two interlocking rings.
"Fast" becomes a lightning bolt. Everyone's first idea is the same first idea, which is exactly
why it isn't distinctive.

So work in this order:

1. **Keyword map.** Expand the adjectives into visual nouns and metaphors — 20+ candidates,
   keep 5-8. Then explicitly cross out the three most obvious ones and keep going. What's left
   after the obvious is gone is where the ownable ideas live.
2. **Find the product truth.** Ask what the product actually *does* that its competitors don't,
   in one plain sentence, and look for a metaphor for *that*. "Scattered supplier emails become
   one organised booking" is a shape. "Booking software" is not.
3. **Style directions.** 3-4 one-line directions with genuinely distinct form languages.
4. **Taste calibration.** Convert the approved taste board and references into 4-6 concrete form
   rules. If taste remains unclear, the enforcer returns `NEEDS_EVIDENCE`; momentum is irrelevant.
5. **Exploration sheet — required private artifact.** Produce 9+ loose monochrome roughs and save them
   to `explore/`. Then look at them and say out loud which ones are dead and why. Skipping this
   and jumping to polished concepts is how you end up presenting three versions of one idea.
   With an image backend: "Sheet of 9 rough logo concept sketches in a 3x3 grid, solid black
   marks on white … flat 2D, no gradients, no shadows, no text". Without one, hand-construct
   geometric roughs — they test geometry, not styling, so flag that.
   Write `explore/manifest.json` and a kill log. Roughs are private: never show crude HTML/CSS/SVG
   sketches or first-generation model output as concepts.
6. **Colour check.** Apply only the brief-approved palette to survivors and compare them with
   the live product.
7. **Converge.** Present only directions that clear the quality floor below. Gate here.

## Phase 3: Direction — logo type

Wordmark · Lettermark/Monogram · Pictorial · Abstract · Negative-space · Mascot · Emblem ·
Combination · Logo system.

New brand → combination mark, so the symbol can earn standalone use later. Sub-brands → define
the system grammar before any single mark. Negative-space concepts must survive the squint test
read both ways. Optional supporting element: an **identity pattern** derived from the mark's own
geometry — non-mechanical repeat, palette-capped.

## Phase 4: Concept — score, then pick

Evaluate 2-3 concepts **grayscale-first internally**. Before presentation, render the exact name
with real Fontshare candidates and record family, version, source, licence, script coverage,
weight, and shaping features. Model-generated lettering is never credible wordmark typography.

Present each passing concept in the approved brand palette,
in a real primary-use context, and at 16px. Score 1-5 on **craft, simplicity, memorability,
timelessness, versatility, appropriateness, distinctiveness, meaning, brand fidelity, and
reference fit**.

**Do not present a concept scoring below 4 on craft, distinctiveness, brand fidelity, or reference
fit.** Send it back to Phase 2. A rationale or average score cannot rescue a weak silhouette.
Check optical balance, mark-to-word proportion, gap hierarchy, small-size legibility, and whether
it resembles a stock symbol or supplied reference too closely.

If all your concepts fail that bar, say so plainly and go back. It costs one more round; the
alternative costs a rebrand.

If fewer than two concepts pass every must-have criterion and the four 4/5 floors, show none.
Return to ideation; never lower the floor to provide choices. The enforcer independently checks
the scorecard, renders, typography evidence, reference comparison, and topology.

Recommend a winner with rationale. User picks. Gate here.

For wordmarks, shortlist typography before concept presentation: render the exact brand name, required
punctuation/numerals, and required scripts; record family, version, source, licence, weight, and
shaping features. Reject a typeface whose licence or language coverage is unresolved.

## Phase 5: SPEC — lock the design contract

Before any building, write `design-spec.json`. Read `references/spec-schema.md` for the full
field list and the rules that are easy to get wrong. The short version:

```json
{
  "brand": "", "concept": "one sentence — what the mark is and why",
  "construction": {"base_unit": 6, "grid_note": "", "derived": {}, "geometry": {},
                   "angles_whole_numbers": true},
  "optical_corrections": {"overshoot_pct": 0, "horizontal_thinning_pct": 3,
                          "reversed_scale_pct": -2.5, "optical_center_nudge": "", "applied": []},
  "colors": {"palette": {}, "accent_rule": ""},
  "wordmark": {"font": "", "font_version": "", "source_url": "", "license_id": "",
               "license_url": "", "weight": 600, "tracking_em": -0.006, "kerning": "", "outlines": true,
               "x_height_rule": "", "baseline_rule": ""},
  "lockup": {"mark_to_cap_ratio": 1.45, "stacked_mark_to_cap_ratio": 1.95,
             "gap_horizontal": 30, "gap_vertical": 24, "clear_space_rule": ""},
  "tiers": ["full_lockup", "stacked_lockup", "symbol", "glyph"],
  "tier_breakpoints": {"glyph_below_px": 32, "symbol_below_px": 110},
  "variants": ["color", "black", "white"],
  "export_matrix": {}, "validation_checklist": []
}
```

Three rules worth stating because they're where specs go wrong:

**The grid rule is "whole numbers", not "whole multiples".** Layout dimensions — positions, gaps,
wordmark metrics — should be whole multiples of `base_unit`. Hexagons, circles, and anything at
60° **cannot** be: a regular hexagon's height is its width × sin(60°), which is irrational. Don't
force it and don't fake it. Define the shape by a whole-number ratio close to the true one (a
hexagon at half-width : shoulder : half-height of 8:4:7 is within 1% of regular), and record the
deviation in `grid_note`. A spec that quietly lies about its own geometry is worse than one that
explains a 1% compromise.

**`lockup` is not optional.** A mark that's the wrong size next to its wordmark is the most
common reason a logo looks amateur, and it's invisible until you render the two together. Symbol
height around 1.4-1.6× cap height for horizontal lockups, 1.8-2.2× for stacked, is a sane
starting range — then tune by eye and write down what you landed on.

**All four tiers are required** unless the user explicitly waives one — record the waiver in the
spec. The glyph tier is *redrawn*, not scaled: thicker strokes, larger details, tighter gaps.
A symbol shrunk to 16px silts up.

Show the user the spec summary. Gate here.

## Phase 6: Build — generated FROM the spec

Two build paths; the spec governs both. These are build methods, not host routing — Claude Code
and Codex each run either. **Path A is the default** for geometric marks: precise, clean SVG,
deterministic revisions. Path B suits illustrative or organic marks that are painful to
construct programmatically.

**Path A — programmatic construction.** Write a build script that reads `design-spec.json` and
constructs the SVG from its geometry section. Then rasterise the export matrix from the SVGs.
`references/toolchain.md` names what actually works; `scripts/raster.js` and
`scripts/wordmark.py` are ready to use.

Wordmarks need real font files converted to outline paths — never traced letterforms. **Getting
the kerning right needs a shaping engine, not just a font parser.** fontTools reads outlines and
advance widths but does not apply GPOS kerning, so a naive fontTools-only wordmark ships with
every pair slightly wrong and nothing in the pipeline will flag it. Use HarfBuzz (`uharfbuzz`)
to shape and fontTools to draw. `scripts/wordmark.py` does exactly this.

**Path B — image model.** Prompt template:
```
Minimalist flat vector logo for [BRAND], a [WHAT IT DOES]. [TYPE] design: [concept].
Style: [adjectives], geometric construction, clean lines, consistent stroke weight,
solid [COLOR] on plain white background. Flat 2D, no gradients, no shadows, no 3D,
no mockups, no text other than "[BRAND]", centered, generous margin.
```
4-6 variations, iterate with edit prompts, verify spelling character by character, then
vectorise: trace (vtracer, or potrace for 1-colour) → clean paths → whole-number coordinates →
`svgo` → re-set any text as font outlines. Flat solid renders trace cleanly, which is why the
template bans effects.

Treat model output as exploration, not authority. Never accept its wordmark, kerning, gradients,
faux-vector edges, or presentation board as final. Redraw the chosen geometry and typeset the
wordmark from a real font. Reject generated work that misses the brief before showing it.

Acquire fonts only through the bundled evidence-checked Fontshare download tool or Fontshare's
official download flow. An MCP download requires explicit user acknowledgement of the
family-specific licence and writes local provenance. Shape wordmarks with a
real shaping engine before outlining. Preserve the applicable licence and provenance record;
never include an ITF FFL or otherwise restricted font binary in the logo pack. OFL binaries may
be packaged only with their complete validated copyright and licence notice.

### The visual QA loop (both paths, mandatory)

Render the outputs and actually look at them before proceeding. Code running without errors tells
you nothing about whether the mark is any good. Look for these specifically — they are the
defects that survive a clean build:

- **Silhouette read.** Squint at it. Does it still read as the thing you designed, or has it
  collapsed into a bracket, a blob, or a letter you didn't intend? Openings and notches are the
  usual culprits: an opening wide enough to be obvious is often wide enough to destroy the shape.
- **Mark-to-word proportion.** Render the lockup, not just the symbol. An oversized mark is
  obvious side by side and invisible in isolation.
- **Gap hierarchy.** The space between the mark and the wordmark must be clearly larger than any
  gap *inside* the mark. When they're similar, elements of the mark start looking like
  punctuation attached to the word.
- **Mass balance.** If one element carries most of the visual weight, bounding-box centring puts
  the mark visibly off-centre. Nudge toward the light side and record it in `optical_corrections`.
- **The smallest tier at its real size.** Render at 16px, then blow that raster up with
  nearest-neighbour so you can actually see what a human sees.
- **The reversed variant on dark.** Light spreads; check the strokes haven't fattened shut.

Fix and re-render until clean. Two or three rounds is normal and healthy.

## Phase 7: Validate — the gate

Run a validation pass against the spec and write `validation-report.json` (schema in
`references/spec-schema.md`) plus a table for the user.

The enforcer inspects artifacts and invocation records; primary-designer self-attestation is not
evidence. It verifies chronology, spec-to-SVG derivation, renders, Fontshare provenance, shaping,
and export completeness.

**A. Automated (script):** every file in `export_matrix` exists and is non-empty; SVGs contain
only palette colours; all tiers present or a waiver recorded; coordinates disciplined; a 16px
render of the glyph tier produced.

**B. Judged (you, recorded with a one-line note each):** walk the `validation_checklist` —
scale, one-colour, inversion, grayscale, blur/squint, mirror flip, rotation (no unintended
shapes), context mockup, spelling, originality screen, brand fidelity against the approved brief
and live product, reference fit without imitation, font licence, language coverage, visual QA done.

The context mockup is worth doing properly: a favicon in a real tab bar, an app icon, the white
lockup on a dark nav, the stacked lockup on a card. Marks fail in context that look fine on a
white square.

**Any fail or unrun item = BLOCKED.** State it plainly and say exactly what unblocks it. The
originality screen will normally be the one outstanding item — the human runs a reverse image
search on the symbol PNG and checks the trademark registers for the relevant classes.

Fix failures by simplifying, thickening, or spacing — almost never by adding detail. Iteration
protocol: grayscale-first comparisons, a deliberate pause before the final pick, ≤3 revision
rounds, and translate vague feedback into named parameters (weight, gap, angle, hue, proportion).

When a round is rejected, the enforcer returns `BLOCK`. Require a retrospective mapped to the
criteria, rejected-route record, named assumptions, brief/criteria diff, targeted taste question,
and approval of the revised artifact. After a second broad rejection, block all generation until
a newly researched taste board—including non-competitor references—and new form rules are
approved. Retire the rejected central ideas.

## Phase 8: Export and spec doc

Deliver the export matrix plus a human-readable spec page: construction summary, responsive
ladder with breakpoints, palette (HEX/RGB/CMYK, Pantone as "nearest, confirm against a physical
book"), clear-space rule defined by an element of the mark itself, minimum sizes in px and mm per
tier, usage rules for light/dark/photo, don'ts, and the reversed-variant scale note. Name files
`brand-logo_[tier]_[variant]_[size].[ext]` and zip the pack.

Make the don'ts specific to *this* mark. "Don't distort the logo" is filler. "Don't close the
cell's mouth — the gap is the idea" is a rule someone can actually follow.

---

## Quick-start flow

Start enforcer + ledger → Recon three lanes + `PASS` → versioned Brief + named approval + `PASS`
→ private exploration manifest/kill log + `PASS` → real-font specimens + at least two passing
concepts + `PASS` → approved `design-spec.json` + `PASS` → build/QA + `PASS` → validate + `PASS`
→ ship pack + spec page.
