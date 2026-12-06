from datetime import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


def main(temp: Path, checkout: Path):
    bundle = temp / "mcp-bundle"
    entry = bundle / "server" / "index.mjs"
    manifest_path = checkout / ".github" / "mcpm" / "giky-catalog-review.json"
    manifest_bytes = manifest_path.read_bytes()
    manifest = json.loads(manifest_bytes)
    name = manifest["name"]
    config = Path.home() / ".config" / "mcpm"
    assert not config.exists(), "MCPM verification expects a fresh runner"
    config.mkdir(parents=True)
    seed = {"servers": {name: manifest}, "last_refresh": datetime.now().isoformat()}
    (config / "servers_cache.json").write_text(json.dumps(seed))

    environment = {
        **os.environ,
        "GIKY_REVIEW_ENTRY": str(entry),
        "GIKY_REVIEW_CURRENT": str(checkout / "fixtures" / "current.json"),
        "GIKY_REVIEW_PREVIOUS": str(checkout / "fixtures" / "previous.json"),
        "MCPM_NON_INTERACTIVE": "true",
    }
    executable = temp / "mcpm-source" / ".venv" / "bin" / "mcpm"
    version = subprocess.check_output([str(executable), "--version"], text=True, env=environment)
    print(version.strip(), flush=True)
    assert "2.16.0" in version
    subprocess.run([str(executable), "install", name, "--force"], check=True, timeout=40, env=environment)
    item = json.loads((config / "servers.json").read_text())[name]
    assert Path(item["command"]).name == "node"
    assert item["args"] == [str(entry)]
    assert item["env"]["GIKY_REVIEW_CURRENT"] == environment["GIKY_REVIEW_CURRENT"]
    assert item["env"]["GIKY_REVIEW_PREVIOUS"] == environment["GIKY_REVIEW_PREVIOUS"]
    assert "GIKY_API_KEY" not in item["env"]
    print("MCPM installed the exact one-entry manifest into its isolated config", flush=True)
    print("Manifest SHA-256", hashlib.sha256(manifest_bytes).hexdigest(), flush=True)
    client_script = bundle / "check-mcpm.mjs"
    shutil.copy(checkout / ".github" / "mcpm" / "verify.mjs", client_script)
    subprocess.run(["node", str(client_script), str(executable), name], check=True, timeout=45, env=environment)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
