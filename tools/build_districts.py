#!/usr/bin/env python3
# ভ্রমণ আর গল্প — ৬৪ জেলার পেজ তৈরি
# তৈরি ড্রাফট (~/workspace/<district>-travel-guide-draft.md) থেকে HTML পেজ বানায়।
# এডিটরের নোট (যাচাই নোট, ছবির পরিকল্পনা) পেজে যায় না।
import html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent      # vromon-ar-golpo-site/
WS = ROOT.parent                                            # ~/workspace
OUT = ROOT / "districts"
BLOG = "https://vromonrgolpo.blogspot.com"
TOP10 = BLOG + "/2026/12/bangladesh-best-10-travel-places.html"

# slug, বাংলা নাম, বিভাগ, ড্রাফট ফাইল (না থাকলে None)
DISTRICTS = [
    ("dhaka","ঢাকা","ঢাকা","dhaka"),("gazipur","গাজীপুর","ঢাকা","gazipur"),
    ("narayanganj","নারায়ণগঞ্জ","ঢাকা","sonargaon-panam-nagar"),("tangail","টাঙ্গাইল","ঢাকা","tangail"),
    ("kishoreganj","কিশোরগঞ্জ","ঢাকা","kishoreganj"),("manikganj","মানিকগঞ্জ","ঢাকা","manikganj"),
    ("munshiganj","মুন্সীগঞ্জ","ঢাকা","munshiganj"),("narsingdi","নরসিংদী","ঢাকা","narsingdi"),
    ("faridpur","ফরিদপুর","ঢাকা","faridpur"),("gopalganj","গোপালগঞ্জ","ঢাকা","gopalganj"),
    ("madaripur","মাদারীপুর","ঢাকা","madaripur"),("rajbari","রাজবাড়ী","ঢাকা","rajbari"),
    ("shariatpur","শরীয়তপুর","ঢাকা","shariatpur"),
    ("chattogram","চট্টগ্রাম","চট্টগ্রাম","chattogram"),("coxs-bazar","কক্সবাজার","চট্টগ্রাম",None),
    ("bandarban","বান্দরবান","চট্টগ্রাম","bandarban"),("rangamati","রাঙ্গামাটি","চট্টগ্রাম","rangamati"),
    ("khagrachhari","খাগড়াছড়ি","চট্টগ্রাম","khagrachhari"),("cumilla","কুমিল্লা","চট্টগ্রাম","cumilla"),
    ("chandpur","চাঁদপুর","চট্টগ্রাম","chandpur"),("brahmanbaria","ব্রাহ্মণবাড়িয়া","চট্টগ্রাম","brahmanbaria"),
    ("feni","ফেনী","চট্টগ্রাম","feni"),("noakhali","নোয়াখালী","চট্টগ্রাম","noakhali"),
    ("lakshmipur","লক্ষ্মীপুর","চট্টগ্রাম","lakshmipur"),
    ("khulna","খুলনা","খুলনা","khulna"),("jashore","যশোর","খুলনা",None),
    ("kushtia","কুষ্টিয়া","খুলনা","kushtia"),("satkhira","সাতক্ষীরা","খুলনা","satkhira"),
    ("bagerhat","বাগেরহাট","খুলনা",None),("jhenaidah","ঝিনাইদহ","খুলনা","jhenaidah"),
    ("magura","মাগুরা","খুলনা","magura"),("narail","নড়াইল","খুলনা","narail"),
    ("chuadanga","চুয়াডাঙ্গা","খুলনা","chuadanga"),("meherpur","মেহেরপুর","খুলনা","meherpur"),
    ("rajshahi","রাজশাহী","রাজশাহী","rajshahi"),("bogura","বগুড়া","রাজশাহী","bogura"),
    ("pabna","পাবনা","রাজশাহী","pabna"),("sirajganj","সিরাজগঞ্জ","রাজশাহী","sirajganj"),
    ("naogaon","নওগাঁ","রাজশাহী","naogaon"),("natore","নাটোর","রাজশাহী","natore"),
    ("chapainawabganj","চাঁপাইনবাবগঞ্জ","রাজশাহী","chapainawabganj"),("joypurhat","জয়পুরহাট","রাজশাহী","joypurhat"),
    ("barishal","বরিশাল","বরিশাল","barishal"),("patuakhali","পটুয়াখালী","বরিশাল","kuakata"),
    ("bhola","ভোলা","বরিশাল","bhola"),("barguna","বরগুনা","বরিশাল","barguna"),
    ("pirojpur","পিরোজপুর","বরিশাল","pirojpur"),("jhalokathi","ঝালকাঠি","বরিশাল","jhalokathi"),
    ("sylhet","সিলেট","সিলেট",None),("moulvibazar","মৌলভীবাজার","সিলেট",None),
    ("habiganj","হবিগঞ্জ","সিলেট","habiganj"),("sunamganj","সুনামগঞ্জ","সিলেট",None),
    ("rangpur","রংপুর","রংপুর","rangpur"),("dinajpur","দিনাজপুর","রংপুর","dinajpur"),
    ("kurigram","কুড়িগ্রাম","রংপুর","kurigram"),("gaibandha","গাইবান্ধা","রংপুর","gaibandha"),
    ("lalmonirhat","লালমনিরহাট","রংপুর","lalmonirhat"),("nilphamari","নীলফামারী","রংপুর","nilphamari"),
    ("panchagarh","পঞ্চগড়","রংপুর",None),("thakurgaon","ঠাকুরগাঁও","রংপুর","thakurgaon"),
    ("mymensingh","ময়মনসিংহ","ময়মনসিংহ","mymensingh"),("jamalpur","জামালপুর","ময়মনসিংহ","jamalpur"),
    ("netrokona","নেত্রকোণা","ময়মনসিংহ","birishiri"),("sherpur","শেরপুর","ময়মনসিংহ","sherpur"),
]

