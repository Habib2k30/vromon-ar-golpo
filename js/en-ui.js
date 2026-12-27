/* English UI for JS-generated strings (audit 2026-12-25).
   Static EN pages are translated by tools/build_english.py, but the
   smart tools also create buttons/status text in JavaScript (Bangla).
   This file is injected ONLY on /en/ pages by the builder; it watches
   the DOM and swaps known Bangla UI strings for English. User-written
   text and place names are not in the dictionary, so they stay as-is.
   Google Translate (when it runs) may still translate the rest. */
(function () {
  "use strict";
  if (document.documentElement.lang !== "en") return;

  var EXACT = {
    "সাইটে খুঁজুন": "Search the site",
    "সার্চ লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।": "Search could not load — check your internet connection and try again.",
    "সার্চ তৈরি হচ্ছে… এক মুহূর্ত": "Preparing search… one moment",
    "কোন জেলার হোটেল খুঁজছেন?": "Which district's hotels are you looking for?",
    "সার্চের ফলাফল": "Search results",
    "পোস্টে দেখুন →": "See in post →",
    "📍 এই এলাকায় আরও দেখুন — দর্শনীয় স্থান ও সম্পর্কিত পোস্ট": "📍 More to see in this area — places and related posts",
    "পরের ছুটি": "Next holiday",
    "চাঁদ দেখা সাপেক্ষে": "Subject to moon sighting",
    "সাধারণ ছুটি": "General holiday",
    "নির্বাহী আদেশ": "Holiday by executive order",
    "🎉 আজই ছুটি!": "🎉 Holiday today!",
    "পরের টানা ছুটি · ৩ দিন বা তার বেশি": "Next long break · 3 days or more",
    "সাপ্তাহিক ছুটিসহ": "including weekly holidays",
    "টানা ছুটির খবর": "Long-break news",
    "সামনে ৩ দিন বা তার বেশি টানা ছুটি নেই।": "No break of 3 days or more coming up.",
    "পুরো তালিকা →": "Full list →",
    "পরের সরকারি ছুটি": "Next public holiday",
    "আগামীকালই ছুটি": "Holiday tomorrow",
    "সরকারি ছুটি": "Public holidays",
    "এ বছরের ছুটি শেষ": "This year's holidays are over",
    "নতুন বছরের সরকারি তালিকা এলে এখানে দেখা যাবে।": "The new year's official list will appear here.",
    "চলছে": "Ongoing",
    "পরের টানা ছুটি": "Next long break",
    "তার পরের টানা ছুটি": "The long break after that",
    "সরকারি ছুটির সঙ্গে শুক্র-শনি মিলিয়ে হিসাব": "Counted with Friday–Saturday weekends",
    "📌 পরের ছুটি": "📌 Next holiday",
    "আজই ছুটি!": "Holiday today!",
    "ছুটি নেই": "No holidays",
    "এই মাসে সরকারি ছুটি নেই — শুক্র-শনিই ভরসা।": "No public holiday this month — Friday–Saturday it is.",
    "শুধু রাঙ্গামাটি, খাগড়াছড়ি ও বান্দরবান পার্বত্য জেলায়": "Only in Rangamati, Khagrachhari and Bandarban hill districts",
    "কী কী দেখবেন": "What to see",
    "হোটেল ও রিসোর্ট": "Hotels & Resorts",
    "আমার প্রোফাইল": "My Profile",
    "অ্যাকাউন্ট খুলুন": "Create account",
    "ইমেইলে নতুন অ্যাকাউন্ট": "New account with email",
    "ইমেইলে লগইন": "Log in with email",
    "Google লগইন খুলছে…": "Opening Google sign-in…",
    "ভ্রমণপ্রেমী": "Travel Lover",
    "ভ্রমণকারী": "Traveller",
    "অজানা": "Unknown",
    "আপনার গ্লোবাল স্কোর": "Your global score",
    "লিডারবোর্ড দেখতে লগইন করুন — কুইজ পেজে গেলেই হবে।": "Log in to see the leaderboard — just go to the quiz page.",
    "লিডারবোর্ড এখন লোড করা যাচ্ছে না।": "The leaderboard could not be loaded right now.",
    "এখনো কেউ কুইজ শেষ করেননি — প্রথম নামটা আপনারই হোক!": "Nobody has finished the quiz yet — be the first name here!",
    "বিস্তারিত পড়ুন →": "Read details →",
    "এই মাসে কোথায় ঘুরবেন?": "Where to go this month?",
    "এই মাসের আবহাওয়া ও মৌসুম অনুযায়ী বাছাই করা জায়গা": "Places picked for this month's weather and season",
    "জেলা গাইড": "District Guide",
    "ট্রেনের তথ্য": "Train Information",
    "বাসের তথ্য": "Bus Information",
    "দর্শনীয় স্থান": "Places to See",
    "ভ্রমণ টিপস": "Travel Tips",
    "বিশ্বভ্রমণ": "World Travel",
    "পথ ডাকে, গল্প বলে।": "The road calls, stories follow.",
    "গল্পটা শুরু হোক এখান থেকে।": "Let the story begin here.",
    "৬৪ জেলার গল্প এক জায়গায়।": "Stories from all 64 districts, in one place.",
    "বাংলাদেশ ও বিশ্বভ্রমণের গল্প।": "Travel stories from Bangladesh and beyond.",
    "কোথায় যেতে চান?": "Where do you want to go?",
    "কোন জেলায় যেতে চান?": "Which district do you want to visit?",
    "কী খুঁজতে চান?": "What are you looking for?",
    "হোটেল খুঁজছেন?": "Looking for a hotel?",
    "বাসের কাউন্টার নম্বর খুঁজছেন?": "Looking for a bus counter number?",
    "ট্রেনের সময়সূচি খুঁজছেন?": "Looking for train times?",
    "সব পাবেন ভ্রমণ আর গল্পে": "Find it all on Vromon Ar Golpo",
    "নতুন গাইডের খবর পান": "Get new guide updates",
    "লোড হচ্ছে…": "Loading…",
    "নোটিফিকেশন": "Notifications",
    "সব পড়া হয়েছে": "Mark all as read",
    "এখনো কোনো নোটিফিকেশন নেই। নতুন পোস্ট বা আপডেট এলে এখানে দেখা যাবে।": "No notifications yet. New posts and updates will appear here.",
    "ব্রাউজারে নোটিফিকেশন চালু করুন": "Turn on browser notifications",
    "মেনু খুলুন": "Open menu",
    "মেনু বন্ধ করুন": "Close menu",
    "সব জেলা দেখুন →": "See all districts →",
    "আজ": "Today",
    "গতকাল": "Yesterday",
    "কার্ড তৈরি করুন": "Create card",
    "ব্যাজ দেখুন": "See badges",
    "▶ কার্ড তৈরি করুন": "▶ Create card",
    "🏅 ব্যাজ দেখুন": "🏅 See badges",
    "টুলটি ব্যবহার করুন": "Use this tool",
    "▶ টুলটি ব্যবহার করুন": "▶ Use this tool",
    "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।": "📤 Shared — tap Save Image to keep it in Photos.",
    "⬇️ ডাউনলোড হয়েছে।": "⬇️ Downloaded.",
    "📋 ক্যাপশন কপি হয়েছে।": "📋 Caption copied.",
    "📤 শেয়ার হয়েছে।": "📤 Shared.",
    "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।": "💾 Saved in this browser (account saving needs the Firebase rules published).",
    "📋 কপি হয়েছে — বন্ধুদের পাঠান।": "📋 Copied — send it to friends.",
    "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।": "📋 Copied — paste it anywhere.",
    "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি।": "💾 The data got too large — saved in this browser, not to your account.",
    "🔗 লিংক কপি হয়েছে — বন্ধুকে পাঠান।": "🔗 Link copied — send it to your friend.",
    "📋 প্ল্যান কপি হয়েছে — বন্ধুদের পাঠিয়ে দিন।": "📋 Plan copied — send it to friends.",
    "📋 প্ল্যান কপি করুন": "📋 Copy the plan",
    "⬇️ ক্যালেন্ডার ফাইল নেমেছে — খুললেই ফোনের ক্যালেন্ডারে যোগ হবে।": "⬇️ Calendar file downloaded — open it to add it to your phone calendar.",
    "✅ বৃষ্টির সম্ভাবনা কম — ঘোরার জন্য ভালো দিন হতে পারে।": "✅ Low chance of rain — it could be a good day to go out.",
    "✅ ছবি বসেছে — লোকেশন ট্যাগ দেখে ডাউনলোড করুন।": "✅ Photo placed — check the location tag and download.",
    "📤 শেয়ার শিট খুলেছে — Save Image দিলে Photos-এ যাবে।": "📤 Share sheet opened — tap Save Image to save to Photos.",
    "⬇️ লোকেশন ট্যাগ ছবি ডাউনলোড হয়েছে।": "⬇️ Location-tag photo downloaded.",
    "✅ বাজেট ঠিক পথে আছে": "✅ Your budget is on track",
    "✅ খরচ যোগ হয়েছে।": "✅ Expense added.",
    "✅ রিভিউ সেভ হয়েছে।": "✅ Review saved.",
    "✅ নোট সেভ হয়েছে (অ্যাকাউন্টেও যাবে)।": "✅ Note saved (it will go to your account too).",
    "✅ নোট এই ব্রাউজারে সেভ হয়েছে — লগইন করলে অ্যাকাউন্টেও থাকবে।": "✅ Note saved in this browser — log in and it stays in your account too.",
    "✅ গল্প সেভ হয়েছে (অ্যাকাউন্টেও যাবে)। ছবি ফোনেই থাকে।": "✅ Story saved (it will go to your account too). Your photo stays on your phone.",
    "✅ গল্প এই ব্রাউজারে সেভ হয়েছে — লগইন করলে অ্যাকাউন্টেও থাকবে। ছবি ফোনেই থাকে।": "✅ Story saved in this browser — log in and it stays in your account too. Your photo stays on your phone.",
    "✅ কপি হয়েছে": "✅ Copied",
    "📋 কপি হয়েছে।": "📋 Copied.",
    "✅ ছবি বসেছে — পোস্টার ডাউনলোড/শেয়ার করুন।": "✅ Photo placed — download/share the poster.",
    "✅ র\u200d্যাংক হালনাগাদ হয়েছে।": "✅ Rank refreshed.",
    "🔄 র\u200d্যাংক আনা হচ্ছে…": "🔄 Loading rank…",
    "📋 কপি হয়েছে — ফেসবুকে পেস্ট করুন।": "📋 Copied — paste it on Facebook.",
    "✅ ঘোরা হয়েছে": "✅ Visited",
    "➕ তালিকায় যোগ হয়েছে।": "➕ Added to the list.",
    "🔄 এই তালিকার টিক মুছে গেছে।": "🔄 This list's ticks have been cleared.",
    "🏆 সেরা ছবি": "🏆 Best photo",
    "📤 ফেরত লিংক পাঠান — বন্ধু খুললেই ভোট যোগ হবে।": "📤 Send the return link — the vote is added when your friend opens it.",
    "📋 ফেরত লিংক কপি হয়েছে — বন্ধুকে পাঠান, খুললেই ভোট যোগ হবে।": "📋 Return link copied — send it to your friend; the vote is added when opened.",
    "📤 ভোটের লিংক পাঠান — বন্ধু বেছে ফেরত লিংক পাঠালে ভোট যোগ হবে।": "📤 Send the voting link — the vote is added when your friend chooses and sends back the return link.",
    "📋 ভোটের লিংক কপি হয়েছে — বন্ধুদের পাঠান।": "📋 Voting link copied — send it to friends.",
    "🏆 সপ্তাহের সেরা": "🏆 Best of the week",
    "🗑️ মুছুন": "🗑️ Delete",
    "✅ বন্ধুর গল্প যোগ হয়েছে — পড়ে ভোট দিন।": "✅ Your friend's story was added — read it and vote.",
    "✅ গল্প এই সপ্তাহের তালিকায় যোগ হয়েছে — ভোটের লিংক বন্ধুদের পাঠান।": "✅ The story was added to this week's list — send the voting link to friends.",
    "✅ গল্প সেভ হয়েছে, তবে তারিখ এই সপ্তাহের বাইরে বলে সেরা গল্পের তালিকায় নেই।": "✅ Story saved, but its date is outside this week so it is not in the best-story list.",
    "🏆 এই সপ্তাহের সেরা ভ্রমণ গল্প কোনটা? ভোট দিন 👇": "🏆 Which is this week's best travel story? Vote 👇",
    "📋 লিংক কপি হয়েছে — বন্ধুদের পাঠান।": "📋 Link copied — send it to friends.",
    "✅ রুমে ঢুকেছেন — বন্ধুদের আমন্ত্রণ লিংক পাঠান।": "✅ You joined the room — send friends the invite link.",
    "📤 আমন্ত্রণ পাঠানো হচ্ছে…": "📤 Sending the invite…",
    "✅ আজকেরটা নেওয়া হয়েছে": "✅ Today's has been taken",
    "📤 শেয়ার হচ্ছে…": "📤 Sharing…",
    "📤 ফেরত লিংক পাঠান (ফলাফলসহ)": "📤 Send the return link (with the result)",
    "📤 বন্ধুকে চ্যালেঞ্জ পাঠান": "📤 Send the challenge to a friend",
    "⚔️ চ্যালেঞ্জ গ্রহণ করে খেলুন": "⚔️ Accept the challenge and play",
    "⚔️ বন্ধুর চ্যালেঞ্জ এসেছে — নাম লিখে খেলা শুরু করুন।": "⚔️ Your friend's challenge has arrived — write your name and start playing.",
    "⚔️ চ্যালেঞ্জ পাঠিয়ে বন্ধুকে হারান": "⚔️ Send a challenge and beat your friend",
    "⚔️ নতুন চ্যালেঞ্জ শুরু করুন": "⚔️ Start a new challenge",
    "⚔️ কার ভ্রমণ গ্রেড বেশি?": "⚔️ Whose travel grade is higher?",
    "✅ অ্যাকাউন্টে সেভ হয়েছে — অন্য ফোন/কম্পিউটারে লগইন করলেও একই গ্রেড পাবেন।": "✅ Saved to your account — log in on another phone/computer and you get the same grade.",
    "✅ শেয়ার শিট থেকে “Save Image” দিলে Photos-এ সেভ হবে।": "✅ Tap “Save Image” in the share sheet to save to Photos.",
    "✅ কার্ড ডাউনলোড হয়েছে — ফেসবুকে শেয়ার করুন!": "✅ Card downloaded — share it on Facebook!",
    "✅ শেয়ার হয়েছে!": "✅ Shared!",
    "✅ শেয়ার কার্ড ডাউনলোড হয়েছে!": "✅ Share card downloaded!",
    "✅ তুলনার লিংক কপি হয়েছে — বন্ধুকে পাঠান!": "✅ Comparison link copied — send it to your friend!",
    "✅ র\u200d্যাংক বোর্ডে যোগ হয়েছে!": "✅ Added to the rank board!",
    "✅ ডায়েরিতে সেভ হয়েছে!": "✅ Saved to the diary!",
    "✅ নোটিফিকেশন চালু — কাছের ছুটি/ট্রিপ এলে জানাব।": "✅ Notifications on — we will let you know when a holiday/trip is near.",
    "✅ অ্যাকাউন্ট থেকে সেভ করা গ্রেড আনা হয়েছে।": "✅ Your saved grade was loaded from your account.",
    "✅ ক্যাপশন কপি হয়েছে — পোস্টে পেস্ট করুন।": "✅ Caption copied — paste it in your post.",
    "ভ্রমণ সতর্কতা": "Travel warning",
    "বান্দরবানের কিছু এলাকায় এখন প্রশাসনের বাধ্যবাধকতা রয়েছে এবং সেসব জায়গায় পর্যটকদের যেতে নিরুৎসাহিত করা হচ্ছে। যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নির্দেশনা অবশ্যই যাচাই করে নিন।": "Travel to some areas of Bandarban is currently restricted by the administration, and tourists are discouraged from going there. Before you travel, please check the latest instructions from the district administration.",
    "বিস্তারিত জানতে পড়ুন:": "Read the details:",
    "বান্দরবান ভ্রমণ গাইড →": "Bandarban travel guide →",
    "বুঝেছি": "Understood",
    "এই নোটিশ দিনে একবারই দেখানো হয়।": "This notice is shown only once a day.",
    "বন্ধ করুন": "Close",
    "একটু সতর্কতা": "A quick warning",
    "লোড হচ্ছে…": "Loading…",
    "লগইন করুন": "Log in",
    "সেভ করুন": "Save",
    "বাতিল": "Cancel",
    "মুছুন": "Delete",
    "যোগ করুন": "Add",
    "কপি করুন": "Copy",
    "ডাউনলোড করুন": "Download",
    "শেয়ার করুন": "Share",
    "আবার চেষ্টা করুন": "Try again",
    "ঠিক আছে": "OK",
    "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।": "⚠️ The image could not be created. Please try again.",
    "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।": "💾 The data got too large — it is saved in this browser, not to your account. Delete some old items and it will save again.",
    "তারিখ ঠিক হয়নি": "The date is not correct",
    "মাস ঠিক হয়নি": "The month is not correct",
    "পরিষ্কার আকাশ": "Clear sky", "আংশিক মেঘলা": "Partly cloudy",
    "মেঘলা": "Cloudy", "কুয়াশা": "Fog", "হালকা বৃষ্টি": "Light rain",
    "ভারী বৃষ্টি": "Heavy rain", "বজ্রঝড়": "Thunderstorm",
    "শিলাসহ বজ্রঝড়": "Thunderstorm with hail",
    "আগেই অ্যাকাউন্ট আছে? লগইন করুন": "Already have an account? Log in",
    "আপনার নাম লিখুন।": "Please enter your name.",
    "লগইন হয়েছে — স্বাগতম!": "Logged in — welcome!",
    "বাসের রুট:": "Bus route:",
    "অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট খুলুন": "Don't have an account? Create a new account",
    "🔑 পাসওয়ার্ড বদলান": "🔑 Change password",
    "🔑 পাসওয়ার্ড সেট করুন": "🔑 Set a password",
    "নতুন পাসওয়ার্ড বসান": "Set a new password",
    "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।": "Password must be at least 6 characters.",
    "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।": "New password must be at least 6 characters.",
    "দুইবার লেখা নতুন পাসওয়ার্ড মেলেনি — আবার লিখুন।": "The two new passwords don't match — please re-enter.",
    "ইমেইল বা পাসওয়ার্ড মেলেনি। পাসওয়ার্ড মনে না থাকলে নিচে “পাসওয়ার্ড ভুলে গেছেন?” থেকে নতুন পাসওয়ার্ডের লিংক পাঠান।": "Email or password doesn't match. If you don't remember your password, send yourself a reset link from “Forgot password?” below.",
    "ইমেইল ঠিকানাটি ঠিকমতো লিখুন।": "Please enter a valid email address.",
    "ব্রাউজার Google লগইনের popup আটকে দিয়েছে।": "The browser blocked the Google login popup.",
    "Google লগইন হয়নি — আবার চেষ্টা করুন।": "Google login didn't work — please try again.",
    "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।": "No internet connection — check your connection and try again.",
    "অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।": "Too many attempts — please try again later.",
    "লগইন সার্ভিস লোড হয়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।": "The login service didn't load — check your internet connection and try again.",
    "সাইন আউট হয়েছে। এই ব্রাউজারের প্রোফাইল, প্ল্যান, ইতিহাস, ঘোরা জেলা ও ছবি মুছে দেওয়া হয়েছে।": "Signed out. This browser's profile, plans, history, visited districts and photos have been deleted.",
    "সাইন আউট হয়নি — আবার চেষ্টা করুন।": "Sign-out didn't work — please try again.",
    "প্রোফাইল": "Profile",
    "— ক্লিক করে দেখুন কী কী দেখার আছে": "— click to see what's there to visit",
    "কোথায় ঘুরবেন?": "Where to travel?",
    "মাসের সাজেশন": "suggestions for the month",
    "তালিকাভুক্ত সরকারি ছুটি শেষ — নতুন বছরের তালিকা এলে এখানে আসবে।": "The listed public holidays have ended — the new year's list will appear here when published.",
    "পরের সরকারি ছুটির কাউন্টডাউন": "Countdown to the next public holiday",
    "এই ব্রাউজারে ক্যামেরা চালু করা যাচ্ছে না — নিচে ছবি আপলোড করে কার্ড বানান।": "The camera can't be started in this browser — upload a photo below to make your card.",
    "ক্যামেরা চালু — জায়গার দিকে ধরে কার্ড ডাউনলোড করুন।": "Camera on — point it at the place and download your card.",
    "ক্যামেরার অনুমতি পাওয়া যায়নি — ছবি আপলোড করে কার্ড বানান।": "Camera permission denied — upload a photo to make your card.",
    "ছবি বসানো হয়েছে — এখন কার্ড ডাউনলোড করুন।": "Photo added — now download your card.",
    "কার্ড তৈরি করা যায়নি — আবার চেষ্টা করুন।": "The card could not be created — please try again.",
    "বাংলা ভয়েসে শোনাচ্ছে…": "Playing in a Bangla voice…",
    "এই ডিভাইসে বাংলা ভয়েস পাওয়া যায়নি, তাই ভুল উচ্চারণে পড়া হচ্ছে না।": "No Bangla voice was found on this device, so it won't be read with wrong pronunciation.",
    "অফলাইন প্যাক সেভ হচ্ছে…": "Saving the offline pack…",
    "মিল খুঁজে পাওয়া যায়নি — অন্য ছবি দিয়ে চেষ্টা করুন।": "No match found — try another photo.",
    "সবচেয়ে কাছাকাছি মিল পাওয়া জায়গাগুলো:": "Closest matching places:",
    "⛈️ বজ্রঝড়ের সম্ভাবনা আছে — খোলা জায়গা, নদী ও সমুদ্র এড়িয়ে চলুন।": "⛈️ Thunderstorms are likely — avoid open areas, rivers and the sea.",
    "আবহাওয়া আনা হচ্ছে…": "Loading weather…",
    "⏳ আবহাওয়া আনা হচ্ছে…": "⏳ Loading weather…",
    "আবহাওয়া আনা যায়নি — ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।": "Weather couldn't be loaded — check your internet and try again.",
    "🔔 অ্যালার্ট চালু করুন": "🔔 Turn alerts on",
    "🔕 অ্যালার্ট বন্ধ করুন": "🔕 Turn alerts off",
    "✓ তুলনায় আছে": "✓ In comparison",
    "＋ তুলনায় যোগ": "＋ Add to comparison",
    "এই বাজেটে হোটেল পাওয়া যায়নি — বাজেট বাড়িয়ে দেখুন।": "No hotel found within this budget — try increasing it.",
    "একসাথে সর্বোচ্চ ৩টা হোটেল তুলনা করা যাবে।": "You can compare up to 3 hotels at a time.",
    "✅ সবার হিসাব সমান — কেউ কাউকে দিতে হবে না।": "✅ Everyone is settled — nobody owes anybody.",
    "লোকেশনের অনুমতি পাওয়া যায়নি — ব্রাউজারে লোকেশন চালু করুন, অথবা ৯৯৯-এ কল করে জায়গার নাম বলুন।": "Location permission denied — enable location in your browser, or call 999 and tell them the place name.",
    "গোল্ডেন আওয়ার:": "Golden hour:",
    "দিনের দৈর্ঘ্য প্রায়": "Day length about",
    "সূর্যোদয়ের বাকি": "Time until sunrise",
    "সূর্যাস্তের বাকি": "Time until sunset",
    "🌙 আজকের সূর্যাস্ত হয়ে গেছে": "🌙 Today's sunset has passed",
    "সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ — এখন সেখানে যাওয়ার পরিকল্পনা করবেন না।": "Sajek is currently closed to tourists — do not plan a trip there now.",
    "ডেক ভাড়া আনুমানিক": "Deck fare approx.",
    "কেবিন ভাড়া (লঞ্চভেদে):": "Cabin fare (varies by launch):",
    "🏖️ সামনের লম্বা ছুটি (শুক্র-শনিসহ)": "🏖️ Upcoming long holiday (including Fri–Sat)",
    "এই সপ্তাহের থিম:": "This week's theme:",
    "❤️ ভোট দিয়েছেন": "❤️ You voted", "🤍 ভোট দিন": "🤍 Vote",
    "জেলা গাইড দেখে পছন্দের জায়গা বেছে নিন": "Check the district guide and pick places you like",
    "খরচের খাত": "Cost item", "কীভাবে ধরা": "How estimated",
    "🔴 খুব ভিড় হতে পারে": "🔴 May be very crowded",
    "🟠 মোটামুটি ভিড় হতে পারে": "🟠 May be moderately crowded",
    "🟡 হালকা ভিড় হতে পারে": "🟡 May be lightly crowded",
    "🟢 তুলনামূলক ফাঁকা থাকতে পারে": "🟢 Likely relatively empty",
    "বিশেষ কোনো ভিড়ের কারণ পাওয়া যায়নি।": "No special crowd reason found.",
    "গেলে যা দেখবেন": "What you'll see there",
    "ছবি তৈরি — ফিল্টার বেছে ডাউনলোড করুন। ছবি সার্ভারে যায়নি।": "Image ready — pick a filter and download. Your photo was not sent to any server.",
    "🎉 দারুণ মিল — একসাথে প্ল্যান করা যায়!": "🎉 Great match — you can plan together!",
    "🤔 মিল কম — জায়গা বা তারিখ বদলে আবার দেখুন।": "🤔 Low match — change the place or date and check again.",
    "নতুন রুম বানান অথবা বন্ধুর দেওয়া রুম কোড বসিয়ে যোগ দিন।": "Create a new room, or join with a room code from your friend.",
    "এখনো কোনো মেসেজ নেই — প্রথম মেসেজটা আপনিই পাঠান! 👋": "No messages yet — send the first one! 👋",
    "⚠️ চ্যাট এখন চালু হয়নি — Firebase-এ নতুন নিয়ম Publish হলে কাজ করবে।": "⚠️ Chat isn't enabled yet — it will work once the new Firebase rules are published.",
    "সঠিক রুম কোড বসান (কমপক্ষে ৪ অক্ষর)।": "Enter a valid room code (at least 4 characters).",
    "মেসেজ পাঠাতে আগে লগইন করুন।": "Log in first to send a message.",
    "সর্বোচ্চ লেভেলে পৌঁছে গেছেন — অভিনন্দন! 🎉": "You've reached the highest level — congratulations! 🎉",
    "🚨 বাজেট শেষ/পেরিয়ে গেছে": "🚨 Budget used up / exceeded",
    "⚠️ বাজেট প্রায় শেষ — সাবধানে খরচ করুন": "⚠️ Budget almost finished — spend carefully",
    "এখনো খরচ যোগ করা হয়নি — হোটেল, বাস, খাবার একে একে যোগ করুন।": "No expenses added yet — add hotel, bus, food one by one.",
    "খরচের নাম ও টাকার পরিমাণ দুটোই দিন।": "Enter both the expense name and amount.",
    "এখনো কোনো রিভিউ নেই — নিজের বা বন্ধুর অভিজ্ঞতা লিখে রাখুন।": "No reviews yet — write down your own or a friend's experience.",
    "একই জেলা — অন্য গন্তব্য বেছে নিন।": "Same district — choose a different destination.",
    "⚠️ সাজেক এখন পর্যটকদের জন্য বন্ধ (জেলা প্রশাসনের নোটিশ) — যাওয়ার আগে যাচাই করুন।": "⚠️ Sajek is currently closed to tourists (district administration notice) — verify before travelling.",
    "⚠️ রুমা, থানচি ও রোয়াংছড়িতে পর্যটক যাওয়া নিষেধ আছে — যাওয়ার আগে জেলা প্রশাসনের নোটিশ যাচাই করুন।": "⚠️ Tourist travel to Ruma, Thanchi and Roangchhari is prohibited — check the district administration notice before travelling.",
    "পথে পড়তে পারে:": "May fall on the way:",
    "এখনো কোনো ট্রিপ নোট নেই — উপরে লিখে সেভ করুন।": "No trip notes yet — write above and save.",
    "এখনো কোনো গল্প সেভ নেই — উপরে নিজের কথায় লিখে সেভ করুন।": "No saved stories yet — write in your own words above and save.",
    "আমার বাংলাদেশ র‍্যাংক": "My Bangladesh rank",
    "চ্যালেঞ্জ লিংক পাঠান — বন্ধু নিজের গ্রেড দিলেই তুলনা হবে": "Send the challenge link — the comparison happens when your friend enters their grade",
    "আজকের মুড:": "Today's mood:",
    "এই সপ্তাহের লিগ": "This week's league",
    "লগইন করে কুইজ খেললেই লিগে নাম উঠবে": "Log in and play the quiz to enter the league",
    "আমার ভ্রমণ উইশলিস্ট": "My travel wishlist",
    "পছন্দের ক্যাপশন বাছুন": "Choose a caption you like",
    "🔀 নতুন ক্যাপশন": "🔀 New caption",
    "🔁 আবার খেলুন": "🔁 Play again", "➡️ পরের প্রশ্ন": "➡️ Next question",
    "ভ্রমণের ধরন বাছুন": "Choose your trip type",
    "গোছানো হয়েছে": "Packed",
    "🎉 সব গোছানো শেষ — এবার রওনা!": "🎉 Everything is packed — time to set off!",
    "আগে জিনিসের নাম লিখুন।": "Enter the item name first.",
    "❤️ আপনার ভোট": "❤️ Your vote", "মোট ভোট": "Total votes",
    "ℹ️ এই ভোট আগেই যোগ হয়েছে।": "ℹ️ This vote was already added.",
    "এই সপ্তাহের সেরা গল্প": "This week's best story",
    "এই সপ্তাহে এখনো কোনো গল্প নেই।": "No stories this week yet.",
    "🇧🇩 বাংলাদেশ ভ্রমণ পাসপোর্ট": "🇧🇩 Bangladesh Travel Passport",
    "এখনো কোনো স্ট্যাম্প নেই — নিচে জেলা বেছে প্রথম স্ট্যাম্প যোগ করুন…": "No stamps yet — pick a district below to add your first stamp…",
    "পাসপোর্ট শেয়ার করুন": "Share passport",
    "এখনো কোনো ব্যাজ সংগ্রহ হয়নি…": "No badges collected yet…",
    "সংগ্রহ শেয়ার করুন": "Share collection",
    "⏳ বন্ধুর খেলার অপেক্ষায়": "⏳ Waiting for your friend to play",
    "🤝 ড্র — দুজনেই সমান!": "🤝 Draw — you're both equal!",
    "⚠️ প্রশ্ন লোড হয়নি, পেজটি আবার খুলুন।": "⚠️ Questions didn't load — reopen the page.",
    "❌ ভুল।": "❌ Wrong.",
    "💼 কর্মদিবস — ওই দিন সরকারি ছুটি নেই": "💼 Working day — no public holiday that day",
    "কোথা থেকে যাবেন, বাজেট আর হাতে সময় — তিনটাই বসান।": "Enter all three: where you'll start from, your budget, and time in hand.",
    "বাজেটের মধ্যে": "Within budget", "বাজেটের কাছাকাছি": "Close to budget",
    "এই বাজেটে মিলল না": "Not possible in this budget",
    "🔀 আরেকবার সাজান": "🔀 Shuffle again",
    "📤 সাজেশন শেয়ার করুন": "📤 Share suggestions",
    "দিন অনুযায়ী যা যা দেখবেন": "What to see, day by day",
    "থাকার অপশন (আনুমানিক ভাড়াসহ)": "Stay options (with approximate fares)",
    "ডেটা লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।": "Data couldn't be loaded — check your internet connection and try again.",
    "কতজন যাবেন": "How many people", "কয়দিন থাকবেন": "How many days",
    "যাওয়ার সাজেশন": "Travel suggestion",
    "স্থানীয় বাস — বাসস্ট্যান্ডে যাচাই করুন": "Local bus — verify at the bus stand",
    "তথ্য লোড হয়নি — ইন্টারনেট যাচাই করে আবার খুলুন।": "Information didn't load — check your internet and reopen.",
    "রুট পছন্দ করুন বা ট্রেনের নাম লিখুন — শুধু ওই রুটের ট্রেন দেখাবে।": "Choose a route or type a train name — only trains on that route will show.",
    "কাউন্টার নম্বর জানা নেই — কাউন্টারে খোঁজ নিন": "Counter number unknown — ask at the counter",
    "দুটি জায়গা একই হয়ে গেছে — আলাদা দুটি জায়গা পছন্দ করুন।": "Both places are the same — choose two different places.",
    "হোটেলের তালিকা লোড করা যায়নি।": "The hotel list couldn't be loaded.",
    "💰 ভাড়া জানতে কল করুন": "💰 Call to know the fare",
    "⚠️ সাজেক বন্ধ — বুকিং/অগ্রিম পাঠাবেন না": "⚠️ Sajek is closed — do not book or send advance payment",
    "এই খোঁজে কোনো হোটেল পাওয়া যায়নি। বাজেট বা জেলা বদলে দেখুন।": "No hotel found for this search. Try changing the budget or district.",
    "এখন তাপমাত্রা": "Temperature now", "আর্দ্রতা": "Humidity",
    "বাতাসের গতি": "Wind speed", "আজ বৃষ্টির সম্ভাবনা": "Chance of rain today",
    "জরুরি সেবা ৯৯৯": "Emergency service 999",
    "পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্স — ২৪ ঘণ্টা, বিনা খরচে": "Police, fire service and ambulance — 24 hours, free of charge",
    "নম্বরে চাপলেই ফোন হবে": "Tap the number to call",
    "জায়গা, হোটেল, ট্রেন, বাস বা যেকোনো শব্দ লিখে খুঁজুন — বাংলা, English বা Banglish-এ।": "Search by place, hotel, train, bus or any word — in Bangla, English or Banglish.",
    "আপনি খুঁজেছেন —": "You searched for —",
    "যেকোনো স্টেশন": "Any station",
    "জেলা, উপজেলা/থানা বা জায়গার নাম লিখুন — বাংলা / English / Banglish": "Type a district, upazila/thana or place name — Bangla / English / Banglish",
    "কিছু পাওয়া যায়নি — বানান বদলে লিখুন": "Nothing found — try a different spelling",
    "এই ব্রাউজারে সেভ আছে — লগইন করলে অ্যাকাউন্টে সেভ থাকবে, সব ডিভাইসে পাবেন।": "Saved in this browser — log in to save it to your account and get it on all devices.",
    "সর্বোচ্চ গ্রেড A+ — অভিনন্দন! 🎉": "Highest grade A+ — congratulations! 🎉",
    "ঘোরা হয়েছে — টিক তুলুন": "Visited — untick",
    "ঘুরেছি — টিক দিন": "I've visited — tick",
    "এখনো কোনো জায়গায় টিক দেননি — বাকি তালিকা থেকে ঘোরা জায়গায় টিক দিন।": "You haven't ticked any place yet — tick visited places from the remaining list.",
    "কার্ডের ধরন বেছে নিন": "Choose a card type",
    "💾 আমার কার্ড হিস্ট্রি": "💾 My card history",
    "এখনো কোনো কার্ড সেভ হয়নি।": "No cards saved yet.",
    "🔐 লগইন করলে সবার গ্লোবাল স্কোরের লিডারবোর্ড দেখতে পাবেন।": "🔐 Log in to see everyone's global-score leaderboard.",
    "প্রথম খেলা শেষ করলেই গ্লোবাল স্কোর এখানে উঠবে।": "Your global score will appear here after your first finished game.",
    "❌ হলো না। সঠিক উত্তর:": "❌ Not right. Correct answer:",
    "🎲 নতুন প্রশ্নে আবার খেলুন": "🎲 Play again with new questions",
    "এখনো কোনো জায়গা সেভ করা হয়নি।": "No places saved yet.",
    "এখনো কুইজ খেলেননি — খেললেই আপনার সব স্কোর এখানে সেভ থাকবে।": "You haven't played the quiz yet — all your scores will be saved here once you play.",
    "✅ এই ব্রাউজারে সেভ হয়েছে। অ্যাকাউন্টে সিঙ্ক হয়নি — আবার চেষ্টা করুন।": "✅ Saved in this browser. Not synced to your account — please try again.",
    "⚠️ নিজের লেখা/ছবি ও প্রকাশের অনুমতির ঘরে টিক দিন।": "⚠️ Tick the box confirming the writing/photos are your own and you permit publication.",
    "✅ লেখা কপি হয়েছে। এবার ফেসবুক গ্রুপে বা ইমেইলে পেস্ট করে, ছবি সংযুক্ত করে পাঠান।": "✅ Text copied. Now paste it in the Facebook group or an email, attach photos and send.",
    "⚠️ সঠিক ইমেইল ঠিকানা লিখুন — উত্তর এই ঠিকানাতেই যাবে।": "⚠️ Enter a correct email address — the reply will go to this address.",
    "✅ ধন্যবাদ! আপনার বার্তা পাঠানো হয়েছে — উত্তর আপনার ইমেইলেই যাবে।": "✅ Thank you! Your message has been sent — the reply will come to your email.",
    "🧭 লোড হচ্ছে…": "🧭 Loading…",
    "এই জেলায় এখনো ছবি যোগ হয়নি।": "No photos have been added for this district yet.",
    "দাম জায়গাভেদে বদলায় — কেনার আগে দোকানে যাচাই করে নিন": "Prices vary by place — verify at the shop before buying",
    "কোনো জায়গা মিলল না — অন্য নামে খুঁজে দেখুন।": "No place matched — try another name.",
    "🧳 আমার ট্রিপ প্ল্যান দেখুন": "🧳 See my trip plan",
    "জেলার দর্শনীয় স্থান, যাতায়াত, থাকা-খাওয়া আর খরচের হিসাবসহ পূর্ণাঙ্গ গাইড পড়ুন।": "Read the full guide with the district's sights, transport, stay, food and cost estimates.",
    "মাঝের কাউন্টার:": "Intermediate counter:",
    "লাইক": "Like",
    "আপনার মন্তব্য (ঐচ্ছিক)": "Your comment (optional)",
    "ছোট করে মন্তব্য লিখুন…": "Write a short comment…",
    "মন্তব্যসহ রেটিং সেভ করুন": "Save rating with comment",
    "আমার ট্রাভেল পাসপোর্ট": "My Travel Passport",
    "৬৪ জেলা সম্পূর্ণ! 🏆": "All 64 districts complete! 🏆",
    "ভ্রমণ করি • গল্প লিখি • স্মৃতি গড়ি": "Travel • Write stories • Make memories",
    "বাংলাদেশের খাবারের মানচিত্র — জেলায় ক্লিক করলে সেই জেলার বিখ্যাত খাবার খুলবে": "Food map of Bangladesh — click a district to open its famous foods",
    "বাংলাদেশের পর্যটন ম্যাপ — দর্শনীয় স্থানের পিনে চাপ দিন": "Tourism map of Bangladesh — tap a sight's pin",
    "জেলার ছবি মুছে ফেলবেন?": "Delete this district photo?",
    "সত্যিই আপনার অ্যাকাউন্ট ও সেভ করা সব তথ্য (ট্রিপ প্ল্যান, ঘোরা জেলা) মুছে ফেলবেন? এটা ফিরিয়ে আনা যাবে না।": "Really delete your account and all saved data (trip plans, visited districts)? This cannot be undone.",
    "রবি": "Sun", "সোম": "Mon", "মঙ্গল": "Tue", "বুধ": "Wed",
    "বৃহস্পতি": "Thu", "শুক্র": "Fri", "শনি": "Sat",
    "মার্চে": "In March", "এপ্রিলে": "In April", "মে মাসে": "In May",
    "জুনে": "In June", "আগস্টে": "In August", "সেপ্টেম্বরে": "In September",
    "অক্টোবরে": "In October", "নভেম্বরে": "In November", "ডিসেম্বরে": "In December",
    "সাজেক": "Sajek", "সেন্ট মার্টিন": "Saint Martin", "সুন্দরবন": "Sundarbans",
    "শ্রীমঙ্গল": "Sreemangal", "কুয়াকাটা": "Kuakata", "জাফলং": "Jaflong",
    "টাঙ্গুয়ার হাওর": "Tanguar Haor", "রাঙামাটি": "Rangamati",
    "ভারত": "India", "শ্রীলঙ্কা": "Sri Lanka", "থাইল্যান্ড": "Thailand",
    "মালয়েশিয়া": "Malaysia", "সিঙ্গাপুর": "Singapore",
    "সংযুক্ত আরব আমিরাত": "United Arab Emirates", "সৌদি আরব": "Saudi Arabia",
    "চীন": "China", "যুক্তরাজ্য": "United Kingdom",
    "যুক্তরাষ্ট্র": "United States", "অস্ট্রেলিয়া": "Australia"

  };

  // Longer phrases first; only UI wording, never place/person names.
  var PHRASES = [
    ["টি ফলাফল পাওয়া গেছে", " results found"],
    ["টি ফলাফল দেখুন", " results"],
    ["সব ", "All "],
    ["দিন বাকি", "days to go"],
    ["আর ", ""],
    ["দিন পরে", "days later"],
    ["দিন ছুটি", "holiday days"],
    ["দিন টানা", "days in a row"],
    ["সালের ছুটির ক্যালেন্ডার", " Holiday Calendar"],
    ["স্টপেজে নামলে কী কী দেখবেন", " — what to see if you get off here"],
    ["স্টপেজে নামলে", " — if you get off here"],
    ["জেলা গাইড", "District Guide"],
    ["পয়েন্ট", "points"],
    ["খেলা", "games"],
    ["সেরা ", "Best "],
    ["নতুন পোস্ট:", "New post:"],
    ["ভ্রমণ আর গল্পে", "on Vromon Ar Golpo"],
    ["ভ্রমণ আর গল্প", "Vromon Ar Golpo"],
    ["ছবি:", "Photo:"],
    ["বিভাগের সব পোস্ট", "all posts in the division"],
    ["বিভাগ", "Division"],
    ["টি জেলার গাইড ও সব পোস্ট", "district guides and all posts"],
    ["টি জেলা", "districts"],
    ["দিন আগে", "days ago"],
    ["সময়সূচি", "timetable"],
    ["কাউন্টার নম্বর", "counter number"],
    ["এই ব্রাউজারে সেভ আছে", "saved in this browser"],
    ["এই ব্রাউজারে সেভ থাকে", "is saved in this browser"],
    ["লগইন করলে অ্যাকাউন্টেও সেভ হবে", "log in and it is saved to your account too"],
    ["লগইন করলে অ্যাকাউন্টেও থাকবে", "log in and it stays in your account too"],
    ["অ্যাকাউন্টে সেভ হয়েছে", "saved to your account"],
    ["ছবি ফোনেই থাকে", "your photo stays on your phone"],
    ["ছবি ফোনেই থাকবে", "your photo stays on your phone"],
    ["কপি হয়েছে", "copied"],
    ["ডাউনলোড হয়েছে", "downloaded"],
    ["শেয়ার হয়েছে", "shared"],
    ["সেভ হয়েছে", "saved"],
    ["যোগ হয়েছে", "added"],
    ["বন্ধুদের পাঠান", "send it to friends"],
    ["বন্ধুকে পাঠান", "send it to your friend"],
    ["ফেসবুকে শেয়ার করুন", "share it on Facebook"],
    ["আনুমানিক খরচ", "approximate cost"],
    ["আনুমানিক", "approximate"],
    ["যাচাই করে নিন", "please verify"],
    ["যাচাই করুন", "please verify"],
    ["লগইন ছাড়াই", "without logging in"],
    ["লগইন করলে", "when you log in"],
    ["লগইন থাকলে", "when logged in"],
    ["আবার চেষ্টা করুন", "try again"],
    ["পাওয়া যায়নি", "not found"],
    ["খালি আছে", "is empty"],
    ["বেছে নিন", "choose"],
    ["বাছুন", "choose"],
    ["দেখুন", "see"],
    ["পাঠান", "send"]
  ];

  var BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  function latinDigits(s) {
    return s.replace(/[০-৯]/g, function (d) { return BN_DIGITS.indexOf(d); });
  }
  function hasBangla(s) { return /[\u0980-\u09ff]/.test(s); }

  function translate(s) {
    var trimmed = s.trim();
    if (EXACT[trimmed]) return s.replace(trimmed, EXACT[trimmed]);
    if (!hasBangla(s)) return s;
    var out = s, changed = false;
    PATTERNS.forEach(function (p) {
      if (p[0].test(out)) { out = out.replace(p[0], p[1]); changed = true; }
      p[0].lastIndex = 0;
    });
    for (var i = 0; i < PHRASES.length; i++) {
      if (out.indexOf(PHRASES[i][0]) !== -1) {
        out = out.split(PHRASES[i][0]).join(PHRASES[i][1]);
        changed = true;
      }
    }
    if (hasBangla(out)) {
      out = out.replace(/[\u0980-\u09ff]+/g, translitWord);
      changed = true;
    }
    out = out.split("৳").join("Tk ");
    if (changed) out = latinDigits(out);
    return out;
  }


  // শূন্য বাংলা (2026-12-26): অভিধানে না থাকা JS-তৈরি লেখা/নাম
  // transliteration-এ English অক্ষরে — জায়গা/অপারেটরের নাম পড়া যায়।
  var CONS = {"ক":"k","খ":"kh","গ":"g","ঘ":"gh","ঙ":"ng","চ":"ch","ছ":"chh","জ":"j","ঝ":"jh","ঞ":"n","ট":"t","ঠ":"th","ড":"d","ঢ":"dh","ণ":"n","ত":"t","থ":"th","দ":"d","ধ":"dh","ন":"n","প":"p","ফ":"f","ব":"b","ভ":"bh","ম":"m","য":"j","র":"r","ল":"l","শ":"sh","ষ":"sh","স":"s","হ":"h","ড়":"r","ঢ়":"rh","য়":"y","ৎ":"t"};
  var VOW = {"অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","ঋ":"ri","এ":"e","ঐ":"oi","ও":"o","ঔ":"ou"};
  var SIGN = {"া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ৃ":"ri","ে":"e","ৈ":"oi","ো":"o","ৌ":"ou"};
  var WORD = {"অক্টোবর": "October", "অগ্রিম": "advance", "অটোরিকশা": "auto-rickshaw", "অথবা": "or", "অনুমতি": "permission", "অনুযায়ী": "by", "অনুসারে": "according to", "অনেক": "many", "অন্য": "other", "অপারেটর": "operator", "অফিসিয়াল": "official", "অবশ্যই": "of course", "অবস্থান": "location", "অভিনন্দন": "congratulations", "অ্যাকাউন্ট": "account", "অ্যান্ড": "and", "আউট": "out", "আগস্ট": "August", "আগাম": "advance", "আগামী": "next", "আগামীকাল": "tomorrow", "আগে": "before", "আগেই": "beforehand", "আগের": "previous", "আছে": "is", "আজ": "today", "আট": "eight", "আনুমানিক": "approximate", "আন্তঃনগর": "intercity", "আপডেট": "update", "আপনার": "your", "আপনি": "you", "আবহাওয়া": "weather", "আবাসিক": "residential", "আমরা": "we", "আমাদের": "our", "আমার": "my", "আমি": "I", "আর": "and", "আরও": "more", "আলাদা": "separate", "আশেপাশে": "around", "আসন": "seat", "আসন্ন": "upcoming", "আসবেন": "will come", "আসলে": "actually", "আসা": "coming", "ইংরেজি": "English", "ইউজার": "user", "ইউজারের": "of the user", "ইকোনমি": "economy", "ইতিহাস": "history", "ইন": "in", "ইন্টারন্যাশনাল": "International", "উচিত": "should", "উত্তর": "north", "উপজেলা": "upazila", "উপর": "on", "উপরে": "above", "উপায়": "way", "এই": "this", "এক": "one", "একই": "same", "একজন": "one person", "একবার": "once", "এক্সপ্রেস": "Express", "এখন": "now", "এখানে": "here", "এন্টারপ্রাইজ": "Enterprise", "এপ্রিল": "April", "এবং": "and", "এলাকা": "area", "এলাকায়": "in the area", "এলাকার": "of the area", "এসি": "AC", "ও": "and", "ওই": "that", "ওঠা": "boarding", "কক্সবাজার": "Cox's Bazar", "কখন": "when", "কখনও": "sometimes", "কখনো": "sometimes", "কঠিন": "difficult", "কত": "how much", "কতদিন": "how many days", "কপি": "copy", "কম": "less", "কমিউটার": "commuter", "করতে": "to do", "করবেন": "will do", "করলে": "if you do", "করলেই": "once done", "করা": "doing", "করার": "of doing", "করুন": "do", "করে": "by doing", "কল": "call", "কাউন্টার": "counter", "কাউন্টারে": "at the counter", "কাছাকাছি": "nearby", "কাছে": "near", "কাছেই": "nearby", "কাছের": "nearby", "কার": "whose", "কারণ": "because", "কারণে": "because of", "কার্ড": "card", "কাল": "tomorrow", "কিংবা": "or", "কিছু": "some", "কিনা": "whether", "কিন্তু": "but", "কিভাবে": "how", "কিলোমিটার": "kilometres", "কিশোরগঞ্জ": "Kishoreganj", "কী": "what", "কীভাবে": "how", "কুইজ": "quiz", "কুড়িগ্রাম": "Kurigram", "কুমিল্লা": "Cumilla", "কুষ্টিয়া": "Kushtia", "কৃতজ্ঞতা": "credit", "কেন": "why", "কেনা": "buying", "কেনার": "to buy", "কেমন": "how", "কোচ": "Coach", "কোথায়": "where", "কোন": "which", "ক্যালকুলেটর": "calculator", "ক্রমে": "in order", "ক্ষেত্রে": "in case", "খবর": "news", "খরচ": "cost", "খরচসহ": "with cost", "খাওয়া": "eating", "খাওয়ার": "of eating", "খাগড়াছড়ি": "Khagrachhari", "খাবার": "food", "খাবারের": "of food", "খারাপ": "bad", "খুঁজছেন": "are looking for", "খুঁজতে": "to look for", "খুব": "very", "খুলনা": "Khulna", "খেলা": "game", "খোলা": "open", "গত": "last", "গতকাল": "yesterday", "গরম": "hot", "গল্প": "story", "গাইড": "guide", "গাইবান্ধা": "Gaibandha", "গাজীপুর": "Gazipur", "গাড়ি": "car", "গুরুত্বপূর্ণ": "important", "গেলে": "if you go", "গোপালগঞ্জ": "Gopalganj", "গ্রাম": "village", "গ্রামে": "in the village", "গ্রুপ": "group", "গ্রেড": "grade", "গ্র্যান্ড": "Grand", "ঘণ্টা": "hours", "ঘন": "frequent", "ঘাট": "ghat", "ঘুরবেন": "will travel", "ঘুরে": "touring", "ঘোরা": "visited", "চট্টগ্রাম": "Chattogram", "চলতি": "current", "চলা": "running", "চা": "tea", "চাঁদপুর": "Chandpur", "চাঁপাইনবাবগঞ্জ": "Chapainawabganj", "চাইলে": "if you want", "চাওয়া": "wanting", "চান": "want", "চার": "four", "চুয়াডাঙ্গা": "Chuadanga", "চেক": "check", "ছড়ানো": "spread", "ছবি": "photo", "ছবি:": "Photo:", "ছবির": "of the photo", "ছয়": "six", "ছাড়া": "without", "ছাড়ার": "of departure", "ছাড়ে": "departs", "ছুটি": "holiday", "ছুটির": "of holiday", "ছোট": "small", "জনপ্রতি": "per person", "জনপ্রিয়": "popular", "জন্য": "for", "জন্যে": "for", "জয়পুরহাট": "Joypurhat", "জরুরি": "emergency", "জাতীয়": "national", "জাদুঘর": "museum", "জানতে": "to know", "জানা": "knowing", "জানুন": "know", "জানুয়ারি": "January", "জামালপুর": "Jamalpur", "জায়গা": "place", "জায়গায়": "at the place", "জায়গার": "of the place", "জুন": "June", "জুলাই": "July", "জেলা": "district", "জেলায়": "in the district", "জেলার": "of the district", "ঝালকাঠি": "Jhalokathi", "ঝিনাইদহ": "Jhenaidah", "টাইমজোন": "timezone", "টাকা": "taka", "টাকা।": "taka.", "টাকায়": "in taka", "টাঙ্গাইল": "Tangail", "টার্মিনাল": "terminal", "টিক": "tick", "টিকিট": "ticket", "টিপস": "tips", "টুল": "tool", "টেকনাফ": "Teknaf", "ট্রান্সপোর্ট": "Transport", "ট্রাভেলস": "Travels", "ট্রেন": "train", "ট্রেনে": "on the train", "ট্রেনের": "of the train", "ঠাকুরগাঁও": "Thakurgaon", "ঠান্ডা": "cold", "ঠিক": "right", "ঠিকানা": "address", "ডাউনলোড": "download", "ডিসেম্বর": "December", "ঢাকা": "Dhaka", "ঢাকায়": "in Dhaka", "তথ্য": "information", "তবে": "but", "তাদের": "their", "তারা": "they", "তারিখ": "date", "তালিকা": "list", "তালিকায়": "in the list", "তাহলে": "then", "তিন": "three", "তৃতীয়": "third", "তেঁতুলিয়া": "Tetulia", "থাকবে": "will stay", "থাকলে": "if there is", "থাকা": "staying", "থাকার": "of staying", "থাকে": "stays", "থামা": "stopping", "থেকে": "from", "দক্ষিণ": "south", "দরকার": "needed", "দর্শনীয়": "sightseeing", "দশ": "ten", "দাম": "price", "দিক": "direction", "দিকে": "towards", "দিন": "day", "দিনভিত্তিক": "day-by-day", "দিনাজপুর": "Dinajpur", "দিনে": "in the day", "দিনের": "of the day", "দুই": "two", "দুজন": "two people", "দুপুর": "noon", "দুপুরে": "at noon", "দূরত্ব": "distance", "দূরে": "far", "দেওয়া": "giving", "দেখতে": "to see", "দেখবেন": "will see", "দেখা": "seen", "দেখার": "to see", "দেখুন": "see", "দেখে": "seeing", "দেশ": "country", "দেশের": "of the country", "দোকানে": "at the shop", "দ্বারা": "by", "দ্বিতীয়": "second", "দ্বীপ": "island", "দ্রুত": "fast", "ধন্যবাদ": "thank you", "ধরে": "along", "ধীরে": "slowly", "নওগাঁ": "Naogaon", "নড়াইল": "Narail", "নতুন": "new", "নদী": "river", "নদীতে": "in the river", "নন": "non", "নভেম্বর": "November", "নম্বর": "number", "নম্বরে": "on the number", "নয়": "nine", "নরসিংদী": "Narsingdi", "না": "not", "নাটোর": "Natore", "নাম": "name", "নামসহ": "with name", "নামা": "getting down", "নামার": "of getting down", "নামে": "named", "নারায়ণগঞ্জ": "Narayanganj", "নিচ": "below", "নিচে": "below", "নিজে": "yourself", "নিজের": "own", "নিন": "take", "নিয়ম": "rules", "নিরাপত্তা": "safety", "নিরাপদ": "safe", "নির্দেশ": "notice", "নির্দেশনা": "instructions", "নিশ্চয়ই": "certainly", "নিশ্চিত": "confirm", "নিষেধাজ্ঞা": "restriction", "নীলফামারী": "Nilphamari", "নেই": "is not", "নেওয়া": "taking", "নেত্রকোণা": "Netrokona", "নেত্রকোনা": "Netrokona", "নোটিফিকেশন": "notification", "নোটিশ": "notice", "নোয়াখালী": "Noakhali", "নৌকা": "boat", "নৌকায়": "on the boat", "পছন্দ": "choice", "পঞ্চগড়": "Panchagarh", "পটুয়াখালী": "Patuakhali", "পড়া": "reading", "পড়ুন": "read", "পড়ে": "read", "পথ": "way", "পথে": "on the way", "পয়েন্ট": "points", "পরবর্তী": "next", "পরিকল্পনা": "plan", "পরিচিত": "known", "পরিবহন": "Paribahan", "পরিবার": "family", "পরিষেবা": "service", "পরে": "after", "পরের": "next", "পর্যটক": "tourist", "পর্যটকদের": "for tourists", "পর্যটন": "tourism", "পর্যন্ত": "to", "পশ্চিম": "west", "পাঁচ": "five", "পাওয়া": "getting", "পাঠান": "send", "পানি": "water", "পাবনা": "Pabna", "পাবেন": "will get", "পারবেন": "can", "পারা": "can", "পারে": "can", "পারেন": "can", "পার্ক": "park", "পাশে": "beside", "পাসওয়ার্ড": "password", "পাহাড়": "hill", "পাহাড়ি": "hilly", "পাহাড়ে": "in the hills", "পিরোজপুর": "Pirojpur", "পুরোনো": "old", "পূর্ণ": "full", "পূর্ব": "east", "পেছনে": "behind", "পেজে": "on the page", "পোস্ট": "post", "প্রকাশ": "published", "প্রতি": "per", "প্রতিজন": "per person", "প্রতিটি": "each", "প্রতিদিন": "daily", "প্রতিদিনের": "daily", "প্রতিবছর": "every year", "প্রতিমাসে": "every month", "প্রথম": "first", "প্রথমবার": "first time", "প্রবেশ": "entry", "প্রয়োজন": "necessary", "প্রশাসন": "administration", "প্রশাসনের": "of the administration", "প্রান্ত": "end", "প্রায়": "about", "প্রায়ই": "often", "প্রিভিউ": "preview", "প্রোফাইল": "profile", "প্ল্যান": "plan", "ফরিদপুর": "Faridpur", "ফি": "fee", "ফেনী": "Feni", "ফেব্রুয়ারি": "February", "ফোন": "phone", "ফোনে": "by phone", "বগুড়া": "Bogura", "বছর": "year", "বড়": "big", "বদলাতে": "change", "বদলাতে পারে": "may change", "বন": "forest", "বনে": "in the forest", "বন্ধ": "close", "বন্ধু": "friend", "বন্ধের": "of closure", "বরগুনা": "Barguna", "বরাবর": "along", "বরিশাল": "Barishal", "বর্তমান": "current", "বর্ষা": "monsoon", "বলা": "saying", "বলে": "saying", "বা": "or", "বাংলা": "Bangla", "বাংলাদেশ": "Bangladesh", "বাংলাদেশে": "in Bangladesh", "বাংলাদেশের": "of Bangladesh", "বাইক": "bike", "বাইকে": "by bike", "বাইরে": "outside", "বাকিগুলোর": "of the rest", "বাগান": "garden", "বাগেরহাট": "Bagerhat", "বাছুন": "choose", "বাজার": "market", "বাজারে": "in the market", "বাজেট": "budget", "বানান": "spelling", "বান্দরবান": "Bandarban", "বার্ষিক": "annual", "বাস": "bus", "বাসে": "on the bus", "বাসের": "of the bus", "বাহির": "outside", "বিকেল": "afternoon", "বিকেলে": "in the afternoon", "বিখ্যাত": "famous", "বিজনেস": "business", "বিপদ": "danger", "বিভাগ": "division", "বিমানবন্দর": "airport", "বিশেষ": "special", "বিশেষভাবে": "especially", "বিস্তারিত": "details", "বুক": "book", "বুকিং": "booking", "বুধবার": "Wednesday", "বৃষ্টি": "rain", "বৃহস্পতিবার": "Thursday", "বেচা": "selling", "বেছে": "choose", "বের": "out", "বেশি": "more", "ব্যবহার": "use", "ব্যবহার করুন": "use", "ব্যাজ": "badge", "ব্রাহ্মণবাড়িয়া": "Brahmanbaria", "ভাড়া": "rent", "ভালো": "good", "ভিতর": "inside", "ভিত্তিতে": "based on", "ভিসা": "visa", "ভেতরে": "inside", "ভোর": "dawn", "ভোরে": "at dawn", "ভোলা": "Bhola", "ভ্রমণ": "travel", "ভ্রমণ আর গল্প": "Vromon Ar Golpo", "ভ্রমণ আর গল্পে": "on Vromon Ar Golpo", "ভ্রমণের": "of travel", "মঙ্গলবার": "Tuesday", "মধ্য": "central", "মধ্যে": "among", "মনে": "in mind", "মন্দির": "temple", "ময়মনসিংহ": "Mymensingh", "মসজিদ": "mosque", "মাগুরা": "Magura", "মাঝখানে": "in the middle", "মাঝপথে": "midway", "মাদারীপুর": "Madaripur", "মাধ্যমে": "through", "মানচিত্র": "map", "মানিকগঞ্জ": "Manikganj", "মানুষ": "people", "মার্চ": "March", "মাস": "month", "মিটার": "metres", "মিনিট": "minutes", "মিলিয়ে": "matching", "মিষ্টি": "sweets", "মুন্সীগঞ্জ": "Munshiganj", "মূল": "main", "মূলত": "mainly", "মে": "May", "মেইল": "mail", "মেলা": "fair", "মেহেরপুর": "Meherpur", "মৌলভীবাজার": "Moulvibazar", "মৌসুম": "season", "মৌসুমে": "in the season", "ম্যাপ": "map", "যদি": "if", "যশোর": "Jashore", "যা": "what", "যাওয়া": "going", "যাওয়ার": "of going", "যাচাই": "verify", "যাতায়াত": "transport", "যাত্রা": "journey", "যাত্রার": "of the journey", "যাবে": "will go", "যাবেন": "will go", "যায়": "goes", "যেতে": "to go", "যোগ": "add", "যোগাযোগ": "contact", "রংপুর": "Rangpur", "রবিবার": "Sunday", "রাখুন": "keep", "রাঙ্গামাটি": "Rangamati", "রাজধানী": "capital", "রাজবাড়ী": "Rajbari", "রাজশাহী": "Rajshahi", "রাত": "night", "রাতে": "at night", "রাতের": "of the night", "রাস্তা": "road", "রাস্তায়": "on the road", "রিকশা": "rickshaw", "রিসোর্ট": "resort", "রুট": "route", "রুটভেদে": "depending on the route", "রুটে": "on the route", "রুম": "room", "রুমের": "of the room", "রোদ": "sunshine", "লক্ষ্মীপুর": "Lakshmipur", "লগইন": "login", "লঞ্চ": "launch", "লঞ্চে": "on the launch", "লাইন": "Line", "লাইসেন্স": "licence", "লাগবে": "will take", "লাগা": "taking", "লাগে": "takes", "লালমনিরহাট": "Lalmonirhat", "লিংক": "link", "লিখুন": "write", "লেক": "lake", "লেখা": "writing", "লোড": "loading", "শনিবার": "Saturday", "শরীয়তপুর": "Shariatpur", "শহর": "city", "শহরে": "in the city", "শহরের": "of the city", "শিখুন": "learn", "শিশু": "children", "শীত": "winter", "শীতে": "in winter", "শুক্রবার": "Friday", "শুধু": "only", "শুভেচ্ছা": "greetings", "শুরু": "start", "শেয়ার": "share", "শেরপুর": "Sherpur", "শেষ": "end", "শোনা": "listening", "সকাল": "morning", "সকালে": "in the morning", "সঙ্গে": "with", "সঠিক": "correct", "সতর্কতা": "warning", "সত্যি": "really", "সন্ধ্যা": "evening", "সন্ধ্যায়": "in the evening", "সপ্তাহ": "week", "সব": "all", "সবগুলোতে": "in all", "সবসময়": "always", "সবাই": "everyone", "সময়": "time", "সময়সূচী": "timetable", "সময়ে": "at the time", "সময়ের": "of the time", "সমুদ্র": "sea", "সমুদ্রে": "in the sea", "সম্পর্কে": "about", "সম্ভব": "possible", "সম্ভবত": "probably", "সম্মাননা": "honour", "সরকার": "government", "সরকারি": "government", "সরাসরি": "direct", "সর্বশেষ": "latest", "সহজ": "easy", "সাজানো": "arranged", "সাত": "seven", "সাতক্ষীরা": "Satkhira", "সাথে": "with", "সাধারণ": "general", "সাধারণত": "usually", "সাধারণভাবে": "generally", "সাপ্তাহিক": "weekly", "সাবধান": "careful", "সামনে": "in front", "সাম্প্রতিক": "recent", "সারা": "whole", "সার্টিফিকেট": "certificate", "সার্ভিস": "Service", "সিএনজি": "CNG", "সিরাজগঞ্জ": "Sirajganj", "সিলেট": "Sylhet", "সুনামগঞ্জ": "Sunamganj", "সুন্দর": "beautiful", "সুবিধা": "facilities", "সূত্র": "source", "সূর্যাস্ত": "sunset", "সূর্যোদয়": "sunrise", "সে": "he/she", "সেকেন্ড": "seconds", "সেখানে": "there", "সেতু": "bridge", "সেপ্টেম্বর": "September", "সেভ": "save", "সেরা": "best", "সৈকত": "beach", "সোমবার": "Monday", "স্কোর": "score", "স্টপেজ": "stops", "স্টেশন": "station", "স্টেশনে": "at the station", "স্থান": "place", "স্বাগতম": "welcome", "স্বীকৃত": "recognized", "স্লিপার": "sleeper", "হওয়া": "being", "হওয়ার": "of being", "হচ্ছে": "is happening", "হতে": "from", "হতে পারে": "may be", "হবিগঞ্জ": "Habiganj", "হবে": "will be", "হয়": "is", "হয়তো": "maybe", "হয়ে": "via", "হয়েছে": "has been", "হলে": "if", "হাওর": "haor", "হাজার": "thousand", "হাট": "market", "হিসাব": "calculation", "হেল্পলাইন": "helpline", "হোটেল": "hotel", "হোটেলে": "at the hotel", "হোটেলের": "of the hotel"};

  Object.assign(WORD, {"ফিল্টার": "filter", "ক্যাটাগরি": "category", "ক্যালেন্ডার": "calendar", "ক্যালেন্ডারের": "calendar", "ফেসবুক": "Facebook", "ফেসবুকে": "on Facebook", "ফেসবুকের": "Facebook", "পরদিন": "next day", "যেমন": "e.g.", "ঐচ্ছিক": "optional", "শান্ত": "peaceful", "জনপদ": "region", "ধরন": "type", "ঋতু": "season", "শ্রেণি": "class", "শ্রেণী": "class", "হটলাইন": "hotline", "স্টাইল": "style", "কাস্টম": "custom", "থিম": "theme", "লেআউট": "layout", "চ্যালেঞ্জ": "challenge", "ম্যাপে": "on the map", "অনলাইন": "online", "অনলাইনে": "online", "পাসপোর্ট": "passport", "প্ল্যানার": "planner", "প্ল্যানারে": "in the planner", "স্ট্যাম্প": "stamp", "ইমেইল": "email", "ইমেইলে": "by email", "ওয়েবসাইট": "website", "ওয়েবসাইটে": "on the website", "ওয়েবসাইটের": "website", "ক্যাফে": "café", "হোমপেজ": "Homepage", "সার্চ": "Search", "অনুসন্ধান": "Search", "পোস্টার": "poster", "টাইটেল": "title", "লোকেশন": "location", "ডিজাইন": "design", "কম্পিউটারে": "on your computer", "সার্ভারে": "to a server", "আপলোড": "uploaded", "লাইভ": "Live", "কপিরাইটমুক্ত": "copyright-free", "ক্রেডিট": "credit", "ড্রাফট": "draft", "সেটআপ": "setup", "সিলেক্ট": "select", "লিডারবোর্ড": "leaderboard", "রিমাইন্ডার": "reminder", "ডায়েরি": "diary", "সিঙ্গেল": "single", "ডাবল": "double", "কেবিন": "cabin", "কেবিনের": "cabin", "ফ্লাইট": "flight", "এজেন্ট": "agent", "পারমিট": "permit", "অন-অ্যারাইভাল": "on-arrival", "ট্রিপ": "trip", "ট্রিপে": "on the trip", "রেলওয়ে": "Railway", "রেলওয়ের": "Railway", "রেজিস্টার": "register", "রিফান্ড": "refund", "চেয়ার": "chair", "বার্থ": "berth", "স্যাটেলাইট": "satellite", "ট্যুরিস্ট": "Tourist", "পুলিশ": "Police", "ফায়ার": "Fire", "সিভিল": "Civil", "ডিফেন্স": "Defence", "কোস্ট": "Coast", "গার্ড": "Guard", "চাইল্ড": "Child", "প্রিমিয়াম": "premium", "বোর্ডিং": "boarding", "এয়ারকন্ডিশন্ড": "air-conditioned", "ডিলাক্স": "Deluxe", "সুপার": "Super", "ইম্পেরিয়াল": "Imperial", "ন্যাশনাল": "National", "প্যারাডাইস": "Paradise", "হেরিটেজ": "Heritage", "সেভেন": "Seven", "সিটি": "City", "বন্ধন": "Bondhon", "ভিআইপি": "VIP", "এক্সক্লুসিভ": "Exclusive", "মেঘালয়": "Meghalaya", "লাক্সারি": "Luxury", "কমফোর্ট": "Comfort", "সেঞ্চুরি": "Century", "স্পেশাল": "Special", "মিয়ামি": "Miami", "এসপি": "SP", "বিআইডব্লিউটিএ": "BIWTA", "দুদক": "Anti-Corruption Commission", "অ্যাডমিন": "Admin", "প্যানেল": "Panel", "ফর্ম": "form", "ফর্মটি": "the form", "পূরণ": "fill in", "মাছ": "fish", "মাংস": "meat", "ফল": "fruit", "ফলের": "fruit", "দোকান": "shop", "রেস্টুরেন্ট": "restaurant", "রেস্টুরেন্টে": "in restaurants", "হাট": "haat", "হাটে": "in the haat", "চায়ের": "tea", "খেজুরের": "date-palm", "গুড়": "jaggery", "গরুর": "beef", "গরু": "cow", "সাতকরা": "satkara", "চুইঝাল": "chuijhal", "গলদা": "giant freshwater", "চিংড়ি": "prawn", "মধু": "honey", "আম": "mango", "তরমুজ": "watermelon", "আমড়া": "hog plum", "লটকন": "lotkon", "বাঁশকরল": "bamboo shoots", "পাজন": "pajon", "শুঁটকি": "dried fish", "সামুদ্রিক": "sea", "হ্রদের": "lake", "নারকেল": "coconut", "নাড়ু": "naru", "মহিষের": "buffalo-milk", "দই": "curd", "কাঁচা": "raw", "দুধের": "milk", "স্বাদ": "taste", "শীতকাল": "winter", "শীতকালে": "in winter", "গ্রীষ্ম": "summer", "গ্রীষ্মে": "in summer", "বর্ষায়": "in the monsoon", "বর্ষাকাল": "monsoon", "বসন্ত": "spring", "শরৎ": "autumn", "শরতে": "in autumn", "পনির": "cheese", "প্যারা": "pera", "মণ্ডা": "monda", "সন্দেশ": "sondesh", "পেয়ারা": "guava", "ছানা": "chhana", "রসগোল্লা": "rosogolla", "চমচম": "chomchom", "পোড়াবাড়ির": "Porabari", "অষ্টগ্রামের": "Ashtagram", "বিক্রমপুরের": "Bikrampur", "মুক্তাগাছার": "Muktagachha", "ডোমারের": "Domar", "ভীমরুলির": "Bhimruli", "স্বরূপকাঠির": "Swarupkathi", "খন্দলের": "Khondol", "বালিশের": "pillow-shaped", "আকারের": "sized", "রসের": "syrup", "রঙের": "colour", "সমতলের": "plain-land", "গৌরনদীর": "Gouranadi", "ভারত": "India", "থাইল্যান্ড": "Thailand", "মালয়েশিয়া": "Malaysia", "ইন্দোনেশিয়া": "Indonesia", "মালদ্বীপ": "Maldives", "শ্রীলঙ্কা": "Sri Lanka", "তুরস্ক": "Türkiye", "ভিয়েতনাম": "Vietnam", "চীন": "China", "মিশর": "Egypt", "সিঙ্গাপুর": "Singapore", "ব্যাংকক": "Bangkok", "পাতায়া": "Pattaya", "ফুকেট": "Phuket", "কুয়ালালামপুর": "Kuala Lumpur", "কলম্বো": "Colombo", "ইস্তাম্বুল": "Istanbul", "কাঠমান্ডু": "Kathmandu", "নাগরকোট": "Nagarkot", "চিতওয়ান": "Chitwan", "দেনপাসার": "Denpasar", "মক্কা": "Makkah", "মদিনা": "Madinah", "জেদ্দা": "Jeddah", "রিয়াদ": "Riyadh", "আলউলা": "AlUla", "থিম্পু": "Thimphu", "টাইগার্স": "Tiger's", "নেস্ট": "Nest", "পাস": "Pass", "অন্যান্য": "Other", "অঞ্চল": "region", "কম্বো": "combo", "বিশ্ব": "world", "শুষ্ক": "dry", "অনুমোদিত": "authorised", "ওমরাহ": "Umrah", "শর্তসাপেক্ষ": "conditional", "শর্তে": "conditionally", "অনুমোদন": "approval", "ভুটান": "Bhutan", "নেপাল": "Nepal", "পাকিস্তান": "Pakistan", "জাপান": "Japan", "যুক্তরাজ্য": "United Kingdom", "যুক্তরাষ্ট্র": "United States", "কানাডা": "Canada", "অস্ট্রেলিয়া": "Australia", "স্বাস্থ্য": "Health", "বাতায়ন": "Portal", "দুর্যোগ": "disaster", "দুর্যোগের": "disaster", "বার্তা": "warning", "নারী": "women", "নির্যাতন": "violence", "প্রতিরোধ": "prevention", "সহায়তা": "help", "নৌপথ": "waterways", "আইনি": "legal", "সেবা": "service", "সেবার": "service", "আক্রান্ত": "affected", "আহত": "injured", "অবস্থা": "condition", "ফিরতি": "return", "চার্জ": "charge", "প্রাণঘাতী": "life-threatening", "বিপদে": "in danger", "পাঠানোর": "sending", "প্রকাশে": "in publication", "কৃতিত্ব": "credit", "দেব": "will give", "অন্যের": "someone else's", "গ্রুপে": "in the group", "যাচাইয়ের": "verification", "সম্পাদনার": "editing", "তোলা": "taken", "খালি": "blank", "রাখলে": "if left blank", "কমপক্ষে": "at least", "অক্ষর": "characters", "ভুলে": "forgotten", "গেছেন": "have", "সম্পূর্ণ": "complete", "মোট": "total", "লড়াই": "battle", "কতজন": "how many people", "কবে": "when", "কতটা": "how much", "কয়টি": "how many", "কয়টা": "how many", "দিয়ে": "with", "এমন": "such", "মতো": "like", "সবার": "everyone's", "পুরো": "whole", "বাকি": "remaining", "একসাথে": "together", "নজরে": "at a glance", "তুলনা": "comparison", "তুলনার": "comparison", "শিরোনাম": "title", "রঙ": "colour", "ছায়া": "shadow", "ছায়ার": "shadow", "মেজাজ": "mood", "বসান": "add", "বসালে": "when added", "মুছে": "delete", "ফেলুন": "", "খুলবে": "will open", "পাঠানো": "sending", "রাখবেন": "keep", "নেবেন": "take", "ঘুরেছেন": "have visited", "চিহ্ন": "symbol", "মাসের": "month", "বামে": "left", "ডানে": "right", "সোয়াইপ": "swipe", "চাঁদ": "moon", "ওপর": "on", "নির্ভরশীল": "dependent", "পরিসংখ্যান": "statistics", "দিনপঞ্জি": "calendar", "গ্রেডিং": "grading", "সিস্টেম": "system", "ব্যাকগ্রাউন্ড": "background", "মাসিক": "monthly", "র‍্যাংক": "rank", "ফন্ট": "font", "লেখার": "writing", "বদলান": "change", "নমুনা": "sample", "স্বাভাবিক": "usual", "সাময়িক": "temporarily", "পূর্বাঞ্চল": "Eastern region", "পশ্চিমাঞ্চল": "Western region", "ফার্স্ট": "First", "সিট": "Seat", "সাড়ে": "half past", "লম্বা": "long", "কাটব": "buy", "কাটা": "buying", "পেজ": "page", "উল্টে": "swap", "পেমেন্ট": "payment", "হস্তান্তরযোগ্য": "non-transferable", "ক্যাম্পিং": "camping", "সবচেয়ে": "most", "উপযুক্ত": "suitable", "কতক্ষণ": "how long", "বিঃদ্রঃ": "Note:", "আনুষঙ্গিক": "related", "সবকিছু": "everything", "বদলে": "change", "পরিবর্তিত": "changed", "বেলা": "daytime", "নরম": "soft", "আলোয়": "in the light", "ভারসাম্যপূর্ণ": "balanced", "ভিড়": "crowd", "সহনীয়": "bearable", "আবার": "again", "মিটিয়ে": "settle", "অটো": "auto", "কেল্লা": "Fort", "মঞ্জিল": "Manzil", "গম্বুজ": "Dome", "মাজার": "shrine", "স্বর্ণমন্দির": "Golden Temple", "মেঘলা": "Meghla", "খুঁজলে": "if you search", "খুঁজলেও": "even if you search", "গাইডেই": "in this guide", "হাতিরঝিল": "Hatirjheel", "সৈকতে": "on the beach", "কুয়াশায়": "in fog", "মোড়া": "wrapped", "স্বচ্ছ": "clear", "শীতেই": "in winter", "ফুলের": "flower", "রাজ্য": "kingdom", "কাজের": "useful", "তাঁবু": "tent", "ভাড়া": "fare", "কিনবেন": "will buy", "নাকি": "or", "গিয়ার": "gear", "দল": "group", "নারীদের": "women's", "একদম": "absolutely", "করবেন": "will do", "খাজা": "khaja", "তিলের": "sesame", "পণ্য": "product", "তৈরি": "made", "গঠন": "texture", "আসল": "real", "চেনার": "recognising", "কুলফি": "kulfi", "মালাই": "malai", "গরমে": "in the heat", "ঠান্ডা": "cold", "দিনভিত্তিক": "day-by-day", "ব্যবহারিক": "practical", "মন্দির": "temple", "বৌদ্ধ": "Buddhist", "বিহার": "monastery", "ঐতিহাসিক": "historic", "তাজমহল": "Taj Mahal", "বাংলার": "Bengal's", "কুষ্টিয়ার": "Kushtia's", "ঢাকার": "Dhaka", "আশেপাশে": "near", "পিকনিক": "picnic", "স্পট": "spots", "একবারে": "in one trip", "জেলা": "district", "ঘুরে": "touring", "আসা": "coming", "ভ্যালি": "Valley", "বিকল্প": "alternatives", "কোথায়": "where", "খাওয়া-দাওয়া": "Food and drink", "আন্তর্জাতিক": "International", "বিমানবন্দর": "airport", "বিমানবন্দরে": "at the airport", "অভ্যন্তরীণ": "domestic", "নিয়মিত": "regular", "মানে": "means", "গিয়ে": "going", "কাগজপত্র": "documents", "গোপনীয়তা": "privacy", "ব্রিজ": "Bridge", "সংখ্যায়": "in numbers", "জনপ্রিয়": "popular", "ট্রেকগুলো": "treks", "চেকপোস্ট": "checkpoint", "প্রস্তুতি": "preparation", "জেলাভিত্তিক": "district-wise", "আদব": "etiquette", "দর্শনার্থী": "visitors", "ঢুকতে": "enter", "মেরিন": "Marine", "ড্রাইভে": "Drive", "নৌভ্রমণের": "boat trip", "হিজরি": "Hijri", "আষাঢ়": "Asharh", "ভাদ্র": "Bhadra", "আশ্বিন": "Ashwin", "কার্তিক": "Kartik", "অগ্রহায়ণ": "Agrahayan", "পৌষ": "Poush", "মাঘ": "Magh", "চৈত্র": "Chaitra", "হুইল": "wheel", "জুম": "zoom", "ড্র্যাগে": "drag", "সরান": "move", "ক্লিক": "click", "করলেই": "when clicked", "দাম": "price", "জায়গাভেদে": "by place", "বদলায়": "varies", "কেনার": "buying", "দোকানে": "at the shop", "মানচিত্রে": "on the map", "দেখুন": "see", "খাবার": "food", "মানচিত্র": "map", "উত্তরের": "northern", "হোস্ট": "host", "গ্লোবাল": "global", "মুড": "mood", "ভোট": "vote", "ক্যাপশন": "caption", "উইশলিস্ট": "wishlist", "লেভেল": "level", "রিভিউ": "review", "আর্দ্রতা": "humidity", "অনুভূত": "feels like", "কিমি/ঘণ্টা": "km/h", "সাজেক": "Sajek"});
  function translitWord(w) {
    if (WORD[w]) return WORD[w];
    var SUFFIX = [["গুলোতে"," in the"],["গুলোর"," of the"],["গুলো",""],["টিতে"," in the"],["টির"," of the"],["টি",""],["টাতে"," in the"],["টার"," of the"],["টা",""],["দেরকে"," to them"],["দের"," of them"],["কে"," to"],["এর"," of"],["তে"," in"],["য়ে"," in"],["য়"," in"],["সহ"," with"],["থেকে"," from"],["দিয়ে"," by"],["করে"," by"],["রা",""],["ও"," also"],["ই",""],["র"," of"]];
    for (var si = 0; si < SUFFIX.length; si++) {
      var suf = SUFFIX[si][0];
      if (w.length > suf.length + 1 && w.slice(-suf.length) === suf) {
        var stem = w.slice(0, -suf.length);
        if (WORD[stem]) return WORD[stem] + SUFFIX[si][1];
      }
    }
    var out = "", i = 0, n = w.length;
    while (i < n) {
      var ch = w[i];
      if ((ch === "ড" || ch === "ঢ" || ch === "য") && w[i + 1] === "়") {
        var base = ch === "ড" ? "r" : ch === "ঢ" ? "rh" : "y";
        i += 2;
        if (w[i] === "্") { out += base; i++; continue; }
        if (SIGN[w[i]]) { out += base + SIGN[w[i]]; i++; continue; }
        out += i >= n ? base : base + "o"; continue;
      }
      if (CONS[ch]) {
        var b = CONS[ch]; i++;
        if (w[i] === "্") { out += b; i++; continue; }
        if (SIGN[w[i]]) { out += b + SIGN[w[i]]; i++; continue; }
        out += i >= n ? b : b + "o"; continue;
      }
      if (VOW[ch]) { out += VOW[ch]; i++; continue; }
      if (ch === "ং") { out += "ng"; i++; continue; }
      if (ch === "ঃ") { out += "h"; i++; continue; }
      if (ch === "ঁ") { out += "n"; i++; continue; }
      if (SIGN[ch]) { out += SIGN[ch]; i++; continue; }
      if (BN_DIGITS.indexOf(ch) !== -1) { out += BN_DIGITS.indexOf(ch); i++; continue; }
      i++;
    }
    return out ? out.charAt(0).toUpperCase() + out.slice(1) : out;
  }
  var PATTERNS = [
    [/রুট পছন্দ করুন বা বাসের নাম লিখুন — শুধু ওই রুটের বাস দেখাবে।/g, "Choose a route or type a bus name — only buses on that route will show."],
    [/আরও বাসের রুট দেখুন ↓/g, "See more bus routes ↓"],
    [/টি রুট পাওয়া গেছে/g, " routes found"],
    [/মোট /g, "Total "], [/টি রুট/g, " routes"],
    [/\(দেখাচ্ছে /g, "(showing "], [/টি\)/g, ")"],
    [/নম্বর লোড হয়নি — ইন্টারনেট যাচাই করে আবার খুলুন।/g, "Numbers could not load — check your internet and open again."],
    [/এই পথে সরাসরি বাসের রুট আমাদের তালিকায় নেই।/g, "We have no direct bus route on this path in our list."],
    [/অন্য নাম, জেলা বা বাসের নাম দিয়ে খুঁজুন \(বাংলা, English বা Banglish — যেকোনোভাবে\)।/g, "Search with another name, district or bus name."],
        [/প্রোফাইল/g, "Profile"],
    [/💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।/g, "💾 The data got too large — it is saved in this browser, not to your account. Delete some old items and it will save again."],
    [/☁️ (.+?) আপনার অ্যাকাউন্টে সেভ আছে।/g, "☁️ $1 is saved to your account."],
    [/💾 (.+?) এই ব্রাউজারে সেভ আছে \(অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে\)।/g, "💾 $1 is saved in this browser (account saving needs the Firebase rules to be published)."],
    [/☁️ লগইন করা আছে — (.+?) অ্যাকাউন্টেও সেভ হবে।/g, "☁️ You are logged in — $1 will also be saved to your account."],
    [/([০-৯\d]+)টি ফলাফল পাওয়া গেছে/g, "$1 results found"],
    [/আর ([০-৯\d]+) দিন বাকি/g, "$1 days to go"],
    [/([০-৯\d]+) দিন পরে/g, "in $1 days"],
    [/([০-৯\d]+) দিন ছুটি/g, "$1 holiday days"],
    [/([০-৯\d]+) দিন টানা/g, "$1 days in a row"],
    [/([০-৯\d]+) সালের ছুটির ক্যালেন্ডার/g, "$1 Holiday Calendar"],
    [/” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দ বা জায়গার নাম দিয়ে খুঁজে দেখুন।/g, "” — nothing found. Try another word or place name."],
    [/আমি ভ্রমণ আর গল্পের কুইজে ([০-৯\d]+)টির মধ্যে ([০-৯\d]+)টি ঠিক করেছি! প্রতিবার নতুন প্রশ্ন — আপনি কয়টি পারবেন\?/g, "I got $2 out of $1 right in the Vromon Ar Golpo quiz! New questions every time — how many can you get?"]
  ];

  var busy = false;
  function translateNode(node) {
    if (!node || busy) return;
    if (node.nodeType === 3) {
      var parent = node.parentElement;
      if (!parent || parent.closest("script,style,textarea,.notranslate,[translate='no']")) return;
      var next = translate(node.nodeValue);
      if (next !== node.nodeValue) {
        busy = true;
        node.nodeValue = next;
        busy = false;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    if (node.closest && node.closest("script,style,.notranslate,[translate='no']")) return;
    if (node.tagName === "IMG") {
      var src = node.getAttribute("src") || "";
      if (src.indexOf("logo-transparent") !== -1 &&
          src.indexOf("logo-english") === -1) {
        node.setAttribute("src",
          src.replace("logo-transparent", "logo-english-transparent"));
      }
    }
    ["placeholder", "aria-label", "title"].forEach(function (attr) {
      var v = node.getAttribute && node.getAttribute(attr);
      if (v && hasBangla(v)) {
        var nv = translate(v);
        if (nv !== v) node.setAttribute(attr, nv);
      }
    });
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    var texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(translateNode);
    if (node.querySelectorAll) {
      // Nested logo (popup overlay added as one div) — swap to English logo
      node.querySelectorAll("img").forEach(function (img) {
        var s = img.getAttribute("src") || "";
        if (s.indexOf("logo-transparent") !== -1 &&
            s.indexOf("logo-english") === -1) {
          img.setAttribute("src",
            s.replace("logo-transparent", "logo-english-transparent"));
        }
        var a = img.getAttribute("alt");
        if (a && hasBangla(a)) img.setAttribute("alt", translate(a));
      });
      node.querySelectorAll("[placeholder],[aria-label],[title]").forEach(function (el) {
        ["placeholder", "aria-label", "title"].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (v && hasBangla(v)) {
            var nv = translate(v);
            if (nv !== v) el.setAttribute(attr, nv);
          }
        });
      });
    }
  }

  function start() {
    translateNode(document.body);
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.type === "characterData") translateNode(m.target);
        m.addedNodes.forEach(translateNode);
      });
    });
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
