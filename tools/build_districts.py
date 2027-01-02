#!/usr/bin/env python3
# ভ্রমণ আর গল্প — ৬৪ জেলার পেজ তৈরি
# তৈরি ড্রাফট (~/workspace/<district>-travel-guide-draft.md) থেকে HTML পেজ বানায়।
# এডিটরের নোট (যাচাই নোট, ছবির পরিকল্পনা) পেজে যায় না।
import datetime, html, pathlib, re, sys
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent      # vromon-ar-golpo-site/
WS = ROOT.parent                                            # ~/workspace
OUT = ROOT / "districts"
TOP10 = "../popular"  # সেরা জায়গার তালিকা এখন এই সাইটের জনপ্রিয় গাইড পেজে

# slug, বাংলা নাম, বিভাগ, ড্রাফট ফাইল (না থাকলে None)
DISTRICTS = [
    ("dhaka","ঢাকা","ঢাকা","dhaka"),("gazipur","গাজীপুর","ঢাকা","gazipur"),
    ("narayanganj","নারায়ণগঞ্জ","ঢাকা","sonargaon-panam-nagar"),("tangail","টাঙ্গাইল","ঢাকা","tangail"),
    ("kishoreganj","কিশোরগঞ্জ","ঢাকা","kishoreganj"),("manikganj","মানিকগঞ্জ","ঢাকা","manikganj"),
    ("munshiganj","মুন্সীগঞ্জ","ঢাকা","munshiganj"),("narsingdi","নরসিংদী","ঢাকা","narsingdi"),
    ("faridpur","ফরিদপুর","ঢাকা","faridpur"),("gopalganj","গোপালগঞ্জ","ঢাকা","gopalganj"),
    ("madaripur","মাদারীপুর","ঢাকা","madaripur"),("rajbari","রাজবাড়ী","ঢাকা","rajbari"),
    ("shariatpur","শরীয়তপুর","ঢাকা","shariatpur"),
    ("chattogram","চট্টগ্রাম","চট্টগ্রাম","chattogram"),("coxs-bazar","কক্সবাজার","চট্টগ্রাম","coxs-bazar"),
    ("bandarban","বান্দরবান","চট্টগ্রাম","bandarban"),("rangamati","রাঙ্গামাটি","চট্টগ্রাম","rangamati"),
    ("khagrachhari","খাগড়াছড়ি","চট্টগ্রাম","khagrachhari"),("cumilla","কুমিল্লা","চট্টগ্রাম","cumilla"),
    ("chandpur","চাঁদপুর","চট্টগ্রাম","chandpur"),("brahmanbaria","ব্রাহ্মণবাড়িয়া","চট্টগ্রাম","brahmanbaria"),
    ("feni","ফেনী","চট্টগ্রাম","feni"),("noakhali","নোয়াখালী","চট্টগ্রাম","noakhali"),
    ("lakshmipur","লক্ষ্মীপুর","চট্টগ্রাম","lakshmipur"),
    ("khulna","খুলনা","খুলনা","khulna"),("jashore","যশোর","খুলনা","jashore"),
    ("kushtia","কুষ্টিয়া","খুলনা","kushtia"),("satkhira","সাতক্ষীরা","খুলনা","satkhira"),
    ("bagerhat","বাগেরহাট","খুলনা","bagerhat"),("jhenaidah","ঝিনাইদহ","খুলনা","jhenaidah"),
    ("magura","মাগুরা","খুলনা","magura"),("narail","নড়াইল","খুলনা","narail"),
    ("chuadanga","চুয়াডাঙ্গা","খুলনা","chuadanga"),("meherpur","মেহেরপুর","খুলনা","meherpur"),
    ("rajshahi","রাজশাহী","রাজশাহী","rajshahi"),("bogura","বগুড়া","রাজশাহী","bogura"),
    ("pabna","পাবনা","রাজশাহী","pabna"),("sirajganj","সিরাজগঞ্জ","রাজশাহী","sirajganj"),
    ("naogaon","নওগাঁ","রাজশাহী","naogaon"),("natore","নাটোর","রাজশাহী","natore"),
    ("chapainawabganj","চাঁপাইনবাবগঞ্জ","রাজশাহী","chapainawabganj"),("joypurhat","জয়পুরহাট","রাজশাহী","joypurhat"),
    ("barishal","বরিশাল","বরিশাল","barishal"),("patuakhali","পটুয়াখালী","বরিশাল","kuakata"),
    ("bhola","ভোলা","বরিশাল","bhola"),("barguna","বরগুনা","বরিশাল","barguna"),
    ("pirojpur","পিরোজপুর","বরিশাল","pirojpur"),("jhalokathi","ঝালকাঠি","বরিশাল","jhalokathi"),
    ("sylhet","সিলেট","সিলেট","sylhet"),("moulvibazar","মৌলভীবাজার","সিলেট","moulvibazar"),
    ("habiganj","হবিগঞ্জ","সিলেট","habiganj"),("sunamganj","সুনামগঞ্জ","সিলেট","sunamganj"),
    ("rangpur","রংপুর","রংপুর","rangpur"),("dinajpur","দিনাজপুর","রংপুর","dinajpur"),
    ("kurigram","কুড়িগ্রাম","রংপুর","kurigram"),("gaibandha","গাইবান্ধা","রংপুর","gaibandha"),
    ("lalmonirhat","লালমনিরহাট","রংপুর","lalmonirhat"),("nilphamari","নীলফামারী","রংপুর","nilphamari"),
    ("panchagarh","পঞ্চগড়","রংপুর","panchagarh"),("thakurgaon","ঠাকুরগাঁও","রংপুর","thakurgaon"),
    ("mymensingh","ময়মনসিংহ","ময়মনসিংহ","mymensingh"),("jamalpur","জামালপুর","ময়মনসিংহ","jamalpur"),
    ("netrokona","নেত্রকোণা","ময়মনসিংহ","birishiri"),("sherpur","শেরপুর","ময়মনসিংহ","sherpur"),
]


# কার্ডের ছবি — জেলা পেজে ছবি না থাকলে এই Commons ছবি (লাইসেন্সসহ যাচাই করা)
CARD_IMAGE_OVERRIDE = {
 "coxs-bazar": ("Cox's Bazar beach (3991311).jpg", "ছবি: Md Faysal Ahmed, CC0"),
 "sylhet": ("Jaflong Sylhet.jpg", "ছবি: Abdul Momin, CC BY-SA 4.0"),
 "moulvibazar": ("Tea gardens in Sreemangal 11.jpg", "ছবি: Kritzolina, CC BY-SA 4.0"),
 "sunamganj": ("Tanguar haor, Bangladesh 01.jpg", "ছবি: Abdul Momin, CC BY-SA 4.0"),
 "bagerhat": ("Sixty Dome Mosque at Bagerhat (2).jpg", "ছবি: Anup Sadi, CC BY-SA 4.0"),
 "jashore": ("Pansy flowers, Jessore, Bangladesh.jpg", "ছবি: Tanvir Rahat, CC BY-SA 4.0"),
 "pirojpur": ("A beautiful village called Kuriana in Pirojpur, Barisal.jpg", "ছবি: Lonely Explorer, CC BY-SA 4.0"),
 "panchagarh": ("Tetulia Tea Garden.JPG", "ছবি: Fahimrb, CC BY-SA 4.0"),
 "sherpur": ("Nalitabari Upazila, Bangladesh - panoramio.jpg", "ছবি: Sabbir Sohan, CC BY-SA 3.0"),
}
# জেলার English/Banglish রূপ — build_posts.py-এর PLACE_ALIASES/BANGLISH_VARIANTS
# থেকে নেওয়া একই পরিচিত বানান (নতুন নাম বানানো নয়)। meta/JSON-LD/alt-এর জন্য।
DISTRICT_ALIASES_EN = {
 "dhaka": ["Dhaka"], "gazipur": ["Gazipur"], "narayanganj": ["Narayanganj"],
 "tangail": ["Tangail"], "kishoreganj": ["Kishoreganj"], "manikganj": ["Manikganj"],
 "munshiganj": ["Munshiganj"], "narsingdi": ["Narsingdi", "Narsindhi"],
 "faridpur": ["Faridpur"], "gopalganj": ["Gopalganj"], "madaripur": ["Madaripur"],
 "rajbari": ["Rajbari"], "shariatpur": ["Shariatpur"],
 "chattogram": ["Chattogram", "Chittagong", "Chattagram"],
 "coxs-bazar": ["Cox's Bazar", "Coxbazar", "Cox Bazar"],
 "bandarban": ["Bandarban"], "rangamati": ["Rangamati"],
 "khagrachhari": ["Khagrachhari", "Khagrachari"],
 "cumilla": ["Cumilla", "Comilla"], "chandpur": ["Chandpur"],
 "brahmanbaria": ["Brahmanbaria"], "feni": ["Feni"], "noakhali": ["Noakhali"],
 "lakshmipur": ["Lakshmipur", "Laxmipur"], "khulna": ["Khulna"],
 "jashore": ["Jashore", "Jessore"], "kushtia": ["Kushtia"], "satkhira": ["Satkhira"],
 "bagerhat": ["Bagerhat"], "jhenaidah": ["Jhenaidah"], "magura": ["Magura"],
 "narail": ["Narail"], "chuadanga": ["Chuadanga"], "meherpur": ["Meherpur"],
 "rajshahi": ["Rajshahi"], "bogura": ["Bogura", "Bogra"], "pabna": ["Pabna"],
 "sirajganj": ["Sirajganj"], "naogaon": ["Naogaon"], "natore": ["Natore"],
 "chapainawabganj": ["Chapainawabganj", "Chapai Nawabganj"],
 "joypurhat": ["Joypurhat"], "barishal": ["Barishal", "Barisal"],
 "patuakhali": ["Patuakhali"], "bhola": ["Bhola"], "barguna": ["Barguna"],
 "pirojpur": ["Pirojpur"], "jhalokathi": ["Jhalokathi", "Jhalokati"],
 "sylhet": ["Sylhet", "Silet"], "moulvibazar": ["Moulvibazar"],
 "habiganj": ["Habiganj"], "sunamganj": ["Sunamganj"], "rangpur": ["Rangpur"],
 "dinajpur": ["Dinajpur"], "kurigram": ["Kurigram"], "gaibandha": ["Gaibandha"],
 "lalmonirhat": ["Lalmonirhat"], "nilphamari": ["Nilphamari"],
 "panchagarh": ["Panchagarh"], "thakurgaon": ["Thakurgaon"],
 "mymensingh": ["Mymensingh"], "jamalpur": ["Jamalpur"],
 "netrokona": ["Netrokona"], "sherpur": ["Sherpur"],
}
def district_aliases_en(slug):
    return DISTRICT_ALIASES_EN.get(slug, [])
