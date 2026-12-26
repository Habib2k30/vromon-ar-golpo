#!/usr/bin/env python3
# এলাকা অনুযায়ী হোটেল পোস্ট (content/posts/<slug>-hotels.md) তৈরি করে।
# তথ্য: js/hotels-data.js (হোটেল) + tools/hotel-details-*.json (রুম/সুবিধা/ইমেইল,
# অফিসিয়াল সূত্রে যাচাই করা) + districts/<slug>.html (যাতায়াত/দর্শনীয় স্থান)।
# কোনো তথ্য বানানো হয় না — সুবিধা/রুমের তথ্য সূত্রে না থাকলে লেখা হয় না।
import glob, html, json, pathlib, re
from collections import Counter, OrderedDict
import sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import district_english

ROOT = pathlib.Path(__file__).resolve().parent.parent
BN = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
bn = lambda n: str(n).translate(BN)

BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

def normalize_tel(tel):
    """ফোন নম্বর আন্তর্জাতিক (+880) ফরম্যাটে — tel: লিংক ও structured data-র জন্য।"""
    t = str(tel or "").translate(BN_DIGITS).strip()
    digits = re.sub(r"\D", "", t)
    if digits.startswith("880"):
        return "+" + digits
    if digits.startswith("0"):
        return "+880" + digits[1:]
    return t

def english_name(name):
    m = re.search(r"\(([^)]*[A-Za-z][^)]*)\)\s*$", name or "")
    return m.group(1).strip() if m else ""

def hotel_anchor(hotel, index, seen):
    """প্রতিটি হোটেলের heading-এর স্থায়ী unique anchor (ইংরেজি নাম থাকলে তা দিয়ে)।"""
    eng = english_name(hotel.get("name", ""))
    base = re.sub(r"[^a-z0-9]+", "-", eng.lower()).strip("-") if eng else ""
    if not base:
        base = f"hotel-{index}"
    anchor, n = base, 2
    while anchor in seen:
        anchor = f"{base}-{n}"; n += 1
    seen.add(anchor)
    return anchor

DISTRICT_SLUG_EXTRA = {'ঢাকা':'dhaka','গাজীপুর':'gazipur','নারায়ণগঞ্জ':'narayanganj','টাঙ্গাইল':'tangail','কিশোরগঞ্জ':'kishoreganj','মানিকগঞ্জ':'manikganj','মুন্সীগঞ্জ':'munshiganj','নরসিংদী':'narsingdi','ফরিদপুর':'faridpur','গোপালগঞ্জ':'gopalganj','মাদারীপুর':'madaripur','রাজবাড়ী':'rajbari','শরীয়তপুর':'shariatpur','চট্টগ্রাম':'chattogram','কক্সবাজার':'coxs-bazar','বান্দরবান':'bandarban','রাঙ্গামাটি':'rangamati','খাগড়াছড়ি':'khagrachhari','কুমিল্লা':'cumilla','চাঁদপুর':'chandpur','ব্রাহ্মণবাড়িয়া':'brahmanbaria','ফেনী':'feni','নোয়াখালী':'noakhali','লক্ষ্মীপুর':'lakshmipur','খুলনা':'khulna','যশোর':'jashore','কুষ্টিয়া':'kushtia','সাতক্ষীরা':'satkhira','বাগেরহাট':'bagerhat','ঝিনাইদহ':'jhenaidah','মাগুরা':'magura','নড়াইল':'narail','চুয়াডাঙ্গা':'chuadanga','মেহেরপুর':'meherpur','রাজশাহী':'rajshahi','বগুড়া':'bogura','পাবনা':'pabna','সিরাজগঞ্জ':'sirajganj','নওগাঁ':'naogaon','নাটোর':'natore','চাঁপাইনবাবগঞ্জ':'chapainawabganj','জয়পুরহাট':'joypurhat','বরিশাল':'barishal','পটুয়াখালী':'patuakhali','ভোলা':'bhola','বরগুনা':'barguna','পিরোজপুর':'pirojpur','ঝালকাঠি':'jhalokathi','সিলেট':'sylhet','মৌলভীবাজার':'moulvibazar','হবিগঞ্জ':'habiganj','সুনামগঞ্জ':'sunamganj','রংপুর':'rangpur','দিনাজপুর':'dinajpur','কুড়িগ্রাম':'kurigram','গাইবান্ধা':'gaibandha','লালমনিরহাট':'lalmonirhat','নীলফামারী':'nilphamari','পঞ্চগড়':'panchagarh','ঠাকুরগাঁও':'thakurgaon','ময়মনসিংহ':'mymensingh','জামালপুর':'jamalpur','নেত্রকোণা':'netrokona','শেরপুর':'sherpur'}

