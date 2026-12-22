// পোস্ট ভিউ গণনা (আনুমানিক) — একই ব্রাউজারে একই পোস্ট দিনে একবারই গুনবে।
// সংখ্যা অ্যাডমিন প্যানেলে দেখা যায়; সঠিক হিসাব GA4-তে।
(function () {
  "use strict";
  var m = location.pathname.match(/\/posts\/([a-z0-9][a-z0-9-]*)\/?$/);
  if (!m) return;
  // auth.js এখন idle-এ lazy লোড হয় (ফোন অপ্টিমাইজ) — এলে তবেই গণনা
  if (!window.VRGAuth || !VRGAuth.countView) {
    var tries = 0;
    var wait = setInterval(function () {
      if (window.VRGAuth && VRGAuth.countView) { clearInterval(wait); count(); }
      else if (++tries > 60) clearInterval(wait);
    }, 250);
    return;
  }
  count();
  function count() {
  var slug = m[1];
  try {
    var today;
    try {
      today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
        year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch (e) { today = new Date().toISOString().slice(0, 10); }
    var key = "vrg-viewed-" + today;
    var seen = JSON.parse(localStorage.getItem(key) || "[]");
    if (seen.indexOf(slug) !== -1) return;
    seen.push(slug);
    localStorage.setItem(key, JSON.stringify(seen.slice(-200)));
    // পুরনো দিনের চাবি মুছে ফেলা
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var k = localStorage.key(i);
      if (k && k.indexOf("vrg-viewed-") === 0 && k !== key) localStorage.removeItem(k);
    }
  } catch (e) {}
  // পেজ লোডের পর অলস সময়ে গণনা — পেজ ধীর হবে না
  var run = function () { VRGAuth.countView(slug); };
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 1500);
  }
})();
