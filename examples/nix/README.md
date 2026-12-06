# Use Giky Catalog Review with Nix

The Linux x86-64 flake builds a command-line entry for the published
Giky Catalog Review MCP bundle. It installs the archive at its verified
SHA-256 and runs it with Node.js 22 from the locked nixpkgs revision.

Set GIKY_REVIEW_CURRENT and GIKY_REVIEW_PREVIOUS to your two local Giky JSON
snapshots, then configure your stdio MCP client to run the built
giky-catalog-review-mcp executable. Build it with this command:

    nix build github:shisan12323/giky-api-desktop-catalog-review

Use inspect_catalog_model and compare_catalog_model with a model slug.
The synthetic fixtures in this repository demonstrate a USD 0.25 to
USD 0.28 change, plus a separate input-image fee. The tool checks the
saved currency and model conditions, and rejects unknown models or
oversized snapshots. It reads only the two files you select and makes
no model, provider or network calls during use.

[Giky API product information](https://gikyapi.com/)

[Current API documentation and pricing context](https://gikyapi.com/docs/)
