import json
from pathlib import Path
import subprocess
import sys

from src.services.install import _build_install_plan, _install_git


manifest_path, target_arg = sys.argv[1:]
manifest = json.loads(Path(manifest_path).read_bytes())
target = Path(target_arg)
target.mkdir(parents=True, exist_ok=True)
artifact, = manifest["artifacts"]
assert artifact["kind"] == "git"
spec = artifact["spec"]
assert spec["repo"] == "https://github.com/shisan12323/giky-api-desktop-catalog-review.git"
assert len(spec["ref"]) == 40
assert _build_install_plan(manifest)["artifacts"][0]["kind"] == "git"
result = _install_git(spec, target)
assert result.ok, result.stderr
installed = target / "vendor" / spec["dest"]
base = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=installed, text=True).strip()
assert base == spec["ref"]
assert (target / manifest["runner"]["entry"]).is_file()
subprocess.run(["npm", "install", "--ignore-scripts", "--no-fund", "--no-audit"], cwd=installed, check=True)
print(f"Matrix Hub official git artifact installer materialized pinned commit {base}")
