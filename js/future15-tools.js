/* Future15 — ভ্রমণ প্যাকিং লিস্ট ও আমার ট্রিপ কার্ড।
   স্টিকার ইচ্ছাকৃতভাবে যোগ করা হয়নি। প্যাকিংয়ের টিক ও ট্রিপ কার্ডের
   লেখা লগইন থাকলে অ্যাকাউন্টে (future15Json), না থাকলে ব্রাউজারে সেভ।
   নিজের ছবি ফোনেই থাকে; কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("packing-list") && !$("my-trip-card")) return;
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
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function dateLabel(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || "");
    if (!m) return "তারিখ ঠিক হয়নি";
    return bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, +m[2] - 1))] + " " + bn(m[1]);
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

  var PACKS = {
    sea: { label: "🌊 সমুদ্র", items: [
      ["ticket", "🎟️", "টিকিট ও পরিচয়পত্র"], ["clothes", "👕", "হালকা পোশাক ও বাড়তি জামা"],
      ["swim", "🩳", "গোসলের পোশাক"], ["towel", "🧺", "তোয়ালে ও পলিব্যাগ"],
      ["sunscreen", "🧴", "সানস্ক্রিন ও ময়েশ্চারাইজার"], ["sunglass", "🕶️", "সানগ্লাস ও টুপি"],
      ["sandal", "🩴", "স্যান্ডেল"], ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"],
      ["medicine", "💊", "প্রয়োজনীয় ওষুধ"], ["water", "💧", "পানির বোতল"],
      ["cash", "💵", "নগদ টাকা ও কার্ড"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]},
    hill: { label: "⛰️ পাহাড়", items: [
      ["ticket", "🎟️", "টিকিট ও পরিচয়পত্র"], ["shoe", "🥾", "হাঁটার জুতা"],
      ["jacket", "🧥", "হালকা জ্যাকেট"], ["raincoat", "☂️", "রেইনকোট / ছাতা"],
      ["torch", "🔦", "টর্চলাইট"], ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"],
      ["medicine", "💊", "প্রয়োজনীয় ওষুধ"], ["water", "💧", "পানির বোতল"],
      ["snack", "🍪", "শুকনো খাবার"], ["cash", "💵", "নগদ টাকা"],
      ["bag", "🎒", "ছোট ব্যাকপ্যাক"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]},
    city: { label: "🏙️ শহর", items: [
      ["ticket", "🎟️", "টিকিট ও পরিচয়পত্র"], ["clothes", "👕", "পরিষ্কার পোশাক"],
      ["shoe", "👟", "আরামদায়ক জুতা"], ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"],
      ["headphone", "🎧", "হেডফোন"], ["medicine", "💊", "প্রয়োজনীয় ওষুধ"],
      ["water", "💧", "পানির বোতল"], ["cash", "💵", "নগদ টাকা ও কার্ড"],
      ["umbrella", "☂️", "ছাতা"], ["toiletries", "🪥", "টুথব্রাশ ও প্রসাধনী"],
      ["bag", "👜", "ছোট ব্যাগ"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]},
    family: { label: "👨‍👩‍👧‍👦 পরিবার", items: [
      ["ticket", "🎟️", "সবার টিকিট ও পরিচয়পত্র"], ["clothes", "👕", "সবার বাড়তি পোশাক"],
      ["child", "🧸", "বাচ্চার প্রয়োজনীয় জিনিস"], ["medicine", "💊", "ওষুধ ও ফার্স্ট এইড"],
      ["snack", "🍪", "শুকনো খাবার"], ["water", "💧", "পানির বোতল"],
      ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"], ["towel", "🧺", "তোয়ালে ও টিস্যু"],
      ["cash", "💵", "নগদ টাকা ও কার্ড"], ["umbrella", "☂️", "ছাতা / রেইনকোট"],
      ["bag", "🎒", "ছোট ব্যাকপ্যাক"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]}
  };

  var state = {
    packing: { type: "sea", checked: {}, custom: [] },
    trip: { slug: "coxs-bazar-sea-beach", from: "ঢাকা", to: "", date: dhakaToday(),
            people: "", budget: 0, name: "", note: "" }
  };
  var accountName = "";
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (raw.packing && typeof raw.packing === "object") {
      if (PACKS[raw.packing.type]) state.packing.type = raw.packing.type;
      state.packing.checked = {};
      if (raw.packing.checked && typeof raw.packing.checked === "object") {
        Object.keys(raw.packing.checked).slice(0, 200).forEach(function (k) {
          if (/^[a-z0-9_-]{1,80}$/i.test(k) && raw.packing.checked[k] === true) {
            state.packing.checked[k] = true;
          }
        });
      }
      state.packing.custom = (Array.isArray(raw.packing.custom) ? raw.packing.custom : [])
        .slice(0, 40).map(function (x, i) {
          return { id: "custom-" + i + "-" + String((x && x.id) || i).replace(/[^a-z0-9-]/gi, "").slice(0, 30),
                   label: String((x && x.label) || "").trim().slice(0, 80) };
        }).filter(function (x) { return x.label; });
    }
    if (raw.trip && typeof raw.trip === "object") {
      var t = raw.trip;
      if (BY_SLUG[t.slug]) state.trip.slug = t.slug;
      state.trip.from = String(t.from || "ঢাকা").slice(0, 80);
      state.trip.to = String(t.to || "").slice(0, 100);
      if (/^\d{4}-\d{2}-\d{2}$/.test(t.date || "")) state.trip.date = t.date;
      state.trip.people = String(t.people || "").slice(0, 140);
      state.trip.budget = Math.max(0, Math.min(10000000, Math.round(Number(t.budget) || 0)));
      state.trip.name = String(t.name || "").slice(0, 100);
      state.trip.note = String(t.note || "").slice(0, 160);
    }
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future15") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future15", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture15) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f15SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture15(json)
        .then(function (ok) {
          var el = $("f15SaveNote");
          if (el) el.textContent = ok
            ? "☁️ প্যাকিংয়ের টিক ও ট্রিপ কার্ডের লেখা আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    if (state.trip.name.trim()) return state.trip.name.trim();
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ইমন";
  }

  /* ---------- ক্যানভাস ---------- */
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
  function brandTop(ctx, W, dark) {
    drawLogo(ctx, 52, 34, 330);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = dark ? "#ffffff" : "#0d47a1";
    ctx.shadowColor = dark ? "rgba(0,0,0,.45)" : "transparent";
    ctx.shadowBlur = dark ? 10 : 0;
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#ffb74d";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
  }
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  /* ---------- ১. প্যাকিং লিস্ট ---------- */
  function packItems() {
    var base = PACKS[state.packing.type].items.map(function (x) {
      return { id: state.packing.type + "-" + x[0], icon: x[1], label: x[2] };
    });
    return base.concat(state.packing.custom.map(function (x) {
      return { id: x.id, icon: "➕", label: x.label, custom: true };
    }));
  }
  function packProgress() {
    var items = packItems();
    var done = items.filter(function (x) { return state.packing.checked[x.id]; }).length;
    return { done: done, total: items.length,
             pct: items.length ? Math.round(done * 100 / items.length) : 0 };
  }
  function renderPacking() {
    var box = $("f15PackResult");
    if (!box) return;
    var p = packProgress();
    var buttons = Object.keys(PACKS).map(function (key) {
      return '<button type="button" class="f15-type-btn' +
        (key === state.packing.type ? " f15-type-on" : "") +
        '" data-pack-type="' + key + '" aria-pressed="' + (key === state.packing.type) + '">' +
        esc(PACKS[key].label) + "</button>";
    }).join("");
    var items = packItems().map(function (x) {
      var on = !!state.packing.checked[x.id];
      return '<label class="f15-pack-item' + (on ? " f15-pack-done" : "") + '">' +
        '<input type="checkbox" data-pack-id="' + esc(x.id) + '"' + (on ? " checked" : "") + ">" +
        '<span class="f15-pack-icon" aria-hidden="true">' + x.icon + "</span>" +
        "<span>" + esc(x.label) + "</span>" +
        (x.custom ? '<button type="button" class="f15-pack-del" data-pack-del="' +
          esc(x.id) + '" aria-label="মুছুন">✕</button>' : "") +
        "</label>";
    }).join("");
    box.innerHTML =
      '<div class="f15-type-btns" role="group" aria-label="ভ্রমণের ধরন বাছুন">' + buttons + "</div>" +
      '<div class="f15-progress-head"><b>গোছানো হয়েছে ' + bn(p.done) + "/" + bn(p.total) +
      '</b><span>' + bn(p.pct) + "%</span></div>" +
      '<div class="f15-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      p.pct + '"><span style="width:' + p.pct + '%"></span></div>' +
      (p.pct === 100 ? '<p class="f15-ready">🎉 সব গোছানো শেষ — এবার রওনা!</p>' : "") +
      '<div class="f15-pack-grid">' + items + "</div>";
    box.querySelectorAll("[data-pack-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.packing.type = btn.getAttribute("data-pack-type");
        saveState(); renderPacking();
      });
    });
    box.querySelectorAll("[data-pack-id]").forEach(function (input) {
      input.addEventListener("change", function () {
        var id = input.getAttribute("data-pack-id");
        if (input.checked) state.packing.checked[id] = true;
        else delete state.packing.checked[id];
        saveState(); renderPacking();
      });
    });
    box.querySelectorAll("[data-pack-del]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        var id = btn.getAttribute("data-pack-del");
        state.packing.custom = state.packing.custom.filter(function (x) { return x.id !== id; });
        delete state.packing.checked[id];
        saveState(); renderPacking();
      });
    });
    drawPackingCanvas();
  }
  function drawPackingCanvas() {
    var canvas = $("f15PackCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fff8ee"); g.addColorStop(1, "#e3eefb");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    brandTop(ctx, W, false);
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "800 76px 'Noto Serif Bengali',serif";
    ctx.fillText("ভ্রমণ প্যাকিং লিস্ট", W / 2, 226);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 38px 'Hind Siliguri',sans-serif";
    ctx.fillText(PACKS[state.packing.type].label + " ভ্রমণের জন্য", W / 2, 284);
    var p = packProgress();
    ctx.fillStyle = "#ffffff"; roundRect(ctx, 90, 330, W - 180, 150, 34); ctx.fill();
    ctx.strokeStyle = "#c9dcf2"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#0b2a52"; ctx.font = "900 54px 'Hind Siliguri',sans-serif";
    ctx.fillText("গোছানো " + bn(p.done) + "/" + bn(p.total) + " · " + bn(p.pct) + "%", W / 2, 405);
    ctx.fillStyle = "#dbe9f8"; roundRect(ctx, 150, 432, W - 300, 22, 11); ctx.fill();
    if (p.pct) {
      ctx.fillStyle = "#f57c00";
      roundRect(ctx, 150, 432, Math.max(22, (W - 300) * p.pct / 100), 22, 11); ctx.fill();
    }
    var items = packItems().slice(0, 12), y = 560;
    ctx.textAlign = "left";
    items.forEach(function (x, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var xx = col ? 560 : 100, yy = y + row * 88;
      var on = !!state.packing.checked[x.id];
      ctx.fillStyle = on ? "#e8f5e9" : "#ffffff";
      roundRect(ctx, xx, yy - 48, 420, 68, 20); ctx.fill();
      ctx.strokeStyle = on ? "#81c784" : "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = on ? "#2e7d32" : "#0b2a52";
      ctx.font = "800 32px 'Hind Siliguri',sans-serif";
      var label = (on ? "✓ " : "○ ") + x.label;
      fitFont(ctx, label, 380, 32, "800", "'Hind Siliguri',sans-serif");
      ctx.fillText(label, xx + 22, yy - 4);
    });
    ctx.textAlign = "center"; ctx.fillStyle = "#0d47a1";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প", W / 2, H - 76);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের লিস্ট বানান — vromonargolpo.com", W / 2, H - 28);
  }

  /* ---------- ২. আমার ট্রিপ কার্ড ---------- */
  var tripImg = null, tripImgKey = "";
  function tripPlace() { return BY_SLUG[state.trip.slug] || PLACES[0] || {}; }
  function tripCost() {
    if (state.trip.budget) return { text: "৳" + bnMoney(state.trip.budget), own: true };
    var w = WHERE_BY_SLUG[state.trip.slug];
    if (w && w.costMin) {
      return { text: "আনুমানিক ৳" + bnMoney(w.costMin) +
        (w.costMax && w.costMax !== w.costMin ? "–" + bnMoney(w.costMax) : "") };
    }
    return { text: "খরচ পরে ঠিক হবে" };
  }
  function renderTrip() {
    if (!$("my-trip-card")) return;
    var p = tripPlace(), box = $("f15TripResult");
    if (box) {
      box.innerHTML = '<div class="f15-trip-summary"><b>' +
        esc(state.trip.from || "ঢাকা") + " → " + esc(state.trip.to.trim() || p.name || "বাংলাদেশ") +
        "</b><span>📅 " + esc(dateLabel(state.trip.date)) + " · 💰 " + esc(tripCost().text) +
        (state.trip.people.trim() ? " · 👨‍👩‍👧‍👦 " + esc(state.trip.people.trim()) : "") +
        '</span>' + (p.slug ? '<a href="' + root() + "posts/" + esc(p.slug) +
          '">জায়গার গাইড দেখুন →</a>' : "") + "</div>";
    }
    if (tripImgKey === "upload" && tripImg) { drawTripCanvas(); return; }
    var src = p.img || (root() + "images/home-cover.jpg");
    if (tripImgKey === src && tripImg) { drawTripCanvas(); return; }
    tripImgKey = src;
    var img = new Image();
    img.onload = function () { tripImg = img; drawTripCanvas(); };
    img.onerror = function () {
      if (src.indexOf("home-cover") >= 0) { tripImg = null; drawTripCanvas(); return; }
      var fb = new Image();
      fb.onload = function () { tripImg = fb; tripImgKey = "fallback"; drawTripCanvas(); };
      fb.onerror = function () { tripImg = null; drawTripCanvas(); };
      fb.src = root() + "images/home-cover.jpg";
    };
    img.src = src;
  }
  function drawTripCanvas() {
    var canvas = $("f15TripCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var p = tripPlace();
    if (tripImg) coverDraw(ctx, tripImg, 0, 0, W, H);
    else {
      var bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#0d47a1"); bg.addColorStop(1, "#071426");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }
    var shade = ctx.createLinearGradient(0, H * 0.34, 0, H);
    shade.addColorStop(0, "rgba(3,16,34,0)");
    shade.addColorStop(0.55, "rgba(3,16,34,.58)");
    shade.addColorStop(1, "rgba(3,16,34,.94)");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(3,16,34,.34)"; ctx.fillRect(0, 0, W, 190);
    brandTop(ctx, W, true);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd180"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("✈️ আমার ট্রিপ", W / 2, 650);
    var route = (state.trip.from.trim() || "ঢাকা") + " → " +
      (state.trip.to.trim() || p.name || "বাংলাদেশ");
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
    fitFont(ctx, route, W - 130, 86, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, route, W / 2, 745, W - 130, 102, 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 4);
    ctx.quadraticCurveTo(W / 2, y + 30, W / 2 + 90, y + 4); ctx.stroke();
    y += 76;
    var chips = ["📅 " + dateLabel(state.trip.date), "💰 " + tripCost().text];
    if (state.trip.people.trim()) chips.push("👨‍👩‍👧‍👦 " + state.trip.people.trim());
    ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    chips.slice(0, 3).forEach(function (chip) {
      fitFont(ctx, chip, W - 220, 36, "800", "'Hind Siliguri',sans-serif");
      var w = Math.min(W - 150, ctx.measureText(chip).width + 64);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      roundRect(ctx, (W - w) / 2, y - 46, w, 66, 33); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fillText(chip, W / 2, y);
      y += 82;
    });
    if (state.trip.note.trim()) {
      ctx.fillStyle = "#eaf3ff"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      y = wrap(ctx, state.trip.note.trim(), W / 2, y + 8, W - 180, 50, 2);
    }
    ctx.fillStyle = "#ffd180"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণে: " + cardName(), W / 2, H - 92);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    ctx.fillText("vromonargolpo", W / 2 - 48, H - 38);
    ctx.fillStyle = "#ffb74d"; ctx.textAlign = "left";
    ctx.fillText(".com", W / 2 + 176, H - 38);
    ctx.textAlign = "center";
  }
  function applyState() {
    var sel = $("f15TripSlug");
    if (sel) sel.value = state.trip.slug;
    [["f15TripFrom", state.trip.from], ["f15TripTo", state.trip.to],
     ["f15TripDate", state.trip.date], ["f15TripPeople", state.trip.people],
     ["f15TripBudget", state.trip.budget || ""], ["f15TripName", state.trip.name],
     ["f15TripNote", state.trip.note]].forEach(function (pair) {
      var el = $(pair[0]); if (el) el.value = pair[1];
    });
  }
  function renderAll() {
    safeInit("packing-list", renderPacking);
    safeInit("my-trip-card", renderTrip);
  }

  /* ---------- শুরু ও ইভেন্ট ---------- */
  var slugSel = $("f15TripSlug");
  if (slugSel) {
    slugSel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
        " (" + esc(p.district) + ")</option>";
    }).join("");
    if (!BY_SLUG[state.trip.slug] && PLACES[0]) state.trip.slug = PLACES[0].slug;
    slugSel.addEventListener("change", function () {
      state.trip.slug = this.value;
      if (tripImgKey !== "upload") { tripImg = null; tripImgKey = ""; }
      saveState(); renderTrip();
    });
  }
  safeInit(null, applyState);
  renderAll();

  safeInit("packing-list", function () {
  $("f15PackAdd").addEventListener("click", function () {
    var input = $("f15PackCustom");
    var label = String(input.value || "").trim().slice(0, 80);
    if (!label) { $("f15PackStatus").textContent = "আগে জিনিসের নাম লিখুন।"; return; }
    if (state.packing.custom.length >= 40) {
      $("f15PackStatus").textContent = "সর্বোচ্চ ৪০টি নিজের জিনিস যোগ করা যাবে।"; return;
    }
    state.packing.custom.push({
      id: "custom-" + Date.now().toString(36) + "-" + state.packing.custom.length,
      label: label
    });
    input.value = "";
    saveState(); renderPacking();
    $("f15PackStatus").textContent = "➕ তালিকায় যোগ হয়েছে।";
  });
  $("f15PackCustom").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") { ev.preventDefault(); $("f15PackAdd").click(); }
  });
  $("f15PackReset").addEventListener("click", function () {
    packItems().forEach(function (x) { delete state.packing.checked[x.id]; });
    saveState(); renderPacking();
    $("f15PackStatus").textContent = "🔄 এই তালিকার টিক মুছে গেছে।";
  });
  $("f15PackCopy").addEventListener("click", function () {
    var p = packProgress();
    var lines = packItems().map(function (x) {
      return (state.packing.checked[x.id] ? "✅ " : "⬜ ") + x.label;
    });
    copyText("🎒 ভ্রমণ প্যাকিং লিস্ট (" + PACKS[state.packing.type].label + ") — " +
      bn(p.done) + "/" + bn(p.total) + " গোছানো\n" + lines.join("\n") +
      "\nনিজের লিস্ট: https://vromonargolpo.com/smart-tools/packing-list\n#ভ্রমণআরগল্প",
      $("f15PackStatus"));
  });
  $("f15PackDownload").addEventListener("click", function () {
    drawPackingCanvas();
    downloadCanvas($("f15PackCanvas"), "packing-list-card.png", $("f15PackStatus"));
  });

  });
  safeInit("my-trip-card", function () {
  [["f15TripFrom", "from"], ["f15TripTo", "to"], ["f15TripDate", "date"],
   ["f15TripPeople", "people"], ["f15TripName", "name"], ["f15TripNote", "note"]]
    .forEach(function (pair) {
      var el = $(pair[0]); if (!el) return;
      el.addEventListener("input", function () {
        state.trip[pair[1]] = this.value.slice(0, 160);
        saveState(); renderTrip();
      });
    });
  $("f15TripBudget").addEventListener("input", function () {
    state.trip.budget = Math.max(0, Math.min(10000000, Math.round(Number(this.value) || 0)));
    saveState(); renderTrip();
  });
  $("f15TripUpload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      tripImg = img; tripImgKey = "upload"; drawTripCanvas();
      $("f15TripStatus").textContent = "📸 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।";
    };
    img.onerror = function () {
      $("f15TripStatus").textContent = "⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।";
    };
    img.src = URL.createObjectURL(file);
  });
  $("f15TripDownload").addEventListener("click", function () {
    drawTripCanvas();
    downloadCanvas($("f15TripCanvas"), "my-trip-card.png", $("f15TripStatus"));
  });
  $("f15TripCaption").addEventListener("click", function () {
    var p = tripPlace();
    copyText("✈️ আমার ট্রিপ: " + (state.trip.from.trim() || "ঢাকা") + " → " +
      (state.trip.to.trim() || p.name || "বাংলাদেশ") + "\n📅 " +
      dateLabel(state.trip.date) + " · 💰 " + tripCost().text +
      (state.trip.people.trim() ? "\n👨‍👩‍👧‍👦 সঙ্গে: " + state.trip.people.trim() : "") +
      "\nনিজের ট্রিপ কার্ড বানান: https://vromonargolpo.com/smart-tools/my-trip-card" +
      "\n#ভ্রমণআরগল্প #আমারট্রিপ", $("f15TripStatus"));
  });

  });
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadFuture15) {
        jobs.push(window.VRGAuth.loadFuture15().then(function (json) {
          if (json) { try { cleanState(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applyState(); renderAll();
        var el = $("f15SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — প্যাকিংয়ের টিক ও ট্রিপ কার্ডের লেখা অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }
  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, pullAccount);
})();
