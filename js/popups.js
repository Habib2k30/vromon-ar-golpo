/* পপআপ কার্ড (অ্যাডমিন “📣 পপআপ” ট্যাব থেকে নিয়ন্ত্রণ) — ভ্রমণ আর গল্প
   কনফিগ: Firestore siteConfig/popups {popups:[...]} (public read,
   লেখা শুধু মূল অ্যাডমিন — firestore.rules)। কনফিগ না পেলে (ডক নেই/
   নেটওয়ার্ক/rules Publish হয়নি) নিচের DEFAULT সতর্কতা পপআপটাই চলে —
   fail-open। অ্যাডমিন সব অফ করে সেভ করলে কোনোটাই দেখায় না।
   প্রতিটা পপআপ: title, text, link/linkText, link2/linkText2, note,
   button, enabled, where (homepage|post|all), trigger
   (delay|scroll-middle|scroll-end), repeat (session|once|days),
   repeatDays, displaySeconds (0 = নিজে বন্ধ হবে না), startDate,
   endDate (Asia/Dhaka, ফাঁকা = সীমা নেই)।
   “বুঝেছি”/✕/Esc/বাইরে ক্লিকে বন্ধ করলে repeat নিয়মে চিহ্ন থাকে;
   displaySeconds শেষে নিজে বন্ধ হলে চিহ্ন থাকে না (একই পেজে
   দ্বিতীয়বার আসে না)। সব লেখা মাঝখানে (center) সাজানো। */