DIV_COLOR = {
    "ঢাকা":"linear-gradient(145deg,#0e5c43,#12805c)","চট্টগ্রাম":"linear-gradient(145deg,#0b5e7a,#1293b8)",
    "খুলনা":"linear-gradient(145deg,#14532d,#22a06b)","রাজশাহী":"linear-gradient(145deg,#b45309,#f59e0b)",
    "বরিশাল":"linear-gradient(145deg,#155e75,#0891b2)","সিলেট":"linear-gradient(145deg,#166534,#4ade80)",
    "রংপুর":"linear-gradient(145deg,#7c4a12,#d97706)","ময়মনসিংহ":"linear-gradient(145deg,#365314,#65a30d)",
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

def inline(text):
    # সামাজিক লিংকের <a> ট্যাগ থাকলে style বাদ দিয়ে রাখি
    anchors = []
    def keep(m):
        anchors.append(re.sub(r'\s*style="[^"]*"', '', m.group(0)))
        return f"\x00{len(anchors)-1}\x00"
    text = re.sub(r'<a href="[^"]+"[^>]*>.*?</a>', keep, text)
    text = html.escape(text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    text = re.sub(r'(?<!\*)\*([^*\n]+)\*(?!\*)', r'<em>\1</em>', text)
    text = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', text)
    text = text.replace("<strong>বাংলাদেশের সেরা ১০টি ভ্রমণ স্থান</strong>",
                        f'<a href="{TOP10}" target="_blank" rel="noopener"><strong>বাংলাদেশের সেরা ১০টি ভ্রমণ স্থান</strong></a>')
    for i, a in enumerate(anchors):
        text = text.replace(f"\x00{i}\x00", a.replace('">', '" target="_blank" rel="noopener">', 1))
    return text

def figure(url, alt, credit):
    src = url + ("&" if "?" in url else "?") + "width=1200"
    fname = url.rstrip("/").split("/")[-1]
    src_link = f' <a href="https://commons.wikimedia.org/wiki/File:{fname}" target="_blank" rel="noopener">উৎস ও লাইসেন্স</a>' if "Special:FilePath" in url else ""
    cap = f"<figcaption>{html.escape(alt)}" + (f"<span>{html.escape(credit)}{src_link}</span>" if credit or src_link else "") + "</figcaption>"
    return (f'<figure class="guide-figure"><img src="{html.escape(src)}" alt="{html.escape(alt)}" '
            f'loading="lazy" onerror="this.closest(\'figure\').remove()">{cap}</figure>')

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

def md_to_html(lines):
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
                mm = re.match(r'!\[([^\]]*)\]\((https?://.+)\)$', t)
                if mm: alt, url = mm.group(1), mm.group(2).replace(" ", "%20")
                elif t.startswith("http"): url = t.replace(" ", "%20")
                elif t.lower().startswith("alt:"): alt = t[4:].strip().strip('"')
                elif t.startswith("ক্রেডিট:"): credit = clean_credit(t[8:].strip())
                j += 1
            if url:
                if cover is None: cover = (url, alt, credit)
                else: out.append(figure(url, alt, credit))
            i = j; continue
        m = re.match(r'!\[([^\]]*)\]\((https?://.+)\)$', s)
        if m:
            alt, url, credit = m.group(1), m.group(2).replace(" ", "%20"), ""
            for k in (1, 2):
                if i + k < n and lines[i+k].strip().startswith("*ছবি"):
                    credit = clean_credit(lines[i+k].strip().strip("*")); i += k; break
                if i + k < n and lines[i+k].strip():
                    break
            if cover is None: cover = (url, alt, credit)
            else: out.append(figure(url, alt, credit))
            i += 1; continue
        if s.startswith("[") and "লিংক" in s and "http" in s:   # এডিটরের লিংক-নোট
            i += 1; continue
        if s.startswith("## "):
            text = s[3:].strip(); anchor = f"sec-{len(toc)+1}"
            toc.append((anchor, text))
            out.append(f'<h2 id="{anchor}">{inline(text)}</h2>'); i += 1; continue
        if s.startswith("### "):
            out.append(f"<h3>{inline(s[4:].strip())}</h3>"); i += 1; continue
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

HEADER = """<header class="site-header"><div class="container header-inner">
<a class="brand" href="../index.html"><span class="brand-mark"><svg viewBox="0 0 48 48" width="40" height="40"><circle cx="24" cy="24" r="22" fill="#0b3d2e"/><path d="M8 32 L18 16 L25 26 L30 19 L40 32 Z" fill="#f5b942"/><circle cx="34" cy="13" r="4" fill="#ff7a45"/></svg></span>
<span class="brand-text"><strong>ভ্রমণ আর গল্প</strong><small>বাংলাদেশ ঘুরুন, গল্প জমান</small></span></a>
<button class="menu-btn" id="menuBtn" aria-label="মেনু খুলুন" aria-expanded="false"><span></span><span></span><span></span></button>
<nav class="main-nav" id="mainNav">
<a href="../index.html#divisions">বিভাগ</a><a href="index.html">৬৪ জেলা</a>
<a href="../index.html#popular">জনপ্রিয় গাইড</a><a href="../hotels.html">হোটেল ও রিসোর্ট</a>
<a href="../index.html#tools">ট্রিপ প্ল্যানার</a><a href="../index.html#calculator">বাজেট ক্যালকুলেটর</a>
<a class="nav-cta" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ</a>
</nav></div></header>"""

FOOTER = """<footer class="site-footer"><div class="container footer-grid">
<div><p class="footer-brand">ভ্রমণ আর গল্প</p>
<p>বাংলাদেশের ৬৪ জেলার সহজ বাংলায় ভ্রমণ গাইড। মালিক ও লেখক: <strong>আহসান হাবিব ইমন</strong> (Habib - The Bangladeshi Traveler)।</p></div>
<nav><h3>গাইড</h3><a href="../index.html#divisions">বিভাগসমূহ</a><a href="index.html">৬৪ জেলা</a><a href="../index.html#popular">জনপ্রিয় গাইড</a></nav>
<nav><h3>টুলস</h3><a href="../index.html#tools">ট্রিপ প্ল্যানার</a><a href="../hotels.html">হোটেল ও রিসোর্ট</a><a href="../index.html#calculator">বাজেট ক্যালকুলেটর</a></nav>
<nav><h3>যুক্ত থাকুন</h3>
<a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ</a>
<a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">ইউটিউব চ্যানেল</a>
<a href="https://www.tiktok.com/@bangladeshitravelerhabib" target="_blank" rel="noopener">টিকটক</a></nav>
</div><div class="container footer-bottom">
<p>খরচ, রুট ও ভাড়া বদলাতে পারে; দেওয়া হিসাব শুধু প্রাথমিক ধারণা। ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।</p>
<p>© সর্বস্বত্ব সংরক্ষিত । এই ওয়েবসাইটের কোনো লেখা অনুমতি ছাড়া ব্যবহার বেআইনি।</p>
</div></footer>
<nav class="mobile-nav"><a href="../index.html"><span>🏠</span>হোম</a><a href="index.html"><span>📍</span>জেলা</a>
<a href="../hotels.html"><span>🏨</span>হোটেল</a><a href="../index.html#tools"><span>🧭</span>প্ল্যানার</a>
<a href="../index.html#calculator"><span>🧮</span>বাজেট</a></nav>
<script>const b=document.getElementById('menuBtn'),nv=document.getElementById('mainNav');
b.addEventListener('click',()=>{const o=nv.classList.toggle('open');b.setAttribute('aria-expanded',o)});
nv.addEventListener('click',e=>{if(e.target.closest('a'))nv.classList.remove('open')});</script>"""

def page(slug, name, division, title, desc, article, toc, cover, related):
    cover_html = ""
    if cover:
        url, alt, credit = cover
        src = url + ("&" if "?" in url else "?") + "width=1600"
        fname = url.rstrip("/").split("/")[-1]
        src_link = f' <a href="https://commons.wikimedia.org/wiki/File:{fname}" target="_blank" rel="noopener">উৎস ও লাইসেন্স</a>' if "Special:FilePath" in url else ""
        cover_html = (f'<figure class="guide-cover"><img src="{html.escape(src)}" alt="{html.escape(alt)}" '
                      f'onerror="this.closest(\'figure\').remove()">'
                      f'<figcaption>{html.escape(alt)}<span>{html.escape(credit)}{src_link}</span></figcaption></figure>')
    toc_html = ""
    if toc:
        toc_html = ('<aside class="toc"><h2>এই গাইডে যা আছে</h2><ol>' +
                    "".join(f'<li><a href="#{a}">{html.escape(t)}</a></li>' for a, t in toc) + "</ol></aside>")
    hotel_btn = ""
    data_js = ROOT / "js" / "hotels-data.js"
    if data_js.exists() and f'"slug": "{slug}"' in data_js.read_text(encoding="utf-8"):
        hotel_btn = f'<a class="btn btn-primary" href="../hotels.html?district={slug}">🏨 {name} জেলার হোটেল ও রিসোর্ট দেখুন</a>'
    rel = "".join(f'<a class="district-card" href="{s}.html"><span class="pin">📍</span>'
                  f'<span><strong>{n}</strong><small>{division} বিভাগ</small></span><span class="arrow">→</span></a>'
                  for s, n in related)
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc or title)}">
<meta name="theme-color" content="#0b3d2e">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/style.css"><link rel="stylesheet" href="../css/district.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='46' fill='%230b3d2e'/><text x='50' y='66' font-size='52' text-anchor='middle' fill='%23f5b942'>ভ</text></svg>">
</head><body>
{HEADER}
<main>
<section class="district-hero" style="background:{DIV_COLOR[division]}">
<div class="container">
<p class="breadcrumb"><a href="../index.html">হোম</a> › <a href="index.html">৬৪ জেলা</a> › {division} বিভাগ › {name}</p>
<h1>{name} ভ্রমণ গাইড</h1>
<p class="district-hero-sub">{html.escape(desc or (name + ' জেলার দর্শনীয় স্থান, যাতায়াত, থাকা-খাওয়া ও খরচের পূর্ণাঙ্গ গাইড।'))}</p>
</div></section>
<div class="container guide-layout">
{toc_html}
<article class="guide-article">
{cover_html}
{article}
<div class="guide-cta">
<h2>আমাদের সাথে যুক্ত থাকুন</h2>
<p>নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।</p>
<div class="community-btns">
{hotel_btn}
<a class="btn btn-fb" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-yt" href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">ইউটিউব — <u><b>Habib - The Bangladeshi Traveler</b></u></a>
</div></div>
</article>
</div>
<section class="section section-alt"><div class="container">
<div class="section-head"><div><p class="kicker">{division} বিভাগের আরও জেলা</p><h2>আশপাশের গাইড</h2></div>
<a class="text-link" href="index.html">সব ৬৪ জেলা →</a></div>
<div class="district-grid">{rel}</div>
</div></section>
</main>
{FOOTER}
</body></html>"""

def summary_article(slug, name):
    intro, sights = SUMMARY[slug]
    items = "".join(f"<li>{s}</li>" for s in sights)
    return f"""<p>{intro}</p>