def load_hotels():
    raw = (ROOT / "js" / "hotels-data.js").read_text(encoding="utf-8")
    hotels = json.loads(raw[raw.index("["):raw.rindex("]") + 1])
    # অ্যাডমিন প্যানেল থেকে যোগ করা হোটেল (content/hotels-extra.json)
    extra_path = ROOT / "content" / "hotels-extra.json"
    if extra_path.exists():
        try:
            for h in json.loads(extra_path.read_text(encoding="utf-8")):
                if not isinstance(h, dict) or not h.get("name"):
                    continue
                slug = DISTRICT_SLUG_EXTRA.get(h.get("district", ""), "")
                if not slug:
                    continue
                hotels.append({
                    "name": h["name"], "district": h.get("district", ""), "slug": slug,
                    "division": "", "area": h.get("area", ""), "address": h.get("address", ""),
                    "price": h.get("rent", ""), "priceMin": 0, "priceMax": 0,
                    "phone": h.get("phone", ""), "tel": normalize_tel(h.get("phone", "")),
                    "page": "", "maps": "", "note": h.get("note", ""),
                    "type": "হোটেল", "star": int(h["star"]) if str(h.get("star", "")).isdigit() else 0,
                })
        except Exception:
            pass
    return hotels

def load_details():
    """রুমের ধরন/সুবিধা/ইমেইল — tools/hotel-details-*.json থেকে (slug|নাম চাবি)।"""
    details = {}
    for path in sorted(glob.glob(str(ROOT / "tools" / "hotel-details-*.json"))):
        try:
            details.update(json.loads(pathlib.Path(path).read_text(encoding="utf-8")))
        except Exception:
            pass
    return details

def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def possessive(district):
    """ঢাকা→ঢাকার, সুনামগঞ্জ→সুনামগঞ্জের, পটুয়াখালী→পটুয়াখালীর"""
    if district.endswith(("া", "ী", "ি", "ু", "ূ", "ে", "ো")):
        return district + "র"
    return district + "ের"

def money(n):
    return "৳" + bn(f"{int(n):,}")

def clean_note(note):
    """ডেটার note থেকে ফোন নম্বর/অগোছালো অংশ বাদ দিয়ে বর্ণনার বাক্য।"""
    t = (note or "").strip()
    if not t:
        return ""
    t = re.sub(r"\+?880[\d\s-]{8,}", "", t)
    t = re.sub(r"০১[\d০-৯\s-]{8,}", "", t)
    t = re.sub(r"\s*[,/]\s*(?=[।;])", "", t)
    t = re.sub(r"\s+", " ", t).strip(" ,;/")
    t = re.sub(r"(।\s*){2,}", "। ", t).strip()
    # ভাড়ার তথ্য টেবিলেই আছে; note-এর ভাড়া-বাক্য বাদ
    parts = [p.strip() for p in t.split("।") if p.strip()
             and not re.search(r"ভাড়া|প্রবেশ ফি|ছাড়ের কথা", p)]
    t = "। ".join(parts)
    if t and not t.endswith("।"):
        t += "।"
    return t if len(t) >= 15 else ""

