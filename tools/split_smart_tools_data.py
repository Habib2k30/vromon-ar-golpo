#!/usr/bin/env python3
"""স্মার্ট টুলের ভারী ডেটা/কোড প্রতি টুলে ভাগ করা (viewer audit 2026-12-24)।

আগে প্রতি টুল পেজে ~২.৭৬MB eager JS যেত: smart-tools-data ৯৫৬KB
(তার মধ্যে voice লেখা ~৪৮৭KB, শুধু voice-guide টুলে লাগে; hotels
~২৩৭KB, শুধু future5/future7 টুলে লাগে) + bundle ৫৬৯KB (১৬ ফাইল)
+ quiz/grade/where-today/food ডেটা সব পেজে।

এই স্ক্রিপ্ট build_posts.py-এর তৈরি js/smart-tools-data.js থেকে:
  js/smart-tools-core.js    places (voice ছাড়া) + districts + riverRoutes
  js/smart-tools-voice.js   window.SMART_TOOLS_VOICE {slug: voice}
                            (শুধু voice-guide; js/smart-tools.js পড়ে)
  js/smart-tools-hotels.js  window.SMART_TOOLS.hotels (core-এর পরে)
  tools/smart-tools-script-map.json
                            প্রতি টুলে ঠিক কোন script লাগবে তার তালিকা
                            (build_posts.py-এর build_tool_pages পড়বে)

চালান: build_posts.py-এর পরে (smart-tools-data.js তৈরি হলে)।
  python3 tools/split_smart_tools_data.py
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# টুল -> কোড ফাইল (প্রতি futureN ফাইলের safeInit/guard root id থেকে;
# মোট ৫৩ টুল, প্রতিটা ঠিক একবার)
TOOL_CODE = {
    "smart-tools.js": ["ar-postcard", "voice-guide", "offline-map",
                       "food-map-tool", "photo-recognize"],
    "future5-tools.js": ["weather-alert", "hotel-compare", "expense-split",
                         "emergency-sos", "local-guide"],
    "future6-tools.js": ["sunrise-timer", "star-map", "river-plan",
                         "festival-calendar", "photo-contest"],
    "future7-tools.js": ["ai-budget-plan", "crowd-meter", "local-events",
                         "photo-filter", "travel-companion"],
    "future8-tools.js": ["group-chat", "travel-reward"],
    "future9-tools.js": ["calendar-share", "local-weather-report",
                         "photo-location-tag", "trip-budget-alert",
                         "friend-review"],
    "future10-tools.js": ["route-map", "photo-album", "trip-note",
                          "friend-challenge", "travel-story",
                          "friend-location-share"],
    "future12-tools.js": ["bangladesh-rank", "friend-challenge-card",
                          "district-certificate", "travel-year-recap",
                          "photo-poster"],
    "future13-tools.js": ["travel-mood-card", "travel-quiz-league",
                          "my-map-poster"],
    "future14-tools.js": ["travel-wishlist", "photo-caption-card",
                          "district-quiz"],
    "future15-tools.js": ["packing-list", "my-trip-card"],
    "future16-tools.js": ["my-best-photo"],
    "future17-tools.js": ["weekly-best-story"],
    "future18-tools.js": ["district-passport"],
    "future19-tools.js": ["travel-cinema-card", "district-badge-collection",
                          "travel-year-calendar"],
    "future20-tools.js": ["quiz-challenge"],
}

# কোড ফাইল -> ডেটা ফাইল (ফাইলের window.* global ব্যবহার থেকে যাচাই করা;
# ক্রম গুরুত্বপূর্ণ: core আগে, hotels তার পরে, কোড সবার শেষে)
FILE_DATA = {
    "smart-tools.js": ["smart-tools-core.js"],
    "future5-tools.js": ["smart-tools-core.js", "smart-tools-hotels.js",
                         "emergency-data.js"],
    "future6-tools.js": ["smart-tools-core.js", "holidays.js"],
    "future7-tools.js": ["smart-tools-core.js", "smart-tools-hotels.js",
                         "holidays.js"],
    "future8-tools.js": [],
    "future9-tools.js": ["smart-tools-core.js"],
    "future10-tools.js": ["smart-tools-core.js"],
    "future12-tools.js": ["smart-tools-core.js", "travel-grade-data.js"],
    "future13-tools.js": ["smart-tools-core.js", "travel-grade-data.js",
                          "where-today-data.js", "bd-district-paths.js"],
    "future14-tools.js": ["smart-tools-core.js", "where-today-data.js"],
    "future15-tools.js": ["smart-tools-core.js", "where-today-data.js"],
    "future16-tools.js": ["smart-tools-core.js"],
    "future17-tools.js": ["smart-tools-core.js"],
    "future18-tools.js": ["smart-tools-core.js", "travel-grade-data.js"],
    "future19-tools.js": ["smart-tools-core.js", "travel-grade-data.js"],
    "future20-tools.js": ["quiz-data.js"],
}

# টুলভিত্তিক বাড়তি ডেটা (একই ফাইলের বাকি টুলে লাগে না)
TOOL_EXTRA_DATA = {
    "voice-guide": ["smart-tools-voice.js"],
    "food-map-tool": ["food-data.js"],
}
# টুলভিত্তিক বাদ: packing-list-এ where-today ডেটা লাগে না
# (future15-এ ওটা my-trip-card-এর; audit 2026-12-25)
TOOL_DROP_DATA = {
    "packing-list": ["where-today-data.js"],
}


def script_map():
    out = {}
    for code, tools in TOOL_CODE.items():
        for tool in tools:
            scripts = list(FILE_DATA[code])
            for extra in TOOL_EXTRA_DATA.get(tool, []):
                if extra not in scripts:
                    scripts.append(extra)
            for drop in TOOL_DROP_DATA.get(tool, []):
                if drop in scripts:
                    scripts.remove(drop)
            scripts.append(code)
            out[tool] = scripts
    return out


def main():
    src = (ROOT / "js" / "smart-tools-data.js").read_text(encoding="utf-8")
    data = json.loads(src[src.index("{"):src.rindex("}") + 1])
    places, voice = [], {}
    for p in data.get("places", []):
        p = dict(p)
        v = p.pop("voice", "")
        if v:
            voice[p["slug"]] = v
        places.append(p)
    core = {"places": places,
            "districts": data.get("districts", []),
            "riverRoutes": data.get("riverRoutes", [])}
    hdr = "// tools/split_smart_tools_data.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
    (ROOT / "js" / "smart-tools-core.js").write_text(
        hdr + "window.SMART_TOOLS = " +
        json.dumps(core, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    (ROOT / "js" / "smart-tools-voice.js").write_text(
        hdr + "window.SMART_TOOLS_VOICE = " +
        json.dumps(voice, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    (ROOT / "js" / "smart-tools-hotels.js").write_text(
        hdr + "window.SMART_TOOLS = window.SMART_TOOLS || {};\n"
        "window.SMART_TOOLS.hotels = " +
        json.dumps(data.get("hotels", []), ensure_ascii=False,
                   separators=(",", ":")) + ";\n",
        encoding="utf-8")
    smap = script_map()
    assert len(smap) == 53, f"tool count {len(smap)} != 53"
    (ROOT / "tools" / "smart-tools-script-map.json").write_text(
        json.dumps(smap, ensure_ascii=False, indent=1, sort_keys=True) + "\n",
        encoding="utf-8")
    for name in ("smart-tools-core.js", "smart-tools-voice.js",
                 "smart-tools-hotels.js"):
        print(name, (ROOT / "js" / name).stat().st_size)
    print(f"script map: {len(smap)} tools")


if __name__ == "__main__":
    main()
