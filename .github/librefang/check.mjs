import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport, getDefaultEnvironment } from "@modelcontextprotocol/sdk/client/stdio.js";

const server = JSON.parse(await readFile(process.argv[2], "utf8"));
const { command, args } = server.transport;
const env = getDefaultEnvironment();
for (const name of server.env) env[name] = process.env[name];
const transport = new StdioClientTransport({ command, args, env });
const client = new Client({ name: "verify-librefang-giky", version: "0.1.0" });
function contents(result) {
  assert.notEqual(result.isError, true, JSON.stringify(result));
  return JSON.parse(result.content[0].text);
}
try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(({name}) => name).sort(), ["compare_catalog_model", "inspect_catalog_model"]);
  const model = "synthetic-product-demo";
  const inspect = contents(await client.callTool({name: "inspect_catalog_model", arguments: {model}}));
  assert.equal(inspect.rows[0].amount, "0.280000");
  assert.equal(inspect.rows[0].inputImageFee.amount, "0.012000");
  const compare = contents(await client.callTool({name: "compare_catalog_model", arguments: {model}}));
  assert.equal(compare.rows[0].previous.amount, "0.250000");
  assert.equal(compare.rows[0].current.amount, "0.280000");
  const error = await client.callTool({name: "inspect_catalog_model", arguments: {model: "unknown"}});
  assert.equal(error.isError, true);
  console.log("The LibreFang-installed command passed tool discovery, both synthetic calls and the unknown-model check");
} finally {
  await client.close();
}
