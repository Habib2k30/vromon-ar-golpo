// ফুটারের বাস অ্যানিমেশন — প্রতি ঘণ্টায় নতুন এলাকা/রুট (Asia/Dhaka সময় অনুযায়ী)
// প্রতিটি রুটে ৮–১০টি স্টপেজ জনপ্রিয় জায়গায়; বাস প্রতিটি স্টপেজে থামে,
// থামা স্টেশনের নাম পপ-আপ হয়। JS না থাকলে ফুটারে ডিফল্ট ৪-স্ট্যান্ড রুট দেখায়।
(function () {
  var IS_EN = document.documentElement.lang === "en" || /(^|\/)en(\/|$)/.test(location.pathname);
  var STOP_EN = {"ঢাকা": "Dhaka", "সোনারগাঁও": "Sonargaon", "কুমিল্লা": "Cumilla", "ফেনী": "Feni", "চট্টগ্রাম": "Chattogram", "চকরিয়া": "Chakaria", "কক্সবাজার": "Cox's Bazar", "ইনানী": "Inani", "সেন্ট মার্টিন": "Saint Martin", "রাঙ্গামাটি": "Rangamati", "কাপ্তাই লেক": "Kaptai Lake", "খাগড়াছড়ি": "Khagrachhari", "আলুটিলা": "Alutila", "বান্দরবান": "Bandarban", "মেঘলা": "Meghla", "নীলাচল": "Nilachal", "স্বর্ণমন্দির": "Golden Temple", "নরসিংদী": "Narsingdi", "ব্রাহ্মণবাড়িয়া": "Brahmanbaria", "হবিগঞ্জ": "Habiganj", "শ্রীমঙ্গল": "Sreemangal", "মৌলভীবাজার": "Moulvibazar", "সিলেট": "Sylhet", "জাফলং": "Jaflong", "রাতারগুল": "Ratargul", "ছাতক": "Chhatak", "সুনামগঞ্জ": "Sunamganj", "টাঙ্গুয়ার হাওর": "Tanguar Haor", "গাজীপুর": "Gazipur", "টাঙ্গাইল": "Tangail", "সিরাজগঞ্জ": "Sirajganj", "নাটোর": "Natore", "রাজশাহী": "Rajshahi", "পুঠিয়া": "Puthia", "চাঁপাইনবাবগঞ্জ": "Chapainawabganj", "ফরিদপুর": "Faridpur", "মাগুরা": "Magura", "যশোর": "Jashore", "খুলনা": "Khulna", "বাগেরহাট": "Bagerhat", "মোংলা": "Mongla", "সুন্দরবন": "Sundarbans", "মাদারীপুর": "Madaripur", "বরিশাল": "Barishal", "পটুয়াখালী": "Patuakhali", "আমতলী": "Amtali", "কলাপাড়া": "Kalapara", "কুয়াকাটা": "Kuakata", "বগুড়া": "Bogura", "রংপুর": "Rangpur", "দিনাজপুর": "Dinajpur", "ঠাকুরগাঁও": "Thakurgaon", "পঞ্চগড়": "Panchagarh", "তেঁতুলিয়া": "Tetulia", "বাংলাবান্ধা": "Banglabandha", "ভালুকা": "Bhaluka", "ত্রিশাল": "Trishal", "ময়মনসিংহ": "Mymensingh", "নেত্রকোণা": "Netrokona", "দুর্গাপুর": "Durgapur", "বিরিশিরি": "Birishiri", "পটিয়া": "Patiya", "রামু": "Ramu", "হিমছড়ি": "Himchhari", "টেকনাফ": "Teknaf", "গাইবান্ধা": "Gaibandha", "লালমনিরহাট": "Lalmonirhat", "কুড়িগ্রাম": "Kurigram", "চিলমারী": "Chilmari", "ঝিনাইদহ": "Jhenaidah", "বেনাপোল": "Benapole", "সাতক্ষীরা": "Satkhira", "শ্যামনগর": "Shyamnagar", "মুন্সীগঞ্জ": "Munshiganj", "ঝালকাঠি": "Jhalokathi", "পিরোজপুর": "Pirojpur", "মহাস্থানগড়": "Mahasthangarh", "জয়পুরহাট": "Joypurhat", "নওগাঁ": "Naogaon", "পাহাড়পুর": "Paharpur", "চাঁদপুর": "Chandpur", "লক্ষ্মীপুর": "Lakshmipur", "নোয়াখালী": "Noakhali", "রিসাং ঝর্ণা": "Risang Waterfall"};
  function disp(name){ return IS_EN ? (STOP_EN[name] || name) : name; }
  function slugName(slug){ var sp={"coxs-bazar":"Cox's Bazar"}; if(sp[slug])return sp[slug]; return slug.split("-").map(function(w){return w.charAt(0).toUpperCase()+w.slice(1);}).join(" "); }
  var ROUTES = [
    ["ঢাকা", "সোনারগাঁও", "কুমিল্লা", "ফেনী", "চট্টগ্রাম", "চকরিয়া", "কক্সবাজার", "ইনানী", "সেন্ট মার্টিন"],
    ["ঢাকা", "কুমিল্লা", "ফেনী", "চট্টগ্রাম", "রাঙ্গামাটি", "কাপ্তাই লেক", "খাগড়াছড়ি", "আলুটিলা"],
    ["ঢাকা", "কুমিল্লা", "ফেনী", "চট্টগ্রাম", "বান্দরবান", "মেঘলা", "নীলাচল", "স্বর্ণমন্দির"],
    ["ঢাকা", "নরসিংদী", "ব্রাহ্মণবাড়িয়া", "হবিগঞ্জ", "শ্রীমঙ্গল", "মৌলভীবাজার", "সিলেট", "জাফলং", "রাতারগুল"],
    ["ঢাকা", "ব্রাহ্মণবাড়িয়া", "হবিগঞ্জ", "শ্রীমঙ্গল", "সিলেট", "ছাতক", "সুনামগঞ্জ", "টাঙ্গুয়ার হাওর"],
    ["ঢাকা", "গাজীপুর", "টাঙ্গাইল", "সিরাজগঞ্জ", "নাটোর", "রাজশাহী", "পুঠিয়া", "চাঁপাইনবাবগঞ্জ"],
    ["ঢাকা", "ফরিদপুর", "মাগুরা", "যশোর", "খুলনা", "বাগেরহাট", "মোংলা", "সুন্দরবন"],
    ["ঢাকা", "ফরিদপুর", "মাদারীপুর", "বরিশাল", "পটুয়াখালী", "আমতলী", "কলাপাড়া", "কুয়াকাটা"],
    ["ঢাকা", "টাঙ্গাইল", "সিরাজগঞ্জ", "বগুড়া", "রংপুর", "দিনাজপুর", "ঠাকুরগাঁও", "পঞ্চগড়", "তেঁতুলিয়া", "বাংলাবান্ধা"],
    ["ঢাকা", "গাজীপুর", "ভালুকা", "ত্রিশাল", "ময়মনসিংহ", "নেত্রকোণা", "দুর্গাপুর", "বিরিশিরি"],
    ["চট্টগ্রাম", "পটিয়া", "চকরিয়া", "রামু", "কক্সবাজার", "হিমছড়ি", "ইনানী", "টেকনাফ", "সেন্ট মার্টিন"],
    ["ঢাকা", "টাঙ্গাইল", "বগুড়া", "গাইবান্ধা", "রংপুর", "লালমনিরহাট", "কুড়িগ্রাম", "চিলমারী"],
    ["ঢাকা", "ফরিদপুর", "মাগুরা", "ঝিনাইদহ", "যশোর", "বেনাপোল", "সাতক্ষীরা", "শ্যামনগর", "সুন্দরবন"],
    ["ঢাকা", "মুন্সীগঞ্জ", "মাদারীপুর", "বরিশাল", "ঝালকাঠি", "পিরোজপুর", "বাগেরহাট", "খুলনা"],
    ["ঢাকা", "গাজীপুর", "টাঙ্গাইল", "সিরাজগঞ্জ", "বগুড়া", "মহাস্থানগড়", "জয়পুরহাট", "নওগাঁ", "পাহাড়পুর"],
    ["ঢাকা", "সোনারগাঁও", "কুমিল্লা", "চাঁদপুর", "লক্ষ্মীপুর", "নোয়াখালী", "ফেনী", "চট্টগ্রাম"],
    ["ঢাকা", "টাঙ্গাইল", "সিরাজগঞ্জ", "নাটোর", "পুঠিয়া", "রাজশাহী", "চাঁপাইনবাবগঞ্জ"],
    ["ঢাকা", "নরসিংদী", "ব্রাহ্মণবাড়িয়া", "হবিগঞ্জ", "শ্রীমঙ্গল", "মৌলভীবাজার", "সিলেট", "জাফলং"],
    ["ঢাকা", "গাজীপুর", "টাঙ্গাইল", "বগুড়া", "মহাস্থানগড়", "রংপুর", "দিনাজপুর", "পঞ্চগড়", "তেঁতুলিয়া"],
    ["ঢাকা", "ফরিদপুর", "মাগুরা", "ঝিনাইদহ", "যশোর", "খুলনা", "বাগেরহাট", "মোংলা", "সুন্দরবন"],
    ["ঢাকা", "মুন্সীগঞ্জ", "মাদারীপুর", "বরিশাল", "ঝালকাঠি", "পিরোজপুর", "বাগেরহাট", "খুলনা"],
    ["চট্টগ্রাম", "পটিয়া", "বান্দরবান", "মেঘলা", "নীলাচল", "স্বর্ণমন্দির"],
    ["ঢাকা", "কুমিল্লা", "চট্টগ্রাম", "রাঙ্গামাটি", "খাগড়াছড়ি", "রিসাং ঝর্ণা"],
    ["ঢাকা", "গাজীপুর", "ভালুকা", "ময়মনসিংহ", "নেত্রকোণা", "দুর্গাপুর", "বিরিশিরি"]
  ];

  // স্টপেজে নামলে কী কী দেখার আছে — সাইটের নিজের দর্শনীয়-স্থান পোস্ট থেকে
  var STOP_INFO = {"ঢাকা": {"d": "ঢাকা", "s": "dhaka", "p": [["আহসান মঞ্জিল", "ahsan-manzil"], ["জাতীয় জাদুঘর শাহবাগ", "national-museum-dhaka"], ["জাতীয় সংসদ ভবন", "jatiya-sangsad-bhaban"], ["লালবাগ কেল্লা", "lalbagh-fort"]]}, "সোনারগাঁও": {"d": "নারায়ণগঞ্জ", "s": "narayanganj", "p": [["সোনারগাঁও ও পানাম নগর", "sonargaon-panam-nagar"], ["নারায়ণগঞ্জ জেলার পার্ক ও বিনোদন কেন্দ্র", "narayanganj-parks"], ["বাংলাদেশ লোক ও কারুশিল্প জাদুঘর", "folk-arts-museum-sonargaon"], ["বাংলার তাজমহল", "banglar-tajmahal"]]}, "কুমিল্লা": {"d": "কুমিল্লা", "s": "cumilla", "p": [["কুমিল্লা ওয়ার সেমেট্রি (ময়নামতি)", "cumilla-war-cemetery"], ["ময়নামতি শালবন বিহার", "shalban-vihara-moynamoti"], ["কুমিল্লার পার্কসমূহ", "cumilla-parks"], ["ধর্মসাগর দীঘি", "dharmasagar-dighi"]]}, "ফেনী": {"d": "ফেনী", "s": "feni", "p": [["মুহুরী প্রজেক্ট", "muhuri-project-feni"], ["ফেনীর পার্কসমূহ", "feni-parks"], ["বিজয় সিংহ দীঘি", "bijoy-singh-dighi-feni"], ["রাজাঝির দীঘি", "rajajhir-dighi-feni"]]}, "চট্টগ্রাম": {"d": "চট্টগ্রাম", "s": "chattogram", "p": [["পতেঙ্গা সমুদ্র সৈকত", "patenga-sea-beach"], ["চট্টগ্রামের পার্কসমূহ", "chattogram-parks"], ["ফয়'স লেক", "foys-lake"], ["চন্দ্রনাথ পাহাড় ও মন্দির", "chandranath-hill-sitakunda"]]}, "চকরিয়া": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"], ["সেন্ট মার্টিন দ্বীপ", "saint-martin-island"], ["ইনানী সৈকত", "inani-beach"], ["কক্সবাজারের পার্কসমূহ", "coxs-bazar-parks"]]}, "কক্সবাজার": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"], ["ইনানী সৈকত", "inani-beach"], ["কক্সবাজারের পার্কসমূহ", "coxs-bazar-parks"], ["মহেশখালী দ্বীপ", "maheshkhali-island"]]}, "ইনানী": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["ইনানী সৈকত", "inani-beach"], ["মেরিন ড্রাইভ", "marine-drive-coxs-bazar"], ["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"], ["সেন্ট মার্টিন দ্বীপ", "saint-martin-island"]]}, "সেন্ট মার্টিন": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["সেন্ট মার্টিন দ্বীপ", "saint-martin-island"], ["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"], ["ইনানী সৈকত", "inani-beach"], ["কক্সবাজারের পার্কসমূহ", "coxs-bazar-parks"]]}, "রাঙ্গামাটি": {"d": "রাঙ্গামাটি", "s": "rangamati", "p": [["কাপ্তাই লেক", "kaptai-lake-rangamati"], ["রাঙ্গামাটির ঝুলন্ত সেতু", "rangamati-hanging-bridge"], ["রাঙ্গামাটির পার্কসমূহ", "rangamati-parks"], ["রাজবন বিহার", "rajban-bihar-rangamati"]]}, "খাগড়াছড়ি": {"d": "খাগড়াছড়ি", "s": "khagrachhari", "p": [["আলুটিলা গুহা", "alutila-cave-khagrachhari"], ["খাগড়াছড়ির পার্কসমূহ", "khagrachhari-parks"], ["মায়াবিনী লেক", "mayabini-lake-khagrachhari"], ["রিসাং ঝর্ণা", "risang-waterfall-khagrachhari"]]}, "বান্দরবান": {"d": "বান্দরবান", "s": "bandarban", "p": [["নীলাচল", "nilachal-bandarban"], ["মেঘলা পর্যটন কেন্দ্র", "meghla-bandarban"], ["স্বর্ণমন্দির (বুদ্ধ ধাতু জাদি)", "buddha-dhatu-jadi-bandarban"], ["বান্দরবানের পার্কসমূহ", "bandarban-parks"]]}, "মেঘলা": {"d": "বান্দরবান", "s": "bandarban", "p": [["নীলাচল", "nilachal-bandarban"], ["মেঘলা পর্যটন কেন্দ্র", "meghla-bandarban"], ["স্বর্ণমন্দির (বুদ্ধ ধাতু জাদি)", "buddha-dhatu-jadi-bandarban"], ["বান্দরবানের পার্কসমূহ", "bandarban-parks"]]}, "নীলাচল": {"d": "বান্দরবান", "s": "bandarban", "p": [["নীলাচল", "nilachal-bandarban"], ["মেঘলা পর্যটন কেন্দ্র", "meghla-bandarban"], ["স্বর্ণমন্দির (বুদ্ধ ধাতু জাদি)", "buddha-dhatu-jadi-bandarban"], ["বান্দরবানের পার্কসমূহ", "bandarban-parks"]]}, "নরসিংদী": {"d": "নরসিংদী", "s": "narsingdi", "p": [["উয়ারী-বটেশ্বর", "wari-bateshwar"], ["ড্রিম হলিডে পার্ক", "dream-holiday-park"], ["নরসিংদী জেলার পার্ক ও বিনোদন কেন্দ্র", "narsingdi-parks"]]}, "ব্রাহ্মণবাড়িয়া": {"d": "ব্রাহ্মণবাড়িয়া", "s": "brahmanbaria", "p": [["কালভৈরব মন্দির", "kalbhairab-mondir-brahmanbaria"], ["তিতাস নদী", "titas-nodi-brahmanbaria"], ["আখাউড়া স্থলবন্দর এলাকা", "akhaura-stholbondor"], ["ব্রাহ্মণবাড়িয়ার পার্কসমূহ", "brahmanbaria-parks"]]}, "হবিগঞ্জ": {"d": "হবিগঞ্জ", "s": "habiganj", "p": [["সাতছড়ি জাতীয় উদ্যান", "satchari-habiganj"], ["তেলিয়াপাড়া চা বাগান ও মুক্তিযুদ্ধ স্মৃতি", "teliapara-habiganj"], ["রেমা-কালেঙ্গা বন্যপ্রাণী অভয়ারণ্য", "rema-kalenga-habiganj"], ["হবিগঞ্জের পার্ক ও বন", "habiganj-parks"]]}, "শ্রীমঙ্গল": {"d": "মৌলভীবাজার", "s": "moulvibazar", "p": [["লাউয়াছড়া জাতীয় উদ্যান", "lawachara-sreemangal"], ["শ্রীমঙ্গলের চা বাগান", "sreemangal-tea-garden"], ["মাধবকুণ্ড জলপ্রপাত", "madhabkunda-moulvibazar"], ["মৌলভীবাজারের পার্ক ও প্রকৃতি", "moulvibazar-parks"]]}, "মৌলভীবাজার": {"d": "মৌলভীবাজার", "s": "moulvibazar", "p": [["মাধবকুণ্ড জলপ্রপাত", "madhabkunda-moulvibazar"], ["মৌলভীবাজারের পার্ক ও প্রকৃতি", "moulvibazar-parks"], ["লাউয়াছড়া জাতীয় উদ্যান", "lawachara-sreemangal"], ["শ্রীমঙ্গলের চা বাগান", "sreemangal-tea-garden"]]}, "সিলেট": {"d": "সিলেট", "s": "sylhet", "p": [["জাফলং", "jaflong-sylhet"], ["ভোলাগঞ্জ সাদা পাথর", "bholaganj-sada-pathor"], ["রাতারগুল সোয়াম্প ফরেস্ট", "ratargul-sylhet"], ["বিছনাকান্দি", "bisnakandi-sylhet"]]}, "জাফলং": {"d": "সিলেট", "s": "sylhet", "p": [["জাফলং", "jaflong-sylhet"], ["ভোলাগঞ্জ সাদা পাথর", "bholaganj-sada-pathor"], ["রাতারগুল সোয়াম্প ফরেস্ট", "ratargul-sylhet"], ["বিছনাকান্দি", "bisnakandi-sylhet"]]}, "রাতারগুল": {"d": "সিলেট", "s": "sylhet", "p": [["রাতারগুল সোয়াম্প ফরেস্ট", "ratargul-sylhet"], ["জাফলং", "jaflong-sylhet"], ["ভোলাগঞ্জ সাদা পাথর", "bholaganj-sada-pathor"], ["বিছনাকান্দি", "bisnakandi-sylhet"]]}, "ছাতক": {"d": "সুনামগঞ্জ", "s": "sunamganj", "p": [["টাঙ্গুয়ার হাওর", "tanguar-haor-sunamganj"], ["নীলাদ্রি লেক (শহীদ সিরাজ লেক)", "niladri-lake-sunamganj"], ["বারিক্কা টিলা", "barikka-tila-sunamganj"], ["শিমুল বাগান", "shimul-bagan-sunamganj"]]}, "সুনামগঞ্জ": {"d": "সুনামগঞ্জ", "s": "sunamganj", "p": [["টাঙ্গুয়ার হাওর", "tanguar-haor-sunamganj"], ["নীলাদ্রি লেক (শহীদ সিরাজ লেক)", "niladri-lake-sunamganj"], ["বারিক্কা টিলা", "barikka-tila-sunamganj"], ["শিমুল বাগান", "shimul-bagan-sunamganj"]]}, "টাঙ্গুয়ার হাওর": {"d": "সুনামগঞ্জ", "s": "sunamganj", "p": [["টাঙ্গুয়ার হাওর", "tanguar-haor-sunamganj"], ["নীলাদ্রি লেক (শহীদ সিরাজ লেক)", "niladri-lake-sunamganj"], ["বারিক্কা টিলা", "barikka-tila-sunamganj"], ["শিমুল বাগান", "shimul-bagan-sunamganj"]]}, "গাজীপুর": {"d": "গাজীপুর", "s": "gazipur", "p": [["গাজীপুর সাফারি পার্ক (সাবেক বঙ্গবন্ধু সাফারি পার্ক)", "bangabandhu-safari-park-gazipur"], ["গাজীপুর জেলার পার্ক ও বিনোদন কেন্দ্র", "gazipur-parks"], ["নুহাশ পল্লী", "nuhash-polli"], ["ভাওয়াল জাতীয় উদ্যান", "bhawal-national-park"]]}, "টাঙ্গাইল": {"d": "টাঙ্গাইল", "s": "tangail", "p": [["আতিয়া মসজিদ", "atia-mosque"], ["টাঙ্গাইল জেলার পার্ক ও বিনোদন কেন্দ্র", "tangail-parks"], ["মধুপুর জাতীয় উদ্যান", "madhupur-national-park"], ["মহেরা জমিদার বাড়ি", "mohora-zamindar-bari"]]}, "সিরাজগঞ্জ": {"d": "সিরাজগঞ্জ", "s": "sirajganj", "p": [["যমুনা সেতু এলাকা", "jamuna-bridge-sirajganj"], ["সিরাজগঞ্জ জেলার পার্ক ও উদ্যান", "sirajganj-parks"], ["রবীন্দ্র কাছারি বাড়ি", "rabindra-kachari-bari-shahjadpur"]]}, "নাটোর": {"d": "নাটোর", "s": "natore", "p": [["উত্তরা গণভবন", "uttara-ganabhaban-natore"], ["চলনবিল", "chalan-bil-natore"], ["নাটোর জেলার পার্ক ও উদ্যান", "natore-parks"]]}, "রাজশাহী": {"d": "রাজশাহী", "s": "rajshahi", "p": [["পুঠিয়া মন্দির কমপ্লেক্স", "puthia-temple-rajshahi"], ["রাজশাহী পদ্মা পাড়", "rajshahi-padma-par"], ["বরেন্দ্র জাদুঘর", "varendra-museum-rajshahi"], ["বাঘা মসজিদ", "bagha-mosque-rajshahi"]]}, "পুঠিয়া": {"d": "রাজশাহী", "s": "rajshahi", "p": [["পুঠিয়া মন্দির কমপ্লেক্স", "puthia-temple-rajshahi"], ["রাজশাহী পদ্মা পাড়", "rajshahi-padma-par"], ["বরেন্দ্র জাদুঘর", "varendra-museum-rajshahi"], ["বাঘা মসজিদ", "bagha-mosque-rajshahi"]]}, "চাঁপাইনবাবগঞ্জ": {"d": "চাঁপাইনবাবগঞ্জ", "s": "chapainawabganj", "p": [["ছোট সোনা মসজিদ", "choto-sona-mosque-chapai"], ["চাঁপাইনবাবগঞ্জ জেলার পার্ক ও উদ্যান", "chapainawabganj-parks"], ["তাহখানা কমপ্লেক্স", "tahkhana-chapai"]]}, "ফরিদপুর": {"d": "ফরিদপুর", "s": "faridpur", "p": [["পদ্মার চর ও ধলার মোড়", "padma-char-faridpur"], ["পল্লীকবি জসীমউদ্দীনের বাড়ি", "jasimuddin-house-faridpur"], ["ফরিদপুর জেলার পার্ক ও বিনোদন কেন্দ্র", "faridpur-parks"], ["মথুরাপুর দেউল", "mathurapur-deul"]]}, "মাগুরা": {"d": "মাগুরা", "s": "magura", "p": [["রাজা সীতারাম রায়ের রাজধানী মহম্মদপুর", "sitaram-roy-palace-mohammadpur"], ["নবগঙ্গা নদী", "nabaganga-river-magura"], ["মাগুরার পার্ক ও বিনোদনকেন্দ্র", "magura-parks"]]}, "যশোর": {"d": "যশোর", "s": "jashore", "p": [["গদখালী ফুলের বাগান ও বাজার", "godkhali-flower-garden"], ["সাগরদাঁড়ি মধুপল্লী (মধুসূদন দত্তের বাড়ি)", "sagardari-madhusudan"], ["চাঁচড়া শিব মন্দির", "chanchra-shiva-temple"], ["বেনাপোল স্থলবন্দর ও সীমান্ত", "benapole-border"]]}, "খুলনা": {"d": "খুলনা", "s": "khulna", "p": [["সুন্দরবন করমজল", "sundarbans-karamjal"], ["খুলনার পার্ক ও বিনোদনকেন্দ্র", "khulna-parks"], ["গল্লামারি স্মৃতিসৌধ ও বধ্যভূমি", "gollamari-memorial-khulna"], ["রূপসা সেতু (খান জাহান আলী সেতু)", "rupsha-bridge-khulna"]]}, "বাগেরহাট": {"d": "বাগেরহাট", "s": "bagerhat", "p": [["মোংলা থেকে সুন্দরবন", "mongla-sundarbans"], ["ষাট গম্বুজ মসজিদ", "shat-gombuj-mosque"], ["কোদলা মঠ", "kodla-moth"], ["খান জাহান আলীর মাজার", "khan-jahan-ali-mazar"]]}, "মোংলা": {"d": "বাগেরহাট", "s": "bagerhat", "p": [["মোংলা থেকে সুন্দরবন", "mongla-sundarbans"], ["ষাট গম্বুজ মসজিদ", "shat-gombuj-mosque"], ["কোদলা মঠ", "kodla-moth"], ["খান জাহান আলীর মাজার", "khan-jahan-ali-mazar"]]}, "সুন্দরবন": {"d": "বাগেরহাট", "s": "bagerhat", "p": [["মোংলা থেকে সুন্দরবন", "mongla-sundarbans"], ["ষাট গম্বুজ মসজিদ", "shat-gombuj-mosque"], ["কোদলা মঠ", "kodla-moth"], ["খান জাহান আলীর মাজার", "khan-jahan-ali-mazar"]]}, "মাদারীপুর": {"d": "মাদারীপুর", "s": "madaripur", "p": [["আড়িয়াল খাঁ নদ ও চরমুগুরিয়া", "arial-khan-charmuguria"], ["মাদারীপুর জেলার পার্ক ও বিনোদন কেন্দ্র", "madaripur-parks"], ["রাজারাম মন্দির", "raja-ram-temple"], ["শকুনী লেক", "shakuni-lake"]]}, "বরিশাল": {"d": "বরিশাল", "s": "barishal", "p": [["গুঠিয়া মসজিদ (বাইতুল আমান)", "guthia-mosque"], ["দুর্গাসাগর দীঘি", "durgasagar-dighi"], ["কীর্তনখোলা নদী ও বরিশাল বিশ্ববিদ্যালয় এলাকা", "kirtankhola-river-barishal"], ["বরিশালের পার্ক ও বিনোদনকেন্দ্র", "barishal-parks"]]}, "পটুয়াখালী": {"d": "পটুয়াখালী", "s": "patuakhali", "p": [["কুয়াকাটা সমুদ্র সৈকত", "kuakata-sea-beach"], ["গঙ্গামতি বন ও লাল কাঁকড়ার চর", "gangamati-forest-kuakata"], ["পটুয়াখালীর পার্ক ও বিনোদনকেন্দ্র", "patuakhali-parks"], ["ফাতরার বন", "fatrar-forest-kuakata"]]}, "আমতলী": {"d": "বরগুনা", "s": "barguna", "p": [["তালতলী সমুদ্র সৈকত (শুভ সন্ধ্যা সৈকত)", "taltali-sea-beach"], ["হরিণঘাটা বন ও ইকোপার্ক", "haringhata-forest"], ["বরগুনার পার্ক ও বিনোদনকেন্দ্র", "barguna-parks"], ["বিবিচিনি শাহী মসজিদ", "bibichini-mosque-barguna"]]}, "কলাপাড়া": {"d": "পটুয়াখালী", "s": "patuakhali", "p": [["কুয়াকাটা সমুদ্র সৈকত", "kuakata-sea-beach"], ["গঙ্গামতি বন ও লাল কাঁকড়ার চর", "gangamati-forest-kuakata"], ["পটুয়াখালীর পার্ক ও বিনোদনকেন্দ্র", "patuakhali-parks"], ["ফাতরার বন", "fatrar-forest-kuakata"]]}, "কুয়াকাটা": {"d": "পটুয়াখালী", "s": "patuakhali", "p": [["কুয়াকাটা সমুদ্র সৈকত", "kuakata-sea-beach"], ["গঙ্গামতি বন ও লাল কাঁকড়ার চর", "gangamati-forest-kuakata"], ["পটুয়াখালীর পার্ক ও বিনোদনকেন্দ্র", "patuakhali-parks"], ["ফাতরার বন", "fatrar-forest-kuakata"]]}, "বগুড়া": {"d": "বগুড়া", "s": "bogura", "p": [["মহাস্থানগড়", "mahasthangarh-bogura"], ["বগুড়া জেলার পার্ক ও উদ্যান", "bogura-parks"], ["বেহুলার বাসর ঘর (গোকুল মেধ)", "behular-bashor-ghor-bogura"]]}, "রংপুর": {"d": "রংপুর", "s": "rangpur", "p": [["তাজহাট জমিদার বাড়ি", "tajhat-zamindar-bari"], ["কারমাইকেল কলেজ", "carmichael-college-rangpur"], ["রংপুর জেলার পার্ক ও উদ্যান", "rangpur-parks"]]}, "দিনাজপুর": {"d": "দিনাজপুর", "s": "dinajpur", "p": [["কান্তজিউ মন্দির", "kantajew-temple-dinajpur"], ["রামসাগর", "ramsagar-dinajpur"], ["দিনাজপুর জেলার পার্ক ও উদ্যান", "dinajpur-parks"], ["নয়াবাদ মসজিদ", "nayabad-mosque-dinajpur"]]}, "ঠাকুরগাঁও": {"d": "ঠাকুরগাঁও", "s": "thakurgaon", "p": [["ঠাকুরগাঁও জেলার পার্ক ও উদ্যান", "thakurgaon-parks"], ["বালিয়া মসজিদ", "balia-mosque-thakurgaon"], ["হরিপুর জমিদার বাড়ি", "haripur-zamindar-bari-thakurgaon"]]}, "পঞ্চগড়": {"d": "পঞ্চগড়", "s": "panchagarh", "p": [["তেঁতুলিয়া", "tetulia-panchagarh"], ["কাজী টি এস্টেট", "kazi-tea-estate-panchagarh"], ["পঞ্চগড় জেলার পার্ক ও উদ্যান", "panchagarh-parks"], ["বাংলাবান্ধা জিরো পয়েন্ট", "banglabandha-zero-point"]]}, "তেঁতুলিয়া": {"d": "পঞ্চগড়", "s": "panchagarh", "p": [["তেঁতুলিয়া", "tetulia-panchagarh"], ["কাজী টি এস্টেট", "kazi-tea-estate-panchagarh"], ["পঞ্চগড় জেলার পার্ক ও উদ্যান", "panchagarh-parks"], ["বাংলাবান্ধা জিরো পয়েন্ট", "banglabandha-zero-point"]]}, "বাংলাবান্ধা": {"d": "পঞ্চগড়", "s": "panchagarh", "p": [["বাংলাবান্ধা জিরো পয়েন্ট", "banglabandha-zero-point"], ["তেঁতুলিয়া", "tetulia-panchagarh"], ["কাজী টি এস্টেট", "kazi-tea-estate-panchagarh"], ["পঞ্চগড় জেলার পার্ক ও উদ্যান", "panchagarh-parks"]]}, "ভালুকা": {"d": "ময়মনসিংহ", "s": "mymensingh", "p": [["শশী লজ", "shashi-lodge-mymensingh"], ["জয়নুল আবেদিন সংগ্রহশালা", "zainul-abedin-sangrahashala"], ["ব্রহ্মপুত্র নদের পাড় ও জয়নুল আবেদিন পার্ক", "brahmaputra-riverbank-zainul-park"], ["ময়মনসিংহ জেলার পার্ক ও উদ্যান", "mymensingh-parks"]]}, "ত্রিশাল": {"d": "ময়মনসিংহ", "s": "mymensingh", "p": [["শশী লজ", "shashi-lodge-mymensingh"], ["জয়নুল আবেদিন সংগ্রহশালা", "zainul-abedin-sangrahashala"], ["ব্রহ্মপুত্র নদের পাড় ও জয়নুল আবেদিন পার্ক", "brahmaputra-riverbank-zainul-park"], ["ময়মনসিংহ জেলার পার্ক ও উদ্যান", "mymensingh-parks"]]}, "ময়মনসিংহ": {"d": "ময়মনসিংহ", "s": "mymensingh", "p": [["শশী লজ", "shashi-lodge-mymensingh"], ["জয়নুল আবেদিন সংগ্রহশালা", "zainul-abedin-sangrahashala"], ["ব্রহ্মপুত্র নদের পাড় ও জয়নুল আবেদিন পার্ক", "brahmaputra-riverbank-zainul-park"], ["ময়মনসিংহ জেলার পার্ক ও উদ্যান", "mymensingh-parks"]]}, "নেত্রকোণা": {"d": "নেত্রকোণা", "s": "netrokona", "p": [["বিরিশিরি চীনামাটির পাহাড়", "birishiri-china-clay-hills"], ["সুসং দুর্গাপুর", "susang-durgapur"], ["নেত্রকোনা জেলার পার্ক ও উদ্যান", "netrokona-parks"]]}, "দুর্গাপুর": {"d": "নেত্রকোণা", "s": "netrokona", "p": [["সুসং দুর্গাপুর", "susang-durgapur"], ["বিরিশিরি চীনামাটির পাহাড়", "birishiri-china-clay-hills"], ["নেত্রকোনা জেলার পার্ক ও উদ্যান", "netrokona-parks"]]}, "বিরিশিরি": {"d": "নেত্রকোণা", "s": "netrokona", "p": [["বিরিশিরি চীনামাটির পাহাড়", "birishiri-china-clay-hills"], ["নেত্রকোনা জেলার পার্ক ও উদ্যান", "netrokona-parks"], ["সুসং দুর্গাপুর", "susang-durgapur"]]}, "পটিয়া": {"d": "চট্টগ্রাম", "s": "chattogram", "p": [["পতেঙ্গা সমুদ্র সৈকত", "patenga-sea-beach"], ["চট্টগ্রামের পার্কসমূহ", "chattogram-parks"], ["চন্দ্রনাথ পাহাড় ও মন্দির", "chandranath-hill-sitakunda"], ["ফয়'স লেক", "foys-lake"]]}, "রামু": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["রামু বৌদ্ধ বিহার", "ramu-buddhist-temple"], ["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"], ["সেন্ট মার্টিন দ্বীপ", "saint-martin-island"], ["ইনানী সৈকত", "inani-beach"]]}, "হিমছড়ি": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["কক্সবাজারের পার্কসমূহ", "coxs-bazar-parks"], ["মেরিন ড্রাইভ", "marine-drive-coxs-bazar"], ["হিমছড়ি", "himchhari"], ["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"]]}, "টেকনাফ": {"d": "কক্সবাজার", "s": "coxs-bazar", "p": [["মেরিন ড্রাইভ", "marine-drive-coxs-bazar"], ["কক্সবাজার সমুদ্র সৈকত", "coxs-bazar-sea-beach"], ["সেন্ট মার্টিন দ্বীপ", "saint-martin-island"], ["ইনানী সৈকত", "inani-beach"]]}, "গাইবান্ধা": {"d": "গাইবান্ধা", "s": "gaibandha", "p": [["গাইবান্ধা জেলার পার্ক ও উদ্যান", "gaibandha-parks"], ["ফ্রেন্ডশিপ সেন্টার", "friendship-centre-gaibandha"], ["বালাসী ঘাট", "balasi-ghat-gaibandha"]]}, "লালমনিরহাট": {"d": "লালমনিরহাট", "s": "lalmonirhat", "p": [["তিস্তা ব্যারেজ", "teesta-barrage-lalmonirhat"], ["কাকিনা জমিদার বাড়ি", "kakina-zamindar-house"], ["লালমনিরহাট জেলার পার্ক ও উদ্যান", "lalmonirhat-parks"]]}, "কুড়িগ্রাম": {"d": "কুড়িগ্রাম", "s": "kurigram", "p": [["কুড়িগ্রাম জেলার পার্ক ও উদ্যান", "kurigram-parks"], ["চান্দামারী মসজিদ", "chandamari-mosque-kurigram"], ["ধরলা সেতু ও ধরলার চর", "dharla-bridge-kurigram"]]}, "চিলমারী": {"d": "কুড়িগ্রাম", "s": "kurigram", "p": [["কুড়িগ্রাম জেলার পার্ক ও উদ্যান", "kurigram-parks"], ["চান্দামারী মসজিদ", "chandamari-mosque-kurigram"], ["ধরলা সেতু ও ধরলার চর", "dharla-bridge-kurigram"]]}, "ঝিনাইদহ": {"d": "ঝিনাইদহ", "s": "jhenaidah", "p": [["বারোবাজার", "baro-bazar"], ["ঝিনাইদহের পার্ক ও বিনোদনকেন্দ্র", "jhenaidah-parks"], ["নলডাঙ্গা রাজবাড়ি ও মন্দির কমপ্লেক্স", "naldanga-rajbari"], ["মিয়ার দালান", "miar-dalan"]]}, "বেনাপোল": {"d": "যশোর", "s": "jashore", "p": [["বেনাপোল স্থলবন্দর ও সীমান্ত", "benapole-border"], ["গদখালী ফুলের বাগান ও বাজার", "godkhali-flower-garden"], ["সাগরদাঁড়ি মধুপল্লী (মধুসূদন দত্তের বাড়ি)", "sagardari-madhusudan"], ["চাঁচড়া শিব মন্দির", "chanchra-shiva-temple"]]}, "সাতক্ষীরা": {"d": "সাতক্ষীরা", "s": "satkhira", "p": [["কলাগাছিয়া ইকো ট্যুরিজম কেন্দ্র", "kalagachia-eco-tourism"], ["দেবহাটা টাউন শ্রীপুর জমিদার বাড়ি", "debhata-zamindar-house"], ["মোজাফফর গার্ডেন", "mozaffar-garden"], ["সাতক্ষীরার পার্ক ও বিনোদনকেন্দ্র", "satkhira-parks"]]}, "শ্যামনগর": {"d": "সাতক্ষীরা", "s": "satkhira", "p": [["কলাগাছিয়া ইকো ট্যুরিজম কেন্দ্র", "kalagachia-eco-tourism"], ["দেবহাটা টাউন শ্রীপুর জমিদার বাড়ি", "debhata-zamindar-house"], ["মোজাফফর গার্ডেন", "mozaffar-garden"], ["সাতক্ষীরার পার্ক ও বিনোদনকেন্দ্র", "satkhira-parks"]]}, "মুন্সীগঞ্জ": {"d": "মুন্সীগঞ্জ", "s": "munshiganj", "p": [["মাওয়া ও পদ্মা সেতু", "mawa-padma-bridge"], ["ইদ্রাকপুর কেল্লা", "idrakpur-fort"], ["বাবা আদম মসজিদ", "baba-adam-mosque"], ["মুন্সীগঞ্জ জেলার পার্ক ও বিনোদন কেন্দ্র", "munshiganj-parks"]]}, "ঝালকাঠি": {"d": "ঝালকাঠি", "s": "jhalokathi", "p": [["ভিমরুলি ভাসমান পেয়ারা বাজার", "bhimruli-floating-guava-market"], ["কীর্তিপাশা জমিদার বাড়ি", "kirtipasha-zamindar-bari"], ["গাবখান সেতু", "gabkhan-bridge"], ["ঝালকাঠির পার্ক ও বিনোদনকেন্দ্র", "jhalokathi-parks"]]}, "পিরোজপুর": {"d": "পিরোজপুর", "s": "pirojpur", "p": [["কুড়িয়ানা পেয়ারা বাগান", "kuriana-guava-garden"], ["পিরোজপুরের পার্ক ও বিনোদনকেন্দ্র", "pirojpur-parks"], ["রায়েরকাঠি জমিদার বাড়ি", "rayerkathi-zamindar-bari"], ["হুলারহাট", "hularhat"]]}, "মহাস্থানগড়": {"d": "বগুড়া", "s": "bogura", "p": [["মহাস্থানগড়", "mahasthangarh-bogura"], ["বগুড়া জেলার পার্ক ও উদ্যান", "bogura-parks"], ["বেহুলার বাসর ঘর (গোকুল মেধ)", "behular-bashor-ghor-bogura"]]}, "জয়পুরহাট": {"d": "জয়পুরহাট", "s": "joypurhat", "p": [["জয়পুরহাট জেলার পার্ক ও উদ্যান", "joypurhat-parks"], ["নান্দাইল দিঘি", "nandail-dighi-joypurhat"], ["পাথরঘাটা", "patharghata-joypurhat"]]}, "নওগাঁ": {"d": "নওগাঁ", "s": "naogaon", "p": [["পাহাড়পুর সোমপুর মহাবিহার", "paharpur-somapura-naogaon"], ["কুসুম্বা মসজিদ", "kusumba-mosque-naogaon"], ["নওগাঁ জেলার পার্ক ও উদ্যান", "naogaon-parks"]]}, "পাহাড়পুর": {"d": "নওগাঁ", "s": "naogaon", "p": [["পাহাড়পুর সোমপুর মহাবিহার", "paharpur-somapura-naogaon"], ["কুসুম্বা মসজিদ", "kusumba-mosque-naogaon"], ["নওগাঁ জেলার পার্ক ও উদ্যান", "naogaon-parks"]]}, "চাঁদপুর": {"d": "চাঁদপুর", "s": "chandpur", "p": [["চাঁদপুর ইলিশের মাছঘাট", "chandpur-ilish-machghat"], ["তিন নদীর মোহনা", "tin-nodir-mohona-chandpur"], ["মেঘনা চর (মিনি কক্সবাজার)", "meghna-char-mini-coxs-bazar"], ["চাঁদপুরের পার্কসমূহ", "chandpur-parks"]]}, "লক্ষ্মীপুর": {"d": "লক্ষ্মীপুর", "s": "lakshmipur", "p": [["রামগতির মেঘনা পাড়", "ramgati-meghna-lakshmipur"], ["খোয়াসাগর দীঘি", "khoasagar-dighi-lakshmipur"], ["দালাল বাজার জমিদার বাড়ি", "dalal-bazar-zamindar-bari"], ["লক্ষ্মীপুরের পার্কসমূহ", "lakshmipur-parks"]]}, "নোয়াখালী": {"d": "নোয়াখালী", "s": "noakhali", "p": [["নিঝুম দ্বীপ", "nijhum-dwip"], ["গান্ধী আশ্রম", "gandhi-ashram-jayag"], ["নোয়াখালীর পার্কসমূহ", "noakhali-parks"], ["হাতিয়া দ্বীপ", "hatiya-island"]]}, "স্বর্ণমন্দির": {"d": "বান্দরবান", "s": "bandarban", "p": [["নীলাচল", "nilachal-bandarban"], ["মেঘলা পর্যটন কেন্দ্র", "meghla-bandarban"], ["স্বর্ণমন্দির (বুদ্ধ ধাতু জাদি)", "buddha-dhatu-jadi-bandarban"], ["বান্দরবানের পার্কসমূহ", "bandarban-parks"]]}, "কাপ্তাই লেক": {"d": "রাঙ্গামাটি", "s": "rangamati", "p": [["কাপ্তাই লেক", "kaptai-lake-rangamati"], ["রাঙ্গামাটির ঝুলন্ত সেতু", "rangamati-hanging-bridge"], ["রাঙ্গামাটির পার্কসমূহ", "rangamati-parks"], ["রাজবন বিহার", "rajban-bihar-rangamati"]]}, "আলুটিলা": {"d": "খাগড়াছড়ি", "s": "khagrachhari", "p": [["আলুটিলা গুহা", "alutila-cave-khagrachhari"], ["খাগড়াছড়ির পার্কসমূহ", "khagrachhari-parks"], ["মায়াবিনী লেক", "mayabini-lake-khagrachhari"], ["রিসাং ঝর্ণা", "risang-waterfall-khagrachhari"]]}, "রিসাং ঝর্ণা": {"d": "খাগড়াছড়ি", "s": "khagrachhari", "p": [["আলুটিলা গুহা", "alutila-cave-khagrachhari"], ["খাগড়াছড়ির পার্কসমূহ", "khagrachhari-parks"], ["মায়াবিনী লেক", "mayabini-lake-khagrachhari"], ["রিসাং ঝর্ণা", "risang-waterfall-khagrachhari"]]}};
  var SITE_BASE = "";
  try { SITE_BASE = document.currentScript.src.replace(/js\/footer-bus(\.min)?\.js.*$/, ""); } catch (e) {}
  var busPaused = false;
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  var popup = null, backdrop = null;
  function closePopup(){
    if (popup) popup.remove(); if (backdrop) backdrop.remove();
    popup = backdrop = null; busPaused = false;
    document.removeEventListener("keydown", onPopupKey);
  }
  function onPopupKey(e){ if (e.key === "Escape") closePopup(); }
  function openPopup(name){
    var info = STOP_INFO[name]; if (!info) return;
    closePopup(); busPaused = true;
    backdrop = document.createElement("div"); backdrop.className = "route-stop-backdrop";
    backdrop.addEventListener("click", closePopup);
    popup = document.createElement("div"); popup.className = "route-stop-popup";
    popup.setAttribute("role", "dialog"); popup.setAttribute("aria-modal", "false");
    popup.setAttribute("aria-label", IS_EN ? "What to see if you get off at " + disp(name) : name + " স্টপেজে নামলে কী কী দেখবেন");
    var places = info.p.map(function (pl) {
      return '<li><a href="' + SITE_BASE + (IS_EN ? 'en/posts/' : 'posts/') + pl[1] + '">📍 ' + esc(IS_EN ? slugName(pl[1]) : pl[0]) + '</a></li>';
    }).join("");
    popup.innerHTML =
       '<button type="button" class="route-stop-popup-close" aria-label="' + (IS_EN ? 'Close' : 'বন্ধ করুন') + '">✕</button>' +
       '<p class="route-stop-popup-kicker">🚏 ' + (IS_EN ? 'If you get off at ' + esc(disp(name)) : esc(name) + ' স্টপেজে নামলে') + '</p>' +
       '<h3>' + (IS_EN ? 'What to see' : 'কী কী দেখবেন') + '</h3>' +
      (places ? '<ul>' + places + '</ul>' : '') +
      '<p class="route-stop-popup-links">' +
       '<a href="' + SITE_BASE + (IS_EN ? 'en/districts/' : 'districts/') + info.s + '">🧭 ' + (IS_EN ? esc(slugName(info.s)) + ' District Guide' : esc(info.d) + ' জেলা গাইড') + '</a>' +
       '<a href="' + SITE_BASE + (IS_EN ? 'en/posts/' : 'posts/') + info.s + '-hotels">🏨 ' + (IS_EN ? 'Hotels & Resorts' : 'হোটেল ও রিসোর্ট') + '</a></p>';
    document.body.appendChild(backdrop); document.body.appendChild(popup);
    popup.querySelector(".route-stop-popup-close").addEventListener("click", closePopup);
    document.addEventListener("keydown", onPopupKey);
    popup.querySelector(".route-stop-popup-close").focus();
  }

  // ---- এলাকাভিত্তিক দৃশ্য: যে এলাকায় বাস থামে, পেছনের দৃশ্য সেই এলাকার মতো ----
  // (নাটোরে পাহাড় নেই, পুঠিয়ায় সমুদ্র নেই — দৃশ্য এলাকার সঙ্গে মিলিয়ে)
  var THEME_OF = {
    "ঢাকা": "city", "সোনারগাঁও": "heritage", "কুমিল্লা": "flat", "ফেনী": "flat",
    "চট্টগ্রাম": "city", "চকরিয়া": "flat", "কক্সবাজার": "sea", "ইনানী": "sea",
    "সেন্ট মার্টিন": "sea", "রাঙ্গামাটি": "lake", "খাগড়াছড়ি": "hills", "আলুটিলা": "hills", "রিসাং ঝর্ণা": "hills",
    "কাপ্তাই লেক": "lake", "বান্দরবান": "hills", "মেঘলা": "hills", "নীলাচল": "hills",
    "স্বর্ণমন্দির": "hills", "নরসিংদী": "flat", "ব্রাহ্মণবাড়িয়া": "river", "হবিগঞ্জ": "forest",
    "শ্রীমঙ্গল": "tea", "মৌলভীবাজার": "tea", "সিলেট": "tea", "জাফলং": "river",
    "রাতারগুল": "forest", "ছাতক": "haor", "সুনামগঞ্জ": "haor", "টাঙ্গুয়ার হাওর": "haor",
    "গাজীপুর": "forest", "টাঙ্গাইল": "pineapple", "সিরাজগঞ্জ": "river", "নাটোর": "flat",
    "রাজশাহী": "mango", "পুঠিয়া": "heritage", "চাঁপাইনবাবগঞ্জ": "mango",
    "ফরিদপুর": "river", "মাগুরা": "flat", "যশোর": "flower", "খুলনা": "river",
    "বাগেরহাট": "mangrove", "মোংলা": "mangrove", "সুন্দরবন": "mangrove",
    "মাদারীপুর": "river", "বরিশাল": "river", "পটুয়াখালী": "river", "আমতলী": "sea",
    "কলাপাড়া": "sea", "কুয়াকাটা": "sea", "বগুড়া": "flat", "রংপুর": "flat",
    "দিনাজপুর": "heritage", "ঠাকুরগাঁও": "flat", "পঞ্চগড়": "tea", "তেঁতুলিয়া": "tea",
    "বাংলাবান্ধা": "tea", "ভালুকা": "forest", "ত্রিশাল": "flat", "ময়মনসিংহ": "river",
    "নেত্রকোণা": "haor", "দুর্গাপুর": "haor", "বিরিশিরি": "hills", "পটিয়া": "flat",
    "রামু": "flat", "হিমছড়ি": "sea", "টেকনাফ": "sea", "গাইবান্ধা": "river",
    "লালমনিরহাট": "flat", "কুড়িগ্রাম": "river", "চিলমারী": "river", "ঝিনাইদহ": "flat",
    "বেনাপোল": "flat", "সাতক্ষীরা": "mangrove", "শ্যামনগর": "mangrove",
    "মুন্সীগঞ্জ": "river", "ঝালকাঠি": "guava", "পিরোজপুর": "guava",
    "মহাস্থানগড়": "heritage", "জয়পুরহাট": "flat", "নওগাঁ": "heritage",
    "পাহাড়পুর": "heritage", "চাঁদপুর": "river", "লক্ষ্মীপুর": "river", "নোয়াখালী": "river"
  };
  function trees(xs, y, s, fill) {
    return xs.map(function (x) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
        '<rect x="-3" y="-34" width="6" height="34" fill="#072343"/>' +
        '<circle cx="0" cy="-52" r="26" fill="' + fill + '"/>' +
        '<circle cx="-20" cy="-38" r="18" fill="' + fill + '" opacity=".85"/>' +
        '<circle cx="20" cy="-38" r="18" fill="' + fill + '" opacity=".85"/></g>';
    }).join("");
  }
  // রাস্তার বাঁক এলাকা অনুযায়ী: পাহাড়ে বেশি বাঁক ও ওঠানামা, সমতলে প্রায় সোজা
  var ROAD_AMP = { hills: .105, tea: .055, pineapple: .045, sea: .04, haor: .035,
    lake: .035, river: .035, mangrove: .04, forest: .045, heritage: .03,
    flower: .03, guava: .03, mango: .03, flat: .018, city: .006 };
  function roadY(key, f) {
    var amp = ROAD_AMP[key] != null ? ROAD_AMP[key] : .03;
    var freq = key === "hills" ? 2.3 : (key === "city" ? .8 : 1.45);
    var climb = key === "hills" ? .055 : (key === "tea" ? .02 : 0);
    return .885 - amp * Math.sin(f * Math.PI * 2 * freq + .6) - climb * Math.sin(f * Math.PI);
  }
  function roadAngle(key, f, aspect) {
    var d = (roadY(key, Math.min(1, f + .01)) - roadY(key, Math.max(0, f - .01))) / .02;
    return Math.atan(d / (aspect || 4.8)) * 180 / Math.PI;
  }
  function roadPath(key) {
    var d = "";
    for (var i = 0; i <= 60; i++) {
      var f = i / 60;
      d += (i ? " L" : "M") + (f * 1440).toFixed(1) + " " + (roadY(key, f) * 300).toFixed(1);
    }
    return d;
  }
  function themeArt(key) {
    var sky = '<defs><linearGradient id="fjSky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#eef5fe"/><stop offset=".6" stop-color="#afd2f9"/>' +
      '<stop offset="1" stop-color="#7db5f4"/></linearGradient></defs>' +
      '<rect width="1440" height="300" fill="url(#fjSky)"/>' +
      '<circle cx="1240" cy="52" r="70" fill="#42a5f5" opacity=".28"/>' +
      '<circle cx="1240" cy="52" r="36" fill="#0d47a1"/>' +
      '<g fill="#fff" opacity=".75"><ellipse cx="260" cy="46" rx="90" ry="15"/>' +
      '<ellipse cx="720" cy="36" rx="105" ry="14"/><ellipse cx="1020" cy="70" rx="70" ry="12"/></g>' +
      '<g stroke="#12437c" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7">' +
      '<path d="M430 62q9-9 18 0q9-9 18 0M520 84q7-7 14 0q7-7 14 0"/></g>';
    var ground = '<path d="M0 226 Q360 204 720 220 T1440 214 L1440 300 L0 300Z" fill="#1169ce"/>' +
      '<path d="M0 244 Q400 226 800 240 T1440 236 L1440 300 L0 300Z" fill="#0e4c92"/>';
    var art = "";
    if (key === "hills") {
      art = '<path d="M0 230 L170 78 L320 190 L480 52 L650 196 L820 70 L990 200 L1150 60 L1300 186 L1440 96 L1440 300 L0 300Z" fill="#57534e"/>' +
        '<path d="M480 52 L530 96 L480 84 L436 98Z M1150 60 L1196 102 L1150 90 L1110 104Z" fill="#eef5fe"/>' +
        '<path d="M0 252 L210 138 L390 232 L580 126 L770 238 L960 134 L1140 240 L1310 150 L1440 226 L1440 300 L0 300Z" fill="#292524"/>' +
        '<path d="M250 150 q10 46-4 84 l30 0 q-10-40-4-84Z" fill="#fff" opacity=".92"/>' +
        trees([120, 700, 1080, 1360], 252, 0.8, "#0f4078");
    } else if (key === "sea") {
      art = '<rect y="168" width="1440" height="86" fill="#0a3a85"/>' +
        '<rect y="168" width="1440" height="10" fill="#42a5f5" opacity=".8"/>' +
        '<g stroke="#eef5fe" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8">' +
        '<path d="M60 202q40-14 80 0t80 0M420 222q40-14 80 0t80 0M820 200q40-14 80 0t80 0M1140 224q40-14 80 0t80 0"/></g>' +
        '<path d="M0 252 Q480 232 960 246 T1440 242 L1440 300 L0 300Z" fill="#3189ee"/>' +
        '<g><path d="M1180 250l10-96h20l10 96Z" fill="#fff"/><path d="M1185 214h30l3 17h-36ZM1190 182h20l2 15h-24Z" fill="#0d47a1"/>' +
        '<rect x="1192" y="142" width="16" height="14" fill="#141414"/>' +
        '<path d="M1196 148 L1040 116 l10 44Z" fill="#42a5f5" opacity=".35"/></g>' +
        '<g><path d="M330 214l86 0-18 20h-50Z" fill="#141414"/><path d="M372 214v-56l40 56Z" fill="#42a5f5"/>' +
        '<path d="M368 214v-44l-28 44Z" fill="#fff"/></g>' +
        trees([90, 1330], 258, 0.9, "#0e4c92");
    } else if (key === "tea") {
      art = '<path d="M0 226 Q300 168 640 196 T1440 186 L1440 300 L0 300Z" fill="#0e59af"/>' +
        '<g fill="none" stroke="#0f4078" stroke-width="7" opacity=".75">' +
        '<path d="M-20 238 Q360 188 740 214 T1460 204"/><path d="M-20 262 Q360 216 740 240 T1460 230"/>' +
        '<path d="M-20 288 Q360 246 740 268 T1460 258"/></g>' +
        '<g fill="#1479ec"><circle cx="240" cy="216" r="7"/><circle cx="560" cy="202" r="7"/>' +
        '<circle cx="900" cy="210" r="7"/><circle cx="1220" cy="198" r="7"/></g>' +
        trees([140, 1300], 232, 1, "#0f4078");
    } else if (key === "pineapple") {
      var pines = [140, 330, 520, 710, 900, 1090, 1280].map(function (x, i) {
        var y = 246 + (i % 2) * 14;
        return '<g transform="translate(' + x + ' ' + y + ')">' +
          '<path d="M0-58 L-22-96 M0-58 L0-104 M0-58 L22-96 M0-58 L-36-84 M0-58 L36-84" stroke="#0e4c92" stroke-width="7" stroke-linecap="round"/>' +
          '<ellipse cx="0" cy="-30" rx="24" ry="32" fill="#1479ec"/>' +
          '<path d="M-20-44 L20-18 M-22-28 L18-54 M-12-58 L-12-4 M10-58 L10-4" stroke="#0e59af" stroke-width="3"/></g>';
      }).join("");
      art = ground + pines + trees([60, 1380], 240, 0.9, "#0f4078");
    } else if (key === "mango") {
      var mangoes = [200, 480, 760, 1040, 1300].map(function (x) {
        return '<g transform="translate(' + x + ' 250)"><rect x="-5" y="-52" width="10" height="52" fill="#072343"/>' +
          '<circle cx="0" cy="-86" r="46" fill="#0e4c92"/><circle cx="-38" cy="-64" r="32" fill="#0e59af"/>' +
          '<circle cx="38" cy="-64" r="32" fill="#0e59af"/>' +
          '<g fill="#42a5f5"><circle cx="-24" cy="-78" r="7"/><circle cx="14" cy="-96" r="7"/>' +
          '<circle cx="30" cy="-62" r="7"/><circle cx="-6" cy="-56" r="7"/></g></g>';
      }).join("");
      art = ground + mangoes;
    } else if (key === "haor" || key === "lake" || key === "river") {
      art = '<path d="M0 214 L240 150 L430 204 L640 142 L860 206 L1080 148 L1280 202 L1440 160 L1440 300 L0 300Z" fill="#a8a29e" opacity=".55"/>' +
        '<rect y="208" width="1440" height="92" fill="#08306e"/>' +
        '<g stroke="#afd2f9" stroke-width="4" stroke-linecap="round" opacity=".75">' +
        '<path d="M90 238h110M320 258h80M700 240h120M980 260h90M1200 238h120"/></g>' +
        '<g><path d="M560 238l96 0-20 22h-56Z" fill="#141414"/><path d="M606 238v-60l44 60Z" fill="#42a5f5"/>' +
        '<path d="M602 238v-46l-30 46Z" fill="#fff"/></g>' +
        (key === "haor" ? '<g stroke="#0f4078" stroke-width="5" stroke-linecap="round">' +
          '<path d="M180 262v-44M200 262v-56M220 262v-40M1180 264v-48M1204 264v-60M1226 264v-42"/></g>' +
          '<g fill="#fff"><circle cx="200" cy="202" r="8"/><circle cx="1204" cy="200" r="8"/></g>' : "") +
        trees([80, 1360], 248, 0.9, "#0f4078");
    } else if (key === "mangrove" || key === "forest") {
      var trunks = [120, 320, 520, 720, 920, 1120, 1320].map(function (x, i) {
        var h = 92 + (i % 3) * 22;
        return '<g transform="translate(' + x + ' 258)">' +
          '<path d="M0 0 L-26 26 M0 0 L0 30 M0 0 L26 26" stroke="#072343" stroke-width="6" stroke-linecap="round"/>' +
          '<rect x="-4" y="' + (-h) + '" width="8" height="' + h + '" fill="#072343"/>' +
          '<circle cx="0" cy="' + (-h - 22) + '" r="42" fill="' + (i % 2 ? "#0e4c92" : "#0f4078") + '"/>' +
          '<circle cx="-34" cy="' + (-h - 2) + '" r="28" fill="#0e59af"/>' +
          '<circle cx="34" cy="' + (-h - 2) + '" r="28" fill="#0e59af"/></g>';
      }).join("");
      art = '<rect y="238" width="1440" height="62" fill="#12437c"/>' +
        '<g stroke="#7db5f4" stroke-width="3" stroke-linecap="round" opacity=".6">' +
        '<path d="M60 268h90M420 282h110M860 268h100M1220 284h110"/></g>' + trunks;
    } else if (key === "heritage") {
      art = ground +
        '<g><rect x="560" y="150" width="320" height="92" fill="#d6d3d1"/>' +
        '<path d="M540 150 L720 96 L900 150Z" fill="#12437c"/>' +
        '<path d="M672 242v-58a48 48 0 0 1 96 0v58Z" fill="#072343"/>' +
        '<g fill="#072343"><rect x="592" y="176" width="26" height="44" rx="12"/>' +
        '<rect x="822" y="176" width="26" height="44" rx="12"/></g>' +
        '<rect x="706" y="66" width="28" height="34" fill="#d6d3d1"/>' +
        '<path d="M700 66 L720 44 L740 66Z" fill="#0d47a1"/></g>' +
        trees([180, 380, 1060, 1260], 250, 1, "#0f4078");
    } else if (key === "flower" || key === "guava") {
      var dots = "";
      for (var i = 0; i < 46; i++) {
        var x = 40 + (i * 137) % 1360, y = 222 + (i * 29) % 52;
        dots += '<circle cx="' + x + '" cy="' + y + '" r="' + (5 + i % 4) + '" fill="' +
          (key === "flower" ? (i % 3 ? "#1565c0" : "#eef5fe") : "#42a5f5") + '"/>';
      }
      art = ground + (key === "guava" ? trees([220, 520, 820, 1120, 1340], 252, 0.95, "#0e4c92") : "") + dots;
    } else if (key === "city") {
      var buildings = [60, 210, 370, 540, 710, 880, 1050, 1220].map(function (x, i) {
        var h = 96 + (i % 4) * 30, w = 104;
        var wins = "";
        for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++)
          wins += '<rect x="' + (x + 14 + c * 30) + '" y="' + (244 - h + 16 + r * 26) +
            '" width="16" height="15" fill="#42a5f5" opacity=".9"/>';
        return '<rect x="' + x + '" y="' + (244 - h) + '" width="' + w + '" height="' + h +
          '" fill="' + (i % 2 ? "#44403c" : "#292524") + '"/>' + wins;
      }).join("");
      art = buildings + '<rect y="242" width="1440" height="58" fill="#78716c"/>';
    } else { // flat — সমতল মাঠ
      art = '<path d="M0 228 Q480 208 960 222 T1440 218 L1440 300 L0 300Z" fill="#1169ce"/>' +
        '<g stroke="#0e4c92" stroke-width="5" opacity=".65">' +
        '<path d="M120 300 L420 228 M420 300 L620 226 M760 300 L830 224 M1120 300 L1060 224"/></g>' +
        '<g><path d="M1050 238l54-34 54 34Z" fill="#12437c"/><rect x="1066" y="238" width="72" height="34" fill="#eef5fe"/>' +
        '<rect x="1092" y="248" width="20" height="24" fill="#072343"/></g>' +
        '<g fill="#3189ee"><ellipse cx="300" cy="256" rx="42" ry="20"/><ellipse cx="660" cy="248" rx="36" ry="17"/></g>' +
        trees([140, 880, 1330], 250, 0.95, "#0f4078");
    }
    var rp = roadPath(key);
    var road = '<path d="' + rp + '" fill="none" stroke="#eef5fe" stroke-width="42" ' +
      'stroke-linecap="round" opacity=".35"/>' +
      '<path d="' + rp + '" fill="none" stroke="#1c1917" stroke-width="36" stroke-linecap="round"/>' +
      '<path d="' + rp + '" fill="none" stroke="#fff" stroke-width="4" ' +
      'stroke-dasharray="34 26" opacity=".9"/>' +
      (key === "hills" ? '<path d="' + rp + '" fill="none" stroke="#42a5f5" stroke-width="3" ' +
        'stroke-dasharray="2 46" opacity=".9" transform="translate(0 -20)"/>' : '');
    return '<svg viewBox="0 0 1440 300" preserveAspectRatio="none" role="presentation">' +
      sky + art + road + '</svg>';
  }
  // ---- স্থির মেশানো প্যানোরামা (2026-12-18, ইউজারের নির্দেশ) ----
  // প্রতিটা স্টেশনের জায়গায় সেই এলাকার দর্শনীয় দৃশ্য স্থিরভাবে থাকে;
  // পুরোটা একটা লম্বা প্যানোরামা, এক দৃশ্য আরেকটার সাথে মিশে যায়,
  // সীমানা বোঝা যায় না। দৃশ্য বারবার বদলায় না — বাস রাস্তা দিয়ে চলে।
  // রুট প্রতি ঘণ্টায় বদলায়, প্রতিটা রুটেই এই ধরন।
  function cloud(x, y, sc, op) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')" fill="#fff" opacity="' + op + '">' +
      '<ellipse cx="0" cy="0" rx="58" ry="16"/><ellipse cx="-34" cy="6" rx="38" ry="12"/>' +
      '<ellipse cx="36" cy="6" rx="42" ry="13"/><ellipse cx="4" cy="-12" rx="36" ry="14"/></g>';
  }
  function birds(x, y, sc) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')" stroke="#12437c" ' +
      'stroke-width="3" fill="none" stroke-linecap="round" opacity=".65">' +
      '<path d="M0 0q9-9 18 0q9-9 18 0M52 14q7-7 14 0q7-7 14 0M-46 16q6-6 12 0q6-6 12 0"/></g>';
  }
  function bushRow(xs, y) {
    return xs.map(function (x, i) {
      return '<g fill="' + (i % 2 ? "#0e59af" : "#1169ce") + '">' +
        '<ellipse cx="' + x + '" cy="' + y + '" rx="30" ry="13"/>' +
        '<ellipse cx="' + (x - 20) + '" cy="' + (y + 4) + '" rx="20" ry="10"/>' +
        '<ellipse cx="' + (x + 21) + '" cy="' + (y + 4) + '" rx="21" ry="10"/></g>';
    }).join("");
  }
  function palm(x, y, sc, flip) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -sc : sc) + ' ' + sc + ')">' +
      '<path d="M0 0 Q6-52 20-88" stroke="#072343" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<g stroke="#0e4c92" stroke-width="6" fill="none" stroke-linecap="round">' +
      '<path d="M20-88 Q-16-106-44-94M20-88 Q-6-118-34-116M20-88 Q24-120 2-128' +
      'M20-88 Q52-114 74-104M20-88 Q58-96 78-78"/></g></g>';
  }
  function pine(x, y, sc) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<rect x="-3" y="-26" width="6" height="26" fill="#072343"/>' +
      '<path d="M0-104 L24-58 L10-58 L30-22 L-30-22 L-10-58 L-24-58Z" fill="#0f4078"/></g>';
  }
  function house(x, y, sc, roof) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<rect x="-34" y="-34" width="68" height="34" fill="#eef5fe"/>' +
      '<path d="M-42-34 L0-62 L42-34Z" fill="' + (roof || "#12437c") + '"/>' +
      '<rect x="-9" y="-24" width="18" height="24" fill="#072343"/>' +
      '<rect x="-28" y="-26" width="12" height="12" fill="#42a5f5"/>' +
      '<rect x="16" y="-26" width="12" height="12" fill="#42a5f5"/></g>';
  }
  function domeBuilding(x, y, sc, body) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<rect x="-58" y="-64" width="116" height="64" fill="' + body + '"/>' +
      '<path d="M-30-64 a30 34 0 0 1 60 0Z" fill="#0d47a1"/>' +
      '<rect x="-3" y="-112" width="6" height="16" fill="#0d47a1"/>' +
      '<circle cx="0" cy="-116" r="5" fill="#42a5f5"/>' +
      '<g fill="#072343"><path d="M-14 0v-34a14 14 0 0 1 28 0V0Z"/>' +
      '<rect x="-46" y="-46" width="15" height="30" rx="7"/><rect x="31" y="-46" width="15" height="30" rx="7"/></g>' +
      '<rect x="-66" y="-70" width="132" height="8" fill="#12437c"/></g>';
  }
  function boat(x, y, sc) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">' +
      '<path d="M-46 0 L46 0 L30 18 L-30 18Z" fill="#141414"/>' +
      '<path d="M2 0v-52l36 52Z" fill="#42a5f5"/><path d="M-2 0v-40l-26 40Z" fill="#fff"/></g>';
  }
  // স্টেশনের জায়গায় সেই এলাকার দৃশ্য — cx-কে কেন্দ্র করে, পাশের দৃশ্যের
  // সাথে গাছপালা/মাঠ দিয়ে মেশানো (কোনো কাটা সীমানা নেই)
  function motif(name, cx) {
    var key = THEME_OF[name] || "flat";
    var base = 254, g = "";
    // মাটির নরম আভা — পাশের এলাকার সাথে মিশে যায়
    g += '<ellipse cx="' + cx + '" cy="248" rx="118" ry="34" fill="url(#fjGlow)"/>';
    if (name === "পঞ্চগড়" || name === "তেঁতুলিয়া" || name === "বাংলাবান্ধা") {
      g += '<path d="M' + (cx - 120) + ' 226 L' + (cx - 30) + ' 96 L' + (cx + 26) + ' 168 L' +
        (cx + 66) + ' 112 L' + (cx + 126) + ' 226Z" fill="#a8c8ef"/>' +
        '<path d="M' + (cx - 52) + ' 128 L' + (cx - 30) + ' 96 L' + (cx - 6) + ' 130 L' +
        (cx - 28) + ' 118 L' + (cx - 40) + ' 132Z" fill="#fff"/>';
    }
    if (key === "city") {
      var bw = [[-86, 118, 52], [-38, 152, 56], [16, 104, 48], [58, 136, 54]];
      g += bw.map(function (b, i) {
        var wins = "";
        for (var r = 0; r < 5; r++) for (var c = 0; c < 2; c++)
          wins += '<rect x="' + (cx + b[0] + 9 + c * 24) + '" y="' + (base - b[1] + 14 + r * 24) +
            '" width="13" height="12" fill="#42a5f5" opacity=".9"/>';
        return '<rect x="' + (cx + b[0]) + '" y="' + (base - b[1]) + '" width="' + b[2] +
          '" height="' + b[1] + '" fill="' + (i % 2 ? "#44403c" : "#292524") + '"/>' + wins;
      }).join("");
      if (name === "ঢাকা") g += domeBuilding(cx - 6, base, 0.82, "#e8dcc8");
      g += trees([cx - 104, cx + 104], base, 0.72, "#0f4078");
    } else if (key === "hills") {
      g += '<path d="M' + (cx - 128) + ' ' + base + ' L' + (cx - 58) + ' 108 L' + (cx - 8) + ' 196 L' +
        (cx + 44) + ' 92 L' + (cx + 128) + ' ' + base + 'Z" fill="#57534e"/>' +
        '<path d="M' + (cx - 128) + ' ' + base + ' L' + (cx - 40) + ' 158 L' + (cx + 22) + ' 224 L' +
        (cx + 74) + ' 150 L' + (cx + 128) + ' ' + base + 'Z" fill="#292524"/>' +
        '<path d="M' + (cx + 30) + ' 150 q8 44-2 82 l24 0 q-8-40-2-82Z" fill="#fff" opacity=".92"/>' +
        pine(cx - 92, base, 0.9) + pine(cx + 96, base, 1.05) + pine(cx - 58, base, 0.65);
      g += cloud(cx - 40, 118, 0.7, ".55") + cloud(cx + 62, 96, 0.55, ".5");
    } else if (key === "sea") {
      g += '<path d="M' + (cx - 130) + ' 206 Q' + cx + ' 192 ' + (cx + 130) + ' 206 L' +
        (cx + 130) + ' ' + base + ' L' + (cx - 130) + ' ' + base + 'Z" fill="#0a3a85"/>' +
        '<g stroke="#eef5fe" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85">' +
        '<path d="M' + (cx - 104) + ' 224q26-10 52 0t52 0M' + (cx - 30) + ' 240q26-10 52 0t52 0"/></g>' +
        boat(cx - 44, 222, 0.8) +
        '<g><path d="M' + (cx + 62) + ' ' + base + 'l8-88h17l8 88Z" fill="#fff"/>' +
        '<path d="M' + (cx + 66) + ' 216h24l2 15h-28ZM' + (cx + 70) + ' 188h16l2 13h-20Z" fill="#0d47a1"/>' +
        '<rect x="' + (cx + 72) + '" y="152" width="13" height="12" fill="#141414"/></g>' +
        palm(cx - 104, base, 0.85, false) + palm(cx + 112, base, 0.7, true);
    } else if (key === "tea") {
      g += '<path d="M' + (cx - 132) + ' ' + base + ' Q' + cx + ' 196 ' + (cx + 132) + ' ' + base + 'Z" fill="#0e59af"/>' +
        '<g fill="none" stroke="#0f4078" stroke-width="6" opacity=".8">' +
        '<path d="M' + (cx - 118) + ' 240 Q' + cx + ' 206 ' + (cx + 118) + ' 240"/>' +
        '<path d="M' + (cx - 96) + ' 252 Q' + cx + ' 224 ' + (cx + 96) + ' 252"/></g>' +
        '<g fill="#42a5f5"><circle cx="' + (cx - 62) + '" cy="228" r="6"/><circle cx="' + cx +
        '" cy="218" r="6"/><circle cx="' + (cx + 62) + '" cy="228" r="6"/></g>' +
        trees([cx - 102, cx + 104], base, 0.95, "#0f4078") + house(cx + 38, base - 6, 0.62);
    } else if (key === "forest" || key === "mangrove") {
      g += trees([cx - 104, cx - 58, cx + 60, cx + 106], base, 1.05, "#0f4078") +
        trees([cx - 82, cx + 84], base, 0.78, "#0e59af") +
        trees([cx - 20, cx + 24], base, 1.22, "#0e4c92");
      if (key === "mangrove")
        g += '<path d="M' + (cx - 120) + ' 244 Q' + cx + ' 234 ' + (cx + 120) + ' 244 L' +
          (cx + 120) + ' ' + base + ' L' + (cx - 120) + ' ' + base + 'Z" fill="#12437c" opacity=".8"/>' + boat(cx, 240, 0.62);
    } else if (key === "river" || key === "haor" || key === "lake") {
      g += '<path d="M' + (cx - 132) + ' 216 Q' + cx + ' 202 ' + (cx + 132) + ' 216 L' +
        (cx + 132) + ' ' + base + ' L' + (cx - 132) + ' ' + base + 'Z" fill="#08306e"/>' +
        '<g stroke="#afd2f9" stroke-width="4" stroke-linecap="round" opacity=".8">' +
        '<path d="M' + (cx - 96) + ' 234h64M' + (cx + 26) + ' 242h70"/></g>' +
        boat(cx - 6, 226, 0.9) +
        '<g stroke="#0f4078" stroke-width="5" stroke-linecap="round">' +
        '<path d="M' + (cx - 104) + ' 252v-40M' + (cx - 90) + ' 252v-52M' + (cx + 96) + ' 252v-44M' +
        (cx + 110) + ' 252v-56"/></g>' +
        trees([cx - 118, cx + 122], base, 0.8, "#0f4078");
      if (key === "lake")
        g += '<path d="M' + (cx - 120) + ' 214 L' + (cx - 50) + ' 140 L' + (cx + 10) + ' 200 L' +
          (cx + 62) + ' 132 L' + (cx + 122) + ' 214Z" fill="#57534e" opacity=".85"/>';
    } else if (key === "heritage") {
      if (name === "মহাস্থানগড়" || name === "বগুড়া" || name === "পাহাড়পুর" || name === "নওগাঁ") {
        g += '<path d="M' + (cx - 110) + ' ' + base + ' L' + (cx - 64) + ' 186 L' + (cx + 58) +
          ' 186 L' + (cx + 110) + ' ' + base + 'Z" fill="#78716c"/>' +
          '<g fill="#57534e"><rect x="' + (cx - 52) + '" y="196" width="30" height="20"/>' +
          '<rect x="' + (cx - 8) + '" y="188" width="36" height="28"/>' +
          '<rect x="' + (cx + 38) + '" y="200" width="26" height="16"/></g>' +
          trees([cx - 112, cx + 114], base, 0.9, "#0f4078");
      } else if (name === "দিনাজপুর") {
        g += '<g><path d="M' + (cx - 44) + ' ' + base + ' L' + (cx - 30) + ' 168 L' + cx +
          ' 116 L' + (cx + 30) + ' 168 L' + (cx + 44) + ' ' + base + 'Z" fill="#9a3412"/>' +
          '<g stroke="#7c2d12" stroke-width="4"><path d="M' + (cx - 36) + ' 214h72M' +
          (cx - 30) + ' 188h60M' + (cx - 22) + ' 164h44"/></g>' +
          '<path d="M' + (cx - 13) + ' ' + base + 'v-36a13 13 0 0 1 26 0v36Z" fill="#431407"/></g>' +
          trees([cx - 96, cx + 98], base, 0.95, "#0f4078");
      } else {
        g += domeBuilding(cx, base, 1, "#e7e5e4") +
          trees([cx - 104, cx + 106], base, 0.9, "#0f4078") + bushRow([cx - 72, cx + 74], base - 4);
      }
    } else if (key === "pineapple") {
      g += [-88, -44, 0, 44, 88].map(function (dx, i) {
        var x = cx + dx, y = base - (i % 2) * 8;
        return '<g transform="translate(' + x + ' ' + y + ') scale(.78)">' +
          '<path d="M0-58 L-22-96 M0-58 L0-104 M0-58 L22-96 M0-58 L-36-84 M0-58 L36-84" ' +
          'stroke="#0e4c92" stroke-width="7" stroke-linecap="round"/>' +
          '<ellipse cx="0" cy="-30" rx="24" ry="32" fill="#1479ec"/>' +
          '<path d="M-20-44 L20-18 M-22-28 L18-54" stroke="#0e59af" stroke-width="3"/></g>';
      }).join("") + trees([cx - 118, cx + 120], base, 0.85, "#0f4078");
    } else if (key === "mango") {
      g += [cx - 78, cx, cx + 78].map(function (x, i) {
        return '<g transform="translate(' + x + ' ' + base + ') scale(' + (i === 1 ? 1.05 : 0.85) + ')">' +
          '<rect x="-5" y="-52" width="10" height="52" fill="#072343"/>' +
          '<circle cx="0" cy="-86" r="46" fill="#0e4c92"/><circle cx="-38" cy="-64" r="32" fill="#0e59af"/>' +
          '<circle cx="38" cy="-64" r="32" fill="#0e59af"/>' +
          '<g fill="#f59e0b"><circle cx="-24" cy="-78" r="7"/><circle cx="14" cy="-96" r="7"/>' +
          '<circle cx="30" cy="-62" r="7"/><circle cx="-6" cy="-56" r="7"/></g></g>';
      }).join("");
    } else if (key === "flower" || key === "guava") {
      var dots = "";
      for (var i = 0; i < 30; i++) {
        var dx = -116 + (i * 53) % 232, dy = 224 + (i * 17) % 26;
        dots += '<circle cx="' + (cx + dx) + '" cy="' + dy + '" r="' + (5 + i % 4) + '" fill="' +
          (key === "flower" ? (i % 3 ? "#1565c0" : "#f59e0b") : "#42a5f5") + '"/>';
      }
      g += trees([cx - 92, cx + 94], base, 0.92, "#0e4c92") + dots +
        (key === "guava" ? boat(cx, 238, 0.7) : house(cx + 30, base - 4, 0.6));
    } else { // flat — ধানক্ষেত, বাড়ি, গাছ
      g += '<g fill="none" stroke="#0e4c92" stroke-width="5" opacity=".55">' +
        '<path d="M' + (cx - 126) + ' 238 Q' + cx + ' 226 ' + (cx + 126) + ' 238"/>' +
        '<path d="M' + (cx - 118) + ' 252 Q' + cx + ' 242 ' + (cx + 118) + ' 252"/></g>' +
        '<ellipse cx="' + (cx - 72) + '" cy="242" rx="40" ry="12" fill="#3189ee" opacity=".85"/>' +
        house(cx + 34, base - 4, 0.85) +
        '<path d="M' + (cx - 34) + ' ' + base + ' l18-34 18 34Z" fill="#d6a419"/>' +
        trees([cx - 108, cx + 104], base, 0.98, "#0f4078") +
        trees([cx - 58], base, 0.68, "#0e59af");
    }
    return g;
  }
  function roadYRoute(f) {
    // রাস্তার বাঁক স্টেশন অনুযায়ী ধীরে বদলায় — একটানা রাস্তা
    var sf = STOPS.map(function (x) { return x / 100; });
    var keys = route.map(function (n) { return THEME_OF[n] || "flat"; });
    if (f <= sf[0]) return roadY(keys[0], f);
    if (f >= sf[sf.length - 1]) return roadY(keys[keys.length - 1], f);
    for (var i = 0; i < sf.length - 1; i++) {
      if (f >= sf[i] && f <= sf[i + 1]) {
        var t = (f - sf[i]) / (sf[i + 1] - sf[i]);
        t = t * t * (3 - 2 * t);
        return roadY(keys[i], f) * (1 - t) + roadY(keys[i + 1], f) * t;
      }
    }
    return roadY("flat", f);
  }
  function roadAngleRoute(f, aspect) {
    var d = (roadYRoute(Math.min(1, f + .01)) - roadYRoute(Math.max(0, f - .01))) / .02;
    return Math.atan(d / (aspect || 4.8)) * 180 / Math.PI;
  }
  function panoramaArt() {
    var sky = '<defs><linearGradient id="fjSky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#eef5fe"/><stop offset=".55" stop-color="#afd2f9"/>' +
      '<stop offset="1" stop-color="#7db5f4"/></linearGradient>' +
      '<radialGradient id="fjGlow"><stop offset="0" stop-color="#ffffff" stop-opacity=".38"/>' +
      '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="1440" height="300" fill="url(#fjSky)"/>' +
      '<circle cx="1240" cy="56" r="74" fill="#42a5f5" opacity=".26"/>' +
      '<circle cx="1240" cy="56" r="37" fill="#0d47a1"/>' +
      cloud(180, 74, 1, ".8") + cloud(520, 56, 0.8, ".7") + cloud(880, 82, 1.1, ".75") +
      cloud(1130, 48, 0.65, ".65") + cloud(70, 118, 0.6, ".5") + cloud(700, 112, 0.7, ".5") +
      cloud(1360, 116, 0.75, ".55") +
      birds(360, 92, 1) + birds(980, 70, 0.8) + birds(640, 130, 0.65);
    // দূরের টিলা আর মাঠ — পুরো প্যানোরামাজুড়ে একটানা, সীমানা নেই
    var land = '<path d="M0 224 Q240 186 480 210 T960 202 T1440 212 L1440 300 L0 300Z" fill="#8fc0f2"/>' +
      '<path d="M0 240 Q360 214 720 232 T1440 228 L1440 300 L0 300Z" fill="#1169ce"/>' +
      '<path d="M0 256 Q400 240 800 252 T1440 248 L1440 300 L0 300Z" fill="#0e4c92"/>';
    var motifs = route.map(function (name, i) {
      return motif(name, STOPS[i] / 100 * 1440);
    }).join("");
    // স্টেশনের মাঝখানে গাছ-ঝোপ — দৃশ্যগুলো মিশিয়ে দেয়
    var between = "";
    for (var i = 0; i < STOPS.length - 1; i++) {
      var mx = (STOPS[i] + STOPS[i + 1]) / 200 * 1440;
      between += trees([mx], 254, 0.72, i % 2 ? "#0e59af" : "#0f4078") +
        bushRow([mx - 44, mx + 46], 250);
    }
    between += bushRow([36, 240, 520, 800, 1080, 1404], 252);
    var rp = "";
    for (var j = 0; j <= 72; j++) {
      var f = j / 72;
      rp += (j ? " L" : "M") + (f * 1440).toFixed(1) + " " + (roadYRoute(f) * 300).toFixed(1);
    }
    var road = '<path d="' + rp + '" fill="none" stroke="#eef5fe" stroke-width="42" ' +
      'stroke-linecap="round" opacity=".35"/>' +
      '<path d="' + rp + '" fill="none" stroke="#1c1917" stroke-width="36" stroke-linecap="round"/>' +
      '<path d="' + rp + '" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="34 26" opacity=".9"/>';
    return '<svg viewBox="0 0 1440 300" preserveAspectRatio="none" role="presentation">' +
      sky + land + motifs + between + road + '</svg>';
  }
  function buildPanorama() {
    document.querySelectorAll(".footer-journey-scene").forEach(function (box) {
      box.innerHTML = '<div class="fj-layer">' + panoramaArt() + '</div>';
    });
    document.querySelectorAll(".footer-journey .route-stop").forEach(function (el) {
      var x = parseFloat(el.style.getPropertyValue("--x")) || 0;
      el.style.top = (roadYRoute(x / 100) * 100).toFixed(2) + "%";
    });
  }

  function dhakaHourSeed() {
    // Asia/Dhaka তারিখের দিন-সংখ্যা, যাতে সব ভিজিটর একই দিনে একই রুট দেখেন
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date());
      var y = 1970, m = 1, d = 1, h = 0;
      parts.forEach(function (p) {
        if (p.type === "year") y = +p.value;
        if (p.type === "month") m = +p.value;
        if (p.type === "day") d = +p.value;
        if (p.type === "hour") h = +p.value % 24;
      });
      return Math.floor(Date.UTC(y, m - 1, d) / 86400000) * 24 + h;
    } catch (e) {
      return Math.floor(Date.now() / 3600000);
    }
  }

  // প্রতি ঘণ্টায় এলাকা/রুট বদলায় — ঘণ্টার বীজ থেকে এলোমেলো-মতো বাছাই,
  // যাতে একই ঘণ্টায় সব ভিজিটর একই রুট দেখেন, পরের ঘণ্টায় অন্য এলাকা
  var hourSeed = dhakaHourSeed();
  var hash = hourSeed >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 2246822519);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489917);
  hash = (hash ^ (hash >>> 16)) >>> 0;
  var route = ROUTES[hash % ROUTES.length];
  var N = route.length;
  var STOPS = route.map(function (_, i) { return 4 + (i / (N - 1)) * 92; });

  // স্টপেজগুলো JS দিয়ে বানানো — রুট অনুযায়ী ৮–১০টি
  document.querySelectorAll(".footer-journey").forEach(function (strip) {
    var track = strip.querySelector(".footer-route-track");
    if (track) {
      track.removeAttribute("aria-hidden");
      track.querySelectorAll(".route-stop").forEach(function (el) { el.remove(); });
      route.forEach(function (name, i) {
        var stop = document.createElement("button");
        stop.type = "button";
        stop.setAttribute("aria-label", IS_EN ? "What to see if you get off at " + disp(name) : name + " স্টপেজে নামলে কী কী দেখবেন");
        stop.title = IS_EN ? disp(name) + " — click to see what is here" : name + " — ক্লিক করে দেখুন কী কী দেখার আছে";
        stop.addEventListener("click", function () { openPopup(name); });
        stop.className = "route-stop" + (i % 2 ? " alt" : "") + (i === 0 ? " is-first" : "") + (i === route.length - 1 ? " is-last" : "");
        stop.style.setProperty("--x", STOPS[i].toFixed(3) + "%");
        var label = document.createElement("span");
        label.className = "route-stop-name";
        label.textContent = disp(name);
        var sign = document.createElement("span");
        sign.className = "route-stop-sign";
        sign.textContent = "🚏";
        stop.appendChild(label);
        stop.appendChild(sign);
        track.appendChild(stop);
      });
    }
    strip.setAttribute("aria-label", IS_EN
      ? "Bus route: " + disp(route[0]) + " to " + disp(route[N - 1]) + ", via " + route.slice(1, -1).map(disp).join(", ")
      : "বাসের রুট: " + route[0] + " থেকে " + route[N - 1] + ", মাঝে " + route.slice(1, -1).join(", "));
  });

  buildPanorama();

  // বাসের চলাচল — JS requestAnimationFrame দিয়ে (CSS animation নয়),
  // তাই prefers-reduced-motion বা global animation:none থাকলেও বাস চলবে
  // (ব্যবহারকারী স্পষ্টভাবে চলমান বাস চেয়েছেন)।
  // প্রতিটি স্টেশনে ৪ সেকেন্ড থামে (থামা স্টেশন পপ-আপ হয়),
  // স্টেশন থেকে স্টেশনে যেতে ৩.৫ সেকেন্ড, শেষে ফেড।
  var strips = [];
  document.querySelectorAll(".footer-journey").forEach(function (strip) {
    var bus = strip.querySelector(".route-bus");
    if (bus) strips.push({ strip: strip, bus: bus, stops: strip.querySelectorAll(".route-stop") });
  });
  if (strips.length) {
    var PAUSE = 2200, LEG = 3200, TAIL = 1600;
    var CYCLE = N * PAUSE + (N - 1) * LEG + TAIL;
    function busState(t) {
      var x = ((t % CYCLE) + CYCLE) % CYCLE;
      for (var i = 0; i < N; i++) {
        var pauseStart = i * (PAUSE + LEG);
        if (x < pauseStart + PAUSE) {
          var op = (i === 0) ? Math.min(1, x / 600) : 1;
          return { left: STOPS[i], opacity: op, stop: i };
        }
        if (i < N - 1 && x < pauseStart + PAUSE + LEG) {
          var f = (x - pauseStart - PAUSE) / LEG;
          return { left: STOPS[i] + (STOPS[i + 1] - STOPS[i]) * f, opacity: 1, stop: -1, next: i + 1, legF: f };
        }
      }
      var tail = x - (N * PAUSE + (N - 1) * LEG);
      if (tail < 1000) return { left: STOPS[N - 1], opacity: 1 - tail / 1000, stop: -1 };
      return { left: STOPS[0], opacity: 0, stop: -1 };
    }
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var pausedTotal = 0, pauseStart = null;
    function frame(now) {
      if (busPaused && pauseStart === null) pauseStart = now;
      if (!busPaused && pauseStart !== null) { pausedTotal += now - pauseStart; pauseStart = null; }
      var elapsed = (pauseStart !== null ? pauseStart : now) - t0 - pausedTotal;
      // পেজ খুললেই বাস চলতে দেখা যাক — প্রথম স্টেশন ছেড়ে ১.২ সেকেন্ড এগিয়ে থেকে শুরু
      var st = busState(elapsed + PAUSE + 1200);
      // দৃশ্য স্থির প্যানোরামা — বাস চললেও ছবি বদলায় না
      strips.forEach(function (s) {
        var f = st.left / 100;
        var aspect = s.strip.clientHeight ? s.strip.clientWidth / s.strip.clientHeight : 4.8;
        s.bus.style.left = st.left.toFixed(3) + "%";
        s.bus.style.top = (roadYRoute(f) * 100).toFixed(2) + "%";
        s.bus.style.transform = "translate(-50%,calc(-88% + " + (st.stop<0 ? Math.sin(now/90)*1.6 : 0).toFixed(2) + "px)) rotate(" +
          roadAngleRoute(f, aspect).toFixed(2) + "deg)";
        s.bus.style.opacity = st.opacity.toFixed(3);
        s.stops.forEach(function (el, i) {
          el.classList.toggle("active", i === st.stop);
        });
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame); // ইউজার চলমান বাস চেয়েছেন — সবসময় চলবে
    // টেস্টের জন্য
    window.__footerBusState = busState;
    window.__footerBusTiming = { CYCLE: CYCLE, PAUSE: PAUSE, LEG: LEG, STOPS: N, ROUTE: route.slice(), HOUR_SEED: hourSeed };
  }
})();
