// ভ্রমণ আর গল্প — সব সার্চে বাংলা + English + বাংলিশ
// js/aliases.js (window.PLACE_ALIASES) আগে লোড থাকলে জায়গা/দেশ/খাবারের
// সব বানানভেদ মিলবে; না থাকলেও সাধারণ শব্দ + কাছাকাছি বানান চলবে।
(function () {
  "use strict";
  var BN_DIGITS = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
                    "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };
  function norm(s) {
    return String(s == null ? "" : s).normalize("NFC").toLowerCase()
      .replace(/য়/g, "য\u09bc").replace(/ড়/g, "ড\u09bc").replace(/ঢ়/g, "ঢ\u09bc")
      .replace(/[‌‍]/g, "")
      .replace(/[০-৯]/g, function (d) { return BN_DIGITS[d]; })
      .replace(/(\d)[-,](?=\d)/g, "$1")
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  // বাংলিশ/English সাধারণ শব্দ -> বাংলা (aliases-এ না থাকলেও)
  var WORDS = {
    hotel: ["হোটেল"], hostel: ["হোস্টেল", "হোটেল"], resort: ["রিসোর্ট"],
    cottage: ["কটেজ"], bus: ["বাস"], train: ["ট্রেন"], express: ["এক্সপ্রেস"],
    station: ["স্টেশন"], railway: ["রেলওয়ে"], ticket: ["টিকিট"],
    launch: ["লঞ্চ"], lonch: ["লঞ্চ"], nouka: ["নৌকা"], boat: ["নৌকা"],
    houseboat: ["হাউসবোট"], khabar: ["খাবার"], food: ["খাবার"],
    khawa: ["খাওয়া"], restaurant: ["রেস্তোরাঁ", "খাবার"], restora: ["রেস্তোরাঁ"],
    cha: ["চা"], tea: ["চা"], bagan: ["বাগান"], baghan: ["বাগান"], garden: ["বাগান"],
    nodi: ["নদী"], river: ["নদী"], pahar: ["পাহাড়"], hill: ["পাহাড়"],
    mountain: ["পাহাড়"], somudro: ["সমুদ্র"], sea: ["সমুদ্র"],
    soikot: ["সৈকত"], beach: ["সৈকত"], dweep: ["দ্বীপ"], dip: ["দ্বীপ"],
    island: ["দ্বীপ"], jhorna: ["ঝরনা", "ঝর্ণা"], jharna: ["ঝরনা", "ঝর্ণা"],
    waterfall: ["ঝরনা", "ঝর্ণা"], mosjid: ["মসজিদ"], mosque: ["মসজিদ"],
    mondir: ["মন্দির"], temple: ["মন্দির"], bazar: ["বাজার"], market: ["বাজার"],
    ghat: ["ঘাট"], setu: ["সেতু"], bridge: ["সেতু"], vromon: ["ভ্রমণ"],
    bhromon: ["ভ্রমণ"], travel: ["ভ্রমণ"], tour: ["ভ্রমণ"], guide: ["গাইড"],
    vara: ["ভাড়া"], bhara: ["ভাড়া"], fare: ["ভাড়া"], phone: ["নম্বর", "ফোন"],
    number: ["নম্বর"], namber: ["নম্বর"], thaka: ["থাকা"], stay: ["থাকা"],
    jayga: ["জায়গা"], jaiga: ["জায়গা"], place: ["জায়গা"], haor: ["হাওর"],
    bon: ["বন"], forest: ["বন"], gram: ["গ্রাম"], village: ["গ্রাম"],
    shohor: ["শহর"], city: ["শহর"], jela: ["জেলা"], zila: ["জেলা"],
    district: ["জেলা"], bivag: ["বিভাগ"], division: ["বিভাগ"],
    desh: ["দেশ"], bidesh: ["বিদেশ"], visa: ["ভিসা"], passport: ["পাসপোর্ট"],
    budget: ["বাজেট"], khoroch: ["খরচ"], cost: ["খরচ"], dam: ["দাম"],
    price: ["দাম"], dorshonio: ["দর্শনীয়"], sightseeing: ["দর্শনীয়"],
    famous: ["বিখ্যাত"], bikhato: ["বিখ্যাত"], popular: ["জনপ্রিয়"],
    jonoprio: ["জনপ্রিয়"], doi: ["দই"], rosmalai: ["রসমালাই"],
    misti: ["মিষ্টি"], ilish: ["ইলিশ"], gur: ["গুড়"], aam: ["আম"],
    lichu: ["লিচু"], kacchi: ["কাচ্চি"], biriyani: ["বিরিয়ানি"],
    biryani: ["বিরিয়ানি"], mejban: ["মেজবান"], chuijhal: ["চুইঝাল"],
    satkora: ["সাতকরা"], shutki: ["শুঁটকি"], pitha: ["পিঠা"],
    chomchom: ["চমচম"], monda: ["মণ্ডা"], ponir: ["পনির"],
    bakorkhani: ["বাকরখানি"], parabat: ["পারাবত"], subarna: ["সুবর্ণ"],
    shuborno: ["সুবর্ণ"], mohanagar: ["মহানগর"], upakul: ["উপকূল"],
    upokul: ["উপকূল"], turna: ["তূর্ণা"], chattala: ["চট্টলা"],
    paharika: ["পাহাড়িকা"], udayan: ["উদয়ন"], kalni: ["কালনী"],
    jayantika: ["জয়ন্তিকা"], ekota: ["একতা"], drutajan: ["দ্রুতযান"],
    kurigram: ["কুড়িগ্রাম"], burimari: ["বুড়িমারী"], lalmoni: ["লালমনি"],
    rangpur: ["রংপুর"], bonolota: ["বনলতা"], silkcity: ["সিল্কসিটি"],
    padma: ["পদ্মা"], dhumketu: ["ধূমকেতু"], sundarban: ["সুন্দরবন"],
    chitra: ["চিত্রা"], rupsha: ["রূপসা"], simanta: ["সীমান্ত"],
    kopotakkho: ["কপোতাক্ষ"], sagardari: ["সাগরদাঁড়ি"], tista: ["তিস্তা"],
    jamuna: ["যমুনা"], brahmaputra: ["ব্রহ্মপুত্র"], haor: ["হাওর"],
    mohua: ["মহুয়া"], bijoy: ["বিজয়"], sonarbangla: ["সোনার বাংলা"],
    parjatan: ["পর্যটক"], porjotok: ["পর্যটক"]
  };
  function canonLatin(t) {
    if (!/^[a-z0-9]+$/.test(t)) return t;
    return t.replace(/ph/g, "f").replace(/bh/g, "v").replace(/dh/g, "d")
      .replace(/th/g, "t").replace(/kh/g, "k").replace(/gh/g, "g")
      .replace(/sh/g, "s").replace(/ch/g, "c").replace(/jh/g, "j")
      .replace(/j/g, "z").replace(/y/g, "i").replace(/ee/g, "i")
      .replace(/oo/g, "u").replace(/(.)\1+/g, "$1");
  }
  function editDist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[b.length];
  }
  // লেখাটাকে সব ভাষায় বাড়ানো: বাংলা নাম থাকলে English/বাংলিশ,
  // English নাম থাকলে বাংলা নামও যোগ হয়।
  var _aliasEntries = null, _wordEntries = null;
  function expand(text) {
    var base = norm(text), extra = [];
    if (!_aliasEntries) {
      var aliases = window.PLACE_ALIASES || {};
      _aliasEntries = Object.keys(aliases).map(function (bn) {
        return { bn: bn, bnN: norm(bn), engs: aliases[bn] || [],
                 engsN: (aliases[bn] || []).map(norm) };
      });
      _wordEntries = [];
      Object.keys(WORDS).forEach(function (en) {
        WORDS[en].forEach(function (bn) { _wordEntries.push([en, norm(bn)]); });
      });
    }
    _aliasEntries.forEach(function (e) {
      if (e.bnN && base.indexOf(e.bnN) !== -1) extra.push(e.engs.join(" "));
      else {
        for (var i = 0; i < e.engsN.length; i++) {
          if (base.indexOf(e.engsN[i]) !== -1) { extra.push(e.bn); break; }
        }
      }
    });
    _wordEntries.forEach(function (e) {
      if (base.indexOf(e[1]) !== -1) extra.push(e[0]);
    });
    return norm(base + " " + extra.join(" "));
  }
  function prepare(text) {
    var hay = expand(text);
    var toks = hay ? hay.split(" ") : [];
    return { hay: hay, toks: toks, canon: toks.map(canonLatin),
             joined: hay.replace(/ /g, "") };
  }
  function tokenMatch(prep, tok) {
    if (!tok) return true;
    if (prep.hay.indexOf(tok) !== -1) return true;
    var alts = WORDS[tok] || [];
    for (var i = 0; i < alts.length; i++) {
      if (prep.hay.indexOf(norm(alts[i])) !== -1) return true;
    }
    // জোড়া লেখা: coxsbazar / saintmartin / narsingdihotel জাতীয়
    if (tok.length >= 5 && prep.joined.indexOf(tok) !== -1) return true;
    if (/^[a-z0-9]+$/.test(tok) && tok.length >= 4) {
      var ct = canonLatin(tok), maxD = tok.length >= 9 ? 2 : 1;
      for (var w = 0; w < prep.canon.length; w++) {
        var aw = prep.canon[w];
        if (aw === ct) return true;
        if (ct.length >= 5 && aw.indexOf(ct) !== -1) return true;
        if (tok.length >= 5 && editDist(ct, aw) <= maxD) return true;
      }
    }
    return false;
  }
  function matches(query, textOrPrep) {
    var q = norm(query);
    if (!q) return true;
    var prep = (textOrPrep && textOrPrep.hay !== undefined)
      ? textOrPrep : prepare(textOrPrep);
    // পুরো বাক্যাংশ (Cox's Bazar / cha bagan) সরাসরি বা জোড়া রূপে
    if (prep.hay.indexOf(q) !== -1) return true;
    var joinedQ = q.replace(/ /g, "");
    if (joinedQ.length >= 5 && prep.joined.indexOf(joinedQ) !== -1) return true;
    return q.split(" ").filter(Boolean).every(function (tok) {
      return tokenMatch(prep, tok);
    });
  }
  // query-টা কোন বাংলা নামের English/বাংলিশ রূপ হলে সেই বাংলা নাম
  function resolveBn(query) {
    var q = norm(query), aliases = window.PLACE_ALIASES || {};
    if (!q) return "";
    var found = "";
    Object.keys(aliases).forEach(function (bn) {
      if (found) return;
      if (norm(bn) === q) { found = bn; return; }
      var engs = aliases[bn] || [];
      for (var i = 0; i < engs.length; i++) {
        if (norm(engs[i]) === q ||
            canonLatin(norm(engs[i]).replace(/ /g, "")) === canonLatin(q.replace(/ /g, ""))) {
          found = bn; return;
        }
      }
    });
    return found;
  }
  window.TriSearch = { norm: norm, canonLatin: canonLatin, expand: expand,
                       prepare: prepare, matches: matches, resolveBn: resolveBn,
                       WORDS: WORDS };
})();
