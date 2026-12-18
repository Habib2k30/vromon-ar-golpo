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
    count.textContent = "খুঁজছি… এক মুহূর্ত";

    var found = [], activeType = "", shown = PAGE;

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
        (!activeType) + '">সব ফলাফল <span>' + S.bnNum(found.length) + "</span></button>";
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
      count.textContent = found.length
        ? "“" + query + "” দিয়ে " + S.bnNum(found.length) + "টি ফলাফল পাওয়া গেছে" +
          (activeType ? " — " + activeType + " " + S.bnNum(list.length) + "টি দেখানো হচ্ছে" : "")
        : "“" + query + "” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দ বা জায়গার নাম দিয়ে খুঁজে দেখুন।";
      grid.innerHTML = list.slice(0, shown).map(function (r) {
        return card(r, tokens);
      }).join("");
      moreBtn.hidden = list.length <= shown;
      if (!moreBtn.hidden) {
        moreBtn.textContent = "আরও ফলাফল দেখুন ↓ (" +
          S.bnNum(list.length - shown) + "টি বাকি)";
      }
      if (popular) popular.hidden = found.length > 0;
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


    // “Google থেকে দেখুন” — সার্চ ফলের নিচে; চাপ দিলে Google-এর পেজ
    // সাইটের ভেতরেই (iframe, igu=1) খুলবে; না খুললে প্যানেলেই বিকল্প লিংক
    function renderGoogle() {
      var box = $("searchGoogle");
      if (!box || !query) return;
      var gUrl = "https://www.google.com/search?q=" + encodeURIComponent(query);
      box.innerHTML =
        '<div class="search-google-panel">' +
        '<p class="search-google-title">আরও খুঁজতে চান?</p>' +
        '<button type="button" class="search-google-btn" id="searchGoogleBtn" ' +
        'aria-expanded="false">🔎 Google থেকে দেখুন</button>' +
        '<div class="search-google-frame" id="searchGoogleFrame" hidden></div>' +
        "</div>";
      var btn = $("searchGoogleBtn"), frame = $("searchGoogleFrame");
      btn.addEventListener("click", function () {
        var open = frame.hidden;
        frame.hidden = !open;
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Google ফলাফল বন্ধ করুন" : "🔎 Google থেকে দেখুন";
        if (open && !frame.querySelector("iframe")) {
          frame.innerHTML =
            '<iframe title="Google-এ “' + S.esc(query) + '” সার্চের ফলাফল" ' +
            'src="' + gUrl + '&igu=1" loading="lazy" ' +
            'referrerpolicy="no-referrer-when-downgrade"></iframe>' +
            '<p class="search-google-note">Google-এর পেজ ভেতরে না খুললে ' +
            '<a href="' + gUrl + '" target="_blank" rel="noopener">নতুন ট্যাবে Google-এ দেখুন →</a></p>';
        }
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
      var typeSet = {}, districtSet = {};
      found.forEach(function (r) {
        typeSet[r.doc.category || "অন্যান্য"] = true;
        if (r.doc.district) districtSet[r.doc.district] = true;
      });
      setStats(found.length, Object.keys(typeSet).length,
               Object.keys(districtSet).length);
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
