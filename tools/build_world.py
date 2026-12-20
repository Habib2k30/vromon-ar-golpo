#!/usr/bin/env python3
# বিশ্বভ্রমণ পেজ (world.html) — বাংলাদেশ থেকে জনপ্রিয় ১৬ দেশ + কম্বো ট্রিপ।
# ভিসা তথ্য: ২০২৬-এর ডিসেম্বরে একাধিক সূত্রে (সংবাদ/ভিসা-গাইড) মিলিয়ে নেওয়া সাধারণ ধারণা;
# প্রতিটি কার্ডেই "ভিসার নিয়ম বদলাতে পারে, দূতাবাস/অফিসিয়াল সাইটে যাচাই করুন" সতর্কতা আছে।
# বাজেট আনুমানিক (জনপ্রতি, বিমান+হোটেল+খাওয়া, ৪–৫ দিন) — যাচাই করে নিতে বলা হয়েছে।
# কার্ডের ছবি: প্রতিটি দেশের বিস্তারিত পোস্টের Commons কভার (ক্রেডিট পোস্টের ভেতরে, থাম্বনেইলে নয়)।
# অ্যাডমিনে "বিশ্বভ্রমণ" ক্যাটাগরির পোস্ট হলে build_posts.py এই পেজে নিজে নিজে বসিয়ে দেয়।
import html, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, SITE, ORG, header, footer, seo_tags, breadcrumb_ld, card_img_url

BN = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
def bn(n): return str(n).translate(BN)

VISA_NOTE = "ভিসার নিয়ম বদলাতে পারে — আবেদনের আগে দূতাবাস/অফিসিয়াল সাইটে যাচাই করুন।"
BUDGET_NOTE = "আনুমানিক বাজেট (জনপ্রতি, বিমান ভাড়া + হোটেল + খাওয়া, ৪–৫ দিন) — মৌসুম ও অফারভেদে বদলায়, বুকিংয়ের আগে যাচাই করুন।"

