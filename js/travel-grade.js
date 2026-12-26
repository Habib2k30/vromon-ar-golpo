/* আমার ভ্রমণ গ্রেড (/travel-grade) — বাংলাদেশের সব পর্যটন স্থানে টিক দিলে
   পয়েন্ট (মোট ১০০) ও গ্রেড (A+/A/A-/B/C/D)। ডেটা: js/travel-grade-data.js
   (tools/build_posts.py সাইটের দর্শনীয় স্থানের পোস্ট থেকে বানায়)।
   লগইন থাকলে অ্যাকাউন্টে সেভ (users/{uid}.travelGrade, js/auth.js),
   লগইন না থাকলে এই ব্রাউজারে (localStorage) থাকে। */
(function () {
  "use strict";
  var DATA = window.TRAVEL_GRADE || { places: [], areas: [], total: 0 };
  var PLACES = DATA.places || [];
  var BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  var GRADES = [
    { g: "A+", min: 80 }, { g: "A", min: 70 }, { g: "A-", min: 60 },
    { g: "B", min: 50 }, { g: "C", min: 40 }, { g: "D", min: 0 }
  ];
  var LS_KEY = "vrg-travel-grade";
  var BASE = /\/en\//.test(location.pathname) ? "../" : "";
  var PAGE = 30;

  var state = {
    visited: {},          // slug -> true
    nameMode: "account",  // account | custom
    customName: "",
    area: (DATA.areas[0] || {}).id || "coxs-bazar",
    tab: "remaining",     // remaining | visited | all | division
    query: "",
    division: "",
    shown: PAGE,
    user: null,
    accountName: "",
    accountPhoto: "",
    visitedAt: {}, badges: [], challengeDone: [],
    district: "", rankOptIn: false, board: null, lastBadge: null,
    groupTrip: {title:"",date:"",place:"",members:[],checks:{hotel:false,bus:false,food:false,ticket:false},budget:0},
    diary: [], reminders: {holiday:true,trip:true,idea:true},
    photoQuiz: {score:0,total:0,best:0,streak:0},
    cloudLoadedFor: null,
    saveTimer: null
  };

  function $(id) { return document.getElementById(id); }
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) {
    return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; });
  }
  function bnNum(n, dec) {
    var s = Number(n).toFixed(dec == null ? 1 : dec);
    return bn(s);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s || "").toLowerCase().replace(/[০-৯]/g, function (d) {
      return String(BN.indexOf(d));
    }).replace(/[\u200c\u200d]/g, "").replace(/['’]/g, "").trim();
  }

  function points() {
    var t = 0;
    Object.keys(state.visited).forEach(function (slug) {
      if (BY_SLUG[slug]) t += BY_SLUG[slug].points;
    });
    return Math.round(t * 100) / 100;
  }
  function visitedCount() {
    return Object.keys(state.visited).filter(function (s) { return BY_SLUG[s]; }).length;
  }
  function gradeOf(p) {
    for (var i = 0; i < GRADES.length; i++) if (p >= GRADES[i].min) return GRADES[i].g;
    return "D";
  }
  function nextGrade(p) {
    var g = gradeOf(p);
    for (var i = 0; i < GRADES.length; i++) {
      if (GRADES[i].g === g) {
        if (i === 0) return null;
        return { g: GRADES[i - 1].g, need: Math.round((GRADES[i - 1].min - p) * 10) / 10 };
      }
    }
    return null;
  }
  function cardName() {
    if (state.nameMode === "custom" && state.customName.trim()) return state.customName.trim();
    return state.accountName || state.customName.trim() || "ভ্রমণপ্রেমী";
  }

  /* ---------- সেভ: ব্রাউজার + অ্যাকাউন্ট ---------- */
  function snapshot() {
    return {
      visited: Object.keys(state.visited).filter(function (s) { return BY_SLUG[s]; }),
      nameMode: state.nameMode,
      customName: state.customName.slice(0, 100),
      area: state.area,
      points: points(),
      grade: gradeOf(points()),
      visitedAt: Object.keys(state.visitedAt).filter(function(s){return BY_SLUG[s]&&state.visited[s];}).map(function(s){return s+"|"+state.visitedAt[s];}),
      badges: state.badges.slice(0,400),
      challengeDone: state.challengeDone.slice(0,60),
      district: state.district, rankOptIn: state.rankOptIn,
      groupTripJson: JSON.stringify(state.groupTrip),
      diaryJson: JSON.stringify(state.diary.slice(0,50)),
      reminderJson: JSON.stringify(state.reminders),
      photoQuizJson: JSON.stringify(state.photoQuiz)
    };
  }
  function applySaved(d) {
    if (!d || typeof d !== "object") return;
    state.visited = {};
    (Array.isArray(d.visited) ? d.visited : []).forEach(function (slug) {
      if (typeof slug === "string" && BY_SLUG[slug]) state.visited[slug] = true;
    });
    if (d.nameMode === "custom" || d.nameMode === "account") state.nameMode = d.nameMode;
    if (typeof d.customName === "string") state.customName = d.customName.slice(0, 100);
    if (typeof d.area === "string" && DATA.areas.some(function (a) { return a.id === d.area; })) {
      state.area = d.area;
    }
    state.visitedAt={};
    (Array.isArray(d.visitedAt)?d.visitedAt:[]).forEach(function(x){var m=String(x).split("|");if(BY_SLUG[m[0]]&&/^\d{4}-\d{2}-\d{2}$/.test(m[1]||""))state.visitedAt[m[0]]=m[1];});
    state.badges=(Array.isArray(d.badges)?d.badges:[]).filter(function(x){return BY_SLUG[String(x).split("|")[0]];}).slice(0,400);
    state.challengeDone=(Array.isArray(d.challengeDone)?d.challengeDone:[]).filter(function(x){return /^\d{4}-\d{2}$/.test(x);});
    if(typeof d.district==="string")state.district=d.district.slice(0,60);
    state.rankOptIn=d.rankOptIn===true;
    try{state.groupTrip=cleanGroup(JSON.parse(d.groupTripJson||"{}"));}catch(e){}
    try{state.diary=(JSON.parse(d.diaryJson||"[]")||[]).filter(function(e){return e&&typeof e==="object";})
      .map(function(e){return{id:String(e.id||"").slice(0,20),title:String(e.title||"").slice(0,80),
        date:/^\d{4}-\d{2}-\d{2}$/.test(e.date||"")?e.date:"",place:BY_SLUG[e.place]?e.place:"",
        text:String(e.text||"").slice(0,500)};}).filter(function(e){return e.title;}).slice(0,50);}catch(e){}
    try{var rm=JSON.parse(d.reminderJson||"{}");state.reminders={holiday:rm.holiday!==false,trip:rm.trip!==false,idea:rm.idea!==false};}catch(e){}
    try{var pq2=JSON.parse(d.photoQuizJson||"{}");
      state.photoQuiz={score:Math.max(0,Math.round(Number(pq2.score)||0)),total:Math.max(0,Math.round(Number(pq2.total)||0)),
        best:Math.max(0,Math.round(Number(pq2.best)||0)),streak:Math.max(0,Math.round(Number(pq2.streak)||0))};}catch(e){}
  }
  function saveLocal() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(snapshot())); } catch (e) {}
  }
  function loadLocal() {
    try {
      var d = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (d) applySaved(d);
    } catch (e) {}
  }
  function setSaveNote(msg) {
    var el = $("tgSaveNote");
    if (el) el.textContent = msg;
  }
  function save() {
    saveLocal();
    renderSummary();
    drawCard();
    if (!state.user || !window.VRGAuth || !window.VRGAuth.saveTravelGrade) {
      setSaveNote("এই ব্রাউজারে সেভ আছে — লগইন করলে অ্যাকাউন্টে সেভ থাকবে, সব ডিভাইসে পাবেন।");
      return;
    }
    setSaveNote("অ্যাকাউন্টে সেভ হচ্ছে…");
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () {
      if(state.rankOptIn&&window.VRGAuth.saveGradeScore)window.VRGAuth.saveGradeScore(boardData()).then(function(){loadBoard();});
      window.VRGAuth.saveTravelGrade(snapshot()).then(function (ok) {
        setSaveNote(ok
          ? "✅ অ্যাকাউন্টে সেভ হয়েছে — অন্য ফোন/কম্পিউটারে লগইন করলেও একই গ্রেড পাবেন।"
          : "⚠️ অ্যাকাউন্টে সেভ হয়নি (নতুন Firestore rules Publish করা বাকি থাকতে পারে) — এই ব্রাউজারে সেভ আছে।");
      });
    }, 450);
  }

  /* ---------- সারাংশ / হিরো ---------- */
  function renderSummary() {
    var p = points(), g = gradeOf(p), vc = visitedCount(), total = PLACES.length;
    var nxt = nextGrade(p);
    if ($("tgPoints")) $("tgPoints").innerHTML =
      bnNum(p, 1) + ' <span class="tg-slash">/</span> ' + bn(100) + " পয়েন্ট";
    if ($("tgGradeBadge")) $("tgGradeBadge").textContent = g;
    if ($("tgProgressFill")) $("tgProgressFill").style.width = Math.min(100, p) + "%";
    if ($("tgNext")) {
      $("tgNext").textContent = nxt
        ? "পরের গ্রেড (" + nxt.g + ") পেতে আর মাত্র " + bnNum(nxt.need, 1) + " পয়েন্ট"
        : "সর্বোচ্চ গ্রেড A+ — অভিনন্দন! 🎉";
    }
    if ($("tgVisitedCount")) $("tgVisitedCount").textContent = bn(vc);
    if ($("tgRemainingCount")) $("tgRemainingCount").textContent = bn(total - vc);
    document.querySelectorAll("[data-tg-tab]").forEach(function (btn) {
      var tab = btn.getAttribute("data-tg-tab");
      var label = { remaining: "বাকি", visited: "ঘোরা", all: "সব", division: "বিভাগ অনুযায়ী" }[tab];
      btn.textContent = tab === "division" ? label
        : label + " " + bn(tab === "remaining" ? total - vc : tab === "visited" ? vc : total);
      btn.classList.toggle("on", state.tab === tab);
      btn.setAttribute("aria-selected", state.tab === tab ? "true" : "false");
    });
    document.querySelectorAll("[data-tg-grade]").forEach(function (el) {
      el.classList.toggle("on", el.getAttribute("data-tg-grade") === g);
    });
    var nameEl = $("tgAccountName");
    if (nameEl) nameEl.textContent = state.accountName || "লগইন করলে অ্যাকাউন্টের নাম বসবে";
    document.querySelectorAll("[data-tg-name-mode]").forEach(function (btn) {
      var on = btn.getAttribute("data-tg-name-mode") === state.nameMode;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-tg-area]").forEach(function (btn) {
      var on = btn.getAttribute("data-tg-area") === state.area;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = (on ? "✓ " : "") + btn.getAttribute("data-tg-area-label");
    });
    var credit = $("tgAreaCredit");
    var area = DATA.areas.filter(function (a) { return a.id === state.area; })[0];
    if (credit && area) credit.textContent = area.credit ? "কার্ডের ছবি: " + area.credit : "";
  }

  /* ---------- তালিকা ---------- */
  function filtered() {
    var q = norm(state.query);
    return PLACES.filter(function (p) {
      var seen = !!state.visited[p.slug];
      if (state.tab === "remaining" && seen) return false;
      if (state.tab === "visited" && !seen) return false;
      if (state.tab === "division" && state.division && p.division !== state.division) return false;
      if (!q) return true;
      var hay = norm(p.name + " " + p.district + " " + p.division + " " +
                     p.slug.replace(/-/g, " ") + " " + (p.en || ""));
      return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
    });
  }
  function rowHtml(p, serial) {
    var seen = !!state.visited[p.slug];
    return '<li class="tg-row' + (seen ? " is-seen" : "") + '" data-tg-row="' + esc(p.slug) + '">' +
      '<span class="tg-serial" aria-hidden="true">' + bn(serial) + "</span>" +
      '<button type="button" class="tg-check" data-tg-toggle="' + esc(p.slug) + '" ' +
      'aria-pressed="' + (seen ? "true" : "false") + '" ' +
      'aria-label="' + esc(p.name) + (seen ? " ঘোরা হয়েছে — টিক তুলুন" : " ঘুরেছি — টিক দিন") + '">' +
      (seen ? "✓" : "") + "</button>" +
      '<span class="tg-place"><strong>' + esc(p.name) + "</strong>" +
      "<small>" + esc(p.district) + " · " + esc(p.division) + " বিভাগ</small></span>" +
      '<span class="tg-pts">+' + bnNum(p.points, 2) + " পয়েন্ট</span>" +
      '<a class="tg-guide" href="' + BASE + 'posts/' + esc(p.slug) + '" aria-label="' +
      esc(p.name) + ' গাইড পড়ুন">গাইড →</a></li>';
  }
  function renderList() {
    var list = filtered();
    var wrap = $("tgList");
    if (!wrap) return;
    var shown = list.slice(0, state.shown);
    if (!list.length) {
      wrap.innerHTML = '<li class="tg-empty">' +
        (state.tab === "visited"
          ? "এখনো কোনো জায়গায় টিক দেননি — বাকি তালিকা থেকে ঘোরা জায়গায় টিক দিন।"
          : state.tab === "remaining" && !state.query
            ? "🎉 সব জায়গাই ঘোরা শেষ — পুরো ১০০ পয়েন্ট!"
            : "এই নামে কোনো জায়গা পাওয়া যায়নি — অন্য নাম বা জেলা দিয়ে খুঁজুন।") + "</li>";
    } else if (state.tab === "division") {
      var html = "", lastDiv = "", serial = 0;
      shown.forEach(function (p) {
        if (p.division !== lastDiv) {
          lastDiv = p.division;
          html += '<li class="tg-div-head">' + esc(lastDiv) + " বিভাগ</li>";
        }
        serial++;
        html += rowHtml(p, serial);
      });
      wrap.innerHTML = html;
    } else {
      wrap.innerHTML = shown.map(function (p, i) { return rowHtml(p, i + 1); }).join("");
    }
    var more = $("tgMore");
    if (more) {
      more.hidden = list.length <= state.shown;
      more.textContent = "আরও দেখুন — বাকি " + bn(list.length - shown.length) + "টি";
    }
    var note = $("tgListNote");
    if (note) {
      note.textContent = state.tab === "remaining"
        ? "টিক দিলেই পয়েন্ট যোগ হয়ে জায়গাটা এই তালিকা থেকে সরে যাবে।"
        : state.tab === "visited"
          ? "টিক তুলে নিলে জায়গাটা আবার বাকি তালিকায় ফিরে আসবে, পয়েন্টও কমবে।"
          : "সিরিয়াল অনুযায়ী সব জায়গা — বিখ্যাত জায়গায় পয়েন্ট বেশি।";
    }
  }
  function renderAll() { renderSummary(); renderList(); drawCard(); renderExtras(); }

  function toggle(slug, btn) {
    var p = BY_SLUG[slug];
    if (!p) return;
    var wasSeen = !!state.visited[slug];
    if (wasSeen) { delete state.visited[slug]; delete state.visitedAt[slug];
      state.badges=state.badges.filter(function(x){return x.split("|")[0]!==slug;});
    } else { state.visited[slug] = true; state.visitedAt[slug]=todayStr(); unlockBadge(slug); }
    var row = btn && btn.closest ? btn.closest("[data-tg-row]") : null;
    var leaves = row && ((state.tab === "remaining" && !wasSeen) ||
                         (state.tab === "visited" && wasSeen));
    if (leaves && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      row.classList.add("is-leaving");
      var tag = document.createElement("span");
      tag.className = "tg-added";
      tag.textContent = wasSeen ? "−" + bnNum(p.points, 2) + " কমলো"
                                : "+" + bnNum(p.points, 2) + " যোগ হলো";
      row.appendChild(tag);
      renderSummary();
      drawCard();
      setTimeout(function () { renderList(); }, 420);
    } else {
      renderAll();
    }
    save();
  }

  /* ---------- শেয়ার কার্ড (Canvas 1080×1350) ---------- */
  var imgCache = {};
  function loadImg(src, cors) {
    var key = (cors ? "c:" : "") + src;
    if (imgCache[key]) return imgCache[key];
    imgCache[key] = new Promise(function (resolve) {
      var im = new Image();
      if (cors) im.crossOrigin = "anonymous";
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = src;
    });
    return imgCache[key];
  }
  function drawCover(c, img, W, H) {
    var scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function bnDate(d) {
    var months = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই",
                  "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
    return bn(d.getDate()) + " " + months[d.getMonth()] + " " + bn(d.getFullYear());
  }
  var drawSeq = 0;
  function drawCard() {
    var canvas = $("tgCanvas");
    if (!canvas || !canvas.getContext) return Promise.resolve(false);
    var seq = ++drawSeq;
    var area = DATA.areas.filter(function (a) { return a.id === state.area; })[0] || DATA.areas[0] || {};
    var fonts = Promise.resolve();
    if (document.fonts && document.fonts.load) {
      fonts = Promise.all([
        document.fonts.load('800 90px "Noto Serif Bengali"'),
        document.fonts.load('700 44px "Hind Siliguri"'),
        document.fonts.load('800 44px "Hind Siliguri"')
      ]).catch(function () {});
    }
    return Promise.all([
      fonts,
      area.img ? loadImg(/^https?:/.test(area.img) ? area.img : BASE + area.img, /^https?:/.test(area.img)) : Promise.resolve(null),
      loadImg(BASE + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png"), false),
      loadImg(BASE + "images/home-cover.jpg", false)
    ]).then(function (r) {
      if (seq !== drawSeq) return false;
      var bg = r[1] || r[3], logo = r[2];
      var W = canvas.width, H = canvas.height;
      var c = canvas.getContext("2d");
      var p = points(), g = gradeOf(p), vc = visitedCount(), total = PLACES.length;
      // পটভূমি
      var grad = c.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#42a5f5"); grad.addColorStop(0.55, "#0d47a1");
      grad.addColorStop(1, "#071426");
      c.fillStyle = grad; c.fillRect(0, 0, W, H);
      if (bg) drawCover(c, bg, W, H);
      var shade = c.createLinearGradient(0, 0, 0, H);
      shade.addColorStop(0, "rgba(7,20,38,.18)");
      shade.addColorStop(0.42, "rgba(7,20,38,0)");
      shade.addColorStop(0.72, "rgba(7,20,38,.42)");
      shade.addColorStop(1, "rgba(7,20,38,.78)");
      c.fillStyle = shade; c.fillRect(0, 0, W, H);
      c.textAlign = "center";
      // তারিখ উপরে বামে (ট্রান্সপারেন্ট), লোগো উপরে ডানে (আসল লোগো হুবহু)
      c.save();
      c.shadowColor = "rgba(0,0,0,.65)"; c.shadowBlur = 14; c.shadowOffsetY = 3;
      c.fillStyle = "#fff"; c.textAlign = "left";
      c.font = '700 40px "Hind Siliguri", sans-serif';
      c.fillText(bnDate(new Date()), 48, 78);
      c.restore();
      if (logo) {
        var lw = 300, lh = lw * logo.naturalHeight / logo.naturalWidth;
        c.save();
        c.shadowColor = "rgba(255,255,255,.55)"; c.shadowBlur = 18;
        c.drawImage(logo, W - lw - 40, 26, lw, lh);
        c.restore();
      }
      // শিরোনাম + বড় গ্রেড রিং
      c.save();
      c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 18; c.shadowOffsetY = 4;
      c.fillStyle = "#fff";
      c.font = '800 86px "Noto Serif Bengali", serif';
      c.fillText("আমার ভ্রমণ গ্রেড", W / 2, 430);
      c.restore();
      var cx = W / 2, cy = 700, R = 185;
      c.save();
      c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 34; c.shadowOffsetY = 12;
      c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2);
      c.fillStyle = "#ffffff"; c.fill();
      c.restore();
      // প্রগ্রেস আর্ক (পয়েন্ট অনুযায়ী)
      c.lineWidth = 26; c.lineCap = "round";
      c.beginPath(); c.arc(cx, cy, R - 8, 0, Math.PI * 2);
      c.strokeStyle = "#ffe0b2"; c.stroke();
      if (p > 0) {
        c.beginPath();
        c.arc(cx, cy, R - 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(100, p) / 100);
        c.strokeStyle = "#f57c00"; c.stroke();
      }
      c.lineWidth = 7;
      c.beginPath(); c.arc(cx, cy, R - 38, 0, Math.PI * 2);
      c.strokeStyle = "#ffb74d"; c.stroke();
      c.fillStyle = "#ef6c00";
      c.font = '800 190px "Hind Siliguri", sans-serif';
      c.textBaseline = "middle";
      c.fillText(g, cx, cy + 8);
      c.textBaseline = "alphabetic";
      // পয়েন্ট লাইন + লোড বার
      c.save();
      c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 12; c.shadowOffsetY = 3;
      c.fillStyle = "#fff";
      c.font = '800 52px "Hind Siliguri", sans-serif';
      c.fillText(bnNum(p, 1) + " / " + bn(100) + " পয়েন্ট  |  " +
                 bn(vc) + "/" + bn(total) + " জায়গা ঘোরা", W / 2, 990);
      c.restore();
      var barX = 120, barW = W - 240, barY = 1022, barH = 26;
      roundRect(c, barX, barY, barW, barH, 13);
      c.fillStyle = "rgba(255,255,255,.35)"; c.fill();
      if (p > 0) {
        roundRect(c, barX, barY, Math.max(barH, barW * Math.min(100, p) / 100), barH, 13);
        var bg2 = c.createLinearGradient(barX, 0, barX + barW, 0);
        bg2.addColorStop(0, "#ffb74d"); bg2.addColorStop(1, "#f4511e");
        c.fillStyle = bg2; c.fill();
      }
      c.fillStyle = "#fff";
      c.font = '700 34px "Hind Siliguri", sans-serif';
      c.fillText(bnNum(p, 1) + "%", W / 2, barY + barH + 46);
      // নামের পিল
      var nameText = "ছবি ও গ্রেড: " + cardName();
      c.font = '700 42px "Hind Siliguri", sans-serif';
      var nameW = Math.min(W - 140, c.measureText(nameText).width + 110);
      roundRect(c, (W - nameW) / 2, 1128, nameW, 74, 37);
      c.fillStyle = "rgba(7,26,51,.88)"; c.fill();
      c.strokeStyle = "rgba(255,183,77,.8)"; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = "#ffb74d";
      c.beginPath(); c.arc((W - nameW) / 2 + 42, 1165, 9, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc((W + nameW) / 2 - 42, 1165, 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff";
      c.fillText(nameText, W / 2, 1180, nameW - 120);
      // নিচের ছোট বার: ছবি হালকা দেখা যাবে, লেখা মাঝখানে, লোগো নেই
      var barTop = H - 148;
      c.fillStyle = "rgba(5,18,38,.82)";
      c.fillRect(0, barTop, W, 148);
      c.fillStyle = "#ff9800"; c.fillRect(0, barTop, W, 6);
      c.fillStyle = "#fff";
      c.font = '700 42px "Hind Siliguri", sans-serif';
      var line1 = "নিজের গ্রেড জানতে আসুন";
      var w1 = c.measureText(line1).width;
      c.fillText(line1, W / 2, barTop + 58);
      c.strokeStyle = "#ff9800"; c.lineWidth = 4; c.lineCap = "round";
      [[70, (W - w1) / 2 - 34], [(W + w1) / 2 + 34, W - 70]].forEach(function (seg) {
        if (seg[1] - seg[0] < 30) return;
        c.beginPath(); c.moveTo(seg[0], barTop + 44); c.lineTo(seg[1], barTop + 44); c.stroke();
        c.fillStyle = "#ff9800";
        c.beginPath(); c.arc(seg[0] === 70 ? seg[1] : seg[0], barTop + 44, 8, 0, Math.PI * 2); c.fill();
      });
      // ওয়েবসাইট লিংক ছোট ও স্পষ্ট, বাঁকা কমলা দাগসহ (লক — বদলানো যাবে না)
      c.font = '800 54px "Hind Siliguri", sans-serif';
      var left = "vromonargolpo", right = ".com";
      var lw2 = c.measureText(left).width, rw2 = c.measureText(right).width;
      var startX = (W - lw2 - rw2) / 2;
      c.textAlign = "left";
      c.fillStyle = "#ffffff"; c.fillText(left, startX, barTop + 122);
      c.fillStyle = "#ff9800"; c.fillText(right, startX + lw2, barTop + 122);
      c.textAlign = "center";
      c.strokeStyle = "#ff9800"; c.lineWidth = 6; c.lineCap = "round";
      c.beginPath();
      c.moveTo(startX + 6, barTop + 134);
      c.quadraticCurveTo(W / 2, barTop + 150, startX + lw2 + rw2 - 22, barTop + 132);
      c.stroke();
      c.fillStyle = "#ff9800";
      c.beginPath(); c.arc(startX + lw2 + rw2 - 8, barTop + 131, 7, 0, Math.PI * 2); c.fill();
      return true;
    });
  }

  function caption() {
    return "আমার ভ্রমণ গ্রেড " + gradeOf(points()) + " 🏆 " +
      bnNum(points(), 1) + "/" + bn(100) + " পয়েন্ট, " +
      bn(visitedCount()) + "/" + bn(PLACES.length) + " জায়গা ঘোরা!\n" +
      "আপনার গ্রেড কত? জানতে আসুন 👉 https://vromonargolpo.com/travel-grade\n" +
      "#ভ্রমণ #বাংলাদেশ #TravelBangladesh #ভ্রমণগ্রেড";
  }
  function setStatus(msg) {
    var el = $("tgStatus");
    if (el) el.textContent = msg;
  }
  function canvasBlob() {
    return drawCard().then(function () {
      return new Promise(function (resolve) {
        var canvas = $("tgCanvas");
        if (canvas.toBlob) canvas.toBlob(resolve, "image/png");
        else resolve(null);
      });
    });
  }
  function download() {
    return canvasBlob().then(function (blob) {
      if (!blob) { setStatus("কার্ড তৈরি হয়নি — আবার চেষ্টা করুন।"); return false; }
      var file = null;
      try { file = new File([blob], "amar-vromon-grade.png", { type: "image/png" }); } catch (e) {}
      var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent || "") ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      if (isIOS && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: "আমার ভ্রমণ গ্রেড", text: caption() })
          .then(function () { setStatus("✅ শেয়ার শিট থেকে “Save Image” দিলে Photos-এ সেভ হবে।"); return true; })
          .catch(function () { return showModal(blob); });
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = "amar-vromon-grade.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      setStatus("✅ কার্ড ডাউনলোড হয়েছে — ফেসবুকে শেয়ার করুন!");
      return true;
    });
  }
  function showModal(blob) {
    var modal = $("tgModal"), img = $("tgModalImg");
    if (!modal || !img) return false;
    img.src = URL.createObjectURL(blob);
    modal.hidden = false;
    setStatus("ছবির উপর চেপে ধরে Save to Photos করুন।");
    return true;
  }
  function shareFb() {
    return canvasBlob().then(function (blob) {
      var file = null;
      try { file = blob && new File([blob], "amar-vromon-grade.png", { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: "আমার ভ্রমণ গ্রেড", text: caption() })
          .then(function () { setStatus("✅ শেয়ার হয়েছে!"); })
          .catch(function () {});
      }
      window.open("https://www.facebook.com/sharer/sharer.php?u=" +
        encodeURIComponent("https://vromonargolpo.com/travel-grade") +
        "&quote=" + encodeURIComponent(caption()), "_blank", "noopener,width=640,height=560");
      setStatus("ফেসবুক শেয়ার খুলেছে — কার্ডের ছবিটা ডাউনলোড করে পোস্টে যোগ করুন।");
    });
  }


  /* ---------- ভবিষ্যৎ ফিচার: তুলনা / র‍্যাংক / চ্যালেঞ্জ / ব্যাজ / অটো টিক ---------- */
  function todayStr(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function monthStr(){return todayStr().slice(0,7);}
  function districtsVisited(){var s={};Object.keys(state.visited).forEach(function(x){if(BY_SLUG[x])s[BY_SLUG[x].district]=1;});return Object.keys(s).length;}
  function meSummary(){return{name:cardName(),photo:state.accountPhoto||"",points:points(),grade:gradeOf(points()),visited:visitedCount(),districts:districtsVisited()};}
  function boardData(){var m=meSummary();m.district=state.district;var w=weekStats();m.weekPoints=w.points;m.weekVisited=w.visited;m.weekKey=w.key;return m;}
  function unlockBadge(slug){
    if(!state.badges.some(function(x){return x.split("|")[0]===slug;}))state.badges.unshift(slug+"|"+todayStr());
    state.lastBadge=slug;
    var cm=monthStr();
    if(challengeCount()>=3&&state.challengeDone.indexOf(cm)===-1)state.challengeDone.unshift(cm);
  }
  function challengeCount(){var cm=monthStr();return Object.keys(state.visitedAt).filter(function(s){return state.visited[s]&&state.visitedAt[s].slice(0,7)===cm;}).length;}
  function avatarHtml(name,photo,cls){
    if(photo&&/^https:\/\//.test(photo))return '<img class="'+cls+'" src="'+esc(photo)+'" alt="'+esc(name)+' প্রোফাইল ছবি" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=&quot;'+cls+' tg-avatar-fallback&quot;>'+esc((name||"ভ").trim().charAt(0))+'</span>\'">';
    return '<span class="'+cls+' tg-avatar-fallback">'+esc((name||"ভ").trim().charAt(0))+'</span>';
  }
  function personHtml(m,label){
    return '<div class="tg-vs-person">'+avatarHtml(m.name,m.photo,"tg-avatar")+
      '<strong>'+esc(m.name)+'</strong><small>'+esc(label)+'</small>'+
      '<span class="tg-vs-grade">'+esc(m.grade)+'</span>'+
      '<b>'+bnNum(m.points,1)+' পয়েন্ট</b>'+
      '<small>'+bn(m.visited)+' জায়গা · '+bn(m.districts)+' জেলা</small>'+
      '<span class="tg-vs-bar"><i style="width:'+Math.min(100,m.points)+'%"></i></span></div>';
  }
  var friend=null;
  function parseFriend(){
    try{var q=new URLSearchParams(location.search).get("vs");if(!q)return null;
      var d=JSON.parse(decodeURIComponent(escape(atob(q.replace(/-/g,"+").replace(/_/g,"/")))));
      if(!d||typeof d!=="object")return null;
      return{name:String(d.name||"বন্ধু").slice(0,100),photo:/^https:\/\//.test(d.photo||"")?String(d.photo).slice(0,500):"",
        points:Math.max(0,Math.min(100,Number(d.points)||0)),grade:gradeOf(Math.max(0,Math.min(100,Number(d.points)||0))),
        visited:Math.max(0,Math.min(400,Math.round(Number(d.visited)||0))),districts:Math.max(0,Math.min(64,Math.round(Number(d.districts)||0)))};
    }catch(e){return null;}
  }
  function compareLink(){
    var m=meSummary();
    var enc=btoa(unescape(encodeURIComponent(JSON.stringify(m)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return "https://vromonargolpo.com/travel-grade?vs="+enc;
  }
  function renderCompare(){
    var box=$("tgCompare");if(!box)return;
    var me=meSummary();
    if(!friend){box.innerHTML='<p class="tg-extra-note">১ লিংক পাঠান → ২ বন্ধু খুলে নিজের জায়গায় টিক দেবে → ৩ দুজনের গ্রেড পাশাপাশি দেখুন। আপনার ছবি, নাম আর গ্রেড লিংকেই থাকবে।</p>'+personHtml(me,"আপনি");return;}
    var lead=me.points===friend.points?"দুজনে সমান! 🤝":(me.points>friend.points?me.name:friend.name)+" এগিয়ে আছেন 🏆";
    box.innerHTML='<p class="tg-lead-pill">'+esc(lead)+'</p><div class="tg-vs">'+personHtml(friend,"বন্ধু")+'<span class="tg-vs-mid">VS</span>'+personHtml(me,"আপনি")+'</div>'+
      '<p class="tg-extra-note">পার্থক্য মাত্র '+bnNum(Math.abs(me.points-friend.points),1)+' পয়েন্ট — আরেকটা জায়গা ঘুরলেই এগিয়ে যাওয়া যাবে!</p>';
  }
  function renderRank(){
    var box=$("tgRank");if(!box)return;
    var sel=$("tgDistrict");
    if(sel&&sel.value!==state.district)sel.value=state.district;
    if(!state.board){box.innerHTML='<p class="tg-extra-note">র‍্যাংক বোর্ড লোড হচ্ছে… লগইন করে “র‍্যাংকে যোগ দিন” চাপলেই আপনার নাম, ছবি, জেলা আর পয়েন্ট বোর্ডে উঠবে (ইমেইল দেখাবে না)।</p>';return;}
    var all=state.board, mine=state.user?all.filter(function(x){return x.uid===state.user.uid;})[0]:null;
    var dist=state.district?all.filter(function(x){return x.district===state.district;}):[];
    function rankIn(list){if(!mine)return null;var i=list.indexOf(mine);return i===-1?null:i+1;}
    var rAll=rankIn(all),rDist=rankIn(dist);
    var head=mine?('<p class="tg-lead-pill">সারাদেশে #'+bn(rAll)+' / '+bn(all.length)+(state.district?' · '+esc(state.district)+' জেলায় #'+bn(rDist)+' / '+bn(dist.length):"")+'</p>')
      :'<p class="tg-extra-note">এখনো র‍্যাংকে যোগ দেননি — লগইন করে নিচের বোতাম চাপুন।</p>';
    var list=(state.district?dist:all).slice(0,10);
    box.innerHTML=head+(list.length?'<ol class="tg-rank-list">'+list.map(function(x,i){
      return '<li class="'+(mine&&x.uid===mine.uid?"is-me":"")+'"><b>'+bn(i+1)+'</b>'+avatarHtml(x.name,x.photo,"tg-avatar-sm")+
      '<span><strong>'+esc(x.name||"ভ্রমণপ্রেমী")+'</strong><small>'+esc(x.district||"বাংলাদেশ")+' · '+bn(x.visited||0)+' জায়গা</small></span>'+
      '<em>'+esc(x.grade||"D")+' · '+bnNum(x.points||0,1)+'</em></li>';}).join("")+"</ol>"
      :'<p class="tg-extra-note">এই জেলায় এখনো কেউ র‍্যাংকে যোগ দেয়নি — আপনিই প্রথম হোন!</p>');
  }
  function loadBoard(){
    if(!window.VRGAuth||!window.VRGAuth.loadGradeBoard)return;
    window.VRGAuth.loadGradeBoard().then(function(b){state.board=b||[];renderRank();renderWeekly();});
  }
  function renderChallengeBadge(){
    var c=$("tgChallenge");
    if(c){var n=challengeCount(),done=state.challengeDone.indexOf(monthStr())!==-1;
      var months=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
      c.innerHTML='<p class="tg-lead-pill">'+months[new Date().getMonth()]+' চ্যালেঞ্জ: নতুন ৩ জায়গা</p>'+
      '<div class="tg-vs-bar tg-challenge-bar"><i style="width:'+Math.min(100,n/3*100)+'%"></i></div>'+
      '<p class="tg-extra-note">'+(done?"🎉 চ্যালেঞ্জ শেষ — মাসের ব্যাজ পেয়েছেন!":bn(Math.min(n,3))+"/৩ জায়গা হয়েছে — আর "+bn(Math.max(0,3-n))+"টা নতুন জায়গায় টিক দিলেই মাসের ব্যাজ।")+'</p>';}
    var b=$("tgBadges");if(!b)return;
    if(!state.badges.length){b.innerHTML='<p class="tg-extra-note">নতুন জায়গায় টিক দিলেই সেই জায়গার সোনালি ব্যাজ আনলক হবে — মাস-সালসহ অ্যাকাউন্টে সেভ থাকবে।</p>';return;}
    b.innerHTML='<div class="tg-badge-grid">'+state.badges.slice(0,12).map(function(x){
      var s=x.split("|"),p=BY_SLUG[s[0]];if(!p)return"";
      return '<button type="button" class="tg-badge" data-tg-badge="'+esc(s[0])+'"><span>🏅</span><strong>'+esc(p.name)+'</strong><small>'+esc(p.district)+' · '+bn(s[1]||"")+'</small></button>';}).join("")+'</div>'+
      '<p class="tg-extra-note">ব্যাজে চাপ দিলে শেয়ার কার্ড তৈরি হবে। মোট ব্যাজ: '+bn(state.badges.length)+'টি</p>';
    b.querySelectorAll("[data-tg-badge]").forEach(function(btn){btn.addEventListener("click",function(){state.lastBadge=btn.getAttribute("data-tg-badge");drawBadgeCard();var el=$("tgBadgeStage");if(el)el.hidden=false;});});
  }
  function planSlugs(){try{var v=JSON.parse(localStorage.getItem("vrg-trip-plan")||"[]");return Array.isArray(v)?v:[];}catch(e){return[];}}
  function renderAutoTick(){
    var box=$("tgAutoTick");if(!box)return;
    var pending=planSlugs().filter(function(s){return BY_SLUG[s]&&!state.visited[s];});
    if(!pending.length){box.innerHTML='<p class="tg-extra-note">ট্রিপ প্ল্যানে জায়গা যোগ করুন (<a href="'+BASE+'map#places">পিন-ম্যাপ</a>) — ট্রিপ শেষ হলে এখান থেকে এক ক্লিকে সব জায়গায় অটো টিক পড়বে, পয়েন্ট যোগ হবে আর ব্যাজও মিলবে।</p>';return;}
    box.innerHTML='<p class="tg-extra-note">আপনার ট্রিপ প্ল্যানে <strong>'+bn(pending.length)+'টি</strong> জায়গা বাকি আছে:</p><ul class="tg-plan-list">'+
      pending.slice(0,10).map(function(s){return "<li>📍 "+esc(BY_SLUG[s].name)+" <small>("+esc(BY_SLUG[s].district)+")</small></li>";}).join("")+
      (pending.length>10?"<li>…আরও "+bn(pending.length-10)+"টি</li>":"")+"</ul>"+
      '<button type="button" class="tg-btn tg-btn-download" id="tgAutoTickBtn">✅ ট্রিপ শেষ — সব অটো টিক দিন</button>';
    var btn=$("tgAutoTickBtn");
    if(btn)btn.addEventListener("click",function(){
      pending.forEach(function(s){state.visited[s]=true;state.visitedAt[s]=todayStr();unlockBadge(s);});
      var rest=planSlugs().filter(function(s){return pending.indexOf(s)===-1;});
      try{localStorage.setItem("vrg-trip-plan",JSON.stringify(rest));}catch(e){}
      try{window.dispatchEvent(new CustomEvent("vrg-plan-changed",{detail:rest}));}catch(e){}
      renderAll();save();setStatus("✅ "+bn(pending.length)+"টি জায়গায় অটো টিক পড়েছে — পয়েন্ট ও ব্যাজ যোগ হয়েছে!");
    });
  }
  function renderExtras(){renderCompare();renderRank();renderChallengeBadge();renderAutoTick();renderFuture();}
  /* তুলনা + ব্যাজ শেয়ার কার্ড */
  function drawShareBase(c,W,H,bg,logo,title){
    var grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#42a5f5");grad.addColorStop(.55,"#0d47a1");grad.addColorStop(1,"#071426");
    c.fillStyle=grad;c.fillRect(0,0,W,H);if(bg)drawCover(c,bg,W,H);
    var sh=c.createLinearGradient(0,0,0,H);sh.addColorStop(0,"rgba(7,20,38,.25)");sh.addColorStop(.45,"rgba(7,20,38,.05)");sh.addColorStop(1,"rgba(7,20,38,.82)");
    c.fillStyle=sh;c.fillRect(0,0,W,H);c.textAlign="center";
    c.save();c.shadowColor="rgba(0,0,0,.65)";c.shadowBlur=14;c.fillStyle="#fff";c.textAlign="left";
    c.font='700 40px "Hind Siliguri",sans-serif';c.fillText(bnDate(new Date()),48,78);c.restore();
    if(logo){var lw=300,lh=lw*logo.naturalHeight/logo.naturalWidth;c.drawImage(logo,W-lw-40,26,lw,lh);}
    c.save();c.shadowColor="rgba(0,0,0,.55)";c.shadowBlur=18;c.fillStyle="#fff";
    c.font='800 78px "Noto Serif Bengali",serif';c.fillText(title,W/2,320);c.restore();
    var barTop=H-148;c.fillStyle="rgba(5,18,38,.85)";c.fillRect(0,barTop,W,148);
    c.fillStyle="#ff9800";c.fillRect(0,barTop,W,6);c.fillStyle="#fff";
    c.font='700 42px "Hind Siliguri",sans-serif';c.fillText("নিজের গ্রেড জানতে আসুন",W/2,barTop+58);
    c.font='800 54px "Hind Siliguri",sans-serif';
    var left="vromonargolpo",right=".com",lw2=c.measureText(left).width,rw2=c.measureText(right).width,sx=(W-lw2-rw2)/2;
    c.textAlign="left";c.fillStyle="#fff";c.fillText(left,sx,barTop+122);
    c.fillStyle="#ff9800";c.fillText(right,sx+lw2,barTop+122);c.textAlign="center";
    c.strokeStyle="#ff9800";c.lineWidth=6;c.lineCap="round";c.beginPath();
    c.moveTo(sx+6,barTop+134);c.quadraticCurveTo(W/2,barTop+150,sx+lw2+rw2-22,barTop+132);c.stroke();
  }
  function drawPersonCanvas(c,m,x,y,photoImg){
    c.save();c.beginPath();c.arc(x,y,105,0,Math.PI*2);c.closePath();
    if(photoImg){c.clip();var s=Math.max(210/photoImg.naturalWidth,210/photoImg.naturalHeight);
      c.drawImage(photoImg,x-photoImg.naturalWidth*s/2,y-photoImg.naturalHeight*s/2,photoImg.naturalWidth*s,photoImg.naturalHeight*s);}
    else{c.fillStyle="#e3f0fd";c.fill();c.fillStyle="#0d47a1";c.font='800 96px "Hind Siliguri",sans-serif';c.textBaseline="middle";c.fillText((m.name||"ভ").charAt(0),x,y+6);c.textBaseline="alphabetic";}
    c.restore();
    c.lineWidth=9;c.strokeStyle="#ffb74d";c.beginPath();c.arc(x,y,105,0,Math.PI*2);c.stroke();
    c.fillStyle="#fff";c.font='800 46px "Hind Siliguri",sans-serif';c.fillText(m.name,x,y+175,400);
    c.beginPath();c.arc(x,y+300,92,0,Math.PI*2);c.fillStyle="#fff";c.fill();
    c.lineWidth=12;c.strokeStyle="#f57c00";c.stroke();
    c.fillStyle="#ef6c00";c.font='800 96px "Hind Siliguri",sans-serif';c.textBaseline="middle";c.fillText(m.grade,x,y+308);c.textBaseline="alphabetic";
    c.fillStyle="#fff";c.font='800 48px "Hind Siliguri",sans-serif';c.fillText(bnNum(m.points,1)+" পয়েন্ট",x,y+465);
    c.font='700 38px "Hind Siliguri",sans-serif';c.fillText(bn(m.visited)+" জায়গা · "+bn(m.districts)+" জেলা",x,y+525);
  }
  function extraAssets(){return Promise.all([loadImg(BASE+"images/home-cover.jpg",false),loadImg(BASE+(document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png"),false)]);}
  function drawCompareCard(){
    var canvas=$("tgCompareCanvas");if(!canvas)return Promise.resolve(false);
    var me=meSummary(),fr=friend||{name:"বন্ধু",photo:"",points:0,grade:"D",visited:0,districts:0};
    return Promise.all([extraAssets(),
      fr.photo?loadImg(fr.photo,true):Promise.resolve(null),
      me.photo?loadImg(me.photo,true):Promise.resolve(null)]).then(function(r){
      var c=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
      drawShareBase(c,W,H,r[0][0],r[0][1],"বন্ধুর সঙ্গে গ্রেড তুলনা");
      drawPersonCanvas(c,fr,W*0.27,520,r[1]);
      drawPersonCanvas(c,me,W*0.73,520,r[2]);
      c.fillStyle="#ff9800";c.beginPath();c.arc(W/2,700,58,0,Math.PI*2);c.fill();
      c.fillStyle="#fff";c.font='800 52px "Hind Siliguri",sans-serif';c.textBaseline="middle";c.fillText("VS",W/2,704);c.textBaseline="alphabetic";
      return true;});
  }
  function drawBadgeCard(){
    var canvas=$("tgBadgeCanvas");if(!canvas||!state.lastBadge)return Promise.resolve(false);
    var p=BY_SLUG[state.lastBadge];if(!p)return Promise.resolve(false);
    var when=(state.badges.filter(function(x){return x.split("|")[0]===p.slug;})[0]||"").split("|")[1]||todayStr();
    return extraAssets().then(function(r){
      var c=canvas.getContext("2d"),W=canvas.width,H=canvas.height;
      drawShareBase(c,W,H,r[0],r[1],"নতুন ব্যাজ আনলক!");
      var cx=W/2,cy=620;
      c.save();c.shadowColor="rgba(0,0,0,.5)";c.shadowBlur=36;c.beginPath();c.arc(cx,cy,215,0,Math.PI*2);
      var g=c.createLinearGradient(cx-215,cy-215,cx+215,cy+215);g.addColorStop(0,"#ffe082");g.addColorStop(.55,"#ffb300");g.addColorStop(1,"#f57c00");
      c.fillStyle=g;c.fill();c.restore();
      c.lineWidth=10;c.strokeStyle="#fff3e0";c.beginPath();c.arc(cx,cy,188,0,Math.PI*2);c.stroke();
      c.font="150px sans-serif";c.fillText("🏅",cx,cy+62);
      c.fillStyle="#fff";c.font='800 76px "Noto Serif Bengali",serif';c.fillText(p.name,cx,950,920);
      c.font='700 44px "Hind Siliguri",sans-serif';
      c.fillText(p.district+" · +"+bnNum(p.points,2)+" পয়েন্ট · "+bn(when),cx,1020);
      c.fillText("ব্যাজ: "+cardName(),cx,1095,920);
      return true;});
  }
  function shareCanvas(canvasId,filename,text){
    var canvas=$(canvasId);if(!canvas)return;
    var draw=canvasId==="tgCompareCanvas"?drawCompareCard():drawBadgeCard();
    draw.then(function(){canvas.toBlob(function(blob){
      if(!blob)return;var file=null;try{file=new File([blob],filename,{type:"image/png"});}catch(e){}
      if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:"ভ্রমণ আর গল্প",text:text}).catch(function(){});return;}
      var url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
      setTimeout(function(){URL.revokeObjectURL(url);},4000);setStatus("✅ শেয়ার কার্ড ডাউনলোড হয়েছে!");
    },"image/png");});
  }
  function initExtras(){
    friend=parseFriend();
    var sel=$("tgDistrict");
    if(sel){var seen={},opts='<option value="">নিজের জেলা বেছে নিন</option>';
      PLACES.forEach(function(p){if(!seen[p.district]){seen[p.district]=1;opts+='<option value="'+esc(p.district)+'">'+esc(p.district)+'</option>';}});
      sel.innerHTML=opts;sel.value=state.district;
      sel.addEventListener("change",function(){state.district=sel.value;save();renderRank();});}
    initFuture();renderExtras();drawCompareCard();
    var tries=0;(function waitBoard(){if(window.VRGAuth&&window.VRGAuth.loadGradeBoard)loadBoard();else if(++tries<60)setTimeout(waitBoard,150);})();
    window.addEventListener("vrg-plan-synced",renderAutoTick);
    var cl=$("tgCompareLink");
    if(cl)cl.addEventListener("click",function(){
      var link=compareLink();
      if(navigator.share){navigator.share({title:"আমার ভ্রমণ গ্রেড",text:"আমার গ্রেড "+gradeOf(points())+" — তোমার কত? তুলনা করো 👉",url:link}).catch(function(){});return;}
      if(navigator.clipboard)navigator.clipboard.writeText(link).then(function(){setStatus("✅ তুলনার লিংক কপি হয়েছে — বন্ধুকে পাঠান!");});
    });
    var cc=$("tgCompareCardBtn");
    if(cc)cc.addEventListener("click",function(){var s=$("tgCompareStage");if(s)s.hidden=false;drawCompareCard();});
    var cd=$("tgCompareDownload");
    if(cd)cd.addEventListener("click",function(){shareCanvas("tgCompareCanvas","grade-compare.png",caption());});
    var bd=$("tgBadgeDownload");
    if(bd)bd.addEventListener("click",function(){shareCanvas("tgBadgeCanvas","new-badge.png","নতুন ব্যাজ আনলক 🏅 https://vromonargolpo.com/travel-grade");});
    var join=$("tgRankJoin");
    if(join)join.addEventListener("click",function(){
      if(!state.user){setStatus("র‍্যাংকে যোগ দিতে আগে Google/ইমেইল দিয়ে লগইন করুন।");var g=$("tgGoogle");if(g)g.scrollIntoView({behavior:"smooth",block:"center"});return;}
      if(!state.district){setStatus("আগে নিজের জেলা বেছে নিন।");if(sel)sel.focus();return;}
      state.rankOptIn=true;save();
      if(window.VRGAuth&&window.VRGAuth.saveGradeScore)window.VRGAuth.saveGradeScore(boardData()).then(function(ok){
        setStatus(ok?"✅ র‍্যাংক বোর্ডে যোগ হয়েছে!":"⚠️ বোর্ডে ওঠেনি — নতুন Firestore rules Publish করা বাকি থাকতে পারে।");loadBoard();});
    });
  }

  /* ---------- future3: সাপ্তাহিক লিডারবোর্ড / গ্রুপ ট্রিপ / ছবি কুইজ / ডায়েরি / রিমাইন্ডার ---------- */
  function mondayKey(d){d=new Date(d||new Date());var day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function weekStats(){var wk=mondayKey(),pts=0,n=0;
    Object.keys(state.visitedAt).forEach(function(s){var at=state.visitedAt[s];
      if(state.visited[s]&&BY_SLUG[s]&&mondayKey(new Date(at+"T12:00:00"))===wk){pts+=BY_SLUG[s].points;n++;}});
    return{key:wk,points:Math.round(pts*100)/100,visited:n};}
  function renderWeekly(){
    var box=$("tgWeekly");if(!box)return;
    var wk=weekStats();
    var head='<p class="tg-lead-pill">এই সপ্তাহে আপনার: '+bnNum(wk.points,1)+' পয়েন্ট · '+bn(wk.visited)+'টি নতুন জায়গা</p>';
    if(!state.board){box.innerHTML=head+'<p class="tg-extra-note">সাপ্তাহিক বোর্ড লোড হচ্ছে…</p>';return;}
    var rows=state.board.filter(function(x){return x.weekKey===wk.key&&(x.weekPoints||0)>0;})
      .sort(function(a,b){return (b.weekPoints||0)-(a.weekPoints||0)||(b.points||0)-(a.points||0);});
    if(!rows.length){box.innerHTML=head+'<p class="tg-extra-note">এই সপ্তাহে এখনো কেউ বোর্ডে ওঠেনি — র‍্যাংকে যোগ দেওয়া থাকলে নতুন জায়গায় টিক দিলেই আপনার নাম এখানে উঠবে।</p>';return;}
    var max=rows[0].weekPoints||1, mine=state.user?rows.filter(function(x){return x.uid===state.user.uid;})[0]:null;
    function podium(x,rank,cls){
      if(!x)return '<div class="tg-podium-slot '+cls+'"></div>';
      return '<div class="tg-podium-slot '+cls+(mine&&x.uid===mine.uid?" is-me":"")+'">'+
        (rank===1?'<span class="tg-crown" aria-hidden="true">👑</span>':"")+
        avatarHtml(x.name,x.photo,"tg-avatar")+
        '<strong>'+esc(x.name||"ভ্রমণপ্রেমী")+'</strong>'+
        (mine&&x.uid===mine.uid?'<span class="tg-me-badge">আপনার অবস্থান</span>':"")+
        '<span class="tg-week-pill">'+esc(x.grade||"D")+' · '+bnNum(x.weekPoints||0,1)+' পয়েন্ট</span>'+
        '<div class="tg-podium-step">'+bn(rank)+'</div></div>';}
    var html=head+'<div class="tg-podium-band">সেরা তিন ভ্রমণপ্রেমী</div><div class="tg-podium">'+
      podium(rows[1],2,"is-second")+podium(rows[0],1,"is-first")+podium(rows[2],3,"is-third")+'</div>';
    if(rows.length>3)html+='<ol class="tg-rank-list">'+rows.slice(3,10).map(function(x,i){
      return '<li class="'+(mine&&x.uid===mine.uid?"is-me":"")+'"><b>'+bn(i+4)+'</b>'+avatarHtml(x.name,x.photo,"tg-avatar-sm")+
      '<span><strong>'+esc(x.name||"ভ্রমণপ্রেমী")+'</strong><small>'+esc(x.district||"বাংলাদেশ")+' · এই সপ্তাহে '+bn(x.weekVisited||0)+' জায়গা</small>'+
      '<span class="tg-vs-bar"><i style="width:'+Math.round((x.weekPoints||0)/max*100)+'%"></i></span></span>'+
      '<em>'+esc(x.grade||"D")+' · '+bnNum(x.weekPoints||0,1)+'</em></li>';}).join("")+"</ol>";
    if(mine&&rows.indexOf(mine)>=10)html+='<p class="tg-extra-note">আপনার সাপ্তাহিক অবস্থান: #'+bn(rows.indexOf(mine)+1)+' / '+bn(rows.length)+'</p>';
    else if(!mine)html+='<p class="tg-extra-note">আপনি এখনো সাপ্তাহিক বোর্ডে নেই — উপরে জেলা র‍্যাংকে যোগ দিন, তারপর নতুন জায়গায় টিক দিন।</p>';
    box.innerHTML=html;
  }
  /* গ্রুপ ট্রিপ */
  var GROUP_CHECKS=[["hotel","🏨 হোটেল বুকিং"],["bus","🚌 বাস/ট্রেন টিকিট"],["food","🍛 খাবারের পরিকল্পনা"],["ticket","🎟️ জায়গার টিকিট/অনুমতি"]];
  function groupLink(){
    var enc=btoa(unescape(encodeURIComponent(JSON.stringify(state.groupTrip)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return "https://vromonargolpo.com/travel-grade?group="+enc;
  }
  function cleanGroup(g){g=(g&&typeof g==="object")?g:{};
    return{title:String(g.title||"").slice(0,80),date:/^\d{4}-\d{2}-\d{2}$/.test(g.date||"")?g.date:"",
      place:String(g.place||"").slice(0,80),
      members:(Array.isArray(g.members)?g.members:[]).map(function(x){return String(x).slice(0,50);}).filter(Boolean).slice(0,20),
      checks:{hotel:!!(g.checks&&g.checks.hotel),bus:!!(g.checks&&g.checks.bus),food:!!(g.checks&&g.checks.food),ticket:!!(g.checks&&g.checks.ticket)},
      budget:Math.max(0,Math.min(10000000,Math.round(Number(g.budget)||0)))};}
  function renderGroupTrip(){
    var box=$("tgGroupTrip");if(!box||box.contains(document.activeElement))return;
    var g=state.groupTrip,per=g.members.length?Math.round(g.budget/g.members.length):0;
    box.innerHTML=
    '<label class="tg-field">ট্রিপের নাম<input type="text" id="tgGroupTitle" maxlength="80" placeholder="যেমন: কক্সবাজার বন্ধু ট্রিপ" value="'+esc(g.title)+'"></label>'+
    '<div class="tg-two"><label class="tg-field">তারিখ<input type="date" id="tgGroupDate" value="'+esc(g.date)+'"></label>'+
    '<label class="tg-field">জায়গা<input type="text" id="tgGroupPlace" maxlength="80" placeholder="কোথায় যাবেন" value="'+esc(g.place)+'"></label></div>'+
    '<label class="tg-field">মোট বাজেট (৳)<input type="number" id="tgGroupBudget" min="0" inputmode="numeric" placeholder="যেমন: 30000" value="'+(g.budget||"")+'"></label>'+
    '<p class="tg-extra-note" id="tgGroupPer">'+(g.members.length?"জনপ্রতি প্রায় ৳"+bn(per.toLocaleString("en-IN"))+" ("+bn(g.members.length)+" জন) — আনুমানিক, যাওয়ার আগে যাচাই করুন।":"বন্ধু যোগ করলে জনপ্রতি খরচ দেখাবে।")+'</p>'+
    '<div class="tg-member-row"><input type="text" id="tgMemberName" maxlength="50" placeholder="বন্ধুর নাম লিখুন" aria-label="বন্ধুর নাম">'+
    '<button type="button" class="tg-btn tg-btn-copy" id="tgMemberAdd">➕ যোগ করুন</button></div>'+
    '<div class="tg-chips">'+g.members.map(function(m,i){return '<span class="tg-chip">'+esc(m)+
      '<button type="button" data-tg-member-del="'+i+'" aria-label="'+esc(m)+' বাদ দিন">×</button></span>';}).join("")+'</div>'+
    '<div class="tg-checks">'+GROUP_CHECKS.map(function(c){
      return '<label><input type="checkbox" data-tg-group-check="'+c[0]+'"'+(g.checks[c[0]]?" checked":"")+'> '+c[1]+'</label>';}).join("")+'</div>'+
    '<button type="button" class="tg-btn tg-btn-download" id="tgGroupShare" style="width:100%">🔗 বন্ধুদের আমন্ত্রণ লিংক পাঠান</button>'+
    '<p class="tg-extra-note">লিংক খুললেই বন্ধুর ফোনে এই ট্রিপের নাম, তারিখ, সদস্য, চেকলিস্ট আর বাজেট দেখাবে।</p>';
    function bind(id,key){var el=$(id);if(el)el.addEventListener("input",function(){
      state.groupTrip[key]=key==="budget"?Math.max(0,Math.round(Number(el.value)||0)):el.value.slice(0,80);saveLocal();save();
      var pp=$("tgGroupPer");if(pp&&state.groupTrip.members.length)pp.textContent="জনপ্রতি প্রায় ৳"+bn(Math.round(state.groupTrip.budget/state.groupTrip.members.length).toLocaleString("en-IN"))+" ("+bn(state.groupTrip.members.length)+" জন) — আনুমানিক, যাওয়ার আগে যাচাই করুন।";});}
    bind("tgGroupTitle","title");bind("tgGroupDate","date");bind("tgGroupPlace","place");bind("tgGroupBudget","budget");
    var add=$("tgMemberAdd");
    if(add)add.addEventListener("click",function(){var inp=$("tgMemberName"),v=(inp.value||"").trim();
      if(!v||state.groupTrip.members.length>=20)return;state.groupTrip.members.push(v.slice(0,50));save();renderGroupTrip();});
    box.querySelectorAll("[data-tg-member-del]").forEach(function(b){b.addEventListener("click",function(){
      state.groupTrip.members.splice(+b.getAttribute("data-tg-member-del"),1);save();renderGroupTrip();});});
    box.querySelectorAll("[data-tg-group-check]").forEach(function(c){c.addEventListener("change",function(){
      state.groupTrip.checks[c.getAttribute("data-tg-group-check")]=c.checked;save();});});
    var sh=$("tgGroupShare");
    if(sh)sh.addEventListener("click",function(){var link=groupLink(),g2=state.groupTrip;
      var text="👨‍👩‍👧‍👦 "+(g2.title||"বন্ধুদের গ্রুপ ট্রিপ")+(g2.place?" — "+g2.place:"")+(g2.date?" · "+bnDate(new Date(g2.date+"T12:00:00")):"")+"\nআমাদের ট্রিপে যোগ দাও 👉";
      if(navigator.share){navigator.share({title:g2.title||"গ্রুপ ট্রিপ",text:text,url:link}).catch(function(){});return;}
      if(navigator.clipboard)navigator.clipboard.writeText(text+" "+link).then(function(){setStatus("✅ আমন্ত্রণ লিংক কপি হয়েছে — বন্ধুদের পাঠান!");});});
  }
  /* ছবি কুইজ */
  var pq={current:null,options:[],answered:false};
  function pqPool(){return PLACES.filter(function(p){return p.img&&p.district!=="বান্দরবান"&&p.name.indexOf("সাজেক")===-1;});}
  function newPhotoQuestion(){
    var pool=pqPool();if(pool.length<4)return;
    var ans=pool[Math.floor(Math.random()*pool.length)],opts=[ans],guard=0;
    while(opts.length<4&&guard++<200){var x=pool[Math.floor(Math.random()*pool.length)];
      if(opts.every(function(o){return o.name!==x.name;}))opts.push(x);}
    opts.sort(function(){return Math.random()-.5;});
    pq={current:ans,options:opts,answered:false};renderPhotoQuiz();
  }
  function renderPhotoQuiz(){
    var box=$("tgPhotoQuiz");if(!box)return;
    if(!pq.current){box.innerHTML='<p class="tg-extra-note">ছবি লোড হচ্ছে…</p>';return;}
    var q=state.photoQuiz,p=pq.current;
    box.innerHTML='<p class="tg-lead-pill">স্কোর '+bn(q.score)+'/'+bn(q.total)+' · ধারা '+bn(q.streak)+' 🔥 · সেরা ধারা '+bn(q.best)+'</p>'+
    '<img class="tg-pq-img" src="'+esc(p.img)+'" alt="কোন জায়গা? ছবি দেখে চিনুন" loading="lazy" referrerpolicy="no-referrer">'+
    (p.credit?'<p class="tg-area-credit">ছবি: '+esc(p.credit)+'</p>':"")+
    '<p class="tg-pq-q">ছবিটা কোন জায়গার?</p><div class="tg-pq-opts">'+
    pq.options.map(function(o,i){return '<button type="button" class="tg-pq-opt" data-tg-pq="'+i+'"'+(pq.answered?" disabled":"")+'>'+bn(i+1)+'. '+esc(o.name)+'</button>';}).join("")+'</div>'+
    '<div id="tgPqResult" aria-live="polite"></div>';
    var img=box.querySelector(".tg-pq-img");
    if(img)img.addEventListener("error",function(){if(!pq.answered)newPhotoQuestion();});
    box.querySelectorAll("[data-tg-pq]").forEach(function(b){b.addEventListener("click",function(){
      if(pq.answered)return;pq.answered=true;
      var pick=pq.options[+b.getAttribute("data-tg-pq")],ok=pick.slug===p.slug;
      state.photoQuiz.total++;if(ok){state.photoQuiz.score++;state.photoQuiz.streak++;
        state.photoQuiz.best=Math.max(state.photoQuiz.best,state.photoQuiz.streak);}else state.photoQuiz.streak=0;
      box.querySelectorAll("[data-tg-pq]").forEach(function(x,i){x.disabled=true;
        if(pq.options[i].slug===p.slug)x.classList.add("is-right");
        else if(x===b)x.classList.add("is-wrong");});
      var r=$("tgPqResult");
      if(r)r.innerHTML='<p class="tg-extra-note">'+(ok?"✅ ঠিক! ":"❌ ভুল — সঠিক উত্তর ")+'<strong>'+esc(p.name)+'</strong> ('+esc(p.district)+' জেলা)। '+
        '<a href="'+BASE+'posts/'+esc(p.slug)+'">গাইড পড়ুন →</a></p>'+
        '<button type="button" class="tg-btn tg-btn-download" id="tgPqNext" style="width:100%">পরের ছবি →</button>';
      var nx=$("tgPqNext");if(nx)nx.addEventListener("click",newPhotoQuestion);
      save();
    });});
  }
  /* ডায়েরি */
  function diaryPhotos(){try{return JSON.parse(localStorage.getItem("vrg-diary-photos")||"{}");}catch(e){return{};}}
  function renderDiary(){
    var box=$("tgDiary");if(!box||box.contains(document.activeElement))return;
    var photos=diaryPhotos();
    var opts='<option value="">জায়গা বেছে নিন (ঐচ্ছিক)</option>'+PLACES.map(function(p){
      return '<option value="'+esc(p.slug)+'">'+esc(p.name)+' ('+esc(p.district)+')</option>';}).join("");
    box.innerHTML=
    '<label class="tg-field">শিরোনাম<input type="text" id="tgDiaryTitle" maxlength="80" placeholder="যেমন: কক্সবাজারে সূর্যাস্ত"></label>'+
    '<div class="tg-two"><label class="tg-field">তারিখ<input type="date" id="tgDiaryDate" value="'+todayStr()+'"></label>'+
    '<label class="tg-field">জায়গা<select id="tgDiaryPlace">'+opts+'</select></label></div>'+
    '<label class="tg-field">ছোট গল্প<textarea id="tgDiaryText" maxlength="500" rows="3" placeholder="সেদিনের অনুভূতি লিখুন…"></textarea></label>'+
    '<label class="tg-field">নিজের ছবি (ঐচ্ছিক, এই ফোনেই থাকবে)<input type="file" id="tgDiaryPhoto" accept="image/*"></label>'+
    '<button type="button" class="tg-btn tg-btn-download" id="tgDiaryAdd" style="width:100%">📔 ডায়েরিতে সেভ করুন</button>'+
    '<div class="tg-diary-list">'+(state.diary.length?state.diary.map(function(e){
      var p=BY_SLUG[e.place],img=photos[e.id]||(p&&p.img)||"";
      return '<article class="tg-diary-entry">'+(img?'<img src="'+esc(img)+'" alt="'+esc(e.title)+'" loading="lazy" referrerpolicy="no-referrer">':"")+
      '<div><strong>'+esc(e.title)+'</strong><small>'+(e.date?bnDate(new Date(e.date+"T12:00:00")):"")+
      (p?" · 📍 "+esc(p.name)+", "+esc(p.district):"")+'</small>'+
      (e.text?'<p>'+esc(e.text)+'</p>':"")+
      (p&&state.visited[p.slug]?'<span class="tg-stamp">🏅 '+esc(p.name)+' স্ট্যাম্প</span>':"")+
      '<button type="button" class="tg-diary-del" data-tg-diary-del="'+esc(e.id)+'">মুছুন</button></div></article>';}).join("")
      :'<p class="tg-extra-note">এখনো ডায়েরি খালি — প্রথম ভ্রমণের গল্পটা লিখুন। লেখা অ্যাকাউন্টে সেভ থাকবে, নিজের ছবি এই ফোনেই থাকবে।</p>')+'</div>';
    var add=$("tgDiaryAdd");
    if(add)add.addEventListener("click",function(){
      var title=($("tgDiaryTitle").value||"").trim();if(!title){$("tgDiaryTitle").focus();return;}
      var entry={id:String(Date.now()),title:title.slice(0,80),
        date:/^\d{4}-\d{2}-\d{2}$/.test($("tgDiaryDate").value)?$("tgDiaryDate").value:todayStr(),
        place:BY_SLUG[$("tgDiaryPlace").value]?$("tgDiaryPlace").value:"",
        text:($("tgDiaryText").value||"").trim().slice(0,500)};
      var file=$("tgDiaryPhoto").files&&$("tgDiaryPhoto").files[0];
      function done(){state.diary.unshift(entry);state.diary=state.diary.slice(0,50);save();
        if(document.activeElement)document.activeElement.blur();renderDiary();setStatus("✅ ডায়েরিতে সেভ হয়েছে!");}
      if(!file){done();return;}
      var url=URL.createObjectURL(file),im=new Image();
      im.onload=function(){try{var sc=Math.min(1,800/Math.max(im.naturalWidth,im.naturalHeight));
        var cv=document.createElement("canvas");cv.width=Math.round(im.naturalWidth*sc);cv.height=Math.round(im.naturalHeight*sc);
        cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
        var all=diaryPhotos();all[entry.id]=cv.toDataURL("image/jpeg",.82);
        localStorage.setItem("vrg-diary-photos",JSON.stringify(all));}catch(e){}
        URL.revokeObjectURL(url);done();};
      im.onerror=function(){URL.revokeObjectURL(url);done();};
      im.src=url;
    });
    box.querySelectorAll("[data-tg-diary-del]").forEach(function(b){b.addEventListener("click",function(){
      var id=b.getAttribute("data-tg-diary-del");
      state.diary=state.diary.filter(function(e){return e.id!==id;});
      try{var all=diaryPhotos();delete all[id];localStorage.setItem("vrg-diary-photos",JSON.stringify(all));}catch(e){}
      save();renderDiary();});});
  }
  /* রিমাইন্ডার */
  function nextHoliday(){var t=todayStr();
    return (window.HOLIDAYS_ALL||[]).filter(function(h){return h.date>=t;})
      .sort(function(a,b){return a.date<b.date?-1:1;})[0]||null;}
  function daysTo(dateStr){return Math.round((new Date(dateStr+"T12:00:00")-new Date(todayStr()+"T12:00:00"))/86400000);}
  function weeklyIdea(){var rem=PLACES.filter(function(p){return !state.visited[p.slug]&&p.district!=="বান্দরবান"&&p.name.indexOf("সাজেক")===-1;});
    if(!rem.length)return null;var h=0,wk=mondayKey();
    for(var i=0;i<wk.length;i++)h=(h*31+wk.charCodeAt(i))>>>0;return rem[h%rem.length];}
  function renderReminder(){
    var box=$("tgReminder");if(!box||box.contains(document.activeElement))return;
    var r=state.reminders,hol=nextHoliday(),idea=weeklyIdea(),g=state.groupTrip;
    function row(key,label,detail){return '<label class="tg-rem-row"><input type="checkbox" data-tg-rem="'+key+'"'+(r[key]?" checked":"")+'>'+
      '<span><strong>'+label+'</strong><small>'+detail+'</small></span></label>';}
    box.innerHTML=
    row("holiday","🎉 সরকারি ছুটির রিমাইন্ডার",hol?("পরের ছুটি: "+esc(hol.name)+" — "+bnDate(new Date(hol.date+"T12:00:00"))+
      (daysTo(hol.date)===0?" (আজই!)":" (আর "+bn(daysTo(hol.date))+" দিন)")+(hol.moon?" · চাঁদ দেখার উপর নির্ভরশীল, তারিখ বদলাতে পারে":"")):"ছুটির তালিকা লোড হচ্ছে…")+
    row("trip","🧳 বুক করা ট্রিপের রিমাইন্ডার",g.date?("গ্রুপ ট্রিপ: "+esc(g.title||g.place||"ট্রিপ")+" — "+bnDate(new Date(g.date+"T12:00:00"))+
      (daysTo(g.date)>=0?" (আর "+bn(daysTo(g.date))+" দিন)":" (তারিখ পেরিয়ে গেছে)")):"গ্রুপ ট্রিপে তারিখ বসালে এখানে কাউন্টডাউন দেখাবে।")+
    row("idea","💡 সাপ্তাহিক ভ্রমণ আইডিয়া",idea?("এই সপ্তাহের আইডিয়া: "+esc(idea.name)+" ("+esc(idea.district)+') — <a href="'+BASE+'posts/'+esc(idea.slug)+'">গাইড পড়ুন →</a>'):"সব জায়গাই ঘোরা শেষ!")+
    '<button type="button" class="tg-btn tg-btn-fb" id="tgRemNotify" style="width:100%">🔔 ব্রাউজার নোটিফিকেশন চালু করুন</button>'+
    '<p class="tg-extra-note" id="tgRemNote">পেজ খুললেই কাছের ছুটি/ট্রিপের কথা মনে করিয়ে দেব। সাইটের পুশ নোটিফিকেশন আলাদাভাবে বেল আইকন থেকে চালু করা যায়।</p>';
    box.querySelectorAll("[data-tg-rem]").forEach(function(c){c.addEventListener("change",function(){
      state.reminders[c.getAttribute("data-tg-rem")]=c.checked;save();});});
    var btn=$("tgRemNotify");
    if(btn)btn.addEventListener("click",function(){
      if(!("Notification" in window)){$("tgRemNote").textContent="এই ব্রাউজারে নোটিফিকেশন নেই — পেজ খুললেই এখানে রিমাইন্ডার দেখাব।";return;}
      Notification.requestPermission().then(function(perm){
        $("tgRemNote").textContent=perm==="granted"?"✅ নোটিফিকেশন চালু — কাছের ছুটি/ট্রিপ এলে জানাব।":"নোটিফিকেশন অনুমতি পাওয়া যায়নি — পেজ খুললেই এখানে রিমাইন্ডার দেখাব।";
        if(perm==="granted")maybeNotify(true);});});
    maybeNotify(false);
  }
  function maybeNotify(force){
    if(!("Notification" in window)||Notification.permission!=="granted")return;
    var msgs=[],hol=nextHoliday(),g=state.groupTrip;
    if(state.reminders.holiday&&hol&&daysTo(hol.date)<=7)msgs.push("🎉 "+hol.name+" — আর "+bn(Math.max(0,daysTo(hol.date)))+" দিন! ভ্রমণের পরিকল্পনা করুন।");
    if(state.reminders.trip&&g.date&&daysTo(g.date)>=0&&daysTo(g.date)<=7)msgs.push("🧳 "+(g.title||"আপনার ট্রিপ")+" — আর "+bn(daysTo(g.date))+" দিন!");
    if(!msgs.length)return;
    var key="vrg-rem-notified-"+todayStr();
    if(!force&&localStorage.getItem(key))return;
    try{new Notification("ভ্রমণ আর গল্প — রিমাইন্ডার",{body:msgs.join(" "),icon:BASE+"images/logo.png"});}catch(e){}
    try{localStorage.setItem(key,"1");}catch(e){}
  }
  function renderFuture(){renderWeekly();renderGroupTrip();renderDiary();renderReminder();
    if(!pq.current&&$("tgPhotoQuiz"))newPhotoQuestion();}
  function initFuture(){
    try{var q=new URLSearchParams(location.search).get("group");
      if(q){var d=JSON.parse(decodeURIComponent(escape(atob(q.replace(/-/g,"+").replace(/_/g,"/")))));
        var cg=cleanGroup(d);
        if(JSON.stringify(cg)!==JSON.stringify(state.groupTrip)){state.groupTrip=cg;saveLocal();
          setTimeout(function(){setStatus("👨‍👩‍👧‍👦 বন্ধুর গ্রুপ ট্রিপে যোগ দিয়েছেন — নিচে দেখুন!");},600);}}
    }catch(e){}
    renderFuture();
  }

  /* ---------- অ্যাকাউন্ট ---------- */
  function accountNameOf(u) {
    var saved = "";
    try { saved = (JSON.parse(localStorage.getItem("vrg-profile") || "{}").displayName) || ""; } catch (e) {}
    return saved || (u && u.displayName) || (u && u.email ? u.email.split("@")[0] : "");
  }
  function onUser(u) {
    state.user = u || null;
    state.accountName = u ? accountNameOf(u) : "";
    state.accountPhoto = u && /^https:\/\//.test(u.photoURL||"") ? u.photoURL : "";
    if(!state.district){try{state.district=(JSON.parse(localStorage.getItem("vrg-profile")||"{}").district)||"";}catch(e){}}
    var loginBox = $("tgLoginNote");
    if (loginBox) loginBox.hidden = !!u;
    if (!u) {
      state.cloudLoadedFor = null;
      setSaveNote("এই ব্রাউজারে সেভ আছে — লগইন করলে অ্যাকাউন্টে সেভ থাকবে, সব ডিভাইসে পাবেন।");
      renderSummary(); drawCard(); renderExtras();
      return;
    }
    if (state.cloudLoadedFor === u.uid) { renderSummary(); drawCard(); renderExtras(); return; }
    state.cloudLoadedFor = u.uid;
    if (!window.VRGAuth || !window.VRGAuth.loadTravelGrade) return;
    setSaveNote("অ্যাকাউন্ট থেকে আপনার গ্রেড আনা হচ্ছে…");
    window.VRGAuth.loadTravelGrade().then(function (cloud) {
      if (!state.user || state.user.uid !== u.uid) return;
      if (cloud) {
        applySaved(cloud);
        saveLocal();
        setSaveNote("✅ অ্যাকাউন্ট থেকে সেভ করা গ্রেড আনা হয়েছে।");
      } else {
        // অ্যাকাউন্টে আগে কিছু নেই — এই ব্রাউজারের টিকগুলোই অ্যাকাউন্টে উঠবে
        save();
      }
      var input = $("tgCustomName");
      if (input) input.value = state.customName;
      renderAll();
    });
  }

  /* ---------- ইভেন্ট ---------- */
  function init() {
    if (!$("tgList")) return;
    // সংখ্যার ব্যাখ্যা: এই তালিকায় বন্ধ/নিষেধাজ্ঞার জায়গাও আছে (আগে ঘোরা
    // থাকলে টিকের জন্য); 'আজ কোথায় যাব?' সাজেশনে সেগুলো বাদ — তাই সংখ্যা
    // আলাদা। HTML-এ নোট থাকলে আবার যোগ করা হয় না।
    if (!$("tgCountNote")) {
      var allNote = document.querySelector(".tg-all-note p");
      if (allNote) {
        var span = document.createElement("span");
        span.id = "tgCountNote";
        span.innerHTML = "<br>বন্ধ/নিষেধাজ্ঞার জায়গা (সাজেক ও বান্দরবান) এই তালিকায় আছে শুধু আগে ঘোরা থাকলে টিক দেওয়ার জন্য — তাই " +
          "<a href=\"where-today\">‘আজ কোথায় যাব?’</a>-এর এখন-যাওয়ার সাজেশনের সংখ্যা এর চেয়ে কম।";
        allNote.appendChild(span);
      }
    }
    loadLocal();
    var input = $("tgCustomName");
    if (input) input.value = state.customName;
    renderAll();
    setSaveNote("এই ব্রাউজারে সেভ আছে — লগইন করলে অ্যাকাউন্টে সেভ থাকবে, সব ডিভাইসে পাবেন।");

    document.querySelectorAll("[data-tg-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.tab = btn.getAttribute("data-tg-tab");
        state.shown = PAGE;
        var divWrap = $("tgDivisionWrap");
        if (divWrap) divWrap.hidden = state.tab !== "division";
        renderSummary(); renderList();
      });
    });
    var search = $("tgSearch");
    if (search) search.addEventListener("input", function () {
      state.query = search.value; state.shown = PAGE; renderList();
    });
    var divSel = $("tgDivision");
    if (divSel) divSel.addEventListener("change", function () {
      state.division = divSel.value; state.shown = PAGE; renderList();
    });
    $("tgList").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-tg-toggle]") : null;
      if (btn) toggle(btn.getAttribute("data-tg-toggle"), btn);
    });
    var more = $("tgMore");
    if (more) more.addEventListener("click", function () {
      state.shown += PAGE; renderList();
    });
    document.querySelectorAll("[data-tg-name-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.nameMode = btn.getAttribute("data-tg-name-mode");
        renderSummary(); save();
      });
    });
    if (input) input.addEventListener("input", function () {
      state.customName = input.value.slice(0, 100);
      if (state.customName.trim()) state.nameMode = "custom";
      renderSummary(); drawCard();
      clearTimeout(state.saveTimer);
      state.saveTimer = setTimeout(save, 700);
    });
    document.querySelectorAll("[data-tg-area]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.area = btn.getAttribute("data-tg-area");
        renderSummary(); save();
      });
    });
    if ($("tgDownload")) $("tgDownload").addEventListener("click", download);
    if ($("tgShareFb")) $("tgShareFb").addEventListener("click", shareFb);
    if ($("tgCaption")) $("tgCaption").addEventListener("click", function () {
      var done = function () { setStatus("✅ ক্যাপশন কপি হয়েছে — পোস্টে পেস্ট করুন।"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(caption()).then(done).catch(function () { fallbackCopy(); });
      } else fallbackCopy();
      function fallbackCopy() {
        var ta = document.createElement("textarea");
        ta.value = caption(); document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        ta.remove(); done();
      }
    });
    if ($("tgModalClose")) $("tgModalClose").addEventListener("click", function () {
      $("tgModal").hidden = true;
    });
    if ($("tgGoogle")) $("tgGoogle").addEventListener("click", function () {
      if (window.VRGAuth && window.VRGAuth.signIn) window.VRGAuth.signIn();
    });
    initExtras();
    // auth.js defer-এ লোড হয় — তৈরি হলে লগইন অবস্থা নেওয়া
    var tries = 0;
    (function waitAuth() {
      if (window.VRGAuth && window.VRGAuth.onUser) {
        window.VRGAuth.onUser(onUser);
      } else if (++tries < 60) {
        setTimeout(waitAuth, 150);
      }
    })();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
