// এক্সপ্লোর পেজ — সার্চ, বিভাগ/ক্যাটাগরি ফিল্টার, এলোমেলো সাজানো ও "আরও দেখুন"
(function () {
  var grid = document.getElementById("exploreGrid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".explore-card"));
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
  moreBtn.addEventListener("click", function () { shownLimit += PAGE; apply(); });
  sortCards(); // ডিফল্ট: প্রতিবার এলোমেলো ক্রম
  apply();
})();
