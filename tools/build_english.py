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
    "নেত্রকোনা": "Netrokona",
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
    "যোগাযোগ": "Contact",
    # যোগাযোগ পেজের ইমেইল সেকশন (info@vromonargolpo.com, 2026-12-22)
    "ভ্রমণ আর গল্পের সাথে যোগাযোগের সবচেয়ে সহজ উপায় ইমেইল ও আমাদের সামাজিক মাধ্যমগুলো।": "The easiest way to contact Vromon Ar Golpo is by email and our social media.",
    "আমাদের ইমেইল —": "Our email —",
    "। প্রশ্ন, পরামর্শ, তথ্য সংশোধনের অনুরোধ কিংবা ব্যবসায়িক যোগাযোগের জন্য সরাসরি ইমেইল পাঠাতে পারেন। উত্তর পেতে কিছুটা সময় লাগতে পারে।": ". For questions, suggestions, correction requests or business enquiries, email us directly. A reply may take some time.",
    "ইমেইল": "Email", "জেলা গাইড": "District Guide", "জেলা": "District",
    "বিভাগ": "Division", "প্রোফাইল": "Profile", "মানচিত্র": "Map",
    "খুঁজুন": "Search", "সাইটে খুঁজুন": "Search the site", "🔍 সার্চ": "🔍 Search",
    "পড়ুন →": "Read →", "পড়ুন": "Read", "বিস্তারিত পড়ুন →": "Read details →",
    "সব পোস্ট →": "All posts →", "সব পোস্ট পড়ুন →": "Read all posts →",
    "⭐ পাঠকের রেটিং": "⭐ Reader rating",
    "এই পোস্টটি কেমন লাগল?": "How did you like this post?",
    "গড় রেটিং লোড হচ্ছে…": "Loading average rating…",
    "লগইন যাচাই হচ্ছে…": "Checking sign-in…",
    "এই পোস্টে রেটিং দিন": "Rate this post",
    "G  Google দিয়ে লগইন করুন": "G  Sign in with Google",
    "ইমেইল দিয়ে লগইন": "Sign in with email",
    "আমার রেটিং সরান": "Remove my rating",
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
    "🖼️ ভ্রমণ পোস্টার কার্ড": "🖼️ Travel Poster Card",
    "নিজের ছবি, সিনেমার পোস্টারের মতো কার্ড": "Your own photo, a card like a movie poster",
    "ভ্রমণের ছবি বসিয়ে জায়গার নাম, লোকেশন, তারিখ আর উক্তি সাজান — থিম, ফন্ট আর রঙ নিজের মতো বদলে HD PNG ডাউনলোড করে ফেসবুকে শেয়ার করুন। ছবি আপনার ফোনেই থাকবে।": "Add your travel photo, place name, location, date and a quote — change the theme, font and colours, download an HD PNG and share it on Facebook. Your photo stays on your phone.",
    "🖼️ পোস্টার কার্ড বানান →": "🖼️ Make a poster card →",
    # হোমপেজ ভ্রমণ গ্রেড সেকশন + মেনু
    "স্মার্ট ভ্রমণ টুলস": "Smart Travel Tools",
    "✨ স্মার্ট ভ্রমণ টুলস": "✨ Smart Travel Tools",
    "✨ স্মার্ট টুলস →": "✨ Smart Tools →",
    "AR পোস্টকার্ড, ভয়েস গাইড, অফলাইন ম্যাপ": "AR postcard, voice guide, offline map",
    "ক্যামেরা, ভয়েস আর অফলাইন — ভ্রমণে নতুন মজা": "Camera, voice & offline — new fun for travelling",
    "✨ স্মার্ট টুলস খুলুন →": "✨ Open Smart Tools →",
    "🤖 বাজেট প্ল্যান": "🤖 Budget Plan",
    "বাজেট বললেই দিনের প্ল্যান": "Tell your budget, get a day plan",
    "👥 ভিড় মিটার": "👥 Crowd Meter",
    "কখন গেলে কম ভিড়": "When to go for less crowd",
    "🎪 স্থানীয় ইভেন্ট": "🎪 Local Events",
    "ছুটি ও উৎসবের দিন": "Holidays & festival days",
    "🎨 ছবি ফিল্টার": "🎨 Photo Filter",
    "এক ক্লিকে ছবি সুন্দর": "Beautiful photos in one tap",
    "🧑‍🤝‍🧑 ভ্রমণ সঙ্গী": "🧑‍🤝‍🧑 Travel Companion",
    "বন্ধুর প্ল্যানের সঙ্গে মিল": "Match with a friend's plan",
    "✨ ৫৩টি স্মার্ট টুল": "✨ 53 smart tools",
    "🔍 টুল খুঁজুন": "🔍 Find a tool",
    "টুল বেছে নিন": "Pick a tool",
    "যেমন: প্যাকিং, আবহাওয়া, quiz, কার্ড…": "e.g. packing, weather, quiz, card…",
    "স্মার্ট টুল খুঁজুন": "Search smart tools",
    "⚔️ কুইজ চ্যালেঞ্জ": "⚔️ Quiz Challenge",
    "বন্ধু বনাম বন্ধু — ১০ প্রশ্ন, ২ মিনিট": "Friend vs friend — 10 questions, 2 minutes",
    "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ": "⚔️ Travel Quiz Challenge",
    "ভ্রমণ কুইজ চ্যালেঞ্জ": "Travel Quiz Challenge",
    "🧳 ভ্রমণ উইশলিস্ট": "🧳 Travel Wishlist",
    "যেখানে যেতে চান, মাস ও খরচসহ": "Where you want to go, with month & cost",
    "💬 ছবি ক্যাপশন কার্ড": "💬 Photo Caption Card",
    "ছবিতে সুন্দর ক্যাপশন ও হ্যাশট্যাগ": "Beautiful caption & hashtags on your photo",
    "🧠 জেলা কুইজ": "🧠 District Quiz",
    "ছবি দেখে জেলা চিনুন": "Guess the district from the photo",
    "ভ্রমণ উইশলিস্ট": "Travel Wishlist",
    "ছবি ক্যাপশন কার্ড": "Photo Caption Card",
    "জেলা কুইজ": "District Quiz",
    "🎒 প্যাকিং লিস্ট": "🎒 Packing List",
    "ধরন অনুযায়ী গোছানোর তালিকা": "A packing checklist by trip type",
    "✈️ আমার ট্রিপ কার্ড": "✈️ My Trip Card",
    "রুট, তারিখ ও খরচসহ শেয়ার কার্ড": "Share card with route, date & cost",
    "🎒 ভ্রমণ প্যাকিং লিস্ট": "🎒 Travel Packing List",
    "ভ্রমণ প্যাকিং লিস্ট": "Travel Packing List",
    "আমার ট্রিপ কার্ড": "My Trip Card",
    "🏆 আমার সেরা ছবি": "🏆 My Best Photo",
    "৪টি ছবি থেকে সেরা বাছুন, ভোট নিন": "Pick the best of 4 photos, get votes",
    "আমার সেরা ছবি": "My Best Photo",
    "🏆 সপ্তাহের সেরা গল্প": "🏆 Weekly Best Story",
    "🛂 জেলা পাসপোর্ট": "🛂 District Passport",
    "ঘোরা জেলার স্ট্যাম্প সংগ্রহ": "Collect stamps of visited districts",
    "জেলা পাসপোর্ট": "District Passport",
    "গল্পে ভোট নিন, সেরা কার্ড শেয়ার করুন": "Get votes on stories, share the best card",
    "সপ্তাহের সেরা গল্প": "Weekly Best Story",
    "🎬 আমার ভ্রমণ সিনেমা কার্ড": "🎬 My Travel Cinema Card",
    "ছবি দিলেই সিনেমার পোস্টারের মতো কার্ড": "Your photo as a movie-poster card",
    "আমার ভ্রমণ সিনেমা কার্ড": "My Travel Cinema Card",
    "🏅 জেলা ব্যাজ সংগ্রহ": "🏅 District Badge Collection",
    "ঘোরা জেলার ব্যাজ জমা হবে অ্যাকাউন্টে": "Badges of visited districts in your account",
    "জেলা ব্যাজ সংগ্রহ": "District Badge Collection",
    "📅 ভ্রমণ বছর ক্যালেন্ডার": "📅 Travel Year Calendar",
    "১২ মাসের ভ্রমণ এক কার্ডে": "12 months of travel on one card",
    "ভ্রমণ বছর ক্যালেন্ডার": "Travel Year Calendar",
    "💬 গ্রুপ চ্যাট": "💬 Group Chat",
    "বন্ধুদের সঙ্গে ট্রিপের কথা": "Trip talk with friends",
    "⭐ পয়েন্ট রিওয়ার্ড": "⭐ Points Reward",
    "📅 ক্যালেন্ডার শেয়ার": "📅 Calendar Share",
    "ট্রিপের তারিখ বন্ধুদের পাঠান": "Send trip dates to friends",
    "🌦️ আবহাওয়া রিপোর্ট": "🌦️ Weather Report",
    "যাওয়ার আগে জেলার খবর": "District weather before you go",
    "📍 ছবি লোকেশন ট্যাগ": "📍 Photo Location Tag",
    "ছবিতে জায়গা ও তারিখ": "Place & date on your photo",
    "🔔 বাজেট অ্যালার্ট": "🔔 Budget Alert",
    "খরচ বাড়লেই খবর": "Know when spending grows",
    "⭐ বন্ধু রিভিউ": "⭐ Friend Reviews",
    "রেটিং ও মতামত এক জায়গায়": "Ratings & opinions together",
    "প্রতিদিন পয়েন্ট জমান": "Earn points every day",
    "🗺️ রুট ম্যাপ": "🗺️ Route Map",
    "পথে কী কী জায়গা পড়বে": "Places along the way",
    "📸 ছবি অ্যালবাম": "📸 Photo Album",
    "ট্রিপের ছবি এক কার্ডে": "Trip photos on one card",
    "🗒️ ট্রিপ নোট": "🗒️ Trip Note",
    "হোটেল-বাস-চেকলিস্ট সেভ": "Save hotel, bus & checklist",
    "⚔️ বন্ধু চ্যালেঞ্জ": "⚔️ Friend Challenge",
    "কার গ্রেড বেশি?": "Whose grade is higher?",
    "✍️ ভ্রমণ গল্প": "✍️ Travel Story",
    "নিজের কথায় গল্প লিখুন": "Write your own story",
    "📍 লোকেশন শেয়ার": "📍 Location Share",
    "বন্ধুর অবস্থান ম্যাপে": "See friends on the map",
    "🇧🇩 বাংলাদেশ র‍্যাংক": "🇧🇩 Bangladesh Rank",
    "গ্রেড, পয়েন্ট ও অবস্থান": "Grade, points & position",
    "⚔️ চ্যালেঞ্জ কার্ড": "⚔️ Challenge Card",
    "বন্ধুকে কার্ড পাঠান": "Send a card to a friend",
    "🏅 ৬৪ জেলা সার্টিফিকেট": "🏅 64-District Certificate",
    "লোগোসহ সম্মাননা কার্ড": "Honour card with the logo",
    "📅 বছর রিক্যাপ": "📅 Year Recap",
    "এক বছরের ভ্রমণ এক কার্ডে": "A year of travel on one card",
    "🖼️ ছবি থেকে পোস্টার": "🖼️ Photo to Poster",
    "নিজের ছবি, পোস্টার কার্ড": "Your photo as a poster card",
    "🌊 ভ্রমণ মুড কার্ড": "🌊 Travel Mood Card",
    "মুড অনুযায়ী জায়গা": "Places by your mood",
    "🏆 কুইজ লিগ": "🏆 Quiz League",
    "সাপ্তাহিক পোডিয়াম": "Weekly podium",
    "🗺️ আমার ম্যাপ পোস্টার": "🗺️ My Map Poster",
    "ঘোরা জেলা রঙে ভরুন": "Colour your visited districts",
    "ভ্রমণ মুড কার্ড": "Travel Mood Card",
    "ভ্রমণ কুইজ লিগ": "Travel Quiz League",
    "আমার ম্যাপ পোস্টার": "My Map Poster",
    # টুলের গ্রুপ + অ্যাকাউন্ট ম্যাপ
    "🧭 প্ল্যান, রুট ও গাইড": "🧭 Plan, Routes & Guides",
    "🌦️ আবহাওয়া, আকাশ ও নিরাপত্তা": "🌦️ Weather, Sky & Safety",
    "🏨 হোটেল ও খরচ": "🏨 Hotels & Costs",
    "📸 ছবি, কার্ড ও গল্প": "📸 Photos, Cards & Stories",
    "🏆 গ্রেড, র‍্যাংক ও খেলা": "🏆 Grade, Rank & Games",
    "👨‍👩‍👧‍👦 বন্ধুদের সঙ্গে": "👨‍👩‍👧‍👦 With Friends",
    "🔐 অ্যাকাউন্টে কী থাকে?": "🔐 What stays in my account?",
    "🔐 আমার অ্যাকাউন্টে কী কী থাকে?": "🔐 What stays in my account?",
    "🔐 আমার অ্যাকাউন্টে যা যা যুক্ত আছে": "🔐 Everything linked to my account",
    "🔐 লগইন থাকলে অ্যাকাউন্টে সেভ": "🔐 Saved to your account when logged in",
    "🔐 অ্যাকাউন্টে সেভ": "🔐 Saved to your account",
    "👤 লগইন লাগবেই": "👤 Login required",
    "🌐 সবাই যা দেখতে পায়": "🌐 What everyone can see",
    "📱 শুধু এই ফোনে / ব্রাউজারে": "📱 Only on this phone / browser",
    "📱 শুধু এই ফোনে": "📱 Only on this phone",
    "🏆 গ্রেড থেকে নিজে নিজে তৈরি": "🏆 Made automatically from your grade",
    "🔗 এই গ্রেডের সঙ্গে যা যা যুক্ত": "🔗 Everything linked to this grade",
    "সম্পর্কিত:": "Related:",
    "ভ্রমণের সব কাজের জন্য ৫৩টি ফ্রি টুল": "53 free tools for every part of your trip",
    "কোথায় যাবেন, কত খরচ হবে, আবহাওয়া কেমন থাকবে — কিংবা ছবি দিয়ে কার্ড বানানো আর নিজের ভ্রমণ গ্রেড জানা। দরকার অনুযায়ী টুল বেছে নিন, সবই ফ্রি। লগইন করলে আপনার গ্রেড, স্কোর আর কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকবে।": "Where to go, what it will cost, how the weather will be — or make a card from your photo and find your travel grade. Pick the tool you need; everything is free. Log in and your grade, scores and card history stay saved in your account.",
    "🧩 ৬ ভাগে সাজানো": "🧩 In 6 categories",
    "📱 ছবি আপলোড হয় না": "📱 Photos are never uploaded",
    "কোথায় যাবেন, কীভাবে যাবেন, কী কী নেবেন — যাওয়ার আগের সব প্রস্তুতি এখানেই।": "Where to go, how to get there, what to pack — everything you need before you leave.",
    "বের হওয়ার আগে আবহাওয়া, সূর্যোদয় আর জরুরি নম্বর — নিরাপদ ভ্রমণের জন্য যা যা লাগে।": "Weather, sunrise times and emergency numbers before you head out — for a safer trip.",
    "হোটেলের দাম তুলনা, বন্ধুদের মধ্যে খরচ ভাগ আর বাজেটের হিসাব — সব সহজে।": "Compare hotel prices, split costs with friends and keep your budget in check — easily.",
    "নিজের ছবি দিয়ে সুন্দর কার্ড বানান, গল্প লিখুন, আর ফেসবুকে শেয়ার করুন।": "Turn your photos into beautiful cards, write your story, and share it on Facebook.",
    "কতটা বাংলাদেশ ঘুরেছেন, পয়েন্ট কত, র‍্যাংক কত — খেলতে খেলতেই জেনে নিন।": "How much of Bangladesh have you seen? Your points and rank — find out while you play.",
    "বন্ধুদের সঙ্গে একসাথে প্ল্যান করুন, আর ভ্রমণে গিয়ে সবাই সবার অবস্থান দেখুন।": "Plan together with friends, and see where everyone is while you travel.",
    "📸 এআর পোস্টকার্ড": "📸 AR Postcard",
    "🎧 ভয়েস গাইড": "🎧 Voice Guide",
    "🗺️ অফলাইন ম্যাপ": "🗺️ Offline Map",
    "🍽️ খাবার ম্যাপ": "🍽️ Food Map",
    "🔍 ছবি থেকে জায়গা": "🔍 Place from Photo",
    "আমার ভ্রমণ গ্রেড": "My Travel Grade",
    "🏆 আমার ভ্রমণ গ্রেড": "🏆 My Travel Grade",
    "🏆 আমার ভ্রমণ গ্রেড →": "🏆 My Travel Grade →",
    "কয়টা জায়গা ঘুরেছেন, গ্রেড কত?": "How many places have you visited?",
    "বাংলাদেশের কয়টা জায়গা ঘুরেছেন?": "How many places in Bangladesh have you visited?",
    "⭐ মোট ১০০ পয়েন্ট": "⭐ 100 points in total",
    "🏆 A+ থেকে D গ্রেড": "🏆 Grades from A+ to D",
    "⬇️ কার্ড ডাউনলোড": "⬇️ Download the card",
    "ঘোরা জায়গায় টিক দিন": "Tick the places you have visited",
    "পয়েন্ট ও গ্রেড দেখুন": "See your points & grade",
    "কার্ড শেয়ার করুন": "Share your card",
    "🏆 নিজের গ্রেড জানুন →": "🏆 Find your grade →",
    "👑 সাপ্তাহিক লিডারবোর্ড": "👑 Weekly Leaderboard",
    "📸 ছবি কুইজ": "📸 Photo Quiz",
    "📔 ভ্রমণ ডায়েরি": "📔 Travel Diary",
    "নমুনা কার্ড": "Sample card",
    "নিজের গ্রেড জানতে আসুন": "Come and find your grade",
    "⭐ ১০০ পয়েন্ট": "⭐ 100 points",
    "ছবি বেছে নিন": "Choose a photo", "লেখা ও স্টাইল সাজান": "Add text & style",
    "ডাউনলোড ও শেয়ার": "Download & share",
    "🎨 ৬ থিম · ৯ ফন্ট": "🎨 6 themes · 9 fonts",
    "📤 ফেসবুকে শেয়ার": "📤 Share on Facebook",
    "সাজেক ভ্যালি": "Sajek Valley", "রাঙামাটি, বাংলাদেশ": "Rangamati, Bangladesh",
    "মেঘের দেশে একটা দিন, সারাজীবনের স্মৃতি": "A day in the land of clouds, a memory for life",
    "🖼️ ফ্রি টুল · ছবি ফোনেই থাকবে": "🖼️ Free tool · your photo stays on your phone",
    "সিনেমার পোস্টারের": "a movie poster",
    "মতো কার্ড": "style card",
    "🖼️ এখনই কার্ড বানান ↓": "🖼️ Make your card now ↓",
    "🔒 ছবি সার্ভারে যায় না": "🔒 Your photo is never uploaded",
    "🎨 থিম · ফন্ট · রঙ": "🎨 Themes · fonts · colours",
    "📸 নিজের ছবি": "📸 Your own photo", "🎨 ৬ থিম": "🎨 6 themes",
    "🧩 ৩ লেআউট": "🧩 3 layouts", "🔤 ৯ ফন্ট স্টাইল": "🔤 9 font styles",
    "📐 ৩ মাপ": "📐 3 sizes", "⬇️ HD PNG ডাউনলোড": "⬇️ HD PNG download",
    "ভ্রমণের ছবি বসিয়ে জায়গার নাম, মাঝখানে বড় করে লোকেশন, তারিখ আর উক্তি সাজান। থিম, লেআউট, ফন্ট, লেখা ও ছায়ার রঙ — সব নিজের মতো বদলে HD PNG ডাউনলোড করে ফেসবুকে শেয়ার করুন।": "Add your travel photo, place name, a big location in the middle, date and a quote. Change the theme, layout, font, text and shadow colours — then download an HD PNG and share it on Facebook.",
    "নিজের ছবি,": "Your own photo,",
    "আমাদেরকে পাঠান": "Send to Us", "📩 আমাদেরকে পাঠান": "📩 Send to Us",
    "আপনার এলাকার তথ্য ও ছবি পাঠান": "Send info & photos of your area",
    "আপনার এলাকার তথ্য ও ছবি": "Info & photos of your area",
    "আপনার এলাকার তথ্য পাঠান →": "Send info about your area →",
    # যোগাযোগ ফর্ম (info@)
    "আমাদের ইমেইল": "Our email",
    "প্রশ্ন, পরামর্শ, তথ্য সংশোধন বা ব্যবসায়িক যোগাযোগ — সরাসরি ইমেইল করুন, অথবা নিচের ফর্মটি পূরণ করুন। ফর্মের বার্তাও এই ইমেইলেই আসবে। উত্তর পেতে কিছুটা সময় লাগতে পারে।": "Questions, suggestions, corrections or business enquiries — email us directly, or fill in the form below. Form messages arrive at this same email. A reply may take a little time.",
    "✉️ বার্তা পাঠান": "✉️ Send a message",
    "আপনার নাম": "Your name", "আপনার ইমেইল": "Your email",
    "উত্তর এই ইমেইলেই পাঠানো হবে।": "The reply will be sent to this email.",
    "বিষয়ের ধরন": "Type of enquiry", "সাধারণ প্রশ্ন": "General question",
    "ভ্রমণ পরামর্শ": "Travel advice", "হোটেলের তথ্য যোগ/সংশোধন": "Add/correct hotel info",
    "ভুল তথ্য জানানো": "Report wrong information", "ব্যবসায়িক যোগাযোগ": "Business enquiry",
    "অন্যান্য": "Other", "বিষয়": "Subject", "বার্তা": "Message",
    "যেমন: মো. রাহিম উদ্দিন": "e.g. Md. Rahim Uddin",
    "এক লাইনে বিষয় লিখুন": "Subject in one line",
    "আপনার প্রশ্ন বা বার্তা বিস্তারিত লিখুন…": "Write your question or message in detail…",
    "বার্তাটি ইমেইল হয়ে": "Your message will be emailed to",
    "-এ যাবে। আপনার নাম ও ইমেইল শুধু উত্তরের জন্য ব্যবহার হবে, ওয়েবসাইটে প্রকাশ করা হবে না।": ". Your name and email are used only for the reply and are never published on the website.",
    "ভ্রমণ আর গল্পের সাথে যোগাযোগের সবচেয়ে সহজ উপায় ইমেইল ও আমাদের সামাজিক মাধ্যমগুলো। প্রশ্ন, পরামর্শ, নিজের ভ্রমণের অভিজ্ঞতা কিংবা হোটেলের তথ্য যোগ করার অনুরোধ — যেকোনো বিষয়ে জানাতে পারেন।": "The easiest way to reach Vromon Ar Golpo is email or our social media. Questions, suggestions, your own travel experiences, or requests to add hotel information — write to us about anything.",
    "ফেসবুক অফিসিয়াল পেজ": "Official Facebook Page",
    "যোগাযোগ ফর্ম ও ইমেইল": "Contact form & email",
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
    "ফেসবুক অফিসিয়াল পেজ —": "Facebook Official Page —", "আমাদের ফেসবুক অফিসিয়াল পেজ —": "Our Facebook Official Page —",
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
    "কোথা থেকে": "From", "কোথায়": "Where",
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
    # সম্বন্ধ/অধিকরণ রূপ: ঢাকার/ঢাকায়, মুন্সীগঞ্জের/মুন্সীগঞ্জে — নাহলে
    # শব্দের মাঝখানে English বসে "Districtsর"-জাতীয় ভাঙা শব্দ হতো
    for _suf in ("ের", "র", "য়", "তে", "ে"):
        PHRASES.setdefault(f"{_bn}{_suf}", _en)

