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
    strip.querySelectorAll(".route-stop-name").forEach(function (el, i) {
      if (route[i]) el.textContent = route[i];
    });
    strip.setAttribute("aria-label",
      "বাসের রুট: " + route[0] + " থেকে " + route[3] +
      ", মাঝে " + route[1] + " ও " + route[2]);
  });
  // বাসের চলাচল — JS requestAnimationFrame দিয়ে (CSS animation নয়),
  // তাই prefers-reduced-motion বা global animation:none থাকলেও বাস চলবে
  // (ব্যবহারকারী স্পষ্টভাবে চলমান বাস চেয়েছেন)।
  // চক্র ৭২ সেকেন্ড: প্রতিটি স্টেশনে ১০ সেকেন্ড থামে (থামা স্টেশন
  // পপ-আপ হয়), স্টেশন থেকে স্টেশনে যেতে ১০ সেকেন্ড, শেষে ফেড।
  var strips = [];
  document.querySelectorAll(".footer-route").forEach(function (strip) {
    var bus = strip.querySelector(".route-bus");
    if (bus) strips.push({ bus: bus, stops: strip.querySelectorAll(".route-stop") });
  });
  if (strips.length) {
    var STOPS = [0, 33.333, 66.666, 100];
    var PAUSE = 10000, LEG = 10000, TAIL = 2000;
    var CYCLE = 4 * PAUSE + 3 * LEG + TAIL; // 72000
    function busState(t) {
      var x = ((t % CYCLE) + CYCLE) % CYCLE;
      for (var i = 0; i < 4; i++) {
        var pauseStart = i * (PAUSE + LEG);
        if (x < pauseStart + PAUSE) {
          // স্টেশন i-তে থামা — শুধু একদম শুরুতে হালকা ফেড-ইন
          var op = (i === 0) ? Math.min(1, x / 600) : 1;
          return { left: STOPS[i], opacity: op, stop: i };
        }
        if (i < 3 && x < pauseStart + PAUSE + LEG) {
          var f = (x - pauseStart - PAUSE) / LEG;
          return { left: STOPS[i] + (STOPS[i + 1] - STOPS[i]) * f, opacity: 1, stop: -1 };
        }
      }
      // শেষ স্টেশনে ১০ সেকেন্ড থামার পর ফেড-আউট, তারপর শুরুতে ফেরা
      var tail = x - (4 * PAUSE + 3 * LEG);
      if (tail < 1000) return { left: STOPS[3], opacity: 1 - tail / 1000, stop: -1 };
      return { left: STOPS[0], opacity: 0, stop: -1 };
    }
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    function frame(now) {
      // পেজ খুললেই বাস চলতে দেখা যাক — প্রথম স্টেশন ছেড়ে ১.৫ সেকেন্ড এগিয়ে থেকে শুরু
      var st = busState(now - t0 + PAUSE + 1500);
      strips.forEach(function (s) {
        s.bus.style.left = st.left.toFixed(3) + "%";
        s.bus.style.opacity = st.opacity.toFixed(3);
        s.stops.forEach(function (el, i) {
          el.classList.toggle("active", i === st.stop);
        });
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    // টেস্টের জন্য
    window.__footerBusState = busState;
    window.__footerBusTiming = { CYCLE: CYCLE, PAUSE: PAUSE, LEG: LEG };
  }

})();
