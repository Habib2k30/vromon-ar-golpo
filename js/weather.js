// ভ্রমণ আর গল্প — সার্চ পেজে আবহাওয়া কার্ড (শুধু search.html-এ লোড হয়)
// কেউ জেলা/জায়গা সার্চ দিলে ওই এলাকার বর্তমান আবহাওয়া + বাংলা সাজেশন।
// তথ্য: Open-Meteo (ফ্রি, API key লাগে না)। জায়গা না মিললে বা API ব্যর্থ হলে
// কার্ড চুপচাপ লুকানো থাকে — সার্চের কোনো ক্ষতি হয় না।
// জেলার স্থানাঙ্ক: js/map.js / js/route-data.js-এর জেলা সদরের আনুমানিক মান
// (সার্চ পেজে ওই ফাইল লোড হয় না বলে এখানে ছোট করে রাখা)।
(function () {
  "use strict";

  // ৬৪ জেলা: [নাম, slug, অক্ষাংশ, দ্রাঘিমাংশ] (জেলা সদর, আনুমানিক)
  var DISTRICTS = [
    ["ঢাকা", "dhaka", 23.81, 90.41],["গাজীপুর", "gazipur", 23.99, 90.42],["নারায়ণগঞ্জ", "narayanganj", 23.62, 90.5],["টাঙ্গাইল", "tangail", 24.25, 89.92],
    ["কিশোরগঞ্জ", "kishoreganj", 24.43, 90.78],["মানিকগঞ্জ", "manikganj", 23.86, 90.0],["মুন্সীগঞ্জ", "munshiganj", 23.54, 90.53],["নরসিংদী", "narsingdi", 23.92, 90.72],
    ["ফরিদপুর", "faridpur", 23.61, 89.84],["গোপালগঞ্জ", "gopalganj", 23.01, 89.83],["মাদারীপুর", "madaripur", 23.16, 90.21],["রাজবাড়ী", "rajbari", 23.76, 89.65],
    ["শরীয়তপুর", "shariatpur", 23.22, 90.43],["চট্টগ্রাম", "chattogram", 22.36, 91.78],["কক্সবাজার", "coxs-bazar", 21.43, 92.01],["বান্দরবান", "bandarban", 22.2, 92.22],
    ["রাঙ্গামাটি", "rangamati", 22.63, 92.2],["খাগড়াছড়ি", "khagrachhari", 23.12, 91.98],["কুমিল্লা", "cumilla", 23.46, 91.18],["চাঁদপুর", "chandpur", 23.23, 90.66],
    ["ব্রাহ্মণবাড়িয়া", "brahmanbaria", 23.96, 91.11],["ফেনী", "feni", 23.02, 91.4],["নোয়াখালী", "noakhali", 22.87, 91.1],["লক্ষ্মীপুর", "lakshmipur", 22.94, 90.84],
    ["খুলনা", "khulna", 22.85, 89.54],["যশোর", "jashore", 23.17, 89.21],["কুষ্টিয়া", "kushtia", 23.91, 89.12],["সাতক্ষীরা", "satkhira", 22.72, 89.07],
    ["বাগেরহাট", "bagerhat", 22.65, 89.79],["ঝিনাইদহ", "jhenaidah", 23.55, 89.17],["মাগুরা", "magura", 23.49, 89.42],["নড়াইল", "narail", 23.17, 89.51],
    ["চুয়াডাঙ্গা", "chuadanga", 23.64, 88.84],["মেহেরপুর", "meherpur", 23.76, 88.63],["রাজশাহী", "rajshahi", 24.37, 88.6],["বগুড়া", "bogura", 24.85, 89.37],
    ["পাবনা", "pabna", 24.01, 89.24],["সিরাজগঞ্জ", "sirajganj", 24.45, 89.71],["নওগাঁ", "naogaon", 24.8, 88.93],["নাটোর", "natore", 24.42, 89.0],
    ["চাঁপাইনবাবগঞ্জ", "chapainawabganj", 24.6, 88.27],["জয়পুরহাট", "joypurhat", 25.1, 89.02],["বরিশাল", "barishal", 22.7, 90.36],["পটুয়াখালী", "patuakhali", 22.36, 90.33],
    ["ভোলা", "bhola", 22.69, 90.65],["বরগুনা", "barguna", 22.15, 90.13],["পিরোজপুর", "pirojpur", 22.58, 89.97],["ঝালকাঠি", "jhalokathi", 22.64, 90.2],
    ["সিলেট", "sylhet", 24.9, 91.87],["মৌলভীবাজার", "moulvibazar", 24.48, 91.78],["হবিগঞ্জ", "habiganj", 24.38, 91.42],["সুনামগঞ্জ", "sunamganj", 25.07, 91.4],
    ["রংপুর", "rangpur", 25.74, 89.24],["দিনাজপুর", "dinajpur", 25.63, 88.63],["কুড়িগ্রাম", "kurigram", 25.81, 89.64],["গাইবান্ধা", "gaibandha", 25.33, 89.54],
    ["লালমনিরহাট", "lalmonirhat", 25.91, 89.45],["নীলফামারী", "nilphamari", 25.93, 88.86],["পঞ্চগড়", "panchagarh", 26.34, 88.55],["ঠাকুরগাঁও", "thakurgaon", 26.03, 88.47],
    ["ময়মনসিংহ", "mymensingh", 24.75, 90.41],["জামালপুর", "jamalpur", 24.92, 89.94],["নেত্রকোণা", "netrokona", 24.88, 90.73],["শেরপুর", "sherpur", 25.02, 90.02]
  ];

  // জেলার বাইরে পরিচিত জায়গা: নিজস্ব আনুমানিক স্থানাঙ্ক + সাইটের পোস্ট
  // [নাম, জেলা, অক্ষাংশ, দ্রাঘিমাংশ, পোস্ট slug, সতর্কতা (থাকলে)]
  var PLACES = [
    ["কুয়াকাটা", "পটুয়াখালী", 21.82, 90.12, "kuakata-sea-beach", ""],
    ["সাজেক", "রাঙ্গামাটি", 23.38, 92.30, "sajek-valley-rangamati",
     "সাজেকে পর্যটক যাওয়া বন্ধ থাকার তথ্য আছে — যাওয়ার আগে পোস্টটি পড়ে সর্বশেষ নির্দেশনা যাচাই করুন।"],
    ["সেন্ট মার্টিন", "কক্সবাজার", 20.63, 92.32, "saint-martin-island",
     "সেন্ট মার্টিনে যাওয়া মৌসুম ও সরকারি নিয়মের ওপর নির্ভর করে — টিকিট ও অনুমতির সর্বশেষ তথ্য যাচাই করুন।"],
    ["শ্রীমঙ্গল", "মৌলভীবাজার", 24.31, 91.73, "sreemangal-tea-garden", ""],
    ["সুন্দরবন", "বাগেরহাট", 22.43, 89.60, "mongla-sundarbans",
     "বনে ঢোকার অনুমতি ও গাইডের নিয়ম আগে যাচাই করে নিন।"],
    ["সোনারগাঁও", "নারায়ণগঞ্জ", 23.65, 90.60, "sonargaon-panam-nagar", ""],
    ["বিরিশিরি", "নেত্রকোণা", 25.18, 90.67, "birishiri-travel-guide", ""],
    ["জাফলং", "সিলেট", 25.16, 91.81, "jaflong-sylhet", ""],
    ["রাতারগুল", "সিলেট", 25.02, 91.94, "ratargul-sylhet", ""],
    ["বিছনাকান্দি", "সিলেট", 25.17, 91.88, "bisnakandi-sylhet", ""],
    ["টাঙ্গুয়ার হাওর", "সুনামগঞ্জ", 25.14, 91.07, "tanguar-haor-sunamganj", ""],
    ["পতেঙ্গা", "চট্টগ্রাম", 22.24, 91.81, "patenga-sea-beach", ""],
    ["সীতাকুণ্ড", "চট্টগ্রাম", 22.61, 91.67, "chandranath-hill-sitakunda", ""],
    ["ইনানী", "কক্সবাজার", 21.19, 92.05, "inani-beach", ""],
    ["নীলগিরি", "বান্দরবান", 21.83, 92.32, "nilgiri-bandarban", ""],
    ["বগালেক", "বান্দরবান", 21.98, 92.48, "bogalake-bandarban", ""],
    ["মাধবকুণ্ড", "মৌলভীবাজার", 24.63, 92.22, "madhabkunda-moulvibazar", ""],
    ["লাউয়াছড়া", "মৌলভীবাজার", 24.32, 91.79, "lawachara-sreemangal", ""],
    ["মহাস্থানগড়", "বগুড়া", 24.96, 89.34, "mahasthangarh-bogura", ""],
    ["পাহাড়পুর", "নওগাঁ", 25.03, 88.98, "paharpur-somapura-naogaon", ""],
    ["ষাট গম্বুজ", "বাগেরহাট", 22.67, 89.74, "shat-gombuj-mosque", ""],
    ["লালন", "কুষ্টিয়া", 23.89, 89.13, "lalon-akhra", ""],
    ["লালবাগ", "ঢাকা", 23.72, 90.39, "lalbagh-fort", ""],
    ["আহসান মঞ্জিল", "ঢাকা", 23.71, 90.41, "ahsan-manzil", ""],
    ["হাতিরঝিল", "ঢাকা", 23.77, 90.42, "hatirjheel", ""]
  ];

  // এসব সাধারণ শব্দে আবহাওয়া দেখানো হবে না (কোনো নির্দিষ্ট জায়গা নয়)
  var GENERIC = {};
  ("হোটেল রিসোর্ট ট্রেন বাস পার্ক লেক জাদুঘর মসজিদ মন্দির ঝরনা দ্বীপ হাওর " +
   "পাহাড় নদী সমুদ্র সৈকত খাবার ভ্রমণ গাইড বাজার ঘাট সেতু নৌকা বন গ্রাম শহর " +
   "জেলা বিভাগ টিকিট কাউন্টার hotel resort train bus park lake museum " +
   "mosque temple waterfall island beach food travel guide ticket")
    .split(" ").forEach(function (w) { GENERIC[w] = true; });

  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(v) {
    return String(v).replace(/[0-9]/g, function (d) { return BN[+d]; });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
               "'": "&#39;" }[c];
    });
  }
  // মিল খোঁজার জন্য নাম সরল করা: ছোট হাতের, ফাঁক/চিহ্ন বাদ, য়/ড় এক রকম
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/য়/g, "য").replace(/ড়/g, "ড").replace(/ঢ়/g, "ঢ")
      .replace(/[\s\-_'’.,/()→>]+/g, "");
  }

  var districtByName = {};
  DISTRICTS.forEach(function (d) { districtByName[d[0]] = d; });

  // বানান ভ্যারিয়েশন যা aliases.js-এ নেই
  var EXTRA_ALIASES = {
    "শৈলকুপা": ["শোলকুপা", "শৈলকূপা", "শোলকূপা", "Shoilkupa"]
  };

  // সব নামের রূপ: বাংলা নাম + slug + js/aliases.js-এর English/Banglish রূপ
  function variants(name, slug) {
    var out = [name];
    if (slug) out.push(slug);
    var al = window.PLACE_ALIASES || {};
    (al[name] || []).forEach(function (a) { out.push(a); });
    (EXTRA_ALIASES[name] || []).forEach(function (a) { out.push(a); });
    if (name === "সেন্ট মার্টিন") out.push("সেন্টমার্টিন");
    return out;
  }

  // সার্চের লেখা থেকে জেলা/জায়গা মেলানো; না মিললে null
  function matchQuery(query) {
    var q = norm(query);
    if (!q || GENERIC[q]) return null;
    // "ঢাকা থেকে কক্সবাজার" ধরনের রুট খোঁজে গন্তব্যের আবহাওয়া
    var destFrom = -1;
    var raw = String(query || "");
    var sep = Math.max(raw.lastIndexOf("থেকে"), raw.lastIndexOf("→"));
    var toM = /\bto\b/i.exec(raw);
    if (toM) sep = Math.max(sep, toM.index);
    if (sep >= 0) destFrom = norm(raw.slice(0, sep)).length;

    var cands = [];
    function scan(name, slug, entry, minLen) {
      variants(name, slug).forEach(function (v) {
        var nv = norm(v);
        if (!nv) return;
        var pos = q.indexOf(nv);
        if (pos === -1) return;
        // ছোট রূপ শুধু হুবহু মিলে (উপজেলার ক্ষেত্রে ৩ অক্ষর পর্যন্ত চলবে,
        // যেমন "লামা পুলিশের নাম্বার")
        if (nv.length < (minLen || 4) && q !== nv) return;
        cands.push({ entry: entry, len: nv.length, pos: pos,
                     exact: q === nv });
      });
    }
    DISTRICTS.forEach(function (d) {
      scan(d[0], d[1], { label: d[0], district: d[0], slug: d[1],
                         lat: d[2], lng: d[3], post: "", note: "" });
    });
    PLACES.forEach(function (p) {
      var d = districtByName[p[1]];
      scan(p[0], "", { label: p[0], district: p[1],
                       slug: d ? d[1] : "", lat: p[2], lng: p[3],
                       post: p[4], note: p[5] || "" });
    });
    // উপজেলা/থানা সার্চে তার জেলার আবহাওয়া (js/upazilas-data.js: ৫০৩টি
    // উপজেলা -> জেলা ম্যাপিং; স্থানাঙ্ক জেলা সদরের আনুমানিক মান)
    (window.UPAZILAS || []).forEach(function (u) {
      var d = districtByName[u[2]];
      if (!d) return;
      scan(u[0], u[1], { label: u[0] + " (" + u[2] + ")", district: u[2],
                         slug: d[1], lat: d[2], lng: d[3], post: "",
                         note: "", upazila: u[0] }, 3);
    });
    if (!cands.length) return null;
    var pool = cands;
    if (destFrom >= 0) {
      var after = cands.filter(function (c) { return c.pos >= destFrom; });
      if (after.length) pool = after;
    }
    pool.sort(function (a, b) {
      if (a.exact !== b.exact) return a.exact ? -1 : 1;
      if (a.len !== b.len) return b.len - a.len;   // লম্বা (নির্দিষ্ট) নাম আগে
      return b.pos - a.pos;
    });
    var best = pool[0].entry;
    // উপজেলা মিলেছে কিন্তু সার্চে অন্য জেলার নামও আছে (একই নামের উপজেলা
    // একাধিক জেলায় থাকে, যেমন কালীগঞ্জ): উল্লেখ করা জেলার উপজেলা থাকলে
    // সেটাই, না থাকলে উল্লেখ করা জেলার আবহাওয়াই ঠিক হবে
    if (best.upazila) {
      var districtCand = null, sameUpazila = null;
      pool.forEach(function (c) {
        var e = c.entry;
        if (!e.upazila && !e.post && e.label === e.district &&
            e.district !== best.district && !districtCand) {
          districtCand = e;
        }
      });
      if (districtCand) {
        pool.forEach(function (c) {
          var e = c.entry;
          if (e.upazila === best.upazila &&
              e.district === districtCand.district) sameUpazila = e;
        });
        best = sameUpazila || districtCand;
      }
    }
    // একই জেলার নির্দিষ্ট জায়গা মিললে জেলা সদরের বদলে সেটাই (আরও নির্ভুল)
    if (!best.post) {
      for (var i = 0; i < pool.length; i++) {
        var e = pool[i].entry;
        if (e.post && e.district === best.district) { best = e; break; }
      }
    }
    return best;
  }

  // WMO weather_code -> বাংলা বিবরণ + চিহ্ন
  function condition(code) {
    if (code === 0) return ["☀️", "পরিষ্কার আকাশ"];
    if (code === 1) return ["🌤️", "প্রায় পরিষ্কার আকাশ"];
    if (code === 2) return ["⛅", "আংশিক মেঘলা"];
    if (code === 3) return ["☁️", "মেঘলা আকাশ"];
    if (code === 45 || code === 48) return ["🌫️", "কুয়াশা"];
    if (code >= 51 && code <= 57) return ["🌦️", "গুঁড়ি গুঁড়ি বৃষ্টি"];
    if (code >= 61 && code <= 67) return ["🌧️", "বৃষ্টি হচ্ছে"];
    if (code >= 71 && code <= 77) return ["❄️", "তুষারপাত"];
    if (code >= 80 && code <= 82) return ["🌧️", "বৃষ্টির ঝাপটা"];
    if (code === 85 || code === 86) return ["🌨️", "তুষার ঝাপটা"];
    if (code >= 95) return ["⛈️", "বজ্রঝড়"];
    return ["🌦️", "আবহাওয়া"];
  }
  function isRain(code) {
    return (code >= 51 && code <= 67) || (code >= 80 && code <= 82) ||
           code >= 95;
  }

  // নিয়মভিত্তিক বাংলা সাজেশন (সর্বোচ্চ দুটি লাইন)
  function suggestions(w) {
    var out = [];
    var rainP = w.rainProb;
    if (w.code >= 95) {
      out.push("বজ্রঝড়ের সময় খোলা জায়গা, নদী ও পাহাড়ি পথ এড়িয়ে নিরাপদ " +
               "জায়গায় থাকুন; আজ ইনডোর (ঘরের ভেতরের) জায়গা ঘোরা ভালো।");
    } else if (isRain(w.code) || (rainP != null && rainP >= 60)) {
      out.push("বৃষ্টির সম্ভাবনা বেশি — ছাতা বা রেইনকোট সঙ্গে রাখুন, আজ " +
               "জাদুঘরসহ ইনডোর জায়গা আগে ঘুরুন; পিচ্ছিল পথে সাবধানে হাঁটুন।");
    } else if (rainP != null && rainP >= 40) {
      out.push("বৃষ্টি হতে পারে — ছাতা সঙ্গে রাখুন, ঘোরার পরিকল্পনায় " +
               "ইনডোর জায়গার বিকল্পও রাখুন।");
    } else if (w.temp >= 35 || (w.tMax != null && w.tMax >= 37)) {
      out.push("প্রচণ্ড গরম — সঙ্গে পানি রাখুন, দুপুরের রোদ এড়িয়ে সকাল " +
               "ও বিকালে ঘুরুন, ছায়ায় বিশ্রাম নিন।");
    } else if (w.temp >= 32) {
      out.push("গরম আছে — সঙ্গে পানি রাখুন, সকাল-বিকাল ঘোরা আরামদায়ক " +
               "হবে; দুপুরে ছায়া খুঁজুন।");
    } else if (w.temp <= 15 || (w.tMin != null && w.tMin <= 12)) {
      out.push("ঠান্ডা আছে — গরম কাপড় পরে বের হোন; সকালে কুয়াশা থাকলে " +
               "যাত্রায় বাড়তি সাবধানতা নিন।");
    } else if (w.temp <= 20) {
      out.push("আবহাওয়া ঠান্ডা-ঠান্ডা — হালকা গরম কাপড় সঙ্গে রাখলে " +
               "ঘোরা আরামদায়ক হবে।");
    } else {
      out.push("আবহাওয়া ঘোরার জন্য উপযুক্ত — আজ বাইরে ঘুরতে বের হতে পারেন।");
    }
    if (w.wind != null && w.wind >= 40) {
      out.push("বাতাস জোরে বইছে — নৌকা, নদী বা সমুদ্রের দিকে গেলে " +
               "স্থানীয় নির্দেশনা মেনে সাবধানে যান।");
    } else if (w.humidity != null && w.humidity >= 85 && w.temp >= 30 &&
               out.length < 2) {
      out.push("আর্দ্রতা বেশি, গরম বেশি লাগতে পারে — পানি খান, হালকা " +
               "কাপড় পরুন।");
    }
    return out;
  }

  function render(box, place, w) {
    var cond = condition(w.code);
    var range = (w.tMax != null && w.tMin != null)
      ? "আজ সর্বোচ্চ " + bnNum(Math.round(w.tMax)) + "° / সর্বনিম্ন " +
        bnNum(Math.round(w.tMin)) + "° সে."
      : "";
    function tile(k, v) {
      return '<li><span class="vrg-weather-k">' + k +
             '</span><span class="vrg-weather-v">' + v + "</span></li>";
    }
    var links = "";
    if (place.post) {
      links += '<a href="posts/' + esc(place.post) + '">📍 ' +
               esc(place.label) + " পোস্টটি পড়ুন</a>";
    }
    if (place.slug) {
      links += '<a href="districts/' + esc(place.slug) + '">📖 ' +
               esc(place.district) + " জেলা গাইড</a>" +
               '<a href="posts/' + esc(place.slug) +
               '-hotels">🏨 হোটেল ও থাকার জায়গা</a>';
    }
    box.innerHTML =
      '<div class="vrg-weather-head">' +
        '<h2 class="vrg-weather-title">' + cond[0] + " " +
          esc(place.label) + " — আজকের আবহাওয়া</h2>" +
        '<p class="vrg-weather-cond">' + esc(cond[1]) + "</p>" +
        (range ? '<p class="vrg-weather-range">' + range + "</p>" : "") +
      "</div>" +
      '<ul class="vrg-weather-stats">' +
        tile("এখন তাপমাত্রা", bnNum(Math.round(w.temp)) + "° সে.") +
        tile("আর্দ্রতা", w.humidity != null
             ? bnNum(Math.round(w.humidity)) + "%" : "—") +
        tile("বাতাসের গতি", w.wind != null
             ? bnNum(Math.round(w.wind)) + " কিমি/ঘণ্টা" : "—") +
        tile("আজ বৃষ্টির সম্ভাবনা", w.rainProb != null
             ? bnNum(Math.round(w.rainProb)) + "%" : "—") +
      "</ul>" +
      '<div class="vrg-weather-tip">' +
        suggestions(w).map(function (s) {
          return "<p>💡 " + esc(s) + "</p>";
        }).join("") +
        (place.note
          ? '<p class="vrg-weather-note">⚠️ ' + esc(place.note) + "</p>"
          : "") +
        (links ? '<div class="vrg-weather-links">' + links + "</div>" : "") +
      "</div>" +
      '<p class="vrg-weather-src">আবহাওয়ার তথ্য: <a href="https://open-meteo.com/" ' +
      'target="_blank" rel="noopener">Open-Meteo</a> (আনুমানিক) — বের হওয়ার ' +
      "আগে আবার দেখে নিন।</p>";
    box.hidden = false;
  }

  function num(v) {
    return (typeof v === "number" && isFinite(v)) ? v : null;
  }

  function fetchWeather(place) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + place.lat +
      "&longitude=" + place.lng +
      "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
      "&daily=precipitation_probability_max,temperature_2m_max,temperature_2m_min" +
      "&timezone=Asia%2FDhaka&forecast_days=1";
    var opts = {};
    var timer = null;
    if (window.AbortController) {
      var ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, 7000);
    }
    return fetch(url, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("weather http " + r.status);
      return r.json();
    }).then(function (data) {
      var cur = (data && data.current) || {};
      var daily = (data && data.daily) || {};
      var temp = num(cur.temperature_2m);
      if (temp == null) throw new Error("weather: no temperature");
      function day0(arr) { return num(arr && arr[0]); }
      return {
        temp: temp,
        humidity: num(cur.relative_humidity_2m),
        code: num(cur.weather_code) || 0,
        wind: num(cur.wind_speed_10m),
        rainProb: day0(daily.precipitation_probability_max),
        tMax: day0(daily.temperature_2m_max),
        tMin: day0(daily.temperature_2m_min)
      };
    });
  }

  // একই জায়গার আবহাওয়া ৩০ মিনিট session cache-এ (API-তে বাড়তি চাপ নয়)
  function cachedWeather(place) {
    var key = "vrgWeather:" + place.lat + "," + place.lng;
    try {
      var hit = JSON.parse(sessionStorage.getItem(key) || "null");
      if (hit && hit.w && Date.now() - hit.t < 30 * 60 * 1000) {
        return Promise.resolve(hit.w);
      }
    } catch (e) { /* cache না থাকলেও চলবে */ }
    return fetchWeather(place).then(function (w) {
      try {
        sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), w: w }));
      } catch (e) { /* ignore */ }
      return w;
    });
  }

  function emit(name, place) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: place }));
    } catch (e) { /* পুরনো ব্রাউজার */ }
  }

  var started = false;
  function show(place) {
    if (!place || started) return;
    started = true;
    var box = document.getElementById("weatherCard");
    if (!box || !window.fetch) return;
    // সার্চ পেজ যাতে ফলাফলের হিসাবে এই কার্ডটাও গুনতে পারে
    emit("vrg-weather:matched", place);
    cachedWeather(place).then(function (w) {
      render(box, place, w);
    }).catch(function () {
      box.hidden = true; // API ব্যর্থ হলে চুপচাপ লুকানো; সার্চ ঠিক থাকবে
      box.innerHTML = "";
      emit("vrg-weather:failed", place);
    });
  }

  // সরাসরি নাম না মিললে: সার্চ ফলাফলের প্রথম নির্দিষ্ট জায়গা/জেলা গাইড
  // পোস্টের জেলা থেকে আবহাওয়া (যেমন "উত্তরা গণভবন" -> নাটোর)
  function fallbackFromResults(query) {
    var grid = document.getElementById("searchGrid");
    if (!grid || !window.MutationObserver) return;
    var q = norm(query);
    if (q.length < 3 || GENERIC[q]) return;
    var done = false;
    function check() {
      if (done || started) return true;
      var cards = grid.querySelectorAll(".search-card");
      if (!cards.length) return false;
      done = true;
      for (var i = 0; i < Math.min(cards.length, 6); i++) {
        var titleEl = cards[i].querySelector("h3 a");
        if (!titleEl || norm(titleEl.textContent).indexOf(q) === -1) continue;
        var chips = cards[i].querySelectorAll(".chip");
        var cat = "", district = "";
        chips.forEach(function (ch) {
          var t = ch.textContent.trim();
          if (t.indexOf("📍") === 0) district = t.replace("📍", "").trim();
          else if (!cat) cat = t;
        });
        if ((cat === "দর্শনীয় স্থান" || cat === "জেলা গাইড") &&
            districtByName[district]) {
          var d = districtByName[district];
          show({ label: d[0], district: d[0], slug: d[1], lat: d[2],
                 lng: d[3], post: "", note: "" });
          return true;
        }
      }
      return true;
    }
    if (check()) return;
    var obs = new MutationObserver(function () {
      if (check()) obs.disconnect();
    });
    obs.observe(grid, { childList: true });
    setTimeout(function () { obs.disconnect(); }, 8000);
  }

  function init() {
    var box = document.getElementById("weatherCard");
    if (!box) return;
    var query = "";
    try {
      query = new URLSearchParams(window.location.search).get("q") || "";
    } catch (e) { query = ""; }
    query = query.trim();
    if (!query) return;
    var place = null;
    try { place = matchQuery(query); } catch (e) { place = null; }
    if (place) show(place);
    else fallbackFromResults(query);
  }

  // সার্চ পেজ ফলাফল গণনায় আবহাওয়া কার্ড ধরতে এই হুক ব্যবহার করে
  window.VrgWeather = { matchQuery: matchQuery };

  // defer স্ক্রিপ্ট DOMContentLoaded-এর আগেই চলে (readyState "interactive"),
  // কিন্তু aliases.js/upazilas-data.js এই ফাইলের পরে লোড হয় — defer হলে
  // DOMContentLoaded পর্যন্ত অপেক্ষা না করলে উপজেলার নাম মেলে না,
  // আবহাওয়া কার্ড আসে না (লাইভে শৈলকুপা সার্চে দেখা গেছে)।
  var isDefer = document.currentScript && document.currentScript.defer;
  if (document.readyState === "loading" || isDefer) {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
