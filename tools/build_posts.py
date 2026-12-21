#!/usr/bin/env python3
# অ্যাডমিন ড্যাশবোর্ড থেকে করা পোস্ট (content/posts/*.md) থেকে HTML পেজ বানায়।
# প্রতিটি পোস্ট তার ক্যাটাগরির পেজে নিজে নিজে বসে যায়।
import collections, html, json, pathlib, re, sys, unicodedata
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, SITE, ORG, header, footer, md_to_html, seo_tags, breadcrumb_ld, district_card_image, card_img_url, strip_md_links, refresh_district_post_sections, toc_sidebar, district_english, district_aliases_en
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
DISTRICT_SLUG = {'ঢাকা': 'dhaka', 'গাজীপুর': 'gazipur', 'নারায়ণগঞ্জ': 'narayanganj', 'টাঙ্গাইল': 'tangail', 'কিশোরগঞ্জ': 'kishoreganj', 'মানিকগঞ্জ': 'manikganj', 'মুন্সীগঞ্জ': 'munshiganj', 'নরসিংদী': 'narsingdi', 'ফরিদপুর': 'faridpur', 'গোপালগঞ্জ': 'gopalganj', 'মাদারীপুর': 'madaripur', 'রাজবাড়ী': 'rajbari', 'শরীয়তপুর': 'shariatpur', 'চট্টগ্রাম': 'chattogram', 'কক্সবাজার': 'coxs-bazar', 'বান্দরবান': 'bandarban', 'রাঙ্গামাটি': 'rangamati', 'খাগড়াছড়ি': 'khagrachhari', 'কুমিল্লা': 'cumilla', 'চাঁদপুর': 'chandpur', 'ব্রাহ্মণবাড়িয়া': 'brahmanbaria', 'ফেনী': 'feni', 'নোয়াখালী': 'noakhali', 'লক্ষ্মীপুর': 'lakshmipur', 'খুলনা': 'khulna', 'যশোর': 'jashore', 'কুষ্টিয়া': 'kushtia', 'সাতক্ষীরা': 'satkhira', 'বাগেরহাট': 'bagerhat', 'ঝিনাইদহ': 'jhenaidah', 'মাগুরা': 'magura', 'নড়াইল': 'narail', 'চুয়াডাঙ্গা': 'chuadanga', 'মেহেরপুর': 'meherpur', 'রাজশাহী': 'rajshahi', 'বগুড়া': 'bogura', 'পাবনা': 'pabna', 'সিরাজগঞ্জ': 'sirajganj', 'নওগাঁ': 'naogaon', 'নাটোর': 'natore', 'চাঁপাইনবাবগঞ্জ': 'chapainawabganj', 'জয়পুরহাট': 'joypurhat', 'বরিশাল': 'barishal', 'পটুয়াখালী': 'patuakhali', 'ভোলা': 'bhola', 'বরগুনা': 'barguna', 'পিরোজপুর': 'pirojpur', 'ঝালকাঠি': 'jhalokathi', 'সিলেট': 'sylhet', 'মৌলভীবাজার': 'moulvibazar', 'হবিগঞ্জ': 'habiganj', 'সুনামগঞ্জ': 'sunamganj', 'রংপুর': 'rangpur', 'দিনাজপুর': 'dinajpur', 'কুড়িগ্রাম': 'kurigram', 'গাইবান্ধা': 'gaibandha', 'লালমনিরহাট': 'lalmonirhat', 'নীলফামারী': 'nilphamari', 'পঞ্চগড়': 'panchagarh', 'ঠাকুরগাঁও': 'thakurgaon', 'ময়মনসিংহ': 'mymensingh', 'জামালপুর': 'jamalpur', 'নেত্রকোণা': 'netrokona', 'শেরপুর': 'sherpur'}
DISTRICT_DIVISION = {'ঢাকা': 'ঢাকা', 'গাজীপুর': 'ঢাকা', 'নারায়ণগঞ্জ': 'ঢাকা', 'টাঙ্গাইল': 'ঢাকা', 'কিশোরগঞ্জ': 'ঢাকা', 'মানিকগঞ্জ': 'ঢাকা', 'মুন্সীগঞ্জ': 'ঢাকা', 'নরসিংদী': 'ঢাকা', 'ফরিদপুর': 'ঢাকা', 'গোপালগঞ্জ': 'ঢাকা', 'মাদারীপুর': 'ঢাকা', 'রাজবাড়ী': 'ঢাকা', 'শরীয়তপুর': 'ঢাকা', 'চট্টগ্রাম': 'চট্টগ্রাম', 'কক্সবাজার': 'চট্টগ্রাম', 'বান্দরবান': 'চট্টগ্রাম', 'রাঙ্গামাটি': 'চট্টগ্রাম', 'খাগড়াছড়ি': 'চট্টগ্রাম', 'কুমিল্লা': 'চট্টগ্রাম', 'চাঁদপুর': 'চট্টগ্রাম', 'ব্রাহ্মণবাড়িয়া': 'চট্টগ্রাম', 'ফেনী': 'চট্টগ্রাম', 'নোয়াখালী': 'চট্টগ্রাম', 'লক্ষ্মীপুর': 'চট্টগ্রাম', 'খুলনা': 'খুলনা', 'যশোর': 'খুলনা', 'কুষ্টিয়া': 'খুলনা', 'সাতক্ষীরা': 'খুলনা', 'বাগেরহাট': 'খুলনা', 'ঝিনাইদহ': 'খুলনা', 'মাগুরা': 'খুলনা', 'নড়াইল': 'খুলনা', 'চুয়াডাঙ্গা': 'খুলনা', 'মেহেরপুর': 'খুলনা', 'রাজশাহী': 'রাজশাহী', 'বগুড়া': 'রাজশাহী', 'পাবনা': 'রাজশাহী', 'সিরাজগঞ্জ': 'রাজশাহী', 'নওগাঁ': 'রাজশাহী', 'নাটোর': 'রাজশাহী', 'চাঁপাইনবাবগঞ্জ': 'রাজশাহী', 'জয়পুরহাট': 'রাজশাহী', 'বরিশাল': 'বরিশাল', 'পটুয়াখালী': 'বরিশাল', 'ভোলা': 'বরিশাল', 'বরগুনা': 'বরিশাল', 'পিরোজপুর': 'বরিশাল', 'ঝালকাঠি': 'বরিশাল', 'সিলেট': 'সিলেট', 'মৌলভীবাজার': 'সিলেট', 'হবিগঞ্জ': 'সিলেট', 'সুনামগঞ্জ': 'সিলেট', 'রংপুর': 'রংপুর', 'দিনাজপুর': 'রংপুর', 'কুড়িগ্রাম': 'রংপুর', 'গাইবান্ধা': 'রংপুর', 'লালমনিরহাট': 'রংপুর', 'নীলফামারী': 'রংপুর', 'পঞ্চগড়': 'রংপুর', 'ঠাকুরগাঁও': 'রংপুর', 'ময়মনসিংহ': 'ময়মনসিংহ', 'জামালপুর': 'ময়মনসিংহ', 'নেত্রকোণা': 'ময়মনসিংহ', 'শেরপুর': 'ময়মনসিংহ'}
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
    "ময়মনসিংহ": ["Mymensingh"], "জামালপুর": ["Jamalpur"], "নেত্রকোণা": ["Netrokona"],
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
    return " ".join(found)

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
        stations = sorted({s for s in re.findall(r'<option value="([^"]+)"', page)})
        trains = " ".join(html.unescape(x) for x in re.findall(r'data-train="([^"]*)"', page))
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
        places = sorted({x for x in re.findall(r'<option value="([^"]+)"', page)})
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
         "ফটোকার্ড বানান ছবি কার্ড ডাউনলোড photocard photo card maker chobi card"),
        ("where-today", "আজ কোথায় যাব",
         "আজ কোথায় যাব কোথায় ঘুরতে যাব বাজেট সময় সাজেশন aj kothay jabo where to go today suggestion"),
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
        credit = d[10] if len(d) > 10 else ""
        d[6:] = [doc_aliases(norm_text(d[0] + " " + d[2] + " " + d[4]) + " " + d[5]), extra,
                 cover, date, minutes, credit]
    vocab = collections.Counter(w for d in docs for w in d[5].split())
    words = [w for w, _ in vocab.most_common()]
    ids = {w: i for i, w in enumerate(words)}
    def b36(n):
        s = ""
        while True:
            s = "0123456789abcdefghijklmnopqrstuvwxyz"[n % 36] + s
            n //= 36
            if not n:
                return s
    index = {"v": " ".join(words),
             # d[10] = কভার ক্রেডিট (শুধু ডেটায়; thumbnail-এ দেখানো হয় না)
             "d": [[d[0], d[1], d[2], d[3], d[4], d[6], d[7], d[8], d[9], d[10], d[11]] for d in docs],
             "b": [" ".join(b36(ids[w]) for w in d[5].split()) for d in docs]}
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
    tail_scripts += (f'<script src="{prefix}js/stations-data.js?v=20261221hardinge" defer></script>'
                     f'<script src="{prefix}js/upazilas-data.js?v=20261221hardinge" defer></script>'
                     f'<script src="{prefix}js/place-combobox.js?v=20261221hardinge" defer></script>'
                     f'<script src="{prefix}js/toc.js?v=20261221hardinge" defer></script>'
                     f'<script src="{prefix}js/views.js?v=20261221hardinge" defer></script>'
                     f'<script src="{prefix}js/extras.js?v=20261221stops" defer></script>'
                     f'<script src="{prefix}js/push.js?v=20261221hardinge" defer></script>\n')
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