def district_english(slug):
    a = district_aliases_en(slug)
    return a[0] if a else ""
import urllib.parse as _up
def card_img_url(url, width=480):
    """Special:FilePath URL-কে কার্ডের মাপে আনে, বাংলা/স্পেস এনকোড করে।"""
    if not url: return ""
    base, _, q = url.partition("?")
    base = _up.quote(_up.unquote(base), safe=":/?#[]@!$&'()*+,;=%")
    return base + f"?width={width}"
def district_card_image(slug):
    """(url, credit) — জেলা পেজের প্রথম ছবি, না থাকলে override।"""
    page = OUT / f"{slug}.html"
    if page.exists():
        # অডিট ২০২৬-১২-২২: locator-map SVG কভার/OG ছবি হতে পারে না
        # (Gazipur/Gopalganj/Munshiganj/Nilphamari/Shariatpur-এ প্রথম ছবিই
        # SVG ছিল বলে হোটেল পোস্টে লোগো আসত) — প্রথম আসল ছবিটাই নেওয়া হয়।
        _page_html = page.read_text(encoding="utf-8")
        imgs = [u for u in re.findall(r'<img[^>]+src="([^"]+)"', _page_html)
                if "logo" not in u and "avatar" not in u
                and "facebook.com/tr" not in u and not u.startswith("data:")
                and not u.lower().split("?")[0].endswith(".svg")]
        if imgs:
            # ধার করা কভারের ক্রেডিট হারাবে না (audit 2026-12-26): জেলা
            # পেজের figcaption থেকে ওই ছবির ক্রেডিট তুলে আনা হয়, যাতে
            # হোটেল পোস্ট/কার্ড ডেটায় ছবির পাশে ক্রেডিট দেখানো যায়।
            _credit = ""
            _fig = re.search(
                r'<figure[^>]*>\s*<img[^>]+src="' + re.escape(imgs[0]) +
                r'"[^>]*>\s*<figcaption>(.*?)</figcaption>', _page_html, re.S)
            if _fig:
                _span = re.search(r'<span>(.*?)</span>', _fig.group(1), re.S)
                _raw = _span.group(1) if _span else _fig.group(1)
                _credit = html.unescape(re.sub(r"<[^>]+>", " ", _raw))
                _credit = re.sub(r"\s+", " ", _credit).strip()
                _credit = re.sub(r"\s*উৎস ও লাইসেন্স\s*$", "", _credit).strip()
            return card_img_url(imgs[0]), _credit
    if slug in CARD_IMAGE_OVERRIDE:
        fname, credit = CARD_IMAGE_OVERRIDE[slug]
        return "https://commons.wikimedia.org/wiki/Special:FilePath/" + _up.quote(fname) + "?width=480", credit
    return "", ""
def district_card(slug, name, division):
    url, credit = district_card_image(slug)
    eng = district_english(slug)
    thumb = (f'<span class="district-thumb"><img src="{html.escape(url)}" alt="{html.escape(name + (f" ({eng})" if eng else ""))}" width="76" height="56" loading="lazy" '
             f'onerror="this.parentNode.classList.add(\'no-img\');this.remove()"></span>') if url else '<span class="district-thumb no-img"></span>'
    return (f'<a class="district-card" href="{slug}">{thumb}'
            f'<span><strong>{name}</strong><small>{division} বিভাগ</small></span><span class="arrow">→</span></a>')

# ===== জেলার সব ভ্রমণ পোস্ট (জেলা পেজের কার্ড সেকশন) =====
# content/posts/*.md-এর frontmatter-এ district মিললেই সেই জেলার পেজে কার্ড বসে।
# build_posts.py CI-তে refresh_district_post_sections() চালায়, তাই অ্যাডমিনের
# নতুন পোস্টও জেলা পেজে নিজে নিজে আসে (জেলা HTML কমিট করা থাকে)।
DISTRICT_POSTS_START = "<!-- district-posts:start -->"
DISTRICT_POSTS_END = "<!-- district-posts:end -->"
_BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
def _bn(n): return str(n).translate(_BN_DIGITS)
def _norm_district(name):
    # "পটুয়াখালী (কুয়াকাটা)" -> "পটুয়াখালী"
    return re.sub(r"\s*\(.*?\)\s*$", "", (name or "")).strip()

