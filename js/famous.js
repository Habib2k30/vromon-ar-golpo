// বিখ্যাত দর্শনীয় স্থান পেজ — সার্চ, বিভাগ/জেলা ফিল্টার ও সাজানো
(function () {
  var grid = document.getElementById("famousGrid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".famous-card"));
  function titleOf(c) { return c._title || (c._title = ((c.querySelector("h3") || {}).textContent || "").trim()); }
  var search = document.getElementById("famousSearch");
  var divSel = document.getElementById("famousDivision");
  var distSel = document.getElementById("famousDistrict");
  var sortSel = document.getElementById("famousSort");
  var count = document.getElementById("famousCount");
  var empty = document.getElementById("famousEmpty");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".famous-chip"));
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function norm(s) {
    return (s || "").toLowerCase()
      .replace(/\u09df/g, "\u09af\u09bc").replace(/\u09dc/g, "\u09a1\u09bc").replace(/\u09dd/g, "\u09a2\u09bc")
      .replace(/[০-৯]/g, function (d) { return BN.indexOf(d); })
      .replace(/['’]/g, "").replace(/[^\w\u0980-\u09fe\s]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function fillDistricts() {
    var div = divSel.value, seen = {}, list = [];
    cards.forEach(function (c) {
      if ((!div || c.dataset.division === div) && c.dataset.district && !seen[c.dataset.district]) {
        seen[c.dataset.district] = 1; list.push(c.dataset.district);
      }
    });
    list.sort(function (a, b) { return a.localeCompare(b, "bn"); });
    var cur = distSel.value;
    distSel.innerHTML = '<option value="">সব জেলা</option>' + list.map(function (d) {
      return '<option value="' + d + '">' + d + "</option>";
    }).join("");
    if (list.indexOf(cur) >= 0) distSel.value = cur;
  }
  cards.forEach(function (c) { c._prep = window.TriSearch ? TriSearch.prepare((c.dataset.search || "") + " " + (c.textContent || "") + " " + (c.dataset.district || "") + " " + (c.dataset.division || "")) : null; });
  function apply() {
    var q = norm(search.value), words = q ? q.split(" ") : [];
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (!divSel.value || c.dataset.division === divSel.value) &&
        (!distSel.value || c.dataset.district === distSel.value) &&
        (window.TriSearch ? TriSearch.matches(search.value, c._prep) : words.every(function (w) { return (c.dataset.search || "").indexOf(w) >= 0; }));
      c.hidden = !ok;
      if (ok) shown++;
    });
    count.textContent = "⭐ " + bnNum(shown) + "টি বিখ্যাত স্থান" +
      (divSel.value ? " — " + divSel.value + " বিভাগ" : "") +
      (distSel.value ? " · " + distSel.value + " জেলা" : "");
    empty.hidden = shown > 0;
    chips.forEach(function (ch) {
      ch.classList.toggle("active", (ch.dataset.division || "") === divSel.value);
    });
  }
  function sortCards() {
    var mode = sortSel.value, arr = cards.slice();
    if (mode === "random") {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
    } else if (mode === "name") {
      arr.sort(function (a, b) { return titleOf(a).localeCompare(titleOf(b), "bn"); });
    } else if (mode === "district") {
      arr.sort(function (a, b) {
        return a.dataset.district.localeCompare(b.dataset.district, "bn") ||
          titleOf(a).localeCompare(titleOf(b), "bn");
      });
    } else if (mode === "new") {
      arr.sort(function (a, b) { return (b.dataset.date || "").localeCompare(a.dataset.date || ""); });
    }
    arr.forEach(function (c) { grid.appendChild(c); });
    cards = arr;
  }
  search.addEventListener("input", apply);
  divSel.addEventListener("change", function () { fillDistricts(); apply(); });
  distSel.addEventListener("change", apply);
  sortSel.addEventListener("change", function () { sortCards(); apply(); });
  chips.forEach(function (ch) {
    ch.addEventListener("click", function () {
      divSel.value = ch.dataset.division || "";
      fillDistricts(); apply();
    });
  });
  fillDistricts();
  sortCards(); // ডিফল্ট: প্রতিবার এলোমেলো ক্রম
  apply();
})();
