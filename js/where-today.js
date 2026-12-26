// আজ কোথায় যাব? — বাজেট, হাতে সময় আর যাত্রা শুরুর জেলা অনুযায়ী
// সাইটের নিজের দর্শনীয় স্থানের পোস্ট থেকে সাজেশন (js/where-today-data.js,
// tools/build_posts.py দিয়ে তৈরি)। পোস্টের খরচ ঢাকা থেকে ধরা আনুমানিক
// হিসাব — এখানে যাত্রা শুরুর জায়গা (যেমন ঝিনাইদহ) থেকে দূরত্ব অনুযায়ী
// খরচ বদলে দেখানো হয়, লেবেলেও শুরুর জায়গার নাম থাকে।
(function () {
  "use strict";
  var form = document.getElementById("whereForm");
  var out = document.getElementById("whereResult");
  if (!form || !out || !window.WHERE_TODAY) return;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function taka(n) { return "৳" + bnNum(Math.round(n).toLocaleString("en-IN")); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function parseNum(raw) {
    var s = String(raw == null ? "" : raw).trim()
      .replace(/[০-৯]/g, function (d) { return BN.indexOf(d); })
      .replace(/[,،\s৳]/g, "");
    return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }
  var seed = 0;
  function shuffle(arr) {
    // একই স্কোরের মধ্যে প্রতিবার একটু বদলে আসবে ("আরেকবার সাজান")
    return arr.map(function (x) { return [Math.random(), x]; })
      .sort(function (a, b) { return a[0] - b[0]; })
      .map(function (x) { return x[1]; });
  }

  // --- তারিখ ও সরকারি ছুটি (ডেটা js/holidays.js: ২০২৬–২০২৭ তালিকা) ---
  var MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
  var DAYS = ["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];
  function parseDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ""));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function isoDate(d) {
    function z(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }
  function todayDhaka() {
    try {
      var v = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
        year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      return parseDate(v);
    } catch (e) { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  }
  function fmtDate(d) { return bnNum(d.getDate()) + " " + MONTHS[d.getMonth()] + " " + bnNum(d.getFullYear()); }
  function dayDiff(a, b) { return Math.round((a - b) / 86400000); }
  function selectedDate() {
    var el = document.getElementById("whereDate");
    return (el && parseDate(el.value)) || todayDhaka();
  }
  function holidaysOn(d) {
    var key = isoDate(d);
    return (window.HOLIDAYS_ALL || []).filter(function (h) { return h.date === key; });
  }
  function isOffDay(d, set) {
    var w = d.getDay();
    return w === 5 || w === 6 || !!set[isoDate(d)];
  }
  function offRunAround(d, set) {
    // বাছা তারিখ ছুটির দিন হলে সেই টানা ছুটির পুরো পর্বটা
    if (!isOffDay(d, set)) return null;
    var start = new Date(d), end = new Date(d);
    while (isOffDay(new Date(start.getTime() - 86400000), set)) start = new Date(start.getTime() - 86400000);
    while (isOffDay(new Date(end.getTime() + 86400000), set)) end = new Date(end.getTime() + 86400000);
    return { start: start, end: end, len: dayDiff(end, start) + 1 };
  }
  function nextLongBreak(from, set) {
    // বাছা তারিখের পরের টানা ছুটি (সরকারি ছুটি + শুক্র/শনি মিলিয়ে ৩ দিন+)
    for (var i = 1; i <= 120; i++) {
      var d = new Date(from.getTime() + i * 86400000);
      if (!isOffDay(d, set)) continue;
      var run = offRunAround(d, set);
      if (run && run.len >= 3) {
        var hasHol = false;
        for (var j = 0; j < run.len; j++) {
          if (set[isoDate(new Date(run.start.getTime() + j * 86400000))]) hasHol = true;
        }
        if (hasHol) return run;
      }
      i += run ? run.len : 0;
    }
    return null;
  }
  function relLabel(diff) {
    if (diff === 0) return "ওই দিনই";
    if (diff === 1) return "পরের দিন";
    if (diff === -1) return "আগের দিন";
    return diff > 0 ? bnNum(diff) + " দিন পরে" : bnNum(-diff) + " দিন আগে";
  }
  function renderHoliday() {
    var box = document.getElementById("whereHoliday");
    if (!box) return null;
    var d = selectedDate(), all = window.HOLIDAYS_ALL || [];
    var set = {};
    all.forEach(function (h) { set[h.date] = 1; });
    var onDay = holidaysOn(d);
    var weekend = d.getDay() === 5 || d.getDay() === 6;
    var status, statusCls;
    if (onDay.length) {
      status = "🎉 সরকারি ছুটি — " + onDay.map(function (h) { return h.name; }).join(" ও ");
      statusCls = "is-holiday";
    } else if (weekend) {
      status = "🗓️ সাপ্তাহিক ছুটি (" + DAYS[d.getDay()] + ")";
      statusCls = "is-weekend";
    } else {
      status = "💼 কর্মদিবস — ওই দিন সরকারি ছুটি নেই";
      statusCls = "is-workday";
    }
    var run = offRunAround(d, set);
    var breakHtml = "";
    if (run && run.len >= 2) {
      breakHtml = '<p class="where-hol-break">🧳 <strong>টানা ' + bnNum(run.len) + " দিনের ছুটি</strong> — " +
        fmtDate(run.start) + " থেকে " + fmtDate(run.end) + " (সাপ্তাহিক ছুটিসহ)।</p>";
    } else {
      var nb = nextLongBreak(d, set);
      if (nb) {
        breakHtml = '<p class="where-hol-break">🧳 পরের টানা ছুটি: <strong>' + bnNum(nb.len) + " দিন</strong> — " +
          fmtDate(nb.start) + " থেকে " + fmtDate(nb.end) + " (" + relLabel(dayDiff(nb.start, d)) + " শুরু)।</p>";
      }
    }
    // আশেপাশের সরকারি ছুটি: ৭ দিন আগে থেকে ৬০ দিন পরের মধ্যে প্রথম ৫টি
    var nearby = all.map(function (h) {
      return { h: h, d: parseDate(h.date), diff: dayDiff(parseDate(h.date), d) };
    }).filter(function (x) { return x.diff >= -7 && x.diff <= 60; }).slice(0, 5);
    var listHtml;
    if (nearby.length) {
      listHtml = '<ul class="where-hol-list">' + nearby.map(function (x) {
        return '<li' + (x.diff === 0 ? ' class="is-on-day"' : "") + ">" +
          '<span class="where-hol-date"><b>' + bnNum(x.d.getDate()) + "</b><small>" +
          MONTHS[x.d.getMonth()] + "</small></span>" +
          '<span class="where-hol-name"><strong>' + esc(x.h.name) +
          (x.h.moon ? ' <span title="চাঁদ দেখা সাপেক্ষে">🌙</span>' : "") + "</strong>" +
          "<small>" + DAYS[x.d.getDay()] + " · " + esc(x.h.type) +
          (x.h.note ? " · " + esc(x.h.note) : "") + "</small></span>" +
          '<span class="where-hol-rel">' + relLabel(x.diff) + "</span></li>";
      }).join("") + "</ul>";
    } else {
      var after = all.filter(function (h) { return parseDate(h.date) > d; })[0];
      listHtml = '<p class="where-hol-none">' + (after
        ? "আশেপাশে সরকারি ছুটি নেই — পরের ছুটি " + esc(after.name) + ", " + fmtDate(parseDate(after.date)) + "।"
        : "এই তারিখের আশেপাশে তালিকাভুক্ত সরকারি ছুটি নেই (তালিকা ২০২৭ সাল পর্যন্ত)।") + "</p>";
    }
    box.innerHTML =
      '<div class="where-hol-head"><span class="where-hol-title">📅 ' + fmtDate(d) +
      " (" + DAYS[d.getDay()] + ')</span>' +
      '<span class="where-hol-status ' + statusCls + '">' + esc(status) + "</span></div>" +
      breakHtml +
      '<p class="where-hol-sub">আশেপাশের সরকারি ছুটি</p>' + listHtml +
      '<p class="where-hol-foot">🌙 চাঁদ দেখা সাপেক্ষে তারিখ বদলাতে পারে। ' +
      '<a href="public-holidays">সব সরকারি ছুটি দেখুন →</a></p>';
    return { date: d, onDay: onDay, run: run };
  }
  function suggest(scroll) {
    var hol = renderHoliday();
    var fromSel = document.getElementById("whereFrom");
    var fromRaw = fromSel.value;
    // মান হতে পারে জেলা, "উপজেলা (জেলা)", "দর্শনীয় স্থান (জেলা)" বা নিজে লেখা নাম
    var divisions = window.WHERE_TODAY.divisions || {};
    var from = divisions[fromRaw] ? fromRaw : "";
    if (!from) {
      var m = /\(([^()]*)\)\s*$/.exec(fromRaw);
      if (m && divisions[m[1].trim()]) from = m[1].trim();
    }
    if (!from) {
      for (var d in divisions) if (fromRaw.indexOf(d) !== -1) { from = d; break; }
    }
    var fromLabel = (fromSel.selectedOptions && fromSel.selectedOptions[0]
      ? fromSel.selectedOptions[0].textContent.trim() : "") || fromRaw;
    var budget = parseNum(document.getElementById("whereBudget").value);
    var hours = parseFloat(document.getElementById("whereTime").value);
    var err = document.getElementById("whereError");
    if (!fromRaw || !(budget > 0) || !(hours > 0)) {
      err.hidden = false;
      err.textContent = "কোথা থেকে যাবেন, বাজেট আর হাতে সময় — তিনটাই বসান।";
      out.innerHTML = "";
      return;
    }
    err.hidden = true;
    var fromDiv = divisions[from] || "";

    // --- খরচ: পোস্টের হিসাব ঢাকা থেকে ধরা; শুরুর জায়গা অনুযায়ী বদল ---
    // আনুমানিক সড়ক দূরত্ব = সরলরেখার দূরত্ব x ১.৩, যাওয়া-আসা ভাড়া
    // কিলোমিটারে প্রায় ৳৪ ধরে: বদল = (শুরু->জায়গা - ঢাকা->জায়গা) x ৳৪।
    var coords = window.WHERE_TODAY.coords || {};
    function roadKm(a, b) {
      if (!coords[a] || !coords[b]) return null;
      var R = 6371, p1 = coords[a][0] * Math.PI / 180, p2 = coords[b][0] * Math.PI / 180;
      var dp = (coords[b][0] - coords[a][0]) * Math.PI / 180;
      var dl = (coords[b][1] - coords[a][1]) * Math.PI / 180;
      var h = Math.sin(dp / 2) * Math.sin(dp / 2)
        + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
      return 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
    }
    function adjCost(p) {
      // ফেরত: {min, max, km} — km শুরুর জায়গা থেকে আনুমানিক সড়ক দূরত্ব
      if (!p.costMin) return { min: 0, max: 0, km: null };
      var kmFrom = from ? roadKm(from, p.district) : null;
      var kmDhaka = roadKm("ঢাকা", p.district);
      if (kmFrom == null || kmDhaka == null || from === "ঢাকা") {
        return { min: p.costMin, max: p.costMax || p.costMin, km: kmFrom };
      }
      var delta = Math.round((kmFrom - kmDhaka) * 4 / 10) * 10;
      var mn = Math.max(200, p.costMin + delta);
      var mx = Math.max(mn + 100, (p.costMax || p.costMin) + delta);
      return { min: mn, max: mx, km: kmFrom };
    }
    var originLabel = from ? fromLabel : "";
    // সফরের মাপ (0–1): বাজেট ও সময় দুটোই বড় হলেই বড়/দূরের সফর।
    // আগে নিজের জেলা সবসময় +৫০ পেত, তাই ৳১০,০০০ ও ২ দিন দিলেও
    // শুধু নিজের জেলার জায়গাই আসত। এখন মাপ বাড়লে কাছের ওজন কমে,
    // অন্য বিভাগের ওজন বাড়ে; বাজেট/সময়ের কতটা কাজে লাগছে তাও ধরা হয়।
    function clamp01(x) { return Math.max(0, Math.min(1, x)); }
    var budgetNorm = budget > 500 ? clamp01(Math.log(budget / 500) / Math.log(20)) : 0;
    var timeNorm = hours > 3 ? clamp01(Math.log(hours / 3) / Math.log(20 / 3)) : 0;
    var scale = Math.sqrt(budgetNorm * timeNorm);
    var scored = window.WHERE_TODAY.places.map(function (p) {
      var score = 0, why = [];
      if (p.district === from) {
        score += 50 - 85 * Math.pow(scale, 1.5);
        if (scale < 0.7) why.push("আপনার নিজের জেলায়");
      } else if (fromDiv && p.division === fromDiv) {
        score += 30 - 25 * scale;
        if (scale < 0.7) why.push("একই বিভাগে (" + p.division + ")");
      } else {
        score += -20 + 55 * scale * scale;
        if (scale >= 0.5) why.push("দূরে বড় সফরের মতো");
      }
      var ac = adjCost(p);
      var mid = ac.max ? (ac.min + ac.max) / 2 : 0;
      if (ac.max && ac.max <= budget) {
        score += 18 + 22 * clamp01(mid / budget) * (0.3 + 0.7 * scale);
        why.push("বাজেটের মধ্যে");
      } else if (ac.min && ac.min <= budget) {
        score += 12 + 10 * clamp01(mid / budget) * (0.3 + 0.7 * scale);
        why.push("বাজেটের কাছাকাছি");
      } else if (!ac.min) { score += 5; }
      if (p.hours && p.hours <= hours) {
        score += 10 + 18 * clamp01(p.hours / hours) * (0.3 + 0.7 * scale);
        why.push("হাতে থাকা সময়ে ঘোরা যাবে");
      } else if (!p.hours) { score += 5; }
      else { score -= 25 * clamp01((p.hours - hours) / hours); }
      if (p.popular) score += 5 + 10 * scale;
      return { p: p, score: score, why: why, ac: ac };
    }).filter(function (x) {
      // বাজেটের একদম বাইরে (শুরুর জায়গা থেকে সর্বনিম্ন খরচও
      // বাজেটের দেড় গুণের বেশি) বাদ
      return !x.ac.min || x.ac.min <= budget * 1.5;
    });
    scored = shuffle(scored).sort(function (a, b) { return b.score - a.score; });
    // এক জেলার জায়গা দিয়ে পুরো তালিকা ভরবে না (বড় সফরে জেলাপ্রতি সর্বোচ্চ ২)
    var cap = scale >= 0.5 ? 2 : 3, perDistrict = {}, top = [];
    for (var i = 0; i < scored.length && top.length < 6; i++) {
      var dName = scored[i].p.district;
      if ((perDistrict[dName] || 0) >= cap) continue;
      perDistrict[dName] = (perDistrict[dName] || 0) + 1;
      top.push(scored[i]);
    }
    if (top.length < 6) { // তালিকা ছোট হলে বাকিগুলো দিয়ে পূরণ
      for (var j = 0; j < scored.length && top.length < 6; j++) {
        if (top.indexOf(scored[j]) === -1) top.push(scored[j]);
      }
    }
    if (!top.length) {
      out.innerHTML = '<div class="where-empty"><span class="where-empty-ico" aria-hidden="true">🧭</span><strong>এই বাজেটে মিলল না</strong><br>বাজেট একটু বাড়িয়ে আবার চেষ্টা করুন।</div>';
      return;
    }
    var timeLabel = document.getElementById("whereTime").selectedOptions[0].textContent;
    var cards = top.map(function (x, i) {
      var p = x.p;
      var ac = x.ac;
      var cost = ac.min
        ? taka(ac.min) + (ac.max && ac.max !== ac.min ? "–" + taka(ac.max) : "")
        : "গাইডে দেখুন";
      var costLabel = originLabel
        ? "💰 " + esc(originLabel) + " থেকে জনপ্রতি প্রায়"
        : "💰 জনপ্রতি প্রায় (ঢাকা থেকে ধরা)";
      var distLine = (originLabel && ac.km != null)
        ? '<p class="where-dist">📍 ' + esc(originLabel) + " থেকে আনুমানিক "
          + bnNum(Math.round(ac.km / 5) * 5) + " কিমি</p>" : "";
      var tags = x.why.map(function (w) {
        return '<li class="where-tag">✓ ' + esc(w) + "</li>";
      }).join("");
      return '<article class="where-card" style="animation-delay:' + (i * 70) + 'ms">' +
        '<a class="where-thumb" href="' + esc(p.url) + '" aria-label="' + esc(p.title) + '">' +
        (p.cover ? '<img src="' + esc(p.cover) + '" alt="' + esc(p.title) +
          '" loading="lazy" decoding="async" onerror="this.onerror=null;this.remove()">' : "") +
        '<span class="where-rank-badge">' + bnNum(i + 1) + " নম্বর সাজেশন</span>" +
        '<span class="where-district-badge">📍 ' + esc(p.district) + " জেলা</span></a>" +
        '<div class="where-body">' +
        '<h3><a href="' + esc(p.url) + '">' + esc(p.title) + "</a></h3>" +
        '<div class="where-facts">' +
        '<div class="where-fact"><small>' + costLabel + "</small><b>" + cost + "</b></div>" +
        '<div class="where-fact"><small>⏱️ কতক্ষণ লাগবে</small><b>' +
          esc(p.duration || "গাইডে দেখুন") + "</b></div></div>" + distLine +
        (tags ? '<ul class="where-tags" aria-label="কেন এই জায়গা">' + tags + "</ul>" : "") +
        '<a class="where-btn" href="' + esc(p.url) + '">গাইড পড়ুন →</a></div></article>';
    }).join("");
    out.innerHTML = '<div class="where-result-head"><p class="kicker">আপনার জন্য সাজেশন</p>' +
      "<h2>🧭 " + (hol ? "📅 " + fmtDate(hol.date) + " · " : "") + esc(fromLabel || from) + " থেকে · জনপ্রতি <span class=\"where-accent\">" + taka(budget) +
      "</span> · " + esc(timeLabel) + "</h2>" +
      '<p class="where-result-sub">' +
      (scale >= 0.7 ? "বাজেট ও সময় বড় বলে দূরের বড় সফর আগে রাখা হয়েছে — সেরা "
        : scale <= 0.4 ? "বাজেট ও সময় কম বলে কাছের জায়গা আগে রাখা হয়েছে — সেরা "
        : "বাজেট, সময় আর দূরত্ব মিলিয়ে সেরা ") + bnNum(top.length) +
      "টি জায়গা — পছন্দ না হলে আরেকবার সাজান।</p></div>" +
      '<div class="where-grid">' + cards + "</div>" +
      '<div class="where-actions"><button type="button" class="btn btn-outline" id="whereAgain">🔀 আরেকবার সাজান</button>' +
      '<button type="button" class="btn btn-outline" id="whereShare">📤 সাজেশন শেয়ার করুন</button></div>' +
      '<p class="where-note">' + (originLabel && from !== "ঢাকা"
        ? "খরচের হিসাব পোস্টে ঢাকা থেকে ধরা — এখানে <b>" + esc(originLabel)
          + "</b> থেকে দূরত্ব অনুযায়ী আনুমানিক বদলে দেখানো হয়েছে (যাওয়া-আসার ভাড়া কিলোমিটারে প্রায় ৳৪ ধরে)। "
        : "খরচ ও সময় প্রতিটি পোস্টে দেওয়া আনুমানিক হিসাব (ঢাকা থেকে ধরা)। ")
      + "আসল খরচ রুট ও যানবাহনভেদে বদলাবে। " +
      "রওনা হওয়ার আগে গাইড পড়ে সর্বশেষ তথ্য যাচাই করে নিন। সাজেক ও বান্দরবানের নিষেধাজ্ঞার এলাকা সাজেশনে রাখা হয়নি।</p>";
    document.getElementById("whereAgain").addEventListener("click", function () { seed++; suggest(false); });
    document.getElementById("whereShare").addEventListener("click", function () {
      var text = "আজ কোথায় যাব? " + (hol ? fmtDate(hol.date) + " তারিখে " : "") +
        (hol && hol.onDay.length ? "(" + hol.onDay.map(function (h) { return h.name; }).join(" ও ") + " — সরকারি ছুটি) " : "") +
        fromLabel + " থেকে জনপ্রতি " + taka(budget) + " বাজেটে আমার সাজেশন: " +
        top.slice(0, 3).map(function (x) { return x.p.title; }).join(" · ") +
        " — ভ্রমণ আর গল্প: https://vromonargolpo.com/where-today";
      if (navigator.share) { navigator.share({ title: "আজ কোথায় যাব?", text: text }).catch(function () {}); }
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
          document.getElementById("whereShare").textContent = "✅ কপি হয়েছে — পেস্ট করে শেয়ার করুন";
        }).catch(function () {});
      }
    });
    if (scroll) out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); suggest(true); });
  // বাজেট/সময়ের শর্টকাট চিপ
  function wireChips(attr, apply) {
    var chips = form.querySelectorAll("[" + attr + "]");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("is-on"); });
        chip.classList.add("is-on");
        apply(chip.getAttribute(attr));
        suggest(false);
      });
    });
  }
  wireChips("data-budget", function (v) { document.getElementById("whereBudget").value = v; });
  wireChips("data-time", function (v) { document.getElementById("whereTime").value = v; });
  document.getElementById("whereBudget").addEventListener("input", function () {
    form.querySelectorAll("[data-budget]").forEach(function (c) {
      c.classList.toggle("is-on", c.getAttribute("data-budget") === this.value.trim());
    }, this);
  });
  document.getElementById("whereTime").addEventListener("change", function () {
    var v = this.value;
    form.querySelectorAll("[data-time]").forEach(function (c) {
      c.classList.toggle("is-on", c.getAttribute("data-time") === v);
    });
  });
  document.getElementById("whereFrom").addEventListener("change", function () { suggest(false); });
  // তারিখ: আজকের তারিখ (ঢাকার সময়) ডিফল্ট, বদলালেই ছুটির প্যানেল + সাজেশন
  var dateEl = document.getElementById("whereDate");
  if (dateEl) {
    if (!dateEl.value) dateEl.value = isoDate(todayDhaka());
    dateEl.addEventListener("change", function () {
      form.querySelectorAll("[data-date-chip]").forEach(function (c) { c.classList.remove("is-on"); });
      suggest(false);
    });
    wireChips("data-date-chip", function (v) {
      var d = todayDhaka();
      if (v === "tomorrow") d = new Date(d.getTime() + 86400000);
      else if (v === "friday") {
        do { d = new Date(d.getTime() + 86400000); } while (d.getDay() !== 5);
      } else if (v === "holiday") {
        var nx = (window.HOLIDAYS_ALL || []).filter(function (h) { return parseDate(h.date) >= d; })[0];
        if (nx) d = parseDate(nx.date);
      }
      dateEl.value = isoDate(d);
    });
  }
  // সংখ্যার ব্যাখ্যা: এখানে শুধু এখন যাওয়ার সাজেশন (বন্ধ সাজেক ও
  // বান্দরবান বাদ), ভ্রমণ গ্রেডে সব জায়গা (আগে ঘোরা থাকলে টিকের জন্য) —
  // তাই দুই পেজের সংখ্যা আলাদা। HTML-এ নোট থাকলে আবার যোগ করা হয় না।
  if (!document.getElementById("whereCountNote")) {
    var note = document.createElement("p");
    note.className = "where-note";
    note.id = "whereCountNote";
    note.innerHTML = "ℹ️ এখানে শুধু এখন যাওয়ার সাজেশন — বন্ধ সাজেক ও নিষেধাজ্ঞার বান্দরবান বাদ দেওয়া হয়েছে। " +
      "<a href=\"travel-grade\">ভ্রমণ গ্রেডের</a> তালিকায় ওই জায়গাগুলোসহ সব জায়গাই আছে (আগে ঘোরা থাকলে টিক দেওয়ার জন্য), তাই সেখানকার সংখ্যা এখানকার চেয়ে বেশি।";
    var anchor = document.querySelector(".where-note") || out;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(note, anchor.nextSibling);
  }
  // পেজ খুললেই ডিফল্ট সাজেশন দেখাও (স্ক্রল ছাড়া)
  suggest(false);
})();