def load_district_posts():
    """{জেলার বাংলা নাম: [post, ...]} — popular আগে, তারপর নতুন তারিখ আগে।"""
    groups = {}
    content = ROOT / "content" / "posts"
    if not content.exists():
        return groups
    for path in sorted(content.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        meta, body = {}, text
        if text.startswith("---"):
            head, _, body = text[3:].partition("\n---")
            for ln in head.splitlines():
                m = re.match(r"^(\w+):\s*(.*)$", ln.strip())
                if m:
                    meta[m.group(1)] = m.group(2).strip().strip('"').strip("'")
        if meta.get("draft", "false").lower() == "true":
            continue
        # শিডিউল করা (ভবিষ্যৎ published) পোস্টের কার্ড আগেভাগে নয়
        pub = (meta.get("published") or "").strip()
        if pub:
            try:
                when = datetime.datetime.fromisoformat(pub)
                if when.tzinfo is None:
                    when = when.replace(tzinfo=ZoneInfo("Asia/Dhaka"))
                if when > datetime.datetime.now(ZoneInfo("Asia/Dhaka")):
                    continue
            except ValueError:
                pass
        district = _norm_district(meta.get("district", ""))
        if not district:
            continue
        meta.setdefault("title", path.stem)
        meta.setdefault("category", "ভ্রমণ পোস্ট")
        meta["slug"] = path.stem
        meta["district"] = district
        if not meta.get("cover"):
            m = re.search(r"!\[[^\]]*\]\((https?://[^\s]+)\)(?=\s|$)", body)
            if m:
                meta["cover"] = m.group(1)
        groups.setdefault(district, []).append(meta)
    for items in groups.values():
        items.sort(key=lambda x: (x.get("popular", "").lower() == "true",
                                  x.get("date", "")), reverse=True)
    return groups


def _genitive(name):
    """বাংলা ষষ্ঠী: খুলনা->খুলনার, গাজীপুর->গাজীপুরের, ঠাকুরগাঁও->ঠাকুরগাঁওয়ের।
    স্বরচিহ্নে শেষ হলে শুধু 'র' (আগে 'খুলনাের' ভাঙা অক্ষর হতো)।"""
    if not name:
        return name
    last = name[-1]
    if last == "ও":
        return name + "য়ের"
    if last in "ািীুূৃেৈোৌংঃঁঅআইঈউঊঋএঐ":
        return name + "র"
    return name + "ের"

def district_posts_section(slug, name, posts_by_district=None):
    if posts_by_district is None:
        posts_by_district = load_district_posts()
    items = posts_by_district.get(name, [])
    head = (f'<div class="section-head"><div><p class="kicker">ভ্রমণ পোস্ট</p>'
            f'<h2>{html.escape(_genitive(name))} সব ভ্রমণ পোস্ট</h2></div>'
            f'<span class="district-posts-count">{_bn(len(items))}টি পোস্ট</span></div>')
    if not items:
        body = f'<p class="empty-note">{html.escape(name)} জেলার কোনো পোস্ট এখনো যোগ হয়নি। শীঘ্রই আসছে।</p>'
        return (DISTRICT_POSTS_START + '<section class="section district-posts" id="district-posts">'
                f'<div class="container">{head}{body}</div></section>' + DISTRICT_POSTS_END)
    fb_img, fb_credit = district_card_image(slug)
    cards = []
    for post in items:
        img = card_img_url(post["cover"]) if post.get("cover") else fb_img
        credit = strip_md_links(post.get("cover_credit", "")) if post.get("cover") else fb_credit
        onerror = (f"this.onerror=null;this.src='{fb_img}'" if fb_img and fb_img != img
                   else "this.remove()")
        eng = district_english(slug)
        alt = re.split(r"\s+[—–-]\s+|:", post["title"])[0].strip()
        if eng and eng.lower() not in alt.lower():
            alt = f"{alt} ({eng})"
        thumb = (f'<a class="guide-thumb" href="../posts/{post["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(alt)}" width="480" height="270" '
                    f'loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + f'<span class="place">{html.escape(name)}</span>'
                 + "</a>")
        chips = f'<span class="chip chip-cat">{html.escape(post["category"])}</span>'
        if post.get("popular", "").lower() == "true":
            chips += '<span class="chip chip-popular">⭐ জনপ্রিয়</span>'
        desc = (post.get("description") or "").strip()
        if len(desc) > 150:
            desc = desc[:147].rsplit(" ", 1)[0] + "…"
        cards.append(
            f'<article class="guide-card post-card">{thumb}<div class="guide-body">'
            f'<div class="guide-meta">{chips}</div>'
            f'<h3><a href="../posts/{post["slug"]}">{html.escape(post["title"])}</a></h3>'
            f'<p>{html.escape(desc)}</p>'
            f'<div class="guide-card-foot"><a class="guide-link" href="../posts/{post["slug"]}">পড়ুন →</a>'
            f'<button type="button" class="card-like-btn" data-card-like="{post["slug"]}" '
            f'aria-pressed="false" aria-label="এই পোস্টে লাইক দিন">👍 <span data-card-like-count>০</span></button></div>'
            f'</div></article>')
    return (DISTRICT_POSTS_START
            + '<section class="section district-posts" id="district-posts"><div class="container">'
            + head
            + f'<p class="district-posts-sub">{html.escape(name)} জেলার দর্শনীয় স্থান, জেলা গাইড আর হোটেলের পোস্ট এক জায়গায় — যেকোনো কার্ডে ক্লিক করলেই পুরো পোস্ট খুলবে।</p>'
            + '<div class="card-grid">' + "".join(cards) + "</div>"
            + "</div></section>" + DISTRICT_POSTS_END)

def refresh_district_post_sections():
    """কমিট করা জেলা HTML-এ পোস্ট সেকশন হালনাগাদ করে (CI/build_posts থেকে)।"""
    posts_by_district = load_district_posts()
    total = updated = 0
    for slug, name, _div, _draft in DISTRICTS:
        page_path = OUT / f"{slug}.html"
        if not page_path.exists():
            continue
        section = district_posts_section(slug, name, posts_by_district)
        total += len(posts_by_district.get(name, []))
        text = page_path.read_text(encoding="utf-8")
        if DISTRICT_POSTS_START in text and DISTRICT_POSTS_END in text:
            new = re.sub(re.escape(DISTRICT_POSTS_START) + r".*?" + re.escape(DISTRICT_POSTS_END),
                         lambda m: section, text, count=1, flags=re.S)
        elif '<section class="section section-alt">' in text:
            new = text.replace('<section class="section section-alt">',
                               section + '\n<section class="section section-alt">', 1)
        else:
            new = text.replace("</main>", section + "\n</main>", 1)
        new = new.replace("css/style.min.css?v=20261226inspect1",
                          "css/style.min.css?v=20261226cardlike1")
        if "card-like." not in new:
            new = new.replace("</body>",
                '<script src="../js/card-like.js?v=20261226cardlike1" defer></script></body>', 1)
        if new != text:
            page_path.write_text(new, encoding="utf-8")
            updated += 1
    print(f"district post sections: {total} cards across 64 districts ({updated} pages updated)")
    return total

DIV_COLOR = {
    "ঢাকা":"linear-gradient(145deg,#1a1a1a,#12437c)","চট্টগ্রাম":"linear-gradient(145deg,#262626,#0a3a85)",
    "খুলনা":"linear-gradient(145deg,#171717,#08306e)","রাজশাহী":"linear-gradient(145deg,#1c1917,#0e59af)",
    "বরিশাল":"linear-gradient(145deg,#1a1a1a,#0b4382)","সিলেট":"linear-gradient(145deg,#262626,#1169ce)",
    "রংপুর":"linear-gradient(145deg,#171717,#0d4f9b)","ময়মনসিংহ":"linear-gradient(145deg,#1c1c1c,#0d47a1)",
}

# ড্রাফট নেই এমন জেলার সংক্ষিপ্ত পরিচিতি (পূর্ণাঙ্গ গাইড ব্লগে আছে / শীঘ্রই আসছে)
SUMMARY = {
    "coxs-bazar": ("বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্র সৈকতের জেলা কক্সবাজার। লাবণী, সুগন্ধা ও কলাতলী পয়েন্ট থেকে শুরু করে মেরিন ড্রাইভ ধরে হিমছড়ি, ইনানী আর পাটুয়ারটেক — একদিকে পাহাড়, অন্যদিকে বঙ্গোপসাগর।",
                   ["কক্সবাজার সমুদ্র সৈকত","হিমছড়ি জাতীয় উদ্যান","ইনানী সৈকত","মেরিন ড্রাইভ","মহেশখালী দ্বীপ","রামু বৌদ্ধ বিহার"]),
    "jashore": ("দক্ষিণ-পশ্চিমের ঐতিহ্যবাহী জেলা যশোর — ফুলের রাজধানী গদখালী, কপোতাক্ষ নদের পাড়ে মাইকেল মধুসূদন দত্তের সাগরদাঁড়ি, আর শত বছরের পুরোনো মন্দির-স্থাপত্য।",
                ["গদখালী ফুলের বাগান","সাগরদাঁড়ি — মধুসূদন দত্তের বাড়ি","চাঁচড়া শিব মন্দির","যশোর কালেক্টরেট ভবন"]),
    "bagerhat": ("ইউনেস্কো বিশ্ব ঐতিহ্যের মসজিদ নগরী বাগেরহাট। পঞ্চদশ শতকে খান জাহান আলীর হাতে গড়া এই নগরীতে আছে বিখ্যাত ষাট গম্বুজ মসজিদ আর সুন্দরবনের প্রবেশপথ।",
                 ["ষাট গম্বুজ মসজিদ","খান জাহান আলীর মাজার","সিঙ্গাইর মসজিদ","নয় গম্বুজ মসজিদ","সুন্দরবন (মংলা হয়ে)"]),
    "sylhet": ("পাহাড়, ঝরনা আর স্বচ্ছ পানির নদীর জেলা সিলেট। জাফলংয়ের পিয়াইন নদী, রাতারগুলের জলাবন, বিছনাকান্দি আর লালাখাল — প্রকৃতিপ্রেমীদের জন্য স্বর্গ।",
               ["জাফলং","রাতারগুল জলাবন","বিছনাকান্দি","লালাখাল","হযরত শাহজালাল (রহ.) মাজার"]),
    "moulvibazar": ("চায়ের রাজধানী শ্রীমঙ্গল এই জেলাতেই। সবুজ চা বাগান, লাউয়াছড়া জাতীয় উদ্যান, মাধবকুণ্ড জলপ্রপাত আর হাকালুকি হাওর নিয়ে মৌলভীবাজার।",
                    ["শ্রীমঙ্গল চা বাগান","লাউয়াছড়া জাতীয় উদ্যান","মাধবকুণ্ড জলপ্রপাত","হামহাম জলপ্রপাত","মাধবপুর লেক"]),
    "sunamganj": ("হাওরের জেলা সুনামগঞ্জ। টাঙ্গুয়ার হাওরের নীল পানি, নীলাদ্রি লেক, যাদুকাটা নদী আর শিমুল বাগান — বর্ষায় হাওর আর শীতে পরিযায়ী পাখির দেশ।",
                  ["টাঙ্গুয়ার হাওর","নীলাদ্রি লেক","যাদুকাটা নদী","শিমুল বাগান","বারিক্কা টিলা"]),
    "panchagarh": ("বাংলাদেশের সর্ব উত্তরের জেলা পঞ্চগড়। শীতের সকালে তেঁতুলিয়া থেকে দেখা যায় হিমালয়ের কাঞ্চনজঙ্ঘা, আর আছে বাংলাবান্ধা স্থলবন্দর ও চা বাগান।",
                   ["তেঁতুলিয়া — কাঞ্চনজঙ্ঘা দর্শন","বাংলাবান্ধা জিরো পয়েন্ট","মহারাজার দীঘি","রকস মিউজিয়াম","পঞ্চগড় চা বাগান"]),
}

EDITOR_STOP = ("যাচাই নোট", "ছবির পরিকল্পনা", "ছবির লিংক", "পোস্টের অংশ নয়", "এডিটরের জন্য")
META_KEYS = ("শিরোনাম", "Permalink", "লেবেল", "সার্চ ডেসক্রিপশন", "লক্ষ্য স্লট", "ড্রাফট")


BLOGSPOT_MAP = {
    "bangladesh-best-10-travel-places": "../popular",
    "sajek-valley-travel-guide": "../posts/rangamati-travel-guide",
    "sundarbans-travel-guide": "../posts/khulna-travel-guide",
    "sonargaon-panam-nagar-travel-guide": "../posts/sonargaon-travel-guide",
    "rangamati-kaptai-travel-guide": "../posts/rangamati-travel-guide",
}
def fix_blogspot(text):
    def rep(m):
        slug = m.group(1)
        return BLOGSPOT_MAP.get(slug, f"../posts/{slug}")
    return re.sub(r'https://vromonrgolpo\.blogspot\.com/\d{4}/\d{2}/([a-z0-9-]+)\.html', rep, text)

def strip_md_links(c):
    # ক্রেডিটে থাকা [ছবির উৎস](url) মার্কডাউন সরাই — উৎস লিংক আলাদাভাবে যোগ হয়
    c = re.sub(r'\s*[—\-–]?\s*\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)', '', c or '')
    return re.sub(r'\s+', ' ', c).strip(' ;—-')

def inline(text):
    text = fix_blogspot(text)
    # সামাজিক লিংকের <a> ট্যাগ থাকলে style বাদ দিয়ে রাখি
    anchors = []
    def keep(m):
        anchors.append(re.sub(r'\s*style="[^"]*"', '', m.group(0)))
        return f"\x00{len(anchors)-1}\x00"
    text = re.sub(r'<a href="[^"]+"[^>]*>.*?</a>', keep, text)
    text = html.escape(text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    text = re.sub(r'(?<!\*)\*([^*\n]+)\*(?!\*)', r'<em>\1</em>', text)
    # মার্কডাউন লিংক/ছবি — relative, trailing slash, #anchor, বন্ধনী,
    # স্পেসওয়ালা URL, <angle> URL ও ঐচ্ছিক "title" সবই চলবে
    def parse_dest(raw):
        raw = raw.strip()
        title = ""
        m = re.match(r'^(?:<|&lt;)([^>]+?)(?:>|&gt;)(?:\s+&quot;(.*?)&quot;)?$', raw)
        if m:
            return m.group(1).strip().replace(" ", "%20"), (m.group(2) or "")
        m = re.match(r'^(\S+)\s+&quot;(.*?)&quot;$', raw)
        if m:
            return m.group(1), m.group(2)
        # স্পেসওয়ালা URL (যেমন Commons ফাইলের নাম) — %20 করে দিই
        return raw.replace(" ", "%20"), title
    def md_img(m):
        alt, url = m.group(1), parse_dest(m.group(2))[0]
        return f'<img src="{url}" alt="{alt}" width="900" height="506" loading="lazy" decoding="async">'
    text = re.sub(r'!\[([^\]]*)\]\(((?:[^()]|\([^()]*\))+)\)', md_img, text)
    def md_link(m):
        label = m.group(1)
        url, title = parse_dest(m.group(2))
        t = f' title="{title}"' if title else ""
        if url.startswith(("http://", "https://")):
            return f'<a href="{url}"{t} target="_blank" rel="noopener">{label}</a>'
        return f'<a href="{url}"{t}>{label}</a>'
    text = re.sub(r'\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)', md_link, text)
    text = text.replace("<strong>বাংলাদেশের সেরা ১০টি ভ্রমণ স্থান</strong>",
                        f'<a href="{TOP10}"><strong>বাংলাদেশের সেরা ১০টি ভ্রমণ স্থান</strong></a>')
    for i, a in enumerate(anchors):
        text = text.replace(f"\x00{i}\x00", a.replace('">', '" target="_blank" rel="noopener">', 1))
    return text

def figure(url, alt, credit):
    # Localised post images live under /images/...; a ?width= query does
    # nothing on static hosting, so keep the clean local path.
    src = url if url.startswith(("/", "../", "images/")) else url + ("&" if "?" in url else "?") + "width=900"
    fname = url.rstrip("/").split("/")[-1]
    src_link = f' <a href="https://commons.wikimedia.org/wiki/File:{fname}" target="_blank" rel="noopener">উৎস ও লাইসেন্স</a>' if "Special:FilePath" in url else ""
    cap = f"<figcaption>{html.escape(alt)}" + (f"<span>{html.escape(strip_md_links(credit))}{src_link}</span>" if credit or src_link else "") + "</figcaption>"
    return (f'<figure class="guide-figure"><img src="{html.escape(src)}" alt="{html.escape(alt)}" width="900" height="506" '
            f'loading="lazy" decoding="async" onerror="this.onerror=null;this.classList.add(\'img-broken\')">{cap}</figure>')

def parse_draft(path):
    lines = path.read_text(encoding="utf-8").splitlines()
    title = desc = ""
    body, started = [], False
    for ln in lines:
        s = ln.strip()
        if not started:
            m = re.search(r'শিরোনাম:\**\s*(.+)', s)
            if m: title = m.group(1).strip().strip("*"); continue
            m = re.search(r'সার্চ ডেসক্রিপশন[^:]*:\**\s*(.+)', s)
            if m: desc = m.group(1).strip().strip("*"); continue
            if s.startswith("# "):
                if not title: title = s[2:].split("—")[0].strip()
                continue
            if not s or s == "---" or re.match(r'^[-*]*\s*(শিরোনাম|Permalink|লেবেল|সার্চ ডেসক্রিপশন|লক্ষ্য স্লট)\b', s):
                continue
            started = True
        body.append(ln)
    # এডিটরের অংশ বাদ
    cut = len(body)
    for i, ln in enumerate(body):
        if ln.startswith("## ") and any(k in ln for k in EDITOR_STOP):
            cut = i; break
    body = body[:cut]
    # মূল লেখার ভেতরে থাকা এডিটর-নোটের উল্লেখ সরাই
    cleaned = []
    for ln in body:
        ln = re.sub(r'\s*\([^)]*(যাচাই নোট|Gemini|ব্রাউজার ধাপ)[^)]*\)', '', ln)
        if any(k in ln for k in ("Gemini", "ড্রাফটে", "যাচাই নোটে", "ব্রাউজার ধাপে")) and not ln.startswith("#"):
            parts = re.split(r'(?<=।)\s+', ln)
            ln = " ".join(p for p in parts if not any(k in p for k in ("Gemini", "ড্রাফটে", "যাচাই নোটে", "ব্রাউজার ধাপে")))
            if not ln.strip(" -*"):
                continue
        cleaned.append(ln)
    body = cleaned
    while body and body[-1].strip() in ("", "---"):
        body.pop()
    return title, desc, body

def md_to_html(lines, keep_first_image=False):
    out, toc, cover = [], [], None
    i, n = 0, len(lines)
    def clean_credit(c):
        # লাইসেন্সের অংশ (CC BY-SA ইত্যাদি) রেখে এডিটর-নোট বাদ দিই
        def fix_paren(m):
            parts = [x.strip() for x in m.group(1).split(";")
                     if not any(k in x for k in ("যাচাই", "ব্রাউজার", "ব্যাজ", "দ্রষ্টব্য"))]
            return "(" + "; ".join(parts) + ")" if parts else ""
        c = re.sub(r'\(([^)]*)\)', fix_paren, c)
        c = re.sub(r';[^;]*(যাচাই|ব্রাউজার)[^;]*', '', c)
        return re.sub(r'\s+', ' ', c).strip(" ;")
    while i < n:
        s = lines[i].strip()
        if not s:
            i += 1; continue
        # ছবির ব্লক: [ছবি ...] / URL / alt: / ক্রেডিট:
        if s.startswith("[ছবি"):
            url = alt = credit = ""
            j = i + 1
            while j < n and j <= i + 6:
                t = lines[j].strip()
                mm = re.match(r'!\[([^\]]*)\]\((https?://.+|(?:\.\./|/)?images/.+)\)$', t)
                if mm: alt, url = mm.group(1), mm.group(2).replace(" ", "%20")
                elif t.startswith("http"): url = t.replace(" ", "%20")
                elif t.lower().startswith("alt:"): alt = t[4:].strip().strip('"')
                elif t.startswith("ক্রেডিট:"): credit = clean_credit(t[8:].strip())
                j += 1
            if url:
                if cover is None and not keep_first_image: cover = (url, alt, credit)
                else: cover = cover or (url, alt, credit); out.append(figure(url, alt, credit))
            i = j; continue
        m = re.match(r'!\[([^\]]*)\]\((https?://.+|(?:\.\./|/)?images/.+)\)$', s)
        if m:
            alt, url, credit = m.group(1), m.group(2).replace(" ", "%20"), ""
            for k in (1, 2):
                if i + k < n and lines[i+k].strip().startswith("*ছবি"):
                    credit = clean_credit(lines[i+k].strip().strip("*")); i += k; break
                if i + k < n and lines[i+k].strip():
                    break
            if cover is None and not keep_first_image: cover = (url, alt, credit)
            else: cover = cover or (url, alt, credit); out.append(figure(url, alt, credit))
            i += 1; continue
        if s.startswith("[") and "লিংক" in s and "http" in s:   # এডিটরের লিংক-নোট
            i += 1; continue
        if s.startswith("## "):
            text = s[3:].strip()
            m_id = re.search(r"\s*\{#([A-Za-z0-9_-]+)\}\s*$", text)
            if m_id:  # স্থায়ী anchor (হোটেল heading) — TOC-তে যোগ হয় না
                out.append(f'<h2 id="{m_id.group(1)}">{inline(text[:m_id.start()].strip())}</h2>'); i += 1; continue
            anchor = f"sec-{len(toc)+1}"
            toc.append((anchor, text))
            out.append(f'<h2 id="{anchor}">{inline(text)}</h2>'); i += 1; continue
        if s.startswith("### "):
            text = s[4:].strip()
            m_id = re.search(r"\s*\{#([A-Za-z0-9_-]+)\}\s*$", text)
            id_attr = ""
            if m_id:
                id_attr = f' id="{m_id.group(1)}"'
                text = text[:m_id.start()].strip()
            out.append(f"<h3{id_attr}>{inline(text)}</h3>"); i += 1; continue
        if s.startswith("# "):
            i += 1; continue
        if s == "---":
            out.append("<hr>"); i += 1; continue
        if s.startswith("|"):
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r':?-{2,}:?', c) for c in cells):
                    rows.append(cells)
                i += 1
            if rows:
                head = "".join(f"<th>{inline(c)}</th>" for c in rows[0])
                trs = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in rows[1:])
                out.append(f'<div class="table-wrap"><table><thead><tr>{head}</tr></thead><tbody>{trs}</tbody></table></div>')
            continue
        if re.match(r'^[-*] ', s) or re.match(r'^\d+[.)] ', s):
            ordered = bool(re.match(r'^\d+[.)] ', s)); items = []
            while i < n:
                t = lines[i].strip()
                m2 = re.match(r'^(?:[-*]|\d+[.)])\s+(.*)', t)
                if not m2: break
                items.append(f"<li>{inline(m2.group(1))}</li>"); i += 1
            tag = "ol" if ordered else "ul"
            out.append(f"<{tag}>" + "".join(items) + f"</{tag}>"); continue
        if s.startswith("> "):
            out.append(f"<blockquote>{inline(s[2:])}</blockquote>"); i += 1; continue
        # অনুচ্ছেদ (পরের লাইনগুলো জোড়া)
        para = [s]; i += 1
        while i < n:
            t = lines[i].strip()
            if not t or t.startswith(("#", "|", "[ছবি", "![", "> ")) or re.match(r'^([-*]|\d+[.)]) ', t):
                break
            para.append(t); i += 1
        out.append(f"<p>{inline(' '.join(para))}</p>")
    return "\n".join(out), toc, cover

