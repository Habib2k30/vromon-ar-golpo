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
    cottage: ["কটেজ"], park: ["পার্ক", "উদ্যান"], parks: ["পার্ক", "উদ্যান"],
    ecopark: ["ইকো পার্ক", "পার্ক"], eco: ["ইকো"], lake: ["লেক"],
    zoo: ["চিড়িয়াখানা"], museum: ["জাদুঘর"], bus: ["বাস"], train: ["ট্রেন"], express: ["এক্সপ্রেস"],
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
  function editDist(a, b, maxD) {
    maxD = maxD == null ? 2 : maxD;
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
  // WORDS-এর বাংলা বিকল্প আগেই normalized; উল্টো map-ও (বাংলা -> English)
  var WORDS_NORM = {}, BN_TO_EN = {};
  Object.keys(WORDS).forEach(function (en) {
    WORDS_NORM[en] = WORDS[en].map(norm);
    WORDS_NORM[en].forEach(function (bnN) {
      (BN_TO_EN[bnN] = BN_TO_EN[bnN] || []).push(en);
    });
  });
  // সব পেজের search input-এর জন্য একই debounce (লেখা থামলে ২৫০ms পর)
  function debounce(fn, ms) {
    var timer = null;
    return function () {
      var self = this, args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, ms == null ? 250 : ms);
    };
  }
  // লেখাটাকে সব ভাষায় বাড়ানো: বাংলা নাম থাকলে English/বাংলিশ,
  // English নাম থাকলে বাংলা নামও যোগ হয়।
  var _aliasEntries = null, _bnToEngs = null, _engToBn = null, _aliasCount = -1, _multiByFirst = null, _bnByPrefix = null;
  var BN_WORD_BY_PREFIX = {};
  Object.keys(BN_TO_EN).forEach(function (bnW) {
    (BN_WORD_BY_PREFIX[bnW.slice(0, 2)] = BN_WORD_BY_PREFIX[bnW.slice(0, 2)] || []).push(bnW);
  });
  function buildAliasMaps() {
    var aliases = window.PLACE_ALIASES || {};
    var count = Object.keys(aliases).length;
    if (_aliasEntries && count === _aliasCount) return;
    _aliasCount = count;
    _aliasEntries = []; _bnToEngs = {}; _engToBn = {}; _multiByFirst = {}; _bnByPrefix = {};
    Object.keys(aliases).forEach(function (bn) {
      var bnN = norm(bn), engs = aliases[bn] || [];
      var engsN = engs.map(norm);
      _aliasEntries.push({ bn: bn, bnN: bnN, engs: engs, engsN: engsN });
      if (bnN.indexOf(" ") === -1) {
        _bnToEngs[bnN] = engs;
        (_bnByPrefix[bnN.slice(0, 2)] = _bnByPrefix[bnN.slice(0, 2)] || []).push(bnN);
      }
      engsN.forEach(function (e) {
        if (e && e.indexOf(" ") === -1 && !_engToBn[e]) _engToBn[e] = bn;
      });
      // বহু-শব্দের নাম: প্রথম শব্দ দিয়ে index (prepare-এ সব alias ঘাঁটা নয়)
      var entry = _aliasEntries[_aliasEntries.length - 1];
      var phrases = [];
      if (bnN.indexOf(" ") !== -1) phrases.push(bnN);
      engsN.forEach(function (e) { if (e.indexOf(" ") !== -1) phrases.push(e); });
      phrases.forEach(function (ph) {
        var first = ph.split(" ")[0];
        (_multiByFirst[first] = _multiByFirst[first] || []).push(entry);
      });
    });
  }
  function expand(text) {
    var base = norm(text), extra = [];
    if (!base) return base;
    buildAliasMaps();
    var seen = {};
    var add = function (x) { if (x && !seen[x]) { seen[x] = true; extra.push(x); } };
    base.split(" ").forEach(function (tok) {
      if (_bnToEngs[tok]) add(_bnToEngs[tok].join(" "));
      if (_engToBn[tok]) add(_engToBn[tok]);
      if (BN_TO_EN[tok]) BN_TO_EN[tok].forEach(add);
      // বিভক্তিযুক্ত রূপ: কক্সবাজারের / হোটেলের — মূল শব্দ token-এর শুরুতে
      if (tok.length >= 5 && !/^[a-z0-9]+$/.test(tok)) {
        (_bnByPrefix[tok.slice(0, 2)] || []).forEach(function (bnN) {
          if (bnN.length >= 3 && tok.length > bnN.length && tok.indexOf(bnN) === 0) {
            add(_bnToEngs[bnN].join(" "));
          }
        });
        (BN_WORD_BY_PREFIX[tok.slice(0, 2)] || []).forEach(function (bnW) {
          if (bnW.length >= 3 && tok.length > bnW.length && tok.indexOf(bnW) === 0) {
            BN_TO_EN[bnW].forEach(add);
          }
        });
      }
    });
    // বহু-শব্দের নাম (Cox's Bazar / সোনার বাংলা) — প্রথম শব্দ থাকলেই যাচাই
    var checkedMulti = {};
    base.split(" ").forEach(function (tok) {
      var list = _multiByFirst[tok] || [];
      list.forEach(function (e) {
        if (checkedMulti[e.bnN]) return;
        checkedMulti[e.bnN] = true;
        if (e.bnN.indexOf(" ") !== -1 && base.indexOf(e.bnN) !== -1) { add(e.engs.join(" ")); return; }
        for (var j = 0; j < e.engsN.length; j++) {
          if (e.engsN[j].indexOf(" ") !== -1 && base.indexOf(e.engsN[j]) !== -1) { add(e.bn); break; }
        }
      });
    });
    return extra.length ? norm(base + " " + extra.join(" ")) : base;
  }
  function prepare(text) {
    var hay = expand(text);
    var toks = hay ? hay.split(" ") : [];
    var seen = {}, canon = [], canonSet = {}, uniqToks = [];
    toks.forEach(function (t) {
      if (!seen[t]) { seen[t] = true; uniqToks.push(t); }
      var c = canonLatin(t);
      if (!canonSet[c]) { canonSet[c] = true; canon.push(c); }
    });
    return { hay: hay, toks: uniqToks, canon: canon, canonSet: canonSet,
             joined: hay.replace(/ /g, "") };
  }
  function tokenMatch(prep, tok) {
    if (!tok) return true;
    if (prep.hay.indexOf(tok) !== -1) return true;
    var alts = WORDS_NORM[tok] || [];
    for (var i = 0; i < alts.length; i++) {
      if (prep.hay.indexOf(alts[i]) !== -1) return true;
    }
    // জোড়া লেখা: coxsbazar / saintmartin / narsingdihotel জাতীয়
    if (tok.length >= 5 && prep.joined.indexOf(tok) !== -1) return true;
    if (/^[a-z0-9]+$/.test(tok) && tok.length >= 4) {
      var ct = canonLatin(tok), maxD = tok.length >= 9 ? 2 : 1;
      if (prep.canonSet && prep.canonSet[ct]) return true;
      if (tok.length >= 5) {
        for (var w = 0; w < prep.canon.length; w++) {
          var aw = prep.canon[w];
          if (Math.abs(aw.length - ct.length) > maxD && aw.indexOf(ct) === -1) continue;
          if (ct.length >= 5 && aw.indexOf(ct) !== -1) return true;
          if (editDist(ct, aw, maxD) <= maxD) return true;
        }
      }
    } else if (tok.length >= 5) {
      // বাংলা বানানভেদ: বিছানাকান্দি -> বিছনাকান্দি
      var maxDb = tok.length >= 9 ? 2 : 1;
      for (var k = 0; k < prep.toks.length; k++) {
        var bw = prep.toks[k];
        if (Math.abs(bw.length - tok.length) > maxDb) continue;
        if (bw.slice(0, 2) !== tok.slice(0, 2)) continue;
        if (editDist(tok, bw, maxDb) <= maxDb) return true;
      }
    }
    return false;
  }
  var _lastQ = null, _lastQNorm = "", _lastQToks = [], _lastQJoined = "";
  function matches(query, textOrPrep) {
    if (query !== _lastQ) {
      _lastQ = query;
      _lastQNorm = norm(query);
      _lastQToks = _lastQNorm ? _lastQNorm.split(" ").filter(Boolean) : [];
      _lastQJoined = _lastQNorm.replace(/ /g, "");
    }
    var q = _lastQNorm;
    if (!q) return true;
    var prep = (textOrPrep && textOrPrep.hay !== undefined)
      ? textOrPrep : prepare(textOrPrep);
    // পুরো বাক্যাংশ (Cox's Bazar / cha bagan) সরাসরি বা জোড়া রূপে
    if (prep.hay.indexOf(q) !== -1) return true;
    if (_lastQJoined.length >= 5 && prep.joined.indexOf(_lastQJoined) !== -1) return true;
    for (var i = 0; i < _lastQToks.length; i++) {
      if (!tokenMatch(prep, _lastQToks[i])) return false;
    }
    return true;
  }
  // query-টা কোন বাংলা নামের English/বাংলিশ রূপ হলে সেই বাংলা নাম
  var _resolveCache = {}, _engPhraseToBn = null, _engCanonJoinedToBn = null, _bnNormToBn = null;
  function resolveBn(query) {
    var q = norm(query);
    if (!q) return "";
    buildAliasMaps();
    if (!_engPhraseToBn || _resolveCache._count !== _aliasCount) {
      _engPhraseToBn = {}; _engCanonJoinedToBn = {}; _bnNormToBn = {};
      _resolveCache = { _count: _aliasCount };
      _aliasEntries.forEach(function (e) {
        _bnNormToBn[e.bnN] = e.bn;
        e.engsN.forEach(function (engN) {
          if (!_engPhraseToBn[engN]) _engPhraseToBn[engN] = e.bn;
          var cj = canonLatin(engN.replace(/ /g, ""));
          if (!_engCanonJoinedToBn[cj]) _engCanonJoinedToBn[cj] = e.bn;
        });
      });
    }
    if (q in _resolveCache) return _resolveCache[q];
    var found = _bnNormToBn[q] || _engPhraseToBn[q] ||
                _engCanonJoinedToBn[canonLatin(q.replace(/ /g, ""))] || "";
    _resolveCache[q] = found;
    return found;
  }
  window.TriSearch = { norm: norm, canonLatin: canonLatin, expand: expand,
                       prepare: prepare, matches: matches, resolveBn: resolveBn,
                       debounce: debounce, WORDS: WORDS };
})();
