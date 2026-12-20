/* ভ্রমণ আর গল্প — জরুরি নম্বর পেজের সার্চ ও ফিল্টার */
(function () {
  "use strict";
  var input = document.getElementById("emergencySearch");
  var grid = document.getElementById("emergencyGrid");
  var count = document.getElementById("emergencyCount");
  var empty = document.getElementById("emergencyEmpty");
  if (!input || !grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".info-card"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".info-chip"));
  var activeFilter = "all";

  function normalize(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[০-৯]/g, function (d) { return "০১২৩৪৫৬৭৮৯".indexOf(d); })
      .replace(/[^a-z0-9\u0980-\u09FF]+/g, " ")
      .trim();
  }
  cards.forEach(function (card) {
    card.dataset.haystack = normalize(card.dataset.search + " " + card.textContent);
  });

  function apply() {
    var q = normalize(input.value);
    var terms = q ? q.split(" ") : [];
    var shown = 0;
    cards.forEach(function (card) {
      var typeOk = activeFilter === "all" || card.dataset.type === activeFilter;
      var textOk = terms.every(function (t) { return card.dataset.haystack.indexOf(t) !== -1; });
      var visible = typeOk && textOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    });
    if (empty) empty.hidden = shown !== 0;
    if (count) {
      var bn = String(shown).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[Number(d)]; });
      count.textContent = "দেখানো হচ্ছে: " + bn + "টি";
    }
  }

  input.addEventListener("input", apply);
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      activeFilter = chip.dataset.filter || "all";
      apply();
    });
  });
  apply();
})();
