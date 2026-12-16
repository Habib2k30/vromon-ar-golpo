// ফুটারের বাস অ্যানিমেশন — প্রতিদিন নতুন রুট (Asia/Dhaka তারিখ অনুযায়ী)
// প্রতিটি রুটে ৪টি স্ট্যান্ড: শুরু + মাঝের ২টি + শেষ।
// JS না থাকলে ফুটারে ডিফল্ট রুট (ঢাকা → কক্সবাজার) দেখায়।
(function () {
  var ROUTES = [
    ["ঢাকা", "কুমিল্লা", "ফেনী", "কক্সবাজার"],
    ["ঢাকা", "নরসিংদী", "ব্রাহ্মণবাড়িয়া", "সিলেট"],
    ["ঢাকা", "টাঙ্গাইল", "সিরাজগঞ্জ", "রাজশাহী"],
    ["ঢাকা", "ফরিদপুর", "গোপালগঞ্জ", "খুলনা"],
    ["ঢাকা", "ফরিদপুর", "মাদারীপুর", "বরিশাল"],
    ["ঢাকা", "টাঙ্গাইল", "বগুড়া", "রংপুর"],
    ["ঢাকা", "কুমিল্লা", "চট্টগ্রাম", "বান্দরবান"],
    ["ঢাকা", "ফরিদপুর", "বরিশাল", "কুয়াকাটা"],
    ["ঢাকা", "ব্রাহ্মণবাড়িয়া", "হবিগঞ্জ", "শ্রীমঙ্গল"],
    ["ঢাকা", "হবিগঞ্জ", "সিলেট", "সুনামগঞ্জ"],
    ["চট্টগ্রাম", "পটিয়া", "চকরিয়া", "কক্সবাজার"],
    ["ঢাকা", "বগুড়া", "রংপুর", "পঞ্চগড়"],
    ["ঢাকা", "গাজীপুর", "ত্রিশাল", "ময়মনসিংহ"],
    ["ঢাকা", "ফরিদপুর", "মাগুরা", "যশোর"]
  ];

  function dhakaDayNumber() {
    // Asia/Dhaka তারিখের দিন-সংখ্যা, যাতে সব ভিজিটর একই দিনে একই রুট দেখেন
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date());
      var y = 1970, m = 1, d = 1;
      parts.forEach(function (p) {
        if (p.type === "year") y = +p.value;
        if (p.type === "month") m = +p.value;
        if (p.type === "day") d = +p.value;
      });
      return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    } catch (e) {
      return Math.floor(Date.now() / 86400000);
    }
  }

  var route = ROUTES[((dhakaDayNumber() % ROUTES.length) + ROUTES.length) % ROUTES.length];

  document.querySelectorAll(".footer-route").forEach(function (strip) {
    var name = strip.querySelector(".footer-route-name");
    if (name) name.textContent = route[0] + " → " + route[3];
    strip.querySelectorAll(".route-stop-name").forEach(function (el, i) {
      if (route[i]) el.textContent = route[i];
    });
    strip.setAttribute("aria-label",
      "আজকের রুট: " + route[0] + " থেকে " + route[3] +
      ", মাঝে " + route[1] + " ও " + route[2]);
  });
})();
