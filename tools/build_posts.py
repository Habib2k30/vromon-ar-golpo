#!/usr/bin/env python3
# অ্যাডমিন ড্যাশবোর্ড থেকে করা পোস্ট (content/posts/*.md) থেকে HTML পেজ বানায়।
# প্রতিটি পোস্ট তার ক্যাটাগরির পেজে নিজে নিজে বসে যায়।
import html, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, SITE, ORG, header, footer, md_to_html, seo_tags, breadcrumb_ld, district_card_image, card_img_url, strip_md_links, refresh_district_post_sections
from build_hotel_posts import load_hotels, normalize_tel, english_name, hotel_anchor
from build_divisions import refresh_division_pages

CONTENT = ROOT / "content" / "posts"
OUT = ROOT / "posts"
CATEGORY_SLUG = {
    "জেলা গাইড": "district-guide", "দর্শনীয় স্থান": "sightseeing-place",
    "হোটেল ও রিসোর্ট": "hotel-resort",
    "ট্রেনের তথ্য": "train", "ট্রিপ প্ল্যানার": "trip-planner",
    "ভ্রমণ টিপস": "travel-tips", "ঘোষণা": "announcement",
}

# জেলার নাম -> slug / বিভাগ (অ্যাডমিনে জেলা বাছলে ম্যাপ ও হোটেল পেজে বসানোর জন্য)
DISTRICT_SLUG = {'ঢাকা': 'dhaka', 'গাজীপুর': 'gazipur', 'নারায়ণগঞ্জ': 'narayanganj', 'টাঙ্গাইল': 'tangail', 'কিশোরগঞ্জ': 'kishoreganj', 'মানিকগঞ্জ': 'manikganj', 'মুন্সীগঞ্জ': 'munshiganj', 'নরসিংদী': 'narsingdi', 'ফরিদপুর': 'faridpur', 'গোপালগঞ্জ': 'gopalganj', 'মাদারীপুর': 'madaripur', 'রাজবাড়ী': 'rajbari', 'শরীয়তপুর': 'shariatpur', 'চট্টগ্রাম': 'chattogram', 'কক্সবাজার': 'coxs-bazar', 'বান্দরবান': 'bandarban', 'রাঙ্গামাটি': 'rangamati', 'খাগড়াছড়ি': 'khagrachhari', 'কুমিল্লা': 'cumilla', 'চাঁদপুর': 'chandpur', 'ব্রাহ্মণবাড়িয়া': 'brahmanbaria', 'ফেনী': 'feni', 'নোয়াখালী': 'noakhali', 'লক্ষ্মীপুর': 'lakshmipur', 'খুলনা': 'khulna', 'যশোর': 'jashore', 'কুষ্টিয়া': 'kushtia', 'সাতক্ষীরা': 'satkhira', 'বাগেরহাট': 'bagerhat', 'ঝিনাইদহ': 'jhenaidah', 'মাগুরা': 'magura', 'নড়াইল': 'narail', 'চুয়াডাঙ্গা': 'chuadanga', 'মেহেরপুর': 'meherpur', 'রাজশাহী': 'rajshahi', 'বগুড়া': 'bogura', 'পাবনা': 'pabna', 'সিরাজগঞ্জ': 'sirajganj', 'নওগাঁ': 'naogaon', 'নাটোর': 'natore', 'চাঁপাইনবাবগঞ্জ': 'chapainawabganj', 'জয়পুরহাট': 'joypurhat', 'বরিশাল': 'barishal', 'পটুয়াখালী': 'patuakhali', 'ভোলা': 'bhola', 'বরগুনা': 'barguna', 'পিরোজপুর': 'pirojpur', 'ঝালকাঠি': 'jhalokathi', 'সিলেট': 'sylhet', 'মৌলভীবাজার': 'moulvibazar', 'হবিগঞ্জ': 'habiganj', 'সুনামগঞ্জ': 'sunamganj', 'রংপুর': 'rangpur', 'দিনাজপুর': 'dinajpur', 'কুড়িগ্রাম': 'kurigram', 'গাইবান্ধা': 'gaibandha', 'লালমনিরহাট': 'lalmonirhat', 'নীলফামারী': 'nilphamari', 'পঞ্চগড়': 'panchagarh', 'ঠাকুরগাঁও': 'thakurgaon', 'ময়মনসিংহ': 'mymensingh', 'জামালপুর': 'jamalpur', 'নেত্রকোণা': 'netrokona', 'শেরপুর': 'sherpur'}
DISTRICT_DIVISION = {'ঢাকা': 'ঢাকা', 'গাজীপুর': 'ঢাকা', 'নারায়ণগঞ্জ': 'ঢাকা', 'টাঙ্গাইল': 'ঢাকা', 'কিশোরগঞ্জ': 'ঢাকা', 'মানিকগঞ্জ': 'ঢাকা', 'মুন্সীগঞ্জ': 'ঢাকা', 'নরসিংদী': 'ঢাকা', 'ফরিদপুর': 'ঢাকা', 'গোপালগঞ্জ': 'ঢাকা', 'মাদারীপুর': 'ঢাকা', 'রাজবাড়ী': 'ঢাকা', 'শরীয়তপুর': 'ঢাকা', 'চট্টগ্রাম': 'চট্টগ্রাম', 'কক্সবাজার': 'চট্টগ্রাম', 'বান্দরবান': 'চট্টগ্রাম', 'রাঙ্গামাটি': 'চট্টগ্রাম', 'খাগড়াছড়ি': 'চট্টগ্রাম', 'কুমিল্লা': 'চট্টগ্রাম', 'চাঁদপুর': 'চট্টগ্রাম', 'ব্রাহ্মণবাড়িয়া': 'চট্টগ্রাম', 'ফেনী': 'চট্টগ্রাম', 'নোয়াখালী': 'চট্টগ্রাম', 'লক্ষ্মীপুর': 'চট্টগ্রাম', 'খুলনা': 'খুলনা', 'যশোর': 'খুলনা', 'কুষ্টিয়া': 'খুলনা', 'সাতক্ষীরা': 'খুলনা', 'বাগেরহাট': 'খুলনা', 'ঝিনাইদহ': 'খুলনা', 'মাগুরা': 'খুলনা', 'নড়াইল': 'খুলনা', 'চুয়াডাঙ্গা': 'খুলনা', 'মেহেরপুর': 'খুলনা', 'রাজশাহী': 'রাজশাহী', 'বগুড়া': 'রাজশাহী', 'পাবনা': 'রাজশাহী', 'সিরাজগঞ্জ': 'রাজশাহী', 'নওগাঁ': 'রাজশাহী', 'নাটোর': 'রাজশাহী', 'চাঁপাইনবাবগঞ্জ': 'রাজশাহী', 'জয়পুরহাট': 'রাজশাহী', 'বরিশাল': 'বরিশাল', 'পটুয়াখালী': 'বরিশাল', 'ভোলা': 'বরিশাল', 'বরগুনা': 'বরিশাল', 'পিরোজপুর': 'বরিশাল', 'ঝালকাঠি': 'বরিশাল', 'সিলেট': 'সিলেট', 'মৌলভীবাজার': 'সিলেট', 'হবিগঞ্জ': 'সিলেট', 'সুনামগঞ্জ': 'সিলেট', 'রংপুর': 'রংপুর', 'দিনাজপুর': 'রংপুর', 'কুড়িগ্রাম': 'রংপুর', 'গাইবান্ধা': 'রংপুর', 'লালমনিরহাট': 'রংপুর', 'নীলফামারী': 'রংপুর', 'পঞ্চগড়': 'রংপুর', 'ঠাকুরগাঁও': 'রংপুর', 'ময়মনসিংহ': 'ময়মনসিংহ', 'জামালপুর': 'ময়মনসিংহ', 'নেত্রকোণা': 'ময়মনসিংহ', 'শেরপুর': 'ময়মনসিংহ'}
HOTEL_CATEGORY = "হোটেল ও রিসোর্ট"

