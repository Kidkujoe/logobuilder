# Fontshare typography sourcing

Use [Fontshare](https://www.fontshare.com/) to discover and evaluate typefaces after the brand
brief is approved.

## Connected workflow

- If the bundled Fontshare MCP is connected, inspect its actual schemas and use only callable tools.
- Otherwise browse Fontshare's official site and family/licence pages.
- The MCP treats Fontshare's undocumented catalogue API as best-effort. Schema drift fails
  closed and falls back to official links or incomplete-evidence warnings.
- Never claim the MCP is connected without listing its tools successfully.

The bundled MCP exposes:
`search_fonts`, `get_font_family`, `recommend_fonts`, `recommend_pairings`, `compare_fonts`,
`get_font_license`, `get_embed_code`, `render_specimen`, `download_font`, and
`list_downloaded_fonts`.

Use them in this order:

1. Complete website recon and approve `brand-brief.md`.
2. Search and rank typefaces against explicit traits, scripts, languages, use cases, and
   packaging preference.
3. Inspect the family-specific licence before selecting a production candidate.
4. Compare a small shortlist using the actual brand wordmark.
5. Download only after the user explicitly requests it and acknowledges the returned licence
   class.
6. Render specimens from the validated local font.
7. Record the selected file hash, source, licence, and packaging constraint.

Read-only discovery never downloads a font. Pairings may return an explicit unsupported-provider
error when Fontshare exposes no working official pairing route.

## Selection artifact

Write `font-shortlist.json` with:

- exact family/style/version and official source URL;
- licence type and licence URL;
- available weights, variable axes, OpenType features, and required language/script coverage;
- specimens for the exact brand name, punctuation, numerals, and required scripts;
- intended media: logo outlines, web, app, documents, print, and co-branding;
- decision and rejection reasons.

## Licence boundary

Fontshare hosts open-source fonts under SIL OFL and proprietary ITF fonts under the ITF Free Font
Licence. Confirm the family-specific licence rather than assuming every font is open source.

- OFL fonts may be used, modified, embedded, and redistributed subject to the OFL conditions,
  including Reserved Font Names and retaining the licence when redistributing font software.
- ITF FFL fonts permit commercial logo and graphic use but restrict modifying and redistributing
  the font software. External collaborators who need the font must obtain it from Fontshare.
- Never place a restricted font binary in the logo delivery ZIP. Deliver outlined wordmark
  artwork and provenance/licence links instead.

Record the retrieval date and font-file hash when a file is lawfully downloaded. Shape the final
wordmark with HarfBuzz (or an equivalent shaping engine), then convert it to outlines.

## Local files and export

The default local location is:

`<project>/.fonts/fontshare/<family>/`

Each completed download includes `provenance.json` and `license.json`. Inventory checks recompute
file hashes and report modified, missing, malformed, or linked files. Do not edit those records by
hand.

- OFL binaries may enter a deliverable only when the complete validated copyright and SIL OFL
  notice accompanies them.
- ITF FFL binaries stay local and must be excluded from logo delivery archives.
- An ambiguous licence blocks download.
- A local specimen is not trademark clearance and does not prove that a typeface is distinctive
  enough for a wordmark.

The MCP does not upload brand briefs, specimen text, or project assets and does not emit
telemetry.
