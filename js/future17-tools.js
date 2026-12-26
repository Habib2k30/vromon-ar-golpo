/* Future17 — সপ্তাহের সেরা গল্প।
   এই সপ্তাহের (সোমবার–রবিবার) নিজের ও বন্ধুদের আসল গল্প থেকে
   ভোট, রেটিং ও পড়ার হিসাব মিলিয়ে সেরা গল্প বাছাই হয়।
   বানানো গল্প/ভোট দেখানো হয় না: গল্প আসে ভ্রমণ গল্প টুল থেকে,
   নিজে যোগ করে, অথবা বন্ধুর পাঠানো লিংক থেকে। বন্ধুর ভোট
   ফেরত লিংকে আসে। লেখা লগইন থাকলে অ্যাকাউন্টে (future17Json),
   না থাকলে ব্রাউজারে সেভ; নিজের ছবি ফোনেই থাকে।
   কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("weekly-best-story")) return;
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
    return p.district !== "বান্দরবান" && String(p.name).indexOf("সাজেক") < 0;
  });
  var BY_SLUG = {}, BY_NAME = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; BY_NAME[p.name] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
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
  function dhakaDate(offset) {
    return new Date(Date.now() + 6 * 3600 * 1000 + (offset || 0) * 86400000)
      .toISOString().slice(0, 10);
  }
  function weekKeyOf(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) iso = dhakaDate(0);
    var d = new Date(iso + "T12:00:00Z");
    var shift = (d.getUTCDay() + 6) % 7; /* সোমবার = সপ্তাহের শুরু */
    d.setUTCDate(d.getUTCDate() - shift);
    return d.toISOString().slice(0, 10);
  }
  function addDays(iso, n) {
    var d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    return bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]);
  }
  var THIS_WEEK = weekKeyOf(dhakaDate(0));
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function shareOrCopy(text, url, el) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url })
        .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে।"; })
        .catch(function () {});
      return;
    }
    copyText(text + (url ? "\n" + url : ""), el);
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
  function encodePayload(obj) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePayload(text) {
    try {
      return JSON.parse(decodeURIComponent(escape(
        atob(String(text || "").replace(/-/g, "+").replace(/_/g, "/")))));
    } catch (e) { return null; }
  }
  function newId(prefix) {
    return prefix + Date.now().toString(36) +
      Math.random().toString(36).slice(2, 7);
  }

  var state = { entries: [], votedId: "", voteIds: [], readIds: [],
                ratings: {}, name: "" };
  var accountName = "";
  var uploadImg = null; /* নিজের ছবি — শুধু এই ফোনে */
  var openId = "";

  function cleanEntry(x) {
    x = (x && typeof x === "object") ? x : {};
    var date = /^\d{4}-\d{2}-\d{2}$/.test(x.date || "") ? x.date : dhakaDate(0);
    return {
      id: /^[A-Za-z0-9-]{4,40}$/.test(x.id || "") ? x.id : newId("w"),
      title: String(x.title || "").slice(0, 140),
      place: String(x.place || "বাংলাদেশ").slice(0, 120),
      district: String(x.district || "").slice(0, 60),
      slug: BY_SLUG[x.slug] ? x.slug : "",
      author: String(x.author || "").slice(0, 100),
      date: date, week: weekKeyOf(date),
      text: String(x.text || "").slice(0, 900),
      votes: Math.max(0, Math.min(100000, Math.round(Number(x.votes) || 0))),
      ratingSum: Math.max(0, Math.min(500000, Math.round(Number(x.ratingSum) || 0))),
      ratingCount: Math.max(0, Math.min(100000, Math.round(Number(x.ratingCount) || 0))),
      reads: Math.max(0, Math.min(1000000, Math.round(Number(x.reads) || 0))),
      own: x.own === true
    };
  }
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.entries)) {
      var seen = {};
      state.entries = raw.entries.map(cleanEntry).filter(function (e) {
        if (!e.title || seen[e.id]) return false;
        seen[e.id] = 1; return true;
      }).slice(0, 12);
    }
    state.votedId = typeof raw.votedId === "string" ? raw.votedId.slice(0, 40) : "";
    state.voteIds = (Array.isArray(raw.voteIds) ? raw.voteIds : [])
      .filter(function (x) { return typeof x === "string" && /^[A-Za-z0-9-]{4,40}$/.test(x); })
      .slice(-200);
    state.readIds = (Array.isArray(raw.readIds) ? raw.readIds : [])
      .filter(function (x) { return typeof x === "string"; }).slice(-100);
    state.ratings = {};
    if (raw.ratings && typeof raw.ratings === "object") {
      Object.keys(raw.ratings).slice(0, 50).forEach(function (k) {
        var v = Math.round(Number(raw.ratings[k]) || 0);
        if (v >= 1 && v <= 5) state.ratings[k.slice(0, 40)] = v;
      });
    }
    state.name = String(raw.name || "").slice(0, 100);
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future17") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future17", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture17) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f17SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture17(json)
        .then(function (ok) {
          var el = $("f17SaveNote");
          if (el) el.textContent = ok
            ? "☁️ গল্প, ভোট ও রেটিং আপনার অ্যাকাউন্টে সেভ আছে (ছবি ফোনেই থাকে)।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 600);
  }
  function loadAccount() {
    var u = currentUser();
    if (u && u.displayName) accountName = String(u.displayName).slice(0, 100);
    if (!window.VRGAuth || !window.VRGAuth.loadFuture17) return;
    window.VRGAuth.loadFuture17().then(function (json) {
      if (!json) { saveState(); return; }
      try {
        var before = JSON.stringify(state.entries.map(function (e) { return e.id; }));
        cleanState(JSON.parse(json));
        try { localStorage.setItem("vrg-future17", JSON.stringify(state)); } catch (e) {}
        if (JSON.stringify(state.entries.map(function (e) { return e.id; })) !== before ||
            state.entries.length) { applyState(); render(); }
      } catch (e) {}
    }).catch(function () {});
  }

  function weekEntries() {
    return state.entries.filter(function (e) { return e.week === THIS_WEEK; });
  }
  function avgRating(e) {
    return e.ratingCount ? e.ratingSum / e.ratingCount : 0;
  }
  function ranked() {
    return weekEntries().slice().sort(function (a, b) {
      return (b.votes - a.votes) || (avgRating(b) - avgRating(a)) ||
        (b.reads - a.reads) || (a.date < b.date ? -1 : 1);
    });
  }
  function best() {
    var r = ranked();
    return r.length ? r[0] : null;
  }
  function placeOf(e) {
    return (e && BY_SLUG[e.slug]) || (e && BY_NAME[e.place]) || {};
  }
  function authorOf(e) {
    return (e.author || "").trim() || (e.own ? (state.name || accountName) : "") ||
      "ভ্রমণপ্রেমী";
  }

  /* ---------- ক্যানভাস ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; drawCanvas(); };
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
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }
  var siteImgs = {}, siteImgLoading = {};
  function entryImg(e, cb) {
    if (uploadImg) return uploadImg;
    var src = placeOf(e).img || (root() + "images/home-cover.jpg");
    if (siteImgs[src]) return siteImgs[src];
    if (!siteImgLoading[src]) {
      siteImgLoading[src] = true;
      var img = new Image();
      img.onload = function () { siteImgs[src] = img; if (cb) cb(); };
      img.onerror = function () {
        var fb = new Image();
        fb.onload = function () { siteImgs[src] = fb; if (cb) cb(); };
        fb.src = root() + "images/home-cover.jpg";
      };
      img.src = src;
    }
    return null;
  }
  function drawCanvas() {
    var canvas = $("f17Canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var e = best() || { title: "এই সপ্তাহের সেরা গল্প", place: "বাংলাদেশ",
      district: "", author: "", date: dhakaDate(0), text: "গল্প যোগ করে ভোট নিন — সেরা গল্প এখানে আসবে।",
      votes: 0, ratingSum: 0, ratingCount: 0, reads: 0, slug: "", own: true };
    ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, W, 190);
    if (logoReady) {
      var lw = 330, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, 52, Math.max(10, (190 - lh) / 2), lw, lh);
    }
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 100);
    ctx.fillStyle = "#f57c00"; ctx.fillText(b, W - 52 - wb, 100);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 122);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 140, W - 52, 122); ctx.stroke();

    var img = entryImg(e, drawCanvas);
    if (img) coverDraw(ctx, img, 0, 190, W, H - 190);
    else {
      var bg = ctx.createLinearGradient(0, 190, W, H);
      bg.addColorStop(0, "#0d47a1"); bg.addColorStop(1, "#071426");
      ctx.fillStyle = bg; ctx.fillRect(0, 190, W, H - 190);
    }
    var shade = ctx.createLinearGradient(0, H * 0.44, 0, H);
    shade.addColorStop(0, "rgba(3,16,34,0)");
    shade.addColorStop(0.5, "rgba(3,16,34,.6)");
    shade.addColorStop(1, "rgba(3,16,34,.95)");
    ctx.fillStyle = shade; ctx.fillRect(0, 190, W, H - 190);

    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var pill = "📍 " + e.place;
    fitFont(ctx, pill, 500, 36, "900", "'Hind Siliguri',sans-serif");
    var pw = Math.min(560, ctx.measureText(pill).width + 56);
    ctx.fillStyle = "rgba(255,255,255,.94)";
    roundRect(ctx, 52, 232, pw, 68, 34); ctx.fill();
    ctx.fillStyle = "#0b2a52"; ctx.textAlign = "center";
    ctx.fillText(pill, 52 + pw / 2, 278);
    var badge = "🏆 সপ্তাহের সেরা";
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 56;
    var gold = ctx.createLinearGradient(W - 52 - bw, 232, W - 52, 300);
    gold.addColorStop(0, "#ffb300"); gold.addColorStop(1, "#f57c00");
    ctx.fillStyle = gold;
    roundRect(ctx, W - 52 - bw, 232, bw, 68, 34); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(badge, W - 52 - bw / 2, 278);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd180"; ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(e.date) + (e.district ? " · " + e.district : ""), W / 2, 760);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
    fitFont(ctx, e.title, W - 150, 76, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, e.title, W / 2, 848, W - 150, 92, 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 2);
    ctx.quadraticCurveTo(W / 2, y + 28, W / 2 + 90, y + 2); ctx.stroke();
    y += 64;
    ctx.fillStyle = "#eaf3ff"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    y = wrap(ctx, e.text, W / 2, y, W - 190, 50, 3);
    y += 16;
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("✍️ " + authorOf(e), W / 2, y);
    y += 66;
    var chips = ["❤️ ভোট " + bn(e.votes)];
    if (e.ratingCount) chips.push("⭐ " + bn(avgRating(e).toFixed(1)) + "/৫");
    chips.push("👀 পড়া " + bn(e.reads));
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var widths = chips.map(function (chip) { return ctx.measureText(chip).width + 52; });
    var totalW = widths.reduce(function (s, w) { return s + w; }, 0) + (chips.length - 1) * 18;
    var x = (W - totalW) / 2;
    chips.forEach(function (chip, k) {
      ctx.fillStyle = "rgba(255,255,255,.16)";
      roundRect(ctx, x, y - 44, widths[k], 62, 31); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fillText(chip, x + widths[k] / 2, y);
      x += widths[k] + 18;
    });
    ctx.fillStyle = "#ffffff"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের গল্প লিখুন — vromonargolpo", W / 2 - 42, H - 34);
    ctx.fillStyle = "#ffb74d"; ctx.textAlign = "left";
    ctx.fillText(".com", W / 2 + 352, H - 34);
    ctx.textAlign = "center";
  }

  /* ---------- রেন্ডার ---------- */
  function applyState() {
    var nameEl = $("f17Name");
    if (nameEl && !nameEl.value) nameEl.value = state.name || accountName || "";
    var dateEl = $("f17Date");
    if (dateEl && !dateEl.value) dateEl.value = dhakaDate(0);
  }
  function starsHtml(e) {
    var mine = state.ratings[e.id] || 0;
    return [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="f16-star' + (n <= mine ? " f16-star-on" : "") +
        '" data-f17-star="' + esc(e.id) + ":" + n + '" aria-label="' + bn(n) +
        ' স্টার" aria-pressed="' + (n <= mine) + '">★</button>';
    }).join("");
  }
  function render() {
    var box = $("f17Result");
    if (!box) return;
    var r = ranked();
    var weekLabel = prettyDate(THIS_WEEK) + " – " + prettyDate(addDays(THIS_WEEK, 6));
    var head = '<p class="f16-label">🏆 এই সপ্তাহের গল্প <small>(' + esc(weekLabel) +
      ' · সোমবার নতুন সপ্তাহ শুরু)</small></p>';
    if (!r.length) {
      box.innerHTML = head +
        '<div class="f17-empty"><b>এই সপ্তাহে এখনো কোনো গল্প নেই।</b>' +
        '<p>নিচে নিজের গল্প যোগ করুন, অথবা <a href="' + root() + 'smart-tools/travel-story">ভ্রমণ গল্প</a> টুলে লেখা গল্প আনুন। বন্ধুর গল্পের লিংক খুললেও এখানে যোগ হবে।</p></div>' +
        '<ol class="f16-steps"><li><b>১</b> গল্প লিখুন</li><li><b>২</b> ভোট দিন</li>' +
        '<li><b>৩</b> সেরা গল্প শেয়ার করুন</li></ol>';
      drawCanvas();
      return;
    }
    var top = r[0];
    var totalVotes = r.reduce(function (s, e) { return s + e.votes; }, 0);
    var html = head +
      '<div class="f17-best">' +
      '<span class="f17-best-badge">🏆 সপ্তাহের সেরা</span>' +
      '<h3>' + esc(top.title) + "</h3>" +
      '<p class="f17-meta">📍 ' + esc(top.place) +
      (top.district ? " · " + esc(top.district) : "") + " · ✍️ " +
      esc(authorOf(top)) + " · " + esc(prettyDate(top.date)) + "</p>" +
      '<p class="f17-text">' + esc(top.text) + "</p>" +
      '<div class="f16-stats">' +
      "<div><b>❤️ " + bn(top.votes) + "</b><span>সেরা গল্পের ভোট</span></div>" +
      "<div><b>" + (top.ratingCount ? "⭐ " + bn(avgRating(top).toFixed(1)) + "/৫" : "⭐ —") +
      "</b><span>রেটিং (" + bn(top.ratingCount) + " জন)</span></div>" +
      "<div><b>👀 " + bn(top.reads) + "</b><span>পড়া হয়েছে</span></div></div>" +
      '<p class="st-note">মোট ভোট ' + bn(totalVotes) + " · এই সপ্তাহে গল্প " +
      bn(r.length) + "টি · ভোট বেশি, তারপর রেটিং, তারপর পড়া — এই হিসাবে সেরা বাছা হয়।</p></div>";
    html += '<div class="f17-list">' + r.map(function (e, i) {
      var voted = state.votedId === e.id;
      var open = openId === e.id;
      return '<div class="f17-item' + (i === 0 ? " f17-item-best" : "") + '">' +
        '<div class="f17-rank">' + bn(i + 1) + "</div>" +
        '<div class="f17-body"><b>' + esc(e.title) + "</b>" +
        "<small>📍 " + esc(e.place) + " · ✍️ " + esc(authorOf(e)) + " · " +
        esc(prettyDate(e.date)) + " · ❤️ " + bn(e.votes) +
        (e.ratingCount ? " · ⭐ " + bn(avgRating(e).toFixed(1)) + "/৫" : "") +
        " · 👀 " + bn(e.reads) + "</small>" +
        (open ? '<p class="f17-text">' + esc(e.text) + "</p>" +
          '<div class="f16-rate"><span>রেটিং দিন:</span>' + starsHtml(e) + "</div>" : "") +
        '<div class="f17-actions">' +
        '<button type="button" class="st-btn" data-f17-read="' + esc(e.id) + '">' +
        (open ? "📖 বন্ধ করুন" : "📖 পড়ুন") + "</button>" +
        '<button type="button" class="f16-vote-btn' + (voted ? " f16-vote-on" : "") +
        '" data-f17-vote="' + esc(e.id) + '">' +
        (voted ? "❤️ আপনার ভোট" : "🤍 ভোট দিন") + "</button>" +
        (e.own ? '<button type="button" class="st-btn" data-f17-share="' + esc(e.id) +
          '">🔗 গল্পের লিংক পাঠান</button>' +
          '<button type="button" class="st-btn" data-f17-del="' + esc(e.id) +
          '">🗑️ মুছুন</button>' : "") +
        "</div></div></div>";
    }).join("") + "</div>" +
      '<ol class="f16-steps"><li><b>১</b> গল্প লিখুন</li><li><b>২</b> ভোট দিন</li>' +
      '<li><b>৩</b> সেরা গল্প শেয়ার করুন</li></ol>';
    box.innerHTML = html;
    box.querySelectorAll("[data-f17-read]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-f17-read");
        var e = state.entries.filter(function (x) { return x.id === id; })[0];
        if (openId === id) { openId = ""; render(); return; }
        openId = id;
        if (e && state.readIds.indexOf(id) < 0) {
          e.reads += 1; state.readIds.push(id); saveState();
        }
        render();
      });
    });
    box.querySelectorAll("[data-f17-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-f17-vote");
        state.entries.forEach(function (e) {
          if (e.id === state.votedId && e.id !== id)
            e.votes = Math.max(0, e.votes - 1);
          if (e.id === id)
            e.votes = state.votedId === id ? Math.max(0, e.votes - 1) : e.votes + 1;
        });
        state.votedId = state.votedId === id ? "" : id;
        saveState(); render();
      });
    });
    box.querySelectorAll("[data-f17-star]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-f17-star").split(":");
        var id = parts[0], n = Number(parts[1]);
        var e = state.entries.filter(function (x) { return x.id === id; })[0];
        if (!e) return;
        var old = state.ratings[id] || 0;
        if (old) e.ratingSum = Math.max(0, e.ratingSum - old);
        else e.ratingCount += 1;
        e.ratingSum += n;
        state.ratings[id] = n;
        saveState(); render();
      });
    });
    box.querySelectorAll("[data-f17-share]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var e = state.entries.filter(function (x) {
          return x.id === btn.getAttribute("data-f17-share");
        })[0];
        if (!e) return;
        var url = location.origin + location.pathname + "?storyAdd=" +
          encodePayload({ id: e.id, title: e.title, place: e.place,
            district: e.district, slug: e.slug, author: authorOf(e),
            date: e.date, text: e.text }) + "#weekly-best-story";
        shareOrCopy("✍️ আমার ভ্রমণ গল্প: " + e.title + " — " + e.place +
          "\nপড়ে ভোট দিন 👇", url, $("f17Status"));
      });
    });
    box.querySelectorAll("[data-f17-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-f17-del");
        state.entries = state.entries.filter(function (e) { return e.id !== id; });
        if (state.votedId === id) state.votedId = "";
        saveState(); render();
        $("f17Status").textContent = "🗑️ গল্প মুছে গেছে।";
      });
    });
    drawCanvas();
  }

  /* ---------- লিংক: বন্ধুর গল্প / ভোট ---------- */
  function handleIncoming() {
    var params = new URLSearchParams(location.search);
    var add = params.get("storyAdd");
    if (add) {
      var data = decodePayload(add);
      if (data && data.title) {
        var entry = cleanEntry(data);
        entry.own = false; entry.votes = 0;
        entry.ratingSum = 0; entry.ratingCount = 0; entry.reads = 0;
        if (!state.entries.some(function (e) { return e.id === entry.id; })) {
          state.entries.unshift(entry);
          state.entries = state.entries.slice(0, 12);
          saveState();
          $("f17Status").textContent = "✅ বন্ধুর গল্প যোগ হয়েছে — পড়ে ভোট দিন।";
        } else {
          $("f17Status").textContent = "ℹ️ এই গল্প আগেই যোগ আছে।";
        }
        openId = entry.id;
      }
    }
    var ret = params.get("storyVoteReturn");
    if (ret) {
      var rdata = decodePayload(ret);
      if (rdata && rdata.id && rdata.voteId) {
        if (state.voteIds.indexOf(rdata.voteId) >= 0) {
          $("f17Status").textContent = "ℹ️ এই ভোট আগেই যোগ হয়েছে।";
        } else {
          var target = state.entries.filter(function (e) {
            return e.id === rdata.id;
          })[0];
          if (target) {
            target.votes += 1;
            state.voteIds.push(rdata.voteId);
            saveState();
            $("f17Status").textContent = "❤️ বন্ধুর ভোট যোগ হয়েছে — “" +
              target.title + "” এখন " + bn(target.votes) + " ভোট।";
          } else {
            $("f17Status").textContent =
              "⚠️ ভোটের গল্পটা এই ফোনে নেই — আগে গল্পের লিংক খুলুন।";
          }
        }
      }
    }
    var ask = params.get("storyVoteAsk");
    if (ask) {
      var adata = decodePayload(ask);
      var panel = $("f17FriendVote");
      if (adata && Array.isArray(adata.items) && adata.items.length && panel) {
        panel.hidden = false;
        panel.innerHTML = "<h3>❤️ এই সপ্তাহের সেরা গল্পে ভোট দিন</h3>" +
          "<p>বন্ধু আপনার ভোট চেয়েছেন। পছন্দের গল্প বাছুন — ফেরত লিংক পাঠালেই ভোট যোগ হবে।</p>" +
          '<div class="f16-friend-opts">' + adata.items.slice(0, 12).map(function (it) {
            return '<button type="button" class="f16-friend-opt" data-f17-ask="' +
              esc(it.id) + '"><b>' + esc(it.title) + "</b><small>📍 " +
              esc(it.place) + " · ✍️ " + esc(it.author) + "</small></button>";
          }).join("") + "</div>" +
          '<p class="st-status" id="f17AskStatus" aria-live="polite"></p>';
        panel.querySelectorAll("[data-f17-ask]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            panel.querySelectorAll("[data-f17-ask]").forEach(function (b) {
              b.classList.toggle("f16-friend-on", b === btn);
            });
            var back = location.origin + location.pathname + "?storyVoteReturn=" +
              encodePayload({ id: btn.getAttribute("data-f17-ask"),
                voteId: newId("v") }) + "#weekly-best-story";
            shareOrCopy("❤️ সপ্তাহের সেরা গল্পে আমার ভোট — এই লিংক খুললেই ভোট যোগ হবে 👇",
              back, $("f17AskStatus"));
          });
        });
        panel.scrollIntoView({ behavior: "smooth" });
      }
    }
  }

  /* ---------- ফর্ম ---------- */
  function fillPlaces() {
    var sel = $("f17Slug");
    if (!sel) return;
    sel.innerHTML = '<option value="">জায়গা বাছুন (ছবির জন্য)</option>' +
      PLACES.map(function (p) {
        return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
          " (" + esc(p.district) + ")</option>";
      }).join("");
  }
  function importOwnStories() {
    var stories = [];
    try {
      var raw = JSON.parse(localStorage.getItem("vrg-future10") || "null");
      if (raw && Array.isArray(raw.stories)) stories = raw.stories;
    } catch (e) {}
    if (!stories.length) {
      $("f17Status").textContent =
        "ℹ️ ভ্রমণ গল্প টুলে সেভ করা গল্প এই ব্রাউজারে নেই — আগে সেখানে গল্প লিখে সেভ করুন, অথবা নিচে সরাসরি যোগ করুন।";
      return;
    }
    var added = 0;
    stories.forEach(function (s) {
      var entry = cleanEntry({ id: s.id, title: s.title, place: s.place,
        district: s.district, date: s.date, text: s.text,
        author: state.name || accountName, own: true });
      if (!entry.title) return;
      if (state.entries.some(function (e) { return e.id === entry.id; })) return;
      state.entries.unshift(entry); added++;
    });
    state.entries = state.entries.slice(0, 12);
    saveState(); render();
    $("f17Status").textContent = added
      ? "✅ " + bn(added) + "টি গল্প যোগ হয়েছে।" +
        (weekEntries().length ? "" : " (তারিখ এই সপ্তাহের বাইরে হলে সেরা গল্পের তালিকায় আসবে না।)")
      : "ℹ️ আপনার গল্পগুলো আগেই যোগ আছে।";
  }
  function init() {
    fillPlaces();
    applyState();
    render();
    handleIncoming();
    render();
    loadAccount();
    if (window.VRGAuth && window.VRGAuth.onUser) {
      window.VRGAuth.onUser(function () { loadAccount(); applyState(); render(); });
    }
    logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
    $("f17Slug").addEventListener("change", function () {
      var p = BY_SLUG[$("f17Slug").value];
      if (p) { $("f17Place").value = p.name; $("f17District").value = p.district; }
    });
    $("f17Upload").addEventListener("change", function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () { uploadImg = img; drawCanvas();
        $("f17Status").textContent = "🖼️ নিজের ছবি কার্ডে বসেছে (ফোনেই থাকে)।"; };
      img.src = URL.createObjectURL(file);
    });
    $("f17Import").addEventListener("click", importOwnStories);
    $("f17Add").addEventListener("click", function () {
      var title = $("f17Title").value.trim();
      var text = $("f17Text").value.trim();
      if (!title || !text) {
        $("f17Status").textContent = "⚠️ শিরোনাম আর গল্প দুটোই লিখুন।";
        return;
      }
      state.name = $("f17Name").value.trim().slice(0, 100);
      var entry = cleanEntry({
        id: newId("w"), title: title,
        place: $("f17Place").value.trim() || "বাংলাদেশ",
        district: $("f17District").value.trim(),
        slug: $("f17Slug").value, author: state.name || accountName,
        date: $("f17Date").value || dhakaDate(0), text: text, own: true
      });
      state.entries.unshift(entry);
      state.entries = state.entries.slice(0, 12);
      openId = entry.id;
      saveState(); render();
      $("f17Status").textContent = entry.week === THIS_WEEK
        ? "✅ গল্প এই সপ্তাহের তালিকায় যোগ হয়েছে — ভোটের লিংক বন্ধুদের পাঠান।"
        : "✅ গল্প সেভ হয়েছে, তবে তারিখ এই সপ্তাহের বাইরে বলে সেরা গল্পের তালিকায় নেই।";
    });
    $("f17VoteLink").addEventListener("click", function () {
      var r = ranked();
      if (!r.length) {
        $("f17Status").textContent = "⚠️ আগে এই সপ্তাহের গল্প যোগ করুন।";
        return;
      }
      var url = location.origin + location.pathname + "?storyVoteAsk=" +
        encodePayload({ week: THIS_WEEK, items: r.map(function (e) {
          return { id: e.id, title: e.title, place: e.place,
                   author: authorOf(e) };
        }) }) + "#weekly-best-story";
      shareOrCopy("🏆 এই সপ্তাহের সেরা ভ্রমণ গল্প কোনটা? ভোট দিন 👇",
        url, $("f17Status"));
    });
    $("f17Download").addEventListener("click", function () {
      if (!best()) {
        $("f17Status").textContent = "⚠️ আগে এই সপ্তাহের গল্প যোগ করুন।";
        return;
      }
      drawCanvas();
      downloadCanvas($("f17Canvas"), "soptaher-sera-golpo.png", $("f17Status"));
    });
    $("f17Caption").addEventListener("click", function () {
      var e = best();
      if (!e) {
        $("f17Status").textContent = "⚠️ আগে এই সপ্তাহের গল্প যোগ করুন।";
        return;
      }
      shareOrCopy("🏆 সপ্তাহের সেরা গল্প: " + e.title + " — " + e.place +
        "\n✍️ " + authorOf(e) + " · ❤️ " + bn(e.votes) + " ভোট" +
        "\n#ভ্রমণআরগল্প #সপ্তাহেরসেরাগল্প #ভ্রমণগল্প",
        "https://vromonargolpo.com/smart-tools/weekly-best-story", $("f17Status"));
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
