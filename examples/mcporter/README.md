# Review saved Giky API catalog rates with MCPorter

Use [Giky API](https://gikyapi.com/) catalog snapshots to check a production
estimate from a terminal. The local MCP server lists the currently recorded
conditional rates and compares them with an earlier snapshot. It keeps a
separate input-image fee visible and makes no generation or API request.

1. Install Node.js 24 and [MCPorter 0.17.2](https://mcporter.sh/install.html).
2. Download `giky-catalog-review-0.1.0.mcpb` from the
   [publisher's prerelease](https://github.com/shisan12323/giky-api-desktop-catalog-review/releases/tag/v0.1.0) and extract it as a ZIP
   archive. The archive SHA-256 is
   `08036225d1f0f95648fcd6479ca9a2b5ff6ba179f2685071ba55e6954b8f07a2`.
3. Download this folder's `make-mcporter-config.mjs` and select two saved
   catalog JSON files. The [previous](../../fixtures/previous.json) and
   [current](../../fixtures/current.json) fixtures are synthetic examples.

```sh
node make-mcporter-config.mjs ./extracted-bundle ./previous.json ./current.json > ./giky-mcporter.json
mcporter --config ./giky-mcporter.json list giky-catalog-review --json --no-oauth
mcporter --config ./giky-mcporter.json call giky-catalog-review.compare_catalog_model \
  --args '{"model":"synthetic-product-demo"}' --output json --no-oauth
```

The example shows a base rate changing from `0.250000` to `0.280000`
USD/second. The separate `inspect_catalog_model` tool shows the example's
`0.012000` input-image fee. Both values are synthetic. Use the [Giky API
documentation](https://gikyapi.com/docs/) to obtain a current snapshot
according to your permissions. A saved catalog quote can age.

The [offline verification run](https://github.com/shisan12323/giky-api-desktop-catalog-review/actions/runs/47635287857)
used the exact released archive, listed and called both stdio tools, and verified
that an unknown model reports an error. The integration is an explicit local
configuration for MCPorter.
