// Future6 স্মার্ট টুলস — সূর্যোদয় টাইমার, তারা দেখার ম্যাপ, নদী ভ্রমণ
// প্ল্যান, উৎসব ক্যালেন্ডার ও ছবি প্রতিযোগিতা। সব ব্রাউজারেই চলে;
// জেলা/জায়গা/লঞ্চ রুট সাইটের নিজের ডেটা থেকে, ছুটি js/holidays.js
// থেকে, মেঘের খবর Open-Meteo থেকে (থাকলে)। ছবি সার্ভারে যায় না।
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || {};
  var districts = DATA.districts || [], riverRoutes = DATA.riverRoutes || [];
  var $ = function (id) { return document.getElementById(id); };
  if (!$("sunrise-timer") && !$("star-map") && !$("river-plan") && !$("festival-calendar") && !$("photo-contest")) return;
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার",
    "শুক্রবার", "শনিবার"];
  function bn(n) {
    return String(n).replace(/\d/g, function (d) { return BN[d]; });
  }
  function bn2(n) { return bn((n < 10 ? "0" : "") + n); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  // ঢাকার আজকের তারিখ (YYYY-MM-DD)
  function dhakaToday() {
    // en-CA ফরম্যাট ধরে নেওয়া যাবে না (পুরোনো Safari-তে বদলে যায়) —
    // অংশগুলো আলাদা করে পড়া হয়, না পারলে UTC+6 হিসাব (ঢাকায় DST নেই)।
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      if (/^\d{4}$/.test(o.year || "") && /^\d{2}$/.test(o.month || "") &&
          /^\d{2}$/.test(o.day || ""))
        return o.year + "-" + o.month + "-" + o.day;
    } catch (e) {}
    return new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  }
  function parseDate(v) {
    var p = String(v || "").split("-");
    if (p.length !== 3) return null;
    var y = +p[0], m = +p[1], d = +p[2];
    if (!(y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31))
      return null;
    var dt = new Date(Date.UTC(y, m - 1, d, 12));
    return (dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) ? dt : null;
  }
  function fmtDateBn(v) {
    var d = parseDate(v);
    if (!d) return v;
    return DAYS[d.getUTCDay()] + ", " + bn(d.getUTCDate()) + " " +
      MONTHS[d.getUTCMonth()] + " " + bn(d.getUTCFullYear());
  }
  function fillDistricts(sel, def) {
    if (!sel) return;
    sel.innerHTML = districts.map(function (d) {
      return '<option value="' + esc(d.name) + '"' +
        (d.name === def ? " selected" : "") + ">" + esc(d.name) +
        " — " + esc(d.division) + " বিভাগ</option>";
    }).join("");
  }
  function districtByName(name) {
    for (var i = 0; i < districts.length; i++)
      if (districts[i].name === name) return districts[i];
    return districts[0] || null;
  }
  fillDistricts($("f6SunDistrict"), "কক্সবাজার");
  fillDistricts($("f6StarDistrict"), "কক্সবাজার");

  /* ---------- সূর্যের হিসাব (আনুমানিক, জেলা সদরের স্থানাঙ্কে) ---------- */
  function sunTimes(dateStr, lat, lng) {
    var d = parseDate(dateStr);
    if (!d || lat == null) return null;
    var rad = Math.PI / 180;
    var start = Date.UTC(d.getUTCFullYear(), 0, 0);
    var doy = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(),
      d.getUTCDate()) - start) / 864e5);
    var lngHour = lng / 15;
    function calc(isRise) {
      var t = doy + ((isRise ? 6 : 18) - lngHour) / 24;
      var M = 0.9856 * t - 3.289;
      var L = M + 1.916 * Math.sin(M * rad) +
        0.020 * Math.sin(2 * M * rad) + 282.634;
      L = ((L % 360) + 360) % 360;
      var RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad;
      RA = ((RA % 360) + 360) % 360;
      RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90;
      RA /= 15;
      var sinDec = 0.39782 * Math.sin(L * rad);
      var cosDec = Math.cos(Math.asin(sinDec));
      var cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(lat * rad)) /
        (cosDec * Math.cos(lat * rad));
      if (cosH > 1 || cosH < -1) return null;
      var H = isRise ? 360 - Math.acos(cosH) / rad : Math.acos(cosH) / rad;
      H /= 15;
      var T = H + RA - 0.06571 * t - 6.622;
      var UT = ((T - lngHour) % 24 + 24) % 24;
      return (UT + 6) % 24; // বাংলাদেশ সময় (UTC+6)
    }
    var rise = calc(true), set = calc(false);
    if (rise == null || set == null) return null;
    return { rise: rise, set: set };
  }
  function fmtHour(h) {
    var hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    if (mm === 60) { hh = (hh + 1) % 24; mm = 0; }
    var part = hh < 4 ? "রাত" : hh < 12 ? "সকাল" : hh < 15 ? "দুপুর" :
      hh < 18 ? "বিকেল" : hh < 20 ? "সন্ধ্যা" : "রাত";
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return part + " " + bn(h12) + ":" + bn2(mm);
  }
  function durBn(hours) {
    var h = Math.floor(hours), m = Math.round((hours - h) * 60);
    if (m === 60) { h++; m = 0; }
    return bn(h) + " ঘণ্টা" + (m ? " " + bn(m) + " মিনিট" : "");
  }

  /* ---------- ১) সূর্যোদয় টাইমার ---------- */
  var sunTimer = null;
  function renderSun() {
    if (!$("f6SunDistrict") || !$("f6SunResult")) return;
    var d = districtByName($("f6SunDistrict").value);
    var dateStr = $("f6SunDate").value || dhakaToday();
    var box = $("f6SunResult");
    if (!d || d.lat == null) { box.innerHTML = ""; return; }
    var st = sunTimes(dateStr, d.lat, d.lng);
    if (!st) {
      box.innerHTML = '<p class="st-status">এই তারিখে হিসাব করা গেল না।</p>';
      return;
    }
    var isToday = dateStr === dhakaToday();
    box.innerHTML =
      '<div class="f6-sun-panel">' +
      '<div class="f6-sun-main"><span>🌅 সূর্যোদয়</span><strong>' +
      fmtHour(st.rise) + '</strong><small>গোল্ডেন আওয়ার: ' +
      fmtHour(st.rise) + " – " + fmtHour(st.rise + 1) + "</small></div>" +
      '<div class="f6-sun-mid"><span class="f6-sun-count" id="f6SunCount"></span>' +
      "<small>" + esc(d.name) + " · " + fmtDateBn(dateStr) +
      "<br>দিনের দৈর্ঘ্য প্রায় " + durBn(st.set - st.rise) + "</small></div>" +
      '<div class="f6-sun-main"><span>🌇 সূর্যাস্ত</span><strong>' +
      fmtHour(st.set) + '</strong><small>গোল্ডেন আওয়ার: ' +
      fmtHour(st.set - 1) + " – " + fmtHour(st.set) + "</small></div></div>" +
      '<p class="st-note">জেলা সদরের স্থানাঙ্কে আনুমানিক হিসাব — জায়গাভেদে ' +
      "কয়েক মিনিট এদিক-ওদিক হতে পারে। সূর্যোদয় দেখতে অন্তত ২০ মিনিট " +
      "আগে পৌঁছান।</p>";
    if (sunTimer) { clearInterval(sunTimer); sunTimer = null; }
    var countEl = $("f6SunCount");
    function tick() {
      if (!countEl || !document.body.contains(countEl)) {
        if (sunTimer) clearInterval(sunTimer);
        return;
      }
      if (!isToday) {
        countEl.textContent = "⏰ " + fmtDateBn(dateStr);
        return;
      }
      var now = new Date(Date.now() + 6 * 3600e3);
      var cur = now.getUTCHours() + now.getUTCMinutes() / 60 +
        now.getUTCSeconds() / 3600;
      var target = null, label = "";
      if (cur < st.rise) { target = st.rise; label = "সূর্যোদয়ের বাকি"; }
      else if (cur < st.set) { target = st.set; label = "সূর্যাস্তের বাকি"; }
      if (target == null) {
        countEl.textContent = "🌙 আজকের সূর্যাস্ত হয়ে গেছে";
        return;
      }
      var diff = Math.round((target - cur) * 3600);
      var hh = Math.floor(diff / 3600), mm = Math.floor(diff % 3600 / 60),
        ss = diff % 60;
      countEl.textContent = "⏳ " + label + " " + bn(hh) + ":" + bn2(mm) +
        ":" + bn2(ss);
    }
    tick();
    if (isToday) sunTimer = setInterval(tick, 1000);
    try {
      localStorage.setItem("vrg-f6-sun", JSON.stringify(
        { district: d.name, date: dateStr }));
    } catch (e) {}
  }
  safeInit("sunrise-timer", function () {
  $("f6SunDate").value = dhakaToday();
  try {
    var savedSun = JSON.parse(localStorage.getItem("vrg-f6-sun") || "null");
    if (savedSun && savedSun.district &&
        districtByName(savedSun.district).name === savedSun.district)
      $("f6SunDistrict").value = savedSun.district;
  } catch (e) {}
  $("f6SunDistrict").addEventListener("change", renderSun);
  $("f6SunDate").addEventListener("change", renderSun);
  document.querySelectorAll("[data-f6-sun-spot]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $("f6SunDistrict").value = btn.getAttribute("data-f6-sun-spot");
      renderSun();
      $("sunrise-timer").scrollIntoView({ behavior: "smooth" });
    });
  });
  $("f6SunRemind").addEventListener("click", function () {
    var status = $("f6SunStatus");
    var d = districtByName($("f6SunDistrict").value);
    var dateStr = $("f6SunDate").value || dhakaToday();
    var st = d && sunTimes(dateStr, d.lat, d.lng);
    if (!st) { status.textContent = "আগে জেলা ও তারিখ বেছে নিন।"; return; }
    try {
      localStorage.setItem("vrg-f6-sun-remind", JSON.stringify(
        { district: d.name, date: dateStr, rise: st.rise }));
    } catch (e) {}
    var msg = "রিমাইন্ডার সেভ হলো: " + fmtDateBn(dateStr) + " " + d.name +
      "এ সূর্যোদয় প্রায় " + fmtHour(st.rise) + "।";
    if (!("Notification" in window)) {
      status.textContent = msg + " এই ব্রাউজারে নোটিফিকেশন নেই — " +
        "সাইট খুললেই এখানে মনে করিয়ে দেব।";
      return;
    }
    Notification.requestPermission().then(function (perm) {
      status.textContent = msg + (perm === "granted"
        ? " সাইট খোলা থাকলে সূর্যোদয়ের ৩০ মিনিট আগে নোটিফিকেশন পাবেন।"
        : " নোটিফিকেশন বন্ধ আছে — সাইট খুললেই এখানে মনে করিয়ে দেব।");
    }).catch(function () { status.textContent = msg; });
  });
  // রিমাইন্ডার: পেজ খোলা থাকলেও মিনিটে মিনিটে দেখা হয়, যাতে
  // ৩০-মিনিটের জানালায় ঢুকলেই খবর মেলে; একই রিমাইন্ডারে একবারই
  // নোটিফিকেশন, তারিখ পেরোলে/পেজ ছাড়লে interval বন্ধ।
  var sunRemindTimer = null, sunRemindNotified = "";
  function checkSunReminder() {
    try {
      var r = JSON.parse(localStorage.getItem("vrg-f6-sun-remind") || "null");
      if (!r || !r.date || r.date < dhakaToday()) {
        if (sunRemindTimer) { clearInterval(sunRemindTimer); sunRemindTimer = null; }
        return;
      }
      if (r.date !== dhakaToday()) return;
      var now = new Date(Date.now() + 6 * 3600e3);
      var cur = now.getUTCHours() + now.getUTCMinutes() / 60;
      if (cur >= r.rise - 0.5 && cur < r.rise) {
        var el = $("f6SunStatus");
        if (el) el.textContent = "🌅 মনে করিয়ে দিচ্ছি: " + r.district +
          "এ আজ সূর্যোদয় প্রায় " + fmtHour(r.rise) + " — এখনই বের হোন!";
        var key = r.date + "|" + r.district + "|" + r.rise;
        if (sunRemindNotified !== key && "Notification" in window &&
            Notification.permission === "granted") {
          sunRemindNotified = key;
          new Notification("🌅 সূর্যোদয় আসছে", {
            body: r.district + "এ সূর্যোদয় প্রায় " + fmtHour(r.rise) });
        }
      }
    } catch (e) {}
  }
  checkSunReminder();
  sunRemindTimer = setInterval(checkSunReminder, 60000);
  window.addEventListener("pagehide", function () {
    if (sunRemindTimer) { clearInterval(sunRemindTimer); sunRemindTimer = null; }
    if (sunTimer) { clearInterval(sunTimer); sunTimer = null; }
  });
  renderSun();
  });

  /* ---------- ২) তারা দেখার ম্যাপ ---------- */
  var CONSTELLATIONS = [
    "কালপুরুষ (Orion), বৃষ, মিথুন — শীতের আকাশের সেরা",
    "কালপুরুষ, কুকুর (Canis Major), সিংহ উঠছে",
    "সিংহ, কন্যা, সপ্তর্ষিমণ্ডল মাথার ওপরে",
    "কন্যা, তুলা, বিছা (Scorpius) উঠছে",
    "বিছা, ধনু, ছায়াপথের কেন্দ্র দেখা যায়",
    "ধনু, ঈগল (Aquila), রাজহাঁস (Cygnus) — গ্রীষ্মের ত্রিভুজ",
    "গ্রীষ্মের ত্রিভুজ, বিছা ডুবছে, ছায়াপথ স্পষ্ট",
    "রাজহাঁস, পেগাসাস উঠছে, ছায়াপথ এখনো ভালো",
    "পেগাসাস, অ্যান্ড্রোমিডা, মীন",
    "অ্যান্ড্রোমিডা, ত্রিভুজ, কালপুরুষ ফিরছে",
    "বৃষ, কালপুরুষ, রোহিণী (Pleiades) তারা-গুচ্ছ",
    "কালপুরুষ, বৃষ, মিথুন — তারা দেখার সেরা মাস"
  ];
  function moonInfo(dateStr) {
    var d = parseDate(dateStr) || new Date();
    var synodic = 29.53058867;
    var known = Date.UTC(2000, 0, 6, 18, 14);
    var age = ((d.getTime() - known) / 864e5) % synodic;
    if (age < 0) age += synodic;
    var illum = (1 - Math.cos(2 * Math.PI * age / synodic)) / 2;
    var name = age < 1.8 ? "অমাবস্যা" : age < 6.4 ? "শুক্লপক্ষের চাঁদ" :
      age < 8.4 ? "প্রথম চতুর্থাংশ" : age < 13.8 ? "পূর্ণিমার দিকে বাড়ছে" :
      age < 15.8 ? "পূর্ণিমা" : age < 21.1 ? "কৃষ্ণপক্ষে কমছে" :
      age < 23.1 ? "শেষ চতুর্থাংশ" : "অমাবস্যার দিকে কমছে";
    return { age: age, illum: illum, name: name };
  }
  function drawStarCanvas(moon) {
    var cv = $("f6StarCanvas");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var W = cv.width, H = cv.height;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#040b1e"); g.addColorStop(1, "#0d2a52");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var seed = 42;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var dim = 1 - moon.illum * 0.75;
    for (var i = 0; i < 260; i++) {
      var x = rnd() * W, y = rnd() * H * 0.92, r = rnd() * 1.6 + 0.4;
      ctx.globalAlpha = (0.35 + rnd() * 0.65) * dim;
      ctx.fillStyle = rnd() > 0.85 ? "#ffd180" : "#ffffff";
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // চাঁদ: আলোকিত অংশ অনুযায়ী
    var mx = W - 92, my = 78, mr = 42;
    ctx.fillStyle = "#f5f0dc";
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(4,11,30,.92)";
    var k = Math.cos(2 * Math.PI * moon.age / 29.53058867);
    ctx.beginPath();
    ctx.ellipse(mx + (moon.age < 14.77 ? -1 : 1) * mr * Math.abs(k) * 0.9,
      my, mr * Math.abs(k), mr, 0, 0, 7);
    if (moon.illum < 0.98) ctx.fill();
    ctx.fillStyle = "#dcecfb";
    ctx.font = "700 19px 'Hind Siliguri',sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(moon.name, mx, my + mr + 28);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(220,236,251,.85)";
    ctx.font = "600 17px 'Hind Siliguri',sans-serif";
    ctx.fillText("আকাশের নমুনা ছবি — আসল আকাশ জায়গা ও মেঘ অনুযায়ী বদলায়", 18, H - 16);
  }
  var starSeq = 0;
  function renderStar() {
    if (!$("f6StarDistrict") || !$("f6StarResult")) return;
    var d = districtByName($("f6StarDistrict").value);
    var dateStr = $("f6StarDate").value || dhakaToday();
    var moon = moonInfo(dateStr);
    var month = (parseDate(dateStr) || new Date()).getUTCMonth();
    drawStarCanvas(moon);
    var score = Math.round((1 - moon.illum) * 70) + 30;
    var verdict = score >= 80 ? "দারুণ রাত — ছায়াপথও দেখা যেতে পারে" :
      score >= 60 ? "ভালো রাত — অনেক তারা দেখা যাবে" :
      score >= 45 ? "মোটামুটি — উজ্জ্বল তারাগুলো দেখা যাবে" :
      "চাঁদের আলো বেশি — তারা কম দেখা যাবে";
    $("f6StarResult").innerHTML =
      '<div class="f6-star-stats">' +
      "<div><span>🌙 চাঁদ</span><strong>" + esc(moon.name) + "</strong><small>আলো প্রায় " +
      bn(Math.round(moon.illum * 100)) + "%</small></div>" +
      "<div><span>⭐ তারা দেখার স্কোর</span><strong>" + bn(score) +
      "/১০০</strong><small>" + esc(verdict) + "</small></div>" +
      "<div><span>🔭 এই মাসে আকাশে</span><strong>" +
      esc(CONSTELLATIONS[month].split("—")[0].trim()) + "</strong><small>" +
      esc(CONSTELLATIONS[month]) + "</small></div></div>" +
      '<p class="st-status" id="f6StarCloud">☁️ মেঘের খবর দেখা হচ্ছে…</p>' +
      '<p class="st-note">স্কোর চাঁদের আলো থেকে আনুমানিক। শহরের আলো থেকে ' +
      "দূরে, অন্ধকার জায়গায় চোখ অভ্যস্ত হতে ২০ মিনিট সময় দিন। " +
      "সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ — এখন সেখানে যাওয়ার পরিকল্পনা করবেন না।</p>";
    var seq = ++starSeq;
    var cloudEl = $("f6StarCloud");
    if (!d || d.lat == null || !window.fetch) {
      if (cloudEl) cloudEl.textContent = "";
      return;
    }
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + d.lat +
      "&longitude=" + d.lng + "&hourly=cloud_cover&timezone=Asia%2FDhaka" +
      "&start_date=" + dateStr + "&end_date=" + dateStr;
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      if (seq !== starSeq || !cloudEl) return;
      var times = (j.hourly && j.hourly.time) || [];
      var cover = (j.hourly && j.hourly.cloud_cover) || [];
      var vals = [];
      times.forEach(function (t, i) {
        var hh = +String(t).slice(11, 13);
        if (hh >= 20 && hh <= 23 && cover[i] != null) vals.push(cover[i]);
      });
      if (!vals.length) {
        cloudEl.textContent = "☁️ ওই রাতের মেঘের পূর্বাভাস এখন পাওয়া যাচ্ছে না " +
          "(সাধারণত ৭ দিনের মধ্যে পাওয়া যায়)।";
        return;
      }
      var avg = Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length);
      cloudEl.textContent = "☁️ " + d.name + "এ রাত ৮টা–১২টায় মেঘ প্রায় " +
        bn(avg) + "% (Open-Meteo) — " +
        (avg <= 25 ? "আকাশ পরিষ্কার থাকার সম্ভাবনা বেশি।" :
         avg <= 55 ? "আংশিক মেঘ থাকতে পারে।" :
         "মেঘ বেশি, তারা দেখা কঠিন হতে পারে।");
    }).catch(function () {
      if (seq === starSeq && cloudEl)
        cloudEl.textContent = "☁️ মেঘের খবর এখন আনা গেল না — ইন্টারনেট যাচাই করুন।";
    });
  }
  safeInit("star-map", function () {
    $("f6StarDate").value = dhakaToday();
    $("f6StarDistrict").addEventListener("change", renderStar);
    $("f6StarDate").addEventListener("change", renderStar);
    renderStar();
  });

  /* ---------- ৩) নদী ভ্রমণ প্ল্যান ---------- */
  function fareNumbers(text) {
    var en = String(text || "").replace(/[০-৯]/g, function (c) {
      return "০১২৩৪৫৬৭৮৯".indexOf(c);
    });
    return (en.match(/\d[\d,]*/g) || []).map(function (n) {
      return +n.replace(/,/g, "");
    }).filter(function (n) { return n >= 50; });
  }
  function money(n) { return "৳" + bn(Math.round(n).toLocaleString("en-IN")); }
  var routeSel = $("f6RiverRoute");
  if (routeSel) routeSel.innerHTML = riverRoutes.map(function (r, i) {
    return '<option value="' + i + '">' + esc(r.title) + "</option>";
  }).join("");
  function renderRiver() {
    if (!routeSel || !$("f6RiverResult")) return null;
    var r = riverRoutes[+routeSel.value || 0];
    var box = $("f6RiverResult");
    if (!r) {
      box.innerHTML = '<p class="st-status">রুটের তথ্য পাওয়া গেল না — ' +
        '<a href="' + root() + 'launch">লঞ্চের তথ্য</a> পেজে দেখুন।</p>';
      return;
    }
    var persons = Math.max(1, Math.min(50, +$("f6RiverPersons").value || 1));
    var cls = $("f6RiverClass").value;
    var fareText = cls === "deck" ? r.deck : r.cabin;
    var nums = fareNumbers(fareText);
    var est = "";
    if (cls === "deck" && nums.length) {
      var lo = Math.min.apply(null, nums), hi = Math.max.apply(null, nums);
      est = "ডেক ভাড়া আনুমানিক " + money(lo * persons) +
        (hi > lo ? " – " + money(hi * persons) : "") +
        " (" + bn(persons) + " জন, একদিকে)";
    } else if (nums.length) {
      est = "কেবিন ভাড়া (লঞ্চভেদে): " + esc(r.cabin) +
        " — " + bn(persons) + " জনের জন্য কাউন্টারে মিলিয়ে নিন";
    } else {
      est = "ভাড়া কাউন্টারে যাচাই করুন: " + esc(fareText || "");
    }
    box.innerHTML =
      '<div class="f6-route">' +
      '<div class="f6-route-head"><strong>⛴️ ' + esc(r.title) + "</strong>" +
      "<span>" + (r.type === "day" ? "☀️ দিনের যাত্রা" : "🌙 রাতের যাত্রা") +
      "</span></div>" +
      '<ol class="f6-steps">' +
      "<li><b>ঘাটে পৌঁছান</b><small>" + esc(r.from || "সদরঘাট লঞ্চ টার্মিনাল, ঢাকা") +
      " — ছাড়ার অন্তত ৪৫–৬০ মিনিট আগে</small></li>" +
      "<li><b>লঞ্চ ছাড়ে</b><small>" + esc(r.depart || "ঘাটে যাচাই করুন") + "</small></li>" +
      "<li><b>নদীপথে যাত্রা</b><small>সময় লাগে " + esc(r.duration || "—") + "</small></li>" +
      "<li><b>নামবেন</b><small>" + esc(r.ghat || "গন্তব্যের ঘাট") + "</small></li></ol>" +
      '<div class="f6-est">💰 ' + est + "</div>" +
      (r.note ? '<p class="st-note">' + esc(r.note) + "</p>" : "") +
      '<p class="st-note">ভাড়া ও সূচি বদলাতে পারে — রওনার আগে ঘাটে/কাউন্টারে ' +
      "যাচাই করুন। অতিরিক্ত যাত্রীবোঝাই লঞ্চে উঠবেন না, লাইফ জ্যাকেট কোথায় " +
      "আছে জেনে নিন। সব রুট: <a href=\"" + root() +
      'launch">লঞ্চের তথ্য</a></p></div>';
    return { route: r, persons: persons, cls: cls, est: est };
  }
  safeInit("river-plan", function () {
  ["f6RiverRoute", "f6RiverPersons", "f6RiverClass"].forEach(function (id) {
    $(id).addEventListener("change", renderRiver);
    $(id).addEventListener("input", renderRiver);
  });
  $("f6RiverCopy").addEventListener("click", function () {
    var p = renderRiver();
    if (!p) return;
    var text = "⛴️ নদী ভ্রমণ প্ল্যান: " + p.route.title + "\n" +
      "ছাড়ে: " + (p.route.depart || "") + " · সময়: " +
      (p.route.duration || "") + "\nনামার ঘাট: " + (p.route.ghat || "") +
      "\n" + p.est + "\nভাড়া/সূচি যাচাই: vromonargolpo.com/launch";
    var done = function () {
      $("f6RiverStatus").textContent = "📋 প্ল্যান কপি হয়েছে — বন্ধুদের পাঠিয়ে দিন।";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(function () {
        $("f6RiverStatus").textContent = text;
      });
    else $("f6RiverStatus").textContent = text;
    try { localStorage.setItem("vrg-f6-river", text); } catch (e) {}
  });
  renderRiver();
  });

  /* ---------- ৪) উৎসব ক্যালেন্ডার ---------- */
  var HOLIDAYS = (window.HOLIDAYS_ALL || []).slice()
    .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var FEST_WORDS = ["ঈদ", "বৈশাখ", "পূজা", "বড়দিন", "বুদ্ধপূর্ণিমা",
    "শবে", "আশুরা", "মহররম", "জন্মাষ্টমী", "সংক্রান্তি", "বিজু", "সাংগ্রাই"];
  function isFest(h) {
    return FEST_WORDS.some(function (w) { return h.name.indexOf(w) >= 0; });
  }
  function addDays(dateStr, n) {
    var d = parseDate(dateStr);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function isWeekend(dateStr) {
    var day = parseDate(dateStr).getUTCDay();
    return day === 5 || day === 6; // শুক্র-শনি
  }
  function longStretches() {
    var holidaySet = {};
    HOLIDAYS.forEach(function (h) { holidaySet[h.date] = h; });
    var today = dhakaToday();
    var stretches = [], cur = null;
    for (var i = -3; i < 400; i++) {
      var ds = addDays(today, i);
      var off = isWeekend(ds) || holidaySet[ds];
      if (off) {
        if (!cur) cur = { start: ds, end: ds, names: [] };
        cur.end = ds;
        if (holidaySet[ds] && cur.names.indexOf(holidaySet[ds].name) < 0)
          cur.names.push(holidaySet[ds].name);
      } else if (cur) {
        cur.days = Math.round((parseDate(cur.end) - parseDate(cur.start)) / 864e5) + 1;
        if (cur.days >= 3 && cur.end >= today && cur.names.length)
          stretches.push(cur);
        cur = null;
      }
    }
    return stretches.slice(0, 6);
  }
  var festFilter = "all";
  function renderFest() {
    if (!$("f6FestResult")) return;
    var today = dhakaToday();
    var upcoming = HOLIDAYS.filter(function (h) { return h.date >= today; });
    var box = $("f6FestResult");
    if (!upcoming.length) {
      box.innerHTML = '<p class="st-status">পরের ছুটির তথ্য হালনাগাদ হচ্ছে — ' +
        'সরকারি ঘোষণা এলে এখানে দেখা যাবে। ততক্ষণ <a href="' + root() +
        'public-holidays">সরকারি ছুটি</a> পেজে দেখুন, যাওয়ার আগে যাচাই করুন।</p>';
      return;
    }
    var next = upcoming[0];
    var daysLeft = Math.round((parseDate(next.date) - parseDate(today)) / 864e5);
    var html = '<div class="f6-fest-next"><span>🎉 পরের ছুটি</span><strong>' +
      esc(next.name) + "</strong><small>" + fmtDateBn(next.date) + " · " +
      (daysLeft === 0 ? "আজই!" : "আর " + bn(daysLeft) + " দিন") +
      (next.moon ? " · 🌙 চাঁদ দেখার ওপর নির্ভরশীল, সরকারি ঘোষণা যাচাই করুন" : "") +
      "</small></div>";
    if (festFilter === "long") {
      var stretches = longStretches();
      html += '<h3 class="f5-subhead">🏖️ সামনের লম্বা ছুটি (শুক্র-শনিসহ)</h3>';
      html += stretches.length ? stretches.map(function (s) {
        return '<div class="f6-holiday"><div><strong>' + bn(s.days) +
          " দিনের ছুটি</strong><small>" + fmtDateBn(s.start) + " – " +
          fmtDateBn(s.end) + "</small></div><span>" +
          esc(s.names.join(" · ")) + "</span></div>";
      }).join("") : '<p class="st-status">সামনে লম্বা ছুটি পাওয়া গেল না।</p>';
    } else {
      var list = upcoming.filter(function (h) {
        return festFilter !== "fest" || isFest(h);
      }).slice(0, 10);
      html += list.map(function (h) {
        var dl = Math.round((parseDate(h.date) - parseDate(today)) / 864e5);
        return '<div class="f6-holiday"><div><strong>' + esc(h.name) +
          "</strong><small>" + fmtDateBn(h.date) +
          (h.note ? " · " + esc(h.note) : "") + "</small></div><span>" +
          (dl === 0 ? "আজ" : bn(dl) + " দিন বাকি") +
          (h.moon ? " 🌙" : "") + "</span></div>";
      }).join("");
    }
    var lastHoliday = HOLIDAYS.length ? HOLIDAYS[HOLIDAYS.length - 1].date : "";
    if (lastHoliday && lastHoliday < addDays(today, 180))
      html += '<p class="st-note">এর পরের ছুটির তথ্য হালনাগাদ হচ্ছে — ' +
        'সরকারি ঘোষণা যাচাই করে প্ল্যান করুন।</p>';
    html += '<p class="st-note">🌙 চিহ্নিত ছুটি চাঁদ দেখার ওপর নির্ভরশীল — ' +
      "তারিখ বদলাতে পারে, সরকারি ঘোষণা যাচাই করুন। ছুটির প্ল্যান বানাতে " +
      '<a href="' + root() + 'where-today">আজ কোথায় যাব?</a> আর সব ছুটি ' +
      '<a href="' + root() + 'public-holidays">সরকারি ছুটির ক্যালেন্ডারে</a>।</p>';
    box.innerHTML = html;
  }
  safeInit("festival-calendar", function () {
  document.querySelectorAll("[data-f6-fest]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      festFilter = btn.getAttribute("data-f6-fest");
      document.querySelectorAll("[data-f6-fest]").forEach(function (b) {
        b.classList.toggle("f6-chip-on", b === btn);
      });
      renderFest();
    });
  });
  renderFest();
  });

  /* ---------- ৫) ছবি প্রতিযোগিতা ---------- */
  var THEMES = ["সূর্যাস্তের রঙ", "নদী ও নৌকা", "পাহাড়-মেঘ", "সবুজ গ্রাম",
    "ঐতিহাসিক স্থাপনা", "সমুদ্র সৈকত", "চা বাগান ও হাওর", "শহরের গল্প"];
  function weekInfo() {
    var now = new Date(Date.now() + 6 * 3600e3);
    var day = (now.getUTCDay() + 6) % 7; // সোমবার=0
    var monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(),
      now.getUTCDate() - day));
    var weekNo = Math.floor(monday.getTime() / (7 * 864e5));
    var sunday = new Date(monday.getTime() + 6 * 864e5);
    return { theme: THEMES[((weekNo % THEMES.length) + THEMES.length) % THEMES.length],
      key: monday.toISOString().slice(0, 10),
      until: sunday.toISOString().slice(0, 10) };
  }
  var wk = weekInfo();
  safeInit("photo-contest", function () {
    $("f6ContestTheme").innerHTML = "এই সপ্তাহের থিম: <strong>" +
      esc(wk.theme) + "</strong> · শেষ " + fmtDateBn(wk.until);
  });
  var contestImg = null;
  function loadEntries() {
    try {
      return JSON.parse(localStorage.getItem("vrg-f6-contest") || "[]")
        .filter(function (e) { return e.week === wk.key; });
    } catch (e) { return []; }
  }
  function saveEntries(list) {
    try {
      var old = JSON.parse(localStorage.getItem("vrg-f6-contest") || "[]")
        .filter(function (e) { return e.week !== wk.key; });
      localStorage.setItem("vrg-f6-contest",
        JSON.stringify(old.concat(list).slice(-24)));
      return true;
    } catch (e) { return false; }
  }
  function renderEntries() {
    if (!$("f6ContestGallery")) return;
    var list = loadEntries().slice().sort(function (a, b) {
      return (b.votes || 0) - (a.votes || 0);
    });
    var box = $("f6ContestGallery");
    if (!list.length) {
      box.innerHTML = '<p class="st-note">এই সপ্তাহে এখনো কোনো ছবি জমা ' +
        "পড়েনি — প্রথম ছবিটা আপনারই হোক!</p>";
      return;
    }
    box.innerHTML = list.map(function (e, i) {
      return '<figure class="f6-entry">' +
        (i === 0 && e.votes ? '<span class="f6-entry-badge">🏆 এগিয়ে</span>' : "") +
        '<img src="' + e.img + '" alt="' + esc(e.place || "প্রতিযোগিতার ছবি") + '">' +
        "<figcaption><strong>" + esc(e.place || "নামহীন জায়গা") +
        "</strong><small>ছবি: " + esc(e.name || "অজানা") + "</small>" +
        '<button type="button" class="f6-vote" data-f6-vote="' + e.id + '">' +
        (e.voted ? "❤️ ভোট দিয়েছেন" : "🤍 ভোট দিন") + " · " +
        bn(e.votes || 0) + "</button></figcaption></figure>";
    }).join("");
    box.querySelectorAll("[data-f6-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var entries = loadEntries();
        entries.forEach(function (e) {
          if (String(e.id) === btn.getAttribute("data-f6-vote") && !e.voted) {
            e.voted = true; e.votes = (e.votes || 0) + 1;
          }
        });
        saveEntries(entries);
        renderEntries();
      });
    });
  }
  safeInit("photo-contest", function () {
  $("f6ContestUpload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 900 / Math.max(img.width, img.height));
      var cv = document.createElement("canvas");
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      contestImg = cv.toDataURL("image/jpeg", 0.82);
      var prev = $("f6ContestPreview");
      prev.src = contestImg; prev.hidden = false;
      URL.revokeObjectURL(img.src);
    };
    img.onerror = function () {
      $("f6ContestStatus").textContent = "⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।";
    };
    img.src = URL.createObjectURL(file);
  });
  $("f6ContestSubmit").addEventListener("click", function () {
    var status = $("f6ContestStatus");
    if (!contestImg) { status.textContent = "আগে ছবি বেছে নিন।"; return; }
    var entries = loadEntries();
    entries.push({
      id: Date.now(), week: wk.key, img: contestImg,
      name: $("f6ContestName").value.trim(),
      place: $("f6ContestPlace").value.trim(), votes: 0, voted: false
    });
    if (!saveEntries(entries)) {
      status.textContent = "ব্রাউজারে জায়গা নেই — পুরোনো ছবি মুছে আবার চেষ্টা করুন।";
      return;
    }
    status.textContent = "🎉 ছবি জমা হলো! নিচে গ্যালারিতে দেখুন, শেয়ার কার্ড " +
      "বানিয়ে ফেসবুক গ্রুপে পোস্ট করলে বন্ধুরাও ভোট দিতে পারবে।";
    renderEntries();
  });
  function contestCard() {
    return new Promise(function (resolve, reject) {
      if (!contestImg) { reject(new Error("no-img")); return; }
      var W = 1080, H = 1350;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var ctx = cv.getContext("2d");
      var img = new Image();
      img.onload = function () {
        var s = Math.max(W / img.width, H / img.height);
        ctx.drawImage(img, (W - img.width * s) / 2,
          (H - img.height * s) / 2, img.width * s, img.height * s);
        var g = ctx.createLinearGradient(0, H - 520, 0, H);
        g.addColorStop(0, "rgba(4,20,42,0)");
        g.addColorStop(1, "rgba(4,20,42,.94)");
        ctx.fillStyle = g; ctx.fillRect(0, H - 520, W, 520);
        ctx.textAlign = "center"; ctx.fillStyle = "#ffd180";
        ctx.font = "800 44px 'Hind Siliguri',sans-serif";
        ctx.fillText("📸 ছবি প্রতিযোগিতা · " + wk.theme, W / 2, H - 330);
        ctx.fillStyle = "#fff";
        ctx.font = "800 76px 'Noto Serif Bengali',serif";
        ctx.fillText($("f6ContestPlace").value.trim() || "আমার ভ্রমণ", W / 2, H - 240);
        ctx.font = "600 40px 'Hind Siliguri',sans-serif";
        ctx.fillStyle = "#dcecfb";
        ctx.fillText("ছবি: " + ($("f6ContestName").value.trim() || "ভ্রমণপ্রেমী"),
          W / 2, H - 180);
        ctx.font = "600 34px 'Hind Siliguri',sans-serif";
        ctx.fillText("নিজের ছবি জমা দিতে আসুন", W / 2, H - 112);
        ctx.font = "800 46px 'Hind Siliguri',sans-serif";
        ctx.fillStyle = "#fff";
        var label = "vromonargolpo";
        var w1 = ctx.measureText(label).width;
        ctx.font = "800 46px 'Hind Siliguri',sans-serif";
        var w2 = ctx.measureText(".com").width;
        var x0 = W / 2 - (w1 + w2) / 2;
        ctx.textAlign = "left";
        ctx.fillText(label, x0, H - 48);
        ctx.fillStyle = "#ff9800";
        ctx.fillText(".com", x0 + w1, H - 48);
        // বাঁকা কমলা দাগ
        ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, H - 30);
        ctx.quadraticCurveTo(W / 2, H - 8, x0 + w1 + w2, H - 30);
        ctx.stroke();
        var logo = new Image();
        logo.onload = function () {
          var lw = 300, lh = lw * logo.height / logo.width;
          ctx.drawImage(logo, W - lw - 36, 30, lw, lh);
          cv.toBlob(resolve, "image/png");
        };
        logo.onerror = function () { cv.toBlob(resolve, "image/png"); };
        logo.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
      };
      img.onerror = reject;
      img.src = contestImg;
    });
  }
  $("f6ContestShare").addEventListener("click", function () {
    var status = $("f6ContestStatus");
    contestCard().then(function (blob) {
      if (!blob) throw new Error("blob");
      var file = new File([blob], "photo-contest.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file],
          title: "ছবি প্রতিযোগিতা — ভ্রমণ আর গল্প" });
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "photo-contest.png";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      status.textContent = "⬇️ শেয়ার কার্ড ডাউনলোড হলো — ফেসবুকে পোস্ট করুন। " +
        "iPhone-এ ছবি সেভ না হলে শেয়ার বোতাম থেকে Save Image করুন।";
    }).catch(function (e) {
      if (e && e.name === "AbortError") return;
      status.textContent = contestImg
        ? "কার্ড বানানো গেল না — আবার চেষ্টা করুন।"
        : "আগে ছবি বেছে নিন, তারপর শেয়ার কার্ড বানান।";
    });
  });
  $("f6ContestCaption").addEventListener("click", function () {
    var text = "📸 ছবি প্রতিযোগিতা — থিম: " + wk.theme + "\n" +
      ($("f6ContestPlace").value.trim() || "আমার ভ্রমণ") +
      " 🏔️ #ভ্রমণ #বাংলাদেশ #TravelBangladesh\n" +
      "নিজের ছবি জমা দিন: https://vromonargolpo.com/smart-tools/photo-contest";
    var done = function () {
      $("f6ContestStatus").textContent = "📋 ক্যাপশন কপি হয়েছে।";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(function () {
        $("f6ContestStatus").textContent = text;
      });
    else $("f6ContestStatus").textContent = text;
  });
  renderEntries();
  });
})();
