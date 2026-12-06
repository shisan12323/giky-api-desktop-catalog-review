import { readFile, realpath, stat } from "node:fs/promises";
import { join } from "node:path";

const [bundlePath, previousPath, currentPath] = process.argv.slice(2);
if (process.argv.length !== 5) {
  console.error("Usage: node make-mcporter-config.mjs BUNDLE_DIR PREVIOUS.json CURRENT.json");
  process.exit(2);
}

const bundle = await realpath(bundlePath);
const manifest = JSON.parse(await readFile(join(bundle, "manifest.json"), "utf8"));
if (manifest.name !== "giky-catalog-review" || manifest.server?.entry_point !== "server/index.mjs") {
  throw new Error("Expected the extracted Giky API Catalog Review MCP bundle");
}

async function regularFile(path) {
  const absolute = await realpath(path);
  if (!(await stat(absolute)).isFile()) throw new Error(`Expected a regular file: ${path}`);
  return absolute;
}

console.log(JSON.stringify({
  imports: [],
  mcpServers: {
    "giky-catalog-review": {
      description: "Read and compare saved Giky API catalogs locally",
      command: process.execPath,
      args: [await regularFile(join(bundle, "server", "index.mjs"))],
      env: {
        GIKY_REVIEW_PREVIOUS: await regularFile(previousPath),
        GIKY_REVIEW_CURRENT: await regularFile(currentPath),
      },
    },
  },
}, null, 2));
