import assert from "node:assert/strict";
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const [command, fixtures] = process.argv.slice(2);
const transport = new StdioClientTransport({
  command,
  args: [],
  env: {
    GIKY_REVIEW_CURRENT: resolve(fixtures, "current.json"),
    GIKY_REVIEW_PREVIOUS: resolve(fixtures, "previous.json"),
  },
  stderr: "pipe",
});
const client = new Client({ name: "giky-nix-launcher-check", version: "0.1.0" });
try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
    "compare_catalog_model",
    "inspect_catalog_model",
  ]);
  const response = await client.callTool({
    name: "compare_catalog_model",
    arguments: { model: "synthetic-product-demo" },
  });
  assert.equal(response.isError, undefined);
  const { rows } = JSON.parse(response.content[0].text);
  assert.equal(rows[0].current.amount, "0.280000");
  assert.equal(rows[0].previous.amount, "0.250000");
} finally {
  await client.close();
}
console.log("The installed Nix wrapper passed MCP discovery and compared the synthetic quote.");
