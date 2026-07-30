# Logo Builder Plugin

Research-led logo design with brand-reference guidance and a local Fontshare MCP.

## Fontshare tools

The plugin provides ten tools for catalogue search, family evidence, deterministic
recommendations, pairings, comparisons, licensing, official embed guidance, explicit downloads,
local inventory, and specimens.

Fontshare's catalogue endpoints are undocumented. The provider validates observed response
contracts strictly, fails closed on drift, and uses official family links as a limited fallback.
The current live service exposes no working pairing endpoint, so unsupported provider pairings
are reported honestly.

Downloads are explicit and default to `.fonts/fontshare/<family>/`. Ambiguous licences are
blocked. ITF FFL font binaries are local-only and excluded from redistributed logo packs. OFL
font software requires its complete copyright and licence notice.

## Development

```powershell
Set-Location mcp/fontshare
npm ci
npm test -- --run
npm run check
npm run build
```

The MCP runs over stdio using the compiled `mcp/fontshare/dist/index.js` entry configured in
`.mcp.json`.