FBPAGE="https://www.facebook.com/Vromonargolpo"  # অফিসিয়াল পেজ (২০২৬-১২-২২ যোগ)
FB="https://www.facebook.com/groups/985112460059912"
YT="https://www.youtube.com/@HabibTheBangladeshiTraveler"
TT="https://www.tiktok.com/@bangladeshitravelerhabib"
PLAY="https://play.google.com/store/apps/developer?id=Imaginex+Creations&hl=en"

SITE = "https://vromonargolpo.com"  # মূল ডোমেইন (custom domain) — সব canonical/og/sitemap এখান থেকে
ORG = {"@type": "Organization", "name": "ভ্রমণ আর গল্প", "url": SITE + "/",
       "logo": SITE + "/images/logo.png?v=20261220phonelogo",
       "email": "info@vromonargolpo.com",
       "founder": {"@type": "Person", "name": "মোঃ আহসান হাবিব ইমন"},
       "sameAs": ["https://www.facebook.com/Vromonargolpo",
                  "https://www.facebook.com/groups/985112460059912",
                  "https://www.youtube.com/@HabibTheBangladeshiTraveler",
                  "https://www.tiktok.com/@bangladeshitravelerhabib"]}

GA4_ID = "G-2X0JY0Y4BD"  # Google Analytics 4 (Vromon R Golpo)
# কুকি সম্মতি: gtag.js শুধু ব্যবহারকারী ব্যানারে মেনে নিলেই লোড হয়
# (js/cookie-consent.js)। আগে মেনে নেওয়া থাকলে সঙ্গে সঙ্গে লোড হয়।
GA4_SNIPPET = """<!-- Google tag (gtag.js) — কুকি সম্মতির পরেই লোড হয় -->
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied',
    ad_personalization:'denied', analytics_storage:'denied', wait_for_update:500});
  window.__vrgLoadGA = function(){
    if (window.__vrgGALoaded) return;
    window.__vrgGALoaded = true;
    gtag('consent', 'update', {analytics_storage:'granted'});
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-2X0JY0Y4BD';
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', 'G-2X0JY0Y4BD');
  };
  try {
    var __vrgConsent = JSON.parse(localStorage.getItem('vrg-cookie-consent') || 'null');
    if (__vrgConsent && __vrgConsent.choice === 'accepted') window.__vrgLoadGA();
  } catch (e) {}
</script>"""

# Meta Pixel: standard install — পেজ খুললেই unconditional load হয়
# (ব্যবহারকারীর সিদ্ধান্ত 2026-12-28; consent-gated থাকায় Events
# Manager-এ activity আসছিল না)। fbevents.js async, render-blocking নয়।
# GA4 আগের মতোই কুকি সম্মতির পরেই লোড হয়।
META_PIXEL_ID = "3035443193460767"
META_PIXEL_SNIPPET = """<!-- Meta Pixel -->
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}
(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '3035443193460767');
fbq('track', 'PageView');
</script>
<noscript><img height="1" width="1" style="display:none" alt="" aria-hidden="true"
src="https://www.facebook.com/tr?id=3035443193460767&ev=PageView&noscript=1"/></noscript>
<!-- End Meta Pixel -->"""

