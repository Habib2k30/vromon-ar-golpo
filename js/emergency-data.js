/* ============================================================================
   ভ্রমণ আর গল্প — জরুরি নম্বর ডেটা (emergency-data.js)
   ----------------------------------------------------------------------------
   যাচাইয়ের তারিখ: ২০ ডিসেম্বর ২০২৬। নম্বর বানানো হয়নি — প্রতিটি নম্বরের
   সূত্র নিচে source ফিল্ডে/মন্তব্যে আছে।

   সূত্রের ধরন:
   - "official"  : সংশ্লিষ্ট সরকারি (.gov.bd) পোর্টালে সরাসরি দেখে যাচাই করা
                   (জেলা পুলিশ / জেলা প্রশাসন / বিভাগীয় পোর্টাল / ফায়ার
                   সার্ভিস জেলা পোর্টাল / সদর হাসপাতাল পোর্টাল)।
   - "sp-list"   : প্রকাশিত জেলা পুলিশ সুপারদের সরকারি মোবাইল তালিকা থেকে
                   নেওয়া পদের নম্বর। এই তালিকার নমুনা যাচাইয়ে অফিসিয়াল
                   পোর্টালের সঙ্গে মিলেছে; যেখানে অমিল পাওয়া গেছে
                   (বান্দরবান, সুনামগঞ্জ, মৌলভীবাজার) সেখানে অফিসিয়াল
                   পোর্টালের নম্বরই রাখা হয়েছে।
   - "secondary" : সংবাদমাধ্যম/সংকলন সাইটে অফিসিয়াল তালিকা উদ্ধৃত করে
                   প্রকাশিত; কার্ডে "যাচাই করে নিন" নোট থাকবে।

   কভারেজ (২০-১২-২০২৬):
   - জাতীয় হটলাইন: ৯৯৯, ১০২, ৩৩৩, ১০৯, ১০৯৮, ট্যুরিস্ট পুলিশ হেল্পলাইন।
   - ৬৪ জেলারই পুলিশ সুপার (এসপি) কার্যালয়ের সরকারি মোবাইল।
   - ঝিনাইদহ পূর্ণাঙ্গ: এসপি, কন্ট্রোল রুম, ৬ থানার ওসি, সদর হাসপাতাল
     জরুরি বিভাগ, ৬ উপজেলার ফায়ার স্টেশন।
   - অন্য জেলা: যাচাই করা কন্ট্রোল রুম/সদর থানা/ফায়ার স্টেশন যতটা পাওয়া
     গেছে (কক্সবাজার, শেরপুর, সুনামগঞ্জ, রাঙ্গামাটি, মাগুরা, মৌলভীবাজার,
     বাগেরহাট, পাবনা, খুলনা, কুমিল্লা, ময়মনসিংহ)।
   - যাচাই না হওয়া থানা/হাসপাতাল/ফায়ার নম্বর রাখা হয়নি — কার্ডে তখন
     জেলার এসপি নম্বর ও জাতীয় ৯৯৯ দেখায়।

   বসানোর নিয়ম (search পেজে): emergency-search.js-এর মাথার মন্তব্য দেখুন।
   ============================================================================ */