def hotels_by_district():
    groups = {}
    try:
        for h in load_hotels():
            groups.setdefault(h["slug"], []).append(h)
    except Exception:
        pass
    return groups

HOTELS_BY_DISTRICT = hotels_by_district()
HOTEL_TYPE_LD = {"হোটেল": "Hotel", "রিসোর্ট": "Resort", "কটেজ": "LodgingBusiness"}

def hotel_itemlist_ld(post):
    """জেলা হোটেল পোস্টে প্রতিটি হোটেলের নাম/ফোন/ঠিকানা structured data হিসেবে,
    যাতে Google-এ "হোটেলের নাম ফোন নম্বর" খুঁজলে পেজটি মিলতে পারে।"""
    if post["category"] != HOTEL_CATEGORY or not post["slug"].endswith("-hotels"):
        return None
    hotels = HOTELS_BY_DISTRICT.get(post["slug"][:-len("-hotels")])
    if not hotels:
        return None
    seen, items = set(), []
    for i, h in enumerate(hotels, 1):
        anchor = hotel_anchor(h, i, seen)
        item = {"@type": HOTEL_TYPE_LD.get(h.get("type", ""), "LodgingBusiness"),
                "name": h["name"],
                "url": f"{SITE}/posts/{post['slug']}#{anchor}"}
        eng = english_name(h["name"])
        if eng:
            item["alternateName"] = eng
        tel = normalize_tel(h.get("tel") or h.get("phone", ""))
        if tel.startswith("+880"):
            item["telephone"] = tel
        address = {"@type": "PostalAddress", "addressCountry": "BD",
                   "addressLocality": h.get("district", ""),
                   "addressRegion": (h.get("division", "") + " বিভাগ").strip()}
        street = h.get("address") or h.get("area", "")
        if street:
            address["streetAddress"] = street
        item["address"] = address
        if h.get("page"):
            item["sameAs"] = h["page"]
        if h.get("maps"):
            item["hasMap"] = h["maps"]
        if h.get("price"):
            item["priceRange"] = h["price"]
        if h.get("star"):
            item["starRating"] = {"@type": "Rating", "ratingValue": h["star"]}
        items.append({"@type": "ListItem", "position": i, "item": item})
    district = hotels[0].get("district", "")
    return {"@context": "https://schema.org", "@type": "ItemList",
            "name": f"{district} হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা",
            "description": post.get("description", ""),
            "numberOfItems": len(items), "itemListElement": items}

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