UTM_AUTO_SNIPPET = """<!-- Auto UTM: share link-e utm jog + facebook/instagram theke ele source chena (2026-12-28) -->
<script>
(function(){try{
var u=new URL(location.href);
if(!u.searchParams.get('utm_source')){
  var src='',med='referral',r=document.referrer||'';
  if(u.searchParams.get('fbclid')){src='facebook';med='paid_social';}
  else if(/facebook\\.com|fb\\.com|fb\\.watch/.test(r))src='facebook';
  else if(/instagram\\.com/.test(r))src='instagram';
  else if(/whatsapp\\.com|wa\\.me/.test(r))src='whatsapp';
  else if(/youtube\\.com|youtu\\.be/.test(r))src='youtube';
  else if(/tiktok\\.com/.test(r))src='tiktok';
  else if(/t\\.me|telegram\\.org/.test(r))src='telegram';
  if(src){u.searchParams.set('utm_source',src);u.searchParams.set('utm_medium',med);
    history.replaceState(null,'',u.pathname+'?'+u.searchParams.toString()+u.hash);}
}
function addUtm(href,source){try{var x=new URL(href);if(!x.searchParams.get('utm_source')){x.searchParams.set('utm_source',source);x.searchParams.set('utm_medium','share');}return x.toString();}catch(e){return href;}}
document.addEventListener('DOMContentLoaded',function(){
  document.querySelectorAll('a[href*="facebook.com/sharer"]').forEach(function(a){
    try{var x=new URL(a.href);var t=x.searchParams.get('u');if(t){x.searchParams.set('u',addUtm(t,'facebook'));a.href=x.toString();}}catch(e){}});
  document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com"]').forEach(function(a){
    try{var x=new URL(a.href);var t=x.searchParams.get('text')||'';
      t=t.replace(/https?:\\/\\/[^\\s]+/g,function(m){return addUtm(m,'whatsapp');});
      x.searchParams.set('text',t);a.href=x.toString();}catch(e){}});
});
}catch(e){}})();
</script>"""

OG_FALLBACK = SITE + "/images/logo.png"

def og_image_url(image):
    """OG ছবি: আসল কভার (SVG হলে নয়), না থাকলে ক্রেডিটসহ হিরো ছবি।
    নিজের ডোমেইনের ছবিতে ?width= যোগ হয় না (static ফাইল, audit
    2026-12-26 smart-tools OG) — scraper পরিষ্কার URL পায়।"""
    if image and not str(image).lower().split("?")[0].endswith(".svg"):
        _img = str(image)
        if _img.startswith(SITE + "/") or _img.startswith("/images/"):
            return SITE + "/" + _img.lstrip("/") if _img.startswith("/") else _img.split("?")[0]
        return card_img_url(_img, 1200)
    return OG_FALLBACK

def seo_tags(title, desc, url, og_type="website", jsonld=None, image=None, robots="index,follow", keywords=None):
    """OG + Twitter + robots + JSON-LD ট্যাগ (সব পেজে একই নিয়মে)।"""
    import json as _json
    full = f"{title} | ভ্রমণ আর গল্প"
    img = html.escape(og_image_url(image), quote=True)
    tags = [
        f'<meta name="robots" content="{robots}">',
    ] + ([f'<meta name="keywords" content="{html.escape(", ".join(keywords))}">'] if keywords else []) + [
        f'<meta property="og:title" content="{html.escape(full)}">',
        f'<meta property="og:description" content="{html.escape(desc)}">',
        f'<meta property="og:type" content="{og_type}">',
        f'<meta property="og:url" content="{url}">',
        '<meta property="og:site_name" content="ভ্রমণ আর গল্প">',
        '<meta property="og:locale" content="bn_BD">',
        f'<meta property="og:image" content="{img}">',
    ] + ([
        '<meta property="og:image:type" content="image/jpeg">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
    ] if img.endswith("/images/home-cover.jpg") else []) + [
        f'<meta property="og:image:alt" content="{html.escape(title)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{html.escape(full)}">',
        f'<meta name="twitter:description" content="{html.escape(desc)}">',
        f'<meta name="twitter:image" content="{img}">',
    ]
    if jsonld:
        tags.append('<script type="application/ld+json">'
                    + _json.dumps(jsonld, ensure_ascii=False,
                                  separators=(",", ":")) + "</script>")
    tags.append(GA4_SNIPPET)
    tags.append(UTM_AUTO_SNIPPET)
    tags.append(META_PIXEL_SNIPPET)
    return "\n".join(tags)

def breadcrumb_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [{"@type": "ListItem", "position": i + 1,
                                 "name": name, "item": url}
                                for i, (name, url) in enumerate(items)]}