(function () {
  "use strict";
  var PROJECT = "vromon-ar-golpo";
  // Firebase web apiKey — js/auth.js-এর একই public config (গোপন নয়)
  var API_KEY = "AIzaSyDX_UWS8aS9phkb_imMA9Je026JWcT98cM";
  var CACHE_KEY = "vrg-popups-v1";
  var TTL = 5 * 60 * 1000;

  var IS_EN = document.documentElement.lang === "en" ||
    /(^|\/)en(\/|$)/.test(location.pathname);

  var DEFAULT_POPUP = IS_EN ? {
    id: "default-warning",
    title: "A quick warning",
    text: "Our site is new. Some information may still be inaccurate — " +
      "we are fixing it. Please verify important details before you " +
      "travel.\n\nIf you find wrong information, let us know:",
    link: "mailto:info@vromonargolpo.com",
    linkText: "info@vromonargolpo.com",
    link2: "en/contact",
    linkText2: "or on the contact page",
    note: "Your help will take us much further.",
    button: "Understood",
    enabled: true,
    where: "post",
    trigger: "scroll-middle",
    repeat: "session",
    repeatDays: 7,
    displaySeconds: 10,
    startDate: "",
    endDate: ""
  } : {
    id: "default-warning",
    title: "একটু সতর্কতা",
    text: "আমাদের সাইটটি নতুন। কিছু তথ্যে গরমিল থাকতে পারে — ঠিক করার " +
      "কাজ চলছে। যাওয়ার আগে গুরুত্বপূর্ণ তথ্য যাচাই করে নিন।\n\n" +
      "ভুল তথ্য পেলে জানান:",
    link: "mailto:info@vromonargolpo.com",
    linkText: "info@vromonargolpo.com",
    link2: "contact",
    linkText2: "অথবা যোগাযোগ পেজে",
    note: "আপনার সহযোগিতা আমাদের আরও দূর এগিয়ে নিয়ে যাবে।",
    button: "বুঝেছি",
    enabled: true,
    where: "post",
    trigger: "scroll-middle",
    repeat: "session",
    repeatDays: 7,
    displaySeconds: 10,
    startDate: "",
    endDate: ""
  };

  var prefix = "";
  var me = document.currentScript;
  if (me && me.getAttribute("src")) {
    prefix = me.getAttribute("src").replace(/js\/popups(\.min)?\.js.*$/, "");
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;",
               '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeLink(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "mailto:" + s;
    if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;
    if (/^\/\//.test(s) || /^[a-z][a-z0-9+.-]*:/i.test(s)) return "";
    return prefix + s.replace(/^\//, "");
  }
  function cleanPopup(p) {
    if (!p || typeof p !== "object") return null;
    var where = ["homepage", "post", "all"].indexOf(p.where) !== -1
      ? p.where : "post";
    var trigger = ["delay", "scroll-middle", "scroll-end"]
      .indexOf(p.trigger) !== -1 ? p.trigger : "scroll-middle";
    var repeat = ["session", "once", "days"].indexOf(p.repeat) !== -1
      ? p.repeat : "session";
    function dateOk(s) {
      s = String(s || "").trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
    }
    var out = {
      id: String(p.id || "").trim().toLowerCase()
        .replace(/[^a-z0-9-]/g, "").slice(0, 60) || "popup",
      title: String(p.title || "").trim().slice(0, 120),
      text: String(p.text || "").trim().slice(0, 1500),
      link: String(p.link || "").trim().slice(0, 300),
      linkText: String(p.linkText || "").trim().slice(0, 120),
      link2: String(p.link2 || "").trim().slice(0, 300),
      linkText2: String(p.linkText2 || "").trim().slice(0, 120),
      note: String(p.note || "").trim().slice(0, 300),
      button: String(p.button || "বুঝেছি").trim().slice(0, 60) || "বুঝেছি",
      enabled: p.enabled !== false,
      where: where,
      trigger: trigger,
      repeat: repeat,
      repeatDays: Math.max(1, Math.min(365,
        Math.round(Number(p.repeatDays) || 7))),
      displaySeconds: Math.max(0, Math.min(120,
        Math.round(Number(p.displaySeconds) || 0))),
      startDate: dateOk(p.startDate),
      endDate: dateOk(p.endDate)
    };
    if (!out.title || !out.text) return null;
    return out;
  }
  function cleanList(list) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).slice(0, 20).forEach(function (p) {
      var c = cleanPopup(p);
      if (c && !seen[c.id]) { seen[c.id] = 1; out.push(c); }
    });
    return out;
  }

  function dhakaToday() {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka", year: "numeric",
        month: "2-digit", day: "2-digit"
      }).format(new Date());
    } catch (e) {
      return new Date(Date.now() + 6 * 3600 * 1000)
        .toISOString().slice(0, 10);
    }
  }

  // ----- পেজের ধরন -----
  var path = location.pathname.replace(/\/index\.html$/, "/");
  var isBn = document.documentElement.lang !== "en";
  var isAdmin = /(^|\/)admin(\/|$)/.test(path);
  var isHome = isBn && (path === "/" || path === "");
  var postMatch = /\/posts\/([a-z0-9-]+)\/?$/.exec(path);
  var isPost = isBn && !!postMatch &&
    postMatch[1] !== "index" && postMatch[1].indexOf("category-") !== 0;
  if (isAdmin) return;

  function whereMatches(p) {
    if (p.where === "all") return true;
    if (p.where === "homepage") return isHome;
    return isPost;
  }
  function dateMatches(p) {
    var today = dhakaToday();
    if (p.startDate && today < p.startDate) return false;
    if (p.endDate && today > p.endDate) return false;
    return true;
  }
  function storageFor(p) {
    try {
      return p.repeat === "session" ? sessionStorage : localStorage;
    } catch (e) { return null; }
  }
  function dismissed(p) {
    var st = storageFor(p);
    if (!st) return false;
    try {
      var v = st.getItem("vrg-popup-" + p.id);
      if (!v) return false;
      if (p.repeat === "days") {
        var t = Number(v) || 0;
        return Date.now() - t < p.repeatDays * 86400000;
      }
      return true;
    } catch (e) { return false; }
  }
  function markDismissed(p) {
    var st = storageFor(p);
    if (!st) return;
    try {
      st.setItem("vrg-popup-" + p.id,
        p.repeat === "days" ? String(Date.now()) : "1");
    } catch (e) { /* ignore */ }
  }

  // ----- দেখানো -----
  var overlay = null, autoTimer = null, lastFocus = null, shown = false;

  function close(p, manual) {
    if (!overlay) return;
    if (manual) markDismissed(p);
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    var el = overlay;
    overlay = null;
    document.removeEventListener("keydown", onKeydown, true);
    el.classList.remove("vrg-pw-show");
    setTimeout(function () { el.remove(); }, 250);
    if (lastFocus && document.contains(lastFocus) && lastFocus.focus) {
      lastFocus.focus();
    }
    lastFocus = null;
  }
  var currentPopup = null;
  function onKeydown(e) {
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      close(currentPopup, true);
    }
  }

  function injectCss() {
    if (document.getElementById("vrg-pw-css")) return;
    var css =
      ".vrg-pw{position:fixed;inset:0;z-index:10001;display:flex;align-items:center;" +
      "justify-content:center;padding:12px;background:rgba(10,35,75,.45);" +
      "opacity:0;transition:opacity .25s ease}" +
      ".vrg-pw-show{opacity:1}" +
      ".vrg-pw-card{position:relative;width:min(440px,100%);max-height:calc(100dvh - 24px);" +
      "overflow-y:auto;background:#fff;border:1px solid #c2dcfa;border-radius:18px;" +
      "box-shadow:0 18px 55px rgba(4,11,20,.35);font-family:inherit;text-align:center;" +
      "transform:translateY(10px);transition:transform .25s ease}" +
      ".vrg-pw-show .vrg-pw-card{transform:translateY(0)}" +
      ".vrg-pw-head{background:linear-gradient(180deg,#e3f0fd,#ffffff);padding:16px 52px 4px;" +
      "border-radius:18px 18px 0 0;text-align:center}" +
      ".vrg-pw-logo{display:block;margin:0 auto;width:min(210px,72%);height:auto;background:transparent}" +
      ".vrg-pw-body{padding:6px 20px 20px;text-align:center}" +
      ".vrg-pw-title{display:flex;align-items:center;justify-content:center;gap:8px;" +
      "margin:8px 0;font-size:1.25rem;font-weight:800;color:#c62828;line-height:1.35;text-align:center}" +
      ".vrg-pw-title svg{flex:0 0 auto}" +
      ".vrg-pw-text{margin:0 0 12px;font-size:1rem;line-height:1.7;color:#1e2c3d;text-align:center;white-space:pre-line}" +
      ".vrg-pw-link{margin:0 0 6px;font-size:1rem;line-height:1.6;text-align:center}" +
      ".vrg-pw-link a{color:#0d47a1;font-weight:800;text-decoration:underline}" +
      ".vrg-pw-link a:hover,.vrg-pw-link a:focus-visible{color:#0a3a85}" +
      ".vrg-pw-note{margin:12px 0 16px;font-size:1rem;line-height:1.6;color:#1e2c3d;text-align:center}" +
      ".vrg-pw-ok{display:block;width:100%;min-height:50px;border:2px solid #0d47a1;" +
      "border-radius:999px;background:linear-gradient(135deg,#1565c0,#0d47a1);color:#fff;" +
      "font-family:inherit;font-size:1.05rem;font-weight:800;cursor:pointer;padding:11px 18px}" +
      ".vrg-pw-ok:hover,.vrg-pw-ok:focus-visible{background:#0a3a85}" +
      ".vrg-pw-x{position:absolute;top:10px;right:10px;width:42px;height:42px;" +
      "border:2px solid #0d47a1;border-radius:50%;background:#fff;color:#0d47a1;" +
      "font-family:inherit;font-size:1.15rem;font-weight:800;line-height:1;cursor:pointer;" +
      "display:flex;align-items:center;justify-content:center;padding:0}" +
      ".vrg-pw-x:hover,.vrg-pw-x:focus-visible{background:#ecf4fd;color:#0a3a85}" +
      "@media(max-width:480px){.vrg-pw{padding:10px}.vrg-pw-head{padding:14px 50px 2px}" +
      ".vrg-pw-body{padding:4px 16px 16px}.vrg-pw-title{font-size:1.15rem}" +
      ".vrg-pw-text,.vrg-pw-link,.vrg-pw-note{font-size:.97rem}}" +
      "@media(prefers-reduced-motion:reduce){.vrg-pw,.vrg-pw-card{transition:none}}";
    var style = document.createElement("style");
    style.id = "vrg-pw-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function linkHtml(link, linkText) {
    var href = safeLink(link);
    if (!href) return "";
    var label = linkText || link;
    var ext = /^https?:\/\//i.test(href)
      ? ' target="_blank" rel="noopener"' : "";
    return '<p class="vrg-pw-link"><a href="' + esc(href) + '"' + ext +
      ">" + esc(label) + "</a></p>";
  }

  function show(p) {
    if (shown || overlay) return;
    // বান্দরবান সতর্কতা পপআপ খোলা থাকলে তার ওপরে আরেকটা নয় — অপেক্ষা
    if (document.querySelector(".vrg-bn")) {
      setTimeout(function () { show(p); }, 1000);
      return;
    }
    shown = true;
    currentPopup = p;
    injectCss();
    lastFocus = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "vrg-pw";
    overlay.innerHTML =
      '<div class="vrg-pw-card" role="dialog" aria-modal="true" ' +
      'aria-label="' + esc(p.title) + '" aria-labelledby="vrgPwTitle" ' +
      'aria-describedby="vrgPwText">' +
        '<button type="button" class="vrg-pw-x" aria-label="' +
        (IS_EN ? "Close" : "বন্ধ করুন") + '">' +
        '<span aria-hidden="true">✕</span></button>' +
        '<div class="vrg-pw-head">' +
          '<img class="vrg-pw-logo" src="' + prefix +
          (IS_EN ? 'images/logo-english-transparent.png'
                 : 'images/logo-transparent.png') +
          '" alt="' + (IS_EN ? "Vromon Ar Golpo" : "ভ্রমণ আর গল্প") + '" ' +
          'width="305" height="75">' +
        '</div>' +
        '<div class="vrg-pw-body">' +
          '<h2 class="vrg-pw-title" id="vrgPwTitle">' +
            '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" ' +
            'fill="none" stroke="#c62828" stroke-width="2" stroke-linejoin="round">' +
            '<path d="M12 3.5 22 20H2Z" fill="#fdecea"/>' +
            '<path d="M12 9.5v5" stroke-linecap="round"/>' +
            '<circle cx="12" cy="17.2" r="0.6" fill="#c62828" stroke="none"/></svg>' +
            esc(p.title) + "</h2>" +
          '<p class="vrg-pw-text" id="vrgPwText">' + esc(p.text) + "</p>" +
          linkHtml(p.link, p.linkText) +
          linkHtml(p.link2, p.linkText2) +
          (p.note ? '<p class="vrg-pw-note">' + esc(p.note) + "</p>"
                  : '<div style="height:10px"></div>') +
          '<button type="button" class="vrg-pw-ok">' + esc(p.button) +
          "</button>" +
        "</div>" +
      "</div>";
    document.body.appendChild(overlay);
    overlay.querySelector(".vrg-pw-x")
      .addEventListener("click", function () { close(p, true); });
    overlay.querySelector(".vrg-pw-ok")
      .addEventListener("click", function () { close(p, true); });
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close(p, true);
    });
    document.addEventListener("keydown", onKeydown, true);
    if (p.displaySeconds > 0) {
      autoTimer = setTimeout(function () { close(p, false); },
        p.displaySeconds * 1000);
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!overlay) return;
        overlay.classList.add("vrg-pw-show");
        var ok = overlay.querySelector(".vrg-pw-ok");
        if (ok) ok.focus();
      });
    });
  }

  function arm(p) {
    if (p.trigger === "delay") {
      setTimeout(function () { show(p); }, 2500);
      return;
    }
    var target = (isPost &&
      document.querySelector("article.guide-article")) || document.body;
    var ticking = false;
    function check() {
      ticking = false;
      if (shown) return;
      var rect = target.getBoundingClientRect();
      var height = rect.height || target.offsetHeight || 0;
      if (!height) return;
      var midRatio = ((window.innerHeight / 2) - rect.top) / height;
      var endRatio = (window.innerHeight - rect.top) / height;
      var hit = p.trigger === "scroll-end"
        ? endRatio >= 0.92
        : (midRatio >= 0.5 || endRatio >= 0.85);
      if (hit) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        show(p);
      }
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    check();
  }

  function start(list) {
    var candidates = cleanList(list).filter(function (p) {
      return p.enabled && whereMatches(p) && dateMatches(p) &&
        !dismissed(p);
    });
    if (candidates.length) arm(candidates[0]);
  }

  // ----- কনফিগ আনা (cache + REST, fail-open = DEFAULT) -----
  function parseValue(v) {
    if (!v || typeof v !== "object") return null;
    if ("stringValue" in v) return v.stringValue;
    if ("booleanValue" in v) return v.booleanValue;
    if ("integerValue" in v) return Number(v.integerValue);
    if ("doubleValue" in v) return Number(v.doubleValue);
    if ("arrayValue" in v) {
      return ((v.arrayValue && v.arrayValue.values) || []).map(parseValue);
    }
    if ("mapValue" in v) {
      var out = {}, fields = (v.mapValue && v.mapValue.fields) || {};
      Object.keys(fields).forEach(function (k) {
        out[k] = parseValue(fields[k]);
      });
      return out;
    }
    return null;
  }
  function fetchConfig() {
    var url = "https://firestore.googleapis.com/v1/projects/" + PROJECT +
      "/databases/(default)/documents/siteConfig/popups?key=" +
      encodeURIComponent(API_KEY);
    var opts = { credentials: "omit" };
    var timer = null;
    if (window.AbortController) {
      var ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, 6000);
    }
    return fetch(url, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (r.status === 404) return null; // ডক নেই = DEFAULT
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json().then(function (doc) {
        var vals = doc && doc.fields && doc.fields.popups;
        var list = parseValue(vals);
        return Array.isArray(list) ? list : null;
      });
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  var cached = null;
  try {
    var raw = localStorage.getItem(CACHE_KEY);
    if (raw) cached = JSON.parse(raw);
  } catch (e) {}
  if (cached && Array.isArray(cached.d) &&
      Date.now() - (cached.t || 0) < TTL) {
    start(cached.d);
  } else {
    fetchConfig().then(function (list) {
      if (list === null) { start([DEFAULT_POPUP]); return; }
      try {
        localStorage.setItem(CACHE_KEY,
          JSON.stringify({ d: list, t: Date.now() }));
      } catch (e) {}
      start(list);
    }).catch(function () {
      start([DEFAULT_POPUP]); // fail-open
    });
  }

  window.VRGPopups = { DEFAULT_POPUP: DEFAULT_POPUP, cleanList: cleanList };
})();