def shell(title, desc, main_html, path="", prefix="../", current="posts", canonical=None, extra_css="", jsonld=None, og_type="article"):
    url = canonical or f"{SITE}/posts/{path}"
    seo = seo_tags(title, desc, url, og_type, jsonld)
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="canonical" href="{url}">
{seo}
<link rel="icon" href="{prefix}images/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{prefix}css/style.min.css?v=20261216s"><link rel="stylesheet" href="{prefix}css/district.min.css?v=20261216s">{extra_css}
</head><body>
{header(prefix, current)}
<main>{main_html}</main>
{footer(prefix)}
</body></html>"""

def hotel_info_box(p):
    """অ্যাডমিন থেকে করা হোটেল পোস্টেও জেলা গাইডের যাতায়াত/দর্শনীয় স্থানের লিংক বসে।"""
    if p["category"] != HOTEL_CATEGORY or not p.get("district"):
        return ""
    if "কিভাবে যাবেন" in p["body"]:
        return ""
    slug = DISTRICT_SLUG.get(p["district"])
    if not slug:
        return ""
    d = html.escape(p["district"])
    return (f'<div class="guide-cta"><h2>কিভাবে যাবেন ও কি কি দেখবেন</h2>'
            f'<p>{d} যাওয়ার রুট, ভাড়া, দর্শনীয় স্থান আর খরচের হিসাব জেলা গাইডে পাবেন।</p>'
            f'<div class="community-btns"><a class="btn btn-primary" href="../districts/{slug}">{d} জেলা গাইড পড়ুন →</a>'
            f'<a class="btn btn-outline" href="../hotels">সব এলাকার হোটেল পোস্ট</a></div></div>')

def post_card_image(p):
    """কার্ডের ছবি + ভাঙা হলে জেলার ছবি (fallback)। ক্রেডিট কার্ডে দেখানো হয় না।"""
    img = card_img_url(p["cover"]) if p.get("cover") else ""
    if not img:
        m = re.search(r'!\[[^\]]*\]\((https?://[^)\s]+)\)', p["body"])
        if m: img = card_img_url(m.group(1))
    if not img and p.get("district") and DISTRICT_SLUG.get(p["district"]):
        img, _ = district_card_image(DISTRICT_SLUG[p["district"]])
    fb_slug = DISTRICT_SLUG.get(re.sub(r"\s*\(.*?\)\s*$", "", p.get("district", "")).strip())
    if not fb_slug:
        fb_slug = next((v for v in DISTRICT_SLUG.values() if p["slug"].startswith(v)), "dhaka")
    fb_img, _ = district_card_image(fb_slug)
    if not img: img = fb_img
    onerror = f"this.onerror=null;this.src='{fb_img}'" if fb_img and fb_img != img else "this.remove()"
    return img, onerror

def read_strip(pool, prefix, strip_no, per_strip=6):
    """'পড়ে দেখুন' অনুভূমিক স্ট্রিপ — জনপ্রিয় পোস্টের ছোট কার্ড, স্ক্রলযোগ্য।
    strip_no অনুযায়ী বাছাই ঘোরে, তাই প্রতি স্ট্রিপে আলাদা পোস্ট আসে।"""
    if not pool:
        return ""
    start = (strip_no * per_strip) % len(pool)
    picks = [pool[(start + i) % len(pool)] for i in range(min(per_strip, len(pool)))]
    cards = []
    for p in picks:
        img, onerror = post_card_image(p)
        thumb = (f'<span class="read-mini-thumb">'
                 + (f'<img src="{html.escape(img)}" alt="" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + '</span>')
        cards.append(f"""
