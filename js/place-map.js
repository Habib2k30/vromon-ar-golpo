// ভ্রমণ আর গল্প — পর্যটন ম্যাপ: দর্শনীয় স্থানের পিন + ট্রিপ প্ল্যান
// ডেটা: js/place-pins-data.js (tools/build_posts.py দিয়ে তৈরি)।
// পিনের অবস্থান আনুমানিক — জেলার কেন্দ্রের চারপাশে ছড়ানো।
(function () {
  var tries = 0;
  function init() {
  var svg = document.getElementById("bdMap");
  var pins = window.PLACE_PINS || [];
  var btnDistrict = document.getElementById("mapModeDistrict");
  var btnPlaces = document.getElementById("mapModePlaces");
  var tools = document.getElementById("placeMapTools");
  if (!svg || !btnDistrict || !btnPlaces || !tools) return;
  if (!pins.length) { // ডেটা ফাইল এখনো লোড হয়নি — অপেক্ষা করে আবার চেষ্টা
    if (tries++ < 100) setTimeout(init, 100);
    return;
  }
  if (window.__placeMapReady) return;
  window.__placeMapReady = true;

  var panel = document.getElementById("mapPanel");
  var card = document.getElementById("placeCard");
  var search = document.getElementById("placeSearch");
  var countEl = document.getElementById("placeMapCount");
  var planBtn = document.getElementById("tripPlanBtn");
  var planCount = document.getElementById("tripPlanCount");
  var modal = document.getElementById("tripPlanModal");
  var planList = document.getElementById("tripPlanList");

  var CAT_COLOR = {
    "সৈকত ও দ্বীপ": "#075985", "পাহাড় ও ঝর্ণা": "#08306e", "হাওর ও নদী": "#155e75",
    "বন ও প্রকৃতি": "#123e71", "ধর্মীয় স্থান": "#12437c", "ঐতিহ্য ও ইতিহাস": "#1c1917"
  };
  var CAT_ICON = {
    "সৈকত ও দ্বীপ": "🏖️", "পাহাড় ও ঝর্ণা": "⛰️", "হাওর ও নদী": "🌊",
    "বন ও প্রকৃতি": "🌳", "ধর্মীয় স্থান": "🕌", "ঐতিহ্য ও ইতিহাস": "🏛️"
  };
  var BN = "০১২৩৪৫৬৭৮৯";
  function num(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/য়/g, "য়").replace(/ড়/g, "ড়").replace(/ঢ়/g, "ঢ়")
      .replace(/[‌‍]/g, "").trim();
  }

  // ---------- ট্রিপ প্ল্যান (localStorage) ----------
  var PLAN_KEY = "vrg-trip-plan";
  function getPlan() {
    try {
      var v = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]");
      return Array.isArray(v) ? v.filter(function (s) { return bySlug[s]; }) : [];
    } catch (e) { return []; }
  }
  function setPlan(list) {
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(list)); } catch (e) {}
    if (planCount) planCount.textContent = num(list.length);
    // Google লগইন থাকলে js/auth.js এই ইভেন্টে ক্লাউডে সিঙ্ক করে
    try { window.dispatchEvent(new CustomEvent("vrg-plan-changed", { detail: list })); } catch (e) {}
  }
  // ক্লাউড থেকে প্ল্যান এলে (অন্য ডিভাইসের প্ল্যানসহ) কাউন্ট/মোডাল রিফ্রেশ
  window.addEventListener("vrg-plan-synced", function () {
    if (planCount) planCount.textContent = num(getPlan().length);
    if (modal && !modal.hidden) renderPlan();
  });
  function inPlan(slug) { return getPlan().indexOf(slug) !== -1; }
  function togglePlan(slug) {
    var list = getPlan(), i = list.indexOf(slug);
    if (i === -1) list.push(slug); else list.splice(i, 1);
    setPlan(list);
    return i === -1;
  }

  // ---------- পিন আঁকা ----------
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  var layer = el("g", { "class": "place-pins" });
  var bySlug = {}, pinEl = {};
  pins.forEach(function (p) { bySlug[p.slug] = p; });
  pins.forEach(function (p) {
    var g = el("g", {
      "class": "place-pin", tabindex: "0", role: "button",
      "aria-label": p.name + ", " + p.district + " (" + p.cat + ")"
    });
    var title = el("title", {});
    title.textContent = p.name + " — " + p.district;
    g.appendChild(title);
    g.appendChild(el("circle", { cx: p.x, cy: p.y, r: 9, "class": "place-pin-hit" }));
    g.appendChild(el("circle", {
      cx: p.x, cy: p.y, r: p.pop ? 4.1 : 3.2, "class": "place-pin-dot",
      fill: CAT_COLOR[p.cat] || "#0d47a1"
    }));
    var lab = el("text", { x: p.x, y: p.y - 6, "class": "place-pin-label", "text-anchor": "middle" });
    lab.textContent = p.name;
    g.appendChild(lab);
    g.addEventListener("click", function () { select(p, true); });
    g.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(p, true); }
    });
    layer.appendChild(g);
    pinEl[p.slug] = g;
  });
  svg.appendChild(layer);

  // ---------- ফিল্টার + সার্চ ----------
  pins.forEach(function (p) { p._prep = window.TriSearch ? TriSearch.prepare(p.name + " " + (p.title || "") + " " + p.district + " " + p.div + " " + p.cat + " " + (p.desc || "") + " " + p.slug.replace(/-/g, " ")) : null; });
  var activeCat = "", query = "";
  function applyFilter() {
    var shown = 0;
    pins.forEach(function (p) {
      var ok = (!activeCat || p.cat === activeCat) &&
        (!query || (window.TriSearch ? TriSearch.matches(query, p._prep) : norm(p.name + " " + p.district + " " + p.div + " " + p.cat).indexOf(norm(query)) !== -1));
      pinEl[p.slug].style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    if (countEl) {
      countEl.textContent = shown
        ? "📍 " + num(shown) + "টি জায়গা দেখাচ্ছে — পিনে চাপ দিলে গাইড, হোটেল আর প্ল্যানে যোগ করার অপশন আসবে।"
        : "কোনো জায়গা মিলল না — অন্য নামে খুঁজে দেখুন।";
    }
    return shown;
  }
  var chips = document.querySelectorAll("#placeChips .place-chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      activeCat = chip.getAttribute("data-cat") || "";
      applyFilter();
    });
  });
  if (search) search.addEventListener("input", function () {
    query = search.value.trim();
    applyFilter();
  });

  // ---------- পিনের পপআপ কার্ড ----------
  var selected = null;
  function planBtnHtml(p) {
    return inPlan(p.slug)
      ? '<button type="button" class="place-card-plan added" data-plan="' + esc(p.slug) + '">✓ প্ল্যানে আছে</button>'
      : '<button type="button" class="place-card-plan" data-plan="' + esc(p.slug) + '">+ ট্রিপ প্ল্যানে যোগ করুন</button>';
  }
  function select(p, focusCard) {
    if (selected && pinEl[selected.slug]) pinEl[selected.slug].classList.remove("selected");
    selected = p;
    pinEl[p.slug].classList.add("selected");
    var nearby = pins.filter(function (q) {
      return q.district === p.district && q.slug !== p.slug;
    }).slice(0, 4);
    card.innerHTML =
      '<button type="button" class="place-card-close" aria-label="বন্ধ করুন">✕</button>' +
      (p.img ? '<a href="posts/' + esc(p.slug) + '" aria-label="' + esc(p.title || p.name) +
        '"><img class="place-card-img" src="' + esc(p.img) + '" alt="' + esc(p.name) +
        '" width="640" height="360" loading="lazy" decoding="async" onerror="this.remove()"></a>' : "") +
      '<div class="place-card-body">' +
      '<p class="place-card-kicker">✍️ ভ্রমণ পোস্ট' +
        (p.pop ? ' <span class="place-card-star" title="জনপ্রিয়">⭐ জনপ্রিয়</span>' : "") + "</p>" +
      '<h3><a href="posts/' + esc(p.slug) + '">' + esc(p.title || p.name) + "</a></h3>" +
      '<p class="place-card-meta">📍 ' + esc(p.district) + " · " + esc(p.div) + " বিভাগ · " +
        (CAT_ICON[p.cat] || "") + " " + esc(p.cat) + "</p>" +
      (p.desc ? '<p class="place-card-desc">' + esc(p.desc) + "</p>" : "") +
      '<a class="btn btn-primary place-card-read" href="posts/' + esc(p.slug) +
        '">📖 সম্পূর্ণ পোস্ট পড়ুন →</a>' +
      '<div class="place-card-btns">' +
      '<a class="btn btn-ghost" href="' + esc(p.hotel) + '">🏨 হোটেল</a>' +
      planBtnHtml(p) +
      '<button type="button" class="place-card-share" data-share>↗ শেয়ার</button>' +
      "</div>" +
      (nearby.length
        ? '<p class="place-card-nearby-title">একই জেলার আরও ভ্রমণ পোস্ট (' + esc(p.district) + ")</p>" +
          '<div class="place-card-related">' + nearby.map(function (q) {
            return '<button type="button" class="place-related-card" data-near="' + esc(q.slug) + '">' +
              (q.img ? '<img src="' + esc(q.img) + '" alt="' + esc(q.name) + '" width="480" height="270" loading="lazy" decoding="async" onerror="this.remove()">' : "") +
              '<span><strong>' + esc(q.title || q.name) + "</strong>" +
              "<small>📍 " + esc(q.district) + " · " + (CAT_ICON[q.cat] || "") + " " + esc(q.cat) +
              "</small></span></button>";
          }).join("") + "</div>"
        : "") +
      "</div>";
    card.hidden = false;
    card.scrollTop = 0;
    if (window.__bdMapZoom) window.__bdMapZoom.focusPoint(p.x, p.y, 3);
    var sh = card.querySelector("[data-share]");
    if (sh) sh.addEventListener("click", function () {
      var url = new URL("posts/" + p.slug, location.href).href;
      if (navigator.share) navigator.share({ title: p.name + " — ভ্রমণ আর গল্প", url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { sh.textContent = "✓ লিংক কপি হয়েছে"; });
    });
    card.querySelector(".place-card-close").addEventListener("click", closeCard);
    var pb = card.querySelector("[data-plan]");
    if (pb) pb.addEventListener("click", function () {
      togglePlan(p.slug);
      pb.outerHTML = planBtnHtml(p);
      bindPlanBtn(p);
    });
    card.querySelectorAll("[data-near]").forEach(function (b) {
      b.addEventListener("click", function () { select(bySlug[b.getAttribute("data-near")], false); });
    });

  }
  function bindPlanBtn(p) {
    var pb = card.querySelector("[data-plan]");
    if (pb) pb.addEventListener("click", function () {
      togglePlan(p.slug);
      pb.outerHTML = planBtnHtml(p);
      bindPlanBtn(p);
    });
  }
  function closeCard() {
    if (card) card.hidden = true;
    if (selected && pinEl[selected.slug]) pinEl[selected.slug].classList.remove("selected");
    selected = null;
  }

  // ---------- ট্রিপ প্ল্যান মোডাল ----------
  var lastFocus = null;
  function renderPlan() {
    var list = getPlan();
    if (!list.length) {
      planList.innerHTML = '<p class="trip-plan-empty">এখনো কোনো জায়গা যোগ করা হয়নি।<br>' +
        "পিনে চাপ দিয়ে “+ ট্রিপ প্ল্যানে যোগ করুন” বাটনে আপনার পছন্দের জায়গাগুলো সাজিয়ে রাখুন।</p>";
      return;
    }
    planList.innerHTML = '<ol class="trip-plan-items">' + list.map(function (slug, i) {
      var p = bySlug[slug];
      return "<li><span class=\"trip-plan-no\">" + num(i + 1) + "</span>" +
        '<span class="trip-plan-info"><a href="posts/' + esc(p.slug) + '">' + esc(p.name) + "</a>" +
        "<small>📍 " + esc(p.district) + " · " + (CAT_ICON[p.cat] || "") + " " + esc(p.cat) +
        ' · <a href="' + esc(p.hotel) + '">হোটেল</a></small></span>' +
        '<button type="button" class="trip-plan-remove" data-remove="' + esc(slug) +
        '" aria-label="' + esc(p.name) + ' প্ল্যান থেকে বাদ দিন">✕</button></li>';
    }).join("") + "</ol>";
    planList.querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        setPlan(getPlan().filter(function (s) { return s !== b.getAttribute("data-remove"); }));
        renderPlan();
        if (selected) select(selected, false);
      });
    });
  }
  function openPlan() {
    lastFocus = document.activeElement;
    renderPlan();
    modal.hidden = false;
    document.body.classList.add("map-popup-open");
    var close = document.getElementById("tripPlanClose");
    if (close) close.focus();
  }
  function closePlan() {
    modal.hidden = true;
    document.body.classList.remove("map-popup-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (planBtn) planBtn.addEventListener("click", openPlan);
  var planClose = document.getElementById("tripPlanClose");
  if (planClose) planClose.addEventListener("click", closePlan);
  if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closePlan(); });
  var planClear = document.getElementById("tripPlanClear");
  if (planClear) planClear.addEventListener("click", function () {
    setPlan([]);
    renderPlan();
    if (selected) select(selected, false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (modal && !modal.hidden) closePlan();
      else if (card && !card.hidden) closeCard();
    }
  });

  // ---------- মোড টগল ----------
  var savedPanel = null;
  function setMode(places) {
    btnDistrict.classList.toggle("active", !places);
    btnPlaces.classList.toggle("active", places);
    btnDistrict.setAttribute("aria-selected", String(!places));
    btnPlaces.setAttribute("aria-selected", String(places));
    tools.hidden = !places;
    svg.classList.toggle("places-mode", places);
    svg.setAttribute("aria-label", places
      ? "বাংলাদেশের পর্যটন ম্যাপ — দর্শনীয় স্থানের পিনে চাপ দিন"
      : "বাংলাদেশের মানচিত্র — জেলায় ক্লিক করুন, পপআপে সেই জেলা জুম হয়ে খুলবে");
    if (panel) {
      if (places) {
        savedPanel = panel.innerHTML;
        panel.innerHTML =
          '<p class="kicker">পর্যটন ম্যাপ</p><h3>📍 ' + num(pins.length) + "টি দর্শনীয় স্থান এক ম্যাপে</h3>" +
          '<p class="map-panel-text">সৈকত, পাহাড়, হাওর, বন, ধর্মীয় স্থান আর ঐতিহ্য — ক্যাটাগরি ধরে পছন্দ করুন বা নাম লিখে খুঁজুন। ' +
          "যেকোনো পিনে চাপ দিলে গাইড, হোটেল আর কাছের জায়গা আসবে; পছন্দের জায়গা “+ ট্রিপ প্ল্যানে” যোগ করে নিজের ভ্রমণ সাজিয়ে রাখুন।</p>" +
          '<div class="map-panel-btns"><button type="button" class="btn btn-primary" id="panelPlanBtn">🧳 আমার ট্রিপ প্ল্যান দেখুন</button>' +
          '<a class="btn btn-ghost" href="famous">⭐ বিখ্যাত স্থান</a></div>';
        var ppb = document.getElementById("panelPlanBtn");
        if (ppb) ppb.addEventListener("click", openPlan);
      } else if (savedPanel !== null) {
        panel.innerHTML = savedPanel;
        savedPanel = null;
      }
    }
    if (window.__closeMapSidePanel) window.__closeMapSidePanel();
    if (places) applyFilter(); else closeCard();
  }
  btnDistrict.addEventListener("click", function () { setMode(false); });
  btnPlaces.addEventListener("click", function () { setMode(true); });

  setPlan(getPlan());
  if (window.__pendingMapMode) setMode(true);
  }
  init();
})();
