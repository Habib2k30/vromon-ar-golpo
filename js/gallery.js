// ছবির গ্যালারি — সাইটের নিজের পোস্ট ডেটা (js/place-pins-data.js: PLACE_PINS)
// প্রতিটি দর্শনীয় স্থানের পোস্টের কভার ছবি, জেলা, ক্রেডিট ও পোস্ট লিংক।
// ক্রেডিট ডেটায় না থাকলে বানানো হয় না — "ক্রেডিট পোস্টে দেখুন" লেখা হয়।
(function () {
  "use strict";
  var grid = document.getElementById("galGrid");
  var select = document.getElementById("galDistrict");
  var countEl = document.getElementById("galCount");
  var moreBtn = document.getElementById("galMore");
  if (!grid || !select) return;
  var pins = (window.PLACE_PINS || []).filter(function (p) { return p && p.img && p.slug; });
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // জেলার তালিকা ডেটা থেকেই (বাংলা বর্ণানুক্রমে)
  var districts = [];
  pins.forEach(function (p) { if (p.district && districts.indexOf(p.district) < 0) districts.push(p.district); });
  districts.sort(function (a, b) { return a.localeCompare(b, "bn"); });
  select.innerHTML = '<option value="">সব জেলা</option>' + districts.map(function (d) {
    var n = pins.filter(function (p) { return p.district === d; }).length;
    return '<option value="' + esc(d) + '">' + esc(d) + " (" + bnNum(n) + "টি ছবি)</option>";
  }).join("");

  var PAGE = 48, shown = 0, current = pins;
  function card(p) {
    var url = "posts/" + p.slug;
    var credit = p.credit
      ? esc(p.credit)
      : 'ক্রেডিট <a href="' + esc(url) + '">পোস্টে দেখুন</a>';
    return '<article class="gal-card">' +
      '<a class="gal-img" href="' + esc(url) + '"><img src="' + esc(p.img) + '" alt="' +
        esc(p.name) + (p.district ? ", " + esc(p.district) : "") +
        '" loading="lazy" decoding="async" width="480" height="360" ' +
        'onerror="this.onerror=null;this.closest(\'.gal-card\').style.display=\'none\'"></a>' +
      '<div class="gal-body"><h3><a href="' + esc(url) + '">' + esc(p.name) + "</a></h3>" +
      '<p class="gal-meta">' + esc(p.district || "") + (p.cat ? " • " + esc(p.cat) : "") + "</p>" +
      '<p class="gal-credit">' + credit + "</p></div></article>";
  }
  function render(reset) {
    if (reset) { shown = 0; grid.innerHTML = ""; }
    var next = current.slice(shown, shown + PAGE);
    grid.insertAdjacentHTML("beforeend", next.map(card).join(""));
    shown += next.length;
    countEl.textContent = current.length
      ? "মোট " + bnNum(current.length) + "টি ছবির মধ্যে " + bnNum(shown) + "টি দেখানো হচ্ছে। ছবিতে ক্লিক করলে ওই জায়গার পোস্ট খুলবে।"
      : "এই জেলায় এখনো ছবি যোগ হয়নি।";
    moreBtn.hidden = shown >= current.length;
  }
  select.addEventListener("change", function () {
    current = select.value ? pins.filter(function (p) { return p.district === select.value; }) : pins;
    render(true);
  });
  moreBtn.addEventListener("click", function () { render(false); });
  render(true);
})();