<a class="read-mini" href="{prefix}{p['slug']}">
<span class="read-mini-body"><span class="read-mini-cat">{html.escape(p['category'])}</span>
<span class="read-mini-title">{html.escape(p['title'])}</span>
<span class="read-mini-pill">পড়ুন</span></span>{thumb}</a>""")
    return f"""
<section class="read-strip" aria-label="পড়ে দেখুন">
<div class="read-strip-head"><h2>পড়ে দেখুন</h2>
<div class="read-strip-arrows"><button type="button" class="read-arrow" data-read-prev aria-label="আগের পোস্টগুলো দেখুন">‹</button><button type="button" class="read-arrow" data-read-next aria-label="পরের পোস্টগুলো দেখুন">›</button></div></div>
<div class="read-strip-track">{''.join(cards)}</div>
</section>"""

def post_cards(items, prefix="", strip_pool=None):
    """পোস্ট কার্ডের গ্রিড; prefix: posts/ থেকে হলে "", রুট থেকে হলে "posts/"
    strip_pool দিলে প্রতি ৬টি কার্ডের পর 'পড়ে দেখুন' স্ট্রিপ বসে।"""
    if not items:
        return '<p class="empty-note">এই ক্যাটাগরিতে এখনো কোনো পোস্ট নেই।</p>'
    out = []
    for p in items:
        div = DISTRICT_DIVISION.get(p.get("district", ""), "")
        search = html.escape(f"{p['title']} {p.get('district','')} {div} {p['category']}")
        chips = f'<span class="chip">{html.escape(p["category"])}</span>'
        if p.get("district"):
            chips += f'<span class="chip">📍 {html.escape(p["district"])}</span>'
        if p.get("date"):
            chips += f'<span class="chip">{html.escape(p["date"])}</span>'
        img, onerror = post_card_image(p)
        place = p.get("district") or p["category"]
        thumb = (f'<a class="guide-thumb" href="{prefix}{p["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(p["title"])}" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + f'<span class="place">{html.escape(place)}</span>'
                 + '</a>')
        out.append(f"""
