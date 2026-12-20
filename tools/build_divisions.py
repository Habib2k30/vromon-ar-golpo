#!/usr/bin/env python3
# ভ্রমণ আর গল্প — ৮ বিভাগের পেজ (divisions/<slug>.html)
# হোমপেজের বিভাগ কার্ড / মেনুর বিভাগ নামে ক্লিক করলে এই পেজ খোলে:
# বিভাগের সব জেলা + বিভাগের সব পোস্ট (জেলা/ক্যাটাগরি ফিল্টারসহ)।
# পোস্ট তালিকা marker-এর ভেতরে থাকে; build_posts.py CI-তে
# refresh_division_pages() চালায়, তাই অ্যাডমিনের নতুন পোস্টও নিজে নিজে আসে।
import html, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import (ROOT, SITE, ORG, DISTRICTS, DIV_COLOR, header, footer,
                             seo_tags, breadcrumb_ld, load_district_posts,
                             district_card_image, card_img_url, strip_md_links, _bn,
                             district_english, district_aliases_en)

OUT = ROOT / "divisions"
DIV_POSTS_START = "<!-- division-posts:start -->"
DIV_POSTS_END = "<!-- division-posts:end -->"

# slug, নাম, tagline, emoji, hero ছবি (Commons), ছবির ক্রেডিট, পরিচিতি
DIVISIONS = [
    ("dhaka", "ঢাকা", "রাজধানী ও আশপাশের ঐতিহ্য", "🏙️",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Ahsan%20Manzil-Front%20View.jpg?width=1200",
     "ঢাকার আহসান মঞ্জিল — ছবি: Mahbub Hossain Shaheed, CC BY-SA 4.0 (Wikimedia Commons)",
     "রাজধানী ঢাকা আর তার চারপাশের বারোটি জেলা — মোগল আমলের লালবাগ কেল্লা, আহসান মঞ্জিল, সোনারগাঁওয়ের পানাম নগর, টাঙ্গাইলের মহেরা জমিদার বাড়ি আর কিশোরগঞ্জের হাওর। ঐতিহ্য, নদী আর হাওরের মিশেলে এই বিভাগেই সবচেয়ে বেশি জেলা।"),
    ("chattogram", "চট্টগ্রাম", "সমুদ্র, পাহাড় আর দ্বীপ", "🏖️",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Cox%27s%20Bazar%20beach%20%283991311%29.jpg?width=1200",
     "কক্সবাজার সমুদ্র সৈকত — ছবি: Md Faysal Ahmed, CC0 (Wikimedia Commons)",
     "বিশ্বের দীর্ঘতম সমুদ্র সৈকত কক্সবাজার, প্রবাল দ্বীপ সেন্ট মার্টিন, বান্দরবান-রাঙ্গামাটি-খাগড়াছড়ির পাহাড় আর বন্দরনগরী চট্টগ্রাম — সমুদ্র, পাহাড় আর দ্বীপ এক বিভাগেই। বাংলাদেশের সবচেয়ে জনপ্রিয় ভ্রমণ এলাকাগুলো এখানেই।"),
    ("khulna", "খুলনা", "সুন্দরবন ও নদীর দেশ", "🐅",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Sundarban%20Landscape%20during%20monsoon%2017.jpg?width=1200",
     "সুন্দরবন — ছবি: Kingshuk Mondal, CC BY 4.0 (Wikimedia Commons)",
     "বিশ্বের বৃহত্তম ম্যানগ্রোভ বন সুন্দরবন, বাগেরহাটের ষাট গম্বুজ মসজিদ, কুষ্টিয়ার লালন আখড়া আর যশোরের ফুলের রাজ্য গদখালী — নদী, বন আর ইতিহাসের বিভাগ খুলনা।"),
    ("rajshahi", "রাজশাহী", "আম, রেশম আর প্রাচীন নগরী", "🥭",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Shiva%20temple%20at%20Puthia%2C%20Rajshahi.JPG?width=1200",
     "পুঠিয়ার শিব মন্দির, রাজশাহী — ছবি: Tanweer Morshed, CC BY-SA 4.0 (Wikimedia Commons)",
     "আমের রাজধানী রাজশাহী, পুঠিয়ার প্রাচীন মন্দির নগরী, বগুড়ার মহাস্থানগড় আর নওগাঁর পাহাড়পুর বৌদ্ধ বিহার — উত্তরবঙ্গের প্রাচীন ইতিহাস আর পদ্মার পাড়ের শান্ত শহরগুলো এই বিভাগে।"),
    ("barishal", "বরিশাল", "নদী-খালের ভেনিস", "⛵",
     "https://commons.wikimedia.org/wiki/Special:FilePath/%E0%A6%B8%E0%A6%A8%E0%A7%8D%E0%A6%A7%E0%A7%8D%E0%A6%AF%E0%A6%BE%20%E0%A6%A8%E0%A6%A6%E0%A7%80%E0%A6%B0%20%E0%A6%B8%E0%A7%82%E0%A6%B0%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B8%E0%A7%8D%E0%A6%A4.JPG?width=1200",
     "সন্ধ্যা নদীতে সূর্যাস্ত, বরিশাল — ছবি: Nazmulhuqrussell, CC BY-SA 4.0 (Wikimedia Commons)",
     "নদী-খালের জাল ছড়ানো বরিশাল, সাগরকন্যা কুয়াকাটা, ভোলার চর কুকরি-মুকরি আর পিরোজপুরের পেয়ারা বাগান — দক্ষিণের এই বিভাগে ভ্রমণ মানেই নদী আর সাগরের গল্প।"),
    ("sylhet", "সিলেট", "চা বাগান ও হাওরের দেশ", "🍵",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Tea%20gardens%20in%20Sreemangal%2011.jpg?width=1200",
     "শ্রীমঙ্গলের চা বাগান — ছবি: Kritzolina, CC BY-SA 4.0 (Wikimedia Commons)",
     "সবুজ চা বাগান, জাফলংয়ের পাথর-নদী, সুনামগঞ্জের টাঙ্গুয়ার হাওর আর শ্রীমঙ্গলের লাউয়াছড়া বন — পাহাড়, ঝর্ণা আর হাওরের বিভাগ সিলেট।"),
    ("rangpur", "রংপুর", "উত্তরের শান্ত জনপদ", "🌾",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Tajhat_Jamidar_Palace.jpg?width=1200",
     "রংপুরের তাজহাট জমিদার বাড়ি — ছবি: Davidbstanley, CC BY-SA 4.0 (Wikimedia Commons)",
     "তাজহাট জমিদার বাড়ি, দিনাজপুরের কান্তজিউ মন্দির, পঞ্চগড়ের তেঁতুলিয়া থেকে কাঞ্চনজঙ্ঘার দৃশ্য আর তিস্তা-ব্রহ্মপুত্রের চর — উত্তরের শান্ত, সবুজ জনপদ রংপুর বিভাগ।"),
    ("mymensingh", "ময়মনসিংহ", "ব্রহ্মপুত্র ও গারো পাহাড়", "🏞️",
     "https://commons.wikimedia.org/wiki/Special:FilePath/Shoshi_Lodge_(%E0%A6%B6%E0%A6%B6%E0%A7%80_%E0%A6%B2%E0%A6%9C).jpg?width=1200",
     "ময়মনসিংহের শশী লজ — ছবি: Farruk Ahmed Bhuiyan, CC BY-SA 4.0 (Wikimedia Commons)",
     "ব্রহ্মপুত্রের পাড়ের ময়মনসিংহ শহর, নেত্রকোণার বিরিশিরি আর সোমেশ্বরী নদী, শেরপুরের গারো পাহাড় — নদী, পাহাড় আর জমিদার বাড়ির বিভাগ ময়মনসিংহ।"),
]
DIV_BY_NAME = {d[1]: d for d in DIVISIONS}
DISTRICTS_BY_DIV = {}
for _slug, _name, _div, _draft in DISTRICTS:
    DISTRICTS_BY_DIV.setdefault(_div, []).append((_slug, _name))