def header(p="", current=""):
    home = p if p else "./"
    # ট্রেনের তথ্য + বাস খুঁজুন মূল মেনুতে নয় — শুধু ⋮ (তিন ডট) মেনুতে
    # ক্যালকুলেটর + আমাদের সম্পর্কে মূল মেনুতে নয় — শুধু ⋮ মেনুতে
    items=[("home","হোম",home),("posts","ভ্রমণ পোস্ট",p+"posts/"),
           ("hotels","হোটেল",p+"hotels"),
           ("profile","<span class=\"nav-profile-avatar\" aria-hidden=\"true\"><span class=\"nav-profile-ico\">👤</span></span><span class=\"nav-profile-label\">আমার প্রোফাইল</span>",p+"profile")]
    def nav_item(k,t,u):
        cls="nav-profile" if k=="profile" else ""
        if k==current: cls=(cls+" active").strip()
        cur=' aria-current="page"' if k==current else ""
        cls_attr=f' class="{cls}"' if cls else ""
        return f'<a href="{u}"{cur}{cls_attr}>{t}</a>'
    # "সমগ্র বাংলাদেশ" ড্রপডাউন: প্যানেল js/menu.js তৈরি করে; JS ছাড়া লিংক districts/ পেজে যায়
    drop_cur=' aria-current="page" class="nav-drop-toggle active"' if current=="districts" else ' class="nav-drop-toggle"'
    drop=(f'<span class="nav-item has-drop" data-district-menu>'
          f'<a href="{p}districts/"{drop_cur} aria-haspopup="true" aria-expanded="false">সমগ্র বাংলাদেশ <span class="caret" aria-hidden="true">▾</span></a></span>')
    # "ভ্রমণ আর গল্প" ড্রপডাউন (ভ্রমণ পোস্টের আগে): বিখ্যাত স্থান/খাবার/জনপ্রিয় গাইড
    story_active=" active" if current in ("explore","famous","food","popular","submit","map","food-map","public-holidays","quiz","photocard","where-today") else ""
    def story_item(u,ico,t,sub):
        return (f'<a role="menuitem" href="{u}"><span class="story-ico" aria-hidden="true">{ico}</span>'
                f'<span class="story-txt"><strong>{t}</strong><small>{sub}</small></span>'
                f'<span class="story-arrow" aria-hidden="true">→</span></a>')
    story=(f'<span class="nav-item has-drop has-story" data-story-menu>'
           f'<button type="button" class="nav-drop-toggle story-toggle{story_active}" aria-haspopup="true" aria-expanded="false">ভ্রমণ আর গল্প <span class="caret" aria-hidden="true">▾</span></button>'
           f'<span class="drop-panel story-panel" role="menu">'
           + story_item(p+"explore","🧭","এক্সপ্লোর — সব একসাথে","জায়গা, গাইড, হোটেল, খাবার ও ট্রেন")
           + story_item(p+"famous","⭐","বিখ্যাত দর্শনীয় স্থান","বাংলাদেশের সেরা জায়গাগুলো")
           + story_item(p+"map","🗺️","মানচিত্রে জেলা খুঁজুন","৬৪ জেলা ও দর্শনীয় স্থানের পিন")
           + story_item(p+"food","🍽️","জেলাভিত্তিক বিখ্যাত খাবার","কোন এলাকার কোন খাবার, কোথায় পাবেন")
           + story_item(p+"food-map","🍽️","খাবারের ম্যাপ","জেলাভিত্তিক বিখ্যাত খাবার ম্যাপে")
           + story_item(p+"popular","🔥","জনপ্রিয় গাইড","পাঠকদের সবচেয়ে পছন্দের গাইড")
           + story_item(p+"public-holidays","🏖️","সরকারি ছুটি","পরের ছুটি ও টানা ছুটির হিসাব")
           + story_item(p+"where-today","🧭","আজ কোথায় যাব?","বাজেট ও সময় অনুযায়ী জায়গা খুঁজুন")
           + story_item(p+"quiz","🧠","ভ্রমণ কুইজ","লগইন করে খেলুন, স্কোর সেভ থাকবে")
           + story_item(p+"photocard","🖼️","ফটোকার্ড বানান","নিজের ছবিতে ভ্রমণের কার্ড")
           + story_item(p+"submit","📩","আমাদেরকে পাঠান","আপনার এলাকার তথ্য ও ছবি পাঠান")
           + f'</span></span>')
    # "বিশ্বভ্রমণ" মেনু — সমগ্র বাংলাদেশের পাশে
    world_cur=' aria-current="page" class="active"' if current=="world" else ""
    world=f'<a href="{p}world"{world_cur}>বিশ্বভ্রমণ</a>'
    # নোটিফিকেশন বেল — প্রোফাইল পিলের ঠিক পাশে (ডেস্কটপ + মোবাইল হ্যামবার্গার)
    bell=('<span class="nav-bell-wrap" data-bell-wrap>'
          '<button type="button" class="nav-bell" aria-haspopup="true" aria-expanded="false" aria-label="নোটিফিকেশন">'
          '<span aria-hidden="true">🔔</span><span class="nav-bell-badge" hidden></span></button>'
          '<span class="nav-bell-panel" role="menu" hidden></span></span>')
    bell_mobile=bell.replace('nav-bell-wrap','nav-bell-wrap bell-mobile-only')
    nav_items="".join((bell if k=="profile" else "")+nav_item(k,t,u) for k,t,u in items[1:])
    nav=nav_item(*items[0])+drop+world+story+nav_items
    # ⋮ (তিন ডট) মেনু: সার্চসহ সেকেন্ডারি পেজগুলো; টগল js/menu.js-এ
    more=(f'<span class="nav-item has-more" data-more-menu>'
          f'<button type="button" class="nav-more-btn" aria-haspopup="true" aria-expanded="false" aria-label="আরও মেনু"><span aria-hidden="true">⋮</span></button>'
          f'<span class="more-panel" role="menu">'
          f'<button type="button" role="menuitem" data-header-search-btn>🔍 সার্চ</button>'
          f'<a role="menuitem" href="{p}explore">🧭 এক্সপ্লোর</a>'
          f'<a role="menuitem" href="{p}world">🌍 বিশ্বভ্রমণ — বিশ্ব দেখুন</a>'
          f'<a role="menuitem" href="{p}famous">⭐ বিখ্যাত দর্শনীয় স্থান</a>'
          f'<a role="menuitem" href="{p}map">🗺️ মানচিত্রে জেলা খুঁজুন</a>'
          f'<a role="menuitem" href="{p}food">🍽️ বিখ্যাত খাবার</a>'
          f'<a role="menuitem" href="{p}food-map">🍽️ খাবারের ম্যাপ</a>'
          f'<a role="menuitem" href="{p}public-holidays">🏖️ সরকারি ছুটি</a>'
          f'<a role="menuitem" href="{p}where-today">🧭 আজ কোথায় যাব?</a>'
          f'<a role="menuitem" href="{p}quiz">🧠 ভ্রমণ কুইজ</a>'
          f'<a role="menuitem" href="{p}photocard">🖼️ ফটোকার্ড বানান</a>'
          f'<a role="menuitem" href="{p}submit">📩 আমাদেরকে পাঠান</a>'
          f'<a role="menuitem" href="{p}train">🚆 ট্রেনের তথ্য</a>'
          f'<a role="menuitem" href="{p}bus">🚌 বাস খুঁজুন</a>'
          f'<a role="menuitem" href="{p}launch">⛴️ লঞ্চ/নৌপথ</a>'
          f'<a role="menuitem" href="{p}emergency">🚨 জরুরি নম্বর</a>'
          f'<a role="menuitem" href="{p}planner">🗓️ ট্রিপ প্ল্যানার</a>'
          f'<a role="menuitem" href="{p}gallery">🖼️ ছবির গ্যালারি</a>'
          f'<a role="menuitem" href="{p}en/">🌐 English</a>'
          f'<a role="menuitem" class="nav-profile" href="{p}profile"><span class="nav-profile-avatar" aria-hidden="true"><span class="nav-profile-ico">👤</span></span><span class="nav-profile-label">আমার প্রোফাইল</span></a>'
          f'<a role="menuitem" href="{p}calculator"{" class=\"active\" aria-current=\"page\"" if current=="calculator" else ""}>🧮 ক্যালকুলেটর</a>'
          f'<a role="menuitem" href="{p}about"{" class=\"active\" aria-current=\"page\"" if current=="about" else ""}>ℹ️ আমাদের সম্পর্কে</a>'
          f'<a role="menuitem" href="{p}contact">যোগাযোগ</a>'
          f'<a role="menuitem" href="{p}credits">ওপেন সোর্স ও কৃতজ্ঞতা</a>'
          f'<a role="menuitem" href="{p}privacy-policy">গোপনীয়তা নীতি</a>'
          f'<a role="menuitem" href="{p}terms">শর্তাবলী</a>'
          f'</span></span>')
    return f'''<a class="skip-link" href="#main">মূল লেখায় যান</a><div class="topbar"><div class="container topbar-inner">
<span class="topbar-text" id="topbarTip" aria-label="ভ্রমণ আর গল্প - ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি"><strong class="topbar-brand" aria-hidden="true">ভ্রমণ আর গল্প</strong><span class="topbar-tip-sep" aria-hidden="true"> - </span><span class="tip-typed" id="topbarTipText" aria-hidden="true">ভ্রমণ করি • গল্প লিখি • স্মৃতি গড়ি</span></span>
<span class="topbar-social">
<a href="{FBPAGE}" target="_blank" rel="noopener" aria-label="ফেসবুক অফিসিয়াল পেজ — ভ্রমণ আর গল্প" title="ফেসবুক অফিসিয়াল পেজ — ভ্রমণ আর গল্প"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/></svg></a>
<a href="{FB}" target="_blank" rel="noopener" aria-label="ফেসবুক গ্রুপ" title="ফেসবুক গ্রুপ"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/></svg></a>
<a href="{YT}" target="_blank" rel="noopener" aria-label="ইউটিউব চ্যানেল"><svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12z"/></svg></a>
<a href="{TT}" target="_blank" rel="noopener" aria-label="টিকটক"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3.1a2.9 2.9 0 1 0 2 2.7V3h2.9z"/></svg></a>
</span>
<span class="lang-toggle notranslate" translate="no" role="group" aria-label="Language / ভাষা"><button type="button" data-lang="bn">বাংলা</button><span class="lang-sep" aria-hidden="true">|</span><button type="button" data-lang="en">EN</button></span></div></div>
<header class="site-header"><div class="container header-inner">
<a class="brand notranslate" translate="no" href="{home}" aria-label="ভ্রমণ আর গল্প — হোম"><img class="brand-logo" src="{p}images/logo-transparent.png?v=20261220phonelogo" alt="ভ্রমণ আর গল্প" width="305" height="75"></a>
{bell_mobile}
<button class="menu-btn" id="menuBtn" aria-label="মেনু খুলুন" aria-expanded="false" aria-controls="mainNav"><span></span><span></span><span></span></button>
<nav class="main-nav" id="mainNav" aria-label="প্রধান মেনু">{nav}<a class="nav-mobile-only" href="{p}contact">যোগাযোগ</a>{more}</nav>
</div><form class="header-search post-search" data-site-search data-base="{p}" role="search" hidden><label class="sr-only" for="headerSearchInput">সাইটে খুঁজুন</label><input id="headerSearchInput" type="search" autocomplete="off" placeholder="🔍 জায়গা, হোটেল, ট্রেন, বাস — বাংলা/English/Banglish"><button type="submit">খুঁজুন</button><div class="search-results" hidden></div></form></header>'''

