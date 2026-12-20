#!/usr/bin/env python3
"""রুট প্ল্যানার পেজ (route.html) + js/route-data.js তৈরি করে।
বাস ডেটা build_bus থেকে, ট্রেন রুট build_train থেকে, জেলার স্থানাঙ্ক
js/map.js (geoBoundaries-ভিত্তিক) থেকে। চালান: build_bus-এর পরে,
build_posts-এর আগে (sitemap-এ /route আসার জন্য)।"""
import html, json, re
from build_districts import ROOT, SITE, seo_tags, breadcrumb_ld, header, footer
import build_bus as bus
import build_train as train

def esc(s): return html.escape(str(s), quote=True)

def district_coords():
    js = (ROOT / "js" / "map.js").read_text(encoding="utf-8")
    out = {}
    for m in re.finditer(r'\{name:"([^"]+)",slug:"([^"]+)",div:"[^"]+",lat:([\d.]+),lng:([\d.]+)\}', js):
        out[m.group(1)] = {"slug": m.group(2), "lat": float(m.group(3)), "lng": float(m.group(4))}
    return out

def main():
    coords = district_coords()
    routes = []
    for frm, to, ops, counters, nonac, ac, hours, depart, note in bus.ROUTES:
        routes.append({
            "from": frm, "to": to,
            "stops": bus.ROUTE_STOPS.get((frm, to), []),
            "ops": [{"name": bus.op_name(o), "en": bus.op_en(o),
                     "helpline": bus.OPERATORS[o][2] if o in bus.OPERATORS else "",
                     "counters": bus.OPERATORS[o][3] if o in bus.OPERATORS else []}
                    for o in ops],
            "counterArea": counters, "nonac": nonac, "ac": ac,
            "hours": hours, "depart": depart, "note": note,
        })
    trains = []
    for r in train.ROUTES:
        trains.append({"from": r["frm"], "to": r["to"],
                       "trains": [t[0] for t in r.get("trains", [])]})
    data = {"places": bus.PLACES, "routes": routes, "trains": trains, "coords": coords}
    (ROOT / "js" / "route-data.js").write_text(
        "// রুট প্ল্যানারের ডেটা — build_route.py দিয়ে তৈরি (বাস/ট্রেন/জেলা স্থানাঙ্ক)\n"
        "window.ROUTE_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n",
        encoding="utf-8")

    title = "রুট প্ল্যানার — কোথা থেকে কোথায়, কোন বাসে যাবেন ও ম্যাপে রুট"
    desc = ("কোথা থেকে কোথায় যাবেন পছন্দ করুন — ওই পথের বাস অপারেটর, কাউন্টার নম্বর, "
            "আনুমানিক ভাড়া ও সময়, ট্রেনের সুযোগ আর ম্যাপে রুট দেখুন।")
    url = SITE + "/route"
    seo = seo_tags(title, desc, url, jsonld=[breadcrumb_ld(
        [("হোম", SITE + "/"), ("রুট প্ল্যানার", url)])])
    opts = "".join(f'<option value="{esc(p)}">{esc(p)}</option>' for p in bus.PLACES)
    main_html = f'''<section class="bus-hero route-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › রুট প্ল্যানার</p>
<p class="bus-eyebrow">🧭 রুট প্ল্যানার · বাস, ট্রেন ও ম্যাপ একসাথে</p>
<h1>কীভাবে <span class="accent">যাবেন?</span></h1>
<p class="bus-hero-sub">কোথা থেকে কোথায় যাবেন পছন্দ করুন — ওই পথে কোন কোন বাস যায়, কাউন্টার নম্বর, আনুমানিক ভাড়া ও সময় দেখতে পাবেন। চাইলে “ম্যাপে দেখুন” চাপলেই আসল ম্যাপে রাস্তা ও আশপাশের জায়গা দেখা যাবে।</p>
<form class="route-form" id="routeForm">
<label>কোথা থেকে<select id="busFrom" name="from" aria-label="কোথা থেকে যাবেন">{opts}</select></label>
<button type="button" class="train-widget-swap" id="routeSwap" aria-label="জায়গা উল্টে দিন">⇄</button>
<label>কোথায় যাবেন<select id="busTo" name="to" aria-label="কোথায় যাবেন">{opts}</select></label>
<button type="submit" class="btn btn-primary route-go">রুট দেখুন →</button>
</form>
<p class="bus-hero-hint">বাংলা, English বা Banglish — যেভাবেই লিখুন, জায়গা খুঁজে পাবেন। যেমন: ঢাকা → ঝিনাইদহ, dhaka → cox bazar।</p>
</div></section>
<section class="section"><div class="container">
<div id="routeResult" aria-live="polite"></div>
<div class="route-map-wrap" id="routeMapWrap" hidden>
<div class="route-map-head"><h2>🗺️ ম্যাপে রুট</h2>
<div class="route-map-toggle" role="group" aria-label="ম্যাপের ধরন">
<button type="button" data-maptype="" class="active">রাস্তা</button>
<button type="button" data-maptype="k">স্যাটেলাইট</button>
</div></div>
<div id="routeMapBox"></div>
<p class="route-map-note">ম্যাপটি Google Maps থেকে সরাসরি আসে — রাস্তা, আশপাশের দোকান ও জায়গা ওখানকার আসল তথ্য। ম্যাপ লোড না হলে <a id="routeMapLink" href="https://www.google.com/maps" target="_blank" rel="noopener">Google Maps-এ রুট খুলুন →</a></p>
</div>
<p class="route-disclaimer">ভাড়া, সময় ও কাউন্টার নম্বর আনুমানিক ও বদলাতে পারে — যাত্রার আগে কাউন্টারে কল করে বা অনলাইনে যাচাই করে নিন। জেলা ধরে দেখানো পথ আনুমানিক; আসল রাস্তা ম্যাপে দেখুন।</p>
</div></section>'''
    page = f'''<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{esc(desc)}">
<meta name="theme-color" content="#0d47a1">
<link rel="canonical" href="{url}">
{seo}
<link rel="icon" type="image/png" href="images/avatar.png?v=20261220phonelogo">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.min.css?v=20261220latestfirst">
<link rel="stylesheet" href="css/bus.min.css?v=20261220latestfirst">
</head><body>
{header("", "route")}
<main id="main" tabindex="-1">{main_html}</main>
{footer("")}
<script src="js/aliases.js?v=20261220latestfirst" defer></script>
<script src="js/trilingual-search.js?v=20261220latestfirst" defer></script>
<script src="js/place-combobox.js?v=20261220latestfirst" defer></script>
<script src="js/route-data.js?v=20261220latestfirst" defer></script>
<script src="js/route.js?v=20261220latestfirst" defer></script>
</body></html>'''
    (ROOT / "route.html").write_text(page, encoding="utf-8")
    print(f"route.html built; {len(routes)} bus routes, {len(trains)} train routes, {len(coords)} districts")

if __name__ == "__main__":
    main()
