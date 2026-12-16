// হোটেল ও রিসোর্ট পেজ — এলাকা অনুযায়ী হোটেল পোস্টের কার্ড খোঁজা/ফিল্টার
// কার্ডগুলো tools/build_posts.py অ্যাডমিন পোস্ট থেকে তৈরি করে।
(function () {
  // পুরনো লিংক hotels?district=khulna -> সরাসরি সেই এলাকার হোটেল পোস্ট
  var q = new URLSearchParams(location.search).get("district");
  if (q && /^[a-z-]+$/.test(q)) {
    location.replace("posts/" + q + "-hotels");
    return;
  }
  var search = document.getElementById("hotelSearch");
  var division = document.getElementById("divisionSelect");
  var count = document.getElementById("hotelCount");
  var empty = document.getElementById("hotelEmpty");
  var cards = Array.prototype.slice.call(document.querySelectorAll("#hotelGrid .post-card"));
  if (!search || !cards.length) return;
  var bn = function (n) { return n.toLocaleString("bn-BD"); };
  function apply() {
    var term = search.value.trim();
    var div = division ? division.value : "";
    var shown = 0;
    cards.forEach(function (card) {
      var ok = (!term || card.getAttribute("data-search").indexOf(term) !== -1) &&
               (!div || card.getAttribute("data-division") === div);
      card.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    count.textContent = bn(shown) + "টি এলাকার হোটেল পোস্ট";
    empty.hidden = shown > 0;
  }
  search.addEventListener("input", apply);
  if (division) division.addEventListener("change", apply);
  apply();
})();
