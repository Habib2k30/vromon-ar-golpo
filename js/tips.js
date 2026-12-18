// টপ বার — বাঁয়ে আলাদা তারিখ-সময় নেই। মাঝখানে “ভ্রমণ আর গল্প -”
// এর পর পালাক্রমে ভ্রমণ টিপস, বাংলা সাল, ইংরেজি সাল, আরবি
// (হিজরি) সাল ও পরের সরকারি ছুটির তথ্য আসে; বাংলা তথ্যের সঙ্গে চলতি ঋতুও থাকে।
// সব হিসাব Asia/Dhaka অনুযায়ী। ভাষা টগল সবার ডানপাশে।
(function () {
  var TIPS = [
    "ট্রেনের টিকিট অগ্রিম কিনুন, ঈদ-ছুটিতে আসন দ্রুত শেষ হয়ে যায়।",
    "হোটেল বুকিংয়ের আগে ফোন করে রুম ও ভাড়া নিশ্চিত করে নিন।",
    "অচেনা কাউকে অগ্রিম টাকা পাঠানোর আগে ভালো করে যাচাই করুন।",
    "পাহাড়ে যাওয়ার আগে আবহাওয়া ও প্রশাসনের নির্দেশনা দেখে নিন।",
    "সমুদ্রে নামার আগে লাল পতাকা ও লাইফগার্ডের নির্দেশ মানুন।",
    "হাওরে নৌকায় উঠলে লাইফ জ্যাকেট পরতে ভুলবেন না।",
    "ব্যাগে পাওয়ার ব্যাংক, টর্চ ও প্রয়োজনীয় ওষুধ রাখুন।",
    "জাতীয় পরিচয়পত্রের ছবি ফোনে ও কাগজে দুইভাবেই রাখুন।",
    "ভ্রমণের বাজেটে জরুরি খরচের জন্য কিছু টাকা আলাদা রাখুন।",
    "স্থানীয় খাবার খেতে ভিড় বেশি এমন দোকান পছন্দ করুন।",
    "বোতলের পানি খান, অচেনা জায়গায় খোলা পানি এড়িয়ে চলুন।",
    "প্রকৃতিতে প্লাস্টিক ফেলবেন না, ময়লা ব্যাগে করে ফিরিয়ে আনুন।",
    "স্থানীয় মানুষের ছবি তোলার আগে অনুমতি নিন।",
    "ধর্মীয় স্থানে শালীন পোশাক পরুন ও নীরবতা বজায় রাখুন।",
    "বর্ষায় পাহাড়ি ঝর্ণায় পিচ্ছিল পাথরে সাবধানে হাঁটুন।",
    "সকালে বের হলে ভিড় কম পাবেন, ছবিও ভালো উঠবে।",
    "হোটেলের চেক-ইন ও চেক-আউটের সময় আগেই জেনে নিন।",
    "ট্রেন ছাড়ার অন্তত আধা ঘণ্টা আগে স্টেশনে পৌঁছান।",
    "লঞ্চে যাত্রায় কেবিনের টিকিট আগে কাটলে নিশ্চিন্ত থাকবেন।",
    "সিএনজি বা রিকশায় ওঠার আগে ভাড়া ঠিক করে নিন।",
    "অফ-সিজনে গেলে হোটেল ভাড়া কম পাওয়া যায়।",
    "গ্রুপে গেলে খরচ ভাগ হয়ে জনপ্রতি খরচ অনেক কমে।",
    "ব্যাগ হালকা রাখুন, হাঁটার পথে ভারী ব্যাগ কষ্ট দেয়।",
    "আরামদায়ক জুতা পরুন, নতুন জুতা পরে লম্বা হাঁটবেন না।",
    "রোদে সানস্ক্রিন ও টুপি ব্যবহার করুন, পানি বেশি খান।",
    "শীতের পাহাড়ে গরম কাপড় নিন, রাতে ঠান্ডা বেশি পড়ে।",
    "বনাঞ্চলে গাইড ছাড়া ট্রেইল ছেড়ে ভেতরে যাবেন না।",
    "বন্য প্রাণীকে খাবার দেবেন না, দূর থেকে দেখুন।",
    "চা বাগানে অনুমতি ছাড়া ঢুকবেন না, পাতা ছিঁড়বেন না।",
    "সীমান্ত এলাকায় বিজিবির নির্দেশনা মেনে চলুন।",
    "নদীতে সাঁতার কাটার আগে স্রোত ও গভীরতা জেনে নিন।",
    "শিশুদের পানির কাছে সবসময় চোখে চোখে রাখুন।",
    "মোবাইলে অফলাইন ম্যাপ ডাউনলোড করে রাখুন।",
    "গুরুত্বপূর্ণ নম্বর কাগজে লিখে ব্যাগে রাখুন।",
    "হোটেলের ঠিকানা ও ফোন নম্বর ফোনে সেভ করে রাখুন।",
    "ফেরার টিকিট আগেই কেটে রাখলে দুশ্চিন্তা কমে।",
    "স্থানীয় বাজার থেকে কেনাকাটায় দাম যাচাই করে কিনুন।",
    "ভোরের সূর্যোদয় দেখতে আগের রাতে তাড়াতাড়ি ঘুমান।",
    "ছবি তোলার পাশাপাশি চোখে দেখার সময়ও রাখুন।",
    "আবহাওয়া খারাপ হলে পরিকল্পনা বদলাতে দ্বিধা করবেন না।",
    "একা ভ্রমণে পরিবারকে আপনার অবস্থান জানিয়ে রাখুন।",
    "যেখানে যাবেন, সেখানকার মানুষ ও সংস্কৃতিকে সম্মান করুন।"
  ];

  // HOLIDAYS-DATA-START (tools/build_holidays.py দিয়ে তৈরি)
  var HOLIDAYS = [["2026-02-04", "শবে বরাত", 1], ["2026-02-21", "শহীদ দিবস", 0], ["2026-03-17", "শবে কদর", 1], ["2026-03-19", "ঈদুল ফিতরের ছুটি", 1], ["2026-03-20", "জুমাতুল বিদা", 1], ["2026-03-21", "ঈদুল ফিতর", 1], ["2026-03-22", "ঈদুল ফিতরের ছুটি", 1], ["2026-03-23", "ঈদুল ফিতরের ছুটি", 1], ["2026-03-26", "স্বাধীনতা দিবস", 0], ["2026-04-13", "চৈত্র সংক্রান্তি", 0], ["2026-04-14", "পহেলা বৈশাখ", 0], ["2026-05-01", "মে দিবস", 0], ["2026-05-01", "বুদ্ধপূর্ণিমা", 1], ["2026-05-26", "ঈদুল আজহার ছুটি", 1], ["2026-05-27", "ঈদুল আজহার ছুটি", 1], ["2026-05-28", "ঈদুল আজহা", 1], ["2026-05-29", "ঈদুল আজহার ছুটি", 1], ["2026-05-30", "ঈদুল আজহার ছুটি", 1], ["2026-05-31", "ঈদুল আজহার ছুটি", 1], ["2026-06-26", "আশুরা", 1], ["2026-08-05", "জুলাই গণ-অভ্যুত্থান দিবস", 0], ["2026-08-26", "ঈদে মিলাদুন্নবী (সা.)", 1], ["2026-09-04", "জন্মাষ্টমী", 0], ["2026-10-20", "দুর্গাপূজা (মহানবমী)", 0], ["2026-10-21", "দুর্গাপূজা (বিজয়া দশমী)", 0], ["2026-12-16", "বিজয় দিবস", 0], ["2026-12-25", "বড়দিন", 0], ["2027-01-24", "শবে বরাত", 1], ["2027-02-21", "শহীদ দিবস", 0], ["2027-03-05", "জুমাতুল বিদা", 1], ["2027-03-07", "শবে কদর", 1], ["2027-03-08", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-09", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-10", "ঈদুল ফিতর", 1], ["2027-03-11", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-12", "ঈদুল ফিতরের ছুটি", 1], ["2027-03-26", "স্বাধীনতা দিবস", 0], ["2027-04-13", "চৈত্র সংক্রান্তি", 0], ["2027-04-14", "পহেলা বৈশাখ", 0], ["2027-05-01", "মে দিবস", 0], ["2027-05-15", "ঈদুল আজহার ছুটি", 1], ["2027-05-16", "ঈদুল আজহার ছুটি", 1], ["2027-05-17", "ঈদুল আজহা", 1], ["2027-05-18", "ঈদুল আজহার ছুটি", 1], ["2027-05-19", "ঈদুল আজহার ছুটি", 1], ["2027-05-20", "ঈদুল আজহার ছুটি", 1], ["2027-05-20", "বুদ্ধপূর্ণিমা", 1], ["2027-06-16", "আশুরা", 1], ["2027-08-05", "জুলাই গণ-অভ্যুত্থান দিবস", 0], ["2027-08-15", "ঈদে মিলাদুন্নবী (সা.)", 1], ["2027-08-25", "জন্মাষ্টমী", 0], ["2027-10-09", "দুর্গাপূজা (মহানবমী)", 0], ["2027-10-10", "দুর্গাপূজা (বিজয়া দশমী)", 0], ["2027-11-07", "জাতীয় বিপ্লব ও সংহতি দিবস", 0], ["2027-12-16", "বিজয় দিবস", 0], ["2027-12-25", "বড়দিন", 0]];
  // HOLIDAYS-DATA-END

  var el = document.getElementById("topbarTip");
  if (!el) return;

  var BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  function bnDigits(value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return BN_DIGITS[Number(d)];
    });
  }
  function pad2(value) { return (value < 10 ? "0" : "") + value; }

  var partsFmt = null;
  var hijriFmt = null;
  try {
    partsFmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit",
      second: "2-digit", hourCycle: "h23"
    });
    // Intl-এর islamic ক্যালেন্ডার; বাংলাদেশে চাঁদ দেখার ওপর একদিন
    // এদিক-ওদিক হতে পারে বলে লেখায় সেই সতর্কতা থাকে।
    hijriFmt = new Intl.DateTimeFormat("bn-BD-u-ca-islamic-nu-beng", {
      timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric"
    });
  } catch (e) { /* পুরোনো ব্রাউজারে নিচের UTC+6 হিসাব */ }

  function dhakaParts(now) {
    if (partsFmt) {
      var out = {};
      partsFmt.formatToParts(now).forEach(function (part) {
        if (part.type !== "literal") out[part.type] = Number(part.value);
      });
      return out;
    }
    var shifted = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(), hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(), second: shifted.getUTCSeconds() };
  }

  function periodName(hour) {
    if (hour >= 4 && hour < 6) return "ভোর";
    if (hour >= 6 && hour < 12) return "সকাল";
    if (hour >= 12 && hour < 16) return "দুপুর";
    if (hour >= 16 && hour < 18) return "বিকাল";
    if (hour >= 18 && hour < 20) return "সন্ধ্যা";
    return "রাত";
  }

  var BN_MONTHS = ["বৈশাখ","জ্যৈষ্ঠ","আষাঢ়","শ্রাবণ","ভাদ্র","আশ্বিন",
    "কার্তিক","অগ্রহায়ণ","পৌষ","মাঘ","ফাল্গুন","চৈত্র"];
  var SEASONS = ["গ্রীষ্মকাল","গ্রীষ্মকাল","বর্ষাকাল","বর্ষাকাল","শরৎকাল",
    "শরৎকাল","হেমন্তকাল","হেমন্তকাল","শীতকাল","শীতকাল","বসন্তকাল","বসন্তকাল"];
  // বাংলাদেশের সংশোধিত বাংলা পঞ্জিকা: পহেলা বৈশাখ প্রতি বছর
  // ১৪ এপ্রিল; বৈশাখ-আশ্বিন ৩১ দিন, কার্তিক-মাঘ ৩০ দিন,
  // ফাল্গুন ২৯ দিন (অধিবর্ষে ৩০), চৈত্র ৩০ দিন।
  function banglaDate(parts) {
    var startYear = (parts.month > 4 || (parts.month === 4 && parts.day >= 14))
      ? parts.year : parts.year - 1;
    var start = Date.UTC(startYear, 3, 14);
    var today = Date.UTC(parts.year, parts.month - 1, parts.day);
    var elapsed = Math.round((today - start) / 86400000);
    var leap = (startYear + 1) % 4 === 0 &&
      ((startYear + 1) % 100 !== 0 || (startYear + 1) % 400 === 0);
    var lengths = [31,31,31,31,31,31,30,30,30,30,leap ? 30 : 29,30];
    var month = 0;
    while (elapsed >= lengths[month]) { elapsed -= lengths[month]; month++; }
    return { day: elapsed + 1, month: month, year: startYear - 593 };
  }

  var EN_MONTHS = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন",
    "জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
  var WEEKDAYS = ["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];


  function nextHolidayText(parts) {
    var todayUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
    for (var i = 0; i < HOLIDAYS.length; i++) {
      var p = HOLIDAYS[i][0].split("-");
      var d = Date.UTC(+p[0], +p[1] - 1, +p[2]);
      if (d < todayUtc) continue;
      var days = Math.round((d - todayUtc) / 86400000);
      var when = days === 0 ? "আজই ছুটি!" :
        days === 1 ? "আগামীকাল" : "আর " + bnDigits(days) + " দিন বাকি";
      return "🏖️ পরের সরকারি ছুটি: " + HOLIDAYS[i][1] +
        (HOLIDAYS[i][2] ? " 🌙" : "") + " · " + bnDigits(+p[2]) + " " +
        EN_MONTHS[+p[1] - 1] +
        (+p[0] !== parts.year ? " " + bnDigits(+p[0]) : "") + " · " + when;
    }
    return "";
  }

  function infoTexts() {
    var now = new Date();
    var parts = dhakaParts(now);
    var bn = banglaDate(parts);
    var weekday = WEEKDAYS[new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()];
    var hour12 = parts.hour % 12 || 12;
    var time = periodName(parts.hour) + " " + bnDigits(hour12) + ":" +
      bnDigits(pad2(parts.minute)) + ":" + bnDigits(pad2(parts.second));
    var hijri = hijriFmt ? hijriFmt.format(now).replace(/\s*যুগ\s*$/, "") : "";
    var texts = [
      "📅 বাংলা সাল: " + bnDigits(bn.day) + " " + BN_MONTHS[bn.month] + " " +
        bnDigits(bn.year) + " বঙ্গাব্দ · এখন " + SEASONS[bn.month],
      "📅 ইংরেজি সাল: " + weekday + ", " + bnDigits(parts.day) + " " +
        EN_MONTHS[parts.month - 1] + " " + bnDigits(parts.year) + " খ্রিস্টাব্দ · " + time
    ];
    if (hijri) {
      texts.push("📅 আরবি সাল: " + hijri + " হিজরি (চাঁদ দেখা অনুযায়ী বদলাতে পারে)");
    }
    var holiday = nextHolidayText(parts);
    if (holiday) texts.push(holiday);
    return texts;
  }

  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = null;
  var generation = 0;
  var tipIndex = Math.floor(Date.now() / 60000) % TIPS.length;

  var typedEl = document.getElementById("topbarTipText");
  if (!typedEl) {
    typedEl = document.createElement("span");
    typedEl.className = "tip-typed";
    typedEl.id = "topbarTipText";
    typedEl.setAttribute("aria-hidden", "true");
    el.appendChild(typedEl);
  }
  var cursorEl = document.createElement("span");
  cursorEl.className = "tip-cursor";
  cursorEl.setAttribute("aria-hidden", "true");
  el.appendChild(cursorEl);
  el.classList.remove("tip-fade-out");

  function graphemes(text) {
    if (window.Intl && Intl.Segmenter) {
      try {
        return Array.from(
          new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(text),
          function (part) { return part.segment; }
        );
      } catch (e) { /* নিচের ফলব্যাক */ }
    }
    var out = [];
    Array.from(text).forEach(function (ch) {
      var prev = out[out.length - 1] || "";
      var joinsPrev = /[\p{M}\u200c\u200d]/u.test(ch) || /[\u09cd\u200d]$/.test(prev);
      if (out.length && joinsPrev) out[out.length - 1] += ch;
      else out.push(ch);
    });
    return out;
  }

  function holdThen(gen, delay, next, refreshInfo) {
    var started = Date.now();
    (function wait() {
      if (gen !== generation) return;
      if (refreshInfo) {
        var current = infoTexts()[refreshInfo - 1];
        if (current) {
          typedEl.textContent = current;
          el.setAttribute("aria-label", "ভ্রমণ আর গল্প - " + current);
        }
      }
      var remaining = delay - (Date.now() - started);
      if (remaining <= 0) { next(); return; }
      timer = setTimeout(wait, Math.min(1000, remaining));
    })();
  }

  function typeText(text, gen, onDone) {
    var parts = graphemes(text);
    var i = 0;
    typedEl.textContent = "";
    (function step() {
      if (gen !== generation) return;
      if (i >= parts.length) { onDone(gen); return; }
      var ch = parts[i++];
      typedEl.textContent += ch;
      var delay = 34 + Math.random() * 34;
      if (ch === " ") delay = 22;
      else if (/[।,:;!?—-]/.test(ch)) delay = 170;
      timer = setTimeout(step, delay);
    })();
  }

  function showCenterText(text, isInfo, eraseFirst, onDone) {
    var gen = ++generation;
    if (timer) clearTimeout(timer);
    el.classList.toggle("is-datetime", !!isInfo);
    el.setAttribute("aria-label", "ভ্রমণ আর গল্প - " + text);
    if (reduced) {
      typedEl.textContent = text;
      cursorEl.style.display = "none";
      holdThen(gen, isInfo ? 5200 : 9000, function () { onDone(gen); },
        isInfo ? isInfo : 0);
      return;
    }
    cursorEl.style.display = "";
    if (!eraseFirst || !typedEl.textContent) {
      typeText(text, gen, onDone);
      return;
    }
    var parts = graphemes(typedEl.textContent);
    (function erase() {
      if (gen !== generation) return;
      if (!parts.length) {
        typedEl.textContent = "";
        timer = setTimeout(function () {
          if (gen === generation) typeText(text, gen, onDone);
        }, 240);
        return;
      }
      parts.pop();
      typedEl.textContent = parts.join("");
      timer = setTimeout(erase, 10);
    })();
  }

  // টিপস → বাংলা সাল+ঋতু → ইংরেজি সাল → আরবি সাল → পরের ছুটি → পরের টিপস
  function showInfo(index) {
    var texts = infoTexts();
    if (index >= texts.length) {
      tipIndex = (tipIndex + 1) % TIPS.length;
      showTip(true);
      return;
    }
    showCenterText(texts[index], index + 1, true, function (gen) {
      holdThen(gen, reduced ? 0 : 4200, function () {
        showInfo(index + 1);
      }, index + 1);
    });
  }

  function showTip(eraseFirst) {
    showCenterText(TIPS[tipIndex], 0, eraseFirst, function (gen) {
      holdThen(gen, reduced ? 0 : 4600, function () { showInfo(0); }, 0);
    });
  }

  showTip(false);
})();