def post_card_image(p):
    """কার্ডের ছবি + ভাঙা হলে জেলার ছবি (fallback)। ক্রেডিট কার্ডে দেখানো হয় না।"""
    img = card_img_url(p["cover"]) if p.get("cover") and not p["cover"].lower().split("?")[0].endswith(".svg") else ""
    if not img:
        for m in re.finditer(r'!\[[^\]]*\]\((https?://.+)\)\s*$', p["body"], re.M):
            if not m.group(1).lower().split("?")[0].endswith(".svg"):
                img = card_img_url(m.group(1)); break
    if not img and p.get("district") and DISTRICT_SLUG.get(p["district"]):
        img, _ = district_card_image(DISTRICT_SLUG[p["district"]])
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

def post_cards(items, prefix="", strip_pool=None):
    """পোস্ট কার্ডের গ্রিড; prefix: posts/ থেকে হলে "", রুট থেকে হলে "posts/"
    strip_pool দিলে প্রতি ৬টি কার্ডের পর 'পড়ে দেখুন' স্ট্রিপ বসে।"""
    if not items:
        return '<p class="empty-note">এই ক্যাটাগরিতে এখনো কোনো পোস্ট নেই।</p>'
    out = []
    for p in items:
        div = DISTRICT_DIVISION.get(p.get("district", ""), "")
        search = html.escape(f"{p['title']} {p.get('district','')} {div} {p['category']}")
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
<article class="guide-card post-card" data-division="{html.escape(div)}" data-district="{html.escape(p.get('district',''))}" data-search="{search}">{thumb}<div class="guide-body">
<div class="guide-meta">{chips}</div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape(p.get('description',''))}</p>
<a class="guide-link" href="{prefix}{p['slug']}">পড়ুন →</a>
</div></article>""")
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
            if "place-combobox.js" not in page:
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
    districts = {re.sub(r"\s*\(.*?\)\s*$", "", p["district"]).strip() for p in posts if p.get("district")}
    divisions = {DISTRICT_DIVISION[d] for d in districts if d in DISTRICT_DIVISION}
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
        <button type="button" data-search="বান্দরবান">ঢাকা → বান্দরবান</button>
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
    bd_paths = "".join(f'<path d="{d}"/>' for d in _paths)
    _dists = re.findall(r'lat:([0-9.]+),lng:([0-9.]+)', _map_js)
    _dist_rows = re.findall(r'\{name:"([^"]+)",slug:"([^"]+)",div:"[^"]+",lat:([0-9.]+),lng:([0-9.]+)\}', _map_js)
    bd_districts = json.dumps([
        {"name": n, "slug": sl,
         "x": round((float(lng)-87.95)*0.9157*105.76, 1),
         "y": round((26.72-float(lat))*105.76, 1),
         "aliases": PLACE_ALIASES.get(n, [])}
        for n, sl, lat, lng in _dist_rows[:64]], ensure_ascii=False)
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
<clipPath id="searchBdClip">__BD_PATHS__</clipPath>
</defs>
<g clip-path="url(#searchBdClip)">
<rect width="460" height="652" fill="#f0f7fe"/>
<rect width="460" height="652" fill="url(#searchDots)"/>
<rect width="460" height="652" fill="url(#searchDotsWarm)" opacity=".55"/>
</g>
<g class="search-map-outline">__BD_PATHS__</g>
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
<a href="search?q=বান্দরবান">ঢাকা → বান্দরবান</a><a href="search?q=ঝিনাইদহ">ঝিনাইদহ</a>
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
            f"{p['title']} {district} {division} {p.get('description','')} "
            + doc_aliases(norm_text(f"{p['title']} {district}"))))
        thumb = (f'<a class="guide-thumb famous-thumb" href="posts/{p["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + f'<span class="place">📍 {html.escape(district)}</span>'
                 + '<span class="famous-star" title="জনপ্রিয়">⭐</span></a>')
        cards.append(f"""
