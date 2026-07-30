import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";

import { createFontshareServer } from "../../src/server.js";

describe("Fontshare MCP server", () => {
  it("registers exactly the ten planned tools", async () => {
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    const catalogue = {
      search: async () => ({ families: [], total: 0, warnings: [] }),
      getFamily: async () => {
        throw new Error("not called");
      },
    };
    const server = createFontshareServer({
      catalogue: catalogue as never,
      download: {
        fetch: globalThis.fetch,
        clock: () => new Date("2026-07-30T10:00:00.000Z"),
      },
      inventory: {
        clock: () => new Date("2026-07-30T10:00:00.000Z"),
      },
    });
    const client = new Client({
      name: "fontshare-contract-test",
      version: "1.0.0",
    });
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);
    try {
      const result = await client.listTools();
      expect(result.tools.map(({ name }) => name).sort()).toEqual([
        "compare_fonts",
        "download_font",
        "get_embed_code",
        "get_font_family",
        "get_font_license",
        "list_downloaded_fonts",
        "recommend_fonts",
        "recommend_pairings",
        "render_specimen",
        "search_fonts",
      ]);
    } finally {
      await client.close();
      await server.close();
    }
  });
});
