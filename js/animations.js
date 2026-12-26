/* সাইটজুড়ে হালকা অ্যানিমেশন — ভ্রমণ আর গল্প (2026-12-18 ফিরিয়ে আনা)
   কার্ড/সেকশন স্ক্রলে এলে fade+slide reveal; নতুন কার্ড (MutationObserver)
   এলেও একই। শুধু transform/opacity — মোবাইলে হালকা।
   prefers-reduced-motion থাকলে কিছুই নয়। */
(function () {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  var SEL = ".guide-card,.division-card,.district-card,.explore-tile," +
    ".famous-card,.hotel-card,.monthly-card,.section-head,.tool-card," +
    ".hotel-mini,.read-mini,.place-chip,.map-preview-card,.holiday-card," +
    ".smart-split-card,.quiz-home-card,.grade-home-card,.poster-home-card";
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
  function watch(el) {
    if (!el || el.classList.contains("reveal")) return;
    el.classList.add("reveal");
    // পরের ফ্রেমে observe — যাতে transition-টা চোখে দেখা যায়
    requestAnimationFrame(function () { io.observe(el); });
  }
  function scan(root) {
    (root || document).querySelectorAll(SEL).forEach(watch);
  }
  scan(document);
  // দেরিতে render হওয়া কার্ড (হোমপেজ জনপ্রিয়/সর্বশেষ/মাসিক, সার্চ ফল)
  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.matches && n.matches(SEL)) watch(n);
        if (n.querySelectorAll) scan(n);
      });
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });
  // নিরাপত্তা: কোনো কারণে আটকে থাকলে 4 সেকেন্ড পর সব দেখাও
  setTimeout(function () {
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) el.classList.add("in");
    });
  }, 4000);
})();

/* অপ্রয়োজনীয় JS lazy-load (ফোন অপ্টিমাইজ 2026-12-22):
   footer-bus/auth/search/notifications/cookie/notice আর হোমপেজের
   monthly/holidays/quiz — পেজ খোলার সময় নয়, দরকার/অবসরে লোড হয়।
   data-lazy-mode: idle | view (কাছে এলে) | focus (সার্চে চাপ দিলে)।
   data-needs-auth থাকলে auth.js আগে লোড হয় (VRGAuth নির্ভরতা)। */
(function () {
  "use strict";
  var tags = [].slice.call(document.querySelectorAll("script[data-lazy-src]"));
  if (!tags.length) return;
  var byName = {};
  tags.forEach(function (t) {
    var m = /\/([a-z0-9-]+)(?:\.min)?\.js/.exec(t.getAttribute("data-lazy-src") || "");
    if (m) byName[m[1] + ".js"] = t;
  });
  function load(tag) {
    if (!tag) return Promise.resolve();
    if (tag._vrgPromise) return tag._vrgPromise;
    tag._vrgPromise = new Promise(function (resolve) {
      function go() {
        var src = tag.getAttribute("data-lazy-src");
        // অন্য পথে (মেনু সার্চ বাটন) একই স্ক্রিপ্ট আগেই লোড হলে আবার নয়
        if (document.querySelector('script[src="' + src + '"]')) { resolve(); return; }
        var s = document.createElement("script");
        s.src = src;
        s.onload = s.onerror = function () { resolve(); };
        document.body.appendChild(s);
      }
      if (tag.hasAttribute("data-needs-auth") && byName["auth.js"] && byName["auth.js"] !== tag) {
        load(byName["auth.js"]).then(go);
      } else go();
    });
    return tag._vrgPromise;
  }
  function idle(fn, delay) {
    if ("requestIdleCallback" in window) requestIdleCallback(fn, { timeout: delay || 2000 });
    else setTimeout(fn, Math.min(delay || 1200, 2000));
  }
  function loggedIn() {
    try {
      if (localStorage.getItem("vrg-profile")) return true;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || "";
        if (k.indexOf("firebase:authUser") === 0) return true;
      }
    } catch (e) {}
    return /[?&](apiKey|oobCode|mode=signIn)/.test(location.search);
  }
  tags.forEach(function (tag) {
    var src = tag.getAttribute("data-lazy-src") || "";
    var mode = tag.getAttribute("data-lazy-mode") || "view";
    var delay = parseInt(tag.getAttribute("data-lazy-delay") || "0", 10) || 0;
    if (/\/auth(\.min)?\.js/.test(src) && loggedIn()) { load(tag); return; }
    if (mode === "idle") { idle(function () { load(tag); }, delay || 2000); return; }
    if (mode === "focus") {
      var sel = tag.getAttribute("data-lazy-target") || "input[type=search]";
      var group = tag.getAttribute("data-lazy-group");
      function loadGroup() {
        if (!group) { load(tag); return; }
        // group-এর script DOM ক্রমে একটার পর একটা (নির্ভরতা ভাঙবে না)
        tags.filter(function (x) { return x.getAttribute("data-lazy-group") === group; })
          .reduce(function (pr, x) { return pr.then(function () { return load(x); }); },
                  Promise.resolve());
      }
      document.addEventListener("focusin", function h(e) {
        if (e.target && e.target.matches && e.target.matches(sel)) {
          document.removeEventListener("focusin", h); loadGroup();
        }
      });
      idle(loadGroup, delay || 6000);
      return;
    }
    // view: টার্গেট (বা ফুটার) কাছে এলেই; না পেলে idle fallback
    var target = null;
    var tsel = tag.getAttribute("data-lazy-target");
    if (tsel) target = document.querySelector(tsel);
    if (!target && /footer-bus/.test(src)) target = document.querySelector("footer");
    if (!target || !("IntersectionObserver" in window)) {
      idle(function () { load(tag); }, delay || 3000); return;
    }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(tag); }
    }, { rootMargin: "900px 0px" });
    io.observe(target);
    if (delay) idle(function () { load(tag); }, delay);
  });
  // লগইন/প্রোফাইলে চাপ দিলে auth সঙ্গে সঙ্গে (idle-এর অপেক্ষা নয়)
  document.addEventListener("pointerdown", function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href$="profile"],a[href*="profile?"],[data-auth-open]');
    if (a && byName["auth.js"]) load(byName["auth.js"]);
  }, true);
})();
