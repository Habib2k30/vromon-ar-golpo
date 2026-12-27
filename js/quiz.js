// ভ্রমণ কুইজ — যতবার খুশি খেলা যায়, প্রতিবার নতুন প্রশ্ন।
// প্রশ্ন-ব্যাংক js/quiz-data.js (সাইটের নিজের গাইড/পোস্ট থেকে build-এ তৈরি)।
// দেখা প্রশ্ন localStorage-এ মনে থাকে — ব্যাংক শেষ না হওয়া পর্যন্ত
// একই প্রশ্ন আবার আসে না। স্কোর/লিডারবোর্ড js/auth.js (Firestore)।
(function () {
  "use strict";
  var BN = "০১২৩৪৫৬৭৮৯";
  var IS_EN = document.documentElement.lang === "en";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var el = function (id) { return document.getElementById(id); };
  var BANK = (window.VRG_QUIZ && window.VRG_QUIZ.questions) || [];
  var PER_GAME = 10;
  var SEEN_KEY = "vrg-quiz-seen";
  var user = null, QS = [], i = 0, score = 0, streak = 0, bestStreak = 0;
  var locked = false, saved = false, saving = false, playing = false;
  var myGlobal = null, boardRows = [];

  function shuffle(a) {
    a = a.slice();
    for (var k = a.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1));
      var t = a[k]; a[k] = a[j]; a[j] = t;
    }
    return a;
  }
  function seenIds() {
    try {
      var v = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : [];
    } catch (e) { return []; }
  }
  function markSeen(ids) {
    try {
      var all = seenIds();
      ids.forEach(function (id) { if (all.indexOf(id) === -1) all.push(id); });
      if (all.length >= BANK.length) all = ids.slice(); // ব্যাংক শেষ — নতুন করে শুরু
      localStorage.setItem(SEEN_KEY, JSON.stringify(all.slice(-2000)));
    } catch (e) {}
  }
  function pickQuestions() {
    var seen = {};
    seenIds().forEach(function (id) { seen[id] = 1; });
    var fresh = BANK.filter(function (q) { return !seen[q.id]; });
    if (fresh.length < PER_GAME) fresh = BANK.slice(); // প্রায় শেষ — পুরো ব্যাংক থেকে
    // এক খেলায় একই জায়গা/জেলা বারবার নয় (id-র মাঝের অংশ = slug/জেলা)
    var picked = [], usedKey = {}, usedQ = {};
    shuffle(fresh).forEach(function (q) {
      if (picked.length >= PER_GAME) return;
      var key = q.id.split(":")[1] || q.id;
      // একই প্রশ্নের লেখা (ভিন্ন সঠিক উত্তরসহ) এক খেলায় দুবার নয়
      if (usedKey[key] || usedQ[q.q]) return;
      usedKey[key] = 1; usedQ[q.q] = 1; picked.push(q);
    });
    if (picked.length < PER_GAME) {
      shuffle(fresh).forEach(function (q) {
        if (picked.length < PER_GAME && picked.indexOf(q) === -1) picked.push(q);
      });
    }
    // অপশনের ক্রম প্রতিবার এলোমেলো
    return picked.map(function (q) {
      var opts = shuffle(q.o.map(function (t, idx) { return { t: t, right: idx === q.a }; }));
      return { id: q.id, q: q.q, why: q.why || "", url: q.url || "",
               img: q.img || "", tag: q.tag || "ভ্রমণ কুইজ",
               o: opts.map(function (x) { return x.t; }),
               a: opts.map(function (x) { return x.right; }).indexOf(true) };
    });
  }
  function myName() {
    if (!user) return "";
    var savedName = "";
    try { savedName = (JSON.parse(localStorage.getItem("vrg-profile") || "{}").displayName) || ""; } catch (e) {}
    return savedName || user.displayName || (user.email ? user.email.split("@")[0] : "ভ্রমণপ্রেমী");
  }
  function fmtDate(t) {
    if (!t) return "";
    try {
      return new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long", year: "numeric" }).format(new Date(t));
    } catch (e) { return ""; }
  }
  function myRank() {
    if (!user) return 0;
    for (var k = 0; k < boardRows.length; k++) if (boardRows[k].uid === user.uid) return k + 1;
    return 0;
  }
  function globalHtml() {
    if (!user) {
      return '<p class="qz-global-empty">🔐 লগইন করলেই আপনার <b>গ্লোবাল স্কোর</b> '
        + '(মোট পয়েন্ট, সেরা স্কোর ও র‍্যাংক) এখানে দেখাবে।</p>';
    }
    if (!myGlobal || !myGlobal.totalGames) {
      return '<p class="qz-global-empty">👋 <b>' + esc(myName()) + '</b> — এখনো কোনো খেলা শেষ হয়নি। '
        + 'প্রথম খেলা শেষ করলেই গ্লোবাল স্কোর এখানে উঠবে।</p>';
    }
    var rank = myRank();
    return '<div class="qz-global-grid">'
      + '<div class="qz-global-main"><span>🌍 আপনার গ্লোবাল স্কোর</span><strong>' + bn(myGlobal.totalScore) + '</strong><small>মোট পয়েন্ট</small></div>'
      + '<div><strong>' + bn(myGlobal.best) + '/' + bn(PER_GAME) + '</strong><span>সেরা স্কোর</span></div>'
      + '<div><strong>' + bn(myGlobal.totalGames) + '</strong><span>মোট খেলা</span></div>'
      + '<div><strong>' + (rank ? "#" + bn(rank) : "—") + '</strong><span>গ্লোবাল র‍্যাংক</span></div>'
      + '<div><strong>' + bn(myGlobal.lastScore) + '/' + bn(myGlobal.lastTotal || PER_GAME) + '</strong><span>শেষ স্কোর</span></div>'
      + "</div>";
  }
  function renderGlobal() {
    ["qzGlobal", "qzGlobalSide"].forEach(function (id) {
      var box = el(id); if (box) box.innerHTML = globalHtml();
    });
  }
  function renderMine(history) {
    var box = el("qzMine");
    if (!box) return;
    if (!history || !history.length) { box.innerHTML = ""; return; }
    box.innerHTML = '<p class="qz-hist-title">আপনার আগের স্কোর</p><ul class="qz-hist">'
      + history.slice(0, 10).map(function (x) {
          return "<li><b>" + bn(x.score) + "/" + bn(x.total) + "</b> <span>" + esc(fmtDate(x.at)) + "</span></li>";
        }).join("") + "</ul>";
  }
  function renderBoard(rows, err) {
    var box = el("qzBoard");
    if (!box) return;
    if (err) {
      box.innerHTML = '<p class="qz-note">'
        + (user ? "লিডারবোর্ড এখন লোড করা যাচ্ছে না।"
                : "🔐 লগইন করলে সবার গ্লোবাল স্কোরের লিডারবোর্ড দেখতে পাবেন।")
        + "</p>";
      return;
    }
    if (!rows || !rows.length) {
      box.innerHTML = '<p class="qz-note">এখনো কেউ কুইজ শেষ করেননি — প্রথম নামটা আপনারই হোক!</p>';
      return;
    }
    var medals = ["🥇", "🥈", "🥉"];
    box.innerHTML = '<ol class="qz-rows">' + rows.slice(0, 20).map(function (r, idx) {
      var me = user && r.uid === user.uid;
      return '<li class="' + (me ? "is-me" : "") + '"><span class="qz-rank">' + (medals[idx] || bn(idx + 1)) + "</span>"
        + '<span class="qz-name">' + esc(r.name) + (me ? " <b>(আপনি)</b>" : "") + "</span>"
        + '<span class="qz-best">' + bn(r.totalScore) + " পয়েন্ট</span>"
        + '<span class="qz-games">সেরা ' + bn(r.best) + "/" + bn(PER_GAME) + " · " + bn(r.totalGames) + " খেলা</span></li>";
    }).join("") + "</ol>"
      + '<p class="qz-board-note">র‍্যাংক সাজানো হয় সেরা স্কোর, তারপর মোট পয়েন্ট অনুযায়ী। যত খেলবেন, মোট পয়েন্ট তত বাড়বে।</p>';
  }
  function refreshScores() {
    if (!window.VRGAuth || !window.VRGAuth.loadQuiz) return;
    window.VRGAuth.loadQuiz().then(function (d) {
      if (!d) return;
      myGlobal = d.mine || null;
      boardRows = d.leaderboard || [];
      renderGlobal();
      renderMine(d.history);
      renderBoard(boardRows, d.boardError);
      var left = el("qzBankLeft");
      if (left) {
        var remain = Math.max(0, BANK.length - seenIds().length);
        left.textContent = "প্রশ্ন-ব্যাংকে " + bn(BANK.length) + "টি প্রশ্ন · আপনার জন্য নতুন বাকি প্রায় " + bn(remain) + "টি";
      }
    }).catch(function () {});
  }
  function show() {
    locked = false;
    var q = QS[i];
    el("qzStep").textContent = "প্রশ্ন " + bn(i + 1) + " / " + bn(QS.length);
    el("qzScore").textContent = "⭐ স্কোর: " + bn(score) + (streak >= 2 ? " · 🔥 টানা " + bn(streak) : "");
    el("qzBar").style.width = ((i + 1) / QS.length * 100) + "%";
    el("qzTag").textContent = "🏷️ " + q.tag;
    var img = el("qzImg");
    if (q.img) {
      img.hidden = false;
      img.innerHTML = '<img src="' + esc(q.img) + '" alt="" loading="lazy" decoding="async" '
        + 'onerror="this.parentNode.hidden=true">';
    } else img.hidden = true;
    var qEl = el("qzQ");
    qEl.textContent = q.q;
    qEl.classList.remove("qz-pop"); void qEl.offsetWidth; qEl.classList.add("qz-pop");
    el("qzNote").innerHTML = "";
    el("qzNext").hidden = true;
    var letters = ["ক", "খ", "গ", "ঘ"];
    var box = el("qzOpts"); box.innerHTML = "";
    q.o.forEach(function (t, idx) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "qz-opt";
      b.innerHTML = '<span class="qz-letter">' + letters[idx] + "</span><span>" + esc(t) + "</span>";
      b.onclick = function () { pick(b, idx); };
      box.appendChild(b);
    });
  }
  function pick(btn, idx) {
    if (locked || !user) return;
    locked = true;
    var q = QS[i], right = idx === q.a;
    if (right) { score++; streak++; if (streak > bestStreak) bestStreak = streak; }
    else streak = 0;
    Array.prototype.forEach.call(el("qzOpts").children, function (b, j) {
      if (j === q.a) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
      else b.classList.add("dim");
      b.disabled = true;
    });
    el("qzScore").textContent = "⭐ স্কোর: " + bn(score) + (streak >= 2 ? " · 🔥 টানা " + bn(streak) : "");
    el("qzNote").innerHTML = (right ? "✅ ঠিক উত্তর! " : "❌ হলো না। সঠিক উত্তর: <b>" + esc(q.o[q.a]) + "</b>। ")
      + esc(q.why)
      + (q.url ? ' <a href="' + esc(q.url) + '">গাইডটি পড়ুন →</a>' : "");
    var next = el("qzNext");
    next.hidden = false;
    next.textContent = i === QS.length - 1 ? "ফলাফল দেখুন 🏆" : "পরের প্রশ্ন →";
    next.focus();
  }
  function startGame() {
    if (!user) return;
    QS = pickQuestions();
    if (!QS.length) return;
    markSeen(QS.map(function (q) { return q.id; }));
    i = 0; score = 0; streak = 0; bestStreak = 0;
    saved = false; saving = false; playing = true;
    el("qzStart").hidden = true;
    el("qzResult").hidden = true;
    el("qzResult").innerHTML = "";
    el("qzGame").hidden = false;
    show();
    el("qzGame").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function saveScore() {
    if (saved || saving || !user) return;
    saving = true;
    var st = el("qzSaveState");
    if (st) st.textContent = "💾 স্কোর আপনার অ্যাকাউন্টে সেভ হচ্ছে…";
    window.VRGAuth.saveQuizScore(score, QS.length, myName(), bestStreak).then(function (mine) {
      saving = false; saved = true;
      myGlobal = mine;
      if (st) st.innerHTML = "✅ স্কোর সেভ হয়েছে — আপনার গ্লোবাল স্কোর এখন <b>" + bn(mine.totalScore)
        + " পয়েন্ট</b> · সেরা " + bn(mine.best) + "/" + bn(QS.length)
        + " · মোট " + bn(mine.totalGames) + " খেলা।";
      var rb = el("qzRetry"); if (rb) rb.hidden = true;
      renderGlobal();
      refreshScores();
    }).catch(function (e) {
      saving = false;
      var code = (e && e.code) || "";
      if (st) st.textContent = "⚠️ স্কোর সেভ হয়নি।"
        + (code === "permission-denied"
          ? " ওয়েবসাইটের মালিককে Firebase Console-এ Firestore Rules আপডেট করে Publish করতে হবে, তারপর আবার চেষ্টা করুন।"
          : " ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
      var rb = el("qzRetry"); if (rb) rb.hidden = false;
    });
  }
  function finish() {
    playing = false;
    el("qzGame").hidden = true;
    var msg = IS_EN
      ? "I got " + score + " out of " + QS.length + " right in the Vromon Ar Golpo quiz! New questions every time — how many can you get?"
      : "আমি ভ্রমণ আর গল্পের কুইজে " + bn(QS.length) + "টির মধ্যে " + bn(score)
        + "টি ঠিক করেছি! প্রতিবার নতুন প্রশ্ন — আপনি কয়টি পারবেন?";
    var r = el("qzResult");
    r.hidden = false;
    r.innerHTML = '<div class="qz-result-box"><div class="qz-trophy">🏆</div>'
      + '<p class="qz-q">আপনার স্কোর: ' + bn(score) + " / " + bn(QS.length) + "</p>"
      + "<p>" + (score >= 8 ? "দারুণ! আপনি সত্যিকারের ভ্রমণপ্রেমী।"
                : score >= 5 ? "ভালো! আরেকটু ঘুরলেই পাকা ভ্রমণকারী।"
                : "আরও ঘুরতে হবে — গাইডগুলো পড়ে আবার চেষ্টা করুন!") + "</p>"
      + (bestStreak >= 3 ? '<p class="qz-note">🔥 সেরা টানা সঠিক: ' + bn(bestStreak) + "টি</p>" : "")
      + '<p class="qz-note" id="qzSaveState" aria-live="polite"></p>'
      + '<div class="qz-result-btns">'
      + '<button type="button" class="pc-btn" id="qzRetry" hidden>💾 আবার সেভ করুন</button>'
      + '<button type="button" class="pc-btn qz-btn-main" id="qzAgain">🎲 নতুন প্রশ্নে আবার খেলুন</button>'
      + '<button type="button" class="pc-btn qz-btn-ghost" id="qzShare">📤 স্কোর শেয়ার করুন</button>'
      + "</div>"
      + '<p class="qz-note">যতবার খুশি খেলুন — প্রতিবার প্রশ্ন-ব্যাংক থেকে নতুন প্রশ্ন আসবে, '
      + "আর প্রতিটি খেলার পয়েন্ট গ্লোবাল স্কোরে যোগ হবে।</p></div>";
    el("qzRetry").onclick = saveScore;
    el("qzAgain").onclick = startGame;
    el("qzShare").onclick = function () {
      if (navigator.share) navigator.share({ title: "ভ্রমণ কুইজ — ভ্রমণ আর গল্প", text: msg, url: location.href });
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(msg + " " + location.href);
        el("qzShare").textContent = "✅ কপি হয়েছে";
      }
    };
    saveScore();
    r.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function onUser(u) {
    user = u || null;
    if (user) {
      el("qzGate").hidden = true;
      el("qzPlay").hidden = false;
      el("qzHello").textContent = "👋 " + myName() + " — যতবার খুশি খেলুন, প্রতিবার নতুন প্রশ্ন!";
      if (!playing && el("qzResult").hidden) el("qzStart").hidden = false;
    } else {
      el("qzGate").hidden = false;
      el("qzPlay").hidden = true;
      playing = false;
      el("qzGateNote").textContent = "লগইন করলেই কুইজ খুলবে — সব স্কোর আপনার অ্যাকাউন্টেই সেভ থাকবে।";
    }
    renderGlobal();
    refreshScores();
  }
  function boot(tries) {
    var total = el("qzBankTotal");
    if (total) total.textContent = bn(BANK.length);
    if (window.VRGAuth && window.VRGAuth.onUser) { window.VRGAuth.onUser(onUser); return; }
    if (tries > 40) { el("qzGateNote").textContent = "লগইন ব্যবস্থা লোড হয়নি — পেজটি রিফ্রেশ করুন।"; return; }
    setTimeout(function () { boot(tries + 1); }, 150);
  }
  // অতিথি নমুনা: লগইন ছাড়া ১টা প্রশ্ন — স্কোর সেভ হয় না, seen-ও ধরা হয় না
  var demoBtn = el("qzDemoBtn");
  if (demoBtn) demoBtn.onclick = function () {
    var box = el("qzDemoBox");
    if (!box || !BANK.length) return;
    var q = BANK[Math.floor(Math.random() * BANK.length)];
    var opts = shuffle(q.o.map(function (t, idx) { return { t: t, right: idx === q.a }; }));
    var letters = ["ক", "খ", "গ", "ঘ"];
    box.innerHTML = '<p class="qz-tag">🏷️ নমুনা প্রশ্ন · ' + esc(q.tag || "ভ্রমণ কুইজ") + "</p>"
      + '<p class="qz-q">' + esc(q.q) + "</p>"
      + '<div id="qzDemoOpts"></div><p class="qz-note" id="qzDemoNote" aria-live="polite"></p>';
    var wrap = el("qzDemoOpts");
    opts.forEach(function (o, idx) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "qz-opt";
      b.innerHTML = '<span class="qz-letter">' + letters[idx] + "</span><span>" + esc(o.t) + "</span>";
      b.onclick = function () {
        Array.prototype.forEach.call(wrap.children, function (x, j) {
          if (opts[j].right) x.classList.add("right");
          else if (x === b) x.classList.add("wrong");
          else x.classList.add("dim");
          x.disabled = true;
        });
        el("qzDemoNote").innerHTML = (o.right ? "✅ ঠিক উত্তর! " : "❌ হলো না। ")
          + esc(q.why || "")
          + (q.url ? ' <a href="' + esc(q.url) + '">গাইডটি পড়ুন →</a>' : "")
          + "<br>ভালো লাগলে লগইন করে পুরো ১০ প্রশ্নের খেলা খেলুন — স্কোর সেভ থাকবে।";
        demoBtn.textContent = "🎲 আরেকটা নমুনা প্রশ্ন";
      };
      wrap.appendChild(b);
    });
  };
  el("qzNext").onclick = function () { i++; if (i < QS.length) show(); else finish(); };
  el("qzStartBtn").onclick = startGame;
  el("qzGoogle").onclick = function () {
    if (!window.VRGAuth) { el("qzGateNote").textContent = "একটু অপেক্ষা করুন, লোড হচ্ছে…"; return; }
    el("qzGateNote").textContent = "Google লগইনের জানালা খুলছে…";
    window.VRGAuth.signIn(function () {
      el("qzGateNote").textContent = "Google-এর পেজে যাওয়া হচ্ছে — লগইন শেষে এখানেই ফিরে আসবেন।";
    }).catch(function (e) {
      el("qzGateNote").textContent = "⚠️ " + (window.VRGAuth.googleErrorMessage
        ? window.VRGAuth.googleErrorMessage(e) : "লগইন হয়নি — আবার চেষ্টা করুন।");
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { boot(0); });
  else boot(0);
})();