<article class="guide-card post-card famous-card" data-division="{html.escape(division)}" data-district="{html.escape(district)}" data-date="{html.escape(p.get('date',''))}" data-search="{search}">{thumb}<div class="guide-body">
<div class="guide-meta"><span class="chip">দর্শনীয় স্থান</span><span class="chip">📍 {html.escape(district)}</span><span class="chip">{html.escape(division)} বিভাগ</span></div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape(p.get('description',''))}</p>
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
    for p in posts:
        district = _clean_district(p.get("district", ""))
        division = DISTRICT_DIVISION.get(district, "")
        img, onerror = post_card_image(p)
        search = html.escape(norm_text(
            f"{p['title']} {district} {division} {p['category']} {p.get('description','')} "
            + doc_aliases(norm_text(f"{p['title']} {district} {p['category']}"))))
        star = '<span class="famous-star" title="জনপ্রিয়">⭐</span>' if p.get("popular", "").lower() == "true" else ""
        place = f'<span class="place">📍 {html.escape(district)}</span>' if district else ""
        thumb = (f'<a class="guide-thumb famous-thumb" href="posts/{p["slug"]}">'
                 + (f'<img src="{html.escape(img)}" alt="{html.escape(card_alt(p))}" width="480" height="270" loading="lazy" decoding="async" onerror="{onerror}">' if img else "")
                 + place + star + "</a>")
        meta = f'<span class="chip">{html.escape(p["category"])}</span>'
        if district: meta += f'<span class="chip">📍 {html.escape(district)}</span>'
        if division: meta += f'<span class="chip">{html.escape(division)} বিভাগ</span>'
        cards.append(f"""
<article class="guide-card post-card explore-card" data-division="{html.escape(division)}" data-category="{html.escape(p['category'])}" data-date="{html.escape(p.get('date',''))}" data-search="{search}">{thumb}<div class="guide-body">
<div class="guide-meta">{meta}</div>
<h3>{html.escape(p['title'])}</h3><p>{html.escape(p.get('description',''))}</p>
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
<div class="card-grid" id="exploreGrid">{''.join(cards)}</div>
<p class="empty-note" id="exploreEmpty" hidden>এই নামে কিছু পাওয়া যায়নি। অন্য নাম, জেলা বা বিভাগ দিয়ে খুঁজুন।</p>
<div class="explore-more-wrap"><button type="button" class="btn btn-primary" id="exploreMore" hidden>আরও দেখুন ↓</button></div>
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
                                          for i, p in enumerate(posts)]}},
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
        "districtGuides": sum(1 for x in admin_posts if x["category"] == "জেলা গাইড"),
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
    (ROOT / "js" / "admin-posts.js").write_text(
        "// অ্যাডমিন প্যানেলের পোস্ট তালিকা — tools/build_posts.py দিয়ে তৈরি\n"
        "window.ADMIN_POSTS = " + json.dumps(admin_posts, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    # নোটিফিকেশন বেলের fallback: সর্বশেষ ১০ পোস্ট
    (ROOT / "js" / "latest-updates.js").write_text(
        "// সর্বশেষ পোস্ট — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "window.LATEST_UPDATES = " + json.dumps(admin_posts[:10], ensure_ascii=False) + ";\n",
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
<a href="photocard">🖼️ ফটোকার্ড বানান</a><a href="map#places">🗺️ ট্রিপ প্ল্যান</a>
<a href="submit">📩 তথ্য পাঠান</a>
</nav>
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
<summary>🔑 প্রথমবার: GitHub টোকেন বসান (প্রতি ব্রাউজার সেশনে একবার লাগবে (ট্যাব বন্ধ করলে টোকেন মুছে যাবে))</summary>
<ol class="pe-steps">
<li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">এই লিংকে ক্লিক করে GitHub-এ টোকেন বানানোর পেজ খুলুন</a> (আপনার GitHub অ্যাকাউন্টে লগইন থাকতে হবে)।</li>
<li>Token name-এ লিখুন: <b>vromon-ar-golpo post</b> · Expiration: যতদিন চান (যেমন 1 year)।</li>
<li>Repository access-এ <b>Only select repositories</b> বেছে শুধু <b>Habib2k30/vromon-ar-golpo</b> সিলেক্ট করুন।</li>
<li>Permissions → Repository permissions → <b>Contents</b>-এ <b>Read and write</b> দিন। আর কিছু লাগবে না।</li>
<li>Generate token চেপে টোকেনটা কপি করে নিচে বসিয়ে সেভ করুন।</li>
</ol>
<p class="admin-note">🔒 টোকেন শুধু এই ব্রাউজারেই সেভ থাকে, GitHub ছাড়া আর কোথাও পাঠানো হয় না। কারো সঙ্গে শেয়ার করবেন না। টোকেন দিয়ে শুধু এই ওয়েবসাইটের repo-তেই পোস্ট বসানো/মুছা যাবে।</p>
<label class="pe-field">GitHub টোকেন<input id="peToken" type="password" autocomplete="off" placeholder="github_pat_…"></label>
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
<label><input type="checkbox" class="pe-check" id="peCheckSocial"> <span><b>FB + YouTube লিংক আছে</b> — শেষে “আমাদের সাথে যুক্ত থাকুন”-এ ফেসবুক গ্রুপ ও ইউটিউব চ্যানেলের লিংক আছে (টেমপ্লেট থেকেও আসে), ডুপ্লিকেট হয়নি।</span></label>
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
  var names=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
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
    if(title)title.textContent='🗓️ '+loc[shown]+' কোথায় ঘুরবেন?';
    if(sub)sub.textContent=shown===cur?'এই মাসের আবহাওয়া ও মৌসুম অনুযায়ী বাছাই করা জায়গা':'আগে থেকে পরিকল্পনা করুন — '+names[shown]+' মাসের সাজেশন';
    var picks=window.MONTHLY_PICKS[shown+1]||[];
    grid.innerHTML=picks.map(function(p){
      var img=p.img?'<img src="'+esc(p.img)+'" alt="'+esc(p.alt||p.name)+'" width="480" height="270" loading="lazy" decoding="async" onerror="this.remove()">':'';
      return '<a class="guide-card monthly-card" href="'+esc(p.url)+'">'
        +'<span class="monthly-thumb">'+img+'<span class="monthly-month">'+esc(names[shown])+'</span></span>'
        +'<span class="guide-body"><span class="guide-meta"><span class="chip">📍 '+esc(p.district)+'</span></span>'
        +'<h3>'+esc(p.name)+'</h3><p>'+esc(p.why)+'</p>'
        +'<span class="guide-link">বিস্তারিত পড়ুন →</span></span></a>';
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
            items.append({"name": name, "why": why, "url": f"posts/{slug}",
                          "district": _clean_district(p.get("district", "")), "img": img,
                          "alt": card_alt(p), "credit": post_cover_credit(p)})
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
    text = re.sub(r'<script src="js/monthly\.js[^"]*" defer></script>', "", text)
    text = text.replace('<script src="js/main.js', script + '\n<script src="js/main.js', 1)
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
                s = s.replace("</urlset>", f"  <url><loc>{u}</loc></url>\n</urlset>", 1)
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
    text = re.sub(r"<!-- ===== TOOLBOX ===== -->.*?<!-- /TOOLBOX -->\n\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== QUIZ HOME ===== -->.*?<!-- /QUIZ HOME -->\n\s*", "", text, flags=re.S)
    text = re.sub(r'<script src="js/quiz-home\.js[^>]*></script>\n?', "", text)
    toolbox = """<!-- ===== TOOLBOX ===== -->
  <section class="section section-alt" id="toolbox">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">ভ্রমণ টুলবক্স</p>
          <h2>পথের সব সরঞ্জাম, এক জায়গায়</h2>
          <p class="section-sub">ট্রেন-বাসের সময়, হোটেলের নম্বর, বাজেটের হিসাব আর বিখ্যাত খাবার — বেরোনোর আগে যা যা লাগে।</p>
        </div>
        <span class="toolbox-head-links"><a class="text-link" href="where-today">🧭 আজ কোথায় যাব? →</a> <a class="text-link" href="quiz">🧠 ভ্রমণ কুইজ →</a> <a class="text-link" href="photocard">🖼️ ফটোকার্ড বানান →</a> <a class="text-link" href="explore">সব একসাথে দেখুন →</a></span>
      </div>
      <div class="toolbox-grid">
        <a class="toolbox-card" href="train"><span class="toolbox-ico" aria-hidden="true">🚆</span><h3>ট্রেনের তথ্য</h3><p>স্টেশন, সময়সূচী ও ভাড়া</p></a>
        <a class="toolbox-card" href="bus"><span class="toolbox-ico" aria-hidden="true">🚌</span><h3>বাস খুঁজুন</h3><p>রুট, ভাড়া ও কাউন্টার নম্বর</p></a>
        <a class="toolbox-card" href="hotels"><span class="toolbox-ico" aria-hidden="true">🏨</span><h3>হোটেল ও রিসোর্ট</h3><p>৬৪ জেলার ফোন নম্বর ও ভাড়া</p></a>
        <a class="toolbox-card" href="calculator"><span class="toolbox-ico" aria-hidden="true">🧮</span><h3>বাজেট ক্যালকুলেটর</h3><p>ভ্রমণের খরচের হিসাব</p></a>
        <a class="toolbox-card" href="food"><span class="toolbox-ico" aria-hidden="true">🍽️</span><h3>বিখ্যাত খাবার</h3><p>কোন এলাকার কোন খাবার</p></a>
        <a class="toolbox-card" href="famous"><span class="toolbox-ico" aria-hidden="true">⭐</span><h3>বিখ্যাত স্থান</h3><p>সেরা দর্শনীয় জায়গাগুলো</p></a>
        <a class="toolbox-card" href="world"><span class="toolbox-ico" aria-hidden="true">🌍</span><h3>বিশ্বভ্রমণ</h3><p>বিশ্ব দেখুন — দেশভিত্তিক গাইড</p></a>
        <a class="toolbox-card" href="submit"><span class="toolbox-ico" aria-hidden="true">📩</span><h3>আমাদেরকে পাঠান</h3><p>আপনার এলাকার তথ্য ও ছবি</p></a>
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
    text = re.sub(r"<!-- ===== MAP PREVIEWS ===== -->.*?<!-- /MAP PREVIEWS -->\n\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- ===== HOLIDAYS HOME ===== -->.*?<!-- /HOLIDAYS HOME -->\n\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- TRIP PLAN MODAL -->.*?<!-- /TRIP PLAN MODAL -->\n\s*", "", text, flags=re.S)
    text = re.sub(r"<!-- FOOD MAP LOADER -->.*?<!-- /FOOD MAP LOADER -->\n", "", text, flags=re.S)
    text = re.sub(r"<script>\n\(function\(\)\{var done=false;function load\(\)\{if\(done\)return;done=true;\[\"js/posts-index\.js.*?\}\)\(\);\n</script>\n", "", text, flags=re.S)
    text = re.sub(r'<script src="js/holidays\.js[^>]*></script>\n?', "", text)
    blocks = {sid: extract(sid) for sid in
              ("popular", "divisions", "monthly", "latest", "map", "food-map")}
    blocks["map"] = blocks["food-map"] = ""  # বড় ম্যাপ হোমপেজে নয়
    pins_file = ROOT / "js" / "place-pins-data.js"
    pin_count = pins_file.read_text(encoding="utf-8").count('"slug":') if pins_file.exists() else 0
    bn_digits = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
    real_map_defs = _real_bd_map_defs()

    _qz_data = ROOT / "js" / "quiz-data.js"
    _qz_m = re.search(r'"total":(\d+)', _qz_data.read_text(encoding="utf-8")) if _qz_data.exists() else None
    _qz_total_bn = (_qz_m.group(1) if _qz_m else "500").translate(bn_digits)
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
               toolbox + quiz_home + blocks["latest"] + previews)
    if "</main>" in text:
        text = text.replace("</main>", ordered + "</main>", 1)
        # ফাঁকা লাইনের ভিড় কমানো
        text = re.sub(r"\n{4,}", "\n\n", text)
        text = text.replace("</body>", '<script src="js/quiz-home.js?v=20261221quizplay" defer></script>\n</body>', 1)
        if "js/holidays.js" in text:
            text = re.sub(r'js/holidays\.js\?v=[^"\']+', 'js/holidays.js?v=20261221hardinge', text, count=1)
        else:
            text = text.replace("</body>", '<script src="js/holidays.js?v=20261221hardinge" defer></script>\n</body>', 1)
        idx.write_text(text, encoding="utf-8")
        print("homepage layout: hero>popular>divisions>monthly>toolbox>quiz>stories>map-previews>holidays")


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
<p><b>Join us:</b> <a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">Facebook group — ভ্রমণ আর গল্প</a> · <a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">YouTube — Habib - The Bangladeshi Traveler</a></p>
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
<ul><li><a href="https://www.facebook.com/groups/985112460059912" target="_blank" rel="noopener">Facebook group — ভ্রমণ আর গল্প</a></li>
<li><a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" target="_blank" rel="noopener">YouTube — Habib - The Bangladeshi Traveler</a></li>
<li><a href="https://www.tiktok.com/@bangladeshitravelerhabib" target="_blank" rel="noopener">TikTok — @bangladeshitravelerhabib</a></li></ul></div>
</div>
<p class="fine">© Vromon Ar Golpo. Powered by <a href="https://imaginexcreation.com" target="_blank" rel="noopener">Imaginex Creations</a>.</p>
</div></footer>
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
    for district, division in DISTRICT_DIVISION.items():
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
</style>"""
    pc_main = pc_css + """
