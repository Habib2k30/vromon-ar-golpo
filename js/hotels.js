// হোটেল ও রিসোর্ট পেজ — নাম/জেলা/এলাকা খোঁজা + বিভাগ→জেলা + ভাড়া ফিল্টার ও সাজানো
// hotels-data.js (বড় ফাইল) পেজ খোলার সময় নয় — প্রথম interaction-এ
// (focus/লেখা/ফিল্টার) বা idle সময়ে লোড হয়। HTML-এ আগেই লোড থাকলেও চলবে।
(function () {
  var q = new URLSearchParams(location.search).get("district");
  if (q && /^[a-z-]+$/.test(q)) { location.replace("posts/" + q + "-hotels"); return; }
  var search = document.getElementById("hotelSearch");
  var division = document.getElementById("divisionSelect");
  var district = document.getElementById("districtSelect");
  var budget = document.getElementById("budgetSelect");
  var sort = document.getElementById("sortSelect");
  var count = document.getElementById("hotelCount");
  var empty = document.getElementById("hotelEmpty");
  var results = document.getElementById("hotelResults");
  var cards = Array.prototype.slice.call(document.querySelectorAll("#hotelGrid .post-card"));
  if (!search || !cards.length) return;

  // নিজের script URL থেকে base + ?v= (HTML-এ version বদলালেই data-ও নতুন)
  var scriptSrc = (document.currentScript && document.currentScript.src) || "";
  var base = scriptSrc.replace(/js\/hotels(\.min)?\.js(\?.*)?$/, "");
  if (base === scriptSrc) base = "";
  var versionMatch = /[?&]v=([^&]+)/.exec(scriptSrc);
  var VERSION = versionMatch ? decodeURIComponent(versionMatch[1]) : "20261218audit";

  var hotels = (typeof HOTELS !== "undefined") ? HOTELS : null;
  var dataReady = !!hotels, dataPromise = null, dataAttempt = 0, prepDone = false;
  var resultLimit = 60;
  var bn = function (n) { return n.toLocaleString("bn-BD"); };
  var esc = function (s) { return String(s || "").replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  // বাংলা/ইংরেজি দুই নামেই খোঁজা যাবে ("Cox's Bazar" লিখলেও কক্সবাজারের হোটেল আসবে)
  var normQ = function (s) {
    return String(s || "").normalize("NFC").toLowerCase()
      .replace(/[০-৯]/g, function (d) { return "০১২৩৪৫৬৭৮৯".indexOf(d); })
      .replace(/(\d)[-,](?=\d)/g, "$1")
      .replace(/['’]/g, "").replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ")
      .replace(/\s+/g, " ").trim();
  };

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = function () {
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("load failed"));
      };
      document.body.appendChild(s);
    });
  }
  function ensureData() {
    if (dataReady) return Promise.resolve(hotels);
    if (dataPromise) return dataPromise;
    dataAttempt++;
    var bust = dataAttempt > 1 ? "&r=" + Date.now() : "";
    var chain = Promise.resolve();
    if (typeof PLACE_ALIASES === "undefined") {
      chain = chain.then(function () {
        return loadScript(base + "js/aliases.js?v=" + VERSION + bust).catch(function () {});
      });
    }
    if (!window.TriSearch) {
      chain = chain.then(function () {
        return loadScript(base + "js/trilingual-search.js?v=" + VERSION + bust).catch(function () {});
      });
    }
    dataPromise = chain.then(function () {
      return loadScript(base + "js/hotels-data.js?v=" + VERSION + bust);
    }).then(function () {
      hotels = (typeof HOTELS !== "undefined") ? HOTELS : [];
      dataReady = true;
      buildIndex();
      fillDistricts();
      apply();
      return hotels;
    }).catch(function (e) {
      dataPromise = null; // আবার চেষ্টা করা যাবে
      if (results) {
        results.innerHTML = '<p class="empty-note">হোটেলের তালিকা লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে ' +
          '<button type="button" class="hotel-retry">আবার চেষ্টা করুন</button></p>';
      }
      if (count) count.textContent = "হোটেলের তালিকা লোড করা যায়নি।";
      throw e;
    });
    return dataPromise;
  }

  function haystack(h) {
    var phoneDigits = String(h.phone || "").replace(/[^0-9০-৯]/g, "") + " " +
                      String(h.tel || "").replace(/[^0-9]/g, "");
    var baseText = h.name + " " + h.area + " " + (h.address || "") + " " + h.district +
               " " + h.division + " " + String(h.slug || "").replace(/-/g, " ") +
               " " + phoneDigits;
    var aliases = (typeof PLACE_ALIASES !== "undefined") ? PLACE_ALIASES : {};
    var extra = [];
    // জেলা/বিভাগ হুবহু + নামের শব্দের শুরুতে জায়গার নাম (কক্সবাজারের) — সব alias ঘাঁটা নয়
    [h.district, h.division].forEach(function (place) {
      if (aliases[place]) extra.push(aliases[place].join(" "));
    });
    if (!haystack._byPrefix) {
      haystack._byPrefix = {};
      Object.keys(aliases).forEach(function (bnName) {
        if (bnName.indexOf(" ") !== -1) return;
        var k = bnName.slice(0, 2);
        (haystack._byPrefix[k] = haystack._byPrefix[k] || []).push(bnName);
      });
    }
    normQ(baseText).split(" ").forEach(function (tok) {
      if (tok.length < 5 || /^[a-z0-9]+$/.test(tok)) return;
      (haystack._byPrefix[tok.slice(0, 2)] || []).forEach(function (bnName) {
        if (bnName.length >= 3 && tok.length > bnName.length && tok.indexOf(bnName) === 0 &&
            extra.indexOf(aliases[bnName].join(" ")) === -1) {
          extra.push(aliases[bnName].join(" "));
        }
      });
    });
    return normQ(baseText + " hotel resort hostel হোটেল রিসোর্ট " + extra.join(" "));
  }
  function canonLatin(t) {
    if (!/^[a-z0-9]+$/.test(t)) return t;
    return t.replace(/ph/g, "f").replace(/bh/g, "v").replace(/dh/g, "d")
      .replace(/th/g, "t").replace(/kh/g, "k").replace(/gh/g, "g")
      .replace(/sh/g, "s").replace(/ch/g, "c").replace(/jh/g, "j")
      .replace(/j/g, "z").replace(/y/g, "i").replace(/ee/g, "i").replace(/oo/g, "u")
      .replace(/(.)\1+/g, "$1");
  }
  var WORD_BN = { hotel: "হোটেল", hostel: "হোটেল", resort: "রিসোর্ট",
                  khabar: "খাবার", bus: "বাস", train: "ট্রেন", vromon: "ভ্রমণ" };
  function tokMatch(hay, hayCanon, tok) {
    if (hay.indexOf(tok) !== -1) return true;
    if (WORD_BN[tok] && hay.indexOf(WORD_BN[tok]) !== -1) return true;
    if (/^[a-z0-9]+$/.test(tok) && tok.length >= 4) {
      var ct = canonLatin(tok);
      return hayCanon.some(function (w) { return w === ct || w.indexOf(ct) !== -1; });
    }
    return false;
  }
  // ভারী haystack/prep শুধু প্রথম খোঁজার সময় একবার
  function ensurePrep() {
    if (prepDone || !hotels) return;
    prepDone = true;
    hotels.forEach(function (h) {
      h._hay = haystack(h);
      h._hayCanon = h._hay.split(" ").filter(Boolean).map(canonLatin);
      h._prep = window.TriSearch ? TriSearch.prepare(h._hay) : null;
    });
  }

  var byDivision = {};
  function buildIndex() {
    byDivision = {};
    (hotels || []).forEach(function (h) {
      byDivision[h.division] = byDivision[h.division] || {};
      byDivision[h.division][h.district] = h.slug;
    });
  }
  function fillDistricts() {
    if (!district) return;
    var div = division ? division.value : "";
    var names = [];
    Object.keys(byDivision).forEach(function (d) {
      if (!div || d === div) Object.keys(byDivision[d]).forEach(function (n) { names.push(n); });
    });
    names.sort();
    var keep = district.value;
    district.innerHTML = '<option value="">সব জেলা</option>' + names.map(function (n) {
      return '<option value="' + esc(n) + '">' + esc(n) + " জেলা</option>";
    }).join("");
    if (keep && names.indexOf(keep) !== -1) district.value = keep;
  }
  function inBudget(h, range) {
    if (!range) return true;
    if (h.priceMin == null) return false;
    var parts = range.split("-");
    var lo = parseInt(parts[0], 10);
    var hi = parts[1] ? parseInt(parts[1], 10) : Infinity;
    var hMax = (h.priceMax != null ? h.priceMax : h.priceMin);
    return h.priceMin < hi && hMax >= lo;
  }
  function normTel(v) {
    var d = String(v || "").replace(/[^0-9+]/g, "");
    if (d.indexOf("+880") === 0) return d;
    if (d.indexOf("880") === 0) return "+" + d;
    if (d.charAt(0) === "0") return "+880" + d.slice(1);
    return d;
  }
  function stars(h) {
    if (!h.star) return "";
    var s = "";
    for (var i = 0; i < h.star; i++) s += "★";
    return ' <span class="hotel-stars" title="' + bn(h.star) + ' তারকা হোটেল" aria-label="' +
      bn(h.star) + ' তারকা (তালিকা অনুযায়ী)">' + s + "</span>";
  }
  function priceLine(h) {
    if (h.price && h.priceMin != null) {
      var suffix = /প্যাকেজ|জনপ্রতি/.test(h.price) ? "" : " / রাত";
      return '<span class="hotel-rent">💰 আনুমানিক ভাড়া: <strong>' + esc(h.price) + suffix +
        "</strong> <small>(যাচাই করে নিন)</small></span>";
    }
    return '<span class="hotel-rent hotel-rent-unknown">💰 ভাড়া জানতে কল করুন</span>';
  }
  function apply() {
    cards = Array.prototype.slice.call(document.querySelectorAll("#hotelGrid .post-card"));
    var term = normQ(search.value);
    var termTokens = term ? term.split(" ") : [];
    var div = division ? division.value : "";
    var dist = district ? district.value : "";
    var range = budget ? budget.value : "";
    var sortBy = sort ? sort.value : "";
    var active = term || dist || range || sortBy;
    if (!dataReady) {
      if (count) count.textContent = "হোটেলের তালিকা লোড হচ্ছে… এক মুহূর্ত";
      ensureData().catch(function () {});
      // কার্ডগুলো বিভাগ অনুযায়ী তবু ছাঁকা যাবে
      var shownPre = 0;
      cards.forEach(function (card) {
        var okPre = !div || card.getAttribute("data-division") === div;
        card.style.display = okPre ? "" : "none";
        if (okPre) shownPre++;
      });
      if (empty) empty.hidden = shownPre > 0;
      return;
    }
    if (term) ensurePrep();
    var matches = [];
    if (active) {
      matches = hotels.filter(function (h) {
        if (div && h.division !== div) return false;
        if (dist && h.district !== dist) return false;
        if (!inBudget(h, range)) return false;
        if (!term) return true;
        return window.TriSearch ? TriSearch.matches(search.value, h._prep) : termTokens.every(function (tok) { return tokMatch(h._hay, h._hayCanon, tok); });
      });
      if (sortBy) {
        matches.sort(function (a, b) {
          if (sortBy === "high") {
            var av = a.priceMin == null ? -Infinity : a.priceMin;
            var bv = b.priceMin == null ? -Infinity : b.priceMin;
            return bv - av;
          }
          var av2 = a.priceMin == null ? Infinity : a.priceMin;
          var bv2 = b.priceMin == null ? Infinity : b.priceMin;
          return av2 - bv2;
        });
      }
    }
    if (results) {
      if (matches.length) {
        results.innerHTML = '<h2 class="hotel-results-title">খুঁজে পাওয়া হোটেল (' + bn(matches.length) + 'টি)</h2>' +
          (range ? '<p class="empty-note">ভাড়া জানা নেই এমন হোটেল বাজেট ফিল্টারে দেখানো হয়নি — সেগুলোর ভাড়া জানতে কল করুন।</p>' : "") +
          '<div class="hotel-result-list">' + matches.slice(0, resultLimit).map(function (h) {
            return '<div class="hotel-result"><div><strong>' + esc(h.name) + stars(h) + '</strong>' +
              (/সাজেক/.test((h.area||"")+" "+(h.address||"")) ? '<span class="sajek-warn">⚠️ সাজেক বন্ধ — বুকিং/অগ্রিম পাঠাবেন না</span>' : "") +
              '<span>📍 ' + esc(h.district) + (h.area ? " · " + esc(h.area) : "") + '</span>' +
              priceLine(h) + '</div>' +
              '<div class="hotel-result-links">' +
              (h.phone ? '<a href="tel:' + esc(normTel(h.tel || h.phone)) + '">📞 ' + esc(h.phone) + '</a>' : '<span>নম্বর যাচাই করা যায়নি — পোস্টে দেখুন</span>') +
              '<a href="posts/' + esc(h.slug) + '-hotels">পোস্টে দেখুন →</a></div></div>';
          }).join("") + "</div>" +
          (matches.length > resultLimit
            ? '<p class="empty-note">আরও ' + bn(matches.length - resultLimit) + 'টি আছে — ' +
              '<button type="button" class="hotel-more">আরও দেখুন ↓</button> ' +
              'অথবা জেলা বা বাজেট বেছে ছোট করে খুঁজুন।</p>'
            : "");
      } else if (active) {
        results.innerHTML = '<p class="empty-note">এই খোঁজে কোনো হোটেল পাওয়া যায়নি। বাজেট বা জেলা বদলে দেখুন।</p>';
      } else { results.innerHTML = ""; }
    }
    var matchedDistricts = {};
    matches.forEach(function (h) { matchedDistricts[h.district] = true; });
    var shown = 0;
    cards.forEach(function (card) {
      var ok = (!div || card.getAttribute("data-division") === div) &&
               (!dist || card.getAttribute("data-district") === dist) &&
               (!term || matchedDistricts[card.getAttribute("data-district")] ||
                (window.TriSearch
                  ? TriSearch.matches(search.value,
                      card._prep || (card._prep = TriSearch.prepare(card.getAttribute("data-search") || card.textContent || "")))
                  : termTokens.every(function (tok) {
                      return normQ(card.getAttribute("data-search") || card.textContent || "").indexOf(tok) !== -1;
                    })));
      var display = ok ? "" : "none";
      if (card.style.display !== display) card.style.display = display;
      if (ok) shown++;
    });
    count.textContent = bn(hotels.length) + "টি হোটেল ও রিসোর্ট · " + bn(shown) + "টি এলাকার হোটেল পোস্ট" +
      (matches.length ? " · খুঁজে পাওয়া " + bn(matches.length) + "টি" : "");
    empty.hidden = shown > 0 || matches.length > 0;
  }
  function resetAndApply() { resultLimit = 60; apply(); }
  var debouncedApply = (window.TriSearch && TriSearch.debounce)
    ? TriSearch.debounce(resetAndApply, 250)
    : (function () { var t = null; return function () { clearTimeout(t); t = setTimeout(resetAndApply, 250); }; })();
  search.addEventListener("focus", function () { ensureData().catch(function () {}); });
  search.addEventListener("input", function () {
    if (!dataReady) ensureData().catch(function () {});
    debouncedApply();
  });
  if (division) division.addEventListener("change", function () { fillDistricts(); resetAndApply(); });
  if (district) district.addEventListener("change", resetAndApply);
  if (budget) budget.addEventListener("change", resetAndApply);
  if (sort) sort.addEventListener("change", resetAndApply);
  if (results) results.addEventListener("click", function (e) {
    if (!e.target || !e.target.classList) return;
    if (e.target.classList.contains("hotel-more")) { resultLimit += 60; apply(); }
    if (e.target.classList.contains("hotel-retry")) {
      results.innerHTML = '<p class="empty-note">হোটেলের তালিকা লোড হচ্ছে… এক মুহূর্ত</p>';
      ensureData().catch(function () {});
    }
  });

  if (dataReady) {
    buildIndex();
    fillDistricts();
    apply();
  } else {
    // interaction না হলেও idle সময়ে / কন্ট্রোল চোখে পড়লে লোড — count ও জেলা তালিকা আসবে
    var kick = function () { ensureData().catch(function () {}); };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { io.disconnect(); kick(); }
      }, { rootMargin: "400px" });
      io.observe(search);
    }
    if (window.requestIdleCallback) requestIdleCallback(kick, { timeout: 3000 });
    else setTimeout(kick, 2000);
  }
})();
