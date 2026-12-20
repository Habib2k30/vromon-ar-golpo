#!/usr/bin/env python3
# বিখ্যাত খাবার পেজ (food.html) — ৬৪ জেলার পরিচিত খাবার, কোথায় পাওয়া যায়।
# তথ্য: জিআই তালিকা (ডিপিডিটি/সংবাদ) ও একাধিক সূত্রে মিলিয়ে নেওয়া; লেখা নিজস্ব।
# দাম বানানো হয়নি — সব কার্ডে "দাম জায়গাভেদে বদলায়" নোট।
import html, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_districts import ROOT, SITE, ORG, header, footer, seo_tags, breadcrumb_ld

# (জেলা, slug, বিভাগ, খাবার, ইমোজি, কেন বিখ্যাত, কোথায় পাবেন, মৌসুম, জিআই?)
FOODS = [
 # ঢাকা বিভাগ
 ("ঢাকা","dhaka","ঢাকা","কাচ্চি বিরিয়ানি ও বাকরখানি","🍛","পুরান ঢাকার শত বছরের স্বাদ — দমে রান্না কাচ্চি আর তন্দুরে সেঁকা মচমচে বাকরখানি রাজধানীর পরিচয়।","পুরান ঢাকার নাজিরাবাজার, চকবাজার ও লালবাগ এলাকার পুরোনো দোকান ও রেস্তোরাঁয়।","সারা বছর",False),
 ("গাজীপুর","gazipur","ঢাকা","কাঁঠাল","🍈","শ্রীপুর-কাপাসিয়ার লাল মাটির কাঁঠাল আকারে বড় ও মিষ্টি; জিআই স্বীকৃত।","শ্রীপুর ও কাপাসিয়ার হাট-বাজার, মৌসুমে জয়দেবপুরের ফলের বাজারে।","গ্রীষ্ম (মে–আগস্ট)",True),
 ("নারায়ণগঞ্জ","narayanganj","ঢাকা","বোস কেবিনের চা-নাশতা","☕","শহরের শতবর্ষী ক্যাফে সংস্কৃতির পরিচিত স্বাদ — চা আর টোস্ট-নাশতা।","নারায়ণগঞ্জ শহরের পুরোনো ক্যাফে এলাকায়।","সারা বছর",False),
 ("টাঙ্গাইল","tangail","ঢাকা","পোড়াবাড়ির চমচম","🍮","লালচে-বাদামি, ওপরে মাওয়ার ছোঁয়া — দেশের সবচেয়ে পরিচিত মিষ্টির একটি, জিআই স্বীকৃত। সঙ্গে মধুপুরের আনারসও বিখ্যাত।","টাঙ্গাইল শহর ও পোড়াবাড়ি এলাকার মিষ্টির দোকানে; ঢাকা-টাঙ্গাইল মহাসড়কের পাশেও মেলে।","সারা বছর",True),
 ("কিশোরগঞ্জ","kishoreganj","ঢাকা","অষ্টগ্রামের পনির","🧀","হাওর অঞ্চলের দুধে তৈরি ঐতিহ্যবাহী পনির, জিআই তালিকায় আছে।","অষ্টগ্রাম উপজেলা ও কিশোরগঞ্জ শহরের বাজারে।","সারা বছর",True),
 ("মানিকগঞ্জ","manikganj","ঢাকা","হাজারি গুড়","🍯","খেজুর রসের বিশেষ কায়দায় বানানো দানাদার গুড়, জিআই স্বীকৃত।","মানিকগঞ্জের গ্রামাঞ্চলের হাট ও শহরের বাজারে, শীতে বেশি মেলে।","শীতকাল",True),
 ("মুন্সীগঞ্জ","munshiganj","ঢাকা","বিক্রমপুরের পাতক্ষীর","🥛","ঘন করে জ্বাল দেওয়া দুধ মাটির পাত্রে জমিয়ে কলাপাতায় মোড়া মিষ্টি, জিআই স্বীকৃত। ভাগ্যকুলের মিষ্টিও পরিচিত।","শ্রীনগর-সিরাজদিখান এলাকা ও মুন্সীগঞ্জ শহরের মিষ্টির দোকানে।","সারা বছর",True),
 ("নরসিংদী","narsingdi","ঢাকা","লটকন ও অমৃতসাগর কলা","🍌","টক-মিষ্টি লটকন আর সুগন্ধি অমৃতসাগর কলা — দুটোই জিআই স্বীকৃত।","নরসিংদী শহর ও শিবপুর-মনোহরদী এলাকার বাজারে।","লটকন গ্রীষ্মে, কলা সারা বছর",True),
 ("ফরিদপুর","faridpur","ঢাকা","খেজুরের গুড়","🍯","পদ্মাপাড়ের খেজুর রসের গুড় শীতে সারা দেশে যায়; বাগাটের দইও পরিচিত।","ফরিদপুর শহর ও গ্রামের হাটে, শীতের মৌসুমে।","শীতকাল",False),
 ("গোপালগঞ্জ","gopalganj","ঢাকা","রসগোল্লা","🍬","হালকা মিষ্টি, নরম ছানার রসগোল্লা জিআই স্বীকৃতি পেয়েছে।","গোপালগঞ্জ শহরের পুরোনো মিষ্টির দোকানে।","সারা বছর",True),
 ("মাদারীপুর","madaripur","ঢাকা","খেজুরের গুড় ও রসগোল্লা","🍯","শীতের খেজুর গুড় আর স্থানীয় রসগোল্লা জেলার পরিচিত স্বাদ।","মাদারীপুর শহর ও কালকিনি-রাজৈরের হাট-বাজারে।","গুড় শীতে, রসগোল্লা সারা বছর",False),
 ("রাজবাড়ী","rajbari","ঢাকা","ক্ষীর চমচম","🍮","ক্ষীরের প্রলেপ দেওয়া চমচম সম্প্রতি জিআই তালিকায় যুক্ত হয়েছে।","রাজবাড়ী শহরের মিষ্টির দোকানে।","সারা বছর",True),
 ("শরীয়তপুর","shariatpur","ঢাকা","পালং বাজারের রসগোল্লা","🍬","পালং বাজারের পুরোনো মিষ্টির দোকানের রসগোল্লা এলাকায় পরিচিত।","শরীয়তপুর সদরের পালং বাজার এলাকায়।","সারা বছর",False),
 # চট্টগ্রাম বিভাগ
 ("চট্টগ্রাম","chattogram","চট্টগ্রাম","মেজবানি মাংস ও কালাভুনা","🍖","বড় আয়োজনে বিশেষ মশলায় ধীরে রান্না গরুর মাংস — মেজবান চট্টগ্রামের ঐতিহ্য, শুধু খাবার নয়।","চট্টগ্রাম শহরের মেজবানি রেস্তোরাঁগুলোতে; আসল স্বাদ মেজবানের আয়োজনে।","সারা বছর",False),
 ("কক্সবাজার","coxs-bazar","চট্টগ্রাম","শুঁটকি ও সামুদ্রিক মাছ","🐟","নাজিরারটেকের শুঁটকি দেশের অন্যতম বড় শুঁটকি বাজারের পণ্য; বার্মিজ আচারও পরিচিত।","কক্সবাজার শহরের শুঁটকি বাজার ও বার্মিজ মার্কেটে।","সারা বছর",False),
 ("বান্দরবান","bandarban","চট্টগ্রাম","ব্যাম্বু চিকেন","🎋","বাঁশের চোঙায় ভরে আগুনে রান্না পাহাড়ি মুরগি, সঙ্গে পাহাড়ি আনারস-কলা।","বান্দরবান শহরের পাহাড়ি খাবারের রেস্তোরাঁয়।","সারা বছর",False),
 ("রাঙ্গামাটি","rangamati","চট্টগ্রাম","কাপ্তাই হ্রদের মাছ ও পাহাড়ি ফল","🐠","হ্রদের তাজা মাছের ঝোল আর পাহাড়ি আনারস-কাঁঠাল-কলা জেলার স্বাদ।","রাঙ্গামাটি শহরের বাজার ও হ্রদপাড়ের খাবারের দোকানে।","ফল গ্রীষ্মে, মাছ সারা বছর",False),
 ("খাগড়াছড়ি","khagrachhari","চট্টগ্রাম","বাঁশকোড়ল ও পাজন","🎍","পাহাড়ি জনগোষ্ঠীর ঐতিহ্যবাহী খাবার — বাঁশকোড়ল আর মিশ্র সবজির পাজন। পাহাড়ি হলুদও বিখ্যাত।","খাগড়াছড়ি শহরের পাহাড়ি রেস্তোরাঁ ও হাটে।","বাঁশকোড়ল বর্ষায় বেশি",False),
 ("কুমিল্লা","cumilla","চট্টগ্রাম","রসমালাই","🍮","ঘন দুধের রসে ছোট ছোট ছানার গুটি — কুমিল্লার নাম শুনলেই মনে পড়ে, জিআই স্বীকৃত।","কুমিল্লা শহরের মনোহরপুর-কান্দিরপাড় এলাকার পুরোনো মিষ্টির দোকানে।","সারা বছর",True),
 ("ব্রাহ্মণবাড়িয়া","brahmanbaria","চট্টগ্রাম","ছানামুখী","🍬","ছানা ও চিনির ঝুরঝুরে মিষ্টি, জিআই স্বীকৃত; তালের বড়াও পরিচিত।","ব্রাহ্মণবাড়িয়া শহরের মিষ্টির দোকানে।","সারা বছর",True),
 ("চাঁদপুর","chandpur","চট্টগ্রাম","ইলিশ","🐟","মেঘনা-পদ্মার মোহনার ইলিশের জন্য চাঁদপুরকে বলা হয় ইলিশের বাড়ি।","চাঁদপুর বড় স্টেশন মাছঘাট ও শহরের মাছ বাজারে।","বর্ষা–শরতে বেশি, নিষেধাজ্ঞার সময় বাদে",False),
 ("নোয়াখালী","noakhali","চট্টগ্রাম","নারকেল নাড়ু ও মহিষের দই","🥥","উপকূলের নারকেলের নাড়ু, ম্যাড়া পিঠা আর চরের মহিষের দুধের দই পরিচিত।","নোয়াখালী শহর ও উপকূলীয় হাট-বাজারে।","সারা বছর",False),
 ("ফেনী","feni","চট্টগ্রাম","খণ্ডলের মিষ্টি","🍬","খণ্ডল এলাকার ঐতিহ্যবাহী মিষ্টি; মহিষের দুধের ঘিও পরিচিত।","ফেনী শহর ও ছাগলনাইয়া-খণ্ডল এলাকার মিষ্টির দোকানে।","সারা বছর",False),
 ("লক্ষ্মীপুর","lakshmipur","চট্টগ্রাম","মহিষের দই","🥛","রামগতির চরের মহিষের দুধে তৈরি ঘন দই উপকূলের পরিচিত স্বাদ।","লক্ষ্মীপুর শহর ও রামগতি এলাকার বাজারে।","সারা বছর",False),
 # খুলনা বিভাগ
 ("খুলনা","khulna","খুলনা","চুইঝাল দিয়ে মাংস","🌶️","চুই লতার কাণ্ডের ঝাঁঝে রান্না গরু-খাসির মাংস দক্ষিণ-পশ্চিমের সবচেয়ে বিখ্যাত পদ।","খুলনা শহর ও ডুমুরিয়ার চুকনগর বাজারের খাবারের দোকানে।","সারা বছর",False),
 ("বাগেরহাট","bagerhat","খুলনা","গলদা চিংড়ি ও সুন্দরবনের মধু","🦐","ঘেরের গলদা চিংড়ি আর সুন্দরবনের খাঁটি মধু (জিআই) জেলার সম্পদ।","বাগেরহাট শহরের বাজার ও মোংলা এলাকায়; মধু মৌসুমে মৌয়ালদের কাছে।","মধু বসন্ত–গ্রীষ্মে",True),
 ("সাতক্ষীরা","satkhira","খুলনা","সন্দেশ ও হিমসাগর আম","🍬","নরম ছানার সন্দেশ আর গ্রীষ্মে হিমসাগর আম সাতক্ষীরার পরিচয়।","সাতক্ষীরা শহরের মিষ্টির দোকান ও ফলের বাজারে।","আম গ্রীষ্মে, সন্দেশ সারা বছর",False),
 ("যশোর","jashore","খুলনা","খেজুরের গুড়","🍯","শীতের নলেন গুড় জিআই স্বীকৃত; জামতলার মিষ্টিও পরিচিত।","যশোর শহর ও গ্রামাঞ্চলের হাটে, শীতের মৌসুমে।","শীতকাল",True),
 ("ঝিনাইদহ","jhenaidah","খুলনা","খেজুরের গুড় ও কলা","🍌","শীতের খেজুর গুড় আর স্থানীয় কলা জেলার পরিচিত ফসল-খাবার।","ঝিনাইদহ শহর ও উপজেলার হাট-বাজারে।","গুড় শীতে",False),
 ("মাগুরা","magura","খুলনা","হাজরাপুরি লিচু","🍒","শ্রীপুরের হাজরাপুরি লিচু জিআই স্বীকৃত; খামারপাড়ার দইও পরিচিত।","মাগুরা শহর ও শ্রীপুর এলাকার বাজারে, লিচুর মৌসুমে।","গ্রীষ্ম (মে–জুন)",True),
 ("নড়াইল","narail","খুলনা","প্যাড়া সন্দেশ","🍬","ক্ষীর ও নলেন গুড়ের প্যাড়া সন্দেশ নড়াইলের মিষ্টির পরিচয়।","নড়াইল শহরের মিষ্টির দোকানে।","সারা বছর, গুড়েরটা শীতে ভালো",False),
 ("কুষ্টিয়া","kushtia","খুলনা","তিলের খাজা","🍪","রাতভর হাতে টেনে বানানো, তিলে মোড়া মচমচে খাজা জিআই স্বীকৃত; কুলফি মালাইও পরিচিত।","কুষ্টিয়া শহরের বাজার ও মিষ্টির দোকানে।","সারা বছর",True),
 ("চুয়াডাঙ্গা","chuadanga","খুলনা","সোলপদার মিষ্টি","🍬","ঘন দুধের ক্ষীরে তৈরি সোলপদা এলাকার মিষ্টি স্থানীয়ভাবে পরিচিত।","চুয়াডাঙ্গা শহর ও সোলপদা এলাকার মিষ্টির দোকানে।","সারা বছর",False),
 ("মেহেরপুর","meherpur","খুলনা","সাবিত্রী মিষ্টি","🍬","রসহীন, অনেক দিন টিকে থাকা দুধের মিষ্টি জিআই স্বীকৃত; রসকদমও পরিচিত।","মেহেরপুর শহরের পুরোনো মিষ্টির দোকানে।","সারা বছর",True),
 # বরিশাল বিভাগ
 ("বরিশাল","barishal","বরিশাল","আমড়া ও গৌরনদীর দই","🍏","বড় আকারের টক-মিষ্টি আমড়া জিআই স্বীকৃত; গৌরনদীর ঘন দইও বিখ্যাত।","বরিশাল শহরের বাজার ও গৌরনদী এলাকায়।","আমড়া বর্ষা–শরতে",True),
 ("পটুয়াখালী","patuakhali","বরিশাল","তরমুজ ও সামুদ্রিক মাছ","🍉","উপকূলের তরমুজ আর কুয়াকাটা উপকূলের তাজা সামুদ্রিক মাছ-শুঁটকি।","পটুয়াখালী শহর ও কুয়াকাটার বাজারে।","তরমুজ বসন্ত–গ্রীষ্মে",False),
 ("ভোলা","bhola","বরিশাল","মহিষের কাঁচা দুধের দই","🥛","কাঁচা মহিষের দুধে পাতা বৈষা দধি জিআই স্বীকৃত — ভোলার শত বছরের ঐতিহ্য।","ভোলা শহরের সদর রোডের দইয়ের দোকানে, সকালে গেলে ভালো।","সারা বছর",True),
 ("পিরোজপুর","pirojpur","বরিশাল","স্বরূপকাঠির পেয়ারা","🍐","খালপাড়ের বাগানের পেয়ারা ভাসমান বাজারে বিক্রি হয় — দেখা আর খাওয়া দুটোই অভিজ্ঞতা।","স্বরূপকাঠি-কুড়িয়ানার ভাসমান পেয়ারা বাজারে, বর্ষায়।","বর্ষাকাল",False),
 ("ঝালকাঠি","jhalokathi","বরিশাল","ভীমরুলির পেয়ারা","🍐","ভীমরুলি অঞ্চলের বাগানের পেয়ারা ও ভাসমান বাজার জেলার পরিচয়।","ঝালকাঠি শহর ও ভীমরুলির ভাসমান বাজারে।","বর্ষাকাল",False),
 ("বরগুনা","barguna","বরিশাল","সামুদ্রিক মাছ ও কাঁকড়া","🦀","উপকূলের তাজা মাছ আর কাঁকড়ার পদ স্থানীয় খাবারের আকর্ষণ।","বরগুনা শহর ও পাথরঘাটার মাছ বাজারে।","সারা বছর",False),
 # সিলেট বিভাগ
 ("সিলেট","sylhet","সিলেট","সাতকরা দিয়ে গরুর মাংস","🍋","বড় লেবুজাতীয় সাতকরার টক-ঝাঁঝালো স্বাদ সিলেটি রান্নার পরিচয়; চা-কমলাও বিখ্যাত।","সিলেট শহরের সিলেটি খাবারের রেস্তোরাঁ ও বাজারে।","সাতকরা শীতে বেশি",False),
 ("মৌলভীবাজার","moulvibazar","সিলেট","শ্রীমঙ্গলের চা ও সাত রঙের চা","🍵","চায়ের রাজধানী শ্রীমঙ্গলের চা আর স্তরে স্তরে সাজানো সাত রঙের চা; আনারসও পরিচিত।","শ্রীমঙ্গল শহরের চায়ের দোকান ও বাগান এলাকায়।","সারা বছর",False),
 ("হবিগঞ্জ","habiganj","সিলেট","চা ও হাওরের মাছ","🍃","চা বাগানের জেলায় তাজা চা, সঙ্গে হাওরের মাছের পদ।","হবিগঞ্জ শহর ও বাগান এলাকার বাজারে।","সারা বছর",False),
 ("সুনামগঞ্জ","sunamganj","সিলেট","হাওরের মাছ","🐟","টাঙ্গুয়ার হাওরসহ হাওরাঞ্চলের তাজা মাছ আর শুঁটকি জেলার স্বাদ।","সুনামগঞ্জ শহরের মাছ বাজারে।","বর্ষা–শীতে বেশি",False),
 # রাজশাহী বিভাগ
 ("রাজশাহী","rajshahi","রাজশাহী","আম ও কালাই রুটি","🥭","আমের রাজধানীর ফজলি-ল্যাংড়া আম, সঙ্গে ডালের কালাই রুটি আর মিষ্টি পান (জিআই)।","রাজশাহী শহরের বাজার ও কালাই রুটির দোকানে; আম মৌসুমে বাগান এলাকায়।","আম গ্রীষ্মে",True),
 ("বগুড়া","bogura","রাজশাহী","দই","🥣","মাটির সরায় জমানো ঘন মিষ্টি দই দেশের প্রথম মিষ্টি জিআই পণ্য; মহাস্থানের কটকটিও পরিচিত।","বগুড়া শহর ও শেরপুর এলাকার দইয়ের দোকানে।","সারা বছর",True),
 ("নওগাঁ","naogaon","রাজশাহী","প্যারা সন্দেশ","🍬","দুধ-চিনির ক্ষীরে তৈরি আঙুল-আকৃতির প্যারা সন্দেশ; নাক ফজলি আমও জিআই।","নওগাঁ শহরের মিষ্টির দোকানে।","সারা বছর",False),
 ("নাটোর","natore","রাজশাহী","কাঁচাগোল্লা","🍬","তাজা ছানা ও চিনির নরম মিষ্টি জিআই স্বীকৃত — নাটোরের গর্ব।","নাটোর শহরের পুরোনো মিষ্টির দোকানে।","সারা বছর",True),
 ("পাবনা","pabna","রাজশাহী","ঘি ও প্যারা সন্দেশ","🧈","গরুর দুধের সুগন্ধি গাওয়া ঘি আর প্যারা সন্দেশ পাবনার পরিচয়।","পাবনা শহরের বাজার ও মিষ্টির দোকানে।","সারা বছর",False),
 ("সিরাজগঞ্জ","sirajganj","রাজশাহী","পানতোয়া","🍬","ঘিয়ে ভাজা ছানার রসালো মিষ্টি; সলপের ঘোলও ঐতিহ্যবাহী।","সিরাজগঞ্জ শহরের মিষ্টির দোকানে।","সারা বছর",False),
 ("জয়পুরহাট","joypurhat","রাজশাহী","লতিরাজ কচু","🌿","লম্বা লতির জন্য বিখ্যাত লতিরাজ কচু জিআই তালিকায় আছে, সারা দেশে যায়।","জয়পুরহাট শহর ও গ্রামের হাট-বাজারে।","বর্ষা–শরতে বেশি",True),
 ("চাঁপাইনবাবগঞ্জ","chapainawabganj","রাজশাহী","খিরসাপাত আম","🥭","খিরসাপাত, ল্যাংড়া, ফজলি, আশ্বিনা — একাধিক আম জিআই স্বীকৃত; শিবগঞ্জের চমচমও পরিচিত।","চাঁপাইনবাবগঞ্জ ও শিবগঞ্জের বাজার-বাগানে, আমের মৌসুমে।","গ্রীষ্ম (মে–আগস্ট)",True),
 # রংপুর বিভাগ
 ("রংপুর","rangpur","রংপুর","হাঁড়িভাঙা আম","🥭","মিঠাপুকুরের হাঁড়িভাঙা আম জিআই স্বীকৃত, মিষ্টি ও আঁশহীন।","রংপুর শহর ও মিঠাপুকুরের বাজারে, আমের মৌসুমে।","গ্রীষ্ম (জুন–জুলাই)",True),
 ("দিনাজপুর","dinajpur","রংপুর","লিচু ও কাটারিভোগ চাল","🍒","মাশরুম-বেদানা লিচু আর সুগন্ধি কাটারিভোগ চাল (জিআই) জেলার পরিচয়।","দিনাজপুর শহরের বাজারে; লিচু মৌসুমে বাগান এলাকায়।","লিচু গ্রীষ্মে",True),
 ("পঞ্চগড়","panchagarh","রংপুর","সমতলের চা","🍵","তেঁতুলিয়াসহ সমতল ভূমির চা বাগানের চা দেশের নতুন পরিচয়।","পঞ্চগড় ও তেঁতুলিয়া শহরের চায়ের দোকান-বাজারে।","সারা বছর",False),
 ("ঠাকুরগাঁও","thakurgaon","রংপুর","সূর্যপুরী আম","🥭","ছোট আঁটি, সুগন্ধি ও রসালো সূর্যপুরী আম এলাকার গর্ব।","ঠাকুরগাঁও শহরের ফলের বাজারে, আমের মৌসুমে।","গ্রীষ্ম (জুন–জুলাই)",False),
 ("নীলফামারী","nilphamari","রংপুর","ডোমারের সন্দেশ","🍬","ছানা ও খেজুর গুড়ের সন্দেশ ডোমার এলাকার পরিচিত মিষ্টি।","ডোমার ও নীলফামারী শহরের মিষ্টির দোকানে।","সারা বছর, শীতে ভালো",False),
 ("লালমনিরহাট","lalmonirhat","রংপুর","সিদল ভর্তা","🐟","শুঁটকি মাছের সিদল দিয়ে বানানো ভর্তা উত্তরাঞ্চলের ঐতিহ্যবাহী পদ।","লালমনিরহাট শহরের হাট-বাজার ও স্থানীয় খাবারের দোকানে।","সারা বছর",False),
 ("কুড়িগ্রাম","kurigram","রংপুর","ক্ষীরমোহন","🍬","ঘন ক্ষীরে ভেজানো ছানার মিষ্টি উলিপুর থেকে পরিচিতি পেয়েছে; মহিষের দুধের চমচমও আছে।","উলিপুর ও কুড়িগ্রাম শহরের মিষ্টির দোকানে।","সারা বছর",False),
 ("গাইবান্ধা","gaibandha","রংপুর","রসমঞ্জরী","🍬","ঘন ক্ষীরে ডোবানো ছোট ছোট ছানার গুটি — গাইবান্ধার স্বাক্ষর মিষ্টি।","গাইবান্ধা শহরের মিষ্টির দোকানে।","সারা বছর",False),
 # ময়মনসিংহ বিভাগ
 ("ময়মনসিংহ","mymensingh","ময়মনসিংহ","মুক্তাগাছার মণ্ডা","🍬","দুই শতাব্দীর ঐতিহ্যের নরম দুধের মণ্ডা জিআই স্বীকৃত।","মুক্তাগাছা শহর ও ময়মনসিংহ শহরের মিষ্টির দোকানে।","সারা বছর",True),
 ("নেত্রকোণা","netrokona","ময়মনসিংহ","বালিশ মিষ্টি","🍬","বালিশের মতো বড় আকারের রসের মিষ্টি জিআই স্বীকৃত।","নেত্রকোণা শহরের বারহাট্টা রোড এলাকার মিষ্টির দোকানে।","সারা বছর",True),
 ("শেরপুর","sherpur","ময়মনসিংহ","ছানার পায়েস ও তুলশীমালা চাল","🍚","ছানার পায়েস জিআই স্বীকৃত; সুগন্ধি তুলশীমালা চালও (জিআই) জেলার সম্পদ।","শেরপুর শহরের মিষ্টির দোকান ও বাজারে।","সারা বছর",True),
 ("জামালপুর","jamalpur","ময়মনসিংহ","পিঠালি ও ছানার পোলাও","🍲","মাংসের ঝোলে চালের গুঁড়ার পিঠালি আর ছানার পোলাও মিষ্টি এলাকার পরিচিত পদ।","জামালপুর শহরের খাবারের ও মিষ্টির দোকানে।","সারা বছর, পিঠালি শীতে জমে",False),
]