<article class="guide-card post-card" data-division="{html.escape(div)}" data-district="{html.escape(p.get('district',''))}" data-search="{search}">{thumb}<div class="guide-body">
<div class="guide-meta">{chips}</div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape(p.get('description',''))}</p>
<a class="guide-link" href="{prefix}{p['slug']}">পড়ুন →</a>
</div></article>""")
    if not strip_pool:
        return '<div class="card-grid">' + "".join(out) + "</div>"
    # প্রতি ৬টি কার্ডের পর পূর্ণ-প্রস্থের 'পড়ে দেখুন' স্ট্রিপ (শেষে নয়)
    parts, strip_no = [], 0
    for i in range(0, len(out), 6):
        parts.append('<div class="card-grid">' + "".join(out[i:i + 6]) + "</div>")
        if i + 6 < len(out):
            parts.append(read_strip(strip_pool, prefix, strip_no))
            strip_no += 1
    script_prefix = "../" if prefix == "" else ""
    parts.append(f'<script src="{script_prefix}js/read-strip.js?v=20261216n" defer></script>')
    return "".join(parts)

def hero(crumb, title, sub=""):
    return f"""
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#7c2d12)">
<div class="container"><p class="breadcrumb">{crumb}</p>
<h1>{title}</h1>{f'<p class="district-hero-sub">{sub}</p>' if sub else ''}</div></section>"""



BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
def bn_num(n): return str(n).translate(BN_DIGITS)
def update_hero_stats(posts):
    """হোমপেজের হিরো সংখ্যা পোস্ট থেকে নিজে নিজে বসে — নতুন পোস্টে বাড়ে।"""
    idx = ROOT / "index.html"
    if not idx.exists(): return
    districts = {re.sub(r"\s*\(.*?\)\s*$", "", p["district"]).strip() for p in posts if p.get("district")}
    divisions = {DISTRICT_DIVISION[d] for d in districts if d in DISTRICT_DIVISION}
    hotels = 0
    data = ROOT / "js" / "hotels-data.js"
    if data.exists(): hotels = data.read_text(encoding="utf-8").count('"slug":')
    stats = (f'<ul class="hero-stats">'
             f'<li><strong>{bn_num(len(districts))}</strong><span>জেলার গাইড</span></li>'
             f'<li><strong>{bn_num(len(divisions))}</strong><span>বিভাগ</span></li>'
             f'<li><strong data-stat="posts">{bn_num(len(posts))}</strong><span>পোস্ট</span></li>'
             f'<li><strong>{bn_num(hotels)}</strong><span>হোটেল ও রিসোর্ট</span></li></ul>')
    text = idx.read_text(encoding="utf-8")
    text2 = re.sub(r'<ul class="hero-stats">.*?</ul>', stats, text, count=1, flags=re.S)
    if text2 != text: idx.write_text(text2, encoding="utf-8")
    print(f"hero stats: {len(districts)} districts, {len(divisions)} divisions, {len(posts)} posts, {hotels} hotels")

def main():
    OUT.mkdir(exist_ok=True)
    posts = [parse_post(p) for p in sorted(CONTENT.glob("*.md"))]
    posts = [p for p in posts if p.get("draft", "false").lower() != "true"]
    posts.sort(key=lambda p: p.get("date", ""), reverse=True)

    for p in posts:
        article, toc, cover = md_to_html(p["body"].splitlines())
        cover_html = ""
        if p.get("cover"):
            credit = html.escape(strip_md_links(p.get("cover_credit", "")))
            cover_html = (f'<figure class="guide-cover"><img src="{html.escape(p["cover"])}" alt="{html.escape(p["title"])}" fetchpriority="high" decoding="async" '
                          f'onerror="this.closest(\'figure\').remove()">'
                          + (f"<figcaption><span>{credit}</span></figcaption>" if credit else "") + "</figure>")
        cat_slug = CATEGORY_SLUG.get(p["category"], "travel-tips")
        main_html = f"""
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#7c2d12)">
<div class="container">
<p class="breadcrumb"><a href="../">হোম</a> › <a href="./">ভ্রমণ পোস্ট</a> › <a href="category-{cat_slug}">{html.escape(p['category'])}</a></p>
<h1>{html.escape(p['title'])}</h1>
<p class="district-hero-sub">{html.escape(p.get('description',''))}</p>
<p class="breadcrumb" style="margin-top:12px">✍️ আহসান হাবিব ইমন{(' · ' + html.escape(p['date'])) if p.get('date') else ''}{(' · 📍 ' + html.escape(p['district'])) if p.get('district') else ''}</p>
</div></section>
<div class="container guide-layout" style="grid-template-columns:1fr">
<article class="guide-article" style="margin-inline:auto">
{cover_html}
{article}
{hotel_info_box(p)}
<div class="guide-cta"><h2>আমাদের সাথে যুক্ত থাকুন</h2>
<p>নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।</p>
<div class="community-btns">
<a class="btn btn-fb" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-yt" href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">ইউটিউব — <u><b>Habib - The Bangladeshi Traveler</b></u></a>
</div></div>
</article></div>"""
        post_ld = [{"@context": "https://schema.org", "@type": "BlogPosting",
                    "headline": p["title"], "description": p.get("description", p["title"]),
                    "url": f"{SITE}/posts/{p['slug']}", "inLanguage": "bn",
                    "author": {"@type": "Person", "name": "আহসান হাবিব ইমন"},
                    "publisher": ORG,
                    **({"datePublished": p["date"]} if p.get("date") else {})},
                   breadcrumb_ld([("হোম", SITE + "/"), ("ভ্রমণ পোস্ট", SITE + "/posts/"),
                                  (p["category"], f"{SITE}/posts/category-{cat_slug}"),
                                  (p["title"], f"{SITE}/posts/{p['slug']}")])]
        hotel_ld = hotel_itemlist_ld(p)
        if hotel_ld:
            post_ld.append(hotel_ld)
        (OUT / f"{p['slug']}.html").write_text(
            shell(p["title"], p.get("description", p["title"]), main_html, p["slug"], jsonld=post_ld),
            encoding="utf-8")

    travel = [p for p in posts if p["category"] != HOTEL_CATEGORY]
    hotel_posts = [p for p in posts if p["category"] == HOTEL_CATEGORY]
    popular = [p for p in posts if p.get("popular", "").lower() == "true"]

    # ভ্রমণ পোস্ট পেজ — হোটেল পোস্ট বাদে বাকি সব; হোটেলের আলাদা সেকশন লিংক
    main_html = hero('<a href="../">হোম</a> › ভ্রমণ পোস্ট', "ভ্রমণ পোস্ট",
                     "জেলা গাইড, ভ্রমণের গল্প আর টিপস — ক্যাটাগরি অনুযায়ী সাজানো।") + f"""