def footer(p=""):
    home = p if p else "./"
    return f'''<footer class="site-footer"><div class="footer-journey" data-footer-journey aria-label="বাসের রুট: ঢাকা থেকে কক্সবাজার, মাঝে কুমিল্লা ও ফেনী"><div class="footer-journey-scene" aria-hidden="true"></div><div class="footer-route-track"><div class="footer-route-line"></div><span class="route-stop" style="--x:4%"><span class="route-stop-name">ঢাকা</span><span class="route-stop-sign">🚏</span></span><span class="route-stop" style="--x:34.667%"><span class="route-stop-name">কুমিল্লা</span><span class="route-stop-sign">🚏</span></span><span class="route-stop" style="--x:65.333%"><span class="route-stop-name">ফেনী</span><span class="route-stop-sign">🚏</span></span><span class="route-stop" style="--x:96%"><span class="route-stop-name">কক্সবাজার</span><span class="route-stop-sign">🚏</span></span><span class="route-bus" aria-hidden="true"><svg viewBox="0 0 150 80" width="128" height="68"><ellipse cx="75" cy="73" rx="66" ry="6" fill="rgba(4,11,20,.35)"/><rect x="5" y="8" width="140" height="52" rx="12" fill="#0d47a1"/><rect x="5" y="8" width="140" height="18" rx="9" fill="#1976d2"/><rect x="14" y="14" width="20" height="15" rx="3" fill="#eef5fe"/><rect x="40" y="14" width="20" height="15" rx="3" fill="#eef5fe"/><rect x="66" y="14" width="20" height="15" rx="3" fill="#eef5fe"/><rect x="92" y="14" width="20" height="15" rx="3" fill="#eef5fe"/><path d="M120 14h13a7 7 0 0 1 7 7v8h-20Z" fill="#eef5fe"/><rect x="18" y="33" width="96" height="24" rx="6" fill="#ffffff"/><image href="{p}images/logo-transparent.png?v=20261220phonelogo" x="21" y="34.5" width="90" height="21" preserveAspectRatio="xMidYMid meet"/><circle cx="36" cy="62" r="11" fill="#141414"/><circle cx="36" cy="62" r="5" fill="#d6d3d1"/><circle cx="116" cy="62" r="11" fill="#141414"/><circle cx="116" cy="62" r="5" fill="#d6d3d1"/><circle cx="141" cy="50" r="4.5" fill="#42a5f5"/></svg></span></div></div><div class="container footer-grid">
<div class="footer-about"><a class="footer-logo notranslate" translate="no" href="{home}" aria-label="ভ্রমণ আর গল্প — হোম"><img src="{p}images/logo-transparent.png?v=20261220phonelogo" alt="ভ্রমণ আর গল্প" width="305" height="75" loading="lazy" decoding="async"></a>
<p class="footer-tagline">ভ্রমণ করি • গল্প লিখি • স্মৃতি গড়ি</p>
<p>বাংলাদেশের ৬৪ জেলার সহজ বাংলায় ভ্রমণ গাইড — দর্শনীয় স্থান, হোটেল, যাতায়াত আর খরচের হিসাব এক জায়গায়। আমি ঘুরতে ভালোবাসি তাই ঘুরি আর লিখি। ২০১২ সাল থেকে ঘোরাঘুরি করি, বাংলাদেশসহ পৃথিবীর মাত্র কয়েকটি দেশ ঘুরেছি — <strong>মোঃ আহসান হাবিব ইমন</strong>।</p>
<a class="footer-cta" href="{p}submit">আপনার এলাকার তথ্য পাঠান →</a><a class="footer-mail" href="mailto:info@vromonargolpo.com">✉️ info@vromonargolpo.com</a>
<div class="footer-social-icons"><a class="brand-fb" href="{FBPAGE}" target="_blank" rel="noopener" aria-label="ফেসবুক অফিসিয়াল পেজ — ভ্রমণ আর গল্প" title="ফেসবুক অফিসিয়াল পেজ — ভ্রমণ আর গল্প"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/></svg></a><a class="brand-fb" href="{FB}" target="_blank" rel="noopener" aria-label="ফেসবুক গ্রুপ" title="ফেসবুক গ্রুপ"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/></svg></a><a class="brand-yt" href="{YT}" target="_blank" rel="noopener" aria-label="ইউটিউব চ্যানেল" title="ইউটিউব"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="1.5" y="5" width="21" height="14" rx="4" fill="#FF0000"/><path fill="#fff" d="M10 9.2v5.6L15 12z"/></svg></a><a class="brand-tt" href="{TT}" target="_blank" rel="noopener" aria-label="টিকটক" title="টিকটক"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#000"/><g transform="translate(2.2 2.2) scale(.82)"><path fill="#25F4EE" transform="translate(-.8 -.6)" d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3.1a2.9 2.9 0 1 0 2 2.7V3h2.9z"/><path fill="#FE2C55" transform="translate(.8 .6)" d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3.1a2.9 2.9 0 1 0 2 2.7V3h2.9z"/><path fill="#fff" d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3.1a2.9 2.9 0 1 0 2 2.7V3h2.9z"/></g></svg></a><a class="brand-play" href="{PLAY}" target="_blank" rel="noopener" aria-label="গুগল প্লে স্টোর — Imaginex Creations" title="গুগল প্লে স্টোর"><svg viewBox="0 0 24 24" width="27" height="27" aria-hidden="true"><path fill="#00A0FF" d="M4 2.8v18.4L13.2 12z"/><path fill="#00D563" d="M4 2.8 17.4 10.4 13.2 12z"/><path fill="#FFCE00" d="m17.4 10.4 3 1.6-3 1.6-4.2-1.6z"/><path fill="#FF3A44" d="M4 21.2l13.4-7.6L13.2 12z"/></svg></a></div></div>
<nav class="footer-links" aria-label="ঘুরে দেখুন"><h3>ঘুরে দেখুন</h3><a href="{p}districts/">জেলা গাইড</a><a href="{p}divisions/">বিভাগ গাইড</a><a href="{p}world">বিশ্বভ্রমণ</a><a href="{p}posts/">ভ্রমণ পোস্ট</a><a href="{p}hotels">হোটেল ও রিসোর্ট</a><a href="{p}map">মানচিত্র</a><a href="{p}food-map">খাবারের ম্যাপ</a><a href="{p}public-holidays">সরকারি ছুটি</a></nav>
<nav class="footer-links" aria-label="ভ্রমণ টুলস"><h3>ভ্রমণ টুলস</h3><a href="{p}train">ট্রেনের তথ্য</a><a href="{p}bus">বাস খুঁজুন</a><a href="{p}calculator">বাজেট ক্যালকুলেটর</a><a href="{p}where-today">আজ কোথায় যাব?</a><a href="{p}quiz">ভ্রমণ কুইজ</a><a href="{p}photocard">ফটোকার্ড বানান</a><a class="nav-profile" href="{p}profile"><span class="nav-profile-avatar" aria-hidden="true"><span class="nav-profile-ico">👤</span></span><span class="nav-profile-label">আমার প্রোফাইল</span></a><a href="{p}popular">জনপ্রিয় গাইড</a><a href="{p}travelers">বাংলাদেশের ট্রাভেলার</a></nav>
<nav class="footer-links" aria-label="ভ্রমণ আর গল্প"><h3>ভ্রমণ আর গল্প</h3><a href="{p}about">আমাদের সম্পর্কে</a><a href="{p}editorial-policy">সম্পাদকীয় নীতি</a><a href="{p}privacy-policy">গোপনীয়তা নীতি</a><a href="{p}terms">শর্তাবলি</a><a href="{p}credits">ওপেন সোর্স ও কৃতজ্ঞতা</a><a href="{p}contact">যোগাযোগ</a></nav>
</div><div class="footer-bottom">
<p>খরচ, রুট ও ভাড়া বদলাতে পারে; দেওয়া হিসাব শুধু প্রাথমিক ধারণা। ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।</p>
<p class="footer-copy">© ভ্রমণ আর গল্প দ্বারা সর্বস্বত্ব সংরক্ষিত। এই ওয়েবসাইটের কোনো লেখা অনুমতি ছাড়া ব্যবহার বেআইনি।</p>
<p class="footer-powered">ভ্রমণ আর গল্প — Powered by <a href="https://imaginexcreation.com" target="_blank" rel="noopener">Imaginex Creations</a></p>
<nav class="footer-small-links" aria-label="অন্যান্য লিংক"><a href="#" data-cookie-settings>কুকি সেটিংস</a></nav>
</div></footer>
<nav class="mobile-nav" aria-label="মোবাইল মেনু">
<a href="{home}"><span>🏠</span>হোম</a><a href="{p}districts/"><span>📍</span>জেলা</a>
<a href="{p}hotels"><span>🏨</span>হোটেল</a><a href="{p}posts/"><span>✍️</span>ভ্রমণ পোস্ট</a>
<a class="nav-profile nav-profile-bottom" href="{p}profile"><span class="nav-profile-avatar" aria-hidden="true"><span class="nav-profile-ico">👤</span></span><span class="nav-profile-label">প্রোফাইল</span></a></nav>
<script src="{p}js/menu.js?v=20261220seodesc" defer></script><script src="{p}js/tools-toggle.js?v=20261224toolsfix" defer></script><script src="{p}js/tips.js?v=20261220seodesc" defer></script><script src="{p}js/footer-bus.js?v=20261220seodesc" defer></script><script src="{p}js/lang.js?v=20261220seodesc" defer></script><script src="{p}js/auth.js?v=20261220seodesc" defer></script><script src="{p}js/notifications.js?v=20261220seodesc" defer></script><script src="{p}js/cookie-consent.js?v=20261220seodesc" defer></script><script src="{p}js/animations.js?v=20261220seodesc" defer></script><script src="{p}js/bandarban-notice.js?v=20261220seodesc" defer></script>'''
HEADER = header("../", "districts")
FOOTER = footer("../")

def toc_sidebar(toc, url, title):
    """'এই লেখায়' সাইডবার — js/toc.js scrollspy দিয়ে স্ক্রিনের বিষয় চিহ্নিত করে।"""
    if not toc or len(toc) < 2:
        return ""
    import urllib.parse as _u
    share_url = _u.quote(url, safe="")
    share_text = _u.quote(title, safe="")
    items = "".join(f'<li><a href="#{a}">{html.escape(t)}</a></li>' for a, t in toc)
    return ('<aside class="toc"><h2>এই লেখায়</h2><ol>' + items + "</ol>"
            '<div class="toc-share"><p>শেয়ার করুন</p><div class="toc-share-btns">'
            f'<a href="https://www.facebook.com/sharer/sharer.php?u={share_url}" target="_blank" rel="noopener" aria-label="ফেসবুকে শেয়ার করুন" title="ফেসবুকে শেয়ার করুন">f</a>'
            f'<a href="https://wa.me/?text={share_text}%20{share_url}" target="_blank" rel="noopener" aria-label="হোয়াটসঅ্যাপে শেয়ার করুন" title="হোয়াটসঅ্যাপে শেয়ার করুন">✆</a>'
            '<button type="button" data-copy-link aria-label="লিংক কপি করুন" title="লিংক কপি করুন">🔗</button>'
            "</div></div></aside>")

def social_with_page(article):
    """জেলা গাইডের লেখার শেষে গ্রুপ+YouTube তালিকা থাকলে তার আগে
    অফিসিয়াল পেজের লাইন বসায় (ড্রাফট ফাইল না বদলে, ২০২৬-১২-২২)।"""
    if "Vromonargolpo" in article or "facebook.com/groups/985112460059912" not in article:
        return article
    link = ('আমাদের ফেসবুক অফিসিয়াল পেজ — <a href="https://www.facebook.com/Vromonargolpo" '
            'target="_blank" rel="noopener">ভ্রমণ আর গল্প</a>')
    if "<p>আমাদের ফেসবুক গ্রুপ —" in article:
        return article.replace("<p>আমাদের ফেসবুক গ্রুপ —", f"<p>{link}</p>\n<p>আমাদের ফেসবুক গ্রুপ —", 1)
    if "<li>আমাদের ফেসবুক গ্রুপ —" in article:
        return article.replace("<li>আমাদের ফেসবুক গ্রুপ —", f"<li>{link}</li><li>আমাদের ফেসবুক গ্রুপ —", 1)
    return article

def page(slug, name, division, title, desc, article, toc, cover, related):
    # জেলা হাব পেজের title/desc গাইড পোস্ট থেকে আলাদা (duplicate এড়াতে)
    eng = district_english(slug)
    title = f"{name} জেলা গাইড ({eng}) — সব পোস্ট, হোটেল ও যাতায়াত" if eng else f"{name} জেলা গাইড — সব পোস্ট, হোটেল ও যাতায়াত"
    desc = f"{name} জেলার সব ভ্রমণ পোস্ট এক পেজে — দর্শনীয় স্থান, হোটেলের ফোন নম্বর, যাতায়াত ও খরচের গাইড। {division} বিভাগ।"
    # meta description-এ English নাম স্বাভাবিকভাবে (দৃশ্যমান hero লেখা desc-ই থাকে)
    meta_desc = desc + (f" {eng} district travel guide — places to visit, hotels, phone number, how to go and cost." if eng else "")
    keywords = ([eng, f"{eng} travel guide", f"{eng} hotels", f"{eng} phone number"]
                + district_aliases_en(slug)[1:]
                + [f"{name} জেলা গাইড", f"{name} হোটেল ফোন নম্বর"]) if eng else None
    og_img = cover[0] if cover and not cover[0].lower().split("?")[0].endswith(".svg") else None
    if not og_img:
        guide = ROOT / "content" / "posts" / f"{slug}-travel-guide.md"
        if guide.exists():
            gt = guide.read_text(encoding="utf-8")
            gm = re.search(r"^cover:\s*\"?([^\"\n]+)\"?", gt, re.M)
            cand = [gm.group(1).strip()] if gm else []
            cand += re.findall(r"!\[[^\]]*\]\((https?://[^\s]+)\)", gt)
            og_img = next((u for u in cand if u and not u.lower().split("?")[0].endswith(".svg")), None)
    if not og_img:
        og_img = district_card_image(slug)[0] or None
    cover_html = ""
    if cover:
        url, alt, credit = cover
        src = url + ("&" if "?" in url else "?") + "width=1200"
        fname = url.rstrip("/").split("/")[-1]
        src_link = f' <a href="https://commons.wikimedia.org/wiki/File:{fname}" target="_blank" rel="noopener">উৎস ও লাইসেন্স</a>' if "Special:FilePath" in url else ""
        cover_alt = alt + (f" ({eng})" if eng and eng.lower() not in alt.lower() else "")
        cover_html = (f'<figure class="guide-cover"><img src="{html.escape(src)}" alt="{html.escape(cover_alt)}" width="1200" height="675" fetchpriority="high" decoding="async" '
                      f'onerror="this.onerror=null;this.classList.add(\'img-broken\')">'
                      f'<figcaption>{html.escape(alt)}<span>{html.escape(strip_md_links(credit))}{src_link}</span></figcaption></figure>')
    toc_html = toc_sidebar(toc, f"{SITE}/districts/{slug}",
                           title)
    hotel_btn = ""
    data_js = ROOT / "js" / "hotels-data.js"
    # hotels-data.js minified হলেও ("slug":"x") যেন মেলে — space ধরে নয়
    if data_js.exists() and re.search(r'"slug":\s*"' + re.escape(slug) + '"',
                                      data_js.read_text(encoding="utf-8")):
        hotel_btn = f'<a class="btn btn-primary" href="../posts/{slug}-hotels">🏨 {name} জেলার হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা দেখুন</a>'
    rel = "".join(district_card(s, n, division) for s, n in related)
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(meta_desc or title)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="canonical" href="{SITE}/districts/{slug}">
{seo_tags(title, meta_desc or title, f"{SITE}/districts/{slug}", "article",
  [{"@context": "https://schema.org", "@type": "TouristDestination", "name": name + " জেলা",
    **({"alternateName": district_aliases_en(slug)} if eng else {}),
    "description": meta_desc or title, "url": f"{SITE}/districts/{slug}",
    "containedInPlace": {"@type": "AdministrativeArea", "name": division + " বিভাগ, বাংলাদেশ"}},
   breadcrumb_ld([("হোম", SITE + "/"), ("জেলা গাইড", SITE + "/districts/"),
                  (name + " জেলা", f"{SITE}/districts/{slug}")])], image=og_img, keywords=keywords)}
