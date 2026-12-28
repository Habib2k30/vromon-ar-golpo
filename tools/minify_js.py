#!/usr/bin/env python3
"""JS মিনিফাই — js/<name>.js থেকে js/<name>.min.js (সোর্স পড়ার মতোই থাকে)।
চালান: python3 tools/minify_js.py   (terser লাগবে: npx দিয়ে নিজে নামে)

কীভাবে নিরাপদ থাকে (গতি 2026-12-26):
- tools/js-min-manifest.json-এ প্রতিটি সোর্সের sha256 থাকে।
- tools/build_posts.py-এর seo_finalize শুধু তখনই HTML-এ .min.js বসায়
  যখন সোর্সের hash manifest-এর সঙ্গে মেলে। সোর্স বদলে এই স্ক্রিপ্ট
  আবার না চালালে (বা CI-তে admin পোস্টে ডেটা JS বদলে গেলে) HTML-এ
  আগের মতোই আসল .js যাবে — পুরোনো min কখনো চলবে না।
- তাই JS বদলালেই এই স্ক্রিপ্ট আবার চালানো উচিত, না চালালেও ভাঙবে না।
- মিনিফাই হয় না: admin/post-editor (পাবলিক গতি নয়) আর যেসব ডেটা
  ফাইল শুধু JS থেকে dynamic লোড হয় (search-index/hotels-data ইত্যাদি)।
"""
import hashlib
import json
import os
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = ROOT / "js"
MANIFEST = ROOT / "tools" / "js-min-manifest.json"
TERSER_VERSION = "5.51.4"

# হাতে-লেখা + HTML-এ সরাসরি আসা ডেটা ফাইল (hash মিললেই min চলবে)
MINIFY = [
    "aliases", "animations", "auth", "bandarban-notice", "bd-district-paths",
    "bus", "calculator", "card-lazy", "card-like", "contact",
    "cookie-consent", "emergency", "emergency-data", "emergency-search",
    "en-auto", "en-ui", "explore", "extras", "famous", "food-map",
    "footer-bus", "gallery", "guides-data", "holidays", "hotels", "lang",
    "launch", "main", "map", "map-zoom", "menu", "monthly",
    "notifications", "place-combobox", "place-map", "planner", "popular",
    "popups", "post-rating", "post-share", "profile", "push", "quiz",
    "quiz-data", "quiz-home", "read-strip", "route", "route-data",
    "search", "search-page", "smart-tools", "smart-tools-core",
    "smart-tools-hotels", "smart-tools-voice", "stations-data", "submit",
    "tips", "toc", "travelers", "tools-toggle", "train", "travel-grade",
    "travel-grade-data", "trilingual-search", "upazilas-data",
    "viral-cards", "views", "weather", "where-today", "where-today-data",
] + [f"future{n}-tools" for n in
     (5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20)]


def terser_cmd():
    env = os.environ.get("TERSER_BIN")
    if env:
        return [env]
    return ["npx", "--yes", f"terser@{TERSER_VERSION}"]


def main():
    cmd = terser_cmd()
    manifest = {}
    total_src = total_min = 0
    for name in MINIFY:
        src = JS / f"{name}.js"
        if not src.exists():
            print(f"skip (নেই): {name}.js")
            continue
        out = JS / f"{name}.min.js"
        r = subprocess.run(cmd + [str(src), "-c", "-m", "-o", str(out)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            print(f"FAIL {name}: {r.stderr.strip()[:300]}")
            return 1
        # syntax যাচাই — ভাঙা min যেন কখনো manifest-এ না যায়
        r = subprocess.run(["node", "--check", str(out)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            print(f"SYNTAX FAIL {name}: {r.stderr.strip()[:300]}")
            out.unlink(missing_ok=True)
            return 1
        data = src.read_bytes()
        manifest[name] = hashlib.sha256(data).hexdigest()
        total_src += len(data)
        total_min += out.stat().st_size
        print(f"{name}.min.js {len(data)} -> {out.stat().st_size}")
    MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True) + "\n",
                        encoding="utf-8")
    print(f"মোট {total_src} -> {total_min} bytes, manifest: {MANIFEST}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