(function (global) {
  "use strict";

  var DATA = {
    updated: "2026-12-20",

    /* জাতীয় হটলাইন — সরকারি পোর্টালের "জরুরি সেবা নম্বরসমূহ" তালিকা
       (যেমন hospital.jhenaidah.gov.bd, dhakadiv.gov.bd) থেকে যাচাই করা।
       ট্যুরিস্ট পুলিশ: touristpolice.gov.bd-এর হেল্পলাইন উদ্ধৃত করে
       একাধিক সংবাদ/সংকলনে একই দুটি নম্বর মিলেছে। */
    national: [
      { label: "জাতীয় জরুরি সেবা (পুলিশ, ফায়ার, অ্যাম্বুলেন্স)", number: "999", source: "official" },
      { label: "ফায়ার সার্ভিস হটলাইন", number: "102", source: "official" },
      { label: "ট্যুরিস্ট পুলিশ হেল্পলাইন", number: "01320-222222", source: "secondary" },
      { label: "ট্যুরিস্ট পুলিশ হেল্পলাইন (বিকল্প)", number: "01887-878787", source: "secondary" },
      { label: "সরকারি তথ্য ও সেবা", number: "333", source: "official" },
      { label: "স্বাস্থ্য বাতায়ন (ডাক্তারের পরামর্শ)", number: "16263", source: "secondary" },
      { label: "নারী ও শিশু নির্যাতন প্রতিরোধ", number: "109", source: "official" },
      { label: "শিশু সহায়তা লাইন", number: "1098", source: "official" },
      /* র‍্যাব সদর দপ্তর কন্ট্রোল রুম — পুলিশ সদর দপ্তরের নির্দেশনা উদ্ধৃত
         করে TBS ও Prothom Alo-তে একই নম্বর প্রকাশিত (secondary)। */
      { label: "র‍্যাব সদর দপ্তর কন্ট্রোল রুম", number: "01777-720029", source: "secondary" }
    ],

    /* ৬৪ জেলার পুলিশ সুপার (এসপি) কার্যালয়ের সরকারি মোবাইল (পদের নম্বর)।
       ফরম্যাট: [বাংলা নাম, English name, এসপি মোবাইল, সূত্রের ধরন, অতিরিক্ত alias[]]
       "official" যেগুলো সরাসরি .gov.bd পোর্টালে দেখা গেছে:
       ঝিনাইদহ, খুলনা, বাগেরহাট, যশোর, মাগুরা, কুষ্টিয়া, চট্টগ্রাম, গোপালগঞ্জ,
       রাজবাড়ী, পাবনা, বান্দরবান, কিশোরগঞ্জ, ময়মনসিংহ, রংপুর, গাইবান্ধা,
       কুড়িগ্রাম, লালমনিরহাট, নীলফামারী, ঠাকুরগাঁও, পঞ্চগড়, সুনামগঞ্জ,
       মৌলভীবাজার। বাকিগুলো "sp-list" (উপরে ব্যাখ্যা আছে)। */
    districts: [
      ["ঢাকা", "Dhaka", "01320-089300", "sp-list"],
      ["নারায়ণগঞ্জ", "Narayanganj", "01320-090300", "sp-list"],
      ["গাজীপুর", "Gazipur", "01320-092300", "sp-list"],
      ["নরসিংদী", "Narsingdi", "01320-091300", "sp-list"],
      ["মুন্সীগঞ্জ", "Munshiganj", "01320-093300", "sp-list"],
      ["মানিকগঞ্জ", "Manikganj", "01320-094300", "sp-list"],
      ["টাঙ্গাইল", "Tangail", "01320-096300", "sp-list"],
      ["কিশোরগঞ্জ", "Kishoreganj", "01320-095300", "official"],
      ["ফরিদপুর", "Faridpur", "01320-097300", "sp-list"],
      ["রাজবাড়ী", "Rajbari", "01320-101300", "official"],
      ["গোপালগঞ্জ", "Gopalganj", "01320-099300", "official"],
      ["মাদারীপুর", "Madaripur", "01320-098300", "sp-list"],
      ["শরীয়তপুর", "Shariatpur", "01320-100300", "sp-list"],
      ["চট্টগ্রাম", "Chattogram", "01320-107400", "official", ["Chittagong", "Chattagram"]],
      ["কক্সবাজার", "Cox's Bazar", "01320-108400", "sp-list", ["Coxs Bazar", "Cox Bazar", "Coxbazar"]],
      ["কুমিল্লা", "Cumilla", "01320-113900", "sp-list", ["Comilla"]],
      ["ব্রাহ্মণবাড়িয়া", "Brahmanbaria", "01320-114900", "sp-list"],
      ["ফেনী", "Feni", "01320-112900", "sp-list"],
      ["নোয়াখালী", "Noakhali", "01320-110900", "sp-list"],
      ["লক্ষ্মীপুর", "Lakshmipur", "01320-111900", "sp-list"],
      ["চাঁদপুর", "Chandpur", "01320-115900", "sp-list"],
      ["খাগড়াছড়ি", "Khagrachhari", "01320-109900", "sp-list"],
      ["রাঙ্গামাটি", "Rangamati", "01320-109400", "sp-list"],
      /* বান্দরবান: প্রকাশিত তালিকায় 01320-110446 ছিল, অফিসিয়াল
         bandarban.judiciary.gov.bd অনুযায়ী এসপি 01320-110400। */
      ["বান্দরবান", "Bandarban", "01320-110400", "official"],
      ["রাজশাহী", "Rajshahi", "01320-122500", "sp-list"],
      ["চাঁপাইনবাবগঞ্জ", "Chapainawabganj", "01320-125500", "sp-list", ["Chapai Nawabganj"]],
      ["পাবনা", "Pabna", "01320-128500", "official"],
      ["নাটোর", "Natore", "01320-124500", "sp-list"],
      ["সিরাজগঞ্জ", "Sirajganj", "01320-129500", "sp-list"],
      ["নওগাঁ", "Naogaon", "01320-123500", "sp-list"],
      ["জয়পুরহাট", "Joypurhat", "01320-127500", "sp-list"],
      ["বগুড়া", "Bogura", "01320-126500", "sp-list", ["Bogra"]],
      ["খুলনা", "Khulna", "01320-140100", "official"],
      ["বাগেরহাট", "Bagerhat", "01320-141100", "official"],
      ["সাতক্ষীরা", "Satkhira", "01320-142100", "sp-list"],
      ["যশোর", "Jashore", "01320-143100", "official", ["Jessore"]],
      ["ঝিনাইদহ", "Jhenaidah", "01320-144100", "official", ["Jinaidah", "Jhenaida"]],
      ["নড়াইল", "Narail", "01320-146100", "sp-list"],
      ["মাগুরা", "Magura", "01320-145100", "official"],
      ["কুষ্টিয়া", "Kushtia", "01320-147100", "official"],
      ["চুয়াডাঙ্গা", "Chuadanga", "01320-148100", "sp-list"],
      ["মেহেরপুর", "Meherpur", "01320-149100", "sp-list"],
      ["সিলেট", "Sylhet", "01320-117700", "sp-list"],
      /* সুনামগঞ্জ: তালিকায় 01320-120703 (অতিরিক্ত এসপি) ছিল; অফিসিয়াল
         police.sunamganj.gov.bd অনুযায়ী এসপি 01320-120700। */
      ["সুনামগঞ্জ", "Sunamganj", "01320-120700", "official"],
      /* মৌলভীবাজার: তালিকায় 01320-119702 (অতিরিক্ত এসপি) ছিল; অফিসিয়াল
         moulvibazar.gov.bd অনুযায়ী এসপি 01320-119700। */
      ["মৌলভীবাজার", "Moulvibazar", "01320-119700", "official", ["Maulvibazar"]],
      ["হবিগঞ্জ", "Habiganj", "01320-118700", "sp-list"],
      ["বরিশাল", "Barishal", "01320-151100", "sp-list", ["Barisal"]],
      ["পটুয়াখালী", "Patuakhali", "01320-155100", "sp-list"],
      ["ঝালকাঠি", "Jhalokati", "01320-154100", "sp-list"],
      ["ভোলা", "Bhola", "01320-152100", "sp-list"],
      ["পিরোজপুর", "Pirojpur", "01320-153100", "sp-list"],
      ["বরগুনা", "Barguna", "01320-156100", "sp-list"],
      ["রংপুর", "Rangpur", "01320-131300", "official"],
      ["দিনাজপুর", "Dinajpur", "01320-136300", "sp-list"],
      ["ঠাকুরগাঁও", "Thakurgaon", "01320-137300", "official"],
      ["পঞ্চগড়", "Panchagarh", "01320-138300", "official"],
      ["নীলফামারী", "Nilphamari", "01320-135300", "official"],
      ["লালমনিরহাট", "Lalmonirhat", "01320-134300", "official"],
      ["কুড়িগ্রাম", "Kurigram", "01320-133300", "official"],
      ["গাইবান্ধা", "Gaibandha", "01320-132300", "official"],
      ["ময়মনসিংহ", "Mymensingh", "01320-103100", "official"],
      ["নেত্রকোণা", "Netrokona", "01320-104100", "sp-list"],
      ["জামালপুর", "Jamalpur", "01320-105100", "sp-list"],
      ["শেরপুর", "Sherpur", "01320-106100", "sp-list"]
    ],

    /* জেলাভিত্তিক অতিরিক্ত যাচাই করা নম্বর (কন্ট্রোল রুম / হাসপাতাল / ফায়ার)।
       প্রতিটি এন্ট্রিতে source আছে। */
    districtExtra: {
      "ঝিনাইদহ": {
        /* police.jhenaidah.gov.bd — এসপির বার্তায় হটলাইন/কন্ট্রোল রুম */
        control: { label: "জেলা পুলিশ কন্ট্রোল রুম / হটলাইন", number: "01320-145098", source: "official" },
        spOffice: { label: "পুলিশ সুপার কার্যালয় (অফিস ফোন)", number: "0451-62513", source: "official" },
        /* hospital.jhenaidah.gov.bd — জরুরি বিভাগের মোবাইল (নোটিশটি পুরনো
           হতে পারে, তাই কার্ডে যাচাইয়ের নোট জরুরি) */
        hospital: { label: "ঝিনাইদহ সদর হাসপাতাল — জরুরি বিভাগ", number: "01730-324796", source: "official" },
        /* fireservice.jhenaidah.gov.bd — জরুরি যোগাযোগ নোটিশ */
        fire: { label: "ঝিনাইদহ ফায়ার স্টেশন", number: "01901-022844", source: "official" },
        fireTel: { label: "ঝিনাইদহ ফায়ার স্টেশন (টেলিফোন)", number: "02477747444", source: "official" }
      },
      "মাগুরা": {
        /* police.magura.gov.bd — হটলাইন/কন্ট্রোল রুম */
        control: { label: "জেলা পুলিশ হটলাইন / কন্ট্রোল রুম", number: "01320-146099", source: "official" }
      },
      "সুনামগঞ্জ": {
        /* police.sunamganj.gov.bd যোগাযোগ পেজ — জেলা পুলিশ কন্ট্রোলরুম */
        control: { label: "জেলা পুলিশ কন্ট্রোল রুম", number: "01320-121698", source: "official" }
      },
      "কক্সবাজার": {
        control: { label: "জেলা পুলিশ কন্ট্রোল রুম", number: "01320-109398", source: "secondary" }
      },
      "শেরপুর": {
        control: { label: "জেলা পুলিশ কন্ট্রোল রুম", number: "01320-107098", source: "secondary" }
      },
      "খুলনা": {
        /* fireservice.khulna.gov.bd */
        fire: { label: "খুলনা সদর ফায়ার স্টেশন", number: "01901-022730", source: "official" }
      },
      "কুমিল্লা": {
        /* fireservice.comilla.gov.bd */
        fire: { label: "কুমিল্লা ফায়ার স্টেশন", number: "01901-021694", source: "official" }
      },
      "ময়মনসিংহ": {
        /* fireservice.mymensingh.gov.bd */
        fire: { label: "ময়মনসিংহ সদর ফায়ার স্টেশন", number: "01901-024217", source: "official" }
      }
    },

    /* থানার ওসির সরকারি মোবাইল (পদের নম্বর) — শুধু যাচাই করা এন্ট্রি।
       ফরম্যাট: { bn, en, district, oc, source, office?, fire?, fireSource? }
       ঝিনাইদহের সব থানা: police.jhenaidah.gov.bd কর্মকর্তা তালিকা (official),
       ফায়ার: fireservice.jhenaidah.gov.bd কর্মকর্তা তালিকার অফিস ফোন (official)। */
    thanas: [
      /* ---- ঝিনাইদহ (পূর্ণাঙ্গ, official) ---- */
      { bn: "ঝিনাইদহ সদর", en: "Jhenaidah Sadar", district: "ঝিনাইদহ", oc: "01320-144174", source: "official", office: "0451-62233", fire: "01901-022844", fireSource: "official" },
      { bn: "শৈলকুপা", en: "Shailkupa", district: "ঝিনাইদহ", oc: "01320-144200", source: "official", office: "02477749855", fire: "01901-022852", fireSource: "official" },
      { bn: "হরিণাকুণ্ডু", en: "Harinakundu", district: "ঝিনাইদহ", oc: "01320-144226", source: "official", office: "02477750198", fire: "01901-022855", fireSource: "official" },
      { bn: "কালীগঞ্জ", en: "Kaliganj", district: "ঝিনাইদহ", oc: "01320-144252", source: "official", fire: "01901-022851", fireSource: "official" },
      { bn: "কোটচাঁদপুর", en: "Kotchandpur", district: "ঝিনাইদহ", oc: "01320-144278", source: "official", fire: "02477749050", fireSource: "official" },
      { bn: "মহেশপুর", en: "Maheshpur", district: "ঝিনাইদহ", oc: "01320-144304", source: "official", fire: "01901-022857", fireSource: "official" },

      /* ---- সদর থানা (official পোর্টালে দেখা) ---- */
      { bn: "বাগেরহাট সদর", en: "Bagerhat Sadar", district: "বাগেরহাট", oc: "01320-141179", source: "official" },
      { bn: "পাবনা সদর", en: "Pabna Sadar", district: "পাবনা", oc: "01320-128586", source: "official" },

      /* ---- সুনামগঞ্জ (police.sunamganj.gov.bd যোগাযোগ পেজ, official) ---- */
      { bn: "সুনামগঞ্জ সদর", en: "Sunamganj Sadar", district: "সুনামগঞ্জ", oc: "01320-120790", source: "official" },
      { bn: "ছাতক", en: "Chhatak", district: "সুনামগঞ্জ", oc: "01320-120816", source: "official" },
      { bn: "জগন্নাথপুর", en: "Jagannathpur", district: "সুনামগঞ্জ", oc: "01320-120842", source: "official" },
      { bn: "দোয়ারাবাজার", en: "Dowarabazar", district: "সুনামগঞ্জ", oc: "01320-120920", source: "official" },

      /* ---- কক্সবাজার (পুলিশ ডিরেক্টরি উদ্ধৃত সংকলন, secondary) ---- */
      { bn: "কক্সবাজার সদর", en: "Cox's Bazar Sadar", district: "কক্সবাজার", oc: "01320-108471", source: "secondary" },
      { bn: "রামু", en: "Ramu", district: "কক্সবাজার", oc: "01320-108497", source: "secondary" },
      { bn: "উখিয়া", en: "Ukhia", district: "কক্সবাজার", oc: "01320-108523", source: "secondary" },
      { bn: "টেকনাফ", en: "Teknaf", district: "কক্সবাজার", oc: "01320-108549", source: "secondary" },
      { bn: "চকরিয়া", en: "Chakaria", district: "কক্সবাজার", oc: "01320-108575", source: "secondary" },
      { bn: "পেকুয়া", en: "Pekua", district: "কক্সবাজার", oc: "01320-108601", source: "secondary" },
      { bn: "মহেশখালী", en: "Maheshkhali", district: "কক্সবাজার", oc: "01320-108627", source: "secondary" },
      { bn: "কুতুবদিয়া", en: "Kutubdia", district: "কক্সবাজার", oc: "01320-108653", source: "secondary" },

      /* ---- শেরপুর (অফিসিয়াল পুলিশ তালিকা উদ্ধৃত সংকলন, secondary) ---- */
      { bn: "শেরপুর সদর", en: "Sherpur Sadar", district: "শেরপুর", oc: "01320-106169", source: "secondary" },
      { bn: "নকলা", en: "Nakla", district: "শেরপুর", oc: "01320-106195", source: "secondary" },
      { bn: "নালিতাবাড়ী", en: "Nalitabari", district: "শেরপুর", oc: "01320-106221", source: "secondary" },
      { bn: "শ্রীবরদী", en: "Sreebardi", district: "শেরপুর", oc: "01320-106247", source: "secondary" },
      { bn: "ঝিনাইগাতী", en: "Jhenaigati", district: "শেরপুর", oc: "01320-106273", source: "secondary" },

      /* ---- রাঙ্গামাটি (সংকলন, secondary) ---- */
      { bn: "রাঙ্গামাটি সদর", en: "Rangamati Sadar", district: "রাঙ্গামাটি", oc: "01320-109481", source: "secondary" },
      { bn: "নানিয়াচর", en: "Naniyachar", district: "রাঙ্গামাটি", oc: "01320-109507", source: "secondary" },
      { bn: "কাউখালী", en: "Kawkhali", district: "রাঙ্গামাটি", oc: "01320-109533", source: "secondary" },
      { bn: "কাপ্তাই", en: "Kaptai", district: "রাঙ্গামাটি", oc: "01320-109559", source: "secondary" },
      { bn: "লংগদু", en: "Langadu", district: "রাঙ্গামাটি", oc: "01320-109611", source: "secondary" },
      { bn: "বাঘাইছড়ি", en: "Bagaichhari", district: "রাঙ্গামাটি", oc: "01320-109637", source: "secondary" },
      { bn: "রাজস্থলী", en: "Rajasthali", district: "রাঙ্গামাটি", oc: "01320-109663", source: "secondary" },
      { bn: "জুরাছড়ি", en: "Juraichhari", district: "রাঙ্গামাটি", oc: "01320-109689", source: "secondary" },
      { bn: "বিলাইছড়ি", en: "Belaichhari", district: "রাঙ্গামাটি", oc: "01320-109741", source: "secondary" },

      /* ---- অন্য সদর থানা (সংকলন, secondary) ---- */
      { bn: "মাগুরা সদর", en: "Magura Sadar", district: "মাগুরা", oc: "01320-145170", source: "secondary" },
      { bn: "মৌলভীবাজার সদর", en: "Moulvibazar Sadar", district: "মৌলভীবাজার", oc: "01320-119775", source: "secondary" }
    ]
  };

  global.EMERGENCY_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);