# (দেশ, ইংরেজি, ইমোজি, অঞ্চল, ভিসা-ধরন, ভিসা-ব্যাজ, ভিসা বিস্তারিত, বিখ্যাত জায়গা, সেরা সময়,
#  আনুমানিক বাজেট, ঢাকা থেকে ফ্লাইট, পরিচিতি)
# অঞ্চল: asia / middleeast / other ; ভিসা-ধরন: arrival / evisa / visa
COUNTRIES = [
 ("ভারত","India","🇮🇳","asia","visa","🛂 ভিসা লাগে (IVAC)",
  "বাংলাদেশিদের জন্য ই-ভিসা নয় — IVAC কেন্দ্রে স্টিকার ভিসার আবেদন করতে হয়। দীর্ঘ বিরতির পর ২০২৬ সালের জুন থেকে পর্যটন ভিসার আবেদন আবার চালু হয়েছে বলে সংবাদে এসেছে; কোন কেন্দ্রে আবেদন নেওয়া হচ্ছে তা যাচাই করুন।",
  "কলকাতা, দার্জিলিং, দিল্লি, আগ্রার তাজমহল, জয়পুর, কাশ্মীর, কেরালা",
  "অক্টোবর–মার্চ (পাহাড়ে এপ্রিল–জুনও ভালো)", "৳২৫,০০০–৪৫,০০০",
  "কলকাতা প্রায় ১ ঘণ্টা, দিল্লি প্রায় ২.৫–৩ ঘণ্টা",
  "সবচেয়ে কাছের বিদেশ — কম খরচে পাহাড়, ইতিহাস আর খাবারের বিশাল বৈচিত্র্য। প্রথম বিদেশ ভ্রমণের জন্য অনেকেরই প্রথম পছন্দ।"),
 ("নেপাল","Nepal","🇳🇵","asia","arrival","✅ অন-অ্যারাইভাল ভিসা",
  "বাংলাদেশি পর্যটকদের জন্য পৌঁছে ভিসা (ভিসা অন অ্যারাইভাল) পাওয়া যায়; সার্কভুক্ত দেশের নাগরিক হিসেবে বছরে প্রথমবার নির্দিষ্ট মেয়াদের জন্য ফি ছাড়ের সুবিধা থাকতে পারে — বর্তমান নিয়ম যাচাই করুন।",
  "কাঠমান্ডু, পোখারা, নাগরকোট, চিতওয়ান, লুম্বিনী",
  "অক্টোবর–নভেম্বর ও মার্চ–এপ্রিল (পরিষ্কার আকাশে হিমালয়)", "৳৩৫,০০০–৫৫,০০০",
  "ঢাকা–কাঠমান্ডু প্রায় ১.৫ ঘণ্টা",
  "হিমালয়ের দেশ — পোখারার ফেওয়া লেক থেকে অন্নপূর্ণার দৃশ্য আর কাঠমান্ডুর প্রাচীন মন্দির-শহর। কম বাজেটে পাহাড় দেখার সেরা সুযোগ।"),
 ("ভুটান","Bhutan","🇧🇹","asia","arrival","✅ অন-অ্যারাইভাল/অনলাইন পারমিট",
  "বাংলাদেশিদের জন্য আগাম অনলাইনে বা পৌঁছে ভিসা/প্রবেশ অনুমতির ব্যবস্থা আছে; সঙ্গে প্রতিদিনের টেকসই উন্নয়ন ফি (SDF) দিতে হয় — বাংলাদেশিদের জন্য ছাড়ের হার থাকতে পারে, বর্তমান ফি যাচাই করুন। অনুমোদিত গাইড নেওয়া বাধ্যতামূলক হতে পারে।",
  "থিম্পু, পারো (টাইগার্স নেস্ট), পুনাখা, দোচুলা পাস",
  "মার্চ–মে ও সেপ্টেম্বর–নভেম্বর", "৳৬০,০০০–৯০,০০০",
  "ঢাকা–পারো প্রায় ১ ঘণ্টা",
  "শান্ত পাহাড়ি রাজ্য — মেঘের ওপরে টাইগার্স নেস্ট মঠ আর পরিষ্কার-পরিচ্ছন্ন শহর। খরচ তুলনামূলক বেশি, অভিজ্ঞতা একদম আলাদা।"),
 ("থাইল্যান্ড","Thailand","🇹🇭","asia","evisa","💻 ই-ভিসা",
  "বাংলাদেশি সাধারণ পাসপোর্টে ভিসা-মুক্ত বা অন-অ্যারাইভাল নয় — যাওয়ার আগেই অফিসিয়াল থাই ই-ভিসা পোর্টালে আবেদন করে অনুমোদন নিতে হয়।",
  "ব্যাংকক, পাতায়া, ফুকেট, ক্রাবি, চিয়াং মাই",
  "নভেম্বর–ফেব্রুয়ারি (শুষ্ক ও তুলনামূলক ঠান্ডা)", "৳৫৫,০০০–৮৫,০০০",
  "ঢাকা–ব্যাংকক প্রায় ২.৫–৩ ঘণ্টা",
  "বাংলাদেশিদের সবচেয়ে জনপ্রিয় বিদেশ গন্তব্যের একটি — সৈকত, দ্বীপ, কেনাকাটা আর খাবার, সবই তুলনামূলক সাশ্রয়ী।"),
 ("মালয়েশিয়া","Malaysia","🇲🇾","asia","evisa","💻 ই-ভিসা (eVISA)",
  "যাওয়ার আগেই মালয়েশিয়ার অফিসিয়াল eVISA পোর্টালে আবেদন করতে হয়; পৌঁছানোর আগে ডিজিটাল অ্যারাইভাল কার্ড পূরণের নিয়মও আছে — সর্বশেষ নিয়ম যাচাই করুন।",
  "কুয়ালালামপুর, ল্যাংকাউই, পেনাং, গেন্টিং হাইল্যান্ডস, মালাক্কা",
  "সারা বছরই যাওয়া যায়; ডিসেম্বর–ফেব্রুয়ারি তুলনামূলক শুষ্ক", "৳৫৫,০০০–৮০,০০০",
  "ঢাকা–কুয়ালালামপুর প্রায় ৪ ঘণ্টা",
  "পেট্রোনাস টুইন টাওয়ারের শহর, ল্যাংকাউইয়ের দ্বীপ আর হালাল খাবারের সহজলভ্যতা — পরিবার নিয়ে যাওয়ার জন্য আরামদায়ক।"),
 ("সিঙ্গাপুর","Singapore","🇸🇬","asia","visa","🛂 ভিসা লাগে (অনুমোদিত এজেন্ট)",
  "বাংলাদেশিদের আগাম ভিসা লাগে — সাধারণত সিঙ্গাপুর হাইকমিশনের অনুমোদিত ভিসা এজেন্টের মাধ্যমে আবেদন করতে হয়; যাওয়ার আগে SG Arrival Card পূরণের নিয়ম আছে।",
  "মেরিনা বে, গার্ডেনস বাই দ্য বে, সেন্টোসা, ইউনিভার্সাল স্টুডিওস, অর্চার্ড রোড",
  "সারা বছর; ফেব্রুয়ারি–এপ্রিল তুলনামূলক শুষ্ক", "৳৮০,০০০–১,২০,০০০",
  "ঢাকা–সিঙ্গাপুর প্রায় ৪.৫ ঘণ্টা",
  "ছোট্ট শহর-দেশ, কিন্তু দেখার জিনিসে ভরপুর — পরিষ্কার, নিরাপদ আর নিয়মকানুনে কড়া। খরচ এশিয়ার মধ্যে তুলনামূলক বেশি।"),
 ("ইন্দোনেশিয়া (বালি)","Indonesia (Bali)","🇮🇩","asia","evisa","💻 ই-ভিসা",
  "বাংলাদেশিদের আগাম ই-ভিসা লাগে; আবেদনে স্থানীয় গ্যারান্টর/স্পনসরের প্রয়োজন হতে পারে বলে অনেকেই অনুমোদিত এজেন্সির মাধ্যমে আবেদন করেন — বর্তমান পদ্ধতি যাচাই করুন।",
  "বালি (উবুদ, কুটা, উলুওয়াতু), নুসা পেনিদা, গিলি দ্বীপপুঞ্জ, জাকার্তা",
  "এপ্রিল–অক্টোবর (শুষ্ক মৌসুম)", "৳৭০,০০০–১,১০,০০০",
  "ঢাকা–বালি সাধারণত ট্রানজিটসহ ৬–৮ ঘণ্টা",
  "বালির মন্দির, ধানখেতের সিঁড়ি আর সৈকতের সূর্যাস্ত — হানিমুন আর ছবি তোলার জন্য বিশ্বজুড়ে বিখ্যাত।"),
 ("মালদ্বীপ","Maldives","🇲🇻","asia","arrival","✅ অন-অ্যারাইভাল ভিসা (ফ্রি)",
  "সব দেশের পর্যটকের মতো বাংলাদেশিরাও পৌঁছে বিনামূল্যে ৩০ দিনের ভিসা পান (হোটেল বুকিং ও ফিরতি টিকিট থাকতে হয়); যাওয়ার আগে অনলাইন ট্রাভেলার ডিক্লারেশন পূরণের নিয়ম আছে।",
  "মালে, মাফুশি, হুলহুমালে, রিসোর্ট দ্বীপসমূহ",
  "নভেম্বর–এপ্রিল (শুষ্ক মৌসুম)", "৳৮০,০০০–১,৪০,০০০",
  "ঢাকা–মালে প্রায় ৪.৫ ঘণ্টা",
  "স্বচ্ছ নীল পানি আর সাদা বালির দ্বীপ — বাজেট দ্বীপে (যেমন মাফুশি) থাকলে খরচ অনেকটাই কমানো যায়।"),
 ("শ্রীলঙ্কা","Sri Lanka","🇱🇰","asia","evisa","💻 ETA (অনলাইন অনুমোদন)",
  "যাওয়ার আগে অনলাইনে ETA (Electronic Travel Authorization) নিতে হয়; বাংলাদেশিদের জন্য ফি প্রযোজ্য — অফিসিয়াল পোর্টাল থেকে বর্তমান ফি ও নিয়ম যাচাই করুন।",
  "কলম্বো, ক্যান্ডি, এল্লা, সিগিরিয়া, মিরিসা, নুওয়ারা এলিয়া",
  "ডিসেম্বর–মার্চ (পশ্চিম-দক্ষিণ উপকূলের জন্য)", "৳৫৫,০০০–৮৫,০০০",
  "ঢাকা–কলম্বো প্রায় ৩.৫ ঘণ্টা",
  "চা বাগানের পাহাড়, প্রাচীন সিগিরিয়া পাথর-দুর্গ আর সমুদ্র — এক ট্রিপেই পাহাড়-সৈকত-ইতিহাস।"),
 ("সংযুক্ত আরব আমিরাত (দুবাই)","UAE (Dubai)","🇦🇪","middleeast","visa","🛂 ভিসা লাগে (আগাম)",
  "বাংলাদেশিদের আগাম ভিজিট ভিসা লাগে — সাধারণত এয়ারলাইন, হোটেল বা অনুমোদিত এজেন্সির মাধ্যমে আবেদন করা হয়; অনুমোদনের হার ও নিয়ম সময়ভেদে বদলায়, যাচাই করুন।",
  "দুবাই (বুর্জ খলিফা, দুবাই মল, পাম জুমেইরাহ), আবুধাবি (শেখ জায়েদ মসজিদ), মরুভূমি সাফারি",
  "নভেম্বর–মার্চ (গরম কম থাকে)", "৳৭৫,০০০–১,১৫,০০০",
  "ঢাকা–দুবাই প্রায় ৫ ঘণ্টা",
  "বিশ্বের সবচেয়ে উঁচু ভবন, বিলাসবহুল মল আর মরুভূমির সাফারি — কেনাকাটা ও আধুনিক শহর দেখার জন্য সেরা।"),
 ("সৌদি আরব","Saudi Arabia","🇸🇦","middleeast","visa","🛂 ভিসা লাগে (ওমরাহ/শর্তসাপেক্ষ)",
  "বাংলাদেশিদের জন্য সাধারণ ট্যুরিস্ট ই-ভিসা সহজলভ্য নয় — বেশিরভাগই ওমরাহ ভিসায় (অনুমোদিত এজেন্সির মাধ্যমে) যান; ওমরাহ মৌসুম ও নিয়ম প্রতি বছর বদলায়, এজেন্সি/অফিসিয়াল সূত্রে যাচাই করুন।",
  "মক্কা, মদিনা, জেদ্দা, রিয়াদ, আলউলা",
  "ওমরাহর জন্য রমজান ছাড়া শীতকাল (অক্টোবর–মার্চ) আরামদায়ক", "৳১,৪০,০০০–২,০০,০০০ (ওমরাহ প্যাকেজ)",
  "ঢাকা–জেদ্দা প্রায় ৬.৫ ঘণ্টা",
  "ওমরাহর জন্য লক্ষ লক্ষ বাংলাদেশির গন্তব্য — মক্কা-মদিনার পাশাপাশি এখন আলউলার প্রাচীন নিদর্শনও পর্যটকদের টানছে।"),
 ("তুরস্ক","Türkiye","🇹🇷","other","visa","🛂 ভিসা লাগে (শর্তে ই-ভিসা)",
  "বাংলাদেশিদের সাধারণত স্টিকার ভিসা লাগে; তবে বৈধ শেনজেন/যুক্তরাষ্ট্র/যুক্তরাজ্য/আয়ারল্যান্ডের ভিসা বা রেসিডেন্স পারমিট থাকলে শর্তসাপেক্ষে ই-ভিসা পাওয়া যেতে পারে — অফিসিয়াল evisa.gov.tr-তে যোগ্যতা যাচাই করুন।",
  "ইস্তাম্বুল (হাগিয়া সোফিয়া, ব্লু মস্ক), কাপাডোকিয়া, আন্তালিয়া, পামুক্কালে",
  "এপ্রিল–জুন ও সেপ্টেম্বর–অক্টোবর", "৳১,৩০,০০০–১,৯০,০০০",
  "ঢাকা–ইস্তাম্বুল প্রায় ৮ ঘণ্টা",
  "ইউরোপ-এশিয়ার সেতুবন্ধন ইস্তাম্বুল আর কাপাডোকিয়ার বেলুন — ইতিহাস আর প্রকৃতির অসাধারণ মিশেল।"),
 ("ভিয়েতনাম","Vietnam","🇻🇳","asia","evisa","💻 ই-ভিসা (যাচাই জরুরি)",
  "আইনত সবার জন্য ই-ভিসা চালু থাকলেও বাংলাদেশি পাসপোর্টে অনুমোদন পাওয়া নিয়ে সাম্প্রতিক সময়ে জটিলতার খবর আছে — টিকিট কাটার আগে অবশ্যই বর্তমান অবস্থা যাচাই করুন। ফু কুয়ক দ্বীপে সরাসরি গেলে আলাদা নিয়ম থাকতে পারে।",
  "হ্যানয়, হা লং বে, দা নাং, হোই আন, হো চি মিন সিটি, ফু কুয়ক",
  "অক্টোবর–এপ্রিল (অঞ্চলভেদে বদলায়)", "৳৬০,০০০–৯০,০০০",
  "ঢাকা থেকে সাধারণত ট্রানজিটসহ ৪–৬ ঘণ্টা",
  "হা লং বে-র চুনাপাথরের দ্বীপ, হোই আনের লণ্ঠন-শহর আর সাশ্রয়ী খাবার — নতুন জনপ্রিয় গন্তব্য।"),
 ("চীন","China","🇨🇳","asia","visa","🛂 ভিসা লাগে",
  "বাংলাদেশিদের আগাম ট্যুরিস্ট (L) ভিসা লাগে — দূতাবাস/ভিসা সেন্টারের মাধ্যমে আবেদন করতে হয়; কাগজপত্রের তালিকা আগেই যাচাই করুন।",
  "বেইজিং (গ্রেট ওয়াল, ফরবিডেন সিটি), সাংহাই, গুয়াংজু, কুনমিং, ঝাংজিয়াজিয়ে",
  "এপ্রিল–মে ও সেপ্টেম্বর–অক্টোবর", "৳৯০,০০০–১,৪০,০০০",
  "ঢাকা–কুনমিং/গুয়াংজু প্রায় ৩–৪ ঘণ্টা",
  "গ্রেট ওয়াল থেকে সাংহাইয়ের আকাশছোঁয়া শহর — ব্যবসা ও ভ্রমণ দুটোর জন্যই বাংলাদেশিদের যাতায়াত বেশি।"),
 ("জাপান","Japan","🇯🇵","asia","visa","🛂 ভিসা লাগে",
  "বাংলাদেশিদের আগাম ভিসা লাগে — দূতাবাস/অনুমোদিত ভিসা সেন্টারের মাধ্যমে আবেদন; কাগজপত্র ও আর্থিক প্রমাণ ভালোভাবে প্রস্তুত রাখতে হয়।",
  "টোকিও, কিয়োটো, ওসাকা, হাকোনে (মাউন্ট ফুজি), হিরোশিমা",
  "মার্চ–মে (চেরি ফুল) ও অক্টোবর–নভেম্বর (শরতের রঙ)", "৳১,৬০,০০০–২,৪০,০০০",
  "ঢাকা–টোকিও সাধারণত ট্রানজিটসহ ৭–১০ ঘণ্টা",
  "চেরি ফুল, বুলেট ট্রেন আর প্রাচীন মন্দিরের দেশ — খরচ বেশি হলেও অভিজ্ঞতা অতুলনীয়।"),
 ("মিশর","Egypt","🇪🇬","other","visa","🛂 ভিসা লাগে",
  "বাংলাদেশিদের সাধারণত আগাম ভিসা লাগে (দূতাবাসের মাধ্যমে); নির্দিষ্ট দেশের বৈধ ভিসা থাকলে অন-অ্যারাইভালের শর্ত থাকতে পারে — আবেদনের আগে দূতাবাসে যাচাই করুন।",
  "কায়রো (গিজার পিরামিড, স্ফিংস), লাক্সর, আসওয়ান, হুরগাদা, আলেকজান্দ্রিয়া",
  "অক্টোবর–এপ্রিল (গরম কম)", "৳১,৩০,০০০–১,৯০,০০০",
  "ঢাকা–কায়রো সাধারণত ট্রানজিটসহ ৮–১১ ঘণ্টা",
  "হাজার বছরের পুরোনো পিরামিড আর নীল নদের দেশ — ইতিহাসপ্রেমীদের স্বপ্নের গন্তব্য।"),
]

