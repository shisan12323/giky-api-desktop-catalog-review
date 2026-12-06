#!/usr/bin/env bash
set -euo pipefail

runtime=$1
bundle=$2
work=$3
command="$runtime/node_modules/.bin/mcporter"
config="$work/mcporter.json"
server=giky-catalog-review
args='{"model":"synthetic-product-demo","limit":1}'

node examples/mcporter/make-mcporter-config.mjs \
  "$bundle" "$PWD/fixtures/previous.json" "$PWD/fixtures/current.json" > "$config"
"$command" --version
"$command" --config "$config" list "$server" --json --exit-code --no-oauth > "$work/tools.json"
"$command" --config "$config" call "$server.inspect_catalog_model" --args "$args" --output json --no-oauth > "$work/inspect.json"
"$command" --config "$config" call "$server.compare_catalog_model" --args '{"model":"synthetic-product-demo"}' --output json --no-oauth > "$work/compare.json"
set +e
"$command" --config "$config" call "$server.inspect_catalog_model" --args '{"model":"unknown-model"}' --output json --no-oauth > "$work/unknown.json" 2>"$work/unknown.err"
unknown_status=$?
set -e
python3 - "$work" "$unknown_status" <<'PY'
import json
from pathlib import Path
import sys

work = Path(sys.argv[1])
def read(name):
    return json.loads((work / name).read_bytes())

tools = read("tools.json")
assert {tool["name"] for tool in tools["tools"]} == {"inspect_catalog_model", "compare_catalog_model"}, tools

def payload(name):
    result = read(name)
    assert not result.get("isError"), result
    if "content" in result:
        return json.loads(result["content"][0]["text"])
    return result

inspect = payload("inspect.json")
assert inspect["rows"][0]["amount"] == "0.280000"
assert inspect["rows"][0]["inputImageFee"]["amount"] == "0.012000"
assert inspect["generationAvailable"] is False
compare = payload("compare.json")
assert compare["rows"][0]["previous"]["amount"] == "0.250000"
assert compare["rows"][0]["current"]["amount"] == "0.280000"
assert read("unknown.json")["isError"] is True
assert sys.argv[2] == "1"
print(f"Native MCPorter verified both stdio tools and the unknown-model error (CLI status {sys.argv[2]})")
PY