BANDARBAN_WARN = "⚠️ বান্দরবানে সতর্কতা: ১৯ ডিসেম্বর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত রুমা, থানচি ও রোয়াংছড়ি উপজেলায় পর্যটক ভ্রমণে নিষেধাজ্ঞা চলছে, আর চিম্বুক–নীলগিরি রুটে (১০ ডিসেম্বর ২০২৬-এর নির্দেশনায়) ভ্রমণে নিরুৎসাহিত করা হয়েছে — ওই এলাকার হোটেল/রিসোর্টে এখন বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।"
NILGIRI_WARN = "⚠️ নীলগিরি রুটে নিরুৎসাহ বহাল (১০ ডিসেম্বর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — এখন এখানে যাবেন না, বুকিং/অগ্রিম পাঠাবেন না। নাম-ভাড়া শুধু তথ্যের জন্য রাখা হলো; নির্দেশনা স্বাভাবিক হলে তখনকার নোটিশ দেখে খোঁজ নেবেন।"

SAJEK_WARN = "⚠️ সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ (২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত, রাঙামাটি জেলা প্রশাসন) — বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।"

def is_nilgiri(h):
    """নীলগিরি রিসোর্ট কিনা — নিরুৎসাহ বহাল থাকায় বুকিং-উৎসাহ বাদ।"""
    blob = " ".join(str(h.get(k) or "") for k in ("area", "address", "name"))
    return "নীলগিরি" in blob or "nilgiri" in blob.lower()

def is_sajek(h):
    """সাজেকের হোটেল কিনা — এলাকা/ঠিকানা/নামে সাজেক থাকলে।"""
    blob = " ".join(str(h.get(k) or "") for k in ("area", "address", "name"))
    return "সাজেক" in blob or "sajek" in blob.lower()

def strip_booking(text):
    """সাজেক এন্ট্রিতে বুকিং-উৎসাহের বাক্য বাদ (বন্ধ থাকা অবস্থায়)।"""
    parts = [p.strip() for p in (text or "").split("।") if p.strip() and "বুকিং" not in p]
    return ("। ".join(parts) + "।") if parts else ""

