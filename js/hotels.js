// হোটেল ও রিসোর্ট পেজ — নাম/জেলা/এলাকা খোঁজা + বিভাগ→জেলা + ভাড়া ফিল্টার ও সাজানো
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
  function inBudget(h, range) {
    if (!range) return true;
    if (h.priceMin == null) return false;
    var parts = range.split("-");
    var lo = parseInt(parts[0], 10);
    var hi = parts[1] ? parseInt(parts[1], 10) : Infinity;
    var hMax = (h.priceMax != null ? h.priceMax : h.priceMin);
    return h.priceMin < hi && hMax >= lo;
  }
  function stars(h) {
    if (!h.star) return "";
    var s = "";
    for (var i = 0; i < h.star; i++) s += "★";
    return ' <span class="hotel-stars" title="' + bn(h.star) + ' তারকা হোটেল" aria-label="' +
      bn(h.star) + ' তারকা">' + s + "</span>";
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
    var term = search.value.trim().toLowerCase();
    var div = division ? division.value : "";
    var dist = district ? district.value : "";
    var range = budget ? budget.value : "";
    var sortBy = sort ? sort.value : "";
    var active = term || dist || range || sortBy;
    var matches = [];
    if (active) {
      matches = hotels.filter(function (h) {
        if (div && h.division !== div) return false;
        if (dist && h.district !== dist) return false;
        if (!inBudget(h, range)) return false;
        if (!term) return true;
        return (h.name + " " + h.area + " " + (h.address || "") + " " + h.district + " " + h.division)
          .toLowerCase().indexOf(term) !== -1;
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
          '<div class="hotel-result-list">' + matches.slice(0, 60).map(function (h) {
            return '<div class="hotel-result"><div><strong>' + esc(h.name) + stars(h) + '</strong>' +
              '<span>📍 ' + esc(h.district) + (h.area ? " · " + esc(h.area) : "") + '</span>' +
              priceLine(h) + '</div>' +
              '<div class="hotel-result-links">' +
              (h.phone ? '<a href="tel:' + esc(h.tel || h.phone) + '">📞 ' + esc(h.phone) + '</a>' : "") +
              '<a href="posts/' + esc(h.slug) + '-hotels">পোস্টে দেখুন →</a></div></div>';
          }).join("") + "</div>" +
          (matches.length > 60 ? '<p class="empty-note">আরও ' + bn(matches.length - 60) + 'টি আছে — জেলা বা বাজেট বেছে ছোট করে খুঁজুন।</p>' : "");
      } else if (active) {
        results.innerHTML = '<p class="empty-note">এই খোঁজে কোনো হোটেল পাওয়া যায়নি। বাজেট বা জেলা বদলে দেখুন।</p>';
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
    count.textContent = bn(hotels.length) + "টি হোটেল ও রিসোর্ট · " + bn(shown) + "টি এলাকার হোটেল পোস্ট" +
      (matches.length ? " · খুঁজে পাওয়া " + bn(matches.length) + "টি" : "");
    empty.hidden = shown > 0 || matches.length > 0;
  }
  search.addEventListener("input", apply);
  if (division) division.addEventListener("change", function () { fillDistricts(); apply(); });
  if (district) district.addEventListener("change", apply);
  if (budget) budget.addEventListener("change", apply);
  if (sort) sort.addEventListener("change", apply);
  fillDistricts();
  apply();
})();
