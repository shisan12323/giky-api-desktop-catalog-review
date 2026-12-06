import json
from pathlib import Path
import subprocess
import sys


def verify(temp):
    root = Path(__file__).resolve().parents[1]
    executable = temp / "mcpjam-cli/node_modules/.bin/mcpjam"
    entry = temp / "verified-mcp/server/index.mjs"
    paths = [f"GIKY_REVIEW_{name.upper()}={root / 'fixtures' / (name + '.json')}"
             for name in ("current", "previous")]

    def mcpjam(*args):
        result = subprocess.run([str(executable), "--no-telemetry", *args], cwd=root, capture_output=True, text=True, timeout=25)
        return result

    version = mcpjam("--version")
    assert version.returncode == 0 and "7.1.0" in version.stdout, version
    transport = ["--transport", "stdio", "--command", "node", "--command-args", str(entry),
                 "--format", "json", "-e", *paths]
    listed = mcpjam("tools", "list", *transport)
    assert listed.returncode == 0, listed.stderr
    tools = json.loads(listed.stdout)["tools"]
    assert {tool["name"] for tool in tools} == {"compare_catalog_model", "inspect_catalog_model"}
    for tool in tools:
        assert tool["annotations"]["readOnlyHint"] is True
        assert tool["annotations"]["openWorldHint"] is False

    def invoke(tool, args):
        return mcpjam("tools", "call", "--tool-name", tool, "--tool-args", json.dumps(args), *transport)

    comparison = invoke("compare_catalog_model", {"model": "synthetic-product-demo"})
    assert comparison.returncode == 0, comparison.stderr
    envelope = json.loads(comparison.stdout)
    rates = json.loads(envelope["content"][0]["text"])
    assert [rates["rows"][0][key]["amount"] for key in ("previous", "current")] == ["0.250000", "0.280000"]
    failed = invoke("inspect_catalog_model", {"model": "unknown-model"})
    assert failed.returncode == 1, (failed.returncode, failed.stderr, failed.stdout)
    assert json.loads(failed.stdout)["isError"] is True
    print("MCPJam CLI 7.1.0 verified the two read-only Giky stdio tools, sample rate changes and a tool error with networking disabled.")


if __name__ == "__main__":
    verify(Path(sys.argv[1]))