<section class="district-hero" style="background:linear-gradient(145deg,#1a1a1a,#0d47a1)">
<div class="container">
<p class="breadcrumb"><a href="./">হোম</a> › ফটোকার্ড বানান</p>
<h1>🖼️ ফটোকার্ড বানান</h1>
<p class="district-hero-sub">নিজের ছবি বসান, হেডলাইন লিখুন — ভ্রমণ আর গল্পের স্টাইলে কার্ড তৈরি, তারপর ডাউনলোড করে শেয়ার করুন।</p>
</div></section>
<section class="section"><div class="container">
<div class="pc-wrap">
<div class="pc-form">
<label>আপনার ছবি বেছে নিন
<input type="file" id="pcFile" accept="image/*"></label>
<label>হেডলাইন (সর্বোচ্চ ২ লাইন)
<textarea id="pcHead" rows="2">উত্তরা গণভবন — নাটোরের
রাজকীয় প্রাসাদ</textarea></label>
<label>নিচের লেখা
<input type="text" id="pcSub" value="নাটোর ভ্রমণ গাইড · ভ্রমণ আর গল্প"></label>
<label>তারিখ
<input type="text" id="pcDate" value="২১ ডিসেম্বর ২০২৬"></label>
<label>নাম
<input type="text" id="pcAuthor" value="মোঃ আহসান হাবিব ইমন"></label>
<button type="button" class="pc-btn" id="pcDownload">⬇️ ফটোকার্ড ডাউনলোড করুন</button>
<p class="note" style="margin-top:14px">ছবি আপনার ফোন/কম্পিউটারেই থাকে — সার্ভারে আপলোড হয় না। কার্ডের মাপ ১০৮০×১৩৫০, ফেসবুক পোস্টের জন্য ঠিকঠাক।</p>
</div>
<div class="pc-stage"><canvas id="pcCanvas" width="1080" height="1350" aria-label="ফটোকার্ড প্রিভিউ"></canvas></div>
</div>
</div></section>
<script>
(function(){
var cv=document.getElementById('pcCanvas'),ctx=cv.getContext('2d');
var img=new Image(),logo=new Image(),ready=0;
img.src='images/home-cover.jpg';logo.src='images/logo-transparent.png';
img.onload=logo.onload=function(){if(++ready>=1)draw();};
function draw(){
  var W=1080,H=1350;
  ctx.fillStyle='#0d47a1';ctx.fillRect(0,0,W,H);
  if(img.complete&&img.naturalWidth){
    var s=Math.max(W/img.naturalWidth,H/img.naturalHeight);
    var w=img.naturalWidth*s,h=img.naturalHeight*s;
    ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
  }
  var g=ctx.createLinearGradient(0,H*0.52,0,H);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.55,'rgba(0,0,0,0.72)');g.addColorStop(1,'rgba(0,0,0,0.96)');
  ctx.fillStyle=g;ctx.fillRect(0,H*0.52,W,H*0.48);
  // তারিখ — উপরে বামে
  ctx.font='600 34px "Noto Sans Bengali","Hind Siliguri",sans-serif';
  var d=document.getElementById('pcDate').value||'';
  var dw=ctx.measureText(d).width+44;
  ctx.fillStyle='rgba(0,0,0,0.55)';
  ctx.beginPath();ctx.roundRect(36,36,dw,58,29);ctx.fill();
  ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(d,58,66);
  // লোগো — উপরে ডানে
  if(logo.complete&&logo.naturalWidth){
    var lw=330,lh=lw*logo.naturalHeight/logo.naturalWidth;
    ctx.save();ctx.shadowColor='rgba(255,255,255,0.9)';ctx.shadowBlur=18;
    ctx.drawImage(logo,W-lw-30,26,lw,lh);ctx.restore();
  }
  // হেডলাইন — নিচে, সেরিফ, উজ্জ্বল নীল
  var lines=(document.getElementById('pcHead').value||'').split(String.fromCharCode(10)).slice(0,2);
  ctx.fillStyle='#4db2ff';ctx.textBaseline='alphabetic';
  ctx.font='800 76px "Noto Serif Bengali",serif';
  var y=H-300;
  lines.forEach(function(L){ctx.fillText(L.trim(),54,y);y+=96;});
  // কালো ব্যান্ড — সাবটেক্সট + নাম
  ctx.fillStyle='#000';ctx.fillRect(0,H-150,W,150);
  ctx.fillStyle='#4db2ff';ctx.font='600 38px "Noto Sans Bengali","Hind Siliguri",sans-serif';
  ctx.fillText(document.getElementById('pcSub').value||'',54,H-88);
  ctx.font='700 36px "Noto Sans Bengali","Hind Siliguri",sans-serif';
  ctx.fillText('✍️ '+(document.getElementById('pcAuthor').value||''),54,H-38);
}
['pcHead','pcSub','pcDate','pcAuthor'].forEach(function(id){
  document.getElementById(id).addEventListener('input',draw);});
document.getElementById('pcFile').addEventListener('change',function(e){
  var f=e.target.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){img=new Image();img.onload=draw;img.src=r.result;};
  r.readAsDataURL(f);
});
document.getElementById('pcDownload').addEventListener('click',function(){
  var a=document.createElement('a');
  a.download='vromon-ar-golpo-photocard.png';
  a.href=cv.toDataURL('image/png');a.click();
});
(function(){var M=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
var BN='০১২৩৪৫৬৭৮৯',d=new Date();
function bn(n){return String(n).replace(/[0-9]/g,function(x){return BN[x];});}
document.getElementById('pcDate').value=bn(d.getDate())+' '+M[d.getMonth()]+' '+bn(d.getFullYear());})();
draw();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(draw);
})();
</script>
<p class="note" style="text-align:center;margin-top:4px"><a href="quiz">🧠 ভ্রমণ কুইজ খেলুন — স্কোর সেভ থাকবে →</a></p>
"""
    pc_page = shell("ফটোকার্ড বানান — নিজের ছবিতে ভ্রমণের কার্ড",
                    "নিজের ছবি আর হেডলাইন বসিয়ে ভ্রমণ আর গল্পের স্টাইলে ফটোকার্ড বানান ও ডাউনলোড করুন।",
                    pc_main, prefix="", current="photocard",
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
<p>স্কোর যাতে আপনার অ্যাকাউন্টে সেভ থাকে, গ্লোবাল স্কোরে যোগ হয় আর লিডারবোর্ডে নাম ওঠে — তাই লগইন ছাড়া কুইজ খেলা যাবে না। একবার লগইন করলেই যতবার খুশি খেলতে পারবেন।</p>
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

def _trim_desc(d, limit=160):
    d = re.sub(r"\s+", " ", d or "").strip()
    if len(d) <= limit:
        return d
    cut = d[:limit].rsplit(" ", 1)[0].rstrip(" ,;—–-")
    return cut + "…"

def seo_finalize(posts):
    """canonical/hreflang/noindex/title/desc/JSON-LD SearchAction ঠিক করা।"""
    latest = max(((p.get("updated") or p.get("published") or p.get("date") or "")[:10]
                  for p in posts), default="")
    changed = 0
    for f in sorted(ROOT.rglob("*.html")):
        rel = f.relative_to(ROOT).as_posix()
        if rel.startswith(("admin/", "content/", "tools/")) or "preview" in rel:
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
        # Google search result-এ লিংকের উপরে ডোমেইনের বদলে সাইটের নাম
        # "ভ্রমণ আর গল্প" — সব পেজে একই og:site_name/application-name
        # সব পুরোনো cache এক নতুন সংস্করণে (2026-12-21 SEO অডিট)
        txt = re.sub(r"v=2026[0-9a-z]+", "v=20261221quizplay", txt)
        # hreflang: প্রতিটি পেজের বাংলা/English জোড়া (en mirror আছে সব পেজের)
        if path not in _NOINDEX_PATHS and path not in ("/404", "/en/404", "/en/profile", "/en/search"):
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
        # profile/search: Google-এ index নয় (ব্যক্তিগত/সার্চ রেজাল্ট পেজ)
        if path in _NOINDEX_PATHS:
            txt = re.sub(r'<meta name="robots" content="[^"]*">',
                         '<meta name="robots" content="noindex,follow">', txt, count=1)
        # Google search result-এ বড় ছবি (thumbnail) আসার অনুমতি
        elif 'name="robots"' in txt and "max-image-preview" not in txt:
            txt = re.sub(r'<meta name="robots" content="index,follow">',
                         '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">',
                         txt, count=1)
        # title: খুব লম্বা হলে ব্র্যান্ড suffix বাদ (Google-এ কেটে যাওয়া কমবে)
        m = re.search(r"<title>(.*?)</title>", txt, re.S)
        if m and len(m.group(1)) > 68 and m.group(1).endswith(" | ভ্রমণ আর গল্প"):
            txt = txt.replace(m.group(0),
                              "<title>" + m.group(1)[:-len(" | ভ্রমণ আর গল্প")] + "</title>", 1)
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
            _home_desc = "বাংলাদেশের ৬৪ জেলার ভ্রমণ গাইড, হোটেল ও রিসোর্ট, ট্রেন-বাসের তথ্য, জরুরি নম্বর আর ভ্রমণ টিপস — সব এক জায়গায়, ভ্রমণ আর গল্পে।"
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
                + _sm.group(0), 1)
        _mm = re.search(r'<a role="menuitem" href="([^"]*)submit">📩 আমাদেরকে পাঠান</a>', txt)
        if _mm and not path.startswith('/en') and '>🧠 ভ্রমণ কুইজ</a>' not in txt:
            _p = _mm.group(1)
            txt = txt.replace(_mm.group(0),
                f'<a role="menuitem" href="{_p}where-today">🧭 আজ কোথায় যাব?</a>'
                f'<a role="menuitem" href="{_p}quiz">🧠 ভ্রমণ কুইজ</a>'
                f'<a role="menuitem" href="{_p}photocard">🖼️ ফটোকার্ড বানান</a>'
                + _mm.group(0), 1)
        _fm = re.search(r'<a href="([^"]*)calculator">বাজেট ক্যালকুলেটর</a>', txt)
        if _fm and not path.startswith('/en') and f'href="{_fm.group(1)}quiz">ভ্রমণ কুইজ</a>' not in txt:
            _p = _fm.group(1)
            txt = txt.replace(_fm.group(0), _fm.group(0)
                + f'<a href="{_p}where-today">আজ কোথায় যাব?</a>'
                + f'<a href="{_p}quiz">ভ্রমণ কুইজ</a>'
                + f'<a href="{_p}photocard">ফটোকার্ড বানান</a>', 1)
        if txt != orig:
            f.write_text(txt, encoding="utf-8")
            changed += 1
    # robots.txt — sitemap লাইনসহ পরিষ্কার
    (ROOT / "robots.txt").write_text(
        "# ভ্রমণ আর গল্প — vromonargolpo.com\n"
        "User-agent: *\nAllow: /\nDisallow: /admin/\n\n"
        f"Sitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    # IndexNow key ফাইল (Bing/Yandex দ্রুত জানতে পারে; Google IndexNow নেয় না)
    (ROOT / f"{INDEXNOW_KEY}.txt").write_text(INDEXNOW_KEY + "\n", encoding="utf-8")
    print(f"seo finalize: {changed} pages patched, latest post {latest}")
    return latest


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
    en_posts = load_english_posts(posts)

    for p in posts:
        article, toc, cover = md_to_html(p["body"].splitlines())
        cover_html = ""
        if p.get("cover"):
            credit = re.sub(r"\[([^\]]+)\]\((https?://[^\s]+)\)(?=[\s.,;]|$)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', html.escape(p.get("cover_credit", "")))
            cover_html = (f'<figure class="guide-cover"><img src="{html.escape(card_img_url(p["cover"], 1200))}" srcset="{html.escape(card_img_url(p["cover"], 640))} 640w, {html.escape(card_img_url(p["cover"], 1200))} 1200w" sizes="(max-width:640px) 100vw, 900px" width="1200" height="675" alt="{html.escape(card_alt(p))}" fetchpriority="high" decoding="async" '
                          f'onerror="this.onerror=null;this.classList.add(\'img-broken\')">'
                          + (f"<figcaption><span>{credit}</span></figcaption>" if credit else "") + "</figure>")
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
<p class="breadcrumb" style="margin-top:12px">✍️ মোঃ আহসান হাবিব ইমন{(' · ' + html.escape(p['date'])) if p.get('date') else ''}{(' · 📍 ' + html.escape(p['district'])) if p.get('district') else ''}</p>
{('<p class="breadcrumb" style="margin-top:8px"><a href="../en/posts/' + p['slug'] + '" hreflang="en" lang="en" style="color:#fff;font-weight:700;text-decoration:underline">🌐 Read this post in English</a></p>') if p['slug'] in en_posts else ''}
</div></section>
<div class="container guide-layout"{layout_style}>
{toc_html}
<article class="guide-article"{article_style}>
{cover_html}
{article}
{hotel_info_box(p)}
{disclaimer_box(p)}
{related_posts(p, posts)}
<div class="guide-cta"><h2>আমাদের সাথে যুক্ত থাকুন</h2>
<p>নতুন গাইড আর ভ্রমণের গল্প সবার আগে পেতে যুক্ত হোন।</p>
<div class="community-btns">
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
                    **({"alternateName": _eng_names} if _eng_names else {}),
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
                  keywords=post_keywords(p), extra_head=_hreflang),
            encoding="utf-8")

    en_count = build_english_posts(posts, en_posts)
    travel = [p for p in posts if p["category"] != HOTEL_CATEGORY]
    hotel_posts = [p for p in posts if p["category"] == HOTEL_CATEGORY]
    popular = [p for p in posts if p.get("popular", "").lower() == "true"]

    # ভ্রমণ পোস্ট পেজ — হোটেল পোস্ট বাদে বাকি সব; হোটেলের আলাদা সেকশন লিংক
    main_html = hero('<a href="../">হোম</a> › ভ্রমণ পোস্ট', "ভ্রমণ পোস্ট",
                     "জেলা গাইড, ভ্রমণের গল্প আর টিপস — ক্যাটাগরি অনুযায়ী সাজানো।") + f"""
