/* Future18 — জেলা পাসপোর্ট।
   খোলা পাসপোর্টের মতো দুই পাতা: বামে নাম, ঘোরা জেলা/৬৪, প্রোগ্রেস,
   গ্রেড ও পয়েন্ট; ডানে ঘোরা জেলার গোল স্ট্যাম্প (মাস-বছরসহ)।
   স্ট্যাম্প আসে আসল তথ্য থেকে — প্রোফাইলের ঘোরা জেলা, ভ্রমণ গ্রেডের
   টিক (তারিখসহ), আর নিজে যোগ করা স্ট্যাম্প। বানানো জেলা দেখানো হয় না।
   নিজের স্ট্যাম্প ও নাম লগইন থাকলে অ্যাকাউন্টে (future18Json),
   না থাকলে ব্রাউজারে সেভ। শেয়ার কার্ডে মেইন লোগো হুবহু +
   vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("district-passport")) return;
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
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var BY_SLUG = {}, BY_NAME = {};
  DISTRICTS.forEach(function (d) { BY_SLUG[d.slug] = d; BY_NAME[d.name] = d; });
  var GRADE_PLACES = (window.TRAVEL_GRADE || {}).places || [];
  var GRADE_BY_SLUG = {};
  GRADE_PLACES.forEach(function (p) { GRADE_BY_SLUG[p.slug] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var COLORS = ["#0d47a1", "#f57c00", "#c62828", "#2e7d32", "#6a1b9a",
    "#00838f", "#ad1457", "#4527a0", "#ef6c00"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bn1(n) { return bn(Number(n || 0).toFixed(1)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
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
    if (!m) return "";
    return bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]);
  }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    if (!m) return "";
    return MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]);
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

  /* ---------- অবস্থা ---------- */
  var settings = { name: "", stamps: {} }; /* stamps: slug -> "YYYY-MM" */
  var accountName = "";
  var grade = { visited: [], visitedAt: {}, customName: "" };
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    settings.name = String(raw.name || "").slice(0, 100);
    settings.stamps = {};
    if (raw.stamps && typeof raw.stamps === "object") {
      Object.keys(raw.stamps).slice(0, 64).forEach(function (slug) {
        var ym = String(raw.stamps[slug] || "");
        if (BY_SLUG[slug] && /^\d{4}-\d{2}$/.test(ym)) settings.stamps[slug] = ym;
      });
    }
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future18") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future18", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture18) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 20000);
      if (!json) {
        var note = $("f18SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture18(json)
        .then(function (ok) {
          var el = $("f18SaveNote");
          if (el) el.textContent = ok
            ? "☁️ নিজের স্ট্যাম্প ও নাম আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 স্ট্যাম্প এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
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

  function cardName() {
    return settings.name.trim() || accountName || grade.customName.trim() || "ভ্রমণপ্রেমী";
  }
  /* সব উৎস মিলিয়ে স্ট্যাম্প: slug -> {district, ym, source} */
  function allStamps() {
    var map = {};
    try {
      (JSON.parse(localStorage.getItem("vrg-visited-districts") || "[]") || [])
        .forEach(function (slug) {
          if (BY_SLUG[slug]) map[slug] = { ym: "", source: "profile" };
        });
    } catch (e) {}
    grade.visited.forEach(function (slug) {
      var p = GRADE_BY_SLUG[slug], d = p && BY_NAME[p.district];
      if (!d) return;
      var ym = (grade.visitedAt[slug] || "").slice(0, 7);
      if (!map[d.slug]) map[d.slug] = { ym: ym, source: "grade" };
      else if (ym && (!map[d.slug].ym || ym < map[d.slug].ym)) map[d.slug].ym = ym;
    });
    Object.keys(settings.stamps).forEach(function (slug) {
      if (!map[slug]) map[slug] = { ym: settings.stamps[slug], source: "own" };
      else if (!map[slug].ym) map[slug].ym = settings.stamps[slug];
    });
    return Object.keys(map).map(function (slug) {
      return { slug: slug, name: BY_SLUG[slug].name,
               division: BY_SLUG[slug].division || "",
               ym: map[slug].ym, source: map[slug].source };
    }).sort(function (a, b) {
      if (a.ym && b.ym && a.ym !== b.ym) return a.ym < b.ym ? -1 : 1;
      if (a.ym && !b.ym) return -1;
      if (!a.ym && b.ym) return 1;
      return a.name < b.name ? -1 : 1;
    });
  }
  function stats() {
    var pts = 0;
    grade.visited.forEach(function (s) { pts += GRADE_BY_SLUG[s].points || 0; });
    pts = Math.round(pts * 100) / 100;
    var stamps = allStamps();
    return { stamps: stamps, visited: stamps.length,
             remaining: 64 - stamps.length,
             pct: Math.round(stamps.length / 64 * 100),
             points: pts, grade: gradeOf(pts), places: grade.visited.length };
  }

  /* ---------- পেজের পাসপোর্ট ---------- */
  function stampHtml(st, i) {
    var color = COLORS[i % COLORS.length];
    return '<div class="f18-stamp" style="--stamp:' + color + '">' +
      '<b>' + esc(st.name) + '</b>' +
      '<small>' + (st.ym ? esc(monthLabel(st.ym)) : "ঘোরা হয়েছে") + '</small>' +
      '<span class="f18-stamp-tick">✓</span></div>';
  }
  function render() {
    var s = stats();
    var shown = s.stamps.slice(0, 9);
    var ownList = Object.keys(settings.stamps).map(function (slug) {
      return { slug: slug, name: BY_SLUG[slug].name, ym: settings.stamps[slug] };
    });
    $("f18Result").innerHTML =
      '<div class="f18-passport">' +
      '<div class="f18-page f18-page-left">' +
      '<span class="f18-pass-badge">🇧🇩 বাংলাদেশ ভ্রমণ পাসপোর্ট</span>' +
      '<h3>' + esc(cardName()) + '</h3>' +
      '<div class="f18-big"><b>' + bn(s.visited) + ' / ৬৪</b><span>জেলা ঘোরা</span></div>' +
      '<div class="f12-progress"><i style="width:' + s.pct + '%"></i></div>' +
      '<div class="f18-grade-row"><span class="f18-grade">' + esc(s.grade) + '</span>' +
      '<span><b>' + bn1(s.points) + ' পয়েন্ট</b><small>ভ্রমণ গ্রেড · ' +
      bn(s.places) + 'টি জায়গা</small></span></div>' +
      '<p class="f18-left-note">স্ট্যাম্প আসে প্রোফাইলের ঘোরা জেলা, ভ্রমণ গ্রেডের টিক আর নিজে যোগ করা স্ট্যাম্প থেকে।</p>' +
      '</div>' +
      '<div class="f18-page f18-page-right">' +
      '<p class="f18-stamps-title">জেলার স্ট্যাম্প</p>' +
      (shown.length
        ? '<div class="f18-stamps">' + shown.map(stampHtml).join("") + '</div>' +
          (s.stamps.length > 9
            ? '<p class="f18-more">আরও ' + bn(s.stamps.length - 9) + 'টি জেলার স্ট্যাম্প কার্ডের তালিকায় আছে</p>' : "")
        : '<p class="st-note">এখনো কোনো স্ট্যাম্প নেই — নিচে জেলা বেছে প্রথম স্ট্যাম্প যোগ করুন, অথবা <a href="' +
          root() + 'profile">প্রোফাইলে</a> ঘোরা জেলা টিক দিন / <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> জায়গায় টিক দিন।</p>') +
      '</div></div>' +
      '<div class="f12-stats f13-stats3">' +
      '<div class="f12-stat"><b>' + bn(s.visited) + 'টি</b><span>ঘোরা জেলা</span></div>' +
      '<div class="f12-stat"><b>' + bn(s.remaining) + 'টি</b><span>বাকি জেলা</span></div>' +
      '<div class="f12-stat"><b>' + bn(s.pct) + '%</b><span>বাংলাদেশ সম্পন্ন</span></div></div>' +
      (s.stamps.length
        ? '<div class="f12-list">' + s.stamps.map(function (st) {
            return '<span>📍 ' + esc(st.name) +
              (st.ym ? ' <small>(' + esc(monthLabel(st.ym)) + ')</small>' : '') + '</span>';
          }).join("") + '</div>' : "") +
      (ownList.length
        ? '<p class="f16-label">নিজে যোগ করা স্ট্যাম্প <small>(মুছতে চাইলে ✕ চাপুন)</small></p>' +
          '<div class="f18-own">' + ownList.map(function (o) {
            return '<span>' + esc(o.name) + ' · ' + esc(monthLabel(o.ym)) +
              ' <button type="button" class="f18-del" data-del="' + esc(o.slug) +
              '" aria-label="' + esc(o.name) + ' স্ট্যাম্প মুছুন">✕</button></span>';
          }).join("") + '</div>' : "") +
      '<ol class="f16-steps"><li><b>১</b> জেলা ঘুরুন</li>' +
      '<li><b>২</b> স্ট্যাম্প নিন</li><li><b>৩</b> পাসপোর্ট শেয়ার করুন</li></ol>';
    document.querySelectorAll("[data-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        delete settings.stamps[btn.getAttribute("data-del")];
        saveSettings(); render();
        $("f18Status").textContent = "🗑️ স্ট্যাম্প মোছা হয়েছে।";
      });
    });
    drawCard(s);
  }

  /* ---------- শেয়ার কার্ড (1080×1350) ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; render(); };
  function roundRect(ctx, x, y, w, h, r) {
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
    while (size > 20) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 3;
    }
    return size;
  }
  function drawStamp(ctx, cx, cy, r, st, i) {
    var color = COLORS[i % COLORS.length];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((i % 5) - 2) * 0.045);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r - 12, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = "center";
    fitFont(ctx, st.name, r * 1.7, 34, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(st.name, 0, -2);
    ctx.font = "700 24px 'Hind Siliguri',sans-serif";
    ctx.fillText(st.ym ? monthLabel(st.ym) : "ঘোরা হয়েছে", 0, 34);
    ctx.font = "900 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("✓", 0, -r + 40);
    ctx.restore();
  }
  function drawCard(s) {
    s = s || stats();
    var c = $("f18Canvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#e3f0fd"); g.addColorStop(1, "#fff8ee");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* তারিখ বামে, মেইন লোগো ডানে হুবহু */
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 64, 84);
    if (logoReady) {
      var lw = 210, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, W - 64 - lw, 28, lw, lh);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "900 62px 'Noto Serif Bengali',serif";
    ctx.fillText("জেলা পাসপোর্ট", W / 2, 208);
    ctx.fillStyle = "#f57c00";
    roundRect(ctx, W / 2 - 90, 230, 180, 10, 5); ctx.fill();
    /* খোলা পাসপোর্ট */
    var px = 64, py = 282, pw = W - 128, ph = 640;
    ctx.shadowColor = "rgba(11,42,82,.22)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
    roundRect(ctx, px, py, pw, ph, 34);
    ctx.fillStyle = "#fffdf6"; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "#e3d3ae"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = "#e8ddc2"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2, py + 26); ctx.lineTo(W / 2, py + ph - 26); ctx.stroke();
    /* বাম পাতা */
    var lx = px + 44, lw2 = pw / 2 - 88;
    ctx.textAlign = "left";
    roundRect(ctx, lx, py + 40, 330, 52, 26);
    ctx.fillStyle = "#0d47a1"; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 27px 'Hind Siliguri',sans-serif";
    ctx.fillText("🇧🇩 বাংলাদেশ ভ্রমণ পাসপোর্ট", lx + 24, py + 76);
    ctx.fillStyle = "#0b2a52";
    fitFont(ctx, cardName(), lw2, 52, "900", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), lx, py + 168);
    ctx.fillStyle = "#f57c00";
    ctx.font = "900 84px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(s.visited) + " / ৬৪", lx, py + 278);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("জেলা ঘোরা", lx, py + 326);
    roundRect(ctx, lx, py + 352, lw2, 26, 13);
    ctx.fillStyle = "#e3eefb"; ctx.fill();
    if (s.pct > 0) {
      roundRect(ctx, lx, py + 352, Math.max(26, lw2 * s.pct / 100), 26, 13);
      var pg = ctx.createLinearGradient(lx, 0, lx + lw2, 0);
      pg.addColorStop(0, "#ffb300"); pg.addColorStop(1, "#f57c00");
      ctx.fillStyle = pg; ctx.fill();
    }
    /* গ্রেড রিং */
    var gx = lx + 62, gy = py + 478;
    ctx.beginPath(); ctx.arc(gx, gy, 58, 0, Math.PI * 2);
    ctx.strokeStyle = "#e3eefb"; ctx.lineWidth = 14; ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, s.points / 100));
    ctx.strokeStyle = "#f57c00"; ctx.lineCap = "round"; ctx.stroke(); ctx.lineCap = "butt";
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "900 44px 'Hind Siliguri',sans-serif";
    ctx.fillText(s.grade, gx, gy + 16);
    ctx.textAlign = "left";
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn1(s.points) + " পয়েন্ট", lx + 148, gy - 2);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 28px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ গ্রেড · " + bn(s.places) + "টি জায়গা", lx + 148, gy + 42);
    /* ডান পাতা — স্ট্যাম্প */
    var rx = W / 2 + 44, rw = pw / 2 - 88;
    ctx.textAlign = "left"; ctx.fillStyle = "#0b2a52";
    ctx.font = "900 34px 'Noto Serif Bengali',serif";
    ctx.fillText("জেলার স্ট্যাম্প", rx, py + 76);
    var shown = s.stamps.slice(0, 9);
    if (shown.length) {
      shown.forEach(function (st, i) {
        var col = i % 3, row = Math.floor(i / 3);
        drawStamp(ctx, rx + rw / 6 + col * rw / 3, py + 196 + row * 178, 78, st, i);
      });
      if (s.stamps.length > 9) {
        ctx.textAlign = "center"; ctx.fillStyle = "#607d9b";
        ctx.font = "700 28px 'Hind Siliguri',sans-serif";
        ctx.fillText("আরও " + bn(s.stamps.length - 9) + "টি জেলার স্ট্যাম্প আছে",
          rx + rw / 2, py + ph - 34);
      }
    } else {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 30px 'Hind Siliguri',sans-serif";
      ctx.fillText("এখনো স্ট্যাম্প নেই —", rx, py + 180);
      ctx.fillText("প্রথম জেলা ঘুরলেই স্ট্যাম্প বসবে।", rx, py + 228);
    }
    /* হিসাব */
    var stats3 = [[bn(s.visited) + "টি", "ঘোরা জেলা"],
                  [bn(s.remaining) + "টি", "বাকি জেলা"],
                  [bn(s.pct) + "%", "বাংলাদেশ সম্পন্ন"]];
    stats3.forEach(function (it, i) {
      var x = 104 + i * 300;
      roundRect(ctx, x, 966, 272, 118, 26);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
      ctx.font = "900 46px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[0], x + 136, 1024);
      ctx.fillStyle = "#607d9b"; ctx.font = "700 27px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[1], x + 136, 1062);
    });
    /* নিচের বার — লিংক লক, বাঁকা কমলা দাগ */
    roundRect(ctx, 64, 1130, W - 128, 156, 30);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের জেলা পাসপোর্ট জানতে আসুন", W / 2, 1192);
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

  /* ---------- ফর্ম ও ইভেন্ট ---------- */
  var sel = $("f18District");
  if (sel) {
    sel.innerHTML = DISTRICTS.map(function (d) {
      return '<option value="' + esc(d.slug) + '">' + esc(d.name) +
        (d.division ? " (" + esc(d.division) + ")" : "") + '</option>';
    }).join("");
  }
  if ($("f18Month")) $("f18Month").value = dhakaToday().slice(0, 7);
  if ($("f18Name")) $("f18Name").value = settings.name;
  $("f18Add").addEventListener("click", function () {
    var slug = sel ? sel.value : "";
    var ym = ($("f18Month") && $("f18Month").value) || dhakaToday().slice(0, 7);
    if (!BY_SLUG[slug]) { $("f18Status").textContent = "⚠️ আগে জেলা বাছুন।"; return; }
    if (!/^\d{4}-\d{2}$/.test(ym)) ym = dhakaToday().slice(0, 7);
    var existed = allStamps().some(function (st) { return st.slug === slug; });
    settings.stamps[slug] = ym;
    saveSettings(); render();
    $("f18Status").textContent = existed
      ? "✅ " + BY_SLUG[slug].name + " স্ট্যাম্পের মাস হালনাগাদ হয়েছে (" + monthLabel(ym) + ")।"
      : "🎉 " + BY_SLUG[slug].name + " জেলার স্ট্যাম্প যোগ হয়েছে (" + monthLabel(ym) + ")।";
  });
  $("f18Name").addEventListener("input", function () {
    settings.name = this.value.slice(0, 100);
    saveSettings(); render();
  });
  $("f18Download").addEventListener("click", function () {
    drawCard();
    downloadCanvas($("f18Canvas"), "district-passport.png", $("f18Status"));
  });
  $("f18Caption").addEventListener("click", function () {
    var s = stats();
    copyText("🛂 আমার জেলা পাসপোর্ট: " + bn(s.visited) + "/৬৪ জেলা ঘোরা (" +
      bn(s.pct) + "%), গ্রেড " + s.grade + " · " + bn1(s.points) + " পয়েন্ট!\n" +
      "নিজের জেলা পাসপোর্ট বানান: https://vromonargolpo.com/smart-tools/district-passport\n" +
      "#ভ্রমণআরগল্প #জেলাপাসপোর্ট #৬৪জেলা", $("f18Status"));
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
      if (window.VRGAuth.loadFuture18) {
        jobs.push(window.VRGAuth.loadFuture18().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        if ($("f18Name")) $("f18Name").value = settings.name;
        render();
        var el = $("f18SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — নিজের স্ট্যাম্প ও নাম অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  render();
  pullAccount();
})();