FILTER_JS = """<script>
(function(){
  var root=document.querySelector("[data-division-posts]");
  if(!root)return;
  var cards=[].slice.call(root.querySelectorAll(".post-card"));
  var count=root.querySelector("[data-filter-count]");
  var empty=root.querySelector("[data-filter-empty]");
  var state={district:"",category:""};
  function apply(){
    var shown=0;
    cards.forEach(function(c){
      var ok=(!state.district||c.getAttribute("data-district")===state.district)
          &&(!state.category||c.getAttribute("data-category")===state.category);
      c.style.display=ok?"":"none"; if(ok)shown++;
    });
    if(count)count.textContent=shown.toLocaleString("bn-BD")+"টি পোস্ট দেখানো হচ্ছে";
    if(empty)empty.hidden=shown!==0;
  }
  root.querySelectorAll("[data-filter-group]").forEach(function(group){
    var key=group.getAttribute("data-filter-group");
    group.addEventListener("click",function(e){
      var btn=e.target.closest("button[data-filter-value]"); if(!btn)return;
      state[key]=btn.getAttribute("data-filter-value");
      group.querySelectorAll("button").forEach(function(b){
        b.classList.toggle("active",b===btn);
        b.setAttribute("aria-pressed",b===btn?"true":"false");
      });
      apply();
    });
  });
  apply();
})();
</script>"""

