"""Compatibility entry point. The website build now runs entirely in Node.js."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent

if __name__ == "__main__":
    subprocess.run(["node", str(ROOT / "scripts/build.mjs")], cwd=ROOT, check=True)