# কম্বো ট্রিপ: (শিরোনাম, ইমোজি, দিন, রুট, ধাপসমূহ [(দেশ, দিন, কী দেখবেন)], বাজেট, টিপস)
COMBOS = [
 ("থাইল্যান্ড + মালয়েশিয়া + সিঙ্গাপুর","🌏","৮–১০ দিন",
  "ঢাকা ✈ ব্যাংকক ✈ কুয়ালালামপুর ✈/🚌 সিঙ্গাপুর ✈ ঢাকা",
  [("থাইল্যান্ড","৩–৪ দিন","ব্যাংককের গ্র্যান্ড প্যালেস, ওয়াট অরুণ, চাও ফ্রায়া নদী, কেনাকাটা; সময় থাকলে পাতায়া বা আয়ুথায়া।"),
   ("মালয়েশিয়া","৩ দিন","কুয়ালালামপুরের পেট্রোনাস টাওয়ার, বাটু কেভস, গেন্টিং হাইল্যান্ডস।"),
   ("সিঙ্গাপুর","২–৩ দিন","মেরিনা বে, গার্ডেনস বাই দ্য বে, সেন্টোসা ও ইউনিভার্সাল স্টুডিওস।")],
  "৳১,১৫,০০০–১,৬০,০০০",
  "তিন দেশেরই আলাদা ভিসা আগাম লাগবে (থাইল্যান্ড-মালয়েশিয়া ই-ভিসা, সিঙ্গাপুর অনুমোদিত এজেন্টে)। কুয়ালালামপুর থেকে সিঙ্গাপুর বাসে গেলে খরচ কমে।"),
 ("নেপাল + ভারত","🏔️","৮–১০ দিন",
  "ঢাকা ✈ কাঠমান্ডু ✈/🚌 পোখারা ✈ দিল্লি ✈ ঢাকা (বা কলকাতা হয়ে ফেরা)",
  [("নেপাল","৪–৫ দিন","কাঠমান্ডুর দরবার স্কয়ার, স্বয়ম্ভূনাথ, নাগরকোটের সূর্যোদয়; পোখারায় ফেওয়া লেক ও অন্নপূর্ণার দৃশ্য।"),
   ("ভারত","৪–৫ দিন","দিল্লির লালকেল্লা-কুতুব মিনার আর আগ্রার তাজমহল; অথবা কলকাতা-দার্জিলিং রুট।")],
  "৳৭০,০০০–১,০৫,০০০",
  "নেপালে অন-অ্যারাইভাল ভিসা, ভারতের জন্য আগাম IVAC ভিসা — দুটোই আগে থেকে পরিকল্পনা করুন। পাহাড়ি রাস্তায় যাতায়াতে সময় হাতে রাখুন।"),
 ("মালয়েশিয়া + ইন্দোনেশিয়া (বালি)","🏝️","৮–৯ দিন",
  "ঢাকা ✈ কুয়ালালামপুর ✈ বালি (দেনপাসার) ✈ ঢাকা",
  [("মালয়েশিয়া","৩–৪ দিন","কুয়ালালামপুর শহর, বাটু কেভস; চাইলে ল্যাংকাউই দ্বীপে ১–২ দিন।"),
   ("ইন্দোনেশিয়া (বালি)","৪–৫ দিন","উবুদের ধানখেত ও মন্দির, উলুওয়াতুর সূর্যাস্ত, নুসা পেনিদা দ্বীপ ভ্রমণ।")],
  "৳৯৫,০০০–১,৩৫,০০০",
  "দুই দেশেরই ই-ভিসা আগাম লাগবে; বালির ভিসায় গ্যারান্টর লাগতে পারে বলে এজেন্সির মাধ্যমে আবেদন সুবিধাজনক।"),
 ("শ্রীলঙ্কা + মালদ্বীপ","🌊","৭–৯ দিন",
  "ঢাকা ✈ কলম্বো ✈ মালে ✈ ঢাকা",
  [("শ্রীলঙ্কা","৪–৫ দিন","ক্যান্ডির মন্দির, এল্লার ট্রেন যাত্রা, সিগিরিয়া, মিরিসার সৈকত।"),
   ("মালদ্বীপ","৩–৪ দিন","মাফুশি বা হুলহুমালের বাজেট দ্বীপে স্নরকেলিং, স্যান্ডব্যাংক ও সূর্যাস্ত ক্রুজ।")],
  "৳১,২৫,০০০–১,৮০,০০০",
  "শ্রীলঙ্কার ETA অনলাইনে আগাম, মালদ্বীপে অন-অ্যারাইভাল ফ্রি ভিসা। রিসোর্ট দ্বীপের বদলে স্থানীয় দ্বীপে থাকলে বাজেট অনেক কমে।"),
 ("দুবাই + ওমরাহ (সৌদি আরব)","🕌","৯–১১ দিন",
  "ঢাকা ✈ দুবাই ✈ জেদ্দা/মদিনা ✈ ঢাকা",
  [("সংযুক্ত আরব আমিরাত (দুবাই)","৩–৪ দিন","বুর্জ খলিফা, দুবাই মল, মরুভূমি সাফারি, আবুধাবির শেখ জায়েদ মসজিদ।"),
   ("সৌদি আরব","৫–৭ দিন","মদিনায় মসজিদে নববী, মক্কায় ওমরাহ ও ঐতিহাসিক স্থান জিয়ারত।")],
  "৳১,৯০,০০০–২,৬০,০০০",
  "ওমরাহ ভিসা অনুমোদিত এজেন্সির মাধ্যমে ও দুবাইয়ের ভিজিট ভিসা আগাম — দুটোর অনুমোদন নিশ্চিত হয়েই টিকিট কাটুন।"),
 ("নেপাল + ভুটান","⛰️","৯–১১ দিন",
  "ঢাকা ✈ কাঠমান্ডু ✈ পারো ✈ ঢাকা",
  [("নেপাল","৫–৬ দিন","কাঠমান্ডু, পোখারা, নাগরকোট; সময় থাকলে চিতওয়ান সাফারি।"),
   ("ভুটান","৪–৫ দিন","পারোর টাইগার্স নেস্ট, থিম্পুর মঠ ও বাজার, পুনাখা জং।")],
  "৳১,১০,০০০–১,৫০,০০০",
  "দুই দেশেই পৌঁছে/অনলাইনে অনুমতির ব্যবস্থা থাকলেও ভুটানের প্রতিদিনের ফি (SDF) বাজেটে ধরুন; পাহাড়ি আবহাওয়ার জন্য ফ্লাইটে বাফার রাখুন।"),
]