DIVISIONS = ["ঢাকা","চট্টগ্রাম","খুলনা","বরিশাল","সিলেট","রাজশাহী","রংপুর","ময়মনসিংহ"]
BN = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
def bn(n): return str(n).translate(BN)

# বিভাগ অনুযায়ী নীল শেড (js/food-map.js-এর DIV_COLORS-এর সঙ্গে মিলিয়ে)
DIV_COLORS = {"ঢাকা":"#63a6f2","চট্টগ্রাম":"#1375e4","খুলনা":"#5197e7",
              "বরিশাল":"#6aa5e9","সিলেট":"#1169ce","রাজশাহী":"#0b3d91",
              "রংপুর":"#688ab0","ময়মনসিংহ":"#5285c0"}
CACHE_V = "20261220latestfirst"

def _map_geometry():
    """js/map.js থেকে জেলার সীমানা (DISTRICT_PATHS) ও কেন্দ্র (DISTRICTS lat/lng) —
    একই ডেটা, খাবারের ম্যাপে আবার বানানো নয়। map.js বদলালে এই স্ক্রিপ্ট আবার চালান।"""
    text = (ROOT / "js" / "map.js").read_text(encoding="utf-8")
    paths = {}
    for slug, path in re.findall(r'^\s+"?([a-z-]+)"?:"(M[^"]+)"', text, flags=re.M):
        paths[slug] = path
    centers = {}
    for slug, lat, lng in re.findall(
            r'\{name:"[^"]+",slug:"([^"]+)",div:"[^"]+",lat:([\d.]+),lng:([\d.]+)\}', text):
        # map.js-এর একই প্রজেকশন (viewBox 460x652)
        centers[slug] = (round((float(lng) - 87.95) * 0.9157 * 105.76, 1),
                         round((26.72 - float(lat)) * 105.76, 1))
    return paths, centers