<section class="section"><div class="container">{post_cards(travel, strip_pool=[p for p in popular if p["category"] != HOTEL_CATEGORY] or travel)}
<div class="hotel-post-banner" style="margin-top:28px"><div><h2>হোটেল ও রিসোর্টের পোস্ট</h2>
<p>এলাকা অনুযায়ী হোটেলের তালিকা আলাদা পেজে সাজানো আছে।</p></div>
<a class="btn btn-primary" href="../hotels">হোটেল পোস্ট দেখুন →</a></div>
</div></section>"""
    (OUT / "index.html").write_text(
        shell("ভ্রমণ পোস্ট", "ভ্রমণ আর গল্পের ভ্রমণ পোস্ট — জেলা গাইড, গল্প আর টিপস", main_html, "",
              og_type="website",
              jsonld=[{"@context": "https://schema.org", "@type": "Blog", "name": "ভ্রমণ পোস্ট",
                       "url": SITE + "/posts/", "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"), ("ভ্রমণ পোস্ট", SITE + "/posts/")])]),
        encoding="utf-8")

    # ক্যাটাগরি পেজ
    for cat, slug in CATEGORY_SLUG.items():
        items = [p for p in posts if p["category"] == cat]
        main_html = hero(f'<a href="../">হোম</a> › <a href="./">ভ্রমণ পোস্ট</a> › {cat}', cat) + f"""
<section class="section"><div class="container">{post_cards(items, strip_pool=popular or posts)}</div></section>"""
        (OUT / f"category-{slug}.html").write_text(
            shell(cat, ("জেলা অনুযায়ী হোটেল ও রিসোর্টের পোস্ট — হোটেলের নাম, ঠিকানা, ফোন নম্বর ও আনুমানিক ভাড়াসহ।"
                        if cat == HOTEL_CATEGORY else f"{cat} ক্যাটাগরির পোস্ট — ভ্রমণ আর গল্প"),
                  main_html, f"category-{slug}",
                  og_type="website",
                  jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage", "name": cat,
                           "url": f"{SITE}/posts/category-{slug}", "inLanguage": "bn", "publisher": ORG},
                          breadcrumb_ld([("হোম", SITE + "/"), ("ভ্রমণ পোস্ট", SITE + "/posts/"),
                                         (cat, f"{SITE}/posts/category-{slug}")])]),
            encoding="utf-8")

    # হোটেল ও রিসোর্ট পেজ — অ্যাডমিনে হোটেল ক্যাটাগরির পোস্ট করলেই এখানে কার্ড বসে
    divisions = sorted({DISTRICT_DIVISION.get(p.get("district", ""), "") for p in hotel_posts} - {""})
    div_options = "".join(f'<option value="{html.escape(d)}">{html.escape(d)} বিভাগ</option>' for d in divisions)
    main_html = hero('<a href="./">হোম</a> › হোটেল ও রিসোর্ট', "🏨 হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা",
                     "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্ট — নাম, ঠিকানা, ফোন নম্বর (phone number) আর আনুমানিক ভাড়াসহ। হোটেলের নাম লিখে খুঁজুন, বা জেলার কার্ডে ক্লিক করে সেই এলাকার সব হোটেল দেখুন।") + f"""
