/* Future19 — আমার ভ্রমণ সিনেমা কার্ড, জেলা ব্যাজ সংগ্রহ,
   ভ্রমণ বছর ক্যালেন্ডার।
   সিনেমা কার্ড: নিজের ছবি (ফোনেই থাকে) বা বেছে নেওয়া জায়গার আসল
   ছবি ফিল্মের ফ্রেমে; খরচ নিজে লেখা, আনুমানিক।
   ব্যাজ ও ক্যালেন্ডার আসে আসল তথ্য থেকে — প্রোফাইলের ঘোরা জেলা,
   ভ্রমণ গ্রেডের টিক (তারিখসহ) আর জেলা পাসপোর্টের স্ট্যাম্প।
   লেখা/পরিকল্পনা লগইন থাকলে অ্যাকাউন্টে (future19Json), না থাকলে
   ব্রাউজারে সেভ। শেয়ার কার্ডে মেইন লোগো হুবহু +
   vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("travel-cinema-card") && !$("district-badge-collection") &&
      !$("travel-year-calendar")) return;
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  // অ্যাকাউন্টে সেভের JSON: সীমা পেরোলে কেটে নষ্ট JSON পাঠানো
  // যাবে না — null ফিরলে অ্যাকাউন্ট সেভ বাদ, ব্রাউজারের কপি থাকে।
  function accountJson(obj, cap) {
    var s = JSON.stringify(obj);
    return s.length <= cap ? s : null;
  }
  var PLACES = ((window.SMART_TOOLS || {}).places || []).filter(function (p) {
    return p.district !== "বান্দরবান" && p.name.indexOf("সাজেক") === -1;
  });
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var PLACE_BY_SLUG = {}, DIST_BY_SLUG = {}, DIST_BY_NAME = {};
  PLACES.forEach(function (p) { PLACE_BY_SLUG[p.slug] = p; });
  DISTRICTS.forEach(function (d) { DIST_BY_SLUG[d.slug] = d; DIST_BY_NAME[d.name] = d; });
  var GRADE_PLACES = (window.TRAVEL_GRADE || {}).places || [];
  var GRADE_BY_SLUG = {};
  GRADE_PLACES.forEach(function (p) { GRADE_BY_SLUG[p.slug] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var MONTHS_SHORT = ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];
  var COLORS = ["#c89212", "#f57c00", "#0d47a1", "#00897b", "#7b1fa2",
    "#1976d2", "#c62828", "#ef6c00", "#2e7d32", "#00838f", "#ad1457", "#4527a0"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bn1(n) { return bn(Number(n || 0).toFixed(1)); }
  function money(n) {
    n = Math.round(Number(n) || 0);
    return "৳" + bn(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function gradeOf(p) {
    return p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "A-" :
      p >= 50 ? "B" : p >= 40 ? "C" : "D";
  }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    return m ? MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function monthShort(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    return m ? MONTHS_SHORT[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 ক্যাপশন কপি হয়েছে।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 18) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 3;
    }
    return size;
  }
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawHeader(ctx, W, title) {
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 64, 84);
    if (logoReady) {
      var lw = 210, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, W - 64 - lw, 28, lw, lh);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, title, W - 160, 62, "900", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 208);
    ctx.fillStyle = "#f57c00";
    roundRect(ctx, W / 2 - 90, 230, 180, 10, 5); ctx.fill();
  }
  function drawBottomBar(ctx, W, line) {
    roundRect(ctx, 64, 1130, W - 128, 156, 30);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText(line, W / 2, 1192);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var base = "vromonargolpo", tld = ".com";
    var bw = ctx.measureText(base).width, tw = ctx.measureText(tld).width;
    var sx = W / 2 - (bw + tw) / 2;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(base, sx, 1248);
    ctx.fillStyle = "#ffb300";
    ctx.fillText(tld, sx + bw, 1248);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, 1266);
    ctx.quadraticCurveTo(W / 2, 1282, sx + bw + tw, 1262);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(sx + bw + tw + 16, 1260, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#f57c00"; ctx.fill();
  }
  function bgGradient(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#e3f0fd"); g.addColorStop(1, "#fff8ee");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- অবস্থা ---------- */
  var thisYear = Number(dhakaToday().slice(0, 4));
  var settings = {
    cinema: { slug: "coxs-bazar-sea-beach", title: "", name: "", tags: "",
              budget: "", days: "", from: "", month: dhakaToday().slice(0, 7) },
    badgeName: "", calName: "", calYear: thisYear, plans: {}
  };
  var accountName = "";
  var grade = { visited: [], visitedAt: {}, customName: "" };
  var passportStamps = {};
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    var c = (raw.cinema && typeof raw.cinema === "object") ? raw.cinema : {};
    settings.cinema = {
      slug: PLACE_BY_SLUG[c.slug] ? c.slug : settings.cinema.slug,
      title: String(c.title || "").slice(0, 120),
      name: String(c.name || "").slice(0, 100),
      tags: String(c.tags || "").slice(0, 120),
      budget: String(c.budget || "").replace(/[^0-9]/g, "").slice(0, 9),
      days: String(c.days || "").replace(/[^0-9]/g, "").slice(0, 3),
      from: String(c.from || "").slice(0, 80),
      month: /^\d{4}-\d{2}$/.test(c.month || "") ? c.month : dhakaToday().slice(0, 7)
    };
    settings.badgeName = String(raw.badgeName || "").slice(0, 100);
    settings.calName = String(raw.calName || "").slice(0, 100);
    var y = Number(raw.calYear);
    settings.calYear = (y >= 2000 && y <= thisYear + 2) ? y : thisYear;
    settings.plans = {};
    if (raw.plans && typeof raw.plans === "object") {
      Object.keys(raw.plans).slice(0, 60).forEach(function (ym) {
        if (/^\d{4}-\d{2}$/.test(ym) && String(raw.plans[ym] || "").trim())
          settings.plans[ym] = String(raw.plans[ym]).slice(0, 100);
      });
    }
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future19") || "null")); } catch (e) {}
  try {
    var f18 = JSON.parse(localStorage.getItem("vrg-future18") || "null");
    if (f18 && f18.stamps && typeof f18.stamps === "object") passportStamps = f18.stamps;
  } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future19", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture19) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 20000);
      if (!json) {
        var shown = false;
        ["f19CinemaSaveNote", "f19BadgeSaveNote", "f19CalSaveNote"]
          .forEach(function (id) {
            var el = $(id);
            if (el) { shown = true; el.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।"; }
          });
        if (!shown) {
          var st = document.querySelector("[data-tool-page] .st-status");
          if (st) st.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        }
        return;
      }
      window.VRGAuth.saveFuture19(json)
        .then(function (ok) {
          ["f19CinemaSaveNote", "f19BadgeSaveNote", "f19CalSaveNote"].forEach(function (id) {
            var el = $(id);
            if (el) el.textContent = ok
              ? "☁️ লেখা ও পরিকল্পনা আপনার অ্যাকাউন্টে সেভ আছে। নিজের ছবি ফোনেই থাকে।"
              : "💾 লেখা এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
          });
        }).catch(function () {});
    }, 500);
  }
  function applyGrade(d) {
    if (!d || typeof d !== "object") return;
    grade.visited = (Array.isArray(d.visited) ? d.visited : [])
      .filter(function (s) { return GRADE_BY_SLUG[s]; });
    grade.visitedAt = {};
    (Array.isArray(d.visitedAt) ? d.visitedAt : []).forEach(function (x) {
      var m = String(x).split("|");
      if (GRADE_BY_SLUG[m[0]] && /^\d{4}-\d{2}-\d{2}$/.test(m[1] || "")) grade.visitedAt[m[0]] = m[1];
    });
    grade.customName = String(d.customName || "").slice(0, 100);
  }
  try { applyGrade(JSON.parse(localStorage.getItem("vrg-travel-grade") || "null")); } catch (e) {}
  function cardName(custom) {
    return String(custom || "").trim() || accountName ||
      grade.customName.trim() || "ভ্রমণপ্রেমী";
  }
  function totalPoints() {
    var pts = 0;
    grade.visited.forEach(function (s) { pts += GRADE_BY_SLUG[s].points || 0; });
    return Math.round(pts * 100) / 100;
  }
  /* ঘোরা জেলা: slug -> {ym} (প্রোফাইল + গ্রেড টিক + পাসপোর্ট স্ট্যাম্প) */
  function visitedDistricts() {
    var map = {};
    try {
      (JSON.parse(localStorage.getItem("vrg-visited-districts") || "[]") || [])
        .forEach(function (slug) { if (DIST_BY_SLUG[slug]) map[slug] = { ym: "" }; });
    } catch (e) {}
    grade.visited.forEach(function (slug) {
      var p = GRADE_BY_SLUG[slug], d = p && DIST_BY_NAME[p.district];
      if (!d) return;
      var ym = (grade.visitedAt[slug] || "").slice(0, 7);
      if (!map[d.slug]) map[d.slug] = { ym: ym };
      else if (ym && (!map[d.slug].ym || ym < map[d.slug].ym)) map[d.slug].ym = ym;
    });
    Object.keys(passportStamps || {}).forEach(function (slug) {
      var ym = String(passportStamps[slug] || "");
      if (!DIST_BY_SLUG[slug] || !/^\d{4}-\d{2}$/.test(ym)) return;
      if (!map[slug]) map[slug] = { ym: ym };
      else if (!map[slug].ym) map[slug].ym = ym;
    });
    return map;
  }

  /* ================= 🎬 সিনেমা কার্ড ================= */
  var ownImg = null, placeImg = null, placeImgSlug = "";
  function cinemaPlace() { return PLACE_BY_SLUG[settings.cinema.slug] || PLACES[0] || {}; }
  function loadPlaceImg() {
    var p = cinemaPlace();
    if (!p.img || placeImgSlug === p.slug) return;
    placeImgSlug = p.slug;
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () { placeImg = img; drawCinema(); };
    img.onerror = function () { placeImg = null; drawCinema(); };
    img.src = p.img;
  }
  function cinemaTags() {
    return settings.cinema.tags.split(",").map(function (t) { return t.trim(); })
      .filter(Boolean).slice(0, 3);
  }
  function renderCinema() {
    if (!$("travel-cinema-card")) return;
    var p = cinemaPlace(), c = settings.cinema;
    $("f19CinemaResult").innerHTML =
      '<p class="st-note">🎬 <b>' + esc(c.title.trim() || p.name || "আমার ভ্রমণ") +
      '</b> · 📍 ' + esc(p.name || "") + (p.district ? " (" + esc(p.district) + ")" : "") +
      ' · <a href="' + root() + 'posts/' + esc(p.slug || "") + '">গাইড পড়ুন →</a>' +
      (ownImg ? '<br>📱 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।'
              : (p.credit ? '<br>ছবি: ' + esc(p.credit) : "")) + '</p>' +
      '<ol class="f16-steps"><li><b>১</b> ছবি বাছুন</li>' +
      '<li><b>২</b> সিনেমা কার্ড বানান</li><li><b>৩</b> শেয়ার করুন</li></ol>';
    loadPlaceImg();
    drawCinema();
  }
  function drawCinema() {
    var cv = $("f19CinemaCanvas");
    if (!cv) return;
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    var p = cinemaPlace(), c = settings.cinema;
    bgGradient(ctx, W, H);
    drawHeader(ctx, W, "আমার ভ্রমণ সিনেমা কার্ড");
    /* ফিল্ম ফ্রেম */
    var fx = 64, fy = 282, fw = W - 128, fh = 800;
    ctx.shadowColor = "rgba(5,20,43,.4)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16;
    roundRect(ctx, fx, fy, fw, fh, 42);
    ctx.fillStyle = "#071a36"; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(255,179,0,.45)"; ctx.lineWidth = 2; ctx.stroke();
    /* ফিল্মের ছিদ্র */
    ctx.fillStyle = "#e8eef6";
    for (var i = 0; i < 8; i++) {
      roundRect(ctx, fx + 26, fy + 42 + i * 96, 34, 56, 12); ctx.fill();
      roundRect(ctx, fx + fw - 60, fy + 42 + i * 96, 34, 56, 12); ctx.fill();
    }
    /* ছবি */
    var ix = fx + 92, iy = fy + 40, iw = fw - 184, ih = 430;
    ctx.save();
    roundRect(ctx, ix, iy, iw, ih, 28); ctx.clip();
    var img = ownImg || placeImg;
    if (img && img.naturalWidth) {
      var sc = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
    } else {
      var ig = ctx.createLinearGradient(ix, iy, ix, iy + ih);
      ig.addColorStop(0, "#42a5f5"); ig.addColorStop(1, "#0d47a1");
      ctx.fillStyle = ig; ctx.fillRect(ix, iy, iw, ih);
    }
    var tg = ctx.createLinearGradient(0, iy + ih - 190, 0, iy + ih);
    tg.addColorStop(0, "rgba(4,18,38,0)"); tg.addColorStop(1, "rgba(4,18,38,.82)");
    ctx.fillStyle = tg; ctx.fillRect(ix, iy, iw, ih);
    ctx.restore();
    /* পিল: জায়গা বামে, মাস ডানে */
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    var placeTxt = p.district || p.name || "";
    var pw1 = ctx.measureText(placeTxt).width + 52;
    roundRect(ctx, ix + 26, iy + 26, pw1, 58, 29);
    ctx.fillStyle = "rgba(255,255,255,.94)"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.fillText(placeTxt, ix + 26 + pw1 / 2, iy + 66);
    var monthTxt = monthLabel(c.month);
    var pw2 = ctx.measureText(monthTxt).width + 52;
    roundRect(ctx, ix + iw - 26 - pw2, iy + 26, pw2, 58, 29);
    ctx.fillStyle = "rgba(7,26,54,.82)"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(monthTxt, ix + iw - 26 - pw2 / 2, iy + 66);
    /* প্লে বাটন গ্লো-রিংসহ */
    var cx = W / 2, cy = iy + ih / 2 - 26;
    ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,179,0,.28)"; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fill();
    var pg = ctx.createRadialGradient(cx - 18, cy - 20, 8, cx, cy, 58);
    pg.addColorStop(0, "#ffb300"); pg.addColorStop(1, "#f57c00");
    ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 26); ctx.lineTo(cx - 16, cy + 26); ctx.lineTo(cx + 30, cy);
    ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill();
    /* শিরোনাম ছবির নিচে */
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 14;
    fitFont(ctx, c.title.trim() || p.name || "আমার ভ্রমণ", iw - 60, 58, "900",
      "'Noto Serif Bengali',serif");
    ctx.fillText(c.title.trim() || p.name || "আমার ভ্রমণ", cx, iy + ih - 34);
    ctx.shadowBlur = 0;
    /* সোনালি বাঁকা দাগ + অভিনয়ে */
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 130, fy + 522);
    ctx.quadraticCurveTo(cx, fy + 538, cx + 130, fy + 518);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(cx, fy + 530, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffb300"; ctx.fill();
    ctx.fillStyle = "#fff";
    fitFont(ctx, "অভিনয়ে: " + cardName(c.name) + "  |  " + monthTxt,
      fw - 220, 42, "800", "'Hind Siliguri',sans-serif");
    ctx.fillText("অভিনয়ে: " + cardName(c.name) + "  |  " + monthTxt, cx, fy + 592);
    /* ট্যাগ চিপ */
    var tags = cinemaTags();
    if (tags.length) {
      ctx.font = "800 30px 'Hind Siliguri',sans-serif";
      var widths = tags.map(function (t) { return ctx.measureText(t).width + 56; });
      var total = widths.reduce(function (a, b) { return a + b; }, 0) + (tags.length - 1) * 22;
      var tx = cx - total / 2;
      tags.forEach(function (t, i) {
        roundRect(ctx, tx, fy + 622, widths[i], 56, 28);
        ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center";
        ctx.fillText(t, tx + widths[i] / 2, fy + 660);
        tx += widths[i] + 22;
      });
    }
    /* গ্লাস স্ট্যাট বার */
    var sx = fx + 92, sw = fw - 184, sy = fy + 700;
    roundRect(ctx, sx, sy, sw, 72, 22);
    ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2; ctx.stroke();
    var stats = [
      [c.budget ? money(c.budget) : "—", "আনুমানিক খরচ"],
      [c.days ? bn(c.days) + " দিন" : "—", "ভ্রমণ"],
      [c.from.trim() ? c.from.trim() + " থেকে" : "—", "শুরু"]
    ];
    stats.forEach(function (it, i) {
      var x = sx + sw * (i + 0.5) / 3;
      if (i) {
        ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + sw * i / 3, sy + 14);
        ctx.lineTo(sx + sw * i / 3, sy + 58); ctx.stroke();
      }
      ctx.textAlign = "center"; ctx.fillStyle = "#ffb300";
      fitFont(ctx, it[0], sw / 3 - 30, 34, "900", "'Hind Siliguri',sans-serif");
      ctx.fillText(it[0], x, sy + 38);
      ctx.fillStyle = "#bcd3ee"; ctx.font = "700 23px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[1], x, sy + 64);
    });
    drawBottomBar(ctx, W, "নিজের সিনেমা কার্ড বানাতে আসুন");
  }

  /* ================= 🏅 জেলা ব্যাজ ================= */
  function badgeList() {
    var visited = visitedDistricts();
    return DISTRICTS.map(function (d, i) {
      var v = visited[d.slug];
      return { slug: d.slug, name: d.name, division: d.division || "",
               visited: !!v, ym: v ? v.ym : "", color: COLORS[i % COLORS.length] };
    });
  }
  function badgeStats() {
    var list = badgeList();
    var got = list.filter(function (b) { return b.visited; });
    return { list: list, got: got, count: got.length,
             remaining: 64 - got.length,
             pct: Math.round(got.length / 64 * 100) };
  }
  function renderBadge() {
    if (!$("district-badge-collection")) return;
    var s = badgeStats();
    var filter = ($("f19BadgeFilter") && $("f19BadgeFilter").value) || "all";
    var shown = s.list.filter(function (b) {
      return filter === "all" || (filter === "visited") === b.visited;
    });
    $("f19BadgeResult").innerHTML =
      '<div class="f19-badge-band"><div><span>সংগ্রহ হয়েছে</span>' +
      '<b>' + bn(s.count) + ' <small>/ ৬৪ জেলা</small></b></div>' +
      '<span class="f19-badge-pct">সম্পন্ন ' + bn(s.pct) + '%</span>' +
      '<div class="f19-badge-bar"><i style="width:' + s.pct + '%"></i></div></div>' +
      (s.count === 0
        ? '<p class="st-note">এখনো কোনো ব্যাজ সংগ্রহ হয়নি — <a href="' + root() +
          'profile">প্রোফাইলে</a> ঘোরা জেলা টিক দিন, <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> জায়গায় টিক দিন, অথবা <a href="' + root() + 'smart-tools/district-passport">জেলা পাসপোর্টে</a> স্ট্যাম্প যোগ করুন — ব্যাজ নিজে নিজে আসবে।</p>'
        : "") +
      '<div class="f19-badges">' + shown.map(function (b) {
        return '<div class="f19-badge' + (b.visited ? "" : " f19-badge-off") + '">' +
          '<span class="f19-medal" style="--medal:' + b.color + '">' +
          '<i class="f19-ribbon"></i><b>' + (b.visited ? "✓" : "?") + '</b>' +
          (b.visited ? '<small>★</small>' : "") + '</span>' +
          '<strong>' + esc(b.name) + '</strong>' +
          '<span>' + (b.visited ? (b.ym ? esc(monthShort(b.ym)) : "ঘোরা হয়েছে") : "বাকি") +
          '</span></div>';
      }).join("") + '</div>' +
      '<ol class="f16-steps"><li><b>১</b> জেলা ঘুরুন</li>' +
      '<li><b>২</b> ব্যাজ নিন</li><li><b>৩</b> সংগ্রহ শেয়ার করুন</li></ol>';
    drawBadge(s);
  }
  function drawMedal(ctx, cx, cy, r, b) {
    /* ফিতা */
    ctx.fillStyle = b.visited ? "#0d47a1" : "#c7d2e0";
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.55); ctx.lineTo(cx - r * 0.1, cy + r * 0.55);
    ctx.lineTo(cx - r * 0.26, cy + r * 1.28); ctx.lineTo(cx - r * 0.42, cy + r * 1.05);
    ctx.lineTo(cx - r * 0.58, cy + r * 1.28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = b.visited ? "#f57c00" : "#aebdd2";
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.1, cy + r * 0.55); ctx.lineTo(cx + r * 0.42, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.58, cy + r * 1.28); ctx.lineTo(cx + r * 0.42, cy + r * 1.05);
    ctx.lineTo(cx + r * 0.26, cy + r * 1.28); ctx.closePath(); ctx.fill();
    /* ডট-রিং */
    ctx.fillStyle = b.visited ? "#e8a812" : "#c7d2e0";
    for (var i = 0; i < 24; i++) {
      var a = i / 24 * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    var g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r * 0.92);
    if (b.visited) { g.addColorStop(0, "#ffffff55"); g.addColorStop(0.25, b.color); g.addColorStop(1, b.color); }
    else { g.addColorStop(0, "#f2f6fb"); g.addColorStop(1, "#dde7f2"); }
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = b.visited ? "#fff" : "#c7d2e0"; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = b.visited ? "#fff" : "#7d92ad";
    ctx.font = "900 " + Math.round(r * 0.85) + "px 'Hind Siliguri',sans-serif";
    ctx.fillText(b.visited ? "✓" : "?", cx, cy + r * 0.28);
    if (b.visited) {
      ctx.fillStyle = "#ffd54f";
      ctx.font = "900 " + Math.round(r * 0.42) + "px 'Hind Siliguri',sans-serif";
      ctx.fillText("★", cx, cy + r * 0.72);
    }
  }
  function drawBadge(s) {
    var cv = $("f19BadgeCanvas");
    if (!cv) return;
    s = s || badgeStats();
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    bgGradient(ctx, W, H);
    drawHeader(ctx, W, "জেলা ব্যাজ সংগ্রহ");
    /* সারাংশ ব্যান্ড */
    var bx = 64, by = 282, bw = W - 128, bh = 150;
    var g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, "#0d47a1"); g.addColorStop(1, "#071a36");
    roundRect(ctx, bx, by, bw, bh, 32);
    ctx.fillStyle = g; ctx.fill();
    ctx.textAlign = "left"; ctx.fillStyle = "#bcd3ee";
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("সংগ্রহ হয়েছে — " + cardName(settings.badgeName), bx + 40, by + 52);
    ctx.fillStyle = "#fff";
    ctx.font = "900 64px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(s.count) + " / ৬৪ জেলা", bx + 40, by + 122);
    var pctTxt = "সম্পন্ন " + bn(s.pct) + "%";
    ctx.font = "900 32px 'Hind Siliguri',sans-serif";
    var pw = ctx.measureText(pctTxt).width + 56;
    roundRect(ctx, bx + bw - 40 - pw, by + 34, pw, 60, 30);
    ctx.fillStyle = "#f57c00"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.fillText(pctTxt, bx + bw - 40 - pw / 2, by + 76);
    roundRect(ctx, bx + 40, by + bh - 26, bw - 80, 14, 7);
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fill();
    if (s.pct > 0) {
      roundRect(ctx, bx + 40, by + bh - 26, Math.max(14, (bw - 80) * s.pct / 100), 14, 7);
      ctx.fillStyle = "#ffb300"; ctx.fill();
    }
    /* ১২টি ব্যাজ: সংগ্রহ আগে, তারপর বাকি */
    var ordered = s.got.concat(s.list.filter(function (b) { return !b.visited; }));
    var shown = ordered.slice(0, 12);
    shown.forEach(function (b, i) {
      var col = i % 4, row = Math.floor(i / 4);
      var cx = 64 + (W - 128) * (col + 0.5) / 4;
      var cy = 548 + row * 196;
      drawMedal(ctx, cx, cy, 62, b);
      ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
      fitFont(ctx, b.name, (W - 128) / 4 - 16, 34, "900", "'Hind Siliguri',sans-serif");
      ctx.fillText(b.name, cx, cy + 122);
      ctx.fillStyle = b.visited ? "#f57c00" : "#7d92ad";
      ctx.font = "700 26px 'Hind Siliguri',sans-serif";
      ctx.fillText(b.visited ? (b.ym ? monthShort(b.ym) : "ঘোরা হয়েছে") : "বাকি", cx, cy + 156);
    });
    if (s.count > 12 || s.remaining > 0) {
      ctx.textAlign = "center"; ctx.fillStyle = "#607d9b";
      ctx.font = "700 28px 'Hind Siliguri',sans-serif";
      ctx.fillText(s.count > 12
        ? "আরও " + bn(s.count - 12) + "টি ব্যাজ সংগ্রহে আছে · বাকি " + bn(s.remaining) + " জেলা"
        : "বাকি " + bn(s.remaining) + " জেলার ব্যাজ এখনো সংগ্রহ হয়নি", W / 2, 1096);
    }
    drawBottomBar(ctx, W, "নিজের জেলা ব্যাজ সংগ্রহ জানতে আসুন");
  }

  /* ================= 📅 বছর ক্যালেন্ডার ================= */
  function calData(year) {
    var months = [];
    for (var m = 1; m <= 12; m++) months.push({ places: [], districts: {}, points: 0 });
    var yearPlaces = 0, yearDistricts = {}, yearPoints = 0;
    grade.visited.forEach(function (slug) {
      var date = grade.visitedAt[slug] || "";
      if (Number(date.slice(0, 4)) !== year) return;
      var p = GRADE_BY_SLUG[slug];
      var idx = Number(date.slice(5, 7)) - 1;
      if (idx < 0 || idx > 11) return;
      months[idx].places.push(p.name);
      months[idx].districts[p.district] = true;
      months[idx].points += p.points || 0;
      yearPlaces++;
      yearDistricts[p.district] = true;
      yearPoints += p.points || 0;
    });
    return { months: months, yearPlaces: yearPlaces,
             yearDistricts: Object.keys(yearDistricts).length,
             yearPoints: Math.round(yearPoints * 100) / 100,
             totalPoints: totalPoints() };
  }
  function planFor(year, idx) {
    var ym = year + "-" + ("0" + (idx + 1)).slice(-2);
    return settings.plans[ym] || "";
  }
  function renderCalendar() {
    if (!$("travel-year-calendar")) return;
    var year = settings.calYear, d = calData(year);
    $("f19CalResult").innerHTML =
      '<p class="f19-cal-year-pill">' + bn(year) + ' সালের ভ্রমণ</p>' +
      '<div class="f19-cal-grid">' + d.months.map(function (mo, i) {
        var plan = planFor(year, i);
        var visited = mo.places.length > 0;
        var names = Object.keys(mo.districts);
        return '<div class="f19-cal-card' + (visited ? " f19-cal-on" : "") +
          '" style="--cal:' + COLORS[i % COLORS.length] + '">' +
          '<span class="f19-cal-strip"></span>' +
          '<b>' + MONTHS_SHORT[i] + '</b>' +
          '<span class="f19-cal-tick">' + (visited ? "✓" : "+") + '</span>' +
          '<strong>' + (visited
            ? esc(names[0]) + (names.length > 1 ? " +" + bn(names.length - 1) : "")
            : (plan ? esc(plan) : "পরিকল্পনা করুন")) + '</strong>' +
          (visited
            ? '<small>' + bn(mo.places.length) + 'টি জায়গা</small>'
            : (plan ? '<small>পরিকল্পনা <button type="button" class="f19-plan-del" data-plan-del="' +
                year + "-" + ("0" + (i + 1)).slice(-2) + '" aria-label="পরিকল্পনা মুছুন">✕</button></small>'
                    : '<small>ফাঁকা মাস</small>')) +
          '</div>';
      }).join("") + '</div>' +
      '<div class="f19-cal-stats">' +
      '<div><b>' + bn(d.yearPlaces) + '</b><span>নতুন জায়গা</span></div>' +
      '<div><b>' + bn(d.yearDistricts) + '</b><span>জেলা</span></div>' +
      '<div><b>' + bn1(d.yearPoints) + '</b><span>এই বছরের পয়েন্ট</span></div>' +
      '<div><span class="f19-cal-grade">' + gradeOf(d.totalPoints) + '</span>' +
      '<span>মোট গ্রেড</span></div></div>' +
      (d.yearPlaces === 0
        ? '<p class="st-note">এই বছরে টিকের তারিখসহ কোনো জায়গা নেই — <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> জায়গায় টিক দিলেই মাসের কার্ডে বসবে। ফাঁকা মাসে নিচে পরিকল্পনা যোগ করুন।</p>'
        : "") +
      '<ol class="f16-steps"><li><b>১</b> ভ্রমণ টিক দিন</li>' +
      '<li><b>২</b> ক্যালেন্ডার তৈরি</li><li><b>৩</b> শেয়ার করুন</li></ol>';
    document.querySelectorAll("[data-plan-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        delete settings.plans[btn.getAttribute("data-plan-del")];
        saveSettings(); renderCalendar();
        $("f19CalStatus").textContent = "🗑️ পরিকল্পনা মোছা হয়েছে।";
      });
    });
    drawCalendar(d);
  }
  function drawCalendar(d) {
    var cv = $("f19CalCanvas");
    if (!cv) return;
    var year = settings.calYear;
    d = d || calData(year);
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    bgGradient(ctx, W, H);
    drawHeader(ctx, W, "ভ্রমণ বছর ক্যালেন্ডার");
    var pill = bn(year) + " সালের ভ্রমণ — " + cardName(settings.calName);
    ctx.font = "900 34px 'Hind Siliguri',sans-serif";
    var pw = Math.min(W - 160, ctx.measureText(pill).width + 72);
    roundRect(ctx, W / 2 - pw / 2, 262, pw, 62, 31);
    ctx.fillStyle = "#fff3e0"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#e65100";
    fitFont(ctx, pill, pw - 40, 34, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(pill, W / 2, 304);
    /* ১২ মাসের কার্ড */
    var gx = 64, gy = 352, gw = W - 128, cw = (gw - 3 * 22) / 4, ch = 168;
    d.months.forEach(function (mo, i) {
      var col = i % 4, row = Math.floor(i / 4);
      var x = gx + col * (cw + 22), y = gy + row * (ch + 22);
      var visited = mo.places.length > 0;
      var plan = planFor(year, i);
      var color = COLORS[i % COLORS.length];
      ctx.shadowColor = "rgba(11,42,82,.12)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      roundRect(ctx, x, y, cw, ch, 24);
      ctx.fillStyle = visited ? "#fff7ea" : "#f2f6fb"; ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = visited ? "#f57c00" : "#d7e6f7"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.save();
      roundRect(ctx, x, y, cw, ch, 24); ctx.clip();
      ctx.fillStyle = visited ? color : "#c7d2e0";
      ctx.fillRect(x, y, cw, 16);
      ctx.restore();
      ctx.textAlign = "center";
      ctx.fillStyle = visited ? "#0d47a1" : "#607d9b";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(MONTHS_SHORT[i], x + cw / 2, y + 62);
      ctx.beginPath(); ctx.arc(x + cw / 2, y + 102, 24, 0, Math.PI * 2);
      ctx.fillStyle = visited ? color : "#fff"; ctx.fill();
      if (!visited) { ctx.strokeStyle = "#b9cadd"; ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.fillStyle = visited ? "#fff" : "#7d92ad";
      ctx.font = "900 32px 'Hind Siliguri',sans-serif";
      ctx.fillText(visited ? "✓" : "+", x + cw / 2, y + 114);
      var names = Object.keys(mo.districts);
      var label = visited
        ? names[0] + (names.length > 1 ? " +" + bn(names.length - 1) : "")
        : (plan || "পরিকল্পনা করুন");
      ctx.fillStyle = visited ? "#0b2a52" : "#607d9b";
      fitFont(ctx, label, cw - 20, 30, visited ? "900" : "700", "'Hind Siliguri',sans-serif");
      ctx.fillText(label, x + cw / 2, y + 152);
    });
    /* স্ট্যাট বার */
    var sy = gy + 3 * (ch + 22) + 8;
    var g = ctx.createLinearGradient(gx, sy, gx + gw, sy + 130);
    g.addColorStop(0, "#0d47a1"); g.addColorStop(1, "#071a36");
    roundRect(ctx, gx, sy, gw, 130, 30);
    ctx.fillStyle = g; ctx.fill();
    var stats = [[bn(d.yearPlaces), "নতুন জায়গা"], [bn(d.yearDistricts), "জেলা"],
                 [bn1(d.yearPoints), "এই বছরের পয়েন্ট"]];
    stats.forEach(function (it, i) {
      var x = gx + gw * (i + 0.5) / 4;
      if (i) {
        ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx + gw * i / 4, sy + 22);
        ctx.lineTo(gx + gw * i / 4, sy + 108); ctx.stroke();
      }
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = "900 52px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[0], x, sy + 68);
      ctx.fillStyle = "#bcd3ee"; ctx.font = "700 26px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[1], x, sy + 104);
    });
    var gx2 = gx + gw * 3.5 / 4;
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx + gw * 3 / 4, sy + 22);
    ctx.lineTo(gx + gw * 3 / 4, sy + 108); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx2, sy + 52, 40, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 6; ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(gradeOf(d.totalPoints), gx2, sy + 66);
    ctx.fillStyle = "#bcd3ee"; ctx.font = "700 26px 'Hind Siliguri',sans-serif";
    ctx.fillText("মোট গ্রেড", gx2, sy + 116);
    drawBottomBar(ctx, W, "নিজের ভ্রমণ বছর ক্যালেন্ডার জানতে আসুন");
  }

  function renderAll() {
    safeInit("travel-cinema-card", renderCinema);
    safeInit("district-badge-collection", renderBadge);
    safeInit("travel-year-calendar", renderCalendar);
  }

  /* ---------- ফর্ম ও ইভেন্ট ---------- */
  function fillInputs() {
    var c = settings.cinema;
    if ($("f19CinemaSlug")) $("f19CinemaSlug").value = c.slug;
    if ($("f19CinemaMonth")) $("f19CinemaMonth").value = c.month;
    if ($("f19CinemaTitle")) $("f19CinemaTitle").value = c.title;
    if ($("f19CinemaName")) $("f19CinemaName").value = c.name;
    if ($("f19CinemaTags")) $("f19CinemaTags").value = c.tags;
    if ($("f19CinemaBudget")) $("f19CinemaBudget").value = c.budget;
    if ($("f19CinemaDays")) $("f19CinemaDays").value = c.days;
    if ($("f19CinemaFrom")) $("f19CinemaFrom").value = c.from;
    if ($("f19BadgeName")) $("f19BadgeName").value = settings.badgeName;
    if ($("f19CalName")) $("f19CalName").value = settings.calName;
    if ($("f19CalYear")) $("f19CalYear").value = String(settings.calYear);
  }
  var slugSel = $("f19CinemaSlug");
  if (slugSel) {
    slugSel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
        " (" + esc(p.district) + ")</option>";
    }).join("");
  }
  var yearSel = $("f19CalYear");
  if (yearSel) {
    var years = [];
    for (var y = thisYear + 1; y >= thisYear - 4; y--) years.push(y);
    yearSel.innerHTML = years.map(function (yy) {
      return '<option value="' + yy + '">' + bn(yy) + ' সাল</option>';
    }).join("");
  }
  var planMonthSel = $("f19CalPlanMonth");
  if (planMonthSel) {
    planMonthSel.innerHTML = MONTHS.map(function (m, i) {
      return '<option value="' + (i + 1) + '">' + m + '</option>';
    }).join("");
    planMonthSel.value = String(Number(dhakaToday().slice(5, 7)));
  }
  fillInputs();

  function bindCinema(id, key, max) {
    var el = $(id);
    if (!el) return;
    el.addEventListener("input", function () {
      settings.cinema[key] = this.value.slice(0, max);
      saveSettings(); renderCinema();
    });
    el.addEventListener("change", function () {
      settings.cinema[key] = this.value.slice(0, max);
      saveSettings(); renderCinema();
    });
  }
  bindCinema("f19CinemaSlug", "slug", 120);
  bindCinema("f19CinemaMonth", "month", 7);
  bindCinema("f19CinemaTitle", "title", 120);
  bindCinema("f19CinemaName", "name", 100);
  bindCinema("f19CinemaTags", "tags", 120);
  bindCinema("f19CinemaBudget", "budget", 9);
  bindCinema("f19CinemaDays", "days", 3);
  bindCinema("f19CinemaFrom", "from", 80);
  if ($("f19CinemaUpload")) {
    $("f19CinemaUpload").addEventListener("change", function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () {
        ownImg = img; renderCinema();
        $("f19CinemaStatus").textContent = "📱 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।";
      };
      img.onerror = function () {
        $("f19CinemaStatus").textContent = "⚠️ ছবিটা পড়া যায়নি, অন্য ছবি দিন।";
      };
      img.src = URL.createObjectURL(file);
    });
  }
  if ($("f19CinemaDownload")) $("f19CinemaDownload").addEventListener("click", function () {
    drawCinema();
    downloadCanvas($("f19CinemaCanvas"), "travel-cinema-card.png", $("f19CinemaStatus"));
  });
  if ($("f19CinemaCaption")) $("f19CinemaCaption").addEventListener("click", function () {
    var p = cinemaPlace(), c = settings.cinema;
    var tags = cinemaTags().map(function (t) { return "#" + t.replace(/\s+/g, ""); }).join(" ");
    copyText("🎬 " + (c.title.trim() || p.name) + " — অভিনয়ে: " + cardName(c.name) +
      " · 📍 " + (p.name || "") + " · " + monthLabel(c.month) +
      (c.budget ? "\nআনুমানিক খরচ " + money(c.budget) + " (যাচাই করে নিন)" : "") +
      "\nনিজের সিনেমা কার্ড বানান: https://vromonargolpo.com/smart-tools/travel-cinema-card\n" +
      "#ভ্রমণআরগল্প #সিনেমাকার্ড " + tags, $("f19CinemaStatus"));
  });
  if ($("f19BadgeName")) $("f19BadgeName").addEventListener("input", function () {
    settings.badgeName = this.value.slice(0, 100);
    saveSettings(); drawBadge();
  });
  if ($("f19BadgeFilter")) $("f19BadgeFilter").addEventListener("change", renderBadge);
  if ($("f19BadgeDownload")) $("f19BadgeDownload").addEventListener("click", function () {
    drawBadge();
    downloadCanvas($("f19BadgeCanvas"), "district-badge-collection.png", $("f19BadgeStatus"));
  });
  if ($("f19BadgeCaption")) $("f19BadgeCaption").addEventListener("click", function () {
    var s = badgeStats();
    copyText("🏅 আমার জেলা ব্যাজ সংগ্রহ: " + bn(s.count) + "/৬৪ জেলা (" + bn(s.pct) +
      "% সম্পন্ন), বাকি " + bn(s.remaining) + " জেলা!\n" +
      "নিজের ব্যাজ সংগ্রহ দেখুন: https://vromonargolpo.com/smart-tools/district-badge-collection\n" +
      "#ভ্রমণআরগল্প #জেলাব্যাজ #৬৪জেলা", $("f19BadgeStatus"));
  });
  if ($("f19CalYear")) $("f19CalYear").addEventListener("change", function () {
    settings.calYear = Number(this.value) || thisYear;
    saveSettings(); renderCalendar();
  });
  if ($("f19CalName")) $("f19CalName").addEventListener("input", function () {
    settings.calName = this.value.slice(0, 100);
    saveSettings(); drawCalendar();
  });
  if ($("f19CalPlanAdd")) $("f19CalPlanAdd").addEventListener("click", function () {
    var month = Number(($("f19CalPlanMonth") || {}).value) || 1;
    var place = String(($("f19CalPlanPlace") || {}).value || "").trim().slice(0, 100);
    if (!place) { $("f19CalStatus").textContent = "⚠️ আগে কোথায় যেতে চান লিখুন।"; return; }
    var ym = settings.calYear + "-" + ("0" + month).slice(-2);
    settings.plans[ym] = place;
    if ($("f19CalPlanPlace")) $("f19CalPlanPlace").value = "";
    saveSettings(); renderCalendar();
    $("f19CalStatus").textContent = "✅ " + MONTHS[month - 1] + " " + bn(settings.calYear) +
      " — " + place + " পরিকল্পনা যোগ হয়েছে।";
  });
  if ($("f19CalDownload")) $("f19CalDownload").addEventListener("click", function () {
    drawCalendar();
    downloadCanvas($("f19CalCanvas"), "travel-year-calendar.png", $("f19CalStatus"));
  });
  if ($("f19CalCaption")) $("f19CalCaption").addEventListener("click", function () {
    var d = calData(settings.calYear);
    copyText("📅 আমার " + bn(settings.calYear) + " সালের ভ্রমণ ক্যালেন্ডার: " +
      bn(d.yearPlaces) + "টি নতুন জায়গা, " + bn(d.yearDistricts) + " জেলা, " +
      bn1(d.yearPoints) + " পয়েন্ট, মোট গ্রেড " + gradeOf(d.totalPoints) + "!\n" +
      "নিজের ক্যালেন্ডার বানান: https://vromonargolpo.com/smart-tools/travel-year-calendar\n" +
      "#ভ্রমণআরগল্প #ভ্রমণক্যালেন্ডার", $("f19CalStatus"));
  });

  /* ---------- অ্যাকাউন্ট থেকে আসল তথ্য ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadTravelGrade) {
        jobs.push(window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && Array.isArray(g.visited) && g.visited.length) applyGrade(g);
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture19) {
        jobs.push(window.VRGAuth.loadFuture19().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture18) {
        jobs.push(window.VRGAuth.loadFuture18().then(function (json) {
          if (!json) return;
          try {
            var f18 = JSON.parse(json);
            if (f18 && f18.stamps && typeof f18.stamps === "object")
              passportStamps = f18.stamps;
          } catch (e) {}
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        fillInputs(); renderAll();
        ["f19CinemaSaveNote", "f19BadgeSaveNote", "f19CalSaveNote"].forEach(function (id) {
          var el = $(id);
          if (el) el.textContent = "☁️ লগইন করা আছে — লেখা ও পরিকল্পনা অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।";
        });
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  renderAll();
  pullAccount();
})();