def _post_card(post, district_name, district_slug):
    fb_img, fb_credit = district_card_image(district_slug)
    img = card_img_url(post["cover"]) if post.get("cover") else fb_img
    credit = strip_md_links(post.get("cover_credit", "")) if post.get("cover") else fb_credit
    onerror = (f"this.onerror=null;this.src='{fb_img}'" if fb_img and fb_img != img
               else "this.remove()")
    eng = district_english(district_slug)
    alt = re.split(r"\s+[—–-]\s+|:", post["title"])[0].strip()
    if eng and eng.lower() not in alt.lower():
        alt = f"{alt} ({eng})"
    thumb = (f'<a class="guide-thumb" href="../posts/{post["slug"]}">'
             + (f'<img src="{html.escape(img)}" alt="{html.escape(alt)}" width="480" height="270" '
                f'loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
             + f'<span class="place">{html.escape(district_name)}</span>'
             + "</a>")
    chips = (f'<span class="chip chip-cat">{html.escape(post["category"])}</span>'
             f'<span class="chip chip-district">📍 {html.escape(district_name)}</span>')
    if post.get("popular", "").lower() == "true":
        chips += '<span class="chip chip-popular">⭐ জনপ্রিয়</span>'
    desc = (post.get("description") or "").strip()
    if len(desc) > 150:
        desc = desc[:147].rsplit(" ", 1)[0] + "…"
    return (f'<article class="guide-card post-card" data-district="{html.escape(district_name)}" '
            f'data-category="{html.escape(post["category"])}">{thumb}<div class="guide-body">'
            f'<div class="guide-meta">{chips}</div>'
            f'<h3><a href="../posts/{post["slug"]}">{html.escape(post["title"])}</a></h3>'
            f'<p>{html.escape(desc)}</p>'
            f'<a class="guide-link" href="../posts/{post["slug"]}">পড়ুন →</a>'
            f'</div></article>')

def division_content_section(div_name, posts_by_district=None):
    """জেলা কার্ড + ফিল্টার + বিভাগের সব পোস্ট (marker-সহ, CI-তে হালনাগাদ হয়)।"""
    if posts_by_district is None:
        posts_by_district = load_district_posts()
    districts = DISTRICTS_BY_DIV[div_name]
    all_posts = []          # (post, district_name, district_slug)
    categories = []
    district_cards = []
    for dslug, dname in districts:
        items = posts_by_district.get(dname, [])
        for post in items:
            all_posts.append((post, dname, dslug))
            if post["category"] not in categories:
                categories.append(post["category"])
        url, _credit = district_card_image(dslug)
        deng = district_english(dslug)
        thumb = (f'<span class="district-thumb"><img src="{html.escape(url)}" alt="{html.escape(dname + (f" ({deng})" if deng else ""))}" width="76" height="56" '
                 f'loading="lazy" decoding="async" onerror="this.parentNode.classList.add(\'no-img\');this.remove()"></span>'
                 if url else '<span class="district-thumb no-img"></span>')
        district_cards.append(
            f'<a class="district-card" href="../districts/{dslug}">{thumb}'
            f'<span><strong>{dname}</strong><small>{_bn(len(items))}টি পোস্ট · জেলা গাইড</small></span>'
            f'<span class="arrow">→</span></a>')
    # popular আগে, তারপর নতুন তারিখ আগে (জেলা পেজের সাজানোর মতোই)
    all_posts.sort(key=lambda t: (t[0].get("popular", "").lower() == "true",
                                  t[0].get("date", "")), reverse=True)
    cat_order = ["দর্শনীয় স্থান", "জেলা গাইড", "হোটেল ও রিসোর্ট", "ভ্রমণ টিপস",
                 "ট্রেনের তথ্য", "ট্রিপ প্ল্যানার", "ঘোষণা"]
    categories.sort(key=lambda c: cat_order.index(c) if c in cat_order else 99)

    def chip_row(group, values, all_label):
        btns = [f'<button type="button" class="filter-chip active" data-filter-value="" '
                f'aria-pressed="true">{all_label}</button>']
        for v in values:
            btns.append(f'<button type="button" class="filter-chip" '
                        f'data-filter-value="{html.escape(v)}" aria-pressed="false">{html.escape(v)}</button>')
        return (f'<div class="filter-row" data-filter-group="{group}" role="group" '
                f'aria-label="{"জেলা" if group == "district" else "ক্যাটাগরি"} অনুযায়ী ফিল্টার">'
                + "".join(btns) + "</div>")

    cards = "".join(_post_card(p, dn, ds) for p, dn, ds in all_posts)
    empty = (f'<p class="empty-note" data-filter-empty hidden>এই ফিল্টারে কোনো পোস্ট পাওয়া যায়নি। '
             f'অন্য জেলা বা ক্যাটাগরি বেছে দেখুন।</p>')
    if not all_posts:
        empty = (f'<p class="empty-note">{html.escape(div_name)} বিভাগের পোস্ট শীঘ্রই আসছে।</p>')
    return (DIV_POSTS_START
            + '<div data-division-posts>'
            + '<section class="section" style="padding:40px 0 10px"><div class="container">'
            + f'<div class="section-head"><div><p class="kicker">{div_name} বিভাগ</p>'
            + f'<h2>{div_name} বিভাগের জেলা</h2></div>'
            + f'<span class="district-posts-count">{_bn(len(districts))}টি জেলা</span></div>'
            + f'<p class="district-posts-sub">জেলায় ক্লিক করলেই সেই জেলার গাইড আর সব পোস্ট খুলবে।</p>'
            + '<div class="district-grid">' + "".join(district_cards) + "</div>"
            + "</div></section>"
            + '<section class="section district-posts" id="division-posts"><div class="container">'
            + f'<div class="section-head"><div><p class="kicker">ভ্রমণ পোস্ট</p>'
            + f'<h2>{div_name} বিভাগের সব পোস্ট</h2></div>'
            + f'<span class="district-posts-count">{_bn(len(all_posts))}টি পোস্ট</span></div>'
            + f'<p class="district-posts-sub">{div_name} বিভাগের সব জেলার দর্শনীয় স্থান, জেলা গাইড আর '
              f'হোটেলের পোস্ট এক জায়গায় — জেলা বা ক্যাটাগরি বেছে ছেঁকে নিন, যেকোনো কার্ডে ক্লিক করলেই পুরো পোস্ট খুলবে।</p>'
            + chip_row("district", [dn for _ds, dn in districts], "সব জেলা")
            + chip_row("category", categories, "সব ক্যাটাগরি")
            + f'<p class="filter-count" data-filter-count aria-live="polite"></p>'
            + '<div class="card-grid">' + cards + "</div>"
            + empty
            + "</div></section>"
            + "</div>"
            + FILTER_JS
            + DIV_POSTS_END)

def division_page(div, posts_by_district):
    slug, name, tagline, emoji, hero, credit, intro = div
    districts = DISTRICTS_BY_DIV[name]
    total = sum(len(posts_by_district.get(dn, [])) for _ds, dn in districts)
    eng = district_english(slug)
    title = f"{name} বিভাগের ভ্রমণ গাইড ({eng}): {_bn(len(districts))} জেলার সব পোস্ট" if eng else f"{name} বিভাগের ভ্রমণ গাইড: {_bn(len(districts))} জেলার সব পোস্ট"
    desc = (f"{name} বিভাগের {_bn(len(districts))}টি জেলার সব ভ্রমণ পোস্ট এক পেজে — "
            f"দর্শনীয় স্থান, জেলা গাইড, হোটেল ও রিসোর্টের ফোন নম্বরসহ {_bn(total)}টি পোস্ট। {tagline}।")
    meta_desc = desc + (f" {eng} division travel guide — district guides, places to visit, hotels and phone number." if eng else "")
    keywords = ([eng, f"{eng} division", f"{eng} travel guide", f"{eng} hotels"]
                + district_aliases_en(slug)[1:]
                + [f"{name} বিভাগ", f"{name} ভ্রমণ গাইড"]) if eng else None
    url = f"{SITE}/divisions/{slug}"
    jsonld = [{"@context": "https://schema.org", "@type": "CollectionPage",
               "name": f"{name} বিভাগের ভ্রমণ গাইড", "description": meta_desc, "url": url,
               "inLanguage": "bn", "publisher": ORG,
               "about": {"@type": "AdministrativeArea", "name": name + " বিভাগ, বাংলাদেশ",
                         **({"alternateName": district_aliases_en(slug)} if eng else {})}},
              breadcrumb_ld([("হোম", SITE + "/"), ("বিভাগ", SITE + "/divisions/"),
                             (name + " বিভাগ", url)])]
    others = "".join(
        f'<a class="district-card" href="{d[0]}"><span class="pin">{d[3]}</span>'
        f'<span><strong>{d[1]} বিভাগ</strong><small>{d[2]}</small></span><span class="arrow">→</span></a>'
        for d in DIVISIONS if d[0] != slug)
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(meta_desc)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="canonical" href="{url}">
{seo_tags(title, meta_desc, url, "website", jsonld, image=hero, keywords=keywords)}
<link rel="stylesheet" href="../css/style.min.css?v=20261220latestfirst"><link rel="stylesheet" href="../css/district.min.css?v=20261220latestfirst">
<link rel="icon" type="image/png" href="../images/avatar.png?v=20261220phonelogo">
</head><body>
{header("../", "districts")}
<main id="main" tabindex="-1">
<section class="district-hero division-hero" style="background:{DIV_COLOR[name]}">
<img class="division-hero-photo" src="{html.escape(hero)}" alt="{html.escape(credit.split(' — ')[0])}" width="1200" height="675" fetchpriority="high" decoding="async" onerror="this.remove()">
<div class="container">
<p class="breadcrumb"><a href="../">হোম</a> › <a href="./">বিভাগ</a> › {name} বিভাগ</p>
<h1>{emoji} {name} বিভাগ</h1>
<p class="district-hero-sub">{html.escape(intro)}</p>
<p class="division-hero-stats"><span>{_bn(len(districts))}টি জেলা</span><span>{_bn(total)}টি পোস্ট</span><span>{html.escape(tagline)}</span></p>
<p class="division-hero-credit">{html.escape(credit.split(" — ")[0])}</p>
</div></section>
{division_content_section(name, posts_by_district)}
<section class="section section-alt"><div class="container">
<div class="section-head"><div><p class="kicker">আরও ঘুরুন</p><h2>অন্য বিভাগগুলো</h2></div>
<a class="text-link" href="../districts/">সব ৬৪ জেলা →</a></div>
<div class="district-grid">{others}</div>
</div></section>
</main>
{footer("../")}
</body></html>"""

def divisions_index(posts_by_district):
    cards = []
    for slug, name, tagline, emoji, hero, credit, _intro in DIVISIONS:
        districts = DISTRICTS_BY_DIV[name]
        total = sum(len(posts_by_district.get(dn, [])) for _ds, dn in districts)
        cards.append(
            f'<a class="division-card" href="{slug}">'
            f'<img class="division-photo" src="{html.escape(card_img_url(hero, 640))}" '
            f'alt="{html.escape(credit.split(" — ")[0])}" width="640" height="360" loading="lazy" decoding="async" onerror="this.remove()">'
            f'<span class="emoji">{emoji}</span><h3>{name} বিভাগ</h3><p>{html.escape(tagline)}</p>'
            f'<p class="count">{_bn(len(districts))}টি জেলা · {_bn(total)}টি পোস্ট →</p>'
            f'</a>')
    title = "বাংলাদেশের ৮ বিভাগের ভ্রমণ গাইড"
    desc = "ঢাকা, চট্টগ্রাম, খুলনা, রাজশাহী, বরিশাল, সিলেট, রংপুর ও ময়মনসিংহ — ৮ বিভাগের জেলা আর সব ভ্রমণ পোস্ট বিভাগ অনুযায়ী সাজানো। Bangladesh divisions travel guide — Dhaka, Chattogram, Khulna, Rajshahi, Barishal, Sylhet, Rangpur and Mymensingh."
    url = SITE + "/divisions/"
    jsonld = [{"@context": "https://schema.org", "@type": "CollectionPage",
               "name": title, "description": desc, "url": url,
               "inLanguage": "bn", "publisher": ORG},
              breadcrumb_ld([("হোম", SITE + "/"), ("বিভাগ", url)])]
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="canonical" href="{url}">
{seo_tags(title, desc, url, "website", jsonld, image=hero, keywords=["Bangladesh divisions", "Dhaka division", "Chattogram division", "Sylhet division", "বাংলাদেশ বিভাগ", "বিভাগ ভ্রমণ গাইড"])}
<link rel="stylesheet" href="../css/style.min.css?v=20261220latestfirst"><link rel="stylesheet" href="../css/district.min.css?v=20261220latestfirst">
<link rel="icon" type="image/png" href="../images/avatar.png?v=20261220phonelogo">
</head><body>
{header("../", "districts")}
<main id="main" tabindex="-1">
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#12437c)">
<div class="container">
<p class="breadcrumb"><a href="../">হোম</a> › বিভাগ</p>
<h1>৮টি বিভাগ, ৬৪টি গল্প</h1>
<p class="district-hero-sub">যে বিভাগে ক্লিক করবেন, সেই বিভাগের সব জেলা আর সব ভ্রমণ পোস্ট এক পেজে পাবেন।</p>
</div></section>
<section class="section"><div class="container">
<div class="division-grid">{''.join(cards)}</div>
</div></section>
</main>
{footer("../")}
</body></html>"""

def build_division_pages():
    OUT.mkdir(exist_ok=True)
    posts_by_district = load_district_posts()
    counts = {}
    for div in DIVISIONS:
        slug, name = div[0], div[1]
        (OUT / f"{slug}.html").write_text(division_page(div, posts_by_district), encoding="utf-8")
        counts[name] = sum(len(posts_by_district.get(dn, []))
                           for _ds, dn in DISTRICTS_BY_DIV[name])
    (OUT / "index.html").write_text(divisions_index(posts_by_district), encoding="utf-8")
    print("division pages:", ", ".join(f"{k} {v}" for k, v in counts.items()),
          f"| total {sum(counts.values())} posts, 8 pages + index")
    return counts

def _refresh_hero_counts(text, div_name, total):
    """Hero stat + meta description-এর পোস্ট সংখ্যা ডেটা থেকে হালনাগাদ করে।
    এগুলো marker-এর বাইরে থাকে, তাই section refresh-এ আগে পুরনো সংখ্যা
    থেকে যেত (যেমন রংপুর hero-তে ১৫, আসলে ৩৩)।"""
    districts = DISTRICTS_BY_DIV[div_name]
    text = re.sub(
        r'(<p class="division-hero-stats"><span>)[^<]*(</span><span>)[^<]*(</span>)',
        lambda m: f"{m.group(1)}{_bn(len(districts))}টি জেলা{m.group(2)}{_bn(total)}টি পোস্ট{m.group(3)}",
        text, count=1)
    text = re.sub(r'(ফোন নম্বরসহ )[০-৯]+(টি পোস্ট)',
                  lambda m: f"{m.group(1)}{_bn(total)}{m.group(2)}", text)
    return text

def _refresh_index_counts(posts_by_district):
    """divisions/index কার্ডের জেলা/পোস্ট সংখ্যা হালনাগাদ করে।"""
    index_path = OUT / "index.html"
    if not index_path.exists():
        return 0
    text = index_path.read_text(encoding="utf-8")
    orig = text
    for slug, name, *_rest in DIVISIONS:
        districts = DISTRICTS_BY_DIV[name]
        total = sum(len(posts_by_district.get(dn, [])) for _ds, dn in districts)
        text = re.sub(
            r'(<h3>' + re.escape(name) + r' বিভাগ</h3>.*?<p class="count">)[^<]*(</p>)',
            lambda m, d=len(districts), t=total: f"{m.group(1)}{_bn(d)}টি জেলা · {_bn(t)}টি পোস্ট →{m.group(2)}",
            text, count=1, flags=re.S)
    if text != orig:
        index_path.write_text(text, encoding="utf-8")
        return 1
    return 0

def refresh_division_pages():
    """কমিট করা বিভাগ HTML-এ জেলা/পোস্ট সেকশন + hero/meta/index পোস্ট সংখ্যা হালনাগাদ করে (CI/build_posts থেকে)।
    পেজ না থাকলে পুরো পেজ তৈরি করে।"""
    if not OUT.exists() or any(not (OUT / f"{d[0]}.html").exists() for d in DIVISIONS):
        return build_division_pages()
    posts_by_district = load_district_posts()
    counts, updated = {}, 0
    for div in DIVISIONS:
        slug, name = div[0], div[1]
        section = division_content_section(name, posts_by_district)
        counts[name] = sum(len(posts_by_district.get(dn, []))
                           for _ds, dn in DISTRICTS_BY_DIV[name])
        page_path = OUT / f"{slug}.html"
        text = page_path.read_text(encoding="utf-8")
        if DIV_POSTS_START in text and DIV_POSTS_END in text:
            new = re.sub(re.escape(DIV_POSTS_START) + r".*?" + re.escape(DIV_POSTS_END),
                         lambda m: section, text, count=1, flags=re.S)
        else:
            new = text.replace("</main>", section + "\n</main>", 1)
        new = _refresh_hero_counts(new, name, counts[name])
        if new != text:
            page_path.write_text(new, encoding="utf-8")
            updated += 1
    updated += _refresh_index_counts(posts_by_district)
    print(f"division post sections: {sum(counts.values())} cards across 8 divisions ({updated} pages updated)")
    return counts

if __name__ == "__main__":
    build_division_pages()
