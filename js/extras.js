// অ্যাডমিন প্যানেল থেকে যোগ করা হোটেল/কাউন্টার/স্টেশন — content/*.json থেকে
// পড়ে হোটেল/বাস/ট্রেন পেজ ও সার্চে অটো মেশানো হয়। ফাইল খালি থাকলে কিছু হয় না।
(function () {
  "use strict";
  var scriptSrc = (document.currentScript && document.currentScript.src) || "";
  var base = scriptSrc.replace(/js\/extras(\.min)?\.js(\?.*)?$/, "");
  if (base === scriptSrc) base = "";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function load(name) {
    return fetch(base + "content/" + name, { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (a) { return Array.isArray(a) ? a : []; })
      .catch(function () { return []; });
  }
  function telLink(phone) {
    var digits = String(phone || "").replace(/[^0-9+]/g, "");
    if (!digits) return "";
    return '<a href="tel:' + esc(digits) + '">' + esc(phone) + "</a>";
  }

  // ---- হোটেল: hotels পেজে কার্ড + জেলার হোটেল পোস্টে তালিকা ----
  function hotelsExtra(list) {
    if (!list.length) return;
    var grid = document.getElementById("hotelGrid");
    if (grid) {
      list.forEach(function (h) {
        var card = document.createElement("article");
        card.className = "post-card hotel-extra-card";
        card.setAttribute("data-district", h.district || "");
        card.setAttribute("data-search", [h.name, h.district, h.area, h.address, h.phone, "হোটেল hotel"].join(" "));
        card.innerHTML = '<div class="post-card-body"><h3>' + esc(h.name) + "</h3>" +
          "<p>📍 " + esc([h.area, h.district].filter(Boolean).join(", ")) +
          (h.address ? "<br>" + esc(h.address) : "") +
          (h.star ? "<br>" + "⭐".repeat(Math.min(5, +h.star || 0)) : "") +
          (h.rent ? "<br>আনুমানিক ভাড়া: " + esc(h.rent) + " (যাচাই করে নিন)" : "") +
          (h.phone ? "<br>📞 " + telLink(h.phone) + " (নম্বর যাচাই করে নিন)" : "") +
          (h.note ? "<br>" + esc(h.note) : "") + "</p></div>";
        grid.appendChild(card);
      });
    }
    // হোটেল পোস্ট পেজ: মূল লেখার শেষে ওই জেলার নতুন হোটেল
    var m = location.pathname.match(/\/posts\/([a-z-]+)-hotels\/?$/);
    var article = document.querySelector("article, .post-body, main");
    if (m && article) {
      var mine = list.filter(function (h) { return h.districtSlug === m[1] || h.district; });
      // জেলা মিল: পোস্টের শিরোনামে জেলার নাম থাকে
      var title = document.title || "";
      mine = list.filter(function (h) { return h.district && title.indexOf(h.district) !== -1; });
      if (mine.length) {
        var sec = document.createElement("section");
        sec.innerHTML = "<h2>আরও হোটেল (নতুন যোগ করা)</h2>" + mine.map(function (h) {
          return "<h3>" + esc(h.name) + "</h3><p>" +
            esc([h.area, h.district].filter(Boolean).join(", ")) +
            (h.address ? " — " + esc(h.address) : "") +
            (h.rent ? "<br>আনুমানিক ভাড়া: " + esc(h.rent) + " (যাচাই করে নিন)" : "") +
            (h.phone ? "<br>📞 " + telLink(h.phone) + " (নম্বর যাচাই করে নিন)" : "") +
            (h.note ? "<br>" + esc(h.note) : "") + "</p>";
        }).join("");
        article.appendChild(sec);
      }
    }
  }

  // ---- কাউন্টার/রুট: বাস পেজে কার্ড ----
  function countersExtra(list) {
    if (!list.length) return;
    var grid = document.getElementById("busGrid");
    if (!grid) return;
    list.forEach(function (c) {
      var stops = (Array.isArray(c.route_stops) ? c.route_stops : [])
        .map(function (x) { return typeof x === "string" ? { place: x } : x; })
        .filter(function (x) { return x && x.place; });
      var stopPlaces = stops.map(function (x) { return x.place; });
      var card = document.createElement("article");
      card.className = "bus-card bus-extra-card";
      card.setAttribute("data-from", c.route_from || "");
      card.setAttribute("data-to", c.route_to || "");
      card.setAttribute("data-stops", stopPlaces.concat(c.area ? [c.area] : []).join("|"));
      card.setAttribute("data-search", [c.route_from, c.route_to, c.operator, c.area,
        c.counter_name, c.counter_address].concat(stops.map(function (x) {
          return [x.place, x.counter_name, x.counter_address, x.phone].join(" ");
        }), ["বাস bus কাউন্টার"]).join(" "));
      card.innerHTML = '<div class="bus-card-head"><span class="bus-card-ico" aria-hidden="true">🚌</span>' +
        "<h3>" + esc([c.route_from].concat(stopPlaces, [c.route_to]).filter(Boolean).join(" → ")) + "</h3></div>" +
        "<p><b>" + esc(c.operator) + "</b>" +
        (stops.length ? "<br>মাঝের কাউন্টার: " + stops.map(function (x) {
          return esc(x.place) +
            (x.counter_address ? " (" + esc(x.counter_address) + ")" : "") +
            (x.phone ? " — 📞 " + telLink(x.phone) : "");
        }).join(" · ") : "") +
        (c.area ? "<br>এলাকা: " + esc(c.area) : "") +
        (c.counter_name ? "<br>কাউন্টার: " + esc(c.counter_name) : "") +
        (c.counter_address ? "<br>" + esc(c.counter_address) : "") +
        (c.phone ? "<br>📞 " + telLink(c.phone) + " (নম্বর যাচাই করে নিন)" : "") + "</p>";
      grid.appendChild(card);
    });
    // নতুন এলাকা/গন্তব্য বাছাই তালিকায় যোগ
    ["busFrom", "busTo"].forEach(function (id) {
      var sel = document.getElementById(id);
      if (!sel) return;
      var have = {};
      Array.prototype.forEach.call(sel.options, function (o) { have[o.value] = 1; });
      list.forEach(function (c) {
        var stopPlaces = (Array.isArray(c.route_stops) ? c.route_stops : [])
          .map(function (x) { return typeof x === "string" ? x : x && x.place; });
        [c.route_from, c.route_to, c.area].concat(stopPlaces).forEach(function (v) {
          if (v && !have[v]) {
            var o = document.createElement("option");
            o.value = v; o.textContent = v; sel.appendChild(o); have[v] = 1;
          }
        });
      });
      if (window.PlaceCombobox && PlaceCombobox.refresh) PlaceCombobox.refresh(sel);
    });
  }

  // ---- স্টেশন: ট্রেন সার্চের তালিকায় ----
  function stationsExtra(list) {
    if (!list.length) return;
    ["trainFrom", "trainTo"].forEach(function (id) {
      var sel = document.getElementById(id);
      if (!sel) return;
      var have = {};
      Array.prototype.forEach.call(sel.options, function (o) { have[o.value] = 1; });
      list.forEach(function (s) {
        if (s.name && !have[s.name]) {
          var o = document.createElement("option");
          o.value = s.name;
          o.textContent = s.name + (s.district ? " (" + s.district + ")" : "");
          sel.appendChild(o); have[s.name] = 1;
        }
      });
      if (window.PlaceCombobox && PlaceCombobox.refresh) PlaceCombobox.refresh(sel);
    });
  }

  var needHotels = document.getElementById("hotelGrid") || /-hotels\/?$/.test(location.pathname);
  var needCounters = document.getElementById("busGrid");
  var needStations = document.getElementById("trainFrom");
  Promise.all([
    needHotels ? load("hotels-extra.json") : Promise.resolve([]),
    needCounters ? load("counters.json") : Promise.resolve([]),
    needStations ? load("stations-extra.json") : Promise.resolve([])
  ]).then(function (r) {
    hotelsExtra(r[0]); countersExtra(r[1]); stationsExtra(r[2]);
  });
})();