def describe(h, district, detail):
    """২–৪ বাক্যের নিজের বর্ণনা — এলাকা/ধরন/কার জন্য উপযোগী/যাচাই করা সুবিধা।"""
    name = re.sub(r"\s*\([^)]*\)\s*$", "", h["name"]).strip()
    area = (h.get("area") or "").strip()
    typ = h.get("type") or "হোটেল"
    sajek = is_sajek(h)
    nilgiri = is_nilgiri(h)
    gated = sajek or nilgiri
    sentences = []
    if sajek:
        sentences.append(f"{name} সাজেক এলাকার একটি {typ} — সাজেক বন্ধ থাকায় শুধু তথ্যের জন্য তালিকায় রাখা হলো।")
    elif nilgiri:
        sentences.append(f"{name} নীলগিরির চূড়ার একটি {typ} — নীলগিরি রুটে নিরুৎসাহ বহাল থাকায় শুধু তথ্যের জন্য তালিকায় রাখা হলো, এখন বুকিং করবেন না।")
    elif "হাউসবোট" in h["name"] or "হাউসবোট" in area:
        sentences.append(f"{name} টাঙ্গুয়ার হাওরে রাত কাটানোর হাউসবোট — হাওরের পানিতে ভেসে সূর্যোদয়-সূর্যাস্ত দেখতে চাইলে এ ধরনের নৌকায় থাকা সবচেয়ে উপযোগী।")
    elif typ == "রিসোর্ট":
        sentences.append(f"{name} {area + ' এলাকার ' if area else ''}একটি রিসোর্ট, {district} ঘুরতে এসে নিরিবিলি পরিবেশে থাকতে চাওয়া পরিবার ও দলগত ভ্রমণকারীদের জন্য উপযোগী।")
    elif typ == "কটেজ":
        sentences.append(f"{name} {area + ' এলাকার ' if area else ''}কটেজ ধরনের থাকার জায়গা, প্রকৃতির কাছাকাছি শান্ত পরিবেশ পছন্দ যাদের তাদের জন্য ভালো।")
    else:
        sentences.append(f"{name} {area + ' এলাকার ' if area else ''}একটি আবাসিক হোটেল, {district} শহরে কাজে বা ঘুরতে এসে থাকার জন্য সুবিধাজনক।")
    if h.get("star"):
        sentences.append(f"তালিকায় এটি {bn(h['star'])} তারকা মানের {typ} হিসেবে উল্লেখ আছে" + ("।" if gated else " — বুকিংয়ের আগে হোটেল থেকে যাচাই করে নিন।"))
    note = clean_note(h.get("note"))
    if gated:
        note = strip_booking(note)
    if note and name not in note:
        sentences.append(note)
    elif note:
        sentences.append(note.split("।", 1)[-1].strip() or note)
    facilities = (detail or {}).get("facilities", "").strip()
    if gated:
        facilities = strip_booking(facilities).rstrip("।")
    if facilities:
        sentences.append(f"সুবিধার মধ্যে আছে {facilities}।")
    if sajek:
        sentences.append("ভাড়ার তথ্য শুধু ধারণার জন্য (আনুমানিক)। " + SAJEK_WARN)
    elif nilgiri:
        sentences.append("ভাড়ার তথ্য শুধু ধারণার জন্য (আনুমানিক)। " + NILGIRI_WARN)
    elif h.get("price") and h.get("priceMin") is not None:
        budget = "বাজেটের মধ্যে" if h["priceMin"] < 2000 else ("মাঝারি বাজেটে" if h["priceMin"] < 5000 else "আরামদায়ক থাকার জন্য")
        sentences.append(f"ভাড়ার দিক থেকে এটি {budget} পড়ে; মৌসুম অনুযায়ী দাম বদলাতে পারে বলে বুকিংয়ের আগে ফোনে যাচাই করে নিন।")
    else:
        sentences.append("রুমের ভাড়া মৌসুম অনুযায়ী বদলায়, তাই বুকিংয়ের আগে ফোনে জেনে নিন।")
    if not gated and ("চিম্বুক রোড" in (h.get("address") or "") or "থানচি রোড" in (h.get("address") or "")):
        sentences.append("ঠিকানা চিম্বুক/থানচি সড়কের দিকে — রওনার আগে জেলা প্রশাসনের সর্বশেষ নোটিশে ওই সড়কের অবস্থা যাচাই করে নিন, চিম্বুকের দিকে এগোবেন না।")
    return " ".join(s for s in sentences if s)

def guide_sections(slug):
    """জেলা গাইড থেকে (যাতায়াত অনুচ্ছেদ, যাতায়াত অ্যাঙ্কর, দর্শনীয় স্থানের নাম, অ্যাঙ্কর)"""
    page = ROOT / "districts" / f"{slug}.html"
    if not page.exists():
        return "", "", [], ""
    t = page.read_text(encoding="utf-8")
    toc = re.findall(r'href="#(sec-\d+)">([^<]+)</a>', t)
    transport_anchor = sights_anchor = ""
    for anchor, title in toc:
        if not transport_anchor and ("কীভাবে যাবেন" in title or "যাতায়াত" in title):
            transport_anchor = anchor
        if not sights_anchor and "যা যা দেখবেন" in title:
            sights_anchor = anchor
    transport_text = ""
    if transport_anchor:
        m = re.search(rf'id="{transport_anchor}"[^>]*>(.*?)(?=<h2 |</article>)', t, re.S)
        pm = re.search(r"<p>(.*?)</p>", m.group(1), re.S) if m else None
        if pm:
            transport_text = strip_tags(pm.group(1))
            if len(transport_text) > 420:
                transport_text = transport_text[:420].rsplit(" ", 1)[0] + "…"
    sights = []
    if sights_anchor:
        m = re.search(rf'id="{sights_anchor}"[^>]*>(.*?)(?=<h2 |</article>)', t, re.S)
        if m:
            sights = [strip_tags(x) for x in re.findall(r"<h3[^>]*>(.*?)</h3>", m.group(1), re.S)][:8]
    return transport_text, transport_anchor, sights, sights_anchor

