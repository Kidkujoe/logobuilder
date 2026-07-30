import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CatalogueService } from "./catalogue.js";
import { type DownloadFontDependencies } from "./downloads/download.js";
import { type ListDownloadedFontsDependencies } from "./downloads/inventory.js";
import { type RenderSpecimenDependencies } from "./rendering/specimen.js";
export type FontshareServerDependencies = Readonly<{
    catalogue: CatalogueService;
    download: DownloadFontDependencies;
    inventory: ListDownloadedFontsDependencies;
    render?: RenderSpecimenDependencies;
}>;
export declare function createFontshareServer(dependencies: FontshareServerDependencies): McpServer;
//# sourceMappingURL=server.d.ts.map