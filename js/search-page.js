// ভ্রমণ আর গল্প — সার্চ রেজাল্ট পেজ (/search?q=)
// ওই নাম/শব্দের সব পোস্ট সাজানো কার্ডে; ধরন অনুযায়ী ফিল্টার পিল (সংখ্যাসহ)।
// খোঁজের ইঞ্জিন js/search.js (ত্রিভাষিক: বাংলা / English / Banglish)।
(function () {
  "use strict";
  var PAGE = 24;
  var TYPE_ORDER = ["জেলা গাইড", "দর্শনীয় স্থান", "হোটেল ও রিসোর্ট",
                    "বিশ্বভ্রমণ", "ভ্রমণ টিপস", "ট্রেনের তথ্য", "বাসের তথ্য",
                    "ট্রিপ প্ল্যানার", "ঘোষণা"];
  var BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
                   "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  function $(id) { return document.getElementById(id); }
  function bnDate(iso, bnNum) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return "";
    return bnNum(parseInt(m[3], 10)) + " " + BN_MONTHS[parseInt(m[2], 10) - 1] +
           " " + bnNum(parseInt(m[1], 10));
  }

  function init() {
    var S = window.SiteSearch;
    var heading = $("searchHeading"), count = $("searchCount"),
        pillsBox = $("searchTypePills"), grid = $("searchGrid"),
        moreBtn = $("searchMore"), relatedBox = $("searchRelated"),
        popular = $("searchPopular"), input = $("searchPageInput");
    if (!S || !grid) return;
    var query = "";
    try { query = new URLSearchParams(window.location.search).get("q") || ""; }
    catch (e) { query = ""; }
    query = query.trim();
    if (input) input.value = query; // query বাক্সে থেকে যাবে

    // হিরো ম্যাপে হালকা 3D টিল্ট (মাউস নাড়ালে; reduced-motion-এ বন্ধ)
    var map3d = $("searchMap3d");
    if (map3d && window.matchMedia &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        window.matchMedia("(hover: hover)").matches) {
      map3d.addEventListener("mousemove", function (e) {
        var r = map3d.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        map3d.style.setProperty("--tilt-x", (-y * 7).toFixed(2) + "deg");
        map3d.style.setProperty("--tilt-y", (x * 10).toFixed(2) + "deg");
      });
      map3d.addEventListener("mouseleave", function () {
        map3d.style.removeProperty("--tilt-x");
        map3d.style.removeProperty("--tilt-y");
      });
    }

    // খোঁজা এলাকা ম্যাপে হাইলাইট: পালস পিন + লেবেল, ম্যাগনিফায়ার ওপরে
    function normQ(v) {
      return String(v || "").toLowerCase().replace(/[\s\-_'’.,]/g, "");
    }
    function highlightMap(results) {
      var box = $("searchMapHighlight"), mag = $("searchMagnifier"),
          dataEl = $("searchMapDistricts");
      if (!box || !dataEl) return;
      var districts = [];
      try { districts = JSON.parse(dataEl.textContent || "[]"); } catch (e) {}
      var q = normQ(query), target = null;
      districts.forEach(function (d) {
        if (target) return;
        var names = [d.name, d.slug].concat(d.aliases || []);
        if (names.some(function (n) {
          var nn = normQ(n);
          return nn && (q === nn || q.indexOf(nn) !== -1 || nn.indexOf(q) !== -1);
        })) target = d;
      });
      if (!target && results && results.length) {
        var topDistrict = "";
        for (var i = 0; i < results.length; i++) {
          if (results[i].doc.district) { topDistrict = results[i].doc.district; break; }
        }
        districts.forEach(function (d) { if (d.name === topDistrict) target = d; });
      }
      if (!target) return;
      var labelX = Math.max(52, Math.min(408, target.x));
      var labelY = Math.max(26, target.y - 20);
      box.innerHTML =
        '<circle class="search-map-pulse" cx="' + target.x + '" cy="' + target.y + '" r="12"/>' +
        '<circle class="search-map-pulse search-map-pulse-2" cx="' + target.x + '" cy="' + target.y + '" r="12"/>' +
        '<circle class="search-map-target" cx="' + target.x + '" cy="' + target.y + '" r="7"/>' +
        '<text class="search-map-target-label" x="' + labelX + '" y="' + labelY +
        '" text-anchor="middle">📍 ' + S.esc(target.name) + "</text>";
      box.removeAttribute("hidden");
      if (mag) {
        mag.classList.add("is-target");
        mag.style.left = (target.x / 460 * 100) + "%";
        mag.style.top = (target.y / 652 * 100) + "%";
      }
    }
    function setStats(total, types, districts) {
      var t = $("searchStatTotal"), ty = $("searchStatTypes"),
          d = $("searchStatDistricts");
      if (t) t.textContent = S.bnNum(total);
      if (ty) ty.textContent = S.bnNum(types);
      if (d) d.textContent = S.bnNum(districts);
    }

    if (!query) {
      heading.textContent = "“কোথায় যাবেন?”";
      setStats(0, 0, 0);
      count.textContent = "জায়গা, হোটেল, ট্রেন, বাস বা যেকোনো শব্দ লিখে খুঁজুন — বাংলা, English বা Banglish-এ।";
      if (popular) popular.hidden = false;
      return;
    }
    heading.textContent = "“" + query + "”";
    highlightMap(null);
    document.title = "আপনি খুঁজেছেন — " + query + " | ভ্রমণ আর গল্প";
    count.textContent = "সার্চ তৈরি হচ্ছে… এক মুহূর্ত";

    var found = [], activeType = "", shown = (S.isVagueHotel && S.isVagueHotel(query)) ? 12 : PAGE, loaded = false;

    // পোস্টের বাইরের কার্ডও ফলাফল: জরুরি নম্বর কার্ড (emergency-search.js)
    // আর আবহাওয়া কার্ড (weather.js)। কার্ড থাকলে "০ ফলাফল / কিছু পাওয়া
    // যায়নি" দেখানো যাবে না — হিসাব ও লেখায় কার্ডগুলোও গুনতে হবে।
    var extraCards = { emergency: 0, weather: 0, districts: {} };
    try {
      var emg = window.EmergencySearch &&
                window.EmergencySearch.parse(query);
      if (emg) {
        extraCards.emergency = 1;
        if (emg.place && emg.place.district) {
          extraCards.districts[emg.place.district] = true;
        }
      }
    } catch (e) { /* কার্ড না হলেও সার্চ চলবে */ }
    try {
      var wx = window.VrgWeather && window.VrgWeather.matchQuery(query);
      if (wx) {
        extraCards.weather = 1;
        if (wx.district) extraCards.districts[wx.district] = true;
      }
    } catch (e) { /* কার্ড না হলেও সার্চ চলবে */ }
    function extraTotal() {
      return extraCards.emergency + extraCards.weather;
    }
    function totalResults() { return found.length + extraTotal(); }
    // আবহাওয়া ফলাফল থেকে পরে মিললে (fallback) যোগ হবে, API ব্যর্থ হলে
    // কার্ড লুকিয়ে যাবে বলে হিসাব থেকে বাদ যাবে
    document.addEventListener("vrg-weather:matched", function (e) {
      if (extraCards.weather) return;
      extraCards.weather = 1;
      if (e.detail && e.detail.district) {
        extraCards.districts[e.detail.district] = true;
      }
      if (loaded) { updateStats(); renderPills(); render(); }
    });
    document.addEventListener("vrg-weather:failed", function () {
      if (!extraCards.weather) return;
      extraCards.weather = 0;
      if (loaded) { updateStats(); renderPills(); render(); }
    });
    function updateStats() {
      var typeSet = {}, districtSet = {};
      found.forEach(function (r) {
        typeSet[r.doc.category || "অন্যান্য"] = true;
        if (r.doc.district) districtSet[r.doc.district] = true;
      });
      if (extraCards.emergency) typeSet["জরুরি নম্বর"] = true;
      if (extraCards.weather) typeSet["আবহাওয়া"] = true;
      Object.keys(extraCards.districts).forEach(function (d) {
        districtSet[d] = true;
      });
      setStats(totalResults(), Object.keys(typeSet).length,
               Object.keys(districtSet).length);
    }

    function card(r, tokens) {
      var d = r.doc, url = S.resultUrl(d, "", query);
      var place = d.district || d.category || "ভ্রমণ আর গল্প";
      var thumb = '<a class="guide-thumb search-thumb" href="' + S.esc(url) + '">' +
        (d.cover
          ? '<img src="' + S.esc(d.cover) + '" alt="' + S.esc(d.title) +
            '" width="480" height="270" loading="lazy" decoding="async" onerror="this.onerror=null;this.remove()">'
          : "") +
        '<span class="place">' + S.esc(place) + "</span></a>";
      var chips = "";
      if (d.category) chips += '<span class="chip">' + S.esc(d.category) + "</span>";
      if (d.district) chips += '<span class="chip">📍 ' + S.esc(d.district) + "</span>";
      if (d.minutes) chips += '<span class="chip">⏱ ' + S.bnNum(d.minutes) + " মিনিট পড়া</span>";
      var date = bnDate(d.date, S.bnNum);
      if (date) chips += '<span class="chip">' + S.esc(date) + "</span>";
      var phones = S.matchedPhones(d, query);
      return '<article class="guide-card post-card search-card">' + thumb +
        '<div class="guide-body"><div class="guide-meta">' + chips + "</div>" +
        '<h3><a href="' + S.esc(url) + '">' + S.highlight(d.title, tokens) + "</a></h3>" +
        "<p>" + S.highlight(S.snippet(d, tokens), tokens) + "</p>" +
        (phones.length
          ? '<span class="search-card-phones">' + phones.map(S.phoneLink).join("") + "</span>"
          : "") +
        '<a class="guide-link" href="' + S.esc(url) + '">বিস্তারিত →</a>' +
        "</div></article>";
    }

    function renderPills() {
      var counts = {};
      found.forEach(function (r) {
        var c = r.doc.category || "অন্যান্য";
        counts[c] = (counts[c] || 0) + 1;
      });
      var types = TYPE_ORDER.filter(function (t) { return counts[t]; })
        .concat(Object.keys(counts).filter(function (t) {
          return TYPE_ORDER.indexOf(t) === -1;
        }));
      var html = '<button type="button" class="search-type-pill' +
        (activeType ? "" : " active") + '" data-type="" aria-pressed="' +
        (!activeType) + '">সব ফলাফল <span>' + S.bnNum(totalResults()) + "</span></button>";
      types.forEach(function (t) {
        html += '<button type="button" class="search-type-pill' +
          (activeType === t ? " active" : "") + '" data-type="' + S.esc(t) +
          '" aria-pressed="' + (activeType === t) + '">' + S.esc(t) +
          " <span>" + S.bnNum(counts[t]) + "</span></button>";
      });
      pillsBox.innerHTML = found.length ? html : "";
    }

    function render() {
      var tokens = S.highlightTokens(query);
      var list = activeType
        ? found.filter(function (r) { return (r.doc.category || "অন্যান্য") === activeType; })
        : found;
      count.textContent = totalResults()
        ? "“" + query + "” দিয়ে " + S.bnNum(totalResults()) + "টি ফলাফল পাওয়া গেছে" +
          (activeType ? " — " + activeType + " " + S.bnNum(list.length) + "টি দেখানো হচ্ছে" : "")
        : "“" + query + "” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দ বা জায়গার নাম দিয়ে খুঁজে দেখুন।";
      var vagueHotel = S.isVagueHotel && S.isVagueHotel(query) && !activeType;
      if (vagueHotel) {
        // vague "hotel/হোটেল": জেলা অনুযায়ী গ্রুপ + জেলা chips (audit 2026-12-25)
        var sorted = list.slice().sort(function (a, b) {
          var ah = a.doc.url === "hotels" ? 0 : 1, bh = b.doc.url === "hotels" ? 0 : 1;
          if (ah !== bh) return ah - bh;
          return String(a.doc.district || "").localeCompare(
            String(b.doc.district || ""), "bn");
        });
        var seenD = {}, chipsHtml = "";
        sorted.forEach(function (r) {
          var dn = r.doc.district;
          if (dn && !seenD[dn]) {
            seenD[dn] = true;
            chipsHtml += '<a class="search-district-chip" href="search?q=' +
              encodeURIComponent(dn + " হোটেল") + '">📍 ' + S.esc(dn) + "</a>";
          }
        });
        var lastD = null, grouped = "";
        sorted.slice(0, shown).forEach(function (r) {
          var dn = r.doc.district || "সব জেলা";
          if (dn !== lastD) {
            lastD = dn;
            grouped += '<h2 class="search-group-heading">📍 ' + S.esc(dn) +
              " জেলার হোটেল</h2>";
          }
          grouped += card(r, tokens);
        });
        grid.innerHTML =
          '<div class="search-vague-box"><p>কোন জেলার হোটেল খুঁজছেন? জেলা বেছে নিলে ' +
          "শুধু সেই জেলার হোটেলের নাম, নম্বর ও ভাড়া আসবে।</p>" +
          '<div class="search-district-chips">' + chipsHtml + "</div></div>" + grouped;
        list = sorted;
      } else {
        grid.innerHTML = list.slice(0, shown).map(function (r) {
          return card(r, tokens);
        }).join("");
      }
      moreBtn.hidden = list.length <= shown;
      if (!moreBtn.hidden) {
        moreBtn.textContent = "আরও ফলাফল দেখুন ↓ (" +
          S.bnNum(list.length - shown) + "টি বাকি)";
      }
      if (popular) popular.hidden = totalResults() > 0;
      // একই এলাকার আরও পোস্ট (ফলাফলে যা নেই)
      var rel = [];
      if (found.length && !activeType) {
        var inFound = {};
        found.forEach(function (r) { inFound[r.doc.url] = true; });
        rel = S.relatedDocs(found, found.length)
          .filter(function (r) { return !inFound[r.doc.url]; });
      }
      relatedBox.innerHTML = rel.length
        ? '<h2 class="search-related-heading">📍 এই এলাকায় আরও দেখুন</h2>' +
          '<div class="card-grid search-card-grid">' +
          rel.map(function (r) { return card(r, tokens); }).join("") + "</div>"
        : "";
    }


    // “Google থেকে দেখুন” — এই পেজের ভেতরেই Google-এর ফলাফল খুলবে
    // Google Programmable Search Engine (CSE) embed দিয়ে — নীতিমালা মেনে।
    // সরাসরি Google সার্চ iframe নয় (Google-এর শর্ত ভাঙে, AdSense ঝুঁকি)।
    // ⬇⬇⬇ এখানে CSE-এর cx আইডি বসান (programmablesearchengine.google.com
    // থেকে তৈরি ইঞ্জিনের Search engine ID)। cx না বসানো পর্যন্ত বাটন
    // আগের মতো নতুন ট্যাবে Google সার্চ খুলবে, কিছু ভাঙবে না। ⬇⬇⬇
    var GOOGLE_CSE_CX = "d6447129f531a4504";
    function renderGoogle() {
      var box = $("searchGoogle");
      if (!box || !query) return;
      if (box.dataset.googleFor === query && box.innerHTML) return;
      box.dataset.googleFor = query;
      var gUrl = "https://www.google.com/search?q=" + encodeURIComponent(query);
      var cxReady = GOOGLE_CSE_CX !== "PASTE_GOOGLE_CSE_CX_HERE" &&
                    /^[A-Za-z0-9][A-Za-z0-9:_-]{7,}$/.test(GOOGLE_CSE_CX);
      if (!cxReady) {
        box.innerHTML =
          '<div class="search-google-panel">' +
          '<p class="search-google-title">আরও খুঁজতে চান?</p>' +
          '<a class="search-google-btn" href="' + gUrl + '" target="_blank" rel="noopener">' +
          "🔎 Google থেকে দেখুন (নতুন ট্যাবে)</a>" +
          "</div>";
        return;
      }
      box.innerHTML =
        '<div class="search-google-panel">' +
        '<p class="search-google-title">আরও খুঁজতে চান?</p>' +
        '<button type="button" class="search-google-btn" id="searchGoogleBtn" ' +
        'aria-expanded="false">🔎 Google থেকে দেখুন</button>' +
        '<div class="search-google-results" id="searchGoogleResults" hidden></div>' +
        "</div>";
      var btn = $("searchGoogleBtn"), results = $("searchGoogleResults");
      var cseLoaded = false;
      btn.addEventListener("click", function () {
        var opening = results.hidden;
        results.hidden = !opening;
        btn.setAttribute("aria-expanded", String(opening));
        if (!opening || cseLoaded) return;
        cseLoaded = true;
        // CSE স্ক্রিপ্ট শুধু বাটনে চাপ দিলেই লোড হবে (আগে নয়)
        results.innerHTML =
          '<p class="search-google-note">Google থেকে ফলাফল আনা হচ্ছে…</p>' +
          '<div class="gcse-searchresults-only" data-queryParameterName="q" ' +
          'data-linkTarget="_self" data-resultSetSize="10" ' +
          'data-noResultsString="Google-এ এই খোঁজে কিছু পাওয়া যায়নি।"></div>';
        var s = document.createElement("script");
        s.async = true;
        s.src = "https://cse.google.com/cse.js?cx=" +
                encodeURIComponent(GOOGLE_CSE_CX);
        s.onerror = function () {
          cseLoaded = false;
          results.innerHTML =
            '<p class="search-google-note">Google-এর ফলাফল এখানে আনা ' +
            'যায়নি। <a href="' + gUrl + '" target="_blank" rel="noopener">' +
            "Google-এ খুলুন (নতুন ট্যাবে)</a></p>";
        };
        document.head.appendChild(s);
      });
    }

    pillsBox.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-type]") : null;
      if (!btn) return;
      activeType = btn.getAttribute("data-type") || "";
      shown = PAGE;
      renderPills();
      render();
      renderGoogle();
    });
    moreBtn.addEventListener("click", function () {
      shown += PAGE;
      render();
    });

    S.load("").then(function () {
      found = S.search(query);
      loaded = true;
      updateStats();
      highlightMap(found);
      renderPills();
      render();
      renderGoogle();
    }).catch(function () {
      count.innerHTML = "সার্চ লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন। " +
        '<button type="button" class="search-retry" id="searchPageRetry">আবার চেষ্টা করুন</button>';
      var retry = $("searchPageRetry");
      if (retry) retry.addEventListener("click", function () { window.location.reload(); });
    });
  }

  // defer স্ক্রিপ্ট DOMContentLoaded-এর আগেই চলে (readyState "interactive"),
  // কিন্তু এই পেজে aliases/upazilas/emergency/weather স্ক্রিপ্ট search-page-এর
  // পরে আসে — তাই defer হলে DOMContentLoaded পর্যন্ত অপেক্ষা করতে হবে,
  // নাহলে জরুরি/আবহাওয়া কার্ড গণনায় ধরা পড়ে না (লাইভে ০ ফলাফল দেখাত)।
  var isDefer = document.currentScript && document.currentScript.defer;
  if (document.readyState === "loading" || isDefer) {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
