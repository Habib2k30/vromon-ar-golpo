#!/usr/bin/env python3
# অ্যাডমিন ড্যাশবোর্ড থেকে করা পোস্ট (content/posts/*.md) থেকে HTML পেজ বানায়।
# প্রতিটি পোস্ট তার ক্যাটাগরির পেজে নিজে নিজে বসে যায়।
import html, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, HEADER, FOOTER, md_to_html

CONTENT = ROOT / "content" / "posts"
OUT = ROOT / "posts"
CATEGORY_SLUG = {
    "জেলা গাইড": "district-guide", "হোটেল ও রিসোর্ট": "hotel-resort",
    "ট্রেনের তথ্য": "train", "ট্রিপ প্ল্যানার": "trip-planner",
    "ভ্রমণ টিপস": "travel-tips", "ঘোষণা": "announcement",
}

def parse_post(path):
    text = path.read_text(encoding="utf-8")
    meta = {}
    if text.startswith("---"):
        head, _, body = text[3:].partition("\n---")
        for ln in head.splitlines():
            m = re.match(r'^(\w+):\s*(.*)$', ln.strip())
            if m:
                meta[m.group(1)] = m.group(2).strip().strip('"').strip("'")
        text = body
    meta.setdefault("title", path.stem)
    meta.setdefault("category", "ভ্রমণ টিপস")
    meta["slug"] = path.stem
    meta["body"] = text.strip()
    return meta

def shell(title, desc, main_html):
    header = HEADER.replace("../", "")
    footer = FOOTER.replace("../", "")
    # posts/ ফোল্ডার থেকে লিংক এক ধাপ ওপরে
    header = header.replace('href="index.html', 'href="../index.html').replace('href="hotels.html', 'href="../hotels.html').replace('href="districts/', 'href="../districts/')
    footer = footer.replace('href="index.html', 'href="../index.html').replace('href="hotels.html', 'href="../hotels.html').replace('href="districts/', 'href="../districts/')
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#0b3d2e">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/style.css"><link rel="stylesheet" href="../css/district.css">
</head><body>
{header}
<main>{main_html}</main>
{footer}
</body></html>"""

def main():
    OUT.mkdir(exist_ok=True)
    posts = [parse_post(p) for p in sorted(CONTENT.glob("*.md"))]
    posts = [p for p in posts if p.get("draft", "false").lower() != "true"]
    posts.sort(key=lambda p: p.get("date", ""), reverse=True)

    for p in posts:
        article, toc, cover = md_to_html(p["body"].splitlines())
        cover_html = ""
        if p.get("cover"):
            credit = html.escape(p.get("cover_credit", ""))
            cover_html = (f'<figure class="guide-cover"><img src="{html.escape(p["cover"])}" alt="{html.escape(p["title"])}" '
                          f'onerror="this.closest(\'figure\').remove()">'
                          + (f"<figcaption><span>{credit}</span></figcaption>" if credit else "") + "</figure>")
        cat_slug = CATEGORY_SLUG.get(p["category"], "travel-tips")
        main_html = f"""
<section class="district-hero" style="background:linear-gradient(145deg,#073325,#12805c)">
<div class="container">
<p class="breadcrumb"><a href="../index.html">হোম</a> › <a href="index.html">পোস্ট</a> › <a href="category-{cat_slug}.html">{html.escape(p['category'])}</a></p>
<h1>{html.escape(p['title'])}</h1>
<p class="district-hero-sub">{html.escape(p.get('description',''))}</p>
<p class="breadcrumb" style="margin-top:12px">✍️ আহসান হাবিব ইমন{(' · ' + html.escape(p['date'])) if p.get('date') else ''}{(' · 📍 ' + html.escape(p['district'])) if p.get('district') else ''}</p>
</div></section>
<div class="container guide-layout" style="grid-template-columns:1fr">
<article class="guide-article" style="margin-inline:auto">
{cover_html}
{article}
<div class="guide-cta"><h2>আমাদের সাথে যুক্ত থাকুন</h2>
<p>নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।</p>
<div class="community-btns">
<a class="btn btn-fb" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-yt" href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">ইউটিউব — <u><b>Habib - The Bangladeshi Traveler</b></u></a>
</div></div>
</article></div>"""
        (OUT / f"{p['slug']}.html").write_text(
            shell(p["title"], p.get("description", p["title"]), main_html), encoding="utf-8")

    def cards(items):
        if not items:
            return '<p class="empty-note">এই ক্যাটাগরিতে এখনো কোনো পোস্ট নেই।</p>'
        return '<div class="card-grid">' + "".join(f"""
<article class="guide-card"><div class="guide-body">
<div class="guide-meta"><span class="chip">{html.escape(p['category'])}</span>{f'<span class="chip">{html.escape(p["date"])}</span>' if p.get('date') else ''}</div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape(p.get('description',''))}</p>
<a class="guide-link" href="{p['slug']}.html">পড়ুন →</a>
</div></article>""" for p in items) + "</div>"

    # সব পোস্টের পেজ
    main_html = f"""
<section class="district-hero" style="background:linear-gradient(145deg,#073325,#12805c)">
<div class="container"><p class="breadcrumb"><a href="../index.html">হোম</a> › পোস্ট</p>
<h1>সব পোস্ট</h1><p class="district-hero-sub">ক্যাটাগরি অনুযায়ী সাজানো ভ্রমণের গল্প, গাইড আর টিপস।</p></div></section>
<section class="section"><div class="container">{cards(posts)}</div></section>"""
    (OUT / "index.html").write_text(shell("সব পোস্ট", "ভ্রমণ আর গল্পের সব পোস্ট", main_html), encoding="utf-8")

    # ক্যাটাগরি পেজ
    for cat, slug in CATEGORY_SLUG.items():
        items = [p for p in posts if p["category"] == cat]
        main_html = f"""
<section class="district-hero" style="background:linear-gradient(145deg,#073325,#12805c)">
<div class="container"><p class="breadcrumb"><a href="../index.html">হোম</a> › <a href="index.html">পোস্ট</a> › {cat}</p>
<h1>{cat}</h1></div></section>
<section class="section"><div class="container">{cards(items)}</div></section>"""
        (OUT / f"category-{slug}.html").write_text(shell(cat, f"{cat} ক্যাটাগরির পোস্ট", main_html), encoding="utf-8")

    print(f"posts built: {len(posts)} (+ index + {len(CATEGORY_SLUG)} category pages)")

if __name__ == "__main__":
    main()
