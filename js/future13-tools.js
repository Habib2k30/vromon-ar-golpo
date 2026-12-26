/* Future13 — ভ্রমণ মুড কার্ড, ভ্রমণ কুইজ লিগ (সাপ্তাহিক পোডিয়াম),
   আমার ম্যাপ পোস্টার (আসল ৬৪ জেলার সীমানা)।
   মুডের জায়গা/খরচ/সময় সাইটের নিজের গাইড ডেটা থেকে (আনুমানিক),
   লিগ quizScores বোর্ডের এই সপ্তাহের আসল স্কোর থেকে — বানানো নয়।
   ম্যাপে ঘোরা জেলা প্রোফাইল + ভ্রমণ গ্রেডের টিক থেকে।
   কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("travel-mood-card") && !$("travel-quiz-league") && !$("my-map-poster")) return;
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
  var PLACES = (window.SMART_TOOLS || {}).places || [];
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var WHERE = (window.WHERE_TODAY || {}).places || [];
  var GRADE_PLACES = (window.TRAVEL_GRADE || {}).places || [];
  var BY_SLUG = {}, WHERE_BY_SLUG = {}, GRADE_BY_SLUG = {}, DIST_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  WHERE.forEach(function (p) {
    var slug = String(p.url || "").replace(/^posts\//, "");
    if (slug) WHERE_BY_SLUG[slug] = p;
  });
  GRADE_PLACES.forEach(function (p) { GRADE_BY_SLUG[p.slug] = p; });
  DISTRICTS.forEach(function (d) { DIST_SLUG[d.name] = d.slug; });
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bnMoney(n) {
    return bn(Number(n || 0).toLocaleString("en-IN"));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaNow() { return new Date(Date.now() + 6 * 3600 * 1000); }
  function dhakaToday() { return dhakaNow().toISOString().slice(0, 10); }
  function prettyDate(iso) {
    try {
      return new Date(iso + "T12:00:00+06:00").toLocaleDateString("bn-BD",
        { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return bn(iso); }
  }
  function weekKey() {
    var d = dhakaNow(), day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day);
    return d.toISOString().slice(0, 10);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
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

  /* ---------- সেটিং (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var settings = { mood: "calm", moodIndex: 0, name: "", mapColor: "#f57c00" };
  var accountName = "";
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    if (["calm", "adventure", "family", "budget"].indexOf(raw.mood) >= 0) settings.mood = raw.mood;
    settings.moodIndex = Math.max(0, Math.min(20, Math.round(Number(raw.moodIndex) || 0)));
    if (typeof raw.name === "string") settings.name = raw.name.slice(0, 100);
    if (/^#[0-9a-fA-F]{6}$/.test(raw.mapColor || "")) settings.mapColor = raw.mapColor;
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future13") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future13", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture13) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 5000);
      if (!json) {
        var note = $("f13SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি।";
        return;
      }
      window.VRGAuth.saveFuture13(json)
        .then(function (ok) {
          var el = $("f13SaveNote");
          if (el) el.textContent = ok
            ? "☁️ মুড ও ম্যাপের সেটিং আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 সেটিং এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    var custom = settings.name.trim();
    if (custom) return custom;
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ভ্রমণপ্রেমী";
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
    while (size > 22) {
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
  function lightShell(ctx, W, H, title, sub) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#eef4fc"); g.addColorStop(1, "#dde9f7");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(13,71,161,.07)";
    [[90, 180, 170], [1010, 120, 210], [980, 1220, 190], [70, 1260, 150]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
    drawLogo(ctx, 52, 34, 330);
    ctx.textAlign = "right"; ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#f57c00";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, title, W - 140, 76, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 226);
    if (sub) {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(sub, W / 2, 284);
    }
  }
  function lightFoot(ctx, W, H, line) {
    ctx.textAlign = "center"; ctx.fillStyle = "#0d47a1";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প", W / 2, H - 76);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
    ctx.fillText(line || "নিজেরটা জানতে আসুন — vromonargolpo.com", W / 2, H - 28);
  }
  function statBox(ctx, x, y, w, value, label, dark) {
    roundRect(ctx, x, y, w, 150, 26);
    ctx.fillStyle = dark ? "rgba(255,255,255,.13)" : "#e6effa"; ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = dark ? "#fff" : "#0b2a52";
    fitFont(ctx, value, w - 24, 50, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(value, x + w / 2, y + 68);
    ctx.fillStyle = dark ? "#cfe4fb" : "#607d9b";
    ctx.font = "700 30px 'Hind Siliguri',sans-serif";
    ctx.fillText(label, x + w / 2, y + 116);
  }

  /* ---------- ১. ভ্রমণ মুড কার্ড ---------- */
  var MOODS = {
    calm: { label: "শান্ত", icon: "🌊", line: "সমুদ্রের ধারে একটা শান্ত দিন",
      slugs: ["coxs-bazar-sea-beach", "kuakata-sea-beach", "sreemangal-tea-garden"],
      tags: "সূর্যাস্ত | ধীরে ঘোরা" },
    adventure: { label: "রোমাঞ্চ", icon: "🧭", line: "নদী, বন আর দ্বীপের রোমাঞ্চ",
      slugs: ["tanguar-haor-sunamganj", "sundarbans-karamjal", "saint-martin-island"],
      tags: "নৌকা | প্রকৃতি | অভিযান" },
    family: { label: "পরিবার", icon: "👨‍👩‍👧", line: "পরিবার নিয়ে সহজ একটা দিন",
      slugs: ["ahsan-manzil", "lalbagh-fort", "patenga-sea-beach"],
      tags: "সহজ যাতায়াত | সবাই মিলে" },
    budget: { label: "বাজেট", icon: "💰", line: "কম খরচে সুন্দর একটা ঘোরাঘুরি",
      slugs: ["lalbagh-fort", "ahsan-manzil", "sreemangal-tea-garden"],
      tags: "কম খরচ | কাছের জায়গা" }
  };
  var moodImg = null, moodImgSlug = "";
  function moodPlace() {
    var mood = MOODS[settings.mood] || MOODS.calm;
    var list = mood.slugs.filter(function (s) { return BY_SLUG[s]; });
    if (!list.length) return null;
    var slug = list[settings.moodIndex % list.length];
    return { mood: mood, place: BY_SLUG[slug], where: WHERE_BY_SLUG[slug] || null, slug: slug };
  }
  function costText(where) {
    if (!where || !where.costMin) return "গাইডে দেখুন";
    return "প্রায় ৳" + bnMoney(where.costMin) + "–" + bnMoney(where.costMax || where.costMin);
  }
  function renderMood() {
    if (!$("travel-mood-card")) return;
    var cur = moodPlace();
    document.querySelectorAll(".f13-mood-btn").forEach(function (btn) {
      var on = btn.getAttribute("data-mood") === settings.mood;
      btn.classList.toggle("f13-mood-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (!cur) return;
    var p = cur.place, w = cur.where;
    var duration = w && w.duration ? w.duration : "গাইডে দেখুন";
    $("f13MoodResult").innerHTML =
      '<div class="f13-mood-hero">' +
      (p.img ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy">' : "") +
      '<span class="f13-mood-badge">আজকের মুড: ' + esc(cur.mood.label) + '</span>' +
      '<div class="f13-mood-hero-text"><b>' + esc(cur.mood.line) + '</b>' +
      '<span>' + esc(p.name) + ' · ' + esc(p.district) + ' | ' + esc(cur.mood.tags) + '</span></div></div>' +
      '<div class="f12-stats f13-stats3">' +
      '<div class="f12-stat"><b>' + esc(duration.split(";")[0]) + '</b><span>সময় লাগবে</span></div>' +
      '<div class="f12-stat"><b>' + esc(costText(w)) + '</b><span>জনপ্রতি আনুমানিক খরচ</span></div>' +
      '<div class="f12-stat"><b>' + esc(p.district) + '</b><span>জেলা</span></div></div>' +
      '<p class="st-note">খরচ ও সময় সাইটের গাইডের আনুমানিক হিসাব — যাওয়ার আগে গাইডে যাচাই করে নিন।' +
      (p.credit ? " ছবি: " + esc(p.credit) : "") + '</p>' +
      '<div class="st-actions"><a class="st-btn st-btn-blue" href="' + root() + 'posts/' +
      esc(cur.slug) + '">📖 ' + esc(p.name) + ' গাইড পড়ুন</a></div>';
    if (p.img && moodImgSlug !== cur.slug) {
      moodImgSlug = cur.slug; moodImg = null;
      var im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function () { if (moodImgSlug === cur.slug) { moodImg = im; drawMoodCanvas(); } };
      im.onerror = function () { if (moodImgSlug === cur.slug) { moodImg = null; drawMoodCanvas(); } };
      im.src = p.img;
    }
    drawMoodCanvas();
  }
  function drawMoodCanvas() {
    if (!$("f13MoodCanvas")) return;
    var cur = moodPlace(); if (!cur) return;
    var p = cur.place, w = cur.where;
    var c = $("f13MoodCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    lightShell(ctx, W, H, "ভ্রমণ মুড কার্ড", "আজ আপনার মন কেমন, সেই অনুযায়ী জায়গা");
    roundRect(ctx, 64, 330, W - 128, 820, 36);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.save();
    roundRect(ctx, 104, 380, W - 208, 470, 30); ctx.clip();
    if (moodImg && moodImg.naturalWidth) {
      var s = Math.max((W - 208) / moodImg.naturalWidth, 470 / moodImg.naturalHeight);
      ctx.drawImage(moodImg, 104 + ((W - 208) - moodImg.naturalWidth * s) / 2,
        380 + (470 - moodImg.naturalHeight * s) / 2,
        moodImg.naturalWidth * s, moodImg.naturalHeight * s);
    } else {
      var g = ctx.createLinearGradient(0, 380, 0, 850);
      g.addColorStop(0, "#42a5f5"); g.addColorStop(1, "#0d47a1");
      ctx.fillStyle = g; ctx.fillRect(104, 380, W - 208, 470);
    }
    var shade = ctx.createLinearGradient(0, 560, 0, 850);
    shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.78)");
    ctx.fillStyle = shade; ctx.fillRect(104, 380, W - 208, 470);
    ctx.restore();
    var badge = "আজকের মুড: " + cur.mood.label;
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 56;
    roundRect(ctx, 128, 404, bw, 62, 31);
    ctx.fillStyle = "#fff3e0"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#e65100";
    ctx.fillText(badge, 128 + bw / 2, 446);
    ctx.fillStyle = "#fff";
    fitFont(ctx, cur.mood.line, W - 280, 58, "800", "'Noto Serif Bengali',serif");
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12;
    ctx.fillText(cur.mood.line, W / 2, 752);
    ctx.fillStyle = "#ffe0b2"; ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(p.name + " · " + p.district + " | " + cur.mood.tags, W / 2, 806);
    ctx.shadowBlur = 0;
    statBox(ctx, 104, 890, 272, (w && w.duration ? w.duration.split(";")[0] : "গাইডে দেখুন"), "সময়", false);
    statBox(ctx, 404, 890, 272, costText(w), "জনপ্রতি আনুমানিক", false);
    statBox(ctx, 704, 890, 272, p.district, "জেলা", false);
    ctx.textAlign = "center"; ctx.fillStyle = "#33506e";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText(cardName() + " · " + prettyDate(dhakaToday()), W / 2, 1108);
    lightFoot(ctx, W, H, "মুড বাছুন, জায়গা পান — vromonargolpo.com");
  }

  /* ---------- ২. ভ্রমণ কুইজ লিগ ---------- */
  var league = { rows: [], mine: null, history: [], error: false, loaded: false };
  function nextFriday9pm() {
    var d = dhakaNow();
    var add = (5 - d.getUTCDay() + 7) % 7; // শুক্রবার = 5
    if (add === 0 && d.getUTCHours() >= 21) add = 7;
    d.setUTCDate(d.getUTCDate() + add);
    return d;
  }
  function avatarHtml(row, cls) {
    if (row.photo) return '<img class="' + cls + '" src="' + esc(row.photo) + '" alt="">';
    return '<span class="' + cls + ' f13-avatar-letter">' +
      esc(String(row.name || "ভ").trim().charAt(0) || "ভ") + '</span>';
  }
  function renderLeague() {
    var box = $("f13LeagueResult");
    if (!box) return;
    var wk = weekKey();
    var rows = league.rows.filter(function (r) { return r.weekKey === wk && r.weekScore > 0; })
      .sort(function (a, b) {
        return b.weekScore - a.weekScore || (b.bestStreak || 0) - (a.bestStreak || 0) ||
          (a.weekGames || 0) - (b.weekGames || 0);
      });
    var u = currentUser();
    var myRow = null, myRank = 0;
    rows.forEach(function (r, i) { if (u && r.uid === u.uid) { myRow = r; myRank = i + 1; } });
    var friday = nextFriday9pm();
    var fridayText = "শুক্রবার রাত ৯টা (" + prettyDate(friday.toISOString().slice(0, 10)) + ")";
    if (!league.loaded) {
      box.innerHTML = '<p class="st-status">লিগের তথ্য আসছে…</p>';
    } else if (league.error) {
      box.innerHTML = '<p class="st-note">লিগ বোর্ড এখনো চালু হয়নি — Firebase নিয়ম Publish হলে এই সপ্তাহের আসল স্কোর এখানে দেখা যাবে। ততক্ষণ <a href="' +
        root() + 'quiz">কুইজ খেলুন</a>, স্কোর অ্যাকাউন্টে সেভ থাকবে।</p>';
    } else if (!rows.length) {
      box.innerHTML = '<p class="st-note">এই সপ্তাহে এখনো কেউ লিগে স্কোর করেনি। <a href="' +
        root() + 'quiz">কুইজ খেলে</a> প্রথম পোডিয়ামে উঠুন! (লগইন করে খেলতে হবে, স্কোর নিজে নিজে লিগে যাবে।)</p>';
    } else {
      var top = rows.slice(0, 3);
      var order = [1, 0, 2]; // বামে ২, মাঝে ১, ডানে ৩
      var podium = '<div class="f13-podium"><span class="f13-league-badge">এই সপ্তাহের লিগ</span><div class="f13-podium-row">';
      order.forEach(function (idx) {
        var r = top[idx];
        if (!r) { podium += '<div class="f13-podium-slot"></div>'; return; }
        var mine = u && r.uid === u.uid;
        podium += '<div class="f13-podium-slot f13-rank-' + (idx + 1) + (mine ? " f13-mine" : "") + '">' +
          (idx === 0 ? '<div class="f13-crown">👑</div>' : "") +
          '<div class="f13-podium-avatar">' + avatarHtml(r, "f13-avatar") +
          '<span class="f13-rank-badge">' + bn(idx + 1) + '</span></div>' +
          (mine ? '<span class="f13-you-badge">আপনার অবস্থান</span>' : "") +
          '<b>' + esc(r.name) + '</b>' +
          '<span class="f13-points-pill">' + bn(r.weekScore) + ' পয়েন্ট</span></div>';
      });
      podium += '</div></div>';
      var strip = "";
      if (myRow) {
        strip = '<div class="f13-my-strip"><span><b class="f13-you">আপনি</b> ' +
          esc(myRow.name) + ' · ' + bn(myRank) + ' নম্বর</span><span>' +
          bn(myRow.weekScore) + 'টি সঠিক | ধারা ' + bn(myRow.bestStreak || 0) + '</span></div>';
      } else if (league.mine && league.mine.totalGames) {
        strip = '<div class="f13-my-strip"><span><b class="f13-you">আপনি</b> ' +
          esc(cardName()) + '</span><span>সেরা ' + bn(league.mine.best) + '/১০ · মোট ' +
          bn(league.mine.totalScore) + ' পয়েন্ট — এই সপ্তাহে খেললেই লিগে উঠবেন</span></div>';
      } else {
        strip = '<div class="f13-my-strip"><span><b class="f13-you">আপনি</b></span>' +
          '<span>লগইন করে কুইজ খেললেই লিগে নাম উঠবে</span></div>';
      }
      var max = rows[0].weekScore || 1;
      var rest = rows.slice(3, 10).map(function (r, i) {
        var mine = u && r.uid === u.uid;
        return '<div class="f13-league-row' + (mine ? " f13-mine-row" : "") + '">' +
          '<span class="f13-row-rank">' + bn(i + 4) + '</span>' + avatarHtml(r, "f13-avatar-sm") +
          '<span class="f13-row-main"><b>' + esc(r.name) + (mine ? " (আপনি)" : "") + '</b>' +
          '<span class="f13-row-bar"><i style="width:' +
          Math.max(4, Math.round(r.weekScore / max * 100)) + '%"></i></span></span>' +
          '<b class="f13-row-points">' + bn(r.weekScore) + '</b></div>';
      }).join("");
      box.innerHTML = podium + strip + rest +
        '<div class="f13-next-round"><span>পরের রাউন্ড<small>' + esc(fridayText) +
        '</small></span><a class="st-btn st-btn-main" href="' + root() +
        'quiz">🧠 কুইজ খেলুন</a></div>' +
        '<p class="st-note">পয়েন্ট = এই সপ্তাহে (সোমবার–রবিবার) কুইজে মোট সঠিক উত্তর। বানানো স্কোর দেখানো হয় না।</p>';
    }
    drawLeagueCanvas(rows, myRank, fridayText);
  }
  function drawLeagueCanvas(rows, myRank, fridayText) {
    var c = $("f13LeagueCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    lightShell(ctx, W, H, "ভ্রমণ কুইজ লিগ", "প্রতি সপ্তাহে বন্ধুদের সঙ্গে জ্ঞানের লড়াই");
    roundRect(ctx, 64, 330, W - 128, 830, 36);
    ctx.fillStyle = "#fff"; ctx.fill();
    roundRect(ctx, 104, 370, W - 208, 430, 30);
    var g = ctx.createLinearGradient(0, 370, 0, 800);
    g.addColorStop(0, "#0a2a5e"); g.addColorStop(1, "#06204a");
    ctx.fillStyle = g; ctx.fill();
    ctx.textAlign = "center";
    var badge = "এই সপ্তাহের লিগ";
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 64;
    roundRect(ctx, (W - bw) / 2, 398, bw, 62, 31);
    ctx.fillStyle = "#fff3e0"; ctx.fill();
    ctx.fillStyle = "#e65100"; ctx.fillText(badge, W / 2, 440);
    if (!rows.length) {
      ctx.fillStyle = "#fff";
      wrap(ctx, "এই সপ্তাহে এখনো কেউ স্কোর করেনি — কুইজ খেলে প্রথম পোডিয়ামে উঠুন!",
        W / 2, 590, W - 340, 56, 3);
    } else {
      var slots = [{ i: 1, x: 300, y: 590, r: 62, col: "#b0bec5", pill: "#90a4ae" },
                   { i: 0, x: 540, y: 552, r: 74, col: "#ffc107", pill: "#ffb300" },
                   { i: 2, x: 780, y: 590, r: 62, col: "#ff7043", pill: "#f4511e" }];
      var u = currentUser();
      slots.forEach(function (s) {
        var r = rows[s.i]; if (!r) return;
        if (s.i === 0) {
          ctx.font = "64px sans-serif"; ctx.fillStyle = "#ffc107";
          ctx.fillText("👑", s.x, s.y - s.r - 18);
        }
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7);
        ctx.fillStyle = "#fff"; ctx.fill();
        ctx.lineWidth = 9; ctx.strokeStyle = s.col; ctx.stroke();
        ctx.fillStyle = "#0b2a52";
        ctx.font = "900 " + Math.round(s.r * 0.9) + "px 'Hind Siliguri',sans-serif";
        ctx.fillText(String(r.name || "ভ").trim().charAt(0) || "ভ", s.x, s.y + s.r * 0.34);
        ctx.beginPath(); ctx.arc(s.x + s.r - 6, s.y + s.r - 10, 26, 0, 7);
        ctx.fillStyle = s.col; ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "900 32px 'Hind Siliguri',sans-serif";
        ctx.fillText(bn(s.i + 1), s.x + s.r - 6, s.y + s.r + 2);
        if (u && r.uid === u.uid) {
          ctx.font = "800 27px 'Hind Siliguri',sans-serif";
          var yw = ctx.measureText("আপনার অবস্থান").width + 36;
          roundRect(ctx, s.x - yw / 2, s.y + s.r + 14, yw, 44, 22);
          ctx.fillStyle = "#fff"; ctx.fill();
          ctx.fillStyle = "#e65100"; ctx.fillText("আপনার অবস্থান", s.x, s.y + s.r + 45);
        }
        ctx.fillStyle = "#fff";
        fitFont(ctx, r.name, 250, 42, "800", "'Hind Siliguri',sans-serif");
        ctx.fillText(r.name, s.x, 730);
        var pill = bn(r.weekScore) + " পয়েন্ট";
        ctx.font = "900 34px 'Hind Siliguri',sans-serif";
        var pw = ctx.measureText(pill).width + 52;
        ctx.fillStyle = s.pill;
        roundRect(ctx, s.x - pw / 2, 740, pw, 52, 18); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(pill, s.x, 777);
      });
    }
    var y = 850;
    if (myRank) {
      roundRect(ctx, 104, y, W - 208, 76, 24);
      ctx.fillStyle = "#fff3e0"; ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = "#e65100";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText("আপনি", 140, y + 50);
      ctx.fillStyle = "#0b2a52";
      fitFont(ctx, cardName(), 430, 36, "800", "'Hind Siliguri',sans-serif");
      ctx.fillText(cardName(), 250, y + 50);
      ctx.textAlign = "right"; ctx.fillStyle = "#0d47a1";
      ctx.font = "800 34px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(myRank) + " নম্বর", W - 140, y + 50);
      y += 104;
    }
    rows.slice(3, myRank ? 5 : 6).forEach(function (r, i) {
      roundRect(ctx, 104, y, W - 208, 72, 22);
      ctx.fillStyle = "#eef4fc"; ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = "#f57c00";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(i + 4), 140, y + 48);
      ctx.fillStyle = "#0b2a52";
      fitFont(ctx, r.name, 520, 38, "800", "'Hind Siliguri',sans-serif");
      ctx.fillText(r.name, 205, y + 48);
      ctx.textAlign = "right"; ctx.fillStyle = "#0d47a1";
      ctx.font = "900 38px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(r.weekScore), W - 140, y + 48);
      y += 92;
    });
    ctx.textAlign = "center"; ctx.fillStyle = "#33506e";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText("পরের রাউন্ড: " + fridayText, W / 2, 1128);
    lightFoot(ctx, W, H, "লিগে উঠুন, বন্ধুদের চ্যালেঞ্জ পাঠান — vromonargolpo.com");
  }
  function loadLeague() {
    if (!$("travel-quiz-league")) return;
    if (!window.VRGAuth || !window.VRGAuth.loadQuiz) {
      league.loaded = true; league.error = true; renderLeague(); return;
    }
    window.VRGAuth.loadQuiz().then(function (d) {
      league.loaded = true;
      if (!d) { league.error = true; }
      else {
        league.rows = d.leaderboard || [];
        league.mine = d.mine || null;
        league.history = d.history || [];
        league.error = !!d.boardError;
      }
      renderLeague();
    }).catch(function () {
      league.loaded = true; league.error = true; renderLeague();
    });
  }

  /* ---------- ৩. আমার ম্যাপ পোস্টার ---------- */
  var gradeVisited = [];
  try {
    var g0 = JSON.parse(localStorage.getItem("vrg-travel-grade") || "null");
    if (g0 && Array.isArray(g0.visited)) gradeVisited = g0.visited;
  } catch (e) {}
  function visitedDistrictSlugs() {
    var set = {};
    try {
      (JSON.parse(localStorage.getItem("vrg-visited-districts") || "[]") || [])
        .forEach(function (s) { if (typeof s === "string") set[s] = true; });
    } catch (e) {}
    gradeVisited.forEach(function (slug) {
      var p = GRADE_BY_SLUG[slug];
      if (p && DIST_SLUG[p.district]) set[DIST_SLUG[p.district]] = true;
    });
    var valid = {};
    (window.BD_DISTRICTS || []).forEach(function (d) { valid[d.slug] = true; });
    return Object.keys(set).filter(function (s) { return valid[s]; });
  }
  function drawMap(ctx, x, y, w, visited, fill, empty) {
    var D = window.BD_DISTRICTS || [], P = window.BD_PATHS || {};
    if (!D.length || !window.Path2D) return;
    var s = w / 460;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    D.forEach(function (d) {
      if (!P[d.slug]) return;
      var path = new Path2D(P[d.slug]);
      ctx.fillStyle = visited.indexOf(d.slug) >= 0 ? fill : empty;
      ctx.fill(path);
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = 1.6 / s;
      ctx.stroke(path);
    });
    ctx.restore();
  }
  function renderMapPoster() {
    if (!$("my-map-poster")) return;
    var visited = visitedDistrictSlugs();
    var pct = Math.round(visited.length / 64 * 100);
    var names = (window.BD_DISTRICTS || [])
      .filter(function (d) { return visited.indexOf(d.slug) >= 0; })
      .map(function (d) { return d.name; });
    $("f13MapResult").innerHTML =
      '<div class="f12-stats f13-stats3">' +
      '<div class="f12-stat"><b>' + bn(visited.length) + '/৬৪</b><span>জেলা ঘোরা</span></div>' +
      '<div class="f12-stat"><b>' + bn(pct) + '%</b><span>বাংলাদেশ সম্পন্ন</span></div>' +
      '<div class="f12-stat"><b>' + bn(64 - visited.length) + 'টি</b><span>বাকি জেলা</span></div></div>' +
      '<div class="f12-progress"><i style="width:' + pct + '%"></i></div>' +
      (visited.length
        ? '<div class="f12-list">' + names.slice(0, 24).map(function (n) {
            return '<span>📍 ' + esc(n) + '</span>';
          }).join("") + (names.length > 24
            ? '<span>+' + bn(names.length - 24) + ' জেলা</span>' : "") + '</div>'
        : '<p class="st-note">এখনো ঘোরা জেলা টিক নেই — <a href="' + root() +
          'profile">প্রোফাইলে</a> বা <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> টিক দিলেই ম্যাপ রঙিন হবে।</p>');
    var c = $("f13MapCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    lightShell(ctx, W, H, "আমার ম্যাপ পোস্টার", "ঘোরা জেলাগুলো রঙে ভরে নিজের ম্যাপ বানান");
    roundRect(ctx, 64, 330, W - 128, 860, 36);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.strokeStyle = "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
    var mw = 400, mh = mw * 652 / 460;
    var mx = (W - mw) / 2, my = 356;
    drawMap(ctx, mx, my, mw, visited, settings.mapColor, "#cfdff2");
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    ctx.shadowColor = "rgba(255,255,255,.9)"; ctx.shadowBlur = 8;
    [["রংপুর", 150, 118], ["সিলেট", 392, 218], ["ঢাকা", 248, 338],
     ["খুলনা", 168, 512], ["কক্সবাজার", 398, 612]].forEach(function (l) {
      ctx.fillText(l[0], mx + l[1] * mw / 460, my + l[2] * mw / 460);
    });
    ctx.shadowBlur = 0;
    var name = cardName();
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    var nw = Math.min(W - 260, ctx.measureText(name).width + 84);
    roundRect(ctx, (W - nw) / 2, my + mh - 6, nw, 72, 36);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.fillStyle = "#fff";
    fitFont(ctx, name, nw - 56, 38, "800", "'Hind Siliguri',sans-serif");
    ctx.fillText(name, W / 2, my + mh + 42);
    statBox(ctx, 104, 1020, 272, bn(visited.length) + "/৬৪", "জেলা ঘোরা", false);
    statBox(ctx, 404, 1020, 272, bn(pct) + "%", "বাংলাদেশ সম্পন্ন", false);
    statBox(ctx, 704, 1020, 272, bn(64 - visited.length) + "টি", "বাকি জেলা", false);
    lightFoot(ctx, W, H, "ম্যাপ পোস্টার ডাউনলোড করে শেয়ার করুন — vromonargolpo.com");
  }

  function renderAll() {
    safeInit("travel-mood-card", renderMood);
    safeInit("travel-quiz-league", renderLeague);
    safeInit("my-map-poster", renderMapPoster);
  }
  function applySettings() {
    if ($("f13Name")) $("f13Name").value = settings.name;
    if ($("f13MapName")) $("f13MapName").value = settings.name;
    if ($("f13MapColor")) $("f13MapColor").value = settings.mapColor;
  }

  /* ---------- ইভেন্ট ---------- */
  safeInit("travel-mood-card", function () {
  document.querySelectorAll(".f13-mood-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      settings.mood = btn.getAttribute("data-mood");
      settings.moodIndex = 0;
      saveSettings(); renderMood();
    });
  });
  $("f13MoodNext").addEventListener("click", function () {
    settings.moodIndex = (settings.moodIndex + 1) % 3;
    saveSettings(); renderMood();
  });
  $("f13Name").addEventListener("input", function () {
    settings.name = this.value.slice(0, 100);
    if ($("f13MapName")) $("f13MapName").value = settings.name;
    saveSettings(); drawMoodCanvas(); renderMapPoster();
  });
  if ($("f13MapName")) $("f13MapName").addEventListener("input", function () {
    settings.name = this.value.slice(0, 100);
    if ($("f13Name")) $("f13Name").value = settings.name;
    saveSettings(); drawMoodCanvas(); renderMapPoster();
  });
  if ($("f13MapColor")) $("f13MapColor").addEventListener("input", function () {
    settings.mapColor = this.value;
    saveSettings(); renderMapPoster();
  });
  $("f13MoodDownload").addEventListener("click", function () {
    drawMoodCanvas();
    downloadCanvas($("f13MoodCanvas"), "travel-mood-card.png", $("f13MoodStatus"));
  });
  $("f13MoodCaption").addEventListener("click", function () {
    var cur = moodPlace(); if (!cur) return;
    copyText(cur.mood.icon + " আজকের মুড: " + cur.mood.label + " — " + cur.place.name +
      ", " + cur.place.district + "। " + cur.mood.line + "।\n" +
      "নিজের মুড কার্ড বানান: https://vromonargolpo.com/smart-tools/travel-mood-card\n" +
      "#ভ্রমণআরগল্প #ভ্রমণমুড", $("f13MoodStatus"));
  });
  });
  safeInit("travel-quiz-league", function () {
  $("f13LeagueRefresh").addEventListener("click", function () {
    league.loaded = false; renderLeague(); loadLeague();
  });
  $("f13LeagueDownload").addEventListener("click", function () {
    renderLeague();
    downloadCanvas($("f13LeagueCanvas"), "travel-quiz-league.png", $("f13LeagueStatus"));
  });
  $("f13LeagueCaption").addEventListener("click", function () {
    copyText("🧠 ভ্রমণ কুইজ লিগ — এই সপ্তাহে পোডিয়ামে কে? কুইজ খেলে লিগে ওঠো!\n" +
      "https://vromonargolpo.com/smart-tools/travel-quiz-league\n" +
      "#ভ্রমণআরগল্প #ভ্রমণকুইজ", $("f13LeagueStatus"));
  });
  });
  safeInit("my-map-poster", function () {
  if ($("f13MapName") && !$("travel-mood-card"))
    $("f13MapName").addEventListener("input", function () {
      settings.name = this.value.slice(0, 100);
      saveSettings(); renderMapPoster();
    });
  if ($("f13MapColor") && !$("travel-mood-card"))
    $("f13MapColor").addEventListener("input", function () {
      settings.mapColor = this.value;
      saveSettings(); renderMapPoster();
    });
  $("f13MapDownload").addEventListener("click", function () {
    renderMapPoster();
    downloadCanvas($("f13MapCanvas"), "my-map-poster.png", $("f13MapStatus"));
  });
  $("f13MapCaption").addEventListener("click", function () {
    var visited = visitedDistrictSlugs();
    copyText("🗺️ আমার বাংলাদেশ ম্যাপ: " + bn(visited.length) + "/৬৪ জেলা ঘোরা (" +
      bn(Math.round(visited.length / 64 * 100)) + "%)!\n" +
      "নিজের ম্যাপ পোস্টার বানান: https://vromonargolpo.com/smart-tools/my-map-poster\n" +
      "#ভ্রমণআরগল্প #৬৪জেলা", $("f13MapStatus"));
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
          if (g && Array.isArray(g.visited) && g.visited.length) gradeVisited = g.visited;
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture13) {
        jobs.push(window.VRGAuth.loadFuture13().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applySettings(); renderAll(); loadLeague();
        var el = $("f13SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — মুড ও ম্যাপের সেটিং অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, applySettings);
  renderAll();
  safeInit("travel-quiz-league", loadLeague);
  safeInit(null, pullAccount);
})();
