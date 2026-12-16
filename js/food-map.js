// ভ্রমণ আর গল্প — জেলাভিত্তিক বিখ্যাত খাবারের ম্যাপ (হোমপেজ + /food পেজ)
// ডেটা: js/food-data.js (tools/build_food.py দিয়ে তৈরি; জেলার সীমানা js/map.js থেকে)
(function () {
  "use strict";
  var DIV_COLORS = {
    "ঢাকা": "#f4a261", "চট্টগ্রাম": "#f2b705", "খুলনা": "#e76f51",
    "বরিশাল": "#e9c46a", "সিলেট": "#d97706", "রাজশাহী": "#d98a7e",
    "রংপুর": "#b08968", "ময়মনসিংহ": "#c08552"
  };
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function initRoot(root, data) {
    if (root.__foodMapReady) return;
    root.__foodMapReady = true;
    var foods = data.foods || [];
    foods.forEach(function (f) { f._prep = window.TriSearch ? TriSearch.prepare(f.district + " " + f.food + " " + f.div + " " + f.why + " " + f.where + " " + f.slug.replace(/-/g, " ")) : null; });
    var svgBox = root.querySelector(".food-map-svgbox");
    var search = root.querySelector(".food-map-search input");
    var results = root.querySelector(".food-map-results");
    var count = root.querySelector(".food-map-count");
    var chips = root.querySelectorAll(".food-map-chip");
    if (!svgBox) return;
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 460 652");
    svg.setAttribute("class", "food-map-svg");
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "বাংলাদেশের খাবারের মানচিত্র — জেলায় ক্লিক করলে সেই জেলার বিখ্যাত খাবার খুলবে");
    var shapes = document.createElementNS(NS, "g");
    var labels = document.createElementNS(NS, "g");
    labels.setAttribute("class", "food-map-labels");
    svg.appendChild(shapes); svg.appendChild(labels);
    svgBox.appendChild(svg);
    var zoomCtl = window.attachMapZoom ? window.attachMapZoom(svg) : null;

    // সাইড প্যানেল (ডেস্কটপে ম্যাপের পাশে, মোবাইলে নিচ থেকে ওঠা শিট)
    var backdrop = document.createElement("div");
    backdrop.className = "food-map-backdrop map-side-panel";
    backdrop.hidden = true;
    backdrop.innerHTML =
      '<div class="food-map-popup" role="dialog" aria-labelledby="foodMapPopupTitle">' +
      '<button type="button" class="food-map-popup-close" aria-label="বন্ধ করুন">✕</button>' +
      '<div class="food-map-popup-body"></div></div>';
    (svgBox.parentNode || root).appendChild(backdrop);
    var popupBody = backdrop.querySelector(".food-map-popup-body");
    var closeBtn = backdrop.querySelector(".food-map-popup-close");
    var lastFocus = null, selected = null;
    var pathBySlug = {}, pinBySlug = {};

    function openPopup(f, trigger) {
      lastFocus = trigger || document.activeElement;
      if (selected) { selected.classList.remove("selected");
        var op = pinBySlug[selected.dataset.slug]; if (op) op.classList.remove("selected"); }
      selected = pathBySlug[f.slug] || null;
      if (selected) { selected.classList.add("selected");
        var np = pinBySlug[f.slug]; if (np) np.classList.add("selected"); }
      var foodLink = root.getAttribute("data-food-link") || "food";
      popupBody.innerHTML =
        '<div class="food-map-popup-head"><span class="food-map-popup-emoji" aria-hidden="true">' + esc(f.emoji) + "</span>" +
        '<div><h3 id="foodMapPopupTitle">' + esc(f.food) + "</h3>" +
        '<p class="food-place">📍 ' + esc(f.district) + " জেলা · " + esc(f.div) + " বিভাগ</p></div>" +
        (f.gi ? '<span class="food-gi">🏅 জিআই পণ্য</span>' : "") + "</div>" +
        "<p>" + esc(f.why) + "</p>" +
        '<div class="food-map-popup-rows">' +
        "<p><strong>📍 কোথায় পাবেন</strong><span>" + esc(f.where) + "</span></p>" +
        "<p><strong>🗓️ মৌসুম</strong><span>" + esc(f.season) + "</span></p>" +
        "<p><strong>💰 দাম</strong><span>দাম জায়গাভেদে বদলায় — কেনার আগে দোকানে যাচাই করে নিন</span></p></div>" +
        '<div class="food-map-popup-actions">' +
        '<a class="food-map-btn" href="districts/' + esc(f.slug) + '">' + esc(f.district) + " জেলা গাইড পড়ুন →</a>" +
        '<a class="food-map-btn ghost" href="' + esc(foodLink) + '">সব জেলার বিখ্যাত খাবার →</a>' +
        '<button type="button" class="food-map-btn ghost" data-food-share>↗ শেয়ার</button></div>';
      var shb = popupBody.querySelector("[data-food-share]");
      if (shb) shb.addEventListener("click", function () {
        var url = new URL(foodLink, location.href).href;
        if (navigator.share) navigator.share({ title: f.food + " — " + f.district + " | ভ্রমণ আর গল্প", url: url }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { shb.textContent = "✓ লিংক কপি হয়েছে"; });
      });
      backdrop.hidden = false;
      backdrop.scrollTop = 0;
      if (zoomCtl && f.x != null) zoomCtl.focusPoint(f.x, f.y, 2.6);
    }
    function closePopup() {
      backdrop.hidden = true;
      if (selected) { selected.classList.remove("selected");
        var cp = pinBySlug[selected.dataset.slug]; if (cp) cp.classList.remove("selected");
        selected = null; }
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    closeBtn.addEventListener("click", closePopup);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closePopup(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !backdrop.hidden) closePopup();
    });

    foods.forEach(function (f) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", f.path);
      p.setAttribute("class", "food-map-district");
      p.setAttribute("fill", DIV_COLORS[f.div] || "#ffe8d6");
      p.setAttribute("tabindex", "0");
      p.setAttribute("role", "button");
      p.setAttribute("aria-label", f.district + " জেলা — " + f.food);
      p.dataset.slug = f.slug; p.dataset.div = f.div;
      var t = document.createElementNS(NS, "title");
      t.textContent = f.district + " — " + f.food;
      p.appendChild(t);
      p.addEventListener("click", function () { openPopup(f, p); });
      p.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPopup(f, p); }
      });
      shapes.appendChild(p);
      pathBySlug[f.slug] = p;
      var pin = document.createElementNS(NS, "g");
      pin.setAttribute("class", "food-pin");
      var halo = document.createElementNS(NS, "circle");
      halo.setAttribute("cx", f.x); halo.setAttribute("cy", f.y);
      halo.setAttribute("class", "food-pin-halo");
      pin.appendChild(halo);
      var label = document.createElementNS(NS, "text");
      label.setAttribute("x", f.x); label.setAttribute("y", f.y);
      label.setAttribute("class", "food-map-emoji");
      label.textContent = f.emoji;
      pin.appendChild(label);
      if (f.gi) {
        var badge = document.createElementNS(NS, "circle");
        badge.setAttribute("cx", f.x + 7); badge.setAttribute("cy", f.y - 7);
        badge.setAttribute("class", "food-pin-gi-badge");
        pin.appendChild(badge);
        var star = document.createElementNS(NS, "text");
        star.setAttribute("x", f.x + 7); star.setAttribute("y", f.y - 7);
        star.setAttribute("class", "food-map-gi-star");
        star.textContent = "★";
        pin.appendChild(star);
      }
      labels.appendChild(pin);
      pinBySlug[f.slug] = pin;
      ["mouseenter", "focus"].forEach(function (ev) {
        p.addEventListener(ev, function () { pin.classList.add("hover"); });
      });
      ["mouseleave", "blur"].forEach(function (ev) {
        p.addEventListener(ev, function () { pin.classList.remove("hover"); });
      });
      var dlab = document.createElementNS(NS, "text");
      dlab.setAttribute("x", f.x); dlab.setAttribute("y", f.y + 13);
      dlab.setAttribute("class", "food-map-dlabel");
      dlab.textContent = f.district;
      labels.appendChild(dlab);
    });

    var activeDiv = "";
    function applyFilter() {
      var shown = 0;
      foods.forEach(function (f) {
        var ok = !activeDiv || f.div === activeDiv;
        pathBySlug[f.slug].classList.toggle("dim", !ok);
        if (pinBySlug[f.slug]) pinBySlug[f.slug].classList.toggle("dim", !ok);
        if (ok) shown++;
      });
      if (count) count.textContent = "🍽️ " + bn(shown) + "টি জেলার বিখ্যাত খাবার ম্যাপে আছে — জেলায় চাপ দিলেই বিস্তারিত খুলবে";
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        activeDiv = chip.getAttribute("data-div") || "";
        applyFilter();
      });
    });
    applyFilter();

    if (search && results) {
      function hideResults() { results.hidden = true; results.innerHTML = ""; }
      search.addEventListener("input", function () {
        var term = search.value.trim();
        if (!term) { hideResults(); return; }
        var hits = foods.filter(function (f) {
          return window.TriSearch ? TriSearch.matches(term, f._prep)
            : (f.district + " " + f.food + " " + f.div + " " + f.why)
                .toLowerCase().indexOf(term.toLowerCase()) > -1;
        });
        if (window.TriSearch) {
          var bnName = TriSearch.resolveBn(term);
          hits.sort(function (a, b) {
            return (b.district === bnName ? 1 : 0) - (a.district === bnName ? 1 : 0);
          });
        }
        hits = hits.slice(0, 8);
        if (!hits.length) {
          results.innerHTML = '<p class="food-map-noresult">😔 এই নামে কিছু পাওয়া যায়নি — অন্য নামে খুঁজে দেখুন</p>';
          results.hidden = false; return;
        }
        results.innerHTML = "";
        hits.forEach(function (f) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "food-map-result";
          b.innerHTML = "<span aria-hidden=\"true\">" + esc(f.emoji) + "</span><span><strong>" +
            esc(f.food) + "</strong><small>📍 " + esc(f.district) + " জেলা · " + esc(f.div) + " বিভাগ" +
            (f.gi ? " · 🏅 জিআই" : "") + "</small></span>";
          b.addEventListener("click", function () { hideResults(); openPopup(f, search); });
          results.appendChild(b);
        });
        results.hidden = false;
      });
      document.addEventListener("click", function (e) {
        if (!root.contains(e.target)) hideResults();
      });
      search.addEventListener("keydown", function (e) {
        if (e.key === "Escape") hideResults();
      });
    }
  }

  function initAll() {
    var roots = document.querySelectorAll("[data-food-map]");
    if (!roots.length) return true;
    if (!window.FOOD_MAP_DATA) return false;
    roots.forEach(function (r) { initRoot(r, window.FOOD_MAP_DATA); });
    return true;
  }
  if (!initAll()) {
    var tries = 0;
    var timer = setInterval(function () {
      if (initAll() || ++tries > 100) clearInterval(timer);
    }, 100);
  }
})();
