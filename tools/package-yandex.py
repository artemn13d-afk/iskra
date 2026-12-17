#!/usr/bin/env python3
"""Build a Yandex Games draft ZIP from the same game as GitHub Pages."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", nargs="?", default="Iskra-Linii-vremeni-Yandex.zip")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
marker = "<script>"
if marker not in html or '<meta name="iskra-yandex">' in html:
    raise SystemExit("Expected the GitHub Pages entry point, without the SDK loader.")
html = html.replace(marker, '<meta name="iskra-yandex"><script src="/sdk.js"></script><script>', 1)
with ZipFile(args.output, "w", ZIP_DEFLATED) as archive:
    archive.writestr("index.html", html)
    for asset in sorted(root.rglob("*")):
        if not asset.is_file():
            continue
        rel = asset.relative_to(root)
        if rel.parts[0] == "tools" or any(part.startswith(".") for part in rel.parts):
            continue
        if asset.suffix.lower() in {".webp", ".png", ".js", ".svg", ".oggpack", ".pcm8"}:
            archive.write(asset, rel.as_posix())
print(args.output)
