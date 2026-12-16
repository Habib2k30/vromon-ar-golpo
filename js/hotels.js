// হোটেল ও রিসোর্ট পেজ — হোটেলের নাম/জেলা/এলাকা খোঁজা + বিভাগ→জেলা ফিল্টার
(function () {
  var q = new URLSearchParams(location.search).get("district");
  if (q && /^[a-z-]+$/.test(q)) { location.replace("posts/" + q + "-hotels"); return; }
  var search = document.getElementById("hotelSearch");
  var division = document.getElementById("divisionSelect");
  var district = document.getElementById("districtSelect");
  var count = document.getElementById("hotelCount");
  var empty = document.getElementById("hotelEmpty");
  var results = document.getElementById("hotelResults");
  var cards = Array.prototype.slice.call(document.querySelectorAll("#hotelGrid .post-card"));
  if (!search || !cards.length) return;
  var hotels = (typeof HOTELS !== "undefined") ? HOTELS : [];
  var bn = function (n) { return n.toLocaleString("bn-BD"); };
  var esc = function (s) { return String(s || "").replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var byDivision = {};
  hotels.forEach(function (h) {
    byDivision[h.division] = byDivision[h.division] || {};
    byDivision[h.division][h.district] = h.slug;
  });
  function fillDistricts() {
    if (!district) return;
    var div = division ? division.value : "";
    var names = [];
    Object.keys(byDivision).forEach(function (d) {
      if (!div || d === div) Object.keys(byDivision[d]).forEach(function (n) { names.push(n); });
    });
    names.sort();
    district.innerHTML = '<option value="">সব জেলা</option>' + names.map(function (n) {
      return '<option value="' + esc(n) + '">' + esc(n) + " জেলা</option>";
    }).join("");
  }
  function apply() {
    var term = search.value.trim().toLowerCase();
    var div = division ? division.value : "";
    var dist = district ? district.value : "";
    var matches = [];
    if (term || dist) {
      matches = hotels.filter(function (h) {
        if (div && h.division !== div) return false;
        if (dist && h.district !== dist) return false;
        if (!term) return true;
        return (h.name + " " + h.area + " " + (h.address || "") + " " + h.district + " " + h.division)
          .toLowerCase().indexOf(term) !== -1;
      });
    }
    if (results) {
      if (matches.length) {
        results.innerHTML = '<h2 class="hotel-results-title">খুঁজে পাওয়া হোটেল (' + bn(matches.length) + 'টি)</h2>' +
          '<div class="hotel-result-list">' + matches.slice(0, 60).map(function (h) {
            return '<div class="hotel-result"><div><strong>' + esc(h.name) + '</strong>' +
              '<span>📍 ' + esc(h.district) + (h.area ? " · " + esc(h.area) : "") + '</span></div>' +
              '<div class="hotel-result-links">' +
              (h.phone ? '<a href="tel:' + esc(h.tel || h.phone) + '">📞 ' + esc(h.phone) + '</a>' : "") +
              '<a href="posts/' + esc(h.slug) + '-hotels">পোস্টে দেখুন →</a></div></div>';
          }).join("") + "</div>" +
          (matches.length > 60 ? '<p class="empty-note">আরও ' + bn(matches.length - 60) + 'টি আছে — জেলা বেছে ছোট করে খুঁজুন।</p>' : "");
      } else { results.innerHTML = ""; }
    }
    var shown = 0;
    cards.forEach(function (card) {
      var ok = (!div || card.getAttribute("data-division") === div) &&
               (!dist || card.getAttribute("data-district") === dist) &&
               (!term || card.getAttribute("data-search").toLowerCase().indexOf(term) !== -1 || matches.length > 0);
      card.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    count.textContent = bn(hotels.length) + "টি হোটেল ও রিসোর্ট · " + bn(shown) + "টি এলাকার হোটেল পোস্ট";
    empty.hidden = shown > 0 || matches.length > 0;
  }
  search.addEventListener("input", apply);
  if (division) division.addEventListener("change", function () { fillDistricts(); apply(); });
  if (district) district.addEventListener("change", apply);
  fillDistricts();
  apply();
})();
