# Brand reference corpus

Use [theSVG](https://github.com/glincker/thesvg) as an optional, dated comparison corpus. Its
registry contains brand names, aliases, categories, primary colours, variant URLs, source links,
and per-entry license metadata.

## Access

- Registry: `https://thesvg.org/api/registry.json`
- Source manifest: `https://raw.githubusercontent.com/glincker/thesvg/main/src/data/icons.json`
- SVG: `https://thesvg.org/icons/{slug}/{variant}.svg`

Record the retrieval date and repository commit when available; the corpus changes.

### Choose the access mode

- **Research/default:** use the registry or source manifest directly. This is read-only, adds no
  project dependency, and is sufficient for cohort selection and collision screening.
- **Programmatic Node access:** when the current project already uses Node and repeated metadata
  access justifies a dependency:
  ```bash
  npm install @thesvg/icons
  ```
  Then import a single tree-shakeable entry such as `@thesvg/icons/github` to access `svg`,
  `title`, `hex`, `categories`, and `variants`.
- **Product asset installation:** only when the user wants existing third-party brand icons in
  an application:
  ```bash
  npx @thesvg/cli add github vercel nextjs --format jsx
  ```
  This generates local React/TSX icon components. Do not run it for original-logo ideation,
  reference boards, or collision screening, and do not add generated components to a logo pack.

## Workflow

1. Build a relevant cohort of roughly 15-40 marks: direct competitors, adjacent categories,
   aspirational peers, and brands using likely concept metaphors. Do not review thousands of
   unrelated marks.
2. Inspect `mono` first, then `default` and `wordmark` when available. Record URLs and metadata;
   do not copy corpus SVGs into the logo deliverables.
3. Write `reference-landscape.json` with the corpus snapshot, filters, and each mark's slug,
   title, categories, variants inspected, relevance, and source URL.
4. Classify patterns: silhouette, symmetry, enclosure, negative space, topology/component count,
   corner/stroke language, complexity, colour family, and mark-to-wordmark relationship.
5. Before ideation, record saturated conventions and specific forms to avoid. Design from the
   approved brand brief with the corpus out of view.
6. Screen finalists again in mono, at 16px, and as full lockups. Record nearest references,
   material similarities/differences, and `retain`, `revise`, or `reject`.

## Boundary

The repository code/tooling is MIT-licensed; individual brand marks remain their owners'
intellectual property and trademarks. Never trace, Boolean-combine, recolour, mutate, or present
corpus geometry as original work.

A clean corpus screen supports only: “No close match was found in this corpus using the recorded
queries as of the recorded snapshot.” It does not prove global originality, registrability, or
non-infringement. Reverse-image search, relevant trademark registers/classes, cultural checks,
and professional legal review remain separate.
