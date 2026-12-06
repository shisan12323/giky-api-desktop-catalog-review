import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const [target, manifestPath] = process.argv.slice(2);
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const serverRoot = join(target, "vendor", "giky-catalog-review");
const sdk = join(serverRoot, "node_modules", "@modelcontextprotocol", "sdk", "dist", "esm", "client");
const { Client } = await import(join(sdk, "index.js"));
const { StdioClientTransport, getDefaultEnvironment } = await import(join(sdk, "stdio.js"));
const [command, ...args] = manifest.mcp_registration.server.exec.cmd;
assert.equal(args[0], manifest.runner.entry);
const transport = new StdioClientTransport({
  command, args, cwd: target,
  env: {
    ...getDefaultEnvironment(),
    GIKY_REVIEW_CURRENT: join(serverRoot, "fixtures", "current.json"),
    GIKY_REVIEW_PREVIOUS: join(serverRoot, "fixtures", "previous.json")
  },
});
const client = new Client({ name: "giky-matrix-check", version: "0.1.0" });
function data(result) {
  assert.notEqual(result.isError, true, JSON.stringify(result));
  return JSON.parse(result.content[0].text);
}
try {
  await client.connect(transport);
  const {tools} = await client.listTools();
  assert.deepEqual(tools.map(({name}) => name).sort(), ["compare_catalog_model", "inspect_catalog_model"]);
  const model = "synthetic-product-demo";
  const inspect = data(await client.callTool({name: "inspect_catalog_model", arguments: {model}}));
  assert.equal(inspect.rows[0].amount, "0.280000");
  assert.equal(inspect.rows[0].inputImageFee.amount, "0.012000");
  const compared = data(await client.callTool({name: "compare_catalog_model", arguments: {model}}));
  assert.equal(compared.rows[0].previous.amount, "0.250000");
  assert.equal(compared.rows[0].current.amount, "0.280000");
  const bad = await client.callTool({name: "inspect_catalog_model", arguments: {model: "unknown-model"}});
  assert.equal(bad.isError, true);
  console.log("Registered command passed two stdio calls and the unknown-model error in an isolated network");
} finally {
  await client.close();
}
