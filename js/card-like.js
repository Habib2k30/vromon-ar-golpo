/* ভ্রমণ আর গল্প — পোস্ট কার্ডে লাইক বাটন (জেলা পেজের কার্ড)
   পোস্ট পেজের লাইকের সঙ্গে একই হিসাব (postLikeStats) ও একই
   localStorage চাবি (vrg-like-<slug>) — অ্যাকাউন্ট লাগে না। */
(function () {
  "use strict";
  var btns = Array.prototype.slice.call(document.querySelectorAll("[data-card-like]"));
  if (!btns.length) return;
  var BN = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[Number(d)]; }); }
  function myLike(slug) {
    try { return localStorage.getItem("vrg-like-" + slug) || ""; } catch (e) { return ""; }
  }
  function render(btn, likes) {
    var slug = btn.getAttribute("data-card-like");
    var on = myLike(slug) === "like";
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    if (typeof likes === "number") {
      var c = btn.querySelector("[data-card-like-count]");
      if (c) c.textContent = bn(likes);
    }
  }
  btns.forEach(function (b) { render(b); });

  var authPromise = null;
  function ensureAuth() {
    if (window.VRGAuth && window.VRGAuth.setPostLike) return Promise.resolve(true);
    if (authPromise) return authPromise;
    authPromise = new Promise(function (resolve) {
      var lazy = document.querySelector('script[data-lazy-src*="auth.js"]');
      var src = lazy ? lazy.getAttribute("data-lazy-src") : "../js/auth.js";
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(!!(window.VRGAuth && window.VRGAuth.setPostLike)); };
      s.onerror = function () { resolve(false); };
      document.body.appendChild(s);
    });
    return authPromise;
  }
  // auth idle-এ নিজে এলে সংখ্যাগুলো বসিয়ে দাও (আগে থেকে জোর করে লোড নয়)
  var tries = 0;
  (function waitCounts() {
    if (window.VRGAuth && window.VRGAuth.loadPostLikes) {
      btns.forEach(function (b) {
        window.VRGAuth.loadPostLikes(b.getAttribute("data-card-like"))
          .then(function (d) { render(b, d.likes); }).catch(function () {});
      });
      return;
    }
    if (++tries < 40) setTimeout(waitCounts, 500);
  })();

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-card-like]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (btn.disabled) return;
    var slug = btn.getAttribute("data-card-like");
    var prev = myLike(slug);
    var next = prev === "like" ? "" : "like";
    btn.disabled = true;
    ensureAuth().then(function (ok) {
      if (!ok) { btn.disabled = false; return; }
      return window.VRGAuth.setPostLike(slug, prev, next).then(function (d) {
        try {
          if (next) localStorage.setItem("vrg-like-" + slug, next);
          else localStorage.removeItem("vrg-like-" + slug);
        } catch (err) {}
        render(btn, d.likes);
      });
    }).catch(function () {}).then(function () { btn.disabled = false; });
  }, true);
})();