# অডিট ২০২৬-১২-২৪: মেনু/বাটন/টুলের label ও সাধারণ UI শব্দের অভিধান।
# শুধু পুরো শব্দ মিললেই অনুবাদ হয় (নিচে boundary দেখুন), তাই শব্দের
# মাঝখানে English বসে Mayনু / Trip planার / Hotelsগুলো আর হবে না;
# অভিধানে নেই এমন বাংলা লেখা বাংলা-ই থাকে (Google Translate দেখাবে)।
EXTRA_PHRASES = {
    # মেনু / aria-label / header-footer
    "মেনু": "Menu", "মেনু খুলুন": "Open menu", "প্রধান মেনু": "Main menu",
    "আরও মেনু": "More menu", "মোবাইল মেনু": "Mobile menu",
    "অন্যান্য লিংক": "Other links", "লিংক": "Link",
    "ফেসবুক গ্রুপ": "Facebook Group", "ফেসবুক": "Facebook",
    "টিকটক": "TikTok", "ইউটিউব": "YouTube", "ইউটিউব চ্যানেল": "YouTube channel",
    "নোটিফিকেশন": "Notifications", "ভাষা": "Language", "বাংলা": "Bangla",
    "গুগল প্লে স্টোর": "Google Play Store", "RSS ফিড": "RSS feed",
    "🔍 জায়গা, হোটেল, ট্রেন, বাস — বাংলা/English/Banglish":
        "🔍 Place, hotel, train, bus — English/Bangla/Banglish",
    "জায়গা": "Place", "ট্রেন": "Train", "বাস": "Bus", "লঞ্চ": "Launch",
    "বাসের রুট": "Bus route", "রুট": "Route", "থেকে": "from",
    "ও": "and", "এবং": "and", "আরও": "More", "সব": "All",
    "সব জেলা": "All districts", "সব বিভাগ": "All divisions",
    "৬৪ জেলা": "64 districts", "৬৪টি জেলা": "64 districts",
    "কোথায় যাবেন": "Where will you go", "কোথা থেকে যাবেন": "Where will you start from",
    "বাংলাদেশ কতটা চেনেন?": "How well do you know Bangladesh?",
    # ক্যাটাগরি
    "বাসের তথ্য": "Bus Information", "লঞ্চের তথ্য": "Launch Information",
    "ঘোষণা": "Announcement", "বিখ্যাত": "Famous", "সেরা": "Best",
    "প্রধান": "Main", "বিশেষ": "Special", "সাধারণ": "General",
    "নতুন": "New", "পরের": "Next", "আগের": "Previous",
    # বিভক্তি-সহ সাধারণ শব্দ
    "জেলার": "district", "জেলায়": "district", "জেলাতে": "district",
    "জেলাগুলো": "districts", "জেলাগুলোর": "districts",
    "হোটেলের": "hotel", "হোটেলে": "hotel",
    "হোটেলগুলো": "hotels", "হোটেলগুলোর": "hotels",
    "পোস্টের": "post", "পোস্টগুলো": "posts", "গাইডের": "guide",
    "গাইডগুলো": "guides", "টুলের": "tool", "টুলগুলো": "tools", "টুলস": "tools",
    "মেনুর": "menu", "প্ল্যানার": "Planner", "প্ল্যান": "plan",
    "কার্ডের": "card", "কার্ডে": "card", "ছবির": "photo", "ছবিতে": "photo",
    "ছবিগুলো": "photos", "নামের": "name", "জায়গার": "place",
    "জায়গাগুলো": "places", "জায়গায়": "place", "এলাকার": "area",
    "এলাকায়": "area", "খাবারের": "food", "খাবারগুলো": "foods",
    "বিভাগের": "division", "বিভাগগুলো": "divisions", "মাসের": "month",
    "বছরের": "year", "দিনের": "day", "সময়ের": "time", "খরচের": "cost",
    "ভাড়ার": "fare", "রুটের": "route", "স্টেশনের": "station",
    "নম্বরের": "number", "তথ্যের": "information", "গল্পের": "story",
    "ভ্রমণের": "travel", "ভ্রমণে": "travel", "বাংলাদেশের": "Bangladesh",
    "বাংলাদেশে": "Bangladesh", "কক্সবাজারের": "Cox's Bazar",
    "সাজেকের": "Sajek", "শ্রীমঙ্গলের": "Sreemangal",
    "সুন্দরবনের": "Sundarbans", "কুয়াকাটার": "Kuakata", "লালবাগের": "Lalbagh",
    # টুল পেজের chrome / বাটন / label
    "▶ এখনই ব্যবহার করুন": "▶ Use it now", "▶ টুলটি ব্যবহার করুন": "▶ Use this tool",
    "✨ সব স্মার্ট টুলস": "✨ All Smart Tools",
    "✨ ৫৩টি স্মার্ট টুলের একটি": "✨ One of 53 smart tools",
    "🆓 সম্পূর্ণ ফ্রি": "🆓 Completely free",
    "এই গ্রুপের সব টুল →": "All tools in this group →", "আরও টুল": "more tools",
    "আগের ও পরের টুল": "Previous and next tool",
    "লগইন থাকলে অ্যাকাউন্টের নাম আসবে": "Your account name appears when logged in",
    "📋 ক্যাপশন কপি": "📋 Copy caption", "ক্যাপশন": "Caption", "কপি": "Copy",
    "ডাউনলোড": "Download", "শেয়ার": "Share", "আপলোড": "Upload",
    "ছবি আপলোড করুন": "Upload a photo",
    "নিজের ছবি আপলোড করুন": "Upload your own photo",
    "বন্ধ করুন": "Close", "বেছে নিন": "Choose", "পছন্দ করুন": "Choose",
    "জেলা বেছে নিন": "Choose a district", "জায়গা বেছে নিন": "Choose a place",
    "জায়গা বাছুন": "Choose a place", "জেলা পছন্দ করুন…": "Choose a district…",
    "বিভাগ পছন্দ করুন": "Choose a division",
    "তারিখ": "Date", "মাস": "Month", "বছর": "Year", "দিন": "Day",
    "নাম": "Name", "কার্ডে নাম": "Name on the card",
    "জায়গার নাম": "Place name", "শিরোনাম": "Title", "যেমন": "e.g.",
    "খালি রাখলে বেছে নেওয়া জায়গা": "Leave blank to use the chosen place",
    "খালি রাখলে বেছে নেওয়া জেলা": "Leave blank to use the chosen district",
    "খালি রাখলে গাইডের আনুমানিক খরচ": "Leave blank for the guide's approximate cost",
    "কতদিনের ভ্রমণ?": "How many days is the trip?", "কয় দিন": "How many days",
    "মোট বাজেট (টাকা)": "Total budget (taka)", "বাজেট": "Budget",
    "টাকা": "taka", "নিজের বাজেট (ঐচ্ছিক, ৳)": "Your own budget (optional, ৳)",
    "ঐচ্ছিক": "optional", "ট্রিপের নাম": "Trip name", "ট্রিপ": "Trip",
    "যেকোনো": "Any", "যেকোনো জায়গা": "Any place",
    "যেকোনো স্টেশন": "Any station", "স্টেশন": "Station",
    "🎲 এলোমেলো": "🎲 Random", "এলোমেলো": "Random",
    "নামের ক্রমে": "By name", "নতুন আগে": "Newest first",
    "তথ্যের সূত্র ও যাচাই": "Sources & verification", "রিসেট করুন": "Reset",
    "পেজটি পাওয়া যায়নি (404)": "Page not found (404)",
    "এই ওয়েবসাইটে যা পাবেন": "What you will find on this website",
    "উক্তি": "Quote", "কয়েক ঘণ্টা": "A few hours", "অর্ধেক দিন": "Half a day",
    "একদিন": "One day", "পাহাড়": "Hill", "সমুদ্র": "Sea",
    "🌊 সমুদ্র": "🌊 Sea", "⛰️ পাহাড়": "⛰️ Hill",
    "সূর্যাস্ত": "Sunset", "🌅 সূর্যাস্ত": "🌅 Sunset", "সূর্যোদয়": "Sunrise",
    "নিজের জেলা": "Your district", "🔔 অ্যালার্ট চালু করুন": "🔔 Turn on alerts",
    "অ্যালার্ট": "Alert", "চালু করুন": "Turn on",
    "🔗 বন্ধুদের ভোটের লিংক পাঠান": "🔗 Send friends the voting link",
    "বন্ধুদের": "Friends", "পাঠান": "Send",
    "⚔️ চ্যালেঞ্জ লিংক পাঠান": "⚔️ Send the challenge link",
    "চ্যালেঞ্জ": "Challenge", "রুম কোড": "Room code", "কোড": "Code",
    "গল্পের শিরোনাম": "Story title",
    "⬇️ ছবি ডাউনলোড / শেয়ার": "⬇️ Download / share the photo",
    "⬇️ কার্ড ডাউনলোড / শেয়ার": "⬇️ Download / share the card",
    "⭐ +১০ পয়েন্ট নিন": "⭐ Get +10 points",
    "দেখুন": "See", "বিস্তারিত": "Details", "বিস্তারিত দেখুন": "See details",
    "📖 বিস্তারিত পোস্ট পড়ুন →": "📖 Read the full post →",
    "পোস্ট পড়ুন": "Read the post",
    # ট্রেন/বাস পেজের label
    "বিরতি": "Stop", "মিনিট": "minutes", "ঘণ্টা": "hours", "সময়": "Time",
    "যাচাই করুন": "Verify", "সময় যাচাই করুন": "Verify the time",
    "বিরতি কত মিনিট — যাচাই করুন": "How long is the stop — please verify",
    "কাউন্টার": "Counter", "বোর্ডিং": "Boarding",
    "কাউন্টার/বোর্ডিং এলাকা:": "Counter/boarding area:",
    "নন-এসি ভাড়া (আনুমানিক)": "Non-AC fare (approx.)",
    "এসি ভাড়া (আনুমানিক)": "AC fare (approx.)", "এসি": "AC", "নন-এসি": "Non-AC",
    "ভাড়া": "Fare", "কোন বাস নেবেন:": "Which bus to take:",
    "ভাড়া কাউন্টারে যাচাই করে নিন": "Verify the fare at the counter",
    "📞 কাউন্টার ও হেল্পলাইন নম্বর দেখুন": "📞 See counter & helpline numbers",
    "হেল্পলাইন": "Helpline", "নম্বর": "Number",
    "নম্বর বদলাতে পারে — কল করে সময় ও আসন যাচাই করে নিন।":
        "Numbers can change — call to verify the time and seat.",
    "পথে পড়ে:": "Stops on the way:", "ছাড়ার সময়": "Departure time",
    "অপারেটর": "Operator",
    "তারিখভেদে বদলায় — কাউন্টার বা অনলাইনে যাচাই করুন।":
        "Varies by operator and date — verify at the counter or online.",
    "যাওয়া": "Outbound", "ফেরা": "Return",
    "🚉 কোন কোন স্টেশনে দাঁড়ায়": "🚉 Stations it stops at",
    "(প্রধান স্টপেজ)": "(main stops)", "স্টপেজ": "stops",
    "🚉 রুট লাইন দেখুন": "🚉 See the route line",
    "যাওয়া পথে — সব স্টপেজ ও সময় (আনুমানিক)": "Outbound — all stops & times (approx.)",
    "শুরুর স্টেশন": "Starting station", "শেষ স্টেশন": "Last station",
    "🎫 শ্রেণি ও ভাড়া": "🎫 Class & fares", "শ্রেণি": "Class",
    "কোন স্টেশন থেকে ছাড়ে:": "Departs from:",
    "আনুমানিক ছাড়ার সময়:": "Approx. departure time:",
    "শোভন চেয়ার": "Shovon Chair", "স্নিগ্ধা": "Snigdha", "এসি সিট": "AC Seat",
    "একমুখী": "one-way", "আনুমানিক ভাড়া (একমুখী)": "Approximate fare (one-way)",
    "প্রতিদিন চলে": "Runs daily", "✅ প্রতিদিন চলে": "✅ Runs daily",
    "🗓️ সারা বছর": "🗓️ All year", "দাম": "Price",
    "💰 দাম জায়গাভেদে বদলায় — কেনার আগে যাচাই করে নিন":
        "💰 Prices vary by place — verify before buying",
    "দাম যাচাই করুন": "Verify the price", "এলাকা:": "Area:",
    "কেন্দ্রীয় হেল্পলাইন": "Central helpline", "হটলাইন": "Hotline",
    "হেড অফিস": "Head office", "রোড": "Road",
    "⏱️ সময় কাউন্টারে যাচাই করে নিন": "⏱️ Verify the time at the counter",
    # পোস্টের সাধারণ শিরোনাম
    "কী কী দেখবেন": "What to see", "বুকিং টিপস ও সতর্কতা": "Booking tips & warnings",
    "যাওয়ার উপায়": "How to get there", "খরচ": "Cost", "থাকা": "Stay",
    "খাওয়া": "Food", "দেখার জায়গা": "Places to see",
    "ঘুরে দেখার জায়গা": "Places to visit", "সতর্কতা": "Warning",
    "টিপস": "Tips", "বুকিং": "Booking",
    # পরিচিত জায়গা (header/route label-এ আসে)
    "মাওয়া": "Mawa", "কমলাপুর": "Kamalapur", "ঢাকা কমলাপুর": "Dhaka Kamalapur",
    "গুলিস্তান": "Gulistan", "সায়েদাবাদ": "Sayedabad", "গাবতলী": "Gabtoli",
    "মহাখালী": "Mohakhali", "আরামবাগ": "Arambagh", "কল্যাণপুর": "Kalyanpur",
    "উত্তরা": "Uttara", "মিরপুর": "Mirpur", "ধানমন্ডি": "Dhanmondi",
    "মতিঝিল": "Motijheel", "যাত্রাবাড়ী": "Jatrabari", "টঙ্গী": "Tongi",
    "জয়দেবপুর": "Joydebpur", "সেন্টমার্টিন": "Saint Martin",
    "রাঙামাটি": "Rangamati",
    # aria-label / placeholder-এর সাধারণ বাক্য
    "ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি": "Travel, write the story, keep the memory",
    "বা": "or", "গন্তব্য": "Destination", "শব্দ": "word",
    "সর্বশেষ": "Latest", "টি": "", "মাঝে": "via",
    "ভ্রমণ পোস্টার কার্ড বানান": "Make a travel poster card",
    "🤖 প্ল্যান বানান": "🤖 Make a plan", "প্ল্যান কপি করুন": "Copy the plan",
    "📋 প্ল্যান কপি করুন": "📋 Copy the plan", "কপি করুন": "Copy",
    "জানুন": "Find out", "খুলুন": "Open", "নমুনা প্রশ্ন": "Sample question",
    "নমুনা": "Sample", "প্রশ্ন": "Question",
    "ফেসবুকে শেয়ার করুন": "Share on Facebook", "ফেসবুকে শেয়ার": "Share on Facebook",
    "হোয়াটসঅ্যাপে শেয়ার করুন": "Share on WhatsApp",
    "হোয়াটসঅ্যাপে শেয়ার": "Share on WhatsApp", "লিংক কপি করুন": "Copy link",
    "স্টেশন উল্টে দিন": "Swap stations", "উল্টে দিন": "Swap",
    "স্টার": "star", "রেটিং": "rating", "রেটিং দিন": "rating",
    "এই এলাকায় আরও দেখুন": "See more in this area",
    "যাত্রা শুরুর জেলা": "Starting district", "গন্তব্য জেলা": "Destination district",
    "ভ্রমণের ধরন": "Trip type", "ধরন": "type",
    "কোথায় যেতে চান?": "Where do you want to go?",
    "ঢাকা থেকে বান্দরবান — সতর্কতা: কিছু এলাকায় ভ্রমণে নিষেধাজ্ঞা আছে, যাওয়ার আগে জেলা প্রশাসনের নোটিশ দেখুন":
        "Dhaka to Bandarban — Warning: travel is restricted in some areas, check the district administration notice before travelling",
}
PHRASES.update(EXTRA_PHRASES)