<section class="section"><div class="container">{search_box()}{post_cards(travel, strip_pool=[p for p in popular if p["category"] != HOTEL_CATEGORY] or travel)}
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
<section class="section"><div class="container">{search_box()}{post_cards(items, strip_pool=popular or posts)}</div></section>"""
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
<p class="filter-note">ভাড়া আনুমানিক, যাচাই করে নিন। যেসব হোটেলের ভাড়া জানা নেই, বাজেট ফিল্টার পছন্দ করলে সেগুলো দেখানো হবে না — ভাড়া জানতে কল করুন। ★ চিহ্ন তালিকায় উল্লেখিত তারকা-মান বোঝায় — বুকিংয়ের আগে হোটেল থেকে যাচাই করে নিন। ⚠️ সাজেক পর্যটকদের জন্য বন্ধ (পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — সাজেকের হোটেলে বুকিং বা অগ্রিম টাকা দেবেন না।</p></div>
<p class="hotel-count" id="hotelCount" aria-live="polite"></p>
<div id="hotelResults"></div>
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
        shell("হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা — ৬৪ জেলা",
              "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর (phone number) ও আনুমানিক ভাড়া — কক্সবাজার, সেন্ট মার্টিন, সিলেট, শ্রীমঙ্গল, বান্দরবানসহ সব এলাকা। হোটেলের নাম লিখে খুঁজুন।",
              main_html, prefix="", current="hotels",
              canonical=SITE + "/hotels",
              keywords=["Bangladesh hotels", "hotel phone number Bangladesh", "Cox's Bazar hotels", "Sylhet hotels", "হোটেল ফোন নম্বর", "হোটেল ও রিসোর্ট"],
              extra_css='<link rel="stylesheet" href="css/hotels.min.css?v=20261221hardinge">', og_type="website",
              image=(post_card_image(hotel_posts[0])[0] if hotel_posts else None),
              jsonld=[{"@context": "https://schema.org", "@type": "CollectionPage",
                       "name": "হোটেল ও রিসোর্টের ফোন নম্বর ও ঠিকানা — ৬৪ জেলা",
                       "description": "বাংলাদেশের ৬৪ জেলার হোটেল ও রিসোর্টের নাম, ঠিকানা, ফোন নম্বর ও আনুমানিক ভাড়া।",
                       "url": SITE + "/hotels", "inLanguage": "bn", "publisher": ORG,
                       "mainEntity": {"@type": "ItemList",
                                      "name": "জেলা অনুযায়ী হোটেল ও রিসোর্টের তালিকা",
                                      "numberOfItems": len(hotel_posts),
                                      "itemListElement": [
                                          {"@type": "ListItem", "position": i + 1,
                                           "name": hp["title"],
                                           "url": f"{SITE}/posts/{hp['slug']}"}
                                          for i, hp in enumerate(hotel_posts)]}},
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

    famous_count = famous_page(posts)
    explore_count = explore_page(posts)
    submit_page()
    profile_page()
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
    (ROOT / "404.html").write_text(
        shell("পেজটি পাওয়া যায়নি (404)", "এই ঠিকানায় কোনো পেজ নেই — ভ্রমণ আর গল্পের হোমপেজ, জেলা গাইড ও জনপ্রিয় পোস্ট দেখুন।",
              _nf, prefix=SITE + "/", current="", canonical=SITE + "/404",
              og_type="website", robots="noindex,follow"), encoding="utf-8")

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
        urls += [f"{base}/en/{f.stem}" for f in sorted((ROOT / "en").glob("*.html")) if f.name != "index.html"]
    urls.append(f"{base}/posts/")
    urls += [f"{base}/posts/{f.stem}" for f in sorted(OUT.glob("*.html")) if f.name != "index.html"]
    if en_posts:
        urls.append(f"{base}/en/posts/")
        urls += [f"{base}/en/posts/{slug}" for slug in sorted(en_posts)]
    # lastmod: শুধু জানা আসল তারিখ (পোস্টের updated/published/date); অজানা পেজে বাদ
    post_dates = {f"{base}/posts/{p['slug']}": (p.get("updated") or p.get("published") or p.get("date") or "")[:10] for p in posts}
    for _slug, _meta in en_posts.items():
        post_dates[f"{base}/en/posts/{_slug}"] = (_meta.get("date") or "")[:10]
    page_dates = {f"{base}/train": "2026-12-16", f"{base}/bus": "2026-12-16",
                  base + "/": max((d for d in post_dates.values() if d), default=""),
                  f"{base}/posts/": max((d for d in post_dates.values() if d), default="")}
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        d = post_dates.get(u) or page_dates.get(u) or ""
        sm.append(f"  <url><loc>{u}</loc>" + (f"<lastmod>{d}</lastmod>" if re.match(r"^\d{4}-\d{2}-\d{2}$", d) else "") + "</url>")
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
    print(f"posts built: {len(posts)} (+{en_count} english) (travel {len(travel)}, hotel {len(hotel_posts)}, popular {len(popular)}, famous {famous_count}, explore {explore_count}; + hotels.html, popular.html, famous.html, explore.html, posts-index, search-index {search_docs} docs, sitemap)")

if __name__ == "__main__":
    main()
