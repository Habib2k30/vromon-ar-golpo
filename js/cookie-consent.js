/* কুকি সম্মতি ব্যানার — ভ্রমণ আর গল্প
   প্রথমবার এলে বাংলা ব্যানার দেখায়: "সব মেনে নিচ্ছি" / "শুধু প্রয়োজনীয়"।
   পছন্দ এই ব্রাউজারে (localStorage + কুকি) ১৮০ দিন মনে থাকে।
   Google Analytics (gtag.js) শুধু মেনে নিলেই লোড হয় — হেডের স্নিপেট
   window.__vrgLoadGA() তৈরি করে রাখে, এখান থেকে ডাকা হয়।
   ফুটারের "কুকি সেটিংস" লিংকে ক্লিক করলে ব্যানার আবার খোলে। */
(function () {
  "use strict";
  var KEY = "vrg-cookie-consent";
  var MAX_AGE = 180 * 24 * 60 * 60; // ১৮০ দিন

  // স্ক্রিপ্টের নিজের ঠিকানা থেকে সাইটের গোড়া (prefix) বের করা —
  // রুট পেজে "", districts/posts পেজে "../" ইত্যাদি।
  var prefix = "";
  var me = document.currentScript;
  if (me && me.getAttribute("src")) {
    prefix = me.getAttribute("src").replace(/js\/cookie-consent(\.min)?\.js.*$/, "");
  }

  function readChoice() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var c = JSON.parse(raw);
        if (c && (c.choice === "accepted" || c.choice === "declined")) return c;
      }
    } catch (e) { /* localStorage বন্ধ থাকলে কুকি দেখি */ }
    var m = document.cookie.match(/(?:^|;\s*)vrg_cookie_consent=(accepted|declined)/);
    return m ? { choice: m[1] } : null;
  }

  function saveChoice(choice) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, choice: choice, ts: Date.now() }));
    } catch (e) { /* ignore */ }
    var path = location.pathname.replace(/[^/]*$/, "") || "/";
    // সাবপেজ থেকে এলে গোড়ার পথে কুকি বসাই, যাতে সব পেজে পাওয়া যায়
    if (prefix) {
      var parts = path.split("/").filter(Boolean);
      var up = (prefix.match(/\.\.\//g) || []).length;
      parts = parts.slice(0, Math.max(0, parts.length - up));
      path = "/" + (parts.length ? parts.join("/") + "/" : "");
    }
    document.cookie = "vrg_cookie_consent=" + choice + ";path=" + path +
      ";max-age=" + MAX_AGE + ";SameSite=Lax";
  }

  var banner = null;

  function hideBanner() {
    if (!banner) return;
    banner.classList.remove("vrg-cc-show");
    var el = banner;
    banner = null;
    setTimeout(function () { el.remove(); }, 350);
  }

  function choose(choice) {
    saveChoice(choice);
    hideBanner();
    try {
      window.dispatchEvent(new CustomEvent("vrg-cookie-choice",
        { detail: { choice: choice } }));
    } catch (e) { /* ignore */ }
    if (choice === "accepted") {
      if (typeof window.__vrgLoadGA === "function") window.__vrgLoadGA();
      if (typeof window.__vrgLoadPixel === "function") window.__vrgLoadPixel();
    }
    if (choice === "declined" && typeof window.gtag === "function") {
      // আগে মেনে নিয়ে পরে বদলালে Analytics-এর সম্মতি বন্ধ করে দিই
      window.gtag("consent", "update", {
        ad_storage: "denied", ad_user_data: "denied",
        ad_personalization: "denied", analytics_storage: "denied"
      });
    }
  }

  // English পেজে (/en/) ব্যানার English-এ — আগে বাংলা-ই দেখাত
  // (অডিট ২০২৬-১২-২৫)। prefix-এ en/ থাকলেও English ধরা হয়।
  function isEnglish() {
    return document.documentElement.lang === "en" ||
      /(^|\/)en\//.test(location.pathname) || /\/en$/.test(location.pathname);
  }

  function showBanner() {
    if (banner) return;
    var en = isEnglish();
    banner = document.createElement("div");
    banner.className = "vrg-cc";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-live", "polite");
    banner.setAttribute("aria-label", en ? "Cookie consent" : "কুকি ব্যবহারের অনুমতি");
    banner.innerHTML = en
      ? '<div class="vrg-cc-card">' +
          '<p class="vrg-cc-title"><span aria-hidden="true">🍪</span> Cookie consent</p>' +
          '<p class="vrg-cc-text">We use cookies to run the website well and to ' +
          'understand our readership (Google Analytics and Meta Pixel). Essential information ' +
          'such as login, language and trip plans stays in your browser. ' +
          'Analytics and Meta Pixel only start if you accept. Details are on the ' +
          '<a href="' + prefix + 'en/privacy-policy">Privacy Policy</a> page.</p>' +
          '<div class="vrg-cc-btns">' +
            '<button type="button" class="vrg-cc-accept">Accept all</button>' +
            '<button type="button" class="vrg-cc-decline">Essential only</button>' +
          '</div>' +
        '</div>'
      : '<div class="vrg-cc-card">' +
          '<p class="vrg-cc-title"><span aria-hidden="true">🍪</span> কুকি ব্যবহারের অনুমতি</p>' +
          '<p class="vrg-cc-text">আমরা ওয়েবসাইট ভালোভাবে চালাতে ও পাঠকসংখ্যা বুঝতে ' +
          '(Google Analytics ও Meta Pixel) কুকি ব্যবহার করি। লগইন, ভাষা আর ট্রিপ প্ল্যানের মতো ' +
          'প্রয়োজনীয় তথ্য আপনার ব্রাউজারেই থাকে। আপনি মেনে নিলেই কেবল ' +
          'Analytics চালু হবে। বিস্তারিত <a href="' + prefix + 'privacy-policy">গোপনীয়তা নীতি</a> পেজে।</p>' +
          '<div class="vrg-cc-btns">' +
            '<button type="button" class="vrg-cc-accept">সব মেনে নিচ্ছি</button>' +
            '<button type="button" class="vrg-cc-decline">শুধু প্রয়োজনীয়</button>' +
          '</div>' +
        '</div>';
    document.body.appendChild(banner);
    banner.querySelector(".vrg-cc-accept").addEventListener("click", function () { choose("accepted"); });
    banner.querySelector(".vrg-cc-decline").addEventListener("click", function () { choose("declined"); });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { if (banner) banner.classList.add("vrg-cc-show"); });
    });
  }

  function injectCss() {
    if (document.getElementById("vrg-cc-css")) return;
    var css =
      ".vrg-cc{position:fixed;left:0;right:0;bottom:0;z-index:200;display:flex;justify-content:center;" +
      "padding:12px;pointer-events:none;transform:translateY(120%);transition:transform .35s ease}" +
      ".vrg-cc-show{transform:translateY(0)}" +
      ".vrg-cc-card{pointer-events:auto;width:min(680px,100%);background:#fff;border:1px solid #c2dcfa;" +
      "border-top:4px solid #0d47a1;border-radius:18px;box-shadow:0 -8px 40px rgba(4,11,20,.22);" +
      "padding:16px 18px;font-family:inherit}" +
      ".vrg-cc-title{margin:0 0 6px;font-weight:800;font-size:1.05rem;color:#141414}" +
      ".vrg-cc-text{margin:0 0 14px;font-size:.95rem;line-height:1.65;color:#1e2c3d}" +
      ".vrg-cc-text a{color:#0a3a85;font-weight:700;text-decoration:underline}" +
      ".vrg-cc-btns{display:flex;gap:10px;flex-wrap:wrap}" +
      ".vrg-cc-btns button{flex:1 1 160px;min-height:48px;border-radius:999px;font-family:inherit;" +
      "font-size:1rem;font-weight:800;cursor:pointer;padding:10px 18px}" +
      ".vrg-cc-accept{background:linear-gradient(135deg,#1565c0,#0d47a1);color:#fff;border:2px solid #0d47a1}" +
      ".vrg-cc-accept:hover,.vrg-cc-accept:focus-visible{background:#0a3a85}" +
      ".vrg-cc-decline{background:#fff;color:#141414;border:2px solid #141414}" +
      ".vrg-cc-decline:hover,.vrg-cc-decline:focus-visible{background:#ecf4fd}" +
      "@media(max-width:1024px){.vrg-cc{bottom:calc(72px + env(safe-area-inset-bottom))}}" +
      "@media(max-width:480px){.vrg-cc{padding:8px}.vrg-cc-card{padding:14px}" +
      ".vrg-cc-btns button{flex:1 1 100%}}" +
      "@media(prefers-reduced-motion:reduce){.vrg-cc{transition:none}}";
    var style = document.createElement("style");
    style.id = "vrg-cc-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ফুটারের "কুকি সেটিংস" লিংক — যেকোনো সময় পছন্দ বদলানো যাবে
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-cookie-settings]") : null;
    if (!t) return;
    e.preventDefault();
    injectCss();
    showBanner();
  });

  window.VRGCookieConsent = {
    choice: function () { var c = readChoice(); return c ? c.choice : null; },
    open: function () { injectCss(); showBanner(); }
  };

  if (!readChoice()) {
    injectCss();
    // পেজটা আগে দেখা যাক, তারপর ব্যানার উঠুক
    setTimeout(showBanner, 700);
  }
})();
