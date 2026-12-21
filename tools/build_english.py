#!/usr/bin/env python3
# English version: বাংলা সাইটের প্রতিটি পেজের হুবহু একই কাঠামো/feature
# /en/-এর নিচে তৈরি হয় — একই CSS/JS/ছবি/কার্ড/টুল, শুধু লেখা English।
# নেভিগেশন/শিরোনাম/সাধারণ লেখা নিচের অভিধানে স্থির English হয়; বাকি
# বাংলা লেখা js/en-auto.js + js/lang.js দিয়ে Google Translate-এ English
# দেখায় (কুকি শুধু /en/ পথে, বাংলা সাইট বাংলা-ই থাকে)।
import pathlib, posixpath, re, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://vromonargolpo.com"
BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

DISTRICTS = {
    "ঢাকা": "Dhaka", "গাজীপুর": "Gazipur", "নারায়ণগঞ্জ": "Narayanganj",
    "টাঙ্গাইল": "Tangail", "কিশোরগঞ্জ": "Kishoreganj", "মানিকগঞ্জ": "Manikganj",
    "মুন্সীগঞ্জ": "Munshiganj", "নরসিংদী": "Narsingdi", "ফরিদপুর": "Faridpur",
    "গোপালগঞ্জ": "Gopalganj", "মাদারীপুর": "Madaripur", "রাজবাড়ী": "Rajbari",
    "শরীয়তপুর": "Shariatpur", "চট্টগ্রাম": "Chattogram", "কক্সবাজার": "Cox's Bazar",
    "বান্দরবান": "Bandarban", "রাঙ্গামাটি": "Rangamati", "খাগড়াছড়ি": "Khagrachhari",
    "কুমিল্লা": "Cumilla", "চাঁদপুর": "Chandpur", "ব্রাহ্মণবাড়িয়া": "Brahmanbaria",
    "ফেনী": "Feni", "নোয়াখালী": "Noakhali", "লক্ষ্মীপুর": "Lakshmipur",
    "খুলনা": "Khulna", "যশোর": "Jashore", "কুষ্টিয়া": "Kushtia",
    "সাতক্ষীরা": "Satkhira", "বাগেরহাট": "Bagerhat", "ঝিনাইদহ": "Jhenaidah",
    "মাগুরা": "Magura", "নড়াইল": "Narail", "চুয়াডাঙ্গা": "Chuadanga",
    "মেহেরপুর": "Meherpur", "রাজশাহী": "Rajshahi", "বগুড়া": "Bogura",
    "পাবনা": "Pabna", "সিরাজগঞ্জ": "Sirajganj", "নওগাঁ": "Naogaon",
    "নাটোর": "Natore", "চাঁপাইনবাবগঞ্জ": "Chapainawabganj", "জয়পুরহাট": "Joypurhat",
    "বরিশাল": "Barishal", "পটুয়াখালী": "Patuakhali", "ভোলা": "Bhola",
    "বরগুনা": "Barguna", "পিরোজপুর": "Pirojpur", "ঝালকাঠি": "Jhalokathi",
    "সিলেট": "Sylhet", "মৌলভীবাজার": "Moulvibazar", "হবিগঞ্জ": "Habiganj",
    "সুনামগঞ্জ": "Sunamganj", "রংপুর": "Rangpur", "দিনাজপুর": "Dinajpur",
    "কুড়িগ্রাম": "Kurigram", "গাইবান্ধা": "Gaibandha", "লালমনিরহাট": "Lalmonirhat",
    "নীলফামারী": "Nilphamari", "পঞ্চগড়": "Panchagarh", "ঠাকুরগাঁও": "Thakurgaon",
    "ময়মনসিংহ": "Mymensingh", "জামালপুর": "Jamalpur", "নেত্রকোণা": "Netrokona",
    "শেরপুর": "Sherpur",
}
PHRASES = {
    # ব্র্যান্ড / সাধারণ
    "ভ্রমণ আর গল্প — বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড": "Vromon Ar Golpo — Travel Guides to All 64 Districts of Bangladesh",
    "ভ্রমণ আর গল্প": "Vromon Ar Golpo",
    "মোঃ আহসান হাবিব ইমন": "Md Ahosan Habib Emon",
    "ভ্রমণ করি • গল্প লিখি • স্মৃতি গড়ি": "Travel • Write the story • Keep the memory",
    "মূল লেখায় যান": "Skip to content",
    "বাংলাদেশ": "Bangladesh",
    "হোম": "Home", "সমগ্র বাংলাদেশ": "All Bangladesh", "বিশ্বভ্রমণ": "World Travel",
    "ভ্রমণ পোস্ট": "Travel Posts", "হোটেল": "Hotels", "আমার প্রোফাইল": "My Profile",
    "যোগাযোগ": "Contact", "জেলা গাইড": "District Guides", "জেলা": "Districts",
    "বিভাগ": "Division", "প্রোফাইল": "Profile", "মানচিত্র": "Map",
    "খুঁজুন": "Search", "সাইটে খুঁজুন": "Search the site", "🔍 সার্চ": "🔍 Search",
    "পড়ুন →": "Read →", "পড়ুন": "Read", "বিস্তারিত পড়ুন →": "Read details →",
    "সব পোস্ট →": "All posts →", "সব পোস্ট পড়ুন →": "Read all posts →",
    "সব জেলা দেখুন →": "See all districts →", "সব জনপ্রিয় গাইড →": "All popular guides →",
    "সব ছুটি দেখুন →": "See all holidays →", "সব একসাথে দেখুন →": "See everything together →",
    "আমাদের সম্পর্কে": "About Us", "গোপনীয়তা নীতি": "Privacy Policy",
    "শর্তাবলী": "Terms", "শর্তাবলি": "Terms", "কুকি সেটিংস": "Cookie settings",
    "ওপেন সোর্স ও কৃতজ্ঞতা": "Open Source & Credits",
    "ঘুরে দেখুন": "Explore", "ভ্রমণ টুলস": "Travel Tools",
    # মেনু / টুল
    "এক্সপ্লোর — সব একসাথে": "Explore — everything together",
    "জায়গা, গাইড, হোটেল, খাবার ও ট্রেন": "Places, guides, hotels, food & trains",
    "🧭 এক্সপ্লোর": "🧭 Explore",
    "বিখ্যাত দর্শনীয় স্থান": "Famous Places to Visit",
    "⭐ বিখ্যাত দর্শনীয় স্থান": "⭐ Famous Places to Visit",
    "বাংলাদেশের সেরা জায়গাগুলো": "The best places in Bangladesh",
    "সেরা দর্শনীয় জায়গাগুলো": "The best sights to see",
    "বিখ্যাত স্থান": "Famous Places",
    "মানচিত্রে জেলা খুঁজুন": "Find districts on the map",
    "🗺️ মানচিত্রে জেলা খুঁজুন": "🗺️ Find districts on the map",
    "৬৪ জেলা ও দর্শনীয় স্থানের পিন": "64 districts & sight pins",
    "জেলাভিত্তিক বিখ্যাত খাবার": "Famous food by district",
    "কোন এলাকার কোন খাবার, কোথায় পাবেন": "Which food, which area, where to find it",
    "কোন এলাকার কোন খাবার": "Which food belongs to which area",
    "বিখ্যাত খাবার": "Famous Food", "🍽️ বিখ্যাত খাবার": "🍽️ Famous Food",
    "খাবারের ম্যাপ": "Food Map", "🍽️ খাবারের ম্যাপ": "🍽️ Food Map",
    "জেলাভিত্তিক বিখ্যাত খাবার ম্যাপে": "Famous district food on a map",
    "জনপ্রিয় গাইড": "Popular Guides", "🔥 জনপ্রিয় গাইড": "🔥 Popular Guides",
    "পাঠকদের সবচেয়ে পছন্দের গাইড": "Readers' favourite guides",
    "সরকারি ছুটি": "Public Holidays", "🏖️ সরকারি ছুটি": "🏖️ Public Holidays",
    "পরের ছুটি ও টানা ছুটির হিসাব": "Upcoming & long-weekend holidays",
    "আজ কোথায় যাব?": "Where shall I go today?",
    "🧭 আজ কোথায় যাব?": "🧭 Where shall I go today?",
    "🧭 আজ কোথায় যাব? →": "🧭 Where shall I go today? →",
    "বাজেট ও সময় অনুযায়ী জায়গা খুঁজুন": "Find places by budget & time",
    # প্রোফাইল ড্যাশবোর্ড
    "আপনার ভ্রমণের সারসংক্ষেপ": "Your travel summary",
    "🌱 নতুন ভ্রমণপ্রেমী": "🌱 New travel lover",
    "ঘোরা জেলার অগ্রগতি": "Districts visited progress",
    "জেলা ঘোরা ০/৬৪": "Districts visited 0/64",
    "⭐ মোট পয়েন্ট": "⭐ Total points", "🗺️ ঘোরা জেলা": "🗺️ Districts visited",
    "📍 সেভ করা জায়গা": "📍 Saved places", "🏆 কুইজের সেরা স্কোর": "🏆 Best quiz score",
    "দ্রুত লিংক": "Quick links", "🧠 কুইজ খেলুন": "🧠 Play the quiz",
    "🖼️ ফটোকার্ড বানান": "🖼️ Make a photocard", "🗺️ ট্রিপ প্ল্যান": "🗺️ Trip plan",
    "📩 তথ্য পাঠান": "📩 Send info", "✏️ এডিট করুন": "✏️ Edit",
    "সেভ করুন": "Save", "বাতিল": "Cancel",
    "🔑 পাসওয়ার্ড বদলান": "🔑 Change password",
    "ভ্রমণ কুইজ": "Travel Quiz", "🧠 ভ্রমণ কুইজ": "🧠 Travel Quiz",
    "🧠 ভ্রমণ কুইজ →": "🧠 Travel Quiz →",
    "লগইন করে খেলুন, স্কোর সেভ থাকবে": "Log in to play, your score is saved",
    "ফটোকার্ড বানান": "Make a Photocard", "🖼️ ফটোকার্ড বানান": "🖼️ Make a Photocard",
    "🖼️ ফটোকার্ড বানান →": "🖼️ Make a Photocard →",
    "নিজের ছবিতে ভ্রমণের কার্ড": "A travel card with your own photo",
    "আমাদেরকে পাঠান": "Send to Us", "📩 আমাদেরকে পাঠান": "📩 Send to Us",
    "আপনার এলাকার তথ্য ও ছবি পাঠান": "Send info & photos of your area",
    "আপনার এলাকার তথ্য ও ছবি": "Info & photos of your area",
    "আপনার এলাকার তথ্য পাঠান →": "Send info about your area →",
    "ট্রেনের তথ্য": "Train Information", "🚆 ট্রেনের তথ্য": "🚆 Train Information",
    "স্টেশন, সময়সূচী ও ভাড়া": "Stations, timetables & fares",
    "বাস খুঁজুন": "Find a Bus", "🚌 বাস খুঁজুন": "🚌 Find a Bus",
    "রুট, ভাড়া ও কাউন্টার নম্বর": "Routes, fares & counter numbers",
    "লঞ্চ/নৌপথ": "Launch / River Routes", "⛴️ লঞ্চ/নৌপথ": "⛴️ Launch / River Routes",
    "জরুরি নম্বর": "Emergency Numbers", "🚨 জরুরি নম্বর": "🚨 Emergency Numbers",
    "ট্রিপ প্ল্যানার": "Trip Planner", "🗓️ ট্রিপ প্ল্যানার": "🗓️ Trip Planner",
    "ছবির গ্যালারি": "Photo Gallery", "🖼️ ছবির গ্যালারি": "🖼️ Photo Gallery",
    "ক্যালকুলেটর": "Calculator", "🧮 ক্যালকুলেটর": "🧮 Calculator",
    "বাজেট ক্যালকুলেটর": "Budget Calculator", "ভ্রমণের খরচের হিসাব": "Work out your trip cost",
    "ℹ️ আমাদের সম্পর্কে": "ℹ️ About Us",
    "হোটেল ও রিসোর্ট": "Hotels & Resorts",
    "৬৪ জেলার ফোন নম্বর ও ভাড়া": "Phone numbers & rates in 64 districts",
    "🌍 বিশ্বভ্রমণ — বিশ্ব দেখুন": "🌍 World Travel — see the world",
    "বিশ্ব দেখুন — দেশভিত্তিক গাইড": "See the world — guides by country",
    "দর্শনীয় স্থান": "Places to Visit", "ভ্রমণ টিপস": "Travel Tips",
    "⭐ জনপ্রিয়": "⭐ Popular", "জনপ্রিয়": "Popular",
    # হোমপেজ
    "বাংলাদেশের ৬৪ জেলার পূর্ণাঙ্গ ভ্রমণ গাইড": "Complete travel guides to all 64 districts of Bangladesh",
    "বাংলাদেশ ও বিশ্বভ্রমণের গল্প": "Stories of travelling Bangladesh & the world",
    "কোথায় ঘুরতে যাবেন?": "Where shall we travel next?",
    "গল্পটা শুরু হোক এখান থেকে।": "Let the story begin here.",
    "দর্শনীয় স্থান, যাতায়াত, হোটেল, খাবার আর পুরো খরচের হিসাব — প্রতিটি জেলার গাইড সহজ বাংলায়, এক জায়গায়।":
        "Places to see, transport, hotels, food and the full cost — a guide to every district, all in one place.",
    "🎫 গন্তব্য": "🎫 Destination",
    "জায়গা, হোটেল বা যেকোনো শব্দ খুঁজুন": "Search a place, hotel or any word",
    "জায়গা, হোটেল বা যেকোনো শব্দ — বাংলা, English বা Banglish-এ লিখুন":
        "Place, hotel or any word — type in English, Bangla or Banglish",
    "জনপ্রিয় রুট:": "Popular routes:",
    "জেলার গাইড": "district guides", "পোস্ট": "posts",
    "🆕 সর্বশেষ পোস্ট": "🆕 Latest Posts",
    "বর্তমানে জনপ্রিয়": "Popular Right Now",
    "এখন যে গন্তব্যগুলো সবার নজরে — সম্পাদকদের বাছাই করা গাইড।":
        "The destinations everyone is looking at now — hand-picked guides.",
    "বিভাগ অনুযায়ী ঘুরুন": "Browse by Division",
    "৮টি বিভাগ, ৬৪টি জেলার গল্প": "8 divisions, stories of 64 districts",
    "ভ্রমণ টুলবক্স": "Travel Toolbox",
    "পথের সব সরঞ্জাম, এক জায়গায়": "Every tool for the road, in one place",
    "ট্রেন-বাসের সময়, হোটেলের নম্বর, বাজেটের হিসাব আর বিখ্যাত খাবার — বেরোনোর আগে যা যা লাগে।":
        "Train & bus times, hotel numbers, budget maths and famous food — everything you need before you set out.",
    "ভ্রমণকাহিনি": "Travel Stories", "গল্প ও নতুন গাইড": "Stories & New Guides",
    "সর্বশেষ প্রকাশিত গাইড আর ভ্রমণের গল্প।": "The latest published guides and travel stories.",
    "মানচিত্রে ঘুরুন": "Roam the Map", "ম্যাপে জেলা, জায়গা আর খাবার": "Districts, places & food on the map",
    "কার্ডে ক্লিক করলেই পুরো ম্যাপের পেজ খুলবে — জুম, খোঁজা আর বিস্তারিতসহ।":
        "Click a card to open the full map page — with zoom, search and details.",
    "জুম করুন": "Zoom in", "ট্রিপ প্ল্যান": "Trip plan", "ম্যাপ খুলুন": "Open the map",
    "খাবারের ম্যাপ খুলুন": "Open the food map", "কোথায় পাবেন": "Where to find it",
    "জিআই পণ্য": "GI products", "জেলা ধরে খুঁজুন": "Search by district",
    "ছুটির তালিকা ২০২৬–২০২৭": "Holiday list 2026–2027",
    "🏖️ সামনের সরকারি ছুটি": "🏖️ Upcoming Public Holidays",
    "পরের ছুটিগুলো আর ৩ দিন বা তার বেশি টানা ছুটির সুযোগ — ভ্রমণের প্ল্যান সাজাতে।":
        "The next holidays and 3-day-plus long weekends — for planning your trip.",
    "ছুটির হিসাব লোড হচ্ছে…": "Loading holidays…",
    "বাংলাদেশের ৬৪ জেলার সহজ বাংলায় ভ্রমণ গাইড — দর্শনীয় স্থান, হোটেল, যাতায়াত আর খরচের হিসাব এক জায়গায়। আমি ঘুরতে ভালোবাসি তাই ঘুরি আর লিখি। ২০১২ সাল থেকে ঘোরাঘুরি করি, বাংলাদেশসহ পৃথিবীর মাত্র কয়েকটি দেশ ঘুরেছি —":
        "Travel guides to all 64 districts of Bangladesh — places to see, hotels, transport and costs in one place. I travel because I love it, and I write about it. Travelling since 2012, I have visited only a few countries including Bangladesh —",
    "খরচ, রুট ও ভাড়া বদলাতে পারে; দেওয়া হিসাব শুধু প্রাথমিক ধারণা। ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।":
        "Costs, routes and fares can change; the figures here are only a rough idea. Please verify the latest information before travelling.",
    "© ভ্রমণ আর গল্প দ্বারা সর্বস্বত্ব সংরক্ষিত। এই ওয়েবসাইটের কোনো লেখা অনুমতি ছাড়া ব্যবহার বেআইনি।":
        "© Vromon Ar Golpo. All rights reserved. Using any writing from this website without permission is unlawful.",
    "ভ্রমণ আর গল্প — Powered by": "Vromon Ar Golpo — Powered by",
    # মাস
    "জানুয়ারি": "January", "ফেব্রুয়ারি": "February", "মার্চ": "March",
    "এপ্রিল": "April", "মে": "May", "জুন": "June", "জুলাই": "July",
    "আগস্ট": "August", "সেপ্টেম্বর": "September", "অক্টোবর": "October",
    "নভেম্বর": "November", "ডিসেম্বর": "December",
    # পোস্ট/গাইড সাধারণ শিরোনাম
    "কীভাবে যাবেন": "How to get there", "যা যা দেখবেন": "What to see",
    "কী দেখবেন": "What to see", "কোথায় থাকবেন": "Where to stay",
    "কী খাবেন, কোথায় খাবেন": "What to eat, where to eat",
    "খরচের ধারণা": "Cost estimate", "আনুমানিক খরচ": "Approximate cost",
    "সংক্ষেপে জেনে নিন": "At a glance", "এক নজরে": "At a glance",
    "সেরা সময়": "Best time", "কতক্ষণ লাগবে": "How long it takes",
    "ব্যবহারিক টিপস": "Practical tips", "ইতিহাস": "History",
    "থাকার ব্যবস্থা": "Where to stay", "শেষ কথা": "Final words",
    "আমাদের সাথে যুক্ত থাকুন": "Join Us",
    "নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।":
        "Join us to get new guides and travel stories first.",
    "ফেসবুক গ্রুপ —": "Facebook Group —", "আমাদের ফেসবুক গ্রুপ —": "Our Facebook Group —",
    "ইউটিউব —": "YouTube —", "আমাদের ইউটিউব চ্যানেল —": "Our YouTube Channel —",
    "এই লেখায়": "In this article", "শেয়ার করুন": "Share",
    "ছবির উৎস": "Photo source", "উৎস ও লাইসেন্স": "Source & licence",
    "🚆 ট্রেনে যেতে চান?": "🚆 Want to go by train?", "ট্রেন খুঁজুন →": "Find a train →",
    "🚌 বাসে যেতে চান?": "🚌 Want to go by bus?", "বাস খুঁজুন →": "Find a bus →",
    "🧭 ম্যাপে রুট দেখুন →": "🧭 See the route on the map →",
    "📍 এই এলাকায় আরও দেখুন": "📍 More to see in this area",
    "সময়সূচি আনুমানিক — টিকিট কাটার আগে অফিসিয়াল ই-টিকিট সাইটে যাচাই করে নিন।":
        "Times are approximate — please verify on the official e-ticket site before buying.",
    "ভাড়া ও সময় আনুমানিক — টিকিট কাটার আগে কাউন্টারে কল করে বা অনলাইনে যাচাই করে নিন।":
        "Fares and times are approximate — please verify by calling the counter or online before buying.",
    # হোটেল
    "রুমের ধরন ও ভাড়া": "Room types & rates", "রুমের ধরন": "Room type",
    "আনুমানিক ভাড়া": "Approximate rate", "সাধারণ রুম": "Standard room",
    "মোবাইল:": "Mobile:", "লিংক:": "Link:", "ঠিকানা:": "Address:",
    "Google Maps-এ দেখুন": "View on Google Maps",
    "ভাড়া জানতে কল করুন": "Call for the rate",
    "ওয়েবসাইট": "Website", "মোট": "Total",
    "কোথা থেকে": "From", "কোথায়": "To",
    # পরিচিত জায়গা
    "কুয়াকাটা": "Kuakata", "সাজেক": "Sajek", "শ্রীমঙ্গল": "Sreemangal",
    "সুন্দরবন": "Sundarbans", "সেন্ট মার্টিন": "Saint Martin",
    "লালবাগ": "Lalbagh", "টেকনাফ": "Teknaf", "বেনাপোল": "Benapole",
    "বিমানবন্দর": "Airport",
}
PHRASES.update(DISTRICTS)
# বিভাগের নাম: "ঢাকা বিভাগ" -> "Dhaka Division"
for _bn, _en in DISTRICTS.items():
    PHRASES[f"{_bn} বিভাগ"] = f"{_en} Division"
