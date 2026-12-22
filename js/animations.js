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

/* ফুটারের বাস অ্যানিমেশন lazy-load (স্কোর ফিক্স 2026-12-22):
   footer-bus.js (৮০KB) শুধু ফুটার কাছে এলেই লোড হয় — পেজ খোলার
   সময় ওজন নেই, স্ক্রল না করলে লোডই হয় না। */
(function () {
  "use strict";
  var tag = document.querySelector('script[data-lazy-src*="footer-bus"]');
  if (!tag) return;
  var done = false;
  function load() {
    if (done) return;
    done = true;
    var s = document.createElement("script");
    s.src = tag.getAttribute("data-lazy-src");
    s.defer = true;
    document.body.appendChild(s);
  }
  var foot = document.querySelector("footer");
  if (!foot || !("IntersectionObserver" in window)) { load(); return; }
  var io = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) {
      io.disconnect();
      load();
    }
  }, { rootMargin: "600px 0px" });
  io.observe(foot);
})();