<section class="section"><div class="container">
<div class="hotel-filters"><div class="filter-search">
<label class="sr-only" for="hotelSearch">হোটেল, জেলা বা এলাকা খুঁজুন</label>
<input id="hotelSearch" type="search" placeholder="🔍 হোটেলের নাম, জেলা বা এলাকা লিখুন…" autocomplete="off"></div>
<div class="filter-controls"><label>বিভাগ
<select id="divisionSelect"><option value="">সব বিভাগ</option>{div_options}</select></label>
<label>জেলা
<select id="districtSelect"><option value="">সব জেলা</option></select></label>
<label>আনুমানিক ভাড়া (প্রতি রাত)
<select id="budgetSelect"><option value="">সব বাজেট</option><option value="0-1000">৳১,০০০-এর নিচে</option><option value="1000-2000">৳১,০০০–২,০০০</option><option value="2000-4000">৳২,০০০–৪,০০০</option><option value="4000-8000">৳৪,০০০–৮,০০০</option><option value="8000-">৳৮,০০০+</option></select></label>
<label>ভাড়া অনুযায়ী সাজান
<select id="sortSelect"><option value="">সাধারণ ক্রম</option><option value="low">ভাড়া কম → বেশি</option><option value="high">ভাড়া বেশি → কম</option></select></label></div>
<p class="filter-note">ভাড়া আনুমানিক, যাচাই করে নিন। যেসব হোটেলের ভাড়া জানা নেই, বাজেট ফিল্টার বাছলে সেগুলো দেখানো হবে না — ভাড়া জানতে কল করুন। ★ চিহ্ন শুধু যাচাই করা তারকা-মানের হোটেলেই দেওয়া হয়েছে।</p></div>
<p class="hotel-count" id="hotelCount" aria-live="polite"></p>
<div id="hotelResults"></div>
<div id="hotelGrid">{post_cards(hotel_posts, prefix="posts/")}</div>
<p class="empty-note" id="hotelEmpty" hidden>এই নামে কোনো হোটেল পাওয়া যায়নি। অন্য নাম বা জেলা দিয়ে খুঁজুন।</p>
<div class="hotel-note"><h2>বুকিংয়ের আগে মনে রাখুন</h2><ul>
<li>ভাড়াগুলো আনুমানিক — মৌসুম, সাপ্তাহিক ছুটি ও রুমের ধরন অনুযায়ী বদলাতে পারে। বুকিংয়ের আগে ফোনে ভাড়া ও সুবিধা যাচাই করে নিন।</li>
<li>অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিশ্চিত হোন। ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠাতে সতর্ক থাকুন।</li>
<li>শীতের মৌসুম ও লম্বা ছুটিতে জনপ্রিয় জায়গার হোটেল আগেই ভরে যায় — আগেভাগে বুকিং করুন।</li></ul></div>
<div class="hotel-cta"><h2>আপনার হোটেল বা রিসোর্ট তালিকায় যোগ করতে চান?</h2>
<p>হোটেলের নাম, জেলা, এলাকা, ভাড়া আর ফোন নম্বর আমাদের ফেসবুক গ্রুপে পাঠান — যাচাই করে তালিকায় যোগ করা হবে।</p>
<a class="btn btn-primary" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপে জানান</a></div>
</div></section>
<script src="js/hotels-data.js" defer></script>
<script src="js/hotels.js" defer></script>"""
    (ROOT / "hotels.html").write_text(
        shell("হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা — ৬৪ জেলা",
              "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর (phone number) ও আনুমানিক ভাড়া — কক্সবাজার, সেন্ট মার্টিন, সিলেট, শ্রীমঙ্গল, বান্দরবানসহ সব এলাকা। হোটেলের নাম লিখে খুঁজুন।",
              main_html, prefix="", current="hotels",
              canonical="https://habib2k30.github.io/vromon-ar-golpo/hotels",
              extra_css='<link rel="stylesheet" href="css/hotels.min.css?v=20261216s">', og_type="website",
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা — ৬৪ জেলা",
                       "description": "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর ও আনুমানিক ভাড়া।",
                       "url": SITE + "/hotels", "inLanguage": "bn", "publisher": ORG,
                       "mainEntity": {"@type": "ItemList",
                                      "name": "জেলা অনুযায়ী হোটেল ও রিসোর্টের তালিকা",
                                      "numberOfItems": len(hotel_posts),
                                      "itemListElement": [
                                          {"@type": "ListItem", "position": i + 1,
                                           "name": hp["title"],
                                           "url": f"{SITE}/posts/{hp['slug']}"}
                                          for i, hp in enumerate(hotel_posts)]}},
                      breadcrumb_ld([("হোম", SITE + "/"), ("হোটেল ও রিসোর্ট", SITE + "/hotels")])]),
        encoding="utf-8")

    # জনপ্রিয় গাইড পেজ — হাতে বাছাই করা তালিকা + অ্যাডমিনে "জনপ্রিয়" চিহ্নিত পোস্ট
    main_html = hero('<a href="./">হোম</a> › জনপ্রিয় গাইড', "⭐ জনপ্রিয় গাইড",
                     "পাঠকদের সবচেয়ে পছন্দের ভ্রমণ গাইডগুলো এক জায়গায়। কার্ডে ক্লিক করলেই সেই গাইডের আলাদা পেজ খুলবে।") + f"""