WARNINGS = {
    "bandarban": "> **⚠️ বান্দরবানে সতর্কতা: ১৯ ডিসেম্বর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত রুমা, থানচি ও রোয়াংছড়ি উপজেলায় পর্যটক ভ্রমণে নিষেধাজ্ঞা চলছে, আর চিম্বুক–নীলগিরি রুটে (১০ ডিসেম্বর ২০২৬-এর নির্দেশনায়) ভ্রমণে নিরুৎসাহিত করা হয়েছে — ওই এলাকার হোটেল/রিসোর্টে এখন বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।** শহর ও নীলাচল-মেঘলা এলাকার হোটেলের তথ্য স্বাভাবিকভাবেই দেওয়া হলো; নীলগিরি রিসোর্টের তথ্য শুধু জানার জন্য।",
    "rangamati": "> **⚠️ সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ (২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত, রাঙামাটি জেলা প্রশাসন) — বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।** সাজেকের হোটেল/রিসোর্টের নাম-নম্বর শুধু তথ্যের জন্য দেওয়া হলো।",
    "coxs-bazar": "> **⚠️ সেন্টমার্টিন যাওয়ার আগে যাচাই করুন:** সেন্টমার্টিনে পর্যটক যাতায়াত মৌসুমভিত্তিক ও সরকারি নিয়মে নিয়ন্ত্রিত — অনুমোদিত জাহাজ, QR ট্রাভেল পাস ও দৈনিক পর্যটক সীমা থাকতে পারে, ছেঁড়া দ্বীপে প্রবেশও সীমিত। হোটেল বুকিং/অগ্রিম টাকার আগে পরিবেশ মন্ত্রণালয়/জেলা প্রশাসনের সর্বশেষ নোটিশ ও জাহাজের টিকিট নিশ্চিত করে নিন।",
    "sunamganj": "> **⚠️ হাউসবোটে সতর্কতা:** টাঙ্গুয়ার হাওরে হাউসবোট চলাচলে প্রশাসনের নিষেধাজ্ঞা/নিয়ম থাকতে পারে — বুকিং বা অগ্রিম টাকার আগে সুনামগঞ্জ জেলা প্রশাসনের সর্বশেষ নির্দেশ যাচাই করুন।",
}
SUNDARBANS = "> **সুন্দরবন এলাকার রিসোর্ট:** পরিবেশ অধিদপ্তরের নির্দেশে সুন্দরবন-সংলগ্ন কিছু ইকো-রিসোর্ট বন্ধের খবর এসেছে। বুকিংয়ের আগে ফোনে রিসোর্টটি চালু আছে কিনা ও বন বিভাগের অনুমতি আছে কিনা যাচাই করে নিন।"

TOP_ROOM_WORDS = ("প্রেসিডেন", "রয়েল", "পেন্টহাউস", "ভিলা", "স্যুইট", "স্যুট",
                  "ট্রিটপ", "ক্রাউন", "প্যানোরামা", "ইম্পেরিয়াল")

