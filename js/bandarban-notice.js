/* বান্দরবান ভ্রমণ সতর্কতা পপআপ — ভ্রমণ আর গল্প
   তথ্যের ভিত্তি: বান্দরবান গাইড পোস্টে আগের যাচাই করা সতর্কতা
   (জেলা প্রশাসনের নির্দেশনায় কিছু এলাকায় ভ্রমণে নিরুৎসাহিত করা হয়েছে)।
   নিয়ম: সাইটে ঢোকার ~৭ সেকেন্ড পরে, দিনে একবারই (Asia/Dhaka দিন ধরে
   localStorage-এ তারিখ)। কুকি ব্যানার থাকলেও পপআপ তার ওপরে (z-index বেশি)
   ৭ সেকেন্ডেই দেখায় — আগের সংস্করণ ব্যানার বন্ধের অপেক্ষায় আটকে থাকত বলে
   প্রথমবারের ভিজিটরে দেখা যেত না (2026-12-18 ঠিক করা)।
   বন্ধ: ✕ বাটন, "বুঝেছি" বাটন, Esc, পপআপের বাইরে ক্লিক। */
(function () {
  "use strict";
  var KEY = "vrg-bandarban-notice-date";
  var DELAY = 7000; // ঢোকার ৫–১০ সেকেন্ডের মধ্যে

  // স্ক্রিপ্টের নিজের ঠিকানা থেকে সাইটের গোড়া (prefix) বের করা —
  // রুট পেজে "", districts/posts পেজে "../", 404 পেজে "/vromon-ar-golpo/"।
  var prefix = "";
  var me = document.currentScript;
  if (me && me.getAttribute("src")) {
    prefix = me.getAttribute("src").replace(/js\/bandarban-notice(\.min)?\.js.*$/, "");
  }

  // English পেজে proper English লেখা + English logo (2026-12-27:
  // আগে Bangla লেখা en-ui transliteration করে দিচ্ছিল, logo-ও Bangla থাকত)
  var isEn = document.documentElement.lang === "en" ||
    /(^|\/)en(\/|$)/.test(location.pathname);
  var T = isEn ? {
    aria: "Travel warning: Bandarban",
    close: "Close",
    logo: "images/logo-english-transparent.png",
    logoAlt: "Vromon Ar Golpo",
    title: "Travel warning",
    text: "Travel to some areas of Bandarban is currently restricted " +
      "by the administration, and tourists are discouraged from going " +
      "there. Before you travel, please check the latest instructions " +
      "from the district administration.",
    linkLead: "Read the details: ",
    link: "en/posts/bandarban-travel-guide",
    linkText: "Bandarban travel guide →",
    button: "Understood",
    note: "This notice is shown only once a day."
  } : {
    aria: "ভ্রমণ সতর্কতা: বান্দরবান",
    close: "বন্ধ করুন",
    logo: "images/logo-transparent.png?v=20261218fix4logo",
    logoAlt: "ভ্রমণ আর গল্প",
    title: "ভ্রমণ সতর্কতা",
    text: "বান্দরবানের কিছু এলাকায় এখন প্রশাসনের বাধ্যবাধকতা রয়েছে " +
      "এবং সেসব জায়গায় পর্যটকদের যেতে নিরুৎসাহিত করা হচ্ছে। " +
      "যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নির্দেশনা অবশ্যই যাচাই করে নিন।",
    linkLead: "বিস্তারিত জানতে পড়ুন: ",
    link: "posts/bandarban-travel-guide",
    linkText: "বান্দরবান ভ্রমণ গাইড →",
    button: "বুঝেছি",
    note: "এই নোটিশ দিনে একবারই দেখানো হয়।"
  };

  // আজকের তারিখ Asia/Dhaka দিন ধরে (YYYY-MM-DD)
  function dhakaToday() {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit"
      }).format(new Date());
    } catch (e) {
      var d = new Date(Date.now() + 6 * 60 * 60 * 1000); // ঢাকা = UTC+6
      return d.toISOString().slice(0, 10);
    }
  }

  var today = dhakaToday();
  try {
    if (localStorage.getItem(KEY) === today) return; // আজ ইতিমধ্যে দেখানো হয়েছে
  } catch (e) { /* localStorage বন্ধ থাকলে একবার দেখাই */ }

  var overlay = null;
  var lastFocus = null;

  function markSeen() {
    try { localStorage.setItem(KEY, today); } catch (e) { /* ignore */ }
  }

  function close() {
    if (!overlay) return;
    var el = overlay;
    overlay = null;
    document.removeEventListener("keydown", onKeydown, true);
    el.classList.remove("vrg-bn-show");
    setTimeout(function () { el.remove(); }, 250);
    if (lastFocus && document.contains(lastFocus) && lastFocus.focus) {
      lastFocus.focus();
    }
    lastFocus = null;
  }

  function onKeydown(e) {
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      close();
    }
  }

  function injectCss() {
    if (document.getElementById("vrg-bn-css")) return;
    var css =
      ".vrg-bn{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;" +
      "justify-content:center;padding:12px;background:rgba(10,35,75,.45);" +
      "opacity:0;transition:opacity .25s ease}" +
      ".vrg-bn-show{opacity:1}" +
      ".vrg-bn-card{position:relative;width:min(440px,100%);max-height:calc(100dvh - 24px);" +
      "overflow-y:auto;background:#fff;border:1px solid #c2dcfa;border-radius:18px;" +
      "box-shadow:0 18px 55px rgba(4,11,20,.35);font-family:inherit;" +
      "transform:translateY(10px);transition:transform .25s ease}" +
      ".vrg-bn-show .vrg-bn-card{transform:translateY(0)}" +
      ".vrg-bn-head{background:linear-gradient(180deg,#e3f0fd,#ffffff);padding:16px 52px 4px 20px;" +
      "border-radius:18px 18px 0 0;text-align:left}" +
      ".vrg-bn-logo{display:block;width:min(210px,72%);height:auto;background:transparent}" +
      ".vrg-bn-body{padding:6px 20px 20px}" +
      ".vrg-bn-title{display:flex;align-items:center;gap:8px;margin:8px 0 8px;" +
      "font-size:1.25rem;font-weight:800;color:#c62828;line-height:1.35}" +
      ".vrg-bn-title svg{flex:0 0 auto}" +
      ".vrg-bn-text{margin:0 0 12px;font-size:1rem;line-height:1.7;color:#1e2c3d}" +
      ".vrg-bn-link{margin:0 0 16px;font-size:1rem;line-height:1.6;color:#1e2c3d}" +
      ".vrg-bn-link a{color:#0d47a1;font-weight:800;text-decoration:underline}" +
      ".vrg-bn-link a:hover,.vrg-bn-link a:focus-visible{color:#0a3a85}" +
      ".vrg-bn-ok{display:block;width:100%;min-height:50px;border:2px solid #0d47a1;" +
      "border-radius:999px;background:linear-gradient(135deg,#1565c0,#0d47a1);color:#fff;" +
      "font-family:inherit;font-size:1.05rem;font-weight:800;cursor:pointer;padding:11px 18px}" +
      ".vrg-bn-ok:hover,.vrg-bn-ok:focus-visible{background:#0a3a85}" +
      ".vrg-bn-x{position:absolute;top:10px;right:10px;width:42px;height:42px;" +
      "border:2px solid #0d47a1;border-radius:50%;background:#fff;color:#0d47a1;" +
      "font-family:inherit;font-size:1.15rem;font-weight:800;line-height:1;cursor:pointer;" +
      "display:flex;align-items:center;justify-content:center;padding:0}" +
      ".vrg-bn-x:hover,.vrg-bn-x:focus-visible{background:#ecf4fd;color:#0a3a85}" +
      ".vrg-bn-note{margin:12px 0 0;text-align:center;font-size:.85rem;color:#5b6b7f}" +
      "@media(max-width:480px){.vrg-bn{padding:10px}.vrg-bn-head{padding:14px 50px 2px 16px}" +
      ".vrg-bn-body{padding:4px 16px 16px}.vrg-bn-title{font-size:1.15rem}" +
      ".vrg-bn-text,.vrg-bn-link{font-size:.97rem}}" +
      "@media(prefers-reduced-motion:reduce){.vrg-bn,.vrg-bn-card{transition:none}}";
    var style = document.createElement("style");
    style.id = "vrg-bn-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function show() {
    if (overlay) return;
    injectCss();
    markSeen(); // দেখানোর সঙ্গে সঙ্গে আজকের তারিখ বসে — দিনে একবারই
    lastFocus = document.activeElement;
    overlay = document.createElement("div");
    overlay.className = "vrg-bn";
    overlay.innerHTML =
      '<div class="vrg-bn-card" role="dialog" aria-modal="true" ' +
      'aria-label="' + T.aria + '" aria-labelledby="vrgBnTitle" ' +
      'aria-describedby="vrgBnText">' +
        '<button type="button" class="vrg-bn-x" aria-label="' + T.close + '">' +
        '<span aria-hidden="true">✕</span></button>' +
        '<div class="vrg-bn-head">' +
          '<img class="vrg-bn-logo" src="' + prefix + T.logo +
          '" alt="' + T.logoAlt + '" width="305" height="75">' +
        '</div>' +
        '<div class="vrg-bn-body">' +
          '<h2 class="vrg-bn-title" id="vrgBnTitle">' +
            '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" ' +
            'fill="none" stroke="#c62828" stroke-width="2" stroke-linejoin="round">' +
            '<path d="M12 3.5 22 20H2Z" fill="#fdecea"/>' +
            '<path d="M12 9.5v5" stroke-linecap="round"/>' +
            '<circle cx="12" cy="17.2" r="0.6" fill="#c62828" stroke="none"/></svg>' +
            T.title + '</h2>' +
          '<p class="vrg-bn-text" id="vrgBnText">' + T.text + '</p>' +
          '<p class="vrg-bn-link">' + T.linkLead +
          '<a href="' + prefix + T.link + '">' + T.linkText + '</a></p>' +
          '<button type="button" class="vrg-bn-ok">' + T.button + '</button>' +
          '<p class="vrg-bn-note">' + T.note + '</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.querySelector(".vrg-bn-x").addEventListener("click", close);
    overlay.querySelector(".vrg-bn-ok").addEventListener("click", close);
    // পপআপের বাইরে (কার্ডের বাইরে) ক্লিক করলেও বন্ধ হবে
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", onKeydown, true);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!overlay) return;
        overlay.classList.add("vrg-bn-show");
        var x = overlay.querySelector(".vrg-bn-x");
        if (x) x.focus();
      });
    });
  }

  // ৭ সেকেন্ডে অবশ্যই দেখাবে — কুকি ব্যানার থাকলেও (পপআপের z-index
  // ব্যানারের চেয়ে বেশি, বন্ধ করলে ব্যানার আবার দেখা যাবে)।
  setTimeout(show, DELAY);
})();