<section class="section"><div class="container">
<div class="card-grid" id="popularGrid"></div>
<h2 style="margin:36px 0 18px">আরও জনপ্রিয় পোস্ট</h2>
{post_cards(popular, prefix="posts/") if popular else '<p class="empty-note">শীঘ্রই আরও জনপ্রিয় পোস্ট যোগ হবে।</p>'}
</div></section>
<script src="js/guides-data.js?v=20261216s" defer></script>
<script src="js/popular.js?v=20261216s" defer></script>"""
    (ROOT / "popular.html").write_text(
        shell("জনপ্রিয় গাইড — পাঠকদের পছন্দের ভ্রমণ গাইড",
              "ভ্রমণ আর গল্পের জনপ্রিয় ভ্রমণ গাইড — কক্সবাজার, শ্রীমঙ্গল, সুন্দরবন, কুয়াকাটা, বান্দরবান, সিলেটসহ পাঠকদের পছন্দের গাইড।",
              main_html, prefix="", current="",
              canonical="https://habib2k30.github.io/vromon-ar-golpo/popular", og_type="website",
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "জনপ্রিয় গাইড — পাঠকদের পছন্দের ভ্রমণ গাইড",
                       "url": SITE + "/popular", "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"), ("জনপ্রিয় গাইড", SITE + "/popular")])]),
        encoding="utf-8")

    # পোস্ট ইনডেক্স — ম্যাপের প্যানেল জেলা অনুযায়ী পোস্ট দেখাতে ব্যবহার করে
    index = {}
    for p in posts:
        slug = DISTRICT_SLUG.get(re.sub(r"\s*\(.*?\)\s*$", "", p.get("district", "")).strip())
        if slug:
            index.setdefault(slug, []).append(
                {"title": p["title"], "url": f"posts/{p['slug']}", "category": p["category"]})
    (ROOT / "js" / "posts-index.js").write_text(
        "// অ্যাডমিন পোস্টের জেলা-ভিত্তিক ইনডেক্স — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না" + chr(10)
        + "window.POSTS_INDEX = " + json.dumps(index, ensure_ascii=False) + ";" + chr(10), encoding="utf-8")

    # sitemap — সব পেজ, clean URL
    base = "https://habib2k30.github.io/vromon-ar-golpo"
    urls = [base + "/"]
    for f in sorted(ROOT.glob("*.html")):
        if f.name not in ("index.html",) and not f.name.startswith("preview"):
            urls.append(f"{base}/{f.stem}")
    urls.append(f"{base}/districts/")
    urls += [f"{base}/districts/{f.stem}" for f in sorted((ROOT / "districts").glob("*.html")) if f.name != "index.html"]
    if (ROOT / "divisions").exists():
        urls.append(f"{base}/divisions/")
        urls += [f"{base}/divisions/{f.stem}" for f in sorted((ROOT / "divisions").glob("*.html")) if f.name != "index.html"]
    urls.append(f"{base}/posts/")
    urls += [f"{base}/posts/{f.stem}" for f in sorted(OUT.glob("*.html")) if f.name != "index.html"]
    import datetime
    today = datetime.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>" for u in urls]
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")

    refresh_district_post_sections()
    refresh_division_pages()
    update_hero_stats(posts)
    print(f"posts built: {len(posts)} (travel {len(travel)}, hotel {len(hotel_posts)}, popular {len(popular)}; + hotels.html, popular.html, posts-index, sitemap)")

if __name__ == "__main__":
    main()
