/* Future14 — ভ্রমণ উইশলিস্ট, ছবি ক্যাপশন কার্ড, জেলা কুইজ।
   জায়গা/ছবি/ক্রেডিট সাইটের নিজের গাইড ডেটা থেকে, খরচ আনুমানিক।
   উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর লগইন থাকলে
   অ্যাকাউন্টে (future14Json), না থাকলে ব্রাউজারে সেভ থাকে।
   নিজের ছবি ফোনেই থাকে। কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("travel-wishlist") && !$("photo-caption-card") && !$("district-quiz")) return;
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
  var WHERE = (window.WHERE_TODAY || {}).places || [];
  var BY_SLUG = {}, WHERE_BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  WHERE.forEach(function (p) {
    var slug = String(p.url || "").replace(/^posts\//, "");
    if (slug) WHERE_BY_SLUG[slug] = p;
  });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bnMoney(n) { return bn(Number(n || 0).toLocaleString("en-IN")); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaNow() { return new Date(Date.now() + 6 * 3600 * 1000); }
  function thisMonth() { return dhakaNow().toISOString().slice(0, 7); }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    if (!m) return "মাস ঠিক হয়নি";
    return MONTHS[Math.max(0, Math.min(11, +m[2] - 1))] + " " + bn(m[1]);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — ফেসবুকে পেস্ট করুন।";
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
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- সেভ (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var state = {
    wishlist: [],
    caption: { slug: "coxs-bazar-sea-beach", place: "", district: "", name: "",
               month: thisMonth(), idx: 0, seed: 0 },
    quiz: { best: 0, total: 0, correct: 0, bestStreak: 0 }
  };
  var accountName = "";
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.wishlist)) {
      state.wishlist = raw.wishlist.filter(function (w) {
        return w && BY_SLUG[w.slug];
      }).slice(0, 60).map(function (w) {
        return { slug: w.slug,
                 month: /^\d{4}-\d{2}$/.test(w.month || "") ? w.month : "",
                 budget: Math.max(0, Math.min(10000000, Math.round(Number(w.budget) || 0))),
                 done: w.done === true };
      });
    }
    if (raw.caption && typeof raw.caption === "object") {
      var c = raw.caption;
      if (BY_SLUG[c.slug]) state.caption.slug = c.slug;
      state.caption.place = String(c.place || "").slice(0, 100);
      state.caption.district = String(c.district || "").slice(0, 60);
      state.caption.name = String(c.name || "").slice(0, 100);
      if (/^\d{4}-\d{2}$/.test(c.month || "")) state.caption.month = c.month;
      state.caption.idx = Math.max(0, Math.min(20, Math.round(Number(c.idx) || 0)));
      state.caption.seed = Math.max(0, Math.min(9999, Math.round(Number(c.seed) || 0)));
    }
    if (raw.quiz && typeof raw.quiz === "object") {
      ["best", "total", "correct", "bestStreak"].forEach(function (k) {
        state.quiz[k] = Math.max(0, Math.min(1000000, Math.round(Number(raw.quiz[k]) || 0)));
      });
    }
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future14") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future14", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture14) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f14SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture14(json)
        .then(function (ok) {
          var el = $("f14SaveNote");
          if (el) el.textContent = ok
            ? "☁️ উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    if (state.caption.name.trim()) return state.caption.name.trim();
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ইমন";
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
    g.addColorStop(0, "#fff8ee"); g.addColorStop(1, "#e3eefb");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(13,71,161,.07)";
    [[90, 180, 170], [1010, 120, 210], [980, 1220, 190], [70, 1260, 150]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
    drawLogo(ctx, 52, 34, 330);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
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
    ctx.fillText(line || "নিজেরটা বানাতে আসুন — vromonargolpo.com", W / 2, H - 28);
  }
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  /* ---------- ১. ভ্রমণ উইশলিস্ট ---------- */
  function approxCost(slug) {
    var w = WHERE_BY_SLUG[slug];
    if (w && w.costMin) return { min: w.costMin, max: w.costMax || w.costMin };
    return null;
  }
  function wishCost(w) {
    if (w.budget) return { min: w.budget, max: w.budget, own: true };
    return approxCost(w.slug);
  }
  function renderWishlist() {
    var box = $("f14WishResult");
    if (!box) return;
    var list = state.wishlist;
    if (!list.length) {
      box.innerHTML = '<p class="st-note">এখনো কিছু যোগ হয়নি — উপরে জায়গা বেছে “উইশলিস্টে যোগ করুন” চাপুন। সাজেক বন্ধ ও বান্দরবানের নিষেধাজ্ঞার জায়গা তালিকায় রাখা হয়নি।</p>';
      drawWishCanvas();
      return;
    }
    var totalMin = 0, totalMax = 0, done = 0;
    var html = list.map(function (w, i) {
      var p = BY_SLUG[w.slug], c = wishCost(w);
      if (w.done) done++;
      else if (c) { totalMin += c.min; totalMax += c.max; }
      var cost = c
        ? (c.own ? "নিজের বাজেট ৳" + bnMoney(c.min)
                 : "আনুমানিক ৳" + bnMoney(c.min) + (c.max > c.min ? "–" + bnMoney(c.max) : ""))
        : "খরচ গাইডে দেখুন";
      return '<div class="f14-wish-item' + (w.done ? " f14-wish-done" : "") + '">' +
        (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : "") +
        '<div class="f14-wish-main"><b>' + esc(p.name) + '</b>' +
        '<span>📍 ' + esc(p.district) + " · 🗓️ " + esc(monthLabel(w.month)) + "</span>" +
        '<span class="f14-wish-cost">💰 ' + esc(cost) + "</span>" +
        (p.credit ? '<small>' + esc(p.credit) + "</small>" : "") + "</div>" +
        '<div class="f14-wish-actions">' +
        '<a class="st-btn" href="' + root() + "posts/" + esc(p.slug) + '">গাইড</a>' +
        '<button type="button" class="st-btn" data-wish-done="' + i + '">' +
          (w.done ? "↩️ বাকি" : "✅ ঘোরা হয়েছে") + "</button>" +
        '<button type="button" class="st-btn" data-wish-del="' + i + '" aria-label="মুছুন">🗑️</button>' +
        "</div></div>";
    }).join("");
    box.innerHTML =
      '<div class="f14-stats">' +
      "<div><b>" + bn(list.length) + "টি</b><span>মোট জায়গা</span></div>" +
      "<div><b>" + bn(done) + "টি</b><span>ঘোরা হয়েছে</span></div>" +
      "<div><b>৳" + bnMoney(totalMin) + (totalMax > totalMin ? "–" + bnMoney(totalMax) : "") +
      "</b><span>বাকিগুলোর আনুমানিক মোট</span></div></div>" + html +
      '<p class="st-note">খরচ সাইটের গাইডের আনুমানিক হিসাব (ঢাকা থেকে জনপ্রতি) — যাওয়ার আগে যাচাই করুন।</p>';
    box.querySelectorAll("[data-wish-done]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var w = state.wishlist[+btn.getAttribute("data-wish-done")];
        if (w) { w.done = !w.done; saveState(); renderWishlist(); }
      });
    });
    box.querySelectorAll("[data-wish-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.wishlist.splice(+btn.getAttribute("data-wish-del"), 1);
        saveState(); renderWishlist();
      });
    });
    drawWishCanvas();
  }
  function drawWishCanvas() {
    var canvas = $("f14WishCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = 1080, H = 1350;
    lightShell(ctx, W, H, "আমার ভ্রমণ উইশলিস্ট", "যেখানে যেতে চাই — মাস ও আনুমানিক খরচসহ");
    var list = state.wishlist.slice(0, 5);
    var y = 350;
    if (!list.length) {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 40px 'Hind Siliguri',sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("এখনো জায়গা যোগ হয়নি", W / 2, 640);
    }
    list.forEach(function (w, i) {
      var p = BY_SLUG[w.slug], c = wishCost(w);
      roundRect(ctx, 80, y, W - 160, 140, 28);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(150, y + 70, 36, 0, 7);
      ctx.fillStyle = w.done ? "#2e7d32" : "#f57c00"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = "900 40px 'Hind Siliguri',sans-serif";
      ctx.fillText(w.done ? "✓" : bn(i + 1), 150, y + 84);
      ctx.textAlign = "left"; ctx.fillStyle = "#0b2a52";
      fitFont(ctx, p.name, W - 430, 44, "800", "'Noto Serif Bengali',serif");
      ctx.fillText(p.name, 215, y + 62);
      ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
      ctx.fillText(p.district + " · " + monthLabel(w.month), 215, y + 112);
      ctx.textAlign = "right"; ctx.fillStyle = "#e65100";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(c ? "৳" + bnMoney(c.min) + (c.max > c.min ? "+" : "") : "গাইডে", W - 115, y + 84);
      y += 162;
    });
    if (state.wishlist.length > 5) {
      ctx.textAlign = "center"; ctx.fillStyle = "#607d9b";
      ctx.font = "700 34px 'Hind Siliguri',sans-serif";
      ctx.fillText("আরও " + bn(state.wishlist.length - 5) + "টি জায়গা তালিকায় আছে", W / 2, y + 20);
    }
    lightFoot(ctx, W, H, "নিজের উইশলিস্ট বানাতে আসুন — vromonargolpo.com");
  }

  /* ---------- ২. ছবি ক্যাপশন কার্ড ---------- */
  var captionImg = null, captionImgKey = "";
  function captionPlace() {
    var p = BY_SLUG[state.caption.slug] || PLACES[0] || {};
    return {
      place: state.caption.place.trim() || p.name || "বাংলাদেশ",
      district: state.caption.district.trim() || p.district || "",
      img: p.img || "", credit: p.credit || "", slug: p.slug || ""
    };
  }
  function captionOptions() {
    var c = captionPlace(), place = c.place;
    var all = [
      place + " — মনটা আজ এখানেই রয়ে গেল।",
      "কিছু জায়গা ছবিতে নয়, মনে থেকে যায় — " + place + "।",
      place + "র হাওয়ায় আজ অন্যরকম শান্তি।",
      "আবার আসব — " + place + ", কথা দিলাম।",
      "ভ্রমণ মানে শুধু জায়গা নয়, গল্প জমানো — " + place + "।",
      place + " দেখে বুঝলাম, বাংলাদেশ কত সুন্দর!",
      "একটা দিন, একটা জায়গা, অনেক স্মৃতি — " + place + "।",
      place + " — যেখানে সময়টা ধীরে চলে।",
      "ছবিটা ছোট, স্মৃতিটা বড় — " + place + "।",
      "মন খারাপের ওষুধ? " + place + " ঘুরে আসা।",
      place + "র প্রতিটা কোণে নতুন গল্প।",
      "বাংলাদেশের বুকে আরেকটা ভালোবাসা — " + place + "।"
    ];
    var out = [];
    for (var i = 0; i < 3; i++) out.push(all[(state.caption.seed + i * 4) % all.length]);
    return out;
  }
  function captionHashtags() {
    var c = captionPlace();
    var tags = ["#ভ্রমণআরগল্প", "#বাংলাদেশভ্রমণ"];
    var placeTag = "#" + c.place.replace(/[\s\-–—,।]+/g, "");
    if (placeTag.length > 2) tags.push(placeTag);
    if (c.district) tags.push("#" + c.district.replace(/[\s\-–—,।]+/g, ""));
    tags.push("#travelbangladesh");
    return tags.filter(function (t, i) { return tags.indexOf(t) === i; });
  }
  function chosenCaption() {
    var opts = captionOptions();
    return opts[Math.min(state.caption.idx, opts.length - 1)] || opts[0];
  }
  function renderCaption() {
    var box = $("f14CaptionResult");
    if (!box) return;
    var opts = captionOptions();
    box.innerHTML =
      '<p class="f14-caption-label">পছন্দের ক্যাপশন বাছুন' +
      '<button type="button" class="st-btn f14-new-caption" id="f14CaptionNew">🔀 নতুন ক্যাপশন</button></p>' +
      opts.map(function (text, i) {
        var on = i === Math.min(state.caption.idx, opts.length - 1);
        return '<button type="button" class="f14-caption-opt' + (on ? " f14-caption-on" : "") +
          '" data-caption-idx="' + i + '" aria-pressed="' + on + '">' +
          "<span>" + esc(text) + "</span>" + (on ? "<b>✓</b>" : "") + "</button>";
      }).join("") +
      '<div class="f14-hashtags">' +
      captionHashtags().map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") +
      "</div>";
    box.querySelectorAll("[data-caption-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.caption.idx = +btn.getAttribute("data-caption-idx");
        saveState(); renderCaption();
      });
    });
    $("f14CaptionNew").addEventListener("click", function () {
      state.caption.seed = (state.caption.seed + 1) % 12;
      state.caption.idx = 0;
      saveState(); renderCaption();
    });
    loadCaptionImage();
  }
  function loadCaptionImage() {
    if (captionImg && captionImgKey === "upload") { drawCaptionCanvas(); return; }
    var c = captionPlace();
    var src = c.img || (root() + "images/home-cover.jpg");
    if (captionImgKey === src && captionImg) { drawCaptionCanvas(); return; }
    captionImgKey = src;
    var img = new Image();
    if (/^https?:/.test(src)) img.crossOrigin = "anonymous";
    img.onload = function () { captionImg = img; drawCaptionCanvas(); };
    img.onerror = function () {
      if (src.indexOf("home-cover") < 0) {
        captionImgKey = "";
        var fb = new Image();
        fb.onload = function () { captionImg = fb; captionImgKey = "fallback"; drawCaptionCanvas(); };
        fb.src = root() + "images/home-cover.jpg";
      } else drawCaptionCanvas();
    };
    img.src = src;
    drawCaptionCanvas();
  }
  function drawCaptionCanvas() {
    var canvas = $("f14CaptionCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = 1080, H = 1350;
    var c = captionPlace();
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#42a5f5"); g.addColorStop(1, "#0d47a1");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (captionImg) coverDraw(ctx, captionImg, 0, 0, W, H);
    g = ctx.createLinearGradient(0, H * 0.42, 0, H);
    g.addColorStop(0, "rgba(4,24,54,0)");
    g.addColorStop(0.55, "rgba(4,24,54,.55)");
    g.addColorStop(1, "rgba(4,24,54,.94)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, "rgba(255,255,255,.88)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 300);
    drawLogo(ctx, 52, 34, 330);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#f57c00";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
    // লোকেশন ও তারিখের পিল
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var loc = "📍 " + c.place;
    var lw = Math.min(W - 420, ctx.measureText(loc).width + 56);
    roundRect(ctx, 52, 196, lw, 68, 34);
    ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill();
    ctx.fillStyle = "#0b2a52"; ctx.textAlign = "center";
    fitFont(ctx, loc, lw - 40, 36, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(loc, 52 + lw / 2, 242);
    var date = monthLabel(state.caption.month);
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var dw = ctx.measureText(date).width + 56;
    roundRect(ctx, W - 52 - dw, 196, dw, 68, 34);
    ctx.fillStyle = "rgba(6,32,74,.88)"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(date, W - 52 - dw / 2, 242);
    // ক্যাপশন
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 16;
    fitFont(ctx, chosenCaption(), W - 170, 64, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, chosenCaption(), W / 2, H - 330, W - 170, 86, 3);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 6);
    ctx.quadraticCurveTo(W / 2, y + 28, W / 2 + 90, y + 6); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#ffe0b2";
    ctx.font = "800 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(c.place + (c.district ? ", " + c.district : "") + " | ছবি: " + cardName(),
      W / 2, y + 82);
    ctx.fillStyle = "#fff"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প · vromonargolpo.com", W / 2, H - 44);
  }

  /* ---------- ৩. জেলা কুইজ ---------- */
  var quiz = { round: 0, score: 0, streak: 0, current: null, options: [],
               answered: false, used: {} };
  function quizPool() {
    return PLACES.filter(function (p) { return p.img && p.district; });
  }
  function newQuizQuestion() {
    if (!$("district-quiz")) return;
    var pool = quizPool().filter(function (p) { return !quiz.used[p.slug]; });
    if (!pool.length) { quiz.used = {}; pool = quizPool(); }
    if (!pool.length) return;
    var place = pool[Math.floor(Math.random() * pool.length)];
    quiz.used[place.slug] = true;
    var districts = [];
    PLACES.forEach(function (p) {
      if (p.district !== place.district && districts.indexOf(p.district) < 0)
        districts.push(p.district);
    });
    var sameDiv = shuffle(districts.filter(function (d) {
      return PLACES.some(function (p) { return p.district === d && p.division === place.division; });
    }));
    var others = shuffle(districts.filter(function (d) { return sameDiv.indexOf(d) < 0; }));
    var wrong = sameDiv.slice(0, 2).concat(others).slice(0, 3);
    quiz.current = place;
    quiz.options = shuffle([place.district].concat(wrong));
    quiz.answered = false;
    renderQuiz();
  }
  function renderQuiz() {
    var box = $("f14QuizResult");
    if (!box || !quiz.current) return;
    var p = quiz.current;
    box.innerHTML =
      '<div class="f14-stats">' +
      "<div><b>" + bn(Math.min(quiz.round + 1, 10)) + "/১০</b><span>প্রশ্ন</span></div>" +
      "<div><b>" + bn(quiz.score) + "</b><span>এই রাউন্ডে সঠিক</span></div>" +
      "<div><b>🔥 " + bn(quiz.streak) + "</b><span>ধারা · সেরা স্কোর " + bn(state.quiz.best) + "/১০</span></div></div>" +
      '<figure class="f14-quiz-figure"><img src="' + esc(p.img) +
      '" alt="জেলা কুইজের ছবি — কোন জেলার জায়গা?" loading="lazy">' +
      (p.credit ? "<figcaption>" + esc(p.credit) + "</figcaption>" : "") + "</figure>" +
      '<p class="f14-quiz-q">ছবির জায়গাটি কোন জেলায়?</p>' +
      '<div class="f14-quiz-options">' +
      quiz.options.map(function (d, i) {
        return '<button type="button" class="f14-quiz-opt" data-quiz-opt="' + i + '">' +
          esc(["ক", "খ", "গ", "ঘ"][i] + ". " + d) + "</button>";
      }).join("") + "</div>" +
      '<div id="f14QuizAnswer" aria-live="polite"></div>';
    box.querySelectorAll("[data-quiz-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        answerQuiz(quiz.options[+btn.getAttribute("data-quiz-opt")], btn);
      });
    });
    drawQuizCanvas();
  }
  function answerQuiz(choice, btn) {
    if (quiz.answered || !quiz.current) return;
    quiz.answered = true;
    var p = quiz.current, right = choice === p.district;
    quiz.round++;
    state.quiz.total++;
    if (right) {
      quiz.score++; quiz.streak++; state.quiz.correct++;
      if (quiz.streak > state.quiz.bestStreak) state.quiz.bestStreak = quiz.streak;
    } else quiz.streak = 0;
    if (quiz.round >= 10 && quiz.score > state.quiz.best) state.quiz.best = quiz.score;
    saveState();
    var box = $("f14QuizResult");
    box.querySelectorAll("[data-quiz-opt]").forEach(function (b, i) {
      b.disabled = true;
      if (quiz.options[i] === p.district) b.classList.add("f14-quiz-right");
      else if (b === btn) b.classList.add("f14-quiz-wrong");
    });
    var finished = quiz.round >= 10;
    $("f14QuizAnswer").innerHTML =
      '<p class="f14-quiz-note">' + (right ? "✅ ঠিক হয়েছে! " : "❌ হয়নি। ") +
      "ছবিটি <b>" + esc(p.name) + "</b>, " + esc(p.district) + " জেলা। " +
      '<a href="' + root() + "posts/" + esc(p.slug) + '">গাইড পড়ুন →</a></p>' +
      (finished
        ? '<p class="f14-quiz-note">🏆 রাউন্ড শেষ — ১০টিতে <b>' + bn(quiz.score) +
          "টি</b> সঠিক। সেরা স্কোর " + bn(state.quiz.best) + "/১০।</p>"
        : "") +
      '<div class="st-actions"><button type="button" class="st-btn st-btn-main" id="f14QuizNext">' +
      (finished ? "🔁 আবার খেলুন" : "➡️ পরের প্রশ্ন") + "</button></div>";
    $("f14QuizNext").addEventListener("click", function () {
      if (quiz.round >= 10) { quiz.round = 0; quiz.score = 0; quiz.streak = 0; }
      newQuizQuestion();
    });
    drawQuizCanvas();
  }
  function drawQuizCanvas() {
    var canvas = $("f14QuizCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = 1080, H = 1350;
    lightShell(ctx, W, H, "জেলা কুইজ", "ছবি দেখে জেলা চিনুন — ১০ প্রশ্নের রাউন্ড");
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b2a52";
    ctx.font = "900 150px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(quiz.score) + "/১০", W / 2, 560);
    ctx.fillStyle = "#607d9b"; ctx.font = "800 42px 'Hind Siliguri',sans-serif";
    ctx.fillText(quiz.round >= 10 ? "এই রাউন্ডের স্কোর" : "এখন পর্যন্ত সঠিক", W / 2, 640);
    roundRect(ctx, 180, 720, W - 360, 34, 17);
    ctx.fillStyle = "#d7e6f7"; ctx.fill();
    if (quiz.score > 0) {
      roundRect(ctx, 180, 720, (W - 360) * quiz.score / 10, 34, 17);
      ctx.fillStyle = "#f57c00"; ctx.fill();
    }
    ctx.fillStyle = "#0b2a52"; ctx.font = "800 44px 'Hind Siliguri',sans-serif";
    ctx.fillText("সেরা স্কোর " + bn(state.quiz.best) + "/১০ · সেরা ধারা 🔥 " +
      bn(state.quiz.bestStreak), W / 2, 860);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 38px 'Hind Siliguri',sans-serif";
    ctx.fillText(cardName() + " · মোট " + bn(state.quiz.total) + "টি প্রশ্ন খেলেছেন", W / 2, 940);
    lightFoot(ctx, W, H, "নিজের স্কোর জানতে আসুন — vromonargolpo.com");
  }

  /* ---------- ফর্ম সাজানো ও ইভেন্ট ---------- */
  function fillPlaceSelect(sel, selected) {
    if (!sel) return;
    sel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '"' +
        (p.slug === selected ? " selected" : "") + ">" +
        esc(p.name + " (" + p.district + ")") + "</option>";
    }).join("");
  }
  function applyState() {
    fillPlaceSelect($("f14CaptionSlug"), state.caption.slug);
    if ($("f14CaptionPlace")) $("f14CaptionPlace").value = state.caption.place;
    if ($("f14CaptionDistrict")) $("f14CaptionDistrict").value = state.caption.district;
    if ($("f14CaptionName")) $("f14CaptionName").value = state.caption.name;
    if ($("f14CaptionMonth")) $("f14CaptionMonth").value = state.caption.month;
  }
  function renderAll() {
    safeInit("travel-wishlist", renderWishlist);
    safeInit("photo-caption-card", renderCaption);
    safeInit("district-quiz", drawQuizCanvas);
  }

  safeInit("travel-wishlist", function () {
    fillPlaceSelect($("f14WishSlug"), "coxs-bazar-sea-beach");
    if ($("f14WishMonth")) $("f14WishMonth").value = thisMonth();
  });
  safeInit(null, applyState);
  renderAll();
  safeInit("district-quiz", newQuizQuestion);

  safeInit("travel-wishlist", function () {
  $("f14WishAdd").addEventListener("click", function () {
    var slug = $("f14WishSlug").value;
    var status = $("f14WishStatus");
    if (!BY_SLUG[slug]) return;
    if (state.wishlist.some(function (w) { return w.slug === slug && !w.done; })) {
      status.textContent = "ℹ️ এই জায়গা ইতিমধ্যে উইশলিস্টে আছে।";
      return;
    }
    state.wishlist.push({
      slug: slug,
      month: $("f14WishMonth").value || "",
      budget: Math.max(0, Math.round(Number($("f14WishBudget").value) || 0)),
      done: false
    });
    saveState(); renderWishlist();
    status.textContent = "✅ " + BY_SLUG[slug].name + " উইশলিস্টে যোগ হয়েছে।";
  });
  $("f14WishDownload").addEventListener("click", function () {
    drawWishCanvas();
    downloadCanvas($("f14WishCanvas"), "travel-wishlist.png", $("f14WishStatus"));
  });
  $("f14WishCaption").addEventListener("click", function () {
    var lines = state.wishlist.map(function (w, i) {
      var p = BY_SLUG[w.slug], c = wishCost(w);
      return bn(i + 1) + ". " + p.name + " (" + p.district + ") — " +
        monthLabel(w.month) + (c ? ", আনুমানিক ৳" + bnMoney(c.min) : "") +
        (w.done ? " ✅" : "");
    });
    copyText("🧳 আমার ভ্রমণ উইশলিস্ট\n" + (lines.join("\n") || "এখনো খালি") +
      "\nনিজেরটা বানান: https://vromonargolpo.com/smart-tools/travel-wishlist\n" +
      "#ভ্রমণআরগল্প #উইশলিস্ট", $("f14WishStatus"));
  });

  });
  safeInit("photo-caption-card", function () {
  $("f14CaptionSlug").addEventListener("change", function () {
    state.caption.slug = this.value;
    state.caption.place = ""; state.caption.district = "";
    if ($("f14CaptionPlace")) $("f14CaptionPlace").value = "";
    if ($("f14CaptionDistrict")) $("f14CaptionDistrict").value = "";
    if (captionImgKey !== "upload") { captionImg = null; captionImgKey = ""; }
    saveState(); renderCaption();
  });
  [["f14CaptionPlace", "place"], ["f14CaptionDistrict", "district"],
   ["f14CaptionName", "name"], ["f14CaptionMonth", "month"]].forEach(function (pair) {
    var el = $(pair[0]);
    if (!el) return;
    el.addEventListener("input", function () {
      state.caption[pair[1]] = this.value.slice(0, 100);
      saveState(); renderCaption();
    });
  });
  $("f14CaptionUpload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      captionImg = img; captionImgKey = "upload";
      drawCaptionCanvas();
      $("f14CaptionStatus").textContent = "📸 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।";
    };
    img.onerror = function () {
      $("f14CaptionStatus").textContent = "⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।";
    };
    img.src = url;
  });
  $("f14CaptionDownload").addEventListener("click", function () {
    drawCaptionCanvas();
    downloadCanvas($("f14CaptionCanvas"), "photo-caption-card.png", $("f14CaptionStatus"));
  });
  $("f14CaptionCopy").addEventListener("click", function () {
    copyText(chosenCaption() + "\n" + captionHashtags().join(" ") +
      "\nhttps://vromonargolpo.com/smart-tools/photo-caption-card",
      $("f14CaptionStatus"));
  });

  });
  safeInit("district-quiz", function () {
  $("f14QuizDownload").addEventListener("click", function () {
    drawQuizCanvas();
    downloadCanvas($("f14QuizCanvas"), "district-quiz-score.png", $("f14QuizStatus"));
  });
  $("f14QuizCaption").addEventListener("click", function () {
    copyText("🧠 জেলা কুইজে আমার স্কোর " + bn(quiz.score) + "/১০! ছবি দেখে জেলা চিনতে পারো?\n" +
      "https://vromonargolpo.com/smart-tools/district-quiz\n#ভ্রমণআরগল্প #জেলাকুইজ",
      $("f14QuizStatus"));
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
      if (window.VRGAuth.loadFuture14) {
        jobs.push(window.VRGAuth.loadFuture14().then(function (json) {
          if (json) { try { cleanState(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applyState(); renderAll();
        var el = $("f14SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }
  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, pullAccount);
})();
