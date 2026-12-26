/* Future12 ভাইরাল টুলস — আমার বাংলাদেশ র‍্যাংক, বন্ধুকে চ্যালেঞ্জ কার্ড,
   ৬৪ জেলা সার্টিফিকেট (ভেতরে ভ্রমণ আর গল্পের মেইন লোগো), ভ্রমণ বছর
   রিক্যাপ ও ছবি থেকে পোস্টার। হিসাব ভ্রমণ গ্রেডের আসল টিক থেকে
   (ব্রাউজার/অ্যাকাউন্ট), র‍্যাংক gradeScores বোর্ড থেকে — বানানো নয়।
   কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। ছবি ফোনেই থাকে। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("bangladesh-rank") && !$("friend-challenge-card") && !$("district-certificate") && !$("travel-year-recap") && !$("photo-poster")) return;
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
  var DATA = window.TRAVEL_GRADE || { places: [] };
  var PLACES = DATA.places || [], BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bn1(n) { return bn(Number(n || 0).toFixed(1)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function gradeOf(p) {
    return p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "A-" :
      p >= 50 ? "B" : p >= 40 ? "C" : "D";
  }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return bn(iso || "");
    if (+iso.slice(5, 7) < 1 || +iso.slice(5, 7) > 12 ||
        +iso.slice(8, 10) < 1 || +iso.slice(8, 10) > 31) return bn(iso);
    try {
      return new Date(iso + "T12:00:00+06:00").toLocaleDateString("bn-BD",
        { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return bn(iso); }
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function encodeObj(o) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(o))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeObj(s) {
    try {
      s = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }
  function shareOrCopy(text, url, statusEl) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url })
        .then(function () { if (statusEl) statusEl.textContent = "📤 শেয়ার হয়েছে।"; })
        .catch(function () {});
      return;
    }
    var full = text + (url ? "\n" + url : "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(full).then(function () {
        if (statusEl) statusEl.textContent = "📋 কপি হয়েছে — বন্ধুদের পাঠান।";
      }).catch(function () { if (statusEl) statusEl.textContent = full; });
    } else if (statusEl) statusEl.textContent = full;
  }
  function copyText(text, statusEl) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (statusEl) statusEl.textContent = "📋 ক্যাপশন কপি হয়েছে।";
      }).catch(function () { if (statusEl) statusEl.textContent = text; });
    } else if (statusEl) statusEl.textContent = text;
  }
  function downloadCanvas(canvas, name, statusEl) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (statusEl) statusEl.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (statusEl) statusEl.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (statusEl) statusEl.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }

  /* ---------- গ্রেডের অবস্থা ---------- */
  var grade = { visited: [], visitedAt: {}, customName: "", district: "", rankOptIn: false };
  var board = null, accountName = "";
  function applyGrade(d) {
    if (!d || typeof d !== "object") return;
    grade.visited = (Array.isArray(d.visited) ? d.visited : [])
      .filter(function (s) { return BY_SLUG[s]; });
    grade.visitedAt = {};
    (Array.isArray(d.visitedAt) ? d.visitedAt : []).forEach(function (x) {
      var m = String(x).split("|");
      if (BY_SLUG[m[0]] && /^\d{4}-\d{2}-\d{2}$/.test(m[1] || "")) grade.visitedAt[m[0]] = m[1];
    });
    grade.customName = String(d.customName || "").slice(0, 100);
    grade.district = String(d.district || "").slice(0, 60);
    grade.rankOptIn = d.rankOptIn === true;
  }
  try { applyGrade(JSON.parse(localStorage.getItem("vrg-travel-grade") || "null")); } catch (e) {}
  function stats() {
    var pts = 0, dist = {};
    grade.visited.forEach(function (s) {
      pts += BY_SLUG[s].points || 0;
      dist[BY_SLUG[s].district] = true;
    });
    pts = Math.round(pts * 100) / 100;
    return { points: pts, grade: gradeOf(pts), places: grade.visited.length,
             districts: Object.keys(dist).length, districtSet: dist };
  }
  function weekKey() {
    var d = new Date(Date.now() + 6 * 3600 * 1000);
    var day = (d.getUTCDay() + 6) % 7; // সোমবার = 0
    d.setUTCDate(d.getUTCDate() - day);
    return d.toISOString().slice(0, 10);
  }
  function ranks() {
    var out = { total: null, week: null, boardSize: 0, weekSize: 0 };
    if (!Array.isArray(board) || !board.length) return out;
    var u = currentUser();
    var mine = null;
    board.forEach(function (r) { if (u && r.uid === u.uid) mine = r; });
    if (!mine) return out;
    out.boardSize = board.length;
    out.total = board.filter(function (r) {
      return (Number(r.points) || 0) > (Number(mine.points) || 0);
    }).length + 1;
    var wk = weekKey();
    var weekRows = board.filter(function (r) { return r.weekKey === wk; });
    out.weekSize = weekRows.length;
    if (mine.weekKey === wk) {
      out.week = weekRows.filter(function (r) {
        return (Number(r.weekPoints) || 0) > (Number(mine.weekPoints) || 0);
      }).length + 1;
    }
    return out;
  }

  /* ---------- সেটিং সেভ (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var settings = { name: "", district: "", certDate: "", recapYear: "",
                   posterPlace: "", posterLocation: "", posterQuote: "",
                   posterTheme: "sunset", posterColor: "#ffffff" };
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    Object.keys(settings).forEach(function (k) {
      if (typeof raw[k] === "string") settings[k] = raw[k].slice(0, 200);
    });
    if (!/^#[0-9a-fA-F]{6}$/.test(settings.posterColor)) settings.posterColor = "#ffffff";
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future12") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future12", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture12) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 10000);
      if (!json) {
        var note = $("f12SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি।";
        return;
      }
      window.VRGAuth.saveFuture12(json)
        .then(function (ok) {
          var el = $("f12SaveNote");
          if (el) el.textContent = ok
            ? "☁️ নাম ও পোস্টারের সেটিং আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 সেটিং এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    return settings.name.trim() || accountName || grade.customName.trim() || "ভ্রমণপ্রেমী";
  }

  /* ---------- ক্যানভাস সাহায্য ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawLogo(ctx, x, y, w) {
    if (!logoReady) return 0;
    var h = w * logoImg.naturalHeight / logoImg.naturalWidth;
    ctx.drawImage(logoImg, x, y, w, h);
    return h;
  }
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
    while (size > 24) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function cardShell(ctx, W, H, title, sub) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0a2a5e"); g.addColorStop(0.55, "#0d47a1"); g.addColorStop(1, "#06204a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.06)";
    [[120, 220, 190], [980, 180, 150], [920, 1180, 220], [90, 1220, 160]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 56, 82);
    drawLogo(ctx, W - 356, 34, 300);
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, title, W - 140, 72, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 230);
    if (sub) {
      ctx.fillStyle = "#ffd9a0"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(sub, W / 2, 292);
    }
  }
  function cardFoot(ctx, W, H, line) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(line || "নিজেরটা জানতে আসুন", W / 2, H - 118);
    ctx.font = "900 44px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(a, (W - wa - wb) / 2, H - 58);
    ctx.fillStyle = "#ff9800";
    ctx.fillText(b, (W - wa - wb) / 2 + wa, H - 58);
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo((W - wa - wb) / 2, H - 38);
    ctx.quadraticCurveTo(W / 2, H - 20, (W + wa + wb) / 2, H - 38);
    ctx.stroke();
  }
  function statBox(ctx, x, y, w, value, label) {
    roundRect(ctx, x, y, w, 168, 28);
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, value, w - 28, 58, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(value, x + w / 2, y + 78);
    ctx.fillStyle = "#cfe4fb"; ctx.font = "700 31px 'Hind Siliguri',sans-serif";
    ctx.fillText(label, x + w / 2, y + 130);
  }
  function gradeRing(ctx, cx, cy, r, gradeText, pct) {
    ctx.lineWidth = 22; ctx.strokeStyle = "rgba(255,255,255,.22)";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    var g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, "#ffc107"); g.addColorStop(1, "#ff7043");
    ctx.strokeStyle = g; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, pct)));
    ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "900 " + Math.round(r * 0.92) + "px 'Hind Siliguri',sans-serif";
    ctx.fillText(gradeText, cx, cy + r * 0.34);
  }

  /* ---------- ১. বাংলাদেশ র‍্যাংক ---------- */
  function renderRank() {
    if (!$("bangladesh-rank")) return;
    var st = stats(), rk = ranks();
    var rankLine = rk.total
      ? "🏆 র‍্যাংক বোর্ডে " + bn(rk.total) + " নম্বর (" + bn(rk.boardSize) + " জনের মধ্যে)" +
        (rk.week ? " · এই সপ্তাহে " + bn(rk.week) + " নম্বর" : "")
      : (grade.rankOptIn
          ? "র‍্যাংক বোর্ডের তথ্য এখনো আসেনি — হালনাগাদ চাপুন।"
          : "র‍্যাংক বোর্ডে যোগ দিলে অবস্থান দেখা যাবে (ভ্রমণ গ্রেড পেজ থেকে)।");
    $("f12RankResult").innerHTML =
      '<div class="f12-stats">' +
      '<div class="f12-stat"><b>' + esc(st.grade) + '</b><span>আমার গ্রেড</span></div>' +
      '<div class="f12-stat"><b>' + bn1(st.points) + '</b><span>পয়েন্ট / ১০০</span></div>' +
      '<div class="f12-stat"><b>' + bn(st.places) + '</b><span>ঘোরা জায়গা</span></div>' +
      '<div class="f12-stat"><b>' + bn(st.districts) + '/৬৪</b><span>ঘোরা জেলা</span></div></div>' +
      '<div class="f12-progress"><i style="width:' + Math.min(100, st.points) + '%"></i></div>' +
      '<p class="f12-rank-line">' + esc(rankLine) + '</p>' +
      (st.places ? '' : '<p class="st-note">এখনো কোনো জায়গায় টিক নেই — <a href="' + root() + 'travel-grade">ভ্রমণ গ্রেডে</a> ঘোরা জায়গায় টিক দিলেই র‍্যাংক তৈরি হবে।</p>');
    var c = $("f12RankCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    cardShell(ctx, W, H, "আমার বাংলাদেশ র‍্যাংক", "🇧🇩 কয়টা জায়গা ঘুরেছেন, গ্রেড কত?");
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, cardName(), W - 160, 58, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), W / 2, 382);
    gradeRing(ctx, W / 2, 590, 132, st.grade, st.points / 100);
    ctx.fillStyle = "#ffd9a0"; ctx.font = "800 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn1(st.points) + " / ১০০ পয়েন্ট", W / 2, 792);
    statBox(ctx, 76, 842, 288, bn(st.places), "ঘোরা জায়গা");
    statBox(ctx, 396, 842, 288, bn(st.districts) + "/৬৪", "ঘোরা জেলা");
    statBox(ctx, 716, 842, 288, rk.total ? "#" + bn(rk.total) : "—", "র‍্যাংক বোর্ডে");
    if (rk.week) {
      ctx.fillStyle = "#fff"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
      ctx.fillText("👑 এই সপ্তাহে " + bn(rk.week) + " নম্বর", W / 2, 1082);
    }
    cardFoot(ctx, W, H, "নিজের র‍্যাংক জানতে আসুন");
  }

  /* ---------- ২. চ্যালেঞ্জ কার্ড ---------- */
  var incoming = null;
  try {
    var q = new URLSearchParams(location.search).get("f12challenge");
    if (q) incoming = decodeObj(q);
  } catch (e) {}
  function cleanPerson(o) {
    if (!o || typeof o !== "object") return null;
    var pts = Math.max(0, Math.min(100, Number(o.points) || 0));
    return { name: String(o.name || "বন্ধু").slice(0, 100), points: pts,
             grade: gradeOf(pts),
             places: Math.max(0, Math.min(400, Math.round(Number(o.places) || 0))),
             districts: Math.max(0, Math.min(64, Math.round(Number(o.districts) || 0))) };
  }
  incoming = cleanPerson(incoming);
  function mePerson() {
    var st = stats();
    return { name: cardName(), points: st.points, grade: st.grade,
             places: st.places, districts: st.districts };
  }
  function renderChallenge() {
    if (!$("friend-challenge-card")) return;
    var me = mePerson(), fr = incoming;
    var html = '<div class="f10-vs">' +
      '<div class="f10-vs-side"><span class="f10-avatar">' + esc(me.name.charAt(0) || "ভ") + '</span>' +
      '<b>' + esc(me.name) + '</b><div class="f10-grade-ring">' + esc(me.grade) + '</div>' +
      '<div>' + bn1(me.points) + ' পয়েন্ট · ' + bn(me.places) + ' জায়গা · ' + bn(me.districts) + ' জেলা</div>' +
      '<div class="f10-bar"><i style="width:' + Math.min(100, me.points) + '%"></i></div></div>' +
      '<div class="f10-vs-mid">VS</div>';
    if (fr) {
      html += '<div class="f10-vs-side"><span class="f10-avatar">' + esc(fr.name.charAt(0) || "ব") + '</span>' +
        '<b>' + esc(fr.name) + '</b><div class="f10-grade-ring">' + esc(fr.grade) + '</div>' +
        '<div>' + bn1(fr.points) + ' পয়েন্ট · ' + bn(fr.places) + ' জায়গা · ' + bn(fr.districts) + ' জেলা</div>' +
        '<div class="f10-bar"><i style="width:' + Math.min(100, fr.points) + '%"></i></div></div></div>' +
        '<p class="f10-winner">' + (me.points === fr.points
          ? "🤝 দুজনেই সমান!"
          : "🏆 এগিয়ে আছেন: " + esc(me.points > fr.points ? me.name : fr.name)) + '</p>';
    } else {
      html += '<div class="f10-vs-side"><span class="f10-avatar">?</span><b>বন্ধু</b>' +
        '<div class="f10-grade-ring">?</div><div>চ্যালেঞ্জ লিংক পাঠান — বন্ধু নিজের গ্রেড দিলেই তুলনা হবে</div></div></div>';
    }
    $("f12ChallengeResult").innerHTML = html;
    var c = $("f12ChallengeCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    cardShell(ctx, W, H, "বন্ধুকে চ্যালেঞ্জ", "⚔️ কার ভ্রমণ গ্রেড বেশি?");
    function side(cx, person, label) {
      ctx.textAlign = "center"; ctx.fillStyle = "#ffd9a0";
      ctx.font = "800 34px 'Hind Siliguri',sans-serif";
      ctx.fillText(label, cx, 392);
      ctx.fillStyle = "#fff";
      fitFont(ctx, person.name, 430, 50, "800", "'Noto Serif Bengali',serif");
      ctx.fillText(person.name, cx, 458);
      gradeRing(ctx, cx, 640, 112, person.grade, person.points / 100);
      ctx.fillStyle = "#fff"; ctx.font = "800 40px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn1(person.points) + " পয়েন্ট", cx, 836);
      ctx.fillStyle = "#cfe4fb"; ctx.font = "700 34px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(person.places) + " জায়গা · " + bn(person.districts) + " জেলা", cx, 892);
    }
    side(292, me, "আমি");
    side(788, fr || { name: "বন্ধু", points: 0, grade: "?", places: 0, districts: 0 }, "বন্ধু");
    ctx.textAlign = "center"; ctx.fillStyle = "#ff9800";
    ctx.font = "900 64px 'Hind Siliguri',sans-serif";
    ctx.fillText("VS", W / 2, 662);
    ctx.fillStyle = "#fff"; ctx.font = "800 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(fr
      ? (me.points === fr.points ? "🤝 দুজনেই সমান!"
         : "🏆 এগিয়ে: " + (me.points > fr.points ? me.name : fr.name))
      : "তুমি পারবে আমাকে হারাতে?", W / 2, 1010);
    cardFoot(ctx, W, H, "চ্যালেঞ্জ নিতে আসুন");
  }

  /* ---------- ৩. ৬৪ জেলা সার্টিফিকেট ---------- */
  function renderCertificate() {
    if (!$("district-certificate")) return;
    var st = stats(), done = st.districts >= 64;
    var date = settings.certDate || dhakaToday();
    $("f12CertResult").innerHTML =
      '<div class="f12-stats">' +
      '<div class="f12-stat"><b>' + bn(st.districts) + '/৬৪</b><span>ঘোরা জেলা</span></div>' +
      '<div class="f12-stat"><b>' + bn(st.places) + '</b><span>ঘোরা জায়গা</span></div>' +
      '<div class="f12-stat"><b>' + esc(st.grade) + '</b><span>গ্রেড</span></div>' +
      '<div class="f12-stat"><b>' + bn1(st.points) + '</b><span>পয়েন্ট / ১০০</span></div></div>' +
      '<div class="f12-progress"><i style="width:' + Math.round(st.districts / 64 * 100) + '%"></i></div>' +
      '<p class="f12-rank-line">' + (done
        ? "🎉 অভিনন্দন! ৬৪ জেলাই সম্পন্ন — সার্টিফিকেট তৈরি।"
        : "আর " + bn(64 - st.districts) + " জেলা বাকি — এখন অগ্রগতির কার্ড ডাউনলোড হবে।") + '</p>';
    var c = $("f12CertCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#e8f1fc"); bg.addColorStop(1, "#d7e6f7");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(date), 56, 80);
    drawLogo(ctx, W - 356, 30, 300);
    ctx.textAlign = "right"; ctx.fillStyle = "#0d47a1";
    ctx.font = "900 34px 'Hind Siliguri',sans-serif";
    ctx.fillText("vromonargolpo.com", W - 56, 150);
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 356, 166);
    ctx.quadraticCurveTo(W - 206, 182, W - 56, 166); ctx.stroke();
    // সার্টিফিকেট প্যানেল
    roundRect(ctx, 56, 196, W - 112, 1010, 34);
    ctx.fillStyle = "#fffaf0"; ctx.fill();
    ctx.strokeStyle = "#c9930a"; ctx.lineWidth = 6; ctx.stroke();
    roundRect(ctx, 78, 218, W - 156, 966, 26);
    ctx.strokeStyle = "#0d47a1"; ctx.lineWidth = 3; ctx.stroke();
    [[78, 218], [W - 78, 218], [78, 1184], [W - 78, 1184]].forEach(function (pt) {
      ctx.fillStyle = "#c9930a";
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 13, 0, 7); ctx.fill();
    });
    // ব্যাজ
    var badge = done ? "বাংলাদেশ ভ্রমণ সম্পন্ন" : "৬৪ জেলার পথে";
    ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 72;
    roundRect(ctx, (W - bw) / 2, 268, bw, 68, 34);
    ctx.fillStyle = "#0d47a1"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.fillText(badge, W / 2, 314);
    ctx.fillStyle = "#5d4037"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(done ? "সম্মাননা সার্টিফিকেট" : "অগ্রগতির সার্টিফিকেট", W / 2, 404);
    ctx.fillStyle = "#263238";
    fitFont(ctx, cardName(), W - 260, 76, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), W / 2, 500);
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(W / 2 - 220, 532);
    ctx.quadraticCurveTo(W / 2, 552, W / 2 + 220, 532); ctx.stroke();
    ctx.fillStyle = "#455a64"; ctx.font = "700 37px 'Hind Siliguri',sans-serif";
    wrap(ctx, done
      ? "বাংলাদেশের ৬৪ জেলার সবগুলোতে ভ্রমণ সম্পন্ন করেছেন"
      : "বাংলাদেশের " + bn(st.districts) + " জেলায় ভ্রমণ করেছেন — ৬৪ জেলার পথে এগিয়ে চলেছেন",
      W / 2, 606, W - 300, 52, 2);
    var pill = st.grade + "  |  " + bn1(st.points) + " পয়েন্ট  |  " + bn(st.places) + " জায়গা";
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var pw = ctx.measureText(pill).width + 80;
    roundRect(ctx, (W - pw) / 2, 724, pw, 76, 38);
    ctx.fillStyle = "#ff9800"; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(pill, W / 2, 776);
    // সিল
    var sx = W / 2, sy = 940;
    ctx.fillStyle = "#0d47a1";
    ctx.beginPath(); ctx.moveTo(sx - 58, sy + 62); ctx.lineTo(sx - 18, sy + 62);
    ctx.lineTo(sx - 38, sy + 168); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff7043";
    ctx.beginPath(); ctx.moveTo(sx + 18, sy + 62); ctx.lineTo(sx + 58, sy + 62);
    ctx.lineTo(sx + 38, sy + 168); ctx.closePath(); ctx.fill();
    var sg = ctx.createRadialGradient(sx - 30, sy - 34, 12, sx, sy, 104);
    sg.addColorStop(0, "#ffe082"); sg.addColorStop(1, "#c9930a");
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, 98, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff8e1"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(sx, sy, 82, 0, 7); ctx.stroke();
    ctx.fillStyle = "#5d4037"; ctx.font = "900 62px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(st.districts), sx, sy + 12);
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("জেলা", sx, sy + 54);
    // তারিখ + প্রদানকারী (ভেতরে মেইন লোগো হুবহু)
    ctx.textAlign = "left"; ctx.fillStyle = "#546e7a";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText("তারিখ", 140, 1082);
    ctx.fillStyle = "#263238"; ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(date), 140, 1134);
    ctx.textAlign = "right"; ctx.fillStyle = "#546e7a";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText("প্রদানকারী", W - 140, 1046);
    drawLogo(ctx, W - 440, 1062, 300);
    ctx.textAlign = "center"; ctx.fillStyle = "#33506e";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের সার্টিফিকেট জানতে আসুন", W / 2, H - 78);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#0d47a1";
    ctx.fillText("vromonargolpo.com", W / 2, H - 30);
  }

  /* ---------- ৪. বছর রিক্যাপ ---------- */
  function recapStats(year) {
    var places = [], dist = {}, pts = 0;
    Object.keys(grade.visitedAt).forEach(function (slug) {
      if (grade.visited.indexOf(slug) === -1) return;
      if (grade.visitedAt[slug].slice(0, 4) !== String(year)) return;
      places.push(BY_SLUG[slug]);
      dist[BY_SLUG[slug].district] = true;
      pts += BY_SLUG[slug].points || 0;
    });
    places.sort(function (a, b) { return (b.points || 0) - (a.points || 0); });
    return { places: places, districts: Object.keys(dist).length,
             points: Math.round(pts * 100) / 100 };
  }
  function renderRecap() {
    if (!$("travel-year-recap")) return;
    var year = settings.recapYear || dhakaToday().slice(0, 4);
    var r = recapStats(year), st = stats();
    $("f12RecapResult").innerHTML =
      '<div class="f12-stats">' +
      '<div class="f12-stat"><b>' + bn(r.places.length) + '</b><span>নতুন জায়গা</span></div>' +
      '<div class="f12-stat"><b>' + bn(r.districts) + '</b><span>জেলা</span></div>' +
      '<div class="f12-stat"><b>+' + bn1(r.points) + '</b><span>নতুন পয়েন্ট</span></div>' +
      '<div class="f12-stat"><b>' + esc(st.grade) + '</b><span>এখনকার গ্রেড</span></div></div>' +
      (r.places.length
        ? '<div class="f12-list">' + r.places.slice(0, 12).map(function (p) {
            return '<span>📍 ' + esc(p.name) + '</span>';
          }).join("") + '</div>'
        : '<p class="st-note">' + bn(year) + ' সালে টিক দেওয়ার তারিখসহ কোনো জায়গা নেই। <a href="' + root() + 'travel-grade">ভ্রমণ গ্রেডে</a> নতুন জায়গায় টিক দিলে তারিখসহ রিক্যাপে আসবে।</p>');
    var c = $("f12RecapCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    cardShell(ctx, W, H, "আমার ভ্রমণ " + bn(year), "📅 এক বছরের স্মৃতি এক কার্ডে");
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, cardName(), W - 160, 56, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), W / 2, 384);
    statBox(ctx, 76, 440, 288, bn(r.places.length), "নতুন জায়গা");
    statBox(ctx, 396, 440, 288, bn(r.districts), "জেলা");
    statBox(ctx, 716, 440, 288, "+" + bn1(r.points), "নতুন পয়েন্ট");
    ctx.fillStyle = "#ffd9a0"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("সেরা স্মৃতি", W / 2, 700);
    ctx.fillStyle = "#fff";
    var best = r.places.length ? r.places[0].name : "এ বছর নতুন টিক নেই";
    fitFont(ctx, best, W - 180, 58, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(best, W / 2, 772);
    ctx.fillStyle = "#cfe4fb"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    wrap(ctx, r.places.slice(1, 7).map(function (p) { return p.name; }).join(" · "),
         W / 2, 856, W - 200, 50, 3);
    gradeRing(ctx, W / 2, 1086, 76, st.grade, st.points / 100);
    cardFoot(ctx, W, H, "নিজের রিক্যাপ জানতে আসুন");
  }

  /* ---------- ৫. ছবি থেকে পোস্টার ---------- */
  var posterImg = null;
  var THEMES = {
    sunset: ["rgba(255,112,67,.30)", "rgba(13,20,60,.88)"],
    sea: ["rgba(0,150,199,.26)", "rgba(2,48,89,.90)"],
    hill: ["rgba(56,142,60,.24)", "rgba(8,45,35,.90)"],
    night: ["rgba(63,81,181,.30)", "rgba(5,8,38,.92)"],
    city: ["rgba(255,193,7,.20)", "rgba(20,24,40,.90)"]
  };
  function renderPoster() {
    if (!$("photo-poster")) return;
    var c = $("f12PosterCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    if (posterImg) {
      var scale = Math.max(W / posterImg.naturalWidth, H / posterImg.naturalHeight);
      var w = posterImg.naturalWidth * scale, h = posterImg.naturalHeight * scale;
      ctx.drawImage(posterImg, (W - w) / 2, (H - h) / 2, w, h);
    } else {
      var g0 = ctx.createLinearGradient(0, 0, W, H);
      g0.addColorStop(0, "#42a5f5"); g0.addColorStop(1, "#0d47a1");
      ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.font = "800 44px 'Hind Siliguri',sans-serif";
      ctx.fillText("📸 নিজের ছবি আপলোড করুন", W / 2, 560);
    }
    var theme = THEMES[settings.posterTheme] || THEMES.sunset;
    var g = ctx.createLinearGradient(0, H * 0.34, 0, H);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, theme[0]); g.addColorStop(1, theme[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 12;
    ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 56, 84);
    ctx.shadowBlur = 0;
    drawLogo(ctx, W - 356, 34, 300);
    var color = settings.posterColor || "#ffffff";
    ctx.textAlign = "center"; ctx.fillStyle = color;
    ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 16;
    var place = settings.posterPlace.trim() || "আমার ভ্রমণ";
    fitFont(ctx, place, W - 140, 104, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(place, W / 2, 1006);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W / 2 - 120, 1042); ctx.lineTo(W / 2 + 120, 1042); ctx.stroke();
    ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 12;
    ctx.font = "700 40px 'Hind Siliguri',sans-serif";
    var y = wrap(ctx, settings.posterQuote.trim() || "ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি",
                 W / 2, 1114, W - 200, 52, 2);
    ctx.font = "800 44px 'Hind Siliguri',sans-serif";
    ctx.fillText("📍 " + (settings.posterLocation.trim() || "বাংলাদেশ"), W / 2, Math.max(y + 18, 1216));
    ctx.shadowBlur = 0;
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(a, (W - wa - wb) / 2, H - 42);
    ctx.fillStyle = "#ff9800";
    ctx.fillText(b, (W - wa - wb) / 2 + wa, H - 42);
  }

  function renderAll() {
    safeInit("bangladesh-rank", renderRank);
    safeInit("friend-challenge-card", renderChallenge);
    safeInit("district-certificate", renderCertificate);
    safeInit("travel-year-recap", renderRecap);
    safeInit("photo-poster", renderPoster);
  }

  /* ---------- ফর্ম বসানো ---------- */
  function fillDistricts() {
    var sel = $("f12District");
    if (!sel) return;
    sel.innerHTML = '<option value="">— জেলা বেছে নিন —</option>' + DISTRICTS.map(function (d) {
      return '<option value="' + esc(d.name) + '">' + esc(d.name) +
        " (" + esc(d.division) + ")</option>";
    }).join("");
    sel.value = settings.district || grade.district || "";
  }
  function applySettings() {
    [["f12Name", settings.name], ["f12CertName", settings.name],
     ["f12RecapName", settings.name],
     ["f12CertDate", settings.certDate || dhakaToday()],
     ["f12RecapYear", settings.recapYear || dhakaToday().slice(0, 4)],
     ["f12PosterPlace", settings.posterPlace],
     ["f12PosterLocation", settings.posterLocation],
     ["f12PosterQuote", settings.posterQuote],
     ["f12PosterTheme", settings.posterTheme || "sunset"],
     ["f12PosterColor", settings.posterColor || "#ffffff"]
    ].forEach(function (pair) {
      var el = $(pair[0]); if (el) el.value = pair[1];
    });
    fillDistricts();
  }
  function bindName(id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener("input", function () {
      settings.name = this.value.slice(0, 100);
      ["f12Name", "f12CertName", "f12RecapName"].forEach(function (x) {
        if (x !== id && $(x)) $(x).value = settings.name;
      });
      saveSettings(); renderAll();
    });
  }
  safeInit(null, function () {
  bindName("f12Name"); bindName("f12CertName"); bindName("f12RecapName");
  if ($("f12District")) $("f12District").addEventListener("change", function () {
    settings.district = this.value; saveSettings();
  });
  if ($("f12CertDate")) $("f12CertDate").addEventListener("change", function () {
    settings.certDate = this.value; saveSettings(); renderCertificate();
  });
  if ($("f12RecapYear")) $("f12RecapYear").addEventListener("input", function () {
    settings.recapYear = this.value.slice(0, 4); saveSettings(); renderRecap();
  });
  [["f12PosterPlace", "posterPlace"], ["f12PosterLocation", "posterLocation"],
   ["f12PosterQuote", "posterQuote"]].forEach(function (pair) {
    if (!$(pair[0])) return;
    $(pair[0]).addEventListener("input", function () {
      settings[pair[1]] = this.value.slice(0, 200);
      saveSettings(); renderPoster();
    });
  });
  if ($("f12PosterTheme")) $("f12PosterTheme").addEventListener("change", function () {
    settings.posterTheme = this.value; saveSettings(); renderPoster();
  });
  if ($("f12PosterColor")) $("f12PosterColor").addEventListener("input", function () {
    settings.posterColor = this.value; saveSettings(); renderPoster();
  });
  if ($("f12PosterUpload")) $("f12PosterUpload").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var img = new Image();
    img.onload = function () {
      posterImg = img; renderPoster();
      $("f12PosterStatus").textContent = "✅ ছবি বসেছে — পোস্টার ডাউনলোড/শেয়ার করুন।";
    };
    img.onerror = function () {
      $("f12PosterStatus").textContent = "⚠️ ছবিটা পড়া যায়নি, অন্য ছবি দিন।";
    };
    img.src = URL.createObjectURL(f);
  });

  });
  /* ---------- বাটন ---------- */
  function loadBoard() {
    if (!window.VRGAuth || !window.VRGAuth.loadGradeBoard) return Promise.resolve();
    return window.VRGAuth.loadGradeBoard().then(function (rows) {
      if (Array.isArray(rows)) { board = rows; renderRank(); }
    }).catch(function () {});
  }
  safeInit("bangladesh-rank", function () {
  $("f12RankRefresh").addEventListener("click", function () {
    $("f12RankStatus").textContent = "🔄 র‍্যাংক আনা হচ্ছে…";
    loadBoard().then(function () {
      $("f12RankStatus").textContent = board
        ? "✅ র‍্যাংক হালনাগাদ হয়েছে।"
        : "⚠️ র‍্যাংক বোর্ড এখনো চালু হয়নি (Firebase নিয়ম Publish লাগবে) — গ্রেড-পয়েন্ট ঠিক আছে।";
    });
  });
  $("f12RankDownload").addEventListener("click", function () {
    renderRank();
    downloadCanvas($("f12RankCanvas"), "bangladesh-rank.png", $("f12RankStatus"));
  });
  $("f12RankCaption").addEventListener("click", function () {
    var st = stats(), rk = ranks();
    copyText("🇧🇩 আমার বাংলাদেশ র‍্যাংক: গ্রেড " + st.grade + ", " + bn1(st.points) +
      " পয়েন্ট, " + bn(st.places) + " জায়গা, " + bn(st.districts) + "/৬৪ জেলা" +
      (rk.total ? ", র‍্যাংক #" + bn(rk.total) : "") +
      "!\nনিজেরটা জানুন: https://vromonargolpo.com/smart-tools/bangladesh-rank\n" +
      "#ভ্রমণআরগল্প #বাংলাদেশর‍্যাংক #ভ্রমণগ্রেড", $("f12RankStatus"));
  });
  });
  safeInit("friend-challenge-card", function () {
  $("f12ChallengeSend").addEventListener("click", function () {
    var me = mePerson();
    var url = location.origin + location.pathname.replace(/\/en\//, "/") +
      "?f12challenge=" + encodeObj(me) + "#friend-challenge-card";
    shareOrCopy("⚔️ " + me.name + " তোমাকে ভ্রমণ চ্যালেঞ্জ পাঠিয়েছে! গ্রেড " + me.grade +
      ", " + bn1(me.points) + " পয়েন্ট। তুমি পারবে হারাতে?", url, $("f12ChallengeStatus"));
  });
  $("f12ChallengeDownload").addEventListener("click", function () {
    renderChallenge();
    downloadCanvas($("f12ChallengeCanvas"), "friend-challenge-card.png", $("f12ChallengeStatus"));
  });
  $("f12ChallengeCaption").addEventListener("click", function () {
    var me = mePerson();
    copyText("⚔️ ভ্রমণ চ্যালেঞ্জ! আমার গ্রেড " + me.grade + ", " + bn1(me.points) +
      " পয়েন্ট, " + bn(me.places) + " জায়গা। তুমি পারবে হারাতে?\n" +
      "https://vromonargolpo.com/smart-tools/friend-challenge-card\n" +
      "#ভ্রমণআরগল্প #ভ্রমণচ্যালেঞ্জ", $("f12ChallengeStatus"));
  });
  });
  safeInit("district-certificate", function () {
  $("f12CertDownload").addEventListener("click", function () {
    renderCertificate();
    downloadCanvas($("f12CertCanvas"), "64-district-certificate.png", $("f12CertStatus"));
  });
  $("f12CertCaption").addEventListener("click", function () {
    var st = stats();
    copyText(st.districts >= 64
      ? "🏅 বাংলাদেশের ৬৪ জেলাই ঘোরা শেষ! গ্রেড " + st.grade + ", " + bn1(st.points) +
        " পয়েন্ট।\nhttps://vromonargolpo.com/smart-tools/district-certificate\n#ভ্রমণআরগল্প #৬৪জেলা"
      : "🏅 ৬৪ জেলার পথে: " + bn(st.districts) + "/৬৪ জেলা, গ্রেড " + st.grade + "!\n" +
        "https://vromonargolpo.com/smart-tools/district-certificate\n#ভ্রমণআরগল্প #৬৪জেলা",
      $("f12CertStatus"));
  });
  });
  safeInit("travel-year-recap", function () {
  $("f12RecapDownload").addEventListener("click", function () {
    renderRecap();
    downloadCanvas($("f12RecapCanvas"), "travel-year-recap.png", $("f12RecapStatus"));
  });
  $("f12RecapCaption").addEventListener("click", function () {
    var year = settings.recapYear || dhakaToday().slice(0, 4);
    var r = recapStats(year);
    copyText("📅 আমার ভ্রমণ " + bn(year) + ": " + bn(r.places.length) + " নতুন জায়গা, " +
      bn(r.districts) + " জেলা, +" + bn1(r.points) + " পয়েন্ট!\n" +
      "https://vromonargolpo.com/smart-tools/travel-year-recap\n#ভ্রমণআরগল্প #ভ্রমণরিক্যাপ",
      $("f12RecapStatus"));
  });
  });
  safeInit("photo-poster", function () {
  $("f12PosterDownload").addEventListener("click", function () {
    renderPoster();
    downloadCanvas($("f12PosterCanvas"), "travel-poster.png", $("f12PosterStatus"));
  });
  $("f12PosterCaption").addEventListener("click", function () {
    copyText("🖼️ " + (settings.posterPlace.trim() || "আমার ভ্রমণ") + " — " +
      (settings.posterQuote.trim() || "ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি") + "\n" +
      "নিজের পোস্টার বানান: https://vromonargolpo.com/smart-tools/photo-poster\n" +
      "#ভ্রমণআরগল্প #ভ্রমণপোস্টার", $("f12PosterStatus"));
  });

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
      if (window.VRGAuth.loadFuture12) {
        jobs.push(window.VRGAuth.loadFuture12().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applySettings(); renderAll(); loadBoard();
        var el = $("f12SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — গ্রেড অ্যাকাউন্ট থেকে এসেছে, সেটিং অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, applySettings);
  renderAll();
  safeInit("bangladesh-rank", function () { loadBoard(); });
  safeInit(null, pullAccount);
})();