def export_food_data():
    paths, centers = _map_geometry()
    foods, missing = [], []
    for district, slug, div, food, emoji, why, where, season, gi in FOODS:
        if slug not in paths or slug not in centers:
            missing.append(slug); continue
        x, y = centers[slug]
        foods.append({"district": district, "slug": slug, "div": div, "food": food,
                      "emoji": emoji, "why": why, "where": where, "season": season,
                      "gi": bool(gi), "x": x, "y": y, "path": paths[slug]})
    if missing:
        print("food-data: map geometry missing for", ", ".join(missing))
    (ROOT / "js" / "food-data.js").write_text(
        "// জেলাভিত্তিক বিখ্যাত খাবারের ম্যাপের ডেটা — tools/build_food.py দিয়ে তৈরি, হাতে বদলাবেন না\n"
        "// জেলার সীমানা: geoBoundaries BGD ADM2 (CC BY 3.0 IGO), js/map.js থেকে নেওয়া।\n"
        "window.FOOD_MAP_DATA = " + json.dumps(
            {"divisions": DIVISIONS, "foods": foods}, ensure_ascii=False) + ";\n",
        encoding="utf-8")
    print(f"food-data.js built: {len(foods)} districts with map paths")
    return foods

def food_map_shell(food_link="food"):
    gi_total = sum(1 for f in FOODS if f[8])
    chips = [f'<button type="button" class="food-map-chip active" data-div="">সব বিভাগ <small>{bn(len(FOODS))}</small></button>']
    for d in DIVISIONS:
        n = sum(1 for f in FOODS if f[2] == d)
        chips.append(f'<button type="button" class="food-map-chip" data-div="{d}">'
                     f'<i style="background:{DIV_COLORS[d]}"></i>{d} <small>{bn(n)}</small></button>')
    return f'''<div class="food-map-wrap" data-food-map data-food-link="{food_link}">
      <div class="food-map-tools">
        <div class="food-map-search">
          <input type="search" placeholder="🔍 জেলা বা খাবারের নাম লিখুন — যেমন: বগুড়া, রসমালাই, ইলিশ" aria-label="জেলা বা খাবার খুঁজুন">
        </div>
        <div class="food-map-results" hidden></div>
      </div>
      <div class="food-map-stats" aria-hidden="true"><span><strong>{bn(len(FOODS))}</strong> জেলা</span><span><strong>{bn(len(DIVISIONS))}</strong> বিভাগ</span><span><strong>{bn(gi_total)}</strong> জিআই পণ্য 🏅</span></div>
      <div class="food-map-chips" role="group" aria-label="বিভাগ পছন্দ করুন">{''.join(chips)}</div>
      <p class="food-map-count" aria-live="polite"></p>
      <div class="food-map-box"><div class="food-map-svgbox"></div></div>
      <div class="food-map-legend"><span><i class="food-legend-pin">🍽️</i> জেলার বিখ্যাত খাবার</span><span><i class="food-legend-star">★</i> জিআই পণ্য</span><span>🖱️ হুইলে জুম · ড্র্যাগে সরান</span><span>👆 জেলায় ক্লিক করলে বিস্তারিত খুলবে</span></div>
      <p class="food-map-note map-note-mini">দাম জায়গাভেদে বদলায় — কেনার আগে যাচাই করে নিন</p>
    </div>'''

