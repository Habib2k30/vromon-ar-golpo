/* English version (/en/): same pages as Bangla, shown in English.
   Static UI/trust text is already English (tools/build_english.py);
   longer Bangla body text is machine-translated by Google Translate
   (js/lang.js) ONLY after cookie consent is accepted, or when the
   visitor explicitly taps "Translate this page" in the note on the
   page. Audit 2026-12-25: the googtrans cookie must not be set
   before consent. The cookie is scoped to /en/ only, so the Bangla
   site stays Bangla. */
(function () {
  "use strict";
  document.documentElement.lang = "en";

  function consentChoice() {
    try {
      var raw = localStorage.getItem("vrg-cookie-consent");
      if (raw) {
        var c = JSON.parse(raw);
        if (c && (c.choice === "accepted" || c.choice === "declined")) return c.choice;
      }
    } catch (e) { /* localStorage বন্ধ থাকলে কুকি দেখি */ }
    var m = document.cookie.match(/(?:^|;\s*)vrg_cookie_consent=(accepted|declined)/);
    return m ? m[1] : null;
  }

  function enableTranslate(reloadIfNeeded) {
    try {
      document.cookie = "googtrans=/bn/en;path=/en/;max-age=31536000;SameSite=Lax";
      localStorage.setItem("vag-lang", "en");
    } catch (e) {}
    if (typeof window.__vrgLoadTranslate === "function") {
      window.__vrgLoadTranslate();
    } else if (reloadIfNeeded) {
      location.reload();
    }
  }

  // সম্মতি আগেই দেওয়া থাকলে সঙ্গে সঙ্গে অনুবাদ চালু
  if (consentChoice() === "accepted") {
    try {
      document.cookie = "googtrans=/bn/en;path=/en/;max-age=31536000;SameSite=Lax";
      localStorage.setItem("vag-lang", "en");
    } catch (e) {}
  }

  // ব্যানারে "সব মেনে নিচ্ছি" চাপলেই অনুবাদ চালু (reload ছাড়া চেষ্টা)
  window.addEventListener("vrg-cookie-choice", function (e) {
    if (e && e.detail && e.detail.choice === "accepted") enableTranslate(false);
    if (e && e.detail && e.detail.choice === "declined") {
      try {
        document.cookie = "googtrans=;path=/en/;max-age=0";
        document.cookie = "googtrans=;path=/;max-age=0";
      } catch (err) {}
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    /* Explicit "Translate this page" button in the machine-translation
       note: the tap itself is the visitor's choice, so the googtrans
       cookie may be set then. */
    document.querySelectorAll("[data-vrg-translate]").forEach(function (b) {
      b.addEventListener("click", function () {
        b.disabled = true;
        b.textContent = "Translating…";
        enableTranslate(true);
      });
    });
    /* বাংলা button goes to the Bangla version of this same page */
    document.querySelectorAll('.lang-toggle button[data-lang="bn"]').forEach(function (b) {
      b.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        try {
          localStorage.setItem("vag-lang", "bn");
          document.cookie = "googtrans=;path=/en/;max-age=0";
        } catch (e) {}
        var p = location.pathname.replace(/^\/en(?=\/|$)/, "") || "/";
        location.href = p + location.search + location.hash;
      }, true);
    });
  });
})();
