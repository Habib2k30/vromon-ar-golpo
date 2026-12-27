// টপ বার — বাঁয়ে আলাদা তারিখ-সময় নেই। মাঝখানে “ভ্রমণ আর গল্প -”
// এর পর পালাক্রমে ক্লিকযোগ্য টুলের সুবিধা (র‍্যান্ডম, চাপ দিলে টুলের
// পেজ খোলে), ভ্রমণ টিপস, বাংলা সাল, ইংরেজি সাল, আরবি
// (হিজরি) সাল ও পরের সরকারি ছুটির তথ্য আসে; বাংলা তথ্যের সঙ্গে চলতি ঋতুও থাকে।
// সব হিসাব Asia/Dhaka অনুযায়ী। ভাষা টগল সবার ডানপাশে।
(function () {
  var TIPS = [
    "ট্রেনের টিকিট অগ্রিম কিনুন, ঈদ-ছুটিতে আসন দ্রুত শেষ হয়ে যায়।",
    "হোটেল বুকিংয়ের আগে ফোন করে রুম ও ভাড়া নিশ্চিত করে নিন।",
    "অচেনা কাউকে অগ্রিম টাকা পাঠানোর আগে ভালো করে যাচাই করুন।",
    "পাহাড়ে যাওয়ার আগে আবহাওয়া ও প্রশাসনের নির্দেশনা দেখে নিন।",
    "সমুদ্রে নামার আগে লাল পতাকা ও লাইফগার্ডের নির্দেশ মানুন।",
    "হাওরে নৌকায় উঠলে লাইফ জ্যাকেট পরতে ভুলবেন না।",
    "ব্যাগে পাওয়ার ব্যাংক, টর্চ ও প্রয়োজনীয় ওষুধ রাখুন।",
    "জাতীয় পরিচয়পত্রের ছবি ফোনে ও কাগজে দুইভাবেই রাখুন।",
    "ভ্রমণের বাজেটে জরুরি খরচের জন্য কিছু টাকা আলাদা রাখুন।",
    "স্থানীয় খাবার খেতে ভিড় বেশি এমন দোকান পছন্দ করুন।",
    "বোতলের পানি খান, অচেনা জায়গায় খোলা পানি এড়িয়ে চলুন।",
    "প্রকৃতিতে প্লাস্টিক ফেলবেন না, ময়লা ব্যাগে করে ফিরিয়ে আনুন।",
    "স্থানীয় মানুষের ছবি তোলার আগে অনুমতি নিন।",
    "ধর্মীয় স্থানে শালীন পোশাক পরুন ও নীরবতা বজায় রাখুন।",
    "বর্ষায় পাহাড়ি ঝর্ণায় পিচ্ছিল পাথরে সাবধানে হাঁটুন।",
    "সকালে বের হলে ভিড় কম পাবেন, ছবিও ভালো উঠবে।",
    "হোটেলের চেক-ইন ও চেক-আউটের সময় আগেই জেনে নিন।",
    "ট্রেন ছাড়ার অন্তত আধা ঘণ্টা আগে স্টেশনে পৌঁছান।",
    "লঞ্চে যাত্রায় কেবিনের টিকিট আগে কাটলে নিশ্চিন্ত থাকবেন।",
    "সিএনজি বা রিকশায় ওঠার আগে ভাড়া ঠিক করে নিন।",
    "অফ-সিজনে গেলে হোটেল ভাড়া কম পাওয়া যায়।",
    "গ্রুপে গেলে খরচ ভাগ হয়ে জনপ্রতি খরচ অনেক কমে।",
    "ব্যাগ হালকা রাখুন, হাঁটার পথে ভারী ব্যাগ কষ্ট দেয়।",
    "আরামদায়ক জুতা পরুন, নতুন জুতা পরে লম্বা হাঁটবেন না।",
    "রোদে সানস্ক্রিন ও টুপি ব্যবহার করুন, পানি বেশি খান।",
    "শীতের পাহাড়ে গরম কাপড় নিন, রাতে ঠান্ডা বেশি পড়ে।",
    "বনাঞ্চলে গাইড ছাড়া ট্রেইল ছেড়ে ভেতরে যাবেন না।",
    "বন্য প্রাণীকে খাবার দেবেন না, দূর থেকে দেখুন।",
    "চা বাগানে অনুমতি ছাড়া ঢুকবেন না, পাতা ছিঁড়বেন না।",
    "সীমান্ত এলাকায় বিজিবির নির্দেশনা মেনে চলুন।",
    "নদীতে সাঁতার কাটার আগে স্রোত ও গভীরতা জেনে নিন।",
    "শিশুদের পানির কাছে সবসময় চোখে চোখে রাখুন।",
    "মোবাইলে অফলাইন ম্যাপ ডাউনলোড করে রাখুন।",
    "গুরুত্বপূর্ণ নম্বর কাগজে লিখে ব্যাগে রাখুন।",
    "হোটেলের ঠিকানা ও ফোন নম্বর ফোনে সেভ করে রাখুন।",
    "ফেরার টিকিট আগেই কেটে রাখলে দুশ্চিন্তা কমে।",
    "স্থানীয় বাজার থেকে কেনাকাটায় দাম যাচাই করে কিনুন।",
    "ভোরের সূর্যোদয় দেখতে আগের রাতে তাড়াতাড়ি ঘুমান।",
    "ছবি তোলার পাশাপাশি চোখে দেখার সময়ও রাখুন।",
    "আবহাওয়া খারাপ হলে পরিকল্পনা বদলাতে দ্বিধা করবেন না।",
    "একা ভ্রমণে পরিবারকে আপনার অবস্থান জানিয়ে রাখুন।",
    "যেখানে যাবেন, সেখানকার মানুষ ও সংস্কৃতিকে সম্মান করুন।"
  ];


  // টুলের সুবিধা — [পেজের পথ, টিকারে দেখানোর লেখা]।
  // র‍্যান্ডম ক্রমে (shuffle bag) আসে, সব শেষ না হলে একই টুল আবার আসে না।
  var TOOLS = [
    ["smart-tools", "🧰 ৫৩টি স্মার্ট টুল — প্ল্যান, খরচ, ছবি আর খেলার সব টুল ফ্রি"],
    ["photocard", "🖼️ ফটোকার্ড — নিজের ছবি দিয়ে সুন্দর ভ্রমণ পোস্টার বানান"],
    ["travel-grade", "🏅 ভ্রমণ গ্রেড — কয়টা জায়গা ঘুরেছেন, পয়েন্ট আর গ্রেড দেখুন"],
    ["quiz", "🧠 ভ্রমণ কুইজ — উত্তর দিয়ে স্কোর করুন, লিডারবোর্ডে উঠুন"],
    ["where-today", "📍 আজ কোথায় যাবেন — বাজেট আর সময় অনুযায়ী জায়গা বাছুন"],
    ["calculator", "🧮 বাজেট ক্যালকুলেটর — যাতায়াত, হোটেল আর খাবারের হিসাব একসাথে"],
    ["hotels", "🏨 হোটেল — জেলা অনুযায়ী হোটেলের নাম, ফোন আর আনুমানিক ভাড়া"],
    ["train", "🚆 ট্রেন — রুট, সময় আর স্টপেজ একসাথে দেখুন"],
    ["bus", "🚌 বাস — কোন রুটে কোন বাস, কাউন্টারসহ দেখুন"],
    ["launch", "⛴️ লঞ্চ — রুট আর সময়সূচি দেখুন"],
    ["public-holidays", "📅 সরকারি ছুটি — ২০২৭ সালের ছুটির ক্যালেন্ডার ডাউনলোড করুন"],
    ["emergency", "🆘 জরুরি নম্বর — ৯৯৯সহ দরকারি নম্বর এক জায়গায়"],
    ["smart-tools/travel-wishlist", "🧳 ভ্রমণ উইশলিস্ট — যেখানে যেতে চান, মাস ও খরচসহ সাজান"],
    ["smart-tools/packing-list", "🎒 প্যাকিং লিস্ট — ধরন অনুযায়ী গোছানোর তালিকা টিক দিন"],
    ["smart-tools/travel-mood-card", "🌊 ভ্রমণ মুড কার্ড — মুড অনুযায়ী জায়গা বাছুন"],
    ["smart-tools/ai-budget-plan", "🤖 বাজেট প্ল্যান — বাজেট বললেই দিনের প্ল্যান সাজিয়ে দেবে"],
    ["smart-tools/route-map", "🗺️ রুট ম্যাপ — পথে কী কী জায়গা পড়বে দেখুন"],
    ["smart-tools/river-plan", "⛴️ নদী ভ্রমণ প্ল্যান — লঞ্চ রুট, ঘাট ও আনুমানিক খরচ"],
    ["smart-tools/festival-calendar", "🎉 উৎসব ক্যালেন্ডার — ছুটি, লম্বা ছুটি ও কাউন্টডাউন"],
    ["smart-tools/local-events", "🎪 স্থানীয় ইভেন্ট — ছুটি ও উৎসবের দিন জেনে নিন"],
    ["smart-tools/calendar-share", "📅 ক্যালেন্ডার শেয়ার — ট্রিপের তারিখ বন্ধুদের পাঠান"],
    ["smart-tools/trip-note", "🗒️ ট্রিপ নোট — হোটেল-বাস-চেকলিস্ট সেভ করে রাখুন"],
    ["smart-tools/travel-companion", "🧑‍🤝‍🧑 ভ্রমণ সঙ্গী — বন্ধুর প্ল্যানের সঙ্গে নিজেরটা মেলান"],
    ["smart-tools/crowd-meter", "👥 ভিড় মিটার — কখন গেলে কম ভিড় পাবেন"],
    ["smart-tools/local-guide", "🧭 স্থানীয় গাইড — জেলার সব লিংক একসাথে"],
    ["smart-tools/food-map-tool", "🍽️ খাবার ম্যাপ — জেলার বিখ্যাত খাবার খুঁজুন"],
    ["smart-tools/voice-guide", "🎧 ভয়েস গাইড — বাংলায় ভ্রমণের গল্প শুনুন"],
    ["smart-tools/weather-alert", "🌦️ আবহাওয়া অ্যালার্ট — বৃষ্টি-ঝড়ের সতর্কতা আগে জানুন"],
    ["smart-tools/local-weather-report", "🌦️ আবহাওয়া রিপোর্ট — যাওয়ার আগে জেলার খবর দেখুন"],
    ["smart-tools/sunrise-timer", "🌅 সূর্যোদয় টাইমার — সূর্যোদয়-সূর্যাস্তের সময় ও কাউন্টডাউন"],
    ["smart-tools/star-map", "🔭 তারা দেখার ম্যাপ — চাঁদ, মেঘ আর নক্ষত্রের খবর"],
    ["smart-tools/emergency-sos", "🆘 জরুরি SOS — এক চাপে ৯৯৯ ও নিজের লোকেশন"],
    ["smart-tools/offline-map", "🗺️ অফলাইন ম্যাপ — ইন্টারনেট ছাড়াই গাইড দেখুন"],
    ["smart-tools/hotel-compare", "🏨 হোটেল তুলনা — দাম পাশাপাশি রেখে বাছুন"],
    ["smart-tools/expense-split", "🧮 খরচ ভাগ — কে কাকে কত দেবেন, হিসাব সহজে"],
    ["smart-tools/trip-budget-alert", "🔔 বাজেট অ্যালার্ট — খরচ বাড়লেই খবর পাবেন"],
    ["smart-tools/travel-cinema-card", "🎬 ভ্রমণ সিনেমা কার্ড — ছবি দিলেই সিনেমার পোস্টারের মতো কার্ড"],
    ["smart-tools/photo-caption-card", "💬 ছবি ক্যাপশন কার্ড — ছবিতে সুন্দর ক্যাপশন ও হ্যাশট্যাগ"],
    ["smart-tools/my-trip-card", "✈️ আমার ট্রিপ কার্ড — রুট, তারিখ ও খরচসহ শেয়ার কার্ড"],
    ["smart-tools/my-best-photo", "🏆 আমার সেরা ছবি — ৪টি ছবি থেকে সেরা বাছুন, ভোট নিন"],
    ["smart-tools/ar-postcard", "📸 এআর পোস্টকার্ড — ক্যামেরায় জায়গার গল্প দেখুন"],
    ["smart-tools/photo-poster", "🖼️ ছবি থেকে পোস্টার — নিজের ছবি দিয়ে পোস্টার কার্ড"],
    ["smart-tools/photo-filter", "🎨 ছবি ফিল্টার — এক ক্লিকে ছবি সুন্দর করুন"],
    ["smart-tools/photo-location-tag", "📍 ছবি লোকেশন ট্যাগ — ছবিতে জায়গা ও তারিখ বসান"],
    ["smart-tools/photo-album", "📸 ছবি অ্যালবাম — ট্রিপের ছবি এক কার্ডে সাজান"],
    ["smart-tools/photo-recognize", "🔍 ছবি থেকে জায়গা — ছবি দিলেই জায়গার সাজেশন"],
    ["smart-tools/photo-contest", "📸 ছবি প্রতিযোগিতা — সাপ্তাহিক থিমে ছবি দিন, ভোট নিন"],
    ["smart-tools/travel-story", "✍️ ভ্রমণ গল্প — নিজের কথায় গল্প লিখুন"],
    ["smart-tools/weekly-best-story", "🏆 সপ্তাহের সেরা গল্প — গল্পে ভোট নিন, সেরা কার্ড শেয়ার করুন"],
    ["smart-tools/bangladesh-rank", "🇧🇩 বাংলাদেশ র‍্যাংক — নিজের গ্রেড, পয়েন্ট ও অবস্থান দেখুন"],
    ["smart-tools/district-certificate", "🏅 ৬৪ জেলা সার্টিফিকেট — সম্মাননা কার্ড বানান"],
    ["smart-tools/my-map-poster", "🗺️ আমার ম্যাপ পোস্টার — ঘোরা জেলা রঙে ভরে দেখান"],
    ["smart-tools/district-passport", "🛂 জেলা পাসপোর্ট — ঘোরা জেলার স্ট্যাম্প জমান"],
    ["smart-tools/district-badge-collection", "🏅 জেলা ব্যাজ সংগ্রহ — ঘোরা জেলার ব্যাজ অ্যাকাউন্টে জমবে"],
    ["smart-tools/travel-year-calendar", "📅 ভ্রমণ বছর ক্যালেন্ডার — ১২ মাসের ভ্রমণ এক কার্ডে"],
    ["smart-tools/travel-year-recap", "📅 বছর রিক্যাপ — এক বছরের ভ্রমণ এক কার্ডে"],
    ["smart-tools/friend-challenge", "⚔️ বন্ধু চ্যালেঞ্জ — কার ভ্রমণ গ্রেড বেশি, দেখুন"],
    ["smart-tools/friend-challenge-card", "⚔️ চ্যালেঞ্জ কার্ড — বন্ধুকে চ্যালেঞ্জ কার্ড পাঠান"],
    ["smart-tools/travel-quiz-league", "🏆 কুইজ লিগ — সাপ্তাহিক পোডিয়ামে জায়গা নিন"],
    ["smart-tools/quiz-challenge", "⚔️ কুইজ চ্যালেঞ্জ — বন্ধু বনাম বন্ধু, ১০ প্রশ্নে ২ মিনিট"],
    ["smart-tools/district-quiz", "🧠 জেলা কুইজ — ছবি দেখে জেলা চিনুন"],
    ["smart-tools/travel-reward", "⭐ পয়েন্ট রিওয়ার্ড — প্রতিদিন পয়েন্ট জমান"],
    ["smart-tools/friend-review", "⭐ বন্ধু রিভিউ — রেটিং ও মতামত এক জায়গায়"],
    ["smart-tools/group-chat", "💬 গ্রুপ চ্যাট — বন্ধুদের সঙ্গে ট্রিপের কথা বলুন"],
    ["smart-tools/friend-location-share", "📍 লোকেশন শেয়ার — বন্ধুর অবস্থান ম্যাপে দেখুন"]
  ];


  // English ticker (audit 2026-12-25): EN pages showed Bangla tool
  // names in the topbar ticker. Same order as TOOLS/TIPS above.
  var IS_EN = /(^|\/)en(\/|$)/.test(location.pathname) || document.documentElement.lang === "en"; // ভাষা URL অনুযায়ী: বাংলা পেজে cookie/lang বদলালেও ticker বাংলাই, /en/ পেজে English
  var TOOL_LABELS_EN = [
    "🧰 53 smart tools — plans, costs, photos and games, all free",
    "🖼️ Photocard — make a beautiful travel poster with your own photo",
    "🏅 Travel Grade — how many places have you visited? See points and grade",
    "🧠 Travel Quiz — answer, score, and climb the leaderboard",
    "📍 Where shall I go today — pick places by budget and time",
    "🧮 Budget Calculator — transport, hotel and food costs together",
    "🏨 Hotels — names, phone numbers and approximate rates by district",
    "🚆 Train — routes, times and stops together",
    "🚌 Bus — which bus on which route, with counters",
    "⛴️ Launch — routes and timetables",
    "📅 Public Holidays — download the 2027 holiday calendar",
    "🆘 Emergency Numbers — 999 and other important numbers in one place",
    "🧳 Travel Wishlist — arrange where you want to go, with month and cost",
    "🎒 Packing List — tick a packing list by trip type",
    "🌊 Travel Mood Card — pick places by your mood",
    "🤖 Budget Plan — tell your budget, get a day plan",
    "🗺️ Route Map — see which places fall on the way",
    "⛴️ River Travel Plan — launch routes, ghats and approximate costs",
    "🎉 Festival Calendar — holidays, long weekends and countdown",
    "🎪 Local Events — know holiday and festival days",
    "📅 Calendar Share — send trip dates to friends",
    "🗒️ Trip Note — save hotel, bus and checklist",
    "🧑‍🤝‍🧑 Travel Companion — match with a friend's plan",
    "👥 Crowd Meter — when to go for less crowd",
    "🧭 Local Guide — all the district's links together",
    "🍽️ Food Map — find a district's famous food",
    "🎧 Voice Guide — listen to travel stories in Bangla",
    "🌦️ Weather Alert — know rain and storm warnings early",
    "🌦️ Weather Report — district weather before you go",
    "🌅 Sunrise Timer — sunrise-sunset times and countdown",
    "🔭 Star Map — moon, clouds and constellations",
    "🆘 Emergency SOS — 999 and your location in one tap",
    "🗺️ Offline Map — see guides without internet",
    "🏨 Hotel Comparison — choose with prices side by side",
    "🧮 Expense Split — who pays whom, easily worked out",
    "🔔 Budget Alert — know when spending grows",
    "🎬 Travel Cinema Card — your photo as a movie-poster card",
    "💬 Photo Caption Card — beautiful caption and hashtags on your photo",
    "✈️ My Trip Card — share card with route, date and cost",
    "🏆 My Best Photo — pick the best of 4 photos, get votes",
    "📸 AR Postcard — see the place's story in your camera",
    "🖼️ Photo to Poster — a poster card with your own photo",
    "🎨 Photo Filter — beautiful photos in one tap",
    "📍 Photo Location Tag — put place and date on your photo",
    "📸 Photo Album — arrange trip photos on one card",
    "🔍 Place from Photo — suggestions from your photo",
    "📸 Photo Contest — weekly theme photos and votes",
    "✍️ Travel Story — write in your own words",
    "🏆 Weekly Best Story — get votes on stories, share the best card",
    "🇧🇩 Bangladesh Rank — see your grade, points and position",
    "🏅 64-District Certificate — make an honour card",
    "🗺️ My Map Poster — colour your visited districts",
    "🛂 District Passport — collect visited-district stamps",
    "🏅 District Badge Collection — visited-district badges in your account",
    "📅 Travel Year Calendar — 12 months of travel on one card",
    "📅 Year Recap — a year of travel on one card",
    "⚔️ Friend Challenge — whose travel grade is higher?",
    "⚔️ Challenge Card — send a challenge card to a friend",
    "🏆 Quiz League — take a place on the weekly podium",
    "⚔️ Quiz Challenge — friend vs friend, 10 questions in 2 minutes",
    "🧠 District Quiz — guess the district from the photo",
    "⭐ Points Reward — earn points every day",
    "⭐ Friend Reviews — ratings and opinions together",
    "💬 Group Chat — trip talk with friends",
    "📍 Location Share — see friends on the map"
  ];
  var TIPS_EN = [
    "Buy train tickets in advance; seats run out fast on Eid holidays.",
    "Call the hotel before booking to confirm the room and rate.",
    "Verify carefully before sending advance money to someone you do not know.",
    "Check the weather and administration instructions before going to the hills.",
    "Follow the red flag and lifeguard instructions before entering the sea.",
    "Do not forget a life jacket on a haor boat.",
    "Keep a power bank, torch and essential medicine in your bag.",
    "Keep a photo of your national ID on your phone and on paper.",
    "Keep some money aside in your travel budget for emergencies.",
    "For local food, choose a busy shop.",
    "Drink bottled water; avoid open water in unfamiliar places.",
    "Do not throw plastic in nature; bring your litter back in a bag.",
    "Ask permission before photographing local people.",
    "Wear modest clothing and keep quiet at religious places.",
    "Walk carefully on slippery rocks at hill waterfalls in the monsoon.",
    "Going out in the morning means less crowd and better photos.",
    "Know the hotel check-in and check-out times beforehand.",
    "Reach the station at least half an hour before the train leaves.",
    "Booking a launch cabin ticket early keeps you worry-free.",
    "Fix the fare before getting into a CNG or rickshaw.",
    "Hotel rates are lower in the off-season.",
    "Travelling in a group splits the cost.",
    "Keep your bag light; a heavy bag hurts on walking routes.",
    "Wear comfortable shoes; do not walk far in new shoes.",
    "Use sunscreen and a hat in the sun, and drink more water.",
    "Take warm clothes to the winter hills; nights get very cold.",
    "In forest areas, do not leave the trail without a guide.",
    "Do not feed wild animals; watch from a distance.",
    "Do not enter tea gardens without permission, and do not pluck leaves.",
    "Follow BGB instructions in border areas.",
    "Know the current and depth before swimming in a river.",
    "Always keep an eye on children near water.",
    "Download an offline map on your phone.",
    "Write important numbers on paper and keep them in your bag.",
    "Save the hotel address and phone number on your phone.",
    "Booking the return ticket early reduces worry.",
    "Check prices when shopping at local markets.",
    "Sleep early the night before to see the dawn sunrise.",
    "Alongside taking photos, keep time to just look.",
    "Do not hesitate to change plans if the weather turns bad.",
    "When travelling alone, let your family know where you are.",
    "Wherever you go, respect its people and culture."
  ];
  function toolLabel(tool) {
    if (!IS_EN) return tool[1];
    var idx = TOOLS.indexOf(tool);
    return (idx >= 0 && TOOL_LABELS_EN[idx]) || tool[1];
  }

  // HOLIDAYS-DATA-START (tools/build_holidays.py দিয়ে তৈরি)
  var HOLIDAYS = [["2026-02-04", "শবে বরাত", 1], ["2026-02-21", "শহীদ দিবস", 0], ["2026-03-17", "শবে কদর", 1], ["2026-03-19", "ঈদুল ফিতরের ছুটি", 1], ["2026-03-20", "জুমাতুল বিদা", 1], ["2026-03-21", "ঈদুল ফিতর", 1], ["2026-03-22", "ঈদুল ফিতরের ছুটি", 1], ["2026-03-23", "ঈদুল ফিতরের ছুটি", 1], ["2026-03-26", "স্বাধীনতা দিবস", 0], ["2026-04-13", "চৈত্র সংক্রান্তি", 0], ["2026-04-14", "পহেলা বৈশাখ", 0], ["2026-05-01", "মে দিবস", 0], ["2026-05-01", "বুদ্ধপূর্ণিমা", 1], ["2026-05-26", "ঈদুল আজহার ছুটি", 1], ["2026-05-27", "ঈদুল আজহার ছুটি", 1], ["2026-05-28", "ঈদুল আজহা", 1], ["2026-05-29", "ঈদুল আজহার ছুটি", 1], ["2026-05-30", "ঈদুল আজহার ছুটি", 1], ["2026-05-31", "ঈদুল আজহার ছুটি", 1], ["2026-06-26", "আশুরা", 1], ["2026-08-05", "জুলাই গণ-অভ্যুত্থান দিবস", 0], ["2026-08-26", "ঈদে মিলাদুন্নবী (সা.)", 1], ["2026-09-04", "জন্মাষ্টমী", 0], ["2026-10-20", "দুর্গাপূজা (মহানবমী)", 0], ["2026-10-21", "দুর্গাপূজা (বিজয়া দশমী)", 0], ["2026-12-16", "বিজয় দিবস", 0], ["2026-12-25", "বড়দিন", 0], ["2027-01-24", "শবে বরাত", 1], ["2027-02-21", "শহীদ দিবস", 0], ["2027-03-05", "জুমাতুল বিদা", 1], ["2027-03-07", "শবে কদর", 1], ["2027-03-08", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-09", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-10", "ঈদুল ফিতর", 1], ["2027-03-11", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-12", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-26", "স্বাধীনতা দিবস", 0], ["2027-04-13", "চৈত্র সংক্রান্তি", 0], ["2027-04-14", "পহেলা বৈশাখ", 0], ["2027-05-01", "মে দিবস", 0], ["2027-05-15", "ঈদুল আজহার ছুটি", 1], ["2027-05-16", "ঈদুল আজহার ছুটি", 1], ["2027-05-17", "ঈদুল আজহা", 1], ["2027-05-18", "ঈদুল আজহার ছুটি", 1], ["2027-05-19", "ঈদুল আজহার ছুটি", 1], ["2027-05-20", "ঈদুল আজহার ছুটি", 1], ["2027-05-20", "বুদ্ধপূর্ণিমা", 1], ["2027-06-16", "আশুরা", 1], ["2027-08-05", "জুলাই গণ-অভ্যুত্থান দিবস", 0], ["2027-08-15", "ঈদে মিলাদুন্নবী (সা.)", 1], ["2027-08-25", "জন্মাষ্টমী", 0], ["2027-10-09", "দুর্গাপূজা (মহানবমী)", 0], ["2027-10-10", "দুর্গাপূজা (বিজয়া দশমী)", 0], ["2027-11-07", "জাতীয় বিপ্লব ও সংহতি দিবস", 0], ["2027-12-16", "বিজয় দিবস", 0], ["2027-12-25", "বড়দিন", 0]];
  // HOLIDAYS-DATA-END

  var el = document.getElementById("topbarTip");
  if (!el) return;

  var BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  function bnDigits(value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return BN_DIGITS[Number(d)];
    });
  }
  function pad2(value) { return (value < 10 ? "0" : "") + value; }

  var partsFmt = null;
  var hijriFmt = null;
  try {
    partsFmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit",
      second: "2-digit", hourCycle: "h23"
    });
    // Intl-এর islamic ক্যালেন্ডার; বাংলাদেশে চাঁদ দেখার ওপর একদিন
    // এদিক-ওদিক হতে পারে বলে লেখায় সেই সতর্কতা থাকে।
    hijriFmt = new Intl.DateTimeFormat("bn-BD-u-ca-islamic-nu-beng", {
      timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric"
    });
  } catch (e) { /* পুরোনো ব্রাউজারে নিচের UTC+6 হিসাব */ }

  function dhakaParts(now) {
    if (partsFmt) {
      var out = {};
      partsFmt.formatToParts(now).forEach(function (part) {
        if (part.type !== "literal") out[part.type] = Number(part.value);
      });
      return out;
    }
    var shifted = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(), hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(), second: shifted.getUTCSeconds() };
  }

  function periodName(hour) {
    if (hour >= 4 && hour < 6) return "ভোর";
    if (hour >= 6 && hour < 12) return "সকাল";
    if (hour >= 12 && hour < 16) return "দুপুর";
    if (hour >= 16 && hour < 18) return "বিকাল";
    if (hour >= 18 && hour < 20) return "সন্ধ্যা";
    return "রাত";
  }

  var BN_MONTHS = ["বৈশাখ","জ্যৈষ্ঠ","আষাঢ়","শ্রাবণ","ভাদ্র","আশ্বিন",
    "কার্তিক","অগ্রহায়ণ","পৌষ","মাঘ","ফাল্গুন","চৈত্র"];
  var SEASONS = ["গ্রীষ্মকাল","গ্রীষ্মকাল","বর্ষাকাল","বর্ষাকাল","শরৎকাল",
    "শরৎকাল","হেমন্তকাল","হেমন্তকাল","শীতকাল","শীতকাল","বসন্তকাল","বসন্তকাল"];
  // বাংলাদেশের সংশোধিত বাংলা পঞ্জিকা: পহেলা বৈশাখ প্রতি বছর
  // ১৪ এপ্রিল; বৈশাখ-আশ্বিন ৩১ দিন, কার্তিক-মাঘ ৩০ দিন,
  // ফাল্গুন ২৯ দিন (অধিবর্ষে ৩০), চৈত্র ৩০ দিন।
  function banglaDate(parts) {
    var startYear = (parts.month > 4 || (parts.month === 4 && parts.day >= 14))
      ? parts.year : parts.year - 1;
    var start = Date.UTC(startYear, 3, 14);
    var today = Date.UTC(parts.year, parts.month - 1, parts.day);
    var elapsed = Math.round((today - start) / 86400000);
    var leap = (startYear + 1) % 4 === 0 &&
      ((startYear + 1) % 100 !== 0 || (startYear + 1) % 400 === 0);
    var lengths = [31,31,31,31,31,31,30,30,30,30,leap ? 30 : 29,30];
    var month = 0;
    while (elapsed >= lengths[month]) { elapsed -= lengths[month]; month++; }
    return { day: elapsed + 1, month: month, year: startYear - 593 };
  }

  var EN_MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন",
    "জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
  var WEEKDAYS = ["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];


  function nextHolidayText(parts) {
    var todayUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
    for (var i = 0; i < HOLIDAYS.length; i++) {
      var p = HOLIDAYS[i][0].split("-");
      var d = Date.UTC(+p[0], +p[1] - 1, +p[2]);
      if (d < todayUtc) continue;
      var days = Math.round((d - todayUtc) / 86400000);
      var when = days === 0 ? "আজই ছুটি!" :
        days === 1 ? "আগামীকাল" : "আর " + bnDigits(days) + " দিন বাকি";
      return "🏖️ পরের সরকারি ছুটি: " + HOLIDAYS[i][1] +
        (HOLIDAYS[i][2] ? " 🌙" : "") + " · " + bnDigits(+p[2]) + " " +
        EN_MONTHS[+p[1] - 1] +
        (+p[0] !== parts.year ? " " + bnDigits(+p[0]) : "") + " · " + when;
    }
    return "";
  }

  var EN_MONTH_NAMES = ["January","February","March","April","May","June",
    "July","August","September","October","November","December"];
  var EN_WEEKDAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var BN_MONTH_NAMES_EN = ["Baishakh","Jaishtha","Asharh","Srabon","Bhadra","Ashwin",
    "Kartik","Agrahayan","Poush","Magh","Falgun","Chaitra"];
  var SEASONS_EN = ["Summer","Summer","Monsoon","Monsoon","Autumn","Autumn",
    "Late autumn","Late autumn","Winter","Winter","Spring","Spring"];
  var HOLIDAY_NAMES_EN = {
    "শবে বরাত": "Shab-e-Barat", "শহীদ দিবস": "Shaheed Day",
    "শবে কদর": "Shab-e-Qadr", "ঈদুল ফিতরের ছুটি": "Eid-ul-Fitr holiday",
    "জুমাতুল বিদা": "Jumatul Wida", "ঈদুল ফিতর": "Eid-ul-Fitr",
    "স্বাধীনতা দিবস": "Independence Day", "চৈত্র সংক্রান্তি": "Chaitra Sankranti",
    "পহেলা বৈশাখ": "Pahela Baishakh", "মে দিবস": "May Day",
    "বুদ্ধপূর্ণিমা": "Buddha Purnima", "ঈদুল আজহার ছুটি": "Eid-ul-Adha holiday",
    "ঈদুল আজহা": "Eid-ul-Adha", "আশুরা": "Ashura",
    "জুলাই গণ-অভ্যুত্থান দিবস": "July Mass Uprising Day",
    "ঈদে মিলাদুন্নবী (সা.)": "Eid-e-Miladunnabi (PBUH)",
    "জন্মাষ্টমী": "Janmashtami", "দুর্গাপূজা (মহানবমী)": "Durga Puja (Maha Navami)",
    "দুর্গাপূজা (বিজয়া দশমী)": "Durga Puja (Bijoya Dashami)",
    "বিজয় দিবস": "Victory Day", "বড়দিন": "Christmas Day",
    "জাতীয় বিপ্লব ও সংহতি দিবস": "National Revolution and Solidarity Day"
  };

  function infoTexts() {
    var now = new Date();
    var parts = dhakaParts(now);
    if (IS_EN) {
      var bnEn = banglaDate(parts);
      var wd = EN_WEEKDAYS[new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()];
      var h12 = parts.hour % 12 || 12;
      var ampm = parts.hour < 12 ? "AM" : "PM";
      var enTexts = [
        "📅 Bengali calendar: " + bnEn.day + " " + BN_MONTH_NAMES_EN[bnEn.month] + " " +
          bnEn.year + " Bangabda · now " + SEASONS_EN[bnEn.month],
        "📅 Gregorian calendar: " + wd + ", " + parts.day + " " +
          EN_MONTH_NAMES[parts.month - 1] + " " + parts.year + " · " +
          h12 + ":" + pad2(parts.minute) + ":" + pad2(parts.second) + " " + ampm + " (Dhaka)"
      ];
      var todayUtcEn = Date.UTC(parts.year, parts.month - 1, parts.day);
      for (var hi = 0; hi < HOLIDAYS.length; hi++) {
        var hp = HOLIDAYS[hi][0].split("-");
        var hd = Date.UTC(+hp[0], +hp[1] - 1, +hp[2]);
        if (hd < todayUtcEn) continue;
        var hdays = Math.round((hd - todayUtcEn) / 86400000);
        var hwhen = hdays === 0 ? "holiday today!" :
          hdays === 1 ? "tomorrow" : hdays + " days to go";
        enTexts.push("🏖️ Next public holiday: " +
          (HOLIDAY_NAMES_EN[HOLIDAYS[hi][1]] || HOLIDAYS[hi][1]) +
          (HOLIDAYS[hi][2] ? " 🌙" : "") + " · " + (+hp[2]) + " " +
          EN_MONTH_NAMES[+hp[1] - 1] +
          (+hp[0] !== parts.year ? " " + hp[0] : "") + " · " + hwhen);
        break;
      }
      return enTexts;
    }
    var bn = banglaDate(parts);
    var weekday = WEEKDAYS[new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()];
    var hour12 = parts.hour % 12 || 12;
    var time = periodName(parts.hour) + " " + bnDigits(hour12) + ":" +
      bnDigits(pad2(parts.minute)) + ":" + bnDigits(pad2(parts.second));
    var hijri = hijriFmt ? hijriFmt.format(now).replace(/\s*যুগ\s*$/, "") : "";
    var texts = [
      "📅 বাংলা সাল: " + bnDigits(bn.day) + " " + BN_MONTHS[bn.month] + " " +
        bnDigits(bn.year) + " বঙ্গাব্দ · এখন " + SEASONS[bn.month],
      "📅 ইংরেজি সাল: " + weekday + ", " + bnDigits(parts.day) + " " +
        EN_MONTHS[parts.month - 1] + " " + bnDigits(parts.year) + " খ্রিস্টাব্দ · " + time
    ];
    if (hijri) {
      texts.push("📅 আরবি সাল: " + hijri + " হিজরি (চাঁদ দেখা অনুযায়ী বদলাতে পারে)");
    }
    var holiday = nextHolidayText(parts);
    if (holiday) texts.push(holiday);
    return texts;
  }

  // টাইপিং অ্যানিমেশন ইউজার স্পষ্টভাবে চেয়েছেন, তাই
  // prefers-reduced-motion থাকলেও চলবে — hero টাইপিং ও ফুটারের বাসের মতোই।
  var timer = null;
  var generation = 0;
  var tipIndex = Math.floor(Date.now() / 60000) % TIPS.length;

  var typedEl = document.getElementById("topbarTipText");
  if (!typedEl) {
    typedEl = document.createElement("span");
    typedEl.className = "tip-typed";
    typedEl.id = "topbarTipText";
    typedEl.setAttribute("aria-hidden", "true");
    el.appendChild(typedEl);
  }
  var cursorEl = document.createElement("span");
  cursorEl.className = "tip-cursor";
  cursorEl.setAttribute("aria-hidden", "true");
  // টুলের লেখা ক্লিকযোগ্য লিংক; টিপস/তারিখের সময় href থাকে না,
  // তাই ভুল করে চাপ পড়লেও কোথাও যাবে না।
  var linkEl = document.createElement("a");
  linkEl.className = "tip-tool-link";
  el.insertBefore(linkEl, typedEl);
  linkEl.appendChild(typedEl);
  linkEl.appendChild(cursorEl);
  var openPill = document.createElement("span");
  openPill.className = "tip-open-pill";
  openPill.setAttribute("aria-hidden", "true");
  openPill.textContent = (IS_EN ? "Open" : "খুলুন") + " ›";
  linkEl.appendChild(openPill);
  el.classList.remove("tip-fade-out");

  var currentTool = null;
  var tickerPaused = false;
  el.addEventListener("mouseenter", function () { tickerPaused = true; });
  el.addEventListener("mouseleave", function () { tickerPaused = false; });
  el.addEventListener("focusin", function () { tickerPaused = true; });
  el.addEventListener("focusout", function () { tickerPaused = false; });

  // পেজের গভীরতা অনুযায়ী আপেক্ষিক পথ (../ ইত্যাদি) স্ক্রিপ্টের
  // src থেকেই নেওয়া হয়; English পেজে en/ যোগ হয়।
  var scriptSrc = (document.currentScript &&
    document.currentScript.getAttribute("src")) || "";
  var basePrefix = scriptSrc.replace(/js\/tips(\.min)?\.js.*$/, "");
  var isEnPage = IS_EN;
  function toolHref(tool) {
    return basePrefix + (isEnPage ? "en/" : "") + tool[0];
  }
  function setToolLink(tool) {
    currentTool = tool || null;
    el.classList.toggle("is-tool", !!tool);
    if (tool) {
      linkEl.setAttribute("href", toolHref(tool));
      linkEl.setAttribute("aria-label",
        (isEnPage ? "Open this tool: " : "টুলটি খুলুন: ") + toolLabel(tool));
    } else {
      linkEl.removeAttribute("href");
      linkEl.removeAttribute("aria-label");
    }
  }

  function graphemes(text) {
    if (window.Intl && Intl.Segmenter) {
      try {
        return Array.from(
          new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(text),
          function (part) { return part.segment; }
        );
      } catch (e) { /* নিচের ফলব্যাক */ }
    }
    var out = [];
    Array.from(text).forEach(function (ch) {
      var prev = out[out.length - 1] || "";
      var joinsPrev = /[\p{M}\u200c\u200d]/u.test(ch) || /[\u09cd\u200d]$/.test(prev);
      if (out.length && joinsPrev) out[out.length - 1] += ch;
      else out.push(ch);
    });
    return out;
  }

  function holdThen(gen, delay, next, refreshInfo) {
    var started = Date.now();
    var lastTick = started;
    (function wait() {
      if (gen !== generation) return;
      var nowTick = Date.now();
      // টুলের লেখায় মাউস/ফোকাস থাকলে বদলাবে না — ক্লিকের সময় পাওয়া যাবে
      if (tickerPaused && currentTool) started += nowTick - lastTick;
      lastTick = nowTick;
      if (refreshInfo) {
        var current = infoTexts()[refreshInfo - 1];
        if (current) {
          typedEl.textContent = current;
          el.setAttribute("aria-label", (IS_EN ? "Vromon Ar Golpo - " : "ভ্রমণ আর গল্প - ") + current);
        }
      }
      var remaining = delay - (Date.now() - started);
      if (remaining <= 0) { next(); return; }
      timer = setTimeout(wait, Math.min(1000, remaining));
    })();
  }

  function typeText(text, gen, onDone) {
    var parts = graphemes(text);
    var i = 0;
    typedEl.textContent = "";
    (function step() {
      if (gen !== generation) return;
      if (i >= parts.length) { onDone(gen); return; }
      var ch = parts[i++];
      typedEl.textContent += ch;
      var delay = 34 + Math.random() * 34;
      if (ch === " ") delay = 22;
      else if (/[।,:;!?—-]/.test(ch)) delay = 170;
      timer = setTimeout(step, delay);
    })();
  }

  function showCenterText(text, isInfo, eraseFirst, onDone, tool) {
    var gen = ++generation;
    if (timer) clearTimeout(timer);
    el.classList.toggle("is-datetime", !!isInfo);
    el.setAttribute("aria-label", (IS_EN ? "Vromon Ar Golpo - " : "ভ্রমণ আর গল্প - ") + text);
    cursorEl.style.display = "";
    setToolLink(null);
    if (!eraseFirst || !typedEl.textContent) {
      setToolLink(tool);
      typeText(text, gen, onDone);
      return;
    }
    var parts = graphemes(typedEl.textContent);
    (function erase() {
      if (gen !== generation) return;
      if (!parts.length) {
        typedEl.textContent = "";
        timer = setTimeout(function () {
          if (gen !== generation) return;
          setToolLink(tool);
          typeText(text, gen, onDone);
        }, 240);
        return;
      }
      parts.pop();
      typedEl.textContent = parts.join("");
      timer = setTimeout(erase, 10);
    })();
  }

  // টুল (র‍্যান্ডম, ক্লিকযোগ্য) → টিপস → বাংলা সাল+ঋতু → ইংরেজি সাল
  // → আরবি সাল → পরের ছুটি → পরের টিপস → পরের টুল …
  var toolBag = [];
  var lastTool = null;
  // অ্যাডমিন থেকে বন্ধ করা টুল টিকারে আসবে না (js/tools-toggle.js)
  function toolOff(tool) {
    return tool[0].indexOf("smart-tools/") === 0 && window.VAGTools &&
      VAGTools.isOff(tool[0].slice("smart-tools/".length));
  }
  function nextTool() {
    if (!toolBag.length) {
      toolBag = TOOLS.filter(function (t) { return !toolOff(t); });
      for (var i = toolBag.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = toolBag[i]; toolBag[i] = toolBag[j]; toolBag[j] = tmp;
      }
      if (toolBag.length > 1 && toolBag[toolBag.length - 1] === lastTool) {
        var t2 = toolBag[0];
        toolBag[0] = toolBag[toolBag.length - 1];
        toolBag[toolBag.length - 1] = t2;
      }
    }
    lastTool = toolBag.pop();
    return lastTool;
  }

  function showTool(eraseFirst, after) {
    var tool = nextTool();
    showCenterText(toolLabel(tool), 0, eraseFirst, function (gen) {
      holdThen(gen, 5400, after, 0);
    }, tool);
  }

  function showInfo(index) {
    var texts = infoTexts();
    if (index >= texts.length) {
      tipIndex = (tipIndex + 1) % TIPS.length;
      showTip(true, true);
      return;
    }
    showCenterText(texts[index], index + 1, true, function (gen) {
      holdThen(gen, 4200, function () {
        showInfo(index + 1);
      }, index + 1);
    });
  }

  function showTip(eraseFirst, thenTool) {
    showCenterText(IS_EN && TIPS_EN[tipIndex] ? TIPS_EN[tipIndex] : TIPS[tipIndex], 0, eraseFirst, function (gen) {
      holdThen(gen, 4600, function () {
        if (thenTool) {
          showTool(true, function () { showInfo(0); });
        } else {
          showInfo(0);
        }
      }, 0);
    });
  }

  // টুল অন/অফ কনফিগ এলে/বদলালে: বন্ধ টুল ব্যাগ থেকে বাদ; এখন দেখানো
  // টুলটাই বন্ধ হলে সঙ্গে সঙ্গে টিপসে চলে যাওয়া
  document.addEventListener("vag-tools-config", function () {
    toolBag = toolBag.filter(function (t) { return !toolOff(t); });
    if (currentTool && toolOff(currentTool)) {
      showTip(true, false);
    }
  });

  // প্রথমেই র‍্যান্ডম একটা টুল — ক্লিক করা যায় বোঝা যাবে
  showTool(false, function () { showTip(true, false); });
})();
