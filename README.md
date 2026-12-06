# Giky API Catalog Review for Claude Desktop

Compare prices recorded in two locally saved [Giky API](https://gikyapi.com/) catalog snapshots. Use the results to review a draft image or video budget before a campaign. The extension shows the conditions on each price row and keeps input-image fees separate from the base rate.

## Install and try

1. Download `giky-catalog-review-0.1.0.mcpb` from the [publisher's prerelease](https://github.com/shisan12323/giky-api-desktop-catalog-review/releases/tag/v0.1.0). It is an unsigned local extension. Install through Claude Desktop's Extensions settings if local extensions are permitted in your environment.
2. Select two local catalog JSON snapshots in the extension settings. For a test, download the synthetic [previous](fixtures/previous.json) and [current](fixtures/current.json) examples.
3. Call `inspect_catalog_model` for `synthetic-product-demo` to see the current sample rows. Call `compare_catalog_model` for the same slug to compare them against the previous file.

The synthetic sample compares a rate of `0.250000` USD per second to `0.280000` USD per second with a separate change in its input-image fee. The sample contains invented prices. Saved catalogs can change over time. To evaluate current pricing or get a new catalog, refer to the [Giky API documentation](https://gikyapi.com/docs/).

The MCP process reads only the two paths configured by the user and rejects malformed files, files over 2 MiB, mismatched currencies, and ambiguous pricing conditions. It needs no Giky API key and performs no requests or generation. The connected desktop application controls how it uses tool results in a conversation.

The [verification run](https://github.com/shisan12323/giky-api-claude-code/actions/runs/47604956194) packed the archive with MCPB CLI 2.1.2, extracted it in a fresh directory, and used the official MCP SDK to call its two stdio tools with synthetic files. The graphical desktop client and official Claude directory review are separate steps.

### Check the MCP connection with MCPJam

For a check without an agent or a model, unzip the published bundle, install MCPJam CLI 7.1.0, and use its stdio transport. For example, with the unpacked `server/` folder and the synthetic fixtures in your current directory:

```sh
mcpjam --no-telemetry tools list --transport stdio --command node \
    --command-args "$PWD/server/index.mjs" --format json \
    -e "GIKY_REVIEW_CURRENT=$PWD/fixtures/current.json" \
    "GIKY_REVIEW_PREVIOUS=$PWD/fixtures/previous.json"
```

This should list `inspect_catalog_model` and `compare_catalog_model`. The automated test also calls both tools with synthetic inputs and checks that an unknown model produces a tool error. [See the native test run.](https://github.com/shisan12323/giky-api-desktop-catalog-review/actions/runs/47631706574)

For terminal workflows, see the [MCPorter configuration](examples/mcporter/README.md) and its verified offline example.

### Install the same MCP tools with Nix

The [Linux x86-64 Nix flake](examples/nix/README.md) runs the existing bundle over stdio and verifies the same synthetic pricing fixtures.