# পুরো-শব্দ মিল: অভিধানের লেখার আগে/পরে বাংলা অক্ষর থাকলে অনুবাদ নয়
# (মেনু-তে "মে" -> May হবে না, হোটেলগুলো-তে "হোটেল" -> Hotels হবে না)।
# লম্বা phrase আগে, যাতে "জেলা গাইড" জেতে "জেলা"-র আগে।
_BN_CHAR = r"[\u0980-\u09FF\u200c\u200d]"
_PHRASE_RE = re.compile(
    r"(?<!" + _BN_CHAR + r")(" +
    "|".join(re.escape(k) for k in sorted(PHRASES, key=len, reverse=True)) +
    r")(?!" + _BN_CHAR + r")")

import functools

@functools.lru_cache(maxsize=16384)
def translate_text(s):
    if not re.search(r"[\u0980-\u09FF]", s):
        return s
    s = _PHRASE_RE.sub(lambda m: PHRASES[m.group(1)], s)
    s = s.translate(BN_DIGITS)
    # "৫টি" -> "5" (অঙ্কের গায়ে লেগে থাকা টি/টা)
    return re.sub(r"(?<=\d)(?:টি|টা)(?![\u0980-\u09FF])", "", s)


# অডিট ২০২৬-১২-২১: English পেজের title/description পরিষ্কার English হবে
# (আগে বাংলা-English মিশে ভাঙা বাক্য হতো)। পোস্টের ক্ষেত্রে slug থেকে
# অর্থবহ English শিরোনাম; মূল বাংলা H1/লেখা আগের মতোই Google Translate-এ।
_STATIC_EN_TITLES = {
    "index.html": "Vromon Ar Golpo — Travel Guides to All 64 Districts of Bangladesh",
    "404.html": "Page Not Found (404) | Vromon Ar Golpo",
    "about.html": "About Us | Vromon Ar Golpo",
    "calculator.html": "Travel Budget Calculator | Vromon Ar Golpo",
    "contact.html": "Contact | Vromon Ar Golpo",
    "credits.html": "Open Source & Credits | Vromon Ar Golpo",
    "emergency.html": "Emergency Numbers in Bangladesh — 999, Fire 102 | Vromon Ar Golpo",
    "explore.html": "Explore — All Travel Guides Together | Vromon Ar Golpo",
    "famous.html": "Famous Places to Visit in Bangladesh | Vromon Ar Golpo",
    "food-map.html": "Food Map — Famous Food of 64 Districts | Vromon Ar Golpo",
    "food.html": "Famous Food of Bangladesh by District | Vromon Ar Golpo",
    "gallery.html": "Photo Gallery | Vromon Ar Golpo",
    "hotels.html": "Hotels & Resorts in 64 Districts — Phone & Rates | Vromon Ar Golpo",
    "launch.html": "Launch Routes from Dhaka — Fares & Times | Vromon Ar Golpo",
    "map.html": "Map of Bangladesh — Districts & Places | Vromon Ar Golpo",
    "photocard.html": "Travel Poster Card Maker — Your Photo, HD PNG | Vromon Ar Golpo",
    "planner.html": "Trip Planner | Vromon Ar Golpo",
    "popular.html": "Popular Travel Guides | Vromon Ar Golpo",
    "privacy-policy.html": "Privacy Policy | Vromon Ar Golpo",
    "profile.html": "My Profile — Sign In | Vromon Ar Golpo",
    "public-holidays.html": "Public Holidays in Bangladesh 2026–2027 | Vromon Ar Golpo",
    "quiz.html": "Travel Quiz — How Well Do You Know Bangladesh? | Vromon Ar Golpo",
    "route.html": "Route Planner — Bus Routes & Map | Vromon Ar Golpo",
    "search.html": "Search — Places, Hotels, Trains & Buses | Vromon Ar Golpo",
    "smart-tools.html": "Smart Travel Tools — 53 Free Tools | Vromon Ar Golpo",
    "submit.html": "Send Info About Your Area | Vromon Ar Golpo",
    "terms.html": "Terms of Use | Vromon Ar Golpo",
    "train.html": "Train Information — Timetables, Fares & Tickets | Vromon Ar Golpo",
    "bus.html": "Find a Bus — Routes, Fares & Counters | Vromon Ar Golpo",
    "travel-grade.html": "My Travel Grade — Points for Every Place in Bangladesh | Vromon Ar Golpo",
    "where-today.html": "Where Shall I Go Today? Places by Budget & Time | Vromon Ar Golpo",
    "world.html": "World Travel from Bangladesh — Visa & Budget Guides | Vromon Ar Golpo",
    "districts/index.html": "Travel Guides to All 64 Districts of Bangladesh | Vromon Ar Golpo",
    "divisions/index.html": "Travel Guides by Division in Bangladesh | Vromon Ar Golpo",
    "posts/index.html": "All Travel Posts & Guides | Vromon Ar Golpo",
}
_SLUG_WORDS = {"coxs": "Cox's", "st": "St.", "bd": "Bangladesh", "gi": "GI",
               "saint": "Saint", "martin": "Martin", "ai": "AI", "ar": "AR",
               "qr": "QR", "pdf": "PDF", "hd": "HD"}

