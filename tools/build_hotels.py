#!/usr/bin/env python3
# জেলা গাইডের "কোথায় থাকবেন" অংশ থেকে হোটেল/রিসোর্টের তালিকা তৈরি করে js/hotels-data.js বানায়।
import json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import DISTRICTS, WS, ROOT

BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
GENERIC = ("বাজেট হোটেল", "সাধারণ হোটেল", "গেস্ট হাউস", "আবাসিক হোটেল", "মাঝারি মানের হোটেল")

def clean(t):
    t = re.sub(r'\*\*(.+?)\*\*', r'\1', t)
    t = re.sub(r'\s*\([^)]*(যাচাই|সূত্র)[^)]*\)', '', t)
    return t.strip(" -*")

def price_range(t):
    nums = [int(n.replace(",", "")) for n in re.findall(r'[\d,]{3,}', t.translate(BN_DIGITS))]
    nums = [n for n in nums if 200 <= n <= 200000]
    return (min(nums), max(nums)) if nums else (None, None)

def first_phone(t):
    t2 = t.translate(BN_DIGITS)
    m = re.search(r'(\+?880[\d\- ]{9,}|01[\d\- ]{9,}|0\d{2,3}-[\d\- ]{5,})', t2)
    if not m:
        return "", ""
    display = m.group(1).strip(" -")
    digits = re.sub(r'\D', '', display)
    if digits.startswith("880"):
        tel = "+" + digits
    elif digits.startswith("0"):
        tel = "+88" + digits
    else:
        tel = digits
    return display, tel

def section_lines(text):
    lines = text.splitlines()
    out, inside = [], False
    for ln in lines:
        if ln.startswith("## "):
            inside = "কোথায় থাকবেন" in ln
            continue
        if inside:
            out.append(ln)
    return out

def extract(slug, name, division, draft):
    hotels = []
    if not draft:
        return hotels
    path = WS / f"{draft}-travel-guide-draft.md"
    if not path.exists():
        # Draft ফাইল না থাকলে crash নয় — ওই জেলা বাদ (audit 2027-01-02)।
        # বর্তমান যাচাই করা hotels-data.js main()-এর সুরক্ষায় overwrite হয় না।
        print(f"skip (draft নেই): {path.name}")
        return hotels
    lines = section_lines(path.read_text(encoding="utf-8"))
    i = 0
    while i < len(lines):
        s = lines[i].strip()
        # টেবিল
        if s.startswith("|") and re.match(r'^\|\s*(হোটেল|রিসোর্ট|নাম)\s*\|', s) and s.count("|") >= 4:
            header = [c.strip() for c in s.strip("|").split("|")]
            col = {}
            for idx, h in enumerate(header):
                if any(k in h for k in ("এলাকা", "অবস্থান", "ঠিকানা")): col["area"] = idx
                elif "ভাড়া" in h or "খরচ" in h or "মূল্য" in h: col["price"] = idx
                elif "ফোন" in h or "যোগাযোগ" in h: col["phone"] = idx
            i += 1
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                i += 1
                if all(re.fullmatch(r':?-{2,}:?', c) for c in cells) or not cells[0]:
                    continue
                hname = clean(cells[0])
                if any(g in hname for g in GENERIC) or len(hname) < 3:
                    continue
                area = clean(cells[col["area"]]) if "area" in col and col["area"] < len(cells) else ""
                price = clean(cells[col["price"]]) if "price" in col and col["price"] < len(cells) else ""
                phone_raw = cells[col["phone"]] if "phone" in col and col["phone"] < len(cells) else ""
                disp, tel = first_phone(phone_raw)
                lo, hi = price_range(price)
                hotels.append(make(hname, name, slug, division, area, price, lo, hi, disp, tel, ""))
            continue
        # বোল্ড নামের তালিকা: - **হোটেলের নাম** — বিবরণ। ফোন: ...
        m = re.match(r'^[-*]\s+\*\*(.+?)\*\*\s*(?:\(([^)]*)\))?\s*[—\-:]\s*(.*)', s)
        if m:
            hname, rest = clean(m.group(1)), m.group(3)
            area_hint = clean(m.group(2)) if m.group(2) else ""
            if any(g in hname for g in GENERIC) or len(hname) < 3 or "হোটেল" not in hname and "রিসোর্ট" not in hname and "গেস্ট" not in hname and "ইন" not in hname and "লজ" not in hname and "টার্ক" not in hname and "TARC" not in hname:
                i += 1; continue
            disp, tel = first_phone(rest)
            price_m = re.search(r'৳[\d০-৯,]+(?:\s*[–\-]\s*৳?[\d০-৯,]+)?', rest)
            price = price_m.group(0) if price_m else ""
            lo, hi = price_range(price)
            area = area_hint or clean(re.split(r'[।.]', rest)[0])[:90]
            note = clean(rest)
            note = re.sub(r'ফোন:?\s*\+?[\d০-৯\- ]+', '', note)
            hotels.append(make(hname, name, slug, division, area, price, lo, hi, disp, tel, note[:180]))
        i += 1
    return hotels

