// রুট প্ল্যানার — বাস অপারেটর/কাউন্টার, ট্রেনের সুযোগ, ম্যাপ (ক্লিকে লোড)
(function () {
  "use strict";
  var data = window.ROUTE_DATA;
  var fromSel = document.getElementById("busFrom");
  var toSel = document.getElementById("busTo");
  var form = document.getElementById("routeForm");
  var result = document.getElementById("routeResult");
  var mapWrap = document.getElementById("routeMapWrap");
  var mapBox = document.getElementById("routeMapBox");
  var mapLink = document.getElementById("routeMapLink");
  if (!data || !fromSel || !toSel || !result) return;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(s) {
    return String(s).split("").map(function (c) {
      return c >= "0" && c <= "9" ? BN[+c] : c;
    }).join("");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function tel(num) {
    var d = String(num).replace(/\D/g, "");
    return d.indexOf("0") === 0 && d.length >= 10 ? "tel:+880" + d.slice(1) : "tel:" + d;
  }
  function resolvePlace(v) {
    if (!v) return "";
    v = decodeURIComponent(String(v)).trim();
    if (data.places.indexOf(v) !== -1) return v;
    var low = v.toLowerCase().replace(/[-_]+/g, " ");
    for (var i = 0; i < data.places.length; i++) {
      var p = data.places[i];
      var c = data.coords[p];
      if (c && c.slug.replace(/-/g, " ") === low) return p;
    }
    if (window.TriSearch) {
      var b = TriSearch.resolveBn(v);
      if (b && data.places.indexOf(b) !== -1) return b;
      for (var j = 0; j < data.places.length; j++) {
        if (TriSearch.matches(v, data.places[j])) return data.places[j];
      }
    }
    return "";
  }
  // রুটের পথ: from → মাঝের জেলা → to
  function pathOf(r) { return [r.from].concat(r.stops || [], [r.to]); }
  function findRoutes(from, to) {
    var direct = [], via = [];
    data.routes.forEach(function (r) {
      var path = pathOf(r);
      var i = path.indexOf(from), j = path.indexOf(to);
      if (i !== -1 && j !== -1 && i < j) {
        (r.from === from && r.to === to ? direct : via).push(
          { route: r, segment: path.slice(i, j + 1) });
      } else if (i !== -1 && j !== -1 && j < i) {
        via.push({ route: r, segment: path.slice(j, i + 1).reverse(), reverse: true });
      }
    });
    return direct.concat(via);
  }
  function opHtml(op) {
    var nums = [];
    if (op.helpline) {
      nums.push('<a class="bus-num notranslate" translate="no" href="' + tel(op.helpline) +
        '">☎ হেল্পলাইন ' + esc(bn(op.helpline)) + "</a>");
    }
    (op.counters || []).forEach(function (ct) {
      if (ct[1]) {
        nums.push('<a class="bus-num notranslate" translate="no" href="' + tel(ct[1]) + '">' +
          esc(ct[0]) + " " + esc(bn(ct[1])) + "</a>");
      } else {
        nums.push('<span class="bus-num">' + esc(ct[0]) + "</span>");
      }
    });
    return '<div class="route-op"><strong>🚌 ' + esc(op.name) + "</strong>" +
      (nums.length ? '<span class="bus-nums">' + nums.join("") + "</span>"
                   : '<span class="route-op-nonum">কাউন্টার নম্বর জানা নেই — কাউন্টারে খোঁজ নিন</span>') +
      "</div>";
  }
  function routeCard(item, from, to) {
    var r = item.route;
    var seg = item.segment.join(" → ");
    var full = (r.from !== from || r.to !== to)
      ? '<p class="route-full">এটি <strong>' + esc(r.from) + " → " + esc(r.to) +
        "</strong> রুটের বাস; আপনার পথ এই রুটের অংশ। মাঝপথে ওঠা-নামা যাবে কিনা কাউন্টারে নিশ্চিত হয়ে নিন।</p>"
      : "";
    return '<article class="route-card">' +
      "<h3>" + esc(from) + " → " + esc(to) + "</h3>" +
      '<p class="route-seg">🛣️ পথ (জেলা ধরে, আনুমানিক): ' + esc(seg) + "</p>" + full +
      '<p>🚏 <strong>কাউন্টার/বোর্ডিং এলাকা:</strong> ' + esc(r.counterArea) + "</p>" +
      '<div class="bus-fares"><span class="bus-fare"><small>নন-এসি ভাড়া (আনুমানিক)</small><strong>' +
      esc(r.nonac) + '</strong></span><span class="bus-fare bus-fare-ac"><small>এসি ভাড়া (আনুমানিক)</small><strong>' +
      esc(r.ac) + '</strong></span><span class="bus-fare"><small>যাত্রার সময়</small><strong>' +
      esc(r.hours) + "</strong></span></div>" +
      (r.depart ? '<p>🕐 <strong>আনুমানিক ছাড়ার সময়:</strong> ' + esc(r.depart) + "</p>" : "") +
      "<h4>কোন কোন বাস যায়</h4>" + r.ops.map(opHtml).join("") +
      (r.note ? '<p class="route-note">💡 ' + esc(r.note) + "</p>" : "") +
      "</article>";
  }
  function trainHtml(from, to) {
    var hits = data.trains.filter(function (t) {
      return (t.from === from && t.to === to) || (t.from === to && t.to === from) ||
        t.from === from || t.to === to;
    }).slice(0, 3);
    var exact = data.trains.filter(function (t) {
      return (t.from === from && t.to === to) || (t.from === to && t.to === from);
    });
    if (!exact.length) {
      return '<div class="route-train"><h3>🚆 ট্রেন</h3><p>এই পথে সরাসরি ট্রেনের তথ্য আমাদের তালিকায় নেই। ' +
        'কাছের স্টেশন থেকে ট্রেন থাকতে পারে — <a href="train?from=' + encodeURIComponent(from) +
        "&to=" + encodeURIComponent(to) + '">ট্রেনের পেজে খুঁজে দেখুন →</a></p></div>';
    }
    var names = exact[0].trains.filter(Boolean).join(", ");
    return '<div class="route-train"><h3>🚆 ট্রেনেও যাওয়া যায়</h3><p>' +
      esc(exact[0].from) + " → " + esc(exact[0].to) + " রুটের ট্রেন: " + esc(names) +
      '। সময়সূচি ও স্টপেজ <a href="train?from=' + encodeURIComponent(from) + "&to=" +
      encodeURIComponent(to) + '">ট্রেনের পেজে দেখুন →</a></p></div>';
  }
  var current = null, mapType = "";
  function mapUrl(from, to, type) {
    var a = data.coords[from], b = data.coords[to];
    var saddr = a ? a.lat + "," + a.lng : from + ", Bangladesh";
    var daddr = b ? b.lat + "," + b.lng : to + ", Bangladesh";
    return "https://www.google.com/maps?saddr=" + encodeURIComponent(saddr) +
      "&daddr=" + encodeURIComponent(daddr) + (type ? "&t=" + type : "") + "&output=embed";
  }
  function loadMap() {
    if (!current) return;
    mapWrap.hidden = false;
    mapBox.innerHTML = '<iframe class="route-map-frame" title="ম্যাপে রুট" loading="lazy" ' +
      'referrerpolicy="no-referrer-when-downgrade" allowfullscreen src="' +
      esc(mapUrl(current.from, current.to, mapType)) + '"></iframe>';
    mapLink.href = "https://www.google.com/maps/dir/" +
      encodeURIComponent(current.from + ", Bangladesh") + "/" +
      encodeURIComponent(current.to + ", Bangladesh");
    mapWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.querySelectorAll(".route-map-toggle button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".route-map-toggle button").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      mapType = btn.getAttribute("data-maptype") || "";
      if (current && !mapWrap.hidden) loadMap();
    });
  });
  function show(from, to, push) {
    if (!from || !to) {
      result.innerHTML = '<p class="route-empty">দুটি জায়গাই পছন্দ করুন — কোথা থেকে কোথায় যাবেন।</p>';
      return;
    }
    if (from === to) {
      result.innerHTML = '<p class="route-empty">দুটি জায়গা একই হয়ে গেছে — আলাদা দুটি জায়গা পছন্দ করুন।</p>';
      return;
    }
    current = { from: from, to: to };
    mapWrap.hidden = true; mapBox.innerHTML = "";
    var found = findRoutes(from, to);
    var html = '<div class="route-head"><h2>' + esc(from) + " → " + esc(to) +
      ' কীভাবে যাবেন</h2><button type="button" class="btn btn-primary route-map-btn" id="routeMapBtn">' +
      "🗺️ ম্যাপে দেখুন কিভাবে যাবে</button></div>";
    if (found.length) {
      html += found.slice(0, 4).map(function (it) { return routeCard(it, from, to); }).join("");
    } else {
      html += '<p class="route-empty">এই পথে সরাসরি বাসের তথ্য আমাদের তালিকায় এখনো নেই। ' +
        'মাঝের বড় শহর (যেমন ঢাকা/চট্টগ্রাম/খুলনা) হয়ে ভেঙে ভেঙে যাওয়া যেতে পারে — ' +
        '<a href="bus?from=' + encodeURIComponent(from) + "&to=" + encodeURIComponent(to) +
        '">বাসের পেজে খুঁজে দেখুন →</a></p>';
    }
    html += trainHtml(from, to);
    result.innerHTML = html;
    var mb = document.getElementById("routeMapBtn");
    if (mb) mb.addEventListener("click", loadMap);
    if (push && window.history && history.replaceState) {
      history.replaceState(null, "", "route?from=" + encodeURIComponent(from) +
        "&to=" + encodeURIComponent(to));
    }
  }
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      show(fromSel.value, toSel.value, true);
    });
  }
  var swap = document.getElementById("routeSwap");
  if (swap) swap.addEventListener("click", function () {
    var t = fromSel.value; fromSel.value = toSel.value; toSel.value = t;
    fromSel.dispatchEvent(new Event("change")); toSel.dispatchEvent(new Event("change"));
  });
  var q = new URLSearchParams(location.search);
  var f = resolvePlace(q.get("from")) || "ঢাকা";
  var t = resolvePlace(q.get("to")) || "ঝিনাইদহ";
  fromSel.value = f; toSel.value = t;
  show(f, t, false);
})();