_SORTED = sorted(PHRASES.items(), key=lambda kv: -len(kv[0]))


def translate_text(s):
    if not re.search(r"[\u0980-\u09FF]", s):
        return s
    for bn, en in _SORTED:
        if bn in s:
            s = s.replace(bn, en)
    return s.translate(BN_DIGITS)


def _is_page(path):
    if path in ("", "."):
        return True
    if path.endswith("/"):
        return True
    name = path.rsplit("/", 1)[-1]
    return "." not in name or name.endswith(".html")


def rewrite_url(url, bn_rel, en_rel):
    """বাংলা পেজের URL -> English পেজ থেকে একই জিনিসের URL।"""
    if not url or url.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
        return url
    frag = ""
    if "#" in url:
        url, frag = url.split("#", 1)
        frag = "#" + frag
    query = ""
    if "?" in url:
        url, query = url.split("?", 1)
        query = "?" + query
    if url.startswith(SITE):
        path = url[len(SITE):].lstrip("/")
    elif re.match(r"https?://", url) or url.startswith("//"):
        return url + query + frag
    elif url.startswith("/"):
        path = url.lstrip("/")
    else:
        base = posixpath.dirname(bn_rel)
        path = posixpath.normpath(posixpath.join(base, url)) if url else base
        if path == ".":
            path = ""
    if path == ".":
        path = ""
    # English লিংক (মেনুর 🌐 English) -> এই পেজের বাংলা সংস্করণ
    if path == "en" or path.startswith("en/"):
        target = bn_rel
        if target.endswith("/index.html"):
            target = target[:-len("index.html")]
        elif target == "index.html":
            target = ""
        elif target.endswith(".html"):
            target = target[:-5]
        rel = posixpath.relpath(target or ".", posixpath.dirname(en_rel) or ".")
        return rel + query + frag
    page = _is_page(path) and not path.startswith("admin")
    if page:
        target = "en/" + path
    else:
        target = path
    rel = posixpath.relpath(target or ".", posixpath.dirname(en_rel) or ".")
    return rel + query + frag


