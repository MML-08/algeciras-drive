"""Shared locations for the data pipeline. Generated modules live in src/data."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "data"
RAW = ROOT / "raw.json"


def read_module(name):
    """Parse the JSON payload of a generated `export const NAME=...;` module."""
    text = (DATA / name).read_text(encoding="utf-8")
    return json.loads(text[text.index("=") + 1:].rstrip().rstrip(";"))