REGIONS = [("asia","এশিয়া"),("middleeast","মধ্যপ্রাচ্য"),("other","অন্যান্য")]
VISAS = [("arrival","অন-অ্যারাইভাল"),("evisa","ই-ভিসা"),("visa","ভিসা লাগে")]

# দেশের বিস্তারিত পোস্ট (content/posts/<slug>.md) — পোস্ট তৈরি হলে এখানে slug যোগ করুন,
# কার্ডে "বিস্তারিত পোস্ট" বাটন ও পপআপে লিংক নিজে নিজে আসবে।
POST_LINKS = {
    "ভারত": "india-travel-guide",
    "নেপাল": "nepal-travel-guide",
    "ভুটান": "bhutan-travel-guide",
    "থাইল্যান্ড": "thailand-travel-guide",
    "মালয়েশিয়া": "malaysia-travel-guide",
    "সিঙ্গাপুর": "singapore-travel-guide",
    "ইন্দোনেশিয়া (বালি)": "bali-travel-guide",
    "মালদ্বীপ": "maldives-travel-guide",
    "শ্রীলঙ্কা": "sri-lanka-travel-guide",
    "সংযুক্ত আরব আমিরাত (দুবাই)": "dubai-travel-guide",
    "সৌদি আরব": "saudi-arabia-travel-guide",
    "তুরস্ক": "turkey-travel-guide",
    "ভিয়েতনাম": "vietnam-travel-guide",
    "চীন": "china-travel-guide",
    "জাপান": "japan-travel-guide",
    "মিশর": "egypt-travel-guide",
}


