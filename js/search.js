// ভ্রমণ আর গল্প — ফুল-টেক্সট সার্চ
// পোস্টের সব জায়গায় শব্দটা থাকলেই ফলাফলে আসবে (বাংলা ও ইংরেজি নাম দুটোই)।
// ইনডেক্স (js/search-index.js) সার্চ বাক্সে প্রথম ক্লিক/লেখার সময়ই লোড হয় —
// পেজ খোলার সময় বাড়তি ওজন নেই।
// গতি: ইনডেক্স লোডের সময়ই সব normalized haystack, alias map আর head-word
// map তৈরি হয়ে যায়; প্রতি keystroke-এ শুধু সস্তা indexOf/score হয়,
// আগের query-র ফল cache-এ থাকে, লেখা থামলে ২৫০ms পর খোঁজে (debounce)।
(function () {
  "use strict";
  // সংস্করণ: এই script-এর নিজের URL-এর ?v= থেকে — HTML-এ ?v= বদলালেই
  // aliases/search-index-ও নতুন করে লোড হবে, এখানে আলাদা করে বদলাতে হবে না।
  var VERSION = (function () {
    try {
      var src = (document.currentScript && document.currentScript.src) || "";
      if (!src) {
        var tags = document.querySelectorAll('script[src*="js/search."]');
        if (tags.length) src = tags[tags.length - 1].src || "";
      }
      var m = /[?&]v=([^&]+)/.exec(src);
      if (m) return decodeURIComponent(m[1]);
    } catch (e) { /* নিচের fallback */ }
    return "20261218audit";
  })();
  var BN_DIGITS = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
                    "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

  // tools/build_posts.py-এর norm_text()-এর সঙ্গে মিলিয়ে রাখতে হবে
  function norm(s) {
    return String(s || "").normalize("NFC").toLowerCase()
      .replace(/\u09df/g, "\u09af\u09bc").replace(/\u09dc/g, "\u09a1\u09bc").replace(/\u09dd/g, "\u09a2\u09bc")
      .replace(/[‌‍]/g, "")
      .replace(/[০-৯]/g, function (d) { return BN_DIGITS[d]; })
      .replace(/(\d)[-,](?=\d)/g, "$1")
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function bnNum(n) { return n.toLocaleString(document.documentElement.lang === "en" ? "en-US" : "bn-BD"); }

  // বাংলিশ শব্দ -> বাংলা শব্দ (narsindhi hotel / sylhet cha bagan লিখলেও ফল আসবে)
  var BANGLISH_WORDS = {
    hotel: ["হোটেল"], hostel: ["হোস্টেল"], resort: ["রিসোর্ট"], cottage: ["কটেজ"],
    park: ["পার্ক", "উদ্যান"], parks: ["পার্ক", "উদ্যান"], ecopark: ["ইকো পার্ক", "পার্ক"],
    eco: ["ইকো"], lake: ["লেক"], zoo: ["চিড়িয়াখানা"], museum: ["জাদুঘর"],
    bus: ["বাস"], train: ["ট্রেন"], launch: ["লঞ্চ"], lonch: ["লঞ্চ"],
    nouka: ["নৌকা"], boat: ["নৌকা"], houseboat: ["হাউসবোট"],
    khabar: ["খাবার"], food: ["খাবার"], khawa: ["খাওয়া"], restaurant: ["রেস্তোরাঁ", "খাবার"],
    cha: ["চা"], tea: ["চা"], bagan: ["বাগান"], baghan: ["বাগান"], garden: ["বাগান"],
    nodi: ["নদী"], river: ["নদী"], pahar: ["পাহাড়"], hill: ["পাহাড়"], mountain: ["পাহাড়"],
    somudro: ["সমুদ্র"], sea: ["সমুদ্র"], soikot: ["সৈকত"], beach: ["সৈকত"],
    dweep: ["দ্বীপ"], dip: ["দ্বীপ"], island: ["দ্বীপ"],
    jhorna: ["ঝরনা", "ঝর্ণা"], jharna: ["ঝরনা", "ঝর্ণা"], waterfall: ["ঝরনা", "ঝর্ণা"],
    mosjid: ["মসজিদ"], mosque: ["মসজিদ"], mondir: ["মন্দির"], temple: ["মন্দির"],
    bazar: ["বাজার"], market: ["বাজার"], ghat: ["ঘাট"], setu: ["সেতু"], bridge: ["সেতু"],
    vromon: ["ভ্রমণ"], bhromon: ["ভ্রমণ"], travel: ["ভ্রমণ"], tour: ["ভ্রমণ"],
    guide: ["গাইড"], ticket: ["টিকিট"], vara: ["ভাড়া"], bhara: ["ভাড়া"], fare: ["ভাড়া"],
    phone: ["নম্বর", "ফোন"], number: ["নম্বর"], namber: ["নম্বর"],
    thaka: ["থাকা"], stay: ["থাকা"], thakbo: ["থাকা"], dekhar: ["দেখার"],
    jayga: ["জায়গা"], jaiga: ["জায়গা"], place: ["জায়গা", "স্থান"],
    station: ["স্টেশন"], haor: ["হাওর"], bon: ["বন"], forest: ["বন"],
    gram: ["গ্রাম"], village: ["গ্রাম"], shohor: ["শহর"], city: ["শহর"],
    jela: ["জেলা"], zila: ["জেলা"], district: ["জেলা"],
    bivag: ["বিভাগ"], division: ["বিভাগ"], desh: ["দেশ"], bidesh: ["বিদেশ"],
    visa: ["ভিসা"], passport: ["পাসপোর্ট"], budget: ["বাজেট"],
    khoroch: ["খরচ"], cost: ["খরচ"], dam: ["দাম"], price: ["দাম"],
    sokal: ["সকাল"], morning: ["সকাল"], rat: ["রাত"], night: ["রাত"],
    dupur: ["দুপুর"], bikal: ["বিকেল"], somoy: ["সময়"], time: ["সময়"],
    jabo: ["যাব"], jawa: ["যাওয়া"], kivabe: ["কীভাবে", "কীভাবে"],
    dorshonio: ["দর্শনীয়"], dorshoniyo: ["দর্শনীয়"], dorshonyo: ["দর্শনীয়"],
    darshaniya: ["দর্শনীয়"], sightseeing: ["দর্শনীয়"], tourist: ["দর্শনীয়"],
    sthan: ["স্থান"], stan: ["স্থান"], places: ["স্থান", "জায়গা"],
    hotels: ["হোটেল"], guides: ["গাইড"], resorts: ["রিসোর্ট"],
    famous: ["বিখ্যাত"],
    bikhato: ["বিখ্যাত"], popular: ["জনপ্রিয়"], jonoprio: ["জনপ্রিয়"],
    doi: ["দই"], rosmalai: ["রসমালাই"], misti: ["মিষ্টি"], ilish: ["ইলিশ"],
    gur: ["গুড়"], aam: ["আম"], lichu: ["লিচু"], kacchi: ["কাচ্চি"],
    biriyani: ["বিরিয়ানি"], biryani: ["বিরিয়ানি"], mejban: ["মেজবান"],
    chuijhal: ["চুইঝাল"], satkora: ["সাতকরা"], shutki: ["শুঁটকি"], pitha: ["পিঠা"]
  };
  // বাংলিশ বিকল্পগুলো আগেই normalized (প্রতি query/doc-এ norm নয়)
  var BANGLISH_NORM = {};
  Object.keys(BANGLISH_WORDS).forEach(function (k) {
    BANGLISH_NORM[k] = BANGLISH_WORDS[k].map(norm);
  });
  // কাছাকাছি বানান মেলানো: ph=f, bh=v, dh=d, th=t, sh=s, ch=c, j=z, দ্বিগুণ অক্ষর একটা
  function canonLatin(t) {
    if (!/^[a-z0-9]+$/.test(t)) return t;
    return t.replace(/ph/g, "f").replace(/bh/g, "v").replace(/dh/g, "d")
      .replace(/th/g, "t").replace(/kh/g, "k").replace(/gh/g, "g")
      .replace(/sh/g, "s").replace(/ch/g, "c").replace(/jh/g, "j")
      .replace(/ew/g, "iu").replace(/ow/g, "ou")
      .replace(/j/g, "z").replace(/y/g, "i").replace(/ee/g, "i").replace(/oo/g, "u")
      .replace(/(.)\1+/g, "$1");
  }
  function editDist(a, b, maxD) {
    if (Math.abs(a.length - b.length) > maxD) return 99;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var rowMin = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > maxD) return 99; // early exit
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }


  // বাংলা শব্দ -> Banglish/English বানান (রোমানাইজেশন)
  // পোস্টের ভেতরের বাংলা নাম Banglish-এ খুঁজলেও মিলবে:
  // kobi -> কবি, golam -> গোলাম, mostifa/mostafa -> মোস্তফা, johan -> জোহান
  var BN_CONS = { "ক":"k","খ":"kh","গ":"g","ঘ":"gh","ঙ":"ng","চ":"c","ছ":"ch","জ":"j",
    "ঝ":"jh","ঞ":"n","ট":"t","ঠ":"th","ড":"d","ঢ":"dh","ণ":"n","ত":"t","থ":"th",
    "দ":"d","ধ":"dh","ন":"n","প":"p","ফ":"f","ব":"b","ভ":"bh","ম":"m","য":"j",
    "র":"r","ল":"l","শ":"sh","ষ":"sh","স":"s","হ":"h","ৎ":"t" };
  var BN_VOWEL = { "অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","ঋ":"ri",
    "এ":"e","ঐ":"oi","ও":"o","ঔ":"ou" };
  var BN_SIGN = { "া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ৃ":"ri","ে":"e",
    "ৈ":"oi","ো":"o","ৌ":"ou","ং":"ng","ঃ":"h","ঁ":"" };
  function bnToLatin(w, dropInherent) {
    var out = "", chars = Array.from(w);
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i], next = chars[i + 1] || "";
      // ড় ঢ় য় (নুকতা)
      if ((ch === "ড" || ch === "ঢ" || ch === "য") && next === "়") {
        var base = ch === "য" ? "y" : "r";
        var after = chars[i + 2] || "";
        if (BN_SIGN[after] != null && after !== "ং" && after !== "ঃ") { out += base + BN_SIGN[after]; i += 2; }
        else if (after === "্") { out += base; i += 2; }
        else { out += base + (i + 2 >= chars.length || dropInherent ? "" : "o"); i += 1; }
        continue;
      }
      if (BN_CONS[ch]) {
        if (next === "্") { out += BN_CONS[ch]; i++; }              // হসন্ত — স্বর নেই
        else if (BN_SIGN[next] != null && next !== "ং" && next !== "ঃ" && next !== "ঁ") {
          out += BN_CONS[ch] + BN_SIGN[next]; i++;
        } else {
          // সহজাত স্বর; শব্দের শেষে সাধারণত শোনা যায় না
          out += BN_CONS[ch] + (i === chars.length - 1 || dropInherent ? "" : "o");
        }
      } else if (BN_VOWEL[ch]) out += BN_VOWEL[ch];
      else if (BN_SIGN[ch] != null) out += BN_SIGN[ch];
      else if (/[a-z0-9]/.test(ch)) out += ch;
    }
    return out;
  }

  var docs = null, loadPromise = null, loadAttempt = 0;
  var resultCache = new Map(), relatedCache = new Map();
  // alias map (একবার তৈরি): ইংরেজি নাম -> বাংলা নাম (normalized)
  var engPhraseToBn = null, engTokenToBn = null, engCanonToBn = null, bnTokenToEng = null;
  var aliasBnKeys = null; // পরিচিত বাংলা জায়গার নামের সেট (normalized)
  // fuzzy map: canon alias শব্দ -> doc index তালিকা; head শব্দ -> doc index তালিকা
  var canonWordDocs = null, headWordDocs = null, headWords = null;
  var bodyWordDocs = null, bodyWords = null;
  var romanWordDocs = null, romanWords = null;

  function buildAliasMaps() {
    engPhraseToBn = new Map(); engTokenToBn = new Map(); engCanonToBn = new Map(); bnTokenToEng = new Map();
    aliasBnKeys = {};
    var aliases = window.PLACE_ALIASES || {};
    Object.keys(aliases).forEach(function (bnName) {
      var bnN = norm(bnName);
      if (bnN) aliasBnKeys[bnN] = true;
      // বাংলা শব্দ -> English/Banglish শব্দ (ঝিনাইদহ পার্ক লিখলেও park-ওয়ালা লেখা মিলবে)
      if (bnN.indexOf(" ") === -1) {
        if (!bnTokenToEng.has(bnN)) bnTokenToEng.set(bnN, []);
        (aliases[bnName] || []).forEach(function (eng) {
          var engN = norm(eng);
          if (engN && engN.indexOf(" ") === -1 &&
              bnTokenToEng.get(bnN).indexOf(engN) === -1) bnTokenToEng.get(bnN).push(engN);
        });
      }
      (aliases[bnName] || []).forEach(function (eng) {
        var engN = norm(eng);
        if (!engN) return;
        if (!engPhraseToBn.has(engN)) engPhraseToBn.set(engN, []);
        if (engPhraseToBn.get(engN).indexOf(bnN) === -1) engPhraseToBn.get(engN).push(bnN);
        if (engN.indexOf(" ") === -1) {
          if (!engTokenToBn.has(engN)) engTokenToBn.set(engN, []);
          if (engTokenToBn.get(engN).indexOf(bnN) === -1) engTokenToBn.get(engN).push(bnN);
          var c = canonLatin(engN);
          if (!engCanonToBn.has(c)) engCanonToBn.set(c, []);
          if (engCanonToBn.get(c).indexOf(bnN) === -1) engCanonToBn.get(c).push(bnN);
        }
      });
    });
  }

  var CAT_RANK = { "জেলা গাইড": 0, "হোটেল ও রিসোর্ট": 1, "ট্রেনের তথ্য": 2,
                   "বাসের তথ্য": 2, "দর্শনীয় স্থান": 3, "ভ্রমণ টিপস": 4, "বিশ্বভ্রমণ": 5 };

  function prepareDoc(d, i) {
    if (d._ready) return d;
    d._i = i;
    d.nTitle = d.nTitle != null ? d.nTitle : norm(d.title);
    d.nDistrict = d.nDistrict != null ? d.nDistrict : norm(d.district);
    d.nCategory = d.nCategory != null ? d.nCategory : norm(d.category);
    d.nDesc = d.nDesc != null ? d.nDesc : norm(d.desc);
    d.nAliases = d.nAliases != null ? d.nAliases : norm(d.aliases || "");
    d.body = d.body || "";
    d.titleWords = d.nTitle ? d.nTitle.split(" ") : [];
    d.aliasWords = d.nAliases ? d.nAliases.split(" ") : [];
    d.aliasCanon = d.aliasCanon || d.aliasWords.map(canonLatin);
    d.catRank = CAT_RANK[d.category] != null ? CAT_RANK[d.category] : 6;
    // জেলার নাম বন্ধনীর অংশ ছাড়া ("পটুয়াখালী (কুয়াকাটা)" -> "পটুয়াখালী")
    d.nDistrictClean = norm(String(d.district || "").replace(/\s*\(.*?\)\s*$/, ""));
    // পেজের ধরন: জেলার মূল গাইড পোস্ট / জেলা হাব / হোটেল পোস্ট / পার্ক পোস্ট।
    // মূল গাইড চেনা: posts/<জেলার ইংরেজি নাম>-travel-guide — তাই বিরিশিরি/
    // কুয়াকাটা/সোনারগাঁও (জায়গার গাইড) জেলার মূল গাইড বলে গণ্য হয় না।
    var slug = d.url.indexOf("posts/") === 0 ? d.url.slice(6) : "";
    d.isHub = d.url.indexOf("districts/") === 0;
    d.isHotelPost = !!slug && d.category === "হোটেল ও রিসোর্ট";
    d.isParksPost = /-parks$/.test(slug);
    d.isGuidePost = false;
    if (slug && d.category === "জেলা গাইড" && /-travel-guide$/.test(slug) &&
        bnTokenToEng && d.nDistrictClean) {
      var base = slug.replace(/-travel-guide$/, "").replace(/[^a-z0-9]/g, "");
      var engs = bnTokenToEng.get(d.nDistrictClean) || [];
      d.isGuidePost = engs.some(function (e) {
        return e.replace(/[^a-z0-9]/g, "") === base;
      });
    }
    // হোটেল পোস্টের শিরোনামে "(৭৫টি)" — সাধারণ হোটেল খোঁজে বেশি হোটেলের পোস্ট আগে
    var hm = /\(([০-৯0-9]+)টি\)/.exec(d.title || "");
    d.hotelCount = hm ? parseInt(norm(hm[1]), 10) || 0 : 0;
    if (d.url === "train" && d.extra) {
      d.stations = d.extra.split("|");
      d.stationNorms = d.stations.map(norm);
      d.stationSet = {};
      d.stations.forEach(function (s) { d.stationSet[s] = true; });
    }
    d._ready = true;
    return d;
  }

  function prepareAll(list) {
    docs = list;
    resultCache.clear(); relatedCache.clear();
    buildAliasMaps();
    canonWordDocs = new Map(); headWordDocs = new Map(); bodyWordDocs = new Map();
    romanWordDocs = null; romanWords = null;
    list.forEach(function (d, i) {
      prepareDoc(d, i);
      var seenC = {};
      d.aliasCanon.forEach(function (w) {
        if (!w || seenC[w]) return; seenC[w] = true;
        if (!canonWordDocs.has(w)) canonWordDocs.set(w, []);
        canonWordDocs.get(w).push(i);
      });
      // শিরোনাম/জেলা/ক্যাটাগরি/বর্ণনার শব্দ — বাংলা বানানভেদ (বিছানাকান্দি) ধরতে
      var seenH = {};
      [[d.nTitle, 115], [d.nDistrict, 95], [d.nDesc, 60], [d.nCategory, 55]]
        .forEach(function (field) {
          field[0].split(" ").forEach(function (w) {
            if (w.length < 4 || /^[a-z0-9]+$/.test(w)) return;
            if (seenH[w] != null && seenH[w] >= field[1]) return;
            seenH[w] = field[1];
          });
        });
      Object.keys(seenH).forEach(function (w) {
        if (!headWordDocs.has(w)) headWordDocs.set(w, []);
        headWordDocs.get(w).push([i, seenH[w]]);
      });
      // পোস্টের ভেতরের লেখার শব্দ — বানানভেদে খুঁজলেও আসবে
      // (যেমন শোলকুপা লিখলে শৈলকুপা-ওয়ালা ঝিনাইদহ পোস্ট)
      var seenB = {};
      (d.body || "").split(" ").forEach(function (w) {
        if (w.length < 5 || seenB[w] || /^[a-z0-9]+$/.test(w)) return;
        seenB[w] = true;
        if (!bodyWordDocs.has(w)) bodyWordDocs.set(w, []);
        bodyWordDocs.get(w).push(i);
      });
    });
    headWords = Array.from(headWordDocs.keys());
    bodyWords = Array.from(bodyWordDocs.keys());
    return docs;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () {
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("load failed: " + src));
      };
      document.body.appendChild(s);
    });
  }

  function loadIndex(base) {
    if (docs) return Promise.resolve(docs);
    if (loadPromise) return loadPromise;
    loadAttempt++;
    var bust = loadAttempt > 1 ? "&r=" + Date.now() : ""; // retry-তে cache এড়ানো
    var chain = window.PLACE_ALIASES
      ? Promise.resolve()
      : loadScript(base + "js/aliases.js?v=" + VERSION + bust).catch(function () { /* alias ছাড়াও চলবে */ });
    loadPromise = chain.then(function () {
      return loadScript(base + "js/search-index.js?v=" + VERSION + bust);
    }).then(function () {
      var idx = window.SEARCH_INDEX;
      if (!idx || !idx.d) throw new Error("search index missing");
      var vocab = idx.v.split(" ");
      // body encoding v2 (tools/build_posts.py enc_id): space-ছাড়া
      // variable-length code, প্রথম অক্ষরেই দৈর্ঘ্য বোঝা যায়।
      var A62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
      var decodeBody = function (code) {
        if (!code) return "";
        if (idx.f !== 2) { // পুরোনো base36 space-আলাদা ফরম্যাট
          return code.split(" ").map(function (id) {
            return vocab[parseInt(id, 36)] || "";
          }).join(" ");
        }
        var out = [], i = 0;
        while (i < code.length) {
          var a = A62.indexOf(code.charAt(i));
          if (a < 0) { i++; continue; }
          if (a < 36) { out.push(vocab[a] || ""); i += 1; }
          else if (a < 56) {
            out.push(vocab[36 + (a - 36) * 62 + A62.indexOf(code.charAt(i + 1))] || "");
            i += 2;
          } else {
            out.push(vocab[1276 + (a - 56) * 3844 +
              A62.indexOf(code.charAt(i + 1)) * 62 +
              A62.indexOf(code.charAt(i + 2))] || "");
            i += 3;
          }
        }
        return out.join(" ");
      };
      var list = idx.d.map(function (d, i) {
        return {
          title: d[0], url: d[1], district: d[2], category: d[3], desc: d[4],
          aliases: d[5] || "", extra: d[6] || "",
          cover: (d[7] || "").replace(/^~w\//, "https://commons.wikimedia.org/wiki/Special:FilePath/").replace(/^~\//, "https://vromonargolpo.com/"), date: d[8] || "", minutes: d[9] || 1, credit: d[10] || "",
          titleEn: d[11] || "", districtEn: d[12] || "", categoryEn: d[13] || "", descEn: d[14] || "",
          body: decodeBody(idx.b[i] || "")
        };
      });
      return prepareAll(list);
    }).catch(function (e) {
      loadPromise = null; // ব্যর্থ হলে আবার চেষ্টা করা যাবে — reload লাগবে না
      throw e;
    });
    return loadPromise;
  }

  function countOccFrom(hay, needle, from) {
    var n = 0, i = from;
    while (i !== -1 && n < 5) { n++; i = hay.indexOf(needle, i + needle.length); }
    return n;
  }

  // রোমানাইজেশন ইনডেক্স প্রথম Banglish/English খোঁজেই তৈরি হয় (lazy) —
  // বাংলা সার্চে বাড়তি সময় লাগে না
  function buildRomanIndex() {
    if (romanWordDocs || !docs) return;
    romanWordDocs = new Map();
    var romanCache = new Map();
    docs.forEach(function (d, i) {
      // রোমানাইজেশন ইনডেক্স: head + ভেতরের সব বাংলা শব্দের Banglish রূপ
      // (কবি-র মতো ছোট শব্দও — তাই length >= 3)
      var seenR = {};
      var addRoman = function (w, score) {
        if (w.length < 3 || /^[a-z0-9]+$/.test(w)) return;
        var rs = romanCache.get(w);
        if (rs === undefined) {
          // দুই রূপ: সহজাত স্বরসহ (mostofa) আর ছাড়া (tajhat, mostfa)
          rs = [canonLatin(bnToLatin(w)), canonLatin(bnToLatin(w, true))]
            .filter(function (r, idx, a) { return r.length >= 3 && a.indexOf(r) === idx; });
          romanCache.set(w, rs);
        }
        rs.forEach(function (r) {
          if (seenR[r] == null || seenR[r] < score) seenR[r] = score;
        });
      };
      [[d.nTitle, 75], [d.nDistrict, 70], [d.nDesc, 55], [d.nCategory, 50]]
        .forEach(function (field) {
          field[0].split(" ").forEach(function (w) { addRoman(w, field[1]); });
        });
      var seenWord = {};
      (d.body || "").split(" ").forEach(function (w) {
        if (seenWord[w]) return; seenWord[w] = true; addRoman(w, 38);
      });
      Object.keys(seenR).forEach(function (r) {
        if (!romanWordDocs.has(r)) romanWordDocs.set(r, []);
        romanWordDocs.get(r).push([i, seenR[r]]);
      });

    });
    romanWords = Array.from(romanWordDocs.keys());
  }

  // Latin কাছাকাছি বানান: কোন doc-এ কত score (query প্রতি একবার হিসাব)
  function fuzzyLatinDocs(t) {
    var out = new Map();
    if (t.length < 3) return out;
    var ct = canonLatin(t), maxD = t.length >= 9 ? 2 : 1;
    var put = function (i, score) {
      if (!out.has(i) || out.get(i) < score) out.set(i, score);
    };
    if (canonWordDocs) {
      var exact = canonWordDocs.get(ct);
      if (exact) exact.forEach(function (i) { put(i, 45); });
      if (!exact && t.length >= 5) {
        canonWordDocs.forEach(function (docIdxs, aw) {
          if (aw === ct || Math.abs(aw.length - ct.length) > maxD) return;
          if (ct.length >= 5 && aw.indexOf(ct) !== -1) {
            docIdxs.forEach(function (i) { put(i, 45); });
          } else if (editDist(ct, aw, maxD) <= maxD) {
            docIdxs.forEach(function (i) { put(i, 40); });
          }
        });
      }
    }
    buildRomanIndex();
    // পোস্টের ভেতরের বাংলা শব্দের Banglish রূপে মিল
    // (kobi golam mostifa / johan — হুবহু, অংশ, বা ১-২ অক্ষরের বানানভেদ)
    if (romanWordDocs) {
      var rexact = romanWordDocs.get(ct);
      if (rexact) rexact.forEach(function (pair) { put(pair[0], pair[1]); });
      if (!rexact && t.length >= 4) {
        for (var k = 0; k < romanWords.length; k++) {
          var rw = romanWords[k];
          if (rw === ct) continue;
          var score = 0;
          if (ct.length >= 5 && rw.length > ct.length && rw.indexOf(ct) === 0) score = 34;
          else if (Math.abs(rw.length - ct.length) <= maxD &&
                   rw.charAt(0) === ct.charAt(0) &&
                   editDist(ct, rw, maxD) <= maxD) score = 36;
          if (score) romanWordDocs.get(rw).forEach(function (pair) {
            put(pair[0], Math.min(pair[1], score + 14));
          });
        }
      }
    }
    return out;
  }
  // বাংলা বানানভেদ: বিছানাকান্দি -> বিছনাকান্দি, শোলকুপা -> শৈলকুপা
  // (১-২ অক্ষরের তফাত; head শব্দ + পোস্টের ভেতরের লেখার শব্দ দুটোতেই)
  function fuzzyBnDocs(t) {
    var out = new Map();
    if (!headWords || t.length < 5 || /^[a-z0-9]+$/.test(t)) return out;
    var maxD = t.length >= 9 ? 2 : 1;
    for (var k = 0; k < headWords.length; k++) {
      var w = headWords[k];
      if (Math.abs(w.length - t.length) > maxD) continue;
      if (w.charAt(0) !== t.charAt(0)) continue; // প্রথম অক্ষর মিলতে হবে
      if (editDist(t, w, maxD) <= maxD) {
        headWordDocs.get(w).forEach(function (pair) {
          if (!out.has(pair[0]) || out.get(pair[0]) < pair[1]) out.set(pair[0], pair[1]);
        });
      }
    }
    if (bodyWords) {
      for (var b = 0; b < bodyWords.length; b++) {
        var bw = bodyWords[b];
        if (Math.abs(bw.length - t.length) > maxD) continue;
        if (bw.charAt(0) !== t.charAt(0)) continue;
        if (editDist(t, bw, maxD) <= maxD) {
          bodyWordDocs.get(bw).forEach(function (i) {
            if (!out.has(i)) out.set(i, 30); // ভেতরের লেখার মিল — head-এর চেয়ে কম score
          });
        }
      }
    }
    return out;
  }

  // অ্যাডমিন থেকে বন্ধ করা স্মার্ট টুল সার্চ ফলাফলে আসবে না
  // (js/tools-toggle.js; পেজ index-এ আগের মতোই থাকে)
  function toolDocOff(d) {
    return d && typeof d.url === "string" &&
      d.url.indexOf("smart-tools/") === 0 && window.VAGTools &&
      VAGTools.isOff(d.url.slice("smart-tools/".length));
  }
  document.addEventListener("vag-tools-config", function () {
    resultCache.clear(); relatedCache.clear();
  });

  // সাধারণ (generic) শব্দ: প্রায় সব গাইডের শিরোনামেই থাকে, তাই এগুলো
  // জায়গার নামের চেয়ে বেশি score পেলে ভুল জেলার গাইড আগে চলে আসে
  // (অডিট ২০২৬-১২-২৪: "munshiganjer dorshoniyo sthan"-এ মুন্সীগঞ্জ #৩)।
  var GENERIC = {};
  ["দর্শনীয়", "স্থান", "গাইড", "হোটেল", "রিসোর্ট", "ভ্রমণ", "জায়গা", "দেখার",
   "dorshoniyo", "dorshonio", "dorshonyo", "darshaniya", "sthan", "stan",
   "tourist", "sightseeing", "places", "place", "guide", "guides",
   "hotel", "hotels", "resort", "resorts", "travel", "tour", "vromon", "bhromon"
  ].forEach(function (w) { GENERIC[w] = true; });
  var SIGHT_WORDS = {};
  ["দর্শনীয়", "স্থান", "dorshoniyo", "dorshonio", "dorshonyo", "darshaniya",
   "sthan", "stan", "tourist", "sightseeing", "places", "guide", "guides", "গাইড"
  ].forEach(function (w) { SIGHT_WORDS[w] = true; });

  // সম্বন্ধ পদ: munshiganjer/netrokonar/মুন্সীগঞ্জের/নেত্রকোনার লিখলেও
  // মূল জায়গার নামটা মিলবে। stem শুধু পরিচিত জায়গা/শব্দ হলেই নেওয়া হয়,
  // যাতে সাধারণ শব্দ কেটে ভুল মিল না হয়।
  function stemAlts(t, addAlt) {
    if (/^[a-z0-9]+$/.test(t)) {
      ["er", "ar", "r"].forEach(function (suf) {
        if (t.length <= suf.length + 2 || t.slice(-suf.length) !== suf) return;
        var stem = t.slice(0, -suf.length);
        var bn = (engTokenToBn && engTokenToBn.get(stem)) ||
                 (engCanonToBn && engCanonToBn.get(canonLatin(stem)));
        if (bn || BANGLISH_NORM[stem]) {
          addAlt(stem);
          (bn || []).forEach(addAlt);
          (BANGLISH_NORM[stem] || []).forEach(addAlt);
        }
      });
    } else {
      ["য়ের", "ের", "য়", "র"].forEach(function (suf) {
        if (t.length <= suf.length + 2 || t.slice(-suf.length) !== suf) return;
        var stem = t.slice(0, -suf.length);
        // বানানভেদ: নেত্রকোনা/নেত্রকোণা দুটোই পরিচিত নাম হলে তবেই
        [stem, stem.replace(/না$/, "ণা"), stem.replace(/ণা$/, "না"),
         stem.replace(/নী$/, "ণী"), stem.replace(/ণী$/, "নী")].forEach(function (v) {
          if (aliasBnKeys && aliasBnKeys[v]) {
            addAlt(v);
            ((bnTokenToEng && bnTokenToEng.get(v)) || []).forEach(addAlt);
          }
        });
      });
    }
  }

  // একটি query শব্দের সব রূপ (বাংলা/English/Banglish + সম্বন্ধ পদের মূল নাম)
  function tokenAlts(t) {
    var seen = {}, alts = [];
    var addAlt = function (x) { if (x && !seen[x]) { seen[x] = true; alts.push(x); } };
    addAlt(t);
    (BANGLISH_NORM[t] || []).forEach(addAlt);
    ((engTokenToBn && engTokenToBn.get(t)) ||
     (engCanonToBn && engCanonToBn.get(canonLatin(t))) || []).forEach(addAlt);
    ((bnTokenToEng && bnTokenToEng.get(t)) || []).forEach(addAlt);
    stemAlts(t, addAlt);
    return alts;
  }

  function isVagueHotelQ(q) {
    var n = norm(q);
    return n === "hotel" || n === "hotels" || n === "হোটেল";
  }
  function search(query) {
    var q = norm(query);
    if (!q || !docs) return [];
    var cached = resultCache.get(q);
    if (cached) return cached;
    var tokens = q.split(" ").filter(Boolean);
    // query-স্তরের হিসাব একবারই (doc প্রতি নয়)
    // বহু-শব্দের জায়গার নাম (coxs bazar / saint martin / সেন্ট মার্টিন):
    // ওই শব্দগুলো আলাদাভাবে সাধারণ অর্থে (bazar -> বাজার) মিলবে না,
    // শুধু ওই জায়গাটাই মিলবে — নাহলে সারা দেশের বাজার ফলাফলে আসে
    var phraseSpanBn = {}; // token index -> বাংলা জায়গার নাম
    for (var nGram = 3; nGram >= 2; nGram--) {
      for (var gi = 0; gi + nGram <= tokens.length; gi++) {
        var gram = tokens.slice(gi, gi + nGram).join(" ");
        var gramBn = (engPhraseToBn && engPhraseToBn.get(gram)) ||
                     (aliasBnKeys && aliasBnKeys[gram] ? [gram] : null);
        if (!gramBn || !gramBn.length) continue;
        var overlap = false;
        for (var gj = gi; gj < gi + nGram; gj++) if (phraseSpanBn[gj]) overlap = true;
        if (overlap) continue;
        for (var gk = gi; gk < gi + nGram; gk++) phraseSpanBn[gk] = gramBn[0];
      }
    }
    var tokenInfos = tokens.map(function (t, ti) {
      // প্রতিটি শব্দ আলাদাভাবে সব ভাষায় বাড়ানো হয়; তারপর সব শব্দই মিলতে হবে (AND)।
      // যেমন: jhenaidah park -> (jhenaidah|ঝিনাইদহ) AND (park|পার্ক|উদ্যান)
      var alts = phraseSpanBn[ti]
        ? [t, phraseSpanBn[ti]].filter(function (x, xi, arr) { return arr.indexOf(x) === xi; })
        : tokenAlts(t);
      var latin = /^[a-z0-9]+$/.test(t);
      return {
        t: t, alts: alts, latin: latin,
        // শব্দটা নিজে বা তার সব রূপই generic হলে generic
        generic: !phraseSpanBn[ti] && alts.every(function (a) { return GENERIC[a]; }),
        fuzzy: phraseSpanBn[ti] ? new Map()
               : (latin ? fuzzyLatinDocs(t) : fuzzyBnDocs(t))
      };
    });
    var hasNonGeneric = tokenInfos.some(function (info) { return !info.generic; });
    // query কোন জায়গার কথা বলছে (বাংলা নামের সেট) + উদ্দেশ্য
    var placeBn = {};
    tokenInfos.forEach(function (info) {
      info.alts.forEach(function (a) {
        if (aliasBnKeys && aliasBnKeys[a] && !GENERIC[a]) placeBn[a] = true;
      });
    });
    var sightIntent = tokens.some(function (t) { return SIGHT_WORDS[t]; });
    var hotelIntent = tokens.some(function (t) {
      return t === "hotel" || t === "hotels" || t === "হোটেল" ||
             t === "resort" || t === "resorts" || t === "রিসোর্ট";
    });
    var parkIntent = tokens.some(function (t) {
      return t === "park" || t === "parks" || t === "পার্ক" || t === "উদ্যান";
    });
    var altSet = {};
    tokenInfos.forEach(function (info) { info.alts.forEach(function (a) { altSet[a] = true; }); });
    var phraseBn = ((engPhraseToBn && engPhraseToBn.get(q)) || [])
      .filter(function (bnN) { return !altSet[bnN]; });
    var tokenBn = {}; // token-এর ইংরেজি নাম যেই জেলার, সেই বাংলা নামগুলো
    tokens.forEach(function (t) {
      var list = (engTokenToBn && engTokenToBn.get(t)) ||
                 (engCanonToBn && engCanonToBn.get(canonLatin(t))) || [];
      list.forEach(function (bnN) { if (!altSet[bnN]) tokenBn[bnN] = true; });
    });
    var hasTokenBn = Object.keys(tokenBn).length > 0;
    phraseBn.forEach(function (bnN) { placeBn[bnN] = true; });
    Object.keys(tokenBn).forEach(function (bnN) { placeBn[bnN] = true; });
    // শুধু জায়গার নাম লিখলেও (coxs bazar / কক্সবাজার / sajek) সেই জায়গার
    // মূল গাইডই প্রথমে আসবে — হাব/হোটেল পোস্টের আগে
    Object.keys(phraseSpanBn).forEach(function (k) { placeBn[phraseSpanBn[k]] = true; });
    var exactPlace = phraseBn.length > 0 ||
      (tokens.length === 1 && Object.keys(placeBn).length > 0) ||
      (Object.keys(phraseSpanBn).length > 0 && tokenInfos.every(function (info, ti) {
        return phraseSpanBn[ti] || info.generic;
      }));
    if (exactPlace) sightIntent = true;
    var hasTrainWord = tokens.indexOf("train") !== -1 || tokens.indexOf("ট্রেন") !== -1;
    // utility শব্দে মূল পেজই প্রথমে (audit 2026-12-25: emergency-তে
    // SOS টুল /emergency পেজের আগে ছিল; weather-এ মূল টুল প্রথমে)
    var UTILITY = {
      "emergency": ["emergency", 600], "জরুরি": ["emergency", 600],
      "999": ["emergency", 600], "৯৯৯": ["emergency", 600],
      "weather": ["smart-tools/weather-alert", 600],
      "আবহাওয়া": ["smart-tools/weather-alert", 600],
      "train": ["train", 150], "ট্রেন": ["train", 150],
      "bus": ["bus", 150], "বাস": ["bus", 150],
      "launch": ["launch", 150], "লঞ্চ": ["launch", 150],
      "hotel": ["hotels", 300], "hotels": ["hotels", 300],
      "হোটেল": ["hotels", 300]
    };
    var utility = UTILITY[q] || null;
    var vagueHotel = (q === "hotel" || q === "hotels" || q === "হোটেল");
    var out = [];

    for (var di = 0; di < docs.length; di++) {
      var d = docs[di], score = 0, ok = true;
      for (var ti = 0; ti < tokenInfos.length; ti++) {
        var info = tokenInfos[ti], s = 0;
        for (var a = 0; a < info.alts.length; a++) {
          var at = info.alts[a], as = 0;
          // শিরোনাম: হুবহু শব্দ > শুরুতে > মাঝখানে অংশ (কক্সবাজার > কক্সবাজারের)
          if (d.titleWords.indexOf(at) !== -1) {
            as += 120;
            if (d.titleWords[0] === at) as += 40;
          } else if (d.nTitle.indexOf(at) !== -1) as += 85;
          if (d.nDistrict) {
            if (d.nDistrict === at) as += 110;
            else if (d.nDistrict.indexOf(at) !== -1) as += 65;
          }
          // generic শব্দের alias/desc মিল কম মূল্যের (প্রায় সব পেজের
          // alias-এই hotel/গাইড থাকে); হাব পেজের alias-এ জেলার সব
          // জায়গার নাম থাকে বলে সেটাও কম — নাহলে হাব সবার আগে আসে
          if (d.aliasWords.indexOf(at) !== -1) as += GENERIC[at] ? 20 : (d.isHub ? 25 : 45);
          else if (d.nAliases.indexOf(at) !== -1) as += GENERIC[at] ? 12 : (d.isHub ? 15 : 30);
          if (d.nCategory.indexOf(at) !== -1) as += 55; // হোটেল -> হোটেল পোস্ট আগে
          if (d.nDesc.indexOf(at) !== -1) as += GENERIC[at] ? 10 : 25;
          if (as === 0) {
            var pos = d.body.indexOf(at);
            if (pos !== -1) as += 8 + countOccFrom(d.body, at, pos) * 2;
          } else if (as < 70) {
            var pos2 = d.body.indexOf(at);
            if (pos2 !== -1) as += 6 + countOccFrom(d.body, at, pos2) * 2;
          } // শক্ত field মিল থাকলে body গোনা বাদ — গতি ও প্রাসঙ্গিকতা দুটোই
          if (as > s) s = as;
          if (s >= 200) break; // এর বেশি দরকার নেই
        }
        if (!s && info.fuzzy && info.fuzzy.has(di)) s = info.fuzzy.get(di);
        if (info.generic && hasNonGeneric) {
          // generic শব্দ (দর্শনীয়/স্থান/গাইড/hotel…) থাকলে ভালো, না থাকলে
          // বাদ নয়; score-ও কম — জায়গার নামই ক্রম ঠিক করবে
          s = Math.min(s, 20);
        } else if (!s) { ok = false; break; } // বাকি সব শব্দ মিলতে হবে
        score += s;
      }
      if (!ok) continue;
      if (tokens.length > 1) {
        if (d.nTitle.indexOf(q) !== -1) score += 100;
        else if (d.nAliases.indexOf(q) !== -1) score += 80;
        else if (d.body.indexOf(q) !== -1) score += 35;
      }
      if (q === d.nDistrict) {
        score += 130;
        if (d.category === "জেলা গাইড") score += 90; // জেলার মূল গাইড সবার আগে
      }
      // ইংরেজি নামটা যেই জেলা/জায়গার, সেই পোস্ট সবার আগে
      for (var p = 0; p < phraseBn.length; p++) {
        if (d.nDistrict === phraseBn[p]) score += 160;
        if (d.nTitle.indexOf(phraseBn[p]) !== -1) score += 120;
      }
      if (d.nDistrict && tokenBn[d.nDistrict]) score += 90;
      else if (hasTokenBn) {
        for (var bnN in tokenBn) {
          if (d.nTitle.indexOf(bnN) !== -1) { score += 40; break; }
        }
      }
      // উদ্দেশ্য অনুযায়ী সঠিক পেজ সবার আগে: "X-এর দর্শনীয় স্থান" /
      // "X tourist places" / শুধু "X" -> X জেলার মূল গাইড (হাবের আগে);
      // "X hotel" -> X-এর হোটেল পোস্ট; "X park" -> X-এর পার্ক পোস্ট
      var placeDistrict = d.nDistrictClean && placeBn[d.nDistrictClean];
      var placeInTitle = Object.keys(placeBn).some(function (bnN) {
        return d.nTitle.indexOf(bnN) !== -1;
      });
      var placeInAliases = Object.keys(placeBn).some(function (bnN) {
        return d.nAliases.indexOf(bnN) !== -1;
      });
      if (hotelIntent && d.isHotelPost && (placeDistrict || placeInTitle)) score += 450;
      else if (hotelIntent && d.isHotelPost && placeInAliases) score += 200;
      else if (parkIntent && d.isParksPost && placeDistrict) score += 450;
      else if (!hotelIntent && !parkIntent && sightIntent &&
               d.isGuidePost && placeDistrict) score += 450;
      else if (!hotelIntent && !parkIntent && sightIntent && placeDistrict &&
               d.category === "জেলা গাইড" && d.url.indexOf("posts/") === 0) score += 120;
      if (sightIntent && !hotelIntent && d.isHub && placeDistrict) score += 70;
      // বহু-শব্দের জায়গার নাম শিরোনামেই থাকলে (saint martin -> সেন্ট মার্টিন দ্বীপ)
      if (Object.keys(phraseSpanBn).some(function (k) {
        return d.nTitle.indexOf(phraseSpanBn[k]) !== -1;
      })) score += 300;
      // এক শব্দের খোঁজে শিরোনামের প্রথম শব্দই সেই জায়গা হলে সবার আগে
      // (sajek -> সাজেক পোস্ট, ভেতরে উল্লেখ থাকা হাব পেজের আগে)
      if (tokens.length === 1 && !tokenInfos[0].generic && d.titleWords.length &&
          tokenInfos[0].alts.indexOf(d.titleWords[0]) !== -1) score += 250;
      // স্টেশনের নাম লিখলে ট্রেন পেজ আগে
      if (d.url === "train" && d.stationNorms) {
        if (d.stationNorms.indexOf(q) !== -1) score += 110;
        else if (phraseBn.some(function (bnN) {
          return d.stations.some(function (st) { return norm(st) === bnN; });
        })) score += 110;
        if (q === "কমলাপুর" || q === "kamalapur") score += 220;
        if (hasTrainWord) score += 150;
      }
      if (utility && d.url === utility[0]) score += utility[1];
      // EN/BN parity (dhaka ৪ বনাম ঢাকা ১৯, bandarban ২ বনাম ১০):
      // জায়গাটা যেই জেলার, সেই জেলার সব পোস্টকে বাড়তি score —
      // English নামে খুঁজলেও বাংলা খোঁজের মতোই ফল আসবে।
      if (placeDistrict && d.url.indexOf("posts/") === 0 && !d.isGuidePost)
        score += 170;
      out.push({ doc: d, score: score });
    }
    out = out.filter(function (r) { return !toolDocOff(r.doc); });
    out.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      if (x.doc.catRank !== y.doc.catRank) return x.doc.catRank - y.doc.catRank;
      if (y.doc.hotelCount !== x.doc.hotelCount) return y.doc.hotelCount - x.doc.hotelCount;
      if (x.doc.nTitle.length !== y.doc.nTitle.length)
        return x.doc.nTitle.length - y.doc.nTitle.length;
      return x.doc._i - y.doc._i;
    });
    // দুর্বল tail বাদ: শুধু ভেতরে একবার উল্লেখ থাকা পেজ ফলাফল সংখ্যা
    // ফুলিয়ে দেয় (কক্সবাজার ১৫৫, সাজেক ৯৫) — সেরা ফলাফলের তুলনায়
    // অনেক কম score-এর পেজ বাদ দিলে সংখ্যাটা অর্থবহ থাকে
    // (সার্চ পেজে ২৪টি করে load-more আছেই)
    if (out.length > 1) {
      // বহু-শব্দের জায়গার নামে (saint martin) দুর্বল tail আরও কড়া —
      // শুধু ভেতরে উল্লেখ থাকা পেজ বাদ (১৪ -> মূল ফলই থাকবে)
      var ratio = Object.keys(phraseSpanBn).length ? 0.42 : 0.28;
      var threshold = out[0].score * ratio;
      out = out.filter(function (r) { return r.score >= threshold; });
    }
    if (resultCache.size >= 60) resultCache.clear();
    resultCache.set(q, out);
    return out;
  }

  // হাইলাইটে query-র বাংলা/বাংলিশ সমার্থকও ধরা হয় (jhenaidah লিখলেও ঝিনাইদহ জ্বলবে)
  function highlightTokens(query) {
    var q = norm(query), out = {}, list = [];
    q.split(" ").filter(Boolean).forEach(function (t) {
      tokenAlts(t).forEach(function (x) {
        if (!out[x]) { out[x] = true; list.push(x); }
      });
    });
    ((engPhraseToBn && engPhraseToBn.get(q)) || []).forEach(function (x) {
      if (!out[x]) { out[x] = true; list.push(x); }
    });
    return list;
  }
  function highlight(text, tokens) {
    var safe = esc(text);
    tokens.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (t) {
      if (!t) return;
      var re = new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      safe = safe.replace(re, "<mark>$1</mark>");
    });
    return safe;
  }

  function snippet(d, tokens) {
    if (document.documentElement.lang === "en" && d.descEn) return d.descEn;
    var src = d.body, pos = -1;
    for (var i = 0; i < tokens.length; i++) {
      pos = src.indexOf(tokens[i]);
      if (pos !== -1) break;
    }
    if (pos === -1) return d.desc || "";
    var start = Math.max(0, pos - 70), end = Math.min(src.length, pos + 110);
    return (start > 0 ? "… " : "") + src.slice(start, end) + (end < src.length ? " …" : "");
  }

  // ট্রেন পেজের ফলাফলে স্টেশন আগে থেকে বেছে দেওয়া
  function resultUrl(d, base, query) {
    var url = base + d.url;
    if (d.url === "train" && d.stations) {
      var q = norm(query);
      for (var i = 0; i < d.stations.length; i++) {
        if (q.indexOf(d.stationNorms[i]) !== -1) {
          return url + "?station=" + encodeURIComponent(d.stations[i]);
        }
      }
      var bnList = (engPhraseToBn && engPhraseToBn.get(q)) || [];
      for (var j = 0; j < bnList.length; j++) {
        for (var k = 0; k < d.stations.length; k++) {
          if (d.stationNorms[k] === bnList[j]) {
            return url + "?station=" + encodeURIComponent(d.stations[k]);
          }
        }
      }
    }
    return url;
  }

  // ফোন নম্বর খোঁজা: বাংলা অঙ্ক, স্পেস/ড্যাশ, +880 আর 0 — সব রূপেই মিলবে
  function phoneVariants(query) {
    var digits = norm(query).replace(/\D/g, "");
    if (digits.length < 5) return [];
    var vars = [digits];
    if (digits.indexOf("880") === 0) vars.push("0" + digits.slice(3));
    if (digits.charAt(0) === "0") vars.push("88" + digits);
    return vars;
  }
  var phoneCache = new Map();
  function matchedPhones(d, query) {
    var vars = phoneVariants(query);
    if (!vars.length) return [];
    var key = d.url + "|" + vars[0];
    if (phoneCache.has(key)) return phoneCache.get(key);
    var found = [], seen = {};
    var tokens = d.body.match(/\d{6,}/g) || [];
    tokens.forEach(function (tok) {
      var k = tok.slice(-9); // 017... আর +88017... একই নম্বর
      if (found.length >= 3 || seen[k]) return;
      for (var i = 0; i < vars.length; i++) {
        if (tok.indexOf(vars[i]) !== -1) { found.push(tok); seen[k] = true; break; }
      }
    });
    if (phoneCache.size >= 200) phoneCache.clear();
    phoneCache.set(key, found);
    return found;
  }
  function phoneLink(tok) {
    var tel = tok.indexOf("880") === 0 ? "+" + tok : "+88" + tok;
    var label = tok.indexOf("880") === 0 ? "+" + tok : tok;
    return '<a class="search-hit-phone" href="tel:' + tel + '">📞 ' + label + '</a>';
  }

  // মূল ফলাফলের নিচে একই এলাকার দর্শনীয় স্থান সাজেশন
  // (যেমন ঝিনাইদহের হোটেল খুঁজলে নিচে ঝিনাইদহের দেখার জায়গাগুলো আসবে)
  function relatedDocs(found, shownCount) {
    var cleanDistrict = function (s) { return String(s || "").replace(/\s*\(.*?\)\s*$/, "").trim(); };
    var primary = found.length ? cleanDistrict(found[0].doc.district) : "";
    var cacheKey = primary + "|" + (found.length ? found[0].doc.url : "") + "|" + shownCount;
    if (relatedCache.has(cacheKey)) return relatedCache.get(cacheKey);
    var result = null;
    if (primary) {
      var rank = {};
      found.forEach(function (r, i) { if (!(r.doc.url in rank)) rank[r.doc.url] = i; });
      var seen = {}, rel = [];
      docs.filter(function (d) {
        return cleanDistrict(d.district) === primary && d.url.indexOf("posts/") === 0 &&
               d.url !== found[0].doc.url;
      }).sort(function (a, b) {
        var ca = a.category === "দর্শনীয় স্থান" ? 0 : a.category === "জেলা গাইড" ? 1 : 2;
        var cb = b.category === "দর্শনীয় স্থান" ? 0 : b.category === "জেলা গাইড" ? 1 : 2;
        if (ca !== cb) return ca - cb;
        return (rank[a.url] == null ? 999 : rank[a.url]) - (rank[b.url] == null ? 999 : rank[b.url]);
      }).forEach(function (d) {
        if (rel.length < 6 && !seen[d.url] && !seen[d.title]) {
          seen[d.url] = seen[d.title] = true;
          rel.push({ doc: d, score: 100 - rel.length });
        }
      });
      if (rel.length) result = rel;
    }
    if (!result) {
      var shown = {};
      found.slice(0, shownCount).forEach(function (r) { shown[r.doc.url] = true; });
      var categories = {};
      found.slice(0, 5).forEach(function (r) {
        if (r.doc.category) categories[r.doc.category] = (categories[r.doc.category] || 0) + 1;
      });
      result = docs.filter(function (d) {
          return !shown[d.url] && categories[d.category] && !toolDocOff(d);
        })
        .map(function (d) { return { doc: d, score: categories[d.category] }; })
        .sort(function (a, b) { return b.score - a.score; })
        .slice(0, 6);
    }
    if (relatedCache.size >= 60) relatedCache.clear();
    relatedCache.set(cacheKey, result);
    return result;
  }

  var formSeq = 0;
  function attach(form) {
    var input = form.querySelector('input[type="search"]');
    var box = form.querySelector(".search-results");
    if (!input || !box) return;
    var base = form.getAttribute("data-base") || "";
    var timer = null, lastQuery = "", activeIdx = -1;
    var listId = (box.id || "siteSearch") + "-listbox-" + (++formSeq);

    // Accessibility: combobox + listbox (arrow key / Enter / Escape চলবে)
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", listId);
    if (!input.getAttribute("aria-label")) input.setAttribute("aria-label", "সাইটে খুঁজুন");

    function options() { return box.querySelectorAll('[role="option"]'); }
    function setActive(idx) {
      var opts = options();
      activeIdx = idx;
      opts.forEach(function (el, i) {
        var on = i === idx;
        el.setAttribute("aria-selected", on ? "true" : "false");
        el.classList.toggle("search-active", on);
      });
      if (idx >= 0 && opts[idx]) {
        input.setAttribute("aria-activedescendant", opts[idx].id);
        if (opts[idx].scrollIntoView) opts[idx].scrollIntoView({ block: "nearest" });
      } else input.removeAttribute("aria-activedescendant");
    }
    function openBox() { box.hidden = false; input.setAttribute("aria-expanded", "true"); }
    function closeBox() {
      box.hidden = true; activeIdx = -1;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }

    function renderError() {
      box.innerHTML = '<p class="none">সার্চ লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন। ' +
        '<button type="button" class="search-retry">আবার চেষ্টা করুন</button></p>';
      openBox();
    }

    function render() {
      var query = input.value.trim();
      lastQuery = query;
      activeIdx = -1;
      input.removeAttribute("aria-activedescendant");
      if (!query) { closeBox(); box.innerHTML = ""; return; }
      if (!docs) {
        box.innerHTML = '<p class="none" aria-live="polite">সার্চ তৈরি হচ্ছে… এক মুহূর্ত</p>';
        openBox();
        loadIndex(base).then(function () {
          if (input.value.trim() === lastQuery) render();
        }).catch(renderError);
        return;
      }
      var tokens = highlightTokens(query);
      var found = search(query);
      if (!found.length) {
        box.innerHTML = '<p class="none">“' + esc(query) + '” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দ বা জায়গার নাম দিয়ে খুঁজে দেখুন।</p>';
        openBox();
        return;
      }
      var vague = isVagueHotelQ(query);
      var show = found.slice(0, vague ? 10 : 20);
      var vagueHtml = "";
      if (vague) {
        var seenD = {}, chips = [];
        found.forEach(function (r) {
          var dn = r.doc.district;
          if (dn && !seenD[dn] && chips.length < 12) {
            seenD[dn] = true;
            chips.push('<a class="search-district-chip" href="' + esc(base + "search?q=" +
              encodeURIComponent(dn + " হোটেল")) + '">📍 ' + esc(document.documentElement.lang === "en" && r.doc.districtEn || dn) + "</a>");
          }
        });
        vagueHtml = '<p class="search-vague-note">কোন জেলার হোটেল খুঁজছেন?</p>' +
          '<div class="search-district-chips">' + chips.join("") + "</div>";
      }
      box.innerHTML =
        '<p class="search-count" aria-live="polite">' + bnNum(found.length) + 'টি ফলাফল পাওয়া গেছে</p>' + vagueHtml +
        '<div role="listbox" id="' + listId + '" aria-label="সার্চের ফলাফল">' +
        show.map(function (r, i) {
          var d = r.doc;
          var _en = document.documentElement.lang === "en";
          var meta = [(_en && d.districtEn || d.district) ? "📍 " + (_en && d.districtEn || d.district) : "", _en && d.categoryEn || d.category].filter(Boolean).join(" · ");
          var phones = matchedPhones(d, query);
          return '<div class="search-hit" role="option" id="' + listId + "-opt-" + i +
            '" aria-selected="false"><a class="search-hit-main" href="' + esc(resultUrl(d, base, query)) + '">' +
            '<span class="search-hit-title">' + highlight(_en && d.titleEn || d.title, tokens) + '</span>' +
            (meta ? '<small class="search-hit-meta">' + esc(meta) + '</small>' : '') +
            '<span class="search-hit-snippet">' + highlight(snippet(d, tokens), tokens) + '</span></a>' +
            (phones.length
              ? '<span class="search-hit-phones">' + phones.map(phoneLink).join("") +
                '<a class="search-hit-post" href="' + esc(resultUrl(d, base, query)) + '">পোস্টে দেখুন →</a></span>'
              : '') + '</div>';
        }).join("") + "</div>" +
        '<a class="search-all-link" href="' + esc(base + "search?q=" + encodeURIComponent(query)) +
          '">সব ' + bnNum(found.length) + 'টি ফলাফল দেখুন →</a>' +
        (function () {
          var rel = relatedDocs(found, show.length);
          if (!rel.length) return "";
          return '<p class="search-related-title">📍 এই এলাকায় আরও দেখুন — দর্শনীয় স্থান ও সম্পর্কিত পোস্ট</p>' +
            rel.map(function (r) {
              var d = r.doc;
              var _en2 = document.documentElement.lang === "en";
              var meta = [(_en2 && d.districtEn || d.district) ? "📍 " + (_en2 && d.districtEn || d.district) : "", _en2 && d.categoryEn || d.category].filter(Boolean).join(" · ");
              return '<a class="search-related" href="' + esc(base + d.url) + '">' +
                '<span>' + esc(_en2 && d.titleEn || d.title) + '</span><small>' + esc(meta) + '</small></a>';
            }).join("");
        })();
      openBox();
    }

    input.addEventListener("focus", function () {
      loadIndex(base).catch(function () { /* লিখলে error + retry দেখাবে */ });
      if (input.value.trim()) render();
    });
    input.addEventListener("input", function () {
      // লেখা শুরুর সঙ্গে সঙ্গেই ইনডেক্স লোড শুরু, ফল দেখানো ২৫০ms debounce-এ
      if (!docs) loadIndex(base).catch(function () {});
      clearTimeout(timer);
      timer = setTimeout(render, 250);
    });
    input.addEventListener("keydown", function (e) {
      var opts = options();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (box.hidden || !opts.length) return;
        e.preventDefault();
        var next = e.key === "ArrowDown"
          ? (activeIdx + 1) % opts.length
          : (activeIdx - 1 + opts.length) % opts.length;
        setActive(next);
      } else if (e.key === "Enter" && activeIdx >= 0 && opts[activeIdx]) {
        var link = opts[activeIdx].querySelector("a.search-hit-main");
        if (link) { e.preventDefault(); window.location.href = link.href; }
      } else if (e.key === "Escape") {
        closeBox();
      }
    });
    box.addEventListener("click", function (e) {
      if (e.target && e.target.classList && e.target.classList.contains("search-retry")) {
        box.innerHTML = '<p class="none" aria-live="polite">সার্চ তৈরি হচ্ছে… এক মুহূর্ত</p>';
        openBox();
        loadIndex(base).then(render).catch(renderError);
      }
    });
    box.addEventListener("mouseover", function (e) {
      var opt = e.target && e.target.closest ? e.target.closest('[role="option"]') : null;
      if (!opt) return;
      var opts = options();
      for (var i = 0; i < opts.length; i++) if (opts[i] === opt) { setActive(i); break; }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var query = input.value.trim();
      if (!query) { input.focus(); return; }
      // সাবমিটে সার্চ রেজাল্ট পেজে — ওই নামের সব পোস্ট সাজানো কার্ডে আসবে।
      // (ড্রপডাউন থেকে নির্দিষ্ট পোস্ট পছন্দ করলে Enter/ক্লিকে সরাসরি সেই পোস্টেই যাবে।)
      window.location.href = base + "search?q=" + encodeURIComponent(query);
    });
    document.addEventListener("click", function (e) {
      if (!form.contains(e.target)) closeBox();
    });
  }

  function init() {
    document.querySelectorAll("[data-site-search]").forEach(attach);
    // জনপ্রিয় রুটের পিল (হোমপেজ) — ক্লিকে সরাসরি রেজাল্ট পেজে
    document.querySelectorAll("[data-search]").forEach(function (btn) {
      if (btn.dataset.searchBound) return;
      btn.dataset.searchBound = "1";
      btn.addEventListener("click", function () {
        window.location.href = "search?q=" +
          encodeURIComponent(btn.getAttribute("data-search") || "");
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // পরীক্ষার জন্য
  window.SiteSearch = { isVagueHotel: isVagueHotelQ, norm: norm, canonLatin: canonLatin, bnToLatin: bnToLatin, load: loadIndex, search: search,
                        matchedPhones: matchedPhones, relatedDocs: relatedDocs,
                        highlight: highlight, highlightTokens: highlightTokens,
                        snippet: snippet, resultUrl: resultUrl, phoneLink: phoneLink,
                        esc: esc, bnNum: bnNum,
                        version: VERSION,
                        setDocs: function (d) { prepareAll(d); } };
})();