_SLUG_SMALL = {"and", "of", "the", "in", "on", "at", "to"}

def _slug_title(slug):
    words = [w for w in slug.split("-") if w]
    return " ".join(
        _SLUG_WORDS.get(w, w if (i and w in _SLUG_SMALL) else w.capitalize())
        for i, w in enumerate(words))

def english_title(bn_rel):
    if bn_rel in _STATIC_EN_TITLES:
        return _STATIC_EN_TITLES[bn_rel]
    if bn_rel.startswith("districts/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("districts/"):-5])
        return f"{name} District Travel Guide — Places, Hotels & Transport"
    if bn_rel.startswith("divisions/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("divisions/"):-5])
        return f"{name} Division Travel Guide — Districts & Places"
    if bn_rel.startswith("smart-tools/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("smart-tools/"):-5])
        return f"{name} — Smart Travel Tools | Vromon Ar Golpo"
    if bn_rel.startswith("posts/") and bn_rel.endswith(".html"):
        slug = bn_rel[len("posts/"):-5]
        if slug.endswith("-travel-guide"):
            return f"{_slug_title(slug[:-13])} Travel Guide — Places, Hotels & Costs"
        if slug.endswith("-hotels"):
            return f"{_slug_title(slug[:-7])} Hotels & Resorts — Phone Numbers & Rates"
        if slug.endswith("-parks"):
            return f"{_slug_title(slug[:-6])} Parks & Recreation — Where to Go & Costs"
        title = f"{_slug_title(slug)} — How to Get There, Costs & What to See"
        return title if len(title) <= 72 else f"{_slug_title(slug)} — Travel Guide & Costs"
    # তালিকার বাইরের যেকোনো পেজেও title/meta পরিষ্কার English হবে,
    # বাংলা-English মেশানো ভাঙা বাক্য নয়
    if bn_rel.endswith(".html"):
        name = _slug_title(bn_rel.rsplit("/", 1)[-1][:-5])
        return f"{name} | Vromon Ar Golpo" if name else "Vromon Ar Golpo"
    return None

# অডিট ২০২৬-১২-২২: প্রতিটি English পোস্টের meta/OG/Twitter description
# আলাদা ও অর্থবহ হবে — জায়গা/জেলা/ক্যাটাগরির নামসহ (slug + বাংলা পোস্টের
# frontmatter থেকে; বানানো দাম/ফোন/তথ্য নয়)। বাংলা পেজ অপরিবর্তিত।
_DESC_NAME_OVERRIDE = {
    "dhaka-theke-ekdiner-vromon": "One-Day Trips Near Dhaka",
}
_CATEGORY_DESC = {
    "category-district-guide": "District travel guides for all 64 districts of Bangladesh — places to see, hotels, transport and approximate costs, from Vromon Ar Golpo.",
    "category-hotel-resort": "Hotels & resorts in all 64 districts of Bangladesh — phone numbers, addresses and approximate room rates. Call to verify before booking.",
    "category-sightseeing-place": "Places to visit in Bangladesh — sights in every district with how to get there, best time and approximate costs, from Vromon Ar Golpo.",
    "category-travel-tips": "Bangladesh travel tips from Vromon Ar Golpo — planning notes, budgets, seasons and practical advice. Verify the latest information before travelling.",
    "category-world": "World travel guides from Bangladesh — places to see, how to get there and approximate budgets, from Vromon Ar Golpo. Verify rules and fares first.",
    "index": "All travel posts from Vromon Ar Golpo — district guides, places to visit, hotels and travel tips across Bangladesh, with approximate costs.",
}

def _post_frontmatter(slug):
    f = ROOT / "content" / "posts" / f"{slug}.md"
    meta = {}
    if f.exists():
        head = f.read_text(encoding="utf-8", errors="ignore").split("\n---", 1)[0]
        for ln in head.splitlines():
            m = re.match(r'^(\w+):\s*(.*)$', ln.strip())
            if m:
                meta[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return meta

def _fit_desc(desc, short):
    """seo_finalize ১৬০ অক্ষরে ছাঁটে — তার আগেই ছোট রূপ বেছে নেওয়া।"""
    if len(desc) <= 158:
        return desc
    if len(short) <= 158:
        return short
    # খুব লম্বা নাম: মাঝের অংশ বাদ দিয়ে শেষ বাক্য রাখা (… দিয়ে কাটা নয়)
    head, _, tail = short.rpartition(". ")
    return head.rsplit(", with ", 1)[0].rstrip(",") + ". " + tail

def english_desc(bn_rel, title):
    if bn_rel.startswith("smart-tools/") and bn_rel.endswith(".html"):
        name = _slug_title(bn_rel[len("smart-tools/"):-5])
        return _fit_desc(
            f"{name} — a free smart travel tool from Vromon Ar Golpo for "
            "travelling in Bangladesh. Works in your browser; verify "
            "prices, times and notices before you travel.",
            f"{name} — free smart travel tool for Bangladesh trips, "
            "from Vromon Ar Golpo.")
    if bn_rel.startswith("posts/") and bn_rel.endswith(".html"):
        slug = bn_rel[len("posts/"):-5]
        if slug in _CATEGORY_DESC:
            return _CATEGORY_DESC[slug]
        meta = _post_frontmatter(slug)
        category = meta.get("category", "")
        district_en = DISTRICTS.get(re.sub(r"\s*\(.*?\)\s*$", "", meta.get("district", "")).strip(), "")
        name = _DESC_NAME_OVERRIDE.get(slug) or _slug_title(slug)
        if category == "হোটেল ও রিসোর্ট" or slug.endswith("-hotels"):
            place = district_en or _slug_title(slug[:-7])
            count_m = re.search(r"\((\d+)টি\)", (meta.get("title", "")).translate(BN_DIGITS))
            count = f"{count_m.group(1)} places with " if count_m else ""
            return _fit_desc(
                f"{place} hotels & resorts — {count}phone numbers, addresses and "
                f"approximate room rates in {place} district, Bangladesh. "
                "Call to verify before booking.",
                f"{place} hotels & resorts — {count}phone numbers, addresses and "
                "approximate room rates. Call to verify before booking.")
        if slug.endswith("-parks"):
            place = district_en or _slug_title(slug[:-6])
            return _fit_desc(
                f"{place} parks & recreation, Bangladesh — where to go in {place} "
                "district, what to do, how to get there and approximate costs. "
                "Verify before visiting.",
                f"{place} parks & recreation, Bangladesh — where to go, what to do, "
                "how to get there and approximate costs. Verify before visiting.")
        if category == "জেলা গাইড":
            # বিরিশিরি/কুয়াকাটা/সোনারগাঁও-এর মতো জায়গার গাইডে জেলার নাম নয়,
            # জায়গার নাম — না হলে জেলা গাইডের সঙ্গে description হুবহু মিলে যায়
            place = _slug_title(slug[:-13] if slug.endswith("-travel-guide") else slug)
            return _fit_desc(
                f"{place} travel guide, Bangladesh — places to see, how to get "
                f"there, hotels, food and approximate costs in {place} district. "
                "Verify before travelling.",
                f"{place} travel guide, Bangladesh — places to see, how to get "
                "there, hotels and approximate costs. Verify before travelling.")
        if category == "বিশ্বভ্রমণ":
            place = _slug_title(slug[:-13] if slug.endswith("-travel-guide") else slug)
            return _fit_desc(
                f"{place} travel guide from Bangladesh — places to see, how to "
                "get there and approximate budget. Verify current rules and "
                "fares before travelling.",
                f"{place} travel guide from Bangladesh — places to see, how to "
                "get there and approximate budget. Verify before travelling.")
        if category == "ভ্রমণ টিপস":
            return _fit_desc(
                f"{name} — practical Bangladesh travel tips from Vromon Ar Golpo, "
                "with places, planning notes and approximate costs. "
                "Verify before travelling.",
                f"{name} — Bangladesh travel tips from Vromon Ar Golpo, with "
                "planning notes and approximate costs. Verify before travelling.")
        # দর্শনীয় স্থান ও বাকি পোস্ট: জায়গার নাম + জেলা
        if district_en and district_en.lower() not in name.lower():
            return _fit_desc(
                f"{name} in {district_en} district, Bangladesh — what to see, "
                "how to get there, best time and approximate costs. "
                "Verify before travelling.",
                f"{name}, {district_en}, Bangladesh — what to see, how to get "
                "there and approximate costs. Verify before travelling.")
        return _fit_desc(
            f"{name}, Bangladesh — what to see, how to get there, best time "
            "and approximate costs. A Vromon Ar Golpo travel guide; "
            "verify before travelling.",
            f"{name}, Bangladesh — what to see, how to get there and "
            "approximate costs. Verify before travelling.")
    if bn_rel.startswith("districts/") and bn_rel.endswith(".html") and bn_rel != "districts/index.html":
        place = _slug_title(bn_rel[len("districts/"):-5])
        return (f"{place} district travel guide, Bangladesh — places to see, "
                "hotels, transport and approximate costs. From Vromon Ar Golpo; "
                "verify before travelling.")
    if bn_rel.startswith("divisions/") and bn_rel.endswith(".html") and bn_rel != "divisions/index.html":
        place = _slug_title(bn_rel[len("divisions/"):-5])
        return (f"{place} Division travel guide, Bangladesh — district guides, "
                "places to see, hotels and transport. From Vromon Ar Golpo; "
                "verify before travelling.")
    if bn_rel == "contact.html":
        return ("Contact Vromon Ar Golpo — email info@vromonargolpo.com, "
                "Facebook group, YouTube channel and TikTok.")
    if bn_rel == "index.html":
        return ("Travel guides to all 64 districts of Bangladesh — places to "
                "see, hotels, train & bus information and approximate costs, "
                "all in one place at Vromon Ar Golpo.")
    return (f"{title.split(' | ')[0]} — travel guides to all 64 districts of "
            "Bangladesh: places, hotels, transport and costs in one place.")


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


_CATEGORY_EN = {
    "জেলা গাইড": "District guide", "হোটেল ও রিসোর্ট": "Hotels & resorts",
    "দর্শনীয় স্থান": "Place to visit", "ভ্রমণ টিপস": "Travel tips",
    "বিশ্বভ্রমণ": "World travel",
}
_MONTHS_EN = ["January", "February", "March", "April", "May", "June",
              "July", "August", "September", "October", "November", "December"]


def english_summary_block(bn_rel, prefix):
    """English পোস্ট পেজের শুরুতে পরিষ্কার English সারসংক্ষেপ।

    মূল গাইড বাংলা-ই থাকে (নিচে, Google Translate-এ English দেখায়) —
    সেটা লুকানো হয় না, স্পষ্ট করে বলা হয় এবং বাংলা মূল লেখার বাটন থাকে।
    তথ্য শুধু frontmatter/slug থেকে, বানানো দাম/ফোন/তথ্য নয়।"""
    if not (bn_rel.startswith("posts/") and bn_rel.endswith(".html")):
        return ""
    slug = bn_rel[len("posts/"):-5]
    if slug == "index" or slug.startswith("category-"):
        return ""
    meta = _post_frontmatter(slug)
    category = meta.get("category", "")
    district_bn = re.sub(r"\s*\(.*?\)\s*$", "", meta.get("district", "")).strip()
    district_en = DISTRICTS.get(district_bn, "")
    place = _DESC_NAME_OVERRIDE.get(slug) or _slug_title(
        slug[:-13] if slug.endswith("-travel-guide") else
        slug[:-7] if slug.endswith("-hotels") else
        slug[:-6] if slug.endswith("-parks") else slug)
    if category == "হোটেল ও রিসোর্ট" or slug.endswith("-hotels"):
        count_m = re.search(r"\((\d+)টি\)", (meta.get("title", "")).translate(BN_DIGITS))
        count = f"{count_m.group(1)} places with " if count_m else ""
        summary = (f"Hotels and resorts in {district_en or place} district, "
                   f"Bangladesh — {count}phone numbers, addresses and "
                   "approximate room rates. Call the hotel to verify the "
                   "rate and availability before you book.")
    elif slug.endswith("-parks"):
        summary = (f"Parks and recreation spots in {district_en or place} "
                   "district, Bangladesh — where to go, what to do there, "
                   "how to get there and approximate costs.")
    elif category == "জেলা গাইড":
        where = f"{district_en or place} district"
        summary = (f"This is the {place} travel guide for {where} in "
                   "Bangladesh — the main places to visit, how to get "
                   "there, where to stay, what to eat and an approximate "
                   "budget, all in one place.")
    elif category == "বিশ্বভ্রমণ":
        summary = (f"A {place} travel guide from Bangladesh — places to "
                   "see, how to get there and an approximate budget. "
                   "Check the current visa rules and fares before you travel.")
    elif category == "ভ্রমণ টিপস":
        summary = (f"{place} — practical Bangladesh travel tips from "
                   "Vromon Ar Golpo, with planning notes and approximate costs.")
    elif district_en:
        summary = (f"{place} is a place to visit in {district_en} district, "
                   "Bangladesh. This guide covers what to see there, how "
                   "to get there, the best time to visit and approximate costs.")
    else:
        summary = (f"{place}, Bangladesh — what to see, how to get there, "
                   "the best time to visit and approximate costs.")
    facts = []
    if district_en:
        facts.append(("District", f"{district_en}, Bangladesh"))
    if category in _CATEGORY_EN:
        facts.append(("Category", _CATEGORY_EN[category]))
    date_m = re.match(r"(\d{4})-(\d{2})-(\d{2})", meta.get("date", ""))
    if date_m:
        facts.append(("Published", f"{int(date_m.group(3))} "
                      f"{_MONTHS_EN[int(date_m.group(2)) - 1]} {date_m.group(1)}"))
    facts.append(("Author", "Md Ahosan Habib Emon"))
    facts_html = "".join(
        f'<li><strong>{k}:</strong> {v}</li>' for k, v in facts)
    bangla_url = f"{prefix}posts/{slug}"
    return (
        '<section class="en-summary" lang="en" '
        'style="border:1px solid #c9d8ee;background:#f2f7ff;border-radius:14px;'
        'padding:18px 20px;margin:22px auto;max-width:860px">'
        '<h2 style="margin:0 0 8px">English summary</h2>'
        f'<p style="margin:0 0 10px">{summary} Prices, routes and opening '
        'times can change, so please verify the latest information before '
        'you travel.</p>'
        f'<ul style="margin:0 0 12px;padding-left:20px">{facts_html}</ul>'
        '<p style="margin:0 0 12px">The full guide below is written in '
        'Bangla. Your browser can translate it automatically, or you can '
        'read the original:</p>'
        f'<p style="margin:0"><a href="{bangla_url}" '
        'style="display:inline-block;background:#0d47a1;color:#fff;'
        'padding:10px 18px;border-radius:999px;text-decoration:none;'
        'font-weight:700">Read full guide in Bangla →</a></p>'
        '</section>\n')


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
    # inline script/style-এর ভেতরের relative asset path (images/, js/, css/)
    # English পেজের গভীরতা অনুযায়ী ঠিক করা — নাহলে ছবি ভাঙে (অডিট ঠিক)
    def _inline_asset(m):
        return m.group(1) + prefix + m.group(2)
    txt = re.sub(r"(['\"\(])((?:images|js|css)/[A-Za-z0-9_./-]+)",
                 _inline_asset, txt)
    # পরিষ্কার English title/og/twitter/description
    _en_title = english_title(bn_rel)
    if _en_title:
        import html as _html
        _t = _html.escape(_en_title, quote=True)
        txt = re.sub(r"<title>.*?</title>", f"<title>{_t}</title>", txt, count=1, flags=re.S)
        for _pat in (r'(<meta property="og:title" content=")[^"]*(")',
                     r'(<meta name="twitter:title" content=")[^"]*(")'):
            txt = re.sub(_pat, r"\g<1>" + _t + r"\g<2>", txt, count=1)
        _d = _html.escape(english_desc(bn_rel, _en_title), quote=True)
        for _pat in (r'(<meta name="description" content=")[^"]*(")',
                     r'(<meta property="og:description" content=")[^"]*(")',
                     r'(<meta name="twitter:description" content=")[^"]*(")'):
            txt = re.sub(_pat, r"\g<1>" + _d + r"\g<2>", txt, count=1)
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
    # অডিট ২০২৬-১২-২৪: H1 / hero বিবরণ / JSON-LD / og:image:alt
    # পরিষ্কার English হবে — বাংলা রয়ে গেলে template শিরোনাম বসবে
    # (আগে H1 হতো "Munshiganj Districtsর Places to Visit: ইদ্রাকপুর…")
    if _en_title:
        import html as _html
        _h1_en = _html.escape(_en_title.split(" | ")[0], quote=False)
        _desc_en = _html.escape(english_desc(bn_rel, _en_title), quote=True)

        def _clean_h1(m):
            inner = re.sub(r"<[^>]+>", "", m.group(2))
            if re.search(r"[\u0980-\u09FF]", inner):
                return m.group(1) + _h1_en + m.group(3)
            return m.group(0)
        txt = re.sub(r"(<h1[^>]*>)(.*?)(</h1>)", _clean_h1, txt, count=1, flags=re.S)

        def _clean_sub(m):
            if re.search(r"[\u0980-\u09FF]", re.sub(r"<[^>]+>", "", m.group(2))):
                return m.group(1) + _desc_en + m.group(3)
            return m.group(0)
        txt = re.sub(r'(<p class="district-hero-sub">)(.*?)(</p>)',
                     _clean_sub, txt, count=1, flags=re.S)
        # JSON-LD headline/description (script-এর ভেতরে বলে ওপরে অনুবাদ হয়নি)
        import json as _json
        txt = re.sub(r'"headline":\s*"(?:[^"\\]|\\.)*"',
                     '"headline": ' + _json.dumps(_en_title.split(" | ")[0],
                                                  ensure_ascii=False),
                     txt, count=1)
        txt = re.sub(r'("description":\s*)"(?:[^"\\]|\\.)*"',
                     lambda m: m.group(1) + _json.dumps(
                         english_desc(bn_rel, _en_title), ensure_ascii=False),
                     txt, count=1)
        for _pat in (r'(<meta property="og:image:alt" content=")[^"]*(")',
                     r'(<meta name="twitter:image:alt" content=")[^"]*(")'):
            txt = re.sub(_pat, r"\g<1>" + _html.escape(
                _en_title.split(" | ")[0], quote=True) + r"\g<2>", txt, count=1)
    # English পোস্টে English summary + "Read full guide in Bangla" বাটন
    _summary = english_summary_block(bn_rel, prefix)
    if _summary:
        if '<article class="guide-article">' in txt:
            txt = txt.replace('<article class="guide-article">',
                              _summary + '<article class="guide-article">', 1)
        elif "</main>" in txt:
            txt = txt.replace("</main>", _summary + "</main>", 1)
    out = ROOT / en_rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(txt, encoding="utf-8")
    return en_rel


def build_english():
    """সব বাংলা পেজের English mirror; পুরোনো আলাদা en পেজ সরিয়ে দেয়।"""
    pages = []
    for pattern in ("*.html", "districts/*.html", "divisions/*.html", "posts/*.html", "smart-tools/*.html"):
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
