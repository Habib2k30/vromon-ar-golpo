// এক্সপ্লোর পেজ — সার্চ, বিভাগ/ক্যাটাগরি ফিল্টার, এলোমেলো সাজানো ও "আরও দেখুন"
(function () {
  var grid = document.getElementById("exploreGrid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".explore-card"));
  var totalAll = parseInt(grid.getAttribute("data-total") || cards.length, 10);
  // ভারী পেজ হালকা (audit 2026-12-25): প্রথম ২৪ কার্ড static, বাকি
  // inline JSON-এ — খোঁজ/ফিল্টার/সাজানো/আরও-দেখুনের সময়ই DOM-এ আসে।
  var materialized = false, materializing = null;
  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function materialize() {
    if (materialized) return Promise.resolve();
    if (materializing) return materializing;
    var tag = document.querySelector('script[src*="explore."]');
    var src = tag ? tag.src.replace(/explore(\.min)?\.js/, "explore-data.js")
                  : "js/explore-data.js";
    materializing = new Promise(function (resolve) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = resolve; // ডেটা না এলেও static কার্ডে ফিল্টার চলবে
      document.body.appendChild(s);
    }).then(function () {
      materialized = true;
      var rows = (window.EXPLORE_DATA || []).slice(24);
      var html = rows.map(function (r) {
        var meta = '<span class="chip">' + esc(r[6]) + "</span>";
        if (r[4]) meta += '<span class="chip">📍 ' + esc(r[4]) + "</span>";
        if (r[5]) meta += '<span class="chip">' + esc(r[5]) + " বিভাগ</span>";
        var thumb = '<a class="guide-thumb famous-thumb" href="posts/' + esc(r[0]) + '">' +
          (r[3] ? '<img src="' + esc(r[3]) + '" alt="' + esc(r[1]) +
            '" width="480" height="270" loading="lazy" decoding="async">' : "") +
          (r[4] ? '<span class="place">📍 ' + esc(r[4]) + "</span>" : "") +
          (r[9] ? '<span class="famous-star" title="জনপ্রিয়">⭐</span>' : "") + "</a>";
        return '<article class="guide-card post-card explore-card" data-division="' + esc(r[5]) +
          '" data-category="' + esc(r[6]) + '" data-date="' + esc(r[7]) +
          '" data-search="' + esc(r[8]) + '" hidden>' + thumb +
          '<div class="guide-body"><div class="guide-meta">' + meta + "</div>" +
          "<h3>" + esc(r[1]) + "</h3><p>" + esc(r[2]) + "</p>" +
          '<a class="guide-link" href="posts/' + esc(r[0]) + '">বিস্তারিত পড়ুন →</a>' +
          "</div></article>";
      }).join("");
      grid.insertAdjacentHTML("beforeend", html);
      cards = Array.prototype.slice.call(grid.querySelectorAll(".explore-card"));
    });
    return materializing;
  }
  function titleOf(c) { return c._title || (c._title = ((c.querySelector("h3") || {}).textContent || "").trim()); }
  var search = document.getElementById("exploreSearch");
  var divSel = document.getElementById("exploreDivision");
  var catSel = document.getElementById("exploreCategory");
  var sortSel = document.getElementById("exploreSort");
  var count = document.getElementById("exploreCount");
  var empty = document.getElementById("exploreEmpty");
  var moreBtn = document.getElementById("exploreMore");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".explore-chip"));
  var PAGE = 24, shownLimit = PAGE;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function norm(s) {
    return (s || "").toLowerCase()
      .replace(/য়/g, "য\u09bc").replace(/ড়/g, "ড\u09bc").replace(/ঢ়/g, "ঢ\u09bc")
      .replace(/[০-৯]/g, function (d) { return BN.indexOf(d); })
      .replace(/['’]/g, "").replace(/[^\w\u0980-\u09fe\s]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  // prep (trilingual haystack) শুধু প্রথম খোঁজার সময় — পেজ খোলায় ৪০০+ কার্ডের হিসাব নয়
  var prepDone = false;
  function ensurePrep() {
    if (prepDone || !window.TriSearch) return;
    prepDone = true;
    cards.forEach(function (c) { c._prep = TriSearch.prepare((c.dataset.search || "") + " " + (c.textContent || "") + " " + (c.dataset.category || "") + " " + (c.dataset.division || "")); });
  }
  function apply() {
    var q = norm(search.value), words = q ? q.split(" ") : [];
    if (!materialized && (q || divSel.value || catSel.value)) {
      count.textContent = "🧭 লোড হচ্ছে…";
      materialize().then(apply);
      return;
    }
    if (!materialized) {
      count.textContent = "🧭 " + bnNum(totalAll) + "টি পোস্ট (দেখাচ্ছে " +
        bnNum(Math.min(PAGE, totalAll)) + "টি)";
      empty.hidden = true;
      moreBtn.hidden = totalAll <= PAGE;
      chips.forEach(function (ch) {
        ch.classList.toggle("active", (ch.dataset.division || "") === divSel.value);
      });
      return;
    }
    if (q) ensurePrep();
    var matched = 0, visible = 0;
    cards.forEach(function (c) {
      var ok = (!divSel.value || c.dataset.division === divSel.value) &&
        (!catSel.value || c.dataset.category === catSel.value) &&
        (window.TriSearch ? TriSearch.matches(search.value, c._prep) : words.every(function (w) { return (c.dataset.search || "").indexOf(w) >= 0; }));
      if (ok) matched++;
      var show = ok && visible < shownLimit;
      if (show) visible++;
      if (c.hidden === show) c.hidden = !show; // বদল হলেই DOM ছোঁয়া
    });
    count.textContent = "🧭 " + bnNum(matched) + "টি পোস্ট" +
      (divSel.value ? " — " + divSel.value + " বিভাগ" : "") +
      (catSel.value ? " · " + catSel.value : "") +
      (matched > visible ? " (দেখাচ্ছে " + bnNum(visible) + "টি)" : "");
    empty.hidden = matched > 0;
    moreBtn.hidden = matched <= visible;
    chips.forEach(function (ch) {
      ch.classList.toggle("active", (ch.dataset.division || "") === divSel.value);
    });
  }
  function resetAndApply() { shownLimit = PAGE; apply(); }
  function sortCards() {
    if (!materialized) { materialize().then(function () { sortCards(); resetAndApply(); }); return; }
    var mode = sortSel.value, arr = cards.slice();
    if (mode === "random") {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
    } else if (mode === "name") {
      arr.sort(function (a, b) { return titleOf(a).localeCompare(titleOf(b), "bn"); });
    } else if (mode === "new") {
      arr.sort(function (a, b) { return (b.dataset.date || "").localeCompare(a.dataset.date || ""); });
    }
    var frag = document.createDocumentFragment();
    arr.forEach(function (c) { frag.appendChild(c); });
    grid.appendChild(frag); // একবারে reflow
    cards = arr;
  }
  search.addEventListener("input", (window.TriSearch && TriSearch.debounce)
    ? TriSearch.debounce(resetAndApply, 250) : resetAndApply);
  divSel.addEventListener("change", resetAndApply);
  catSel.addEventListener("change", resetAndApply);
  sortSel.addEventListener("change", function () { sortCards(); resetAndApply(); });
  chips.forEach(function (ch) {
    ch.addEventListener("click", function () {
      divSel.value = ch.dataset.division || "";
      resetAndApply();
    });
  });
  moreBtn.addEventListener("click", function () { shownLimit += PAGE; materialize().then(apply); });
  apply(); // প্রথম ২৪ static কার্ড; সাজানো/খোঁজে বাকিগুলো JSON থেকে আসে
})();
