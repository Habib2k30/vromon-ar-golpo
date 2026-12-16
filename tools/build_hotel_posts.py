#!/usr/bin/env python3
# এলাকা অনুযায়ী হোটেল পোস্ট (content/posts/<slug>-hotels.md) তৈরি করে।
# তথ্য: js/hotels-data.js (হোটেল) + districts/<slug>.html (যাতায়াত/দর্শনীয় স্থান)।
# কোনো তথ্য বানানো হয় না — গাইডে না থাকলে শুধু গাইডের লিংক দেওয়া হয়।
import html, json, pathlib, re
from collections import OrderedDict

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

def load_hotels():
    raw = (ROOT / "js" / "hotels-data.js").read_text(encoding="utf-8")
    return json.loads(raw[raw.index("["):raw.rindex("]") + 1])

def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def guide_sections(slug):
    """জেলা গাইড থেকে (যাতায়াত অনুচ্ছেদ, যাতায়াত অ্যাঙ্কর, দর্শনীয় স্থানের নাম, অ্যাঙ্কর)"""
    page = ROOT / "districts" / f"{slug}.html"
    if not page.exists():
        return "", "", [], ""
    t = page.read_text(encoding="utf-8")
    toc = re.findall(r'href="#(sec-\d+)">([^<]+)</a>', t)
    transport_anchor = sights_anchor = ""
    for anchor, title in toc:
        if not transport_anchor and ("কিভাবে যাবেন" in title or "যাতায়াত" in title):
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