def build_food_map_page():
    """আলাদা খাবারের ম্যাপ পেজ (/food-map) — হোমপেজে শুধু ছোট প্রিভিউ কার্ড থাকে।
    /food পেজের কার্ড/ম্যাপ টগলও আগের মতোই থাকে (food#map)।"""
    gi_total = sum(1 for f in FOODS if f[8])
    title = "খাবারের ম্যাপ — ৬৪ জেলার বিখ্যাত খাবার মানচিত্রে"
    desc = "বাংলাদেশের মানচিত্রে ৬৪ জেলার বিখ্যাত খাবার — জেলায় ক্লিক করলেই কোন খাবার বিখ্যাত, কোথায় পাবেন ও কোন মৌসুমে ভালো, সঙ্গে ২৭টি জিআই পণ্য।"
    url = SITE + "/food-map"
    jsonld = [
        {"@context":"https://schema.org","@type":"CollectionPage","name":title,"url":url,
         "inLanguage":"bn","publisher":ORG},
        breadcrumb_ld([("হোম", SITE + "/"), ("বিখ্যাত খাবার", SITE + "/food"), ("খাবারের ম্যাপ", url)]),
    ]
    main_html = f'''<section class="section map-page" id="food-map">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">৬৪ জেলার স্বাদ</p>
          <h1>🍽️ জেলাভিত্তিক বিখ্যাত খাবার — ম্যাপে দেখুন</h1>
          <p class="section-sub">জেলায় ক্লিক করলেই ওই জেলার বিখ্যাত খাবার, কোথায় পাবেন আর মৌসুম খুলবে। খাবারের নাম লিখেও খুঁজতে পারবেন — বাংলা, English বা Banglish।</p>
        </div>
        <a class="text-link" href="food">সব খাবারের তালিকা →</a>
      </div>
    {food_map_shell("food")}
      <noscript><p class="food-map-note">ম্যাপ দেখতে JavaScript চালু করুন, অথবা <a class="text-link" href="food">৬৪ জেলার বিখ্যাত খাবারের তালিকা</a> দেখুন।</p></noscript>
<p class="map-page-links"><a href="map">🗺️ মানচিত্রে জেলা ও দর্শনীয় স্থান দেখুন →</a> · <a href="districts/">৬৪ জেলার গাইড →</a></p>
    </div>
  </section>'''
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
<link rel="stylesheet" href="css/style.min.css?v=20261220latestfirst"><link rel="stylesheet" href="css/food.min.css?v=20261220latestfirst">
</head><body>
{header("", "food-map")}
<main id="main" tabindex="-1">{main_html}</main>
{footer("")}
<script src="js/aliases.js?v=20261220latestfirst" defer></script><script src="js/trilingual-search.js?v=20261220latestfirst" defer></script><script src="js/food-data.js?v={CACHE_V}" defer></script><script src="js/map-zoom.js?v=20261220latestfirst" defer></script><script src="js/food-map.js?v=20261220latestfirst" defer></script>
</body></html>'''
    (ROOT / "food-map.html").write_text(page, encoding="utf-8")
    # হোমপেজের পুরোনো বড় খাবার-ম্যাপ সেকশন/লোডার সরানো (প্রিভিউ কার্ড build_posts বসায়)
    idx = ROOT / "index.html"
    if idx.exists():
        text = idx.read_text(encoding="utf-8")
        text = re.sub(r"<!-- ===== FOOD MAP ===== -->.*?<!-- /FOOD MAP -->\n\s*", "", text, flags=re.S)
        text = re.sub(r"<!-- FOOD MAP LOADER -->.*?<!-- /FOOD MAP LOADER -->\n", "", text, flags=re.S)
        idx.write_text(text, encoding="utf-8")
    print(f"food-map.html built: {len(FOODS)} districts, {gi_total} GI")

def main():
    gi_count = sum(1 for f in FOODS if f[8])
    chips = '<button type="button" class="food-chip active" data-div="সব">সব বিভাগ</button>' + "".join(
        f'<button type="button" class="food-chip" data-div="{d}">{d} বিভাগ</button>' for d in DIVISIONS)
    cards = []
    for district, slug, div, food, emoji, why, where, season, gi in FOODS:
        gi_badge = '<span class="food-gi">🏅 জিআই পণ্য</span>' if gi else ""
        search = html.escape(f"{food} {district} {div} {why}")
        cards.append(f'''<article class="food-card" data-div="{div}" data-search="{search}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="{html.escape(food)} — বিস্তারিত দেখুন"
 data-food="{html.escape(food)}" data-emoji="{emoji}" data-district="{district}" data-division="{div}"
 data-why="{html.escape(why)}" data-where="{html.escape(where)}" data-season="{html.escape(season)}"
 data-gi="{'1' if gi else ''}" data-slug="{slug}">
