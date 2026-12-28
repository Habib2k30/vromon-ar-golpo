#!/usr/bin/env python3
"""Zip বানানোর আগে admin-edit sync সতর্কতা (audit 2026-12-28)।

Admin panel-এ edit করলে তা GitHub repo-তে commit হয়, কিন্তু local
source-এ নিজে থেকে আসে না। পুরনো local source দিয়ে slim zip
upload করলে সেই admin edit মুছে যেতে পারে।

ব্যবহার: python3 tools/check_admin_sync.py [দিন]
- শেষ N দিনে (default 3) বদলানো local content/posts/*.md দেখায়
- zip-এর চেয়ে নতুন .md থাকলে সতর্ক করে
- মনে করিয়ে দেয়: admin-এ সম্প্রতি edit করে থাকলে আগে সেই পোস্টের
  লেখা local .md-তে মিলিয়ে নিন, তারপর zip বানান।
"""
import pathlib, sys, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
days = float(sys.argv[1]) if len(sys.argv) > 1 else 3
cutoff = time.time() - days * 86400
posts = sorted((ROOT / "content" / "posts").glob("*.md"),
               key=lambda p: p.stat().st_mtime, reverse=True)
recent = [p for p in posts if p.stat().st_mtime >= cutoff]
print(f"মোট পোস্ট source: {len(posts)}; শেষ {days:g} দিনে বদলানো: {len(recent)}")
for p in recent[:30]:
    print(" ", time.strftime("%Y-%m-%d %H:%M", time.localtime(p.stat().st_mtime)), p.name)
zipf = ROOT / "site-upload.zip"
if zipf.exists():
    newer = [p for p in posts if p.stat().st_mtime > zipf.stat().st_mtime]
    print(f"site-upload.zip-এর চেয়ে নতুন .md: {len(newer)}")
    for p in newer[:30]:
        print("  !", p.name)
print("সতর্কতা: admin panel-এ সম্প্রতি কোনো পোস্ট edit করে থাকলে,")
print("zip upload-এর আগে সেই edit local content/posts/<slug>.md-তে")
print("মিলিয়ে নিন — না হলে zip-এর পুরনো লেখা admin edit মুছে দেবে।")
print("Unzip-এর পর অবশ্যই Build and deploy চালাতে হবে (slim zip-এ")
print("generated posts/en HTML থাকে না)।")
