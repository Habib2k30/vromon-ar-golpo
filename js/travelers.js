/* ভ্রমণ আর গল্প — বাংলাদেশের ট্রাভেলার hub (/travelers)
   ৫ রকম reaction, লগইন ছাড়া দেওয়া যাবে না (লগইন popup আসবে),
   একজন এক ট্রাভেলারকে একটাই reaction; মোট reaction অনুযায়ী কার্ড সাজে। */
(function () {
  "use strict";
  var grid = document.getElementById("travelersGrid");
  if (!grid) return;
  var EN = /(^|\/)en(\/|$)/.test(location.pathname) ||
    document.documentElement.lang === "en";
  var TYPES = ["love", "like", "wow", "fire", "clap"];
  var BN = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  function num(n) {
    n = Math.max(0, Math.floor(Number(n) || 0));
    return EN ? String(n) : String(n).replace(/[0-9]/g, function (d) { return BN[+d]; });
  }
  var T = EN ? {
    loginTitle: "Log in to react",
    loginText: "Please log in to your account to give a reaction.",
    google: "Log in with Google",
    email: "Email", password: "Password", login: "Log in",
    close: "Close", failed: "Login failed. Please check and try again.",
    reactFailed: "Could not save the reaction. Please try again."
  } : {
    loginTitle: "লগইন করুন",
    loginText: "Reaction দিতে আপনার account-এ লগইন করুন।",
    google: "Google দিয়ে লগইন",
    email: "ইমেইল", password: "পাসওয়ার্ড", login: "লগইন",
    close: "বন্ধ করুন", failed: "লগইন হয়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।",
    reactFailed: "Reaction সেভ হয়নি। আবার চেষ্টা করুন।"
  };

  var cards = Array.prototype.slice.call(grid.querySelectorAll(".traveler-card"));
  cards.forEach(function (c, i) { c.setAttribute("data-order", String(i)); });
  var stats = {}, mine = {}, pending = null;

  // কার্ড scroll-এ এলে fade/slide-in
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    cards.forEach(function (c) { io.observe(c); });
  } else {
    cards.forEach(function (c) { c.classList.add("in-view"); });
  }

  function renderCard(card) {
    var slug = card.getAttribute("data-slug");
    var st = stats[slug] || { total: 0 };
    var all = card.querySelector("[data-all-count]");
    if (all) all.textContent = num(st.total || 0);
    TYPES.forEach(function (t) {
      var btn = card.querySelector('[data-react="' + t + '"]');
      if (!btn) return;
      var c = btn.querySelector(".tr-count");
      if (c) c.textContent = num(st[t] || 0);
      var on = mine[slug] === t;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function renderAll() { cards.forEach(renderCard); }

  // মোট reaction অনুযায়ী সাজানো (সমান হলে মূল ক্রম), FLIP animation
  function sortCards() {
    var first = {};
    cards.forEach(function (c) { first[c.getAttribute("data-slug")] = c.getBoundingClientRect(); });
    var sorted = cards.slice().sort(function (a, b) {
      var pa = Number(a.getAttribute("data-pinned") || 0);
      var pb = Number(b.getAttribute("data-pinned") || 0);
      if (pa !== pb) return pb - pa;
      var ta = (stats[a.getAttribute("data-slug")] || {}).total || 0;
      var tb = (stats[b.getAttribute("data-slug")] || {}).total || 0;
      if (tb !== ta) return tb - ta;
      return Number(a.getAttribute("data-order")) - Number(b.getAttribute("data-order"));
    });
    sorted.forEach(function (c, i) {
      grid.appendChild(c);
      var rank = c.querySelector(".traveler-rank");
      if (rank) rank.textContent = num(i + 1);
    });
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sorted.forEach(function (c) {
      var f = first[c.getAttribute("data-slug")];
      var l = c.getBoundingClientRect();
      var dx = f.left - l.left, dy = f.top - l.top;
      if (dx || dy) {
        c.style.transition = "none";
        c.style.transform = "translate(" + dx + "px," + dy + "px)";
        requestAnimationFrame(function () {
          c.style.transition = "transform .55s ease, opacity .55s ease, box-shadow .25s ease";
          c.style.transform = "";
        });
      }
    });
  }

  // নাম দিয়ে খোঁজা
  var search = document.getElementById("travelersSearch");
  if (search) {
    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase();
      cards.forEach(function (c) {
        var hay = (c.getAttribute("data-search") || "").toLowerCase();
        c.style.display = (!q || hay.indexOf(q) !== -1) ? "" : "none";
      });
    });
  }

  function ensureAuth() {
    if (window.VRGAuth && window.VRGAuth.setTravelerReaction) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var lazy = document.querySelector('script[data-lazy-src*="auth."]');
      var src = lazy ? lazy.getAttribute("data-lazy-src")
        : (EN ? "../js/auth.js" : "js/auth.js");
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(!!(window.VRGAuth && window.VRGAuth.setTravelerReaction)); };
      s.onerror = function () { resolve(false); };
      document.body.appendChild(s);
    });
  }

  function loadCounts() {
    return ensureAuth().then(function (ok) {
      if (!ok || !window.VRGAuth.loadTravelerReactions) return;
      var slugs = cards.map(function (c) { return c.getAttribute("data-slug"); });
      return window.VRGAuth.loadTravelerReactions(slugs).then(function (r) {
        stats = r.stats || {}; mine = r.mine || {};
        renderAll(); sortCards();
      }).catch(function () {});
    });
  }

  function applyReaction(slug, type) {
    return ensureAuth().then(function (ok) {
      if (!ok) throw new Error("no-auth");
      return window.VRGAuth.setTravelerReaction(slug, type);
    }).then(function (r) {
      stats[slug] = r.stats;
      if (r.mine) mine[slug] = r.mine; else delete mine[slug];
      renderAll(); sortCards();
      var card = grid.querySelector('[data-slug="' + slug + '"]');
      var btn = card && type && card.querySelector('[data-react="' + type + '"]');
      if (btn) { btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop"); }
    });
  }

  // লগইন popup — লগইন হলেই pending reaction নিজে বসে
  function openLogin(slug, type) {
    pending = { slug: slug, type: type };
    var old = document.querySelector(".traveler-login-overlay");
    if (old) old.remove();
    var ov = document.createElement("div");
    ov.className = "traveler-login-overlay";
    ov.innerHTML =
      '<div class="traveler-login-box" role="dialog" aria-modal="true">' +
      '<button type="button" class="traveler-login-close" aria-label="' + T.close + '">×</button>' +
      "<h2>" + T.loginTitle + "</h2><p>" + T.loginText + "</p>" +
      '<button type="button" class="traveler-login-google">' + T.google + "</button>" +
      "<label>" + T.email + '<input type="email" class="tl-email" autocomplete="email"></label>' +
      "<label>" + T.password + '<input type="password" class="tl-pass" autocomplete="current-password"></label>' +
      '<button type="button" class="traveler-login-submit">' + T.login + "</button>" +
      '<div class="traveler-login-msg" role="alert"></div></div>';
    document.body.appendChild(ov);
    var msg = ov.querySelector(".traveler-login-msg");
    function close() { ov.remove(); pending = null; document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector(".traveler-login-close").addEventListener("click", close);
    function done() {
      var p = pending; close();
      if (p) applyReaction(p.slug, p.type).catch(function () { alert(T.reactFailed); });
    }
    ov.querySelector(".traveler-login-google").addEventListener("click", function () {
      ensureAuth().then(function () { return window.VRGAuth.signIn(); })
        .then(done).catch(function () { msg.textContent = T.failed; });
    });
    ov.querySelector(".traveler-login-submit").addEventListener("click", function () {
      var em = ov.querySelector(".tl-email").value.trim();
      var pw = ov.querySelector(".tl-pass").value;
      if (!em || !pw) { msg.textContent = T.failed; return; }
      ensureAuth().then(function () { return window.VRGAuth.signInEmail(em, pw); })
        .then(done).catch(function () { msg.textContent = T.failed; });
    });
  }

  grid.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-react]");
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    if (btn.disabled) return;
    var card = btn.closest(".traveler-card");
    var slug = card.getAttribute("data-slug");
    var type = btn.getAttribute("data-react");
    var next = mine[slug] === type ? "" : type;
    btn.disabled = true;
    ensureAuth().then(function (ok) {
      var user = ok && window.VRGAuth.user ? window.VRGAuth.user() : null;
      if (!user) { openLogin(slug, next); return; }
      return applyReaction(slug, next);
    }).catch(function () { alert(T.reactFailed); })
      .then(function () { btn.disabled = false; });
  });

  renderAll();
  loadCounts();
  // লগইন অবস্থা বদলালে নিজের reaction আবার পড়া
  var tries = 0;
  (function waitAuth() {
    if (window.VRGAuth && window.VRGAuth.onUser) {
      var first = true;
      window.VRGAuth.onUser(function () {
        if (first) { first = false; return; }
        loadCounts();
      });
      return;
    }
    if (++tries < 40) setTimeout(waitAuth, 500);
  })();
})();
