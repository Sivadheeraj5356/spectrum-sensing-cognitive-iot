"""Verify that the interactive figures display the published simulation."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_web_data_matches_results():
    published = json.loads((ROOT / "results/results.json").read_text(encoding="utf-8"))
    script = (ROOT / "web/data.js").read_text(encoding="utf-8").strip()
    assert script.startswith("window.RESULTS=")
    assert json.loads(script.split("=", 1)[1].rstrip(";")) == published
