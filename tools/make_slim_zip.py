#!/usr/bin/env python3
"""Slim upload zip: generated posts/en HTML বাদ (CI rebuild বানায়),
আর source-only ফাইল (tools/, _headers, README.md, .htaccess,
firestore.rules) deploy zip-এ নয় (audit 2026-12-25)।
ব্যবহার: python3 tools/make_slim_zip.py [output.zip]"""
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "site-upload.zip"
EXCLUDE_DIRS = {".git", ".github", "_site", "__pycache__"}
# tools/ zip-এ থাকে (CI builder লাগে); শুধু firestore.rules বাদ
EXCLUDE_FILES = {"_headers", "README.md", ".htaccess", "firestore.rules",
                 "HOTEL-SOURCES.md", "RESEARCH-unseenbangladesh.md",
                 "COPYRIGHT.md",
                 "tools/firestore.rules",
                 "site-upload.zip", "vromon-ar-golpo-website.zip"}


def excluded(rel: pathlib.Path) -> bool:
    if any(part in EXCLUDE_DIRS for part in rel.parts):
        return True
    if rel.name in EXCLUDE_FILES or rel.as_posix() in EXCLUDE_FILES or rel.suffix == ".zip":
        return True
    # generated HTML — CI-এর Build and deploy আবার বানায়
    if rel.parts[0] in ("posts", "en") and rel.suffix == ".html":
        return True
    return False


def main():
    n = 0
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(ROOT.rglob("*")):
            if not f.is_file():
                continue
            rel = f.relative_to(ROOT)
            if excluded(rel):
                continue
            z.write(f, rel.as_posix())
            n += 1
    print(f"{OUT}: {n} files, {OUT.stat().st_size} bytes")


if __name__ == "__main__":
    main()
