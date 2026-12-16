// ফুটারের বাস অ্যানিমেশন — প্রতিদিন নতুন রুট (Asia/Dhaka তারিখ অনুযায়ী)
// প্রতিটি রুটে ৮–১০টি স্টপেজ জনপ্রিয় জায়গায়; বাস প্রতিটি স্টপেজে থামে,
// থামা স্টেশনের নাম পপ-আপ হয়। JS না থাকলে ফুটারে ডিফল্ট ৪-স্ট্যান্ড রুট দেখায়।
(function () {
  var ROUTES = [
    ["ঢাকা", "সোনারগাঁও", "কুমিল্লা", "ফেনী", "চট্টগ্রাম", "চকরিয়া", "কক্সবাজার", "ইনানী", "সেন্ট মার্টিন"],
    ["ঢাকা", "কুমিল্লা", "ফেনী", "চট্টগ্রাম", "রাঙ্গামাটি", "খাগড়াছড়ি", "দীঘিনালা", "সাজেক"],
    ["ঢাকা", "কুমিল্লা", "ফেনী", "চট্টগ্রাম", "বান্দরবান", "মেঘলা", "নীলাচল", "নীলগিরি"],
    ["ঢাকা", "নরসিংদী", "ব্রাহ্মণবাড়িয়া", "হবিগঞ্জ", "শ্রীমঙ্গল", "মৌলভীবাজার", "সিলেট", "জাফলং", "রাতারগুল"],
    ["ঢাকা", "ব্রাহ্মণবাড়িয়া", "হবিগঞ্জ", "শ্রীমঙ্গল", "সিলেট", "ছাতক", "সুনামগঞ্জ", "টাঙ্গুয়ার হাওর"],
    ["ঢাকা", "গাজীপুর", "টাঙ্গাইল", "সিরাজগঞ্জ", "নাটোর", "রাজশাহী", "পুঠিয়া", "চাঁপাইনবাবগঞ্জ"],
    ["ঢাকা", "ফরিদপুর", "মাগুরা", "যশোর", "খুলনা", "বাগেরহাট", "মোংলা", "সুন্দরবন"],
    ["ঢাকা", "ফরিদপুর", "মাদারীপুর", "বরিশাল", "পটুয়াখালী", "আমতলী", "কলাপাড়া", "কুয়াকাটা"],
    ["ঢাকা", "টাঙ্গাইল", "সিরাজগঞ্জ", "বগুড়া", "রংপুর", "দিনাজপুর", "ঠাকুরগাঁও", "পঞ্চগড়", "তেঁতুলিয়া", "বাংলাবান্ধা"],
    ["ঢাকা", "গাজীপুর", "ভালুকা", "ত্রিশাল", "ময়মনসিংহ", "নেত্রকোণা", "দুর্গাপুর", "বিরিশিরি"],
    ["চট্টগ্রাম", "পটিয়া", "চকরিয়া", "রামু", "কক্সবাজার", "হিমছড়ি", "ইনানী", "টেকনাফ", "সেন্ট মার্টিন"],
    ["ঢাকা", "টাঙ্গাইল", "বগুড়া", "গাইবান্ধা", "রংপুর", "লালমনিরহাট", "কুড়িগ্রাম", "চিলমারী"],
    ["ঢাকা", "ফরিদপুর", "মাগুরা", "ঝিনাইদহ", "যশোর", "বেনাপোল", "সাতক্ষীরা", "শ্যামনগর", "সুন্দরবন"],
    ["ঢাকা", "মুন্সীগঞ্জ", "মাদারীপুর", "বরিশাল", "ঝালকাঠি", "পিরোজপুর", "বাগেরহাট", "খুলনা"],
    ["ঢাকা", "গাজীপুর", "টাঙ্গাইল", "সিরাজগঞ্জ", "বগুড়া", "মহাস্থানগড়", "জয়পুরহাট", "নওগাঁ", "পাহাড়পুর"],
    ["ঢাকা", "সোনারগাঁও", "কুমিল্লা", "চাঁদপুর", "লক্ষ্মীপুর", "নোয়াখালী", "ফেনী", "চট্টগ্রাম"]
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
  var N = route.length;
  var STOPS = route.map(function (_, i) { return (i / (N - 1)) * 100; });

  // স্টপেজগুলো JS দিয়ে বানানো — রুট অনুযায়ী ৮–১০টি
  document.querySelectorAll(".footer-route").forEach(function (strip) {
    var track = strip.querySelector(".footer-route-track");
    if (track) {
      track.querySelectorAll(".route-stop").forEach(function (el) { el.remove(); });
      route.forEach(function (name, i) {
        var stop = document.createElement("span");
        stop.className = "route-stop" + (i % 2 ? " alt" : "");
        stop.style.setProperty("--x", STOPS[i].toFixed(3) + "%");
        var label = document.createElement("span");
        label.className = "route-stop-name";
        label.textContent = name;
        var sign = document.createElement("span");
        sign.className = "route-stop-sign";
        sign.textContent = "🚏";
        stop.appendChild(label);
        stop.appendChild(sign);
        track.appendChild(stop);
      });
    }
    strip.setAttribute("aria-label",
      "বাসের রুট: " + route[0] + " থেকে " + route[N - 1] +
      ", মাঝে " + route.slice(1, -1).join(", "));
  });

  // বাসের চলাচল — JS requestAnimationFrame দিয়ে (CSS animation নয়),
  // তাই prefers-reduced-motion বা global animation:none থাকলেও বাস চলবে
  // (ব্যবহারকারী স্পষ্টভাবে চলমান বাস চেয়েছেন)।
  // প্রতিটি স্টেশনে ৪ সেকেন্ড থামে (থামা স্টেশন পপ-আপ হয়),
  // স্টেশন থেকে স্টেশনে যেতে ৩.৫ সেকেন্ড, শেষে ফেড।
  var strips = [];
  document.querySelectorAll(".footer-route").forEach(function (strip) {
    var bus = strip.querySelector(".route-bus");
    if (bus) strips.push({ bus: bus, stops: strip.querySelectorAll(".route-stop") });
  });
  if (strips.length) {
    var PAUSE = 4000, LEG = 3500, TAIL = 2000;
    var CYCLE = N * PAUSE + (N - 1) * LEG + TAIL;
    function busState(t) {
      var x = ((t % CYCLE) + CYCLE) % CYCLE;
      for (var i = 0; i < N; i++) {
        var pauseStart = i * (PAUSE + LEG);
        if (x < pauseStart + PAUSE) {
          var op = (i === 0) ? Math.min(1, x / 600) : 1;
          return { left: STOPS[i], opacity: op, stop: i };
        }
        if (i < N - 1 && x < pauseStart + PAUSE + LEG) {
          var f = (x - pauseStart - PAUSE) / LEG;
          return { left: STOPS[i] + (STOPS[i + 1] - STOPS[i]) * f, opacity: 1, stop: -1 };
        }
      }
      var tail = x - (N * PAUSE + (N - 1) * LEG);
      if (tail < 1000) return { left: STOPS[N - 1], opacity: 1 - tail / 1000, stop: -1 };
      return { left: STOPS[0], opacity: 0, stop: -1 };
    }
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    function frame(now) {
      // পেজ খুললেই বাস চলতে দেখা যাক — প্রথম স্টেশন ছেড়ে ১.২ সেকেন্ড এগিয়ে থেকে শুরু
      var st = busState(now - t0 + PAUSE + 1200);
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
    window.__footerBusTiming = { CYCLE: CYCLE, PAUSE: PAUSE, LEG: LEG, STOPS: N, ROUTE: route.slice() };
  }
})();