def budget_text(slug, hotels, details):
    """ইন্ট্রোর ভাড়ার সারাংশ — শুধু যেসব হোটেলের ভাড়া জানা আছে সেগুলোর
    সাধারণ রুমের হিসাব; বড় স্যুইট/ভিলা/প্রেসিডেন্সিয়াল রুম (টেবিলে আলাদা
    করে লেবেলসহ দেওয়া) এই রেঞ্জে ধরা হয় না, যাতে সারাংশ বিভ্রান্ত না করে।
    js/hotels-data.js-এ priceMax সাধারণ রুমের সর্বোচ্চ ভাড়া।"""
    priced = [h for h in hotels if h.get("priceMin") is not None]
    if not priced:
        return ""
    lo = min(h["priceMin"] for h in priced)
    hi = max(h.get("priceMax") or h["priceMin"] for h in priced)
    if len(priced) < len(hotels):
        txt = (f" যেসব হোটেল/রিসোর্টের ভাড়া পাওয়া গেছে ({bn(len(priced))}টির), "
               f"সেগুলোর রুমের আনুমানিক ভাড়া মোটামুটি {money(lo)} থেকে {money(hi)} পর্যন্ত; "
               "বাকিগুলোর ভাড়া ফোনে জেনে নিন।")
    else:
        txt = f" এখানে রুমের আনুমানিক ভাড়া মোটামুটি {money(lo)} থেকে {money(hi)} পর্যন্ত।"
    # টেবিলে এই রেঞ্জের বাইরে বড় স্যুইট/ভিলা থাকলে আলাদা করে জানিয়ে দেওয়া
    for h in hotels:
        for room, rent in (details.get(f"{slug}|{h['name']}", {}).get("rooms") or []):
            nums = [int(n.replace(",", "")) for n in
                    re.findall(r"\d[\d,]{2,}", str(rent).translate(BN_DIGITS))]
            if nums and max(nums) > hi and any(w in str(room) for w in TOP_ROOM_WORDS):
                return txt + (" বড় স্যুইট/ভিলা/প্রেসিডেন্সিয়াল রুমের ভাড়া এই সাধারণ হিসাবের "
                              "বাইরে — প্রতিটা হোটেলের রুমের টেবিলে আলাদা করে দেওয়া আছে।")
    return txt

