#!/usr/bin/env python3
"""CSS মিনিফাই — css/*.css থেকে css/*.min.css বানায় (সোর্স পড়ার মতোই থাকে)।
CSS বদলালে এটা চালাতে হবে: python3 tools/minify_css.py"""
import re, pathlib
for src in pathlib.Path("css").glob("*.css"):
    if src.name.endswith(".min.css"): continue
    s = src.read_text(encoding="utf-8")
    s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"\s*([{}:;,>])\s*", r"\1", s)
    s = s.replace(";}", "}").strip()
    out = src.with_name(src.stem + ".min.css")
    out.write_text(s, encoding="utf-8")
    print(out, len(s))