<div class="food-card-head"><span class="food-emoji" aria-hidden="true">{emoji}</span>
<div><h2>{html.escape(food)}</h2><p class="food-place">📍 {district} জেলা · {div} বিভাগ</p></div>{gi_badge}</div>
<p>{html.escape(why)}</p>
<p class="food-where"><strong>কোথায় পাবেন:</strong> {html.escape(where)}</p>
<p class="food-meta"><span>🗓️ {html.escape(season)}</span><span>💰 দাম জায়গাভেদে বদলায় — কেনার আগে যাচাই করে নিন</span></p>
<a class="food-link" href="districts/{slug}">{district} জেলা গাইড পড়ুন →</a>
</article>''')
    main_html = f'''<section class="food-hero"><div class="container">
<h1>🍽️ বিখ্যাত খাবার — কোন এলাকার কোন খাবার ভালো</h1>
<p>বগুড়ার দই, কুমিল্লার রসমালাই, খুলনার চুইঝাল, চট্টগ্রামের মেজবান — প্রতিটি জেলারই নিজের পরিচয়ের খাবার আছে। এখানে {bn(len(FOODS))} জেলার বিখ্যাত খাবার, কেন বিখ্যাত আর কোথায় গেলে পাবেন, এক জায়গায় সাজানো। এর মধ্যে {bn(gi_count)}টি সরকারিভাবে জিআই (ভৌগোলিক নির্দেশক) স্বীকৃত পণ্য।</p>
<div class="food-tools">
<input type="search" id="foodSearch" placeholder="🔍 খাবার বা জেলার নাম লিখুন — যেমন: রসমালাই, বগুড়া, ইলিশ" aria-label="খাবার খুঁজুন">
<div class="food-chips" role="group" aria-label="বিভাগ পছন্দ করুন">{chips}</div>
<p class="food-count" id="foodCount" aria-live="polite"></p>
<p class="food-hint">👆 যেকোনো কার্ডে ক্লিক করলে বিস্তারিত তথ্য পপআপে খুলবে</p>
</div></div></section>
<div class="food-view-toggle" role="tablist" aria-label="খাবার দেখার ধরন">
<button type="button" id="foodViewCards" class="active" role="tab" aria-selected="true">🃏 কার্ডে দেখুন</button>
<button type="button" id="foodViewMap" role="tab" aria-selected="false">🗺️ ম্যাপে দেখুন</button>
</div>
<section class="container food-map-page" id="foodMapSection" hidden>
{food_map_shell("food")}
</section>
<section class="container food-grid" id="foodGrid">
{chr(10).join(cards)}
</section>
<section class="container food-note">
<h2>কেনার আগে মনে রাখুন</h2>
<p>দাম, মৌসুম আর পাওয়া যাওয়া জায়গা ও সময়ভেদে বদলাতে পারে — এই পেজের তথ্য শুধু প্রাথমিক ধারণা। বিখ্যাত খাবারের আসল স্বাদ পেতে ওই এলাকার পুরোনো ও পরিচিত দোকানে যান, দাম যাচাই করে কিনুন। ভ্রমণ আর গল্পের জেলা গাইডে প্রতিটি জেলায় যাওয়ার উপায় ও দর্শনীয় স্থানও পাবেন।</p>
<p><a href="popular">জনপ্রিয় গাইড দেখুন →</a> · <a href="districts/">৬৪ জেলার গাইড →</a></p>
</section>