def make(hname, district, slug, division, area, price, lo, hi, disp, tel, note):
    return {
        "name": hname, "district": district, "slug": slug, "division": division,
        "area": area, "price": price, "priceMin": lo, "priceMax": hi,
        "phone": disp, "tel": tel, "note": note,
        "type": "রিসোর্ট" if any(k in hname for k in ("রিসোর্ট", "Resort", "ইকো")) else "হোটেল",
    }

# শ্রীমঙ্গলের যাচাই করা রিসোর্ট/হোটেল (ব্লগের লাইভ গাইড থেকে, ২০২৬-১২-০৭ যাচাই)
EXTRA = [
    make("গ্র্যান্ড সুলতান টি রিসোর্ট অ্যান্ড গলফ", "মৌলভীবাজার", "moulvibazar", "সিলেট", "রাধানগর, শ্রীমঙ্গল", "৳১৮,০০০ থেকে (প্রেসিডেন্সিয়াল স্যুটের র্যাক রেট আলাদা — রুমের টেবিল দেখুন)", 18000, None, "+880 9678 785959", "+8809678785959", "শ্রীমঙ্গলের সবচেয়ে বিলাসবহুল রিসোর্ট।"),
    make("টি রিসোর্ট অ্যান্ড মিউজিয়াম", "মৌলভীবাজার", "moulvibazar", "সিলেট", "ভানুগাছ রোড, শ্রীমঙ্গল", "৳৭,২৪৫–২০,৫২৮", 7245, 20528, "+880 1712-071502", "+8801712071502", "বাংলাদেশ চা বোর্ডের রিসোর্ট, চা বাগানের ভেতরে।"),
    make("দুসাই রিসোর্ট অ্যান্ড স্পা", "মৌলভীবাজার", "moulvibazar", "সিলেট", "নিতেশ্বর, গিয়াসনগর, মৌলভীবাজার", "৳১৬,০০০–২১,০০০++ (সাধারণ রুম/ভিলা ডিলাক্স; প্রেসিডেন্সিয়াল ভিলা আলাদা)", 16000, 21000, "01617005511", "+8801617005511", "পাহাড়ি ঢালে বিলাসবহুল রিসোর্ট।"),
    make("টি হেভেন রিসোর্ট", "মৌলভীবাজার", "moulvibazar", "সিলেট", "উত্তর উত্তরসুর, হবিগঞ্জ রোড, শ্রীমঙ্গল", "৳৩,৫০০–৭,৫০০", 3500, 7500, "01708-033544", "+8801708033544", "চা বাগানের পাশে মাঝারি বাজেটের রিসোর্ট।"),
    make("হোটেল মহসিন প্লাজা", "মৌলভীবাজার", "moulvibazar", "সিলেট", "কলেজ রোড, শ্রীমঙ্গল", "৳৮০০–৩,০০০", 800, 3000, "+880 1711-390039", "+8801711390039", "বাজেট হোটেল, শহরের ভেতরে।"),
    make("হোটেল মেরিনা", "মৌলভীবাজার", "moulvibazar", "সিলেট", "ফাহিম প্লাজা, হবিগঞ্জ রোড, শ্রীমঙ্গল", "৳৫০০–২,৫০০", 500, 2500, "+880 1787-333544", "+8801787333544", "বাজেট হোটেল।"),
]

def main():
    all_hotels, seen = [], set()
    for slug, name, division, draft in DISTRICTS:
        for h in extract(slug, name, division, draft):
            key = (h["name"], h["slug"])
            if key not in seen:
                seen.add(key); all_hotels.append(h)
    for h in EXTRA:
        if (h["name"], h["slug"]) not in seen:
            all_hotels.append(h)
    all_hotels.sort(key=lambda h: (h["division"], h["district"], h["priceMin"] or 999999))
    out = ROOT / "js" / "hotels-data.js"
    # সুরক্ষা (2026-12-29): বর্তমান js/hotels-data.js সূত্র যাচাই করে
    # হাতে সাজানো (HOTEL-SOURCES.md; address/page/maps/star-সহ) —
    # এই স্ক্রিপ্টের draft-ভিত্তিক extraction তার চেয়ে অনেক কম হোটেল
    # পেলে overwrite করা যাবে না, নইলে যাচাই করা ডেটা হারিয়ে যাবে।
    if out.exists():
        existing = out.read_text(encoding="utf-8").count('"name":')
        if existing and len(all_hotels) < existing * 0.5:
            print(f"ABORT: extraction পেয়েছে {len(all_hotels)}টি, কিন্তু "
                  f"বর্তমান hotels-data.js-এ {existing}টি যাচাই করা হোটেল — "
                  f"overwrite করা হলো না।")
            return
    out.write_text("// হোটেল ও রিসোর্টের তালিকা — tools/build_hotels.py দিয়ে তৈরি\nconst HOTELS = " +
                   json.dumps(all_hotels, ensure_ascii=False,
                              separators=(",", ":")) + ";\n", encoding="utf-8")
    districts = sorted({h["district"] for h in all_hotels})
    print(f"hotels: {len(all_hotels)}, districts covered: {len(districts)}")
    print("with phone:", sum(1 for h in all_hotels if h["tel"]),
          "| with price:", sum(1 for h in all_hotels if h["priceMin"]),
          "| resorts:", sum(1 for h in all_hotels if h["type"] == "রিসোর্ট"))

if __name__ == "__main__":
    main()
