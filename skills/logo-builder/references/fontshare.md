# Fontshare typography sourcing

Use [Fontshare](https://www.fontshare.com/) to discover and evaluate typefaces after the brand
brief is approved.

## Routing

- If a Fontshare MCP is connected, inspect its actual schemas and use only callable tools.
- Otherwise browse Fontshare's official site and family/licence pages.
- Do not rely on undocumented internal API endpoints for a production dependency without
  Fontshare's permission. Never claim an MCP is connected without verifying it.

An eventual Fontshare MCP should expose read-oriented operations equivalent to:
`search_fonts`, `get_font_family`, `recommend_fonts`, `recommend_pairings`, `compare_fonts`,
`get_license`, `get_embed_code`, `render_specimen`, and `open_download_page`. Font downloads
must remain an official-site action.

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