def post_cover(slug):
    """দেশের পোস্টের কভার ছবি + জায়গার নাম (alt) — content/posts/<slug>.md থেকে।"""
    if not slug: return "", ""
    f = ROOT / "content" / "posts" / f"{slug}.md"
    if not f.exists(): return "", ""
    head = f.read_text(encoding="utf-8")[:2000]
    m = re.search(r'^cover:\s*"?([^"\n]+)"?', head, re.M)
    c = re.search(r'^cover_credit:\s*"?([^"\n]+)"?', head, re.M)
    alt = c.group(1).split("—")[0].strip() if c else ""
    return (card_img_url(m.group(1).strip(), 640) if m else ""), alt

def world_posts_html(world_posts):
    if world_posts:
        cards = []
        for p in world_posts:
            img = card_img_url(p["cover"]) if p.get("cover") else ""
            alt = re.split(r"\s+[—–-]\s+|:", p["title"])[0].strip()
            thumb = (f'<img src="{html.escape(img)}" alt="{html.escape(alt)}" width="480" height="270" loading="lazy" decoding="async" '
                     f'onerror="this.remove()">') if img else '<span class="world-post-emoji" aria-hidden="true">🌍</span>'
            cards.append(f'''<article class="world-post-card">
<a class="world-post-thumb" href="posts/{p['slug']}">{thumb}</a>
<div class="world-post-body"><h3><a href="posts/{p['slug']}">{html.escape(p['title'])}</a></h3>
<p>{html.escape(p.get('description',''))}</p>
<a class="world-link" href="posts/{p['slug']}">বিস্তারিত পড়ুন →</a></div></article>''')
        return ('<div class="world-post-grid">' + "\n".join(cards) + "</div>"
                '<p class="world-more"><a href="posts/category-world">সব বিশ্বভ্রমণ পোস্ট দেখুন →</a></p>')
    return ('<div class="world-empty"><p>🌍 বিশ্বভ্রমণের পোস্ট শীঘ্রই আসছে — দেশভিত্তিক বিস্তারিত গাইড এখানেই প্রকাশ হবে। '
            'আপনার বিদেশ ভ্রমণের গল্প পাঠাতে চাইলে <a href="submit">আমাদেরকে পাঠান</a>।</p></div>')

