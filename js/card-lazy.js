// ভারী তালিকা-পেজ (posts index / category): প্রথম কার্ডগুলো static HTML-এ,
// বাকিগুলো js/card-data.js থেকে "আরও দেখুন" চাপলেই লোড+রেন্ডার
// (2026-12-25 audit)।
(function () {
  "use strict";
  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  var dataPromise = null;
  function loadData() {
    if (window.CARD_DATA) return Promise.resolve(window.CARD_DATA);
    if (dataPromise) return dataPromise;
    var tag = document.querySelector('script[src*="card-lazy."]');
    var src = tag ? tag.src.replace(/card-lazy(\.min)?\.js/, "card-data.js")
                  : "js/card-data.js";
    dataPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(window.CARD_DATA || {}); };
      s.onerror = reject;
      document.body.appendChild(s);
    });
    return dataPromise;
  }
  document.querySelectorAll("[data-lazy-cards]").forEach(function (box) {
    var grid = box.querySelector("[data-lazy-grid]");
    var dataEl = box.querySelector("script[data-lazy-data]");
    var btn = box.querySelector("[data-lazy-more]");
    if (!grid || !dataEl || !btn) return;
    var slugs;
    try { slugs = JSON.parse(dataEl.textContent || "[]"); } catch (e) { slugs = []; }
    var prefix = box.getAttribute("data-lazy-prefix") || "";
    var PAGE = 24, at = 0, rows = null;
    function card(slug, r) {
      var title = r[0], desc = r[1], img = r[2], district = r[3],
          category = r[4], date = r[5], division = r[6];
      var chips = '<span class="chip">' + esc(category) + "</span>";
      if (district) chips += '<span class="chip">📍 ' + esc(district) + "</span>";
      if (date) chips += '<span class="chip">' + esc(date) + "</span>";
      var thumb = '<a class="guide-thumb" href="' + esc(prefix + slug) + '">' +
        (img ? '<img src="' + esc(img) + '" alt="' + esc(title) +
          '" width="480" height="270" loading="lazy" decoding="async">' : "") +
        '<span class="place">' + esc(district || category) + "</span></a>";
      return '<article class="guide-card post-card" data-division="' + esc(division) +
        '" data-district="' + esc(district) + '">' + thumb +
        '<div class="guide-body"><div class="guide-meta">' + chips + "</div>" +
        "<h3>" + esc(title) + "</h3><p>" + esc(desc) + "</p>" +
        '<a class="guide-link" href="' + esc(prefix + slug) + '">পড়ুন →</a>' +
        "</div></article>";
    }
    function more() {
      btn.disabled = true;
      btn.textContent = "লোড হচ্ছে…";
      loadData().then(function (data) {
        rows = rows || slugs.filter(function (s) { return data[s]; })
                            .map(function (s) { return [s, data[s]]; });
        var end = Math.min(rows.length, at + PAGE), html = "";
        for (; at < end; at++) html += card(rows[at][0], rows[at][1]);
        grid.insertAdjacentHTML("beforeend", html);
        btn.disabled = false;
        btn.textContent = "আরও দেখুন ↓";
        if (at >= rows.length) btn.hidden = true;
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = "আবার চেষ্টা করুন ↓";
      });
    }
    btn.hidden = slugs.length === 0;
    btn.addEventListener("click", more);
  });
})();
