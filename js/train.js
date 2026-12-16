// ট্রেনের তথ্য — সার্চ ও রুট ফিল্টার (স্ট্যাটিক টেবিল/কার্ডের ওপর কাজ করে)
(function () {
  var search = document.getElementById("trainSearch");
  var fromSel = document.getElementById("trainFrom");
  var toSel = document.getElementById("trainTo");
  var countEl = document.getElementById("trainCount");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".train-route-chips button"));
  var rows = Array.prototype.slice.call(document.querySelectorAll("[data-train]"));
  var sections = Array.prototype.slice.call(document.querySelectorAll(".train-route"));
  if (!search || !rows.length) return;

  var bnDigits = function (s) {
    var map = {"০":"0","১":"1","২":"2","৩":"3","৪":"4","৫":"5","৬":"6","৭":"7","৮":"8","৯":"9"};
    return s.replace(/[০-৯]/g, function (d) { return map[d]; });
  };
  var norm = function (s) { return bnDigits(String(s || "")).toLowerCase().trim(); };
  var toBn = function (n) {
    return String(n).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[+d]; });
  };
  var activeRoute = "";

  function apply() {
    var q = norm(search.value);
    var from = norm(fromSel.value);
    var to = norm(toSel.value);
    var seen = {};
    var visible = 0;
    rows.forEach(function (el) {
      var hay = norm(el.getAttribute("data-train"));
      var eFrom = norm(el.getAttribute("data-from"));
      var eTo = norm(el.getAttribute("data-to"));
      var route = el.getAttribute("data-route") || "";
      var ok = (!q || hay.indexOf(q) !== -1) &&
               (!from || eFrom === from || eTo === from || hay.indexOf(from) !== -1) &&
               (!to || eTo === to || eFrom === to || hay.indexOf(to) !== -1) &&
               (!activeRoute || route === activeRoute);
      el.style.display = ok ? "" : "none";
      if (ok && el.tagName === "TR") { visible++; seen[route] = true; }
    });
    sections.forEach(function (sec) {
      sec.style.display = seen[sec.getAttribute("data-route-section")] ? "" : "none";
    });
    countEl.textContent = visible
      ? toBn(visible) + "টি ট্রেন পাওয়া গেছে"
      : "কোনো ট্রেন পাওয়া যায়নি — সার্চ বদলে দেখুন, অথবা অফিসিয়াল ই-টিকিট সাইটে যাচাই করুন।";
  }

  search.addEventListener("input", apply);
  fromSel.addEventListener("change", apply);
  toSel.addEventListener("change", apply);
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var route = chip.getAttribute("data-route-chip") || "";
      activeRoute = activeRoute === route ? "" : route;
      chips.forEach(function (c) {
        c.classList.toggle("active", (c.getAttribute("data-route-chip") || "") === activeRoute && activeRoute !== "");
      });
      apply();
    });
  });
  apply();
})();