<link rel="stylesheet" href="../css/style.min.css?v=20261220seodesc"><link rel="stylesheet" href="../css/district.min.css?v=20261220seodesc">
<link rel="icon" type="image/png" href="../images/avatar.png?v=20261220phonelogo">

</head><body>
{HEADER}
<main id="main" tabindex="-1">
<section class="district-hero" style="background:{DIV_COLOR[division]}">
<div class="container">
<p class="breadcrumb"><a href="../">হোম</a> › <a href="./">জেলা গাইড</a> › {division} বিভাগ › {name}</p>
<h1>{name} ভ্রমণ গাইড</h1>
<p class="district-hero-sub">{html.escape(desc or (name + ' জেলার দর্শনীয় স্থান, যাতায়াত, থাকা-খাওয়া ও খরচের পূর্ণাঙ্গ গাইড।'))}</p>
</div></section>
<div class="container guide-layout">
{toc_html}
<article class="guide-article">
{cover_html}
{social_with_page(article)}
<div class="guide-cta">
<h2>আমাদের সাথে যুক্ত থাকুন</h2>
<p>নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।</p>
<div class="community-btns">
{hotel_btn}
<a class="btn btn-fb" href="https://www.facebook.com/Vromonargolpo" target="_blank" rel="noopener">ফেসবুক অফিসিয়াল পেজ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-fb" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-yt" href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">ইউটিউব — <u><b>Habib - The Bangladeshi Traveler</b></u></a>
</div></div>
</article>
</div>
{district_posts_section(slug, name)}
<section class="section section-alt"><div class="container">
<div class="section-head"><div><p class="kicker">{division} বিভাগের আরও জেলা</p><h2>আশপাশের গাইড</h2></div>
<a class="text-link" href="./">সব ৬৪ জেলা →</a></div>
<div class="district-grid">{rel}</div>
</div></section>
</main>
{FOOTER}
<script src="../js/aliases.js?v=20261220seodesc" defer></script><script src="../js/trilingual-search.js?v=20261220seodesc" defer></script><script src="../js/stations-data.js?v=20261220seodesc" defer></script><script src="../js/place-combobox.js?v=20261220seodesc" defer></script><script src="../js/toc.js?v=20261220seodesc" defer></script>
</body></html>"""

def summary_article(slug, name):
    intro, sights = SUMMARY[slug]
    items = "".join(f"<li>{s}</li>" for s in sights)
    return f"""<p>{intro}</p>
<h2 id="sec-1">যা যা দেখবেন</h2><ul>{items}</ul>
<h2 id="sec-2">পূর্ণাঙ্গ গাইড</h2>
<p>{name} জেলার পূর্ণাঙ্গ গাইড — যাতায়াত, থাকা-খাওয়া আর পুরো খরচের হিসাবসহ — এই ওয়েবসাইটে শীঘ্রই যোগ হবে। ততক্ষণে {name} হোটেল ও রিসোর্টের তালিকা আর জনপ্রিয় গাইড দেখে পরিকল্পনা সাজাতে পারেন।</p>
<p><a class="btn btn-primary" href="../posts/{slug}-hotels">{name} হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা দেখুন →</a> <a class="btn btn-outline" href="../popular">জনপ্রিয় গাইড</a></p>
<p>বিঃদ্রঃ সময়ের সাথে সাথে খরচ, রুট, ভাড়া ও আনুষঙ্গিক সবকিছু পরিবর্তিত হতে পারে। যাত্রার আগে সর্বশেষ তথ্য যাচাই করে নিন।</p>"""

def main():
    OUT.mkdir(exist_ok=True)
    by_div = {}
    for slug, name, div, _ in DISTRICTS:
        by_div.setdefault(div, []).append((slug, name))
    full = summary = 0
    for slug, name, div, draft in DISTRICTS:
        related = [(s, n) for s, n in by_div[div] if s != slug][:8]
        if draft:
            path = WS / f"{draft}-travel-guide-draft.md"
            if path.exists():
                title, desc, body = parse_draft(path)
            else:
                # ড্রাফট না থাকলে সাইটের নিজের পোস্ট (content/posts/<slug>-travel-guide.md)
                post = ROOT / "content" / "posts" / f"{draft}-travel-guide.md"
                if not post.exists():
                    print("MISSING DRAFT", path, post); sys.exit(1)
                text = post.read_text(encoding="utf-8")
                title = desc = ""
                body = text.splitlines()
                if body and body[0].strip() == "---":
                    end = next(i for i in range(1, len(body)) if body[i].strip() == "---")
                    for ln in body[1:end]:
                        m = re.match(r'(title|description):\s*"?(.+?)"?\s*$', ln)
                        if m:
                            if m.group(1) == "title": title = m.group(2)
                            else: desc = m.group(2)
                    body = body[end + 1:]
                # পোস্টের আপেক্ষিক লিংক জেলা পেজ থেকে ../posts/ হবে
                body = [re.sub(r'\]\((?!https?://|\.\.|#|/)([a-z0-9-]+)\)', r'](../posts/\1)', ln)
                        for ln in body]
            article, toc, cover = md_to_html(body)
            if not title: title = f"{name} ভ্রমণ গাইড"
            full += 1
        else:
            title = f"{name} ভ্রমণ গাইড: দর্শনীয় স্থান, যাতায়াত ও খরচ"
            desc = SUMMARY[slug][0][:150]
            article = summary_article(slug, name)
            toc = [("sec-1", "যা যা দেখবেন"), ("sec-2", "পূর্ণাঙ্গ গাইড")]
            cover = None
            if slug in CARD_IMAGE_OVERRIDE:
                _f, _c = CARD_IMAGE_OVERRIDE[slug]
                cover = ("https://commons.wikimedia.org/wiki/Special:FilePath/" + _up.quote(_f), name, _c + " (Wikimedia Commons)")
            summary += 1
        (OUT / f"{slug}.html").write_text(
            page(slug, name, div, title, desc, article, toc, cover, related), encoding="utf-8")

    # সব জেলার তালিকার পেজ
    groups = ""
    for div, items in by_div.items():
        cards = "".join(district_card(s, n, div) for s, n in items)
        groups += (f'<section class="section" style="padding:36px 0"><div class="container">'
                   f'<div class="section-head"><div><p class="kicker">{div} বিভাগ</p>'
                   f'<h2>{div} বিভাগের জেলা</h2></div></div>'
                   f'<div class="district-grid">{cards}</div></div></section>')
    index = f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড | ভ্রমণ আর গল্প</title>
<meta name="description" content="বাংলাদেশের ৮ বিভাগের ৬৪ জেলার ভ্রমণ গাইড — দর্শনীয় স্থান, যাতায়াত, হোটেল ও খরচের হিসাব সহজ বাংলায়। Bangladesh district travel guides — Dhaka, Chattogram, Cox's Bazar, Sylhet, Khulna and all 64 districts.">
<meta name="theme-color" content="#1a1a1a">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="canonical" href="{SITE}/districts/">
{seo_tags("বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড", "বাংলাদেশের ৮ বিভাগের ৬৪ জেলার ভ্রমণ গাইড — দর্শনীয় স্থান, যাতায়াত, হোটেল ও খরচের হিসাব সহজ বাংলায়। Bangladesh district travel guides — Dhaka, Chattogram, Cox's Bazar, Sylhet, Khulna and all 64 districts.",
  SITE + "/districts/", "website",
  [{"@context": "https://schema.org", "@type": "CollectionPage", "name": "বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড",
    "url": SITE + "/districts/", "inLanguage": "bn", "publisher": ORG},
   breadcrumb_ld([("হোম", SITE + "/"), ("জেলা গাইড", SITE + "/districts/")])],
  keywords=["Bangladesh travel guide", "64 districts Bangladesh", "Dhaka travel guide", "Cox's Bazar travel guide", "বাংলাদেশ ভ্রমণ গাইড", "৬৪ জেলা"])}
<link rel="icon" type="image/png" href="../images/avatar.png?v=20261220phonelogo">
<link rel="stylesheet" href="../css/style.min.css?v=20261220seodesc"><link rel="stylesheet" href="../css/district.min.css?v=20261220seodesc">
</head><body>
{HEADER}
<main id="main" tabindex="-1">
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#12437c)">
<div class="container">
<p class="breadcrumb"><a href="../">হোম</a> › জেলা গাইড</p>
<h1>৬৪ জেলার ভ্রমণ গাইড</h1>
<p class="district-hero-sub">বিভাগ অনুযায়ী জেলা পছন্দ করুন — প্রতিটি গাইডে দর্শনীয় স্থান, যাতায়াত, থাকা-খাওয়া আর খরচের হিসাব।</p>
</div></section>
{groups}
</main>
{FOOTER}
</body></html>"""
    (OUT / "index.html").write_text(index, encoding="utf-8")
    print(f"done: {full} full guides, {summary} summary pages, 1 index = {full+summary+1} pages")

if __name__ == "__main__":
    main()