def main():
    details = load_details()
    groups = OrderedDict()
    for h in load_hotels():
        groups.setdefault(h["slug"], []).append(h)
    out = ROOT / "content" / "posts"
    room_tables = 0
    for slug, hotels in groups.items():
        district, division = hotels[0]["district"], hotels[0]["division"]
        transport_text, t_anchor, sights, s_anchor = guide_sections(slug)
        guide = f"../districts/{slug}"
        top_names = ", ".join(re.sub(r"\s*\([^)]*\)\s*$", "", h["name"]).strip().replace('"', "")
                              for h in hotels[:3])
        budget_txt = budget_text(slug, hotels, details)
        areas = [a for a, _ in Counter(h["area"].split(",")[0].strip() for h in hotels if h.get("area")).most_common(4)]
        area_txt = f" বেশিরভাগ হোটেল {', '.join(areas)} এলাকায়।" if areas else ""
        lines = [
            "---",
            f'title: "{possessive(district)} হোটেল ও রিসোর্টের ফোন নম্বর ও ভাড়া ({bn(len(hotels))}টি)"',
            'category: "হোটেল ও রিসোর্ট"',
            f'district: "{district}"',
            "date: 2026-12-16",
            f'description: "{district} জেলার {bn(len(hotels))}টি হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর (phone number), রুমের ধরন ও আনুমানিক ভাড়া — {top_names}সহ। {district_english(slug)} hotels and resorts — phone number, address and room rent. ' + ("সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ — সাজেকের হোটেলে বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।" if slug == "rangamati" else "রুমা, থানচি ও রোয়াংছড়িতে ১৯ ডিসেম্বর ২০২৬ থেকে পর্যটক ভ্রমণে নিষেধাজ্ঞা এবং নীলগিরি রুটে নিরুৎসাহ — ওই এলাকায় বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।" if slug == "bandarban" else "বুকিংয়ের আগে ফোনে যাচাই করে নিন।") + '"',
            "draft: false",
            "---",
            "",
            f"{district} ({division} বিভাগ) ঘুরতে গেলে কোথায় থাকবেন, তা নিয়ে ভাবনা থাকেই। এই পোস্টে {possessive(district)} {bn(len(hotels))}টি হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর (phone number), রুমের ধরন আর আনুমানিক ভাড়া একসাথে সাজিয়ে দিলাম, {'যাতে বাজেট অনুযায়ী থাকার জায়গা বেছে নিতে পারেন (সাজেকের হোটেলগুলো শুধু তথ্যের জন্য — সাজেক বন্ধ থাকায় সেখানে বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন)' if slug == 'rangamati' else 'যাতে বাজেট অনুযায়ী শহরের থাকার জায়গা বেছে নিতে পারেন (নীলগিরি রিসোর্ট শুধু তথ্যের জন্য — ওই রুটে নিরুৎসাহ বহাল থাকায় এখন বুকিং/অগ্রিম পাঠাবেন না)' if slug == 'bandarban' else 'যাতে বাজেট অনুযায়ী থাকার জায়গা বেছে সরাসরি ফোনে বুকিং করতে পারেন'}।{budget_txt}{area_txt} ভ্রমণ আর গল্পের জেলা গাইডের সঙ্গে মিলিয়ে পড়লে পুরো ভ্রমণ পরিকল্পনাটাই সহজ হয়ে যাবে।",
            "",
        ]
        if slug in WARNINGS:
            lines += [WARNINGS[slug], ""]
        if slug in ("khulna", "bagerhat", "satkhira"):
            lines += [SUNDARBANS, ""]
        lines += ["## কীভাবে যাবেন", ""]
        if transport_text:
            lines += [transport_text, ""]
        lines.append(f"বাস, ট্রেন, লঞ্চের রুট, ভাড়া আর সময়ের বিস্তারিত জানতে [{district} জেলা গাইডের যাতায়াত অংশ]({guide}{'#' + t_anchor if t_anchor else ''}) পড়ুন।")
        lines += ["", f"## {possessive(district)} হোটেল ও রিসোর্টের তালিকা", "",
                  f"নিচে {district} জেলার {bn(len(hotels))}টি হোটেল ও রিসোর্টের বিস্তারিত তথ্য দেওয়া হলো — প্রতিটার বর্ণনা, রুমের ধরন ও আনুমানিক ভাড়া, ঠিকানা আর ফোন নম্বরসহ। ফোন নম্বরে ট্যাপ করলেই কল করা যাবে:", ""]
        seen_anchors = set()
        for i, h in enumerate(hotels, 1):
            anchor = hotel_anchor(h, i, seen_anchors)
            detail = details.get(f"{slug}|{h['name']}", {})
            star_txt = f" {'★' * h['star']}" if h.get("star") else ""
            lines += [f"## {bn(i)}. {h['name']}{star_txt} {{#{anchor}}}", "",
                      describe(h, district, detail), "",
                      "**রুমের ধরন ও ভাড়া**", "",
                      "| রুমের ধরন | আনুমানিক ভাড়া |",
                      "| --- | --- |"]
            rooms = [r for r in detail.get("rooms", []) if len(r) >= 2 and r[0] and r[1]]
            if rooms:
                room_tables += 1
                for room, rent in rooms:
                    lines.append(f"| {room} | {rent} |")
            elif h.get("price") and h.get("priceMin") is not None:
                suffix = "" if ("প্যাকেজ" in h["price"] or "জনপ্রতি" in h["price"]) else " (প্রতি রাত)"
                lines.append(f"| সাধারণ রুম | {h['price']}{suffix} |")
            else:
                lines.append("| সাধারণ রুম | ভাড়া জানতে কল করুন |")
            lines += ["", "**যোগাযোগ**", ""]
            if h.get("address"):
                lines.append(f"- **ঠিকানা:** {h['address']}")
            elif h.get("area"):
                lines.append(f"- **এলাকা:** {h['area']}")
            if h.get("phone"):
                tel = normalize_tel(h.get("tel") or h["phone"])
                intl = f" ({tel})" if tel.startswith("+880") and tel not in h["phone"] else ""
                lines.append(f'- **মোবাইল:** <a href="tel:{tel}">{h["phone"]}</a>{intl}')
            if not h.get("phone"):
                if is_sajek(h):
                    lines.append("- **মোবাইল:** সাজেক বন্ধ থাকায় ফোন নম্বর দেওয়া হলো না — বুকিং/অগ্রিম পাঠাবেন না।")
                elif is_nilgiri(h):
                    lines.append("- **মোবাইল:** বন্ধ/নিরুৎসাহ বহাল থাকায় ফোন নম্বর দেওয়া হলো না — বুকিং/অগ্রিম পাঠাবেন না।")
                else:
                    lines.append("- **মোবাইল:** নম্বর যাচাই করা যায়নি — লিংক থেকে যোগাযোগ করুন।")
            if detail.get("email"):
                lines.append(f'- **ইমেইল:** <a href="mailto:{detail["email"]}">{detail["email"]}</a>')
            links = []
            if h.get("page"):
                label = "ফেসবুক পেজ" if "facebook.com" in h["page"] else "ওয়েবসাইট"
                links.append(f"[{label}]({h['page']})")
            if h.get("maps"):
                links.append(f"[Google Maps-এ দেখুন]({h['maps']})")
            if links:
                lines.append("- **লিংক:** " + " · ".join(links))
            lines.append("")
        lines += ["## কী কী দেখবেন", ""]
        if sights:
            lines += [f"{district} গেলে যেসব জায়গা দেখতে পারেন:", ""]
            lines += [f"- {s}" for s in sights]
            lines.append("")
        lines.append(f"প্রতিটা জায়গার বিস্তারিত তথ্য, সেরা সময় আর খরচের হিসাব [{district} জেলা গাইডে]({guide}{'#' + s_anchor if s_anchor else ''}) পাবেন।")
        sajek_tip = (["- **" + SAJEK_WARN + "**"] if slug == "rangamati" else ["- **" + BANDARBAN_WARN + "**"] if slug == "bandarban" else [])
        except_sajek = " (সাজেক ছাড়া — সাজেক বন্ধ, সেখানে বুকিং/অগ্রিম নয়)" if slug == "rangamati" else " (নিষেধাজ্ঞা/নিরুৎসাহের এলাকা ছাড়া — ওদিকে বুকিং/অগ্রিম নয়)" if slug == "bandarban" else ""
        lines += ["", "## বুকিং টিপস ও সতর্কতা", ""] + sajek_tip + [
                  "- ভাড়াগুলো আনুমানিক — মৌসুম, সাপ্তাহিক ছুটি ও রুমের ধরন অনুযায়ী বদলাতে পারে। বুকিংয়ের আগে ফোনে ভাড়া, রুম খালি আছে কিনা ও সুবিধা যাচাই করে নিন।" + except_sajek,
                  "- অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিশ্চিত হোন; সম্ভব হলে ফেসবুক পেজ/ওয়েবসাইটে দেওয়া নম্বরের সঙ্গে যাচাই করে নিন। ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠাতে সতর্ক থাকুন, প্রতারণার ঘটনা ঘটে।" + except_sajek,
                  "- শীতের মৌসুম, ঈদ ও লম্বা ছুটিতে জনপ্রিয় জায়গার হোটেল আগেই ভরে যায় এবং ভাড়াও বাড়ে — আগেভাগে বুকিং করুন।" + except_sajek,
                  "- চেক-ইন/চেক-আউটের সময়, অতিরিক্ত বেড ও শিশুদের জন্য চার্জ আছে কিনা ফোনেই জেনে নিন।" + except_sajek,
                  "",
                  f"আরও এলাকার হোটেল দেখতে [হোটেল ও রিসোর্ট পেজ](../hotels) দেখুন, আর ঘোরার পরিকল্পনার জন্য [{district} জেলা গাইড]({guide}) পড়ুন।",
                  "",
                  "*বিঃদ্রঃ খরচ, ভাড়া ও ফোন নম্বর সময়ের সাথে বদলাতে পারে। দেওয়া তথ্য শুধু প্রাথমিক ধারণা — বুকিং ও ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।" + (" সাজেকের ক্ষেত্রে বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।" if slug == "rangamati" else " নিষেধাজ্ঞা/নিরুৎসাহের এলাকায় বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।" if slug == "bandarban" else "") + "*",
                  ""]
        (out / f"{slug}-hotels.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"hotel posts written: {len(groups)}, room-type tables: {room_tables}")

if __name__ == "__main__":
    main()
