#!/usr/bin/env python3
# IndexNow ping — নতুন/বদলানো পেজ Bing/Yandex-কে সঙ্গে সঙ্গে জানানো।
# ব্যবহার: python3 tools/indexnow_ping.py [URL ...]
# URL না দিলে sitemap-এর সব URL পাঠায় (প্রথমবার/বড় বদলের পর)।
# নোট: Google IndexNow ব্যবহার করে না — Google-এর জন্য Search Console-এ
# sitemap জমা দেওয়াই উপায় (https://search.google.com/search-console →
# Sitemaps → sitemap.xml)। জোর করে Google index করানো যায় না।
import json, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOST = "vromonargolpo.com"
KEY = "18396716c2104edfa230c99c332b6afe"

def main():
    urls = sys.argv[1:]
    if not urls:
        sm = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
        urls = re.findall(r"<loc>(.*?)</loc>", sm)
    urls = [u for u in urls if u.startswith(f"https://{HOST}/") or u == f"https://{HOST}/"]
    if not urls:
        print("কোনো URL নেই"); return 1
    for i in range(0, len(urls), 10000):
        batch = urls[i:i + 10000]
        payload = json.dumps({
            "host": HOST, "key": KEY,
            "keyLocation": f"https://{HOST}/{KEY}.txt",
            "urlList": batch,
        }).encode()
        req = urllib.request.Request(
            "https://api.indexnow.org/indexnow", data=payload,
            headers={"Content-Type": "application/json; charset=utf-8"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                print(f"IndexNow: {len(batch)} URL পাঠানো হয়েছে, HTTP {r.status}")
        except Exception as e:
            print(f"IndexNow ব্যর্থ: {e}")
            return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