def mirror_page(bn_rel):
    src = ROOT / bn_rel
    en_rel = "en/" + bn_rel
    txt = src.read_text(encoding="utf-8", errors="ignore")
    # ভাষা + en-auto (Google Translate শুধু /en/-এ)
    txt = re.sub(r'<html lang="bn">', '<html lang="en">', txt, count=1)
    # canonical / og:url -> English URL
    en_path = en_rel[:-len("index.html")] if en_rel.endswith("/index.html") else (
        en_rel[:-5] if en_rel.endswith(".html") else en_rel)
    en_url = SITE + "/" + en_path
    txt = re.sub(r'<link rel="canonical" href="[^"]*">',
                 f'<link rel="canonical" href="{en_url}">', txt, count=1)
    txt = re.sub(r'(<meta property="og:url" content=")[^"]*(")',
                 r"\g<1>" + en_url + r"\g<2>", txt, count=1)
    txt = txt.replace('"inLanguage": "bn"', '"inLanguage": "en"')
    txt = txt.replace('"inLanguage":"bn"', '"inLanguage":"en"')
    # href/src/srcset পুনর্লিখন
    def _attr(m):
        return f'{m.group(1)}="{rewrite_url(m.group(2), bn_rel, en_rel)}"'
    txt = re.sub(r'\b(href|src|action)="([^"]*)"', _attr, txt)

    def _srcset(m):
        parts = []
        for part in m.group(1).split(","):
            bits = part.strip().split()
            if bits:
                bits[0] = rewrite_url(bits[0], bn_rel, en_rel)
                parts.append(" ".join(bits))
        return 'srcset="' + ", ".join(parts) + '"'
    txt = re.sub(r'srcset="([^"]*)"', _srcset, txt)
    prefix = "../" * en_rel.count("/")
    txt = txt.replace("</head>",
                      f'<script src="{prefix}js/en-auto.js?v=20261221en"></script>\n</head>', 1)
    # মেনুর English লিংক এখন বাংলা সংস্করণে যাবে
    txt = txt.replace("🌐 English", "🌐 বাংলা")
    # লেখা অনুবাদ — script/style বাদে
    chunks = re.split(r"(<script.*?</script>|<style.*?</style>)", txt, flags=re.S)
    for i, chunk in enumerate(chunks):
        if chunk.startswith(("<script", "<style")):
            continue
        # attribute লেখা
        def _text_attr(m):
            return f'{m.group(1)}="{translate_text(m.group(2))}"'
        chunk = re.sub(r'\b(placeholder|aria-label|title|alt)="([^"]*)"', _text_attr, chunk)
        chunk = re.sub(r'(<meta (?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)" content=")([^"]*)(")',
                       lambda m: m.group(1) + translate_text(m.group(2)) + m.group(3), chunk)
        # দৃশ্যমান লেখা
        chunk = re.sub(r">([^<]+)<", lambda m: ">" + translate_text(m.group(1)) + "<", chunk)
        chunks[i] = chunk
    txt = "".join(chunks)
    # title suffix English
    txt = txt.replace(" | Vromon Ar Golpo</title>", " | Vromon Ar Golpo</title>")
    out = ROOT / en_rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(txt, encoding="utf-8")
    return en_rel