def build_world_page(world_posts=None):
    world_posts = world_posts or []
    region_chips = '<button type="button" class="world-chip active" data-region="all">সব অঞ্চল</button>' + "".join(
        f'<button type="button" class="world-chip" data-region="{k}">{v}</button>' for k, v in REGIONS)
    visa_chips = '<button type="button" class="world-chip active" data-visa="all">সব ভিসা ধরন</button>' + "".join(
        f'<button type="button" class="world-chip" data-visa="{k}">{v}</button>' for k, v in VISAS)
    cards = []
    for name, eng, emoji, region, visa, badge, visa_detail, places, best, budget, flight, intro in COUNTRIES:
        region_name = dict(REGIONS)[region]
        search = html.escape(f"{name} {eng} {places} {region_name} {badge}")
        post_slug = POST_LINKS.get(name, "")
        post_btn = (f'<a class="world-post-btn" href="posts/{post_slug}">📖 বিস্তারিত পোস্ট পড়ুন →</a>'
                    if post_slug else "")
        cover, cover_alt = post_cover(post_slug)
        hero_img = (f'<img class="world-card-photo" src="{html.escape(cover)}" '
                    f'alt="{html.escape((cover_alt or name) + (f" ({eng})" if eng.lower() not in (cover_alt or name).lower() else ""))}" width="640" height="360" loading="lazy" decoding="async" '
                    f'onerror="this.remove()">') if cover else ""
        cards.append(f'''<article class="world-card region-{region}" data-region="{region}" data-visa="{visa}" data-search="{search}"
 tabindex="0" role="button" aria-haspopup="dialog" aria-label="{html.escape(name)} — বিস্তারিত দেখুন"
 data-name="{html.escape(name)}" data-emoji="{emoji}" data-region-name="{region_name}"
 data-badge="{html.escape(badge)}" data-visa-detail="{html.escape(visa_detail)}"
 data-places="{html.escape(places)}" data-best="{html.escape(best)}"
 data-budget="{html.escape(budget)}" data-flight="{html.escape(flight)}" data-intro="{html.escape(intro)}" data-post="{post_slug}">
<div class="world-card-hero">{hero_img}<span class="world-flag" aria-hidden="true">{emoji}</span>
<span class="world-visa-badge visa-{visa}">{html.escape(badge)}</span></div>
<div class="world-card-body"><h2>{html.escape(name)}</h2>
<p class="world-region">🌐 {region_name} · ✈️ {html.escape(flight)}</p>
<p>{html.escape(intro)}</p>
<p class="world-places"><strong>বিখ্যাত জায়গা:</strong> {html.escape(places)}</p>
<p class="world-meta"><span>🗓️ সেরা সময়: {html.escape(best)}</span>
<span>💰 আনুমানিক বাজেট: {html.escape(budget)}</span></p>
<span class="world-link">বিস্তারিত দেখুন →</span>{post_btn}</div></article>''')
    combo_cards = []
    for title, emoji, days, route, steps, budget, tips in COMBOS:
        steps_html = "".join(
            f'<li><strong>{html.escape(c)}</strong> <span class="combo-days">{html.escape(d)}</span>'
            f'<p>{html.escape(w)}</p></li>' for c, d, w in steps)
        combo_cards.append(f'''<article class="combo-card">
<div class="combo-head"><span class="combo-emoji" aria-hidden="true">{emoji}</span>
<div><h3>{html.escape(title)}</h3><p class="combo-route">{html.escape(route)}</p></div>
<span class="combo-days-badge">🗓️ {html.escape(days)}</span></div>
<ol class="combo-steps">{steps_html}</ol>
<p class="world-meta"><span>💰 আনুমানিক বাজেট: {html.escape(budget)} (জনপ্রতি, যাচাই করুন)</span></p>
<p class="combo-tips"><strong>টিপস:</strong> {html.escape(tips)}</p>
</article>''')
    main_html = f'''<section class="world-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › বিশ্বভ্রমণ</p>
<h1>🌍 বিশ্বভ্রমণ</h1>
<p class="world-hero-sub"><strong>বিশ্ব দেখুন</strong> — বাংলাদেশ থেকে সবচেয়ে জনপ্রিয় {bn(len(COUNTRIES))}টি দেশের ভিসা, বিখ্যাত জায়গা, সেরা সময়, আনুমানিক বাজেট আর ফ্লাইটের ধারণা এক পেজে। সঙ্গে ২–৩ দেশ একসাথে ঘোরার কম্বো ট্রিপের রুটও আছে।</p>
<ul class="world-stats">
<li><strong>{bn(len(COUNTRIES))}</strong><span>দেশের গাইড</span></li>
<li><strong>{bn(sum(1 for c in COUNTRIES if c[4]=='arrival'))}</strong><span>অন-অ্যারাইভাল ভিসা</span></li>
<li><strong>{bn(sum(1 for c in COUNTRIES if c[4]=='evisa'))}</strong><span>ই-ভিসা</span></li>
<li><strong>{bn(len(COMBOS))}</strong><span>কম্বো ট্রিপ রুট</span></li>
</ul>
<div class="world-tools">
<input type="search" id="worldSearch" placeholder="🔍 দেশ বা জায়গার নাম লিখুন — যেমন: থাইল্যান্ড, বালি, দুবাই, পিরামিড" aria-label="দেশ খুঁজুন">
<div class="world-chips" role="group" aria-label="অঞ্চল পছন্দ করুন">{region_chips}</div>
<div class="world-chips" role="group" aria-label="ভিসার ধরন পছন্দ করুন">{visa_chips}</div>
<p class="world-count" id="worldCount" aria-live="polite"></p>
<p class="world-hint">👆 যেকোনো দেশের কার্ডে ক্লিক করলে বিস্তারিত তথ্য পপআপে খুলবে</p>
</div></div></section>
<section class="container world-grid" id="worldGrid">
{chr(10).join(cards)}
</section>
<section class="container world-section" id="combo">
<h2>🧳 এক ট্রিপে ২–৩ দেশ — কম্বো রুট</h2>
<p class="world-section-sub">একবার বেরিয়ে পাশাপাশি কয়েকটি দেশ ঘুরে এলে বিমান ভাড়া বাঁচে, অভিজ্ঞতাও বাড়ে। নিচের রুটগুলো বাংলাদেশিদের মধ্যে জনপ্রিয় — প্রতিটি দেশের ভিসা আলাদাভাবে আগাম নিশ্চিত করে তবেই টিকিট কাটুন।</p>
<div class="combo-grid">{chr(10).join(combo_cards)}</div>
</section>
<section class="container world-section" id="world-posts">
<h2>✍️ বিশ্বভ্রমণের পোস্ট</h2>
<p class="world-section-sub">বাংলাদেশের বাইরের দেশ নিয়ে আমাদের বিস্তারিত গাইড ও ভ্রমণ গল্প এখানে জমা হবে।</p>
{world_posts_html(world_posts)}
</section>
<section class="container world-note">
<h2>যাওয়ার আগে মনে রাখুন</h2>
<p>⚠️ {VISA_NOTE} {BUDGET_NOTE} পাসপোর্টের মেয়াদ সাধারণত অন্তত ৬ মাস থাকা ভালো; হোটেল বুকিং ও ফিরতি টিকিটের কপি সঙ্গে রাখুন।</p>
<p><a href="explore">এক্সপ্লোর →</a> · <a href="famous">বিখ্যাত দর্শনীয় স্থান →</a> · <a href="calculator">ভ্রমণ বাজেট ক্যালকুলেটর →</a></p>
</section>
<div class="world-modal-backdrop" id="worldModal" hidden>
 <div class="world-modal" role="dialog" aria-modal="true" aria-labelledby="worldModalTitle">
  <button type="button" class="world-modal-close" id="worldModalClose" aria-label="বন্ধ করুন">✕</button>
  <div class="world-modal-hero"><span class="world-modal-emoji" id="worldModalEmoji" aria-hidden="true">🌍</span>
   <div><h2 id="worldModalTitle"></h2><p class="world-region" id="worldModalRegion"></p></div>
   <span class="world-visa-badge" id="worldModalBadge"></span></div>
  <p id="worldModalIntro"></p>
  <div class="world-modal-rows">
   <p><strong>🏞️ বিখ্যাত জায়গা</strong><span id="worldModalPlaces"></span></p>
   <p><strong>🗓️ সেরা সময়</strong><span id="worldModalBest"></span></p>
   <p><strong>✈️ ঢাকা থেকে ফ্লাইট</strong><span id="worldModalFlight"></span></p>
   <p><strong>💰 আনুমানিক বাজেট</strong><span id="worldModalBudget"></span></p>
   <p><strong>🛂 ভিসা</strong><span id="worldModalVisa"></span></p>
  </div>
  <p class="world-modal-note">⚠️ {VISA_NOTE} {BUDGET_NOTE}</p>
  <p id="worldModalPost" hidden><a class="world-post-btn" id="worldModalPostLink" href="#">📖 বিস্তারিত পোস্ট পড়ুন →</a></p>
 </div>
</div>
<script src="js/aliases.js?v=20261220latestfirst"></script><script src="js/trilingual-search.js?v=20261220latestfirst"></script>
<script>
(function(){{
var q=document.getElementById('worldSearch'),grid=document.getElementById('worldGrid'),
cards=[].slice.call(grid.children),count=document.getElementById('worldCount'),region='all',visa='all';
function norm(s){{return (s||'').toLowerCase();}}
function apply(){{
 var term=q.value.trim(),shown=0;
 cards.forEach(function(c){{
  if(!c._prep&&window.TriSearch)c._prep=TriSearch.prepare(c.dataset.search);
  var ok=(region==='all'||c.dataset.region===region)&&(visa==='all'||c.dataset.visa===visa)
        &&(!term||(window.TriSearch?TriSearch.matches(term,c._prep):norm(c.dataset.search).indexOf(norm(term))>-1));
  c.style.display=ok?'':'none'; if(ok)shown++;
 }});
 count.textContent=shown?('🌍 '+shown+'টি দেশ দেখানো হচ্ছে'):'😔 এই নামে কোনো দেশ পাওয়া যায়নি — অন্য নামে খুঁজে দেখুন';
}}
q.addEventListener('input',apply);
document.querySelectorAll('[data-region].world-chip').forEach(function(b){{
 b.addEventListener('click',function(){{
  document.querySelectorAll('[data-region].world-chip').forEach(function(x){{x.classList.remove('active');}});
  b.classList.add('active'); region=b.dataset.region; apply();
 }});
}});
document.querySelectorAll('[data-visa].world-chip').forEach(function(b){{
 b.addEventListener('click',function(){{
  document.querySelectorAll('[data-visa].world-chip').forEach(function(x){{x.classList.remove('active');}});
  b.classList.add('active'); visa=b.dataset.visa; apply();
 }});
}});
apply();
var modal=document.getElementById('worldModal'),lastFocus=null;
function openModal(c){{
 lastFocus=document.activeElement;
 document.getElementById('worldModalEmoji').textContent=c.dataset.emoji;
 document.getElementById('worldModalTitle').textContent=c.dataset.name;
 document.getElementById('worldModalRegion').textContent='🌐 '+c.dataset.regionName;
 var badge=document.getElementById('worldModalBadge');
 badge.textContent=c.dataset.badge; badge.className='world-visa-badge visa-'+c.dataset.visa;
 document.getElementById('worldModalIntro').textContent=c.dataset.intro;
 document.getElementById('worldModalPlaces').textContent=c.dataset.places;
 document.getElementById('worldModalBest').textContent=c.dataset.best;
 document.getElementById('worldModalFlight').textContent=c.dataset.flight;
 document.getElementById('worldModalBudget').textContent=c.dataset.budget+' — আনুমানিক, যাচাই করুন';
 document.getElementById('worldModalVisa').textContent=c.dataset.visaDetail;
 var mp=document.getElementById('worldModalPost');
 if(c.dataset.post){{document.getElementById('worldModalPostLink').href='posts/'+c.dataset.post;mp.hidden=false;}}
 else{{mp.hidden=true;}}
 modal.hidden=false; document.body.style.overflow='hidden';
 document.getElementById('worldModalClose').focus();
}}
function closeModal(){{modal.hidden=true;document.body.style.overflow='';if(lastFocus)lastFocus.focus();}}
cards.forEach(function(c){{
 c.addEventListener('click',function(e){{if(e.target.closest('a'))return;openModal(c);}});
 c.addEventListener('keydown',function(e){{if(e.key==='Enter'||e.key===' '){{e.preventDefault();openModal(c);}}}});
}});
document.getElementById('worldModalClose').addEventListener('click',closeModal);
modal.addEventListener('click',function(e){{if(e.target===modal)closeModal();}});
document.addEventListener('keydown',function(e){{if(e.key==='Escape'&&!modal.hidden)closeModal();}});
}})();
</script>'''
    title = "বিশ্বভ্রমণ — বাংলাদেশ থেকে বিশ্ব দেখুন: ভিসা, বাজেট ও কম্বো ট্রিপ"
    desc = ("বাংলাদেশ থেকে থাইল্যান্ড, মালয়েশিয়া, নেপাল, ভুটান, মালদ্বীপ, দুবাইসহ ১৬ দেশের ভিসার ধরন, "
            "বিখ্যাত জায়গা, সেরা সময়, আনুমানিক বাজেট ও ফ্লাইটের ধারণা; সঙ্গে ২–৩ দেশের কম্বো ট্রিপ রুট।")
    url = SITE + "/world"
    jsonld = [
        {"@context":"https://schema.org","@type":"CollectionPage","name":title,"url":url,
         "inLanguage":"bn","publisher":ORG,
         "mainEntity":{"@type":"ItemList","numberOfItems":len(COUNTRIES),
           "itemListElement":[{"@type":"ListItem","position":i+1,
             "name":f"{c[0]} ভ্রমণ গাইড","url":url} for i,c in enumerate(COUNTRIES)]}},
        breadcrumb_ld([("হোম", SITE + "/"), ("বিশ্বভ্রমণ", url)]),
    ]
    page = f'''<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="canonical" href="{url}">
{seo_tags(title, desc, url, "website", jsonld)}
<link rel="icon" type="image/png" href="images/avatar.png?v=20261220phonelogo">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.min.css?v=20261220latestfirst"><link rel="stylesheet" href="css/world.min.css?v=20261220latestfirst">
</head><body>
{header("", "world")}
<main id="main" tabindex="-1">{main_html}</main>
{footer("")}
</body></html>'''
    (ROOT / "world.html").write_text(page, encoding="utf-8")
    print(f"world.html built: {len(COUNTRIES)} countries, {len(COMBOS)} combos, {len(world_posts)} world posts")
    return len(COUNTRIES)

if __name__ == "__main__":
    build_world_page()
