/* Future20 — ভ্রমণ কুইজ চ্যালেঞ্জ (বন্ধু বনাম বন্ধু)।
   সাইটের নিজের ৪৭৯ প্রশ্নের ব্যাংক (js/quiz-data.js) থেকে ১০ প্রশ্ন,
   ২ মিনিট। চ্যালেঞ্জ লিংক পাঠালে বন্ধু হুবহু একই ১০ প্রশ্ন একই
   অপশন-ক্রমে খেলবে; শেষে ফেরত লিংক পাঠালে দুজনের স্কোর VS
   প্যানেলে ও শেয়ার কার্ডে দেখা যাবে। সার্ভারে কিছু সেভ হয় না —
   স্কোর লিংকেই থাকে (বানানো স্কোর দেখানো হয় না, লিংকের স্কোরই
   দেখায়)। নাম ও চ্যালেঞ্জের ইতিহাস লগইন থাকলে অ্যাকাউন্টে
   (future20Json), না থাকলে ব্রাউজারে সেভ। শেয়ার কার্ডে মেইন
   লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("quiz-challenge")) return;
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
  var BANK = ((window.VRG_QUIZ || {}).questions || []).filter(function (q) {
    return q && q.q && Array.isArray(q.o) && q.o.length >= 2 &&
      typeof q.a === "number" && q.o[q.a] != null;
  });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var TOTAL_Q = 10, TIME_SEC = 120;
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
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
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function safePhoto(u) {
    u = String(u || "");
    return (/^https:\/\/[A-Za-z0-9.-]+\//.test(u) && u.length <= 500) ? u : "";
  }
  function copyText(text, el, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = okMsg || "📋 কপি হয়েছে।";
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
  /* লিংকে ডেটা: base64url(JSON) — ইউনিকোড নামও যাবে */
  function enc(obj) {
    var s = btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
    return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function dec(str) {
    try {
      str = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
      while (str.length % 4) str += "=";
      return JSON.parse(decodeURIComponent(escape(atob(str))));
    } catch (e) { return null; }
  }
  function mulberry(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- অবস্থা ---------- */
  var settings = { name: "", history: [] };
  var accountName = "", accountPhoto = "";
  function cleanPlayer(p) {
    if (!p || typeof p !== "object") return null;
    var score = (p.score == null) ? null :
      Math.max(0, Math.min(TOTAL_Q, Math.floor(Number(p.score) || 0)));
    return {
      name: String(p.name || "ভ্রমণপ্রেমী").slice(0, 100) || "ভ্রমণপ্রেমী",
      photo: safePhoto(p.photo), score: score
    };
  }
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    settings.name = String(raw.name || "").slice(0, 100);
    settings.history = [];
    (Array.isArray(raw.history) ? raw.history : []).slice(0, 30).forEach(function (h) {
      if (!h || typeof h !== "object") return;
      var a = cleanPlayer(h.a), b = cleanPlayer(h.b);
      if (!a || !b) return;
      settings.history.push({
        id: String(h.id || "").slice(0, 40),
        date: /^\d{4}-\d{2}-\d{2}$/.test(h.date || "") ? h.date : dhakaToday(),
        a: a, b: b
      });
    });
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future20") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future20", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture20) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 20000);
      if (!json) {
        var note = $("f20SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture20(json)
        .then(function (ok) {
          var el = $("f20SaveNote");
          if (el) el.textContent = ok
            ? "☁️ নাম ও চ্যালেঞ্জের ইতিহাস আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 নাম ও ইতিহাস এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function myName() {
    var v = String(($("f20Name") || {}).value || "").trim().slice(0, 100);
    return v || settings.name || accountName || "ভ্রমণপ্রেমী";
  }
  function recordHistory(id, a, b) {
    var found = null;
    settings.history.forEach(function (h) { if (h.id === id) found = h; });
    if (found) { found.a = a; found.b = b; found.date = dhakaToday(); }
    else settings.history.unshift({ id: id, date: dhakaToday(), a: a, b: b });
    settings.history = settings.history.slice(0, 30);
    saveSettings();
  }

  /* ---------- VS অবস্থা ---------- */
  var vs = null;            // {id, a:{name,photo,score}, b:{name,photo,score|null}}
  var inviteLink = "", returnLink = "";
  var incoming = null;      // বন্ধুর পাঠানো চ্যালেঞ্জ {id,seed,q,from}
  var session = null;       // চলমান খেলা

  function winnerText() {
    if (!vs || vs.b.score == null) return "⏳ বন্ধুর খেলার অপেক্ষায়";
    if (vs.a.score > vs.b.score) return "🏆 " + vs.a.name + " এগিয়ে আছেন";
    if (vs.b.score > vs.a.score) return "🏆 " + vs.b.name + " এগিয়ে আছেন";
    return "🤝 ড্র — দুজনেই সমান!";
  }
  function avatarHtml(p, cls) {
    if (p.photo) return '<img class="f20-avatar ' + cls + '" src="' + esc(p.photo) +
      '" alt="' + esc(p.name) + '" referrerpolicy="no-referrer" loading="lazy">';
    var ch = esc((p.name || "ভ").trim().charAt(0) || "ভ");
    return '<span class="f20-avatar f20-avatar-initial ' + cls + '" aria-hidden="true">' + ch + "</span>";
  }
  function playerHtml(p, label) {
    var score = (p.score == null) ? "?" : bn(p.score);
    var pct = (p.score == null) ? 0 : Math.round(p.score / TOTAL_Q * 100);
    return '<div class="f20-player">' + avatarHtml(p, "") +
      "<strong>" + esc(p.name) + "</strong>" +
      (label ? '<span class="f20-you">' + esc(label) + "</span>" : "") +
      '<span class="f20-score">' + score + "<small>/" + bn(TOTAL_Q) + "</small></span>" +
      '<span class="f20-bar"><i style="width:' + pct + '%"></i></span></div>';
  }
  function renderVs() {
    var box = $("f20Result");
    if (!box) return;
    if (!vs) {
      box.innerHTML =
        '<div class="f20-empty"><b>⚔️ বন্ধু বনাম বন্ধু — ' + bn(TOTAL_Q) +
        " প্রশ্ন, " + bn(2) + " মিনিট</b>" +
        "<p>নিজে খেলে চ্যালেঞ্জ লিংক বন্ধুকে পাঠান। বন্ধু হুবহু একই " +
        bn(TOTAL_Q) + "টি প্রশ্ন খেলে ফেরত লিংক পাঠালেই দুজনের স্কোর " +
        "পাশাপাশি দেখা যাবে — কে বেশি জানে বাংলাদেশ?</p></div>";
      return;
    }
    box.innerHTML =
      '<div class="f20-vs"><p class="f20-vs-band">বন্ধু বনাম বন্ধু — ' +
      bn(TOTAL_Q) + " প্রশ্ন — " + bn(2) + ' মিনিট</p>' +
      '<div class="f20-vs-grid">' + playerHtml(vs.a, "") +
      '<span class="f20-vs-badge">VS</span>' + playerHtml(vs.b, "") +
      '</div><p class="f20-winner">' + esc(winnerText()) + "</p></div>";
  }
  function renderHistory() {
    var box = $("f20History");
    if (!box) return;
    if (!settings.history.length) { box.innerHTML = ""; return; }
    var wins = 0, done = 0;
    settings.history.forEach(function (h) {
      if (h.b.score == null) return;
      done++;
      var meIsA = h.a.name === myName();
      var mine = meIsA ? h.a.score : h.b.score;
      var opp = meIsA ? h.b.score : h.a.score;
      if (mine > opp) wins++;
    });
    box.innerHTML = '<div class="f20-history"><h3>🗂️ আমার চ্যালেঞ্জের ইতিহাস</h3>' +
      '<p class="f20-history-sum">মোট ' + bn(settings.history.length) +
      "টি চ্যালেঞ্জ · শেষ হয়েছে " + bn(done) + "টি · জিতেছেন " + bn(wins) + "টিতে</p>" +
      settings.history.slice(0, 8).map(function (h) {
        return '<div class="f20-history-row"><span>' + esc(h.a.name) + " <b>" +
          bn(h.a.score) + "</b> — <b>" +
          (h.b.score == null ? "?" : bn(h.b.score)) + "</b> " + esc(h.b.name) +
          "</span><small>" + esc(prettyDate(h.date)) + "</small></div>";
      }).join("") + "</div>";
  }

  /* ---------- খেলা ---------- */
  function pickQuestions() {
    var order = shuffled(BANK.map(function (_, i) { return i; }), Math.random);
    var seen = {}, seenQ = {}, picked = [];
    for (var i = 0; i < order.length && picked.length < TOTAL_Q; i++) {
      var slug = String(BANK[order[i]].id || order[i]).split(":").pop();
      // একই প্রশ্নের লেখা (ভিন্ন সঠিক উত্তরসহ) এক খেলায় দুবার নয়
      if (seen[slug] || seenQ[BANK[order[i]].q]) continue;
      seen[slug] = 1;
      seenQ[BANK[order[i]].q] = 1;
      picked.push(order[i]);
    }
    return picked;
  }
  function optionsFor(qIndex, seed) {
    var q = BANK[qIndex];
    var rnd = mulberry((seed ^ Math.imul(qIndex + 1, 2654435761)) >>> 0);
    return shuffled(q.o.map(function (text, i) {
      return { text: text, correct: i === q.a };
    }), rnd);
  }
  function startGame(mode, qIndices, seed, challenger, id) {
    if (BANK.length < TOTAL_Q) {
      $("f20Status").textContent = "⚠️ প্রশ্ন লোড হয়নি, পেজটি আবার খুলুন।";
      return;
    }
    session = {
      mode: mode, q: qIndices, seed: seed, challenger: challenger || null,
      id: id || ("qc" + Date.now().toString(36) +
        Math.floor(Math.random() * 1e6).toString(36)),
      idx: 0, score: 0, locked: false,
      deadline: Date.now() + TIME_SEC * 1000, timer: null
    };
    $("f20Play").hidden = false;
    session.timer = setInterval(tickTimer, 250);
    tickTimer();
    showQuestion();
    $("f20Play").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function tickTimer() {
    if (!session) return;
    var left = Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000));
    var el = $("f20Timer");
    if (el) {
      el.textContent = "⏱️ " + bn(Math.floor(left / 60)) + ":" +
        bn(("0" + (left % 60)).slice(-2));
      el.classList.toggle("f20-timer-low", left <= 15);
    }
    if (left <= 0) finishGame(true);
  }
  function showQuestion() {
    if (!session) return;
    var qIndex = session.q[session.idx];
    var q = BANK[qIndex];
    session.locked = false;
    $("f20Progress").textContent = "প্রশ্ন " + bn(session.idx + 1) + " / " +
      bn(TOTAL_Q) + " · স্কোর " + bn(session.score);
    $("f20ProgressBar").style.width = Math.round(session.idx / TOTAL_Q * 100) + "%";
    $("f20Tag").textContent = q.tag || "বাংলাদেশ ভ্রমণ";
    $("f20Question").textContent = q.q;
    $("f20Why").textContent = "";
    var letters = ["ক", "খ", "গ", "ঘ", "ঙ"];
    $("f20Options").innerHTML = optionsFor(qIndex, session.seed).map(function (o, i) {
      return '<button type="button" class="f20-option" data-correct="' +
        (o.correct ? "1" : "0") + '"><span>' + letters[i] + "</span>" +
        esc(o.text) + "</button>";
    }).join("");
    Array.prototype.forEach.call($("f20Options").children, function (btn) {
      btn.addEventListener("click", function () { answer(btn); });
    });
  }
  function answer(btn) {
    if (!session || session.locked) return;
    session.locked = true;
    var q = BANK[session.q[session.idx]];
    var ok = btn.getAttribute("data-correct") === "1";
    if (ok) session.score++;
    Array.prototype.forEach.call($("f20Options").children, function (b) {
      b.disabled = true;
      if (b.getAttribute("data-correct") === "1") b.classList.add("f20-opt-right");
      else if (b === btn) b.classList.add("f20-opt-wrong");
    });
    $("f20Why").textContent = (ok ? "✅ ঠিক! " : "❌ ভুল। ") + (q.why || "");
    $("f20Progress").textContent = "প্রশ্ন " + bn(session.idx + 1) + " / " +
      bn(TOTAL_Q) + " · স্কোর " + bn(session.score);
    var answeredSession = session;
    setTimeout(function () {
      // মাঝখানে নতুন খেলা শুরু হলে পুরোনো timeout নতুন খেলায় গড়াবে না
      if (!session || session !== answeredSession) return;
      session.idx++;
      if (session.idx >= TOTAL_Q) finishGame(false);
      else showQuestion();
    }, 950);
  }
  function pageUrl(params) {
    return location.origin + location.pathname + "?" + params + "#quiz-challenge";
  }
  function finishGame(timedOut) {
    if (!session) return;
    clearInterval(session.timer);
    var s = session;
    session = null;
    $("f20Play").hidden = true;
    var me = { name: myName(), photo: accountPhoto, score: s.score };
    settings.name = me.name;
    if (s.mode === "accept" && s.challenger) {
      vs = { id: s.id, a: s.challenger, b: me };
      returnLink = pageUrl("qcr=" + enc({ v: 1, id: s.id, a: vs.a, b: vs.b }));
      inviteLink = "";
      $("f20Status").textContent = (timedOut ? "⏱️ সময় শেষ! " : "🎉 খেলা শেষ! ") +
        "আপনার স্কোর " + bn(s.score) + "/" + bn(TOTAL_Q) +
        " — এবার ফেরত লিংকটা " + vs.a.name + "-কে পাঠান।";
    } else {
      vs = { id: s.id, a: me, b: { name: "বন্ধু", photo: "", score: null } };
      inviteLink = pageUrl("qc=" + enc({
        v: 1, id: s.id, seed: s.seed, q: s.q, from: me
      }));
      returnLink = "";
      $("f20Status").textContent = (timedOut ? "⏱️ সময় শেষ! " : "🎉 খেলা শেষ! ") +
        "আপনার স্কোর " + bn(s.score) + "/" + bn(TOTAL_Q) +
        " — এবার চ্যালেঞ্জ লিংকটা বন্ধুকে পাঠান।";
    }
    recordHistory(vs.id, vs.a, vs.b);
    updateLinkButtons();
    renderVs(); renderHistory(); drawCard();
    $("quiz-challenge").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function updateLinkButtons() {
    var share = $("f20ShareLink");
    if (share) {
      share.hidden = !(inviteLink || returnLink);
      share.textContent = returnLink
        ? "📤 ফেরত লিংক পাঠান (ফলাফলসহ)"
        : "📤 বন্ধুকে চ্যালেঞ্জ পাঠান";
    }
  }

  /* ---------- লিংক থেকে আসা ---------- */
  function readIncoming() {
    var params = new URLSearchParams(location.search);
    var qc = dec(params.get("qc"));
    var qcr = dec(params.get("qcr"));
    if (qcr && qcr.a && qcr.b) {
      var a = cleanPlayer(qcr.a), b = cleanPlayer(qcr.b);
      if (a && b && a.score != null && b.score != null) {
        vs = { id: String(qcr.id || "").slice(0, 40), a: a, b: b };
        recordHistory(vs.id, a, b);
        $("f20Status").textContent = "🎉 চ্যালেঞ্জের ফলাফল এসেছে — " + winnerText() + "!";
        return;
      }
    }
    if (qc && Array.isArray(qc.q) && qc.from) {
      var from = cleanPlayer(qc.from);
      var q = qc.q.map(function (n) { return Math.floor(Number(n)); })
        .filter(function (n, i, arr) {
          return n >= 0 && n < BANK.length && arr.indexOf(n) === i;
        }).slice(0, TOTAL_Q);
      if (from && from.score != null && q.length === TOTAL_Q) {
        incoming = {
          id: String(qc.id || "").slice(0, 40),
          seed: Math.floor(Number(qc.seed) || 1) >>> 0,
          q: q, from: from
        };
        vs = { id: incoming.id, a: from,
               b: { name: myName(), photo: accountPhoto, score: null } };
        var box = $("f20Incoming");
        if (box) {
          box.hidden = false;
          box.innerHTML = "<b>⚔️ " + esc(from.name) + " আপনাকে চ্যালেঞ্জ পাঠিয়েছেন!</b>" +
            "<p>তাঁর স্কোর <b>" + bn(from.score) + "/" + bn(TOTAL_Q) +
            "</b> — হুবহু একই " + bn(TOTAL_Q) + "টি প্রশ্ন, " + bn(2) +
            " মিনিটে খেলে দেখুন পারবেন তো? শেষে ফেরত লিংক পাঠাতে ভুলবেন না।</p>";
        }
        $("f20Start").textContent = "⚔️ চ্যালেঞ্জ গ্রহণ করে খেলুন";
        $("f20Status").textContent = "⚔️ বন্ধুর চ্যালেঞ্জ এসেছে — নাম লিখে খেলা শুরু করুন।";
      }
    }
  }

  /* ---------- শেয়ার কার্ড (1080×1350) ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; drawCard(); };
  var photoCache = {};
  function loadPhoto(url) {
    if (!url) return null;
    if (photoCache[url]) return photoCache[url].img;
    var entry = { img: null };
    photoCache[url] = entry;
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = function () { entry.img = img; drawCard(); };
    img.onerror = function () { entry.img = null; };
    img.src = url;
    return null;
  }
  function drawAvatar(ctx, p, cx, cy, r, ring) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath();
    var img = loadPhoto(p.photo);
    if (img) {
      ctx.clip();
      var scale = Math.max((r * 2) / img.naturalWidth, (r * 2) / img.naturalHeight);
      var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    } else {
      ctx.fillStyle = ring; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = "900 " + Math.round(r * 0.95) + "px 'Hind Siliguri',sans-serif";
      ctx.fillText((p.name || "ভ").trim().charAt(0) || "ভ", cx, cy + r * 0.36);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = ring; ctx.lineWidth = 10; ctx.stroke();
  }
  function drawCard() {
    var canvas = $("f20Canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = 1080, H = 1350;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#e3f0fd"); g.addColorStop(1, "#fff8ee");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* হেডার: তারিখ বামে, মেইন লোগো ডানে হুবহু */
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 64, 84);
    if (logoReady) {
      var lw = 210, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, W - 64 - lw, 28, lw, lh);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, "ভ্রমণ কুইজ চ্যালেঞ্জ", W - 160, 64, "900", "'Noto Serif Bengali',serif");
    ctx.fillText("ভ্রমণ কুইজ চ্যালেঞ্জ", W / 2, 212);
    ctx.fillStyle = "#f57c00";
    roundRect(ctx, W / 2 - 90, 234, 180, 10, 5); ctx.fill();
    ctx.fillStyle = "#33506e";
    ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText("বন্ধুকে চ্যালেঞ্জ পাঠান — কে বেশি জানে বাংলাদেশ?", W / 2, 302);
    /* গাঢ় ব্যান্ড */
    roundRect(ctx, 64, 340, W - 128, 92, 46);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("বন্ধু বনাম বন্ধু — " + bn(TOTAL_Q) + " প্রশ্ন — " + bn(2) + " মিনিট", W / 2, 398);
    var a = vs ? vs.a : { name: myName(), photo: accountPhoto, score: null };
    var b = vs ? vs.b : { name: "বন্ধু", photo: "", score: null };
    drawAvatar(ctx, a, 300, 610, 118, "#0d47a1");
    drawAvatar(ctx, b, 780, 610, 118, "#f57c00");
    /* VS ব্যাজ */
    ctx.beginPath(); ctx.arc(W / 2, 610, 62, 0, Math.PI * 2);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "900 52px 'Hind Siliguri',sans-serif";
    ctx.fillText("VS", W / 2, 630);
    [ [a, 300, "#0d47a1"], [b, 780, "#f57c00"] ].forEach(function (row) {
      var p = row[0], cx = row[1], color = row[2];
      ctx.fillStyle = "#0b2a52";
      fitFont(ctx, p.name, 400, 44, "900", "'Hind Siliguri',sans-serif");
      ctx.fillText(p.name, cx, 792);
      ctx.fillStyle = color;
      ctx.font = "900 84px 'Hind Siliguri',sans-serif";
      ctx.fillText((p.score == null ? "?" : bn(p.score)) + "/" + bn(TOTAL_Q), cx, 892);
      roundRect(ctx, cx - 170, 922, 340, 22, 11);
      ctx.fillStyle = "#dbe8f7"; ctx.fill();
      if (p.score != null && p.score > 0) {
        roundRect(ctx, cx - 170, 922, Math.max(22, 340 * p.score / TOTAL_Q), 22, 11);
        ctx.fillStyle = color; ctx.fill();
      }
    });
    /* বিজয়ী / অপেক্ষা ব্যাজ */
    var label = vs ? winnerText() : "⚔️ চ্যালেঞ্জ পাঠিয়ে বন্ধুকে হারান";
    ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    var tw = Math.min(W - 180, ctx.measureText(label).width + 90);
    roundRect(ctx, W / 2 - tw / 2, 982, tw, 78, 39);
    var wg = ctx.createLinearGradient(W / 2 - tw / 2, 0, W / 2 + tw / 2, 0);
    wg.addColorStop(0, "#ffb300"); wg.addColorStop(1, "#f57c00");
    ctx.fillStyle = wg; ctx.fill();
    ctx.fillStyle = "#fff";
    fitFont(ctx, label, tw - 60, 38, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(label, W / 2, 1034);
    /* নিচের বার: লাইন + লিংক লক */
    roundRect(ctx, 64, 1130, W - 128, 156, 30);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের কুইজ চ্যালেঞ্জ পাঠাতে আসুন", W / 2, 1192);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var base = "vromonargolpo", tld = ".com";
    var bw = ctx.measureText(base).width, twd = ctx.measureText(tld).width;
    var sx = W / 2 - (bw + twd) / 2;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(base, sx, 1248);
    ctx.fillStyle = "#ffb300";
    ctx.fillText(tld, sx + bw, 1248);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, 1266);
    ctx.quadraticCurveTo(W / 2, 1282, sx + bw + twd, 1262);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(sx + bw + twd + 16, 1260, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#f57c00"; ctx.fill();
  }

  /* ---------- বাটন ---------- */
  if ($("f20Name")) {
    $("f20Name").value = settings.name || "";
    $("f20Name").addEventListener("input", function () {
      settings.name = this.value.slice(0, 100);
      saveSettings();
      if (!vs) drawCard();
    });
  }
  if ($("f20Start")) $("f20Start").addEventListener("click", function () {
    settings.name = myName();
    saveSettings();
    if (incoming) {
      startGame("accept", incoming.q, incoming.seed, incoming.from, incoming.id);
      incoming = null;
      if ($("f20Incoming")) $("f20Incoming").hidden = true;
      this.textContent = "⚔️ নতুন চ্যালেঞ্জ শুরু করুন";
    } else {
      startGame("new", pickQuestions(),
        Math.floor(Math.random() * 0xffffffff) >>> 0, null, null);
    }
  });
  if ($("f20ShareLink")) $("f20ShareLink").addEventListener("click", function () {
    var link = returnLink || inviteLink;
    if (!link) return;
    var text = returnLink
      ? "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জের ফলাফল দেখুন: " + link
      : "⚔️ আমি " + bn(vs.a.score) + "/" + bn(TOTAL_Q) +
        " পেয়েছি! একই " + bn(TOTAL_Q) + " প্রশ্নে আমাকে হারাতে পারবেন? " + link;
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ কুইজ চ্যালেঞ্জ", text: text, url: link })
        .catch(function () { copyText(link, $("f20Status"), "🔗 লিংক কপি হয়েছে — বন্ধুকে পাঠান।"); });
    } else {
      copyText(link, $("f20Status"), "🔗 লিংক কপি হয়েছে — বন্ধুকে পাঠান।");
    }
  });
  if ($("f20Download")) $("f20Download").addEventListener("click", function () {
    drawCard();
    downloadCanvas($("f20Canvas"), "quiz-challenge-card.png", $("f20Status"));
  });
  if ($("f20Caption")) $("f20Caption").addEventListener("click", function () {
    var link = inviteLink || returnLink ||
      "https://vromonargolpo.com/smart-tools/quiz-challenge";
    var head = vs && vs.b.score != null
      ? "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ: " + vs.a.name + " " + bn(vs.a.score) +
        "/" + bn(TOTAL_Q) + " বনাম " + vs.b.name + " " + bn(vs.b.score) +
        "/" + bn(TOTAL_Q) + " — " + winnerText() + "!"
      : "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ — " + bn(TOTAL_Q) +
        " প্রশ্নে কে বেশি জানে বাংলাদেশ?";
    copyText(head + "\nনিজের চ্যালেঞ্জ পাঠান: " + link +
      "\n#ভ্রমণআরগল্প #কুইজচ্যালেঞ্জ #বাংলাদেশ", $("f20Status"),
      "📋 ক্যাপশন কপি হয়েছে।");
  });

  /* ---------- অ্যাকাউন্ট থেকে নাম-ছবি ও ইতিহাস ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      accountPhoto = safePhoto(u.photoURL);
      if (!settings.name && accountName && $("f20Name")) $("f20Name").value = accountName;
      var jobs = [];
      if (window.VRGAuth.loadFuture20) {
        jobs.push(window.VRGAuth.loadFuture20().then(function (json) {
          if (json) {
            var local = settings.history;
            try { cleanSettings(JSON.parse(json)); } catch (e) {}
            local.forEach(function (h) {
              if (!settings.history.some(function (x) { return x.id === h.id; }))
                settings.history.push(h);
            });
            settings.history = settings.history.slice(0, 30);
            if (settings.name && $("f20Name") && !$("f20Name").value)
              $("f20Name").value = settings.name;
          }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        renderHistory(); drawCard();
        var el = $("f20SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — নাম ও চ্যালেঞ্জের ইতিহাস অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  readIncoming();
  updateLinkButtons();
  renderVs(); renderHistory(); drawCard();
  pullAccount();
})();
