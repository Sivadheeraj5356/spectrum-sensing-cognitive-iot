"""Regenerate the offline dashboard data from the published simulation JSON."""
from pathlib import Path
import json

if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    result = json.loads((root / "results/results.json").read_text(encoding="utf-8"))
    text = json.dumps(result, allow_nan=False, separators=(",", ":"))
    (root / "web/data.js").write_text("window.RESULTS=" + text + ";\n", encoding="utf-8")
