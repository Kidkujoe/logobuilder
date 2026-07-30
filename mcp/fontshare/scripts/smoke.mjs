import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const entry = path.resolve(here, "..", "dist", "index.js");
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [entry],
  stderr: "inherit",
});
const client = new Client({
  name: "fontshare-release-smoke",
  version: "1.0.0",
});

try {
  await client.connect(transport);
  const result = await client.listTools();
  const names = result.tools.map(({ name }) => name).sort();
  if (names.length !== 10) {
    throw new Error(`Expected 10 tools, received ${names.length}.`);
  }
  process.stdout.write(`${JSON.stringify({ tools: names })}\n`);
} finally {
  await client.close();
}