<h2 id="sec-1">যা যা দেখবেন</h2><ul>{items}</ul>
<h2 id="sec-2">পূর্ণাঙ্গ গাইড</h2>
<p>{name} জেলার বিস্তারিত গাইড — যাতায়াত, থাকা-খাওয়া আর পুরো খরচের হিসাবসহ — আমাদের ব্লগে প্রকাশিত আছে, আর এই ওয়েবসাইটেও শীঘ্রই পূর্ণাঙ্গ পেজ যোগ হবে।</p>
<p><a class="btn btn-primary" href="{BLOG}/search?q={name}" target="_blank" rel="noopener">ব্লগে {name} গাইড পড়ুন →</a></p>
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
            if not path.exists():
                print("MISSING DRAFT", path); sys.exit(1)
            title, desc, body = parse_draft(path)
            article, toc, cover = md_to_html(body)
            if not title: title = f"{name} ভ্রমণ গাইড"
            full += 1
        else:
            title = f"{name} ভ্রমণ গাইড: দর্শনীয় স্থান, যাতায়াত ও খরচ"
            desc = SUMMARY[slug][0][:150]
            article = summary_article(slug, name)
            toc = [("sec-1", "যা যা দেখবেন"), ("sec-2", "পূর্ণাঙ্গ গাইড")]
            cover = None
            summary += 1
        (OUT / f"{slug}.html").write_text(
            page(slug, name, div, title, desc, article, toc, cover, related), encoding="utf-8")

    # সব জেলার তালিকার পেজ
    groups = ""
    for div, items in by_div.items():
        cards = "".join(f'<a class="district-card" href="{s}.html"><span class="pin">📍</span>'
                        f'<span><strong>{n}</strong><small>{div} বিভাগ</small></span><span class="arrow">→</span></a>'
                        for s, n in items)
        groups += (f'<section class="section" style="padding:36px 0"><div class="container">'
                   f'<div class="section-head"><div><p class="kicker">{div} বিভাগ</p>'
                   f'<h2>{div} বিভাগের জেলা</h2></div></div>'
                   f'<div class="district-grid">{cards}</div></div></section>')
    index = f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড | ভ্রমণ আর গল্প</title>
<meta name="description" content="বাংলাদেশের ৮ বিভাগের ৬৪ জেলার ভ্রমণ গাইড — দর্শনীয় স্থান, যাতায়াত, হোটেল ও খরচের হিসাব সহজ বাংলায়।">
<meta name="theme-color" content="#0b3d2e">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/style.css"><link rel="stylesheet" href="../css/district.css">
</head><body>
{HEADER}
<main>
<section class="district-hero" style="background:linear-gradient(145deg,#073325,#12805c)">
<div class="container">
<p class="breadcrumb"><a href="../index.html">হোম</a> › ৬৪ জেলা</p>
<h1>৬৪ জেলার ভ্রমণ গাইড</h1>
<p class="district-hero-sub">বিভাগ অনুযায়ী জেলা বেছে নিন — প্রতিটি গাইডে দর্শনীয় স্থান, যাতায়াত, থাকা-খাওয়া আর খরচের হিসাব।</p>
</div></section>
{groups}
</main>
{FOOTER}
</body></html>"""
    (OUT / "index.html").write_text(index, encoding="utf-8")
    print(f"done: {full} full guides, {summary} summary pages, 1 index = {full+summary+1} pages")

if __name__ == "__main__":
    main()
