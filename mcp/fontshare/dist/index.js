import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CatalogueService } from "./catalogue.js";
import { FontshareApiProvider } from "./providers/fontshare-api.js";
import { OfficialSiteProvider } from "./providers/official-site.js";
import { createFontshareServer } from "./server.js";
const clock = () => new Date();
const catalogue = new CatalogueService({
    api: new FontshareApiProvider({ fetch, clock }),
    officialSite: new OfficialSiteProvider({ fetch, clock }),
});
const server = createFontshareServer({
    catalogue,
    download: { fetch, clock },
    inventory: { clock },
});
await server.connect(new StdioServerTransport());
//# sourceMappingURL=index.js.map