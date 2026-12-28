/* বাংলা | EN ভাষা টগল — Google Translate দিয়ে পুরো পেজ অনুবাদ (মেশিন অনুবাদ) */
(function () {
  "use strict";
  var KEY = "vag-lang";
  function cookieVal() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }
  function current() {
    // /en/ পেজ নিজেই English পছন্দ — googtrans কুকি না থাকলেও
    // (সম্মতির আগে) পেজের ভাষা English-ই থাকবে
    if (/^\/en(\/|$)/.test(location.pathname)) return "en";
    var c = cookieVal();
    if (c.indexOf("/en") > -1) return "en";
    try { return localStorage.getItem(KEY) === "en" && c ? "en" : "bn"; } catch (e) { return "bn"; }
  }
  function setCookie(val) {
    var host = location.hostname;
    var paths = ["/", "/vromon-ar-golpo/", location.pathname.replace(/[^/]*$/, "")];
    paths.forEach(function (path) {
      document.cookie = "googtrans=" + val + ";path=" + path + ";max-age=31536000";
      if (host && host.indexOf(".") > -1) {
        document.cookie = "googtrans=" + val + ";path=" + path + ";domain=." + host + ";max-age=31536000";
      }
    });
  }
  function clearCookie() {
    var host = location.hostname;
    ["/", "/vromon-ar-golpo/", location.pathname.replace(/[^/]*$/, "")].forEach(function (path) {
      document.cookie = "googtrans=;path=" + path + ";max-age=0";
      if (host && host.indexOf(".") > -1)
        document.cookie = "googtrans=;path=" + path + ";domain=." + host + ";max-age=0";
    });
  }
  function setLang(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    if (lang === "en") setCookie("/bn/en"); else { clearCookie(); setCookie("/bn/bn"); }
    /* English পেজে বাংলা বেছে নিলে একই পেজের বাংলা সংস্করণে যাও
       (শুধু reload করলে static English পেজই থেকে যেত) */
    if (lang === "bn" && /^\/en(\/|$)/.test(location.pathname)) {
      var p = location.pathname.replace(/^\/en(?=\/|$)/, "") || "/";
      location.href = p + location.search + location.hash;
      return;
    }
    location.reload();
  }
  function mark() {
    var cur = current();
    document.querySelectorAll(".lang-toggle button").forEach(function (b) {
      var on = b.getAttribute("data-lang") === cur;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.documentElement.lang = cur === "en" ? "en" : "bn";
  }
  function protect() {
    document.querySelectorAll('a[href^="tel:"], .brand, .footer-logo, .lang-toggle')
      .forEach(function (el) { el.classList.add("notranslate"); el.setAttribute("translate", "no"); });
  }
  function loadTranslate() {
    if (document.getElementById("google_translate_element")) return;
    var div = document.createElement("div");
    div.id = "google_translate_element";
    div.className = "notranslate";
    div.setAttribute("aria-hidden", "true");
    document.body.appendChild(div);
    window.googleTranslateElementInit = function () {
      new google.translate.TranslateElement(
        { pageLanguage: "bn", includedLanguages: "en,bn", autoDisplay: false },
        "google_translate_element"
      );
    };
    var s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.head.appendChild(s);
  }
  // en-auto.js সম্মতি/স্পষ্ট Translate চাপের পর এটা ডাকে
  window.__vrgLoadTranslate = loadTranslate;
  function consentDeclined() {
    try {
      var raw = localStorage.getItem("vrg-cookie-consent");
      if (raw && JSON.parse(raw).choice === "declined") return true;
    } catch (e) {}
    return /(?:^|;\s*)vrg_cookie_consent=declined/.test(document.cookie);
  }
  document.addEventListener("DOMContentLoaded", function () {
    protect();
    mark();
    document.querySelectorAll(".lang-toggle button").forEach(function (b) {
      b.addEventListener("click", function () {
        var lang = b.getAttribute("data-lang");
        if (lang !== current()) setLang(lang);
      });
    });
    /* মেনুর "🌐 English" জাতীয় /en/ লিংকে নিজে click করা মানেই
       স্পষ্ট English পছন্দ — vag-lang=en বসে, যাতে বাংলাদেশ থেকে
       খুললেও বাংলা redirect তাকে ফেরত না পাঠায় (2026-12-28)। */
    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!a) return;
      try {
        var u = new URL(a.getAttribute("href"), location.href);
        if (u.origin === location.origin && /^\/en(\/|$)/.test(u.pathname))
          localStorage.setItem(KEY, "en");
      } catch (e) {}
    }, true);
    /* শুধু English বেছে নেওয়া থাকলেই Google Translate লোড হবে — বাংলায় পেজ হালকা থাকে।
       অডিট ২০২৬-১২-২৫: googtrans কুকি সম্মতির আগে বসে না — /en/ পেজে
       en-auto.js সম্মতি (accepted) বা স্পষ্ট "Translate this page" চাপের
       পরই কুকি বসায়; কুকি থাকা মানেই সেই পছন্দ হয়েছে। সম্মতি declined
       হলে অনুবাদ লোড হবে না। EN টগলে চাপ দেওয়াটা নিজেই স্পষ্ট পছন্দ। */
    if (current() === "en" && !consentDeclined() && cookieVal().indexOf("/en") > -1) loadTranslate();
  });
})();
