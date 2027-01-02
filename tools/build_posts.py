#!/usr/bin/env python3
# অ্যাডমিন ড্যাশবোর্ড থেকে করা পোস্ট (content/posts/*.md) থেকে HTML পেজ বানায়।
# প্রতিটি পোস্ট তার ক্যাটাগরির পেজে নিজে নিজে বসে যায়।
import collections, hashlib, html, json, os, pathlib, re, shutil, sys, unicodedata
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, SITE, ORG, header, footer, md_to_html, seo_tags, breadcrumb_ld, district_card_image, card_img_url, strip_md_links, refresh_district_post_sections, toc_sidebar, district_english, district_aliases_en, UTM_AUTO_SNIPPET
from build_hotel_posts import load_hotels, normalize_tel, english_name, hotel_anchor
from build_divisions import refresh_division_pages

CONTENT = ROOT / "content" / "posts"
OUT = ROOT / "posts"
CATEGORY_SLUG = {
    "জেলা গাইড": "district-guide", "দর্শনীয় স্থান": "sightseeing-place",
    "হোটেল ও রিসোর্ট": "hotel-resort",
    "ট্রেনের তথ্য": "train", "ট্রিপ প্ল্যানার": "trip-planner",
    "ভ্রমণ টিপস": "travel-tips", "ঘোষণা": "announcement", "বিশ্বভ্রমণ": "world",
}

# জেলার নাম -> slug / বিভাগ (অ্যাডমিনে জেলা পছন্দ করলে ম্যাপ ও হোটেল পেজে বসানোর জন্য)
DISTRICT_SLUG = {'ঢাকা': 'dhaka', 'গাজীপুর': 'gazipur', 'নারায়ণগঞ্জ': 'narayanganj', 'টাঙ্গাইল': 'tangail', 'কিশোরগঞ্জ': 'kishoreganj', 'মানিকগঞ্জ': 'manikganj', 'মুন্সীগঞ্জ': 'munshiganj', 'নরসিংদী': 'narsingdi', 'ফরিদপুর': 'faridpur', 'গোপালগঞ্জ': 'gopalganj', 'মাদারীপুর': 'madaripur', 'রাজবাড়ী': 'rajbari', 'শরীয়তপুর': 'shariatpur', 'চট্টগ্রাম': 'chattogram', 'কক্সবাজার': 'coxs-bazar', 'বান্দরবান': 'bandarban', 'রাঙ্গামাটি': 'rangamati', 'খাগড়াছড়ি': 'khagrachhari', 'কুমিল্লা': 'cumilla', 'চাঁদপুর': 'chandpur', 'ব্রাহ্মণবাড়িয়া': 'brahmanbaria', 'ফেনী': 'feni', 'নোয়াখালী': 'noakhali', 'লক্ষ্মীপুর': 'lakshmipur', 'খুলনা': 'khulna', 'যশোর': 'jashore', 'কুষ্টিয়া': 'kushtia', 'সাতক্ষীরা': 'satkhira', 'বাগেরহাট': 'bagerhat', 'ঝিনাইদহ': 'jhenaidah', 'মাগুরা': 'magura', 'নড়াইল': 'narail', 'চুয়াডাঙ্গা': 'chuadanga', 'মেহেরপুর': 'meherpur', 'রাজশাহী': 'rajshahi', 'বগুড়া': 'bogura', 'পাবনা': 'pabna', 'সিরাজগঞ্জ': 'sirajganj', 'নওগাঁ': 'naogaon', 'নাটোর': 'natore', 'চাঁপাইনবাবগঞ্জ': 'chapainawabganj', 'জয়পুরহাট': 'joypurhat', 'বরিশাল': 'barishal', 'পটুয়াখালী': 'patuakhali', 'ভোলা': 'bhola', 'বরগুনা': 'barguna', 'পিরোজপুর': 'pirojpur', 'ঝালকাঠি': 'jhalokathi', 'সিলেট': 'sylhet', 'মৌলভীবাজার': 'moulvibazar', 'হবিগঞ্জ': 'habiganj', 'সুনামগঞ্জ': 'sunamganj', 'রংপুর': 'rangpur', 'দিনাজপুর': 'dinajpur', 'কুড়িগ্রাম': 'kurigram', 'গাইবান্ধা': 'gaibandha', 'লালমনিরহাট': 'lalmonirhat', 'নীলফামারী': 'nilphamari', 'পঞ্চগড়': 'panchagarh', 'ঠাকুরগাঁও': 'thakurgaon', 'ময়মনসিংহ': 'mymensingh', 'জামালপুর': 'jamalpur', 'নেত্রকোনা': 'netrokona', 'নেত্রকোণা': 'netrokona', 'শেরপুর': 'sherpur'}
DISTRICT_DIVISION = {'ঢাকা': 'ঢাকা', 'গাজীপুর': 'ঢাকা', 'নারায়ণগঞ্জ': 'ঢাকা', 'টাঙ্গাইল': 'ঢাকা', 'কিশোরগঞ্জ': 'ঢাকা', 'মানিকগঞ্জ': 'ঢাকা', 'মুন্সীগঞ্জ': 'ঢাকা', 'নরসিংদী': 'ঢাকা', 'ফরিদপুর': 'ঢাকা', 'গোপালগঞ্জ': 'ঢাকা', 'মাদারীপুর': 'ঢাকা', 'রাজবাড়ী': 'ঢাকা', 'শরীয়তপুর': 'ঢাকা', 'চট্টগ্রাম': 'চট্টগ্রাম', 'কক্সবাজার': 'চট্টগ্রাম', 'বান্দরবান': 'চট্টগ্রাম', 'রাঙ্গামাটি': 'চট্টগ্রাম', 'খাগড়াছড়ি': 'চট্টগ্রাম', 'কুমিল্লা': 'চট্টগ্রাম', 'চাঁদপুর': 'চট্টগ্রাম', 'ব্রাহ্মণবাড়িয়া': 'চট্টগ্রাম', 'ফেনী': 'চট্টগ্রাম', 'নোয়াখালী': 'চট্টগ্রাম', 'লক্ষ্মীপুর': 'চট্টগ্রাম', 'খুলনা': 'খুলনা', 'যশোর': 'খুলনা', 'কুষ্টিয়া': 'খুলনা', 'সাতক্ষীরা': 'খুলনা', 'বাগেরহাট': 'খুলনা', 'ঝিনাইদহ': 'খুলনা', 'মাগুরা': 'খুলনা', 'নড়াইল': 'খুলনা', 'চুয়াডাঙ্গা': 'খুলনা', 'মেহেরপুর': 'খুলনা', 'রাজশাহী': 'রাজশাহী', 'বগুড়া': 'রাজশাহী', 'পাবনা': 'রাজশাহী', 'সিরাজগঞ্জ': 'রাজশাহী', 'নওগাঁ': 'রাজশাহী', 'নাটোর': 'রাজশাহী', 'চাঁপাইনবাবগঞ্জ': 'রাজশাহী', 'জয়পুরহাট': 'রাজশাহী', 'বরিশাল': 'বরিশাল', 'পটুয়াখালী': 'বরিশাল', 'ভোলা': 'বরিশাল', 'বরগুনা': 'বরিশাল', 'পিরোজপুর': 'বরিশাল', 'ঝালকাঠি': 'বরিশাল', 'সিলেট': 'সিলেট', 'মৌলভীবাজার': 'সিলেট', 'হবিগঞ্জ': 'সিলেট', 'সুনামগঞ্জ': 'সিলেট', 'রংপুর': 'রংপুর', 'দিনাজপুর': 'রংপুর', 'কুড়িগ্রাম': 'রংপুর', 'গাইবান্ধা': 'রংপুর', 'লালমনিরহাট': 'রংপুর', 'নীলফামারী': 'রংপুর', 'পঞ্চগড়': 'রংপুর', 'ঠাকুরগাঁও': 'রংপুর', 'ময়মনসিংহ': 'ময়মনসিংহ', 'জামালপুর': 'ময়মনসিংহ', 'নেত্রকোনা': 'ময়মনসিংহ', 'নেত্রকোণা': 'ময়মনসিংহ', 'শেরপুর': 'ময়মনসিংহ'}
HOTEL_CATEGORY = "হোটেল ও রিসোর্ট"

# বাংলা নাম -> ইংরেজি নাম (সার্চে "Cox's Bazar" লিখলেও কক্সবাজারের পোস্ট আসবে)
PLACE_ALIASES = {
    "ঢাকা": ["Dhaka"], "গাজীপুর": ["Gazipur"], "নারায়ণগঞ্জ": ["Narayanganj"],
    "টাঙ্গাইল": ["Tangail"], "কিশোরগঞ্জ": ["Kishoreganj"], "মানিকগঞ্জ": ["Manikganj"],
    "মুন্সীগঞ্জ": ["Munshiganj"], "নরসিংদী": ["Narsingdi"], "ফরিদপুর": ["Faridpur"],
    "গোপালগঞ্জ": ["Gopalganj"], "মাদারীপুর": ["Madaripur"], "রাজবাড়ী": ["Rajbari"],
    "শরীয়তপুর": ["Shariatpur"], "চট্টগ্রাম": ["Chattogram", "Chittagong"],
    "কক্সবাজার": ["Cox's Bazar", "Coxs Bazar", "Cox Bazar"], "বান্দরবান": ["Bandarban"],
    "রাঙ্গামাটি": ["Rangamati"], "খাগড়াছড়ি": ["Khagrachhari"], "কুমিল্লা": ["Cumilla", "Comilla"],
    "চাঁদপুর": ["Chandpur"], "ব্রাহ্মণবাড়িয়া": ["Brahmanbaria"], "ফেনী": ["Feni"],
    "নোয়াখালী": ["Noakhali"], "লক্ষ্মীপুর": ["Lakshmipur", "Laxmipur"], "খুলনা": ["Khulna"],
    "যশোর": ["Jashore", "Jessore"], "কুষ্টিয়া": ["Kushtia"], "সাতক্ষীরা": ["Satkhira"],
    "বাগেরহাট": ["Bagerhat"], "ঝিনাইদহ": ["Jhenaidah"], "মাগুরা": ["Magura"],
    "নড়াইল": ["Narail"], "চুয়াডাঙ্গা": ["Chuadanga"], "মেহেরপুর": ["Meherpur"],
    "রাজশাহী": ["Rajshahi"], "বগুড়া": ["Bogura", "Bogra"], "পাবনা": ["Pabna"],
    "সিরাজগঞ্জ": ["Sirajganj"], "নওগাঁ": ["Naogaon"], "নাটোর": ["Natore"],
    "চাঁপাইনবাবগঞ্জ": ["Chapainawabganj"], "জয়পুরহাট": ["Joypurhat"],
    "বরিশাল": ["Barishal", "Barisal"], "পটুয়াখালী": ["Patuakhali"], "ভোলা": ["Bhola"],
    "বরগুনা": ["Barguna"], "পিরোজপুর": ["Pirojpur"], "ঝালকাঠি": ["Jhalokathi", "Jhalokati"],
    "সিলেট": ["Sylhet"], "মৌলভীবাজার": ["Moulvibazar"], "হবিগঞ্জ": ["Habiganj"],
    "সুনামগঞ্জ": ["Sunamganj"], "রংপুর": ["Rangpur"], "দিনাজপুর": ["Dinajpur"],
    "কুড়িগ্রাম": ["Kurigram"], "গাইবান্ধা": ["Gaibandha"], "লালমনিরহাট": ["Lalmonirhat"],
    "নীলফামারী": ["Nilphamari"], "পঞ্চগড়": ["Panchagarh"], "ঠাকুরগাঁও": ["Thakurgaon"],
    "ময়মনসিংহ": ["Mymensingh"], "জামালপুর": ["Jamalpur"], "নেত্রকোণা": ["Netrokona"], "নেত্রকোনা": ["Netrokona"],  # বানানভেদ — search alias দুটোই থাকবে
    "শেরপুর": ["Sherpur"],
    # বিশ্বভ্রমণ — দেশের নাম (ইংরেজিতে খুঁজলেও বিশ্বভ্রমণ পোস্ট আসবে)
    "ভারত": ["India"], "নেপাল": ["Nepal"], "ভুটান": ["Bhutan"],
    "থাইল্যান্ড": ["Thailand", "Bangkok"], "মালয়েশিয়া": ["Malaysia", "Kuala Lumpur"],
    "সিঙ্গাপুর": ["Singapore"], "ইন্দোনেশিয়া": ["Indonesia"], "বালি": ["Bali"],
    "মালদ্বীপ": ["Maldives"], "শ্রীলঙ্কা": ["Sri Lanka"], "দুবাই": ["Dubai", "UAE"],
    "সৌদি আরব": ["Saudi Arabia", "Umrah"], "তুরস্ক": ["Turkey", "Turkiye", "Istanbul"],
    "ভিয়েতনাম": ["Vietnam"], "চীন": ["China"], "জাপান": ["Japan"], "মিশর": ["Egypt"],
    "বিশ্বভ্রমণ": ["World Travel", "International"],
    # পরিচিত জায়গা ও সাধারণ শব্দ
    "বাংলাদেশ": ["Bangladesh"], "কুয়াকাটা": ["Kuakata"],
    "শৈলকুপা": ["Shailkupa", "Sholkupa", "Sailkupa"], "সেন্ট মার্টিন": ["Saint Martin", "St Martin", "St. Martin"],
    "সেন্টমার্টিন": ["Saint Martin", "St Martin"], "সাজেক": ["Sajek"],
    "শ্রীমঙ্গল": ["Sreemangal", "Srimangal", "Sylhet Tea Garden", "Silet Cha Bagan"], "সুন্দরবন": ["Sundarbans", "Sundarban"],
    "লালবাগ": ["Lalbagh"], "আহসান মঞ্জিল": ["Ahsan Manzil"], "হাতিরঝিল": ["Hatirjheel"],
    "সোনারগাঁও": ["Sonargaon"], "বিরিশিরি": ["Birishiri"], "নীলগিরি": ["Nilgiri"],
    "বগালেক": ["Boga Lake", "Bogalake"], "দেবতাখুম": ["Debotakhum"], "জাফলং": ["Jaflong"],
    "রাতারগুল": ["Ratargul"], "বিছনাকান্দি": ["Bichanakandi", "Bisnakandi"],
    "ভোলাগঞ্জ": ["Bholaganj"], "লালাখাল": ["Lalakhal"], "মাধবকুণ্ড": ["Madhabkunda"],
    "হামহাম": ["Hamham"], "লাউয়াছড়া": ["Lawachara"], "টাঙ্গুয়ার হাওর": ["Tanguar Haor"],
    "নীলাদ্রি": ["Niladri"], "পতেঙ্গা": ["Patenga"], "সীতাকুণ্ড": ["Sitakunda"],
    "মহাস্থানগড়": ["Mahasthangarh"], "পাহাড়পুর": ["Paharpur"], "ষাট গম্বুজ": ["Sixty Dome"],
    "লালন": ["Lalon"], "ইনানী": ["Inani"], "কলাতলী": ["Kolatoli", "Kalatali"],
    "হোটেল": ["hotel"], "রিসোর্ট": ["resort"], "ট্রেন": ["train"], "হাউসবোট": ["houseboat"],
    "পার্ক": ["park", "parks"], "ইকো পার্ক": ["eco park", "ecopark"], "উদ্যান": ["park", "garden"],
    "লেক": ["lake"], "চিড়িয়াখানা": ["zoo"], "জাদুঘর": ["museum"],
    "চা বাগান": ["tea garden"], "সমুদ্র সৈকত": ["sea beach", "beach"], "দ্বীপ": ["island"],
    "ঝরনা": ["waterfall"], "মসজিদ": ["mosque"], "মন্দির": ["temple"],
    "ফোন নম্বর": ["phone number"], "জাতীয় সংসদ": ["National Parliament"],
    # ট্রেন স্টেশন
    "কমলাপুর": ["Kamalapur"], "বিমানবন্দর": ["Airport", "Biman Bandar"],
    "বেনাপোল": ["Benapole"], "চিলাহাটি": ["Chilahati"], "দেওয়ানগঞ্জ": ["Dewanganj"],
    "আখাউড়া": ["Akhaura"], "ঈশ্বরদী": ["Ishwardi"], "বুড়িমারী": ["Burimari"],
    "স্টেশন": ["station"], "রেলওয়ে": ["railway"], "এক্সপ্রেস": ["express"],
    "টিকিট": ["ticket"], "ভাড়া": ["fare"],
    # বাসের জায়গা, কাউন্টার ও অপারেটর
    "টেকনাফ": ["Teknaf"], "সায়েদাবাদ": ["Sayedabad", "Saydabad"],
    "গাবতলী": ["Gabtoli", "Gabtali"], "আরামবাগ": ["Arambagh", "Arambag"],
    "মহাখালী": ["Mohakhali", "Mohakali"], "কল্যাণপুর": ["Kalyanpur", "Kallyanpur"],
    "আব্দুল্লাহপুর": ["Abdullahpur", "Abdullapur"], "ফকিরাপুল": ["Fakirapool", "Fakirapul"],
    "কাউন্টার": ["counter"], "হেল্পলাইন": ["helpline", "hotline"],
    "গ্রিন লাইন": ["Green Line"], "হানিফ": ["Hanif"], "শ্যামলী": ["Shyamoli", "Shyamali"],
    "সোহাগ": ["Shohagh", "Sohag"], "সেন্টমার্টিন পরিবহন": ["Saintmartin Paribahan"],
    "দেশ ট্রাভেলস": ["Desh Travels"], "এনা": ["Ena"], "এস আলম": ["S Alam"],
    "সৌদিয়া": ["Soudia", "Saudia"], "ইউনিক": ["Unique"], "তিশা": ["Tisha"],
    "নাবিল": ["Nabil"], "এসআর ট্রাভেলস": ["SR Travels"],
    "রয়েল কোচ": ["Royal Coach"], "লন্ডন এক্সপ্রেস": ["London Express"],
    "সাকুরা": ["Sakura"], "ঈগল": ["Eagle"], "ইকোনো": ["Econo"],
    "স্টার লাইন": ["Star Line"], "বাস খুঁজুন": ["Bus Search", "bus"],
}


# বাংলিশ বানানভেদ — মানুষ যেভাবে লেখে (narsindhi, coxbazar, silet...) সেভাবেও ফল আসবে
BANGLISH_VARIANTS = {
    "ঢাকা": ["Dacca", "Daka"], "গাজীপুর": ["Gajipur", "Gazipor"],
    "নারায়ণগঞ্জ": ["Narayangonj", "Narayanganj"], "টাঙ্গাইল": ["Tangile"],
    "কিশোরগঞ্জ": ["Kishorgonj", "Kishorganj"], "মানিকগঞ্জ": ["Manikgonj"],
    "মুন্সীগঞ্জ": ["Munshigonj", "Munsiganj"],
    "নরসিংদী": ["Narsindhi", "Narsindi", "Narsingdhi", "Norsingdi", "Norshindhi"],
    "ফরিদপুর": ["Foridpur"], "গোপালগঞ্জ": ["Gopalgonj"],
    "মাদারীপুর": ["Madharipur"], "রাজবাড়ী": ["Rajbary"],
    "শরীয়তপুর": ["Shariyatpur", "Sariatpur", "Shoriyotpur"],
    "চট্টগ্রাম": ["Chattagram", "Chottogram", "Chittagong", "CTG"],
    "কক্সবাজার": ["Coxbazar", "Koksbazar", "Coxsbazar"],
    "বান্দরবান": ["Bandorban"],
    "রাঙ্গামাটি": ["Ranggamati", "Rangamati"],
    "খাগড়াছড়ি": ["Khagrachari", "Khagrasori", "Khagrachhori"],
    "কুমিল্লা": ["Kumilla"], "চাঁদপুর": ["Chadpur"],
    "ব্রাহ্মণবাড়িয়া": ["Brammanbaria", "B Baria", "Bbaria"],
    "ফেনী": ["Pheni"], "নোয়াখালী": ["Noyakhali"],
    "লক্ষ্মীপুর": ["Lokkhipur", "Lakshmipur"],
    "খুলনা": ["Khulana"], "যশোর": ["Joshor"], "কুষ্টিয়া": ["Kustia"],
    "সাতক্ষীরা": ["Shatkhira"], "বাগেরহাট": ["Bagherhat"],
    "ঝিনাইদহ": ["Jinaidah", "Jhenaida", "Jinaida"], "নড়াইল": ["Norail"],
    "চুয়াডাঙ্গা": ["Chuyadanga"], "মেহেরপুর": ["Meharpur"],
    "রাজশাহী": ["Rajshai"], "পাবনা": ["Pabana"], "সিরাজগঞ্জ": ["Sirajgonj"],
    "নওগাঁ": ["Nawgaon"], "নাটোর": ["Nator"],
    "চাঁপাইনবাবগঞ্জ": ["Chapai Nawabganj", "Nawabganj", "Chapainobabgonj"],
    "জয়পুরহাট": ["Jaipurhat"], "বরিশাল": ["Borishal"],
    "পটুয়াখালী": ["Potuakhali"], "ভোলা": ["Vola"], "বরগুনা": ["Borguna"],
    "পিরোজপুর": ["Pirozpur"], "ঝালকাঠি": ["Jhalakathi"],
    "সিলেট": ["Silet", "Shylet"],
    "মৌলভীবাজার": ["Moulavibazar", "Molvibazar", "Moulovibazar"],
    "হবিগঞ্জ": ["Hobiganj"], "সুনামগঞ্জ": ["Sunamgonj"],
    "রংপুর": ["Rongpur"], "দিনাজপুর": ["Dinajpor"],
    "কুড়িগ্রাম": ["Kuriggam"], "গাইবান্ধা": ["Gaibanda"],
    "লালমনিরহাট": ["Lalmonirhaat"], "নীলফামারী": ["Nilfamari"],
    "পঞ্চগড়": ["Panchagor", "Panchagar"], "ঠাকুরগাঁও": ["Thakurgan"],
    "ময়মনসিংহ": ["Moymonsingho", "Mymensing"],
    "জামালপুর": ["Jamalpor"], "নেত্রকোণা": ["Netrakona"],
    "শেরপুর": ["Serpur"],
    # পরিচিত জায়গা
    "কুয়াকাটা": ["Kuyakata", "Kuakata"], "সাজেক": ["Shajek", "Sajek"],
    "সেন্ট মার্টিন": ["Sentmartin", "Saintmartin"],
    "শ্রীমঙ্গল": ["Srimongol", "Sreemongol"],
    "সুন্দরবন": ["Shundorbon", "Sundarbon"],
    "বিরিশিরি": ["Birishiri", "Birisiri"], "নীলগিরি": ["Nilgiri"],
    "জাফলং": ["Jaflong", "Jafflong"], "রাতারগুল": ["Ratargul"],
    "টাঙ্গুয়ার হাওর": ["Tanguar Haor", "Tangua"],
    "পতেঙ্গা": ["Patenga", "Potenga"], "সীতাকুণ্ড": ["Sitakunda", "Shitakundo"],
    "সোনারগাঁও": ["Sonargaon", "Shonargaon"], "লালবাগ": ["Lalbag"],
    "হাতিরঝিল": ["Hatirjil"], "ইনানী": ["Inani", "Enani"],
    # সাধারণ শব্দ (বাংলিশে খুঁজলেও আসবে)
    "বাস": ["bus"], "খাবার": ["khabar", "food"], "হোস্টেল": ["hostel"],
    "ভ্রমণ": ["vromon", "bhromon", "travel", "tour"],
    "গাইড": ["guide"], "নদী": ["nodi", "river"], "পাহাড়": ["pahar", "hill"],
    "হাওর": ["haor"], "বাজার": ["bazar", "market"], "ঘাট": ["ghat"],
    "সেতু": ["setu", "bridge"], "লঞ্চ": ["launch", "lonch"],
    "নৌকা": ["nouka", "boat"], "বন": ["bon", "forest"],
    "গ্রাম": ["gram", "village"], "শহর": ["shohor", "city"],
    "জেলা": ["jela", "zila", "district"], "বিভাগ": ["bivag", "division"],
    "ভিসা": ["visa"], "বাজেট": ["budget"], "খরচ": ["khoroch", "cost"],
    "থাকা": ["thaka", "stay"], "দর্শনীয়": ["dorshonio", "sightseeing"],
    "সমুদ্র": ["somudro", "sea"], "সৈকত": ["soikot"],
    "চা বাগান": ["cha bagan", "cha baghan"],
    # খাবার ও দেশের বাংলিশ বানানভেদ (food/world সার্চেও)
    "রসমালাই": ["Rosmalai", "Roshmalai"], "দই": ["Doi", "Dahi", "Yogurt"],
    "কাচ্চি": ["Kacchi", "Kacci"], "বাকরখানি": ["Bakorkhani", "Baqarkhani"],
    "মেজবান": ["Mejban", "Mezban"], "চুইঝাল": ["Chuijhal", "Chui Jhal"],
    "সাতকরা": ["Satkora", "Shatkora"], "ইলিশ": ["Ilish", "Hilsa"],
    "শুঁটকি": ["Shutki", "Sutki"], "খেজুর গুড়": ["Khejur Gur", "Date Jaggery"],
    "গুড়": ["Gur", "Jaggery"], "চমচম": ["Chomchom", "Chamcham"],
    "মণ্ডা": ["Monda", "Manda"], "পনির": ["Ponir", "Paneer", "Cheese"],
    "আম": ["Aam", "Mango"], "লিচু": ["Lichu", "Litchi", "Lychee"],
    "মিষ্টি": ["Misti", "Sweets"], "পিঠা": ["Pitha"], "চা": ["Cha", "Tea"],
    "বিরিয়ানি": ["Biriyani", "Biryani"], "খাবার": ["Khabar", "Food"],
    "ভারত": ["Bharat"], "থাইল্যান্ড": ["Tailand", "Thiland"],
    "মালয়েশিয়া": ["Malesia", "Malasia"], "সিঙ্গাপুর": ["Singapur"],
    "ইন্দোনেশিয়া": ["Indonesia", "Indonasia"], "মালদ্বীপ": ["Maldip", "Maldweep"],
    "শ্রীলঙ্কা": ["Srilanka", "Sri Langka"], "সংযুক্ত আরব আমিরাত": ["UAE", "Dubai"],
    "সৌদি আরব": ["Saudi", "Soudi", "Umrah", "Omrah"],
    "তুরস্ক": ["Turki", "Turkey"], "ভিয়েতনাম": ["Vietnam", "Biyetnam"],
    "চীন": ["China", "Chin"], "জাপান": ["Japan", "Japan"],
    "মিশর": ["Misor", "Egypt"], "নেপাল": ["Nepal"], "ভুটান": ["Bhutan", "Butan"],
}
for _bn, _vars in BANGLISH_VARIANTS.items():
    PLACE_ALIASES.setdefault(_bn, [])
    for _v in _vars:
        if _v not in PLACE_ALIASES[_bn]:
            PLACE_ALIASES[_bn].append(_v)

_BN_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

def norm_text(s):
    """সার্চের জন্য লেখা স্বাভাবিক করা — js/search.js-এর norm()-এর সঙ্গে মিলিয়ে রাখতে হবে।"""
    s = unicodedata.normalize("NFC", s or "").lower()
    s = s.replace("\u09df", "\u09af\u09bc").replace("\u09dc", "\u09a1\u09bc").replace("\u09dd", "\u09a2\u09bc")
    s = s.replace("‌", "").replace("‍", "").translate(_BN_DIGITS)
    s = re.sub(r"(?<=\d)[-,](?=\d)", "", s)          # ফোন নম্বর একটানা থাকবে
    s = s.replace("'", "").replace("’", "")       # Cox's -> coxs
    s = re.sub(r"[^\w\u0980-\u09fe\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def strip_md(body):
    b = re.sub(r"!\[.*?\]\(.*?\)", " ", body, flags=re.S)
    b = re.sub(r"^\*ছবি:.*$", " ", b, flags=re.M)
    b = re.sub(r"\[([^\]]*)\]\((?:[^()]|\([^()]*\))*(?:\s+\"[^\"]*\")?\)", r"\1", b)
    b = re.sub(r"<[^>]+>", " ", b)
    b = re.sub(r"https?://\S+", " ", b)
    return norm_text(b)

def doc_aliases(text):
    """লেখায় থাকা বাংলা জায়গার নামের ইংরেজি নামগুলো।"""
    found = []
    for bn_name, eng_names in PLACE_ALIASES.items():
        if norm_text(bn_name) in text:
            found.extend(eng_names)
    return " ".join(dict.fromkeys(found))

def build_search_index(posts):
    """সব পোস্ট + জেলা গাইডের ফুল-টেক্সট ইনডেক্স (js/search-index.js)।
    শব্দ-তালিকা + শব্দের ক্রম (base36) আকারে রাখা হয় যাতে ফাইল ছোট থাকে;
    সার্চ বাক্সে ক্লিক করলেই কেবল লোড হয় (js/search.js)।"""
    docs = []
    for p in posts:
        body = strip_md(p["body"])
        # হোটেলের ফোন নম্বর সরাসরি ইনডেক্সে (নম্বর লিখে খুঁজলেও আসবে)
        if p["slug"].endswith("-hotels"):
            phones = []
            for h in HOTELS_BY_DISTRICT.get(p["slug"][:-len("-hotels")], []):
                phones.append(h.get("phone", "") + " " + h.get("tel", ""))
            if phones:
                body = body + " " + norm_text(" ".join(phones))
        cover, _ = post_card_image(p)
        docs.append([p["title"], f"posts/{p['slug']}", p.get("district", ""), p["category"],
                     p.get("description", ""), body, "", cover, p.get("date", ""),
                     max(1, round(len(body.split()) / 180)), post_cover_credit(p)])
    slug_to_bn = {v: k for k, v in DISTRICT_SLUG.items()}
    guide_credit = {p["slug"][:-len("-travel-guide")]: post_cover_credit(p)
                    for p in posts if p["slug"].endswith("-travel-guide")}
    for f in sorted((ROOT / "districts").glob("*.html")):
        if f.name == "index.html":
            continue
        page = f.read_text(encoding="utf-8", errors="ignore")
        title_m = re.search(r"<title>([^<]*)</title>", page)
        desc_m = re.search(r'<meta name="description" content="([^"]*)"', page)
        art_m = re.search(r'<article class="guide-article">(.*?)</article>', page, re.S)
        if not art_m:
            continue
        text = re.sub(r"<script.*?</script>", " ", art_m.group(1), flags=re.S)
        text = html.unescape(re.sub(r"<[^>]+>", " ", text))
        title = html.unescape(title_m.group(1)).split(" | ")[0] if title_m else f.stem
        cover_m = re.search(r'<meta property="og:image" content="([^"]+)"', page)
        body_text = norm_text(text)
        docs.append([title, f"districts/{f.stem}", slug_to_bn.get(f.stem, ""), "জেলা গাইড",
                     html.unescape(desc_m.group(1)) if desc_m else "", body_text, "",
                     html.unescape(cover_m.group(1)) if cover_m else "", "",
                     max(1, round(len(body_text.split()) / 180)),
                     guide_credit.get(f.stem) or strip_md_links(district_card_image(f.stem)[1])])
    # ট্রেন পেজ — স্টেশন ও ট্রেনের নাম লিখে খুঁজলেও যেন আসে
    train_page = ROOT / "train.html"
    if train_page.exists():
        page = train_page.read_text(encoding="utf-8", errors="ignore")
        main_m = re.search(r"<main>(.*?)</main>", page, re.S)
        text = html.unescape(re.sub(r"<[^>]+>", " ", main_m.group(1))) if main_m else ""
        stations = sorted({s for s in re.findall(r'<option(?: value="[^"]*")?>([^<]+)</option>', page) if s.strip()})
        _td = ROOT / "js" / "train-details.js"
        if _td.exists(): text += " " + html.unescape(re.sub(r"<[^>]+>", " ", _td.read_text(encoding='utf-8', errors='ignore')))
        # ট্রেনের নাম/নম্বর কার্ডের h3 থেকেই (আগে data-train attribute
        # ছিল — ভারী পেজ হালকা করতে 2026-12-29 বাদ, লেখা HTML-এই আছে)
        trains = " ".join(re.sub(r"<[^>]+>", " ", html.unescape(x)) for x in
                          re.findall(r'<article class="train-card"[^>]*>.*?<h3>(.*?)</h3>',
                                     page, re.S))
        docs.append(["ট্রেনের তথ্য — স্টেশন, সময়সূচী, ভাড়া ও টিকিট কাটার নিয়ম", "train", "",
                     "ট্রেনের তথ্য",
                     "আন্তঃনগর ট্রেনের সময়সূচী, স্টেশন, ভাড়া ও অনলাইন টিকিট — কমলাপুর, বিমানবন্দর, চট্টগ্রাম, কক্সবাজার, সিলেট, পঞ্চগড়সহ সব রুট।",
                     norm_text(text + " " + trains + " " + " ".join(stations)),
                     "|".join(stations),
                     (re.search(r'<meta property="og:image" content="([^"]+)"', page).group(1)
                      if re.search(r'<meta property="og:image" content="([^"]+)"', page) else ""),
                     "", max(1, round(len(norm_text(text).split()) / 180)), ""])
    # বাস পেজ — রুট, অপারেটর ও কাউন্টার নম্বর লিখে খুঁজলেও যেন আসে
    bus_page = ROOT / "bus.html"
    if bus_page.exists():
        page = bus_page.read_text(encoding="utf-8", errors="ignore")
        main_m = re.search(r"<main>(.*?)</main>", page, re.S)
        text = html.unescape(re.sub(r"<[^>]+>", " ", main_m.group(1))) if main_m else ""
        places = sorted({x for x in re.findall(r'<option(?: value="[^"]*")?>([^<]+)</option>', page) if x.strip()})
        _bd = ROOT / "js" / "bus-details.js"
        if _bd.exists(): text += " " + html.unescape(re.sub(r"<[^>]+>", " ", _bd.read_text(encoding='utf-8', errors='ignore')))
        docs.append(["বাস খুঁজুন — বাসের রুট, ভাড়া, কাউন্টার ও হেল্পলাইন নম্বর", "bus", "",
                     "বাসের তথ্য",
                     "ঢাকা থেকে কক্সবাজার, চট্টগ্রাম, সিলেট, খুলনা, কুয়াকাটা, বান্দরবানসহ সারা দেশের বাসের রুট, অপারেটর, আনুমানিক ভাড়া, ছাড়ার সময় ও কাউন্টার নম্বর।",
                     norm_text(text + " " + " ".join(places)),
                     "|".join(places),
                     (re.search(r'<meta property="og:image" content="([^"]+)"', page).group(1)
                      if re.search(r'<meta property="og:image" content="([^"]+)"', page) else ""),
                     "", max(1, round(len(norm_text(text).split()) / 180)), ""])
    # নতুন ফিচার পেজ — লঞ্চ/জরুরি নম্বর/ট্রিপ প্ল্যানার/গ্যালারি লিখে খুঁজলেও আসবে
    _feature_pages = [
        ("launch", "লঞ্চের তথ্য",
         "লঞ্চ নৌপথ নদীপথ সদরঘাট স্টিমার lonch launch launchghat নৌকা ফেরি কেবিন ডেক"),
        ("emergency", "জরুরি নম্বর",
         "জরুরি নম্বর হেল্পলাইন হটলাইন অ্যাম্বুলেন্স পুলিশ থানা ফায়ার সার্ভিস হাসপাতাল ডাক্তার ৯৯৯ 999 emergency helpline ambulance police"),
        ("planner", "ট্রিপ প্ল্যানার",
         "ট্রিপ প্ল্যানার পরিকল্পনা বাজেট প্ল্যান itinerary planner trip plan দিন অনুযায়ী"),
        ("gallery", "ছবির গ্যালারি",
         "ছবির গ্যালারি ছবি ফটো গ্যালারি gallery photo photos chobi"),
        ("quiz", "ভ্রমণ কুইজ",
         "ভ্রমণ কুইজ প্রশ্ন উত্তর খেলা গ্লোবাল স্কোর লিডারবোর্ড যতবার খুশি নতুন প্রশ্ন quiz game score leaderboard khela"),
        ("photocard", "ফটোকার্ড বানান",
         "ফটোকার্ড বানান ভ্রমণ পোস্টার কার্ড ছবির ফ্রেম ডাউনলোড photocard poster card maker chobi frame"),
        ("where-today", "আজ কোথায় যাব",
         "আজ কোথায় যাব কোথায় ঘুরতে যাব বাজেট সময় সাজেশন aj kothay jabo where to go today suggestion"),
        ("hotels", "হোটেল ও রিসোর্ট",
         "হোটেল রিসোর্ট ফোন নম্বর ঠিকানা ভাড়া থাকা hotel hotels resort phone number"),
        ("smart-tools", "স্মার্ট ভ্রমণ টুলস",
         "স্মার্ট ভ্রমণ টুলস AR পোস্টকার্ড ক্যামেরা ভয়েস গাইড অফলাইন ম্যাপ খাবার ম্যাপ ছবি থেকে জায়গা চেনা smart travel tools ar postcard voice guide offline map food map photo recognize"),
        ("travel-grade", "আমার ভ্রমণ গ্রেড",
         "আমার ভ্রমণ গ্রেড বাংলাদেশ পর্যটন স্থান তালিকা কয়টা জায়গা ঘুরেছেন পয়েন্ট গ্রেডিং A+ travel grade bangladesh tourist places checklist vromon grade"),
    ]
    for _slug, _cat, _kw in _feature_pages:
        _page = ROOT / f"{_slug}.html"
        if not _page.exists():
            continue
        _html = _page.read_text(encoding="utf-8", errors="ignore")
        _title_m = re.search(r"<title>([^<]*)</title>", _html)
        _desc_m = re.search(r'<meta name="description" content="([^"]*)"', _html)
        _main_m = re.search(r"<main[^>]*>(.*?)</main>", _html, re.S)
        _text = html.unescape(re.sub(r"<[^>]+>", " ", _main_m.group(1))) if _main_m else ""
        _text = re.sub(r"<script.*?</script>", " ", _text, flags=re.S)
        _og_m = re.search(r'<meta property="og:image" content="([^"]+)"', _html)
        docs.append([html.unescape(_title_m.group(1)).split(" | ")[0] if _title_m else _cat,
                     _slug, "", _cat,
                     html.unescape(_desc_m.group(1)) if _desc_m else "",
                     norm_text(_kw + " " + _text), "",
                     _og_m.group(1) if _og_m else "", "", 1, ""])
    # প্রতিটা স্মার্ট টুলের আলাদা পেজ — টুলের নাম লিখে খুঁজলেও আসবে
    _tool_dir = ROOT / "smart-tools"
    if _tool_dir.exists():
        for _tf in sorted(_tool_dir.glob("*.html")):
            if _tf.name == "index.html":
                continue
            _thtml = _tf.read_text(encoding="utf-8", errors="ignore")
            _tt = re.search(r"<title>([^<]*)</title>", _thtml)
            _td = re.search(r'<meta name="description" content="([^"]*)"', _thtml)
            _tm = re.search(r"<main[^>]*>(.*?)</main>", _thtml, re.S)
            _ttext = html.unescape(re.sub(r"<[^>]+>", " ", _tm.group(1))) if _tm else ""
            _ttext = re.sub(r"<script.*?</script>", " ", _ttext, flags=re.S)
            docs.append([html.unescape(_tt.group(1)).split(" | ")[0] if _tt else _tf.stem,
                         f"smart-tools/{_tf.stem}", "", "স্মার্ট ভ্রমণ টুলস",
                         html.unescape(_td.group(1)) if _td else "",
                         norm_text(_tf.stem.replace("-", " ") + " স্মার্ট টুল " + _ttext),
                         "", f"{SITE}/images/home-cover.jpg", "", 1, ""])
    # অ্যাডমিন প্যানেল থেকে যোগ করা হোটেল/কাউন্টার — সার্চে অটো
    for _fname, _kind in (("hotels-extra.json", "hotel"), ("counters.json", "counter")):
        _path = ROOT / "content" / _fname
        if not _path.exists():
            continue
        try:
            _items = json.loads(_path.read_text(encoding="utf-8"))
        except Exception:
            _items = []
        for _it in _items if isinstance(_items, list) else []:
            if not isinstance(_it, dict):
                continue
            if _kind == "hotel" and _it.get("name"):
                _txt = " ".join(str(_it.get(k, "")) for k in
                                ("name", "district", "area", "address", "phone", "rent", "note"))
                docs.append([f"{_it['name']} — {_it.get('district','')} হোটেল", "hotels",
                             _it.get("district", ""), "হোটেল ও রিসোর্ট",
                             f"{_it['name']} হোটেলের ঠিকানা ও ফোন নম্বর (আনুমানিক ভাড়া, যাচাই করে নিন)।",
                             norm_text(_txt + " হোটেল hotel phone number"), "", "", "", 1, ""])
            elif _kind == "counter" and _it.get("operator"):
                _stops = []
                for _x in _it.get("route_stops") or []:
                    if isinstance(_x, str) and _x.strip():
                        _stops.append({"place": _x.strip()})
                    elif isinstance(_x, dict) and str(_x.get("place", "")).strip():
                        _stops.append(_x)
                _places = [str(_x["place"]).strip() for _x in _stops]
                _route = " → ".join(x for x in [_it.get("route_from", "")] + _places +
                                     [_it.get("route_to", "")] if x)
                _txt = " ".join(str(_it.get(k, "")) for k in
                                ("route_from", "route_to", "operator", "area",
                                 "counter_name", "counter_address", "phone"))
                _txt += " " + " ".join(" ".join(str(_x.get(k, "")) for k in
                                        ("place", "counter_name", "counter_address", "phone"))
                                        for _x in _stops)
                docs.append([f"{_it['operator']} — {_it.get('route_from','')} থেকে {_it.get('route_to','')} বাস",
                             "bus", "", "বাসের তথ্য",
                             f"{_route} রুটের বাস ও মাঝের কাউন্টারসহ নম্বর (যাচাই করে নিন)।",
                             norm_text(_txt + " বাস bus কাউন্টার counter"),
                             "|".join(x for x in [_it.get("route_from","")] + _places +
                                      [_it.get("route_to",""), _it.get("area","")] if x),
                             "", "", 1, ""])
    for d in docs:
        extra = d[6] if len(d) > 6 else ""
        cover, date, minutes = (d[7], d[8], d[9]) if len(d) > 9 else ("", "", 1)
        # ইনডেক্স হালকা (audit 2026-12-25): alias শুধু title/district/desc
        # থেকে (body-তে উল্লেখ থাকলেই alias হলে saint martin/dhaka-তে
        # অপ্রাসঙ্গিক ফল আসত + ২৬০KB বাড়তি); credit দেখানো হয় না বলে
        # বাদ; desc ১৪০ অক্ষর; cover-এর লম্বা prefix ছোট চিহ্নে
        # (js/search.js খুলে নেয়)।
        _cover = (cover or "").replace(
            "https://commons.wikimedia.org/wiki/Special:FilePath/", "~w/")
        if _cover.startswith(SITE + "/"):
            _cover = "~/" + _cover[len(SITE) + 1:]
        d[4] = d[4][:140].rsplit(" ", 1)[0] + "…" if len(d[4]) > 140 else d[4]
        d[6:] = [doc_aliases(norm_text(d[0] + " " + d[2] + " " + d[4])), extra,
                 _cover, date, minutes, ""]
    # body token cap: প্রতি doc-এ প্রথম ৫৫০টি আলাদা শব্দ + সব সংখ্যা
    # (হোটেলের ফোন নম্বর শেষে থাকে, সেটা যেন না কাটে); train/bus পুরো।
    for d in docs:
        if d[1] in ("train", "bus"):
            continue
        _seen, _kept = set(), []
        for _w in d[5].split():
            if _w in _seen:
                continue
            _seen.add(_w)
            if len(_kept) < 550 or any(c.isdigit() for c in _w):
                _kept.append(_w)
        d[5] = " ".join(_kept)
    vocab = collections.Counter(w for d in docs for w in d[5].split())
    words = [w for w, _ in vocab.most_common()]
    ids = {w: i for i, w in enumerate(words)}
    # body encoding v2 (অডিট ২০২৬-১২-২২): space-ছাড়া variable-length code —
    # প্রথম অক্ষরই দৈর্ঘ্য বলে দেয় (js/search.js decode করে, "f":2 চিহ্ন)।
    # id<36: ১ অক্ষর, id<1276: ২ অক্ষর, তারপর ৩ অক্ষর (সর্বোচ্চ ২৪৩৩৯ শব্দ)।
    _A62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    def enc_id(n):
        if n < 36:
            return _A62[n]
        if n < 1276:
            n -= 36
            return _A62[36 + n // 62] + _A62[n % 62]
        n -= 1276
        return _A62[56 + n // 3844] + _A62[(n // 62) % 62] + _A62[n % 62]
    assert len(words) <= 24340, len(words)
    # স্কোর ফিক্স 2026-12-22: একই শব্দ এক পোস্টে একবারই রাখা (viewer audit 2026-12-24) —
    # সব আলাদা শব্দই থাকে (খুঁজে পাওয়া বদলায় না), শুধু বাড়তি পুনরাবৃত্তি
    # বাদে ইনডেক্স ~১.২MB ছোট হয়, ধীর নেটে সার্চ দ্রুত খোলে
    def _enc_body(text):
        seen = {}
        out = []
        for w in text.split():
            seen[w] = seen.get(w, 0) + 1
            if seen[w] <= 1:
                out.append(enc_id(ids[w]))
        return "".join(out)
    from build_english import english_title as _en_title, english_desc as _en_desc, scrub_en_text as _en_text
    def _doc_en(d):
        url = d[1]
        bn_rel = url + ".html" if url else ""
        title_en = _en_title(bn_rel) if bn_rel else None
        title_en = (title_en or _en_text(d[0])).split(" | ")[0]
        try:
            desc_en = _en_desc(bn_rel, title_en) if bn_rel else ""
        except Exception:
            desc_en = ""
        return [title_en, _en_text(d[2]), _en_text(d[3]),
                desc_en or _en_text(d[4])]
    index = {"f": 2, "v": " ".join(words),
             # d[10] = কভার ক্রেডিট (শুধু ডেটায়; thumbnail-এ দেখানো হয় না)
             # d[11:15] = English title/district/category/desc (EN search)
             "d": [[d[0], d[1], d[2], d[3], d[4], d[6], d[7], d[8], d[9], d[10], d[11]] + _doc_en(d) for d in docs],
             "b": [_enc_body(d[5]) for d in docs]}
    (ROOT / "js" / "search-index.js").write_text(
        "// ফুল-টেক্সট সার্চ ইনডেক্স — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না" + chr(10)
        + "window.SEARCH_INDEX = " + json.dumps(index, ensure_ascii=False, separators=(",", ":")) + ";" + chr(10),
        encoding="utf-8")
    (ROOT / "js" / "aliases.js").write_text(
        "// বাংলা জায়গার নাম -> ইংরেজি নাম — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না" + chr(10)
        + "window.PLACE_ALIASES = " + json.dumps(PLACE_ALIASES, ensure_ascii=False, separators=(",", ":")) + ";" + chr(10),
        encoding="utf-8")
    return len(docs)

def search_box(prefix="../"):
    return (f'<form class="post-search" data-site-search data-base="{prefix}" role="search">'
            '<label class="sr-only" for="postSearchInput">পোস্ট খুঁজুন</label>'
            '<input id="postSearchInput" type="search" autocomplete="off" '
            'placeholder="🔍 যেকোনো শব্দ লিখুন — জায়গা, হোটেল, Cox\'s Bazar, হাউসবোট…">'
            '<button type="submit">খুঁজুন</button>'
            '<div class="search-results" hidden></div></form>'
            f'<script src="{prefix}js/search.js?v=20261221hardinge" defer></script>')

def hotels_by_district():
    groups = {}
    try:
        for h in load_hotels():
            groups.setdefault(h["slug"], []).append(h)
    except Exception:
        pass
    return groups

HOTELS_BY_DISTRICT = hotels_by_district()
HOTEL_TYPE_LD = {"হোটেল": "Hotel", "রিসোর্ট": "Resort", "কটেজ": "LodgingBusiness"}

def hotel_itemlist_ld(post):
    """জেলা হোটেল পোস্টে প্রতিটি হোটেলের নাম/ফোন/ঠিকানা structured data হিসেবে,
    যাতে Google-এ "হোটেলের নাম ফোন নম্বর" খুঁজলে পেজটি মিলতে পারে।"""
    if post["category"] != HOTEL_CATEGORY or not post["slug"].endswith("-hotels"):
        return None
    hotels = HOTELS_BY_DISTRICT.get(post["slug"][:-len("-hotels")])
    if not hotels:
        return None
    seen, items = set(), []
    for i, h in enumerate(hotels, 1):
        anchor = hotel_anchor(h, i, seen)
        item = {"@type": HOTEL_TYPE_LD.get(h.get("type", ""), "LodgingBusiness"),
                "name": h["name"],
                "url": f"{SITE}/posts/{post['slug']}#{anchor}"}
        eng = english_name(h["name"])
        if eng:
            item["alternateName"] = eng
        tel = normalize_tel(h.get("tel") or h.get("phone", ""))
        if tel.startswith("+880"):
            item["telephone"] = tel
        address = {"@type": "PostalAddress", "addressCountry": "BD",
                   "addressLocality": h.get("district", ""),
                   "addressRegion": (h.get("division", "") + " বিভাগ").strip()}
        street = h.get("address") or h.get("area", "")
        if street:
            address["streetAddress"] = street
        item["address"] = address
        if h.get("page"):
            item["sameAs"] = h["page"]
        if h.get("maps"):
            item["hasMap"] = h["maps"]
        if h.get("price"):
            item["priceRange"] = h["price"]
        # তারকা-মান যাচাইকৃত উৎস ছাড়া structured data-তে দাবি করা হয় না
        items.append({"@type": "ListItem", "position": i, "item": item})
    district = hotels[0].get("district", "")
    return {"@context": "https://schema.org", "@type": "ItemList",
            "name": f"{district} হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা",
            "description": post.get("description", ""),
            "numberOfItems": len(items), "itemListElement": items}

def parse_post(path):
    text = path.read_text(encoding="utf-8")
    meta = {}
    if text.startswith("---"):
        head, _, body = text[3:].partition("\n---")
        for ln in head.splitlines():
            m = re.match(r'^(\w+):\s*(.*)$', ln.strip())
            if m:
                meta[m.group(1)] = m.group(2).strip().strip('"').strip("'")
        text = body
    meta.setdefault("title", path.stem)
    meta.setdefault("category", "ভ্রমণ টিপস")
    meta["slug"] = path.stem
    meta["body"] = text.strip()
    return meta

def shell(title, desc, main_html, path="", prefix="../", current="posts", canonical=None, extra_css="", jsonld=None, og_type="article", image=None, robots="index,follow", keywords=None, extra_tail="", extra_head=""):
    url = canonical or f"{SITE}/posts/{path}"
    seo = seo_tags(title, desc, url, og_type, jsonld, image=image, robots=robots, keywords=keywords)
    # পেজের নিজের স্ক্রিপ্টে aliases/trilingual আগেই থাকলে (famous/explore/profile/hotels)
    # shell থেকে দ্বিতীয়বার যোগ হয় না — ক্রম (defer) আগের মতোই থাকে
    tail_scripts = ""
    if "js/aliases.js" not in main_html:
        tail_scripts += f'<script src="{prefix}js/aliases.js?v=20261221hardinge" defer></script>'
    if "js/trilingual-search.js" not in main_html:
        tail_scripts += f'<script src="{prefix}js/trilingual-search.js?v=20261221hardinge" defer></script>'
    for _tail_js in ("stations-data", "upazilas-data", "place-combobox",
                     "toc", "views", "extras", "push"):
        # পেজের main_html-এ আগে থেকে থাকলে দ্বিতীয়বার যোগ নয়
        # (hotels পেজে extras.js দুবার লোড হচ্ছিল — বাগ ফিক্স ২০২৬-১২-২২)
        if f"js/{_tail_js}.js" not in main_html:
            tail_scripts += (f'<script src="{prefix}js/{_tail_js}.js'
                             f'?v=20261222tokenkeep" defer></script>')
    tail_scripts += "\n"
    return f"""<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(title)} | ভ্রমণ আর গল্প</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#1a1a1a">
<link rel="canonical" href="{url}">
{extra_head}{seo}
<link rel="icon" type="image/png" href="{prefix}images/avatar.png?v=20261220phonelogo">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&family=Noto+Serif+Bengali:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{prefix}css/style.min.css?v=20261221hardinge"><link rel="stylesheet" href="{prefix}css/district.min.css?v=20261221hardinge">{extra_css}
</head><body>
{header(prefix, current)}
<main id="main" tabindex="-1">{main_html}</main>
{footer(prefix)}
{tail_scripts}{extra_tail}</body></html>"""

def hotel_info_box(p):
    """অ্যাডমিন থেকে করা হোটেল পোস্টেও জেলা গাইডের যাতায়াত/দর্শনীয় স্থানের লিংক বসে।"""
    if p["category"] != HOTEL_CATEGORY or not p.get("district"):
        return ""
    if "কীভাবে যাবেন" in p["body"]:
        return ""
    slug = DISTRICT_SLUG.get(p["district"])
    if not slug:
        return ""
    d = html.escape(p["district"])
    return (f'<div class="guide-cta"><h2>কীভাবে যাবেন ও কী কী দেখবেন</h2>'
            f'<p>{d} যাওয়ার রুট, ভাড়া, দর্শনীয় স্থান আর খরচের হিসাব জেলা গাইডে পাবেন।</p>'
            f'<div class="community-btns"><a class="btn btn-primary" href="../districts/{slug}">{d} জেলা গাইড পড়ুন →</a>'
            f'<a class="btn btn-outline" href="../hotels">সব এলাকার হোটেল পোস্ট</a></div></div>')

# ট্রেন পেজের স্টেশন তালিকা (train.html-এর ফিল্টারের সঙ্গে হুবহু এক)
# উইজেটের প্রাথমিক অপশন (JS চালু হলে stations-data.js থেকে সব ৩২০টি স্টেশন আসে)
TRAIN_STATIONS = ["ঢাকা", "বিমানবন্দর", "চট্টগ্রাম", "কক্সবাজার", "কুমিল্লা", "ফেনী",
                  "সিলেট", "শ্রীমঙ্গল", "রাজশাহী", "খুলনা", "বেনাপোল", "যশোর",
                  "কুষ্টিয়া", "ফরিদপুর", "রংপুর", "বগুড়া", "টাঙ্গাইল", "দিনাজপুর",
                  "পঞ্চগড়", "লালমনিরহাট", "কুড়িগ্রাম", "চিলাহাটি", "ময়মনসিংহ",
                  "জামালপুর", "দেওয়ানগঞ্জ", "নোয়াখালী", "সিরাজগঞ্জ",
                  "চাঁপাইনবাবগঞ্জ", "বুড়িমারী", "আখাউড়া", "ঈশ্বরদী",
                  "নরসিংদী", "ব্রাহ্মণবাড়িয়া", "কিশোরগঞ্জ", "নেত্রকোণা", "চাঁদপুর",
                  "গোপালগঞ্জ", "রাজবাড়ী", "চুয়াডাঙ্গা", "নড়াইল", "জয়পুরহাট",
                  "নাটোর", "গাইবান্ধা", "নীলফামারী", "পাবনা", "নারায়ণগঞ্জ",
                  "শায়েস্তাগঞ্জ", "মোবারকগঞ্জ", "ঠাকুরগাঁও রোড", "ভাঙ্গা", "জয়দেবপুর"]
# জেলার নিজের স্টেশন না থাকলে কাছের প্রধান স্টেশন
DISTRICT_STATION = {"মৌলভীবাজার": "শ্রীমঙ্গল", "হবিগঞ্জ": "শায়েস্তাগঞ্জ",
                    "সুনামগঞ্জ": "সিলেট", "গাজীপুর": "জয়দেবপুর",
                    "ঝিনাইদহ": "মোবারকগঞ্জ", "মেহেরপুর": "চুয়াডাঙ্গা",
                    "মাগুরা": "মোবারকগঞ্জ", "সাতক্ষীরা": "খুলনা",
                    "বাগেরহাট": "খুলনা", "লক্ষ্মীপুর": "নোয়াখালী",
                    "ঠাকুরগাঁও": "ঠাকুরগাঁও রোড", "শেরপুর": "জামালপুর",
                    "মানিকগঞ্জ": "ঢাকা", "মুন্সীগঞ্জ": "ঢাকা",
                    "মাদারীপুর": "ভাঙ্গা", "শরীয়তপুর": "ভাঙ্গা",
                    "বরিশাল": "খুলনা", "পটুয়াখালী": "খুলনা",
                    "বরগুনা": "খুলনা", "ঝালকাঠি": "খুলনা",
                    "পিরোজপুর": "খুলনা", "ভোলা": "খুলনা",
                    "বান্দরবান": "চট্টগ্রাম", "রাঙ্গামাটি": "চট্টগ্রাম",
                    "খাগড়াছড়ি": "চট্টগ্রাম"}

def disclaimer_box(p):
    """সব পোস্টে একই ডিসক্লেইমার — লেখার ভেতরে না থাকলে টেমপ্লেট থেকে বসে।
    (বিদ্যমান ৩৫৭ পোস্টের সবগুলোতেই লেখার ভেতরে আছে; নতুন এডিটর পোস্টে
    বাদ গেলেও পেজে ডিসক্লেইমার থাকবেই।)"""
    body = p.get("body", "")
    if "বিঃদ্রঃ" in body or "বদলাতে পারে" in body or "বদলে যেতে পারে" in body:
        return ""
    return ('<div class="guide-cta post-disclaimer"><h2>বিঃদ্রঃ</h2>'
            '<p>সময়ের সঙ্গে সঙ্গে খরচ, রুট, ভাড়া, মৌসুম ও সরকারি নির্দেশনা বদলে যেতে পারে। '
            'এখানে দেওয়া খরচগুলো শুধু একটা প্রাথমিক ধারণা — রওনা হওয়ার আগে সর্বশেষ তথ্য ও নির্দেশনা যাচাই করে নিন।</p></div>')


def post_share_widget(p, lang="bn"):
    """ফোনে পোস্টের নিচে শেয়ার বাটন (শুধু মোবাইল, CSS-এ লুকানো PC-তে)।"""
    label = "📤 Share this post" if lang=="en" else "📤 শেয়ার করুন"
    return (f'<div class="post-share-mobile"><button type="button" class="post-share-btn" '
            f'data-post-share data-share-title="{html.escape(p["title"], quote=True)}">{label}</button></div>')

def post_rating_widget(p, lang="bn", prefix="../"):
    """সব পোস্টের নিচে পাঠকের স্টার রেটিং — গড় সবাই দেখবে,
    রেটিং দিতে/বদলাতে/সরাতে লগইন লাগবে (js/post-rating.js)।"""
    slug = html.escape(p["slug"], quote=True)
    if lang == "en":
        kicker = "⭐ Reader rating"
        heading = "How did you like this post?"
        average = "Loading average rating…"
        status = ""
        group_label = "Rate this post"
        login = "G  Sign in with Google"
        email = "Sign in with email"
        remove = "Remove my rating"
    else:
        kicker = "⭐ পাঠকের রেটিং"
        heading = "এই পোস্টটি কেমন লাগল?"
        average = "গড় রেটিং লোড হচ্ছে…"
        status = ""
        group_label = "এই পোস্টে রেটিং দিন"
        login = "G  Google দিয়ে লগইন করুন"
        email = "ইমেইল দিয়ে লগইন"
        remove = "আমার রেটিং সরান"
    stars = "".join(
        f'<button type="button" class="post-rating-star" data-rating-star="{i}" '
        f'aria-label="{i} স্টার রেটিং দিন" aria-pressed="false" disabled>★</button>'
        for i in range(1, 6))
    return f"""
<section class="post-rating" data-post-rating data-slug="{slug}" data-lang="{lang}" aria-labelledby="postRatingTitle-{slug}">
<p class="post-rating-kicker">{kicker}</p>
<h2 id="postRatingTitle-{slug}">{heading}</h2>
<p class="post-rating-average" data-rating-average aria-live="polite">{average}</p>
<div class="post-rating-control">
<div class="post-rating-stars" role="group" aria-label="{group_label}">{stars}</div>
<p class="post-rating-status" data-rating-status aria-live="polite">{status}</p>
<div class="post-rating-actions">
<button type="button" class="post-rating-login" data-rating-login hidden>{login}</button>
<a class="post-rating-email" data-rating-email href="{prefix}profile" hidden>{email}</a>
<button type="button" class="post-rating-remove" data-rating-remove hidden>{remove}</button>
</div>
</div>
</section>"""

def train_widget(p):
    """পোস্টের একদম শেষে ট্রেন রুট বাছাই — সার্চে সরাসরি ট্রেন পেজে
    ওই রুটের ট্রেন, স্টপেজ ও যাত্রার সময় দেখায় (?from=&to=)।"""
    world_note = "বিদেশ ভ্রমণের পোস্ট হলেও দেশের ভেতরে যাতায়াতের জন্য — " if p.get("category") == "বিশ্বভ্রমণ" else ""
    district = re.sub(r"\s*\(.*?\)\s*$", "", p.get("district", "")).strip()
    to_station = district if district in TRAIN_STATIONS else DISTRICT_STATION.get(district, "চট্টগ্রাম")
    if to_station == "ঢাকা":
        to_station = "চট্টগ্রাম"
    def options(selected):
        return "".join(
            f'<option value="{html.escape(s)}"{" selected" if s == selected else ""}>{html.escape(s)}</option>'
            for s in TRAIN_STATIONS)
    return f"""
<div class="train-widget">
<h2>🚆 ট্রেনে যেতে চান?</h2>
<p>{world_note}কোথা থেকে কোথায় যাবেন পছন্দ করুন — ওই রুটের ট্রেন, কোন কোন স্টেশনে দাঁড়ায় আর যাত্রায় কত সময় লাগে, সব ট্রেনের পেজে দেখতে পাবেন।</p>
<form class="train-widget-form" action="../train" method="get">
<label class="train-widget-field"><span>কোথা থেকে</span>
<select name="from" id="postTrainFrom" aria-label="কোথা থেকে যাবেন">{options("ঢাকা")}</select></label>
<button type="button" class="train-widget-swap" aria-label="স্টেশন উল্টে দিন"
 onclick="var a=document.getElementById('postTrainFrom'),b=document.getElementById('postTrainTo'),t=a.value;a.value=b.value;b.value=t;">⇄</button>
<label class="train-widget-field"><span>কোথায়</span>
<select name="to" id="postTrainTo" aria-label="কোথায় যাবেন">{options(to_station)}</select></label>
<button type="submit" class="btn btn-primary train-widget-btn">ট্রেন খুঁজুন →</button>
</form>
<p class="train-widget-note">সময়সূচি আনুমানিক — টিকিট কাটার আগে অফিসিয়াল ই-টিকিট সাইটে যাচাই করে নিন।</p>
</div>"""

BUS_PLACES = ["ঢাকা","গাজীপুর","নারায়ণগঞ্জ","টাঙ্গাইল","কিশোরগঞ্জ","মানিকগঞ্জ","মুন্সীগঞ্জ",
 "নরসিংদী","ফরিদপুর","গোপালগঞ্জ","মাদারীপুর","রাজবাড়ী","শরীয়তপুর","চট্টগ্রাম",
 "কক্সবাজার","বান্দরবান","রাঙ্গামাটি","খাগড়াছড়ি","কুমিল্লা","চাঁদপুর","ব্রাহ্মণবাড়িয়া",
 "ফেনী","নোয়াখালী","লক্ষ্মীপুর","খুলনা","যশোর","কুষ্টিয়া","সাতক্ষীরা","বাগেরহাট",
 "ঝিনাইদহ","মাগুরা","নড়াইল","চুয়াডাঙ্গা","মেহেরপুর","রাজশাহী","বগুড়া","পাবনা",
 "সিরাজগঞ্জ","নওগাঁ","নাটোর","চাঁপাইনবাবগঞ্জ","জয়পুরহাট","বরিশাল","পটুয়াখালী",
 "ভোলা","বরগুনা","পিরোজপুর","ঝালকাঠি","সিলেট","মৌলভীবাজার","হবিগঞ্জ","সুনামগঞ্জ",
 "রংপুর","দিনাজপুর","কুড়িগ্রাম","গাইবান্ধা","লালমনিরহাট","নীলফামারী","পঞ্চগড়",
 "ঠাকুরগাঁও","ময়মনসিংহ","জামালপুর","নেত্রকোণা","শেরপুর",
 "কুয়াকাটা","শ্রীমঙ্গল","টেকনাফ","বেনাপোল","সাজেক","দর্শনা"]

def bus_widget(p):
    """ট্রেন উইজেটের নিচে বাস বাছাই — সার্চে সরাসরি বাস পেজে
    ওই রুটের অপারেটর, ভাড়া, কাউন্টার ও হেল্পলাইন নম্বর (?from=&to=)।"""
    world_note = "বিদেশ ভ্রমণের পোস্ট হলেও দেশের ভেতরে যাতায়াতের জন্য — " if p.get("category") == "বিশ্বভ্রমণ" else ""
    district = re.sub(r"\s*\(.*?\)\s*$", "", p.get("district", "")).strip()
    sajek_note = ('<p class="train-widget-note">⚠️ সাজেক পর্যটকদের জন্য বন্ধ (পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — '
                  'বুকিং বা অগ্রিম টাকা দেবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।</p>'
                  )
    to_place = district if district in BUS_PLACES else "কক্সবাজার"
    if to_place == "ঢাকা":
        to_place = "কক্সবাজার"
    def options(selected):
        return "".join(
            f'<option value="{html.escape(s)}"{" selected" if s == selected else ""}>{html.escape(s)}</option>'
            for s in BUS_PLACES)
    return f"""
<div class="train-widget bus-widget">
<h2>🚌 বাসে যেতে চান?</h2>
<p>{world_note}কোথা থেকে কোথায় যাবেন পছন্দ করুন — ওই রুটের বাস অপারেটর, কাউন্টার এলাকা, আনুমানিক ভাড়া, ছাড়ার সময় আর কাউন্টার ও হেল্পলাইন নম্বর বাসের পেজে দেখতে পাবেন।</p>
<form class="train-widget-form" action="../bus" method="get">
<label class="train-widget-field"><span>কোথা থেকে</span>
<select name="from" id="postBusFrom" aria-label="কোথা থেকে যাবেন">{options("ঢাকা")}</select></label>
<button type="button" class="train-widget-swap" aria-label="জায়গা উল্টে দিন"
 onclick="var a=document.getElementById('postBusFrom'),b=document.getElementById('postBusTo'),t=a.value;a.value=b.value;b.value=t;">⇄</button>
<label class="train-widget-field"><span>কোথায়</span>
<select name="to" id="postBusTo" aria-label="কোথায় যাবেন">{options(to_place)}</select></label>
<button type="submit" class="btn btn-primary train-widget-btn">বাস খুঁজুন →</button>
</form>
<p class="train-widget-note">ভাড়া ও সময় আনুমানিক — টিকিট কাটার আগে কাউন্টারে কল করে বা অনলাইনে যাচাই করে নিন। <a href="../route?from=ঢাকা&to={to_place}">🧭 ম্যাপে রুট দেখুন →</a></p>
{sajek_note}</div>"""

_COVER_OWNERS = None
def _cover_owners():
    """cover ছবি -> মালিক slug। একই ছবি দুই পোস্টের cover হলে
    build-এ সতর্কতা; অন্য পোস্টের cover কার্ড fallback হিসেবে নয়।"""
    global _COVER_OWNERS
    if _COVER_OWNERS is None:
        _COVER_OWNERS = {}
        for f in sorted((ROOT / "content" / "posts").glob("*.md")):
            head = f.read_text(encoding="utf-8", errors="ignore")[:4000]
            m = re.search(r'^cover:\s*"?([^"\n]+)"?', head, re.M)
            if not m:
                continue
            key = m.group(1).split("?")[0]
            if key in _COVER_OWNERS:
                print(f"WARNING duplicate cover: {key} "
                      f"({_COVER_OWNERS[key]}, {f.stem})")
            else:
                _COVER_OWNERS[key] = f.stem
    return _COVER_OWNERS


def district_borrowed_image(district_slug, own_slug=""):
    """ধার করা জেলার ছবি: অন্য পোস্টের cover নয় এমন প্রথম ছবি
    (guide/hotel/park কার্ডে একই ছবি ৩ বার নয় — user 2026-12-30)।
    না পেলে জেলার দ্বিতীয় ছবি, তাও না হলে প্রথমটি।"""
    page = ROOT / "districts" / f"{district_slug}.html"
    if page.exists():
        txt = page.read_text(encoding="utf-8", errors="ignore")
        imgs = []
        for m in re.finditer(r'<figure[^>]*>\s*<img[^>]+src="([^"]+)"[^>]*>'
                             r'(?:\s*<figcaption>(.*?)</figcaption>)?', txt, re.S):
            u = html.unescape(m.group(1))
            if ("logo" in u or "avatar" in u or u.startswith("data:")
                    or u.lower().split("?")[0].endswith(".svg")):
                continue
            credit = ""
            if m.group(2):
                span = re.search(r"<span>(.*?)</span>", m.group(2), re.S)
                raw = span.group(1) if span else m.group(2)
                credit = re.sub(r"\s+", " ",
                                html.unescape(re.sub(r"<[^>]+>", " ", raw))).strip()
                credit = re.sub(r"\s*উৎস ও লাইসেন্স\s*$", "", credit).strip()
            imgs.append((u, credit))
        owners = _cover_owners()
        free = [(u, c) for u, c in imgs
                if not owners.get(u.split("?")[0])
                or owners.get(u.split("?")[0]) == own_slug]
        # প্রথম free ছবি district guide কার্ডে যায়; ধার করা (hotel) কার্ডে
        # দ্বিতীয়টি, যাতে guide/hotel একই ছবি না দেখায়
        if len(free) > 1:
            u, credit = free[1]
            return card_img_url(u), credit
        if free:
            u, credit = free[0]
            return card_img_url(u), credit
        if len(imgs) > 1:
            u, credit = imgs[1]
            return card_img_url(u), credit
        if imgs:
            u, credit = imgs[0]
            return card_img_url(u), credit
    return district_card_image(district_slug)


def post_card_image(p):
    """কার্ডের ছবি + ভাঙা হলে জেলার ছবি (fallback)। ক্রেডিট কার্ডে দেখানো হয় না।
    অন্য পোস্টের cover ছবি fallback হিসেবে reuse হয় না (duplicate রোধ)।"""
    img = card_img_url(p["cover"]) if p.get("cover") and not p["cover"].lower().split("?")[0].endswith(".svg") else ""
    if not img:
        owners = _cover_owners()
        for m in re.finditer(r'!\[[^\]]*\]\((https?://.+)\)\s*$', p["body"], re.M):
            cand = m.group(1).split("?")[0]
            if cand.lower().endswith(".svg"):
                continue
            owner = owners.get(cand)
            if owner and owner != p.get("slug"):
                continue
            img = card_img_url(m.group(1)); break
    if not img and p.get("district") and DISTRICT_SLUG.get(p["district"]):
        img, _ = district_borrowed_image(DISTRICT_SLUG[p["district"]],
                                         p.get("slug", ""))
    # ভাঙা/নেই ছবিতে অন্য জায়গার ছবি নয় — কার্ডে জায়গার নামসহ নিরপেক্ষ প্লেসহোল্ডার
    onerror = "this.onerror=null;this.remove()"
    return img, onerror

# ---------- English/Banglish SEO (দৃশ্যমান বাংলা বদলায় না; শুধু meta/JSON-LD/alt) ----------
_GENERIC_ALIAS_KEYS = {"হোটেল", "রিসোর্ট", "ট্রেন", "হাউসবোট", "পার্ক", "ইকো পার্ক",
    "উদ্যান", "লেক", "চিড়িয়াখানা", "জাদুঘর", "চা বাগান", "সমুদ্র সৈকত", "দ্বীপ",
    "ঝরনা", "মসজিদ", "মন্দির", "ফোন নম্বর", "স্টেশন", "রেলওয়ে", "এক্সপ্রেস",
    "টিকিট", "ভাড়া", "কাউন্টার", "হেল্পলাইন", "বাস", "খাবার", "হোস্টেল", "ভ্রমণ",
    "গাইড", "নদী", "পাহাড়", "হাওর", "বাজার", "ঘাট", "সেতু", "লঞ্চ", "নৌকা",
    "বন", "গ্রাম", "শহর", "জেলা", "বিভাগ", "ভিসা", "বাজেট", "খরচ", "থাকা",
    "দর্শনীয়", "সমুদ্র", "সৈকত", "বিশ্বভ্রমণ", "আম", "লিচু", "মিষ্টি", "পিঠা",
    "চা", "দই", "গুড়", "পনির", "ইলিশ", "শুঁটকি", "কাচ্চি", "বিরিয়ানি"}
def post_english_names(p):
    """পোস্টের জায়গার পরিচিত English/Banglish রূপ — aliases ডেটা থেকেই,
    নতুন নাম বানানো নয়। জায়গা/দেশের নাম আগে, তারপর জেলার নাম।"""
    district = _clean_district(p.get("district", ""))
    title = p.get("title", "")
    slug = DISTRICT_SLUG.get(district)
    district_names = district_aliases_en(slug) if slug else []
    place_names = []
    for bn in sorted(PLACE_ALIASES, key=len, reverse=True):
        if bn in _GENERIC_ALIAS_KEYS or bn == district or bn == "বাংলাদেশ":
            continue
        # শব্দের শুরুতে মিলতে হবে — "জ্বালিয়ে"-র ভেতরের "বালি" বা
        # "প্রাচীন"-এর ভেতরের "চীন" যেন জায়গার নাম না হয়
        # পরের অক্ষর স্বরচিহ্ন/য়া হলে অন্য শব্দ ("বালিয়া", "বালিয়াটি" ≠ বালি);
        # বিভক্তি (র/তে/য়/কে) চলবে
        if re.search(r"(?<![\u0980-\u09ff])" + re.escape(bn) + r"(?![ািীুূৃেৈোৌ]|য়া)", title):
            place_names = PLACE_ALIASES[bn][:2]
            break
    if not place_names and not district_names and "বাংলাদেশ" in title:
        place_names = PLACE_ALIASES["বাংলাদেশ"][:2]
    # জেলা গাইড/হোটেল পোস্টে জেলার নামই প্রধান; দর্শনীয়/বিশ্ব পোস্টে জায়গা/দেশ
    if p.get("category") in ("জেলা গাইড", "হোটেল ও রিসোর্ট"):
        names = district_names + place_names
    else:
        names = place_names + district_names
    seen, out = set(), []
    for n in names:
        if n.lower() not in seen:
            seen.add(n.lower()); out.append(n)
    return out[:4]

def post_meta_desc(p):
    """meta description: English জায়গার নাম স্বাভাবিক বাক্যে (না থাকলে);
    হোটেল পোস্টে English নাম + phone number নিশ্চিত করা হয়।"""
    desc = (p.get("description") or p["title"]).strip()
    names = post_english_names(p)
    if not names:
        return desc
    eng = names[0]
    if eng.lower() in desc.lower():
        if p.get("category") == HOTEL_CATEGORY and "phone number" not in desc.lower():
            desc += f" {eng} hotels with phone number."
        return desc
    if p.get("category") == HOTEL_CATEGORY:
        suffix = f" {eng} hotels and resorts — phone number, address and room rent."
    elif p.get("category") == "জেলা গাইড":
        suffix = f" {eng} travel guide — places to visit, hotels, phone number, how to go and cost."
    elif p.get("category") == "বিশ্বভ্রমণ":
        suffix = f" {eng} travel guide — places to visit, how to go and cost."
    else:
        place = "" if eng == "Bangladesh" else " in Bangladesh"
        suffix = f" {eng} travel guide{place} — places to visit, how to go and cost."
    # SEO 2027-01-02: English tail যেন 160 অক্ষরে কেটে না যায় —
    # বাংলা অংশ ছোট করে পুরো tail রাখা হয় (ellipsis ছাড়া)।
    if len(desc) + len(suffix) > 160:
        room = 160 - len(suffix)
        cut = desc[:room].rsplit(" ", 1)[0].rstrip(" ,;—–-")
        # বাক্য শেষ থাকলে সেখানেই থামা (পরিষ্কার snippet)
        for sep in ("। ", ". "):
            idx = cut.rfind(sep)
            if idx >= 70:
                cut = cut[:idx + 1]
                break
        desc = cut
    return desc + suffix

def post_seo_title(p):
    """<title>-এ English নাম বন্ধনীতে — শুধু title ছোট হলে (দৃশ্যমান H1 বদলায় না)।"""
    names = post_english_names(p)
    if names and names[0].lower() not in p["title"].lower() and len(p["title"]) <= 55:
        return f"{p['title']} ({names[0]})"
    return p["title"]

def post_keywords(p):
    names = post_english_names(p)
    if not names:
        return None
    eng = names[0]
    if p.get("category") == HOTEL_CATEGORY:
        extra = [f"{eng} hotels", f"{eng} hotel phone number"]
    elif p.get("category") == "জেলা গাইড":
        extra = [f"{eng} travel guide", f"{eng} hotels phone number"]
    else:
        extra = [f"{eng} travel guide", f"{eng} places to visit"]
    district = _clean_district(p.get("district", ""))
    kw = names[:3] + extra + ([f"{district} ভ্রমণ গাইড"] if district else [])
    seen, out = set(), []
    for k in kw:
        if k.lower() not in seen:
            seen.add(k.lower()); out.append(k)
    return out[:7]


def banglish_district_phrase(slug):
    """বাংলিশে মানুষ যেভাবে খোঁজে: 'munshiganjer dorshoniyo sthan'।"""
    stem = slug.replace("-", " ")
    suffix = "r" if stem[-1:] in "aeiou" else "er"
    return f"{stem}{suffix} dorshoniyo sthan"

# বন্ধ/নিষেধাজ্ঞার জায়গা — English লাইনে যাওয়ার উপায়/খরচের প্রতিশ্রুতি নয়,
# বন্ধের অবস্থার কথা (২৫ ডিসেম্বর ২০২৬ পর্যন্ত যাচাই করা অবস্থা)
CLOSED_NOTE_SLUGS = {
    "sajek-valley-rangamati": "সাজেক বন্ধের সর্বশেষ অবস্থা জানতে পারবেন — ২২ অক্টোবর ২০২৬ থেকে পরবর্তী নির্দেশ না দেওয়া পর্যন্ত পর্যটকদের জন্য বন্ধ, এখন যাওয়া যাবে না, বুকিং করবেন না",
    "bogalake-bandarban": "বগালেকে ভ্রমণ নিষেধাজ্ঞার সর্বশেষ অবস্থা জানতে পারবেন — ১৯ ডিসেম্বর ২০২৬ থেকে রুমায় পর্যটক ভ্রমণে নিষেধাজ্ঞা, এখন যাওয়া যাবে না, বুকিং করবেন না",
    "debotakhum-bandarban": "দেবতাখুমে ভ্রমণ নিষেধাজ্ঞার সর্বশেষ অবস্থা জানতে পারবেন — ১৯ ডিসেম্বর ২০২৬ থেকে রোয়াংছড়িতে পর্যটক ভ্রমণে নিষেধাজ্ঞা, এখন যাওয়া যাবে না, বুকিং করবেন না",
    "nilgiri-bandarban": "নীলগিরি রুটে নিরুৎসাহের সর্বশেষ অবস্থা জানতে পারবেন — ১০ ডিসেম্বর ২০২৬-এর নির্দেশনায় ওই রুটে ভ্রমণে নিরুৎসাহিত করা হয়েছে, এখন যাবেন না, বুকিং করবেন না",
    "bandarban-travel-guide": "বান্দরবান শহরকেন্দ্রিক ঘোরার তথ্য আর রুমা-থানচি-রোয়াংছড়ির নিষেধাজ্ঞা ও নীলগিরি রুটে নিরুৎসাহের সর্বশেষ অবস্থা পাবেন — আক্রান্ত এলাকায় এখন যাবেন না, বুকিং করবেন না",
}

def _slug_english_name(p, district_slug):
    """জায়গার নিজের English নাম slug থেকেই (সাইটের নিজের নামকরণ) —
    alias তালিকায় না থাকলে জেলার generic নামের বদলে এটি।"""
    tokens = [w for w in (p.get("slug") or "").split("-") if w]
    if district_slug:
        dt = district_slug.split("-")
        if tokens[-len(dt):] == dt:
            tokens = tokens[:-len(dt)]
    if not tokens:
        return ""
    special = {"coxs": "Cox's", "st": "St."}
    return " ".join(special.get(w, w.capitalize()) for w in tokens)

def english_banglish_note(p):
    """দৃশ্যমান ছোট লাইন: English/Banglish-এ খুঁজলেও এই গাইড মিলবে।
    জেলা গাইড + দর্শনীয় স্থান পোস্টে; লুকানো লেখা নয়, পাঠকের কাজে লাগে।"""
    district = _clean_district(p.get("district", ""))
    slug = DISTRICT_SLUG.get(district)
    names = post_english_names(p)
    closed = CLOSED_NOTE_SLUGS.get(p.get("slug") or "")
    if closed and names:
        eng = names[0]
        return (f'<p class="seo-alias-note">ইংরেজিতে <strong>{html.escape(eng)} travel guide</strong>'
                f' লিখে খুঁজলেও এই পেজেই {closed}।</p>')
    if p.get("category") == "জেলা গাইড" and slug and names:
        eng = names[0]
        banglish = banglish_district_phrase(slug)
        variants = [
            f"ইংরেজিতে <strong>{html.escape(eng)} tourist places</strong> বা বাংলিশে <strong>{html.escape(banglish)}</strong> লিখে খুঁজলেও এই গাইডেই {html.escape(district)} জেলার দর্শনীয় স্থান, যাওয়ার উপায় ও খরচের তথ্য পাবেন।",
            f"অনেকে ইংরেজিতে <strong>{html.escape(eng)} travel guide</strong>, বাংলিশে <strong>{html.escape(banglish)}</strong> লিখে খোঁজেন — {html.escape(district)} ঘোরার সব দরকারি তথ্য এই পেজেই সাজানো আছে।",
            f"<strong>{html.escape(eng)} tourist places</strong> কিংবা বাংলিশে <strong>{html.escape(banglish)}</strong> — যেভাবেই খুঁজুন, {html.escape(district)} জেলার দর্শনীয় স্থান আর যাতায়াত-খরচের হিসাব এখানেই পাবেন।",
        ]
        text = variants[sum(slug.encode()) % len(variants)]
        return f'<p class="seo-alias-note">{text}</p>'
    if p.get("category") == "দর্শনীয় স্থান" and names:
        eng = names[0]
        # জেলার generic নাম এলে জায়গার নিজের English নাম (slug থেকে) —
        # যেমন ইদ্রাকপুর কেল্লায় "Munshiganj" নয়, "Idrakpur Fort"
        district_names = district_aliases_en(slug) if slug else []
        place_eng = _slug_english_name(p, slug)
        if place_eng and place_eng.lower() != eng.lower() and (
                (district_names and eng.lower() == district_names[0].lower())
                or (len(place_eng) > len(eng) and eng.lower() in place_eng.lower())):
            eng = place_eng
        banglish = eng.lower()
        return (f'<p class="seo-alias-note">ইংরেজিতে <strong>{html.escape(eng)} travel guide</strong>'
                + (f' বা বাংলিশে <strong>{html.escape(banglish)}</strong>' if banglish.lower() != eng.lower() else '')
                + ' লিখে খুঁজলেও এই গাইডেই যাওয়ার উপায় ও খরচের তথ্য পাবেন।</p>')
    return ""

def card_alt(p):
    """কার্ড/থাম্বনেইলের অর্থবহ alt: জায়গার নাম + English রূপ (ক্রেডিট নয়)।"""
    base = re.split(r"\s+[—–-]\s+|:", p.get("title", ""))[0].strip()
    names = post_english_names(p)
    if names and names[0].lower() not in base.lower():
        base = f"{base} ({names[0]})"
    return base

def post_cover_credit(p):
    """কভার ছবির ক্রেডিট (ডেটায় রাখার জন্য; thumbnail-এ দেখানো হয় না)।"""
    if p.get("cover"):
        return strip_md_links(p.get("cover_credit", ""))
    m = re.search(r"!\[[^\]]*\]\(https?://[^\n]+\)\s*\n\*([^\n]+)", p.get("body", ""))
    if m:
        return strip_md_links(m.group(1).strip().strip("*"))
    district = _clean_district(p.get("district", ""))
    if district and DISTRICT_SLUG.get(district):
        _img, credit = district_card_image(DISTRICT_SLUG[district])
        return strip_md_links(credit)
    return ""

def srcset_url(u):
    return u.replace(",", "%2C")

def borrowed_cover_html(p):
    """নিজস্ব কভার না থাকলে কার্ডে ধার করা জেলার ছবিটাই পোস্ট পেজেও
    ক্রেডিটসহ দেখানো হয় (audit 2026-12-26) — ছবি যেখানেই দেখা যাবে,
    ক্রেডিটও সেখানে থাকবে। লেখার ভেতরে ছবি থাকলে দ্বিতীয়বার নয়।"""
    if p.get("cover") or "![" in p.get("body", ""):
        return ""
    district = _clean_district(p.get("district", ""))
    if not district or not DISTRICT_SLUG.get(district):
        return ""
    img, credit = district_borrowed_image(DISTRICT_SLUG[district],
                                          p.get("slug", ""))
    if not img:
        return ""
    credit = strip_md_links(credit)
    src_link = ""
    if "Special:FilePath/" in img:
        fname = img.split("Special:FilePath/")[-1].split("?")[0]
        src_link = (f' <a href="https://commons.wikimedia.org/wiki/File:{fname}"'
                    ' target="_blank" rel="noopener">উৎস ও লাইসেন্স</a>')
    caption = (f"<figcaption><span>{html.escape(credit)}{src_link}</span></figcaption>"
               if credit or src_link else "")
    return (f'<figure class="guide-cover"><img src="{html.escape(card_img_url(img, 1200))}" '
            f'srcset="{html.escape(srcset_url(card_img_url(img, 640)))} 640w, '
            f'{html.escape(srcset_url(card_img_url(img, 1200)))} 1200w" '
            f'sizes="(max-width:640px) 100vw, 900px" width="1200" height="675" '
            f'alt="{html.escape(card_alt(p))}" fetchpriority="high" decoding="async" '
            f'onerror="this.onerror=null;this.closest(\'figure\').remove()">'
            + caption + "</figure>")

def read_strip(pool, prefix, strip_no, per_strip=6):
    """'পড়ে দেখুন' অনুভূমিক স্ট্রিপ — জনপ্রিয় পোস্টের ছোট কার্ড, স্ক্রলযোগ্য।
    strip_no অনুযায়ী বাছাই ঘোরে, তাই প্রতি স্ট্রিপে আলাদা পোস্ট আসে।"""
    if not pool:
        return ""
    start = (strip_no * per_strip) % len(pool)
    picks = [pool[(start + i) % len(pool)] for i in range(min(per_strip, len(pool)))]
    cards = []
    for p in picks:
        img, onerror = post_card_image(p)
        thumb = (f'<span class="read-mini-thumb">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + '</span>')
        cards.append(f"""
<a class="read-mini" href="{prefix}{p['slug']}">
<span class="read-mini-body"><span class="read-mini-cat">{html.escape(p['category'])}</span>
<span class="read-mini-title">{html.escape(p['title'])}</span>
<span class="read-mini-pill">পড়ুন</span></span>{thumb}</a>""")
    return f"""
<section class="read-strip" aria-label="পড়ে দেখুন">
<div class="read-strip-head"><h2>পড়ে দেখুন</h2>
<div class="read-strip-arrows"><button type="button" class="read-arrow" data-read-prev aria-label="আগের পোস্টগুলো দেখুন">‹</button><button type="button" class="read-arrow" data-read-next aria-label="পরের পোস্টগুলো দেখুন">›</button></div></div>
<div class="read-strip-track">{''.join(cards)}</div>
</section>"""

def build_card_data(posts):
    """js/card-data.js + js/explore-data.js — lazy কার্ডের ডেটা
    (explore/posts index HTML-এ inline নয়, interaction-এ লোড হয়)।"""
    cards = {}
    explore_rows = []
    for p in posts:
        district = _clean_district(p.get("district", ""))
        division = DISTRICT_DIVISION.get(district, "")
        img, _oe = post_card_image(p)
        desc = p.get("description", "")
        if len(desc) > 140:
            desc = desc[:140].rsplit(" ", 1)[0] + "…"
        cards[p["slug"]] = [p["title"], desc, img or "", district,
                            p["category"], p.get("date", ""), division]
        explore_rows.append([p["slug"], p["title"], desc, img or "", district,
                             division, p["category"], p.get("date", ""),
                             norm_text(f"{p['title']} {district} {division} {p['category']}"),
                             1 if p.get("popular", "").lower() == "true" else 0])
    (ROOT / "js" / "card-data.js").write_text(
        "// lazy কার্ড ডেটা — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        + "window.CARD_DATA = "
        + json.dumps(cards, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    (ROOT / "js" / "explore-data.js").write_text(
        "// explore lazy কার্ড ডেটা — tools/build_posts.py দিয়ে তৈরি\n"
        + "window.EXPLORE_DATA = "
        + json.dumps(explore_rows, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")

def post_cards(items, prefix="", strip_pool=None, lazy_after=None):
    """পোস্ট কার্ডের গ্রিড; prefix: posts/ থেকে হলে "", রুট থেকে হলে "posts/"
    strip_pool দিলে প্রতি ৬টি কার্ডের পর 'পড়ে দেখুন' স্ট্রিপ বসে।"""
    if not items:
        return '<p class="empty-note">এই ক্যাটাগরিতে এখনো কোনো পোস্ট নেই।</p>'
    out = []
    for p in items:
        div = DISTRICT_DIVISION.get(p.get("district", ""), "")
        chips = f'<span class="chip">{html.escape(p["category"])}</span>'
        if p.get("district"):
            chips += f'<span class="chip">📍 {html.escape(p["district"])}</span>'
        if p.get("date"):
            chips += f'<span class="chip">{html.escape(p["date"])}</span>'
        img, onerror = post_card_image(p)
        place = p.get("district") or p["category"]
        thumb = (f'<a class="guide-thumb" href="{prefix}{p["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + f'<span class="place">{html.escape(place)}</span>'
                 + '</a>')
        out.append(f"""
<article class="guide-card post-card" data-division="{html.escape(div)}" data-district="{html.escape(p.get('district',''))}">{thumb}<div class="guide-body">
<div class="guide-meta">{chips}</div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape((p.get('description','')[:140].rsplit(' ',1)[0]+'…') if len(p.get('description',''))>140 else p.get('description',''))}</p>
<a class="guide-link" href="{prefix}{p['slug']}">পড়ুন →</a>
</div></article>""")
    if lazy_after and len(out) > lazy_after:
        # ভারী তালিকা (posts index/category, audit 2026-12-25): প্রথম
        # lazy_after কার্ড static (SEO/no-JS), বাকি js/card-data.js থেকে
        # js/card-lazy.js "আরও দেখুন"-এ লোড করে রেন্ডার করে;
        # noscript-এ সব লিংক crawlable থাকে।
        slugs = [p["slug"] for p in items[lazy_after:]]
        noscript = "".join(
            f'<li><a href="{prefix}{p["slug"]}">{html.escape(p["title"])}</a></li>'
            for p in items[lazy_after:])
        script_prefix = "../" if prefix == "" else ""
        strip = read_strip(strip_pool, prefix, 0) if strip_pool else ""
        return ('<div data-lazy-cards data-lazy-prefix="' + html.escape(prefix) + '">'
                '<div class="card-grid" data-lazy-grid>' + "".join(out[:lazy_after]) + "</div>"
                + strip
                + '<script type="application/json" data-lazy-data>'
                + json.dumps(slugs, ensure_ascii=False, separators=(",", ":"))
                + "</script>"
                + "<noscript><ul>" + noscript + "</ul></noscript>"
                + '<div class="explore-more-wrap"><button type="button" '
                  'class="btn btn-primary" data-lazy-more>আরও দেখুন ↓</button></div>'
                + f'<script src="{script_prefix}js/card-lazy.js?v=20261227enproper2" defer></script>'
                + "</div>")
    if not strip_pool:
        return '<div class="card-grid">' + "".join(out) + "</div>"
    # প্রতি ৬টি কার্ডের পর পূর্ণ-প্রস্থের 'পড়ে দেখুন' স্ট্রিপ (শেষে নয়)
    parts, strip_no = [], 0
    for i in range(0, len(out), 6):
        parts.append('<div class="card-grid">' + "".join(out[i:i + 6]) + "</div>")
        if i + 6 < len(out):
            parts.append(read_strip(strip_pool, prefix, strip_no))
            strip_no += 1
    script_prefix = "../" if prefix == "" else ""
    parts.append(f'<script src="{script_prefix}js/read-strip.js?v=20261221hardinge" defer></script>')
    return "".join(parts)

def _clean_district(name):
    return re.sub(r"\s*\(.*?\)\s*$", "", name or "").strip()

def ensure_district_widgets():
    """জেলা পেজেও (districts/*.html) পোস্টের মতোই শেষে ট্রেন+বাস উইজেট।
    build_districts.py চালানোর পর build_posts.py চালালে এখান থেকে বসে;
    আগের উইজেট থাকলে সরিয়ে নতুন করে বসায়, তাই ডুপ্লিকেট হয় না।"""
    slug_to_bn = {v: k for k, v in DISTRICT_SLUG.items()}
    for f in sorted((ROOT / "districts").glob("*.html")):
        if f.name == "index.html" or f.stem not in slug_to_bn:
            continue
        page = f.read_text(encoding="utf-8")
        page = re.sub(r'\s*<div class="train-widget(?: bus-widget)?">.*?</div>', "", page, flags=re.S)
        post = {"category": "জেলা গাইড", "district": slug_to_bn[f.stem]}
        widgets = train_widget(post) + bus_widget(post)
        if "</article>" in page:
            page = page.replace("</article>", widgets + "\n</article>", 1)
            if "place-combobox." not in page:
                scripts = ('<script src="../js/aliases.js?v=20261221hardinge" defer></script>'
                           '<script src="../js/trilingual-search.js?v=20261221hardinge" defer></script>'
                           '<script src="../js/stations-data.js?v=20261221hardinge" defer></script>'
                           '<script src="../js/place-combobox.js?v=20261221hardinge" defer></script>')
                page = page.replace("</body>", scripts + "\n</body>", 1)
            f.write_text(page, encoding="utf-8")


def related_posts(current, posts, limit=6):
    """পোস্টের শেষে 'এই এলাকায় আরও দেখুন' — একই জেলার দর্শনীয় স্থান ও
    জনপ্রিয় পোস্ট আগে, তারপর জেলা গাইড ও হোটেল পোস্ট (নিজেরটা বাদে)।
    গাইড/হোটেলের জন্য জায়গা রাখা হয় যাতে দর্শনীয় স্থান বেশি হলেও ওগুলো আসে।"""
    district = _clean_district(current.get("district", ""))
    others = [q for q in posts if q["slug"] != current["slug"]]
    if not district:
        if current.get("category") == "বিশ্বভ্রমণ":
            same_cat = [q for q in others if q["category"] == "বিশ্বভ্রমণ"]
            pop = [q for q in others if q.get("popular", "").lower() == "true" and q not in same_cat]
            picks = (same_cat + pop)[:limit]
            heading, sub = "বিশ্বভ্রমণে আরও দেখুন", "অন্য দেশের গাইড আর পাঠকদের পছন্দের জনপ্রিয় পোস্টগুলো দেখে নিন।"
        else:
            picks = [q for q in others if q.get("popular", "").lower() == "true"][:limit]
            heading, sub = "আরও পড়ুন", "পাঠকদের পছন্দের জনপ্রিয় গাইডগুলো দেখে নিন।"
    else:
        same = [q for q in others if _clean_district(q.get("district", "")) == district]
        def pop(q): return q.get("popular", "").lower() == "true"
        sights = sorted([q for q in same if q["category"] == "দর্শনীয় স্থান"],
                        key=lambda q: (not pop(q),))
        guide = [q for q in same if q["category"] == "জেলা গাইড"]
        hotel = [q for q in same if q["category"] == HOTEL_CATEGORY]
        rest = sorted([q for q in same if q not in sights and q not in guide and q not in hotel],
                      key=lambda q: (not pop(q),))
        tail = (guide[:1] + hotel[:1])
        picks = (sights + rest)[:max(0, limit - len(tail))] + tail
        if len(picks) < limit:  # জায়গা থাকলে বাকি দর্শনীয়/অন্য পোস্ট দিয়ে ভরুন
            for q in sights + rest + guide[1:] + hotel[1:]:
                if q not in picks and len(picks) < limit:
                    picks.append(q)
        heading = "এই এলাকায় আরও দেখুন"
        sub = f"{district} এলাকার দর্শনীয় স্থান আর জনপ্রিয় পোস্টগুলো দেখে নিন।"
    if not picks:
        return ""
    cards = []
    for q in picks[:limit]:
        img, onerror = post_card_image(q)
        star = '<span class="related-star" title="জনপ্রিয়">⭐ জনপ্রিয়</span>' if q.get("popular", "").lower() == "true" else ""
        thumb = (f'<span class="related-thumb">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(q))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + "</span>")
        cards.append(f"""
<a class="related-card" href="{q['slug']}">{thumb}
<span class="related-body"><span class="related-meta"><span class="related-cat">{html.escape(q['category'])}</span>{star}</span>
<span class="related-title">{html.escape(q['title'])}</span>
<span class="related-more">পড়ুন →</span></span></a>""")
    return f"""
<section class="related-posts" aria-label="{html.escape(heading)}">
<h2>📍 {html.escape(heading)}</h2>
<p class="related-sub">{html.escape(sub)}</p>
<div class="related-grid">{''.join(cards)}</div>
</section>"""

def hero(crumb, title, sub=""):
    return f"""
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#12437c)">
<div class="container"><p class="breadcrumb">{crumb}</p>
<h1>{title}</h1>{f'<p class="district-hero-sub">{sub}</p>' if sub else ''}</div></section>"""



BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
def bn_num(n): return str(n).translate(BN_DIGITS)
def update_hero_stats(posts):
    """হোমপেজের হিরো সংখ্যা পোস্ট থেকে নিজে নিজে বসে — নতুন পোস্টে বাড়ে।"""
    idx = ROOT / "index.html"
    if not idx.exists(): return
    _district_names = {re.sub(r"\s*\(.*?\)\s*$", "", p["district"]).strip() for p in posts if p.get("district")}
    # একই জেলার দুই বানান (নেত্রকোনা/নেত্রকোণা) একটাই জেলা — slug ধরে গোনা;
    # posts এখানে শুধু লাইভ (draft/ভবিষ্যৎ শিডিউল main()-এ বাদ), তাই
    # পোস্ট সংখ্যা = লাইভ পোস্ট সংখ্যা, build-এ নিজে নিজে ঠিক হয়।
    districts = {DISTRICT_SLUG.get(d, d) for d in _district_names}
    divisions = {DISTRICT_DIVISION[d] for d in _district_names if d in DISTRICT_DIVISION}
    hotels = 0
    data = ROOT / "js" / "hotels-data.js"
    if data.exists(): hotels = data.read_text(encoding="utf-8").count('"slug":')
    # data-count: হোমপেজে সংখ্যা গুনে ওঠার অ্যানিমেশনের লক্ষ্য (js/main.js);
    # লেখা সংখ্যাটাই আসল — JS না থাকলে/অ্যানিমেশন বন্ধ থাকলেও ঠিক সংখ্যা দেখায়।
    stats = (f'<ul class="hero-stats">'
             f'<li><strong data-count="{len(districts)}">{bn_num(len(districts))}</strong><span>জেলার গাইড</span></li>'
             f'<li><strong data-count="{len(divisions)}">{bn_num(len(divisions))}</strong><span>বিভাগ</span></li>'
             f'<li><strong data-stat="posts" data-count="{len(posts)}">{bn_num(len(posts))}</strong><span>পোস্ট</span></li>'
             f'<li><strong data-count="{hotels}">{bn_num(hotels)}</strong><span>হোটেল ও রিসোর্ট</span></li></ul>')
    text = idx.read_text(encoding="utf-8")
    text2 = re.sub(r'<ul class="hero-stats">.*?</ul>', stats, text, count=1, flags=re.S)
    if text2 != text: idx.write_text(text2, encoding="utf-8")
    print(f"hero stats: {len(districts)} districts, {len(divisions)} divisions, {len(posts)} posts, {hotels} hotels")

def hero_search_home():
    """হোমপেজ হিরো সার্চ: টিকিট-স্টাব ধাঁচের সাদা কার্ড (নিজস্ব সাজ)।
    id/data-* আগের মতোই — js/search.js-এর ত্রিভাষিক সার্চ অপরিবর্তিত।"""
    idx = ROOT / "index.html"
    if not idx.exists(): return
    block = """<!-- HERO-SEARCH-START -->
      <form class="hero-search ticket-search" id="heroSearch" role="search" data-site-search data-base="">
        <div class="ticket-main">
          <div class="ticket-meta"><span class="ticket-label">🎫 গন্তব্য</span><span class="ticket-date" data-ticket-date></span></div>
          <label class="sr-only" for="searchInput">জায়গা, হোটেল বা যেকোনো শব্দ খুঁজুন</label>
          <div class="ticket-input"><span class="ticket-pin" aria-hidden="true">📍</span><input id="searchInput" type="search" placeholder="কোথায় যেতে চান?" autocomplete="off"></div>
          <p class="ticket-hint">জায়গা, হোটেল বা যেকোনো শব্দ — বাংলা, English বা Banglish-এ লিখুন</p>
        </div>
        <div class="ticket-stub">
          <span class="ticket-barcode" aria-hidden="true"></span>
          <button type="submit" class="ticket-submit">খুঁজুন <span aria-hidden="true">→</span></button>
        </div>
        <div class="search-results" id="searchResults" hidden></div>
      </form>
      <div class="hero-tags ticket-routes" aria-label="জনপ্রিয় রুট">
        <span>জনপ্রিয় রুট:</span>
        <button type="button" data-search="কক্সবাজার">ঢাকা → কক্সবাজার</button>
        <button type="button" data-search="শ্রীমঙ্গল">ঢাকা → শ্রীমঙ্গল</button>
        <button type="button" data-search="সুন্দরবন">ঢাকা → সুন্দরবন</button>
        <button type="button" data-search="কুয়াকাটা">ঢাকা → কুয়াকাটা</button>
        <button type="button" data-search="বান্দরবান" title="⚠️ বান্দরবানের রুমা/থানচি/রোয়াংছড়িতে পর্যটক নিষেধাজ্ঞা চলছে — যাওয়ার আগে জেলা প্রশাসনের নোটিশ যাচাই করুন">⚠️ ঢাকা → বান্দরবান</button>
        <a class="hero-where-link" href="where-today">🧭 আজ কোথায় যাব?</a>
      </div>
      <!-- HERO-SEARCH-END -->"""
    text = idx.read_text(encoding="utf-8")
    if "<!-- HERO-SEARCH-START -->" in text:
        text2 = re.sub(r"<!-- HERO-SEARCH-START -->.*?<!-- HERO-SEARCH-END -->",
                       lambda m: block, text, count=1, flags=re.S)
    else:
        text2 = re.sub(r'<form class="hero-search" id="heroSearch".*?</form>\s*<div class="hero-tags".*?</div>',
                       lambda m: block, text, count=1, flags=re.S)
    if text2 != text: idx.write_text(text2, encoding="utf-8")
    print("hero search: ticket-stub card")


BN_MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"]
def bn_date(iso):
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", iso or "")
    if not m: return iso or ""
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    return f"{bn_num(d)} {BN_MONTHS[mo-1]} {bn_num(y)}" if 1 <= mo <= 12 else iso

def latest_strip_home(posts):
    """হিরো স্ট্যাটসের ঠিক নিচে সর্বশেষ ৫ পোস্টের সারি (ছবিসহ)।
    posts তারিখ অনুযায়ী সাজানো (নতুন আগে) — নতুন পোস্ট এলেই নিজে বদলায়।
    থাম্বনেইলে ক্রেডিট নেই (ক্রেডিট পোস্টের ভেতরে)।"""
    idx = ROOT / "index.html"
    if not idx.exists(): return
    # একই তারিখের অনেক পোস্ট থাকলে ফাইলের সর্বশেষ বদলের সময় অনুযায়ী আগে
    latest = sorted(posts, key=lambda p: (p.get("published") or (p.get("date","") + "T00:00"),
                    (CONTENT / f"{p['slug']}.md").stat().st_mtime
                    if (CONTENT / f"{p['slug']}.md").exists() else 0), reverse=True)
    cards = []
    for p in latest[:5]:
        img, onerror = post_card_image(p)
        meta = " · ".join(x for x in [p.get("category",""), bn_date(p.get("date",""))] if x)
        cards.append(
            f'<a class="latest-strip-card" href="posts/{p["slug"]}">'
            f'<span class="latest-strip-thumb"><img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}"></span>'
            f'<span class="latest-strip-body"><span class="latest-strip-meta">{html.escape(meta)}</span>'
            f'<span class="latest-strip-title">{html.escape(p["title"])}</span>'
            f'<span class="latest-strip-more">পড়ুন →</span></span></a>')
    strip = ('<!-- LATEST-STRIP-START -->\n'
             '<div class="latest-strip" aria-label="সর্বশেষ ৫টি পোস্ট">'
             '<div class="latest-strip-head"><span>🆕 সর্বশেষ পোস্ট</span>'
             '<a href="posts/">সব পোস্ট →</a></div>'
             f'<div class="latest-strip-track">{"".join(cards)}</div></div>\n'
             '<!-- LATEST-STRIP-END -->')
    text = idx.read_text(encoding="utf-8")
    text = re.sub(r"<!-- LATEST-STRIP-START -->.*?<!-- LATEST-STRIP-END -->", "", text, count=1, flags=re.S)
    text, n = re.subn(r'(<ul class="hero-stats">.*?</ul>)', r"\1\n      " + strip.replace("\\", "\\\\"), text, count=1, flags=re.S)
    if n: idx.write_text(text, encoding="utf-8")
    print(f"latest strip: {min(5,len(posts))} posts below hero stats")



def search_page():
    """সার্চ রেজাল্ট পেজ (/search?q=) — হোমপেজ/হেডার সার্চ সাবমিটে এখানে আসে।
    সব মিলে যাওয়া পোস্ট কার্ডে, ধরন অনুযায়ী ফিল্টার পিলসহ (js/search-page.js)।
    কাঠামো সাধারণ সার্চ পেজের মতো, সাজ নিজস্ব সাদা/কমলা/কালো।"""
    # হিরো: নিজস্ব আধুনিক সাজ — অনুসন্ধান পিল, বড় উদ্ধৃতি-শিরোনাম,
    # কমলা আন্ডারলাইন, সংখ্যা, আবার-খুঁজুন কার্ড ও ডটেড বাংলাদেশ ম্যাপ
    # (নিজের আঁকা সরল রূপরেখা + CSS/SVG ম্যাগনিফায়ার, হালকা 3D ছোঁয়া)।
    # আসল জেলা-সীমানা (geoBoundaries, js/map.js) থেকেই রূপরেখা — আকৃতি নির্ভুল
    _map_js = (ROOT / "js" / "map.js").read_text(encoding="utf-8")
    _paths = re.findall(r'^    "?[a-z-]+"?:"(M[^"]+)"', _map_js, re.M)
    # ভারী পেজ হালকা (2026-12-29): ৬৪ জেলার path আগে clipPath ও
    # outline-এ দুইবার বসত (~২৩৫KB); এখন defs-এ একবার রেখে দুই
    # জায়গায় <use>। সাজের ম্যাপ (aria-hidden) বলে coordinate পূর্ণ
    # সংখ্যায় গোল করা — 460x652 viewBox-এ চোখে ধরা পড়ে না।
    def _round_path(d):
        return re.sub(r"-?\d+\.\d+",
                      lambda m: str(round(float(m.group(0)))), d)
    bd_paths = "".join(f'<path d="{_round_path(d)}"/>' for d in _paths)
    _dists = re.findall(r'lat:([0-9.]+),lng:([0-9.]+)', _map_js)
    _dist_rows = re.findall(r'\{name:"([^"]+)",slug:"([^"]+)",div:"[^"]+",lat:([0-9.]+),lng:([0-9.]+)\}', _map_js)
    bd_districts = json.dumps([
        {"name": n, "slug": sl,
         "x": round((float(lng)-87.95)*0.9157*105.76, 1),
         "y": round((26.72-float(lat))*105.76, 1),
         "aliases": PLACE_ALIASES.get(n, [])}
        for n, sl, lat, lng in _dist_rows[:64]], ensure_ascii=False,
        separators=(",", ":"))
    bd_dots = "".join(
        f'<circle cx="{(float(lng)-87.95)*0.9157*105.76:.1f}" cy="{(26.72-float(lat))*105.76:.1f}" r="2.6"/>'
        for lat, lng in _dists[:64])
    main_html = """
<section class="search-hero"><div class="container search-hero-grid">
<div class="search-hero-copy">
<p class="breadcrumb search-hero-crumb"><a href="./">হোম</a> › সার্চ</p>
<span class="search-hero-pill"><span aria-hidden="true">🔎</span> অনুসন্ধান</span>
<h1 class="search-hero-title"><span id="searchHeading">“কোথায় যাবেন?”</span>
<svg class="search-hero-underline" viewBox="0 0 320 18" preserveAspectRatio="none" aria-hidden="true"><path d="M4 12 C 80 4, 210 4, 316 9" fill="none" stroke="url(#searchUnderlineGrad)" stroke-width="7" stroke-linecap="round"/><defs><linearGradient id="searchUnderlineGrad" x1="0" x2="1"><stop offset="0" stop-color="#1565c0"/><stop offset="1" stop-color="#0a3a85"/></linearGradient></defs></svg></h1>
<p class="search-hero-sub">জেলা গাইড, দর্শনীয় জায়গা, হোটেলের নম্বর আর যাতায়াতের তথ্য — আপনার খোঁজের সঙ্গে মেলা সব লেখা এখানে একসঙ্গে সাজিয়ে দেওয়া হলো।</p>
<ul class="search-hero-stats" aria-label="ফলাফলের সংখ্যা">
<li><strong id="searchStatTotal">—</strong><span>মোট ফলাফল</span></li>
<li><strong id="searchStatTypes">—</strong><span>ধরনের লেখা</span></li>
<li><strong id="searchStatDistricts">—</strong><span>জেলা জুড়ে</span></li>
</ul>
</div>
<div class="search-hero-side">
<div class="search-map3d" id="searchMap3d" aria-hidden="true">
<svg class="search-map-svg" viewBox="0 0 460 652" role="img" aria-label="">
<defs>
<pattern id="searchDots" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.7" fill="#a6b6c9"/></pattern>
<pattern id="searchDotsWarm" width="45" height="45" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="3" fill="#3d90ef"/></pattern>
<g id="searchBdPaths">__BD_PATHS__</g>
<clipPath id="searchBdClip"><use href="#searchBdPaths"/></clipPath>
</defs>
<g clip-path="url(#searchBdClip)">
<rect width="460" height="652" fill="#f0f7fe"/>
<rect width="460" height="652" fill="url(#searchDots)"/>
<rect width="460" height="652" fill="url(#searchDotsWarm)" opacity=".55"/>
</g>
<g class="search-map-outline"><use href="#searchBdPaths"/></g>
<g class="search-map-district-dots">__BD_DOTS__</g>
<g class="search-map-pins">
<circle cx="124.9" cy="103.6" r="6"/><text x="137" y="109">রংপুর</text>
<circle cx="379.6" cy="192.5" r="6"/><text x="388" y="198">সিলেট</text>
<circle cx="238.2" cy="307.8" r="6.5"/><text x="250" y="314">ঢাকা</text>
<circle cx="150.1" cy="499.2" r="6"/><text x="88" y="490">সুন্দরবন</text>
<circle cx="393.2" cy="559.5" r="6"/><text x="330" y="590">কক্সবাজার</text>
</g><g class="search-map-highlight" id="searchMapHighlight" hidden></g></svg>
<script type="application/json" id="searchMapDistricts">__BD_DISTRICTS__</script>
<span class="search-magnifier" id="searchMagnifier"><span class="search-magnifier-glass"></span></span>
<span class="search-map-chip search-map-chip-a">বাংলা</span>
<span class="search-map-chip search-map-chip-b">English</span>
<span class="search-map-chip search-map-chip-c">Banglish</span>
</div>
<form class="search-again-card" id="searchPageForm" data-site-search data-base="" role="search" action="search" method="get">
<label class="search-again-label" for="searchPageInput">আবার খুঁজুন</label>
<div class="search-again-row">
<input id="searchPageInput" name="q" type="search" autocomplete="off" placeholder="জায়গা, হোটেল, ট্রেন, বাস…">
<button type="submit">খুঁজুন <span aria-hidden="true">🔍</span></button>
</div>
<p class="search-again-hint">বাংলা, English বা Banglish — যেভাবেই লিখুন, ফল আসবে।</p>
<div class="search-results" hidden></div></form>
</div>
</div></section>
<section class="section search-page-section"><div class="container">
<div class="vrg-weather" id="weatherCard" aria-live="polite" hidden></div>
<p class="search-page-count" id="searchCount" aria-live="polite">খুঁজছি… এক মুহূর্ত</p>
<div class="search-type-pills" id="searchTypePills" role="group" aria-label="ধরন অনুযায়ী ফিল্টার"></div>
<div class="card-grid search-card-grid" id="searchGrid"></div>
<button type="button" class="search-more-btn" id="searchMore" hidden>আরও ফলাফল দেখুন ↓</button>
<div id="searchRelated"></div>
<div id="searchGoogle"></div>
<div class="search-popular" id="searchPopular" hidden>
<h2>জনপ্রিয় খোঁজ</h2>
<div class="search-popular-pills">
<a href="search?q=কক্সবাজার">ঢাকা → কক্সবাজার</a><a href="search?q=শ্রীমঙ্গল">ঢাকা → শ্রীমঙ্গল</a>
<a href="search?q=সুন্দরবন">ঢাকা → সুন্দরবন</a><a href="search?q=কুয়াকাটা">ঢাকা → কুয়াকাটা</a>
<a href="search?q=বান্দরবান" title="⚠️ বান্দরবানের রুমা/থানচি/রোয়াংছড়িতে পর্যটক নিষেধাজ্ঞা চলছে — যাওয়ার আগে জেলা প্রশাসনের নোটিশ যাচাই করুন">⚠️ ঢাকা → বান্দরবান</a><a href="search?q=ঝিনাইদহ">ঝিনাইদহ</a>
<a href="search?q=হোটেল">হোটেল</a><a href="search?q=ট্রেন">ট্রেন</a>
</div></div>
</div></section>
<script src="js/search.js?v=20261221hardinge" defer></script>
<script src="js/search-page.js?v=20261221hardinge" defer></script><script src="js/weather.js?v=20261221hardinge" defer></script>"""
    main_html = main_html.replace("__BD_PATHS__", bd_paths).replace("__BD_DOTS__", bd_dots).replace("__BD_DISTRICTS__", bd_districts)
    (ROOT / "search.html").write_text(
        shell("সার্চ — জায়গা, হোটেল, ট্রেন ও বাস খুঁজুন",
              "ভ্রমণ আর গল্পে খুঁজুন — জেলা গাইড, দর্শনীয় স্থান, হোটেলের ফোন নম্বর, ট্রেন ও বাসের তথ্য বাংলা, English বা Banglish-এ।",
              main_html, prefix="", current="",
              extra_css='<link rel="stylesheet" href="css/weather.css?v=20261221hardinge">',
              extra_tail=('<script src="js/emergency-data.js?v=20261221hardinge" defer></script>'
                          '<script src="js/emergency-search.js?v=20261221hardinge" defer></script>\n'),
              canonical=SITE + "/search", og_type="website",
              jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                       "name": "সার্চ — ভ্রমণ আর গল্প", "url": SITE + "/search",
                       "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"), ("সার্চ", SITE + "/search")])]),
        encoding="utf-8")
    print("search page: /search?q=")

# বাংলাদেশের ট্রাভেলার hub (2026-12-28): ক্রম আনুমানিক জনপ্রিয়তা অনুযায়ী,
# আসল ক্রম reaction count দিয়ে js/travelers.js সাজায়।
TRAVELERS = [
    ("habib-bangladeshi-traveler", "Habib - The Bangladeshi Traveler", "৬৪ জেলার গাইড নিয়ে ভ্রমণ আর গল্প"),
    ("salahuddin-sumon", "Salahuddin Sumon", "সাংবাদিক থেকে অ্যান্টার্কটিকার গল্পকার"),
    ("nadir-on-the-go", "Nadir On The Go", "সিনেমাটিক গল্পে দেশ-বিদেশ"),
    ("mr-mixers-world", "Mr. Mixer's World", "সংস্কৃতি, ইতিহাস আর অজানা তথ্য"),
    ("md-fizz", "MD Fizz", "সহজ ভঙ্গিতে গ্রাম আর প্রকৃতি"),
    ("rk-sohan", "RK Sohan", "বিশ্বভ্রমণ আর মানুষের জীবন"),
    ("petuk-couple", "Petuk Couple", "খাবার আর ভ্রমণ একসাথে"),
    ("travel-with-shishir-deb", "Travel With Shishir Deb", "অ্যাডভেঞ্চার ভ্রমণ"),
    ("bd-travellers", "BD Travellers", "বাংলাদেশ ঘোরার গাইড"),
    ("jannat-lunatic-traveler", "Jannat The Lunatic Traveler", "একা ঘোরার সাহসী গল্প"),
    ("mohsin-ul-hakim", "Mohsin ul Hakim", "সুন্দরবন আর উপকূলের গল্প"),
    ("tiham-traveler", "Tiham Traveler", "দেশ-বিদেশের ভ্রমণ ভ্লগ"),
    ("labib-hossain-joy", "Labib Hossain Joy", "ভ্রমণ আর জীবনযাপনের ভ্লগ"),
    ("on-the-way-traveler", "On The Way", "পথে পথে বাংলাদেশ"),
    ("travel-with-naimur", "Travel with Naimur", "বাজেটে দেশ ঘোরা"),
    ("gowild-traveler", "GoWild", "প্রকৃতি আর বন্যপ্রাণীর খোঁজে"),
    ("nomadic-bangladesh", "Nomadic Bangladesh", "অচেনা বাংলাদেশের খোঁজে"),
    ("the-bd-traveller", "The BD Traveller", "জেলা ধরে ধরে ঘোরা"),
    ("boni-amin-traveler", "Boni Amin", "গ্রামবাংলার পথে পথে"),
    ("mr-mrs-world", "Mr & Mrs World", "দুজনে মিলে বিশ্বভ্রমণ"),
    ("munshi-on-the-spot", "Munshi On The Spot", "মাঠে-ঘাটে সরাসরি গল্প"),
    ("tinku-chowdhury", "Tinku Chowdhury", "বাংলার পথে টিভি ভ্রমণের পথিকৃৎ"),
    ("sabira-mehrin-wander-woman", "Sabira Mehrin — Wander Woman", "নারী ট্রাভেলারদের জন্য Wander Woman"),
    ("sakia-haque-travelettes", "Dr Sakia Haque — Travelettes", "নারীদের নিরাপদ ভ্রমণের পথে"),
    ("panorama-documentary", "Panorama Documentary", "গ্রাম, নদী আর ঐতিহ্যের তথ্যচিত্র"),
    ("bengal-discovery", "Bengal Discovery", "ঐতিহাসিক স্থানের ইতিহাস ও ভ্রমণ"),
    ("rafsan-thechotobhai", "Rafsan TheChotoBhai", "খাবার আর ভ্রমণের ভ্লগ"),
    ("bangladeshi-food-reviewer", "Bangladeshi Food Reviewer", "জেলায় জেলায় খাবারের খোঁজে"),
    ("khudalagse-faiza", "Khudalagse — Faiza", "খাবার, হালাল খোঁজ আর ভ্রমণ"),
    ("md-waqif-travels", "Md Waqif Travels", "গল্পে গল্পে দেশ-বিদেশ"),
    ("extreme-launch-lover", "Extreme Launch Lover", "লঞ্চ, ফেরি আর নদীপথের গল্প"),
]


def _travelers_list():
    """Admin panel থেকে বদলানো তালিকা content/travelers.json-এ থাকে;
    না থাকলে ওপরের TRAVELERS। Habib সবসময় প্রথমে pinned।"""
    try:
        data = json.loads((ROOT / "content" / "travelers.json").read_text(encoding="utf-8"))
        out = []
        for x in data:
            if isinstance(x, dict) and x.get("slug") and x.get("name"):
                out.append((str(x["slug"]), str(x["name"]), str(x.get("line", "")),
                            str(x.get("picture", "")), str(x.get("link", "")),
                            bool(x.get("pinned"))))
        if out:
            habib = [x for x in out if x[0] == "habib-bangladeshi-traveler"]
            rest = [x for x in out if x[0] != "habib-bangladeshi-traveler"]
            if habib:
                h = habib[0]
                habib = [(h[0], h[1], h[2], h[3], h[4], True)]
            return habib + rest
    except Exception:
        pass
    return [(a, b, c, "", "", a == "habib-bangladeshi-traveler")
            for a, b, c in TRAVELERS]


def travelers_page():
    """বাংলাদেশের ট্রাভেলার hub (/travelers) — কার্ডে ছবি, ৫ রকম
    reaction (লগইন লাগবে), মোট reaction অনুযায়ী ক্রম বদলায়।"""
    reactions = [("love", "❤️", "ভালোবাসা"), ("like", "👍", "পছন্দ"),
                 ("wow", "😮", "অবাক"), ("fire", "🔥", "সেরা"),
                 ("clap", "👏", "প্রশংসা")]
    travelers = _travelers_list()
    cards = []
    for i, (slug, name, line, picture, link, pinned) in enumerate(travelers):
        cover = picture or ""
        md = ROOT / "content" / "posts" / f"{slug}.md"
        if not cover and md.exists():
            head = md.read_text(encoding="utf-8", errors="ignore")[:3000]
            m = re.search(r'^cover:\s*"?([^"\n]+)"?\s*$', head, re.M)
            if m:
                cover = m.group(1).strip()
        if cover and not cover.startswith(("http://", "https://")):
            cover = cover.lstrip("./")
        img = (f'<img src="{html.escape(cover)}" alt="{html.escape(name)}" '
               f'width="480" height="270" loading="lazy" decoding="async">'
               if cover else "")
        btns = "".join(
            f'<button type="button" class="traveler-react-btn" data-react="{t}" '
            f'aria-pressed="false" aria-label="{label}">{emoji} '
            f'<span class="tr-count">০</span></button>'
            for t, emoji, label in reactions)
        cards.append(f"""
<article class="guide-card post-card traveler-card" data-slug="{slug}" data-pinned="{"2" if slug == "habib-bangladeshi-traveler" else ("1" if pinned else "0")}" data-search="{html.escape((name + ' ' + line).lower())}">
<a class="guide-thumb traveler-thumb" href="{html.escape(link or ("posts/" + slug))}">{img}<span class="traveler-rank">{bn_num(i + 1)}</span></a>
<div class="guide-body"><h3>{html.escape(name)}</h3><p>{html.escape(line)}</p>
<a class="guide-link" href="{html.escape(link or ("posts/" + slug))}">পোস্ট পড়ুন →</a>
<div class="traveler-reactions"><span class="traveler-all-pill">সব <span data-all-count>০</span></span>{btns}</div>
</div></article>""")
    main_html = f"""
<section class="travelers-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › বাংলাদেশের ট্রাভেলার</p>
<h1>বাংলাদেশের ট্রাভেলার</h1>
<p class="travelers-hero-sub">দেশ-বিদেশ ঘুরে গল্প বলা বাংলাদেশের পরিচিত ট্রাভেলাররা এক পেজে — কার্ডে ক্লিক করলেই তাঁর বিস্তারিত পোস্ট খুলবে।</p>
<span class="travelers-hero-float f1" aria-hidden="true">📍</span>
<span class="travelers-hero-float f2" aria-hidden="true">🧭</span>
<span class="travelers-hero-float f3" aria-hidden="true">🗺️</span>
</div><svg class="travelers-wave" viewBox="0 0 1440 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0,36 C240,4 480,4 720,20 C960,36 1200,30 1440,8 L1440,36 Z" fill="#ffffff"/></svg></section>
<section class="section"><div class="container">
<div class="filter-search"><label class="sr-only" for="travelersSearch">ট্রাভেলার খুঁজুন</label>
<input id="travelersSearch" type="search" placeholder="🔍 ট্রাভেলারের নাম লিখুন…" autocomplete="off"></div>
<div class="card-grid" id="travelersGrid" style="margin-top:22px">{''.join(cards)}</div>
</div></section>
<script src="js/travelers.js?v=20261230travelers2" defer></script>"""
    desc = ("বাংলাদেশের ট্রাভেলার — Salahuddin Sumon, Nadir On The Go, "
            "Mr. Mixer's Worldসহ দেশের পরিচিত ট্রাভেল কনটেন্ট ক্রিয়েটরদের "
            "পরিচিতি, ভ্রমণ আর গল্প এক পেজে।")
    (ROOT / "travelers.html").write_text(
        shell("বাংলাদেশের ট্রাভেলার", desc, main_html,
              prefix="", current="travelers", canonical=SITE + "/travelers",
              og_type="website",
              keywords=["Bangladeshi travellers", "travel vloggers Bangladesh",
                        "বাংলাদেশের ট্রাভেলার", "Salahuddin Sumon", "Nadir On The Go"],
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "বাংলাদেশের ট্রাভেলার",
                       "description": desc, "url": SITE + "/travelers",
                       "inLanguage": "bn", "publisher": ORG,
                       "mainEntity": {"@type": "ItemList",
                                      "name": "বাংলাদেশের ট্রাভেলার",
                                      "numberOfItems": len(travelers),
                                      "itemListElement": [
                                          {"@type": "ListItem", "position": i + 1,
                                           "name": name,
                                           "url": f"{SITE}/posts/{slug}"}
                                          for i, (slug, name, _l, _p, _k, _pin) in enumerate(travelers)]}},
                      breadcrumb_ld([("হোম", SITE + "/"),
                                     ("বাংলাদেশের ট্রাভেলার", SITE + "/travelers")])]),
        encoding="utf-8")
    return len(travelers)


def famous_page(posts):
    """বিখ্যাত দর্শনীয় স্থান পেজ (/famous) — জনপ্রিয় চিহ্নিত দর্শনীয় স্থান
    পোস্ট থেকে নিজে নিজে তৈরি; অ্যাডমিনে নতুন জনপ্রিয় দর্শনীয় পোস্ট
    করলেই কার্ড ও সংখ্যা আপডেট হবে।"""
    famous = [p for p in posts if p["category"] == "দর্শনীয় স্থান"
              and p.get("popular", "").lower() == "true"]
    divisions = ["ঢাকা", "চট্টগ্রাম", "খুলনা", "রাজশাহী", "বরিশাল", "সিলেট", "রংপুর", "ময়মনসিংহ"]
    div_counts = {d: sum(1 for p in famous
                         if DISTRICT_DIVISION.get(_clean_district(p.get("district", ""))) == d)
                  for d in divisions}
    districts = sorted({_clean_district(p.get("district", "")) for p in famous} - {""})
    cards = []
    for p in famous:
        district = _clean_district(p.get("district", ""))
        division = DISTRICT_DIVISION.get(district, "")
        img, onerror = post_card_image(p)
        search = html.escape(norm_text(
            f"{p['title']} {district} {division} দর্শনীয় স্থান"))
        thumb = (f'<a class="guide-thumb famous-thumb" href="posts/{p["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + f'<span class="place">📍 {html.escape(district)}</span>'
                 + '<span class="famous-star" title="জনপ্রিয়">⭐</span></a>')
        cards.append(f"""
<article class="guide-card post-card famous-card" data-division="{html.escape(division)}" data-district="{html.escape(district)}" data-date="{html.escape(p.get('date',''))}" data-search="{search}">{thumb}<div class="guide-body">
<div class="guide-meta"><span class="chip">দর্শনীয় স্থান</span><span class="chip">📍 {html.escape(district)}</span><span class="chip">{html.escape(division)} বিভাগ</span></div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape((p.get('description','')[:140].rsplit(' ',1)[0]+'…') if len(p.get('description',''))>140 else p.get('description',''))}</p>
<a class="guide-link" href="posts/{p['slug']}">বিস্তারিত পড়ুন →</a>
</div></article>""")
    chips = '<button type="button" class="famous-chip active" data-division="">সব বিভাগ</button>' + "".join(
        f'<button type="button" class="famous-chip" data-division="{d}">{d} ({bn_num(div_counts[d])})</button>'
        for d in divisions if div_counts[d])
    div_options = "".join(f'<option value="{d}">{d} বিভাগ</option>' for d in divisions if div_counts[d])
    main_html = f"""
<section class="famous-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › বিখ্যাত দর্শনীয় স্থান</p>
<h1>⭐ বিখ্যাত দর্শনীয় স্থান</h1>
<p class="famous-hero-sub">বাংলাদেশের সবচেয়ে পরিচিত জায়গাগুলো এক পেজে — সমুদ্র সৈকত, পাহাড়, হাওর, ঐতিহাসিক নিদর্শন আর চা বাগান। বিভাগ বা জেলা বেছে, কিংবা নাম লিখে খুঁজে নিন; কার্ডে ক্লিক করলেই বিস্তারিত গাইড খুলবে।</p>
<ul class="famous-stats"><li><strong>{bn_num(len(famous))}</strong><span>বিখ্যাত স্থান</span></li>
<li><strong>{bn_num(len(districts))}</strong><span>জেলায় ছড়ানো</span></li>
<li><strong>{bn_num(sum(1 for d in divisions if div_counts[d]))}</strong><span>বিভাগ</span></li></ul>
</div></section>
<section class="section"><div class="container">
<div class="famous-filters">
<div class="filter-search"><label class="sr-only" for="famousSearch">জায়গা বা জেলা খুঁজুন</label>
<input id="famousSearch" type="search" placeholder="🔍 জায়গার নাম, জেলা বা Cox's Bazar লিখুন…" autocomplete="off"></div>
<div class="filter-controls">
<label>বিভাগ<select id="famousDivision"><option value="">সব বিভাগ</option>{div_options}</select></label>
<label>জেলা<select id="famousDistrict"><option value="">সব জেলা</option></select></label>
<label>সাজান<select id="famousSort"><option value="random">🎲 এলোমেলো</option><option value="name">নামের ক্রমে</option><option value="district">জেলার ক্রমে</option><option value="new">নতুন আগে</option></select></label>
</div>
<div class="famous-chips" role="group" aria-label="বিভাগ পছন্দ করুন">{chips}</div>
</div>
<p class="hotel-count" id="famousCount" aria-live="polite"></p>
<div class="card-grid" id="famousGrid">{''.join(cards)}</div>
<p class="empty-note" id="famousEmpty" hidden>এই নামে কোনো বিখ্যাত স্থান পাওয়া যায়নি। অন্য নাম, জেলা বা বিভাগ দিয়ে খুঁজুন।</p>
<div class="hotel-post-banner" style="margin-top:32px"><div><h2>আরও গাইড দেখুন</h2>
<p>পাঠকদের পছন্দের সব জনপ্রিয় গাইড, আর সব দর্শনীয় স্থানের পূর্ণ তালিকা।</p></div>
<span class="famous-banner-btns"><a class="btn btn-primary" href="popular">⭐ জনপ্রিয় গাইড</a>
<a class="btn btn-outline" href="posts/category-sightseeing-place">সব দর্শনীয় স্থান →</a></span></div>
</div></section>
<script src="js/aliases.js?v=20261221hardinge" defer></script><script src="js/trilingual-search.js?v=20261221hardinge" defer></script><script src="js/famous.js?v=20261221hardinge" defer></script>"""
    desc = (f"বাংলাদেশের বিখ্যাত দর্শনীয় স্থান — {bn_num(len(famous))}টি জনপ্রিয় জায়গা "
            f"{bn_num(len(districts))} জেলা জুড়ে: কক্সবাজার, সুন্দরবন, সাজেক, শ্রীমঙ্গল, "
            "জাফলং, কুয়াকাটাসহ। বিভাগ ও জেলা অনুযায়ী খুঁজুন, বিস্তারিত গাইড পড়ুন। Famous tourist places in Bangladesh — Cox's Bazar, Sajek, Saint Martin, Sundarbans, Sreemangal and more.")
    (ROOT / "famous.html").write_text(
        shell("বিখ্যাত দর্শনীয় স্থান — বাংলাদেশের জনপ্রিয় জায়গা", desc, main_html,
              prefix="", current="famous", canonical=SITE + "/famous", og_type="website",
              keywords=["famous tourist places in Bangladesh", "Cox's Bazar", "Sajek Valley", "Saint Martin island", "বিখ্যাত দর্শনীয় স্থান"],
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "বিখ্যাত দর্শনীয় স্থান — বাংলাদেশের জনপ্রিয় জায়গা",
                       "description": desc, "url": SITE + "/famous",
                       "inLanguage": "bn", "publisher": ORG,
                       "mainEntity": {"@type": "ItemList",
                                      "name": "বাংলাদেশের বিখ্যাত দর্শনীয় স্থান",
                                      "numberOfItems": len(famous),
                                      "itemListElement": [
                                          {"@type": "ListItem", "position": i + 1,
                                           "name": p["title"],
                                           "url": f"{SITE}/posts/{p['slug']}"}
                                          for i, p in enumerate(famous)]}},
                      breadcrumb_ld([("হোম", SITE + "/"),
                                     ("বিখ্যাত দর্শনীয় স্থান", SITE + "/famous")])]),
        encoding="utf-8")
    return len(famous)


def explore_page(posts):
    """এক্সপ্লোর পেজ (/explore) — সব পোস্ট একসাথে খোঁজার ডিসকভারি হাব।
    অ্যাডমিন/CI থেকে নতুন পোস্ট হলেই কার্ড, সংখ্যা ও JSON-LD আপডেট হবে।"""
    divisions = ["ঢাকা", "চট্টগ্রাম", "খুলনা", "রাজশাহী", "বরিশাল", "সিলেট", "রংপুর", "ময়মনসিংহ"]
    cats = ["দর্শনীয় স্থান", "জেলা গাইড", "হোটেল ও রিসোর্ট", "ভ্রমণ টিপস"]
    cat_counts = {c: sum(1 for p in posts if p["category"] == c) for c in cats}
    div_counts = {d: sum(1 for p in posts
                         if DISTRICT_DIVISION.get(_clean_district(p.get("district", ""))) == d)
                  for d in divisions}
    popular_n = sum(1 for p in posts if p.get("popular", "").lower() == "true")
    cards = []
    _rows = []
    for p in posts:
        district = _clean_district(p.get("district", ""))
        division = DISTRICT_DIVISION.get(district, "")
        img, onerror = post_card_image(p)
        # ভারী পেজ হালকা (অডিট ২০২৬-১২-২২): data-search-এ শুধু নাম/জেলা/
        # বিভাগ/ক্যাটাগরি — description কার্ডের <p>-তেই আছে, alias TriSearch
        # নিজে বাড়ায় (js/explore.js কার্ডের লেখা মিলিয়ে prep করে)
        search = html.escape(norm_text(
            f"{p['title']} {district} {division} {p['category']}"))
        star = '<span class="famous-star" title="জনপ্রিয়">⭐</span>' if p.get("popular", "").lower() == "true" else ""
        place = f'<span class="place">📍 {html.escape(district)}</span>' if district else ""
        thumb = (f'<a class="guide-thumb famous-thumb" href="posts/{p["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + place + star + "</a>")
        meta = f'<span class="chip">{html.escape(p["category"])}</span>'
        if district: meta += f'<span class="chip">📍 {html.escape(district)}</span>'
        if division: meta += f'<span class="chip">{html.escape(division)} বিভাগ</span>'
        _desc140 = (p.get('description','')[:140].rsplit(' ',1)[0]+'…') if len(p.get('description',''))>140 else p.get('description','')
        _rows.append([p["slug"], p["title"], _desc140, img or "", district,
                      division, p["category"], p.get("date", ""), search,
                      1 if p.get("popular", "").lower() == "true" else 0])
        cards.append(f"""
<article class="guide-card post-card explore-card" data-division="{html.escape(division)}" data-category="{html.escape(p['category'])}" data-date="{html.escape(p.get('date',''))}" data-search="{search}">{thumb}<div class="guide-body">
<div class="guide-meta">{meta}</div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape((p.get('description','')[:140].rsplit(' ',1)[0]+'…') if len(p.get('description',''))>140 else p.get('description',''))}</p>
<a class="guide-link" href="posts/{p['slug']}">বিস্তারিত পড়ুন →</a>
</div></article>""")
    chips = '<button type="button" class="famous-chip explore-chip active" data-division="">সব বিভাগ</button>' + "".join(
        f'<button type="button" class="famous-chip explore-chip" data-division="{d}">{d} ({bn_num(div_counts[d])})</button>'
        for d in divisions if div_counts[d])
    div_options = "".join(f'<option value="{d}">{d} বিভাগ</option>' for d in divisions if div_counts[d])
    cat_options = "".join(f'<option value="{c}">{c} ({bn_num(cat_counts[c])})</option>' for c in cats if cat_counts[c])
    tiles = "".join([
        f'<a class="explore-tile" href="posts/category-sightseeing-place"><span class="explore-ico">🏞️</span><strong>দর্শনীয় স্থান</strong><small>{bn_num(cat_counts["দর্শনীয় স্থান"])}টি জায়গার গাইড</small></a>',
        f'<a class="explore-tile" href="districts/"><span class="explore-ico">🗺️</span><strong>জেলা গাইড</strong><small>৬৪ জেলার পূর্ণ গাইড</small></a>',
        f'<a class="explore-tile" href="hotels"><span class="explore-ico">🏨</span><strong>হোটেল ও রিসোর্ট</strong><small>ফোন নম্বর ও ভাড়াসহ</small></a>',
        f'<a class="explore-tile" href="food"><span class="explore-ico">🍽️</span><strong>বিখ্যাত খাবার</strong><small>কোন এলাকার কোন খাবার</small></a>',
        f'<a class="explore-tile" href="train"><span class="explore-ico">🚆</span><strong>ট্রেনের তথ্য</strong><small>সময়সূচি, স্টপেজ ও ভাড়া</small></a>',
        f'<a class="explore-tile" href="bus"><span class="explore-ico">🚌</span><strong>বাস খুঁজুন</strong><small>রুট, ভাড়া ও কাউন্টার নম্বর</small></a>',
        f'<a class="explore-tile" href="popular"><span class="explore-ico">🔥</span><strong>জনপ্রিয় গাইড</strong><small>{bn_num(popular_n)}টি পাঠক-পছন্দের গাইড</small></a>',
    ])
    main_html = f"""
<section class="famous-hero explore-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › এক্সপ্লোর</p>
<h1>🧭 এক্সপ্লোর — কোথায় ঘুরবেন?</h1>
<p class="famous-hero-sub">বাংলাদেশের সব ভ্রমণ গাইড এক পেজে — দর্শনীয় স্থান, জেলা গাইড আর হোটেলের পোস্ট। নাম লিখে খুঁজুন, বিভাগ বা ক্যাটাগরি পছন্দ করুন, কিংবা এলোমেলো ঘুরে নতুন জায়গা আবিষ্কার করুন।</p>
<ul class="famous-stats"><li><strong>{bn_num(len(posts))}</strong><span>মোট পোস্ট</span></li>
<li><strong>{bn_num(cat_counts["দর্শনীয় স্থান"])}</strong><span>দর্শনীয় স্থান</span></li>
<li><strong>৬৪</strong><span>জেলা</span></li>
<li><strong>{bn_num(popular_n)}</strong><span>জনপ্রিয় গাইড</span></li></ul>
</div></section>
<section class="section"><div class="container">
<nav class="explore-tiles" aria-label="ক্যাটাগরি">{tiles}</nav>
<div class="famous-filters">
<div class="filter-search"><label class="sr-only" for="exploreSearch">জায়গা, জেলা বা বিষয় খুঁজুন</label>
<input id="exploreSearch" type="search" placeholder="🔍 জায়গার নাম, জেলা বা Cox's Bazar লিখুন…" autocomplete="off"></div>
<div class="filter-controls">
<label>বিভাগ<select id="exploreDivision"><option value="">সব বিভাগ</option>{div_options}</select></label>
<label>ক্যাটাগরি<select id="exploreCategory"><option value="">সব ক্যাটাগরি</option>{cat_options}</select></label>
<label>সাজান<select id="exploreSort"><option value="random">🎲 এলোমেলো</option><option value="name">নামের ক্রমে</option><option value="new">নতুন আগে</option></select></label>
</div>
<div class="famous-chips" role="group" aria-label="বিভাগ পছন্দ করুন">{chips}</div>
</div>
<p class="hotel-count" id="exploreCount" aria-live="polite"></p>
<div class="card-grid" id="exploreGrid" data-total="{len(cards)}">{''.join(cards[:24])}</div>
<noscript><ul>{''.join(f'<li><a href="posts/{r[0]}">{html.escape(r[1])}</a></li>' for r in _rows[24:])}</ul></noscript>
<p class="empty-note" id="exploreEmpty" hidden>এই নামে কিছু পাওয়া যায়নি। অন্য নাম, জেলা বা বিভাগ দিয়ে খুঁজুন।</p>
<div class="explore-more-wrap"><button type="button" class="btn btn-primary" id="exploreMore">আরও দেখুন ↓</button></div>
<div class="hotel-post-banner" style="margin-top:32px"><div><h2>আরও আবিষ্কার করুন</h2>
<p>বিখ্যাত জায়গা, জেলার বিখ্যাত খাবার, হোটেলের নম্বর আর ট্রেনের সময়সূচি।</p></div>
<span class="famous-banner-btns"><a class="btn btn-primary" href="famous">⭐ বিখ্যাত স্থান</a>
<a class="btn btn-outline" href="food">🍽️ বিখ্যাত খাবার</a>
<a class="btn btn-outline" href="hotels">🏨 হোটেল</a>
<a class="btn btn-outline" href="train">🚆 ট্রেন</a>
<a class="btn btn-outline" href="bus">🚌 বাস খুঁজুন</a></span></div>
</div></section>
<script src="js/aliases.js?v=20261221hardinge" defer></script><script src="js/trilingual-search.js?v=20261221hardinge" defer></script><script src="js/explore.js?v=20261221hardinge" defer></script>"""
    desc = (f"বাংলাদেশ ভ্রমণের সব গাইড এক পেজে — {bn_num(len(posts))}টি পোস্ট: "
            f"{bn_num(cat_counts['দর্শনীয় স্থান'])}টি দর্শনীয় স্থান, ৬৪ জেলার গাইড ও হোটেল। "
            "নাম, বিভাগ ও ক্যাটাগরি অনুযায়ী খুঁজে নতুন জায়গা আবিষ্কার করুন। Explore Bangladesh travel guides — all district guides, places to visit and hotels in one page.")
    (ROOT / "explore.html").write_text(
        shell("এক্সপ্লোর — কোথায় ঘুরবেন? সব ভ্রমণ গাইড একসাথে", desc, main_html,
              prefix="", current="explore", canonical=SITE + "/explore", og_type="website",
              keywords=["explore Bangladesh", "Bangladesh travel guides", "places to visit in Bangladesh", "এক্সপ্লোর বাংলাদেশ"],
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "এক্সপ্লোর — কোথায় ঘুরবেন? সব ভ্রমণ গাইড একসাথে",
                       "description": desc, "url": SITE + "/explore",
                       "inLanguage": "bn", "publisher": ORG,
                       "mainEntity": {"@type": "ItemList",
                                      "name": "ভ্রমণ আর গল্পের সব পোস্ট",
                                      "numberOfItems": len(posts),
                                      "itemListElement": [
                                          {"@type": "ListItem", "position": i + 1,
                                           "name": p["title"],
                                           "url": f"{SITE}/posts/{p['slug']}"}
                                          for i, p in enumerate(posts[:24])]}},
                      breadcrumb_ld([("হোম", SITE + "/"),
                                     ("এক্সপ্লোর", SITE + "/explore")])]),
        encoding="utf-8")
    return len(posts)


def submit_page():
    """আমাদেরকে পাঠান পেজ (/submit) — পাঠক নিজের এলাকার তথ্য/খাবার/ছবি
    পাঠাতে পারবেন। স্ট্যাটিক সাইটে ব্যাকএন্ড নেই, তাই ফর্মের লেখা তৈরি করে
    ফেসবুক গ্রুপ / ইমেইল / কপি দিয়ে পাঠানোর ব্যবস্থা (js/submit.js)।"""
    district_options = "".join(f'<option value="{d}">{d}</option>' for d in DISTRICT_SLUG)
    main_html = f"""
<section class="submit-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › আমাদেরকে পাঠান</p>
<h1>📩 আমাদেরকে পাঠান</h1>
<p class="submit-hero-sub">আপনার এলাকার দর্শনীয় স্থান, বিখ্যাত খাবার কোথায় পাওয়া যায়, হোটেল বা যেকোনো ভ্রমণ তথ্য — ছবিসহ আমাদের পাঠান। যাচাই করে ভালো তথ্য ওয়েবসাইটে প্রকাশ করা হবে, আপনার নামে কৃতিত্বসহ।</p>
</div></section>
<section class="section"><div class="container submit-wrap">
<div class="submit-steps">
<div class="submit-step"><b>১️⃣ ফর্মটি পূরণ করুন</b><p>নাম, জেলা, বিষয় আর বিস্তারিত লিখুন। ছবি বেছে নিলে এখানেই প্রিভিউ দেখতে পাবেন।</p></div>
<div class="submit-step"><b>২️⃣ পাঠানোর উপায় পছন্দ করুন</b><p>ফেসবুক গ্রুপে পোস্ট, ইমেইল, অথবা লেখা কপি করে নিজের মতো পাঠান।</p></div>
<div class="submit-step"><b>৩️⃣ যাচাইয়ের পর প্রকাশ</b><p>আমরা তথ্য যাচাই করে ওয়েবসাইটে প্রকাশ করবো — কৃতিত্বে আপনার দেওয়া নাম থাকবে।</p></div>
</div>
<form class="submit-card" id="submitForm" novalidate>
<div class="submit-grid">
<div class="submit-field"><label for="fName">আপনার নাম <span class="req">*</span></label>
<input id="fName" name="name" type="text" autocomplete="name" placeholder="যেমন: মো. রাহিম উদ্দিন" maxlength="100" required></div>
<div class="submit-field"><label for="fCredit">প্রকাশে যে নামে কৃতিত্ব দেব</label>
<input id="fCredit" name="credit" type="text" placeholder="খালি রাখলে আপনার নামই থাকবে">
<span class="hint">ওয়েবসাইটে প্রকাশ হলে এই নামেই কৃতিত্ব দেওয়া হবে।</span></div>
<div class="submit-field"><label for="fDistrict">জেলা <span class="req">*</span></label>
<select id="fDistrict" name="district" required><option value="">জেলা পছন্দ করুন…</option>{district_options}</select></div>
<div class="submit-field"><label for="fArea">এলাকা / ঠিকানা</label>
<input id="fArea" name="area" type="text" placeholder="যেমন: সদর উপজেলা, বড় বাজারের পাশে"></div>
<div class="submit-field"><label for="fCategory">বিষয় <span class="req">*</span></label>
<select id="fCategory" name="category" required>
<option value="">বিষয় পছন্দ করুন…</option>
<option>দর্শনীয় স্থান</option><option>বিখ্যাত খাবার</option>
<option>হোটেল ও রিসোর্ট</option><option>অন্যান্য</option></select></div>
<div class="submit-field"><label for="fTitle">শিরোনাম <span class="req">*</span></label>
<input id="fTitle" name="title" type="text" placeholder="যেমন: আমাদের এলাকার বিখ্যাত দই / অমুক ঝরনা" maxlength="200" required></div>
<div class="submit-field full"><label for="fDetails">বিস্তারিত লেখা <span class="req">*</span></label>
<textarea id="fDetails" name="details" maxlength="5000" placeholder="জায়গাটা/খাবারটা সম্পর্কে যা জানেন লিখুন — ইতিহাস, কী দেখবেন বা খাবেন, কেন বিখ্যাত…" required></textarea></div>
<div class="submit-field full"><label for="fWhere">কোথায় পাওয়া যাবে / কীভাবে যাবেন</label>
<textarea id="fWhere" name="where" style="min-height:90px" placeholder="খাবার হলে কোন দোকান/বাজারে পাওয়া যায়, জায়গা হলে কোন রুটে কীভাবে যেতে হয়…"></textarea></div>
<div class="submit-field"><label for="fTime">সেরা সময় / মৌসুম</label>
<input id="fTime" name="time" type="text" placeholder="যেমন: শীতকালে, সারা বছর"></div>
<div class="submit-field"><label for="fCost">আনুমানিক খরচ / দাম</label>
<input id="fCost" name="cost" type="text" placeholder="যেমন: প্রতি কেজি আনুমানিক ৩০০ টাকা">
<span class="hint">নিশ্চিত না হলে “আনুমানিক” লিখে দিন।</span></div>
<div class="submit-field full"><label for="fPhoto">ছবি পছন্দ করুন</label>
<div class="submit-photo">
<input id="fPhoto" name="photo" type="file" accept="image/*" multiple>
<p class="hint" style="margin:6px 0 0">নিজের তোলা ছবি দিন। ছবি এখানে আপলোড হয় না — পাঠানোর সময় ফেসবুক পোস্টে বা ইমেইলে নিজে সংযুক্ত করে দিতে হবে।</p>
<div class="photo-preview" id="photoPreview" hidden></div>
</div></div>
<div class="submit-field full"><label for="fContact">যোগাযোগ (ঐচ্ছিক)</label>
<input id="fContact" name="contact" type="text" autocomplete="email" placeholder="মোবাইল / ইমেইল / ফেসবুক আইডি — যাচাইয়ের প্রয়োজনে যোগাযোগের জন্য">
<span class="hint">এই তথ্য ওয়েবসাইটে প্রকাশ করা হবে না।</span></div>
<div class="submit-field full">
<label class="submit-consent" for="fConsent"><input id="fConsent" type="checkbox" required>
<span>আমি নিশ্চিত করছি — এই লেখা ও ছবি <strong>আমার নিজের</strong>, অন্য কারো লেখা/ছবি কপি করা নয়, এবং <strong>ভ্রমণ আর গল্প</strong> ওয়েবসাইটে আমার কৃতিত্বের নামসহ প্রকাশে আমার অনুমতি আছে। তথ্য যতটা জানি সঠিকভাবে দিয়েছি। <span class="req">*</span></span></label>
</div>
</div>
<div class="submit-actions">
<button type="button" class="btn btn-fb" id="btnFb">📘 ফেসবুক গ্রুপে পোস্ট করুন</button>
<button type="button" class="btn btn-mail" id="btnMail">✉️ ইমেইলে পাঠান</button>
<button type="button" class="btn btn-outline" id="btnCopy">📋 লেখা কপি করুন</button>
</div>
<p class="submit-status" id="submitStatus" role="status" aria-live="polite" hidden></p>
</form>
<div class="submit-note"><h2>পাঠানোর আগে জেনে নিন</h2>
<ul>
<li>এই ওয়েবসাইটে সরাসরি আপলোডের ব্যবস্থা নেই — ফর্মটি আপনার লেখা সাজিয়ে দেয়, তারপর <strong>ফেসবুক গ্রুপে পোস্ট</strong> বা <strong>ইমেইলে</strong> পাঠাতে হয়। ছবি পোস্ট/ইমেইলে নিজে সংযুক্ত করুন।</li>
<li>পাঠানো তথ্য <strong>যাচাই ও সম্পাদনার পর</strong> ওয়েবসাইটে প্রকাশ করা হবে; ভুল বা যাচাই করা যায় না এমন তথ্য প্রকাশ করা হবে না।</li>
<li>শুধু <strong>নিজের লেখা ও নিজের তোলা ছবি</strong> পাঠান — অন্যের ছবি/লেখা অনুমতি ছাড়া প্রকাশ করা যাবে না।</li>
<li>প্রকাশ হলে কৃতিত্বে আপনার দেওয়া নাম থাকবে।</li>
</ul></div>
</div></section>
<script src="js/submit.js?v=20261221hardinge" defer></script>"""
    desc = ("আপনার এলাকার দর্শনীয় স্থান, বিখ্যাত খাবার কোথায় পাওয়া যায়, হোটেল বা "
            "ভ্রমণ তথ্য ছবিসহ ভ্রমণ আর গল্পে পাঠান। যাচাইয়ের পর আপনার নামে "
            "কৃতিত্বসহ ওয়েবসাইটে প্রকাশ করা হবে।")
    (ROOT / "submit.html").write_text(
        shell("আমাদেরকে পাঠান — আপনার এলাকার তথ্য ও ছবি পাঠান", desc, main_html,
              prefix="", current="submit", canonical=SITE + "/submit", og_type="website",
              jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                       "name": "আমাদেরকে পাঠান — আপনার এলাকার তথ্য ও ছবি পাঠান",
                       "description": desc, "url": SITE + "/submit",
                       "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"),
                                     ("আমাদেরকে পাঠান", SITE + "/submit")])]),
        encoding="utf-8")



def profile_page():
    """আমার প্রোফাইল পেজ (/profile) — Google / ইমেইল লগইন (Firebase Auth)।
    js/auth.js-এ Firebase config বসানো না থাকলে সেটআপ-নোট দেখায়,
    ভুয়া লগইন হয় না। লগইন থাকলে ট্রিপ প্ল্যান Firestore-এ সিঙ্ক হয়।"""
    district_options = "".join(f'<option value="{d}">{d}</option>' for d in DISTRICT_SLUG)
    countries = [("india","🇮🇳 ভারত"),("nepal","🇳🇵 নেপাল"),("bhutan","🇧🇹 ভুটান"),
      ("thailand","🇹🇭 থাইল্যান্ড"),("malaysia","🇲🇾 মালয়েশিয়া"),("singapore","🇸🇬 সিঙ্গাপুর"),
      ("bali","🇮🇩 ইন্দোনেশিয়া (বালি)"),("maldives","🇲🇻 মালদ্বীপ"),("sri-lanka","🇱🇰 শ্রীলঙ্কা"),
      ("dubai","🇦🇪 দুবাই (আমিরাত)"),("saudi-arabia","🇸🇦 সৌদি আরব"),("turkey","🇹🇷 তুরস্ক"),
      ("vietnam","🇻🇳 ভিয়েতনাম"),("china","🇨🇳 চীন"),("japan","🇯🇵 জাপান"),("egypt","🇪🇬 মিশর")]
    country_chips = "".join(
        f'<label class="visited-chip"><input type="checkbox" value="{slug}"> {name}</label>'
        for slug, name in countries)
    # অ্যাডমিন ড্যাশবোর্ডের সংখ্যা ও পোস্ট তালিকা (শুধু অ্যাডমিন লগইনে দেখায়)
    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    admin_posts = []
    for md in sorted(CONTENT.glob("*.md")):
        head = md.read_text(encoding="utf-8", errors="ignore")[:2000]
        def fm(key):
            m = re.search(rf"^{key}:\s*(.+)$", head, re.M)
            return m.group(1).strip().strip('"').strip("'") if m else ""
        admin_posts.append({"slug": md.stem, "title": fm("title") or md.stem,
                            "category": fm("category"), "district": fm("district"),
                            "date": fm("date")[:10], "cover": fm("cover"),
                            "draft": fm("draft"), "published": fm("published")})
    admin_posts.sort(key=lambda x: x["date"], reverse=True)
    # অ্যাডমিন ড্যাশবোর্ডের সংখ্যা — সাইটের আসল ডেটা থেকেই গোনা
    def _extra_count(name):
        try:
            d = json.loads((ROOT / "content" / name).read_text(encoding="utf-8"))
            return len(d) if isinstance(d, list) else 0
        except Exception:
            return 0
    def _bus_routes():
        try:
            t = (ROOT / "js" / "route-data.js").read_text(encoding="utf-8")
            return len(json.loads(t[t.index("{"):t.rindex("}") + 1]).get("routes", []))
        except Exception:
            return 0
    def _stations():
        try:
            t = (ROOT / "js" / "stations-data.js").read_text(encoding="utf-8")
            m = re.search(r'BR_STATIONS = \("([^"]*)"\)', t)
            return len(m.group(1).split(";")) if m else 0
        except Exception:
            return 0
    _hotel_js = ROOT / "js" / "hotels-data.js"
    _hotels = (_hotel_js.read_text(encoding="utf-8").count('"name":')
               if _hotel_js.exists() else 0) + _extra_count("hotels-extra.json")
    admin_stats = {
        "posts": len(admin_posts),
        "districtGuides": sum(1 for x in admin_posts if x["category"] == "জেলা গাইড"
                               and x["slug"] in {d + "-travel-guide" for d in set(DISTRICT_SLUG.values())}),
        "hotels": _hotels,
        "busRoutes": _bus_routes(),
        "stations": _stations() + _extra_count("stations-extra.json"),
        # হোটেল পোস্টে কভার থাকে না (জেলার ছবি fallback) — সতর্কতা শুধু বাকিদের
        "coverless": [{"slug": x["slug"], "title": x["title"]} for x in admin_posts
                      if not x.get("cover") and x["category"] != "হোটেল ও রিসোর্ট"],
    }
    (ROOT / "js" / "admin-stats.js").write_text(
        "// অ্যাডমিন ড্যাশবোর্ডের সংখ্যা — tools/build_posts.py দিয়ে তৈরি\n"
        "window.ADMIN_STATS = " + json.dumps(admin_stats, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    for x in admin_posts:
        x.pop("cover", None)
    # Public file-এ শুধু লাইভ পোস্ট (audit 2026-12-26 leak fix):
    # scheduled/draft-এর title/slug/date public JS-এ থাকবে না;
    # অ্যাডমিন প্যানেল token দিয়ে GitHub থেকে সেগুলো পড়ে নেয়।
    import datetime as _dt
    _now = _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=6))).strftime("%Y-%m-%dT%H:%M")
    _live = [x for x in admin_posts
             if str(x.get("draft", "")).lower() != "true"
             and (x.get("published") or x.get("date") or "")[:16] <= _now]
    (ROOT / "js" / "admin-posts.js").write_text(
        "// লাইভ পোস্ট তালিকা — tools/build_posts.py দিয়ে তৈরি\n"
        "window.ADMIN_POSTS = " + json.dumps(_live, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    from build_english import english_title as _en_title, scrub_en_text as _en_text
    _latest = []
    for _x in _live[:10]:
        _y = dict(_x)
        _y["title_en"] = (_en_title(f"posts/{_x['slug']}.html") or _en_text(_x.get("title", ""))).split(" — ")[0]
        _y["category_en"] = _en_text(_x.get("category", ""))
        _y["district_en"] = _en_text(_x.get("district", ""))
        _latest.append(_y)
    (ROOT / "js" / "latest-updates.js").write_text(
        "// সর্বশেষ পোস্ট — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.LATEST_UPDATES = " + json.dumps(_latest, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    post_count_bn = str(len(admin_posts)).translate(bn)
    hotel_js = ROOT / "js" / "hotels-data.js"
    hotel_count = hotel_js.read_text(encoding="utf-8").count('"name":') if hotel_js.exists() else 0
    hotel_count_bn = str(hotel_count).translate(bn)
    main_html = f"""
<section class="profile-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › আমার প্রোফাইল</p>
<h1>আমার প্রোফাইল</h1>
<p class="profile-hero-sub">Google অথবা ইমেইল দিয়ে সাইন ইন করলে আপনার ট্রিপ প্ল্যান সব ফোন ও কম্পিউটারে একই থাকবে।</p>
</div></section>
<section class="section"><div class="container profile-wrap">
<div class="profile-card">
<div id="profileSignedOut">
<h2>আপনার অ্যাকাউন্ট</h2>
<p>সাইন ইন করলে আপনার সবকিছু এক জায়গায় থাকবে, যেকোনো ফোন বা কম্পিউটারে:</p>
<ul class="profile-benefits">
<li>🧳 <b>আপনার ট্রিপ প্ল্যান</b> — ম্যাপ থেকে সাজানো জায়গার তালিকা সব ডিভাইসে একই দেখাবে</li>
<li>📍 <b>সেভ করা জায়গা</b> — পছন্দের দর্শনীয় স্থান হারিয়ে যাবে না, ব্রাউজার বদলালেও থাকবে</li>
<li>📩 <b>পাঠানো তথ্য</b> — আমাদেরকে পাঠানো আপনার এলাকার তথ্য ও ছবির সঙ্গে আপনার নাম জুড়ে থাকবে</li>
</ul>
<div class="auth-tabs" role="tablist" aria-label="লগইনের উপায়">
<button type="button" role="tab" aria-selected="true" class="active" data-auth-tab="google">Google</button>
<button type="button" role="tab" aria-selected="false" data-auth-tab="email">✉️ ইমেইল</button>
</div>
<div data-auth-panel="google">
<button type="button" class="btn-google" id="googleSignInBtn"><span class="g-ico" aria-hidden="true">G</span> Google দিয়ে সাইন ইন করুন</button>
</div>
<div data-auth-panel="email" hidden>
<h3 class="auth-form-title" id="emailFormTitle">ইমেইলে লগইন</h3>
<form id="emailAuthForm" class="auth-form" novalidate>
<label id="emailNameRow" hidden>আপনার নাম<input id="emailName" type="text" autocomplete="name" placeholder="যেমন: আহসান হাবিব"></label>
<label>ইমেইল ঠিকানা<input id="emailAddress" type="email" autocomplete="email" placeholder="you@example.com"></label>
<label>পাসওয়ার্ড<input id="emailPassword" type="password" autocomplete="current-password" placeholder="কমপক্ষে ৬ অক্ষর"></label>
<button type="submit" class="btn btn-primary auth-submit" id="emailSubmitBtn">লগইন করুন</button>
</form>
<p class="auth-toggle-line"><button type="button" class="link-btn" id="emailModeToggle">অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট খুলুন</button></p>
<p class="auth-toggle-line"><button type="button" class="link-btn" id="forgotToggle">পাসওয়ার্ড ভুলে গেছেন / পাসওয়ার্ড সেট করুন</button></p>
<div id="forgotBox" class="forgot-box" hidden>
<p>আপনার ইমেইল লিখুন — পাসওয়ার্ড বসানোর লিংক ওই ইমেইলেই পাঠানো হবে। ইনবক্স (ও স্প্যাম ফোল্ডার) দেখে লিংকে ক্লিক করে নিজে নতুন পাসওয়ার্ড বসাতে পারবেন। Google দিয়ে অ্যাকাউন্ট খুলে থাকলেও এভাবে পাসওয়ার্ড সেট করা যায়। মেইলটি <strong>“ভ্রমণ আর গল্প”</strong> নাম থেকে আসবে।</p>
<label>আপনার ইমেইল<input id="resetEmail" type="email" autocomplete="email" placeholder="you@example.com"></label>
<div class="profile-actions">
<button type="button" class="btn btn-primary" id="resetBtn">পাসওয়ার্ড বসানোর লিংক পাঠান</button>
</div>
</div>
</div>
<p class="profile-setup-note" id="authSetupNote" hidden>⚙️ <strong>লগইন এখনো চালু হয়নি।</strong> ওয়েবসাইটের মালিককে Firebase সেটআপ শেষ করে <code>js/auth.js</code>-এ config বসাতে হবে। ততদিন আপনার ট্রিপ প্ল্যান এই ব্রাউজারেই সেভ থাকবে — অন্য ফোন/কম্পিউটারে দেখা যাবে না।</p>
<p class="profile-privacy">Google লগইনে আমরা শুধু আপনার নাম, ইমেইল আর ছবি নিই। ইমেইলে অ্যাকাউন্ট খুললে নাম আর ইমেইল সেভ থাকে। পাসওয়ার্ড আমরা কখনোই দেখি না — সেটা Firebase-এর কাছেই সুরক্ষিত থাকে। বিস্তারিত <a href="privacy-policy">গোপনীয়তা নীতি</a> পেজে।</p>
</div>
<div id="profileSignedIn" hidden>
<div class="profile-user">
<img id="profilePhoto" referrerpolicy="no-referrer" alt="আপনার ছবি" width="76" height="76" hidden>
<div class="profile-user-info"><h3 id="profileName">ভ্রমণপ্রেমী</h3>
<p id="profileDistrictLine"></p><p id="profileEmail"></p></div>
<button type="button" class="btn btn-outline profile-edit-btn" id="profileEditBtn" aria-expanded="false" aria-controls="profileEditForm">✏️ এডিট করুন</button>
</div>
<form id="profileEditForm" class="profile-edit-form" hidden>
<label>আপনার নাম<input id="editName" type="text" autocomplete="name" placeholder="আপনার নাম লিখুন"></label>
<label>আপনার জেলা (ঐচ্ছিক)<select id="editDistrict"><option value="">জেলা পছন্দ করুন…</option>{district_options}</select></label>
<span class="profile-edit-btns"><button type="submit" class="btn btn-primary" id="profileSaveBtn">সেভ করুন</button>
<button type="button" class="btn btn-outline" id="profileEditCancel">বাতিল</button></span>
<p class="profile-save-status" id="profileSaveStatus" role="status" aria-live="polite" hidden></p>
</form>
<div class="profile-dashboard" aria-label="আপনার ভ্রমণের সারসংক্ষেপ">
<div class="profile-level">
<div class="profile-level-head"><span class="profile-level-badge" id="profileLevelBadge">🌱 নতুন ভ্রমণপ্রেমী</span>
<span class="profile-complete" id="profileComplete">প্রোফাইল ০% সম্পূর্ণ</span></div>
<div class="profile-progress" role="progressbar" aria-label="ঘোরা জেলার অগ্রগতি" aria-valuemin="0" aria-valuemax="64" aria-valuenow="0" id="profileDistrictProgressWrap"><span id="profileDistrictBar"></span></div>
<p class="profile-level-note" id="profileLevelNote">জেলা ঘোরা ০/৬৪</p>
</div>
<div class="profile-dash-grid">
<div class="profile-dash-box"><strong id="dashPoints">০</strong><span>⭐ মোট পয়েন্ট</span></div>
<div class="profile-dash-box"><strong id="dashVisited">০/৬৪</strong><span>🗺️ ঘোরা জেলা</span></div>
<div class="profile-dash-box"><strong id="dashSaved">০</strong><span>📍 সেভ করা জায়গা</span></div>
<div class="profile-dash-box"><strong id="dashQuiz">—</strong><span>🏆 কুইজের সেরা স্কোর</span></div>
</div>
<nav class="profile-quick" aria-label="দ্রুত লিংক">
<a href="quiz">🧠 কুইজ খেলুন</a><a href="where-today">🧭 আজ কোথায় যাব?</a>
<a href="photocard">🖼️ ফটোকার্ড বানান</a><a href="travel-grade">🏆 আমার ভ্রমণ গ্রেড</a><a href="map#places">🗺️ ট্রিপ প্ল্যান</a>
<a href="submit">📩 তথ্য পাঠান</a>
</nav>
<section class="account-map account-map-profile" aria-label="আমার অ্যাকাউন্টে কী কী থাকে">
<h3>🔐 আমার অ্যাকাউন্টে যা যা যুক্ত আছে</h3>
<p class="account-map-sub">সব একই অ্যাকাউন্টে — এক জায়গায় টিক/স্কোর দিলে সম্পর্কিত জায়গায় নিজে নিজে দেখা যায়।</p>
<div class="account-map-grid">
<div class="account-map-box account-map-save"><h3>🔐 অ্যাকাউন্টে সেভ</h3><ul>
<li><a href="travel-grade">ভ্রমণ গ্রেড</a> — টিক, পয়েন্ট, ব্যাজ, চ্যালেঞ্জ</li>
<li><a href="quiz">কুইজের স্কোর</a> ও ইতিহাস</li>
<li><a href="photocard">কার্ডের হিস্ট্রি</a></li>
<li>ঘোরা জেলা, দেশ ও জেলার ছবি</li>
<li>গ্রুপ ট্রিপ, ডায়েরি, রিমাইন্ডার, ছবি কুইজের স্কোর</li>
<li><a href="smart-tools/travel-reward">রিওয়ার্ড পয়েন্ট</a> · <a href="smart-tools/calendar-share">ক্যালেন্ডার</a> · <a href="smart-tools/trip-budget-alert">বাজেট</a> · <a href="smart-tools/friend-review">রিভিউ</a></li>
<li><a href="smart-tools/trip-note">ট্রিপ নোট</a> · <a href="smart-tools/travel-story">ভ্রমণ গল্প</a></li>
<li><a href="smart-tools/travel-wishlist">ভ্রমণ উইশলিস্ট</a> · <a href="smart-tools/district-quiz">জেলা কুইজের স্কোর</a> · <a href="smart-tools/photo-caption-card">ক্যাপশন সেটিং</a></li>
<li><a href="smart-tools/packing-list">প্যাকিং লিস্টের টিক</a> · <a href="smart-tools/my-trip-card">ট্রিপ কার্ডের লেখা</a> · <a href="smart-tools/my-best-photo">সেরা ছবির ভোট-রেটিং</a> · <a href="smart-tools/weekly-best-story">সপ্তাহের সেরা গল্প</a> · <a href="smart-tools/travel-cinema-card">সিনেমা কার্ডের লেখা</a> · <a href="smart-tools/quiz-challenge">কুইজ চ্যালেঞ্জের ইতিহাস</a></li>
<li><a href="posts/">সব পোস্টে আমার স্টার রেটিং</a> — গড় রেটিং সবাই দেখতে পায়</li>
</ul></div>
<div class="account-map-box account-map-login"><h3>🏆 গ্রেড থেকে নিজে নিজে তৈরি</h3><ul>
<li><a href="smart-tools/bangladesh-rank">বাংলাদেশ র‍্যাংক</a></li>
<li><a href="smart-tools/district-certificate">৬৪ জেলা সার্টিফিকেট</a></li>
<li><a href="smart-tools/my-map-poster">আমার ম্যাপ পোস্টার</a></li>
<li><a href="smart-tools/district-passport">জেলা পাসপোর্ট</a> — ঘোরা জেলার স্ট্যাম্প</li>
<li><a href="smart-tools/district-badge-collection">জেলা ব্যাজ সংগ্রহ</a> · <a href="smart-tools/travel-year-calendar">ভ্রমণ বছর ক্যালেন্ডার</a></li>
<li><a href="smart-tools/travel-year-recap">ভ্রমণ বছর রিক্যাপ</a></li>
<li><a href="smart-tools/travel-quiz-league">কুইজ লিগে</a> নিজের অবস্থান</li>
<li><a href="smart-tools/quiz-challenge">কুইজ চ্যালেঞ্জে</a> বন্ধুর সঙ্গে স্কোরের লড়াই</li>
</ul></div>
<div class="account-map-box account-map-phone"><h3>📱 শুধু এই ফোনে</h3><ul>
<li>নিজের ছবি (পোস্টার, ফিল্টার, অ্যালবাম, ডায়েরির ছবি)</li>
<li><a href="smart-tools/offline-map">অফলাইন প্যাক</a></li>
<li>সম্প্রতি দেখা ও সেভ করা জায়গা</li>
</ul>
<p style="margin:12px 0 0"><a class="text-link" href="smart-tools#account-map">পুরো অ্যাকাউন্ট ম্যাপ দেখুন →</a></p></div>
</div>
</section>
</div>
<details class="profile-password-box">
<summary class="profile-sec-title" id="changePasswordTitle">🔑 পাসওয়ার্ড বদলান</summary>
<p class="profile-empty" id="changePasswordNote"></p>
<form id="changePasswordForm" class="auth-form" novalidate>
<label id="currentPasswordRow">বর্তমান পাসওয়ার্ড<input id="currentPassword" type="password" autocomplete="current-password"></label>
<label>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)<input id="newPassword" type="password" autocomplete="new-password"></label>
<label>নতুন পাসওয়ার্ড আবার লিখুন<input id="newPassword2" type="password" autocomplete="new-password"></label>
<div class="profile-actions">
<button type="submit" class="btn btn-primary" id="changePasswordBtn">নতুন পাসওয়ার্ড বসান</button>
<button type="button" class="btn btn-outline" id="passwordLinkBtn">ইমেইলে পাসওয়ার্ড বসানোর লিংক পাঠান</button>
</div>
<p class="profile-save-status" id="changePasswordStatus" role="status" aria-live="polite" hidden></p>
</form>
</details>
<div class="profile-tabs" role="tablist" aria-label="প্রোফাইল ট্যাব">
<button type="button" role="tab" aria-selected="true" class="active" data-profile-tab="travel">🧳 আমার ভ্রমণ</button>
<button type="button" role="tab" aria-selected="false" data-profile-tab="contrib">⭐ অবদান প্রোফাইল</button>
<button type="button" role="tab" aria-selected="false" data-profile-tab="admin" id="adminTab" hidden>🛠️ অ্যাডমিন</button>
</div>
<div data-profile-panel="travel">
<h3 class="profile-sec-title">🕘 সম্প্রতি দেখেছেন</h3>
<div id="recentHistory"></div>
<div class="profile-actions"><button type="button" class="btn btn-outline" id="clearHistoryBtn">ইতিহাস মুছে ফেলুন</button></div>
<p class="profile-privacy">আপনি কোন পোস্ট দেখেছেন, তা শুধু আপনার নিজের সুবিধার জন্য এই ব্রাউজারে সেভ থাকে; লগইন থাকলে আপনার অ্যাকাউন্টেও সিঙ্ক হয় যাতে অন্য ফোনে দেখতে পারেন। এই ইতিহাস কারো কাছে বিক্রি বা বিজ্ঞাপনে ব্যবহার হয় না — যেকোনো সময় উপরের বাটনে মুছে ফেলতে পারবেন।</p>
<h3 class="profile-sec-title">📍 যেতে চাই — সেভ করা জায়গা</h3>
<div id="savedPlaces"></div>
<h3 class="profile-sec-title">🗺️ আমার ম্যাপ পাসপোর্ট ও প্ল্যান</h3>
<div class="passport-grid">
<div class="passport-card"><svg id="bdMapMini" class="profile-map" role="img" aria-label="বাংলাদেশের ম্যাপ — ঘোরা জেলা কমলা"></svg>
<strong>বাংলাদেশ ম্যাপ</strong><span>জেলা ঘোরা <b id="visitedCount">০/৬৪</b></span></div>
<div class="passport-card"><div class="passport-ico">🌍</div>
<strong>বিশ্ব ম্যাপ</strong><span>দেশ ঘোরা <b id="countryCount">০/১৬</b></span>
<a href="world">বিশ্বভ্রমণ দেখুন →</a></div>
<div class="passport-card"><div class="passport-ico">🛂</div>
<strong>ভ্রমণ পাসপোর্ট</strong><span id="visitedCount2">০/৬৪ জেলা ঘোরা</span>
<span class="passport-stamp">ভ্রমণপ্রেমী</span></div>
<div class="passport-card"><div class="passport-ico">🧳</div>
<strong>ট্রিপ প্ল্যান</strong><span>প্ল্যানে <b id="planCount2">০</b>টি জায়গা</span>
<a href="map#places">ম্যাপে প্ল্যান সাজান →</a></div>
</div>
<details class="visited-details"><summary>✅ কোন কোন জেলা ঘুরেছেন, পছন্দ করুন</summary>
<div id="visitedPicker" class="visited-picker"></div></details>
<h3 class="profile-sec-title">📸 ঘোরা জেলার ছবি</h3>
<p class="profile-empty">ঘোরা জেলার পাশে আপনার নিজের ছবি রাখতে পারবেন। ছবি ছোট করে (সর্বোচ্চ ৮০০px) আপনার ব্রাউজারে সেভ থাকে; লগইন থাকলে অ্যাকাউন্টেও সিঙ্ক হয়, যাতে অন্য ফোনেও দেখতে পান। জায়গা বাঁচাতে মোট ছবির আকার সীমিত রাখা হয়েছে।</p>
<div id="visitedPhotos"></div>
<div id="mapPhotoPanel" class="map-photo-panel" hidden></div>
<details class="visited-details"><summary>🌍 কোন কোন দেশ ঘুরেছেন, পছন্দ করুন</summary>
<div id="countryPicker" class="visited-picker">{country_chips}</div></details>
<h3 class="profile-sec-title">🏆 ভ্রমণ কুইজের স্কোর</h3>
<div id="profileQuiz"><p class="profile-empty">স্কোর লোড হচ্ছে…</p></div>
<p class="profile-empty"><a href="quiz">🧠 ভ্রমণ কুইজ খেলুন →</a> · <a href="photocard">🖼️ ফটোকার্ড বানান →</a></p>
</div>
<div data-profile-panel="contrib" hidden>
<div class="stats-row">
<div class="stat-box"><strong id="statPoints">০</strong><span>মোট পয়েন্ট</span></div>
<div class="stat-box"><strong id="statPlaces">০</strong><span>জায়গা</span></div>
<div class="stat-box"><strong id="statFood">০</strong><span>পণ্য ও খাবার</span></div>
<div class="stat-box"><strong id="statReviews">০</strong><span>রিভিউ</span></div>
<div class="stat-box"><strong id="statPhotos">০</strong><span>ছবি</span></div>
</div>
<p class="profile-empty">পয়েন্ট আসে ঘোরা জেলা (১০), ঘোরা দেশ (২০), নিজের ছবি (৫), ট্রিপ প্ল্যানের জায়গা (২) ও কুইজের মোট স্কোর থেকে; পাঠানো তথ্য প্রকাশ হলে অবদানের সংখ্যাও বাড়বে। <a href="submit">📩 আপনার এলাকার তথ্য পাঠান →</a></p>
<h3 class="profile-sec-title">🧭 আপনার খোঁজদাতা কার্ড</h3>
<div class="contrib-card">
<div class="contrib-card-head"><span class="contrib-logo">ভ্রমণ আর গল্প</span><span class="contrib-card-title">খোঁজদাতা কার্ড</span></div>
<div class="contrib-card-body">
<div class="contrib-photo"><img id="cardPhotoImg" referrerpolicy="no-referrer" alt="আমার ছবি" hidden><span id="cardPhotoFallback" aria-hidden="true">🧭</span></div>
<svg id="contribMap" class="profile-map contrib-map" role="img" aria-label="বাংলাদেশের ম্যাপ — ঘোরা জেলা কমলা"></svg>
</div>
<p class="contrib-role">ভ্রমণপ্রেমী</p>
<p class="contrib-name" id="cardName">ভ্রমণপ্রেমী</p>
<p class="contrib-place" id="cardDistrict">বাংলাদেশ</p>
<p class="contrib-stats" id="cardStats">০/৬৪ জেলা ঘোরা</p>
<div class="card-photos" id="cardPhotos"></div>
<p class="contrib-note">কমলা রঙের জেলাগুলো আমার ঘোরা — বাকিগুলো একদিন ঘুরবো ইনশাআল্লাহ।</p>
<p class="contrib-url">vromonargolpo.com</p>
</div>
<div class="profile-actions">
<button type="button" class="btn btn-primary" id="cardDownloadBtn">⬇️ কার্ড ডাউনলোড করুন</button>
<button type="button" class="btn btn-outline" id="cardShareBtn">↗ শেয়ার করুন</button>
</div>
</div>
<section class="admin-panel" id="adminPanel" data-profile-panel="admin" hidden aria-label="অ্যাডমিন প্যানেল">
<h3 class="profile-sec-title">🛠️ অ্যাডমিন প্যানেল</h3>
<p class="admin-note">আপনি অ্যাডমিন হিসেবে লগইন করেছেন। এখান থেকে পোস্ট করা, এডিট ও মুছা এবং ইউজারের তথ্য দেখা যাবে।</p>
<div class="stats-row admin-stats">
<div class="stat-box"><strong>{post_count_bn}</strong><span>মোট পোস্ট</span></div>
<div class="stat-box"><strong>{hotel_count_bn}</strong><span>হোটেল ও রিসোর্ট</span></div>
<div class="stat-box"><strong id="adminUserCount">…</strong><span>মোট ইউজার</span></div>
<div class="stat-box"><strong id="adminCountryCount">…</strong><span>দেশ (আনুমানিক)</span></div>
</div>
<div class="profile-actions admin-actions">
<button type="button" class="btn btn-primary" id="adminNewPostBtn">✍️ নতুন পোস্ট করুন</button>
<button type="button" class="btn btn-outline" id="adminAllPostsBtn">📚 সব পোস্ট (অ্যাডমিন)</button>
<a class="btn btn-outline" href="submit">📩 পাঠানো তথ্য দেখুন</a>
</div>
<p class="admin-note">পাঠানো তথ্য (আমাদেরকে পাঠান ফর্ম) ফেসবুক গ্রুপ/ইমেইলে আসে — ওয়েবসাইটে সরাসরি সেভ হয় না। যাচাই করে অ্যাডমিন থেকে পোস্ট করুন।</p>
<div id="postEditor" class="post-editor" hidden>
<h4 class="admin-sub" id="peHeading">✍️ নতুন পোস্ট লিখুন</h4>
<details id="peTokenBox" class="pe-token-box">
<summary>🔑 প্রথমবার: GitHub টোকেন বসান (এই ডিভাইসে একবার বসালেই মনে থাকবে)</summary>
<ol class="pe-steps">
<li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">এই লিংকে ক্লিক করে GitHub-এ টোকেন বানানোর পেজ খুলুন</a> (আপনার GitHub অ্যাকাউন্টে লগইন থাকতে হবে)।</li>
<li>Token name-এ লিখুন: <b>vromon-ar-golpo post</b> · Expiration: যতদিন চান (যেমন 1 year)।</li>
<li>Repository access-এ <b>Only select repositories</b> বেছে শুধু <b>Habib2k30/vromon-ar-golpo</b> সিলেক্ট করুন।</li>
<li>Permissions → Repository permissions → <b>Contents</b>-এ <b>Read and write</b> দিন। আর কিছু লাগবে না।</li>
<li>Generate token চেপে টোকেনটা কপি করে নিচে বসিয়ে সেভ করুন।</li>
</ol>
<p class="admin-note">🔒 টোকেন শুধু এই ব্রাউজারেই সেভ থাকে, GitHub ছাড়া আর কোথাও পাঠানো হয় না। কারো সঙ্গে শেয়ার করবেন না। টোকেন দিয়ে শুধু এই ওয়েবসাইটের repo-তেই পোস্ট বসানো/মুছা যাবে। অন্যের/শেয়ার করা কম্পিউটারে “মনে রাখুন” বন্ধ রাখুন।</p>
<label class="pe-field">GitHub টোকেন<input id="peToken" type="password" autocomplete="off" placeholder="github_pat_…"></label>
<p class="admin-note"><label><input type="checkbox" id="peTokenRemember" checked> এই ডিভাইসে টোকেন মনে রাখুন (বারবার বসাতে হবে না)</label></p>
<div class="profile-actions">
<button type="button" class="btn btn-primary" id="peTokenSave">টোকেন সেভ করুন</button>
<button type="button" class="btn btn-outline" id="peTokenRemove">টোকেন মুছুন</button>
</div>
<p class="admin-note" id="peTokenState"></p>
</details>
<form id="postEditorForm" class="pe-form" novalidate>
<label class="pe-field">শিরোনাম *<input id="peTitle" type="text" maxlength="200" placeholder="যেমন: কুয়াকাটা ভ্রমণ গাইড"></label>
<label class="pe-field">ইংরেজি ঠিকানা (slug) *<input id="peSlug" type="text" maxlength="80" placeholder="যেমন: kuakata-new-guide" autocomplete="off"><small>পোস্টের লিংক হবে posts/এই-ঠিকানা — শুধু ছোট ইংরেজি অক্ষর, সংখ্যা আর -</small></label>
<div class="pe-grid">
<label class="pe-field">ক্যাটাগরি<select id="peCategory"><option>জেলা গাইড</option><option>দর্শনীয় স্থান</option><option>হোটেল ও রিসোর্ট</option><option>বিশ্বভ্রমণ</option><option>ট্রেনের তথ্য</option><option>ট্রিপ প্ল্যানার</option><option selected>ভ্রমণ টিপস</option><option>ঘোষণা</option></select></label>
<label class="pe-field">জেলা (ঐচ্ছিক)<select id="peDistrict"><option value="">জেলা পছন্দ করুন…</option>{district_options}</select></label>
<label class="pe-field">তারিখ<input id="peDate" type="date"></label>
</div>
<label class="pe-field">সংক্ষিপ্ত বর্ণনা (SEO)<textarea id="peDesc" rows="2" maxlength="300" placeholder="Google-এ দেখানোর জন্য ১–২ লাইন…"></textarea></label>
<label class="pe-field">কভার ছবির লিংক (URL)<input id="peCover" type="url" placeholder="https://… (নিজের বা কপিরাইটমুক্ত ছবি)"></label>
<label class="pe-field">ছবির ক্রেডিট ও লাইসেন্স<input id="peCoverCredit" type="text" placeholder="নিজের ছবি হলে: ছবি: মোঃ আহসান হাবিব ইমন"></label>
<div class="pe-checks">
<label><input id="pePopular" type="checkbox"> ⭐ জনপ্রিয় গাইডে দেখান</label>
<label><input id="peDraft" type="checkbox"> ড্রাফট (প্রকাশ না করে রাখুন)</label>
</div>
<label class="pe-field">মূল লেখা (Markdown)<textarea id="peBody" rows="16" placeholder="## শিরোনাম&#10;&#10;এখানে লেখা লিখুন… **বোল্ড**, - তালিকা, [লিংক](posts/…) চলবে।"></textarea></label>
<details class="pe-english"><summary>🌐 English version (ঐচ্ছিক) — ইংরেজি শিরোনাম ও লেখা</summary>
<p class="admin-note">ইংরেজি দিলে এই পোস্টের আলাদা ইংরেজি পেজ তৈরি হবে (en/posts/ঠিকানা)। ফাঁকা রাখলে শুধু বাংলা পোস্টই হবে। সরাতে চাইলে দুটো ঘরই ফাঁকা করে আপডেট প্রকাশ করুন।</p>
<label class="pe-field">English title<input id="peTitleEn" type="text" lang="en" maxlength="200" placeholder="e.g. Kuakata travel guide — how to go and cost"></label>
<label class="pe-field">English content<textarea id="peBodyEn" lang="en" rows="12" placeholder="Write the English version here… ## headings, **bold**, - lists work the same way."></textarea></label>
</details>
<fieldset class="pe-crosscheck" id="peCrosscheck">
<legend>✅ প্রকাশের আগে ক্রস-চেক — সবগুলোতে টিক না দিলে প্রকাশ হবে না</legend>
<p class="admin-note">নিয়ম: পোস্ট করার আগে অবশ্যই <b>Gemini / ChatGPT / Google বা অন্য নির্ভরযোগ্য সোর্স</b> দিয়ে ক্রস-চেক করে নিন। ভুল তথ্য যেন না থাকে; যেখানে নিশ্চিত নন, সেখানে “আনুমানিক / যাচাই করে নিন” ভাষায় লিখুন যাতে কেউ ভুল বলতে না পারে। <span id="peCheckCount"></span></p>
<label><input type="checkbox" class="pe-check" id="peCheckFacts"> <span><b>তথ্য ক্রস-চেক হয়েছে</b> — Gemini/ChatGPT/Google/অন্য সোর্সে মিলিয়েছি; নাম, জায়গা, ফোন নম্বর, ইতিহাসে ভুল নেই; অনিশ্চিত জায়গায় আনুমানিক/যাচাই ভাষা আছে।</span></label>
<label><input type="checkbox" class="pe-check" id="peCheckCosts"> <span><b>খরচ আনুমানিক লেখা</b> — ভাড়া/হোটেল/খরচের হিসাব মিলেছে (যোগফল ঠিক), সব জায়গায় “আনুমানিক/প্রায়” আর যাচাইয়ের নোট আছে।</span></label>
<label><input type="checkbox" class="pe-check" id="peCheckWarnings"> <span><b>সতর্কতা হালনাগাদ</b> — বন্ধ/বিধিনিষেধ/মৌসুম/সরকারি নির্দেশনা (যেমন সাজেক বন্ধ, সেন্ট মার্টিনের নিয়ম) যাচাই করে সতর্কতা লিখেছি; বন্ধ জায়গায় যাওয়ার/অগ্রিম টাকার পরামর্শ নেই।</span></label>
<label><input type="checkbox" class="pe-check" id="peCheckImage"> <span><b>ছবির ক্রেডিট ঠিক আছে</b> — কভার ও লেখার ভেতরের সব ছবি নিজের বা কপিরাইটমুক্ত (CC/পাবলিক ডোমেইন), প্রতিটির নিচে লেখক/লাইসেন্স/উৎস লিংক আছে; থাম্বনেইলে ক্রেডিট নেই।</span></label>
<label><input type="checkbox" class="pe-check" id="peCheckDisclaimer"> <span><b>ডিসক্লেইমার আছে</b> — শেষে “বিঃদ্রঃ খরচ, রুট ও ভাড়া বদলাতে পারে…” লেখা আছে (না থাকলে টেমপ্লেট থেকে নিজে বসবে, তবু নিজে দেখে নিয়েছি)।</span></label>
<label><input type="checkbox" class="pe-check" id="peCheckSocial"> <span><b>FB পেজ + গ্রুপ + YouTube লিংক আছে</b> — শেষে “আমাদের সাথে যুক্ত থাকুন”-এ ফেসবুক অফিসিয়াল পেজ, ফেসবুক গ্রুপ ও ইউটিউব চ্যানেলের লিংক আছে (টেমপ্লেট থেকেও আসে), ডুপ্লিকেট হয়নি।</span></label>
<label><input type="checkbox" class="pe-check" id="peCheckStyle"> <span><b>সব পোস্টের মতো একই স্টাইল</b> — সহজ বাংলা, ## হেডিং দিয়ে ভাগ করা (এই লেখায়/TOC আসবে), মাঝখানে একবার “ভ্রমণ আর গল্প” উল্লেখ, বানান ঠিক।</span></label>
<p class="admin-note pe-check-hint" id="peCheckHint" role="status" aria-live="polite"></p>
</fieldset>
<div class="profile-actions">
<button type="submit" class="btn btn-primary" id="pePublishBtn">🚀 পোস্ট প্রকাশ করুন</button>
<button type="button" class="btn btn-outline" id="peCloseBtn">বন্ধ করুন</button>
</div>
<p class="admin-note pe-status" id="peStatus" role="status" aria-live="polite"></p>
</form>
<h4 class="admin-sub">👀 প্রিভিউ</h4>
<div id="pePreview" class="pe-preview"></div>
</div>
<h4 class="admin-sub">🌍 দেশ অনুযায়ী ইউজার <small>(টাইমজোন থেকে আনুমানিক)</small></h4>
<div id="adminCountries"><p class="profile-empty">ইউজারের তথ্য লোড হচ্ছে…</p></div>
<h4 class="admin-sub">👥 সাম্প্রতিক ইউজার</h4>
<div id="adminUsers"></div>
<h4 class="admin-sub">🔔 নোটিফিকেশন পাঠান</h4>
<p class="admin-note">এখানে পাঠালে সবার প্রোফাইলের পাশের বেল 🔔-এ দেখা যাবে। প্রথমবার পাঠানোর আগে Firestore-এর Rules আপডেট করে Publish করতে হবে (তৈরি ফাইল: <code>firestore.rules</code>)। সাইট বন্ধ থাকলেও ফোনে পুশ পাঠাতে পরে FCM সেটআপ লাগবে।</p>
<form id="adminNotifForm" class="admin-notif-form">
<label>শিরোনাম *<input id="adminNotifTitle" type="text" maxlength="200" required placeholder="যেমন: নতুন পোস্ট এসেছে!"></label>
<label>বিস্তারিত (ঐচ্ছিক)<textarea id="adminNotifBody" rows="2" maxlength="500" placeholder="ছোট করে লিখুন…"></textarea></label>
<label>লিংক (ঐচ্ছিক)<input id="adminNotifLink" type="text" maxlength="500" placeholder="যেমন: posts/coxs-bazar-travel-guide"></label>
<button type="submit" class="btn btn-primary" id="adminNotifSend">🔔 নোটিফিকেশন পাঠান</button>
<p class="admin-note" id="adminNotifStatus" role="status" aria-live="polite"></p>
</form>
<div id="adminNotifList"></div>
<h4 class="admin-sub">📝 পোস্ট খুঁজুন, এডিট বা মুছুন</h4>
<label class="admin-search">পোস্টের নাম লিখুন<input id="adminPostSearch" type="search" placeholder="যেমন: কক্সবাজার, হোটেল, লালবাগ…"></label>
<p class="admin-note" id="adminPostCount"></p>
<div id="adminPostList"></div>
<p class="admin-note">⚙️ ইউজারের তালিকা দেখতে Firestore-এর Rules-এ অ্যাডমিনকে read অনুমতি দিতে হবে — তৈরি rules ফাইল: <code>firestore.rules</code> (Firebase Console → Firestore → Rules-এ বসান)। সাধারণ ইউজার শুধু নিজের তথ্যই দেখতে/বদলাতে পারবে।</p>
</section>
<p class="profile-plan-line">🧳 আপনার ট্রিপ প্ল্যানে এখন <strong id="profilePlanCount">০</strong>টি জায়গা আছে — আপনার অ্যাকাউন্টে সেভ হচ্ছে, অন্য ফোন/কম্পিউটারে লগইন করলেই একই প্ল্যান পাবেন।</p>
<div class="profile-actions profile-danger">
<button type="button" class="btn btn-outline" id="googleSignOutBtn">সাইন আউট করুন</button>
<button type="button" class="btn btn-danger" id="deleteAccountBtn">অ্যাকাউন্ট মুছে ফেলুন</button>
</div>
</div>
<p class="profile-status" id="authStatus" role="status" aria-live="polite" hidden></p>
</div>
</div></section>
<script src="js/aliases.js?v=20261221hardinge" defer></script><script src="js/trilingual-search.js?v=20261221hardinge" defer></script><script src="js/profile.js?v=20261221hardinge" defer></script><script src="js/post-editor.js?v=20261221hardinge" defer></script>"""
    desc = ("ভ্রমণ আর গল্পে Google অথবা ইমেইল দিয়ে সাইন ইন করুন — আপনার ট্রিপ প্ল্যান ও "
            "সেভ করা জায়গা সব ফোন ও কম্পিউটারে একই থাকবে।")
    (ROOT / "profile.html").write_text(
        shell("আমার প্রোফাইল — সাইন ইন করুন", desc, main_html,
              prefix="", current="profile", canonical=SITE + "/profile", og_type="website",
              jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                       "name": "আমার প্রোফাইল — সাইন ইন করুন",
                       "description": desc, "url": SITE + "/profile",
                       "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"),
                                     ("আমার প্রোফাইল", SITE + "/profile")])]),
        encoding="utf-8")


# ---------- এই মাসে কোথায় ঘুরবেন (হোমপেজ) ----------
# মাস অনুযায়ী ঋতুভিত্তিক সাজেশন — আমাদের নিজের পোস্ট থেকে বাছাই।
# বন্ধ জায়গা (সাজেক) সাজেশনে নেই; সুন্দরবন জুন–আগস্ট বন্ধ বলে ওই মাসে নেই;
# টাঙ্গুয়ার হাওরে হাউসবোট নিষেধাজ্ঞা থাকায় সতর্কতাসহ শুধু বর্ষায় রাখা।
MONTHLY_PICKS = {
    1: [("coxs-bazar-sea-beach", "কক্সবাজার সমুদ্র সৈকত", "শীতের শুকনো আবহাওয়ায় সমুদ্রস্নান ও সূর্যাস্তের সেরা সময়।"),
        ("saint-martin-island", "সেন্ট মার্টিন দ্বীপ", "জাহাজ চলার মৌসুম — যাওয়ার আগে অনুমোদিত জাহাজ ও পাসের নিয়ম যাচাই করুন।"),
        ("sundarbans-karamjal", "সুন্দরবন করমজল", "শীতে বনের ভেতর হাঁটা আরামদায়ক, অতিথি পাখিও দেখা মেলে।"),
        ("kuakata-sea-beach", "কুয়াকাটা সমুদ্র সৈকত", "একই সৈকত থেকে সূর্যোদয় ও সূর্যাস্ত — শীতে আকাশ পরিষ্কার থাকে।"),
        ("tetulia-panchagarh", "তেঁতুলিয়া, পঞ্চগড়", "পরিষ্কার শীতের সকালে দূরে কাঞ্চনজঙ্ঘা দেখা যাওয়ার সম্ভাবনা থাকে।"),
        ("godkhali-flower-garden", "গদখালী ফুলের বাগান, যশোর", "শীতের ফুলে ভরা মাঠ — ফুলের মৌসুমের সেরা সময়।")],
    2: [("sreemangal-tea-garden", "শ্রীমঙ্গলের চা বাগান", "বসন্তের শুরুতে সবুজ চা বাগান আর হালকা কুয়াশার সকাল।"),
        ("lawachara-sreemangal", "লাউয়াছড়া জাতীয় উদ্যান", "শুকনো মৌসুমে বনের পথে হাঁটা সহজ, বন্যপ্রাণী দেখার সুযোগ বেশি।"),
        ("kaptai-lake-rangamati", "কাপ্তাই লেক, রাঙ্গামাটি", "শান্ত লেকের পানিতে নৌকা ভ্রমণের জন্য আরামদায়ক আবহাওয়া।"),
        ("sonargaon-panam-nagar", "সোনারগাঁও ও পানাম নগর", "রোদ কম থাকায় পুরোনো নগরী হেঁটে ঘোরা আরামদায়ক।"),
        ("shat-gombuj-mosque", "ষাট গম্বুজ মসজিদ, বাগেরহাট", "শীতের শেষে ঐতিহাসিক স্থাপনা ঘোরার ভালো সময়।"),
        ("nilgiri-bandarban", "নীলগিরি, বান্দরবান", "পাহাড়ে মেঘ আর ঠান্ডা হাওয়া — যাওয়ার আগে প্রশাসনের সর্বশেষ নির্দেশনা যাচাই করুন।")],
    3: [("birishiri-china-clay-hills", "বিরিশিরি চীনামাটির পাহাড়", "বসন্তে নীল হ্রদ আর সাদা পাহাড়ের রঙ সবচেয়ে ফুটে ওঠে।"),
        ("alutila-cave-khagrachhari", "আলুটিলা গুহা, খাগড়াছড়ি", "বর্ষার আগে গুহা পার হওয়া তুলনামূলক নিরাপদ ও সহজ।"),
        ("patenga-sea-beach", "পতেঙ্গা সমুদ্র সৈকত, চট্টগ্রাম", "গরম বাড়ার আগে বিকেলের সমুদ্র হাওয়া উপভোগের সময়।"),
        ("paharpur-somapura-naogaon", "পাহাড়পুর সোমপুর মহাবিহার", "খোলা প্রাঙ্গণে হাঁটার জন্য বসন্তের আবহাওয়া সুবিধাজনক।"),
        ("kantajew-temple-dinajpur", "কান্তজিউ মন্দির, দিনাজপুর", "উত্তরের ঐতিহ্য ঘোরার জন্য আরামদায়ক মৌসুম।"),
        ("ahsan-manzil", "আহসান মঞ্জিল, ঢাকা", "বুড়িগঙ্গার পাড়ে বসন্তের বিকেল কাটানোর ভালো জায়গা।")],
    4: [("hatirjheel", "হাতিরঝিল, ঢাকা", "বৈশাখের বিকেলে লেকের ধারে হাঁটা আর নৌকা ভ্রমণ।"),
        ("national-museum-dhaka", "জাতীয় জাদুঘর, শাহবাগ", "প্রচণ্ড গরমে শীতাতপ নিয়ন্ত্রিত জাদুঘরে ইতিহাসের সফর।"),
        ("mawa-padma-bridge", "মাওয়া ও পদ্মা সেতু", "পদ্মার ইলিশ আর নদীর হাওয়া — গরমে একটু স্বস্তি।"),
        ("durgasagar-dighi", "দুর্গাসাগর দীঘি, বরিশাল", "বিশাল দীঘির পাড়ে ছায়াঘেরা বিশ্রামের জায়গা।"),
        ("guthia-mosque", "গুঠিয়া মসজিদ, বরিশাল", "দক্ষিণের সফরে একদিনের জন্য সুন্দর গন্তব্য।"),
        ("satchari-habiganj", "সাতছড়ি জাতীয় উদ্যান", "বর্ষার আগে বনের সবুজ আর পাখির ডাক উপভোগ করুন।")],
    5: [("rajshahi-padma-par", "রাজশাহী পদ্মা পাড়", "আমের মৌসুম শুরু — বাগানের আম আর পদ্মার সূর্যাস্ত একসাথে।"),
        ("choto-sona-mosque-chapai", "ছোট সোনা মসজিদ, চাঁপাইনবাবগঞ্জ", "আমের রাজধানীতে ঐতিহাসিক মসজিদ দর্শন।"),
        ("ramsagar-dinajpur", "রামসাগর, দিনাজপুর", "লিচুর মৌসুমে দিনাজপুর সফরের সঙ্গে রামসাগর।"),
        ("madhabkunda-moulvibazar", "মাধবকুণ্ড জলপ্রপাত", "প্রথম বৃষ্টিতে জলপ্রপাতে পানি বাড়তে শুরু করে।"),
        ("jaflong-sylhet", "জাফলং, সিলেট", "বর্ষার আগে পিয়াইন নদীর স্বচ্ছ পানি আর পাহাড়ের দৃশ্য।"),
        ("lalbagh-fort", "লালবাগ কেল্লা, ঢাকা", "সকালের দিকে গেলে গরম এড়িয়ে মোগল দুর্গ ঘোরা যায়।")],
    6: [("rajshahi-padma-par", "রাজশাহী পদ্মা পাড়", "ভরা আমের মৌসুম — রাজশাহীর আম খাওয়ার সেরা সময়।"),
        ("puthia-temple-rajshahi", "পুঠিয়া মন্দির কমপ্লেক্স", "আম সফরের সঙ্গে প্রাচীন মন্দির নগরী দেখে আসুন।"),
        ("hamham-waterfall", "হামহাম জলপ্রপাত, মৌলভীবাজার", "বর্ষা শুরু হতেই জলপ্রপাত প্রাণ ফিরে পায়।"),
        ("ratargul-sylhet", "রাতারগুল সোয়াম্প ফরেস্ট", "পানি বাড়লে নৌকায় জলাবন ঘোরার মৌসুম শুরু।"),
        ("nikli-haor", "নিকলী হাওর, কিশোরগঞ্জ", "হাওরে পানি আসতে শুরু করলে নৌকা ভ্রমণ জমে ওঠে।"),
        ("madhabkunda-moulvibazar", "মাধবকুণ্ড জলপ্রপাত", "বর্ষার পানিতে ঝরনার আসল রূপ দেখা যায়।")],
    7: [("bisnakandi-sylhet", "বিছনাকান্দি, সিলেট", "ভরা বর্ষায় পাহাড়ি ঝরনা আর পাথরের নদীর সেরা রূপ।"),
        ("bholaganj-sada-pathor", "ভোলাগঞ্জ সাদা পাথর", "বর্ষায় ধলাই নদীর পানি আর সাদা পাথরের মেলা।"),
        ("ratargul-sylhet", "রাতারগুল সোয়াম্প ফরেস্ট", "জলাবনে নৌকা ভ্রমণের ভরা মৌসুম।"),
        ("nikli-haor", "নিকলী হাওর, কিশোরগঞ্জ", "দিগন্তজোড়া পানিতে নৌকা ভ্রমণের সেরা সময়।"),
        ("bhimruli-floating-guava-market", "ভিমরুলি ভাসমান পেয়ারা বাজার", "পেয়ারার মৌসুমে নৌকায় ভাসমান বাজার — জুলাই-আগস্টই সেরা।"),
        ("niladri-lake-sunamganj", "নীলাদ্রি লেক, সুনামগঞ্জ", "বর্ষায় লেকের নীল পানি আর সবুজ টিলা।")],
    8: [("bhimruli-floating-guava-market", "ভিমরুলি ভাসমান পেয়ারা বাজার", "পেয়ারা বাজারের ভরা মৌসুম — সকাল সকাল পৌঁছান।"),
        ("kuriana-guava-garden", "কুড়িয়ানা পেয়ারা বাগান, পিরোজপুর", "খালের দুই পাড়ে পেয়ারা বাগান নৌকায় ঘুরে দেখুন।"),
        ("chalan-bil-natore", "চলন বিল, নাটোর", "বর্ষায় চলন বিল বিশাল জলরাশিতে রূপ নেয়।"),
        ("chandpur-ilish-machghat", "চাঁদপুর ইলিশের মাছঘাট", "ইলিশের ভরা মৌসুমে মাছঘাটের ব্যস্ততা দেখুন।"),
        ("lalakhal-sylhet", "লালাখাল, সিলেট", "বর্ষায় সারি নদীর সবুজ পানি আর পাহাড়ের দৃশ্য।"),
        ("tanguar-haor-sunamganj", "টাঙ্গুয়ার হাওর, সুনামগঞ্জ", "হাউসবোটে নিষেধাজ্ঞা চলছে বলে জানা গেছে — যাওয়ার আগে সর্বশেষ নিয়ম অবশ্যই যাচাই করুন।")],
    9: [("chandpur-ilish-machghat", "চাঁদপুর ইলিশের মাছঘাট", "শরতে ইলিশের মৌসুম — তাজা ইলিশ কেনা ও খাওয়ার সময়।"),
        ("mawa-padma-bridge", "মাওয়া ও পদ্মা সেতু", "শরতের আকাশের নিচে পদ্মা আর ইলিশ ভাজা।"),
        ("meghna-char-mini-coxs-bazar", "মেঘনা চর (মিনি কক্সবাজার)", "বর্ষা শেষে চরের বালু আর নদীর দৃশ্য — নিরাপত্তা নির্দেশনা মেনে যান।"),
        ("hatirjheel", "হাতিরঝিল, ঢাকা", "শরতের সন্ধ্যায় লেকের ধারে কাশফুল আর আলো।"),
        ("birishiri-china-clay-hills", "বিরিশিরি চীনামাটির পাহাড়", "বর্ষা শেষে সোমেশ্বরী নদী আর নীল হ্রদ পরিষ্কার হয়ে ওঠে।"),
        ("jaflong-sylhet", "জাফলং, সিলেট", "বর্ষার পর পাহাড় সবুজ, নদীর পানি স্বচ্ছ।")],
    10: [("kuakata-sea-beach", "কুয়াকাটা সমুদ্র সৈকত", "শরতের পরিষ্কার আকাশে সূর্যোদয়-সূর্যাস্ত দুটোই।"),
         ("coxs-bazar-sea-beach", "কক্সবাজার সমুদ্র সৈকত", "ভিড় বাড়ার আগেই শরতের সমুদ্র উপভোগ করুন।"),
         ("kaptai-lake-rangamati", "কাপ্তাই লেক, রাঙ্গামাটি", "শরতে লেকের পানি শান্ত, পাহাড় সবুজ।"),
         ("sreemangal-tea-garden", "শ্রীমঙ্গলের চা বাগান", "শরতের হালকা কুয়াশায় চা বাগানের সকাল।"),
         ("shalban-vihara-moynamoti", "ময়নামতি শালবন বিহার, কুমিল্লা", "আরামদায়ক আবহাওয়ায় প্রাচীন বিহার দর্শন।"),
         ("nilgiri-bandarban", "নীলগিরি, বান্দরবান", "মেঘের মৌসুম — যাওয়ার আগে প্রশাসনের সর্বশেষ নির্দেশনা যাচাই করুন।")],
    11: [("saint-martin-island", "সেন্ট মার্টিন দ্বীপ", "জাহাজের মৌসুম শুরুর দিক — অনুমোদিত জাহাজ ও পাসের নিয়ম যাচাই করে যান।"),
         ("sundarbans-karamjal", "সুন্দরবন করমজল", "বর্ষার বন্ধ শেষে বন আবার খোলা — শীতের আগে ভালো সময়।"),
         ("nijhum-dwip", "নিঝুম দ্বীপ, নোয়াখালী", "শীতে হরিণ আর অতিথি পাখি দেখার মৌসুম শুরু।"),
         ("monpura-island", "মনপুরা দ্বীপ, ভোলা", "হেমন্তে দ্বীপের শান্ত প্রকৃতি আর মেঘনার দৃশ্য।"),
         ("char-kukri-mukri", "চর কুকরি-মুকরি, ভোলা", "শীতের আগে উপকূলের বন আর পাখি দেখার সুযোগ।"),
         ("tetulia-panchagarh", "তেঁতুলিয়া, পঞ্চগড়", "আকাশ পরিষ্কার হলে কাঞ্চনজঙ্ঘা দেখার সম্ভাবনা বাড়ে।")],
    12: [("coxs-bazar-sea-beach", "কক্সবাজার সমুদ্র সৈকত", "শীতের ছুটিতে সমুদ্রস্নান আর সূর্যাস্তের সেরা সময়।"),
         ("kuakata-sea-beach", "কুয়াকাটা সমুদ্র সৈকত", "পরিষ্কার শীতের আকাশে এক সৈকতে সূর্যোদয় ও সূর্যাস্ত।"),
         ("sundarbans-karamjal", "সুন্দরবন করমজল", "শীতে বন ভ্রমণ আরামদায়ক, অতিথি পাখির দেখা মেলে।"),
         ("saint-martin-island", "সেন্ট মার্টিন দ্বীপ", "জাহাজ চলার মৌসুম — অনুমোদিত জাহাজ ও পাসের নিয়ম যাচাই করে যান।"),
         ("tetulia-panchagarh", "তেঁতুলিয়া, পঞ্চগড়", "শীতের পরিষ্কার সকালে কাঞ্চনজঙ্ঘা দেখার সম্ভাবনা সবচেয়ে বেশি।"),
         ("godkhali-flower-garden", "গদখালী ফুলের বাগান, যশোর", "শীতের ফুলে রঙিন মাঠ — ছবি তোলার সেরা সময়।")],
}

MONTHLY_JS_LOGIC = r"""
(function(){
  var grid=document.getElementById('monthlyGrid');
  if(!grid||!window.MONTHLY_PICKS)return;
  var IS_EN=document.documentElement.lang==='en'||/(^|\/)en(\/|$)/.test(location.pathname);
  var names=IS_EN?['January','February','March','April','May','June','July','August','September','October','November','December']:['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
  var loc=['জানুয়ারিতে','ফেব্রুয়ারিতে','মার্চে','এপ্রিলে','মে মাসে','জুনে','জুলাইয়ে','আগস্টে','সেপ্টেম্বরে','অক্টোবরে','নভেম্বরে','ডিসেম্বরে'];
  var title=document.getElementById('monthlyTitle');
  var sub=document.getElementById('monthlySub');
  var cur;
  try{cur=parseInt(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dhaka',month:'numeric'}).format(new Date()),10)-1;}
  catch(e){cur=new Date().getMonth();}
  var shown=cur;
  function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function render(m){
    shown=((m%12)+12)%12;
    if(title)title.textContent=IS_EN?'🗓️ Where to go in '+names[shown]+'?':'🗓️ '+loc[shown]+' কোথায় ঘুরবেন?';
    if(sub)sub.textContent=IS_EN?(shown===cur?'Places picked for this month\'s weather and season':'Plan ahead — suggestions for '+names[shown]):(shown===cur?'এই মাসের আবহাওয়া ও মৌসুম অনুযায়ী বাছাই করা জায়গা':'আগে থেকে পরিকল্পনা করুন — '+names[shown]+' মাসের সাজেশন');
    var picks=window.MONTHLY_PICKS[shown+1]||[];
    grid.innerHTML=picks.map(function(p){
      var img=p.img?'<img src="'+esc(p.img)+'" alt="'+esc(IS_EN?(p.alt_en||p.name_en||p.name):(p.alt||p.name))+'" width="480" height="270" loading="lazy" decoding="async" onerror="this.remove()">':'';
      return '<a class="guide-card monthly-card" href="'+esc(p.url)+'">'
        +'<span class="monthly-thumb">'+img+'<span class="monthly-month">'+esc(names[shown])+'</span></span>'
        +'<span class="guide-body"><span class="guide-meta"><span class="chip">📍 '+esc(p.district)+'</span></span>'
        +'<h3>'+esc(IS_EN?(p.name_en||p.name):p.name)+'</h3><p>'+esc(IS_EN?(p.why_en||p.why):p.why)+'</p>'
        +'<span class="guide-link">'+(IS_EN?'Read details →':'বিস্তারিত পড়ুন →')+'</span></span></a>';
    }).join('');
  }
  var prev=document.getElementById('monthlyPrev'),next=document.getElementById('monthlyNext'),now=document.getElementById('monthlyNow');
  if(prev)prev.addEventListener('click',function(){render(shown-1);});
  if(next)next.addEventListener('click',function(){render(shown+1);});
  if(now)now.addEventListener('click',function(){render(cur);});
  render(cur);
})();
"""

def monthly_home(posts):
    """হোমপেজে 'এই মাসে কোথায় ঘুরবেন' সেকশন + js/monthly.js তৈরি।
    কার্ডের ছবি/জেলা পোস্ট থেকে নিজে নিজে আসে; সেকশন index.html-এ
    মার্কারসহ বসে, তাই build_posts আবার চালালেও থাকে।"""
    by_slug = {p["slug"]: p for p in posts}
    data = {}
    missing = []
    for month, picks in MONTHLY_PICKS.items():
        items = []
        for slug, name, why in picks:
            p = by_slug.get(slug)
            if not p:
                missing.append(slug); continue
            img, _ = post_card_image(p)
            from build_english import scrub_en_text as _en
            items.append({"name": name, "why": why, "url": f"posts/{slug}",
                          "district": _clean_district(p.get("district", "")), "img": img,
                          "alt": card_alt(p), "credit": post_cover_credit(p),
                          "name_en": _en(name), "why_en": _en(why),
                          "district_en": _en(_clean_district(p.get("district", ""))),
                          "alt_en": _en(card_alt(p)),
                          "credit_en": _en(post_cover_credit(p))})
        data[month] = items
    if missing:
        print("monthly: missing posts skipped:", ", ".join(sorted(set(missing))))
    (ROOT / "js" / "monthly.js").write_text(
        "// এই মাসে কোথায় ঘুরবেন — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.MONTHLY_PICKS = " + json.dumps(data, ensure_ascii=False) + ";\n"
        + MONTHLY_JS_LOGIC, encoding="utf-8")
    section = """<!-- ===== MONTHLY PICKS ===== -->
  <section class="section section-alt" id="monthly">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">মৌসুম অনুযায়ী সাজেশন</p>
          <h2 id="monthlyTitle">🗓️ এই মাসে কোথায় ঘুরবেন?</h2>
          <p class="monthly-sub" id="monthlySub">এই মাসের আবহাওয়া ও মৌসুম অনুযায়ী বাছাই করা জায়গা</p>
        </div>
        <div class="monthly-nav">
          <button type="button" id="monthlyPrev" aria-label="আগের মাসের সাজেশন">‹ আগের মাস</button>
          <button type="button" id="monthlyNow">এই মাস</button>
          <button type="button" id="monthlyNext" aria-label="পরের মাসের সাজেশন">পরের মাস ›</button>
        </div>
      </div>
      <div class="card-grid" id="monthlyGrid"></div>
      <noscript><p class="monthly-sub">মাস অনুযায়ী সাজেশন দেখতে JavaScript চালু করুন, অথবা <a class="text-link" href="famous">বিখ্যাত দর্শনীয় স্থান</a> দেখুন।</p></noscript>
      <p class="monthly-note">ঋতু ও আবহাওয়া অনুযায়ী সাজেশন — যাওয়ার আগে সর্বশেষ তথ্য ও স্থানীয় নির্দেশনা যাচাই করে নিন।</p>
    </div>
  </section>
"""
    idx = ROOT / "index.html"
    if not idx.exists():
        return
    text = idx.read_text(encoding="utf-8")
    text = re.sub(r"<!-- ===== MONTHLY PICKS ===== -->.*?</section>\n", "", text, count=1, flags=re.S)
    anchor = "<!-- ===== MAP ===== -->"
    if anchor in text:
        text = text.replace(anchor, section + "\n" + anchor, 1)
    script = '<script src="js/monthly.js?v=20261221hardinge" defer></script>'
    text = re.sub(r'<script (?:src|type="text/plain" data-lazy-src)="js/monthly(\.min)?\.js[^"]*"[^>]*></script>', "", text)
    text = re.sub(r'<script src="js/main(\.min)?\.js', script + r'\n<script src="js/main\1.js', text, count=1)
    idx.write_text(text, encoding="utf-8")
    print(f"monthly: {sum(len(v) for v in data.values())} picks, 12 months, section+js updated")

# ---------- পর্যটন ম্যাপ: দর্শনীয় স্থানের পিন (হোমপেজ) ----------
# ২১৬টি দর্শনীয় স্থান পোস্টের পিন জেলার কেন্দ্রের (js/map.js-এর DISTRICTS
# lat/lng) চারপাশে সর্পিলভাবে ছড়িয়ে বসে — অবস্থান আনুমানিক, পেজেও নোট আছে।
# ক্যাটাগরি শিরোনাম+বর্ণনার কীওয়ার্ডে ঠিক হয়; মিল না পেলে ঐতিহ্য ও ইতিহাস।
PLACE_CATEGORIES = [
    ("সৈকত ও দ্বীপ", "🏖️", ["সমুদ্র সৈকত", "সৈকত", "দ্বীপ", "ইনানী", "পতেঙ্গা", "বালুচর",
                              "মেরিন ড্রাইভ", "সমুদ্র", "নিঝুম", "মনপুরা", "সেন্ট মার্টিন", "সেন্টমার্টিন"]),
    ("পাহাড় ও ঝর্ণা", "⛰️", ["পাহাড়", "ঝরনা", "ঝর্ণা", "জলপ্রপাত", "গুহা", "টিলা", "নীলগিরি",
                              "সাজেক", "খুম", "শৃঙ্গ", "বগালেক", "চিম্বুক", "মেঘলা"]),
    ("হাওর ও নদী", "🌊", ["হাওর", "নদী", "নদ", "লেক", "হ্রদ", "বিল", "দীঘি", "দিঘি", "পুকুর",
                           "জলাবন", "ঝিল", "ঘাট", "সোয়াম্প", "ভাসমান", "কাপ্তাই", "রাতারগুল",
                           "বিছনাকান্দি", "ভোলাগঞ্জ", "জাফলং", "লালাখাল", "নীলাদ্রি",
                           "সেতু", "ব্রিজ", "পদ্মা পাড়"]),
    ("বন ও প্রকৃতি", "🌳", ["জাতীয় উদ্যান", "সুন্দরবন", "চা বাগান", "সাফারি", "অভয়ারণ্য",
                            "ম্যানগ্রোভ", "বোটানিক্যাল", "ইকো পার্ক", "ফুলের বাগান", "বাগান",
                            "বন্যপ্রাণী", "পার্ক", " বন", "বন ও", "বনভূমি", "অরণ্য",
                            "লাউয়াছড়া", "সাতছড়ি", "রেমা"]),
    ("ধর্মীয় স্থান", "🕌", ["মসজিদ", "মন্দির", "মাজার", "গির্জা", "প্যাগোডা", "আশ্রম", "দরগা",
                            "মঠ", "বৌদ্ধ বিহার", "বিহার", "শাহজালাল", "খান জাহান"]),
    ("ঐতিহ্য ও ইতিহাস", "🏛️", ["কেল্লা", "প্রাসাদ", "রাজবাড়ি", "জমিদার", "জাদুঘর", "স্মৃতিসৌধ",
                                "মহাবিহার", "দুর্গ", "মঞ্জিল", "নীলকুঠি", "স্থলবন্দর",
                                "বিশ্ববিদ্যালয়", "সংসদ", "লজ", "বাড়ি", "নগর", "গড়", "সমাধি",
                                "মিনার", "বাসর", "মেধ", "তাজমহল", "জিরো পয়েন্ট", "সীমান্ত",
                                "বাজার", "হাট", "স্টেশন", "সেন্টার", "স্মৃতি"]),
]

def _place_category(p):
    best, best_score = "ঐতিহ্য ও ইতিহাস", 0
    for cat, _icon, kws in PLACE_CATEGORIES:
        score = sum((3 if kw in p["title"] else 0)
                    + (2 if kw in p.get("description", "") else 0) for kw in kws)
        if score > best_score:
            best, best_score = cat, score
    return best

def _district_centroids():
    """js/map.js-এর DISTRICTS থেকে জেলার lat/lng (একই ডেটা, দুই জায়গায় নয়)।"""
    text = (ROOT / "js" / "map.js").read_text(encoding="utf-8")
    out = {}
    for slug, lat, lng in re.findall(
            r'\{name:"[^"]+",slug:"([^"]+)",div:"[^"]+",lat:([\d.]+),lng:([\d.]+)\}', text):
        out[slug] = (float(lat), float(lng))
    return out

def place_map_home(posts):
    """আলাদা ম্যাপ পেজ (/map): js/place-pins-data.js + map.html তৈরি।
    হোমপেজে শুধু ছোট প্রিভিউ কার্ড (homepage_layout_home)।
    অ্যাডমিন/CI থেকে নতুন দর্শনীয় পোস্ট হলেই পিন নিজে নিজে যোগ হবে।"""
    import math
    centroids = _district_centroids()
    sights = [p for p in posts if p["category"] == "দর্শনীয় স্থান"
              and DISTRICT_SLUG.get(_clean_district(p.get("district", "")))]
    by_district = collections.defaultdict(list)
    for p in sights:
        by_district[_clean_district(p["district"])].append(p)
    pins, counts = [], collections.Counter()
    for district, group in by_district.items():
        slug = DISTRICT_SLUG[district]
        lat, lng = centroids.get(slug, (23.8, 90.4))
        # map.js-এর একই প্রজেকশন (viewBox 460x652)
        cx, cy = (lng - 87.95) * 0.9157 * 105.76, (26.72 - lat) * 105.76
        for i, p in enumerate(sorted(group, key=lambda q: q["slug"])):
            if i == 0:
                x, y = cx, cy
            else:  # সোনালি কোণে সর্পিল ছড়ানো — একই জেলার পিন গায়ে গায়ে লাগবে না
                ang = i * 2.39996
                r = min(15.0, 4.2 * math.sqrt(i))
                x, y = cx + r * math.cos(ang), cy + r * math.sin(ang) * 1.25
            cat = _place_category(p)
            counts[cat] += 1
            name = re.split(r"\s+[—–-]\s+", p["title"])[0].strip()
            name = re.sub(r",\s*" + re.escape(district) + r"$", "", name).strip()
            img, _ = post_card_image(p)
            pins.append({"slug": p["slug"], "name": name, "title": p["title"],
                         "district": district,
                         "div": DISTRICT_DIVISION.get(district, ""), "cat": cat,
                         "img": img, "credit": post_cover_credit(p),
                         "desc": p.get("description", ""),
                         "pop": p.get("popular", "").lower() == "true",
                         "x": round(x, 1), "y": round(y, 1),
                         "hotel": f"posts/{slug}-hotels"})
    pins.sort(key=lambda q: (not q["pop"], q["name"]))
    (ROOT / "js" / "place-pins-data.js").write_text(
        "// দর্শনীয় স্থানের পিন — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "// অবস্থান আনুমানিক: জেলার কেন্দ্রের চারপাশে ছড়ানো, জায়গার হুবহু অবস্থান নয়।\n"
        "window.PLACE_PINS = " + json.dumps(pins, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    def num(n): return str(n).translate(bn)
    chips = [f'<button type="button" class="place-chip active" data-cat="">সব '
             f'<span>{num(len(pins))}</span></button>']
    for cat, icon, _kws in PLACE_CATEGORIES:
        chips.append(f'<button type="button" class="place-chip" data-cat="{cat}">'
                     f'{icon} {cat} <span>{num(counts[cat])}</span></button>')
    toolbar = f"""<!-- PLACE MAP UI -->
      <div class="map-mode-toggle" role="tablist" aria-label="ম্যাপের ধরন">
        <button type="button" id="mapModeDistrict" class="active" role="tab" aria-selected="true">🗺️ জেলা ম্যাপ</button>
        <button type="button" id="mapModePlaces" role="tab" aria-selected="false">📍 দর্শনীয় স্থান পিন ({num(len(pins))}টি)</button>
      </div>
      <div class="place-map-tools" id="placeMapTools" hidden>
        <div class="place-map-search">
          <input type="search" id="placeSearch" placeholder="🔍 জায়গার নাম খুঁজুন — যেমন সাজেক, কুয়াকাটা, লালবাগ" aria-label="দর্শনীয় স্থান খুঁজুন">
          <button type="button" id="tripPlanBtn" class="trip-plan-btn">🧳 আমার ট্রিপ প্ল্যান (<span id="tripPlanCount">০</span>)</button>
        </div>
        <div class="place-chips" id="placeChips">{''.join(chips)}</div>
        <p class="place-map-count sr-only" id="placeMapCount" aria-live="polite"></p>
        <p class="place-map-note map-note-mini">পিনের অবস্থান আনুমানিক — যাওয়ার আগে গাইডে যাচাই করুন।</p>
      </div>
<!-- /PLACE MAP UI -->
      """
    card = """<!-- PLACE CARD --><div class="place-card map-side-panel" id="placeCard" hidden></div><!-- /PLACE CARD -->"""
    modal = """<!-- TRIP PLAN MODAL -->
      <div class="trip-plan-backdrop" id="tripPlanModal" hidden>
        <div class="trip-plan-modal" role="dialog" aria-modal="true" aria-labelledby="tripPlanTitle">
          <button type="button" class="map-popup-close" id="tripPlanClose" aria-label="বন্ধ করুন">✕</button>
          <h3 id="tripPlanTitle">🧳 আমার ট্রিপ প্ল্যান</h3>
          <div id="tripPlanList"></div>
          <div class="trip-plan-actions">
            <button type="button" id="tripPlanClear" class="btn btn-ghost">সব মুছে ফেলুন</button>
          </div>
          <p class="place-map-note">প্ল্যান আপনার এই ব্রাউজারেই সেভ থাকে — অন্য ফোন/কম্পিউটারে দেখা যাবে না।</p>
        </div>
      </div>
<!-- /TRIP PLAN MODAL -->
  """
    # --- আলাদা /map পেজ (জেলা ম্যাপ + দর্শনীয় স্থান পিন + ট্রিপ প্ল্যান) ---
    title = "মানচিত্রে জেলা খুঁজুন — ৬৪ জেলা ও দর্শনীয় স্থানের পিন"
    desc = (f"বাংলাদেশের ইন্টার‌্যাক্টিভ মানচিত্রে ৬৪ জেলার সীমানা আর {num(len(pins))}টি "
            "দর্শনীয় স্থানের পিন — জেলা বা পিনে ক্লিক করলেই গাইড, হোটেল ও ট্রিপ প্ল্যান।")
    url = SITE + "/map"
    jsonld = [
        {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
         "url": url, "inLanguage": "bn", "publisher": ORG},
        breadcrumb_ld([("হোম", SITE + "/"), ("মানচিত্র", url)]),
    ]
    main_html = f"""<section class="section map-page" id="map">
    <span id="places" tabindex="-1"></span>
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">৬৪ জেলা গাইড</p>
          <h1>মানচিত্রে জেলা খুঁজুন</h1>
          <p class="section-sub">জেলায় ক্লিক করলে ওই জেলার গাইড ও পোস্ট, আর পিন মোডে {num(len(pins))}টি দর্শনীয় স্থান — খুঁজে ট্রিপ প্ল্যানেও যোগ করা যাবে।</p>
        </div>
        <a class="text-link" href="districts/">সব জেলা দেখুন →</a>
      </div>
{toolbar}      <div class="map-wrap">
        <div class="map-box">
          <svg id="bdMap" class="bd-map" viewBox="0 0 460 652" tabindex="0" role="group" aria-label="বাংলাদেশের মানচিত্র — হুইল বা পিঞ্চে জুম, ড্র্যাগে সরান, জেলায় ক্লিক করুন"></svg>
          {card}
          <aside class="map-side-panel" id="mapSidePanel" hidden aria-live="polite"></aside>
          <p class="map-hint">🖱️ হুইলে জুম · ড্র্যাগে সরান · জেলা/পিনে ক্লিক করুন</p>
        </div>
      </div>
      <p class="map-page-links"><a href="food-map">🍽️ খাবারের ম্যাপ দেখুন →</a> · <a href="districts/">৬৪ জেলার গাইড →</a> · <a href="hotels">🏨 হোটেল ও রিসোর্ট</a></p>
    </div>
  </section>
{modal}"""
    page = f"""<!DOCTYPE html>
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
<link rel="stylesheet" href="css/style.min.css?v=20261221hardinge">
</head><body>
{header("", "map")}
<main id="main" tabindex="-1">{main_html}</main>
{footer("")}
<script>if(location.hash==="#places")window.__pendingMapMode=true;</script>
<script src="js/posts-index.js?v=20261221hardinge" defer></script><script src="js/map-zoom.js?v=20261221hardinge" defer></script><script src="js/map.js?v=20261221hardinge" defer></script><script src="js/place-pins-data.js?v=20261221hardinge" defer></script><script src="js/aliases.js?v=20261221hardinge" defer></script><script src="js/trilingual-search.js?v=20261221hardinge" defer></script><script src="js/place-map.js?v=20261221hardinge" defer></script>
</body></html>"""
    (ROOT / "map.html").write_text(page, encoding="utf-8")
    # sitemap-এ /map ও /food-map নিশ্চিত (sitemap আগেই তৈরি হয়ে যায়)
    sm = ROOT / "sitemap.xml"
    if sm.exists():
        s = sm.read_text(encoding="utf-8")
        for u in (SITE + "/map", SITE + "/food-map"):
            if f"<loc>{u}</loc>" not in s:
                s = s.replace("</urlset>", f"  <url><loc>{u}</loc><lastmod>2026-12-30</lastmod></url>\n</urlset>", 1)
        sm.write_text(s, encoding="utf-8")
    print(f"map.html built; place pins: {len(pins)} pins, " +
          ", ".join(f"{c} {counts[c]}" for c, _i, _k in PLACE_CATEGORIES))


def _real_bd_map_defs():
    """আসল geoBoundaries জেলা-সীমানা (js/map.js) হালকা সরল করে একবারই
    <defs>-এ — হোমপেজের দুই ম্যাপ কার্ডই <use> দিয়ে একই আসল ম্যাপ দেখায়।"""
    import math as _math
    _js = (ROOT / "js" / "map.js").read_text(encoding="utf-8")
    _paths = re.findall(r'^    "?[a-z-]+"?:"(M[^"]+)"', _js, re.M)
    def _dp(pts, tol=2.0):
        if len(pts) < 3:
            return pts
        (ax, ay), (bx, by) = pts[0], pts[-1]
        dx, dy = bx - ax, by - ay
        den = _math.hypot(dx, dy) or 1.0
        dists = [abs(dy * x - dx * y + bx * ay - by * ax) / den for x, y in pts]
        i = max(range(len(pts)), key=lambda k: dists[k])
        if dists[i] <= tol:
            return [pts[0], pts[-1]]
        return _dp(pts[:i + 1], tol)[:-1] + _dp(pts[i:], tol)
    out = []
    for d in _paths[:64]:
        pts = [(float(x), float(y)) for x, y in re.findall(r"([0-9.]+),([0-9.]+)", d)]
        q = _dp(pts)
        out.append('<path d="M' + "L".join(f"{x:.0f},{y:.0f}" for x, y in q) + 'Z"/>')
    return ('<svg width="0" height="0" style="position:absolute" aria-hidden="true">'
            '<defs><g id="homeBdDistricts">' + "".join(out) + "</g></defs></svg>")

def homepage_layout_home():
    """হোমপেজের সাজ: হিরো -> জনপ্রিয় -> বিভাগ -> মাসিক -> টুলবক্স
    -> গল্প ও নতুন গাইড -> ম্যাপ প্রিভিউ কার্ড + সরকারি ছুটি (ছোট)।
    বড় ম্যাপ দুটি আলাদা পেজে (/map, /food-map); হোমপেজ ছোট থাকে।
    build_posts আবার চালালেও এই ক্রমই থাকে (মার্কারসহ)।"""
    idx = ROOT / "index.html"
    if not idx.exists():
        return
    text = idx.read_text(encoding="utf-8")
    text = text.replace('<section class="hero">', '<section class="hero home-hero">', 1)
    # আগের টুলবক্স সরিয়ে নতুন করে বসানো হবে
    text = re.sub(r"<!-- ===== TOOLBOX ===== -->.*?<!-- /TOOLBOX -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== QUIZ HOME ===== -->.*?<!-- /QUIZ HOME -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== POSTER HOME ===== -->.*?<!-- /POSTER HOME -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== GRADE HOME ===== -->.*?<!-- /GRADE HOME -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== SMART HOME ===== -->.*?<!-- /SMART HOME -->\s*", "", text, flags=re.S)
    text = re.sub(r'<script src="js/quiz-home(\.min)?\.js[^>]*></script>\n?', "", text)
    toolbox = """<!-- ===== TOOLBOX ===== -->
  <section class="section section-alt toolbox-section" id="toolbox">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">ভ্রমণ টুলবক্স</p>
          <h2>পথের সব সরঞ্জাম, এক জায়গায়</h2>
          <p class="section-sub">ট্রেন-বাসের সময়, হোটেলের নম্বর, বাজেটের হিসাব আর বিখ্যাত খাবার — বেরোনোর আগে যা যা লাগে।</p>
        </div>
        <span class="toolbox-head-links"><a class="text-link" href="where-today">🧭 আজ কোথায় যাব? →</a> <a class="text-link" href="quiz">🧠 ভ্রমণ কুইজ →</a> <a class="text-link" href="photocard">🖼️ ফটোকার্ড বানান →</a> <a class="text-link" href="travel-grade">🏆 আমার ভ্রমণ গ্রেড →</a> <a class="text-link" href="smart-tools">✨ স্মার্ট টুলস →</a> <a class="text-link" href="explore">সব একসাথে দেখুন →</a></span>
      </div>
      <div class="toolbox-grid">
        <a class="toolbox-card toolbox-card--train" href="train"><span class="toolbox-ico" aria-hidden="true">🚆</span><h3>ট্রেনের তথ্য</h3><p>স্টেশন, সময়সূচী ও ভাড়া</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--bus" href="bus"><span class="toolbox-ico" aria-hidden="true">🚌</span><h3>বাস খুঁজুন</h3><p>রুট, ভাড়া ও কাউন্টার নম্বর</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--hotels" href="hotels"><span class="toolbox-ico" aria-hidden="true">🏨</span><h3>হোটেল ও রিসোর্ট</h3><p>৬৪ জেলার ফোন নম্বর ও ভাড়া</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--calculator" href="calculator"><span class="toolbox-ico" aria-hidden="true">🧮</span><h3>বাজেট ক্যালকুলেটর</h3><p>ভ্রমণের খরচের হিসাব</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--food" href="food"><span class="toolbox-ico" aria-hidden="true">🍽️</span><h3>বিখ্যাত খাবার</h3><p>কোন এলাকার কোন খাবার</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--famous" href="famous"><span class="toolbox-ico" aria-hidden="true">⭐</span><h3>বিখ্যাত স্থান</h3><p>সেরা দর্শনীয় জায়গাগুলো</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--world" href="world"><span class="toolbox-ico" aria-hidden="true">🌍</span><h3>বিশ্বভ্রমণ</h3><p>বিশ্ব দেখুন — দেশভিত্তিক গাইড</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
        <a class="toolbox-card toolbox-card--submit" href="submit"><span class="toolbox-ico" aria-hidden="true">📩</span><h3>আমাদেরকে পাঠান</h3><p>আপনার এলাকার তথ্য ও ছবি</p><span class="toolbox-arrow" aria-hidden="true">→</span></a>
      </div>
    </div>
  </section>
<!-- /TOOLBOX -->
"""
    def extract(sec_id):
        nonlocal text
        pat = re.compile(
            r"(?:<!-- ===== [A-Z ]+===== -->\s*)?<section[^>]*\bid=\"" + sec_id +
            r"\"[^>]*>.*?</section>(?:\s*<!-- /[A-Z ]+-->)?\s*", re.S)
        m = pat.search(text)
        if not m:
            return ""
        block = m.group(0)
        text = text[:m.start()] + text[m.end():]
        return block
    # পুরোনো বড় ম্যাপ/প্রিভিউ/ছুটি সেকশন ও ম্যাপ লোডার সরানো (আলাদা পেজে গেছে)
    text = re.sub(r"<!-- ===== MAP PREVIEWS ===== -->.*?<!-- /MAP PREVIEWS -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== HOLIDAYS HOME ===== -->.*?<!-- /HOLIDAYS HOME -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- TRIP PLAN MODAL -->.*?<!-- /TRIP PLAN MODAL -->\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- FOOD MAP LOADER -->.*?<!-- /FOOD MAP LOADER -->\s*", "", text, flags=re.S)
    text = re.sub(r"<script>\n\(function\(\)\{var done=false;function load\(\)\{if\(done\)return;done=true;\[\"js/posts-index\.js.*?\}\)\(\);\n</script>\n", "", text, flags=re.S)
    text = re.sub(r'<script src="js/holidays(\.min)?\.js[^>]*></script>\n?', "", text)
    blocks = {sid: extract(sid) for sid in
              ("popular", "divisions", "monthly", "latest", "map", "food-map")}
    blocks["map"] = blocks["food-map"] = ""  # বড় ম্যাপ হোমপেজে নয়
    pins_file = ROOT / "js" / "place-pins-data.js"
    pin_count = pins_file.read_text(encoding="utf-8").count('"slug":') if pins_file.exists() else 0
    bn_digits = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    real_map_defs = _real_bd_map_defs()

    # প্রশ্নের আসল সংখ্যা quiz-data-র questions তালিকা থেকে (total ফিল্ড
    # বা বানানো fallback নয়) — quiz পেজ/JS-এর সঙ্গে সবসময় মিলবে।
    _qz_total_bn = bn_num(_quiz_bank_total())
    quiz_home = f"""<!-- ===== QUIZ HOME ===== -->
  <section class="section quiz-home-section" id="quiz-home">
    <div class="container">
      <div class="quiz-home-card">
        <div class="quiz-home-pitch">
          <p class="kicker">🧠 ভ্রমণ কুইজ</p>
          <h2>বাংলাদেশ কতটা চেনেন?</h2>
          <p class="section-sub">যতবার খুশি খেলুন — প্রতিবার নতুন নতুন প্রশ্ন আসবে আমাদের সাইটের গাইড থেকেই। কোন জায়গা কোন জেলায়, কোন জেলা কোন বিভাগে — পারবেন তো?</p>
          <div class="quiz-home-chips">
            <span>🎲 {_qz_total_bn}টি প্রশ্নের ব্যাংক</span><span>❓ প্রতি খেলায় ১০টি</span><span>♾️ যতবার খুশি</span>
          </div>
          <div class="quiz-home-sample" aria-label="নমুনা প্রশ্ন">
            <span class="quiz-home-sample-tag">নমুনা প্রশ্ন</span>
            <strong>কক্সবাজার কোন বিভাগে?</strong>
            <div class="quiz-home-sample-opts">
              <span><i>ক</i> ঢাকা</span>
              <span class="is-right"><i>খ</i> চট্টগ্রাম ✓</span>
              <span><i>গ</i> খুলনা</span>
              <span><i>ঘ</i> সিলেট</span>
            </div>
          </div>
          <a class="quiz-home-cta" href="quiz">▶️ কুইজ খেলুন</a>
        </div>
        <div class="quiz-home-score">
          <h3>🌍 গ্লোবাল স্কোর</h3>
          <div id="quizHomeMine"><p class="quiz-home-note">স্কোর লোড হচ্ছে…</p></div>
          <h4>🏆 সেরা খেলোয়াড়</h4>
          <div id="quizHomeBoard"><p class="quiz-home-note">লিডারবোর্ড লোড হচ্ছে…</p></div>
          <a class="text-link" href="quiz">পুরো লিডারবোর্ড দেখুন →</a>
        </div>
      </div>
    </div>
  </section>
<!-- /QUIZ HOME -->
"""

    poster_home = """<!-- ===== POSTER HOME ===== -->
  <section class="section poster-home-section" id="poster-home">
    <div class="container">
      <div class="poster-home-card">
        <div class="poster-home-pitch">
          <p class="kicker">🖼️ ভ্রমণ পোস্টার কার্ড</p>
          <h2>নিজের ছবি, সিনেমার পোস্টারের মতো কার্ড</h2>
          <p class="section-sub">ভ্রমণের ছবি বসিয়ে জায়গার নাম, লোকেশন, তারিখ আর উক্তি সাজান — থিম, ফন্ট আর রঙ নিজের মতো বদলে HD PNG ডাউনলোড করে ফেসবুকে শেয়ার করুন। ছবি আপনার ফোনেই থাকবে।</p>
          <div class="poster-home-chips">
            <span>📸 নিজের ছবি</span><span>🎨 ৬ থিম</span><span>🔤 ৯ ফন্ট স্টাইল</span><span>📐 ৩ মাপ</span><span>⬇️ HD PNG</span>
          </div>
          <ol class="poster-home-steps">
            <li><b>১</b> ছবি বেছে নিন</li>
            <li><b>২</b> লেখা ও স্টাইল সাজান</li>
            <li><b>৩</b> ডাউনলোড ও শেয়ার</li>
          </ol>
          <a class="poster-home-cta" href="photocard">🖼️ পোস্টার কার্ড বানান →</a>
        </div>
        <a class="poster-home-visual" href="photocard" aria-label="ভ্রমণ পোস্টার কার্ড বানান">
          <span class="poster-mock">
            <img class="poster-mock-photo" src="images/home-cover.jpg" alt="কক্সবাজারের নমুনা পোস্টার কার্ড" width="1080" height="1350" loading="lazy">
            <span class="poster-mock-date">২১ ডিসেম্বর ২০২৬</span>
            <img class="poster-mock-logo" src="images/logo-transparent.png" alt="ভ্রমণ আর গল্প লোগো" width="220" height="220" loading="lazy">
            <span class="poster-mock-bottom">
              <strong>কক্সবাজার</strong>
              <i></i>
              <small>সমুদ্রের ধারে একটা দিন, সারাজীবনের স্মৃতি</small>
              <em>📍 কক্সবাজার, বাংলাদেশ</em>
              <b>vromonargolpo.com</b>
            </span>
          </span>
          <span class="poster-home-badge poster-home-badge-a">🎨 ৬ থিম · ৯ ফন্ট</span>
          <span class="poster-home-badge poster-home-badge-b">📤 ফেসবুকে শেয়ার</span>
        </a>
      </div>
    </div>
  </section>
<!-- /POSTER HOME -->
"""
    _tg_data = ROOT / "js" / "travel-grade-data.js"
    _tg_count = (_tg_data.read_text(encoding="utf-8").count('"slug":')
                 if _tg_data.exists() else 282)
    _tg_bn = str(_tg_count).translate(bn_digits)
    grade_home = f"""<!-- ===== GRADE HOME ===== -->
  <section class="section grade-home-section" id="grade-home">
    <div class="container">
      <div class="grade-home-card">
        <div class="grade-home-pitch">
          <p class="kicker">🏆 আমার ভ্রমণ গ্রেড</p>
          <h2>বাংলাদেশের কয়টা জায়গা ঘুরেছেন?</h2>
          <p class="section-sub">৬৪ জেলার সব {_tg_bn}টি পর্যটন স্থানের তালিকায় ঘোরা জায়গায় টিক দিন — প্রতিটা জায়গার আলাদা পয়েন্ট, মোট ১০০ পয়েন্টে আপনার গ্রেড A+ থেকে D। কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন, লগইন থাকলে অ্যাকাউন্টে সেভ থাকবে।</p>
          <div class="grade-home-chips">
            <span>📍 {_tg_bn}টি পর্যটন স্থান</span><span>⭐ মোট ১০০ পয়েন্ট</span><span>🏆 A+ থেকে D গ্রেড</span><span>⬇️ কার্ড ডাউনলোড</span><span>👑 সাপ্তাহিক লিডারবোর্ড</span><span>📸 ছবি কুইজ</span><span>📔 ভ্রমণ ডায়েরি</span>
          </div>
          <ol class="grade-home-steps">
            <li><b>১</b> ঘোরা জায়গায় টিক দিন</li>
            <li><b>২</b> পয়েন্ট ও গ্রেড দেখুন</li>
            <li><b>৩</b> কার্ড শেয়ার করুন</li>
          </ol>
          <a class="grade-home-cta" href="travel-grade">🏆 নিজের গ্রেড জানুন →</a>
        </div>
        <a class="grade-home-visual" href="travel-grade" aria-label="আমার ভ্রমণ গ্রেড জানুন">
          <span class="grade-mock">
            <img class="grade-mock-photo" src="images/home-cover-640.jpg" alt="নমুনা ভ্রমণ গ্রেড কার্ড" width="1200" height="630" loading="lazy">
            <span class="grade-mock-date">নমুনা কার্ড</span>
            <img class="grade-mock-logo" src="images/logo-transparent.png" alt="ভ্রমণ আর গল্প লোগো" width="220" height="220" loading="lazy">
            <span class="grade-mock-center">
              <strong>আমার ভ্রমণ গ্রেড</strong>
              <span class="grade-mock-ring">A-</span>
              <small>৬২.৪ / ১০০ পয়েন্ট</small>
            </span>
            <span class="grade-mock-bottom">
              <span>নিজের গ্রেড জানতে আসুন</span>
              <b>vromonargolpo<i>.com</i></b>
            </span>
          </span>
          <span class="grade-home-badge grade-home-badge-a">⭐ ১০০ পয়েন্ট</span>
          <span class="grade-home-badge grade-home-badge-b">📤 ফেসবুকে শেয়ার</span>
        </a>
      </div>
    </div>
  </section>
<!-- /GRADE HOME -->
"""

    smart_home = """<!-- ===== SMART HOME ===== -->
  <section class="section smart-home-section" id="smart-home">
    <div class="container">
      <div class="smart-split-card smart-intro-card">
        <div class="smart-split-pitch">
          <p class="kicker">✨ স্মার্ট ভ্রমণ টুলস</p>
          <h2>ভ্রমণের সব কাজের জন্য ৫৩টি ফ্রি টুল</h2>
          <p class="section-sub">কোথায় যাবেন, কত খরচ হবে, আবহাওয়া কেমন থাকবে — কিংবা ছবি দিয়ে কার্ড বানানো আর নিজের ভ্রমণ গ্রেড জানা। দরকার অনুযায়ী টুল বেছে নিন, সবই ফ্রি। লগইন করলে আপনার গ্রেড, স্কোর আর কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকবে।</p>
          <div class="smart-split-chips">
            <span>✨ ৫৩টি টুল</span><span>🧩 ৬ ভাগে সাজানো</span><span>🔐 অ্যাকাউন্টে সেভ</span><span>📱 ছবি আপলোড হয় না</span>
          </div>
          <a class="smart-split-cta" href="smart-tools">✨ স্মার্ট টুলস খুলুন →</a>
        </div>
        <a class="smart-intro-visual" href="smart-tools" aria-label="স্মার্ট ভ্রমণ টুলস খুলুন">
          <img src="images/home-cover.jpg" alt="কক্সবাজার সমুদ্র সৈকত — স্মার্ট ভ্রমণ টুলস" width="1200" height="630" loading="lazy">
          <span>✨ ৫৩টি স্মার্ট টুল</span>
        </a>
      </div>
    </div>
  </section>
<!-- /SMART HOME -->
"""
    previews = f"""<!-- ===== MAP PREVIEWS ===== -->
  {real_map_defs}
  <section class="section home-map-section" id="map-previews">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">মানচিত্রে ঘুরুন</p>
          <h2>ম্যাপে জেলা, জায়গা আর খাবার</h2>
          <p class="section-sub">কার্ডে ক্লিক করলেই পুরো ম্যাপের পেজ খুলবে — জুম, খোঁজা আর বিস্তারিতসহ।</p>
        </div>
      </div>
      <div class="map-preview-grid">
        <a class="map-preview-card map-preview-district" href="map">
          <span class="map-preview-visual" aria-hidden="true">
            <svg viewBox="0 0 560 220" preserveAspectRatio="xMidYMid slice" focusable="false">
              <defs><linearGradient id="homeMapSky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef5fe"/><stop offset="1" stop-color="#d8e9fc"/></linearGradient></defs>
              <rect width="560" height="220" fill="url(#homeMapSky)"/>
              <use href="#homeBdDistricts" class="home-real-map home-real-map-light" transform="translate(196,4) scale(.325)"/>
              <path class="map-preview-route" d="M273 104Q306 66 320 67Q338 112 324 186" fill="none" stroke="#0d47a1" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
              <g class="map-preview-pins"><circle cx="273" cy="104" r="10"/><circle cx="320" cy="67" r="10"/><circle cx="324" cy="186" r="10"/><circle cx="273" cy="104" r="4"/><circle cx="320" cy="67" r="4"/><circle cx="324" cy="186" r="4"/></g>
              <g class="map-preview-labels"><text x="248" y="100">ঢাকা</text><text x="320" y="48">সিলেট</text><text x="352" y="190">কক্সবাজার</text></g>
            </svg>
            <span class="map-preview-badge">৬৪ জেলা · {str(pin_count).translate(bn_digits)} পিন</span>
          </span>
          <span class="map-preview-body">
            <span class="map-preview-ico" aria-hidden="true">🗺️</span>
            <strong>মানচিত্রে জেলা খুঁজুন</strong>
            <small>৬৪ জেলার সীমানা ও {str(pin_count).translate(bn_digits)}টি দর্শনীয় স্থানের পিন — ক্লিক করলেই গাইড ও ট্রিপ প্ল্যান</small>
            <span class="map-preview-chips"><i>জুম করুন</i><i>জেলা গাইড</i><i>ট্রিপ প্ল্যান</i></span>
            <span class="map-preview-cta">ম্যাপ খুলুন <b aria-hidden="true">→</b></span>
          </span>
        </a>
        <a class="map-preview-card map-preview-food" href="food-map">
          <span class="map-preview-visual" aria-hidden="true">
            <svg viewBox="0 0 560 220" preserveAspectRatio="xMidYMid slice" focusable="false">
              <rect width="560" height="220" fill="#1c1917"/>
              <circle cx="472" cy="34" r="92" fill="#0d47a1" opacity=".22"/><circle cx="72" cy="202" r="96" fill="#42a5f5" opacity=".16"/>
              <use href="#homeBdDistricts" class="home-real-map home-real-map-dark" transform="translate(196,4) scale(.325)"/>
              <path class="map-preview-route" d="M273 104Q306 66 320 67Q338 112 324 186" fill="none" stroke="#42a5f5" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
              <g class="map-preview-food-plates"><circle cx="273" cy="104" r="17"/><circle cx="273" cy="104" r="10"/><circle cx="320" cy="67" r="15"/><circle cx="320" cy="67" r="8"/><circle cx="324" cy="186" r="15"/><circle cx="324" cy="186" r="8"/></g>
              <g class="map-preview-food-labels"><text x="240" y="100">ঢাকা</text><text x="320" y="42">সিলেট</text><text x="358" y="190">কক্সবাজার</text></g>
            </svg>
            <span class="map-preview-badge">৬৪ জেলা · ২৭ জিআই পণ্য</span>
          </span>
          <span class="map-preview-body">
            <span class="map-preview-ico" aria-hidden="true">🍽️</span>
            <strong>খাবারের ম্যাপ</strong>
            <small>৬৪ জেলার বিখ্যাত খাবার মানচিত্রে — ২৭টি জিআই পণ্যসহ, কোথায় পাবেন তাও</small>
            <span class="map-preview-chips"><i>কোথায় পাবেন</i><i>জিআই পণ্য</i><i>জেলা ধরে খুঁজুন</i></span>
            <span class="map-preview-cta">খাবারের ম্যাপ খুলুন <b aria-hidden="true">→</b></span>
          </span>
        </a>
      </div>
    </div>
  </section>
<!-- /MAP PREVIEWS -->
<!-- ===== HOLIDAYS HOME ===== -->
  <section class="section section-alt home-holiday-section" id="holidays-home">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">ছুটির তালিকা ২০২৬–২০২৭</p>
          <h2>🏖️ সামনের সরকারি ছুটি</h2>
          <p class="section-sub">পরের ছুটিগুলো আর ৩ দিন বা তার বেশি টানা ছুটির সুযোগ — ভ্রমণের প্ল্যান সাজাতে।</p>
        </div>
        <a class="text-link" href="public-holidays">সব ছুটি দেখুন →</a>
        <a class="text-link" href="public-holidays#holidayDownloadSection">🖨️ ২০২৭ ক্যালেন্ডার ডাউনলোড →</a>
      </div>
      <div class="holiday-grid" id="homeHolidays"><p class="holiday-empty">ছুটির হিসাব লোড হচ্ছে…</p></div>
    </div>
  </section>
<!-- /HOLIDAYS HOME -->
"""
    if not blocks["popular"] or not blocks["divisions"]:
        print("homepage layout: sections not found, skipped")
        return
    blocks["popular"] = (blocks["popular"]
        .replace('<p class="kicker">পাঠকদের পছন্দ</p>', '<p class="kicker">জনপ্রিয়</p>')
        .replace("<h2>জনপ্রিয় ভ্রমণ গাইড</h2>",
                 "<h2>বর্তমানে জনপ্রিয়</h2>\n          "
                 '<p class="section-sub">এখন যে গন্তব্যগুলো সবার নজরে — সম্পাদকদের বাছাই করা গাইড।</p>'))
    blocks["latest"] = (blocks["latest"]
        .replace('<p class="kicker">নতুন প্রকাশিত</p>', '<p class="kicker">ভ্রমণকাহিনি</p>')
        .replace("<h2>সর্বশেষ গাইড</h2>",
                 "<h2>গল্প ও নতুন গাইড</h2>\n          "
                 '<p class="section-sub">সর্বশেষ প্রকাশিত গাইড আর ভ্রমণের গল্প।</p>'))
    ordered = (blocks["popular"] + blocks["divisions"] + blocks["monthly"] +
               toolbox + poster_home + grade_home + smart_home + quiz_home + blocks["latest"] + previews)
    if "</main>" in text:
        text = text.replace("</main>", ordered + "</main>", 1)
        # ফাঁকা লাইনের ভিড় কমানো
        text = re.sub(r"\n{4,}", "\n\n", text)
        text = re.sub(r'<script (?:src|type="text/plain" data-lazy-src)="(?:\.\./)?js/quiz-home(\.min)?\.js[^"]*"[^>]*></script>\n?', "", text)
        text = text.replace("</body>", '<script src="js/quiz-home.js?v=20261221quizplay" defer></script>\n</body>', 1)
        if "js/holidays." in text:
            text = re.sub(r'js/holidays(\.min)?\.js\?v=[^"\']+', r'js/holidays\1.js?v=20261221hardinge', text, count=1)
        else:
            text = text.replace("</body>", '<script src="js/holidays.js?v=20261221hardinge" defer></script>\n</body>', 1)
        idx.write_text(text, encoding="utf-8")
        print("homepage layout: hero>popular>divisions>monthly>toolbox>poster>grade>quiz>stories>map-previews>holidays")


# ---------- English version of posts (admin panel English fields) ----------
# content/posts-en/<slug>.md থাকলে en/posts/<slug> পেজ তৈরি হয়।
# বাংলা পোস্ট না থাকলে/ড্রাফট হলে ইংরেজি পেজ তৈরি হয় না।
EN_CONTENT = ROOT / "content" / "posts-en"
EN_OUT = ROOT / "en" / "posts"

def load_english_posts(posts):
    by_slug = {p["slug"]: p for p in posts}
    en = {}
    if EN_CONTENT.exists():
        for path in sorted(EN_CONTENT.glob("*.md")):
            if path.stem not in by_slug:
                continue
            meta = parse_post(path)
            if meta.get("title") and meta.get("body"):
                en[path.stem] = meta
    return en

def _en_desc(meta):
    if meta.get("description"):
        return meta["description"][:200]
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", meta.get("body", ""))
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[#>*`_|-]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return (text[:157].rstrip() + "…") if len(text) > 160 else text

def _en_fix_paths(article):
    # বাংলা পোস্টের গভীরতা (posts/) ধরে লেখা আপেক্ষিক পথ en/posts/ থেকে ঠিক করা
    article = article.replace('src="images/', 'src="../../images/')
    article = article.replace('href="images/', 'href="../../images/')
    article = article.replace('src="../images/', 'src="../../images/')
    article = article.replace('href="../posts/', 'href="../../posts/')
    article = article.replace('href="posts/', 'href="../../posts/')
    return article

def english_post_page(p, meta):
    slug = p["slug"]
    bn_url = f"{SITE}/posts/{slug}"
    en_url = f"{SITE}/en/posts/{slug}"
    desc = _en_desc(meta)
    article, _toc, _cover = md_to_html(meta["body"].splitlines())
    article = _en_fix_paths(article)
    cover_html = ""
    if p.get("cover"):
        src = card_img_url(p["cover"], 1200) if p["cover"].startswith("http") else "../../" + p["cover"].lstrip("./")
        credit = html.escape(p.get("cover_credit", ""))
        cover_html = (f'<figure class="en-cover"><img src="{html.escape(src)}" width="1200" height="675" '
                      f'alt="{html.escape(meta["title"])}" fetchpriority="high" decoding="async" '
                      f'onerror="this.onerror=null;this.closest(\'figure\').remove()">'
                      + (f"<figcaption>{credit}</figcaption>" if credit else "") + "</figure>")
    date = (meta.get("date") or p.get("date") or "")[:10]
    ld = {"@context": "https://schema.org", "@type": "BlogPosting",
          "headline": meta["title"], "description": desc, "url": en_url,
          "inLanguage": "en", "mainEntityOfPage": en_url,
          "author": {"@type": "Person", "name": "Md Ahosan Habib Emon"},
          "publisher": {"@type": "Organization", "name": "Vromon Ar Golpo", "url": SITE + "/"},
          "isBasedOn": bn_url}
    if re.match(r"^\d{4}-\d{2}-\d{2}$", date or ""):
        ld["datePublished"] = date
    img = post_card_image(p)[0]
    og_img = f'<meta property="og:image" content="{html.escape(card_img_url(img, 1200))}">' if img and img.startswith("http") else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{html.escape(meta['title'])} | Vromon Ar Golpo</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="theme-color" content="#0d47a1">
<link rel="canonical" href="{en_url}">
<link rel="alternate" hreflang="en" href="{en_url}">
<link rel="alternate" hreflang="bn" href="{bn_url}">
<link rel="alternate" hreflang="x-default" href="{bn_url}">
<meta name="robots" content="index,follow">
<meta property="og:title" content="{html.escape(meta['title'])}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="{en_url}">
<meta property="og:site_name" content="Vromon Ar Golpo">
<meta property="og:locale" content="en_GB">
{og_img}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../en.css">
<link rel="icon" type="image/png" href="../../images/avatar.png">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap">
<span>Vromon Ar Golpo — travel, write the story, keep the memory</span>
<a class="bn-link" href="../../posts/{slug}" hreflang="bn" lang="bn">বাংলা সংস্করণ →</a>
</div></div>
<header class="site"><div class="wrap">
<a class="brand" href="../" aria-label="Vromon Ar Golpo — English home"><img src="../../images/logo-transparent.png" alt="ভ্রমণ আর গল্প (Vromon Ar Golpo)" width="305" height="75"></a>
<nav class="main" aria-label="Main menu">
<a href="../">Home</a>
<a href="../districts">All 64 Districts</a>
<a href="./">English posts</a>
<a href="../about">About</a>
<a href="../../" hreflang="bn" lang="bn">বাংলা</a>
</nav>
</div></header>
<main id="main"><div class="wrap">
<article class="prose">
<p class="crumb"><a href="../">Home</a> › <a href="./">English posts</a></p>
<h1>{html.escape(meta['title'])}</h1>
<p class="tagline">✍️ Md Ahosan Habib Emon{(' · ' + html.escape(date)) if date else ''} · <a href="../../posts/{slug}" hreflang="bn" lang="bn">বাংলায় পড়ুন</a></p>
{cover_html}
{article}
<div class="note"><b>Please note:</b> costs, routes, fares, seasons and official rules can change over time. Figures here are a rough guide only — always check the latest information before you travel.</div>
{post_share_widget(p, lang="en")}
{post_rating_widget(p, lang="en", prefix="../../")}
<p><b>Join us:</b> <a href="https://www.facebook.com/Vromonargolpo" target="_blank" rel="noopener">Facebook official page — ভ্রমণ আর গল্প</a> · <a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">Facebook group — ভ্রমণ আর গল্প</a> · <a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">YouTube — Habib - The Bangladeshi Traveler</a></p>
</article>
</div></main>
<footer class="site"><div class="wrap">
<div class="cols">
<div><h3>Vromon Ar Golpo</h3>
<p>Travel guides to all 64 districts of Bangladesh — places, transport, hotels, food and trip costs in one place. Written by Md Ahosan Habib Emon, travelling since 2012.</p></div>
<div><h3>English section</h3>
<ul><li><a href="../">Home</a></li><li><a href="../districts">All 64 districts</a></li>
<li><a href="./">English posts</a></li><li><a href="../about">About</a></li>
<li><a href="../../" hreflang="bn" lang="bn">বাংলা হোম পেজ</a></li></ul></div>
<div><h3>Join us</h3>
<ul><li><a href="https://www.facebook.com/Vromonargolpo" target="_blank" rel="noopener">Facebook official page — ভ্রমণ আর গল্প</a></li>
<li><a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">Facebook group — ভ্রমণ আর গল্প</a></li>
<li><a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">YouTube — Habib - The Bangladeshi Traveler</a></li>
<li><a href="https://www.tiktok.com/@bangladeshitravelerhabib" target="_blank" rel="noopener">TikTok — @bangladeshitravelerhabib</a></li></ul></div>
</div>
<p class="fine">© Vromon Ar Golpo. Powered by <a href="https://imaginexcreation.com" target="_blank" rel="noopener">Imaginex Creations</a>.</p>
</div></footer>
<script src="../../js/auth.js?v=20261221postrating" defer></script>
<script src="../../js/post-rating.js?v=20261221postrating" defer></script>
<script src="../../js/post-share.js?v=20261227enproper2" defer></script>
</body>
</html>"""

def build_english_posts(posts, en_posts):
    """en/posts/<slug>.html + তালিকা পেজ; মুছে যাওয়া ইংরেজি পেজ সরিয়ে দেয়।"""
    EN_OUT.mkdir(parents=True, exist_ok=True)
    by_slug = {p["slug"]: p for p in posts}
    for old in EN_OUT.glob("*.html"):
        if old.name != "index.html" and old.stem not in en_posts:
            old.unlink()
    cards = []
    for slug, meta in en_posts.items():
        (EN_OUT / f"{slug}.html").write_text(english_post_page(by_slug[slug], meta), encoding="utf-8")
        cards.append(f'<a class="card" href="{slug}"><h3>{html.escape(meta["title"])}</h3>'
                     f'<p>{html.escape(_en_desc(meta))}</p><span class="tag">Read in English</span></a>')
    listing = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>English posts | Vromon Ar Golpo</title>
<meta name="description" content="Travel posts in English from Vromon Ar Golpo — guides to places in Bangladesh, written by Md Ahosan Habib Emon.">
<meta name="theme-color" content="#0d47a1">
<link rel="canonical" href="{SITE}/en/posts/">
<link rel="alternate" hreflang="en" href="{SITE}/en/posts/">
<link rel="alternate" hreflang="bn" href="{SITE}/posts/">
<link rel="alternate" hreflang="x-default" href="{SITE}/posts/">
<meta name="robots" content="{"index,follow" if cards else "noindex,follow"}">
<meta property="og:title" content="English posts | Vromon Ar Golpo">
<meta property="og:description" content="Travel posts in English from Vromon Ar Golpo — guides to places in Bangladesh.">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}/en/posts/">
<meta property="og:site_name" content="Vromon Ar Golpo">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="{SITE}/images/logo.png">
<meta property="og:image:alt" content="Vromon Ar Golpo">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="English posts | Vromon Ar Golpo">
<meta name="twitter:description" content="Travel posts in English from Vromon Ar Golpo — guides to places in Bangladesh.">
<meta name="twitter:image" content="{SITE}/images/logo.png">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../en.css">
<link rel="icon" type="image/png" href="../../images/avatar.png">
</head><body>
<div class="topbar"><div class="wrap"><span>Vromon Ar Golpo — travel, write the story, keep the memory</span>
<a class="bn-link" href="../../posts/" hreflang="bn" lang="bn">বাংলা সংস্করণ →</a></div></div>
<header class="site"><div class="wrap">
<a class="brand" href="../" aria-label="Vromon Ar Golpo — English home"><img src="../../images/logo-transparent.png" alt="ভ্রমণ আর গল্প (Vromon Ar Golpo)" width="305" height="75"></a>
<nav class="main" aria-label="Main menu"><a href="../">Home</a><a href="../districts">All 64 Districts</a>
<a href="./" aria-current="page">English posts</a><a href="../about">About</a>
<a href="../../" hreflang="bn" lang="bn">বাংলা</a></nav>
</div></header>
<main id="main"><div class="wrap">
<section class="block"><h1>English posts</h1>
<p class="sub">Posts from Vromon Ar Golpo that are available in English. The full site, with guides to all 64 districts, is in Bengali — <a href="../../" hreflang="bn">visit the Bengali home page</a>.</p>
<div class="grid">{''.join(cards) if cards else '<p>English posts are on the way.</p>'}</div>
</section></div></main>
<footer class="site"><div class="wrap"><p class="fine">© Vromon Ar Golpo. Powered by <a href="https://imaginexcreation.com" target="_blank" rel="noopener">Imaginex Creations</a>.</p></div></footer>
</body></html>"""
    (EN_OUT / "index.html").write_text(listing, encoding="utf-8")
    return len(en_posts)

def purge_trash():
    """ট্র্যাশের পোস্ট ৩০ দিন পর অটো মুছে যায় (বিল্ডের সময়)।"""
    import datetime
    trash = ROOT / "content" / "trash"
    if not trash.exists():
        return
    today = datetime.date.today()
    for f in trash.glob("*.md"):
        m = re.search(r"^trashed:\s*(\d{4}-\d{2}-\d{2})", f.read_text(encoding="utf-8", errors="ignore"), re.M)
        if not m:
            continue
        try:
            when = datetime.date.fromisoformat(m.group(1))
        except ValueError:
            continue
        if (today - when).days > 30:
            f.unlink()
            print(f"trash purged (>30d): {f.name}")

# ---------- RSS feed (feed.xml) ----------
# সর্বশেষ পোস্টের ফিড — পাঠক/Google News/feed reader-এর জন্য।
# build_posts.py-তেই তৈরি হয়, তাই admin publish/hourly build-এও হালনাগাদ থাকে।
FEED_URL = SITE + "/feed.xml"
FEED_LINK_TAG = (f'<link rel="alternate" type="application/rss+xml" '
                 f'title="ভ্রমণ আর গল্প — RSS ফিড" href="{FEED_URL}">')

def _rfc822(iso):
    """ISO তারিখ/সময় (Asia/Dhaka) -> RFC 822 (RSS pubDate)।"""
    import datetime as _dt
    from email.utils import format_datetime
    s = (iso or "").strip()
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?", s)
    if not m:
        return ""
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    hh, mm = int(m.group(4) or 8), int(m.group(5) or 0)
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo("Asia/Dhaka")
    except Exception:
        tz = _dt.timezone(_dt.timedelta(hours=6))
    return format_datetime(_dt.datetime(y, mo, d, hh, mm, tzinfo=tz))

def _bn_to_num(s):
    return float(str(s).translate(_BN_DIGITS).replace(",", ""))

def _post_cost_range(body):
    """পোস্টের 'আনুমানিক খরচ:** ... ৳X–Y' লাইন থেকে (min, max); না থাকলে (0, 0)।"""
    m = re.search(r"আনুমানিক খরচ:\*\*[^\n]*?৳\s*([০-৯][০-৯,]*)\s*(?:[–—-]\s*([০-৯][০-৯,]*))?", body)
    if not m:
        return 0, 0
    lo = int(_bn_to_num(m.group(1)))
    hi = int(_bn_to_num(m.group(2))) if m.group(2) else lo
    return (lo, hi) if hi >= lo else (hi, lo)

def _post_duration(body):
    """'কতক্ষণ লাগবে:** ...' লাইন থেকে (লেখা, আনুমানিক ঘণ্টা)।"""
    m = re.search(r"কতক্ষণ লাগবে:\*\*\s*([^\n]+)", body)
    if not m:
        return "", 0
    text = m.group(1).strip().rstrip("।")
    # সংখ্যা শুধু তার এককের সঙ্গে মেলানো হয় — আগে "৪৫ মিনিট–১.৫ ঘণ্টা"র
    # ৪৫-কে ৪৫ ঘণ্টা ধরা হতো, ফলে where-today ranking ভুল হতো।
    t = text.translate(_BN_DIGITS)
    candidates = []
    for unit, factor in (("দিন", 10), ("ঘণ্টা", 1), ("মিনিট", 1 / 60)):
        for lo, hi in re.findall(
                r"(\d+(?:\.\d+)?)(?:\s*[–—-]\s*(\d+(?:\.\d+)?))?\s*" + unit, t):
            candidates.append(max(float(lo), float(hi) if hi else 0) * factor)
    if "অর্ধেক" in text or "আধা" in text:
        candidates.append(5)
    if "সারাদিন" in text or "পুরো দিন" in text or "একদিন" in text or "এক দিন" in text:
        candidates.append(9)
    hours = max(candidates) if candidates else 0
    return text[:60], round(hours, 2)

# বন্ধ/নিষেধাজ্ঞার জায়গা সাজেশনে নয় (সাজেক বন্ধ; বান্দরবানে রুমা/থানচি/
# রোয়াংছড়ি নিষেধাজ্ঞা — পুরো জেলাই বাদ, নির্দেশনা বদলালে এখানে বদলাতে হবে)
_WHERE_EXCLUDE_WORDS = ("সাজেক", "নাফাখুম", "কেওক্রাডং", "আমিয়াখুম", "বগালেক", "কংলাক")

def build_where_today(posts):
    """আজ কোথায় যাব? — বাজেট/সময়/যাত্রা শুরুর জেলা অনুযায়ী সাজেশন পেজ।
    ডেটা (js/where-today-data.js) দর্শনীয় স্থানের পোস্ট থেকেই: পোস্টে দেওয়া
    আনুমানিক খরচ ও কতক্ষণ লাগবে — নতুন পোস্ট এলেই rebuild-এ নিজে যোগ হবে।"""
    places = []
    for p in posts:
        district = re.sub(r"\s*\(.*?\)\s*$", "", p.get("district", "")).strip()
        if p.get("category") != "দর্শনীয় স্থান" or district not in DISTRICT_DIVISION:
            continue
        if district == "বান্দরবান" or any(w in p["title"] for w in _WHERE_EXCLUDE_WORDS):
            continue
        cost_min, cost_max = _post_cost_range(p.get("body", ""))
        duration, hours = _post_duration(p.get("body", ""))
        cover, _ = post_card_image(p)
        places.append({
            "title": p["title"], "url": f"posts/{p['slug']}",
            "district": district, "division": DISTRICT_DIVISION[district],
            "costMin": cost_min, "costMax": cost_max,
            "duration": duration, "hours": hours,
            "cover": cover or "", "popular": p.get("popular", "").lower() == "true",
        })
    # জেলার স্থানাঙ্ক (js/weather.js-এর তালিকা থেকে) — খরচ যাত্রা শুরুর
    # জায়গা অনুযায়ী বদলাতে দূরত্বের হিসাব লাগে (js/where-today.js)
    _coords = {}
    _weather = ROOT / "js" / "weather.js"
    if _weather.exists():
        for _m in re.finditer(r'\["([^"]+)",\s*"[a-z-]+",\s*([0-9.]+),\s*([0-9.]+)\]',
                              _weather.read_text(encoding="utf-8")):
            if _m.group(1) in DISTRICT_DIVISION:
                _coords[_m.group(1)] = [float(_m.group(2)), float(_m.group(3))]
    data = {"divisions": DISTRICT_DIVISION, "places": places, "coords": _coords}
    (ROOT / "js" / "where-today-data.js").write_text(
        "// আজ কোথায় যাব? সাজেশনের ডেটা — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.WHERE_TODAY = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    options = "".join(
        f'<option value="{html.escape(d)}"{" selected" if d == "ঢাকা" else ""}>{html.escape(d)}</option>'
        for d in DISTRICT_SLUG)
    title = "আজ কোথায় যাব? তারিখ, বাজেট ও সময় অনুযায়ী জায়গা খুঁজুন"
    desc = ("কোথা থেকে যাবেন, কোন তারিখে, বাজেট কত আর হাতে কতটা সময় — বসালেই "
            "আশেপাশের সরকারি ছুটিসহ বাংলাদেশের দর্শনীয় জায়গার সাজেশন, "
            "পোস্টের আনুমানিক খরচ ও সময়সহ। ভ্রমণ আর গল্প।")
    bn_places = str(len(places)).translate(str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯"))
    main_html = f"""
<section class="where-hero">
<div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › আজ কোথায় যাব?</p>
<span class="where-pill">🧭 তারিখ · বাজেট · সময় · সরকারি ছুটি</span>
<h1>আজ <span class="where-accent">কোথায়</span> যাব?</h1>
<p class="where-hero-sub">কোথা থেকে রওনা হবেন, কোন তারিখে যাবেন, জনপ্রতি বাজেট কত আর হাতে কতটা সময় — বসালেই আশেপাশের সরকারি ছুটি দেখিয়ে সাইটের গাইড থেকে মিলিয়ে সেরা জায়গাগুলো সাজিয়ে দিচ্ছি।</p>
<div class="where-stats">
<span class="where-stat">📍 <b>{bn_places}টি</b> <span>দর্শনীয় জায়গা</span></span>
<span class="where-stat">🗺️ <b>৬৪</b> <span>জেলা থেকে রওনা</span></span>
<span class="where-stat">💰 <b>আনুমানিক</b> <span>খরচ ও সময়সহ</span></span>
</div>
</div></section>
<section class="section where-section"><div class="container">
<div class="where-form-card">
<ol class="where-steps">
<li><span class="where-step-n">১</span> কোথা থেকে যাবেন</li>
<li><span class="where-step-n">২</span> তারিখ বেছে নিন</li>
<li><span class="where-step-n">৩</span> বাজেট বসান</li>
<li><span class="where-step-n">৪</span> সময় বেছে নিন</li>
</ol>
<form class="plan-form" id="whereForm">
<div class="where-field"><label for="whereFrom"><span class="where-label-ico" aria-hidden="true">📍</span>কোথা থেকে যাবেন?</label>
<select id="whereFrom" required aria-label="কোথা থেকে যাবেন">{options}</select><small class="where-from-hint">জেলা, উপজেলা/থানা ও সব দর্শনীয় স্থানের নাম আছে — বাংলা, English বা Banglish-এ লিখলেই নিচে সাজেশন আসবে, নিজে লিখলেও চলবে।</small></div>
<div class="where-field"><label for="whereDate"><span class="where-label-ico" aria-hidden="true">📅</span>কোন তারিখে যাবেন?</label>
<input type="date" id="whereDate" aria-label="ভ্রমণের তারিখ বেছে নিন">
<div class="where-chips" role="group" aria-label="তারিখ শর্টকাট">
<button type="button" class="where-chip" data-date-chip="today">আজ</button>
<button type="button" class="where-chip" data-date-chip="tomorrow">আগামীকাল</button>
<button type="button" class="where-chip" data-date-chip="friday">পরের শুক্রবার</button>
<button type="button" class="where-chip" data-date-chip="holiday">পরের সরকারি ছুটি</button>
</div><small class="where-from-hint">তারিখ বাছলেই ওই দিন ও আশেপাশে সরকারি ছুটি আছে কিনা নিচে দেখাবে।</small></div>
<div class="where-field"><label for="whereBudget"><span class="where-label-ico" aria-hidden="true">💰</span>জনপ্রতি বাজেট (৳)</label>
<input type="text" inputmode="numeric" id="whereBudget" value="২০০০" required>
<div class="where-chips" role="group" aria-label="বাজেট শর্টকাট">
<button type="button" class="where-chip" data-budget="৫০০">৳৫০০</button>
<button type="button" class="where-chip" data-budget="১০০০">৳১,০০০</button>
<button type="button" class="where-chip is-on" data-budget="২০০০">৳২,০০০</button>
<button type="button" class="where-chip" data-budget="৫০০০">৳৫,০০০</button>
<button type="button" class="where-chip" data-budget="১০০০০">৳১০,০০০</button>
</div></div>
<div class="where-field"><label for="whereTime"><span class="where-label-ico" aria-hidden="true">⏱️</span>হাতে কতটা সময়?</label>
<select id="whereTime" required>
<option value="3">কয়েক ঘণ্টা</option>
<option value="5" selected>অর্ধেক দিন</option>
<option value="9">একদিন</option>
<option value="20">২ দিন বা বেশি</option>
</select>
<div class="where-chips" role="group" aria-label="সময় শর্টকাট">
<button type="button" class="where-chip" data-time="3">কয়েক ঘণ্টা</button>
<button type="button" class="where-chip is-on" data-time="5">অর্ধেক দিন</button>
<button type="button" class="where-chip" data-time="9">একদিন</button>
<button type="button" class="where-chip" data-time="20">২ দিন+</button>
</div></div>
<div class="plan-submit"><button type="submit" class="where-submit-btn">🧭 জায়গা সাজান →</button></div>
<p class="plan-error" id="whereError" role="alert" aria-live="polite" hidden></p>
</form>
<div class="where-holiday" id="whereHoliday" aria-live="polite"></div>
</div>
<div class="plan-result" id="whereResult" aria-live="polite"></div>
<p class="where-note">⚠️ <strong>মনে রাখবেন:</strong> খরচ, রুট ও ভাড়া বদলাতে পারে। এখানকার হিসাব শুধু প্রাথমিক ধারণা — ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন। সাজেক পর্যটকদের জন্য বন্ধ এবং বান্দরবানের কিছু এলাকায় নিষেধাজ্ঞা থাকায় সেগুলো সাজেশনে রাখা হয়নি।</p>
</div></section>
"""
    page = shell(title, desc, main_html, prefix="", current="",
                 canonical=f"{SITE}/where-today", og_type="website",
                 extra_css='<link rel="stylesheet" href="css/planner.min.css?v=20261221date">',
                 jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                          "name": title, "url": f"{SITE}/where-today", "inLanguage": "bn",
                          "publisher": ORG},
                         breadcrumb_ld([("হোম", SITE + "/"),
                                        ("আজ কোথায় যাব?", f"{SITE}/where-today")])],
                 extra_tail=('<script src="js/holidays.js?v=20261221date" defer></script>'
                             '<script src="js/where-today-data.js?v=20261221date" defer></script>'
                             '<script src="js/where-today.js?v=20261221date" defer></script>\n'))
    (ROOT / "where-today.html").write_text(page, encoding="utf-8")
    print(f"where-today: {len(places)} places")
    return len(places)


_QUIZ_CURATED = [
    ("বাংলাদেশের সবচেয়ে লম্বা সমুদ্র সৈকত কোনটি?",
     ["কুয়াকাটা", "কক্সবাজার", "পতেঙ্গা", "সেন্ট মার্টিন"], 1,
     "কক্সবাজার বিশ্বের অন্যতম দীর্ঘ অবিচ্ছিন্ন বালুকাময় সৈকত।", "posts/coxs-bazar-sea-beach"),
    ("দেশের একমাত্র প্রবাল দ্বীপ কোনটি?",
     ["নিঝুম দ্বীপ", "সোনাদিয়া", "সেন্ট মার্টিন", "মহেশখালী"], 2,
     "সেন্ট মার্টিনই বাংলাদেশের একমাত্র প্রবাল দ্বীপ।", ""),
    ("উত্তরা গণভবন কোন জেলায়?",
     ["রাজশাহী", "নাটোর", "পাবনা", "বগুড়া"], 1,
     "উত্তরা গণভবন নাটোরে, দিঘাপতিয়ার রাজবাড়ি।", "posts/uttara-ganabhaban-natore"),
    ("হার্ডিঞ্জ ব্রিজ কোন নদীর ওপর?",
     ["যমুনা", "মেঘনা", "পদ্মা", "ব্রহ্মপুত্র"], 2,
     "পাকশীতে পদ্মা নদীর ওপর হার্ডিঞ্জ ব্রিজ।", "posts/hardinge-bridge-pakshi-pabna"),
    ("একই সৈকতে সূর্যোদয় ও সূর্যাস্ত — কোন জায়গায়?",
     ["কুয়াকাটা", "ইনানী", "হিমছড়ি", "কাপ্তাই"], 0,
     "পটুয়াখালীর কুয়াকাটা থেকে দুটোই দেখা যায়।", ""),
    ("সুন্দরবন কী ধরনের বন?",
     ["শালবন", "ম্যানগ্রোভ বন", "পাহাড়ি বন", "বাঁশবন"], 1,
     "সুন্দরবন বিশ্বের সবচেয়ে বড় ম্যানগ্রোভ বন।", ""),
    ("লালবাগ কেল্লা কোথায়?",
     ["চট্টগ্রাম", "খুলনা", "ঢাকা", "সিলেট"], 2,
     "মোগল আমলের লালবাগ কেল্লা পুরান ঢাকায়।", ""),
    ("রাতারগুল জলাবন কোন জেলায়?",
     ["সুনামগঞ্জ", "সিলেট", "হবিগঞ্জ", "মৌলভীবাজার"], 1,
     "রাতারগুল সিলেটের গোয়াইনঘাটে।", ""),
    ("বাংলাদেশে মোট কয়টি জেলা?",
     ["৬০টি", "৬২টি", "৬৪টি", "৬৬টি"], 2,
     "বাংলাদেশে ৬৪টি জেলা, ৮টি বিভাগ।", "districts/"),
    ("আহসান মঞ্জিল কোন নদীর তীরে?",
     ["শীতলক্ষ্যা", "তুরাগ", "বুড়িগঙ্গা", "ধলেশ্বরী"], 2,
     "আহসান মঞ্জিল বুড়িগঙ্গার তীরে, ঢাকায়।", "posts/ahsan-manzil"),
]

def _quiz_place_name(title):
    """পোস্টের শিরোনাম থেকে জায়গার নাম (জেলার নাম থাকলে বাদ — উত্তর ফাঁস হবে)।"""
    name = re.split(r"\s+—\s+|\s+–\s+", title or "")[0]
    name = name.split(",")[0].strip()
    name = re.split(r"\s*[:：]\s*", name)[0].strip()
    name = re.sub(r"\s*\([^)]*\)\s*$", "", name).strip()
    return name

def _quiz_bank_total():
    """কুইজ প্রশ্নের আসল সংখ্যা — js/quiz-data.js-এর questions তালিকার
    দৈর্ঘ্য (total ফিল্ড stale হলেও ঠিক সংখ্যা)। হোমপেজ/স্মার্ট টুলসের
    লেখা এই সংখ্যাই ব্যবহার করে, hardcoded নয়।"""
    f = ROOT / "js" / "quiz-data.js"
    if not f.exists():
        return 0
    t = f.read_text(encoding="utf-8", errors="ignore")
    try:
        data = json.loads(t[t.index("{"):t.rindex("}") + 1])
        return len(data.get("questions") or []) or int(data.get("total") or 0)
    except Exception:
        m = re.search(r'"total":(\d+)', t)
        return int(m.group(1)) if m else 0


def build_quiz_data(posts):
    """কুইজের প্রশ্ন-ব্যাংক (js/quiz-data.js) — সাইটের নিজের কনটেন্ট থেকে:
    দর্শনীয় স্থান কোন জেলায়, কোনটি কোন জেলার জায়গা, জেলা কোন বিভাগে,
    আর হাতে-বাছাই সাধারণ প্রশ্ন। নতুন পোস্ট এলেই rebuild-এ প্রশ্ন বাড়বে।
    সাজেক/বান্দরবান (বন্ধ/নিষেধাজ্ঞা) প্রশ্নে রাখা হয়নি।"""
    import random as _random
    import zlib as _zlib
    places, seen_names = [], set()
    for post in posts or []:
        district = re.sub(r"\s*\(.*?\)\s*$", "", post.get("district", "")).strip()
        if post.get("category") != "দর্শনীয় স্থান" or district not in DISTRICT_DIVISION:
            continue
        if district == "বান্দরবান" or any(w in post["title"] for w in _WHERE_EXCLUDE_WORDS):
            continue
        name = _quiz_place_name(post["title"])
        if not (3 <= len(name) <= 55) or district in name or name in seen_names:
            continue
        seen_names.add(name)
        cover, _ = post_card_image(post)
        places.append({"name": name, "district": district, "slug": post["slug"],
                       "url": f"posts/{post['slug']}", "img": cover or ""})
    districts = [d for d in DISTRICT_DIVISION if d != "বান্দরবান"]
    divisions = sorted(set(DISTRICT_DIVISION.values()))
    questions = []

    def _opts(rng, correct, pool):
        wrong = rng.sample([x for x in pool if x != correct], 3)
        opts = wrong + [correct]
        rng.shuffle(opts)
        return opts, opts.index(correct)

    for pl in places:
        rng = _random.Random(_zlib.crc32(("d:" + pl["slug"]).encode()))
        opts, ans = _opts(rng, pl["district"], districts)
        questions.append({
            "id": f"place-district:{pl['slug']}",
            "q": f"“{pl['name']}” কোন জেলায় অবস্থিত?",
            "o": opts, "a": ans, "tag": "কোন জেলায়?",
            "why": f"{pl['name']} {pl['district']} জেলায় ({DISTRICT_DIVISION[pl['district']]} বিভাগ)।",
            "url": pl["url"], "img": pl["img"]})
        others = [x["name"] for x in places
                  if x["district"] != pl["district"] and pl["district"] not in x["name"]]
        rng = _random.Random(_zlib.crc32(("p:" + pl["slug"]).encode()))
        opts, ans = _opts(rng, pl["name"], others)
        questions.append({
            "id": f"district-place:{pl['slug']}",
            "q": f"নিচের কোনটি {pl['district']} জেলার দর্শনীয় স্থান?",
            "o": opts, "a": ans, "tag": "জেলার জায়গা চিনুন",
            "why": f"{pl['name']} {pl['district']} জেলার দর্শনীয় স্থান।",
            "url": pl["url"], "img": ""})
    _seen_district_slugs = set()
    for district, division in DISTRICT_DIVISION.items():
        # নেত্রকোনা/নেত্রকোণা একই জেলার দুই বানান (একই slug) — বিভাগের
        # প্রশ্ন একটাই হবে, নাহলে একই প্রশ্ন দুবার গুনে সংখ্যা বাড়ে।
        if DISTRICT_SLUG[district] in _seen_district_slugs:
            continue
        _seen_district_slugs.add(DISTRICT_SLUG[district])
        rng = _random.Random(_zlib.crc32(("v:" + district).encode()))
        opts, ans = _opts(rng, division, divisions)
        questions.append({
            "id": f"district-division:{DISTRICT_SLUG[district]}",
            "q": f"{district} জেলা কোন বিভাগে?",
            "o": opts, "a": ans, "tag": "জেলা ও বিভাগ",
            "why": f"{district} জেলা {division} বিভাগে।",
            "url": f"districts/{DISTRICT_SLUG[district]}", "img": ""})
    for idx, (q, opts, ans, why, url) in enumerate(_QUIZ_CURATED):
        questions.append({"id": f"curated:{idx}", "q": q, "o": opts, "a": ans,
                          "tag": "সাধারণ ভ্রমণ জ্ঞান", "why": why, "url": url, "img": ""})
    # শেষ সুরক্ষা: একই id-র প্রশ্ন দুবার থাকলে একটা রাখা — total সবসময়
    # আসল অনন্য প্রশ্নের সংখ্যা।
    _seen_qids, _unique_questions = set(), []
    for _q in questions:
        if _q["id"] in _seen_qids:
            continue
        _seen_qids.add(_q["id"])
        _unique_questions.append(_q)
    questions = _unique_questions
    data = {"total": len(questions), "perGame": 10, "questions": questions}
    (ROOT / "js" / "quiz-data.js").write_text(
        "// ভ্রমণ কুইজের প্রশ্ন-ব্যাংক — tools/build_posts.py দিয়ে সাইটের পোস্ট থেকে তৈরি, হাতে বদলাবেন না\n"
        "window.VRG_QUIZ = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print(f"quiz bank: {len(questions)} questions ({len(places)} places x2 + "
          f"{len(DISTRICT_DIVISION)} division + {len(_QUIZ_CURATED)} curated)")
    return len(questions)

def build_photocard_quiz(posts=None):
    """আসল পেজ: ফটোকার্ড বানানোর টুল (/photocard) + ভ্রমণ কুইজ (/quiz)।
    কুইজে লগইন বাধ্যতামূলক — স্কোর Firestore-এ সেভ হয় (js/auth.js
    loadQuiz/saveQuizScore), লিডারবোর্ড quizScores কালেকশন থেকে।
    পুরনো preview-*.html থাকলে মুছে ফেলা হয়।"""
    pc_css = """<style>
.pc-wrap{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}
@media(max-width:820px){.pc-wrap{grid-template-columns:1fr}}
.pc-form{background:#fff;border:1px solid #dbe7f5;border-radius:18px;padding:22px;box-shadow:0 10px 30px rgba(13,71,161,.08)}
.pc-form label{display:block;font-weight:600;margin:0 0 14px;color:#123}
.pc-form input[type=text],.pc-form textarea{width:100%;box-sizing:border-box;margin-top:6px;padding:11px 13px;border:1.5px solid #b9d2ee;border-radius:11px;font:inherit;background:#f7fbff}
.pc-form input[type=file]{margin-top:6px;font:inherit}
.pc-stage{background:#0b1526;border-radius:18px;padding:18px;text-align:center}
.pc-stage canvas{width:min(100%,420px);height:auto;border-radius:10px;box-shadow:0 16px 40px rgba(0,0,0,.45)}
.pc-btn{display:inline-block;background:#0d47a1;color:#fff;border:0;border-radius:999px;padding:12px 26px;font:inherit;font-weight:700;cursor:pointer;margin-top:16px}
.pc-btn:hover{background:#1565c0}
.qz-card{background:#fff;border:1px solid #dbe7f5;border-radius:20px;padding:28px;max-width:760px;margin:0 auto;box-shadow:0 12px 34px rgba(13,71,161,.10)}
.qz-meta{display:flex;justify-content:space-between;font-weight:700;color:#0d47a1;margin-bottom:10px}
.qz-bar{height:10px;background:#e3eefb;border-radius:99px;overflow:hidden;margin-bottom:22px}
.qz-bar i{display:block;height:100%;background:linear-gradient(90deg,#0d47a1,#42a5f5);border-radius:99px;transition:width .35s}
.qz-q{font-family:'Noto Serif Bengali',serif;font-size:1.55rem;line-height:1.45;margin:0 0 20px;color:#10233f}
.qz-opt{display:block;width:100%;text-align:left;box-sizing:border-box;background:#f4f9ff;border:2px solid #c6dcf5;border-radius:14px;padding:14px 18px;margin:0 0 12px;font:inherit;font-size:1.08rem;cursor:pointer}
.qz-opt:hover{border-color:#0d47a1;background:#e8f2fe}
.qz-opt.right{background:#0d47a1;border-color:#0d47a1;color:#fff;font-weight:700}
.qz-opt.wrong{background:#fdecec;border-color:#d32f2f;color:#8e1414}
.qz-note{min-height:1.6em;font-weight:600;color:#0d47a1}
.qz-hello{font-weight:700;color:#0d47a1;margin:0 0 14px}
.qz-mine{margin:0 0 22px}
.qz-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
@media(max-width:560px){.qz-stats{grid-template-columns:repeat(2,1fr)}}
.qz-stats div{background:#eef5fe;border:1px solid #c6dcf5;border-radius:14px;padding:12px;text-align:center}
.qz-stats strong{display:block;font-size:1.35rem;color:#0d47a1}
.qz-stats span{font-size:.9rem;color:#335}
.qz-hist-title{font-weight:700;margin:16px 0 6px;color:#10233f}
.qz-hist{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.qz-hist li{background:#f4f9ff;border:1px solid #c6dcf5;border-radius:999px;padding:5px 13px}
.qz-hist span{color:#567;font-size:.88rem}
.qz-board{margin-top:26px}
.qz-board-title{font-family:'Noto Serif Bengali',serif;color:#10233f;margin:0 0 16px}
.qz-rows{list-style:none;margin:0;padding:0}
.qz-rows li{display:flex;gap:12px;align-items:center;padding:11px 14px;border-bottom:1px solid #e3eefb}
.qz-rows li.is-me{background:#e8f2fe;border-radius:12px;border-bottom-color:transparent;font-weight:600}
.qz-rank{min-width:2.2em;text-align:center;font-weight:800;color:#0d47a1}
.qz-name{flex:1;min-width:0;overflow-wrap:anywhere}
.qz-best{font-weight:800;color:#0d47a1;white-space:nowrap}
.qz-games{color:#567;font-size:.9rem;white-space:nowrap}
@media(max-width:560px){.qz-games{display:none}}
.qz-hero{position:relative;overflow:hidden}
.qz-hero::after{content:"🧠🏆🎲";position:absolute;right:2%;bottom:-18px;font-size:5.2rem;opacity:.16;letter-spacing:8px;pointer-events:none}
.qz-chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;position:relative;z-index:1}
.qz-chip{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:999px;padding:7px 16px;font-weight:600}
.qz-chip b{color:#bfe0ff}
.qz-layout{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:24px;align-items:start}
@media(max-width:960px){.qz-layout{grid-template-columns:1fr}}
.qz-layout .qz-card{max-width:none;margin:0}
.qz-side{display:grid;gap:24px}
.qz-side .qz-board{margin-top:0}
.qz-global-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qz-global-grid>div{background:#eef5fe;border:1px solid #c6dcf5;border-radius:14px;padding:12px;text-align:center}
.qz-global-grid strong{display:block;font-size:1.3rem;color:#0d47a1}
.qz-global-grid span{font-size:.9rem;color:#335}
.qz-global-main{grid-column:1/-1;background:linear-gradient(145deg,#0d47a1,#1565c0)!important;border-color:#0d47a1!important;color:#fff}
.qz-global-main span{color:#bfe0ff;font-weight:700}
.qz-global-main strong{font-size:2.1rem;color:#fff;line-height:1.15}
.qz-global-main small{color:#d6e9ff}
.qz-global-empty{margin:0;color:#335;line-height:1.6}
.qz-start{text-align:center;padding:14px 0 6px}
.qz-start-ico{font-size:3.6rem;line-height:1}
.qz-btn-main{background:linear-gradient(145deg,#0d47a1,#1e88e5);font-size:1.12rem;padding:15px 34px;box-shadow:0 12px 28px rgba(13,71,161,.30)}
.qz-btn-main:hover{background:linear-gradient(145deg,#1565c0,#42a5f5)}
.qz-btn-ghost{background:#fff;color:#0d47a1;border:2px solid #0d47a1}
.qz-btn-ghost:hover{background:#e8f2fe}
.qz-tag{display:inline-block;background:#e8f2fe;color:#0d47a1;border:1px solid #c6dcf5;border-radius:999px;padding:3px 13px;font-weight:700;font-size:.92rem;margin-bottom:12px}
.qz-img{margin:0 0 18px;border-radius:16px;overflow:hidden;box-shadow:0 10px 26px rgba(13,71,161,.18)}
.qz-img img{display:block;width:100%;height:250px;object-fit:cover}
@media(max-width:560px){.qz-img img{height:185px}}
.qz-opt{display:flex;align-items:center;gap:14px;transition:transform .15s ease,border-color .15s ease,background .15s ease}
.qz-opt:not(:disabled):hover{transform:translateX(4px)}
.qz-letter{flex:0 0 auto;width:36px;height:36px;border-radius:50%;background:#0d47a1;color:#fff;font-weight:800;display:grid;place-items:center}
.qz-opt.right .qz-letter{background:#fff;color:#0d47a1}
.qz-opt.wrong .qz-letter{background:#d32f2f;color:#fff}
.qz-opt.dim{opacity:.55}
.qz-pop{animation:qzPop .35s ease}
@keyframes qzPop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.qz-pop{animation:none}.qz-opt{transition:none}}
.qz-result-box{text-align:center;padding:10px 0}
.qz-trophy{font-size:4rem;line-height:1;animation:qzPop .5s ease}
.qz-result-btns{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:16px 0}
.qz-board-note{color:#567;font-size:.92rem;margin:14px 0 0}
.qz-bank-note{text-align:center;color:#456;margin-top:22px}
.pc-form input[type=date]{width:100%;box-sizing:border-box;margin-top:6px;padding:11px 13px;border:1.5px solid #b9d2ee;border-radius:11px;font:inherit;background:#f7fbff}
.pc-form input[type=range]{width:100%;margin-top:8px;accent-color:#0d47a1}
.pc-hint{color:#567;font-size:.92rem;margin:-6px 0 14px;line-height:1.55}
.pc-field{margin:0 0 16px}
.pc-label{display:block;font-weight:600;color:#123;margin-bottom:8px}
.pc-chips{display:flex;flex-wrap:wrap;gap:8px}
.pc-chip{background:#f4f9ff;border:2px solid #c6dcf5;color:#0d47a1;border-radius:999px;padding:9px 16px;font:inherit;font-weight:600;cursor:pointer;min-height:44px}
.pc-chip:hover{border-color:#0d47a1}
.pc-chip.on{background:#0d47a1;border-color:#0d47a1;color:#fff}
.pc-stage{position:sticky;top:16px}
@media(max-width:820px){.pc-stage{position:static}}
.pc-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:16px}
.pc-actions .pc-btn{margin-top:0;min-height:50px}
.pc-btn-ghost{background:#fff;color:#0d47a1;border:2px solid #0d47a1}
.pc-btn-ghost:hover{background:#e8f2fe}
.pc-btn-fb{background:#1877f2}
.pc-btn-fb:hover{background:#1466d6}
.pc-status{color:#bfe0ff;font-weight:600;min-height:1.5em;margin:12px 0 0}
.pc-modal{position:fixed;inset:0;background:rgba(4,16,36,.82);z-index:999;display:grid;place-items:center;padding:18px}
.pc-modal[hidden]{display:none}
.pc-modal-box{background:#fff;border-radius:18px;padding:20px;max-width:440px;width:100%;text-align:center;max-height:92vh;overflow:auto}
.pc-modal-box img{width:100%;height:auto;border-radius:12px;margin:12px 0}
.pc-color-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.pc-color-row input[type=color]{width:56px;height:46px;padding:3px;border:1.5px solid #b9d2ee;border-radius:11px;background:#fff;cursor:pointer}
.pc-swatches{display:flex;gap:8px;flex-wrap:wrap}
.pc-swatch{width:38px;height:38px;border-radius:50%;border:2px solid #c6dcf5;cursor:pointer;padding:0}
.pc-swatch.on{border-color:#0d47a1;box-shadow:0 0 0 3px #bbdefb}
.pc-font-chip{font-size:1.05rem}

/* ===== পোস্টার কার্ড পেজ — সুন্দর UI (2026-12-21) ===== */
.pc-hero{position:relative;overflow:hidden;background:radial-gradient(720px 340px at 88% -10%,rgba(66,165,245,.55),transparent 60%),radial-gradient(520px 300px at 4% 115%,rgba(255,143,0,.34),transparent 60%),linear-gradient(145deg,#071426,#0d47a1 72%,#1565c0)!important}
.pc-hero::before{content:"";position:absolute;width:340px;height:340px;border:46px solid rgba(255,255,255,.07);border-radius:50%;right:-110px;top:-150px;pointer-events:none}
.pc-hero::after{content:"🖼️";position:absolute;right:4%;bottom:-34px;font-size:8.5rem;opacity:.13;transform:rotate(-8deg);pointer-events:none}
.pc-hero .container{position:relative;z-index:1}
.pc-hero h1{font-size:clamp(1.9rem,5vw,2.9rem);line-height:1.25;text-shadow:0 4px 22px rgba(0,0,0,.35)}
.pc-hero .district-hero-sub{font-size:1.08rem;max-width:680px;line-height:1.75;color:#dcecfb}
.pc-hero-chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.pc-hero-chip{display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.38);color:#fff;border-radius:999px;padding:8px 17px;font-weight:700;backdrop-filter:blur(6px);box-shadow:0 8px 20px rgba(0,0,0,.18)}
.pc-hero-chip b{color:#ffd180}
.pc-wrap{grid-template-columns:minmax(0,1.06fr) minmax(370px,.94fr);gap:26px}
@media(max-width:920px){.pc-wrap{grid-template-columns:1fr}}
.pc-form{background:transparent;border:0;box-shadow:none;padding:0;display:grid;gap:20px;align-content:start}
.pc-sec{position:relative;overflow:hidden;background:#fff;border:1px solid #d7e6f7;border-radius:24px;padding:26px 24px 22px;box-shadow:0 14px 38px rgba(13,71,161,.10)}
.pc-sec::before{content:"";position:absolute;inset:0 0 auto 0;height:6px;background:linear-gradient(90deg,#0d47a1,#42a5f5,#ffb74d)}
.pc-sec-head{display:flex;align-items:center;gap:14px;margin:0 0 18px}
.pc-step{flex:0 0 auto;width:46px;height:46px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(145deg,#0d47a1,#1e88e5);color:#fff;font-size:1.25rem;font-weight:800;box-shadow:0 10px 22px rgba(13,71,161,.32)}
.pc-sec-head h2{font-family:'Noto Serif Bengali',serif;font-size:1.32rem;line-height:1.35;margin:0;color:#0b2547}
.pc-sec-head p{margin:3px 0 0;color:#5b718c;font-size:.94rem;line-height:1.5}
.pc-form label{color:#17365e;margin-bottom:16px}
.pc-form input[type=text],.pc-form textarea,.pc-form input[type=date]{padding:13px 15px;border:1.5px solid #c9dcf2;border-radius:14px;background:#f8fbff;transition:border-color .15s,box-shadow .15s,background .15s}
.pc-form input[type=text]:focus,.pc-form textarea:focus,.pc-form input[type=date]:focus{outline:none;border-color:#0d47a1;background:#fff;box-shadow:0 0 0 4px rgba(13,71,161,.14)}
.pc-form textarea{resize:vertical;line-height:1.65}
.pc-upload{display:block;border:2.5px dashed #7fb0e8;background:linear-gradient(150deg,#eaf4ff,#fff 75%);border-radius:20px;padding:26px 20px 22px;text-align:center;cursor:pointer;transition:border-color .15s,background .15s,transform .15s;margin-bottom:8px}
.pc-upload:hover{border-color:#0d47a1;background:linear-gradient(150deg,#dcecfb,#fff 75%);transform:translateY(-2px)}
.pc-upload-icon{display:block;font-size:2.7rem;line-height:1.1}
.pc-upload strong{display:block;color:#0d47a1;font-size:1.18rem;margin:8px 0 4px}
.pc-upload small{display:block;color:#5b718c;line-height:1.6;font-size:.94rem}
.pc-upload input[type=file]{display:block;margin:14px auto 0;max-width:100%;font:inherit;color:#335}
.pc-upload input[type=file]::file-selector-button{background:linear-gradient(145deg,#0d47a1,#1e88e5);color:#fff;border:0;border-radius:999px;padding:10px 22px;font:inherit;font-weight:700;cursor:pointer;margin-right:10px;box-shadow:0 8px 18px rgba(13,71,161,.28)}
.pc-two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
@media(max-width:520px){.pc-two{grid-template-columns:1fr}}
.pc-shuffle-row{display:flex;justify-content:flex-end;margin:-6px 0 4px}
.pc-shuffle-row .pc-btn{margin-top:0;padding:10px 22px}
.pc-chip{background:#fff;border:1.5px solid #c6dcf5;border-radius:14px;padding:10px 17px;box-shadow:0 4px 12px rgba(13,71,161,.07);transition:transform .15s,border-color .15s,background .15s,color .15s}
.pc-chip:hover{border-color:#0d47a1;transform:translateY(-2px)}
.pc-chip.on{background:linear-gradient(145deg,#0d47a1,#1e88e5);border-color:#0d47a1;color:#fff;box-shadow:0 10px 22px rgba(13,71,161,.30)}
.pc-chip:focus-visible,.pc-swatch:focus-visible,.pc-btn:focus-visible{outline:3px solid #ffb74d;outline-offset:2px}
.pc-swatch{width:40px;height:40px;border:3px solid #fff;box-shadow:0 0 0 1.5px #c6dcf5,0 5px 12px rgba(11,37,71,.16);transition:transform .15s,box-shadow .15s}
.pc-swatch:hover{transform:scale(1.14)}
.pc-swatch.on{border-color:#fff;box-shadow:0 0 0 3px #0d47a1,0 8px 18px rgba(13,71,161,.35);transform:scale(1.1)}
.pc-color-row input[type=color]{width:62px;height:50px;border:1.5px solid #c9dcf2;border-radius:14px;box-shadow:0 5px 14px rgba(13,71,161,.10)}
.pc-form input[type=range]{-webkit-appearance:none;appearance:none;height:9px;border-radius:99px;background:linear-gradient(90deg,#90caf9,#0d47a1);margin-top:14px;cursor:pointer}
.pc-form input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:27px;height:27px;border-radius:50%;background:#fff;border:3.5px solid #0d47a1;box-shadow:0 6px 16px rgba(13,71,161,.35);cursor:grab}
.pc-form input[type=range]::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:3.5px solid #0d47a1;box-shadow:0 6px 16px rgba(13,71,161,.35);cursor:grab}
.pc-privacy{background:linear-gradient(145deg,#eef6ff,#fff);border:1px solid #c6dcf5;border-left:6px solid #0d47a1;border-radius:16px;padding:15px 18px;color:#335;line-height:1.75;margin:4px 0 0}
.pc-privacy b{color:#0d47a1}
.pc-stage{background:radial-gradient(560px 300px at 50% -8%,rgba(66,165,245,.38),transparent 62%),linear-gradient(165deg,#0a1c36,#050e1d);border:1px solid rgba(144,202,249,.28);border-radius:28px;padding:24px 22px 22px;box-shadow:0 26px 60px rgba(5,20,43,.42)}
.pc-stage-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px;color:#fff}
.pc-live{display:inline-flex;align-items:center;gap:9px;font-weight:800;font-size:1.05rem}
.pc-live i{width:11px;height:11px;border-radius:50%;background:#ffb74d;box-shadow:0 0 0 5px rgba(255,183,77,.22);animation:pcPulse 1.8s ease-in-out infinite}
@keyframes pcPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.28)}}
.pc-hd{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.34);border-radius:999px;padding:6px 15px;font-weight:700;font-size:.9rem;color:#dcecfb}
.pc-stage canvas{width:min(100%,440px);border-radius:17px;border:1px solid rgba(255,255,255,.22);box-shadow:0 24px 55px rgba(0,0,0,.58)}
.pc-drag-hint{display:inline-block;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.22);color:#dcecfb;border-radius:999px;padding:8px 18px;margin:16px 0 0;line-height:1.55;font-size:.94rem}
.pc-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
@media(max-width:460px){.pc-actions{grid-template-columns:1fr}}
.pc-actions .pc-btn{margin-top:0;min-height:56px;border-radius:16px;font-size:1.05rem;padding:14px 16px;transition:transform .15s,box-shadow .15s,background .15s}
.pc-actions .pc-btn:hover{transform:translateY(-2px)}
#pcDownload{background:linear-gradient(145deg,#ff9800,#f4511e);box-shadow:0 14px 30px rgba(244,81,30,.38)}
#pcDownload:hover{background:linear-gradient(145deg,#ffa726,#ff5722)}
#pcShare{background:linear-gradient(145deg,#0d47a1,#1e88e5);box-shadow:0 14px 30px rgba(13,71,161,.42)}
.pc-btn-fb{box-shadow:0 14px 30px rgba(24,119,242,.34)}
.pc-actions .pc-btn-ghost{box-shadow:0 10px 24px rgba(0,0,0,.24)}
.pc-how{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:28px}
@media(max-width:760px){.pc-how{grid-template-columns:1fr}}
.pc-how-card{background:#fff;border:1px solid #d7e6f7;border-radius:22px;padding:24px 22px;text-align:center;box-shadow:0 12px 32px rgba(13,71,161,.09)}
.pc-how-ico{width:62px;height:62px;margin:0 auto 13px;border-radius:20px;display:grid;place-items:center;font-size:1.85rem;background:linear-gradient(150deg,#e3f0fe,#fff);border:1px solid #c6dcf5;box-shadow:inset 0 0 0 4px #fff,0 10px 22px rgba(13,71,161,.13)}
.pc-how-card h3{font-family:'Noto Serif Bengali',serif;color:#0b2547;margin:0 0 7px;font-size:1.18rem}
.pc-how-card p{color:#5b718c;line-height:1.7;margin:0}

/* ===== পোস্টার হিরো — সুন্দর রূপ (2026-12-21) ===== */
.pc-hero{padding:54px 0 58px}
.pc-hero-grid{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(290px,.88fr);gap:44px;align-items:center}
@media(max-width:900px){.pc-hero-grid{grid-template-columns:1fr;gap:34px}.pc-hero{padding:40px 0 46px}}
.pc-hero-kicker{display:inline-flex;align-items:center;gap:8px;background:rgba(255,183,77,.16);border:1px solid rgba(255,183,77,.55);color:#ffd180;border-radius:999px;padding:7px 16px;font-weight:800;margin:14px 0 4px}
.pc-hero h1{margin:.25em 0 .3em}
.pc-hero h1 .pc-hero-accent{background:linear-gradient(90deg,#ffd180,#ffb74d 45%,#90caf9);-webkit-background-clip:text;background-clip:text;color:transparent}
.pc-hero-actions{display:flex;flex-wrap:wrap;gap:13px;margin-top:26px;position:relative;z-index:1}
.pc-hero-cta{display:inline-block;background:linear-gradient(145deg,#ff9800,#f4511e);color:#fff;font-weight:800;font-size:1.1rem;border-radius:999px;padding:15px 32px;text-decoration:none;box-shadow:0 16px 34px rgba(244,81,30,.42);transition:transform .18s}
.pc-hero-cta:hover{transform:translateY(-3px);text-decoration:none;color:#fff}
.pc-hero-note{display:inline-flex;align-items:center;color:#dcecfb;font-weight:600}
.pc-hero-visual{position:relative;justify-self:center;width:min(100%,350px)}
.pc-hero-mock{position:relative;display:block;border-radius:24px;overflow:hidden;aspect-ratio:4/5;transform:rotate(2.5deg);border:1px solid rgba(255,255,255,.35);box-shadow:0 34px 70px rgba(0,0,0,.55)}
.pc-hero-mock::after{content:"";position:absolute;inset:auto 0 0 0;height:58%;background:linear-gradient(180deg,transparent,rgba(0,0,0,.42) 45%,rgba(0,0,0,.86))}
.pc-hero-mock-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pc-hero-mock-date{position:absolute;top:16px;left:18px;z-index:2;color:#fff;font-weight:700;text-shadow:0 2px 12px rgba(0,0,0,.75)}
.pc-hero-mock-logo{position:absolute;top:10px;right:12px;z-index:2;width:74px;height:auto;filter:drop-shadow(0 3px 10px rgba(0,0,0,.55))}
.pc-hero-mock-bottom{position:absolute;left:18px;right:18px;bottom:20px;z-index:2;text-align:center;color:#fff;display:grid;gap:5px;justify-items:center}
.pc-hero-mock-bottom strong{font-family:'Noto Serif Bengali',serif;font-size:2.15rem;line-height:1.2;text-shadow:0 3px 16px rgba(0,0,0,.7)}
.pc-hero-mock-bottom i{width:64px;height:4px;border-radius:99px;background:#ffb74d}
.pc-hero-mock-bottom small{font-size:.98rem;text-shadow:0 2px 10px rgba(0,0,0,.8)}
.pc-hero-mock-bottom em{font-style:normal;font-weight:800;font-size:1.28rem;text-shadow:0 2px 12px rgba(0,0,0,.85)}
.pc-hero-mock-bottom b{font-size:.92rem;letter-spacing:.02em;color:#dcecfb;text-shadow:0 2px 10px rgba(0,0,0,.85)}
.pc-hero-badge{position:absolute;z-index:3;background:rgba(255,255,255,.94);color:#0b2547;font-weight:800;border-radius:999px;padding:9px 17px;box-shadow:0 16px 34px rgba(0,0,0,.35);white-space:nowrap}
.pc-hero-badge-a{left:-34px;top:12%}
.pc-hero-badge-b{right:-26px;bottom:14%}
@media(max-width:560px){.pc-hero-badge-a{left:-4px}.pc-hero-badge-b{right:-4px}.pc-hero-visual{width:min(100%,320px)}}
@media(prefers-reduced-motion:reduce){.pc-hero-cta{transition:none}.pc-hero-cta:hover{transform:none}}
@media(prefers-reduced-motion:reduce){.pc-live i{animation:none}.pc-chip,.pc-swatch,.pc-actions .pc-btn,.pc-upload{transition:none}}
</style>"""
    pc_main = pc_css + """
<link href="https://fonts.googleapis.com/css2?family=Atma:wght@500;600;700&family=Anek+Bangla:wght@500;600;700;800&family=Baloo+Da+2:wght@500;600;700;800&family=Galada&family=Mina:wght@400;700&family=Tiro+Bangla:ital@0;1&display=swap" rel="stylesheet">
<section class="district-hero pc-hero" style="background:linear-gradient(145deg,#1a1a1a,#0d47a1)">
<div class="container pc-hero-grid">
<div>
<p class="breadcrumb"><a href="./">হোম</a> › ভ্রমণ পোস্টার কার্ড</p>
<p class="pc-hero-kicker">🖼️ ফ্রি টুল · ছবি ফোনেই থাকবে</p>
<h1>নিজের ছবি, <span class="pc-hero-accent">সিনেমার পোস্টারের</span> মতো কার্ড</h1>
<p class="district-hero-sub">ভ্রমণের ছবি বসিয়ে জায়গার নাম, মাঝখানে বড় করে লোকেশন, তারিখ আর উক্তি সাজান। থিম, লেআউট, ফন্ট, লেখা ও ছায়ার রঙ — সব নিজের মতো বদলে HD PNG ডাউনলোড করে ফেসবুকে শেয়ার করুন।</p>
<div class="pc-hero-chips"><span class="pc-hero-chip">📸 নিজের ছবি</span><span class="pc-hero-chip">🎨 <b>৬</b> থিম</span><span class="pc-hero-chip">🧩 <b>৩</b> লেআউট</span><span class="pc-hero-chip">🔤 <b>৯</b> ফন্ট স্টাইল</span><span class="pc-hero-chip">📐 <b>৩</b> মাপ</span><span class="pc-hero-chip">⬇️ HD PNG</span><span class="pc-hero-chip">🛂 স্ট্যাম্প · 🗺️ ম্যাপ · 🏅 ব্যাজ</span></div>
<div class="pc-hero-actions"><a class="pc-hero-cta" href="#poster-maker">🖼️ এখনই কার্ড বানান ↓</a><span class="pc-hero-note">🔒 ছবি সার্ভারে যায় না</span></div>
</div>
<div class="pc-hero-visual" aria-hidden="true">
<span class="pc-hero-mock">
<img class="pc-hero-mock-photo" src="images/home-cover.jpg" alt="কক্সবাজারের নমুনা পোস্টার কার্ড" width="1080" height="1350">
<span class="pc-hero-mock-date">২১ ডিসেম্বর ২০২৬</span>
<img class="pc-hero-mock-logo" src="images/logo-transparent.png" alt="ভ্রমণ আর গল্প লোগো" width="220" height="220">
<span class="pc-hero-mock-bottom"><strong>কক্সবাজার</strong><i></i><small>সমুদ্রের ধারে একটা দিন, সারাজীবনের স্মৃতি</small><em>📍 কক্সবাজার, বাংলাদেশ</em><b>vromonargolpo.com</b></span>
</span>
<span class="pc-hero-badge pc-hero-badge-a">🎨 থিম · ফন্ট · রঙ</span>
<span class="pc-hero-badge pc-hero-badge-b">📤 ফেসবুকে শেয়ার</span>
</div>
</div></section>
<section class="section" id="poster-maker"><div class="container">
<div class="pc-wrap">
<div class="pc-form">
<div class="pc-sec">
<div class="pc-sec-head"><span class="pc-step">১</span><div><h2>আপনার ছবি বসান</h2><p>ছবি টেনে সরানো যাবে, দুই আঙুলে বা স্লাইডারে জুমও হবে।</p></div></div>
<label class="pc-upload"><span class="pc-upload-icon">📸</span><strong>ভ্রমণের ছবি বেছে নিন</strong><small>ফোন বা কম্পিউটার থেকে ছবি দিন — ছবি আপনার ডিভাইসেই থাকবে, সার্ভারে যাবে না।</small><input type="file" id="pcFile" accept="image/*"></label>
<label>🔍 জুম
<input type="range" id="pcZoom" min="100" max="300" value="100"></label>
</div>
<div class="pc-sec">
<div class="pc-sec-head"><span class="pc-step">২</span><div><h2>কার্ডের লেখা</h2><p>জায়গা, লোকেশন আর উক্তি — সব নিজের মতো করে লিখুন।</p></div></div>
<label>জায়গার নাম (বড় টাইটেল)
<input type="text" id="pcTitle" value="কক্সবাজার" maxlength="60"></label>
<label>📍 লোকেশন
<input type="text" id="pcLoc" value="কক্সবাজার, বাংলাদেশ" maxlength="60"></label>
<div class="pc-two">
<label>তারিখ
<input type="date" id="pcDate"></label>
<label>আপনার নাম
<input type="text" id="pcAuthor" value="ইমন" placeholder="যেমন: ইমন" maxlength="40"></label>
</div>
<label>উক্তি
<textarea id="pcQuote" rows="2" maxlength="120"></textarea></label>
<div class="pc-shuffle-row"><button type="button" class="pc-btn pc-btn-ghost" id="pcShuffle">🔀 আরেকটা উক্তি</button></div>
</div>
<div class="pc-sec">
<div class="pc-sec-head"><span class="pc-step">৩</span><div><h2>ফন্ট ও রঙ</h2><p>ফন্ট স্টাইল, লেখার রঙ আর ছায়ার রঙ নিজে বদলান।</p></div></div>
<div class="pc-field"><span class="pc-label">🔤 ফন্ট স্টাইল</span>
<div class="pc-chips" id="pcFonts"></div></div>
<div class="pc-field"><span class="pc-label">🎨 লেখার রঙ (ফন্ট কালার)</span>
<div class="pc-color-row"><input type="color" id="pcFontColor" value="#ffffff" aria-label="লেখার রঙ বেছে নিন">
<div class="pc-swatches" id="pcFontSwatches"></div></div></div>
<div class="pc-field"><span class="pc-label">🌑 ছায়ার রঙ (শ্যাডো কালার)</span>
<div class="pc-color-row"><input type="color" id="pcShadowColor" value="#000000" aria-label="ছায়ার রঙ বেছে নিন">
<div class="pc-swatches" id="pcShadowSwatches"></div></div></div>
<label>ছায়া কতটা গাঢ়/ছড়ানো
<input type="range" id="pcShadowBlur" min="0" max="40" value="16"></label>
</div>
<div class="pc-sec">
<div class="pc-sec-head"><span class="pc-step">৪</span><div><h2>থিম, লেআউট ও মাপ</h2><p>মেজাজ অনুযায়ী থিম বেছে ফেসবুকের মাপ ঠিক করুন।</p></div></div>
<div class="pc-field"><span class="pc-label">🎨 ডিজাইন থিম</span>
<div class="pc-chips" id="pcThemes"></div></div>
<div class="pc-field"><span class="pc-label">🧩 লেআউট</span>
<div class="pc-chips" id="pcLayouts"></div></div>
<div class="pc-field"><span class="pc-label">📐 কার্ডের মাপ</span>
<div class="pc-chips" id="pcSizes"></div></div>
<p class="pc-privacy">🔒 <b>ছবি আপনার ফোন/কম্পিউটারেই থাকে</b> — সার্ভারে আপলোড হয় না। নমুনা ছবি কক্সবাজারের।</p>
</div>
</div>
<div class="pc-stage">
<div class="pc-stage-head"><span class="pc-live"><i></i>লাইভ প্রিভিউ</span><span class="pc-hd">HD PNG</span></div>
<canvas id="pcCanvas" width="1080" height="1350" aria-label="পোস্টার কার্ড প্রিভিউ"></canvas>
<p class="pc-drag-hint">👆 ছবিটা টেনে সরিয়ে ঠিক জায়গায় বসাও · জুম স্লাইডার দিয়ে বড়-ছোট করো</p>
<div class="pc-actions">
<button type="button" class="pc-btn" id="pcDownload">⬇️ PNG ডাউনলোড</button>
<button type="button" class="pc-btn" id="pcShare">📤 শেয়ার / সেভ</button>
<button type="button" class="pc-btn pc-btn-fb" id="pcFb">f ফেসবুকে শেয়ার</button>
<button type="button" class="pc-btn pc-btn-ghost" id="pcCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="pc-status" id="pcStatus" role="status"></p>
</div>
</div>
<div class="pc-how">
<div class="pc-how-card"><div class="pc-how-ico">📸</div><h3>১. ছবি বেছে নিন</h3><p>নিজের ভ্রমণের সেরা ছবিটা দিন, টেনে সরিয়ে আর জুম করে ঠিক জায়গায় বসান।</p></div>
<div class="pc-how-card"><div class="pc-how-ico">🎨</div><h3>২. নিজের মতো সাজান</h3><p>জায়গার নাম, উক্তি, ফন্ট, রঙ, থিম আর মাপ — সব বদলে লাইভ প্রিভিউতে দেখুন।</p></div>
<div class="pc-how-card"><div class="pc-how-ico">📤</div><h3>৩. ডাউনলোড ও শেয়ার</h3><p>HD PNG ডাউনলোড করুন, iPhone-এ Save to Photos করুন, তারপর ফেসবুকে শেয়ার দিন।</p></div>
</div>
</div></section>
<div class="pc-modal" id="pcModal" hidden>
<div class="pc-modal-box">
<p><b>ছবির উপর চেপে ধরে “Save to Photos” করুন</b></p>
<img id="pcModalImg" alt="আপনার পোস্টার কার্ড">
<button type="button" class="pc-btn" id="pcModalClose">বন্ধ করুন</button>
</div></div>
<script>
(function(){
var BRAND='vromonargolpo.com';
var QUOTES=[
'সমুদ্রের ধারে একটা দিন, সারাজীবনের স্মৃতি',
'ভ্রমণ মানেই নিজেকে নতুন করে খুঁজে পাওয়া।',
'প্রকৃতির কাছে গেলেই মন শান্ত হয়।',
'স্মৃতি জমাই, জিনিস নয়।',
'যেখানে পথ শেষ, সেখানেই গল্প শুরু।',
'বাংলার প্রতিটা কোণেই লুকিয়ে আছে সৌন্দর্য।',
'একটা ছবি, হাজারটা গল্প।',
'ঘুরে বেড়ানোই আমার প্রিয় অভ্যাস।',
'আকাশ ছোঁয়ার স্বপ্ন নিয়ে পথে নেমেছি।',
'নদী, পাহাড় আর আমি — এই তো জীবন।',
'প্রতিটা ভ্রমণই একটা নতুন অধ্যায়।',
'মন ভালো রাখতে মাঝে মাঝে হারিয়ে যেতে হয়।'];
var THEMES=[
{id:'sunset',name:'🌇 সূর্যাস্ত',deep:'rgba(46,8,32,',accent:'#ffb74d',soft:'#ffe0b2'},
{id:'mountain',name:'🏔️ পাহাড়',deep:'rgba(4,32,74,',accent:'#4db2ff',soft:'#bbdefb'},
{id:'sea',name:'🌊 সমুদ্র',deep:'rgba(1,47,84,',accent:'#4fc3f7',soft:'#b3e5fc'},
{id:'city',name:'🏙️ শহর',deep:'rgba(10,10,14,',accent:'#ffd54f',soft:'#ffecb3'},
{id:'village',name:'🌾 গ্রাম',deep:'rgba(52,32,10,',accent:'#ffcc80',soft:'#ffe0b2'},
{id:'night',name:'🌙 রাত',deep:'rgba(6,6,32,',accent:'#b39dfd',soft:'#d1c4e9'}];
var FONTS=[
{id:'serif',name:'সেরিফ',family:'Noto Serif Bengali',weight:800},
{id:'hind',name:'হিন্দ',family:'Hind Siliguri',weight:700},
{id:'notosans',name:'নোটো স্যান্স',family:'Noto Sans Bengali',weight:800},
{id:'baloo',name:'বালু',family:'Baloo Da 2',weight:800},
{id:'anek',name:'অনেক বাংলা',family:'Anek Bangla',weight:800},
{id:'tiro',name:'তিরো',family:'Tiro Bangla',weight:400},
{id:'galada',name:'গালাদা',family:'Galada',weight:400},
{id:'atma',name:'আত্মা',family:'Atma',weight:700},
{id:'mina',name:'মীনা',family:'Mina',weight:700}];
var FONT_COLORS=['#ffffff','#fff8e1','#ffe082','#ffb74d','#ff8a65','#f48fb1','#ce93d8','#90caf9','#a5d6a7','#000000'];
var SHADOW_COLORS=['#000000','#1a0533','#3e2723','#0d47a1','#4a148c','#b71c1c','#e65100','#ffffff'];
var LAYOUTS=[{id:'classic',name:'নিচে টেক্সট'},{id:'frame',name:'ফ্রেমসহ'},{id:'center',name:'মাঝখানে টেক্সট'}];
var SIZES=[{id:'post',name:'ফেসবুক পোস্ট ৪:৫',w:1080,h:1350},
{id:'square',name:'স্কয়ার ১:১',w:1080,h:1080},
{id:'story',name:'স্টোরি/রিলস ৯:১৬',w:1080,h:1920}];
var cv=document.getElementById('pcCanvas'),ctx=cv.getContext('2d');
var img=new Image(),logo=new Image();
var theme=THEMES[0],layout='classic',size=SIZES[0],emoji='🏔️';
var font=FONTS[0],fontColor='#ffffff',shadowColor='#000000',shadowBlurVal=16;
var zoom=1,offX=0,offY=0,quoteIdx=0;
img.src='images/home-cover.jpg';logo.src='images/logo-transparent.png';
img.onload=logo.onload=draw;
function $(id){return document.getElementById(id);}
function bn(n){var B='০১২৩৪৫৬৭৮৯';return String(n).replace(/[0-9]/g,function(x){return B[x];});}
function dateText(){
  var v=$('pcDate').value;if(!v)return '';
  var p=v.split('-'),M=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
  return bn(+p[2])+' '+M[+p[1]-1]+' '+bn(p[0]);
}
function fitFont(text,weight,px,family,maxW){
  ctx.font=weight+' '+px+'px '+family;
  while(px>30&&ctx.measureText(text).width>maxW){px-=4;ctx.font=weight+' '+px+'px '+family;}
  return px;
}
function wrap(text,maxW,maxLines){
  var words=text.split(/\\s+/),lines=[],cur='';
  words.forEach(function(w){
    var t=cur?cur+' '+w:w;
    if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;}else cur=t;
  });
  if(cur)lines.push(cur);
  return lines.slice(0,maxLines);
}
function rr(x,y,w,h,r){
  ctx.beginPath();
  if(ctx.roundRect){ctx.roundRect(x,y,w,h,r);}
  else{ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
}
function drawTop(W,dtext,FONT){
  // উপরে বামে তারিখ, উপরে ডানে লোগো — দুটোই ট্রান্সপারেন্ট, কোনো পিল/প্লেট নেই
  ctx.textBaseline='middle';
  ctx.shadowColor=shadowColor;ctx.shadowBlur=shadowBlurVal;
  ctx.shadowOffsetX=0;ctx.shadowOffsetY=2;
  if(dtext){
    ctx.font=font.weight+' 36px '+FONT;
    ctx.fillStyle=fontColor;ctx.textAlign='left';
    ctx.fillText(dtext,40,58);
  }
  if(logo.complete&&logo.naturalWidth){
    var lh=70,lw=lh*logo.naturalWidth/logo.naturalHeight;
    ctx.drawImage(logo,W-40-lw,24,lw,lh);
  }
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.textBaseline='alphabetic';
}
function draw(){
  var W=size.w,H=size.h;
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
  // ফুল-ব্লিড ছবি — কার্ডের চারদিকে কোনো বর্ডার/বার নেই
  ctx.fillStyle='#0d47a1';ctx.fillRect(0,0,W,H);
  if(img.complete&&img.naturalWidth){
    var s=Math.max(W/img.naturalWidth,H/img.naturalHeight)*zoom;
    var w=img.naturalWidth*s,h=img.naturalHeight*s;
    offX=Math.max(-(w-W)/2,Math.min((w-W)/2,offX));
    offY=Math.max(-(h-H)/2,Math.min((h-H)/2,offY));
    ctx.drawImage(img,(W-w)/2+offX,(H-h)/2+offY,w,h);
  }
  var title=$('pcTitle').value.trim()||'ভ্রমণ';
  var loc=$('pcLoc').value.trim(),author=$('pcAuthor').value.trim();
  var quote=$('pcQuote').value.trim(),dtext=dateText();
  var FONT='"'+font.family+'","Hind Siliguri","Noto Sans Bengali",sans-serif';
  // নিচে গাঢ় গ্রেডিয়েন্ট — রেফারেন্স ফরম্যাটের মতো
  var g=ctx.createLinearGradient(0,H*0.40,0,H);
  g.addColorStop(0,theme.deep+'0)');g.addColorStop(0.58,theme.deep+'0.66)');
  g.addColorStop(1,theme.deep+'0.94)');
  ctx.fillStyle=g;ctx.fillRect(0,H*0.40,W,H*0.60);
  if(layout==='center'){
    ctx.fillStyle=theme.deep+'0.30)';ctx.fillRect(0,0,W,H);
  }
  // সব টেক্সট নিচে মাঝখানে: টাইটেল → লাইন → উক্তি → লোকেশন (বড়) → নাম → ব্র্যান্ড
  var maxW=W-150;
  var tpx=fitFont(title,String(font.weight),118,FONT,maxW);
  ctx.font='italic '+Math.min(font.weight,600)+' 42px '+FONT;
  var qlines=quote?wrap('“'+quote+'”',maxW-30,2):[];
  // নিচে তারিখ/সময় নয় — শুধু লোকেশন, মাঝখানে বড় করে
  var locLine=loc?('📍 '+loc):'';
  var lpx=locLine?fitFont(locLine,String(font.weight),68,FONT,maxW):0;
  var blockH=tpx+50+qlines.length*56+(locLine?lpx+26:0)+(author?50:0);
  var y=layout==='center'?(H-blockH)/2+tpx:H-112-blockH+tpx;
  ctx.textAlign='center';
  ctx.shadowColor=shadowColor;ctx.shadowBlur=shadowBlurVal;ctx.shadowOffsetY=3;
  ctx.fillStyle=fontColor;ctx.font=font.weight+' '+tpx+'px '+FONT;
  ctx.fillText(title,W/2,y);
  // টাইটেলের নিচে ছোট অ্যাকসেন্ট লাইন
  ctx.shadowBlur=0;ctx.fillStyle=theme.accent;
  rr(W/2-56,y+34,112,6,3);ctx.fill();
  y+=50;ctx.shadowBlur=Math.round(shadowBlurVal*0.7);
  ctx.fillStyle=fontColor;ctx.font='italic '+Math.min(font.weight,600)+' 42px '+FONT;
  qlines.forEach(function(L){y+=56;ctx.fillText(L,W/2,y);});
  if(locLine){
    y+=lpx+26;
    ctx.fillStyle=fontColor;ctx.font=font.weight+' '+lpx+'px '+FONT;
    ctx.fillText(locLine,W/2,y);
  }
  if(author){
    y+=54;ctx.globalAlpha=0.92;ctx.fillStyle=fontColor;
    ctx.font=Math.min(font.weight,600)+' 34px '+FONT;
    ctx.fillText('ছবি: '+author,W/2,y);
  }
  ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  if(layout==='frame'){
    ctx.strokeStyle=theme.accent;ctx.lineWidth=6;ctx.strokeRect(28,28,W-56,H-56);
    ctx.strokeStyle='rgba(255,255,255,0.75)';ctx.lineWidth=2;ctx.strokeRect(44,44,W-88,H-88);
  }
  // ব্র্যান্ড লাইন — নিচে মাঝখানে ছোট করে, বদলানো/মোছা যায় না
  ctx.textAlign='center';ctx.fillStyle=fontColor;
  ctx.shadowColor=shadowColor;ctx.shadowBlur=Math.round(shadowBlurVal*0.6);ctx.shadowOffsetY=2;
  ctx.font=Math.min(font.weight,600)+' 34px '+FONT;
  ctx.fillText(BRAND,W/2,H-46);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.textAlign='left';
  drawTop(W,dtext,FONT);
}
// চিপ গ্রুপ
function chips(id,items,get,set,decorate){
  var box=$(id);
  items.forEach(function(it){
    var b=document.createElement('button');
    b.type='button';b.className='pc-chip';b.textContent=it.name;
    if(decorate)decorate(b,it);
    b.setAttribute('aria-pressed',get()===it?'true':'false');
    if(get()===it)b.classList.add('on');
    b.addEventListener('click',function(){
      set(it);
      Array.prototype.forEach.call(box.children,function(c){
        c.classList.toggle('on',c===b);c.setAttribute('aria-pressed',c===b?'true':'false');});
      draw();
    });
    box.appendChild(b);
  });
}
chips('pcFonts',FONTS,function(){return font;},function(v){
  font=v;
  if(document.fonts&&document.fonts.load)
    document.fonts.load(font.weight+' 80px "'+font.family+'"').then(draw);
},function(b,it){b.classList.add('pc-font-chip');
  b.style.fontFamily='"'+it.family+'","Hind Siliguri",sans-serif';});
function swatches(id,colors,inputId,set){
  var box=$(id);
  colors.forEach(function(c){
    var b=document.createElement('button');
    b.type='button';b.className='pc-swatch';b.style.background=c;
    b.title=c;b.setAttribute('aria-label','রঙ '+c);
    b.addEventListener('click',function(){
      set(c);$(inputId).value=c;
      Array.prototype.forEach.call(box.children,function(x){
        x.classList.toggle('on',x===b);});
      draw();
    });
    box.appendChild(b);
  });
}
swatches('pcFontSwatches',FONT_COLORS,'pcFontColor',function(c){fontColor=c;});
swatches('pcShadowSwatches',SHADOW_COLORS,'pcShadowColor',function(c){shadowColor=c;});
$('pcFontColor').addEventListener('input',function(){fontColor=this.value;draw();});
$('pcShadowColor').addEventListener('input',function(){shadowColor=this.value;draw();});
$('pcShadowBlur').addEventListener('input',function(){shadowBlurVal=+this.value;draw();});
chips('pcThemes',THEMES,function(){return theme;},function(v){theme=v;});
chips('pcLayouts',LAYOUTS,function(){return LAYOUTS.filter(function(l){return l.id===layout;})[0];},
  function(v){layout=v.id;});
chips('pcSizes',SIZES,function(){return size;},function(v){size=v;offX=0;offY=0;});
$('pcQuote').value=QUOTES[0];
$('pcShuffle').addEventListener('click',function(){
  var n;do{n=Math.floor(Math.random()*QUOTES.length);}while(n===quoteIdx);
  quoteIdx=n;$('pcQuote').value=QUOTES[n];draw();
});
['pcTitle','pcLoc','pcAuthor','pcQuote','pcDate'].forEach(function(id){
  $(id).addEventListener('input',draw);});
(function(){var d=new Date();
  $('pcDate').value=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);})();
$('pcZoom').addEventListener('input',function(){zoom=this.value/100;draw();});
$('pcFile').addEventListener('change',function(e){
  var f=e.target.files[0];if(!f)return;
  var url=URL.createObjectURL(f),im=new Image();
  im.onload=function(){
    var MAX=2400;
    if(Math.max(im.naturalWidth,im.naturalHeight)>MAX){
      var s=MAX/Math.max(im.naturalWidth,im.naturalHeight);
      var oc=document.createElement('canvas');
      oc.width=Math.round(im.naturalWidth*s);oc.height=Math.round(im.naturalHeight*s);
      oc.getContext('2d').drawImage(im,0,0,oc.width,oc.height);
      var im2=new Image();
      im2.onload=function(){img=im2;resetView();};
      im2.src=oc.toDataURL('image/jpeg',0.92);
    }else{img=im;resetView();}
    URL.revokeObjectURL(url);
  };
  im.src=url;
});
function resetView(){zoom=1;offX=0;offY=0;$('pcZoom').value=100;draw();}
// টেনে সরানো + পিঞ্চ জুম
var pointers={},lastDist=0;
cv.style.touchAction='none';cv.style.cursor='grab';
function canvasScale(){return cv.width/cv.getBoundingClientRect().width;}
cv.addEventListener('pointerdown',function(e){
  pointers[e.pointerId]={x:e.clientX,y:e.clientY};
  cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';
});
cv.addEventListener('pointermove',function(e){
  if(!pointers[e.pointerId])return;
  var prev=pointers[e.pointerId];
  pointers[e.pointerId]={x:e.clientX,y:e.clientY};
  var ids=Object.keys(pointers);
  if(ids.length===2){
    var a=pointers[ids[0]],b=pointers[ids[1]];
    var dist=Math.hypot(a.x-b.x,a.y-b.y);
    if(lastDist>0){
      zoom=Math.max(1,Math.min(3,zoom*dist/lastDist));
      $('pcZoom').value=Math.round(zoom*100);
    }
    lastDist=dist;
  }else{
    var k=canvasScale();
    offX+=(e.clientX-prev.x)*k;offY+=(e.clientY-prev.y)*k;
  }
  draw();
});
function endPointer(e){delete pointers[e.pointerId];lastDist=0;cv.style.cursor='grab';}
cv.addEventListener('pointerup',endPointer);
cv.addEventListener('pointercancel',endPointer);
cv.addEventListener('wheel',function(e){
  e.preventDefault();
  zoom=Math.max(1,Math.min(3,zoom*(e.deltaY<0?1.08:0.92)));
  $('pcZoom').value=Math.round(zoom*100);draw();
},{passive:false});
// ডাউনলোড ও শেয়ার
function status(t){$('pcStatus').textContent=t;}
function fileName(){return 'vromon-poster-'+size.w+'x'+size.h+'.png';}
function toBlob(){return new Promise(function(res){cv.toBlob(res,'image/png');});}
function isIOS(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function caption(){
  var t=$('pcTitle').value.trim()||'ভ্রমণ';
  return t+' '+emoji+' #ভ্রমণ #বাংলাদেশ #TravelBangladesh\\nhttps://'+BRAND+'/photocard';
}
function directDownload(blob){
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=fileName();a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  status('✅ কার্ড ডাউনলোড হয়েছে।');
}
function showModal(blob){
  $('pcModalImg').src=URL.createObjectURL(blob);
  $('pcModal').hidden=false;
}
async function shareCard(){
  var blob=await toBlob();if(!blob)return false;
  var file=new File([blob],fileName(),{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:$('pcTitle').value.trim(),
      text:caption()});status('✅ শেয়ার হয়েছে।');return true;}
    catch(err){if(err&&err.name==='AbortError')return true;}
  }
  return false;
}
$('pcDownload').addEventListener('click',async function(){
  var blob=await toBlob();if(!blob)return;
  if(isIOS()){
    if(await shareCard())return;
    showModal(blob);return;
  }
  directDownload(blob);
});
$('pcShare').addEventListener('click',async function(){
  if(await shareCard())return;
  var blob=await toBlob();if(!blob)return;
  if(isIOS())showModal(blob);else directDownload(blob);
});
$('pcFb').addEventListener('click',async function(){
  if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)&&await shareCard())return;
  window.open('https://www.facebook.com/sharer/sharer.php?u='+
    encodeURIComponent('https://'+BRAND+'/photocard')+'&quote='+
    encodeURIComponent(caption()),'_blank','noopener,width=640,height=560');
  status('কার্ডটা ডাউনলোড করে ফেসবুক পোস্টে ছবি হিসেবে যোগ করুন।');
});
$('pcCaption').addEventListener('click',async function(){
  try{await navigator.clipboard.writeText(caption());
    status('✅ ক্যাপশন কপি হয়েছে — পোস্টে পেস্ট করুন।');}
  catch(err){
    var ta=document.createElement('textarea');
    ta.value=caption();document.body.appendChild(ta);ta.select();
    document.execCommand('copy');ta.remove();
    status('✅ ক্যাপশন কপি হয়েছে — পোস্টে পেস্ট করুন।');
  }
});
$('pcModalClose').addEventListener('click',function(){$('pcModal').hidden=true;});
draw();
if(document.fonts&&document.fonts.load){
  Promise.all(FONTS.map(function(f){
    return document.fonts.load(f.weight+' 80px "'+f.family+'"');
  })).then(draw);
}
})();
</script>
"""
    pc_page = shell("ভ্রমণ পোস্টার কার্ড বানান — নিজের ছবিতে ফটোকার্ড ফ্রেম",
                    "নিজের ভ্রমণের ছবি দিয়ে পোস্টার কার্ড বানান: ৬ থিম, ৩ লেআউট, ফেসবুক পোস্ট/স্কয়ার/স্টোরি মাপ — PNG ডাউনলোড ও শেয়ার ফ্রি।",
                    pc_main, prefix="", current="photocard",
                    extra_tail=('<script src="js/bd-district-paths.js?v=20261221viral" defer></script>'
                                '<script src="js/viral-cards.js?v=20261221viral" defer></script>'),
                    canonical=f"{SITE}/photocard", og_type="website",
                    jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                             "name": "ফটোকার্ড বানান", "url": f"{SITE}/photocard",
                             "inLanguage": "bn", "publisher": ORG},
                            breadcrumb_ld([("হোম", SITE + "/"),
                                           ("ফটোকার্ড বানান", f"{SITE}/photocard")])])
    (ROOT / "photocard.html").write_text(pc_page, encoding="utf-8")

    qz_total = build_quiz_data(posts)
    qz_bn_total = str(qz_total).translate(str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯"))
    qz_main = pc_css + """
<section class="district-hero qz-hero" style="background:linear-gradient(145deg,#1a1a1a,#0d47a1)">
<div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › ভ্রমণ কুইজ</p>
<h1>🧠 ভ্রমণ কুইজ</h1>
<p class="district-hero-sub">বাংলাদেশ কতটা চেনেন? যতবার খুশি খেলুন — প্রতিবার প্রশ্ন-ব্যাংক থেকে নতুন নতুন প্রশ্ন আসবে, সবই আমাদের সাইটের গাইড থেকে। প্রতিটি খেলার পয়েন্ট আপনার গ্লোবাল স্কোরে যোগ হবে।</p>
<div class="qz-chips">
<span class="qz-chip">🎲 প্রশ্ন-ব্যাংক <b>__QZ_TOTAL__টি</b></span>
<span class="qz-chip">❓ প্রতি খেলায় <b>১০টি</b> প্রশ্ন</span>
<span class="qz-chip">♾️ <b>যতবার খুশি</b> খেলুন</span>
<span class="qz-chip">🌍 গ্লোবাল স্কোর <b>সেভ থাকবে</b></span>
</div>
</div></section>
<section class="section"><div class="container">
<div class="qz-layout">
<div>
<div class="qz-card" id="qzGate">
<div style="text-align:center">
<div style="font-size:3.2rem" aria-hidden="true">🔐</div>
<p class="qz-q">কুইজ খেলতে লগইন করুন</p>
<p>স্কোর যাতে আপনার অ্যাকাউন্টে সেভ থাকে, গ্লোবাল স্কোরে যোগ হয় আর লিডারবোর্ডে নাম ওঠে — তাই পুরো খেলাটা লগইন করেই খেলতে হয়। একবার লগইন করলেই যতবার খুশি খেলতে পারবেন।</p>
<p class="qz-note">লগইন ছাড়াই আগে একটা নমুনা প্রশ্ন খেলে দেখুন — স্কোর সেভ হবে না।</p>
<button type="button" class="pc-btn" id="qzDemoBtn">🎲 নমুনা প্রশ্ন খেলুন (লগইন ছাড়া)</button>
<div id="qzDemoBox" aria-live="polite" style="text-align:left;margin-top:16px"></div>
<button type="button" class="pc-btn qz-btn-main" id="qzGoogle">G&nbsp; Google দিয়ে লগইন করুন</button>
<p style="margin-top:14px"><a href="profile">✉️ ইমেইল দিয়ে লগইন / নতুন অ্যাকাউন্ট খুলুন →</a></p>
<p class="qz-note" id="qzGateNote" aria-live="polite">লগইন আছে কিনা দেখা হচ্ছে…</p>
</div>
</div>
<div class="qz-card" id="qzPlay" hidden>
<p class="qz-hello" id="qzHello"></p>
<div id="qzGlobal"></div>
<div class="qz-mine" id="qzMine"></div>
<div id="qzStart" class="qz-start">
<div class="qz-start-ico" aria-hidden="true">🎲</div>
<p class="qz-q">নতুন ১০টি প্রশ্নের জন্য তৈরি?</p>
<p>প্রশ্ন আসবে সাইটের গাইড থেকে — কোন জায়গা কোন জেলায়, কোন জেলা কোন বিভাগে। আগের খেলার প্রশ্ন আবার আসবে না।</p>
<button type="button" class="pc-btn qz-btn-main" id="qzStartBtn">▶️ কুইজ শুরু করুন</button>
<p class="qz-note" id="qzBankLeft"></p>
</div>
<div id="qzGame" hidden>
<div class="qz-meta"><span id="qzStep">প্রশ্ন ১ / ১০</span><span id="qzScore">⭐ স্কোর: ০</span></div>
<div class="qz-bar"><i id="qzBar" style="width:10%"></i></div>
<span class="qz-tag" id="qzTag"></span>
<figure class="qz-img" id="qzImg" hidden></figure>
<p class="qz-q" id="qzQ"></p>
<div id="qzOpts"></div>
<p class="qz-note" id="qzNote" aria-live="polite"></p>
<button type="button" class="pc-btn qz-btn-main" id="qzNext" hidden>পরের প্রশ্ন →</button>
</div>
<div id="qzResult" hidden></div>
</div>
</div>
<aside class="qz-side">
<div class="qz-card">
<h2 class="qz-board-title">🌍 গ্লোবাল স্কোর</h2>
<div id="qzGlobalSide"><p class="qz-note">লোড হচ্ছে…</p></div>
</div>
<div class="qz-card qz-board">
<h2 class="qz-board-title">🏆 লিডারবোর্ড — সবার গ্লোবাল স্কোর</h2>
<div id="qzBoard"><p class="qz-note">লোড হচ্ছে…</p></div>
</div>
</aside>
</div>
<p class="qz-bank-note">প্রশ্ন-ব্যাংকে মোট <b id="qzBankTotal">__QZ_TOTAL__</b>টি প্রশ্ন — সাইটে নতুন গাইড এলেই প্রশ্নও বাড়বে। উত্তর জানতে প্রতিটি প্রশ্নের গাইডের লিংকও দেওয়া থাকে। <a href="photocard">🖼️ ফটোকার্ড বানান →</a></p>
</div></section>
""".replace("__QZ_TOTAL__", qz_bn_total)
    qz_page = shell("ভ্রমণ কুইজ — বাংলাদেশ কতটা চেনেন?",
                    "যতবার খুশি খেলুন — প্রতিবার নতুন প্রশ্ন। সাইটের গাইড থেকে তৈরি বড় প্রশ্ন-ব্যাংক: কোন জায়গা কোন জেলায়, কোন জেলা কোন বিভাগে। লগইন করে খেলুন, গ্লোবাল স্কোর সেভ থাকবে, লিডারবোর্ডে নাম উঠবে।",
                    qz_main, prefix="", current="quiz",
                    canonical=f"{SITE}/quiz", og_type="website",
                    jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                             "name": "ভ্রমণ কুইজ", "url": f"{SITE}/quiz",
                             "inLanguage": "bn", "publisher": ORG},
                            breadcrumb_ld([("হোম", SITE + "/"),
                                           ("ভ্রমণ কুইজ", f"{SITE}/quiz")])],
                    extra_tail=('<script src="js/quiz-data.js?v=20261221quizplay" defer></script>'
                                '<script src="js/quiz.js?v=20261221quizplay" defer></script>\n'))
    (ROOT / "quiz.html").write_text(qz_page, encoding="utf-8")
    for _old in ("preview-photocard.html", "preview-quiz.html"):
        _p = ROOT / _old
        if _p.exists():
            _p.unlink()
            print(f"old preview removed: {_old}")
    print("photocard + quiz pages (quiz: unlimited new questions + global score + leaderboard)")



# ---------- আমার ভ্রমণ গ্রেড (/travel-grade) ----------
# বাংলাদেশের সব পর্যটন স্থান (দর্শনীয় স্থান ক্যাটাগরির সব পোস্ট, একটাও বাদ
# নয় — সাজেক/বান্দরবানসহ, কারণ টিক মানে আগের ঘোরা; বন্ধের সতর্কতা পেজে
# আছে) — প্রতিটার আলাদা পয়েন্ট, সব মিলিয়ে মোট ঠিক ১০০। বিখ্যাত জায়গায়
# পয়েন্ট বেশি (ওজন), তারপর ১০০-তে ভাগ করে ২ দশমিকে রাউন্ড; রাউন্ডের
# ফারাক সবচেয়ে বড় পয়েন্টে মিলিয়ে মোট হুবহু ১০০.০০ থাকে।
# নতুন দর্শনীয় পোস্ট এলেই rebuild-এ তালিকায় নিজে যোগ হবে।
_TG_WEIGHTS = {
    "coxs-bazar-sea-beach": 4.10,
    "saint-martin-island": 3.80, "sundarbans-karamjal": 3.80,
    "kuakata-sea-beach": 2.75, "tanguar-haor-sunamganj": 2.75,
    "jaflong-sylhet": 2.40, "sajek-valley-rangamati": 2.40,
    "sreemangal-tea-garden": 2.40, "lalbagh-fort": 2.40,
    "ahsan-manzil": 2.40, "ratargul-sylhet": 2.40,
    "bholaganj-sada-pathor": 2.40, "kaptai-lake-rangamati": 2.40,
    "nilgiri-bandarban": 2.40, "sonargaon-panam-nagar": 2.40,
    "bisnakandi-sylhet": 2.05, "nijhum-dwip": 2.05,
    "uttara-ganabhaban-natore": 2.05, "hardinge-bridge-pakshi-pabna": 2.05,
    "patenga-sea-beach": 2.05, "inani-beach": 2.05,
    "lawachara-sreemangal": 2.05, "madhabkunda-moulvibazar": 2.05,
    "shat-gombuj-mosque": 1.72, "paharpur-somapura-naogaon": 1.72,
    "mahasthangarh-bogura": 1.38, "kantajew-temple-dinajpur": 1.38,
}

def build_travel_grade(posts):
    """আমার ভ্রমণ গ্রেড পেজ + ডেটা (js/travel-grade-data.js)।
    টিক/পয়েন্ট/গ্রেড/কার্ডের কাজ js/travel-grade.js-এ; লগইন থাকলে
    অ্যাকাউন্টে সেভ হয় (js/auth.js loadTravelGrade/saveTravelGrade)।"""
    bn_digits = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    places = []
    for post in posts or []:
        district = re.sub(r"\s*\(.*?\)\s*$", "", post.get("district", "")).strip()
        if post.get("category") != "দর্শনীয় স্থান" or district not in DISTRICT_DIVISION:
            continue
        weight = _TG_WEIGHTS.get(post["slug"],
                                 1.55 if post.get("popular", "").lower() == "true" else 1.0)
        en_names = post_english_names(post)
        _cover = card_img_url(post["cover"]) if post.get("cover") and not post["cover"].lower().split("?")[0].endswith(".svg") else ""
        places.append({
            "slug": post["slug"],
            "name": re.sub(r"\s+বন্ধ$", "", _quiz_place_name(post["title"])) or post["title"],
            "district": district,
            "division": DISTRICT_DIVISION[district],
            "en": " ".join(en_names),
            "img": _cover or "",
            "credit": strip_md_links(post.get("cover_credit", "")) if _cover else "",
            "_weight": weight,
        })
    # সিরিয়াল: বিখ্যাত (বেশি পয়েন্ট) আগে, তারপর জেলা ও নাম অনুযায়ী
    places.sort(key=lambda p: (-p["_weight"], p["district"], p["name"]))
    total_weight = sum(p["_weight"] for p in places) or 1
    _raw = [100 * p.pop("_weight") / total_weight for p in places]
    _cents = [int(r * 100) for r in _raw]
    _left = 10000 - sum(_cents)
    for _i in sorted(range(len(places)),
                     key=lambda i: -(_raw[i] * 100 - _cents[i]))[:_left]:
        _cents[_i] += 1
    for p, _c in zip(places, _cents):
        p["points"] = _c / 100
    by_slug = {p["slug"]: p for p in (posts or [])}
    def _area(aid, label, img, credit_slug=None, credit=""):
        if credit_slug and credit_slug in by_slug:
            credit = strip_md_links(by_slug[credit_slug].get("cover_credit", ""))
            cover, _ = post_card_image(by_slug[credit_slug])
            img = img or re.sub(r"width=\d+", "width=1200", cover or "")
        return {"id": aid, "label": label, "img": img or "", "credit": credit}
    areas = [
        _area("coxs-bazar", "কক্সবাজার", "images/home-cover.jpg",
              credit="কক্সবাজার সমুদ্র সৈকত (ভ্রমণ আর গল্প)"),
        _area("sylhet", "সিলেট", "", credit_slug="jaflong-sylhet"),
        _area("sundarbans", "সুন্দরবন", "", credit_slug="sundarbans-karamjal"),
        _area("hills", "পাহাড়", "images/poster-sample-sajek.jpg",
              credit="পাহাড়ের মেঘ (ভ্রমণ আর গল্পের নমুনা ছবি)"),
    ]
    data = {"total": len(places), "places": places, "areas": areas}
    (ROOT / "js" / "travel-grade-data.js").write_text(
        "// আমার ভ্রমণ গ্রেডের ডেটা — tools/build_posts.py দিয়ে সাইটের পোস্ট থেকে তৈরি, হাতে বদলাবেন না\n"
        "window.TRAVEL_GRADE = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")

    total_bn = str(len(places)).translate(bn_digits)
    divisions = []
    for d in DISTRICT_DIVISION.values():
        if d not in divisions:
            divisions.append(d)
    div_options = "".join(
        f'<option value="{html.escape(d)}">{html.escape(d)} বিভাগ</option>' for d in divisions)
    grade_cards = "".join(
        f'<div class="tg-grade-card" data-tg-grade="{g}"><b>{g}</b>'
        f'<span>{label}</span></div>'
        for g, label in (("A+", "৮০+ পয়েন্ট"), ("A", "৭০+ পয়েন্ট"),
                         ("A-", "৬০+ পয়েন্ট"), ("B", "৫০+ পয়েন্ট"),
                         ("C", "৪০+ পয়েন্ট"), ("D", "৪০-এর কম")))
    area_chips = "".join(
        f'<button type="button" class="tg-area-chip" data-tg-area="{a["id"]}" '
        f'data-tg-area-label="{html.escape(a["label"])}" aria-pressed="false">'
        f'{html.escape(a["label"])}</button>' for a in areas)
    title = "আমার ভ্রমণ গ্রেড — বাংলাদেশের সব পর্যটন স্থানের পয়েন্ট ও গ্রেডিং"
    desc = (f"বাংলাদেশের ৬৪ জেলার সব {total_bn}টি পর্যটন স্থান ঘুরে মোট ১০০ পয়েন্টে "
            "নিজের ভ্রমণ গ্রেড (A+ থেকে D) জানুন — ঘোরা জায়গায় টিক দিন, কার্ড "
            "ডাউনলোড করে ফেসবুকে শেয়ার করুন। একটাও জায়গা বাদ নেই।")
    main_html = f"""
<section class="tg-hero">
<div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › আমার ভ্রমণ গ্রেড</p>
<span class="tg-new-pill">নতুন ফিচার</span>
<h1>আমার ভ্রমণ গ্রেড</h1>
<p class="tg-hero-sub">বাংলাদেশের সব পর্যটন স্থান ঘুরলেই পয়েন্ট — মোট ১০০ পয়েন্টে গ্রেড। কয়টা জায়গা ঘুরেছেন টিক দিন, নিজের গ্রেড জানুন, কার্ড ডাউনলোড করে বন্ধুদের দেখান।</p>
<div class="tg-score-card">
<div class="tg-score-main">
<p class="tg-score-label">আপনার মোট পয়েন্ট</p>
<div class="tg-points-box" id="tgPoints">০.০ <span class="tg-slash">/</span> ১০০ পয়েন্ট</div>
<div class="tg-progress" aria-hidden="true"><span id="tgProgressFill"></span></div>
<p class="tg-next" id="tgNext">পরের গ্রেড পেতে ঘোরা জায়গায় টিক দিন</p>
</div>
<div class="tg-grade-ring" id="tgGradeBadge" aria-label="গ্রেড">D</div>
</div>
</div></section>
<section class="section"><div class="container">
<div class="tg-all-note">
<span class="tg-tick" aria-hidden="true">✓</span>
<p><strong>৬৪ জেলার সব {total_bn}টি পর্যটন স্থানই তালিকায় আছে</strong><br>
একটাও বাদ নেই — নতুন জায়গা যোগ হলে তালিকায় অটো আসবে। বিখ্যাত জায়গায় পয়েন্ট বেশি, সব মিলিয়ে মোট ১০০ পয়েন্ট।</p>
<div class="tg-all-nums">
<div><b id="tgVisitedCount">০</b><span>ঘোরা</span></div>
<div><b id="tgRemainingCount">{total_bn}</b><span>বাকি</span></div>
</div>
</div>
<div class="tg-head">
<div>
<h2>পর্যটন স্থান ও পয়েন্ট</h2>
<p>সিরিয়াল অনুযায়ী বাকি জায়গা — টিক দিলেই পয়েন্ট যোগ হয়ে তালিকা থেকে সরে যাবে</p>
</div>
<div class="tg-search">
<label class="sr-only" for="tgSearch">জায়গা খুঁজুন</label>
<input type="search" id="tgSearch" placeholder="🔍 জায়গা খুঁজুন — বাংলা, English বা Banglish" autocomplete="off">
</div>
</div>
<div class="tg-tabs" role="tablist" aria-label="তালিকা বেছে নিন">
<button type="button" class="tg-tab on" data-tg-tab="remaining" role="tab" aria-selected="true">বাকি {total_bn}</button>
<button type="button" class="tg-tab" data-tg-tab="visited" role="tab" aria-selected="false">ঘোরা ০</button>
<button type="button" class="tg-tab" data-tg-tab="all" role="tab" aria-selected="false">সব {total_bn}</button>
<button type="button" class="tg-tab" data-tg-tab="division" role="tab" aria-selected="false">বিভাগ অনুযায়ী</button>
</div>
<div class="tg-division-wrap" id="tgDivisionWrap" hidden>
<label>বিভাগ বেছে নিন
<select id="tgDivision" aria-label="বিভাগ বেছে নিন"><option value="">সব বিভাগ</option>{div_options}</select></label>
</div>
<p class="tg-steps"><span>১ টিক দিন</span><span class="tg-arrow">→</span><span>২ পয়েন্ট যোগ হবে</span><span class="tg-arrow">→</span><span>৩ তালিকা থেকে সরে যাবে</span></p>
<ul class="tg-list" id="tgList"></ul>
<button type="button" class="tg-more" id="tgMore" hidden>আরও দেখুন</button>
<p class="tg-list-note" id="tgListNote"></p>
<p class="tg-list-note">⚠️ সাজেক পর্যটকদের জন্য বন্ধ এবং বান্দরবানের রুমা/থানচি/রোয়াংছড়িতে নিষেধাজ্ঞা আছে — আগে ঘোরা থাকলেই শুধু টিক দিন, এখন যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।</p>

<h2 style="font-family:'Noto Serif Bengali',serif;color:#0b2547;margin:44px 0 4px">গ্রেডিং সিস্টেম</h2>
<p style="color:#5b718c;margin:0">মোট ১০০ পয়েন্টের মধ্যে — আপনার বর্তমান গ্রেড কমলা রঙে দেখাচ্ছে</p>
<div class="tg-grades">{grade_cards}</div>

<h2 style="font-family:'Noto Serif Bengali',serif;color:#0b2547;margin:44px 0 4px">ফেসবুকে শেয়ার করার কার্ড</h2>
<p style="color:#5b718c;margin:0">এক ক্লিকে কার্ড ডাউনলোড — নিজের গ্রেড বন্ধুদের দেখান</p>
<div class="tg-share-wrap">
<div class="tg-stage">
<canvas id="tgCanvas" width="1080" height="1350" aria-label="আপনার ভ্রমণ গ্রেড কার্ডের প্রিভিউ"></canvas>
</div>
<div>
<div class="tg-login-note" id="tgLoginNote">
<p>🔐 <strong>লগইন করলে গ্রেড অ্যাকাউন্টে সেভ থাকবে</strong> — অন্য ফোন বা কম্পিউটারে লগইন করলেও একই টিক, পয়েন্ট আর গ্রেড পাবেন। লগইন ছাড়া এই ব্রাউজারেই সেভ থাকবে।</p>
<button type="button" class="tg-btn tg-btn-fb" id="tgGoogle" style="min-height:50px">G&nbsp; Google দিয়ে লগইন করুন</button>
<p style="margin:12px 0 0"><a href="profile">✉️ ইমেইল দিয়ে লগইন / নতুন অ্যাকাউন্ট খুলুন →</a></p>
</div>
<div class="tg-panel">
<div class="tg-panel-head"><h3>👤 কার্ডে নাম</h3><small>লগইন থাকলে অটো বসবে</small></div>
<div class="tg-name-opts">
<button type="button" class="tg-name-opt on" data-tg-name-mode="account" aria-pressed="true">
<strong>✓ অ্যাকাউন্টের নাম</strong><small id="tgAccountName">লগইন করলে অ্যাকাউন্টের নাম বসবে</small></button>
<button type="button" class="tg-name-opt" data-tg-name-mode="custom" aria-pressed="false">
<strong>কাস্টম নাম</strong><small>নিজের পছন্দমতো নাম</small></button>
</div>
<label class="sr-only" for="tgCustomName">কাস্টম নাম লিখুন</label>
<input type="text" class="tg-custom-name" id="tgCustomName" maxlength="100"
 placeholder="✏️ কাস্টম নাম লিখুন… (যেমন: ইমন) — ঐচ্ছিক" autocomplete="name">
</div>
<div class="tg-panel">
<div class="tg-panel-head"><h3>🖼️ এলাকা অনুযায়ী ছবি</h3><small>কার্ডের ব্যাকগ্রাউন্ড</small></div>
<div class="tg-area-row"><strong>ছবি বেছে নিন:</strong>{area_chips}</div>
<p class="tg-area-credit" id="tgAreaCredit"></p>
</div>
<div class="tg-actions">
<button type="button" class="tg-btn tg-btn-download" id="tgDownload">⬇️ কার্ড ডাউনলোড</button>
<button type="button" class="tg-btn tg-btn-fb" id="tgShareFb">📤 ফেসবুকে শেয়ার</button>
<button type="button" class="tg-btn tg-btn-copy" id="tgCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="tg-status" id="tgStatus" aria-live="polite"></p>
<p class="tg-save-note" id="tgSaveNote" aria-live="polite"></p>
</div>
</div>


<section class="account-map" aria-label="গ্রেডের সঙ্গে যুক্ত টুল">
<h2>🔗 এই গ্রেডের সঙ্গে যা যা যুক্ত</h2>
<p class="account-map-sub">এখানে টিক দিলেই নিচের সব জায়গায় নিজে নিজে হিসাব বদলে যাবে — আলাদা করে কিছু লিখতে হবে না। লগইন থাকলে টিক, পয়েন্ট, ব্যাজ, গ্রুপ ট্রিপ, ডায়েরি ও রিমাইন্ডার অ্যাকাউন্টে সেভ থাকে।</p>
<div class="st-group-nav">
<a href="smart-tools/bangladesh-rank">🇧🇩 বাংলাদেশ র‍্যাংক</a>
<a href="smart-tools/district-certificate">🏅 ৬৪ জেলা সার্টিফিকেট</a>
<a href="smart-tools/my-map-poster">🗺️ আমার ম্যাপ পোস্টার</a>
<a href="smart-tools/district-passport">🛂 জেলা পাসপোর্ট</a>
<a href="smart-tools/district-badge-collection">🏅 জেলা ব্যাজ সংগ্রহ</a>
<a href="smart-tools/travel-year-calendar">📅 ভ্রমণ বছর ক্যালেন্ডার</a>
<a href="smart-tools/travel-year-recap">📅 বছর রিক্যাপ</a>
<a href="smart-tools/friend-challenge-card">⚔️ চ্যালেঞ্জ কার্ড</a>
<a href="smart-tools/travel-quiz-league">🏆 কুইজ লিগ</a>
<a href="smart-tools/quiz-challenge">⚔️ কুইজ চ্যালেঞ্জ</a>
<a href="smart-tools/district-quiz">🧠 জেলা কুইজ</a>
<a href="smart-tools/travel-wishlist">🧳 ভ্রমণ উইশলিস্ট</a>
<a href="smart-tools/travel-reward">⭐ রিওয়ার্ড পয়েন্ট</a>
<a href="smart-tools#account-map">🔐 অ্যাকাউন্টে কী থাকে?</a>
</div>
</section>
<h2 style="font-family:'Noto Serif Bengali',serif;color:#0b2547;margin:44px 0 4px">আরও মজা — তুলনা, র‍্যাংক, চ্যালেঞ্জ ও ব্যাজ</h2>
<p style="color:#5b718c;margin:0">বন্ধুর সঙ্গে গ্রেড তুলনা করুন, নিজের জেলায় র‍্যাংক দেখুন, প্রতি মাসে চ্যালেঞ্জ শেষ করুন</p>
<div class="tg-extra-grid">
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>👥 বন্ধুর সঙ্গে তুলনা</h3><small>ছবিসহ</small></div>
<div id="tgCompare"></div>
<div class="tg-extra-actions">
<button type="button" class="tg-btn tg-btn-download" id="tgCompareLink">🔗 তুলনার লিংক পাঠান</button>
<button type="button" class="tg-btn tg-btn-fb" id="tgCompareCardBtn">🖼️ শেয়ার কার্ড দেখুন</button>
</div>
<div class="tg-mini-stage" id="tgCompareStage" hidden>
<canvas id="tgCompareCanvas" width="1080" height="1350" aria-label="বন্ধুর সঙ্গে গ্রেড তুলনার শেয়ার কার্ড"></canvas>
<button type="button" class="tg-btn tg-btn-download" id="tgCompareDownload">⬇️ তুলনা কার্ড ডাউনলোড / শেয়ার</button>
</div>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>🏆 জেলা অনুযায়ী র‍্যাংক</h3><small>লিডারবোর্ড</small></div>
<label class="sr-only" for="tgDistrict">নিজের জেলা</label>
<select id="tgDistrict" class="tg-district-select" aria-label="নিজের জেলা বেছে নিন"></select>
<div id="tgRank"></div>
<button type="button" class="tg-btn tg-btn-download" id="tgRankJoin">🏆 র‍্যাংকে যোগ দিন / আপডেট করুন</button>
<p class="tg-extra-note">যোগ দিলে শুধু নাম, প্রোফাইল ছবি, জেলা আর পয়েন্ট বোর্ডে দেখাবে — ইমেইল নয়।</p>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>🎯 মাসিক চ্যালেঞ্জ</h3><small>প্রতি মাসে</small></div>
<div id="tgChallenge"></div>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>🏅 নতুন জায়গার ব্যাজ</h3><small>শেয়ার করা যাবে</small></div>
<div id="tgBadges"></div>
<div class="tg-mini-stage" id="tgBadgeStage" hidden>
<canvas id="tgBadgeCanvas" width="1080" height="1350" aria-label="নতুন জায়গার ব্যাজ শেয়ার কার্ড"></canvas>
<button type="button" class="tg-btn tg-btn-download" id="tgBadgeDownload">⬇️ ব্যাজ কার্ড ডাউনলোড / শেয়ার</button>
</div>
</div>
<div class="tg-panel tg-extra-card tg-extra-wide">
<div class="tg-panel-head"><h3>🧭 ট্রিপ প্ল্যান থেকে অটো টিক</h3><small>এক ক্লিকে</small></div>
<div id="tgAutoTick"></div>
</div>
</div>

<h2 style="font-family:'Noto Serif Bengali',serif;color:#0b2547;margin:44px 0 4px">আরও নতুন — লিডারবোর্ড, গ্রুপ ট্রিপ, ছবি কুইজ, ডায়েরি ও রিমাইন্ডার</h2>
<p style="color:#5b718c;margin:0">সবই অ্যাকাউন্টে সেভ থাকে (লগইন থাকলে) — না থাকলে এই ব্রাউজারে</p>
<div class="tg-extra-grid">
<div class="tg-panel tg-extra-card tg-extra-wide">
<div class="tg-panel-head"><h3>👑 সাপ্তাহিক লিডারবোর্ড</h3><small>সেরা তিন ভ্রমণপ্রেমী</small></div>
<div id="tgWeekly"></div>
<p class="tg-extra-note">এই সপ্তাহে (সোমবার থেকে রবিবার) নতুন জায়গায় টিক দিলে সেই পয়েন্টেই সাপ্তাহিক অবস্থান হবে। রবিবার রাত ১২টায় নতুন সপ্তাহ শুরু হবে। র‍্যাংকে যোগ দেওয়া থাকলেই বোর্ডে নাম উঠবে।</p>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>👨‍👩‍👧‍👦 বন্ধুদের গ্রুপ ট্রিপ</h3><small>আমন্ত্রণ লিংকসহ</small></div>
<div id="tgGroupTrip"></div>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>📸 ছবি দেখে জায়গা চিনুন</h3><small>ছবি কুইজ</small></div>
<div id="tgPhotoQuiz"></div>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>📔 আমার ভ্রমণ ডায়েরি</h3><small>স্মৃতি সেভ করুন</small></div>
<div id="tgDiary"></div>
</div>
<div class="tg-panel tg-extra-card">
<div class="tg-panel-head"><h3>⏰ ভ্রমণ রিমাইন্ডার</h3><small>ছুটি ও ট্রিপ</small></div>
<div id="tgReminder"></div>
</div>
</div>

<div class="tg-seo" style="margin-top:44px">
<h2>ভ্রমণ গ্রেড কীভাবে হিসাব হয়?</h2>
<p>বাংলাদেশের ৬৪ জেলার সব {total_bn}টি পর্যটন স্থান এই তালিকায় আছে — কক্সবাজার, সেন্ট মার্টিন, সুন্দরবন, কুয়াকাটা, টাঙ্গুয়ার হাওর, জাফলং, শ্রীমঙ্গল থেকে শুরু করে প্রতিটা জেলার দর্শনীয় জায়গা, একটাও বাদ নেই। প্রতিটা জায়গার আলাদা পয়েন্ট: বিখ্যাত জায়গায় বেশি, ছোট জায়গায় কম — সব মিলিয়ে মোট ঠিক ১০০ পয়েন্ট। ঘোরা জায়গায় টিক দিলেই পয়েন্ট যোগ হয় আর জায়গাটা বাকি তালিকা থেকে সরে যায়; ৮০+ পয়েন্টে A+, ৭০+ A, ৬০+ A-, ৫০+ B, ৪০+ C, তার কমে D গ্রেড।</p>
<p>কার্ডে আপনার নাম (লগইন থাকলে অ্যাকাউন্টের নাম, চাইলে কাস্টম নাম), গ্রেড, পয়েন্ট আর কয়টা জায়গা ঘুরেছেন — সব থাকে; এলাকা অনুযায়ী ব্যাকগ্রাউন্ড ছবিও বেছে নেওয়া যায়। লগইন থাকলে টিক আর গ্রেড আপনার অ্যাকাউন্টে সেভ থাকে। জায়গাগুলোর গাইড পড়তে <a href="famous">বিখ্যাত স্থান</a> ও <a href="explore">সব জায়গা একসাথে</a> দেখুন, নিজের ছবিতে কার্ড বানাতে <a href="photocard">ফটোকার্ড বানান</a>, বন্ধুর সঙ্গে গ্রেড তুলনা, জেলা র‍্যাংক, সাপ্তাহিক লিডারবোর্ড, মাসিক চ্যালেঞ্জ, নতুন জায়গার ব্যাজ, বন্ধুদের গ্রুপ ট্রিপ, ছবি দেখে জায়গা চেনা কুইজ, ভ্রমণ ডায়েরি আর ছুটির রিমাইন্ডারও আছে; আর জ্ঞান যাচাই করতে <a href="quiz">ভ্রমণ কুইজ</a> খেলুন।</p>
<div class="tg-keywords">
<span>ভ্রমণ গ্রেড</span><span>বাংলাদেশ পর্যটন স্থান তালিকা</span>
<span>কয়টা জায়গা ঘুরেছেন</span><span>travel grade bangladesh</span>
<span>Bangladesh tourist places checklist</span><span>সাপ্তাহিক লিডারবোর্ড</span><span>ছবি দেখে জায়গা চিনুন</span><span>ভ্রমণ ডায়েরি</span>
</div>
</div>
</div></section>
<div class="tg-modal" id="tgModal" hidden role="dialog" aria-modal="true" aria-label="গ্রেড কার্ড সেভ করুন">
<div class="tg-modal-box">
<h3 style="margin:0">📱 কার্ড সেভ করুন</h3>
<p>ছবির উপর চেপে ধরে <strong>Save to Photos</strong> করুন।</p>
<img id="tgModalImg" alt="আপনার ভ্রমণ গ্রেড কার্ড">
<button type="button" class="tg-btn tg-btn-copy" id="tgModalClose">বন্ধ করুন</button>
</div></div>
"""
    page = shell(title, desc, main_html, prefix="", current="travel-grade",
                 canonical=f"{SITE}/travel-grade", og_type="website",
                 image=f"{SITE}/images/home-cover.jpg",
                 keywords=["আমার ভ্রমণ গ্রেড", "বাংলাদেশ পর্যটন স্থান তালিকা",
                           "কয়টা জায়গা ঘুরেছেন", "travel grade bangladesh",
                           "Bangladesh tourist places checklist",
                           "Bangladesh travel grade", "ভ্রমণ গ্রেডিং"],
                 jsonld=[{"@context": "https://schema.org", "@type": "WebApplication",
                          "name": "আমার ভ্রমণ গ্রেড",
                          "alternateName": "Travel Grade Bangladesh",
                          "url": f"{SITE}/travel-grade", "inLanguage": "bn",
                          "applicationCategory": "TravelApplication",
                          "operatingSystem": "Web",
                          "description": desc,
                          "publisher": ORG,
                          "offers": {"@type": "Offer", "price": "0",
                                     "priceCurrency": "BDT"}},
                         {"@context": "https://schema.org", "@type": "ItemList",
                          "name": "বাংলাদেশের সব পর্যটন স্থান — ভ্রমণ গ্রেডের তালিকা",
                          "numberOfItems": len(places),
                          "itemListElement": [
                              {"@type": "ListItem", "position": i + 1,
                               "name": p["name"],
                               "url": f"{SITE}/posts/{p['slug']}"}
                              for i, p in enumerate(places[:30])]},
                         breadcrumb_ld([("হোম", SITE + "/"),
                                        ("আমার ভ্রমণ গ্রেড", f"{SITE}/travel-grade")])],
                 extra_tail=('<script src="js/holidays.js?v=20261221future17" defer></script>'
                             '<script src="js/travel-grade-data.js?v=20261221future17" defer></script>'
                             '<script src="js/travel-grade.js?v=20261221future17" defer></script>\n'))
    (ROOT / "travel-grade.html").write_text(page, encoding="utf-8")
    print(f"travel-grade: {len(places)} places, points sum "
          f"{sum(p['points'] for p in places):.2f}")
    return len(places)



# ===== স্মার্ট টুলস পেজের গ্রুপ শোকেস =====
# আগে হোমপেজে ছিল; ব্যবহারকারীর কথায় (২২ ডিসে ২০২৬) হোমপেজ থেকে
# সরিয়ে স্মার্ট টুলস পেজে আনা হয়েছে। হোমপেজে শুধু পরিচিতি কার্ড থাকে।
SMART_GROUPS_SHOWCASE_HTML = """
  <section class="section smart-group-section smart-group-plan" id="smart-group-plan" aria-label="প্ল্যান, রুট ও গাইড">
    <div class="container">
      <div class="smart-split-card">
        <div class="smart-split-pitch">
          <p class="kicker">🧭 গ্রুপ ০১</p>
          <span class="smart-split-icon" aria-hidden="true">🧭</span>
          <h2>প্ল্যান, রুট ও গাইড</h2>
          <p class="section-sub">কোথায় যাবেন, কীভাবে যাবেন, কী কী নেবেন — যাওয়ার আগের সব প্রস্তুতি এখানেই।</p>
          <div class="smart-split-chips"><span>🧩 ১৫টি টুল</span><span>✨ সম্পূর্ণ ফ্রি</span></div>
          <a class="smart-split-cta" href="#smart-group-plan-tools">🧭 এই গ্রুপের টুল দেখুন →</a>
        </div>
        <div class="smart-split-tools" id="smart-group-plan-tools">
          <h3>টুল বেছে নিন <span>১৫টি</span></h3>
          <div class="smart-group-grid">
                <a href="smart-tools/travel-wishlist">🧳 ভ্রমণ উইশলিস্ট<small>যেখানে যেতে চান, মাস ও খরচসহ</small></a>
            <a href="smart-tools/packing-list">🎒 প্যাকিং লিস্ট<small>ধরন অনুযায়ী গোছানোর তালিকা</small></a>
            <a href="smart-tools/travel-mood-card">🌊 ভ্রমণ মুড কার্ড<small>মুড অনুযায়ী জায়গা</small></a>
            <a href="smart-tools/ai-budget-plan">🤖 বাজেট প্ল্যান<small>বাজেট বললেই দিনের প্ল্যান</small></a>
            <a href="smart-tools/route-map">🗺️ রুট ম্যাপ<small>পথে কী কী জায়গা পড়বে</small></a>
            <a href="smart-tools/river-plan">⛴️ নদী ভ্রমণ প্ল্যান<small>লঞ্চ রুট, ঘাট ও আনুমানিক খরচ</small></a>
            <a href="smart-tools/festival-calendar">🎉 উৎসব ক্যালেন্ডার<small>ছুটি, লম্বা ছুটি ও কাউন্টডাউন</small></a>
            <a href="smart-tools/local-events">🎪 স্থানীয় ইভেন্ট<small>ছুটি ও উৎসবের দিন</small></a>
            <a href="smart-tools/calendar-share">📅 ক্যালেন্ডার শেয়ার<small>ট্রিপের তারিখ বন্ধুদের পাঠান</small></a>
            <a href="smart-tools/trip-note">🗒️ ট্রিপ নোট<small>হোটেল-বাস-চেকলিস্ট সেভ</small></a>
            <a href="smart-tools/travel-companion">🧑‍🤝‍🧑 ভ্রমণ সঙ্গী<small>বন্ধুর প্ল্যানের সঙ্গে মিল</small></a>
            <a href="smart-tools/crowd-meter">👥 ভিড় মিটার<small>কখন গেলে কম ভিড়</small></a>
            <a href="smart-tools/local-guide">🧭 স্থানীয় গাইড<small>জেলার সব লিংক একসাথে</small></a>
            <a href="smart-tools/food-map-tool">🍽️ খাবার ম্যাপ<small>জেলার বিখ্যাত খাবার</small></a>
            <a href="smart-tools/voice-guide">🎧 ভয়েস গাইড<small>বাংলায় গল্প শুনুন</small></a>
              
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section smart-group-section smart-group-weather" id="smart-group-weather" aria-label="আবহাওয়া, আকাশ ও নিরাপত্তা">
    <div class="container">
      <div class="smart-split-card smart-split-alt">
        <div class="smart-split-pitch">
          <p class="kicker">🌦️ গ্রুপ ০২</p>
          <span class="smart-split-icon" aria-hidden="true">🌦️</span>
          <h2>আবহাওয়া, আকাশ ও নিরাপত্তা</h2>
          <p class="section-sub">বের হওয়ার আগে আবহাওয়া, সূর্যোদয় আর জরুরি নম্বর — নিরাপদ ভ্রমণের জন্য যা যা লাগে।</p>
          <div class="smart-split-chips"><span>🧩 ৬টি টুল</span><span>✨ সম্পূর্ণ ফ্রি</span></div>
          <a class="smart-split-cta" href="#smart-group-weather-tools">🌦️ এই গ্রুপের টুল দেখুন →</a>
        </div>
        <div class="smart-split-tools" id="smart-group-weather-tools">
          <h3>টুল বেছে নিন <span>৬টি</span></h3>
          <div class="smart-group-grid">
                <a href="smart-tools/weather-alert">🌦️ আবহাওয়া অ্যালার্ট<small>বৃষ্টি-ঝড়ের সতর্কতা</small></a>
            <a href="smart-tools/local-weather-report">🌦️ আবহাওয়া রিপোর্ট<small>যাওয়ার আগে জেলার খবর</small></a>
            <a href="smart-tools/sunrise-timer">🌅 সূর্যোদয় টাইমার<small>সূর্যোদয়-সূর্যাস্তের সময় ও কাউন্টডাউন</small></a>
            <a href="smart-tools/star-map">🔭 তারা দেখার ম্যাপ<small>চাঁদ, মেঘ আর নক্ষত্রের খবর</small></a>
            <a href="smart-tools/emergency-sos">🆘 জরুরি SOS<small>এক চাপে ৯৯৯ ও লোকেশন</small></a>
            <a href="smart-tools/offline-map">🗺️ অফলাইন ম্যাপ<small>ইন্টারনেট ছাড়াই গাইড</small></a>
              
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section smart-group-section smart-group-hotel" id="smart-group-hotel" aria-label="হোটেল ও খরচ">
    <div class="container">
      <div class="smart-split-card">
        <div class="smart-split-pitch">
          <p class="kicker">🏨 গ্রুপ ০৩</p>
          <span class="smart-split-icon" aria-hidden="true">🏨</span>
          <h2>হোটেল ও খরচ</h2>
          <p class="section-sub">হোটেলের দাম তুলনা, বন্ধুদের মধ্যে খরচ ভাগ আর বাজেটের হিসাব — সব সহজে।</p>
          <div class="smart-split-chips"><span>🧩 ৩টি টুল</span><span>✨ সম্পূর্ণ ফ্রি</span></div>
          <a class="smart-split-cta" href="#smart-group-hotel-tools">🏨 এই গ্রুপের টুল দেখুন →</a>
        </div>
        <div class="smart-split-tools" id="smart-group-hotel-tools">
          <h3>টুল বেছে নিন <span>৩টি</span></h3>
          <div class="smart-group-grid">
                <a href="smart-tools/hotel-compare">🏨 হোটেল তুলনা<small>দাম পাশাপাশি দেখুন</small></a>
            <a href="smart-tools/expense-split">🧮 খরচ ভাগ<small>কে কাকে কত দেবেন</small></a>
            <a href="smart-tools/trip-budget-alert">🔔 বাজেট অ্যালার্ট<small>খরচ বাড়লেই খবর</small></a>
              
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section smart-group-section smart-group-photo" id="smart-group-photo" aria-label="ছবি, কার্ড ও গল্প">
    <div class="container">
      <div class="smart-split-card smart-split-alt">
        <div class="smart-split-pitch">
          <p class="kicker">📸 গ্রুপ ০৪</p>
          <span class="smart-split-icon" aria-hidden="true">📸</span>
          <h2>ছবি, কার্ড ও গল্প</h2>
          <p class="section-sub">নিজের ছবি দিয়ে সুন্দর কার্ড বানান, গল্প লিখুন, আর ফেসবুকে শেয়ার করুন।</p>
          <div class="smart-split-chips"><span>🧩 ১৩টি টুল</span><span>✨ সম্পূর্ণ ফ্রি</span></div>
          <a class="smart-split-cta" href="#smart-group-photo-tools">📸 এই গ্রুপের টুল দেখুন →</a>
        </div>
        <div class="smart-split-tools" id="smart-group-photo-tools">
          <h3>টুল বেছে নিন <span>১৩টি</span></h3>
          <div class="smart-group-grid">
                <a href="smart-tools/travel-cinema-card">🎬 আমার ভ্রমণ সিনেমা কার্ড<small>ছবি দিলেই সিনেমার পোস্টারের মতো কার্ড</small></a>
            <a href="smart-tools/photo-caption-card">💬 ছবি ক্যাপশন কার্ড<small>ছবিতে সুন্দর ক্যাপশন ও হ্যাশট্যাগ</small></a>
            <a href="smart-tools/my-trip-card">✈️ আমার ট্রিপ কার্ড<small>রুট, তারিখ ও খরচসহ শেয়ার কার্ড</small></a>
            <a href="smart-tools/my-best-photo">🏆 আমার সেরা ছবি<small>৪টি ছবি থেকে সেরা বাছুন, ভোট নিন</small></a>
            <a href="smart-tools/ar-postcard">📸 এআর পোস্টকার্ড<small>ক্যামেরায় জায়গার গল্প</small></a>
            <a href="smart-tools/photo-poster">🖼️ ছবি থেকে পোস্টার<small>নিজের ছবি, পোস্টার কার্ড</small></a>
            <a href="smart-tools/photo-filter">🎨 ছবি ফিল্টার<small>এক ক্লিকে ছবি সুন্দর</small></a>
            <a href="smart-tools/photo-location-tag">📍 ছবি লোকেশন ট্যাগ<small>ছবিতে জায়গা ও তারিখ</small></a>
            <a href="smart-tools/photo-album">📸 ছবি অ্যালবাম<small>ট্রিপের ছবি এক কার্ডে</small></a>
            <a href="smart-tools/photo-recognize">🔍 ছবি থেকে জায়গা<small>ছবি দিলেই সাজেশন</small></a>
            <a href="smart-tools/photo-contest">📸 ছবি প্রতিযোগিতা<small>সাপ্তাহিক থিমে ছবি ও ভোট</small></a>
            <a href="smart-tools/travel-story">✍️ ভ্রমণ গল্প<small>নিজের কথায় গল্প লিখুন</small></a>
            <a href="smart-tools/weekly-best-story">🏆 সপ্তাহের সেরা গল্প<small>গল্পে ভোট নিন, সেরা কার্ড শেয়ার করুন</small></a>
              
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section smart-group-section smart-group-grade" id="smart-group-grade" aria-label="গ্রেড, র‍্যাংক ও খেলা">
    <div class="container">
      <div class="smart-split-card">
        <div class="smart-split-pitch">
          <p class="kicker">🏆 গ্রুপ ০৫</p>
          <span class="smart-split-icon" aria-hidden="true">🏆</span>
          <h2>গ্রেড, র‍্যাংক ও খেলা</h2>
          <p class="section-sub">কতটা বাংলাদেশ ঘুরেছেন, পয়েন্ট কত, র‍্যাংক কত — খেলতে খেলতেই জেনে নিন।</p>
          <div class="smart-split-chips"><span>🧩 ১৪টি টুল</span><span>✨ সম্পূর্ণ ফ্রি</span></div>
          <a class="smart-split-cta" href="#smart-group-grade-tools">🏆 এই গ্রুপের টুল দেখুন →</a>
        </div>
        <div class="smart-split-tools" id="smart-group-grade-tools">
          <h3>টুল বেছে নিন <span>১৪টি</span></h3>
          <div class="smart-group-grid">
                <a href="smart-tools/bangladesh-rank">🇧🇩 বাংলাদেশ র‍্যাংক<small>গ্রেড, পয়েন্ট ও অবস্থান</small></a>
            <a href="smart-tools/district-certificate">🏅 ৬৪ জেলা সার্টিফিকেট<small>সম্মাননা কার্ড</small></a>
            <a href="smart-tools/my-map-poster">🗺️ আমার ম্যাপ পোস্টার<small>ঘোরা জেলা রঙে ভরুন</small></a>
            <a href="smart-tools/district-passport">🛂 জেলা পাসপোর্ট<small>ঘোরা জেলার স্ট্যাম্প সংগ্রহ</small></a>
            <a href="smart-tools/district-badge-collection">🏅 জেলা ব্যাজ সংগ্রহ<small>ঘোরা জেলার ব্যাজ জমা হবে অ্যাকাউন্টে</small></a>
            <a href="smart-tools/travel-year-calendar">📅 ভ্রমণ বছর ক্যালেন্ডার<small>১২ মাসের ভ্রমণ এক কার্ডে</small></a>
            <a href="smart-tools/travel-year-recap">📅 বছর রিক্যাপ<small>এক বছরের ভ্রমণ এক কার্ডে</small></a>
            <a href="smart-tools/friend-challenge">⚔️ বন্ধু চ্যালেঞ্জ<small>কার গ্রেড বেশি?</small></a>
            <a href="smart-tools/friend-challenge-card">⚔️ চ্যালেঞ্জ কার্ড<small>বন্ধুকে কার্ড পাঠান</small></a>
            <a href="smart-tools/travel-quiz-league">🏆 কুইজ লিগ<small>সাপ্তাহিক পোডিয়াম</small></a>
            <a href="smart-tools/quiz-challenge">⚔️ কুইজ চ্যালেঞ্জ<small>বন্ধু বনাম বন্ধু — ১০ প্রশ্ন, ২ মিনিট</small></a>
            <a href="smart-tools/district-quiz">🧠 জেলা কুইজ<small>ছবি দেখে জেলা চিনুন</small></a>
            <a href="smart-tools/travel-reward">⭐ পয়েন্ট রিওয়ার্ড<small>প্রতিদিন পয়েন্ট জমান</small></a>
            <a href="smart-tools/friend-review">⭐ বন্ধু রিভিউ<small>রেটিং ও মতামত এক জায়গায়</small></a>
              
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section smart-group-section smart-group-friends" id="smart-group-friends" aria-label="বন্ধুদের সঙ্গে">
    <div class="container">
      <div class="smart-split-card smart-split-alt">
        <div class="smart-split-pitch">
          <p class="kicker">👨‍👩‍👧‍👦 গ্রুপ ০৬</p>
          <span class="smart-split-icon" aria-hidden="true">👨‍👩‍👧‍👦</span>
          <h2>বন্ধুদের সঙ্গে</h2>
          <p class="section-sub">বন্ধুদের সঙ্গে একসাথে প্ল্যান করুন, আর ভ্রমণে গিয়ে সবাই সবার অবস্থান দেখুন।</p>
          <div class="smart-split-chips"><span>🧩 ২টি টুল</span><span>✨ সম্পূর্ণ ফ্রি</span></div>
          <a class="smart-split-cta" href="#smart-group-friends-tools">👨‍👩‍👧‍👦 এই গ্রুপের টুল দেখুন →</a>
        </div>
        <div class="smart-split-tools" id="smart-group-friends-tools">
          <h3>টুল বেছে নিন <span>২টি</span></h3>
          <div class="smart-group-grid">
                <a href="smart-tools/group-chat">💬 গ্রুপ চ্যাট<small>বন্ধুদের সঙ্গে ট্রিপের কথা</small></a>
            <a href="smart-tools/friend-location-share">📍 লোকেশন শেয়ার<small>বন্ধুর অবস্থান ম্যাপে</small></a>
              
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section smart-account-section">
    <div class="container">
      <div class="smart-account-strip"><a href="#account-map">🔐 অ্যাকাউন্টে কী কী সেভ থাকে? →</a></div>
    </div>
  </section>
"""


# ===== স্মার্ট টুলসের গ্রুপ (সম্পর্কিত টুল একসাথে) =====
# নতুন টুল যোগ হলে তার id এখানে ঠিক গ্রুপে বসাতে হবে; না বসালে
# শেষ গ্রুপে যাবে আর build-এ সতর্কবার্তা ছাপা হবে।
SMART_GROUPS = [
    ("group-plan", "🧭", "প্ল্যান, রুট ও গাইড",
     "কোথায় যাবেন, কবে যাবেন, কীভাবে যাবেন — যাত্রার আগের সব প্ল্যান একসাথে।",
     ["travel-wishlist", "packing-list", "travel-mood-card", "ai-budget-plan", "route-map", "river-plan",
      "festival-calendar", "local-events", "calendar-share", "trip-note",
      "travel-companion", "crowd-meter", "local-guide", "food-map-tool",
      "voice-guide"],
     [("where-today", "🧭 আজ কোথায় যাব?"), ("planner", "🗺️ ট্রিপ প্ল্যানার"),
      ("map", "🗺️ মানচিত্র")]),
    ("group-weather", "🌦️", "আবহাওয়া, আকাশ ও নিরাপত্তা",
     "যাওয়ার আগে আবহাওয়া দেখুন, সূর্যোদয়-তারা দেখার সময় জানুন, বিপদে SOS।",
     ["weather-alert", "local-weather-report", "sunrise-timer", "star-map",
      "emergency-sos", "offline-map"],
     [("emergency", "🆘 জরুরি নম্বর"), ("public-holidays", "📅 সরকারি ছুটি")]),
    ("group-hotel", "🏨", "হোটেল ও খরচ",
     "থাকার জায়গা বাছুন, বন্ধুদের খরচ ভাগ করুন, বাজেট পেরোলেই খবর পান।",
     ["hotel-compare", "expense-split", "trip-budget-alert"],
     [("hotels", "🏨 হোটেল তালিকা"), ("calculator", "🧮 খরচ ক্যালকুলেটর")]),
    ("group-photo", "📸", "ছবি, কার্ড ও গল্প",
     "নিজের ছবি দিয়ে কার্ড-পোস্টার বানিয়ে ফেসবুকে শেয়ার করুন — ছবি ফোনেই থাকে।",
     ["travel-cinema-card", "photo-caption-card", "my-trip-card", "my-best-photo", "ar-postcard", "photo-poster", "photo-filter", "photo-location-tag",
      "photo-album", "photo-recognize", "photo-contest", "travel-story",
      "weekly-best-story"],
     [("photocard", "🖼️ ফটোকার্ড বানান"), ("gallery", "📸 গ্যালারি")]),
    ("group-grade", "🏆", "গ্রেড, র‍্যাংক ও খেলা",
     "ঘোরা জায়গায় টিক দিলেই গ্রেড — সেখান থেকেই র‍্যাংক, সার্টিফিকেট, ম্যাপ পোস্টার আর রিক্যাপ তৈরি হয়।",
     ["bangladesh-rank", "district-certificate", "my-map-poster", "district-passport",
      "district-badge-collection", "travel-year-calendar", "travel-year-recap", "friend-challenge", "friend-challenge-card",
      "travel-quiz-league", "quiz-challenge", "district-quiz", "travel-reward", "friend-review"],
     [("travel-grade", "🏆 আমার ভ্রমণ গ্রেড"), ("quiz", "🧠 ভ্রমণ কুইজ"),
      ("profile", "👤 আমার প্রোফাইল")]),
    ("group-friends", "👨‍👩‍👧‍👦", "বন্ধুদের সঙ্গে",
     "ট্রিপের কথা আর লাইভ লোকেশন — শুধু আমন্ত্রিত, লগইন করা বন্ধুদের সঙ্গে।",
     ["group-chat", "friend-location-share"],
     [("travel-grade", "👨‍👩‍👧‍👦 গ্রুপ ট্রিপ ও ডায়েরি")]),
]

# প্রতিটা কার্ডের মাথায় ব্যাজ: অ্যাকাউন্টে সেভ / লগইন লাগবে / ফোনে থাকবে / লিংক / লাইভ
SMART_BADGES = {
    "travel-wishlist": ("account", "🔐 লগইন থাকলে অ্যাকাউন্টে সেভ · খরচ আনুমানিক"),
    "packing-list": ("account", "🔐 টিক অ্যাকাউন্টে সেভ (লগইন থাকলে)"),
    "travel-mood-card": ("account", "🔐 সেটিং অ্যাকাউন্টে সেভ (লগইন থাকলে)"),
    "ai-budget-plan": ("free", "🧮 খরচ আনুমানিক — যাওয়ার আগে যাচাই করুন"),
    "route-map": ("free", "🗺️ দূরত্ব-সময় আনুমানিক — যাচাই করুন"),
    "river-plan": ("free", "⛴️ ভাড়া আনুমানিক — ঘাটে যাচাই করুন"),
    "festival-calendar": ("free", "📅 লগইন ছাড়াই চলবে"),
    "local-events": ("free", "🎪 লগইন ছাড়াই চলবে"),
    "calendar-share": ("account", "🔐 অ্যাকাউন্টে সেভ · 🔗 লিংকে বন্ধুদের পাঠান"),
    "trip-note": ("account", "🔐 লগইন থাকলে অ্যাকাউন্টে সেভ"),
    "travel-companion": ("link", "🔗 লিংক পাঠিয়ে বন্ধুর প্ল্যানের সঙ্গে মিল"),
    "crowd-meter": ("free", "👥 আনুমানিক ধারণা — লাইভ তথ্য নয়"),
    "local-guide": ("free", "🧭 লগইন ছাড়াই চলবে"),
    "food-map-tool": ("free", "🍽️ লগইন ছাড়াই চলবে"),
    "voice-guide": ("free", "🎧 লগইন ছাড়াই চলবে"),
    "weather-alert": ("live", "🌐 লাইভ আবহাওয়া · জেলা এই ব্রাউজারে সেভ"),
    "local-weather-report": ("live", "🌐 লাইভ আবহাওয়া (Open-Meteo)"),
    "sunrise-timer": ("phone", "📱 রিমাইন্ডার এই ব্রাউজারে সেভ"),
    "star-map": ("live", "🌐 মেঘের লাইভ পূর্বাভাসসহ"),
    "emergency-sos": ("free", "🆘 লগইন ছাড়াই · এক চাপে ৯৯৯"),
    "offline-map": ("phone", "📱 অফলাইন প্যাক এই ব্রাউজারে সেভ"),
    "hotel-compare": ("free", "🏨 দাম আনুমানিক — বুকের আগে ফোনে যাচাই করুন"),
    "expense-split": ("phone", "📱 হিসাব এই ব্রাউজারে সেভ"),
    "trip-budget-alert": ("account", "🔐 লগইন থাকলে অ্যাকাউন্টে সেভ"),
    "travel-cinema-card": ("account", "🔐 লেখা অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে · খরচ আনুমানিক"),
    "photo-caption-card": ("account", "🔐 সেটিং অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে"),
    "my-trip-card": ("account", "🔐 লেখা অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে · খরচ আনুমানিক"),
    "my-best-photo": ("account", "🔐 ভোট-রেটিং অ্যাকাউন্টে সেভ · 📱 ছবি ফোনেই থাকবে · 🔗 ভোটের লিংক"),
    "ar-postcard": ("phone", "📱 ছবি এই ফোনেই থাকবে"),
    "photo-poster": ("phone", "📱 ছবি এই ফোনেই থাকবে"),
    "photo-filter": ("phone", "📱 ছবি এই ফোনেই থাকবে"),
    "photo-location-tag": ("phone", "📱 ছবি এই ফোনেই থাকবে"),
    "photo-album": ("phone", "📱 ছবি এই ফোনেই থাকবে"),
    "photo-recognize": ("phone", "📱 ছবি এই ফোনেই থাকবে"),
    "photo-contest": ("phone", "📱 ছবি ও ভোট এই ব্রাউজারে থাকে"),
    "travel-story": ("account", "🔐 লেখা অ্যাকাউন্টে সেভ · ছবি ফোনে থাকে"),
    "weekly-best-story": ("account", "🔐 গল্প-ভোট-রেটিং অ্যাকাউন্টে সেভ · 🔗 বন্ধুর গল্প ও ভোট লিংকে আসে"),
    "bangladesh-rank": ("account", "🔐 গ্রেড অ্যাকাউন্ট থেকে · বোর্ডে যোগ দিলে নাম-ছবি-পয়েন্ট সবাই দেখবে"),
    "district-certificate": ("account", "🔐 গ্রেড অ্যাকাউন্ট থেকে তৈরি হয়"),
    "my-map-poster": ("account", "🔐 ঘোরা জেলা অ্যাকাউন্ট থেকে আসে"),
    "district-passport": ("account", "🔐 স্ট্যাম্প অ্যাকাউন্টের ঘোরা জেলা ও গ্রেডের টিক থেকে · নিজের স্ট্যাম্প অ্যাকাউন্টে সেভ"),
    "district-badge-collection": ("account", "🔐 ব্যাজ অ্যাকাউন্টের ঘোরা জেলা ও গ্রেডের টিক থেকে তৈরি"),
    "travel-year-calendar": ("account", "🔐 টিকের তারিখ অ্যাকাউন্ট থেকে · পরিকল্পনা অ্যাকাউন্টে সেভ"),
    "travel-year-recap": ("account", "🔐 টিকের তারিখ অ্যাকাউন্ট থেকে আসে"),
    "friend-challenge": ("link", "🔗 চ্যালেঞ্জ লিংক বন্ধুকে পাঠান"),
    "friend-challenge-card": ("link", "🔗 চ্যালেঞ্জ লিংক বন্ধুকে পাঠান"),
    "travel-quiz-league": ("login", "👤 কুইজে লগইন লাগবে · সেরাদের নাম-ছবি-পয়েন্ট সবাই দেখবে"),
    "quiz-challenge": ("account", "🔐 ইতিহাস অ্যাকাউন্টে সেভ (লগইন থাকলে) · 🔗 চ্যালেঞ্জ লিংক বন্ধুকে পাঠান"),
    "district-quiz": ("account", "🔐 স্কোর অ্যাকাউন্টে সেভ (লগইন থাকলে)"),
    "travel-reward": ("account", "🔐 পয়েন্ট অ্যাকাউন্টে সেভ (লগইন থাকলে)"),
    "friend-review": ("account", "🔐 অ্যাকাউন্টে সেভ · 🔗 লিংকে বন্ধুর রিভিউ যোগ হয়"),
    "group-chat": ("login", "👤 লগইন লাগবে · শুধু আমন্ত্রিত বন্ধুরা"),
    "friend-location-share": ("login", "👤 লগইন + অনুমতি লাগবে · শেয়ার বন্ধ করলেই অবস্থান মুছে যায়"),
}

ACCOUNT_MAP_HTML = """
<section class="account-map" id="account-map" aria-label="আমার অ্যাকাউন্টে কী কী থাকে">
<h2>🔐 আমার অ্যাকাউন্টে কী কী থাকে?</h2>
<p class="account-map-sub">একই অ্যাকাউন্টে সব যুক্ত — লগইন করে যা সেভ করবেন, অন্য ফোনে লগইন করলেও ফিরে পাবেন। লগইন না থাকলে বেশিরভাগ জিনিস শুধু এই ব্রাউজারেই সেভ থাকে।</p>
<div class="account-map-grid">
<div class="account-map-box account-map-save">
<h3>🔐 লগইন থাকলে অ্যাকাউন্টে সেভ</h3>
<ul>
<li><a href="travel-grade">ভ্রমণ গ্রেড</a> — ঘোরা জায়গার টিক, পয়েন্ট, গ্রেড, ব্যাজ ও মাসের চ্যালেঞ্জ</li>
<li><a href="quiz">কুইজের স্কোর</a> ও খেলার ইতিহাস</li>
<li><a href="photocard">কার্ডের হিস্ট্রি</a> — বানানো পোস্টার/কার্ডের তালিকা</li>
<li>ঘোরা জেলা, দেশ ও জেলার ছবি (<a href="profile">প্রোফাইল</a>)</li>
<li>গ্রুপ ট্রিপ, ভ্রমণ ডায়েরির লেখা, রিমাইন্ডার ও ছবি কুইজের স্কোর</li>
<li><a href="smart-tools/travel-reward">রিওয়ার্ড পয়েন্ট</a>, <a href="smart-tools/calendar-share">ক্যালেন্ডার</a>, <a href="smart-tools/trip-budget-alert">বাজেট</a> ও <a href="smart-tools/friend-review">রিভিউ</a></li>
<li><a href="smart-tools/trip-note">ট্রিপ নোট</a> ও <a href="smart-tools/travel-story">ভ্রমণ গল্পের লেখা</a></li>
<li><a href="smart-tools/travel-wishlist">ভ্রমণ উইশলিস্ট</a>, <a href="smart-tools/district-quiz">জেলা কুইজের স্কোর</a> ও <a href="smart-tools/photo-caption-card">ক্যাপশন কার্ডের সেটিং</a></li>
<li><a href="smart-tools/packing-list">প্যাকিং লিস্টের টিক</a>, <a href="smart-tools/my-trip-card">ট্রিপ কার্ডের লেখা</a>, <a href="smart-tools/my-best-photo">সেরা ছবির ভোট-রেটিং</a> ও <a href="smart-tools/weekly-best-story">সপ্তাহের সেরা গল্পের ভোট-রেটিং</a></li>
<li><a href="posts/">সব পোস্টে আমার স্টার রেটিং</a> — এক পোস্টে একটাই, পরে বদলানো/সরানো যায়</li>
<li>র‍্যাংক, সার্টিফিকেট, রিক্যাপ, মুড, ম্যাপ পোস্টার, <a href="smart-tools/district-passport">জেলা পাসপোর্টের</a> স্ট্যাম্প, <a href="smart-tools/district-badge-collection">জেলা ব্যাজ</a> ও <a href="smart-tools/travel-year-calendar">বছর ক্যালেন্ডার</a></li>
<li><a href="smart-tools/travel-cinema-card">ভ্রমণ সিনেমা কার্ডের</a> লেখা (ছবি ফোনেই থাকে)</li>
<li><a href="smart-tools/quiz-challenge">কুইজ চ্যালেঞ্জের</a> নাম ও ইতিহাস — বন্ধুর সঙ্গে স্কোরের হিসাব</li>
</ul>
</div>
<div class="account-map-box account-map-login">
<h3>👤 লগইন লাগবেই</h3>
<ul>
<li><a href="quiz">ভ্রমণ কুইজ</a> খেলা ও স্কোর সেভ</li>
<li><a href="smart-tools/group-chat">বন্ধুদের গ্রুপ চ্যাট</a></li>
<li><a href="smart-tools/friend-location-share">বন্ধুর লোকেশন শেয়ার</a> (অনুমতিসহ)</li>
<li>র‍্যাংক বোর্ড ও <a href="smart-tools/travel-quiz-league">কুইজ লিগে</a> নিজের অবস্থান</li>
<li><a href="posts/">পোস্টে স্টার রেটিং</a> দেওয়া, বদলানো ও সরানো</li>
</ul>
<h3 style="margin-top:16px">🌐 সবাই যা দেখতে পায়</h3>
<ul>
<li>লিডারবোর্ডে শুধু নাম, ছবি, গ্রেড ও পয়েন্ট — <b>ইমেইল কখনো নয়</b></li>
<li>জেলা র‍্যাংকে নাম ওঠে শুধু নিজে যোগ দিলে</li>
<li>পোস্টের গড় রেটিং ও মোট রেটিংয়ের সংখ্যা — কে কত দিয়েছেন তা নয়</li>
</ul>
</div>
<div class="account-map-box account-map-phone">
<h3>📱 শুধু এই ফোনে / ব্রাউজারে</h3>
<ul>
<li>নিজের ছবি — পোস্টার, ফিল্টার, অ্যালবাম, ট্যাগ, সেরা ছবি, গল্প ও ডায়েরির ছবি সার্ভারে যায় না</li>
<li><a href="smart-tools/offline-map">অফলাইন প্যাক</a> ও <a href="smart-tools/photo-contest">ছবি প্রতিযোগিতার</a> ছবি-ভোট</li>
<li><a href="smart-tools/expense-split">খরচ ভাগের</a> হিসাব, আবহাওয়ার জেলা ও সূর্যোদয়ের রিমাইন্ডার</li>
<li>সম্প্রতি দেখা জায়গা ও সেভ করা জায়গা</li>
</ul>
</div>
</div>
<p class="account-map-flow"><b>একটার সঙ্গে আরেকটা যুক্ত:</b> গ্রেডে টিক দিলে → র‍্যাংক, সার্টিফিকেট, ম্যাপ পোস্টার, জেলা পাসপোর্টের স্ট্যাম্প, জেলা ব্যাজ, বছর ক্যালেন্ডার ও রিক্যাপ নিজে নিজে তৈরি হয় · কুইজ খেললে → কুইজ লিগে অবস্থান ও রিওয়ার্ড পয়েন্ট · উইশলিস্টের জায়গা ঘোরা হলে → গ্রেডে টিক ও ব্যাজ · কার্ড বানালে → হিস্ট্রি অ্যাকাউন্টে জমা হয় · ট্রিপ প্ল্যান শেষ হলে → জায়গায় অটো টিক ও ব্যাজ · প্যাকিং শেষ হলে → ট্রিপ কার্ড শেয়ার করে রওনা · সেরা ছবিতে বন্ধুর ভোট এলে → সেরা ছবির কার্ড নিজে নিজে বদলে যায় · ভ্রমণ গল্প লিখলে → সপ্তাহের সেরা গল্পে এনে ভোট নেওয়া যায় · কুইজ চ্যালেঞ্জে বন্ধু ফেরত লিংক পাঠালে → দুজনের স্কোর VS কার্ডে দেখা যায়।</p>
</section>
"""


def _organize_smart_tools(main_html):
    """স্মার্ট টুলসের কার্ডগুলো সম্পর্কিত গ্রুপে সাজায়, গ্রুপ নেভ,
    অ্যাকাউন্ট ম্যাপ ও প্রতিটা কার্ডে অ্যাকাউন্ট ব্যাজ বসায়।"""
    starts = [(m.start(), m.group(1)) for m in
              re.finditer(r'<div class="st-card[^"]*" id="([a-z0-9-]+)">',
                          main_html)]
    if not starts:
        return main_html
    tail_marker = '\n</div>\n<div class="tg-seo"'
    tail_at = main_html.rfind(tail_marker)
    head = main_html[:starts[0][0]]
    tail = main_html[tail_at:] if tail_at != -1 else ""
    cards = {}
    for i, (pos, cid) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else tail_at
        cards[cid] = main_html[pos:end].rstrip() + "\n"
    grouped = [cid for _g in SMART_GROUPS for cid in _g[4]]
    unknown = [cid for cid in cards if cid not in grouped]
    if unknown:
        print(f"smart-tools: গ্রুপে নেই এমন টুল শেষ গ্রুপে গেল: {unknown}")
    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    nav = ['<nav class="st-group-nav" aria-label="টুলের গ্রুপ">']
    for gid, icon, name, _desc, ids, _links in SMART_GROUPS:
        nav.append(f'<a href="#smart-{gid}">{icon} {name} '
                   f'<span>{str(len(ids)).translate(bn)}টি</span></a>')
    nav.append('<a href="#account-map">🔐 অ্যাকাউন্টে কী থাকে?</a></nav>')
    # হিরোর লম্বা চিপ-তালিকার বদলে গ্রুপ চিপ
    chips = ('<div class="st-chips">' + "".join(
        f'<a href="#smart-{gid}">{icon} {name}</a>'
        for gid, icon, name, _d, _i, _l in SMART_GROUPS) +
        '<a href="#account-map">🔐 অ্যাকাউন্টে কী থাকে?</a></div>'
        '<div class="st-search" role="search">'
        '<label class="st-search-label" for="stToolSearch">🔍 টুল খুঁজুন</label>'
        '<input id="stToolSearch" type="search" autocomplete="off" '
        'placeholder="যেমন: প্যাকিং, আবহাওয়া, quiz, কার্ড…" '
        'aria-label="স্মার্ট টুল খুঁজুন">'
        '<p class="st-search-count" id="stSearchCount" aria-live="polite"></p>'
        '</div>')
    head = re.sub(r'<div class="st-chips">.*?</div>', chips, head, count=1,
                  flags=re.S)
    # গ্রুপ নেভের পর ৬টি গ্রুপ শোকেস সেকশন (হোমপেজ থেকে সরানো),
    # তারপর অ্যাকাউন্ট ম্যাপ ও আসল টুলের গ্রিড
    # হাব পেজে শুধু গ্রুপ শোকেস কার্ড — টুল চালু হয় প্রতিটার আলাদা
    # পেজে (/smart-tools/<slug>)। আগে শোকেসের নিচে আবার সব টুল এমবেড
    # ছিল বলে একই টুল দুইবার দেখাত (ডুপ্লিকেট) আর পেজ অনেক ভারী ছিল।
    head = head.replace('<div class="st-grid">',
                        "".join(nav) + '</div></section>' +
                        SMART_GROUPS_SHOWCASE_HTML +
                        '<section class="section"><div class="container">' +
                        ACCOUNT_MAP_HTML, 1)
    # SEO লেখা (tg-seo) থাকে, এমবেড টুলের গ্রিড থাকে না
    seo = tail
    if seo.startswith('\n</div>\n<div class="tg-seo"'):
        seo = '\n<div class="tg-seo"' + seo[len('\n</div>\n<div class="tg-seo"'):]
    # টুল অন/অফ (js/tools-toggle.js): প্রতিটা টুল-লিংকে slug চিহ্ন —
    # অফ থাকলে কার্ড/লিংক লুকায়, পেজ index-এ আগের মতোই থাকে
    return re.sub(r'<a href="smart-tools/([a-z0-9-]+)"',
                  r'<a href="smart-tools/\1" data-tool-slug="\1"',
                  head + seo)


# ===== প্রতিটা স্মার্ট টুলের আলাদা পেজ (/smart-tools/<slug>) =====
# হাব পেজে গ্রুপ অনুযায়ী সব টুল থাকে; প্রতিটা টুলের নিজের পেজে
# সুন্দর হিরো (গ্রুপের রঙ + কক্সবাজারের ছবি) আর সেই টুলটাই চলবে।
TOOL_THEME = {
    "group-plan": "plan", "group-weather": "weather", "group-hotel": "hotel",
    "group-photo": "photo", "group-grade": "grade", "group-friends": "friends",
}


def _tool_card_parts(card):
    """কার্ড থেকে আইকন, নাম, বিবরণ বের করা।"""
    h = re.search(r"<h2>(.*?)</h2>", card, re.S)
    title = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h.group(1))).strip() if h else ""
    parts = title.split(" ", 1)
    icon, name = (parts[0], parts[1]) if len(parts) == 2 else ("✨", title)
    desc = ""
    for attrs, body in re.findall(r"<p([^>]*)>(.*?)</p>", card, re.S):
        if "st-account-badge" in attrs or "st-open-page" in attrs:
            continue
        desc = re.sub(r"\s+", " ", html.unescape(
            re.sub(r"<[^>]+>", "", body))).strip()
        break
    return icon, name, desc


def _tool_page_card(card, tool_ids):
    """হাবের কার্ডকে আলাদা পেজের জন্য সাজানো: হিরোতে নাম/বিবরণ আছে বলে
    কার্ডের h2, ব্যাজ, প্রথম বিবরণ ও 'আলাদা পেজে খুলুন' বাদ; সব
    relative লিংক এক ধাপ উপরে (../) ঠিক করা।"""
    card = re.sub(r'<p class="st-open-page">.*?</p>', "", card, count=1, flags=re.S)
    card = re.sub(r"<h2>.*?</h2>", "<h2>▶ এখনই ব্যবহার করুন</h2>", card,
                  count=1, flags=re.S)
    card = re.sub(r'<p class="st-account-badge[^"]*">.*?</p>', "", card,
                  count=1, flags=re.S)
    # প্রথম বিবরণ অনুচ্ছেদ (হিরোতে আছে)
    def _drop_first(m):
        return "" if "st-" not in m.group(1) and "f5-" not in m.group(1) else m.group(0)
    card = re.sub(r"<p([^>]*)>.*?</p>", _drop_first, card, count=1, flags=re.S)

    def _fix(m):
        attr, url = m.group(1), m.group(2)
        if not url or url.startswith(("http://", "https://", "//", "mailto:",
                                       "tel:", "data:", "javascript:", "/",
                                       "../", "./")):
            return m.group(0)
        if url.startswith("#"):
            frag = url[1:]
            if frag in tool_ids:
                return f'{attr}="../smart-tools/{frag}"'
            if frag == "account-map" or frag.startswith("group-"):
                return f'{attr}="../smart-tools#smart-{frag}"' if frag.startswith("group-") else f'{attr}="../smart-tools#{frag}"'
            return m.group(0)
        return f'{attr}="../{url}"'
    card = re.sub(r'\b(href|src|action)="([^"]*)"', _fix, card)
    return card


def build_tool_pages(main_html, extra_tail):
    """৫৩টি টুলের আলাদা পেজ smart-tools/<slug>.html — সুন্দর হিরোসহ।"""
    starts = [(m.start(), m.group(1)) for m in
              re.finditer(r'<div class="st-card[^"]*" id="([a-z0-9-]+)">',
                          main_html)]
    if not starts:
        return 0
    tail_at = main_html.rfind('\n</div>\n<div class="tg-seo"')
    cards = {}
    for i, (pos, cid) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else tail_at
        cards[cid] = main_html[pos:end].rstrip() + "\n"
    tool_ids = set(cards)
    bn = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    total_bn = str(len(cards)).translate(bn)
    ordered = [(gid, gicon, gname, gdesc, cid, ids, links)
               for gid, gicon, gname, gdesc, ids, links in SMART_GROUPS
               for cid in ids if cid in cards]
    info = {cid: _tool_card_parts(cards[cid]) for cid in cards}
    out_dir = ROOT / "smart-tools"
    out_dir.mkdir(exist_ok=True)
    # মুছে যাওয়া টুলের পুরোনো পেজ সরানো
    for old in out_dir.glob("*.html"):
        if old.stem not in cards:
            old.unlink()
    scripts = extra_tail.replace('src="js/', 'src="../js/')
    try:
        _smap = json.loads((ROOT / "tools" / "smart-tools-script-map.json").read_text(encoding="utf-8"))
    except Exception:
        _smap = {}
    for idx, (gid, gicon, gname, gdesc, cid, ids, links) in enumerate(ordered):
        icon, name, desc = info[cid]
        badge = SMART_BADGES.get(cid, ("free", ""))[1]
        theme = TOOL_THEME.get(gid, "plan")
        related = [o for o in ids if o != cid and o in cards][:6]
        rel_cards = "".join(
            f'<a class="tool-related-card" href="{o}" data-tool-slug="{o}">'
            f'<span class="tool-related-icon">{info[o][0]}</span>'
            f'<strong>{html.escape(info[o][1])}</strong>'
            f'<small>{html.escape(info[o][2][:80])}…</small></a>'
            for o in related)
        prev_cid = ordered[idx - 1][4] if idx > 0 else None
        next_cid = ordered[idx + 1][4] if idx + 1 < len(ordered) else None
        prev_next = ""
        if prev_cid:
            prev_next += (f'<a class="tool-prevnext-link" href="{prev_cid}" '
                          f'data-tool-slug="{prev_cid}">'
                          f'← আগের টুল: {html.escape(info[prev_cid][1])}</a>')
        if next_cid:
            prev_next += (f'<a class="tool-prevnext-link tool-next" '
                          f'href="{next_cid}" data-tool-slug="{next_cid}">'
                          f'পরের টুল: {html.escape(info[next_cid][1])} →</a>')
        group_links = " · ".join(
            f'<a href="../{href}">{label} →</a>' for href, label in links)
        hero_desc = desc if len(desc) <= 320 else desc[:317].rsplit(" ", 1)[0] + "…"
        main = f"""
<section class="tool-hero tool-theme-{theme}">
<img class="tool-hero-img" src="../images/home-cover.jpg" alt="কক্সবাজার সমুদ্র সৈকত" width="1200" height="630">
<div class="container tool-hero-in">
<p class="breadcrumb"><a href="../">হোম</a> › <a href="../smart-tools">স্মার্ট ভ্রমণ টুলস</a> › <a href="../smart-tools#smart-{gid}">{gicon} {html.escape(gname)}</a></p>
<div class="tool-hero-top"><span class="tool-hero-icon" aria-hidden="true">{icon}</span>
<div><p class="tool-hero-group">{gicon} {html.escape(gname)}</p>
<h1>{html.escape(name)}</h1></div></div>
<p class="tool-hero-sub">{html.escape(hero_desc)}</p>
<div class="tool-hero-chips"><span>✨ {total_bn}টি স্মার্ট টুলের একটি</span><span>🆓 সম্পূর্ণ ফ্রি</span>{f'<span>{html.escape(badge)}</span>' if badge else ''}</div>
<div class="tool-hero-actions"><a class="tool-hero-cta" href="#{cid}">▶ টুলটি ব্যবহার করুন</a>
<a class="tool-hero-ghost" href="../smart-tools">✨ সব স্মার্ট টুলস</a></div>
</div>
<span class="tool-hero-place">কক্সবাজার</span>
</section>
<section class="section tool-page-section" data-tool-page="{cid}"><div class="container tool-page-wrap">
{_tool_page_card(cards[cid], tool_ids)}
<div class="tool-related">
<h2>{gicon} {html.escape(gname)} — আরও টুল</h2>
<p>{html.escape(gdesc)}</p>
<div class="tool-related-grid">{rel_cards}</div>
<p class="tool-related-links">সম্পর্কিত: {group_links} · <a href="../smart-tools#smart-{gid}">এই গ্রুপের সব টুল →</a> · <a href="../smart-tools#account-map">🔐 অ্যাকাউন্টে কী থাকে?</a></p>
</div>
<nav class="tool-prevnext" aria-label="আগের ও পরের টুল">{prev_next}</nav>
</div></section>
"""
        meta_desc = desc if len(desc) <= 155 else desc[:152].rsplit(" ", 1)[0] + "…"
        _seo_overrides = {
            "local-weather-report": ("আজকের আবহাওয়া: ৬৪ জেলার বৃষ্টি, তাপমাত্রা, পূর্বাভাস", "আজ ও আগামী ১৫ দিনের আবহাওয়া — ৬৪ জেলার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস ও সূর্যোদয়-সূর্যাস্ত। পূর্বাভাস বদলাতে পারে, বের হওয়ার আগে যাচাই করুন।"),
            "weather-alert": ("বাংলাদেশের আবহাওয়া সতর্কতা: বৃষ্টি ও ঝড়ের খবর", "ভ্রমণের আগে জেলা অনুযায়ী বৃষ্টি, ঝড় ও তাপমাত্রার সতর্কতা দেখুন — পূর্বাভাস বদলাতে পারে, বের হওয়ার আগে সর্বশেষ খবর যাচাই করুন।"),
        }
        _seo_title, meta_desc = _seo_overrides.get(cid, (f"{name} — স্মার্ট ভ্রমণ টুলস", meta_desc))
        page = shell(_seo_title, meta_desc, main,
                     prefix="../", current="smart-tools",
                     canonical=f"{SITE}/smart-tools/{cid}", og_type="website",
                     image=f"{SITE}/images/home-cover.jpg",
                     keywords=[name, "স্মার্ট ভ্রমণ টুলস", gname,
                               cid.replace("-", " ") + " bangladesh"],
                     jsonld=[{"@context": "https://schema.org",
                              "@type": "WebApplication", "name": name,
                              "url": f"{SITE}/smart-tools/{cid}",
                              "inLanguage": "bn",
                              "applicationCategory": "TravelApplication",
                              "operatingSystem": "Web",
                              "description": meta_desc, "publisher": ORG,
                              "offers": {"@type": "Offer", "price": "0",
                                         "priceCurrency": "BDT"}},
                             breadcrumb_ld([("হোম", SITE + "/"),
                                            ("স্মার্ট ভ্রমণ টুলস", f"{SITE}/smart-tools"),
                                            (name, f"{SITE}/smart-tools/{cid}")])],
                     extra_tail=("".join(f'<script src="../js/{x}?v=20261222tokenkeep" defer></script>' for x in _smap.get(cid, [])) or scripts))
        (out_dir / f"{cid}.html").write_text(page, encoding="utf-8")
    # অ্যাডমিনের "টুলস অন/অফ" ট্যাবের তালিকা — SMART_GROUPS + কার্ডের
    # নাম থেকেই তৈরি, হাতে আলাদা তালিকা রাখতে হয় না
    _list = [{"id": gid, "icon": gicon, "name": gname,
              "tools": [{"slug": cid, "icon": info[cid][0],
                         "name": info[cid][1]}
                        for cid in ids if cid in cards]}
             for gid, gicon, gname, _gdesc, ids, _links in SMART_GROUPS]
    (ROOT / "js" / "smart-tools-list.js").write_text(
        "// স্মার্ট টুলের তালিকা (গ্রুপ অনুযায়ী) — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.SMART_TOOLS_LIST = " +
        json.dumps(_list, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print(f"tool pages: {len(ordered)} under smart-tools/")
    return len(ordered)


def build_smart_tools(posts):
    """স্মার্ট ভ্রমণ টুলস (/smart-tools): AR পোস্টকার্ড, ভয়েস গাইড,
    অফলাইন ম্যাপ/প্যাক, খাবার ম্যাপ ও ছবি থেকে জায়গা চেনা।
    ডেটা js/smart-tools-data.js (সাইটের দর্শনীয় পোস্ট থেকে);
    কাজ js/smart-tools.js-এ, সব ব্রাউজারেই চলে।"""
    # অডিট ঠিক: টুলের JS এক bundle-এ (আগে ১৫+ আলাদা script ছিল);
    # ডেটা ফাইলগুলো আলাদা থাকে, bundle সব ডেটার পরে লোড হয়।
    _bundle_parts = ["smart-tools.js"] + [
        f"future{n}-tools.js" for n in (5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20)]
    _bundle = ["// Smart Tools bundle — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না"]
    for _name in _bundle_parts:
        _f = ROOT / "js" / _name
        if _f.exists():
            _bundle.append(f"\n/* ==== js/{_name} ==== */\n" + _f.read_text(encoding="utf-8"))
    (ROOT / "js" / "smart-tools-bundle.js").write_text("\n".join(_bundle), encoding="utf-8")
    places = []
    for post in posts or []:
        district = re.sub(r"\s*\(.*?\)\s*$", "", post.get("district", "")).strip()
        if post.get("category") != "দর্শনীয় স্থান" or district not in DISTRICT_DIVISION:
            continue
        cover = card_img_url(post["cover"]) if post.get("cover") and not post["cover"].lower().split("?")[0].endswith(".svg") else ""
        desc = re.sub(r"\s+", " ", strip_md_links(post.get("description", ""))).strip()
        body = re.sub(r"\s+", " ", strip_md(post.get("body", ""))).strip()
        places.append({
            "slug": post["slug"],
            "name": re.sub(r"\s+বন্ধ$", "", _quiz_place_name(post["title"])) or post["title"],
            "district": district,
            "districtSlug": DISTRICT_SLUG.get(district, ""),
            "division": DISTRICT_DIVISION[district],
            "desc": desc[:220],
            # voice-এ desc আবার নয় (js/smart-tools.js desc+voice মিলিয়ে পড়ে)
            "voice": body[:650],
            "img": cover or "",
            "credit": strip_md_links(post.get("cover_credit", "")) if cover else "",
        })
    places.sort(key=lambda x: (x["district"], x["name"]))
    # Future5: জেলার স্থানাঙ্ক (আবহাওয়া) js/weather.js থেকে, হোটেলের
    # হালকা তালিকা (তুলনার জন্য) js/hotels-data.js থেকে — আসল ডেটাই,
    # নতুন দাম/রেটিং বানানো হয় না।
    _coords = {}
    _weather = ROOT / "js" / "weather.js"
    if _weather.exists():
        for _m in re.finditer(r'\["([^"]+)",\s*"[a-z-]+",\s*([0-9.]+),\s*([0-9.]+)\]',
                              _weather.read_text(encoding="utf-8")):
            if _m.group(1) in DISTRICT_DIVISION:
                _coords[_m.group(1)] = [float(_m.group(2)), float(_m.group(3))]
    districts = [{"name": d, "slug": DISTRICT_SLUG.get(d, ""),
                  "division": DISTRICT_DIVISION[d],
                  "lat": (_coords.get(d) or [None, None])[0],
                  "lng": (_coords.get(d) or [None, None])[1]}
                 for d in DISTRICT_DIVISION]
    hotels = []
    _hotel_js = ROOT / "js" / "hotels-data.js"
    if _hotel_js.exists():
        try:
            _txt = _hotel_js.read_text(encoding="utf-8")
            _arr = json.loads(_txt[_txt.index("["):_txt.rindex("]") + 1])
            for h in _arr:
                hotels.append({
                    "n": h.get("name", ""), "d": h.get("district", ""),
                    "a": h.get("area", ""), "p": h.get("price", ""),
                    "pm": h.get("priceMin"), "px": h.get("priceMax"),
                    "s": h.get("star"), "t": h.get("tel", ""),
                    "ph": h.get("phone", ""), "ty": h.get("type", "")})
        except Exception as _e:
            print(f"smart-tools hotels parse failed: {_e}")
    # Future6: নদী ভ্রমণ প্ল্যানের রুট সাইটের নিজের লঞ্চ পেজ (launch.html)
    # থেকেই পড়া হয় — ভাড়া/সময় নতুন করে বানানো হয় না।
    river_routes = []
    _launch = ROOT / "launch.html"
    if _launch.exists():
        _lt = _launch.read_text(encoding="utf-8")
        for _m in re.finditer(
                r'<article class="info-card" data-type="(day|night)"[^>]*>(.*?)</article>',
                _lt, re.S):
            _card = _m.group(2)
            def _txt(pat, _c=_card):
                _mm = re.search(pat, _c, re.S)
                return re.sub(r"\s+", " ",
                              re.sub(r"<[^>]+>", "", _mm.group(1))).strip() if _mm else ""
            _facts = {}
            for _dt, _dd in re.findall(r"<dt>(.*?)</dt>\s*<dd>(.*?)</dd>",
                                       _card, re.S):
                _facts[re.sub(r"<[^>]+>", "", _dt).strip()] = re.sub(
                    r"\s+", " ", re.sub(r"<[^>]+>", "", _dd)).strip()
            river_routes.append({
                "type": _m.group(1),
                "title": _txt(r"<h3>(.*?)</h3>"),
                "ghat": _txt(r'class="info-sub">(.*?)</p>').replace(
                    "নামার ঘাট:", "").strip(),
                "from": _facts.get("ছাড়ার জায়গা", ""),
                "depart": _facts.get("সাধারণত ছাড়ে", ""),
                "duration": _facts.get("সময় লাগে", ""),
                "deck": _facts.get("ডেক ভাড়া", ""),
                "cabin": _facts.get("কেবিন ভাড়া", ""),
                "note": _txt(r'class="info-note">(.*?)</p>'),
            })
    (ROOT / "js" / "smart-tools-data.js").write_text(
        "// স্মার্ট ভ্রমণ টুলসের ডেটা — tools/build_posts.py দিয়ে সাইটের পোস্ট থেকে তৈরি, হাতে বদলাবেন না\n"
        "window.SMART_TOOLS = " + json.dumps(
            {"places": places, "districts": districts, "hotels": hotels,
             "riverRoutes": river_routes},
            ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    try:
        import split_smart_tools_data; split_smart_tools_data.main()
    except Exception as e:
        print('smart-tools split skipped:', e)
    bn_digits = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    total_bn = str(len(places)).translate(bn_digits)
    title = "স্মার্ট ভ্রমণ টুলস — কুইজ চ্যালেঞ্জ, সিনেমা কার্ড, জেলা ব্যাজ"
    desc = ("বন্ধুকে কুইজ চ্যালেঞ্জ পাঠান — একই ১০ প্রশ্নে কে বেশি জানে বাংলাদেশ, নিজের ছবিতে ভ্রমণ সিনেমা কার্ড বানান, ঘোরা জেলার ব্যাজ সংগ্রহ করুন, ১২ মাসের ভ্রমণ বছর ক্যালেন্ডার শেয়ার করুন, জেলা পাসপোর্টে স্ট্যাম্প জমান, "
            "সাপ্তাহিক কুইজ লিগের পোডিয়াম, আমার ম্যাপ "
            "পোস্টার, বাংলাদেশ র‍্যাংক, ৬৪ জেলা সার্টিফিকেট, রুট ম্যাপ, "
            "AR পোস্টকার্ড, ভয়েস গাইড আর জরুরি SOS — সব ফ্রি।")
    main_html = f"""
<section class="st-hero"><div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › স্মার্ট ভ্রমণ টুলস</p>
<h1>স্মার্ট ভ্রমণ টুলস</h1>
<p class="st-hero-sub">ভ্রমণের আগে-পরে দরকারি ৫৩টি ফ্রি টুল এক জায়গায় — প্ল্যান, আবহাওয়া, হোটেলের খরচ, ছবির কার্ড, গ্রেড-র‍্যাংক আর বন্ধুদের সঙ্গে খেলা। পছন্দের টুলে চাপ দিলেই তার নিজের পেজে খুলবে। লগইন করলে গ্রেড, স্কোর আর কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকবে; নিজের ছবি ফোনেই থাকবে, আপলোড হয় না।</p>
<div class="st-chips"><span>📸 AR পোস্টকার্ড</span><span>🎧 ভয়েস গাইড</span><span>🗺️ অফলাইন ম্যাপ</span><span>🍽️ খাবার ম্যাপ</span><span>🔍 ছবি থেকে জায়গা</span><span>🌦️ আবহাওয়া অ্যালার্ট</span><span>🏨 হোটেল তুলনা</span><span>🧮 খরচ ভাগ</span><span>🆘 জরুরি SOS</span><span>🧭 স্থানীয় গাইড</span><span>🌅 সূর্যোদয় টাইমার</span><span>🔭 তারা ম্যাপ</span><span>⛴️ নদী প্ল্যান</span><span>🎉 উৎসব ক্যালেন্ডার</span><span>📸 ছবি প্রতিযোগিতা</span><span>🤖 বাজেট প্ল্যান</span><span>👥 ভিড় মিটার</span><span>🎪 স্থানীয় ইভেন্ট</span><span>🎨 ছবি ফিল্টার</span><span>🧑‍🤝‍🧑 ভ্রমণ সঙ্গী</span><span>💬 গ্রুপ চ্যাট</span><span>⭐ পয়েন্ট রিওয়ার্ড</span><span>📅 ক্যালেন্ডার শেয়ার</span><span>🌦️ আবহাওয়া রিপোর্ট</span><span>📍 লোকেশন ট্যাগ</span><span>🔔 বাজেট অ্যালার্ট</span><span>⭐ বন্ধু রিভিউ</span><span>🇧🇩 বাংলাদেশ র‍্যাংক</span><span>⚔️ চ্যালেঞ্জ কার্ড</span><span>🏅 ৬৪ জেলা সার্টিফিকেট</span><span>📅 বছর রিক্যাপ</span><span>🖼️ ছবি থেকে পোস্টার</span><span>🌊 ভ্রমণ মুড কার্ড</span><span>🏆 কুইজ লিগ</span><span>🗺️ আমার ম্যাপ পোস্টার</span></div>
</div></section>
<section class="section"><div class="container">
<div class="st-grid">

<div class="st-card st-card-wide" id="ar-postcard">
<h2>📸 এআর পোস্টকার্ড</h2>
<p>জায়গা বেছে ক্যামেরা চালু করুন — পর্দায় জায়গার নাম, লোকেশন আর ছোট গল্প ভেসে উঠবে। ক্যামেরা না থাকলে ছবি আপলোড করুন। ছবি সার্ভারে যায় না।</p>
<label>জায়গা বেছে নিন<select id="stArPlace" aria-label="AR পোস্টকার্ডের জায়গা"></select></label>
<div class="st-ar-stage">
<video id="stArVideo" playsinline muted hidden aria-label="ক্যামেরার ছবি"></video>
<img id="stArPhoto" alt="আপলোড করা ছবি" hidden>
<div class="st-ar-overlay" id="stArOverlay"></div>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-blue" id="stArStart">📷 ক্যামেরা চালু করুন</button>
<button type="button" class="st-btn" id="stArStop">ক্যামেরা বন্ধ</button>
<button type="button" class="st-btn st-btn-main" id="stArDownload">⬇️ কার্ড ডাউনলোড / শেয়ার</button>
</div>
<label>অথবা ছবি আপলোড করুন<input type="file" id="stArUpload" accept="image/*"></label>
<p class="st-status" id="stArStatus" aria-live="polite"></p>
</div>

<div class="st-card" id="voice-guide">
<h2>🎧 ভয়েস গাইড</h2>
<p>জায়গা বেছে শুনুন — গাইডের সারাংশ বাংলায় পড়ে শোনাবে। হাঁটতে হাঁটতে শোনার জন্য।</p>
<label>জায়গা বেছে নিন<select id="stVoicePlace" aria-label="ভয়েস গাইডের জায়গা"></select></label>
<label>গতি<select id="stVoiceRate" aria-label="ভয়েসের গতি">
<option value="0.8">ধীরে</option><option value="0.95" selected>স্বাভাবিক</option><option value="1.15">একটু দ্রুত</option>
</select></label>
<div class="st-voice-text" id="stVoiceText"></div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="stVoicePlay">▶️ শুনুন</button>
<button type="button" class="st-btn" id="stVoicePause">⏸️ থামান</button>
<button type="button" class="st-btn" id="stVoiceStop">⏹️ বন্ধ</button>
</div>
<p><a class="text-link" id="stVoiceGuide" href="explore">গাইড পড়ুন →</a></p>
<p class="st-status" id="stVoiceStatus" aria-live="polite"></p>
<p class="st-note">শোনা হবে ডিভাইসের বাংলা ভয়েসে। বাংলা ভয়েস না থাকলে ভুল উচ্চারণে পড়া হবে না — ফোনের সেটিংসে বাংলা ভয়েস যোগ করার উপায় জানিয়ে দেওয়া হবে, ততক্ষণ লেখাটা পড়ে নিতে পারবেন।</p>
</div>

<div class="st-card" id="offline-map">
<h2>🗺️ অফলাইন ম্যাপ</h2>
<p>যাওয়ার আগে জেলা বেছে অফলাইন প্যাক সেভ করে রাখুন — জেলা গাইড, জায়গার গাইড, ম্যাপ, খাবার ম্যাপ ও জরুরি নম্বর ইন্টারনেট ছাড়াই এই ব্রাউজারে খুলবে।</p>
<label>জেলা বেছে নিন<select id="stOfflineDistrict" aria-label="অফলাইন প্যাকের জেলা"></select></label>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="stOfflineSave">⬇️ অফলাইনে সেভ করুন</button>
<button type="button" class="st-btn" id="stOfflinePack">📦 প্যাক ফাইল ডাউনলোড</button>
<button type="button" class="st-btn" id="stOfflineClear">সেভ মুছুন</button>
</div>
<p class="st-status" id="stOfflineStatus" aria-live="polite"></p>
<p><a class="text-link" href="map">🗺️ পুরো মানচিত্র খুলুন →</a></p>
<p class="st-note">ব্রাউজারের ডেটা মুছলে অফলাইন সেভও মুছে যাবে। যাত্রার আগে সর্বশেষ তথ্য যাচাই করে নিন।</p>
</div>

<div class="st-card" id="food-map-tool">
<h2>🍽️ স্থানীয় খাবার ম্যাপ</h2>
<p>জেলা বাছলেই সেই জেলার বিখ্যাত খাবার, কোথায় পাবেন আর কোন মৌসুমে ভালো — সঙ্গে জিআই পণ্যের চিহ্ন।</p>
<label>জেলা বেছে নিন<select id="stFoodDistrict" aria-label="খাবারের জেলা"></select></label>
<div class="st-food-result" id="stFoodResult"></div>
<p><a class="text-link" href="food-map">🍽️ মানচিত্রে সব জেলার খাবার দেখুন →</a> · <a class="text-link" href="food">খাবারের তালিকা →</a></p>
</div>

<div class="st-card" id="photo-recognize">
<h2>🔍 ছবি থেকে জায়গা চেনা</h2>
<p>জায়গার ছবি আপলোড করুন — সাইটের {total_bn}টি জায়গার ছবির সঙ্গে মিলিয়ে সবচেয়ে কাছাকাছি জায়গাগুলো সাজেশন দেবে, গাইডের লিংকসহ। ছবি আপনার ফোনেই থাকবে।</p>
<label>ছবি আপলোড করুন<input type="file" id="stPhotoUpload" accept="image/*"></label>
<img class="st-photo-preview" id="stPhotoPreview" alt="আপলোড করা ছবির প্রিভিউ" hidden>
<p class="st-status" id="stPhotoStatus" aria-live="polite"></p>
<div id="stPhotoResult"></div>
</div>

<div class="st-card st-card-wide" id="weather-alert">
<h2>🌦️ লাইভ আবহাওয়া অ্যালার্ট</h2>
<p>জেলা বাছলেই এখনকার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস আর আজ-কালকের সতর্কতা — যাওয়ার আগে দেখে নিন। তথ্য Open-Meteo থেকে, জেলা সদরের আনুমানিক হিসাব।</p>
<label>জেলা বেছে নিন<select id="f5WeatherDistrict" aria-label="আবহাওয়ার জেলা"></select></label>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f5WeatherBtn">🌦️ আবহাওয়া দেখুন</button>
<button type="button" class="st-btn st-btn-blue" id="f5WeatherNotify">🔔 অ্যালার্ট চালু করুন</button>
</div>
<div id="f5WeatherResult" aria-live="polite"></div>
<p class="st-note">অ্যালার্ট চালু থাকলে এই পেজ খুললেই বেছে রাখা জেলার বৃষ্টি/ঝড়ের সতর্কতা দেখাবে (ব্রাউজারে সেভ থাকে)। সমুদ্র/নদীতে যাওয়ার আগে আবহাওয়া অধিদপ্তর ও স্থানীয় নির্দেশনা অবশ্যই যাচাই করুন।</p>
</div>

<div class="st-card st-card-wide" id="hotel-compare">
<h2>🏨 হোটেল দাম তুলনা</h2>
<p>জেলা ও বাজেট বেছে হোটেল দেখুন, পছন্দের সর্বোচ্চ ৩টা যোগ করে পাশাপাশি তুলনা করুন — দাম, এলাকা, ফোন আর ম্যাপ একসাথে।</p>
<div class="f5-row">
<label>জেলা বেছে নিন<select id="f5HotelDistrict" aria-label="হোটেলের জেলা"></select></label>
<label>সর্বোচ্চ বাজেট (প্রতি রাত)<select id="f5HotelBudget" aria-label="হোটেলের বাজেট">
<option value="">যেকোনো বাজেট</option><option value="2000">৳২,০০০ পর্যন্ত</option>
<option value="4000">৳৪,০০০ পর্যন্ত</option><option value="7000">৳৭,০০০ পর্যন্ত</option>
<option value="12000">৳১২,০০০ পর্যন্ত</option></select></label>
<label>সাজান<select id="f5HotelSort" aria-label="হোটেল সাজানো">
<option value="low">কম দাম আগে</option><option value="high">বেশি দাম আগে</option>
<option value="star">স্টার বেশি আগে</option></select></label>
</div>
<div id="f5HotelList" aria-live="polite"></div>
<div id="f5HotelCompare"></div>
<p class="st-note">দাম আনুমানিক ও মৌসুম অনুযায়ী বদলায় — বুক করার আগে ফোনে যাচাই করে নিন। সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ; সেখানকার হোটেলে এখন বুক/টাকা দেবেন না। সব হোটেল দেখতে <a href="hotels">হোটেল ও রিসোর্ট</a> পেজে যান।</p>
</div>

<div class="st-card" id="expense-split">
<h2>🧮 খরচ ভাগ ক্যালকুলেটর</h2>
<p>কে কত টাকা দিয়েছেন লিখুন — মোট খরচ, জনপ্রতি ভাগ আর কে কাকে কত দেবেন, হিসাব নিজে নিজে হবে।</p>
<div id="f5ExpenseRows"></div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-blue" id="f5ExpenseAdd">＋ আরেকজন যোগ করুন</button>
<button type="button" class="st-btn" id="f5ExpenseCopy">📋 হিসাব কপি করুন</button>
</div>
<div id="f5ExpenseResult" aria-live="polite"></div>
<p class="st-note">হিসাব এই ব্রাউজারেই সেভ থাকে, সার্ভারে যায় না।</p>
</div>

<div class="st-card st-card-sos" id="emergency-sos">
<h2>🆘 জরুরি SOS</h2>
<p>বিপদে এক চাপে ৯৯৯-এ কল করুন, নিজের লোকেশন পাঠান আর কাছের হাসপাতাল খুঁজুন — জরুরি মুহূর্তে দ্রুত সাহায্যের জন্য।</p>
<div class="f5-sos-grid">
<a class="f5-sos-main" href="tel:999">📞 ৯৯৯<br><small>পুলিশ · ফায়ার · অ্যাম্বুলেন্স</small></a>
<a class="f5-sos-btn" href="tel:102">🚒 ফায়ার ১০২</a>
<a class="f5-sos-btn" href="tel:+8801320222222">👮 ট্যুরিস্ট পুলিশ</a>
<button type="button" class="f5-sos-btn" id="f5SosLocation">📍 লোকেশন পাঠান</button>
<a class="f5-sos-btn" id="f5SosHospital" href="https://www.google.com/maps/search/hospital+near+me" target="_blank" rel="noopener">🏥 কাছের হাসপাতাল</a>
</div>
<label>জেলার পুলিশ সুপার (এসপি) কার্যালয়<select id="f5SosDistrict" aria-label="SOS জেলা"></select></label>
<div id="f5SosResult" aria-live="polite"></div>
<p class="st-note">লোকেশন শুধু আপনি পাঠালেই যাবে — আমরা সেভ রাখি না। সব জরুরি নম্বর দেখতে <a href="emergency">জরুরি নম্বর</a> পেজে যান।</p>
</div>

<div class="st-card st-card-wide" id="local-guide">
<h2>🧭 স্থানীয় গাইড খোঁজা</h2>
<p>জেলা বাছলেই সেই জেলার গাইড, দর্শনীয় জায়গা, হোটেল আর খাবারের লিংক একসাথে — সঙ্গে গাইড নেওয়ার আগে যাচাইয়ের তালিকা।</p>
<label>জেলা বেছে নিন<select id="f5GuideDistrict" aria-label="গাইডের জেলা"></select></label>
<div id="f5GuideResult" aria-live="polite"></div>
<p class="st-note">আমরা এখনো যাচাই করা ব্যক্তিগত গাইডের তালিকা প্রকাশ করিনি — তাই কারো নাম/রেটিং বানিয়ে দেখাই না। গাইড নিলে পরিচয়, মোট খরচ ও সময় আগেই লিখিতভাবে ঠিক করুন, অগ্রিম টাকা সাবধানে দিন। আপনি স্থানীয় গাইড হলে বা গাইড খুঁজলে <a href="submit">তথ্য পাঠান</a> থেকে জানান — যাচাইয়ের পর তালিকায় যোগ করা হবে।</p>
</div>


<div class="st-card st-card-wide" id="sunrise-timer">
<h2>🌅 সূর্যোদয় টাইমার</h2>
<p>জেলা ও তারিখ বাছলেই সূর্যোদয়-সূর্যাস্তের আনুমানিক সময়, গোল্ডেন আওয়ার আর লাইভ কাউন্টডাউন — ছবি তোলার সেরা মুহূর্ত মিস হবে না।</p>
<div class="f6-row">
<label>জেলা বেছে নিন<select id="f6SunDistrict" aria-label="সূর্যোদয়ের জেলা"></select></label>
<label>তারিখ<input type="date" id="f6SunDate" aria-label="সূর্যোদয়ের তারিখ"></label>
</div>
<div class="f6-chips" aria-label="সূর্যোদয় দেখার জনপ্রিয় জায়গা">
<button type="button" class="f6-chip" data-f6-sun-spot="পটুয়াখালী">🌅 কুয়াকাটা</button>
<button type="button" class="f6-chip" data-f6-sun-spot="কক্সবাজার">🏖️ কক্সবাজার ও সেন্ট মার্টিন</button>
<button type="button" class="f6-chip" data-f6-sun-spot="সুনামগঞ্জ">🛶 টাঙ্গুয়ার হাওর</button>
<button type="button" class="f6-chip" data-f6-sun-spot="চট্টগ্রাম">⚓ পতেঙ্গা</button>
<button type="button" class="f6-chip" data-f6-sun-spot="বাগেরহাট">🌿 সুন্দরবন</button>
</div>
<div id="f6SunResult" aria-live="polite"></div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f6SunRemind">🔔 সূর্যোদয়ের রিমাইন্ডার দিন</button>
</div>
<p class="st-status" id="f6SunStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="star-map">
<h2>🔭 তারা দেখার ম্যাপ</h2>
<p>কোন রাতে তারা সবচেয়ে ভালো দেখা যাবে? চাঁদের আলো, মেঘের পূর্বাভাস আর এই মাসে আকাশে কোন নক্ষত্র থাকবে — একসাথে দেখুন।</p>
<div class="f6-row">
<label>জেলা বেছে নিন<select id="f6StarDistrict" aria-label="তারা দেখার জেলা"></select></label>
<label>রাতের তারিখ<input type="date" id="f6StarDate" aria-label="তারা দেখার তারিখ"></label>
</div>
<canvas class="f6-star-canvas" id="f6StarCanvas" width="1200" height="520" aria-label="রাতের আকাশের নমুনা ছবি"></canvas>
<div id="f6StarResult" aria-live="polite"></div>
<p class="st-note">তারা দেখার ভালো জায়গা: সেন্ট মার্টিন, টাঙ্গুয়ার হাওর, নিঝুম দ্বীপ, কুয়াকাটা, সুন্দরবনের আশপাশ — শহরের আলো থেকে যত দূরে, তত ভালো।</p>
</div>

<div class="st-card st-card-wide" id="river-plan">
<h2>⛴️ নদী ভ্রমণ প্ল্যান</h2>
<p>লঞ্চের রুট বেছে ধাপে ধাপে পুরো প্ল্যান বানান — ঘাট, ছাড়ার সময়, যাত্রার সময় আর আনুমানিক খরচসহ। তথ্য সাইটের লঞ্চ পেজ থেকেই আসে।</p>
<div class="f6-row">
<label>রুট বেছে নিন<select id="f6RiverRoute" aria-label="নদীপথের রুট"></select></label>
<label>কতজন যাবেন<input type="number" id="f6RiverPersons" min="1" max="50" value="2" aria-label="যাত্রীর সংখ্যা"></label>
</div>
<label>কীভাবে যাবেন<select id="f6RiverClass" aria-label="ডেক না কেবিন">
<option value="deck">ডেক</option><option value="cabin">কেবিন</option>
</select></label>
<div id="f6RiverResult" aria-live="polite"></div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f6RiverCopy">📋 প্ল্যান কপি করে বন্ধুদের পাঠান</button>
</div>
<p class="st-status" id="f6RiverStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="festival-calendar">
<h2>🎉 উৎসব ক্যালেন্ডার</h2>
<p>পহেলা বৈশাখ, ঈদ, শীতের ছুটি আর সরকারি ছুটি একসাথে — পরের ছুটির কাউন্টডাউন আর লম্বা ছুটির প্ল্যানসহ।</p>
<div class="f6-chips" aria-label="ছুটির ফিল্টার">
<button type="button" class="f6-chip f6-chip-on" data-f6-fest="all">সব ছুটি</button>
<button type="button" class="f6-chip" data-f6-fest="long">🏖️ লম্বা ছুটি</button>
<button type="button" class="f6-chip" data-f6-fest="fest">🎉 শুধু উৎসব</button>
</div>
<div id="f6FestResult" aria-live="polite"></div>
</div>

<div class="st-card st-card-wide" id="photo-contest">
<h2>📸 ছবি প্রতিযোগিতা</h2>
<p>প্রতি সপ্তাহে নতুন থিম — নিজের সেরা ভ্রমণের ছবি জমা দিন, ভোট দিন, আর শেয়ার কার্ড বানিয়ে ফেসবুকে পোস্ট করুন।</p>
<p class="f6-contest-theme" id="f6ContestTheme"></p>
<label>ছবি বেছে নিন<input type="file" id="f6ContestUpload" accept="image/*"></label>
<img class="st-photo-preview" id="f6ContestPreview" alt="প্রতিযোগিতার ছবির প্রিভিউ" hidden>
<div class="f6-row">
<label>আপনার নাম<input type="text" id="f6ContestName" placeholder="যেমন: ইমন" aria-label="আপনার নাম"></label>
<label>জায়গার নাম<input type="text" id="f6ContestPlace" placeholder="যেমন: কুয়াকাটা" aria-label="জায়গার নাম"></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f6ContestSubmit">🏆 ছবি জমা দিন</button>
<button type="button" class="st-btn st-btn-blue" id="f6ContestShare">📤 শেয়ার কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn" id="f6ContestCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f6ContestStatus" aria-live="polite"></p>
<div class="f6-gallery" id="f6ContestGallery"></div>
<p class="st-note">ছবি ও ভোট এখন এই ব্রাউজারেই সেভ থাকে, সার্ভারে যায় না। শেয়ার কার্ড ফেসবুক গ্রুপে পোস্ট করলে বন্ধুরা সেখানেই ভোট দিতে পারবে। নিজের তোলা ছবিই জমা দিন।</p>
</div>
<div class="st-card st-card-wide" id="ai-budget-plan">
<h2>🤖 ভ্রমণ বাজেট প্ল্যান</h2>
<p>বাজেট, দিন আর জায়গা বললেই দিন অনুযায়ী হোটেল, যাতায়াত, খাবার ও ঘোরাঘুরির পুরো প্ল্যান সাজিয়ে দেবে। কোনো বাইরের API লাগে না — সাইটের নিজের জায়গা ও হোটেলের তথ্য থেকেই হিসাব হয়, সব খরচ আনুমানিক।</p>
<div class="f7-row">
<label>কোথা থেকে যাবেন<select id="f7AiFrom" aria-label="যাত্রা শুরুর জেলা"></select></label>
<label>কোথায় যাবেন<select id="f7AiDistrict" aria-label="গন্তব্য জেলা"></select></label>
<label>মোট বাজেট (টাকা)<input type="number" id="f7AiBudget" value="15000" min="500" step="500" inputmode="numeric"></label>
</div>
<div class="f7-row">
<label>কয় দিন<input type="number" id="f7AiDays" value="2" min="1" max="15" inputmode="numeric"></label>
<label>কয় জন<input type="number" id="f7AiPersons" value="2" min="1" max="20" inputmode="numeric"></label>
<label>ধরন<select id="f7AiStyle" aria-label="ভ্রমণের ধরন">
<option value="budget" selected>সাশ্রয়ী</option><option value="comfort">আরামদায়ক</option>
</select></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f7AiBtn">🤖 প্ল্যান বানান</button>
<button type="button" class="st-btn st-btn-blue" id="f7AiCopy">📋 প্ল্যান কপি করুন</button>
</div>
<div id="f7AiResult" aria-live="polite"></div>
</div>

<div class="st-card" id="crowd-meter">
<h2>👥 ভিড় মিটার</h2>
<p>জায়গা, তারিখ আর সময় বাছলেই কতটা ভিড় হতে পারে তার আনুমানিক ধারণা — কখন গেলে কম ভিড় পাবেন, বুঝে নিন।</p>
<label>জায়গা বেছে নিন<select id="f7CrowdPlace" aria-label="ভিড় দেখার জায়গা"></select></label>
<div class="f7-row" style="grid-template-columns:1fr 1fr">
<label>তারিখ<input type="date" id="f7CrowdDate"></label>
<label>সময়<select id="f7CrowdTime" aria-label="যাওয়ার সময়">
<option value="7">খুব সকাল (৭টা)</option><option value="10">সকাল (১০টা)</option>
<option value="12" selected>দুপুর (১২টা)</option><option value="15">বিকেল (৩টা)</option>
<option value="17">সন্ধ্যা (৫টা)</option><option value="20">রাত (৮টা)</option>
</select></label>
</div>
<div id="f7CrowdResult" aria-live="polite"></div>
</div>

<div class="st-card" id="local-events">
<h2>🎪 স্থানীয় ইভেন্ট</h2>
<p>ভ্রমণের তারিখের আশেপাশে সরকারি ছুটি ও উৎসবের দিন কোনগুলো, আর সেই জেলায় গেলে কী দেখবেন — একসাথে দেখুন।</p>
<div class="f7-row" style="grid-template-columns:1fr 1fr">
<label>জেলা বেছে নিন<select id="f7EventDistrict" aria-label="ইভেন্টের জেলা"></select></label>
<label>কোন তারিখ থেকে<input type="date" id="f7EventFrom"></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f7EventBtn">🎪 ইভেন্ট ও ছুটি দেখুন</button>
</div>
<div id="f7EventResult" aria-live="polite"></div>
</div>

<div class="st-card" id="photo-filter">
<h2>🎨 ছবি এডিট ফিল্টার</h2>
<p>নিজের ছবিতে সূর্যাস্ত, সমুদ্র, পাহাড় বা সিনেমা ফিল্টার বসিয়ে এক ক্লিকে সুন্দর করুন — তারপর ডাউনলোড/শেয়ার। ছবি আপনার ফোনেই থাকবে।</p>
<label>ছবি আপলোড করুন<input type="file" id="f7FilterUpload" accept="image/*"></label>
<div class="f7-chips" role="group" aria-label="ফিল্টার বেছে নিন">
<button type="button" class="f7-chip f7-chip-on" data-f7-filter="original">আসল ছবি</button>
<button type="button" class="f7-chip" data-f7-filter="sunset">🌅 সূর্যাস্ত</button>
<button type="button" class="f7-chip" data-f7-filter="sea">🌊 সমুদ্র</button>
<button type="button" class="f7-chip" data-f7-filter="hill">⛰️ পাহাড়</button>
<button type="button" class="f7-chip" data-f7-filter="cinema">🎬 সিনেমা</button>
<button type="button" class="f7-chip" data-f7-filter="bw">⚫ সাদা-কালো</button>
</div>
<label>উজ্জ্বলতা<input type="range" id="f7Bright" min="60" max="140" value="100"></label>
<label>কনট্রাস্ট<input type="range" id="f7Contrast" min="60" max="150" value="100"></label>
<label>রঙের গাঢ়ত্ব<input type="range" id="f7Saturate" min="0" max="200" value="100"></label>
<canvas class="f7-filter-canvas" id="f7FilterCanvas" hidden aria-label="ফিল্টার দেওয়া ছবি"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f7FilterDownload">⬇️ ছবি ডাউনলোড / শেয়ার</button>
</div>
<p class="st-status" id="f7FilterStatus" aria-live="polite"></p>
</div>

<div class="st-card" id="travel-companion">
<h2>🧑‍🤝‍🧑 ভ্রমণ সঙ্গী খোঁজা</h2>
<p>নিজের প্ল্যান দিয়ে আমন্ত্রণ লিংক বানিয়ে বন্ধুকে পাঠান — বন্ধু লিংক খুলে নিজের প্ল্যান দিলে দুজনের মিলের শতাংশ দেখাবে। ভুয়া প্রোফাইল নেই, কোনো তথ্য সার্ভারে সেভ হয় না।</p>
<div id="f7CompFriend"></div>
<label>আপনার নাম (ঐচ্ছিক)<input type="text" id="f7CompName" placeholder="যেমন: ইমন" maxlength="40"></label>
<div class="f7-row" style="grid-template-columns:1fr 1fr">
<label>কোথায় যাবেন<select id="f7CompDistrict" aria-label="সঙ্গীর গন্তব্য জেলা"></select></label>
<label>কবে যাবেন<input type="date" id="f7CompDate"></label>
</div>
<div class="f7-row" style="grid-template-columns:1fr 1fr">
<label>পছন্দ<select id="f7CompInterest" aria-label="ভ্রমণের পছন্দ">
<option>সমুদ্র</option><option>পাহাড়</option><option>নদী ও হাওর</option>
<option>ইতিহাস ও ঐতিহ্য</option><option>খাবার</option><option>ছবি তোলা</option>
</select></label>
<label>বাজেটের ধারণা<select id="f7CompBudget" aria-label="বাজেটের ধারণা">
<option value="">বলতে চাই না</option><option>কম বাজেট</option>
<option>মাঝারি বাজেট</option><option>আরামদায়ক বাজেট</option>
</select></label>
</div>
<div class="st-actions" id="f7CompActions">
<button type="button" class="st-btn st-btn-main" id="f7CompLinkBtn">🔗 আমন্ত্রণ লিংক পাঠান</button>
</div>
<div id="f7CompResult" aria-live="polite"></div>
<p class="st-note">লিংকের ভেতরেই আপনার প্ল্যান থাকে — শুধু পরিচিত বন্ধুকেই পাঠান। অপরিচিত কারো সঙ্গে গেলে পরিচয় যাচাই করুন, পরিবারকে জানিয়ে যান।</p>
</div>

<div class="st-card st-card-wide" id="group-chat">
<h2>💬 বন্ধুদের গ্রুপ চ্যাট</h2>
<p>ট্রিপের সব কথা এক জায়গায় — রুম বানিয়ে আমন্ত্রণ লিংক পাঠান, বন্ধুরা লগইন করে একই রুমে চ্যাট করবে। প্রোফাইল ছবি ও নামসহ মেসেজ আসবে, নিজের মেসেজ মুছতেও পারবেন।</p>
<div class="f8-chat-head" id="f8ChatHead">নতুন রুম বানান অথবা বন্ধুর দেওয়া রুম কোড বসিয়ে যোগ দিন।</div>
<div class="f7-row" style="grid-template-columns:1fr auto auto">
<label>রুম কোড<input type="text" id="f8RoomCode" placeholder="যেমন: VRG-ABC234" maxlength="24" aria-label="রুম কোড"></label>
<button type="button" class="st-btn st-btn-blue" id="f8JoinRoom">🚪 রুমে ঢুকুন</button>
<button type="button" class="st-btn st-btn-main" id="f8NewRoom">➕ নতুন রুম</button>
</div>
<div class="f8-chat-box" id="f8ChatBox" aria-live="polite"></div>
<div class="f8-send-row">
<label>মেসেজ লিখুন<input type="text" id="f8ChatInput" placeholder="যেমন: শুক্রবার সকালে রওনা দেবো" maxlength="500" aria-label="মেসেজ"></label>
<button type="button" class="st-btn st-btn-main" id="f8Send">📤 পাঠান</button>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-blue" id="f8Invite">🔗 আমন্ত্রণ লিংক পাঠান (+১০ পয়েন্ট)</button>
</div>
<p class="st-status" id="f8ChatStatus" aria-live="polite"></p>
<p class="st-note">চ্যাট করতে লগইন লাগবে। আমন্ত্রণ লিংক/রুম কোড শুধু পরিচিত বন্ধুদেরই পাঠান — কোড জানলে লগইন করা যে কেউ রুমে ঢুকতে পারবে। ব্যক্তিগত তথ্য (পাসওয়ার্ড, বিকাশ পিন) চ্যাটে দেবেন না।</p>
</div>

<div class="st-card st-card-wide" id="travel-reward">
<h2>⭐ ভ্রমণ পয়েন্ট রিওয়ার্ড</h2>
<p>প্রতিদিন ছোট ছোট ভ্রমণ কাজ করে পয়েন্ট জমান — লেভেল বাড়বে ব্রোঞ্জ থেকে প্লাটিনাম পর্যন্ত। লগইন থাকলে পয়েন্ট অ্যাকাউন্টেও সেভ থাকবে।</p>
<div id="f8RewardBox" aria-live="polite"></div>
<div class="f8-task"><div><b>🌅 আজকের চেক-ইন</b><small>প্রতিদিন একবার, +৫ পয়েন্ট</small></div>
<button type="button" class="st-btn st-btn-main" data-f8-claim="checkin" data-f8-pts="5" data-f8-task="আজকের চেক-ইন" data-f8-label="⭐ +৫ পয়েন্ট নিন">⭐ +৫ পয়েন্ট নিন</button></div>
<div class="f8-task"><div><b>🧠 <a href="quiz">ভ্রমণ কুইজ খেলুন</a></b><small>খেলে এসে পয়েন্ট নিন, প্রতিদিন একবার +১০</small></div>
<button type="button" class="st-btn st-btn-main" data-f8-claim="quiz" data-f8-pts="10" data-f8-task="ভ্রমণ কুইজ" data-f8-label="⭐ +১০ পয়েন্ট নিন">⭐ +১০ পয়েন্ট নিন</button></div>
<div class="f8-task"><div><b>🏆 <a href="travel-grade">নিজের ভ্রমণ গ্রেড দেখুন</a></b><small>ঘোরা জায়গায় টিক দিয়ে কার্ড বানান, প্রতিদিন একবার +১০</small></div>
<button type="button" class="st-btn st-btn-main" data-f8-claim="grade" data-f8-pts="10" data-f8-task="ভ্রমণ গ্রেড" data-f8-label="⭐ +১০ পয়েন্ট নিন">⭐ +১০ পয়েন্ট নিন</button></div>
<div class="f8-task"><div><b>🖼️ <a href="photocard">পোস্টার কার্ড বানান</a></b><small>নিজের ছবির কার্ড বানিয়ে শেয়ার করুন, প্রতিদিন একবার +১০</small></div>
<button type="button" class="st-btn st-btn-main" data-f8-claim="poster" data-f8-pts="10" data-f8-task="পোস্টার কার্ড" data-f8-label="⭐ +১০ পয়েন্ট নিন">⭐ +১০ পয়েন্ট নিন</button></div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-blue" id="f8RewardShare">📤 আমার পয়েন্ট শেয়ার করুন (+১০)</button>
</div>
<p class="st-status" id="f8RewardStatus" aria-live="polite"></p>
<p class="st-note" id="f8RewardSave">💾 পয়েন্ট এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
<p class="st-note">পয়েন্ট শুধু মজা ও লেভেল/ব্যাজের জন্য — এর বদলে টাকা, ছাড় বা উপহারের কোনো প্রতিশ্রুতি নেই।</p>
</div>


<div class="st-card st-card-wide" id="calendar-share">
<h2>📅 ভ্রমণ ক্যালেন্ডার শেয়ার</h2>
<p>ট্রিপের তারিখ বন্ধুদের এক ক্লিকে পাঠান — লিংক খুললেই ট্রিপটা দেখা যাবে, Google Calendar বা ফোনের ক্যালেন্ডার ফাইলেও যোগ করা যাবে।</p>
<div class="f7-row">
<label>ট্রিপের নাম<input type="text" id="f9CalTitle" placeholder="যেমন: কক্সবাজার ট্রিপ" maxlength="120"></label>
<label>জায়গা<input type="text" id="f9CalPlace" placeholder="যেমন: কক্সবাজার, কলাতলী" maxlength="120"></label>
<label>রওনার সময়<input type="time" id="f9CalTime" value="08:00"></label>
</div>
<div class="f7-row">
<label>শুরুর তারিখ<input type="date" id="f9CalStart"></label>
<label>শেষের তারিখ<input type="date" id="f9CalEnd"></label>
<label>ছোট নোট<input type="text" id="f9CalNote" placeholder="যেমন: বাসের টিকিট কাটা আছে" maxlength="500"></label>
</div>
<div id="f9CalResult" aria-live="polite"></div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f9CalShare">📤 বন্ধুদের পাঠান</button>
<button type="button" class="st-btn st-btn-blue" id="f9CalGoogle">📅 Google Calendar-এ যোগ</button>
<button type="button" class="st-btn" id="f9CalIcs">⬇️ ক্যালেন্ডার ফাইল (.ics)</button>
</div>
<p class="st-status" id="f9CalStatus" aria-live="polite"></p>
<p class="st-note">লিংকের ভেতরেই ট্রিপের তথ্য থাকে — শুধু পরিচিত বন্ধুদের পাঠান। ক্যালেন্ডার ফাইলে আগের দিনের রিমাইন্ডারও থাকে।</p>
</div>

<div class="st-card st-card-wide" id="local-weather-report">
<h2>🌦️ স্থানীয় আবহাওয়া রিপোর্ট</h2>
<p>যাওয়ার আগে জেলার তাপমাত্রা, বৃষ্টির সম্ভাবনা, বাতাস আর সূর্যোদয়-সূর্যাস্ত দেখে নিন। আগামী ১৫ দিনের যেকোনো তারিখ বাছা যাবে।</p>
<div class="f7-row">
<label>জেলা বেছে নিন<select id="f9WeatherDistrict" aria-label="আবহাওয়া রিপোর্টের জেলা"></select></label>
<label>যাওয়ার তারিখ<input type="date" id="f9WeatherDate"></label>
</div>
<div class="st-actions"><button type="button" class="st-btn st-btn-main" id="f9WeatherBtn">🌦️ রিপোর্ট দেখুন</button></div>
<div id="f9WeatherResult" aria-live="polite"></div>
</div>

<div class="st-card st-card-wide" id="photo-location-tag">
<h2>📍 ছবি লোকেশন ট্যাগ</h2>
<p>নিজের ছবিতে জায়গার নাম, জেলা, তারিখ ও হ্যাশট্যাগ বসিয়ে ডাউনলোড/শেয়ার করুন। ছবি ফোনেই থাকে, সার্ভারে যায় না।</p>
<div class="f7-row">
<label>জায়গা বেছে নিন<select id="f9TagPlaceSelect" aria-label="লোকেশন ট্যাগের জায়গা"></select></label>
<label>ছবি আপলোড করুন<input type="file" id="f9TagUpload" accept="image/*"></label>
<label>তারিখ<input type="date" id="f9TagDate"></label>
</div>
<div class="f7-row">
<label>জায়গার নাম<input type="text" id="f9TagPlace" maxlength="120"></label>
<label>জেলা<input type="text" id="f9TagDistrict" maxlength="60"></label>
<label>হ্যাশট্যাগ<input type="text" id="f9TagTags" maxlength="160"></label>
</div>
<canvas class="f9-tag-canvas" id="f9TagCanvas" width="1080" height="1350" aria-label="লোকেশন ট্যাগ দেওয়া ছবি"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f9TagDownload">⬇️ ছবি ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f9TagCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f9TagStatus" aria-live="polite"></p>
</div>

<div class="st-card" id="trip-budget-alert">
<h2>🔔 ট্রিপ বাজেট অ্যালার্ট</h2>
<p>মোট বাজেট আর একে একে খরচ লিখুন — ৭০%, ৯০% ও ১০০% পেরোলেই প্রোগ্রেস বার ও অ্যালার্টে খবর পাবেন।</p>
<label>মোট বাজেট (টাকা)<input type="number" id="f9BudgetTotal" min="0" step="500" inputmode="numeric"></label>
<div class="f7-row">
<label>খরচের নাম<input type="text" id="f9ExpenseLabel" placeholder="যেমন: হোটেল" maxlength="80"></label>
<label>টাকা<input type="number" id="f9ExpenseAmount" min="1" step="50" inputmode="numeric"></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f9ExpenseAdd">＋ খরচ যোগ করুন</button>
<button type="button" class="st-btn st-btn-blue" id="f9BudgetNotify">🔔 অ্যালার্ট চালু করুন</button>
<button type="button" class="st-btn" id="f9BudgetClear">খরচ মুছুন</button>
</div>
<div id="f9BudgetResult" aria-live="polite"></div>
<p class="st-status" id="f9BudgetStatus" aria-live="polite"></p>
</div>

<div class="st-card" id="friend-review">
<h2>⭐ বন্ধু রিভিউ</h2>
<p>নিজের বা বন্ধুর ভ্রমণ অভিজ্ঞতা রেটিংসহ লিখে রাখুন, লিংক পাঠালে বন্ধুর সংগ্রহেও যোগ হবে। বানানো রিভিউ দেখানো হয় না।</p>
<label>জায়গা বেছে নিন<select id="f9ReviewPlace" aria-label="রিভিউয়ের জায়গা"></select></label>
<div class="f7-row">
<label>কার রিভিউ<input type="text" id="f9ReviewName" placeholder="যেমন: নাসিম" maxlength="80"></label>
<label>রেটিং<select id="f9ReviewRating" aria-label="রেটিং">
<option value="5">★★★★★ দারুণ</option><option value="4">★★★★☆ ভালো</option>
<option value="3">★★★☆☆ মোটামুটি</option><option value="2">★★☆☆☆ খারাপ</option>
<option value="1">★☆☆☆☆ খুব খারাপ</option></select></label>
</div>
<label>মতামত<textarea id="f9ReviewText" rows="3" maxlength="600" placeholder="যেমন: সকালে গেলে ভিড় কম, সূর্যোদয়টা অসাধারণ।"></textarea></label>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f9ReviewAdd">⭐ রিভিউ সেভ করুন</button>
<button type="button" class="st-btn st-btn-blue" id="f9ReviewShare">📤 সর্বশেষ রিভিউ পাঠান</button>
</div>
<p class="st-status" id="f9ReviewStatus" aria-live="polite"></p>
<div id="f9ReviewList" aria-live="polite"></div>
<p class="st-note" id="f9SaveNote">💾 ক্যালেন্ডার, বাজেট ও রিভিউ এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

<div class="st-card st-card-wide" id="route-map">
<h2>🗺️ ভ্রমণ রুট ম্যাপ</h2>
<p>কোথা থেকে কোথায় যাবেন বেছে নিন — আনুমানিক দূরত্ব, সময়, পথে পড়তে পারে এমন জেলা আর গন্তব্যের দর্শনীয় জায়গা একসাথে দেখুন।</p>
<div class="f7-row">
<label>কোথা থেকে<select id="f10RouteFrom" aria-label="রুটের শুরু জেলা"></select></label>
<label>কোথায় যাবেন<select id="f10RouteTo" aria-label="রুটের গন্তব্য জেলা"></select></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f10RouteBtn">🗺️ রুট দেখুন</button>
<button type="button" class="st-btn" id="f10RouteSwap">⇄ উল্টে দিন</button>
<button type="button" class="st-btn st-btn-blue" id="f10RouteCopy">📤 রুট পাঠান</button>
</div>
<p class="st-status" id="f10RouteStatus" aria-live="polite"></p>
<div id="f10RouteResult" aria-live="polite"></div>
</div>

<div class="st-card st-card-wide" id="photo-album">
<h2>📸 ছবি অ্যালবাম</h2>
<p>ট্রিপের সর্বোচ্চ ৬টি ছবি এক সুন্দর অ্যালবাম কার্ডে সাজিয়ে ডাউনলোড/শেয়ার করুন। ছবি ফোনেই থাকে, সার্ভারে যায় না।</p>
<div class="f7-row">
<label>অ্যালবামের নাম<input type="text" id="f10AlbumTitle" placeholder="যেমন: কক্সবাজার ট্রিপ" maxlength="120"></label>
<label>জায়গা<input type="text" id="f10AlbumPlace" placeholder="যেমন: কক্সবাজার" maxlength="120"></label>
<label>তারিখ<input type="date" id="f10AlbumDate"></label>
</div>
<label>ছবি আপলোড করুন (সর্বোচ্চ ৬টি)<input type="file" id="f10AlbumUpload" accept="image/*" multiple></label>
<div class="f10-album-grid" id="f10AlbumGrid"></div>
<canvas class="f9-tag-canvas" id="f10AlbumCanvas" width="1080" height="1350" aria-label="ছবি অ্যালবাম কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f10AlbumDownload">⬇️ অ্যালবাম কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f10AlbumCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f10AlbumStatus" aria-live="polite"></p>
</div>

<div class="st-card" id="trip-note">
<h2>🗒️ ট্রিপ নোট</h2>
<p>হোটেল, বাস আর চেকলিস্টসহ ট্রিপের সব দরকারি কথা এক জায়গায় সেভ রাখুন, বন্ধুদের পাঠাতেও পারবেন।</p>
<label>ট্রিপের নাম<input type="text" id="f10NoteTitle" placeholder="যেমন: সিলেট ট্রিপ" maxlength="120"></label>
<label>তারিখ<input type="date" id="f10NoteDate"></label>
<div class="f7-row">
<label>হোটেল<input type="text" id="f10NoteHotel" placeholder="যেমন: হোটেল নূরজাহান, জিন্দাবাজার" maxlength="160"></label>
<label>যাতায়াত<input type="text" id="f10NoteTransport" placeholder="যেমন: সকাল ৭টার বাস, সায়েদাবাদ" maxlength="160"></label>
</div>
<label>চেকলিস্ট (প্রতি লাইনে একটা)<textarea id="f10NoteChecks" rows="4" placeholder="টিকিট&#10;হোটেল বুকিং&#10;পাওয়ার ব্যাংক&#10;ছাতা"></textarea></label>
<label>নোট<textarea id="f10NoteText" rows="3" maxlength="1500" placeholder="আর যা মনে রাখতে হবে…"></textarea></label>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f10NoteSave">💾 নোট সেভ করুন</button>
</div>
<p class="st-status" id="f10NoteStatus" aria-live="polite"></p>
<div id="f10NoteList" aria-live="polite"></div>
<p class="st-note" id="f10SaveNote">💾 ট্রিপ নোট, গল্প ও চ্যালেঞ্জ এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

<div class="st-card" id="friend-challenge">
<h2>⚔️ বন্ধু চ্যালেঞ্জ</h2>
<p>নিজের ভ্রমণ গ্রেড, পয়েন্ট আর ঘোরা জায়গা দিয়ে বন্ধুকে চ্যালেঞ্জ পাঠান — বন্ধু লিংক খুলে নিজের তথ্য দিলেই তুলনা দেখা যাবে।</p>
<div class="f7-row">
<label>আপনার নাম<input type="text" id="f10ChName" placeholder="যেমন: ইমন" maxlength="80"></label>
<label>পয়েন্ট (১০০-এর মধ্যে)<input type="number" id="f10ChPoints" min="0" max="100" step="0.1" inputmode="decimal"></label>
</div>
<div class="f7-row">
<label>ঘোরা জায়গা<input type="number" id="f10ChPlaces" min="0" max="400" inputmode="numeric"></label>
<label>ঘোরা জেলা<input type="number" id="f10ChDistricts" min="0" max="64" inputmode="numeric"></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f10ChSend">⚔️ চ্যালেঞ্জ লিংক পাঠান</button>
<a class="st-btn st-btn-blue" href="travel-grade">🏆 নিজের গ্রেড দেখুন</a>
</div>
<p class="st-status" id="f10ChStatus" aria-live="polite"></p>
<div id="f10ChResult" aria-live="polite"></div>
</div>

<div class="st-card st-card-wide" id="travel-story">
<h2>✍️ ভ্রমণ গল্প লেখা</h2>
<p>নিজের ছবি, জায়গা আর তারিখ দিয়ে নিজের কথায় ভ্রমণ গল্প লিখুন — অ্যাকাউন্টে সেভ থাকবে, কার্ড ডাউনলোড করে ফেসবুকে শেয়ারও করা যাবে।</p>
<div class="f7-row">
<label>জায়গা বেছে নিন<select id="f10StoryPlaceSelect" aria-label="গল্পের জায়গা"></select></label>
<label>ছবি আপলোড করুন<input type="file" id="f10StoryUpload" accept="image/*"></label>
<label>তারিখ<input type="date" id="f10StoryDate"></label>
</div>
<label>গল্পের শিরোনাম<input type="text" id="f10StoryTitle" placeholder="যেমন: মেঘের দেশে একটা সকাল" maxlength="140"></label>
<div class="f7-row">
<label>জায়গার নাম<input type="text" id="f10StoryPlace" maxlength="120"></label>
<label>জেলা<input type="text" id="f10StoryDistrict" maxlength="60"></label>
</div>
<label>আপনার গল্প<textarea id="f10StoryText" rows="5" maxlength="3000" placeholder="নিজের কথায় লিখুন — কী দেখলেন, কেমন লাগল, কী মনে থাকবে…"></textarea></label>
<canvas class="f9-tag-canvas" id="f10StoryCanvas" width="1080" height="1350" aria-label="ভ্রমণ গল্পের কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f10StorySave">💾 গল্প সেভ করুন</button>
<button type="button" class="st-btn st-btn-blue" id="f10StoryDownload">⬇️ কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn" id="f10StoryCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f10StoryStatus" aria-live="polite"></p>
<div id="f10StoryList" aria-live="polite"></div>
<p class="st-note">লেখা নিজের নামেই থাকবে। ছবি ফোনেই থাকে।</p>
</div>

<div class="st-card st-card-wide" id="friend-location-share">
<h2>📍 বন্ধুর লোকেশন শেয়ার</h2>
<p>ট্রিপে বন্ধুদের সঙ্গে এক ম্যাপে অবস্থান দেখুন। রুম বানিয়ে আমন্ত্রণ লিংক পাঠান — বন্ধু লগইন করে অনুমতি দিলেই দুজনের লাইভ অবস্থান দেখা যাবে।</p>
<div class="f7-row">
<label>রুম কোড<input type="text" id="f10LocRoom" placeholder="যেমন: VRG-ABC234" maxlength="24"></label>
<label>কতক্ষণ শেয়ার করবেন<select id="f10LocDuration" aria-label="লোকেশন শেয়ারের সময়">
<option value="30">৩০ মিনিট</option>
<option value="60" selected>১ ঘণ্টা</option>
<option value="720">ট্রিপ শেষ পর্যন্ত (১২ ঘণ্টা)</option>
</select></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn" id="f10LocCreate">➕ নতুন রুম বানান</button>
<button type="button" class="st-btn st-btn-blue" id="f10LocInvite">📤 আমন্ত্রণ লিংক পাঠান</button>
<button type="button" class="st-btn st-btn-main" id="f10LocStart">📍 শেয়ার শুরু করুন</button>
<button type="button" class="st-btn" id="f10LocStop">⏹️ শেয়ার বন্ধ করুন</button>
</div>
<p class="st-status" id="f10LocStatus" aria-live="polite"></p>
<div id="f10LocList" aria-live="polite"></div>
<p class="st-note">🔒 শুধু আমন্ত্রিত বন্ধুরাই (রুম কোড জানা, লগইন করা) আপনার অবস্থান দেখতে পারবেন। শেয়ার বন্ধ করলেই অবস্থান মুছে যাবে। লিংক অপরিচিত কাউকে পাঠাবেন না।</p>
</div>


<div class="st-card st-card-wide" id="bangladesh-rank">
<h2>🇧🇩 আমার বাংলাদেশ র‍্যাংক</h2>
<p>ভ্রমণ গ্রেডের আসল টিক থেকে আপনার গ্রেড, পয়েন্ট, ঘোরা জায়গা ও জেলা দেখুন। র‍্যাংক বোর্ডে যোগ দেওয়া থাকলে সাপ্তাহিক ও সবমিলিয়ে অবস্থানও আসবে — বানানো র‍্যাংক দেখানো হয় না।</p>
<div class="f7-row">
<label>কার্ডে নাম<input type="text" id="f12Name" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<label>নিজের জেলা<select id="f12District" aria-label="নিজের জেলা"></select></label>
</div>
<div id="f12RankResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f12RankCanvas" width="1080" height="1350" aria-label="আমার বাংলাদেশ র‍্যাংক কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn" id="f12RankRefresh">🔄 র‍্যাংক হালনাগাদ</button>
<button type="button" class="st-btn st-btn-main" id="f12RankDownload">⬇️ র‍্যাংক কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f12RankCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="travel-grade">🏆 গ্রেডে টিক দিন</a>
</div>
<p class="st-status" id="f12RankStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="friend-challenge-card">
<h2>⚔️ বন্ধুকে চ্যালেঞ্জ কার্ড</h2>
<p>নিজের গ্রেড দিয়ে সুন্দর চ্যালেঞ্জ কার্ড বানান আর লিংক পাঠান — বন্ধু লিংক খুলে নিজের গ্রেড দিলেই দুজনের তুলনা ও বিজয়ী দেখা যাবে।</p>
<div id="f12ChallengeResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f12ChallengeCanvas" width="1080" height="1350" aria-label="বন্ধুকে চ্যালেঞ্জ কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f12ChallengeSend">⚔️ চ্যালেঞ্জ লিংক পাঠান</button>
<button type="button" class="st-btn st-btn-blue" id="f12ChallengeDownload">⬇️ কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn" id="f12ChallengeCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f12ChallengeStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="district-certificate">
<h2>🏅 ৬৪ জেলা সার্টিফিকেট</h2>
<p>৬৪ জেলার সবগুলোতে ঘোরা জায়গা টিক হলে নামসহ সম্মাননা সার্টিফিকেট পাবেন। শেষ না হলে অগ্রগতির কার্ড দেখাবে — সম্পন্ন বলে দাবি করা হবে না।</p>
<div class="f7-row">
<label>সার্টিফিকেটে নাম<input type="text" id="f12CertName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<label>তারিখ<input type="date" id="f12CertDate"></label>
</div>
<div id="f12CertResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas f12-cert-canvas" id="f12CertCanvas" width="1080" height="1350" aria-label="৬৪ জেলা সার্টিফিকেট কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f12CertDownload">⬇️ সার্টিফিকেট ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f12CertCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="travel-grade">🗺️ জেলা শেষ করুন</a>
</div>
<p class="st-status" id="f12CertStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="travel-year-recap">
<h2>📅 ভ্রমণ বছর রিক্যাপ</h2>
<p>এক বছরে নতুন ঘোরা জায়গা, জেলা, পাওয়া পয়েন্ট আর সেরা স্মৃতি এক কার্ডে। হিসাব আসে ভ্রমণ গ্রেডে টিক দেওয়ার তারিখ থেকে।</p>
<div class="f7-row">
<label>বছর<input type="number" id="f12RecapYear" min="2012" max="2100" inputmode="numeric"></label>
<label>কার্ডে নাম<input type="text" id="f12RecapName" maxlength="100"></label>
</div>
<div id="f12RecapResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f12RecapCanvas" width="1080" height="1350" aria-label="ভ্রমণ বছর রিক্যাপ কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f12RecapDownload">⬇️ রিক্যাপ কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f12RecapCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f12RecapStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="photo-poster">
<h2>🖼️ ছবি থেকে পোস্টার</h2>
<p>নিজের ছবি দিলেই জায়গার নাম, লোকেশন আর উক্তিসহ পোস্টার কার্ড। থিম ও লেখার রঙ বদলানো যাবে। ছবি ফোনেই থাকে। আরও ফন্ট-লেআউট চাইলে <a href="photocard">পুরো পোস্টার টুল</a> ব্যবহার করুন।</p>
<div class="f7-row">
<label>ছবি আপলোড করুন<input type="file" id="f12PosterUpload" accept="image/*"></label>
<label>থিম<select id="f12PosterTheme" aria-label="পোস্টারের থিম">
<option value="sunset">🌅 সূর্যাস্ত</option><option value="sea">🌊 সমুদ্র</option>
<option value="hill">⛰️ পাহাড়</option><option value="night">🌙 রাত</option>
<option value="city">🏙️ শহর</option></select></label>
<label>লেখার রঙ<input type="color" id="f12PosterColor" value="#ffffff"></label>
</div>
<div class="f7-row">
<label>জায়গার নাম<input type="text" id="f12PosterPlace" placeholder="যেমন: কক্সবাজার" maxlength="100"></label>
<label>লোকেশন<input type="text" id="f12PosterLocation" placeholder="যেমন: কক্সবাজার, বাংলাদেশ" maxlength="120"></label>
</div>
<label>উক্তি<input type="text" id="f12PosterQuote" placeholder="যেমন: সমুদ্রের কাছে মনটা হালকা হয়ে যায়" maxlength="160"></label>
<canvas class="f9-tag-canvas" id="f12PosterCanvas" width="1080" height="1350" aria-label="ছবি থেকে পোস্টার কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f12PosterDownload">⬇️ পোস্টার ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f12PosterCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="photocard">🎨 পুরো পোস্টার টুল</a>
</div>
<p class="st-status" id="f12PosterStatus" aria-live="polite"></p>
<p class="st-note" id="f12SaveNote">💾 নাম ও পোস্টারের সেটিং এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>


<div class="st-card st-card-wide" id="travel-mood-card">
<h2>🌊 ভ্রমণ মুড কার্ড</h2>
<p>আজ আপনার মন কেমন? শান্ত, রোমাঞ্চ, পরিবার না বাজেট — মুড বাছলেই সেই অনুযায়ী জায়গা, সময় আর আনুমানিক খরচসহ শেয়ার কার্ড তৈরি হবে।</p>
<div class="f13-mood-btns" role="group" aria-label="ভ্রমণের মুড বাছুন">
<button type="button" class="f13-mood-btn" data-mood="calm">শান্ত</button>
<button type="button" class="f13-mood-btn" data-mood="adventure">রোমাঞ্চ</button>
<button type="button" class="f13-mood-btn" data-mood="family">পরিবার</button>
<button type="button" class="f13-mood-btn" data-mood="budget">বাজেট</button>
</div>
<label>কার্ডে নাম<input type="text" id="f13Name" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<div id="f13MoodResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f13MoodCanvas" width="1080" height="1350" aria-label="ভ্রমণ মুড কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn" id="f13MoodNext">🔀 অন্য জায়গা দেখান</button>
<button type="button" class="st-btn st-btn-main" id="f13MoodDownload">⬇️ মুড কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f13MoodCaption">📋 ক্যাপশন কপি</button>
</div>
<p class="st-status" id="f13MoodStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="travel-quiz-league">
<h2>🏆 ভ্রমণ কুইজ লিগ</h2>
<p>প্রতি সপ্তাহে বন্ধুদের সঙ্গে জ্ঞানের লড়াই — এই সপ্তাহে (সোমবার–রবিবার) কুইজে মোট সঠিক উত্তরেই পোডিয়াম ঠিক হয়। সেরা তিনজন মুকুট-পোডিয়ামে, নিজের অবস্থান এক নজরেই দেখা যাবে।</p>
<div id="f13LeagueResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f13LeagueCanvas" width="1080" height="1350" aria-label="ভ্রমণ কুইজ লিগ কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn" id="f13LeagueRefresh">🔄 লিগ হালনাগাদ</button>
<button type="button" class="st-btn st-btn-main" id="f13LeagueDownload">⬇️ লিগ কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f13LeagueCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="quiz">🧠 কুইজ খেলুন</a>
</div>
<p class="st-status" id="f13LeagueStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="my-map-poster">
<h2>🗺️ আমার ম্যাপ পোস্টার</h2>
<p>আসল ৬৪ জেলার ম্যাপে ঘোরা জেলাগুলো রঙে ভরে নিজের ম্যাপ পোস্টার বানান — নাম, ঘোরা জেলা আর বাংলাদেশ সম্পন্ন শতাংশসহ ডাউনলোড করে শেয়ার করুন।</p>
<div class="f7-row">
<label>পোস্টারে নাম<input type="text" id="f13MapName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<label>ঘোরা জেলার রঙ<input type="color" id="f13MapColor" value="#f57c00"></label>
</div>
<div id="f13MapResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f13MapCanvas" width="1080" height="1350" aria-label="আমার ম্যাপ পোস্টার"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f13MapDownload">⬇️ ম্যাপ পোস্টার ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f13MapCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="travel-grade">🏆 জেলায় টিক দিন</a>
</div>
<p class="st-status" id="f13MapStatus" aria-live="polite"></p>
<p class="st-note" id="f13SaveNote">💾 মুড ও ম্যাপের সেটিং এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

<div class="st-card st-card-wide" id="travel-wishlist">
<h2>🧳 ভ্রমণ উইশলিস্ট</h2>
<p>যেখানে যেতে চান, সেই জায়গাগুলো মাস ও আনুমানিক খরচসহ তালিকায় সাজিয়ে রাখুন। ঘোরা হয়ে গেলে টিক দিন, কার্ড ডাউনলোড করে বন্ধুদের দেখান। লগইন থাকলে তালিকা অ্যাকাউন্টে সেভ থাকবে।</p>
<div class="f7-row">
<label>জায়গা বাছুন<select id="f14WishSlug" aria-label="উইশলিস্টের জায়গা"></select></label>
<label>কোন মাসে যাবেন?<input type="month" id="f14WishMonth"></label>
<label>নিজের বাজেট (ঐচ্ছিক, ৳)<input type="number" id="f14WishBudget" min="0" inputmode="numeric" placeholder="খালি রাখলে গাইডের আনুমানিক খরচ"></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f14WishAdd">➕ উইশলিস্টে যোগ করুন</button>
</div>
<div id="f14WishResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f14WishCanvas" width="1080" height="1350" aria-label="আমার ভ্রমণ উইশলিস্ট কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f14WishDownload">⬇️ উইশলিস্ট কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f14WishCaption">📋 তালিকা কপি</button>
<a class="st-btn" href="travel-grade">🏆 ঘোরা জায়গায় টিক দিন</a>
</div>
<p class="st-status" id="f14WishStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="photo-caption-card">
<h2>💬 ছবি ক্যাপশন কার্ড</h2>
<p>নিজের ছবি দিলেই সুন্দর ক্যাপশন, লোকেশন, তারিখ আর হ্যাশট্যাগসহ কার্ড তৈরি। পছন্দের ক্যাপশন বাছুন বা নতুন ক্যাপশন আনুন — ছবি ফোনেই থাকবে।</p>
<div class="f7-row">
<label>নিজের ছবি আপলোড করুন<input type="file" id="f14CaptionUpload" accept="image/*"></label>
<label>জায়গা বাছুন<select id="f14CaptionSlug" aria-label="ক্যাপশন কার্ডের জায়গা"></select></label>
<label>মাস<input type="month" id="f14CaptionMonth"></label>
</div>
<div class="f7-row">
<label>জায়গার নাম (নিজে লিখতে চাইলে)<input type="text" id="f14CaptionPlace" placeholder="খালি রাখলে বেছে নেওয়া জায়গা" maxlength="100"></label>
<label>জেলা (নিজে লিখতে চাইলে)<input type="text" id="f14CaptionDistrict" placeholder="খালি রাখলে বেছে নেওয়া জেলা" maxlength="60"></label>
<label>ছবি: নাম<input type="text" id="f14CaptionName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
</div>
<div id="f14CaptionResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f14CaptionCanvas" width="1080" height="1350" aria-label="ছবি ক্যাপশন কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f14CaptionDownload">⬇️ ক্যাপশন কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f14CaptionCopy">📋 ক্যাপশন + হ্যাশট্যাগ কপি</button>
<a class="st-btn" href="photocard">🖼️ পোস্টার কার্ড বানান</a>
</div>
<p class="st-status" id="f14CaptionStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="district-quiz">
<h2>🧠 জেলা কুইজ</h2>
<p>সাইটের আসল জায়গার ছবি দেখে বলুন — এটি কোন জেলায়? ১০ প্রশ্নের রাউন্ড, ধারা 🔥 আর সেরা স্কোর সেভ থাকবে। উত্তরের পর জায়গার গাইডের লিংকও পাবেন। সাজেক ও বান্দরবান কুইজে রাখা হয়নি।</p>
<div id="f14QuizResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f14QuizCanvas" width="1080" height="1350" aria-label="জেলা কুইজ স্কোর কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f14QuizDownload">⬇️ স্কোর কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f14QuizCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="quiz">🧠 ভ্রমণ কুইজ খেলুন</a>
</div>
<p class="st-status" id="f14QuizStatus" aria-live="polite"></p>
<p class="st-note" id="f14SaveNote">💾 উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

<div class="st-card st-card-wide" id="packing-list">
<h2>🎒 ভ্রমণ প্যাকিং লিস্ট</h2>
<p>সমুদ্র, পাহাড়, শহর বা পরিবার — ভ্রমণের ধরন বাছলেই সেই অনুযায়ী গোছানোর তালিকা আসবে। টিক দিলে প্রোগ্রেস বার বাড়বে, নিজের জিনিসও যোগ করা যাবে। লগইন থাকলে টিক অ্যাকাউন্টে সেভ থাকবে।</p>
<div id="f15PackResult" aria-live="polite"></div>
<div class="f7-row">
<label>নিজের জিনিস যোগ করুন<input type="text" id="f15PackCustom" placeholder="যেমন: বই, ওষুধের প্রেসক্রিপশন" maxlength="80"></label>
</div>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f15PackAdd">➕ তালিকায় যোগ করুন</button>
<button type="button" class="st-btn" id="f15PackReset">🔄 টিক মুছুন</button>
<button type="button" class="st-btn st-btn-blue" id="f15PackCopy">📋 লিস্ট কপি</button>
</div>
<canvas class="f9-tag-canvas" id="f15PackCanvas" width="1080" height="1350" aria-label="ভ্রমণ প্যাকিং লিস্ট কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f15PackDownload">⬇️ প্যাকিং কার্ড ডাউনলোড / শেয়ার</button>
<a class="st-btn" href="#trip-note">🗒️ ট্রিপ নোট</a>
</div>
<p class="st-status" id="f15PackStatus" aria-live="polite"></p>
</div>

<div class="st-card st-card-wide" id="my-trip-card">
<h2>✈️ আমার ট্রিপ কার্ড</h2>
<p>ছবির উপর রুট, তারিখ, আনুমানিক খরচ আর সঙ্গে কারা আছেন — সবসহ সুন্দর শেয়ার কার্ড বানান। নিজের ছবি দিতে পারেন, ছবি ফোনেই থাকবে। খরচ নিজে না দিলে গাইডের আনুমানিক খরচ আসবে।</p>
<div class="f7-row">
<label>নিজের ছবি আপলোড করুন<input type="file" id="f15TripUpload" accept="image/*"></label>
<label>জায়গা বাছুন<select id="f15TripSlug" aria-label="ট্রিপ কার্ডের জায়গা"></select></label>
<label>তারিখ<input type="date" id="f15TripDate"></label>
</div>
<div class="f7-row">
<label>কোথা থেকে<input type="text" id="f15TripFrom" placeholder="যেমন: ঢাকা" maxlength="80"></label>
<label>কোথায় (নিজে লিখতে চাইলে)<input type="text" id="f15TripTo" placeholder="খালি রাখলে বেছে নেওয়া জায়গা" maxlength="100"></label>
<label>সঙ্গে কারা আছেন<input type="text" id="f15TripPeople" placeholder="যেমন: পরিবারসহ ৪ জন" maxlength="140"></label>
</div>
<div class="f7-row">
<label>নিজের বাজেট (ঐচ্ছিক, ৳)<input type="number" id="f15TripBudget" min="0" inputmode="numeric" placeholder="খালি রাখলে গাইডের আনুমানিক খরচ"></label>
<label>কার্ডে নাম<input type="text" id="f15TripName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<label>ছোট নোট (ঐচ্ছিক)<input type="text" id="f15TripNote" placeholder="যেমন: সমুদ্রের কাছে দুইটা দিন" maxlength="160"></label>
</div>
<div id="f15TripResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f15TripCanvas" width="1080" height="1350" aria-label="আমার ট্রিপ কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f15TripDownload">⬇️ ট্রিপ কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f15TripCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="#packing-list">🎒 প্যাকিং লিস্ট</a>
</div>
<p class="st-status" id="f15TripStatus" aria-live="polite"></p>
<p class="st-note" id="f15SaveNote">💾 প্যাকিংয়ের টিক ও ট্রিপ কার্ডের লেখা এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

<div class="st-card st-card-wide" id="my-best-photo">
<h2>🏆 আমার সেরা ছবি</h2>
<p>৪টি ছবি থেকে সেরাটা বাছুন — নিজের ছবি আপলোড করতে পারেন (সর্বোচ্চ ৪টি, ছবি ফোনেই থাকবে), রেটিং দিন, আর ভোটের লিংক বন্ধুদের পাঠান। বন্ধু বেছে ফেরত লিংক পাঠালেই ভোট যোগ হবে। সেরা ছবির কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন। লগইন থাকলে জায়গা, ক্যাপশন, রেটিং ও ভোট অ্যাকাউন্টে সেভ থাকবে।</p>
<div class="f16-friend" id="f16FriendVote" hidden></div>
<div class="f7-row">
<label>নিজের ছবি আপলোড করুন (সর্বোচ্চ ৪টি)<input type="file" id="f16Upload" accept="image/*" multiple></label>
<label>বেছে নেওয়া ছবির জায়গা<select id="f16Slug" aria-label="সেরা ছবির জায়গা"></select></label>
<label>মাস<input type="month" id="f16Month"></label>
</div>
<div class="f7-row">
<label>জায়গার নাম (নিজে লিখতে চাইলে)<input type="text" id="f16Label" placeholder="খালি রাখলে বেছে নেওয়া জায়গা" maxlength="100"></label>
<label>জেলা (নিজে লিখতে চাইলে)<input type="text" id="f16District" placeholder="খালি রাখলে বেছে নেওয়া জেলা" maxlength="60"></label>
<label>ছবি: নাম<input type="text" id="f16Name" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
</div>
<div class="f7-row">
<label>ক্যাপশন<input type="text" id="f16Caption" placeholder="যেমন: সমুদ্রের ধারে সেরা বিকেল" maxlength="160"></label>
</div>
<div id="f16Result" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f16Canvas" width="1080" height="1350" aria-label="আমার সেরা ছবির কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f16MakeBest">🏆 এটাই সেরা ছবি</button>
<button type="button" class="st-btn st-btn-blue" id="f16VoteLink">🔗 বন্ধুদের ভোটের লিংক পাঠান</button>
<button type="button" class="st-btn st-btn-main" id="f16Download">⬇️ সেরা ছবির কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f16CaptionCopy">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="#photo-caption-card">💬 ছবি ক্যাপশন কার্ড</a>
</div>
<p class="st-status" id="f16Status" aria-live="polite"></p>
<p class="st-note" id="f16SaveNote">💾 জায়গা, ক্যাপশন, রেটিং ও ভোট এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।</p>
</div>

<div class="st-card st-card-wide" id="weekly-best-story">
<h2>🏆 সপ্তাহের সেরা গল্প</h2>
<p>এই সপ্তাহের (সোমবার–রবিবার) নিজের ও বন্ধুদের আসল ভ্রমণ গল্প থেকে ভোট, রেটিং ও পড়ার হিসাব মিলিয়ে সেরা গল্প বাছাই হয় — বানানো গল্প বা ভোট দেখানো হয় না। <a href="#travel-story">ভ্রমণ গল্প</a> টুলে লেখা গল্প আনুন, নিচে সরাসরি যোগ করুন, অথবা বন্ধুর গল্পের লিংক খুলুন। ভোটের লিংক বন্ধুদের পাঠান — বন্ধু বেছে ফেরত লিংক পাঠালেই ভোট যোগ হবে। সেরা গল্পের কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন। লগইন থাকলে গল্প, ভোট ও রেটিং অ্যাকাউন্টে সেভ থাকবে; নিজের ছবি ফোনেই থাকবে।</p>
<div class="f16-friend" id="f17FriendVote" hidden></div>
<div id="f17Result" aria-live="polite"></div>
<div class="f7-row">
<label>গল্পের শিরোনাম<input type="text" id="f17Title" placeholder="যেমন: সমুদ্রের ধারে একটা সুন্দর বিকেল" maxlength="140"></label>
<label>জায়গা বাছুন (ছবির জন্য)<select id="f17Slug" aria-label="গল্পের জায়গা"></select></label>
<label>তারিখ<input type="date" id="f17Date"></label>
</div>
<div class="f7-row">
<label>জায়গার নাম<input type="text" id="f17Place" placeholder="যেমন: কক্সবাজার" maxlength="120"></label>
<label>জেলা<input type="text" id="f17District" placeholder="যেমন: কক্সবাজার" maxlength="60"></label>
<label>লেখকের নাম<input type="text" id="f17Name" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
</div>
<div class="f7-row">
<label>গল্প<textarea id="f17Text" rows="4" maxlength="900" placeholder="নিজের কথায় ছোট করে গল্পটা লিখুন…"></textarea></label>
<label>নিজের ছবি (কার্ডের জন্য, ফোনেই থাকবে)<input type="file" id="f17Upload" accept="image/*"></label>
</div>
<canvas class="f9-tag-canvas" id="f17Canvas" width="1080" height="1350" aria-label="সপ্তাহের সেরা গল্পের কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f17Add">✍️ গল্প যোগ করুন</button>
<button type="button" class="st-btn st-btn-blue" id="f17Import">📥 আমার লেখা গল্প আনুন</button>
<button type="button" class="st-btn st-btn-blue" id="f17VoteLink">🔗 বন্ধুদের ভোটের লিংক পাঠান</button>
<button type="button" class="st-btn st-btn-main" id="f17Download">⬇️ সেরা গল্পের কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f17Caption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="#travel-story">✍️ ভ্রমণ গল্প লিখুন</a>
</div>
<p class="st-status" id="f17Status" aria-live="polite"></p>
<p class="st-note" id="f17SaveNote">💾 গল্প, ভোট ও রেটিং এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।</p>
</div>

<div class="st-card st-card-wide" id="district-passport">
<h2>🛂 জেলা পাসপোর্ট</h2>
<p>খোলা পাসপোর্টের মতো দুই পাতা — বামে আপনার নাম, ঘোরা জেলা, প্রোগ্রেস, গ্রেড ও পয়েন্ট; ডানে ঘোরা জেলার গোল স্ট্যাম্প মাস-বছরসহ। স্ট্যাম্প আসে আসল তথ্য থেকে: <a href="profile">প্রোফাইলের</a> ঘোরা জেলা, <a href="travel-grade">ভ্রমণ গ্রেডের</a> টিক (তারিখসহ), আর নিচে নিজে যোগ করা স্ট্যাম্প — বানানো জেলা দেখানো হয় না। পাসপোর্ট কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন। লগইন থাকলে নিজের স্ট্যাম্প ও নাম অ্যাকাউন্টে সেভ থাকবে।</p>
<div id="f18Result" aria-live="polite"></div>
<div class="f7-row">
<label>জেলা বাছুন<select id="f18District" aria-label="স্ট্যাম্পের জেলা"></select></label>
<label>কোন মাসে গিয়েছিলেন<input type="month" id="f18Month"></label>
<label>কার্ডে নাম<input type="text" id="f18Name" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
</div>
<canvas class="f9-tag-canvas" id="f18Canvas" width="1080" height="1350" aria-label="জেলা পাসপোর্ট শেয়ার কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-blue" id="f18Add">🛂 স্ট্যাম্প যোগ করুন</button>
<button type="button" class="st-btn st-btn-main" id="f18Download">⬇️ পাসপোর্ট কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f18Caption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="travel-grade">🏆 ভ্রমণ গ্রেডে টিক দিন</a>
<a class="st-btn" href="#my-map-poster">🗺️ আমার ম্যাপ পোস্টার</a>
</div>
<p class="st-status" id="f18Status" aria-live="polite"></p>
<p class="st-note" id="f18SaveNote">💾 নিজের স্ট্যাম্প ও নাম এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>
<div class="st-card st-card-wide" id="travel-cinema-card">
<h2>🎬 আমার ভ্রমণ সিনেমা কার্ড</h2>
<p>নিজের ছবি দিলেই ফিল্মের ফ্রেমে সিনেমার পোস্টারের মতো কার্ড — জায়গা ও তারিখের পিল, গ্লো-রিংসহ প্লে বাটন, বড় শিরোনাম, সোনালি বাঁকা দাগ, “অভিনয়ে” নাম, ট্যাগ আর নিচে আনুমানিক খরচ-দিন-শুরুর জায়গার গ্লাস স্ট্যাট বার। নিজের ছবি না দিলে বেছে নেওয়া জায়গার আসল ছবি (ক্রেডিটসহ) বসবে; ছবি ফোনেই থাকবে। কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন। লগইন থাকলে লেখা অ্যাকাউন্টে সেভ থাকবে। খরচ নিজে লিখুন — আনুমানিক, যাওয়ার আগে যাচাই করুন।</p>
<div class="f7-row">
<label>নিজের ছবি (ফোনেই থাকবে)<input type="file" id="f19CinemaUpload" accept="image/*"></label>
<label>জায়গা বাছুন (ছবি ও নামের জন্য)<select id="f19CinemaSlug" aria-label="সিনেমা কার্ডের জায়গা"></select></label>
<label>মাস<input type="month" id="f19CinemaMonth"></label>
</div>
<div class="f7-row">
<label>সিনেমার শিরোনাম<input type="text" id="f19CinemaTitle" placeholder="যেমন: সমুদ্রের ধারে একদিন" maxlength="120"></label>
<label>অভিনয়ে (নাম)<input type="text" id="f19CinemaName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<label>ট্যাগ (কমা দিয়ে, সর্বোচ্চ ৩টি)<input type="text" id="f19CinemaTags" placeholder="যেমন: রোমাঞ্চ, পরিবার, সূর্যাস্ত" maxlength="120"></label>
</div>
<div class="f7-row">
<label>আনুমানিক খরচ (৳, ঐচ্ছিক)<input type="number" id="f19CinemaBudget" min="0" inputmode="numeric" placeholder="যেমন: 12000"></label>
<label>কয় দিন<input type="number" id="f19CinemaDays" min="1" max="60" inputmode="numeric" placeholder="যেমন: 2"></label>
<label>কোথা থেকে শুরু<input type="text" id="f19CinemaFrom" placeholder="যেমন: ঢাকা" maxlength="80"></label>
</div>
<div id="f19CinemaResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f19CinemaCanvas" width="1080" height="1350" aria-label="আমার ভ্রমণ সিনেমা কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f19CinemaDownload">⬇️ সিনেমা কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f19CinemaCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="#photo-poster">🖼️ ছবি থেকে পোস্টার</a>
<a class="st-btn" href="#my-trip-card">✈️ আমার ট্রিপ কার্ড</a>
</div>
<p class="st-status" id="f19CinemaStatus" aria-live="polite"></p>
<p class="st-note" id="f19CinemaSaveNote">💾 কার্ডের লেখা এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।</p>
</div>

<div class="st-card st-card-wide" id="district-badge-collection">
<h2>🏅 জেলা ব্যাজ সংগ্রহ</h2>
<p>ঘোরা জেলার রঙিন মেডেল ব্যাজ ফিতা ও মাস-বছরসহ জমবে, বাকি জেলার ধূসর “?” ব্যাজও দেখা যাবে — মোট ৬৪ জেলা। ব্যাজ আসে আসল তথ্য থেকে: <a href="profile">প্রোফাইলের</a> ঘোরা জেলা, <a href="travel-grade">ভ্রমণ গ্রেডের</a> টিক (তারিখসহ) আর <a href="#district-passport">জেলা পাসপোর্টের</a> স্ট্যাম্প — বানানো ব্যাজ দেখানো হয় না। সংগ্রহের কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন।</p>
<div class="f7-row">
<label>কার্ডে নাম<input type="text" id="f19BadgeName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
<label>কোন ব্যাজ দেখবেন<select id="f19BadgeFilter" aria-label="ব্যাজ ফিল্টার"><option value="all">সব ৬৪ জেলা</option><option value="visited">শুধু সংগ্রহ হয়েছে</option><option value="remaining">শুধু বাকি জেলা</option></select></label>
</div>
<div id="f19BadgeResult" aria-live="polite"></div>
<canvas class="f9-tag-canvas" id="f19BadgeCanvas" width="1080" height="1350" aria-label="জেলা ব্যাজ সংগ্রহের শেয়ার কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f19BadgeDownload">⬇️ ব্যাজ সংগ্রহের কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f19BadgeCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="#district-passport">🛂 জেলা পাসপোর্ট</a>
<a class="st-btn" href="travel-grade">🏆 ভ্রমণ গ্রেডে টিক দিন</a>
</div>
<p class="st-status" id="f19BadgeStatus" aria-live="polite"></p>
<p class="st-note" id="f19BadgeSaveNote">💾 কার্ডের নাম এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে। ব্যাজ নিজে নিজে আসে ঘোরা জেলা থেকে।</p>
</div>


<div class="st-card st-card-wide" id="quiz-challenge">
<h2>⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ</h2>
<p>বন্ধু বনাম বন্ধু — সাইটের নিজের ৪৭৯টি প্রশ্ন থেকে <strong>১০টি প্রশ্ন, ২ মিনিট</strong>। নিজে খেলে চ্যালেঞ্জ লিংক বন্ধুকে পাঠান; বন্ধু হুবহু একই ১০টি প্রশ্ন একই অপশন-ক্রমে খেলে ফেরত লিংক পাঠালেই দুজনের স্কোর VS প্যানেলে ও শেয়ার কার্ডে দেখা যাবে — কে বেশি জানে বাংলাদেশ? লগইন থাকলে নাম, ছবি ও চ্যালেঞ্জের ইতিহাস অ্যাকাউন্টে সেভ থাকবে; লগইন ছাড়াও নাম লিখে খেলা যাবে। স্কোর লিংকেই থাকে, সার্ভারে কিছু সেভ হয় না।</p>
<div class="f20-incoming" id="f20Incoming" hidden></div>
<div class="f7-row">
<label>আপনার নাম<input type="text" id="f20Name" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
</div>
<div id="f20Result" aria-live="polite"></div>
<div class="f20-play" id="f20Play" hidden>
<div class="f20-play-head"><span id="f20Progress">প্রশ্ন ১ / ১০</span><span class="f20-timer" id="f20Timer">⏱️ ২:০০</span></div>
<div class="f20-progress-track"><i id="f20ProgressBar"></i></div>
<span class="f20-tag" id="f20Tag">বাংলাদেশ ভ্রমণ</span>
<p class="f20-question" id="f20Question"></p>
<div class="f20-options" id="f20Options"></div>
<p class="f20-why" id="f20Why" aria-live="polite"></p>
</div>
<canvas class="f9-tag-canvas" id="f20Canvas" width="1080" height="1350" aria-label="ভ্রমণ কুইজ চ্যালেঞ্জ শেয়ার কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-main" id="f20Start">⚔️ নতুন চ্যালেঞ্জ শুরু করুন</button>
<button type="button" class="st-btn st-btn-blue" id="f20ShareLink" hidden>📤 বন্ধুকে চ্যালেঞ্জ পাঠান</button>
<button type="button" class="st-btn st-btn-main" id="f20Download">⬇️ চ্যালেঞ্জ কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f20Caption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="quiz">🧠 ভ্রমণ কুইজ খেলুন</a>
<a class="st-btn" href="#travel-quiz-league">🏆 কুইজ লিগ</a>
</div>
<div id="f20History"></div>
<p class="st-status" id="f20Status" aria-live="polite"></p>
<p class="st-note" id="f20SaveNote">💾 নাম ও চ্যালেঞ্জের ইতিহাস এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

<div class="st-card st-card-wide" id="travel-year-calendar">
<h2>📅 ভ্রমণ বছর ক্যালেন্ডার</h2>
<p>এক বছরের সব ভ্রমণ এক কার্ডে — ১২ মাসের রঙিন কার্ডে কোন মাসে কোথায় গেছেন তা আসে <a href="travel-grade">ভ্রমণ গ্রেডের</a> টিকের তারিখ থেকে (বানানো ভ্রমণ দেখানো হয় না)। ফাঁকা মাসে “+ পরিকল্পনা করুন” — নিচে মাস বেছে পরিকল্পনার জায়গা যোগ করা যায়। নিচে নতুন জায়গা, জেলা, এই বছরের পয়েন্ট আর মোট গ্রেডের হিসাব। ক্যালেন্ডার কার্ড ডাউনলোড করে ফেসবুকে শেয়ার করুন। লগইন থাকলে পরিকল্পনা অ্যাকাউন্টে সেভ থাকবে।</p>
<div class="f7-row">
<label>বছর<select id="f19CalYear" aria-label="ক্যালেন্ডারের বছর"></select></label>
<label>কার্ডে নাম<input type="text" id="f19CalName" placeholder="লগইন থাকলে অ্যাকাউন্টের নাম আসবে" maxlength="100"></label>
</div>
<div id="f19CalResult" aria-live="polite"></div>
<div class="f7-row">
<label>পরিকল্পনার মাস<select id="f19CalPlanMonth" aria-label="পরিকল্পনার মাস"></select></label>
<label>কোথায় যেতে চান<input type="text" id="f19CalPlanPlace" placeholder="যেমন: সেন্ট মার্টিন" maxlength="100"></label>
</div>
<canvas class="f9-tag-canvas" id="f19CalCanvas" width="1080" height="1350" aria-label="ভ্রমণ বছর ক্যালেন্ডারের শেয়ার কার্ড"></canvas>
<div class="st-actions">
<button type="button" class="st-btn st-btn-blue" id="f19CalPlanAdd">➕ পরিকল্পনা যোগ করুন</button>
<button type="button" class="st-btn st-btn-main" id="f19CalDownload">⬇️ ক্যালেন্ডার কার্ড ডাউনলোড / শেয়ার</button>
<button type="button" class="st-btn st-btn-blue" id="f19CalCaption">📋 ক্যাপশন কপি</button>
<a class="st-btn" href="#travel-year-recap">📅 বছর রিক্যাপ</a>
<a class="st-btn" href="#travel-wishlist">🧳 ভ্রমণ উইশলিস্ট</a>
</div>
<p class="st-status" id="f19CalStatus" aria-live="polite"></p>
<p class="st-note" id="f19CalSaveNote">💾 পরিকল্পনা এই ব্রাউজারে সেভ থাকে — লগইন করলে অ্যাকাউন্টেও সেভ হবে।</p>
</div>

</div>
<div class="tg-seo" style="margin-top:44px">
<h2>স্মার্ট টুলস কীভাবে কাজ করে?</h2>
<p>সব টুল আপনার ব্রাউজারেই চলে — ক্যামেরা বা আপলোড করা ছবি সার্ভারে পাঠানো হয় না। পরিকল্পনা, আবহাওয়া, হোটেল ও খরচের হিসাব, ছবির কার্ড, ভ্রমণ গ্রেড আর বন্ধুদের সঙ্গে চ্যালেঞ্জ — দরকার অনুযায়ী ওপরের তালিকা থেকে টুল বেছে নিন। কিছু টুলে লগইন করলে গ্রেড, স্কোর ও কার্ডের হিস্ট্রি অ্যাকাউন্টে সেভ থাকে; লোকেশন শেয়ার শুধু আপনার অনুমতি ও আমন্ত্রিত বন্ধুদের সঙ্গেই হয়। আনুমানিক তথ্য যাত্রার আগে যাচাই করে নিন। ভ্রমণ কুইজ চ্যালেঞ্জে সাইটের ৪৭৯ প্রশ্ন থেকে ১০ প্রশ্নে ২ মিনিটে খেলে বন্ধুকে চ্যালেঞ্জ পাঠানো যায়।</p>
<p>আরও টুল: <a href="photocard">ফটোকার্ড বানান</a> · <a href="travel-grade">আমার ভ্রমণ গ্রেড</a> · <a href="where-today">আজ কোথায় যাব?</a> · <a href="quiz">ভ্রমণ কুইজ</a> · <a href="map">মানচিত্র</a> · <a href="food-map">খাবারের ম্যাপ</a></p>
<div class="tg-keywords"><span>AR পোস্টকার্ড</span><span>ভয়েস গাইড বাংলা</span><span>অফলাইন ম্যাপ বাংলাদেশ</span><span>খাবার ম্যাপ</span><span>ছবি থেকে জায়গা চেনা</span><span>আবহাওয়া অ্যালার্ট</span><span>হোটেল দাম তুলনা</span><span>খরচ ভাগ ক্যালকুলেটর</span><span>জরুরি SOS</span><span>স্থানীয় গাইড</span><span>সূর্যোদয়ের সময় বাংলাদেশ</span><span>তারা দেখার ম্যাপ</span><span>নদী ভ্রমণ প্ল্যান</span><span>উৎসব ক্যালেন্ডার</span><span>ছবি প্রতিযোগিতা</span><span>ভ্রমণ বাজেট প্ল্যান</span><span>ভিড় মিটার</span><span>স্থানীয় ইভেন্ট</span><span>ছবি এডিট ফিল্টার</span><span>ভ্রমণ সঙ্গী</span><span>গ্রুপ চ্যাট</span><span>ভ্রমণ পয়েন্ট রিওয়ার্ড</span><span>ভ্রমণ ক্যালেন্ডার শেয়ার</span><span>স্থানীয় আবহাওয়া রিপোর্ট</span><span>ছবি লোকেশন ট্যাগ</span><span>ট্রিপ বাজেট অ্যালার্ট</span><span>বন্ধু রিভিউ</span><span>ভ্রমণ রুট ম্যাপ</span><span>ছবি অ্যালবাম</span><span>ট্রিপ নোট</span><span>বন্ধু চ্যালেঞ্জ</span><span>ভ্রমণ গল্প লেখা</span><span>বন্ধুর লোকেশন শেয়ার</span><span>আমার বাংলাদেশ র‍্যাংক</span><span>বন্ধুকে চ্যালেঞ্জ কার্ড</span><span>৬৪ জেলা সার্টিফিকেট</span><span>ভ্রমণ বছর রিক্যাপ</span><span>ছবি থেকে পোস্টার</span><span>ভ্রমণ মুড কার্ড</span><span>ভ্রমণ কুইজ লিগ</span><span>আমার ম্যাপ পোস্টার</span><span>ভ্রমণ উইশলিস্ট</span><span>ছবি ক্যাপশন কার্ড</span><span>জেলা কুইজ</span><span>ভ্রমণ প্যাকিং লিস্ট</span><span>আমার ট্রিপ কার্ড</span><span>আমার সেরা ছবি</span><span>সপ্তাহের সেরা গল্প</span><span>জেলা পাসপোর্ট</span><span>district passport bangladesh</span><span>আমার ভ্রমণ সিনেমা কার্ড</span><span>জেলা ব্যাজ সংগ্রহ</span><span>ভ্রমণ বছর ক্যালেন্ডার</span><span>travel cinema card bangladesh</span><span>district badge collection bangladesh</span><span>travel year calendar bangladesh</span><span>ভ্রমণ কুইজ চ্যালেঞ্জ</span><span>quiz challenge bangladesh</span><span>smart travel tools bangladesh</span></div>
</div>
</div></section>
"""
    # কুইজ প্রশ্নের সংখ্যা quiz-data থেকে বসে (আগে ৪৭৯ hardcoded ছিল,
    # ব্যাংক বাড়লেই stale হয়ে যেত — হোমপেজ/quiz পেজের সঙ্গে মিলবে)।
    _qz_bn = bn_num(_quiz_bank_total())
    main_html = (main_html.replace("৪৭৯টি প্রশ্ন", f"{_qz_bn}টি প্রশ্ন")
                          .replace("৪৭৯ প্রশ্ন", f"{_qz_bn} প্রশ্ন"))
    _raw_main_html = main_html
    main_html = _organize_smart_tools(main_html)
    _st_scripts = ('<script src="js/food-data.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/smart-tools-data.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/emergency-data.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/holidays.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/travel-grade-data.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/where-today-data.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/bd-district-paths.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/quiz-data.js?v=20261222tokenkeep" defer></script>'
                   '<script src="js/smart-tools-bundle.js?v=20261222tokenkeep" defer></script>\n')
    _tool_ids_js = ",".join(
        '"' + cid + '"' for _g in SMART_GROUPS for cid in _g[4])
    _hub_scripts = (
        '<script>(function(){'
        'var tools=[' + _tool_ids_js + '];'
        'var h=location.hash.replace("#","");'
        # পুরোনো শেয়ার লিংক (/smart-tools?trip=…#calendar-share বা
        # hash ছাড়া ?trip=/?review=) টুলের নিজের পেজে পাঠানো হয়,
        # যাতে বন্ধুর পাঠানো ডেটা হারিয়ে না যায়।
        'var pm={trip:"calendar-share",review:"friend-review"};'
        'for(var k in pm){if(new RegExp("[?&]"+k+"=").test(location.search)){'
        'location.replace("smart-tools/"+pm[k]+location.search+"#"+pm[k]);return;}}'
        'if(tools.indexOf(h)>-1){location.replace("smart-tools/"+h+location.search+"#"+h);return;}'
        'if(h.indexOf("group-")===0){var t=document.getElementById("smart-"+h);'
        'if(t)t.scrollIntoView();}'
        'var input=document.getElementById("stToolSearch");if(!input)return;'
        'var cards=[].slice.call(document.querySelectorAll(".smart-split-tools .smart-group-grid a"));'
        'var sections=[].slice.call(document.querySelectorAll(".smart-group-section"));'
        'var count=document.getElementById("stSearchCount");'
        'function norm(x){return (x||"").toLowerCase().replace(/[-_]/g," ");}'
        'input.addEventListener("input",function(){'
        'var q=norm(input.value.trim());var shown=0;'
        'cards.forEach(function(a){'
        'var hay=norm(a.textContent+" "+a.getAttribute("href"));'
        'var ok=!a.hasAttribute("data-tool-off")&&'
        '(!q||q.split(/\\s+/).every(function(w){return hay.indexOf(w)>-1;}));'
        'a.style.display=ok?"":"none";if(ok)shown++;});'
        'sections.forEach(function(sec){'
        'var any=[].slice.call(sec.querySelectorAll(".smart-group-grid a"))'
        '.some(function(a){return a.style.display!=="none";});'
        'sec.style.display=any?"":"none";});'
        'count.textContent=q?(shown?shown+"টি টুল পাওয়া গেছে":"কোনো টুল পাওয়া যায়নি — অন্য নামে খুঁজুন"):"";'
        '});})();</script>\n')
    page = shell(title, desc, main_html, prefix="", current="smart-tools",
                 canonical=f"{SITE}/smart-tools", og_type="website",
                 image=f"{SITE}/images/home-cover.jpg",
                 keywords=["স্মার্ট ভ্রমণ টুলস", "AR পোস্টকার্ড", "ভয়েস গাইড বাংলা",
                           "অফলাইন ম্যাপ বাংলাদেশ", "খাবার ম্যাপ",
                           "ছবি থেকে জায়গা চেনা", "আবহাওয়া অ্যালার্ট বাংলাদেশ", "হোটেল দাম তুলনা",
                           "খরচ ভাগ ক্যালকুলেটর", "জরুরি SOS", "স্থানীয় গাইড",
                           "সূর্যোদয়ের সময় বাংলাদেশ", "তারা দেখার ম্যাপ",
                           "নদী ভ্রমণ প্ল্যান", "উৎসব ক্যালেন্ডার",
                           "ছবি প্রতিযোগিতা", "গ্রুপ চ্যাট", "ভ্রমণ পয়েন্ট রিওয়ার্ড", "ভ্রমণ ক্যালেন্ডার শেয়ার", "স্থানীয় আবহাওয়া রিপোর্ট", "ছবি লোকেশন ট্যাগ", "ট্রিপ বাজেট অ্যালার্ট", "বন্ধু রিভিউ", "ভ্রমণ রুট ম্যাপ", "ছবি অ্যালবাম", "ট্রিপ নোট", "বন্ধু চ্যালেঞ্জ", "ভ্রমণ গল্প লেখা", "বন্ধুর লোকেশন শেয়ার", "আমার বাংলাদেশ র‍্যাংক", "বন্ধুকে চ্যালেঞ্জ কার্ড", "৬৪ জেলা সার্টিফিকেট", "ভ্রমণ বছর রিক্যাপ", "ছবি থেকে পোস্টার", "ভ্রমণ মুড কার্ড", "ভ্রমণ কুইজ লিগ", "আমার ম্যাপ পোস্টার", "ভ্রমণ উইশলিস্ট", "ছবি ক্যাপশন কার্ড", "জেলা কুইজ", "ভ্রমণ প্যাকিং লিস্ট", "আমার ট্রিপ কার্ড", "আমার সেরা ছবি", "সপ্তাহের সেরা গল্প", "জেলা পাসপোর্ট", "district passport bangladesh", "আমার ভ্রমণ সিনেমা কার্ড", "জেলা ব্যাজ সংগ্রহ", "ভ্রমণ বছর ক্যালেন্ডার", "travel cinema card bangladesh", "district badge collection bangladesh", "travel year calendar bangladesh", "ভ্রমণ কুইজ চ্যালেঞ্জ", "quiz challenge bangladesh", "weekly best story bangladesh", "my best photo bangladesh", "smart travel tools bangladesh"],
                 jsonld=[{"@context": "https://schema.org", "@type": "WebApplication",
                          "name": "স্মার্ট ভ্রমণ টুলস",
                          "alternateName": "Smart Travel Tools Bangladesh",
                          "url": f"{SITE}/smart-tools", "inLanguage": "bn",
                          "applicationCategory": "TravelApplication",
                          "operatingSystem": "Web", "description": desc,
                          "publisher": ORG,
                          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "BDT"}},
                         breadcrumb_ld([("হোম", SITE + "/"),
                                        ("স্মার্ট ভ্রমণ টুলস", f"{SITE}/smart-tools")])],
                 extra_tail=_hub_scripts)
    (ROOT / "smart-tools.html").write_text(page, encoding="utf-8")
    build_tool_pages(_raw_main_html, _st_scripts)
    print(f"smart-tools: {len(places)} places")
    return len(places)


def build_editorial_policy():
    """সম্পাদকীয় নীতি (/editorial-policy) — তথ্য যাচাই, খরচ/ভাড়ার
    আনুমানিক হিসাব, ছবির ক্রেডিট ও সংশোধনের নিয়ম (audit 2026-12-26)।"""
    article = """
<p><em>সর্বশেষ হালনাগাদ: ২৬ ডিসেম্বর ২০২৬</em></p>
<p>ভ্রমণ আর গল্পের লেখা তৈরি করেন <strong>মোঃ আহসান হাবিব ইমন</strong>। এই পেজে সহজ করে বলা হলো — আমরা তথ্য কীভাবে যাচাই করি, খরচ ও ভাড়ার হিসাব কীভাবে দিই, ছবির ক্রেডিট কীভাবে রাখি, আর ভুল পেলে কীভাবে সংশোধন করি।</p>
<h2>তথ্য যাচাই</h2>
<p>প্রতিটি গাইড প্রকাশের আগে গুরুত্বপূর্ণ তথ্য একাধিক জায়গায় মিলিয়ে দেখার চেষ্টা করা হয়। যেখানে সূত্রভেদে হিসাব আলাদা — যেমন কোনো জায়গার আয়তন, প্রতিষ্ঠার সাল বা সংখ্যা — সেখানে একটিমাত্র সংখ্যাকে নিশ্চিত বলে দাবি না করে “প্রায়”, “বলা হয়” বা “একাধিক সূত্রে আছে” ধরনের ভাষা ব্যবহার করা হয়। লোককথাকে লোককথা হিসেবেই লেখা হয়, প্রমাণিত ইতিহাস হিসেবে নয়।</p>
<p>বন্ধ বা নিষেধাজ্ঞা চলা জায়গার ক্ষেত্রে সতর্কতা স্পষ্ট করে দেওয়া হয় এবং বুকিং বা অগ্রিম টাকা না দেওয়ার পরামর্শ থাকে। অবস্থা বদলাতে পারে বলে যাওয়ার আগে সংশ্লিষ্ট জেলা প্রশাসন বা কর্তৃপক্ষের সর্বশেষ নোটিশ যাচাই করতে বলা হয়।</p>
<h2>খরচ, ভাড়া ও সময়সূচি</h2>
<p>খরচ, রুট, ভাড়া ও সময়সূচি সময়ের সঙ্গে বদলাতে পারে। তাই গাইডে দেওয়া হিসাব শুধু প্রাথমিক ধারণা — আনুমানিক পরিসরে দেওয়া হয়, নির্দিষ্ট দামের প্রতিশ্রুতি হিসেবে নয়। যেখানে নির্ভরযোগ্য হিসাব পাওয়া যায়নি, সেখানে সংখ্যা বানিয়ে না দিয়ে যাচাই করে নিতে বলা হয়। ভ্রমণের আগে সর্বশেষ তথ্য কাউন্টার, হোটেল বা অফিসিয়াল সূত্র থেকে যাচাই করে নিন।</p>
<h2>হোটেল ও ফোন নম্বর</h2>
<p>হোটেল ও রিসোর্টের নাম, ঠিকানা, আনুমানিক ভাড়া ও ফোন নম্বর তথ্যের জন্য দেওয়া হয়; আমরা কোনো বুকিং নিই না এবং কোনো বুকিংয়ের নিশ্চয়তাও দিই না। নম্বর বদলাতে পারে বা ভুল থাকতে পারে, তাই অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিজে যাচাই করুন। ভুয়া পেজ ও অগ্রিম টাকার প্রতারণা এড়ানোর নিয়ম নিয়ে আলাদা গাইডও সাইটে আছে।</p>
<h2>ছবি ও ক্রেডিট</h2>
<p>সাইটের লেখা আমাদের নিজস্ব। অনেক ছবি Wikimedia Commons-এর মুক্ত লাইসেন্সের ছবি; পোস্টের ভেতরে ছবির নিচে ছবি তোলা ব্যক্তির নাম, লাইসেন্স ও মূল ছবির লিংক দেওয়ার চেষ্টা করা হয়। নিজস্ব কভার না থাকলে কার্ডে জেলার যে ছবি ধার করে দেখানো হয়, পোস্ট পেজে সেই ছবির ক্রেডিটও দেখানো হয়। ছোট কার্ডের ছবিতে (থাম্বনেইলে) ক্রেডিট দেখানো হয় না — পোস্ট খুললেই ক্রেডিট পাওয়া যায়। মানচিত্র ও অন্যান্য মুক্ত উপকরণের উৎস <a href="credits">ওপেন সোর্স ও কৃতজ্ঞতা</a> পেজে দেওয়া আছে। কোনো ছবির ক্রেডিট বা লাইসেন্স নিয়ে আপত্তি থাকলে আমাদের জানান, যাচাই করে ঠিক করা হবে।</p>
<h2>সংশোধন</h2>
<p>কোনো তথ্য ভুল মনে হলে বা বদলে গিয়ে থাকলে <a href="contact">যোগাযোগ</a> পেজ থেকে বা <a href="mailto:info@vromonargolpo.com">info@vromonargolpo.com</a> ঠিকানায় জানান। যাচাই করে সঠিক মনে হলে লেখা হালনাগাদ করা হয়। পাঠকের পাঠানো তথ্য যাচাই ছাড়া সরাসরি প্রকাশ করা হয় না।</p>
<h2>বিজ্ঞাপন ও স্বাধীনতা</h2>
<p>সাইটে বিজ্ঞাপন দেখানো হতে পারে, কিন্তু কোন জায়গা বা হোটেল গাইডে থাকবে তা বিজ্ঞাপন দিয়ে ঠিক হয় না। কোনো লেখা স্পনসর করা হলে তা লেখার ভেতরেই স্পষ্ট করে জানানো হবে।</p>
<p>আমাদের সম্পর্কে আরও জানতে <a href="about">আমাদের সম্পর্কে</a> পেজটি পড়ুন।</p>
"""
    main_html = hero('<a href="./">হোম</a> › সম্পাদকীয় নীতি', "সম্পাদকীয় নীতি",
                     "তথ্য যাচাই, আনুমানিক খরচ, ছবির ক্রেডিট ও সংশোধনের নিয়ম।") + f"""
<section class="section"><div class="container about-wrap"><article class="guide-article about-article">{article}</article></div></section>"""
    (ROOT / "editorial-policy.html").write_text(
        shell("সম্পাদকীয় নীতি",
              "ভ্রমণ আর গল্পের সম্পাদকীয় নীতি — তথ্য কীভাবে যাচাই করা হয়, খরচ ও ভাড়া কেন আনুমানিক, ছবির ক্রেডিট ও ভুল সংশোধনের নিয়ম। Editorial policy of Vromon Ar Golpo.",
              main_html, prefix="", current="editorial-policy",
              canonical=SITE + "/editorial-policy", og_type="website",
              keywords=["সম্পাদকীয় নীতি", "editorial policy", "তথ্য যাচাই", "ছবির ক্রেডিট"],
              jsonld=[{"@context": "https://schema.org", "@type": "WebPage",
                       "name": "সম্পাদকীয় নীতি", "url": SITE + "/editorial-policy",
                       "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"),
                                     ("সম্পাদকীয় নীতি", SITE + "/editorial-policy")])]),
        encoding="utf-8")
    print("editorial-policy page built")

def build_feed(posts, limit=50):
    """feed.xml — সর্বশেষ `limit`টি লাইভ পোস্ট (posts আগেই নতুন->পুরোনো সাজানো)।"""
    from xml.sax.saxutils import escape as _x
    items = []
    for p in posts[:limit]:
        url = f"{SITE}/posts/{p['slug']}"
        desc = (p.get("description") or "").strip()
        if not desc:
            body = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", p.get("body", ""))
            body = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", body)
            body = re.sub(r"[#>*`_]", " ", body)
            desc = re.sub(r"\s+", " ", body).strip()[:300]
        pub = _rfc822(p.get("published") or p.get("date") or "")
        img, _ = post_card_image(p)
        if img and img.startswith("/"):
            img = SITE + img
        mime = ""
        if img:
            ext = img.lower().split("?")[0].rsplit(".", 1)[-1]
            mime = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
                    "webp": "image/webp", "gif": "image/gif"}.get(ext, "")
        lines = ["  <item>",
                 f"    <title>{_x(p['title'])}</title>",
                 f"    <link>{_x(url)}</link>",
                 f'    <guid isPermaLink="true">{_x(url)}</guid>']
        if pub:
            lines.append(f"    <pubDate>{pub}</pubDate>")
        lines.append("    <dc:creator>মোঃ আহসান হাবিব ইমন</dc:creator>")
        if p.get("category"):
            lines.append(f"    <category>{_x(p['category'])}</category>")
        if p.get("district"):
            lines.append(f"    <category>{_x(p['district'])}</category>")
        lines.append(f"    <description>{_x(desc)}</description>")
        if img and mime:
            lines.append(f'    <enclosure url="{_x(img, {chr(34): "&quot;"})}" type="{mime}"/>')
            lines.append(f'    <media:content url="{_x(img, {chr(34): "&quot;"})}" medium="image" type="{mime}"/>')
        lines.append("  </item>")
        items.append("\n".join(lines))
    latest = _rfc822(max(((p.get("published") or p.get("date") or "")
                           for p in posts), default=""))
    feed = "\n".join([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/" '
        'xmlns:media="http://search.yahoo.com/mrss/">',
        "<channel>",
        "  <title>ভ্রমণ আর গল্প</title>",
        f"  <link>{SITE}/</link>",
        "  <description>বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড, হোটেল ও রিসোর্ট, "
        "ট্রেন-বাসের তথ্য, জরুরি নম্বর আর ভ্রমণ টিপস — সব এক জায়গায়, ভ্রমণ আর গল্পে।</description>",
        "  <language>bn</language>",
        f'  <atom:link href="{FEED_URL}" rel="self" type="application/rss+xml"/>',
        "  <image>",
        f"    <url>{SITE}/images/logo.png</url>",
        "    <title>ভ্রমণ আর গল্প</title>",
        f"    <link>{SITE}/</link>",
        "  </image>",
    ] + ([f"  <lastBuildDate>{latest}</lastBuildDate>"] if latest else [])
      + items + ["</channel>", "</rss>", ""])
    (ROOT / "feed.xml").write_text(feed, encoding="utf-8")
    return len(items)

# ---------- SEO finalize (2026-12-20 অডিট) ----------
# সব তৈরি পেজে শেষ ধাপে SEO ঠিক করা — যাতে কোন builder বানালেও নিয়ম এক থাকে।
INDEXNOW_KEY = "18396716c2104edfa230c99c332b6afe"
_HREFLANG_PAIRS = {
    "/": (SITE + "/", SITE + "/en/"),
    "/about": (SITE + "/about", SITE + "/en/about"),
    "/districts/": (SITE + "/districts/", SITE + "/en/districts"),
    "/posts/": (SITE + "/posts/", SITE + "/en/posts/"),
}
_NOINDEX_PATHS = {"/profile", "/search"}
# English profile/search Google-এ index হবে (user 2026-12-28) —
# বাংলা সংস্করণ থেকে কপি হওয়া noindex এখানে index করে দেওয়া হয়।
_INDEX_PATHS = {"/en/profile", "/en/search"}
# Bangladesh থেকে English পেজ খুললে বাংলা সংস্করণে যাবে (user
# 2026-12-28)। Static site — server geo নেই, তাই browser timezone
# Asia/Dhaka (timezone না পেলে browser language bn) দেখা হয়।
# Search bot/headless কখনো redirect নয় (index ঠিক থাকবে), আর
# নিজে English বেছে নেওয়া থাকলে (vag-lang=en) redirect নয়।
_BD_TO_BN_SNIPPET = (
    '<script>/* bd-to-bn */(function(){try{'
    'if(!/^\\/en(\\/|$)/.test(location.pathname))return;'
    'var ua=navigator.userAgent||"";'
    'if(/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|'
    'whatsapp|telegram|twitterbot|linkedinbot|pinterest|googleother|'
    'google-inspectiontool|chrome-lighthouse|headless/i.test(ua))return;'
    'if(navigator.webdriver)return;'
    'var pref=null;try{pref=localStorage.getItem("vag-lang");}catch(e){}'
    'if(pref==="en")return;'
    'var tz="";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||"";}catch(e){}'
    'var langs=navigator.languages||[navigator.language||""];'
    'var bnLang=false;for(var i=0;i<langs.length;i++){'
    'if(/^bn\\b/i.test(langs[i]||"")){bnLang=true;break;}}'
    'if(tz!=="Asia/Dhaka"&&!(!tz&&bnLang))return;'
    'var p=location.pathname.replace(/^\\/en(?=\\/|$)/,"")||"/";'
    'if(p===location.pathname)return;'
    'location.replace(p+location.search+location.hash);'
    '}catch(e){}})();</script>\n'
)

def _trim_desc(d, limit=160):
    """Meta description পরিষ্কার বাক্যে শেষ (SEO safe 2027-01-02):
    ellipsis দিয়ে কাটা নয় — বাক্য, না হলে শেষ কমা/ড্যাশে থেমে
    দাঁড়ি/period। তালিকা-ধরনের description-ও snippet-এ পরিষ্কার দেখায়।"""
    d = re.sub(r"\s+", " ", d or "").strip()
    core = d[:-1].rstrip() if d.endswith("…") else d
    if len(core) <= limit and core.endswith(("।", ".")):
        return core
    if len(d) <= limit and not d.endswith("…"):
        return d
    cut = core[:limit].rsplit(" ", 1)[0]
    for sep in ("। ", ". "):
        idx = cut.rfind(sep)
        if idx >= 90:
            return cut[:idx + 1]
    # তালিকা: শেষ কমায় থামা (নাম অর্ধেক কাটা নয়)
    idx = cut.rfind(",")
    if idx >= 90:
        cut = cut[:idx]
    cut = cut.rstrip(" ,;—–-")
    return cut + ("।" if re.search(r"[\u0980-\u09FF]", cut) else ".")


# সিকিউরিটি মেটা (২০২৬-১২-২২): GitHub Pages-এ HTTP হেডার বসানো যায় না,
# তাই ব্রাউজারে কাজ করে এমন মেটা ট্যাগ সব পেজে (অ্যাডমিনসহ) বসে।
# CSP ইচ্ছে করে নিরাপদ-ঢিলা: inline স্ক্রিপ্ট/স্টাইল, Firebase, Google
# Translate/CSE/GA, Wikimedia ছবি, আবহাওয়া API — কিছুই আটকাবে না;
# আটকাবে http-তে নামা (upgrade-insecure-requests), object/embed,
# base হাইজ্যাক আর বাইরের অজানা সাইটে ফর্ম পাঠানো।
# আসল HTTP হেডার (HSTS/X-Frame-Options ইত্যাদি) _headers ও .htaccess-এ
# আছে — Cloudflare সামনে বসালে/নিজের সার্ভারে গেলে সেগুলো কাজ করবে।
SECURITY_META = (
    '<meta name="referrer" content="strict-origin-when-cross-origin">\n'
    '<meta http-equiv="Content-Security-Policy" content="'
    "default-src 'self' https: data: blob:; "
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://www.gstatic.com https://translate.google.com https://www.google.com; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "img-src 'self' https: data: blob:; "
    "font-src 'self' https://fonts.gstatic.com data:; "
    "connect-src 'self' https: wss:; "
    "frame-src 'self' https://www.google.com https://www.youtube.com https://www.facebook.com https://translate.google.com; "
    "media-src 'self' https: data: blob:; "
    "worker-src 'self' blob:; "
    "manifest-src 'self'; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "form-action 'self' https://www.google.com https://cse.google.com "
    "https://translate.google.com; "
    'upgrade-insecure-requests">\n'
)

def _add_security_meta(txt):
    txt = re.sub(r'<meta name="referrer" content="[^"]*">\n?', "", txt)
    txt = re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">\n?', "", txt)
    if "</head>" in txt:
        txt = txt.replace("</head>", SECURITY_META + "</head>", 1)
    return txt

def seo_finalize(posts):
    """canonical/hreflang/noindex/title/desc/JSON-LD SearchAction ঠিক করা।"""
    # JS min (গতি 2026-12-26): tools/minify_js.py-এর manifest-এ সোর্সের
    # hash মিললেই .min.js চলবে; সোর্স বদলে গেলে (বা CI-তে ডেটা JS নতুন
    # তৈরি হলে) আসল .js-ই যাবে — পুরোনো min কখনো নয়।
    _min_js = set()
    try:
        _manifest = json.loads(
            (ROOT / "tools" / "js-min-manifest.json").read_text(encoding="utf-8"))
    except Exception:
        _manifest = {}
    for _name, _hash in _manifest.items():
        _src = ROOT / "js" / f"{_name}.js"
        if _src.exists() and (ROOT / "js" / f"{_name}.min.js").exists() \
                and hashlib.sha256(_src.read_bytes()).hexdigest() == _hash:
            _min_js.add(_name)
    latest = max(((p.get("updated") or p.get("published") or p.get("date") or "")[:10]
                  for p in posts), default="")
    changed = 0
    # OG image unique (audit 2026-12-30): একই og:image অনেক পেজে থাকলে
    # পেজের নিজের যাচাই করা body ছবি, না থাকলে images/covers-এর
    # যাচাই করা cover থেকে আলাদা ছবি। BN/EN জোড়া একই ছবি পায়।
    _og_assign = {}
    try:
        _files = [f for f in sorted(ROOT.rglob("*.html"))
                  if not f.relative_to(ROOT).as_posix().startswith(("admin/", "content/", "tools/"))
                  and "preview" not in f.relative_to(ROOT).as_posix()]
        def _topic(rel):
            return rel[3:] if rel.startswith("en/") else rel
        _info = {}
        for f in _files:
            rel = f.relative_to(ROOT).as_posix()
            txt0 = f.read_text(encoding="utf-8", errors="ignore")
            m0 = re.search(r'<meta property="og:image" content="([^"]+)"', txt0)
            imgs = []
            for src in re.findall(r'<img[^>]+src="([^"]+)"', txt0):
                src = html.unescape(src)
                if any(x in src for x in ("logo", "avatar", "home-cover", "facebook.com/tr", "signature")):
                    continue
                if src.startswith("http"):
                    u = src
                elif "images/" in src:
                    u = SITE + "/images/" + src.split("images/", 1)[1]
                else:
                    continue
                u = re.sub(r"-\d+\.webp$", ".jpg", u)
                u = u.replace("width=480", "width=1200")
                if u not in imgs:
                    imgs.append(u)
            _info.setdefault(_topic(rel), {"og": m0.group(1) if m0 else "", "imgs": imgs})
        _used = set()
        # scheduled/draft পোস্টের cover OG pool-এ নয় — না হলে অন্য পেজের
        # og:image-এ লুকানো পোস্টের slug/ছবি আগেই বেরিয়ে যায়
        import datetime as _dt2
        _now2 = _dt2.datetime.now(_dt2.timezone(_dt2.timedelta(hours=6))).strftime("%Y-%m-%dT%H:%M")
        _hidden_covers = set()
        for _md in (ROOT / "content" / "posts").glob("*.md"):
            _fm = _md.read_text(encoding="utf-8", errors="ignore")[:2000]
            def _f(k, _fm=_fm):
                _m = re.search(rf"^{k}:\s*\"?([^\"\n]+)", _fm, re.M)
                return _m.group(1).strip() if _m else ""
            if _f("draft").lower() == "true" or (_f("published") or _f("date"))[:16] > _now2:
                if _f("cover"):
                    _hidden_covers.add(SITE + _f("cover"))
        _pool = [f"{SITE}/images/covers/{c.name}" for c in sorted((ROOT / "images" / "covers").glob("*.jpg"))
                 if f"{SITE}/images/covers/{c.name}" not in _hidden_covers]
        _pool += sorted({u for v in _info.values() for u in v["imgs"] if "commons.wikimedia.org" in u})
        # homepage home-cover রাখে, বাকি generic বদলায়
        for topic in sorted(_info, key=lambda x: (x != "index.html", x)):
            og0 = _info[topic]["og"]
            generic = og0.split("?")[0] in (f"{SITE}/images/home-cover.jpg", f"{SITE}/images/logo.png", "") or og0.split("?")[0] in _hidden_covers
            if og0 and not generic and og0 not in _used:
                _og_assign[topic] = og0; _used.add(og0); continue
            if topic == "index.html":
                _og_assign[topic] = f"{SITE}/images/home-cover.jpg"; _used.add(_og_assign[topic]); continue
            cand = [u for u in _info[topic]["imgs"] if u not in _used]
            if not cand:
                slug = topic.replace("/", "-")
                cand = [u for u in _pool if u not in _used and any(w in u.lower() for w in slug.split("-") if len(w) > 4)]
            if not cand:
                cand = [u for u in _pool if u not in _used]
            if cand:
                _og_assign[topic] = cand[0]; _used.add(cand[0])
            elif og0:
                _og_assign[topic] = og0
    except Exception:
        _og_assign = {}
    for f in sorted(ROOT.rglob("*.html")):
        rel = f.relative_to(ROOT).as_posix()
        if rel.startswith("admin/"):
            # অ্যাডমিনে SEO নয়, শুধু cache version হালনাগাদ —
            # না হলে পুরোনো auth.js/admin JS ক্যাশ থেকে চলতে থাকে
            _atxt = f.read_text(encoding="utf-8", errors="ignore")
            _anew = re.sub(r"v=2026[0-9a-z]+", "v=20261230admintravelers1", _atxt)
            _anew = _add_security_meta(_anew)
            if _anew != _atxt:
                f.write_text(_anew, encoding="utf-8")
            continue
        if rel.startswith(("content/", "tools/")) or "preview" in rel:
            continue
        if rel == "index.html":
            path = "/"
        elif rel.endswith("/index.html"):
            path = "/" + rel[:-len("index.html")]
        else:
            path = "/" + rel[:-len(".html")]
        url = SITE + path
        txt = f.read_text(encoding="utf-8", errors="ignore")
        orig = txt
        txt = txt.replace("{SITE}", SITE)
        # ARIA: role ছাড়া div/span/ul/li/p-তে aria-label নিষিদ্ধ (PageSpeed)
        def _aria_fix(m):
            tag, attrs = m.group(1), m.group(2)
            if 'role=' in attrs:
                return m.group(0)
            role = 'img' if 'footer-journey' in attrs or 'topbar-text' in attrs else 'group'
            return f'<{tag}{attrs} role="{role}">'
        txt = re.sub(r'<(div|span|ul|li|p)(\b[^>]*?aria-(?:label|labelledby)="[^"]*"[^>]*?)>', _aria_fix, txt)
        txt = _add_security_meta(txt)
        # canonical: পেজের নিজের clean URL-ই হবে
        txt = re.sub(r'<link rel="canonical" href="[^"]*">',
                     f'<link rel="canonical" href="{url}">', txt, count=1)
        if 'rel="canonical"' not in txt and "</head>" in txt:
            txt = txt.replace("</head>", f'<link rel="canonical" href="{url}">\n</head>', 1)
        # RSS autodiscovery — সব পেজের head-এ feed.xml-এর লিংক
        if 'type="application/rss+xml"' in txt:
            txt = re.sub(r'<link rel="alternate" type="application/rss\+xml"[^>]*>',
                         FEED_LINK_TAG, txt, count=1)
        elif "</head>" in txt:
            txt = txt.replace("</head>", FEED_LINK_TAG + "\n</head>", 1)
        # og:url canonical-এর সঙ্গে মিলিয়ে
        txt = re.sub(r'(<meta property="og:url" content=")[^"]*(")',
                     r"\g<1>" + url + r"\g<2>", txt, count=1)
        _og_new = _og_assign.get(rel[3:] if rel.startswith("en/") else rel)
        if _og_new:
            if 'property="og:image"' in txt:
                txt = re.sub(r'(<meta property="og:image" content=")[^"]*(")',
                             r"\g<1>" + _og_new + r"\g<2>", txt, count=1)
            elif "</head>" in txt:
                txt = txt.replace("</head>", f'<meta property="og:image" content="{_og_new}">\n</head>', 1)
            if 'name="twitter:image"' in txt:
                txt = re.sub(r'(<meta name="twitter:image" content=")[^"]*(")',
                             r"\g<1>" + _og_new + r"\g<2>", txt, count=1)
        # Google search result-এ লিংকের উপরে ডোমেইনের বদলে সাইটের নাম
        # "ভ্রমণ আর গল্প" — সব পেজে একই og:site_name/application-name
        # সব পুরোনো cache এক নতুন সংস্করণে (2026-12-21 SEO অডিট;
        # 2027-01-02 font CSS বদলায় css2 — নতুন .min.css ক্যাশ ভাঙতে)
        txt = re.sub(r"v=202[0-9][0-9a-z]+", "v=20270102css2", txt)
        # hreflang: প্রতিটি পেজের বাংলা/English জোড়া (en mirror আছে সব পেজের)
        if path not in ("/404", "/en/404"):  # profile/search-এও hreflang (audit 2026-12-25)
            txt = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?', "", txt)
            _bn_path = path[3:] if path.startswith("/en/") else ("/" if path == "/en" else path)
            if not _bn_path.startswith("/"):
                _bn_path = "/" + _bn_path
            _bn, _en = SITE + _bn_path, SITE + "/en" + ("" if _bn_path == "/" else _bn_path)
            if _bn_path == "/":
                _en = SITE + "/en/"
            txt = txt.replace("</head>",
                f'<link rel="alternate" hreflang="bn" href="{_bn}">\n'
                f'<link rel="alternate" hreflang="en" href="{_en}">\n'
                f'<link rel="alternate" hreflang="x-default" href="{_bn}">\n</head>', 1)
        # twitter:image না থাকলে og:image থেকে
        if 'name="twitter:image"' not in txt:
            _og = re.search(r'<meta property="og:image" content="([^"]*)"', txt)
            if _og:
                txt = txt.replace("</head>",
                    f'<meta name="twitter:image" content="{_og.group(1)}">\n</head>', 1)
        txt = txt.replace('<img id="heroPhotoB" alt="">',
            '<img id="heroPhotoB" alt="বাংলাদেশের দর্শনীয় জায়গা — ভ্রমণ আর গল্প" width="1200" height="630">')
        if 'property="og:site_name"' in txt:
            txt = re.sub(r'<meta property="og:site_name" content="[^"]*">',
                         '<meta property="og:site_name" content="ভ্রমণ আর গল্প">', txt, count=1)
        elif "</head>" in txt:
            txt = txt.replace("</head>",
                '<meta property="og:site_name" content="ভ্রমণ আর গল্প">\n</head>', 1)
        if 'name="application-name"' in txt:
            txt = re.sub(r'<meta name="application-name" content="[^"]*">',
                         '<meta name="application-name" content="ভ্রমণ আর গল্প">', txt, count=1)
        elif "</head>" in txt:
            txt = txt.replace("</head>",
                '<meta name="application-name" content="ভ্রমণ আর গল্প">\n'
                '<meta name="apple-mobile-web-app-title" content="ভ্রমণ আর গল্প">\n</head>', 1)
        # বাংলা profile/search: Google-এ index নয় (ব্যক্তিগত/সার্চ পেজ)।
        # English profile/search index হবে (user 2026-12-28)।
        if path in _NOINDEX_PATHS:
            txt = re.sub(r'<meta name="robots" content="[^"]*">',
                         '<meta name="robots" content="noindex,follow">', txt, count=1)
        elif path in _INDEX_PATHS:
            txt = re.sub(r'<meta name="robots" content="[^"]*">',
                         '<meta name="robots" content="index,follow,'
                         'max-image-preview:large,max-snippet:-1">', txt, count=1)
            if 'name="robots"' not in txt and "</head>" in txt:
                txt = txt.replace("</head>",
                    '<meta name="robots" content="index,follow,'
                    'max-image-preview:large,max-snippet:-1">\n</head>', 1)
        # Bangladesh থেকে English পেজ খুললে বাংলা (শুধু /en/ পেজে,
        # bot ও নিজে-English-বেছে-নেওয়া বাদে — _BD_TO_BN_SNIPPET)
        txt = re.sub(r"<script>/\* bd-to-bn \*/.*?</script>\n?", "", txt, flags=re.S)
        if (path == "/en" or path.startswith("/en/")) and "<head>" in txt:
            txt = txt.replace("<head>", "<head>\n" + _BD_TO_BN_SNIPPET, 1)
        # Google search result-এ বড় ছবি (thumbnail) আসার অনুমতি
        elif 'name="robots"' in txt and "max-image-preview" not in txt:
            txt = re.sub(r'<meta name="robots" content="index,follow">',
                         '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">',
                         txt, count=1)
        # PWA manifest + apple touch icon (অডিট ২০২৬-১২-২১)
        if 'rel="manifest"' not in txt and "</head>" in txt:
            txt = txt.replace("</head>",
                '<link rel="manifest" href="/manifest.webmanifest">\n'
                '<link rel="apple-touch-icon" href="/images/avatar.png">\n</head>', 1)
        # planner: শুধু "ট্রিপ প্ল্যানার" title খুব ছোট/অস্পষ্ট ছিল —
        # কী পাওয়া যাবে তা title-এই (SEO pass 2026-12-28)
        _planner_title = {"/planner": "ট্রিপ প্ল্যানার — দিন অনুযায়ী পরিকল্পনা ও বাজেট | ভ্রমণ আর গল্প",
                          "/en/planner": "Trip Planner — Day-by-Day Itinerary & Budget | Vromon Ar Golpo"}.get(path)
        if _planner_title:
            txt = re.sub(r"<title>.*?</title>",
                         "<title>" + html.escape(_planner_title) + "</title>", txt, count=1, flags=re.S)
            for _pat in (r'(<meta property="og:title" content=")[^"]*(")',
                         r'(<meta name="twitter:title" content=")[^"]*(")'):
                txt = re.sub(_pat, r"\g<1>" + html.escape(_planner_title) + r"\g<2>", txt, count=1)
        # title: মোট >৬৮ অক্ষর হলে ব্র্যান্ড suffix বাদ দিয়ে মূল অংশ
        # ৬২ অক্ষরে শব্দের সীমানায় ছাঁটা হয় (Google নিজে site name
        # দেখায়; keyword-ওয়ালা মূল অংশটাই আগে) — শব্দের মাঝখানে
        # কখনো নয়, ঝুলন্ত বন্ধনী/সংযোজকও থাকে না (SEO pass
        # 2026-12-28; আগের ৭৫-সীমা বদলে)। H1/আসল শিরোনাম
        # অপরিবর্তিত, শুধু <title> Google-এর জন্য ছোট।
        m = re.search(r"<title>(.*?)</title>", txt, re.S)
        if m:
            _raw = html.unescape(m.group(1)).strip()
            if len(_raw) > 68:
                _suffix = ""
                _core = _raw
                for _s in (" | ভ্রমণ আর গল্প", " | Vromon Ar Golpo"):
                    if _core.endswith(_s):
                        _core = _core[:-len(_s)].rstrip()
                        break
                _budget = 62
                _cut = _core
                if len(_core) > _budget:
                    _cut = _core[:_budget]
                # শেষ পূর্ণ শব্দ পর্যন্তই রাখা; একটাই লম্বা শব্দ হলে
                # মাঝখানে না কেটে পুরোটাই থাকে (সীমা ছাড়ালেও)
                if len(_core) > _budget and " " in _cut:
                    _cut = _cut.rsplit(" ", 1)[0]
                # অসম্পূর্ণ বন্ধনীর অংশ বাদ: "(Narayanganj" নয়
                if _cut.count("(") > _cut.count(")"):
                    _cut = _cut[:_cut.rfind("(")].rstrip()
                # " — " এর পরের খণ্ডাংশ খুব ছোট হলে পুরো খণ্ড বাদ
                if " — " in _cut:
                    _head, _tail = _cut.rsplit(" — ", 1)
                    if len(_tail.strip()) < 12:
                        _cut = _head
                # ঝুলন্ত যতিচিহ্ন/সংযোজক বাদ
                _dangling = ("ও", "এবং", "বা", "&", "and", "or", "the",
                             "of", "to", "with")
                while True:
                    _cut = _cut.rstrip(" —–-:,;|")
                    _last = _cut.rsplit(" ", 1)[-1] if " " in _cut else ""
                    if _last in _dangling:
                        _cut = _cut[:len(_cut) - len(_last)].rstrip()
                    else:
                        break
                if len(_cut) >= 20:
                    _title = html.escape(_cut + _suffix)
                    if _title != m.group(1):
                        txt = txt.replace(m.group(0),
                                          "<title>" + _title + "</title>", 1)
        # credits: ভাঙা meta description মেরামত (পরের meta ট্যাগ গিলে ফেলেছিল)
        if path == "/credits":
            _cd = "ভ্রমণ আর গল্প ওয়েবসাইটে ব্যবহৃত ওপেন সোর্স ও মুক্ত লাইসেন্সের উপকরণ — geoBoundaries, Wikimedia Commons ছবি, মুক্ত ফন্ট ও অন্যান্য সূত্রের কৃতজ্ঞতা।"
            txt = re.sub(r'<meta name="description"[^>]*>', f'<meta name="description" content="{_cd}">', txt, count=1)
            txt = re.sub(r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{_cd}">', txt, count=1)
            txt = re.sub(r'<meta name="twitter:description"[^>]*>', f'<meta name="twitter:description" content="{_cd}">', txt, count=1)
            for _tag in ('<meta name="theme-color" content="#0d47a1">',
                         '<meta property="og:type" content="website">',
                         f'<meta name="twitter:image" content="{SITE}/images/logo.png">'):
                _key = _tag.split('"')[1] if 'property=' not in _tag else _tag.split('"')[1]
                if not re.search(r'<meta (?:name|property)="' + re.escape(_key) + r'" content="[^"]*">', txt):
                    txt = txt.replace("</head>", _tag + "\n</head>", 1)
        # Meta Pixel: standard install, সব পেজে unconditional
        # (admin/login বাদে)। পুরোনো consent-gated snippet থাকলে
        # বদলে দিই, না থাকলে বসাই। GA4 consent আচরণ অপরিবর্তিত।
        if path not in ("/admin", "/en/admin", "/login", "/en/login") and "</head>" in txt:
            _px = """<!-- Meta Pixel --><script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','3035443193460767');fbq('track','PageView');</script><noscript><img height="1" width="1" style="display:none" alt="" aria-hidden="true" src="https://www.facebook.com/tr?id=3035443193460767&ev=PageView&noscript=1"/></noscript><!-- End Meta Pixel -->\n"""
            if "__vrgLoadPixel" in txt:
                txt = re.sub(r"<!-- Meta Pixel[^>]*-->\s*<script>.*?__vrgLoadPixel.*?</script>\s*",
                             _px, txt, count=1, flags=re.S)
                if "__vrgLoadPixel" in txt:  # comment ছাড়া minified রূপ
                    txt = re.sub(r"<script>window\.__vrgLoadPixel.*?</script>\s*",
                                 _px, txt, count=1, flags=re.S)
            elif "3035443193460767" not in txt:
                txt = txt.replace("</head>", _px + "</head>", 1)
        # Auto UTM (2026-12-28): share link + social referrer chena
        if "Auto UTM" not in txt and "</head>" in txt:
            txt = txt.replace("</head>", UTM_AUTO_SNIPPET + "\n</head>", 1)
        # Pixel noscript img alt (audit 2026-12-28): decorative
        txt = txt.replace('<noscript><img height="1" width="1" style="display:none"\nsrc="https://www.facebook.com/tr?',
                          '<noscript><img height="1" width="1" style="display:none" alt="" aria-hidden="true"\nsrc="https://www.facebook.com/tr?')
        txt = txt.replace('<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?',
                          '<noscript><img height="1" width="1" style="display:none" alt="" aria-hidden="true" src="https://www.facebook.com/tr?')
        # English পেজে GA4 (বাংলা পেজের মতোই কুকি সম্মতির পর)
        if path.startswith("/en") and "G-2X0JY0Y4BD" not in txt:
            _ga = """<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});window.__vrgLoadGA=function(){if(window.__vrgGALoaded)return;window.__vrgGALoaded=true;gtag('consent','update',{analytics_storage:'granted'});var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-2X0JY0Y4BD';document.head.appendChild(s);gtag('js',new Date());gtag('config','G-2X0JY0Y4BD');};try{var __vrgConsent=JSON.parse(localStorage.getItem('vrg-cookie-consent')||'null');if(__vrgConsent&&__vrgConsent.choice==='accepted')window.__vrgLoadGA();}catch(e){}</script>\n"""
            txt = txt.replace("</head>", _ga + "</head>", 1)
        # meta description: ১৬৮ অক্ষরে ছাঁটা (og/twitter একই)
        for pat in (r'(<meta name="description" content=")([^"]*)(")',
                    r'(<meta property="og:description" content=")([^"]*)(")',
                    r'(<meta name="twitter:description" content=")([^"]*)(")'):
            txt = re.sub(pat, lambda mm: mm.group(1) + html.escape(_trim_desc(html.unescape(mm.group(2)))) + mm.group(3), txt, count=1)
        # og:image না থাকলে লোগো (en static পেজ)
        if 'property="og:image"' not in txt:
            txt = txt.replace("</head>",
                f'<meta property="og:image" content="{SITE}/images/logo.png">\n'
                f'<meta property="og:image:alt" content="ভ্রমণ আর গল্প">\n'
                f'<meta name="twitter:image" content="{SITE}/images/logo.png">\n</head>', 1)
        if "application/ld+json" not in txt and path != "/404":
            _ld = {"@context": "https://schema.org", "@type": "WebPage",
                   "url": url, "inLanguage": "en" if path.startswith("/en") else "bn",
                   "isPartOf": {"@type": "WebSite", "@id": SITE + "/#website",
                                "name": "ভ্রমণ আর গল্প", "url": SITE + "/"}}
            txt = txt.replace("</head>",
                '<script type="application/ld+json">'
                + json.dumps(_ld, ensure_ascii=False) + "</script>\n</head>", 1)
        # twitter:image:alt
        if 'name="twitter:image"' in txt and 'name="twitter:image:alt"' not in txt:
            alt = re.search(r'<meta property="og:image:alt" content="([^"]*)"', txt)
            if alt:
                txt = txt.replace("</head>",
                    f'<meta name="twitter:image:alt" content="{alt.group(1)}">\n</head>', 1)
        # Wikimedia ছবি থাকলে preconnect (গতি)
        if "commons.wikimedia.org" in txt and 'rel="preconnect" href="https://commons.wikimedia.org"' not in txt:
            txt = txt.replace("</head>",
                '<link rel="preconnect" href="https://commons.wikimedia.org">'
                '<link rel="preconnect" href="https://upload.wikimedia.org">\n</head>', 1)
        # হোমপেজ: meta/og/twitter description নির্দিষ্ট সুন্দর বাংলা
        # (Google snippet-এ মেনুর অদ্ভুত লেখা যাতে না আসে)
        if path == "/":
            _home_desc = "কক্সবাজার, সিলেট, সেন্টমার্টিনসহ ৬৪ জেলার দর্শনীয় স্থান, হোটেলের ফোন নম্বর, ট্রেন-বাস ও আনুমানিক খরচ এক জায়গায়।"
            for pat in (r'(<meta name="description" content=")[^"]*(")',
                        r'(<meta property="og:description" content=")[^"]*(")',
                        r'(<meta name="twitter:description" content=")[^"]*(")'):
                txt = re.sub(pat, r"\g<1>" + _home_desc + r"\g<2>", txt, count=1)
            # Yandex Webmaster যাচাই (শুধু হোমপেজ head-এ)
            _yandex = '<meta name="yandex-verification" content="8672a796ed5cff26">'
            if 'name="yandex-verification"' in txt:
                txt = re.sub(r'<meta name="yandex-verification" content="[^"]*">',
                             _yandex, txt, count=1)
            elif "</head>" in txt:
                txt = txt.replace("</head>", _yandex + "\n</head>", 1)
            # হোমপেজ প্রধান ছবি: নিজের ডোমেইনে 1200x630 (Google thumbnail/og)
            _cover = SITE + "/images/home-cover.jpg"
            for pat in (r'(<meta property="og:image" content=")[^"]*(")',
                        r'(<meta name="twitter:image" content=")[^"]*(")'):
                txt = re.sub(pat, r"\g<1>" + _cover + r"\g<2>", txt, count=1)
            if 'property="og:image:width"' not in txt:
                txt = txt.replace("</head>",
                    '<meta property="og:image:width" content="1200">\n'
                    '<meta property="og:image:height" content="630">\n'
                    '<meta property="og:image:alt" content="কক্সবাজার সমুদ্র সৈকত — ভ্রমণ আর গল্প">\n'
                    '<meta name="twitter:image:alt" content="কক্সবাজার সমুদ্র সৈকত — ভ্রমণ আর গল্প">\n'
                    '<link rel="preload" as="image" href="images/home-cover.jpg" fetchpriority="high">\n</head>', 1)
            # hero ছবি JS-এর অপেক্ষা ছাড়াই স্থির src+alt (Google যাতে দেখে)
            txt = txt.replace('<img id="heroPhotoA" alt="">',
                '<img id="heroPhotoA" src="images/home-cover.jpg" '
                'alt="কক্সবাজার সমুদ্র সৈকত — ভ্রমণ আর গল্প" width="1200" height="630" fetchpriority="high">', 1)
        # হোমপেজ: WebSite SearchAction + Organization @id
        if path == "/":
            def _ld(mm):
                try:
                    data = json.loads(mm.group(1))
                except Exception:
                    return mm.group(0)
                items = data if isinstance(data, list) else [data]
                for it in items:
                    if isinstance(it, dict) and it.get("@type") in ("WebSite", "Organization"):
                        it["image"] = {"@type": "ImageObject",
                                       "url": SITE + "/images/home-cover.jpg",
                                       "width": 1200, "height": 630,
                                       "caption": "কক্সবাজার সমুদ্র সৈকত — ভ্রমণ আর গল্প"}
                    if isinstance(it, dict) and it.get("@type") == "WebSite":
                        it["@id"] = SITE + "/#website"
                        it["name"] = "ভ্রমণ আর গল্প"
                        it["alternateName"] = ["vromonargolpo.com", "Vromon Ar Golpo"]
                        it["url"] = SITE + "/"
                        if isinstance(it.get("publisher"), dict):
                            it["publisher"]["name"] = "ভ্রমণ আর গল্প"
                        it["description"] = "বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড, হোটেল ও রিসোর্ট, ট্রেন-বাসের তথ্য, জরুরি নম্বর আর ভ্রমণ টিপস — সব এক জায়গায়, ভ্রমণ আর গল্পে।"
                        it["potentialAction"] = {
                            "@type": "SearchAction",
                            "target": {"@type": "EntryPoint",
                                       "urlTemplate": SITE + "/search?q={search_term_string}"},
                            "query-input": "required name=search_term_string"}
                    if isinstance(it, dict) and it.get("@type") == "Organization":
                        it["@id"] = SITE + "/#organization"
                        it["name"] = "ভ্রমণ আর গল্প"
                        it["alternateName"] = ["vromonargolpo.com", "Vromon Ar Golpo"]
                        it["url"] = SITE + "/"
                return ('<script type="application/ld+json">'
                        + json.dumps(data, ensure_ascii=False) + "</script>")
            txt = re.sub(r'<script type="application/ld\+json">(.*?)</script>', _ld, txt, flags=re.S)
        # মেনু/ফুটারে কুইজ-ফটোকার্ড-আজ কোথায় যাব লিংক — যেসব পেজ অন্য
        # বিল্ডারে তৈরি (header পুরোনো), সেখানেও নিজে বসে; duplicate হয় না
        _sm = re.search(r'<a role="menuitem" href="([^"]*)submit"><span class="story-ico"', txt)
        if _sm and not path.startswith('/en') and '<strong>ভ্রমণ কুইজ</strong>' not in txt:
            _p = _sm.group(1)
            def _si(u, ico, title, sub):
                return (f'<a role="menuitem" href="{_p}{u}"><span class="story-ico" aria-hidden="true">{ico}</span>'
                        f'<span class="story-txt"><strong>{title}</strong><small>{sub}</small></span>'
                        f'<span class="story-arrow" aria-hidden="true">→</span></a>')
            txt = txt.replace(_sm.group(0),
                _si("where-today", "🧭", "আজ কোথায় যাব?", "বাজেট ও সময় অনুযায়ী জায়গা খুঁজুন")
                + _si("quiz", "🧠", "ভ্রমণ কুইজ", "লগইন করে খেলুন, স্কোর সেভ থাকবে")
                + _si("photocard", "🖼️", "ফটোকার্ড বানান", "নিজের ছবিতে ভ্রমণের কার্ড")
                + _si("travel-grade", "🏆", "আমার ভ্রমণ গ্রেড", "কয়টা জায়গা ঘুরেছেন, গ্রেড কত?")
                + _si("smart-tools", "✨", "স্মার্ট ভ্রমণ টুলস", "AR পোস্টকার্ড, ভয়েস গাইড, অফলাইন ম্যাপ")
                + _sm.group(0), 1)
        _mm = re.search(r'<a role="menuitem" href="([^"]*)submit">📩 আমাদেরকে পাঠান</a>', txt)
        if _mm and not path.startswith('/en') and '>🧠 ভ্রমণ কুইজ</a>' not in txt:
            _p = _mm.group(1)
            txt = txt.replace(_mm.group(0),
                f'<a role="menuitem" href="{_p}where-today">🧭 আজ কোথায় যাব?</a>'
                f'<a role="menuitem" href="{_p}quiz">🧠 ভ্রমণ কুইজ</a>'
                f'<a role="menuitem" href="{_p}photocard">🖼️ ফটোকার্ড বানান</a>'
                f'<a role="menuitem" href="{_p}travel-grade">🏆 আমার ভ্রমণ গ্রেড</a>'
                f'<a role="menuitem" href="{_p}smart-tools">✨ স্মার্ট ভ্রমণ টুলস</a>'
                + _mm.group(0), 1)
        _fm = re.search(r'<a href="([^"]*)calculator">বাজেট ক্যালকুলেটর</a>', txt)
        if _fm and not path.startswith('/en') and f'href="{_fm.group(1)}quiz">ভ্রমণ কুইজ</a>' not in txt:
            _p = _fm.group(1)
            txt = txt.replace(_fm.group(0), _fm.group(0)
                + f'<a href="{_p}where-today">আজ কোথায় যাব?</a>'
                + f'<a href="{_p}quiz">ভ্রমণ কুইজ</a>'
                + f'<a href="{_p}photocard">ফটোকার্ড বানান</a>'
                + f'<a href="{_p}travel-grade">আমার ভ্রমণ গ্রেড</a>'
                + f'<a href="{_p}smart-tools">স্মার্ট ভ্রমণ টুলস</a>', 1)
        if not path.startswith('/en'):
            if '<strong>আমার ভ্রমণ গ্রেড</strong>' not in txt:
                txt = re.sub(
                r'(<a role="menuitem" href="([^"]*)photocard"><span class="story-ico"[^>]*>🖼️</span>'
                r'<span class="story-txt"><strong>ফটোকার্ড বানান</strong><small>[^<]*</small></span>'
                r'<span class="story-arrow" aria-hidden="true">→</span></a>)',
                lambda m: m.group(1)
                + f'<a role="menuitem" href="{m.group(2)}travel-grade"><span class="story-ico" aria-hidden="true">🏆</span>'
                + '<span class="story-txt"><strong>আমার ভ্রমণ গ্রেড</strong>'
                + '<small>কয়টা জায়গা ঘুরেছেন, গ্রেড কত?</small></span>'
                + '<span class="story-arrow" aria-hidden="true">→</span></a>',
                txt, count=1)
            if '>🏆 আমার ভ্রমণ গ্রেড</a>' not in txt:
                txt = re.sub(
                r'(<a role="menuitem" href="([^"]*)photocard">🖼️ ফটোকার্ড বানান</a>)',
                lambda m: m.group(1)
                + f'<a role="menuitem" href="{m.group(2)}travel-grade">🏆 আমার ভ্রমণ গ্রেড</a>',
                txt, count=1)
            if '>আমার ভ্রমণ গ্রেড</a>' not in txt:
                txt = re.sub(
                r'(<a href="([^"]*)photocard">ফটোকার্ড বানান</a>)',
                lambda m: m.group(1)
                + f'<a href="{m.group(2)}travel-grade">আমার ভ্রমণ গ্রেড</a>',
                txt, count=1)

            if '<strong>স্মার্ট ভ্রমণ টুলস</strong>' not in txt:
                txt = re.sub(
                r'(<a role="menuitem" href="([^"]*)travel-grade"><span class="story-ico"[^>]*>🏆</span>'
                r'<span class="story-txt"><strong>আমার ভ্রমণ গ্রেড</strong><small>[^<]*</small></span>'
                r'<span class="story-arrow" aria-hidden="true">→</span></a>)',
                lambda m: m.group(1)
                + f'<a role="menuitem" href="{m.group(2)}smart-tools"><span class="story-ico" aria-hidden="true">✨</span>'
                + '<span class="story-txt"><strong>স্মার্ট ভ্রমণ টুলস</strong>'
                + '<small>AR পোস্টকার্ড, ভয়েস গাইড, অফলাইন ম্যাপ</small></span>'
                + '<span class="story-arrow" aria-hidden="true">→</span></a>',
                txt, count=1)
            if '>✨ স্মার্ট ভ্রমণ টুলস</a>' not in txt:
                txt = re.sub(
                r'(<a role="menuitem" href="([^"]*)travel-grade">🏆 আমার ভ্রমণ গ্রেড</a>)',
                lambda m: m.group(1)
                + f'<a role="menuitem" href="{m.group(2)}smart-tools">✨ স্মার্ট ভ্রমণ টুলস</a>',
                txt, count=1)
            if '>স্মার্ট ভ্রমণ টুলস</a>' not in txt:
                txt = re.sub(
                r'(<a href="([^"]*)travel-grade">আমার ভ্রমণ গ্রেড</a>)',
                lambda m: m.group(1)
                + f'<a href="{m.group(2)}smart-tools">স্মার্ট ভ্রমণ টুলস</a>',
                txt, count=1)
        # ফুটারে সম্পাদকীয় নীতির লিংক — পুরোনো footer-ওয়ালা static
        # পেজেও বসে (audit 2026-12-26); duplicate হয় না। EN পেজে
        # English লেখা, লিংক /en/editorial-policy-তে।
        if "editorial-policy" not in txt:
            _ep_en = path.startswith("/en")
            _ep_label = "Editorial Policy" if _ep_en else "সম্পাদকীয় নীতি"
            def _ep_footer(m):
                return (m.group(0)
                        + f'<a href="{m.group(1)}editorial-policy">{_ep_label}</a>')
            txt, _ep_n = re.subn(
                r'<a href="([^"]*)about">(?:আমাদের সম্পর্কে|About(?: Us)?)</a>',
                _ep_footer, txt, count=1)
            if not _ep_n:
                txt = re.sub(
                    r'(<a href="([^"]*)privacy-policy">)',
                    lambda m: (f'<a href="{m.group(2)}editorial-policy">'
                               f'{_ep_label}</a>' + m.group(1)),
                    txt, count=1)
        # ফুটারে বিভাগ গাইডের লিংক (SEO safe 2027-01-02): divisions
        # hub-এ internal link কম ছিল; পুরোনো footer-ওয়ালা static
        # পেজেও বসে, duplicate হয় না।
        if "বিভাগ গাইড</a>" not in txt and "Division Guides</a>" not in txt:
            _dv_en = path.startswith("/en")
            _dv_label = "Division Guides" if _dv_en else "বিভাগ গাইড"
            def _dv_footer(m):
                _slash = "/" if m.group(2) else ""
                return (m.group(0)
                        + f'<a href="{m.group(1)}divisions{_slash}">{_dv_label}</a>')
            txt = re.sub(
                r'<a href="([^"]*)districts(/)?">(?:জেলা গাইড|District Guide)</a>',
                _dv_footer, txt, count=1)
        # About পেজের লেখার ভেতরেও সম্পাদকীয় নীতির লিংক
        if path == "/about" and 'href="editorial-policy"' not in txt.split("</main>")[0]:
            txt = txt.replace(
                "</article>",
                '<p>আমরা তথ্য কীভাবে যাচাই করি, খরচ কেন আনুমানিক দিই আর '
                'ছবির ক্রেডিট কীভাবে রাখি — বিস্তারিত '
                '<a href="editorial-policy">সম্পাদকীয় নীতি</a> পেজে পড়ুন।</p>'
                "</article>", 1)
        if path == "/en/about" and 'href="editorial-policy"' not in txt.split("</main>")[0]:
            txt = txt.replace(
                "</article>",
                '<p>How we verify information, why costs are approximate and '
                'how photo credits are kept — read our '
                '<a href="editorial-policy">Editorial Policy</a>.</p>'
                "</article>", 1)
        if path in ("/hotels", "/en/hotels") and "hotel-noscript" not in txt:
            txt = txt.replace("</main>", '<noscript><div class="container hotel-noscript"><p>হোটেলের ফোন নম্বর দেখতে JavaScript চালু করুন, অথবা <a href="posts/category-hotel-resort">জেলাভিত্তিক হোটেল পোস্ট</a> থেকে নম্বর দেখুন।</p></div></noscript></main>', 1)
        # Menu dedupe (viewer audit): একই menuitem link একবারই
        _seen_menu = set()
        def _dedupe_menu(m):
            href = m.group(1)
            if href in _seen_menu:
                return ""
            _seen_menu.add(href)
            return m.group(0)
        txt = re.sub(r'<a role="menuitem" href="([^"]*)"[^>]*>.*?</a>', _dedupe_menu, txt, flags=re.S)
        # Search input aria-label (placeholder-only নয়)
        def _search_label(m):
            tag = m.group(0)
            if 'aria-label' in tag:
                return tag
            label = 'Search places, districts or guides' if path.startswith('/en') else 'জায়গা, জেলা বা গাইড খুঁজুন'
            return tag[:-1].rstrip() + f' aria-label="{label}">'
        txt = re.sub(r'<input\b[^>]*type="search"[^>]*>', _search_label, txt)
        txt = re.sub(r'<input\b[^>]*id="(?:headerSearchInput|searchInput)"[^>]*>', _search_label, txt)
        # ছবি lazy-load (SEO/গতি 2026-12-22): hero/logo/avatar/fetchpriority
        # ছাড়া সব img-তে loading=lazy + decoding=async (আগে না থাকলে)
        def _lazy_img(m):
            tag = m.group(0)
            low = tag.lower()
            if 'loading=' in low or 'fetchpriority="high"' in low or \
                    any(k in low for k in ('logo', 'avatar')) or \
                    'id="herophoto' in low:
                if 'decoding=' not in low:
                    return tag[:-1].rstrip() + ' decoding="async">'
                return tag
            add = ' loading="lazy"'
            if 'decoding=' not in low:
                add += ' decoding="async"'
            return tag[:-1].rstrip() + add + '>'
        txt = re.sub(r'<img\b[^>]*>', _lazy_img, txt)
        # PageSpeed ফিক্স 2026-12-22: Google Fonts render-blocking নয় —
        # preload+onload-এ async, JS বন্ধ থাকলে noscript-এ আগের মতোই।
        # ওজনও কমানো (Hind 500 / Noto Sans 600 / Serif 600 বাদ)।
        def _async_fonts(m):
            # Font audit 2027-01-02: CSS-এ weight 900 ও Galada ব্যবহৃত হয়
            # কিন্তু load হতো না — এখন load হয় (শুধু ব্যবহৃত subset নামে)।
            # English পেজে বাংলা font পরিবার বাদ (Hind+Serif Latin-ই যথেষ্ট)।
            if path.startswith("/en"):
                href = ("https://fonts.googleapis.com/css2?"
                        "family=Hind+Siliguri:wght@400;600;700"
                        "&family=Noto+Serif+Bengali:wght@700;800;900"
                        "&display=swap")
            else:
                href = (m.group(1)
                        .replace("Hind+Siliguri:wght@400;500;600;700", "Hind+Siliguri:wght@400;600;700")
                        .replace("Noto+Sans+Bengali:wght@400;600;700;800", "Noto+Sans+Bengali:wght@400;700;800;900")
                        .replace("Noto+Serif+Bengali:wght@600;700;800", "Noto+Serif+Bengali:wght@700;800;900"))
                if "family=Galada" not in href:
                    href = href.replace("&display=swap", "&family=Galada&display=swap")
            return (f'<link rel="preload" as="style" href="{href}" '
                    f'onload="this.onload=null;this.rel=\'stylesheet\'">'
                    f'<noscript><link rel="stylesheet" href="{href}"></noscript>')
        txt = re.sub(r'(?<!<noscript>)<link href="(https://fonts\.googleapis\.com/css2\?family=Hind\+Siliguri[^"]*)" rel="stylesheet">',
                     _async_fonts, txt)
        # হিরো ছবি responsive: মোবাইলে 640px (27KB), বড় স্ক্রিনে 1200px —
        # preload-ও একই srcset, নইলে LCP-তে বড় ছবি আগে নামে
        # LCP 2026-12-26: hero WebP (640px 27KB jpg -> 17KB), class=on
        # প্রথম থেকেই (JS fade-এর অপেক্ষায় opacity:0 থাকলে LCP দেরি হয়;
        # চূড়ান্ত design একই, শুধু প্রাথমিক fade-in নেই)
        _webp = (r'\2home-cover-480.webp 480w, \2home-cover-640.webp 640w, '
                 r'\2home-cover-768.webp 768w, \2home-cover-960.webp 960w, '
                 r'\2home-cover-1200.webp 1200w')
        # Mobile LCP (2026-12-28, PSI LCP 5.3s): sizes মোবাইলে 300px
        # ধরলে DPR-সহ ~768w variant নামে (25KB), 1200w (58KB) নয় —
        # 412px স্ক্রিনে 768px ছবি 1.86x density, চোখে পার্থক্য নেই।
        txt = re.sub(r'(<img id="heroPhotoA" src="((?:\.\./)?images/)home-cover\.jpg")'
                     r'(?:\s+(?:class="on"|srcset="[^"]*"|sizes="[^"]*"))*',
                     r'\1 class="on" srcset="' + _webp +
                     r'" sizes="(max-width: 768px) 300px, 100vw"', txt)
        txt = re.sub(r'<link rel="preload" as="image"(?:\s+type="image/webp")? href="((?:\.\./)?images/)home-cover(?:-\d+)?\.(?:jpg|webp)"[^>]*>',
                     r'<link rel="preload" as="image" type="image/webp" href="\1home-cover-768.webp" imagesrcset="\1home-cover-480.webp 480w, \1home-cover-640.webp 640w, \1home-cover-768.webp 768w, \1home-cover-960.webp 960w, \1home-cover-1200.webp 1200w" imagesizes="(max-width: 768px) 300px, 100vw" fetchpriority="high">', txt)
        # hero preload head-এর শুরুতে (CSS/font-এর আগে আবিষ্কার)
        _pm = re.search(r'<link rel="preload" as="image"[^>]*home-cover[^>]*>', txt)
        if _pm and '<head' in txt:
            txt = txt.replace(_pm.group(0), '', 1)
            txt = re.sub(r'(<head[^>]*>)', r'\1' + _pm.group(0), txt, count=1)
        # wikimedia preconnect শুধু পেজে সত্যিকারের wikimedia ছবি থাকলে
        if 'upload.wikimedia.org' not in txt.split('</head>',1)[-1]:
            txt = txt.replace('<link rel="preconnect" href="https://commons.wikimedia.org">', '')
            txt = txt.replace('<link rel="preconnect" href="https://upload.wikimedia.org">', '')
        # হেডার/ফুটার/মক লোগো: 1200px মূলের বদলে 610px কপি (একই লোগো,
        # কার্ড/ক্যানভাসে JS মূল ফাইলই ব্যবহার করে — সেখানে হাত নয়)
        txt = re.sub(r'(<img[^>]*src="(?:\.\./)*images/)logo-transparent\.png',
                     r'\1logo-transparent-610.png', txt)
        txt = txt.replace('src="images/poster-sample-sajek.jpg" alt="সাজেক ভ্যালির নমুনা পোস্টার কার্ড"',
                          'src="images/home-cover.jpg" alt="কক্সবাজারের নমুনা পোস্টার কার্ড"')
        txt = txt.replace('<img class="grade-mock-photo" src="images/home-cover.jpg"',
                          '<img class="grade-mock-photo" src="images/home-cover-640.webp"')
        # Image delivery (PSI 2026-12-28): ভারী local ছবির WebP variant —
        # design/ছবি একই, শুধু ফাইল ছোট। ?width=480 local ফাইলে কাজ
        # করে না (পুরো 303KB নামত), তাই আসল ছোট variant বসানো হলো।
        txt = txt.replace('<img class="poster-mock-photo" src="images/home-cover.jpg"',
                          '<img class="poster-mock-photo" src="images/home-cover-640.webp"')
        txt = txt.replace('src="images/home-cover-640.jpg"',
                          'src="images/home-cover-640.webp"')
        txt = txt.replace('src="../images/home-cover-640.jpg"',
                          'src="../images/home-cover-640.webp"')
        txt = re.sub(r'(<img[^>]*src=")(?:\.\./|/)?images/habib-brand-blue-bg\.jpg\?width=480"',
                     r'\g<1>/images/habib-brand-blue-bg-480.webp"', txt)
        txt = re.sub(r'(<img[^>]*src=")(?:\.\./|/)?images/habib-brand-blue-bg\.jpg"',
                     r'\g<1>/images/habib-brand-blue-bg-768.webp"', txt)
        txt = re.sub(r'(<img[^>]*src=")(?:\.\./|/)?images/covers/simanto-zero-point-stholbondor\.jpg\?width=480"',
                     r'\g<1>/images/covers/simanto-zero-point-stholbondor-480.webp"', txt)
        # সব local cover কার্ড: ?width=480 local ফাইলে কাজ করে না, তাই
        # তৈরি 480w WebP variant (53টা cover, গড়ে ~70KB -> ~8KB)
        txt = re.sub(r'(<img[^>]*src=")(?:\.\./|/)?(images/covers/[A-Za-z0-9_-]+)\.jpg\?width=480"',
                     r'\g<1>/\g<2>-480.webp"', txt)
        # মক/ফুটার লোগো PNG-এর বদলে WebP (একই লোগো, 61KB -> 16/36KB)
        txt = re.sub(r'(<img class="(?:poster|grade)-mock-logo" src="(?:\.\./)?images/)logo-transparent-610\.png"',
                     r'\g<1>logo-transparent-320.webp"', txt)
        txt = re.sub(r'<img src="((?:\.\./)?images/)logo-transparent-610\.png\?v=[^"]*"'
                     r'(?=[^>]*width="305"[^>]*loading="lazy")',
                     r'<img src="\g<1>logo-transparent-610.webp" '
                     r'srcset="\g<1>logo-transparent-320.webp 320w, '
                     r'\g<1>logo-transparent-610.webp 610w" sizes="170px"', txt)
        # স্কোর ফিক্স 2026-12-22: ভারী তালিকা-পেজে JS চালু হওয়ার আগেই
        # বাড়তি কার্ড লুকানো — নইলে explore-এ ৪৩৮, train/bus-এ সব কার্ড
        # একবার রেন্ডার হয়ে তারপর JS লুকায় (মোবাইলে ধীর + লেআউট লাফ)।
        # explore: প্রথম ২৪টি দেখা যাবে (js/explore.js পরে এলোমেলো করে
        # ঠিক ২৪টিই দেখায়); train/bus সার্চ-ফার্স্ট — শুরুতে কোনো কার্ডই
        # নয়, রুট বাছলেই js/train.js|bus.js display ফিরিয়ে দেয়।
        _heavy = path[3:] if path.startswith("/en/") else path
        if _heavy == "/explore":
            _seen = [0]
            def _hide_explore(m):
                _seen[0] += 1
                tag = m.group(0)
                if _seen[0] > 24 and " hidden" not in tag:
                    return tag[:-1].rstrip() + " hidden>"
                return tag
            txt = re.sub(r'<article class="guide-card post-card explore-card"[^>]*>',
                         _hide_explore, txt)
        elif _heavy in ("/train", "/bus"):
            def _hide_card(m):
                tag = m.group(0)
                if 'style="' in tag:
                    return tag
                return tag[:-1].rstrip() + ' style="display:none">'
            txt = re.sub(r'<article class="(?:train|bus)-card"[^>]*>', _hide_card, txt)
            txt = re.sub(r'<section[^>]*data-route-section="[^"]*"[^>]*>', _hide_card, txt)
            txt = re.sub(r'<[a-z][^>]*class="[^"]*(?:train|bus)-extra[^"]*"[^>]*>',
                         _hide_card, txt)
        # profile/input aria-label: placeholder থাকলে সেটাই label
        def _input_label(m):
            tag = m.group(0)
            if "aria-label" in tag or "type=\"hidden\"" in tag:
                return tag
            pm = re.search(r'placeholder="([^"]+)"', tag)
            if not pm:
                return tag
            return tag[:-1].rstrip() + f' aria-label="{pm.group(1)}">'
        txt = re.sub(r'<input\b[^>]*>', _input_label, txt)
        # holidays static বছর-নিরপেক্ষ (JS লোডের আগে ভুল বছর নয়;
        # js/holidays.js চললে সঠিক বছর বসে) — audit 2026-12-25
        if path in ("/public-holidays", "/en/public-holidays"):
            txt = txt.replace(
                '<span class="hol-title-year" id="holTitleYear">২০২৬</span>',
                '<span class="hol-title-year" id="holTitleYear">২০২৬–২৭</span>')
            txt = txt.replace(
                '<h2 id="holCalendarTitle">২০২৬ সালের ছুটির ক্যালেন্ডার</h2>',
                '<h2 id="holCalendarTitle">ছুটির ক্যালেন্ডার</h2>')
            txt = txt.replace(
                '<div class="hol-hang-top"><span>পরের সরকারি ছুটি</span><strong>২০২৬</strong></div>',
                '<div class="hol-hang-top"><span>পরের সরকারি ছুটি</span><strong>হিসাব হচ্ছে…</strong></div>')
        # পুরনো build-এর ভাঙা font onload (\'stylesheet\') ঠিক করা
        txt = txt.replace("this.rel=\\'stylesheet\\'", "this.rel='stylesheet'")
        # মেনু dedupe: main-nav-এর ভেতরে একই href একবারই
        # (world/profile/contact দুবার ছিল, audit 2026-12-25)
        def _dedupe_nav(m):
            seen = set()
            def _one(a):
                href = a.group(1)
                if href in seen:
                    return ""
                seen.add(href)
                return a.group(0)
            inner = re.sub(r'<a\b[^>]*href="([^"]*)"[^>]*>.*?</a>', _one,
                           m.group(2), flags=re.S)
            return m.group(1) + inner + "</nav>"
        txt = re.sub(r'(<nav class="main-nav"[^>]*>)(.*?)</nav>',
                     _dedupe_nav, txt, flags=re.S)
        # Font audit 2027-01-02: আগের build-এর preload/noscript font
        # href-ও নতুন সেটে normalize (900/Galada, English হালকা)।
        # Photocard-এর বাড়তি font পরিবার (Atma ইত্যাদি) ছোঁয়া হয় না।
        _want_font = ("https://fonts.googleapis.com/css2?"
                      "family=Hind+Siliguri:wght@400;600;700"
                      "&family=Noto+Serif+Bengali:wght@700;800;900&display=swap"
                      if path.startswith("/en") else
                      "https://fonts.googleapis.com/css2?"
                      "family=Hind+Siliguri:wght@400;600;700"
                      "&family=Noto+Sans+Bengali:wght@400;700;800;900"
                      "&family=Noto+Serif+Bengali:wght@700;800;900"
                      "&family=Galada&display=swap")
        def _norm_font(m):
            return m.group(1) + _want_font + m.group(3)
        txt = re.sub(r'(href=")(https://fonts\.googleapis\.com/css2\?family=(?:Galada&family=)?Hind\+Siliguri[^"]*)(")',
                     _norm_font, txt)
        # duplicate Google Fonts preload একটাই
        _seen_font = set()
        def _dedupe_font(m):
            if m.group(1) in _seen_font:
                return ""
            _seen_font.add(m.group(1))
            return m.group(0)
        txt = re.sub(r'<link rel="preload" as="style" '
                     r'href="(https://fonts\.googleapis\.com/[^"]*)"[^>]*>',
                     _dedupe_font, txt)
        # মোবাইল গতি 2026-12-25: preload font থাকলে একই href-এর plain
        # render-blocking stylesheet বাদ (noscript-এরটা থাকে)
        _font_hrefs = set(re.findall(r'<link rel="preload" as="style" href="(https://fonts\.googleapis\.com/[^"]*)"', txt))
        def _drop_plain_font(m):
            return "" if m.group(1) in _font_hrefs else m.group(0)
        txt = re.sub(r'(?<!<noscript>)<link rel="stylesheet" href="(https://fonts\.googleapis\.com/[^"]*)">', _drop_plain_font, txt)
        # হেডার লোগো মোবাইলে 320px (28KB), বড় স্ক্রিনে 610px — একই লোগো।
        # idempotent: আগের build-এ বসানো srcset/sizes (ডুপ্লিকেটসহ)
        # আগে সরিয়ে ঠিক এক জোড়া বসানো হয়, নইলে প্রতি rebuild-এ
        # একই attribute আবার যোগ হয়ে ডুপ্লিকেট হতো (audit 2026-12-26)।
        def _brand_logo(m):
            tag = re.sub(r'\s+(?:srcset|sizes)="[^"]*"', "", m.group(0))
            return re.sub(
                r'(src="((?:\.\./)*images/)(logo-(?:english-)?transparent)-610\.png(?:\?v=[^"]*)?")',
                r'\1 srcset="\2\3-320.webp 320w, '
                r'\2\3-610.webp 610w" sizes="170px"',
                tag, count=1)
        txt = re.sub(r'<img class="brand-logo"[^>]*>', _brand_logo, txt)
        # favicon 512px/34KB-এর বদলে 192px/17KB
        txt = txt.replace('images/avatar.png?v=', 'images/avatar-192.png?v=')
        # quiz পেজে search-shell স্ক্রিপ্ট লাগে না (টুল পেজের মতোই বাদ)
        if (path[3:] if path.startswith("/en/") else path) == "/quiz":
            for _drop in ("stations-data", "upazilas-data", "place-combobox",
                          "toc", "views", "extras", "push", "aliases",
                          "trilingual-search"):
                txt = re.sub(r'<script src="[^"]*js/' + _drop +
                             r'(\.min)?\.js\?v=[^"]*" defer></script>', "", txt)
        # টুল পেজ হালকা: generic shell স্ক্রিপ্ট যেগুলো টুলে লাগে না
        # (stations/upazilas/combobox/toc/views/extras/push/aliases/
        # trilingual) বাদ; district CSS async (audit 2026-12-25)।
        _tool_base = path[3:] if path.startswith("/en/") else path
        if _tool_base.startswith("/smart-tools/"):
            for _drop in ("stations-data", "upazilas-data", "place-combobox",
                          "toc", "views", "extras", "push", "aliases",
                          "trilingual-search"):
                txt = re.sub(r'<script src="[^"]*js/' + _drop +
                             r'(\.min)?\.js\?v=[^"]*" defer></script>', "", txt)
            txt = re.sub(
                r'<link rel="stylesheet" href="([^"]*css/district\.min\.css\?v=[^"]*)">',
                r'<link rel="preload" as="style" href="\1" '
                r'onload="this.onload=null;this.rel=\'stylesheet\'">'
                r'<noscript><link rel="stylesheet" href="\1"></noscript>', txt)
        # ফুটারের বাস অ্যানিমেশন (৮০KB) শুধু ফুটার কাছে এলেই লোড হবে —
        # js/animations.js-এর lazy loader চালায়; স্ক্রল না করলে ওজন নেই
        txt = re.sub(r'<script src="([^"]*js/footer-bus(\.min)?\.js\?v=[^"]*)" defer></script>',
                     r'<script type="text/plain" data-lazy-src="\1"></script>', txt)
        # ফোন অপ্টিমাইজ 2026-12-22: অপ্রয়োজনীয় JS পেজ খোলার সময় নয় —
        # js/animations.js-এর generic lazy loader (idle/view/focus) চালায়।
        # auth (124KB) idle-এ; তবে লগইন-নির্ভর পেজে আগের মতোই সঙ্গে সঙ্গে।
        _base = path[3:] if path.startswith("/en/") else ("/" if path == "/en" else path)
        def _lazy(name, mode, delay=0, target="", needs_auth=False):
            nonlocal txt
            attrs = f'data-lazy-mode="{mode}"'
            if delay: attrs += f' data-lazy-delay="{delay}"'
            if target: attrs += f' data-lazy-target="{target}"'
            if needs_auth: attrs += ' data-needs-auth="1"'
            txt = re.sub(r'<script src="([^"]*js/' + name + r'(\.min)?\.js\?v=[^"]*)" defer></script>',
                         r'<script type="text/plain" data-lazy-src="\1" ' + attrs + '></script>', txt)
        if _base not in ("/profile", "/quiz", "/photocard", "/travel-grade") \
                and not _base.startswith("/smart-tools/"):
            _lazy("auth", "idle", 3500)
        if _base != "/search":
            _lazy("search", "focus", 8000, "input[type=search],#searchInput,.hero-search input")
        # জেলা হাব বনাম জেলা গাইড পোস্ট — একই keyword-এ নিজেদের
        # competition কমাতে হাবের intent আলাদা: সব পোস্ট+হোটেল তালিকা।
        # canonical/noindex বদল নয় (index-এর ক্ষতি এড়াতে, audit 2026-12-26)
        if re.match(r"^/districts/[^/]+$", _base):
            txt = re.sub(r"(<title>[^<]*?) জেলা গাইড \(([^)]+)\) — সব পোস্ট, হোটেল ও যাতায়াত",
                         r"\1 জেলার সব পোস্ট ও হোটেল (\2) — যাতায়াত ও তথ্য", txt, count=1)
            txt = re.sub(r'(content="[^"]*?) জেলা গাইড \(([^)]+)\) — সব পোস্ট, হোটেল ও যাতায়াত',
                         r"\1 জেলার সব পোস্ট ও হোটেল (\2) — যাতায়াত ও তথ্য", txt, count=1)
        # গতি (audit 2026-12-26): train/bus/where select না থাকলে
        # stations/upazilas/combobox (~64KB) ওই পেজে লাগেই না — বাদ।
        # aliases/trilingual (~27KB) search-এ চাপ দিলেই sequential load।
        if not re.search(r'id="(trainFrom|trainTo|busFrom|busTo|whereFrom)"', txt):
            for _drop in ("stations-data", "upazilas-data", "place-combobox"):
                txt = re.sub(r'<script src="[^"]*js/' + _drop +
                             r'(\.min)?\.js\?v=[^"]*" defer></script>', "", txt)
        if _base not in ("/search", "/where-today", "/train", "/bus", "/route", "/planner"):
            for _nm in ("aliases", "trilingual-search"):
                txt = re.sub(r'<script src="([^"]*js/' + _nm + r'(\.min)?\.js\?v=[^"]*)" defer></script>',
                             r'<script type="text/plain" data-lazy-src="\1" '
                             r'data-lazy-mode="focus" data-lazy-delay="9000" '
                             r'data-lazy-group="searchshell" '
                             r'data-lazy-target="input[type=search],#searchInput,.hero-search input"></script>', txt)
        _lazy("notifications", "idle", 4500, needs_auth=True)
        _lazy("cookie-consent", "idle", 2500)
        _lazy("bandarban-notice", "idle", 1800)
        # টুল অন/অফ (js/tools-toggle.js): সব পেজে tips.js-এর আগে।
        # হাব/টুল পেজে defer (সঙ্গে সঙ্গে লুকাতে হবে), বাকি পেজে idle —
        # হোমপেজের শুরুর JS ওজন বাড়ে না। পেজ index-এই থাকে সবসময়।
        if "js/tools-toggle." not in txt:
            _tm = re.search(r'<script src="([^"]*?)js/tips(\.min)?\.js\?v=[^"]*" defer></script>', txt)
            if _tm:
                txt = txt.replace(
                    _tm.group(0),
                    f'<script src="{_tm.group(1)}js/tools-toggle.js'
                    f'?v=20261227enproper2" defer></script>' + _tm.group(0), 1)
            elif "</body>" in txt:
                _tp = "../" * rel.count("/")
                txt = txt.replace(
                    "</body>",
                    f'<script src="{_tp}js/tools-toggle.js'
                    f'?v=20261227enproper2" defer></script></body>', 1)
        if not _base.startswith("/smart-tools"):
            _lazy("tools-toggle", "idle", 700)
        if not _base.startswith("/smart-tools/"):
            _lazy("tips", "idle", 1500)
        # পপআপ কার্ড (js/popups.js, অ্যাডমিন "📣 পপআপ" ট্যাব): সব পেজে
        # idle lazy — কোন পেজে দেখাবে কনফিগ ঠিক করে (homepage/post/all),
        # অ্যাডমিন প্যানেলে নয়। কনফিগ না পেলে DEFAULT সতর্কতা (fail-open)।
        if "js/popups." not in txt and not _base.startswith("/admin"):
            _pm = re.search(r'<script[^>]*?(?:src|data-lazy-src)="([^"]*?)js/tips(\.min)?\.js\?v=[^"]*"', txt)
            _pp = _pm.group(1) if _pm else "../" * rel.count("/")
            _ptag = (f'<script type="text/plain" data-lazy-src="{_pp}js/popups.js'
                     f'?v=20261227enproper2" data-lazy-mode="idle" '
                     f'data-lazy-delay="1200"></script>')
            if "</body>" in txt:
                txt = txt.replace("</body>", _ptag + "</body>", 1)
        if _base == "/":
            _lazy("monthly", "view", 0, "#monthlyGrid")
            _lazy("holidays", "view", 0, "#holidays-home")
            _lazy("quiz-home", "view", 0, "#quiz-home", needs_auth=True)
        # একই lazy স্ক্রিপ্ট দুইবার থাকলে একটা রাখা (rebuild-এ ডুপ্লিকেট রোধ)
        _seen_lazy = set()
        def _dedupe_lazy(m):
            _key = m.group(1).replace(".min.js", ".js")
            if _key in _seen_lazy:
                return ""
            _seen_lazy.add(_key)
            return m.group(0)
        txt = re.sub(r'<script type="text/plain" data-lazy-src="([^"]+)"[^>]*></script>', _dedupe_lazy, txt)
        # হোমপেজ স্মার্ট-টুলস ব্যানার: 1200px-এর বদলে 640px কপি (মোবাইলে হালকা)
        txt = txt.replace('<img src="images/home-cover.jpg" alt="কক্সবাজার সমুদ্র সৈকত — স্মার্ট ভ্রমণ টুলস"',
                          '<img src="images/home-cover-640.webp" alt="কক্সবাজার সমুদ্র সৈকত — স্মার্ট ভ্রমণ টুলস"')
        # ভারী পেজ হালকা: ট্যাগের মাঝের newline/indent বাদ (script/style/
        # pre/textarea-র ভেতরে হাত নয়; লেখার মাঝের space অপরিবর্তিত)
        if "<pre" not in txt and "<textarea" not in txt:
            _chunks = re.split(r"(<script.*?</script>|<style.*?</style>)", txt, flags=re.S)
            for _i, _c in enumerate(_chunks):
                if not _c.startswith(("<script", "<style")):
                    _chunks[_i] = re.sub(r">\s*\n\s*<", "><", _c)
            txt = "".join(_chunks)
        # গতি 2026-12-26: যেসব পেজে টার্গেটই নেই সেখানে toc/views/push/
        # extras স্ক্রিপ্ট বাদ (ওগুলো নিজেরাও no-op হতো, শুধু ওজন যেত)।
        # toc চায় .toc, views শুধু /posts/ গুনে, push চায় .guide-article,
        # extras চায় hotelGrid/busGrid/trainFrom বা -hotels পোস্ট।
        _drop_names = []
        if not re.search(r'class="[^"]*\btoc\b', txt):
            _drop_names.append("toc")
        if "/posts/" not in path:
            _drop_names.append("views")
        if "guide-article" not in txt:
            _drop_names.append("push")
        if not any(k in txt for k in ("hotelGrid", "busGrid", "trainFrom")) \
                and not path.rstrip("/").endswith("-hotels"):
            _drop_names.append("extras")
        for _drop in _drop_names:
            txt = re.sub(r'<script src="[^"]*js/' + _drop +
                         r'(\.min)?\.js\?v=[^"]*" defer></script>', "", txt)
        # hero ছবি preload (LCP): fetchpriority=high img থাকলে head-এ
        # একই srcset/sizes দিয়ে preload — ব্রাউজার আগেই নামাতে শুরু করে
        if 'rel="preload" as="image"' not in txt:
            _hero = re.search(r'<img\b[^>]*fetchpriority="high"[^>]*>', txt)
            if _hero:
                _htag = _hero.group(0)
                _hsrc = re.search(r'\bsrc="([^"]+)"', _htag)
                _hset = re.search(r'\bsrcset="([^"]+)"', _htag)
                _hsizes = re.search(r'\bsizes="([^"]+)"', _htag)
                if _hsrc and "</head>" in txt:
                    _pre = (f'<link rel="preload" as="image" href="{_hsrc.group(1)}"')
                    if _hset:
                        _pre += f' imagesrcset="{_hset.group(1)}"'
                    if _hsizes:
                        _pre += f' imagesizes="{_hsizes.group(1)}"'
                    _pre += ' fetchpriority="high">\n'
                    txt = txt.replace("</head>", _pre + "</head>", 1)
        # একই defer স্ক্রিপ্ট দুইবার থাকলে একটা (আগের rebuild-এর ডুপ্লিকেট)
        _seen_defer = set()
        def _dedupe_defer(m):
            _key = m.group(1).replace(".min.js", ".js").split("?")[0]
            if _key in _seen_defer:
                return ""
            _seen_defer.add(_key)
            return m.group(0)
        txt = re.sub(r'<script src="([^"]*js/[a-z0-9-]+(?:\.min)?\.js\?v=[^"]*)" defer></script>',
                     _dedupe_defer, txt)
        # non-min CSS রেফারেন্স min-এ (weather/gallery/planner/info-pages)
        def _min_css(m):
            if (ROOT / "css" / f"{m.group(2)}.min.css").exists():
                return f"{m.group(1)}css/{m.group(2)}.min.css?v="
            return m.group(0)
        txt = re.sub(r'((?:\.\./|/)?)css/([a-z-]+)\.css\?v=', _min_css, txt)
        # JS min রেফারেন্স (hash মেলা ফাইলগুলোই; উপরে _min_js)
        if _min_js:
            txt = re.sub(
                r'(js/)([a-z0-9-]+)\.js\?v=',
                lambda m: (f"{m.group(1)}{m.group(2)}.min.js?v="
                           if m.group(2) in _min_js else m.group(0)), txt)
        # English পেজ: English লোগো + শূন্য বাংলা (2026-12-26, user) —
        # seo_finalize-এর বসানো og:site_name/alt/RSS title-সহ সব শেষে scrub
        if path == "/en" or path.startswith("/en/"):
            from build_english import scrub_en_page
            txt = scrub_en_page(txt)
        if txt != orig:
            f.write_text(txt, encoding="utf-8")
            changed += 1
    # robots.txt — sitemap লাইনসহ পরিষ্কার
    (ROOT / "robots.txt").write_text(
        "# ভ্রমণ আর গল্প — vromonargolpo.com\n"
        "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /content/\nDisallow: /js/admin-posts.js\nDisallow: /js/admin-stats.js\n\n"
        f"Sitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    # sitemap lastmod: শুধু জানা আসল তারিখই থাকবে (audit 2026-12-26);
    # অজানা পেজে build-date বসালে Google lastmod বিশ্বাস করে না।
    # IndexNow key ফাইল (Bing/Yandex দ্রুত জানতে পারে; Google IndexNow নেয় না)
    (ROOT / f"{INDEXNOW_KEY}.txt").write_text(INDEXNOW_KEY + "\n", encoding="utf-8")
    print(f"seo finalize: {changed} pages patched, latest post {latest}")
    return latest


# Search Console-এ ধরা পড়া ভুল/পুরোনো ঠিকানার redirect (2026-12-24)।
# build_english() en/-এর অজানা HTML মুছে দেয় আর seo_finalize() canonical
# নিজের URL করে দেয় — তাই এগুলো main()-এর একদম শেষে তৈরি হয়, যাতে
# প্রতি rebuild-এ (CI-তেও) আবার তৈরি হয়ে টিকে থাকে। sitemap/search-এ যায় না।
REDIRECT_PAGES = {
    "en/smart-tools/index.html": "/en/smart-tools",
    # GSC 404 (2026-12-28): একই পুরোনো ভুল-relative-link প্যাটার্ন
    # trailing-slash ঠিকানা (audit 2026-12-25): /smart-tools/ ইত্যাদি
    # 404 না হয়ে canonical পেজে যাবে
    "smart-tools/index.html": "/smart-tools",
    "train/index.html": "/train",
    "bus/index.html": "/bus",
    "contact/index.html": "/contact",
    "profile/index.html": "/profile",
    "search/index.html": "/search",
    "explore/index.html": "/explore",
    "hotels/index.html": "/hotels",
    "planner/index.html": "/planner",
    "quiz/index.html": "/quiz",
    "en/train/index.html": "/en/train",
    "en/bus/index.html": "/en/bus",
    "en/contact/index.html": "/en/contact",
    "en/profile/index.html": "/en/profile",
    "en/search/index.html": "/en/search",
    "en/explore/index.html": "/en/explore",
    "en/hotels/index.html": "/en/hotels",
    "en/planner/index.html": "/en/planner",
    "en/quiz/index.html": "/en/quiz",
    # hub পেজের trailing-slash ঠিকানা (2026-12-29): /travelers/ ইত্যাদি
    # 404 না হয়ে canonical পেজে যাবে। districts/divisions এখানে নয় —
    # ওদের index.html আসল হাব পেজ (64 জেলা/8 বিভাগ), redirect নয়।
    "travelers/index.html": "/travelers",
    "popular/index.html": "/popular",
    "famous/index.html": "/famous",
    "food/index.html": "/food",
    "gallery/index.html": "/gallery",
    "map/index.html": "/map",
    "world/index.html": "/world",
    "about/index.html": "/about",
    "emergency/index.html": "/emergency",
    "photocard/index.html": "/photocard",
    "travel-grade/index.html": "/travel-grade",
    "where-today/index.html": "/where-today",
    "launch/index.html": "/launch",
    "calculator/index.html": "/calculator",
    "route/index.html": "/route",
    "public-holidays/index.html": "/public-holidays",
    "credits/index.html": "/credits",
    "submit/index.html": "/submit",
    "en/travelers/index.html": "/en/travelers",
    "en/popular/index.html": "/en/popular",
    "en/famous/index.html": "/en/famous",
    "en/food/index.html": "/en/food",
    "en/gallery/index.html": "/en/gallery",
    "en/map/index.html": "/en/map",
    "en/world/index.html": "/en/world",
    "en/about/index.html": "/en/about",
    "en/emergency/index.html": "/en/emergency",
    "en/photocard/index.html": "/en/photocard",
    "en/travel-grade/index.html": "/en/travel-grade",
    "en/where-today/index.html": "/en/where-today",
    "en/launch/index.html": "/en/launch",
    "en/calculator/index.html": "/en/calculator",
    "en/route/index.html": "/en/route",
    "en/public-holidays/index.html": "/en/public-holidays",
    "en/credits/index.html": "/en/credits",
    "en/submit/index.html": "/en/submit",
}


def build_redirect_pages():
    for rel, target in REDIRECT_PAGES.items():
        url = SITE + target
        page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Redirecting…</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0; url={url}">
<script>location.replace({json.dumps(target)} + location.search + location.hash);</script>
</head>
<body>
<p>This page has moved. <a href="{url}">Continue to {url}</a></p>
</body>
</html>
"""
        out = ROOT / rel
        # আসল পেজ থাকলে কখনো overwrite নয় (যেমন districts/index.html
        # আসল হাব) — ভুল করে তালিকায় এলেও পেজ বেঁচে যাবে
        if out.exists():
            _old = out.read_text(encoding="utf-8", errors="ignore")
            if "Redirecting" not in _old and len(_old) > 2000:
                print(f"redirect skip (real page): {rel}")
                continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page, encoding="utf-8")
    print(f"redirect pages: {len(REDIRECT_PAGES)}")


def main():
    OUT.mkdir(exist_ok=True)
    purge_trash()
    posts = [parse_post(p) for p in sorted(CONTENT.glob("*.md"))]
    posts = [p for p in posts if p.get("draft", "false").lower() != "true"]
    # শিডিউল পোস্ট: published (Asia/Dhaka) ভবিষ্যতের হলে ওই সময়ের আগে
    # পোস্ট লাইভ হবে না — ড্রাফটের মতোই লুকানো। সময় পার হলে পরের
    # build-এ নিজে নিজে লাইভ হবে। published না থাকলে ভবিষ্যৎ date-ও লুকানো।
    import datetime as _dt
    try:
        from zoneinfo import ZoneInfo as _ZI
        _now = _dt.datetime.now(_ZI("Asia/Dhaka")).strftime("%Y-%m-%dT%H:%M")
    except Exception:
        _now = (_dt.datetime.utcnow() + _dt.timedelta(hours=6)).strftime("%Y-%m-%dT%H:%M")
    def _is_future(p):
        pub = (p.get("published") or "").strip()
        if re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", pub):
            return pub[:16] > _now
        d = (p.get("date") or "")[:10]
        return bool(re.match(r"^\d{4}-\d{2}-\d{2}$", d)) and d > _now[:10]
    _scheduled = [p for p in posts if _is_future(p)]
    if _scheduled:
        print("scheduled (hidden until published time): " +
              ", ".join(f"{p['slug']} @ {p.get('published') or p.get('date')}" for p in _scheduled))
    posts = [p for p in posts if not _is_future(p)]
    # ড্রাফট/শিডিউল/মুছা পোস্টের পুরোনো HTML থেকে গেলে সেটা লাইভ থেকে
    # যেত (সাইটম্যাপেও) — লাইভ পোস্ট নয় এমন পেজ মুছে দেওয়া হয়।
    _live = {p["slug"] for p in posts}
    for _old in OUT.glob("*.html"):
        if _old.stem != "index" and not _old.stem.startswith("category-") and _old.stem not in _live:
            _old.unlink()
            print(f"stale post page removed (draft/scheduled/deleted): {_old.name}")
    posts.sort(key=lambda p: (p.get("published") or (p.get("date","") + "T00:00")), reverse=True)
    build_where_today(posts)
    build_photocard_quiz(posts)
    build_travel_grade(posts)
    build_smart_tools(posts)
    en_posts = load_english_posts(posts)

    for p in posts:
        _first_img = re.search(r"!\[[^\]]*\]\(([^)]+)\)", p["body"])
        _keep_first = bool(p.get("cover") and _first_img and _first_img.group(1).split("?")[0] != p["cover"].split("?")[0])
        article, toc, cover = md_to_html(p["body"].splitlines(), keep_first_image=_keep_first)
        cover_html = ""
        if p.get("cover"):
            credit = re.sub(r"\[([^\]]+)\]\((https?://[^\s]+)\)(?=[\s.,;]|$)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', html.escape(p.get("cover_credit", "")))
            cover_html = (f'<figure class="guide-cover"><img src="{html.escape(card_img_url(p["cover"], 1200))}" srcset="{html.escape(srcset_url(card_img_url(p["cover"], 640)))} 640w, {html.escape(srcset_url(card_img_url(p["cover"], 1200)))} 1200w" sizes="(max-width:640px) 100vw, 900px" width="1200" height="675" alt="{html.escape(card_alt(p))}" fetchpriority="high" decoding="async" '
                          f'onerror="this.onerror=null;this.classList.add(\'img-broken\')">'
                          + (f"<figcaption><span>{credit}</span></figcaption>" if credit else "") + "</figure>")
        if not cover_html:
            cover_html = borrowed_cover_html(p)
        cat_slug = CATEGORY_SLUG.get(p["category"], "travel-tips")
        toc_html = toc_sidebar(toc, f"{SITE}/posts/{p['slug']}", p["title"])
        layout_style = "" if toc_html else ' style="grid-template-columns:1fr"'
        article_style = "" if toc_html else ' style="margin-inline:auto"'
        main_html = f"""
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#12437c)">
<div class="container">
<p class="breadcrumb"><a href="../">হোম</a> › <a href="./">ভ্রমণ পোস্ট</a> › <a href="category-{cat_slug}">{html.escape(p['category'])}</a></p>
<h1>{html.escape(p['title'])}</h1>
<p class="district-hero-sub">{html.escape(p.get('description',''))}</p>
<p class="breadcrumb" style="margin-top:12px">✍️ মোঃ আহসান হাবিব ইমন{(' · ' + html.escape(p['date'])) if p.get('date') else ''}{(' · 📍 <a href="../districts/' + DISTRICT_SLUG[_clean_district(p['district'])] + '" style="color:#fff;text-decoration:underline">' + html.escape(p['district']) + ' জেলা গাইড</a>') if p.get('district') and DISTRICT_SLUG.get(_clean_district(p['district'])) else ((' · 📍 ' + html.escape(p['district'])) if p.get('district') else '')}</p>
{('<p class="breadcrumb" style="margin-top:8px"><a href="../en/posts/' + p['slug'] + '" hreflang="en" lang="en" style="color:#fff;font-weight:700;text-decoration:underline">🌐 Read this post in English</a></p>') if p['slug'] in en_posts else ''}
</div></section>
<div class="container guide-layout"{layout_style}>
{toc_html}
<article class="guide-article"{article_style}>
{cover_html}
{english_banglish_note(p)}
{article}
{hotel_info_box(p)}
{disclaimer_box(p)}
{post_share_widget(p)}
{post_rating_widget(p)}
{related_posts(p, posts)}
<div class="guide-cta"><h2>আমাদের সাথে যুক্ত থাকুন</h2>
<p>নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।</p>
<div class="community-btns">
<a class="btn btn-fb" href="https://www.facebook.com/Vromonargolpo" target="_blank" rel="noopener">ফেসবুক অফিসিয়াল পেজ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-fb" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপ — <u><b>ভ্রমণ আর গল্প</b></u></a>
<a class="btn btn-yt" href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">ইউটিউব — <u><b>Habib - The Bangladeshi Traveler</b></u></a>
</div></div>
{train_widget(p)}
{bus_widget(p)}
</article></div>"""
        _img, _ = post_card_image(p)
        _pub = p.get("published") or p.get("date") or ""
        _mod = p.get("updated") or _pub
        _eng_names = post_english_names(p)
        post_ld = [{"@context": "https://schema.org", "@type": "BlogPosting",
                    "headline": p["title"],
                    **({"alternateName": _eng_names + ([banglish_district_phrase(DISTRICT_SLUG[_clean_district(p.get("district",""))])] if p.get("category") == "জেলা গাইড" and DISTRICT_SLUG.get(_clean_district(p.get("district",""))) else [])} if _eng_names else {}),
                    **({"keywords": ", ".join(post_keywords(p) or [])} if post_keywords(p) else {}),
                    "description": post_meta_desc(p),
                    "url": f"{SITE}/posts/{p['slug']}", "inLanguage": "bn",
                    "mainEntityOfPage": f"{SITE}/posts/{p['slug']}",
                    "author": {"@type": "Person", "name": "মোঃ আহসান হাবিব ইমন"},
                    "publisher": ORG,
                    **({"image": [card_img_url(_img, 1200)]} if _img and not _img.lower().split("?")[0].endswith(".svg") else {}),
                    **({"datePublished": _pub} if re.match(r"^\d{4}-\d{2}-\d{2}", _pub or "") else {}),
                    **({"dateModified": _mod} if re.match(r"^\d{4}-\d{2}-\d{2}", _mod or "") else {})},
                   breadcrumb_ld([("হোম", SITE + "/"), ("ভ্রমণ পোস্ট", SITE + "/posts/"),
                                  (p["category"], f"{SITE}/posts/category-{cat_slug}"),
                                  (p["title"], f"{SITE}/posts/{p['slug']}")])]
        hotel_ld = hotel_itemlist_ld(p)
        if hotel_ld:
            post_ld.append(hotel_ld)
        _hreflang = ""
        if p["slug"] in en_posts:
            _hreflang = (f'<link rel="alternate" hreflang="bn" href="{SITE}/posts/{p["slug"]}">\n'
                         f'<link rel="alternate" hreflang="en" href="{SITE}/en/posts/{p["slug"]}">\n'
                         f'<link rel="alternate" hreflang="x-default" href="{SITE}/posts/{p["slug"]}">\n')
        (OUT / f"{p['slug']}.html").write_text(
            shell(post_seo_title(p), post_meta_desc(p), main_html, p["slug"], jsonld=post_ld, image=_img,
                  keywords=post_keywords(p), extra_head=_hreflang,
                  extra_tail='<script src="../js/post-rating.js?v=20261221postrating" defer></script><script src="../js/post-share.js?v=20261227enproper2" defer></script>\n'),
            encoding="utf-8")

    en_count = build_english_posts(posts, en_posts)
    build_card_data(posts)
    travel = [p for p in posts if p["category"] != HOTEL_CATEGORY]
    hotel_posts = [p for p in posts if p["category"] == HOTEL_CATEGORY]
    popular = [p for p in posts if p.get("popular", "").lower() == "true"]

    # ভ্রমণ পোস্ট পেজ — হোটেল পোস্ট বাদে বাকি সব; হোটেলের আলাদা সেকশন লিংক
    main_html = hero('<a href="../">হোম</a> › ভ্রমণ পোস্ট', "ভ্রমণ পোস্ট",
                     "জেলা গাইড, ভ্রমণের গল্প আর টিপস — ক্যাটাগরি অনুযায়ী সাজানো।") + f"""
<section class="section"><div class="container">{search_box()}{post_cards(travel, strip_pool=[p for p in popular if p["category"] != HOTEL_CATEGORY] or travel, lazy_after=24)}
<div class="hotel-post-banner" style="margin-top:28px"><div><h2>হোটেল ও রিসোর্টের পোস্ট</h2>
<p>এলাকা অনুযায়ী হোটেলের তালিকা আলাদা পেজে সাজানো আছে।</p></div>
<a class="btn btn-primary" href="../hotels">হোটেল পোস্ট দেখুন →</a></div>
</div></section>"""
    (OUT / "index.html").write_text(
        shell("ভ্রমণ পোস্ট", "ভ্রমণ আর গল্পের ভ্রমণ পোস্ট — জেলা গাইড, গল্প আর টিপস। Bangladesh travel guides — district guides, places to visit, hotels and travel tips.", main_html, "",
              keywords=["Bangladesh travel guide", "places to visit in Bangladesh", "বাংলাদেশ ভ্রমণ গাইড", "ভ্রমণ পোস্ট"],
              og_type="website", image=(post_card_image(travel[0])[0] if travel else None),
              jsonld=[{"@context": "https://schema.org", "@type": "Blog", "name": "ভ্রমণ পোস্ট",
                       "url": SITE + "/posts/", "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"), ("ভ্রমণ পোস্ট", SITE + "/posts/")])]),
        encoding="utf-8")

    # ক্যাটাগরি পেজ
    for cat, slug in CATEGORY_SLUG.items():
        items = [p for p in posts if p["category"] == cat]
        if not items:
            # খালি ক্যাটাগরি পেজ তৈরি হয় না (সাইটম্যাপেও যাবে না)
            _empty = OUT / f"category-{slug}.html"
            if _empty.exists():
                _empty.unlink()
            continue
        main_html = hero(f'<a href="../">হোম</a> › <a href="./">ভ্রমণ পোস্ট</a> › {cat}', cat) + f"""
<section class="section"><div class="container">{search_box()}{post_cards(items, strip_pool=popular or posts, lazy_after=24)}</div></section>"""
        cat_seo = {
            HOTEL_CATEGORY: ("জেলা অনুযায়ী হোটেল ও রিসোর্টের পোস্ট — হোটেলের নাম, ঠিকানা, ফোন নম্বর ও আনুমানিক ভাড়াসহ। Bangladesh hotels by district — hotel phone number, address and room rent.",
                             ["Bangladesh hotels", "hotel phone number Bangladesh", "হোটেল ফোন নম্বর"]),
            "দর্শনীয় স্থান": (f"{cat} ক্যাটাগরির পোস্ট — ভ্রমণ আর গল্প। Places to visit in Bangladesh — tourist spots with how to go and cost.",
                              ["places to visit in Bangladesh", "Bangladesh tourist places", "দর্শনীয় স্থান"]),
            "জেলা গাইড": (f"{cat} ক্যাটাগরির পোস্ট — ভ্রমণ আর গল্প। Bangladesh district travel guides — all 64 districts, hotels and phone number.",
                           ["Bangladesh district guide", "64 districts Bangladesh", "জেলা গাইড"]),
            "বিশ্বভ্রমণ": (f"{cat} ক্যাটাগরির পোস্ট — ভ্রমণ আর গল্প। World travel guides from Bangladesh — visa, cost and places to visit.",
                          ["world travel guide", "বিশ্বভ্রমণ", "বিদেশ ভ্রমণ গাইড"]),
            "ভ্রমণ টিপস": (f"{cat} ক্যাটাগরির পোস্ট — ভ্রমণ আর গল্প। Bangladesh travel tips — budget, packing and safety.",
                           ["Bangladesh travel tips", "ভ্রমণ টিপস"]),
        }
        cat_desc, cat_kw = cat_seo.get(cat, (f"{cat} ক্যাটাগরির পোস্ট — ভ্রমণ আর গল্প", None))
        (OUT / f"category-{slug}.html").write_text(
            shell(cat, cat_desc,
                  main_html, f"category-{slug}",
                  og_type="website", keywords=cat_kw, image=(post_card_image(items[0])[0] if items else None),
                  jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage", "name": cat,
                           "url": f"{SITE}/posts/category-{slug}", "inLanguage": "bn", "publisher": ORG},
                          breadcrumb_ld([("হোম", SITE + "/"), ("ভ্রমণ পোস্ট", SITE + "/posts/"),
                                         (cat, f"{SITE}/posts/category-{slug}")])]),
            encoding="utf-8")

    # হোটেল ও রিসোর্ট পেজ — অ্যাডমিনে হোটেল ক্যাটাগরির পোস্ট করলেই এখানে কার্ড বসে
    divisions = sorted({DISTRICT_DIVISION.get(p.get("district", ""), "") for p in hotel_posts} - {""})
    div_options = "".join(f'<option value="{html.escape(d)}">{html.escape(d)} বিভাগ</option>' for d in divisions)
    # noscript fallback: JS ছাড়াও জেলা প্রতি প্রথম হোটেলগুলোর tel: নম্বর
    _hotel_ns = []
    for _hp in hotel_posts:
        _slug = _hp["slug"][:-len("-hotels")] if _hp["slug"].endswith("-hotels") else ""
        _rows = []
        for _h in HOTELS_BY_DISTRICT.get(_slug, [])[:3]:
            _tel = normalize_tel(_h.get("tel") or _h.get("phone", ""))
            if _tel:
                _rows.append(f'<li>{html.escape(_h["name"])} — '
                             f'<a href="tel:{html.escape(_tel)}">{html.escape(_h.get("phone") or _tel)}</a></li>')
        if _rows:
            _hotel_ns.append(f'<h3>{html.escape(_hp.get("district") or _hp["title"])}</h3><ul>'
                             + "".join(_rows)
                             + f'</ul><p><a href="posts/{_hp["slug"]}">এই এলাকার সব হোটেল →</a></p>')
    hotel_noscript = ('<noscript><div class="hotel-noscript-static"><h2>জেলা অনুযায়ী হোটেলের নম্বর</h2>'
                      '<p>JavaScript ছাড়া দেখছেন — প্রতি জেলার প্রথম কয়েকটি হোটেলের নম্বর নিচে; '
                      'সব হোটেলের জন্য জেলার পোস্টে যান। নম্বর যাচাই করে নিন।</p>'
                      + "".join(_hotel_ns) + "</div></noscript>")
    main_html = hero('<a href="./">হোম</a> › হোটেল ও রিসোর্ট', "🏨 হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা",
                     "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্ট — নাম, ঠিকানা, ফোন নম্বর (phone number) আর আনুমানিক ভাড়াসহ। হোটেলের নাম লিখে খুঁজুন, বা জেলার কার্ডে ক্লিক করে সেই এলাকার সব হোটেল দেখুন।") + f"""
<section class="section"><div class="container">
<div class="hotel-filters"><div class="filter-search">
<label class="sr-only" for="hotelSearch">হোটেল, জেলা বা এলাকা খুঁজুন</label>
<input id="hotelSearch" type="search" placeholder="🔍 হোটেলের নাম, জেলা বা এলাকা লিখুন…" autocomplete="off"></div>
<div class="filter-controls"><label>বিভাগ
<select id="divisionSelect"><option value="">সব বিভাগ</option>{div_options}</select></label>
<label>জেলা
<select id="districtSelect"><option value="">সব জেলা</option></select></label>
<label>আনুমানিক ভাড়া (প্রতি রাত)
<select id="budgetSelect"><option value="">সব বাজেট</option><option value="0-1000">৳১,০০০-এর নিচে</option><option value="1000-2000">৳১,০০০–২,০০০</option><option value="2000-4000">৳২,০০০–৪,০০০</option><option value="4000-8000">৳৪,০০০–৮,০০০</option><option value="8000-">৳৮,০০০+</option></select></label>
<label>ভাড়া অনুযায়ী সাজান
<select id="sortSelect"><option value="">সাধারণ ক্রম</option><option value="low">ভাড়া কম → বেশি</option><option value="high">ভাড়া বেশি → কম</option></select></label></div>
<p class="filter-note">ভাড়া আনুমানিক, যাচাই করে নিন। যেসব হোটেলের ভাড়া জানা নেই, বাজেট ফিল্টার পছন্দ করলে সেগুলো দেখানো হবে না — ভাড়া জানতে কল করুন। ★ চিহ্ন তালিকায় উল্লেখিত তারকা-মান বোঝায় — বুকিংয়ের আগে হোটেল থেকে যাচাই করে নিন। ⚠️ সাজেক পর্যটকদের জন্য বন্ধ (পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — সাজেকের হোটেলে বুকিং বা অগ্রিম টাকা দেবেন না। ⚠️ বান্দরবানের রুমা/থানচি/রোয়াংছড়িতে পর্যটক ভ্রমণে নিষেধাজ্ঞা (১৯ ডিসেম্বর ২০২৬ থেকে) ও চিম্বুক–নীলগিরি রুটে নিরুৎসাহ চলছে — ওই এলাকার হোটেলে এখন বুকিং বা অগ্রিম টাকা দেবেন না।</p></div>
<p class="hotel-count" id="hotelCount" aria-live="polite"></p>
<div id="hotelResults"></div>{hotel_noscript}
<div id="hotelGrid">{post_cards(hotel_posts, prefix="posts/")}</div>
<p class="empty-note" id="hotelEmpty" hidden>এই নামে কোনো হোটেল পাওয়া যায়নি। অন্য নাম বা জেলা দিয়ে খুঁজুন।</p>
<div class="hotel-note"><h2>বুকিংয়ের আগে মনে রাখুন</h2><ul>
<li>ভাড়াগুলো আনুমানিক — মৌসুম, সাপ্তাহিক ছুটি ও রুমের ধরন অনুযায়ী বদলাতে পারে। বুকিংয়ের আগে ফোনে ভাড়া ও সুবিধা যাচাই করে নিন।</li>
<li>অগ্রিম টাকা পাঠানোর আগে হোটেলের অফিসিয়াল নম্বর কিনা নিশ্চিত হোন। ব্যক্তিগত বিকাশ/নগদ নম্বরে টাকা পাঠাতে সতর্ক থাকুন।</li>
<li>শীতের মৌসুম ও লম্বা ছুটিতে জনপ্রিয় জায়গার হোটেল আগেই ভরে যায় — আগেভাগে বুকিং করুন (সাজেক ছাড়া — সাজেক বন্ধ থাকায় সেখানে বুকিং/অগ্রিম পাঠাবেন না, যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন)।</li></ul></div>
<div class="hotel-cta"><h2>আপনার হোটেল বা রিসোর্ট তালিকায় যোগ করতে চান?</h2>
<p>হোটেলের নাম, জেলা, এলাকা, ভাড়া আর ফোন নম্বর আমাদের ফেসবুক গ্রুপে পাঠান — যাচাই করে তালিকায় যোগ করা হবে।</p>
<a class="btn btn-primary" href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">ফেসবুক গ্রুপে জানান</a></div>
</div></section>
<script src="js/aliases.js?v=20261221hardinge" defer></script><script src="js/trilingual-search.js?v=20261221hardinge" defer></script>
<script src="js/extras.js?v=20261221stops" defer></script><script src="js/hotels.js?v=20261221hardinge" defer></script>"""
    (ROOT / "hotels.html").write_text(
        shell("৬৪ জেলার হোটেল: ফোন নম্বর, ঠিকানা ও আনুমানিক ভাড়া",
              "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্টের ফোন নম্বর, ঠিকানা ও আনুমানিক ভাড়া — কক্সবাজার, সেন্ট মার্টিন, সিলেটসহ। বুকিংয়ের আগে ফোনে যাচাই করুন।",
              main_html, prefix="", current="hotels",
              canonical=SITE + "/hotels",
              keywords=["Bangladesh hotels", "hotel phone number Bangladesh", "Cox's Bazar hotels", "Sylhet hotels", "হোটেল ফোন নম্বর", "হোটেল ও রিসোর্ট"],
              extra_css='<link rel="stylesheet" href="css/hotels.min.css?v=20261221hardinge">', og_type="website",
              image=(post_card_image(hotel_posts[0])[0] if hotel_posts else None),
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "৬৪ জেলার হোটেল: ফোন নম্বর, ঠিকানা ও আনুমানিক ভাড়া",
                       "description": "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর ও আনুমানিক ভাড়া।",
                       "url": SITE + "/hotels", "inLanguage": "bn", "publisher": ORG,
                       # ভারী পেজ হালকা (2026-12-29): ItemList-এর ৬৪টি
                       # item কার্ডের লিংক/শিরোনামেরই duplicate (~১৬KB)
                       # — নাম+সংখ্যা থাকল, আসল তালিকা HTML কার্ডেই আছে
                       "mainEntity": {"@type": "ItemList",
                                      "name": "জেলা অনুযায়ী হোটেল ও রিসোর্টের তালিকা",
                                      "numberOfItems": len(hotel_posts)}},
                      breadcrumb_ld([("হোম", SITE + "/"), ("হোটেল ও রিসোর্ট", SITE + "/hotels")])]),
        encoding="utf-8")

    # জনপ্রিয় গাইড পেজ — হাতে বাছাই করা তালিকা + অ্যাডমিনে "জনপ্রিয়" চিহ্নিত পোস্ট
    main_html = hero('<a href="./">হোম</a> › জনপ্রিয় গাইড', "⭐ জনপ্রিয় গাইড",
                     "পাঠকদের সবচেয়ে পছন্দের ভ্রমণ গাইডগুলো এক জায়গায়। কার্ডে ক্লিক করলেই সেই গাইডের আলাদা পেজ খুলবে।") + f"""
<section class="section"><div class="container">
<div class="card-grid" id="popularGrid"></div>
<h2 style="margin:36px 0 18px">আরও জনপ্রিয় পোস্ট</h2>
{post_cards(popular, prefix="posts/") if popular else '<p class="empty-note">শীঘ্রই আরও জনপ্রিয় পোস্ট যোগ হবে।</p>'}
<div class="hotel-post-banner" style="margin-top:32px"><div><h2>⭐ বিখ্যাত দর্শনীয় স্থান</h2>
<p>বাংলাদেশের সবচেয়ে পরিচিত জায়গাগুলো বিভাগ ও জেলা অনুযায়ী সাজানো এক পেজে।</p></div>
<a class="btn btn-primary" href="famous">বিখ্যাত স্থান দেখুন →</a></div>
</div></section>
<script src="js/guides-data.js?v=20261221hardinge" defer></script>
<script src="js/popular.js?v=20261221hardinge" defer></script>"""
    (ROOT / "popular.html").write_text(
        shell("জনপ্রিয় গাইড — পাঠকদের পছন্দের ভ্রমণ গাইড",
              "ভ্রমণ আর গল্পের জনপ্রিয় ভ্রমণ গাইড — কক্সবাজার, শ্রীমঙ্গল, সুন্দরবন, কুয়াকাটা, বান্দরবান, সিলেটসহ পাঠকদের পছন্দের গাইড।",
              main_html, prefix="", current="popular",
              canonical=SITE + "/popular", og_type="website",
              image=(post_card_image(popular[0])[0] if popular else None),
              keywords=["popular travel guides Bangladesh", "Cox's Bazar travel guide", "Sundarbans travel guide", "জনপ্রিয় ভ্রমণ গাইড"],
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "জনপ্রিয় গাইড — পাঠকদের পছন্দের ভ্রমণ গাইড",
                       "url": SITE + "/popular", "inLanguage": "bn", "publisher": ORG},
                      breadcrumb_ld([("হোম", SITE + "/"), ("জনপ্রিয় গাইড", SITE + "/popular")])]),
        encoding="utf-8")

    travelers_count = travelers_page()
    famous_count = famous_page(posts)
    explore_count = explore_page(posts)
    submit_page()
    profile_page()
    build_editorial_policy()
    # বিশ্বভ্রমণ পেজ — অ্যাডমিনে "বিশ্বভ্রমণ" ক্যাটাগরির পোস্ট এখানে নিজে নিজে বসে
    from build_world import build_world_page
    world_posts = sorted([p for p in posts if p["category"] == "বিশ্বভ্রমণ"],
                         key=lambda p: p.get("date", ""), reverse=True)
    build_world_page(world_posts)

    # পোস্ট ইনডেক্স — ম্যাপের প্যানেল জেলা অনুযায়ী পোস্ট দেখাতে ব্যবহার করে
    index = {}
    for p in posts:
        slug = DISTRICT_SLUG.get(re.sub(r"\s*\(.*?\)\s*$", "", p.get("district", "")).strip())
        if slug:
            index.setdefault(slug, []).append(
                {"title": p["title"], "url": f"posts/{p['slug']}", "category": p["category"]})
    (ROOT / "js" / "posts-index.js").write_text(
        "// অ্যাডমিন পোস্টের জেলা-ভিত্তিক ইনডেক্স — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না" + chr(10)
        + "window.POSTS_INDEX = " + json.dumps(index, ensure_ascii=False) + ";" + chr(10), encoding="utf-8")

    search_docs = build_search_index(posts)
    search_page()

    # 404 পেজ — GitHub Pages গভীর URL-এও এটি দেখায়, তাই সব লিংক absolute
    _nf = hero(f'<a href="{SITE}/">হোম</a> › 404', "পেজটি পাওয়া যায়নি (404)",
               "দুঃখিত, এই ঠিকানায় কোনো পেজ নেই। নিচের লিংক থেকে ঘুরে দেখুন।") + f"""
<section class="section"><div class="container">
<p><a class="btn btn-primary" href="{SITE}/">🏠 হোমপেজ</a>
<a class="btn" href="{SITE}/districts/">📍 ৬৪ জেলা</a>
<a class="btn" href="{SITE}/popular">⭐ জনপ্রিয় গাইড</a>
<a class="btn" href="{SITE}/hotels">🏨 হোটেল</a>
<a class="btn" href="{SITE}/train">🚆 ট্রেনের তথ্য</a>
<a class="btn" href="{SITE}/bus">🚌 বাস খুঁজুন</a></p>
</div></section>"""
    # পুরোনো ভুল ঠিকানা (GSC 404, 2026-12-28) 404 পেজ থেকেই সঠিক
    # পেজে পাঠানো — .districts-এর মতো hidden-path redirect ফাইল
    # deploy artifact-এ বাদ পড়লেও এটি কাজ করবে
    _nf_redirect = ("<script>(function(){var p=location.pathname,"
                    "m=p.match(/^\\/en\\/districtsdistricts\\/([a-z-]+)\\/?$/)"
                    "||p.match(/^\\/en\\/districts\\/\\.districts\\/([a-z-]+)\\/?$/);"
                    "if(m){location.replace('/en/districts/'+m[1]+location.search+location.hash);return;}"
                    "if(p==='/en/smart-tools/'){location.replace('/en/smart-tools'+location.search+location.hash);}"
                    "})();</script>")
    (ROOT / "404.html").write_text(
        shell("পেজটি পাওয়া যায়নি (404)", "এই ঠিকানায় কোনো পেজ নেই — ভ্রমণ আর গল্পের হোমপেজ, জেলা গাইড ও জনপ্রিয় পোস্ট দেখুন।",
              _nf, prefix=SITE + "/", current="", canonical=SITE + "/404",
              og_type="website", robots="noindex,follow",
              extra_head=_nf_redirect), encoding="utf-8")

    # sitemap — সব পেজ, clean URL
    base = SITE
    urls = [base + "/"]
    for f in sorted(ROOT.glob("*.html")):
        if f.name not in ("index.html", "404.html", "profile.html", "search.html") and not f.name.startswith("preview"):
            urls.append(f"{base}/{f.stem}")
    urls.append(f"{base}/districts/")
    urls += [f"{base}/districts/{f.stem}" for f in sorted((ROOT / "districts").glob("*.html")) if f.name != "index.html"]
    if (ROOT / "divisions").exists():
        urls.append(f"{base}/divisions/")
        urls += [f"{base}/divisions/{f.stem}" for f in sorted((ROOT / "divisions").glob("*.html")) if f.name != "index.html"]
    if (ROOT / "en").exists():
        urls.append(f"{base}/en/")
        # English profile/search sitemap-এ থাকবে (index হবে, user
        # 2026-12-28); বাংলা profile/search আগের মতোই বাইরে।
        urls += [f"{base}/en/{f.stem}" for f in sorted((ROOT / "en").glob("*.html"))
                 if f.name not in ("index.html", "404.html")]
    if (ROOT / "smart-tools").exists():
        urls += [f"{base}/smart-tools/{f.stem}" for f in sorted((ROOT / "smart-tools").glob("*.html")) if f.name != "index.html"]
    urls.append(f"{base}/posts/")
    urls += [f"{base}/posts/{f.stem}" for f in sorted(OUT.glob("*.html")) if f.name != "index.html"]
    if en_posts:
        urls.append(f"{base}/en/posts/")
        urls += [f"{base}/en/posts/{slug}" for slug in sorted(en_posts)]
    # lastmod: শুধু জানা আসল তারিখ (পোস্টের updated/published/date); অজানা পেজে বাদ
    post_dates = {f"{base}/posts/{p['slug']}": (p.get("updated") or p.get("published") or p.get("date") or "")[:10] for p in posts}
    for _slug, _meta in en_posts.items():
        post_dates[f"{base}/en/posts/{_slug}"] = (_meta.get("date") or "")[:10]
    # Non-post পেজের lastmod: 2027-01-02 font/meta SEO pass-এ সব পেজ বদলেছে,
    # সেটাই আসল পরিবর্তনের তারিখ (ভবিষ্যৎ build-এ বদলালে হালনাগাদ করতে হবে)
    page_dates = {f"{base}/train": "2027-01-02", f"{base}/bus": "2027-01-02",
                  base + "/": max((d for d in post_dates.values() if d), default=""),
                  f"{base}/posts/": max((d for d in post_dates.values() if d), default="")}
    # sitemap-এ শুধু canonical URL: duplicate ও /en/districts
    # (slash-ছাড়া, canonical /en/districts/) বাদ (audit 2026-12-25)
    urls = [u for u in dict.fromkeys(urls)
            if u not in (f"{base}/en/districts", f"{base}/districts")]
    if f"{base}/en/districts/" not in urls:
        urls.append(f"{base}/en/districts/")
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for u in urls:
        d = post_dates.get(u) or page_dates.get(u) or "2027-01-02"
        _img = ""
        _m = re.match(re.escape(base) + r"/posts/([a-z0-9-]+)$", u)
        if _m:
            _pf = OUT / f"{_m.group(1)}.html"
            if _pf.exists():
                _om = re.search(r'<meta property="og:image" content="([^"]+)"',
                                _pf.read_text(encoding="utf-8", errors="ignore"))
                if _om and _om.group(1).startswith(base + "/images/"):
                    _img = ("<image:image><image:loc>"
                            + html.escape(_om.group(1).split("?")[0])
                            + "</image:loc></image:image>")
        sm.append(f"  <url><loc>{u}</loc>" + (f"<lastmod>{d}</lastmod>" if re.match(r"^\d{4}-\d{2}-\d{2}$", d) else "") + _img + "</url>")
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    feed_count = build_feed(posts)

    ensure_district_widgets()
    refresh_district_post_sections()
    refresh_division_pages()
    hero_search_home()
    update_hero_stats(posts)
    latest_strip_home(posts)
    monthly_home(posts)
    place_map_home(posts)
    homepage_layout_home()
    # English version: সব বাংলা পেজের হুবহু mirror /en/-এ (tools/build_english.py)
    from build_english import build_english
    build_english()
    seo_finalize(posts)
    build_redirect_pages()
    # firestore.rules public deploy-এ নয় (source tools/firestore.rules-এ থাকে)
    _fr = ROOT / "firestore.rules"
    if _fr.exists() and (ROOT / "tools" / "firestore.rules").exists():
        _fr.unlink()
    # deploy output (_site) থাকলে source-only ফাইল সেখান থেকে বাদ —
    # repo-র source ফাইল মোছা হয় না (audit 2026-12-25)
    for _rel in ("tools/firestore.rules", "_headers", "README.md",
                 ".htaccess", "firestore.rules"):
        _out_f = ROOT / "_site" / _rel
        if _out_f.exists():
            _out_f.unlink()
    # CI-তে (GitHub Actions) deploy artifact repo-root থেকে যায়; zip-এ
    # .github/ যায় না বলে workflow বদলানো যায় না — তাই CI checkout-এই
    # source-only ফাইল মুছে artifact থেকে বাদ দেওয়া হয় (repo-তে থাকে,
    # পরের build-এ checkout-এ আবার আসে)। Local build-এ মোছা হয় না।
    if os.environ.get("CI") == "true":
        for _rel in ("_headers", "README.md", ".htaccess", "firestore.rules",
                     "RESEARCH-unseenbangladesh.md", "COPYRIGHT.md",
                     "HOTEL-SOURCES.md"):
            _f = ROOT / _rel
            if _f.exists():
                _f.unlink()
        # scheduled পোস্টের source (.md) deploy-এ নয় — শুধু CI checkout-এ
        # মোছা হয়, repo-তে থাকে (audit 2026-12-26 scheduled leak fix)
        _content = ROOT / "content"
        if _content.exists():
            shutil.rmtree(_content)
        _tools = ROOT / "tools"
        if _tools.exists():
            shutil.rmtree(_tools)
    print(f"posts built: {len(posts)} (+{en_count} english) (travel {len(travel)}, hotel {len(hotel_posts)}, popular {len(popular)}, famous {famous_count}, explore {explore_count}; + hotels.html, popular.html, famous.html, explore.html, posts-index, search-index {search_docs} docs, sitemap)")

if __name__ == "__main__":
    main()