def build_english():
    """সব বাংলা পেজের English mirror; পুরোনো আলাদা en পেজ সরিয়ে দেয়।"""
    pages = []
    for pattern in ("*.html", "districts/*.html", "divisions/*.html", "posts/*.html"):
        pages += [p.relative_to(ROOT).as_posix() for p in sorted(ROOT.glob(pattern))
                  if not p.name.startswith("preview")]
    # admin-এ আসল English লেখা থাকলে (content/posts-en/) সেটাই থাকবে, mirror নয়
    en_written = {f"posts/{f.stem}.html" for f in (ROOT / "content" / "posts-en").glob("*.md")}
    made = [mirror_page(rel) for rel in pages if rel not in en_written]
    made += ["en/" + rel for rel in sorted(en_written)]
    # পুরোনো হাতে-বানানো en ফাইল (এখন mirror-ই আসল) — districts.html-এর
    # বদলে en/districts/ (বাংলা districts/-এর মতোই), en.css আর লাগে না
    for stale in ("en/districts.html", "en/en.css"):
        f = ROOT / stale
        if f.exists():
            f.unlink()
    # মুছে যাওয়া বাংলা পেজের পুরোনো mirror সরানো
    keep = set(made)
    for f in (ROOT / "en").rglob("*.html"):
        if f.relative_to(ROOT).as_posix() not in keep:
            f.unlink()
    # sitemap-এ English পেজ যোগ (আগে থেকে থাকলে duplicate নয়)
    sm_file = ROOT / "sitemap.xml"
    if sm_file.exists():
        sm = sm_file.read_text(encoding="utf-8")
        have = set(re.findall(r"<loc>([^<]+)</loc>", sm))
        add = []
        for rel in made:
            if rel.endswith("/index.html"):
                url = SITE + "/" + rel[:-len("index.html")]
            elif rel.endswith(".html"):
                url = SITE + "/" + rel[:-5]
            else:
                continue
            if url in have or rel in ("en/404.html", "en/profile.html", "en/search.html"):
                continue
            add.append(f"  <url><loc>{url}</loc></url>")
        if add:
            sm = sm.replace("</urlset>", "\n".join(add) + "\n</urlset>")
            sm_file.write_text(sm, encoding="utf-8")
    print(f"english mirror: {len(made)} pages under en/ (same structure/features as Bangla)")
    return len(made)


if __name__ == "__main__":
    build_english()