def main():
    groups = OrderedDict()
    for h in load_hotels():
        groups.setdefault(h["slug"], []).append(h)
    out = ROOT / "content" / "posts"
    for slug, hotels in groups.items():
        district, division = hotels[0]["district"], hotels[0]["division"]
        transport_text, t_anchor, sights, s_anchor = guide_sections(slug)
        guide = f"../districts/{slug}"
        top_names = ", ".join(re.sub(r"\s*\([^)]*\)\s*$", "", h["name"]).strip().replace('"', "")
                              for h in hotels[:3])
        lines = [
            "---",
            f'title: "{district} হোটেল ও রিসোর্টের ফোন নম্বর, ঠিকানা ও ভাড়া ({bn(len(hotels))}টি)"',
            'category: "হোটেল ও রিসোর্ট"',
            f'district: "{district}"',
            "date: 2026-12-16",
            f'description: "{district} জেলার {bn(len(hotels))}টি হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর (phone number) ও আনুমানিক ভাড়া — {top_names}সহ। বুকিংয়ের আগে ফোনে যাচাই করে নিন।"',
            "draft: false",
            "---",
            "",
        ]
        lines += [f"{district} ({division} বিভাগ) ঘুরতে গেলে কিভাবে যাবেন, কোথায় থাকবেন আর কি কি দেখবেন — এই পোস্টে সব একসাথে দিলাম। প্রতিটি হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর (phone number) আর আনুমানিক ভাড়া নিচে দেওয়া আছে; ভ্রমণ আর গল্পের জেলা গাইডের পাশাপাশি এই তালিকা দেখে থাকার জায়গা ঠিক করে ফেলতে পারবেন।",
            ""]
        if slug == "rangamati":
            lines += ["> **⚠️ সাজেক বন্ধ:** ২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত সাজেক পর্যটকদের জন্য বন্ধ। সাজেকের হোটেল/রিসোর্টের নাম-নম্বর শুধু তথ্যের জন্য দেওয়া হলো — এখন বুকিং বা অগ্রিম টাকা দেবেন না। যাত্রার আগে রাঙ্গামাটি জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।", ""]
        if slug == "coxs-bazar":
            lines += ["> **⚠️ সেন্টমার্টিন যাওয়ার আগে যাচাই করুন:** সেন্টমার্টিনে পর্যটক যাতায়াত মৌসুমভিত্তিক ও সরকারি নিয়মে নিয়ন্ত্রিত — অনুমোদিত জাহাজ, QR ট্রাভেল পাস ও দৈনিক পর্যটক সীমা থাকতে পারে, ছেঁড়া দ্বীপে প্রবেশও সীমিত। হোটেল বুকিং/অগ্রিম টাকার আগে পরিবেশ মন্ত্রণালয়/জেলা প্রশাসনের সর্বশেষ নোটিশ ও জাহাজের টিকিট নিশ্চিত করে নিন।", ""]
        if slug in ("khulna", "bagerhat", "satkhira"):
            lines += ["> **সুন্দরবন এলাকার রিসোর্ট:** পরিবেশ অধিদপ্তরের নির্দেশে সুন্দরবন-সংলগ্ন কিছু ইকো-রিসোর্ট বন্ধের খবর এসেছে। বুকিংয়ের আগে ফোনে রিসোর্টটি চালু আছে কিনা ও বন বিভাগের অনুমতি আছে কিনা যাচাই করে নিন।", ""]
        lines += [
            "## কিভাবে যাবেন",
            "",
        ]
        if transport_text:
            lines += [transport_text, ""]
        lines.append(f"বাস, ট্রেন, লঞ্চের রুট, ভাড়া আর সময়ের বিস্তারিত জানতে [{district} জেলা গাইডের যাতায়াত অংশ]({guide}{'#' + t_anchor if t_anchor else ''}) পড়ুন।")
        lines += ["", "## কোথায় থাকবেন: হোটেলের নাম, ঠিকানা ও ফোন নম্বর", "",
                  f"{district} জেলার {bn(len(hotels))}টি হোটেল ও রিসোর্টের তালিকা — এলাকা, ঠিকানা, আনুমানিক ভাড়া আর ফোন নম্বরসহ। ফোন নম্বরে ট্যাপ করলেই কল করা যাবে:", ""]
        seen_anchors = set()
        for i, h in enumerate(hotels, 1):
            anchor = hotel_anchor(h, i, seen_anchors)
            star_txt = f" {'★' * h['star']}" if h.get("star") else ""
            lines += [f"### {bn(i)}. {h['name']}{star_txt} {{#{anchor}}}", "", f"- **ধরন:** {h['type']}"]
            if h.get("star"):
                lines.append(f"- **তারকা মান:** {'★' * h['star']} ({bn(h['star'])} তারকা)")
            if h.get("area"):
                lines.append(f"- **এলাকা:** {h['area']}")
            if h.get("address"):
                lines.append(f"- **ঠিকানা:** {h['address']}")
            if h.get("price") and h.get("priceMin") is not None:
                suffix = "" if ("প্যাকেজ" in h["price"] or "জনপ্রতি" in h["price"]) else " (প্রতি রাত)"
                lines.append(f"- **আনুমানিক ভাড়া:** {h['price']}{suffix} — যাচাই করে নিন")
            else:
                lines.append("- **আনুমানিক ভাড়া:** ভাড়া জানতে কল করুন")
            if h.get("phone"):
                tel = normalize_tel(h.get("tel") or h["phone"])
                intl = f" ({tel})" if tel.startswith("+880") and tel not in h["phone"] else ""
                lines.append(f'- **ফোন নম্বর:** <a href="tel:{tel}">{h["phone"]}</a>{intl}')
            links = []
            if h.get("page"):
                label = "ফেসবুক পেজ" if "facebook.com" in h["page"] else "ওয়েবসাইট"
                links.append(f"[{label}]({h['page']})")
            if h.get("maps"):
                links.append(f"[Google Maps-এ দেখুন]({h['maps']})")
            if links:
                lines.append("- **লিংক:** " + " · ".join(links))
            lines.append("")
        lines += ["## কি কি দেখবেন", ""]
        if sights:
            lines += [f"{district} গেলে যেসব জায়গা দেখতে পারেন:", ""]
            lines += [f"- {s}" for s in sights]
            lines.append("")
        lines.append(f"প্রতিটা জায়গার বিস্তারিত তথ্য, সেরা সময় আর খরচের হিসাব [{district} জেলা গাইডে]({guide}{'#' + s_anchor if s_anchor else ''}) পাবেন।")
        lines += ["", "## বুকিংয়ের আগে মনে রাখুন", "",
                  "- ভাড়াগুলো আনুমানিক — মৌসুম, সাপ্তাহিক ছুটি ও রুমের ধরন অনুযায়ী বদলাতে পারে। বুকিংয়ের আগে ফোনে ভাড়া ও সুবিধা যাচাই করে নিন।",
                  "- অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিশ্চিত হোন। ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠাতে সতর্ক থাকুন।",
                  "- শীতের মৌসুম ও লম্বা ছুটিতে জনপ্রিয় জায়গার হোটেল আগেই ভরে যায় — আগেভাগে বুকিং করুন।",
                  "",
                  f"আরও এলাকার হোটেল দেখতে [হোটেল ও রিসোর্ট পেজ](../hotels) দেখুন, আর ঘোরার পরিকল্পনার জন্য [{district} জেলা গাইড]({guide}) পড়ুন।",
                  "",
                  "*বিঃদ্রঃ খরচ, ভাড়া ও ফোন নম্বর সময়ের সাথে বদলাতে পারে। দেওয়া তথ্য শুধু প্রাথমিক ধারণা — বুকিং ও ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।*",
                  ""]
        (out / f"{slug}-hotels.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"hotel posts written: {len(groups)}")

if __name__ == "__main__":
    main()
