/* Future16 — আমার সেরা ছবি।
   সর্বোচ্চ ৪টি নিজের ছবি থেকে সেরা বাছাই, রেটিং ও বন্ধুদের ভোট।
   নিজের ছবি ফোনেই থাকে; জায়গা-ক্যাপশন-রেটিং-ভোট লগইন থাকলে
   অ্যাকাউন্টে (future16Json), না থাকলে ব্রাউজারে সেভ।
   বন্ধুর ভোট লিংকে ছবি যায় না — শুধু জায়গা/ক্যাপশনের তালিকা যায়;
   বন্ধু বেছে ফেরত লিংক পাঠালে ভোট যোগ হয়। কার্ডে মেইন লোগো
   হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("my-best-photo")) return;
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
  var BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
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
  function dhakaMonth() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
  }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    if (!m) return "তারিখ ঠিক হয়নি";
    return MONTHS[Math.max(0, Math.min(11, +m[2] - 1))] + " " + bn(m[1]);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।";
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
  function encodePayload(obj) {
    var raw = unescape(encodeURIComponent(JSON.stringify(obj)));
    return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePayload(text) {
    try {
      var raw = atob(String(text || "").replace(/-/g, "+").replace(/_/g, "/"));
      return JSON.parse(decodeURIComponent(escape(raw)));
    } catch (e) { return null; }
  }

  var DEFAULTS = [
    { slug: "coxs-bazar-sea-beach", caption: "সমুদ্রের ধারে সেরা বিকেল" },
    { slug: "saint-martin-island", caption: "নীল পানির দ্বীপে একদিন" },
    { slug: "sreemangal-tea-garden", caption: "চা বাগানের সবুজে হারিয়ে" },
    { slug: "jaflong-sylhet", caption: "পাহাড় আর নদীর মিলন" }
  ];
  var state = {
    selected: 0, votedFor: -1, name: "", month: dhakaMonth(),
    voteIds: [],
    candidates: DEFAULTS.map(function (d) {
      return { slug: d.slug, label: "", district: "", caption: d.caption,
               votes: 0, rating: 0 };
    })
  };
  var accountName = "";
  var uploads = [null, null, null, null]; // {img, url} — শুধু এই ফোনে

  function placeOf(c) { return BY_SLUG[c.slug] || {}; }
  function labelOf(c) {
    return (c.label || "").trim() || placeOf(c).name || "বাংলাদেশ";
  }
  function districtOf(c) {
    return (c.district || "").trim() || placeOf(c).district || "";
  }
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.candidates) && raw.candidates.length) {
      state.candidates = raw.candidates.slice(0, 4).map(function (x, i) {
        x = (x && typeof x === "object") ? x : {};
        return {
          slug: BY_SLUG[x.slug] ? x.slug : DEFAULTS[i % 4].slug,
          label: String(x.label || "").slice(0, 100),
          district: String(x.district || "").slice(0, 60),
          caption: String(x.caption || DEFAULTS[i % 4].caption).slice(0, 160),
          votes: Math.max(0, Math.min(100000, Math.round(Number(x.votes) || 0))),
          rating: Math.max(0, Math.min(5, Math.round(Number(x.rating) || 0)))
        };
      });
      while (state.candidates.length < 4) {
        var d = DEFAULTS[state.candidates.length];
        state.candidates.push({ slug: d.slug, label: "", district: "",
          caption: d.caption, votes: 0, rating: 0 });
      }
    }
    state.selected = Math.max(0, Math.min(3, Math.round(Number(raw.selected) || 0)));
    state.votedFor = (typeof raw.votedFor === "number" && raw.votedFor >= 0 && raw.votedFor <= 3)
      ? Math.round(raw.votedFor) : -1;
    state.name = String(raw.name || "").slice(0, 100);
    if (/^\d{4}-\d{2}$/.test(raw.month || "")) state.month = raw.month;
    state.voteIds = (Array.isArray(raw.voteIds) ? raw.voteIds : [])
      .filter(function (x) { return typeof x === "string" && /^[A-Za-z0-9-]{4,40}$/.test(x); })
      .slice(-200);
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future16") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future16", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture16) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f16SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture16(json)
        .then(function (ok) {
          var el = $("f16SaveNote");
          if (el) el.textContent = ok
            ? "☁️ জায়গা, ক্যাপশন, রেটিং ও ভোট আপনার অ্যাকাউন্টে সেভ আছে (ছবি ফোনেই থাকে)।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    if (state.name.trim()) return state.name.trim();
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ইমন";
  }
  function totalVotes() {
    return state.candidates.reduce(function (s, c) { return s + c.votes; }, 0);
  }
  function districtCount() {
    var seen = {};
    state.candidates.forEach(function (c) {
      var d = districtOf(c); if (d) seen[d] = true;
    });
    return Object.keys(seen).length;
  }
  function bestIndex() {
    var best = state.selected, top = -1;
    state.candidates.forEach(function (c, i) {
      if (c.votes > top) { top = c.votes; best = i; }
    });
    return top > 0 ? best : state.selected;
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
  function candidateImg(i, cb) {
    if (uploads[i] && uploads[i].img) return uploads[i].img;
    var src = placeOf(state.candidates[i]).img || (root() + "images/home-cover.jpg");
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
  function thumbSrc(i) {
    if (uploads[i] && uploads[i].url) return uploads[i].url;
    return placeOf(state.candidates[i]).img || (root() + "images/home-cover.jpg");
  }

  function drawCanvas() {
    var canvas = $("f16Canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var i = bestIndex(), c = state.candidates[i];
    /* সাদা হেডার — মেইন লোগো হুবহু, ডানে লিংক */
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

    var img = candidateImg(i, drawCanvas);
    if (img) coverDraw(ctx, img, 0, 190, W, H - 190);
    else {
      var bg = ctx.createLinearGradient(0, 190, W, H);
      bg.addColorStop(0, "#0d47a1"); bg.addColorStop(1, "#071426");
      ctx.fillStyle = bg; ctx.fillRect(0, 190, W, H - 190);
    }
    var shade = ctx.createLinearGradient(0, H * 0.52, 0, H);
    shade.addColorStop(0, "rgba(3,16,34,0)");
    shade.addColorStop(0.55, "rgba(3,16,34,.55)");
    shade.addColorStop(1, "rgba(3,16,34,.94)");
    ctx.fillStyle = shade; ctx.fillRect(0, 190, W, H - 190);

    /* জায়গার পিল (বামে) ও সোনালি সেরা ব্যাজ (ডানে) */
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var pill = "📍 " + labelOf(c);
    fitFont(ctx, pill, 520, 36, "900", "'Hind Siliguri',sans-serif");
    var pw = Math.min(580, ctx.measureText(pill).width + 56);
    ctx.fillStyle = "rgba(255,255,255,.94)";
    roundRect(ctx, 52, 232, pw, 68, 34); ctx.fill();
    ctx.fillStyle = "#0b2a52"; ctx.textAlign = "center";
    ctx.fillText(pill, 52 + pw / 2, 278);
    var badge = "🏆 সেরা ছবি";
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
    ctx.fillText(monthLabel(state.month) +
      (districtOf(c) ? " · " + districtOf(c) : ""), W / 2, 880);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
    fitFont(ctx, c.caption || labelOf(c), W - 150, 80, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, c.caption || labelOf(c), W / 2, 968, W - 150, 96, 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 2);
    ctx.quadraticCurveTo(W / 2, y + 28, W / 2 + 90, y + 2); ctx.stroke();
    y += 70;
    ctx.fillStyle = "#eaf3ff"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ছবি: " + cardName(), W / 2, y);
    y += 66;
    var chips = ["❤️ ভোট " + bn(c.votes)];
    if (c.rating) chips.push("⭐ " + bn(c.rating) + "/৫");
    chips.push("🗺️ " + bn(districtCount()) + " জেলা");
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
    ctx.fillText("নিজের সেরা ছবি বাছুন — vromonargolpo", W / 2 - 42, H - 34);
    ctx.fillStyle = "#ffb74d"; ctx.textAlign = "left";
    ctx.fillText(".com", W / 2 + 352, H - 34);
    ctx.textAlign = "center";
  }

  /* ---------- রেন্ডার ---------- */
  function applyState() {
    var c = state.candidates[state.selected];
    var sel = $("f16Slug"); if (sel) sel.value = c.slug;
    [["f16Label", c.label], ["f16District", c.district],
     ["f16Caption", c.caption], ["f16Name", state.name],
     ["f16Month", state.month]].forEach(function (pair) {
      var el = $(pair[0]); if (el) el.value = pair[1];
    });
  }
  function render() {
    var box = $("f16Result");
    if (!box) return;
    var best = bestIndex();
    var thumbs = state.candidates.map(function (c, i) {
      var on = i === state.selected;
      return '<div class="f16-thumb' + (on ? " f16-thumb-on" : "") + '">' +
        '<button type="button" class="f16-thumb-pick" data-f16-pick="' + i +
        '" aria-pressed="' + on + '" aria-label="' + esc(labelOf(c)) + ' বাছুন">' +
        '<img src="' + esc(thumbSrc(i)) + '" alt="' + esc(labelOf(c)) + '" loading="lazy">' +
        (on ? '<span class="f16-tick" aria-hidden="true">✓</span>' : "") +
        (i === best && totalVotes() > 0 ? '<span class="f16-best-badge">🏆 সেরা</span>' : "") +
        "</button>" +
        '<div class="f16-thumb-meta"><b>' + esc(labelOf(c)) + "</b>" +
        "<small>" + esc(districtOf(c)) + " · ❤️ " + bn(c.votes) +
        (c.rating ? " · ⭐ " + bn(c.rating) + "/৫" : "") + "</small></div>" +
        '<button type="button" class="f16-vote-btn' +
        (state.votedFor === i ? " f16-vote-on" : "") + '" data-f16-vote="' + i + '">' +
        (state.votedFor === i ? "❤️ আপনার ভোট" : "🤍 ভোট দিন") + "</button></div>";
    }).join("");
    var c = state.candidates[state.selected];
    var stars = [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="f16-star' + (n <= c.rating ? " f16-star-on" : "") +
        '" data-f16-star="' + n + '" aria-label="' + bn(n) + ' স্টার" aria-pressed="' +
        (n <= c.rating) + '">★</button>';
    }).join("");
    var credit = uploads[state.selected]
      ? "নিজের ছবি — ফোনেই থাকে, সার্ভারে যায় না।"
      : (placeOf(c).credit || "");
    box.innerHTML =
      '<p class="f16-label">📸 ছবি বাছুন <small>(সর্বোচ্চ ৪টি নিজের ছবি আপলোড করা যাবে)</small></p>' +
      '<div class="f16-thumbs">' + thumbs + "</div>" +
      '<div class="f16-stats">' +
      "<div><b>❤️ " + bn(totalVotes()) + "</b><span>মোট ভোট</span></div>" +
      "<div><b>" + (c.rating ? "⭐ " + bn(c.rating) + "/৫" : "⭐ —") +
      "</b><span>বেছে নেওয়া ছবির রেটিং</span></div>" +
      "<div><b>🗺️ " + bn(districtCount()) + "</b><span>জেলার ছবি</span></div></div>" +
      '<div class="f16-rate"><span>বেছে নেওয়া ছবিকে রেটিং দিন:</span>' + stars + "</div>" +
      (credit ? '<p class="st-note">' + esc(credit) + "</p>" : "") +
      '<ol class="f16-steps"><li><b>১</b> ছবি বাছুন</li><li><b>২</b> সেরা করুন</li>' +
      "<li><b>৩</b> কার্ড শেয়ার করুন</li></ol>";
    box.querySelectorAll("[data-f16-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selected = Number(btn.getAttribute("data-f16-pick"));
        saveState(); applyState(); render();
      });
    });
    box.querySelectorAll("[data-f16-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-f16-vote"));
        if (state.votedFor === i) {
          state.candidates[i].votes = Math.max(0, state.candidates[i].votes - 1);
          state.votedFor = -1;
        } else {
          if (state.votedFor >= 0) {
            state.candidates[state.votedFor].votes =
              Math.max(0, state.candidates[state.votedFor].votes - 1);
          }
          state.candidates[i].votes += 1;
          state.votedFor = i;
          state.selected = i;
        }
        saveState(); applyState(); render();
      });
    });
    box.querySelectorAll("[data-f16-star]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = Number(btn.getAttribute("data-f16-star"));
        var cur = state.candidates[state.selected];
        cur.rating = cur.rating === n ? 0 : n;
        saveState(); render();
      });
    });
    drawCanvas();
  }

  /* ---------- বন্ধুর ভোট লিংক ---------- */
  function voteLink() {
    var payload = {
      owner: cardName(), month: state.month,
      items: state.candidates.map(function (c) {
        return { label: labelOf(c), district: districtOf(c), caption: c.caption };
      })
    };
    return location.origin + location.pathname + "?bestVote=" +
      encodePayload(payload) + "#my-best-photo";
  }
  function handleIncoming() {
    var params = new URLSearchParams(location.search);
    var ret = params.get("bestVoteReturn");
    if (ret) {
      var data = decodePayload(ret);
      if (data && typeof data.choice === "number" && data.id) {
        if (state.voteIds.indexOf(data.id) >= 0) {
          $("f16Status").textContent = "ℹ️ এই ভোট আগেই যোগ হয়েছে।";
        } else {
          var idx = -1;
          state.candidates.forEach(function (c, i) {
            if (labelOf(c) === data.label) idx = i;
          });
          if (idx < 0 && data.choice >= 0 && data.choice <= 3) idx = data.choice;
          if (idx >= 0) {
            state.candidates[idx].votes += 1;
            state.voteIds.push(data.id);
            state.selected = idx;
            saveState();
            $("f16Status").textContent = "❤️ বন্ধুর ভোট যোগ হয়েছে — " +
              labelOf(state.candidates[idx]) + " এখন " +
              bn(state.candidates[idx].votes) + " ভোট।";
          }
        }
      }
      history.replaceState(null, "", location.pathname + "#my-best-photo");
      return;
    }
    var ask = params.get("bestVote");
    if (!ask) return;
    var payload = decodePayload(ask);
    if (!payload || !Array.isArray(payload.items) || !payload.items.length) return;
    var panel = $("f16FriendVote");
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = "<h3>❤️ " + esc(payload.owner || "বন্ধু") +
      "-এর সেরা ছবি কোনটা?</h3>" +
      "<p>একটা বেছে ভোট দিন — তারপর ফেরত লিংকটা বন্ধুকে পাঠালেই ভোট যোগ হবে। " +
      "ছবি লিংকে আসে না, জায়গা আর ক্যাপশন দেখে বাছুন।</p>" +
      '<div class="f16-friend-opts">' +
      payload.items.slice(0, 4).map(function (item, i) {
        return '<button type="button" class="f16-friend-opt" data-f16-friend="' + i + '">' +
          "<b>📍 " + esc(item.label || "জায়গা") + "</b>" +
          "<small>" + esc(item.district || "") +
          (item.caption ? " · " + esc(item.caption) : "") + "</small></button>";
      }).join("") + "</div>" +
      '<p class="st-status" id="f16FriendStatus" aria-live="polite"></p>';
    panel.querySelectorAll("[data-f16-friend]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-f16-friend"));
        var id = "v" + Date.now().toString(36) +
          Math.random().toString(36).slice(2, 8);
        var back = location.origin + location.pathname + "?bestVoteReturn=" +
          encodePayload({ choice: i, label: payload.items[i].label, id: id }) +
          "#my-best-photo";
        panel.querySelectorAll("[data-f16-friend]").forEach(function (b) {
          b.classList.toggle("f16-friend-on", b === btn);
        });
        var st = $("f16FriendStatus");
        if (navigator.share) {
          navigator.share({ title: "আমার ভোট", text: "আমার ভোট: " +
            (payload.items[i].label || "") + "\n" + back, url: back })
            .catch(function () { copyText(back, st); });
          if (st) st.textContent = "📤 ফেরত লিংক পাঠান — বন্ধু খুললেই ভোট যোগ হবে।";
        } else {
          copyText(back, st);
          if (st) st.textContent = "📋 ফেরত লিংক কপি হয়েছে — বন্ধুকে পাঠান, খুললেই ভোট যোগ হবে।";
        }
      });
    });
  }

  /* ---------- শুরু ও ইভেন্ট ---------- */
  var slugSel = $("f16Slug");
  if (slugSel) {
    slugSel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
        " (" + esc(p.district) + ")</option>";
    }).join("");
    slugSel.addEventListener("change", function () {
      state.candidates[state.selected].slug = this.value;
      saveState(); render();
    });
  }
  applyState(); render(); handleIncoming(); render();

  $("f16Upload").addEventListener("change", function () {
    var files = Array.prototype.slice.call(this.files || []).slice(0, 4);
    if (!files.length) return;
    var loaded = 0;
    files.forEach(function (file, i) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        uploads[i] = { img: img, url: url };
        if (++loaded === files.length) {
          state.selected = 0;
          saveState(); applyState(); render();
          $("f16Status").textContent = "📸 " + bn(files.length) +
            "টি নিজের ছবি বসেছে — ছবি ফোনেই থাকবে। এবার সেরাটা বাছুন।";
        }
      };
      img.onerror = function () { if (++loaded === files.length) render(); };
      img.src = url;
    });
    this.value = "";
  });
  [["f16Label", "label"], ["f16District", "district"], ["f16Caption", "caption"]]
    .forEach(function (pair) {
      var el = $(pair[0]); if (!el) return;
      el.addEventListener("input", function () {
        state.candidates[state.selected][pair[1]] = this.value.slice(0, 160);
        saveState(); render();
      });
    });
  $("f16Name").addEventListener("input", function () {
    state.name = this.value.slice(0, 100); saveState(); drawCanvas();
  });
  $("f16Month").addEventListener("input", function () {
    if (/^\d{4}-\d{2}$/.test(this.value)) state.month = this.value;
    saveState(); drawCanvas();
  });
  $("f16MakeBest").addEventListener("click", function () {
    var i = state.selected;
    if (state.votedFor !== i) {
      if (state.votedFor >= 0) {
        state.candidates[state.votedFor].votes =
          Math.max(0, state.candidates[state.votedFor].votes - 1);
      }
      state.candidates[i].votes += 1;
      state.votedFor = i;
    }
    saveState(); render();
    $("f16Status").textContent = "🏆 " + labelOf(state.candidates[i]) +
      " সেরা ছবি হয়েছে — এবার কার্ড শেয়ার করুন।";
  });
  $("f16VoteLink").addEventListener("click", function () {
    var link = voteLink();
    if (navigator.share) {
      navigator.share({ title: "আমার সেরা ছবি কোনটা?",
        text: "আমার ৪টি ছবির মধ্যে সেরা কোনটা? ভোট দিন:\n" + link, url: link })
        .catch(function () { copyText(link, $("f16Status")); });
      $("f16Status").textContent = "📤 ভোটের লিংক পাঠান — বন্ধু বেছে ফেরত লিংক পাঠালে ভোট যোগ হবে।";
    } else {
      copyText(link, $("f16Status"));
      $("f16Status").textContent = "📋 ভোটের লিংক কপি হয়েছে — বন্ধুদের পাঠান।";
    }
  });
  $("f16Download").addEventListener("click", function () {
    drawCanvas();
    downloadCanvas($("f16Canvas"), "my-best-photo-card.png", $("f16Status"));
  });
  $("f16CaptionCopy").addEventListener("click", function () {
    var c = state.candidates[bestIndex()];
    copyText("🏆 আমার সেরা ছবি: " + labelOf(c) +
      (districtOf(c) ? " (" + districtOf(c) + ")" : "") + "\n" +
      (c.caption || "") + "\n❤️ ভোট " + bn(c.votes) +
      (c.rating ? " · ⭐ " + bn(c.rating) + "/৫" : "") +
      "\nনিজের সেরা ছবি বাছুন: https://vromonargolpo.com/smart-tools/my-best-photo" +
      "\n#ভ্রমণআরগল্প #আমারসেরাছবি", $("f16Status"));
  });

  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadFuture16) {
        jobs.push(window.VRGAuth.loadFuture16().then(function (json) {
          if (json) { try { cleanState(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applyState(); render();
        var el = $("f16SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — জায়গা, ক্যাপশন, রেটিং ও ভোট অ্যাকাউন্টেও সেভ হবে (ছবি ফোনেই থাকে)।";
      });
    })();
  }
  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  pullAccount();
})();
