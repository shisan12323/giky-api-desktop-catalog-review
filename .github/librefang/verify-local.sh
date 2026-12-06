#!/usr/bin/env bash
set -euo pipefail

release=$1
bundle=$2
checkout=$3
slug=giky-catalog-review
catalog="$HOME/.librefang/mcp/catalog"
mkdir -p "$catalog"
cp "$checkout/.github/librefang/$slug.toml" "$catalog/$slug.toml"
export GIKY_REVIEW_ENTRY="$bundle/server/index.mjs"
export GIKY_REVIEW_PREVIOUS="$checkout/fixtures/previous.json"
export GIKY_REVIEW_CURRENT="$checkout/fixtures/current.json"
"$release" --version
"$release" mcp catalog | tee "$HOME/catalog.log"
grep -q "$slug" "$HOME/catalog.log"
"$release" mcp add "$slug"
"$release" mcp list | tee "$HOME/installed.log"
grep -q "$slug" "$HOME/installed.log"
python3 - "$HOME/.librefang/config.toml" "$catalog/$slug.toml" "$HOME/native-installed.json" <<'PY'
import json
from pathlib import Path
import sys
import tomllib

configuration, entry, result = map(Path, sys.argv[1:])
expected = tomllib.loads(entry.read_text())
servers = tomllib.loads(configuration.read_text())["mcp_servers"]
server, = [item for item in servers if item.get("name") == expected["id"]]
assert server["transport"] == expected["transport"], server
assert set(server["env"]) == {item["name"] for item in expected["required_env"]}
assert server["template_id"] == expected["id"]
result.write_text(json.dumps(server))
print("LibreFang installed the pinned local catalog descriptor with all three declared file path variables")
PY
cp "$checkout/.github/librefang/check.mjs" "$bundle/check.mjs"
node "$bundle/check.mjs" "$HOME/native-installed.json"
