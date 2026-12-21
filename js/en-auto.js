/* English version (/en/): same pages as Bangla, shown in English.
   Sets the Google Translate cookie scoped to /en/ only, so the Bangla
   site stays Bangla; js/lang.js then loads the translator. */
(function () {
  "use strict";
  try {
    document.cookie = "googtrans=/bn/en;path=/en/;max-age=31536000";
    localStorage.setItem("vag-lang", "en");
  } catch (e) {}
  document.documentElement.lang = "en";
  document.addEventListener("DOMContentLoaded", function () {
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