<div class="food-modal-backdrop" id="foodModal" hidden>
 <div class="food-modal" role="dialog" aria-modal="true" aria-labelledby="foodModalTitle">
  <button type="button" class="food-modal-close" id="foodModalClose" aria-label="বন্ধ করুন">✕</button>
  <div class="food-modal-hero"><span class="food-modal-emoji" id="foodModalEmoji" aria-hidden="true">🍽️</span>
   <div><h2 id="foodModalTitle"></h2><p class="food-place" id="foodModalPlace"></p></div>
   <span class="food-gi" id="foodModalGi" hidden>🏅 জিআই পণ্য</span></div>
  <p id="foodModalWhy"></p>
  <div class="food-modal-rows">
   <p><strong>📍 কোথায় পাবেন</strong><span id="foodModalWhere"></span></p>
   <p><strong>🗓️ মৌসুম</strong><span id="foodModalSeason"></span></p>
   <p><strong>💰 দাম</strong><span>দাম জায়গাভেদে বদলায় — কেনার আগে দোকানে যাচাই করে নিন</span></p>
  </div>
  <a class="food-modal-btn" id="foodModalLink" href="#">জেলা গাইড পড়ুন →</a>
 </div>
</div>
<script src="js/aliases.js?v=20261220latestfirst"></script><script src="js/trilingual-search.js?v=20261220latestfirst"></script>
<script>
(function(){{
var q=document.getElementById('foodSearch'),grid=document.getElementById('foodGrid'),
cards=[].slice.call(grid.children),count=document.getElementById('foodCount'),div='সব';
function norm(s){{return (s||'').toLowerCase();}}
function apply(){{
 var term=q.value.trim(),shown=0;
 cards.forEach(function(c){{
  if(!c._prep&&window.TriSearch)c._prep=TriSearch.prepare(c.dataset.search+' '+c.dataset.slug.replace(/-/g,' '));
  var ok=(div==='সব'||c.dataset.div===div)&&(!term||(window.TriSearch?TriSearch.matches(term,c._prep):norm(c.dataset.search).indexOf(norm(term))>-1));
  c.style.display=ok?'':'none'; if(ok)shown++;
 }});
 count.textContent=shown?('🍽️ '+shown+'টি খাবার দেখানো হচ্ছে'):'😔 এই নামে কিছু পাওয়া যায়নি — অন্য নামে খুঁজে দেখুন';
}}
q.addEventListener('input',apply);
document.querySelectorAll('.food-chip').forEach(function(b){{
 b.addEventListener('click',function(){{
  document.querySelectorAll('.food-chip').forEach(function(x){{x.classList.remove('active');}});
  b.classList.add('active'); div=b.dataset.div; apply();
 }});
}});
apply();
var modal=document.getElementById('foodModal'),lastFocus=null;
function openModal(c){{
 lastFocus=document.activeElement;
 document.getElementById('foodModalEmoji').textContent=c.dataset.emoji;
 document.getElementById('foodModalTitle').textContent=c.dataset.food;
 document.getElementById('foodModalPlace').textContent='📍 '+c.dataset.district+' জেলা · '+c.dataset.division+' বিভাগ';
 document.getElementById('foodModalWhy').textContent=c.dataset.why;
 document.getElementById('foodModalWhere').textContent=c.dataset.where;
 document.getElementById('foodModalSeason').textContent=c.dataset.season;
 document.getElementById('foodModalGi').hidden=!c.dataset.gi;
 var link=document.getElementById('foodModalLink');
 link.href='districts/'+c.dataset.slug;
 link.textContent=c.dataset.district+' জেলা গাইড পড়ুন →';
 modal.hidden=false; document.body.style.overflow='hidden';
 document.getElementById('foodModalClose').focus();
}}
function closeModal(){{modal.hidden=true;document.body.style.overflow='';if(lastFocus)lastFocus.focus();}}
cards.forEach(function(c){{
 c.addEventListener('click',function(e){{if(e.target.closest('a'))return;openModal(c);}});
 c.addEventListener('keydown',function(e){{if(e.key==='Enter'||e.key===' '){{e.preventDefault();openModal(c);}}}});
}});
document.getElementById('foodModalClose').addEventListener('click',closeModal);
modal.addEventListener('click',function(e){{if(e.target===modal)closeModal();}});
document.addEventListener('keydown',function(e){{if(e.key==='Escape'&&!modal.hidden)closeModal();}});
}})();
</script>
<script>
(function(){{
var bc=document.getElementById('foodViewCards'),bm=document.getElementById('foodViewMap'),
grid=document.getElementById('foodGrid'),sec=document.getElementById('foodMapSection'),loaded=false;
function loadMap(){{if(loaded)return;loaded=true;["js/aliases.js?v=20261220latestfirst","js/trilingual-search.js?v=20261220latestfirst","js/food-data.js?v=20261220latestfirst","js/map-zoom.js?v=20261220latestfirst","js/food-map.js?v=20261220latestfirst"].forEach(function(src){{var el=document.createElement("script");el.src=src;el.async=false;document.body.appendChild(el);}});}}
function show(map){{grid.hidden=map;sec.hidden=!map;
bc.classList.toggle('active',!map);bm.classList.toggle('active',map);
bc.setAttribute('aria-selected',String(!map));bm.setAttribute('aria-selected',String(map));
if(map)loadMap();}}
bc.addEventListener('click',function(){{show(false);}});
bm.addEventListener('click',function(){{show(true);}});
if(location.hash==='#map')show(true);
}})();
</script>'''
    title = "বিখ্যাত খাবার — ৬৪ জেলার কোন খাবার কোথায় পাবেন"
    desc = "বগুড়ার দই, কুমিল্লার রসমালাই, টাঙ্গাইলের চমচম, খুলনার চুইঝাল, চট্টগ্রামের মেজবানসহ বাংলাদেশের ৬৪ জেলার বিখ্যাত খাবার, কোথায় পাওয়া যায় ও কোন মৌসুমে ভালো।"
    url = SITE + "/food"
    jsonld = [
        {"@context":"https://schema.org","@type":"CollectionPage","name":title,"url":url,
         "inLanguage":"bn","publisher":ORG,
         "mainEntity":{"@type":"ItemList","numberOfItems":len(FOODS),
           "itemListElement":[{"@type":"ListItem","position":i+1,
             "name":f"{f[3]} — {f[0]}","url":f"{SITE}/districts/{f[1]}"} for i,f in enumerate(FOODS)]}},
        breadcrumb_ld([("হোম", SITE + "/"), ("বিখ্যাত খাবার", url)]),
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
<link rel="stylesheet" href="css/style.min.css?v=20261220latestfirst"><link rel="stylesheet" href="css/food.min.css?v=20261220latestfirst">
</head><body>
{header("", "food")}
<main id="main" tabindex="-1">{main_html}</main>
{footer("")}
</body></html>'''
    (ROOT / "food.html").write_text(page, encoding="utf-8")
    print(f"food.html built: {len(FOODS)} foods, {gi_count} GI")
    export_food_data()
    build_food_map_page()

if __name__ == "__main__":
    main()
