import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const [executable, name] = process.argv.slice(2);
const transport = new StdioClientTransport({
    command: executable,
    args: ["run", name],
    env: getDefaultEnvironment(),
    stderr: "inherit"
});
const client = new Client({name: "mcpm-catalog-verification", version: "1.0.0"});

function resultData(response) {
    assert.notEqual(response.isError, true, JSON.stringify(response));
    return JSON.parse(response.content[0].text);
}

try {
    await client.connect(transport);
    const {tools} = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name).sort(), [
        "compare_catalog_model", "inspect_catalog_model"
    ]);
    const model = "synthetic-product-demo";
    const inspect = resultData(await client.callTool({
        name: "inspect_catalog_model",
        arguments: {model, limit: 1}
    }));
    assert.equal(inspect.rows[0].amount, "0.280000");
    assert.equal(inspect.rows[0].inputImageFee.amount, "0.012000");
    assert.equal(inspect.generationAvailable, false);
    const compare = resultData(await client.callTool({
        name: "compare_catalog_model", arguments: {model}
    }));
    assert.equal(compare.rows[0].previous.amount, "0.250000");
    assert.equal(compare.rows[0].current.amount, "0.280000");
    const unknown = await client.callTool({
        name: "inspect_catalog_model", arguments: {model: "unknown-model"}
    });
    assert.equal(unknown.isError, true);
    console.log("MCPM stdio verified: two tools, rates and input fee, unknown model error");
} finally {
    await client.close();
}
