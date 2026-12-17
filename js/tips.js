// টপ বার — বাঁয়ে Asia/Dhaka-র লাইভ বাংলা তারিখ ও সময় থাকে। মাঝখানে
// “ভ্রমণ আর গল্প -” এর পর একটা ভ্রমণ টিপস শেষ হলে একই জায়গায়
// তারিখ-সময় আসে, তারপর পরের টিপস — এভাবে পালাক্রমে চলতে থাকে।
// ভাষা টগল সবার ডানপাশে (মার্কআপ/সিএসএসে)। JS না থাকলে মূল
// ট্যাগলাইনটাই থাকে।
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
    "স্থানীয় খাবার খেতে ভিড় বেশি এমন দোকান বেছে নিন।",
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

  var el = document.getElementById("topbarTip");
  var dateEl = document.getElementById("topbarDate");
  var timeEl = document.getElementById("topbarTime");
  var dateTimeEl = document.getElementById("topbarDateTime");
  if (!el && !dateEl && !timeEl) return;

  var BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  function bnDigits(value) {
    return String(value).replace(/[0-9]/g, function (d) {
      return BN_DIGITS[Number(d)];
    });
  }
  function pad2(value) {
    return (value < 10 ? "0" : "") + value;
  }

  // ঢাকার তারিখ/সময় — ভিজিটর যেখানেই থাকুন, Asia/Dhaka অনুযায়ী।
  var dateFmt = null;
  var partsFmt = null;
  try {
    dateFmt = new Intl.DateTimeFormat("bn-BD-u-nu-beng", {
      timeZone: "Asia/Dhaka",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    partsFmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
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
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
      second: shifted.getUTCSeconds()
    };
  }

  function periodName(hour) {
    if (hour >= 4 && hour < 6) return "ভোর";
    if (hour >= 6 && hour < 12) return "সকাল";
    if (hour >= 12 && hour < 16) return "দুপুর";
    if (hour >= 16 && hour < 18) return "বিকাল";
    if (hour >= 18 && hour < 20) return "সন্ধ্যা";
    return "রাত";
  }

  var lastDateText = "";
  var lastTimeText = "";
  function centerDateTimeText() {
    return "📅 " + lastDateText + " · " + lastTimeText;
  }
  function updateDateTime() {
    var now = new Date();
    var parts = dhakaParts(now);
    var dateText = dateFmt ? dateFmt.format(now) :
      bnDigits(parts.day) + "/" + bnDigits(parts.month) + "/" + bnDigits(parts.year);
    var hour12 = parts.hour % 12 || 12;
    var timeText = periodName(parts.hour) + " " + bnDigits(hour12) + ":" +
      bnDigits(pad2(parts.minute)) + ":" + bnDigits(pad2(parts.second));
    lastTimeText = timeText;
    if (dateText !== lastDateText) lastDateText = dateText;
    if (dateEl) {
      dateEl.textContent = dateText;
      lastDateText = dateText;
    }
    if (timeEl) {
      timeEl.textContent = timeText;
      timeEl.setAttribute("datetime",
        parts.year + "-" + pad2(parts.month) + "-" + pad2(parts.day) + "T" +
        pad2(parts.hour) + ":" + pad2(parts.minute) + ":" + pad2(parts.second) + "+06:00");
    }
    if (dateTimeEl) {
      dateTimeEl.setAttribute("aria-label", "ঢাকার তারিখ ও সময়: " + dateText + ", " + timeText);
    }
    // পরের সেকেন্ডের ঠিক শুরুতে আবার আপডেট
    setTimeout(updateDateTime, 1000 - (Date.now() % 1000) + 20);
  }
  if (dateEl || timeEl || el) updateDateTime();

  if (!el) return;
  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = null;
  var generation = 0;
  // দিনের মিনিট অনুযায়ী শুরু, যাতে প্রতিবার একই টিপস দিয়ে শুরু না হয়
  var tipIndex = Math.floor(Date.now() / 60000) % TIPS.length;

  // “ভ্রমণ আর গল্প -” অংশটা স্থির থাকে; শুধু টিপসটা টাইপ/মোছা হয়।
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

  // বাংলা যুক্তাক্ষর/কার ভেঙে যাতে না যায়, গ্রাফিম ধরে টাইপ হয়।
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
      var joinsPrev = /[\p{M}\u200c\u200d]/u.test(ch) ||
        /[\u09cd\u200d]$/.test(prev);
      if (out.length && joinsPrev) out[out.length - 1] += ch;
      else out.push(ch);
    });
    return out;
  }

  function holdThen(gen, delay, next, refreshDateTime) {
    var started = Date.now();
    (function wait() {
      if (gen !== generation) return;
      if (refreshDateTime) {
        var current = centerDateTimeText();
        typedEl.textContent = current;
        el.setAttribute("aria-label", "ভ্রমণ আর গল্প - " + current);
      }
      var remaining = delay - (Date.now() - started);
      if (remaining <= 0) {
        next();
        return;
      }
      timer = setTimeout(wait, Math.min(1000, remaining));
    })();
  }

  function typeText(text, gen, onDone) {
    var parts = graphemes(text);
    var i = 0;
    typedEl.textContent = "";
    (function step() {
      if (gen !== generation) return;
      if (i >= parts.length) {
        onDone(gen);
        return;
      }
      var ch = parts[i++];
      typedEl.textContent += ch;
      var delay = 34 + Math.random() * 34;
      if (ch === " ") delay = 22;
      else if (/[।,:;!?—-]/.test(ch)) delay = 170;
      timer = setTimeout(step, delay);
    })();
  }

  function showCenterText(text, isDateTime, eraseFirst, onDone) {
    var gen = ++generation;
    if (timer) clearTimeout(timer);
    el.classList.toggle("is-datetime", !!isDateTime);
    el.setAttribute("aria-label", "ভ্রমণ আর গল্প - " + text);
    if (reduced) {
      typedEl.textContent = text;
      cursorEl.style.display = "none";
      holdThen(gen, isDateTime ? 5200 : 9000, function () {
        onDone(gen);
      }, isDateTime);
      return;
    }
    cursorEl.style.display = "";
    if (!eraseFirst || !typedEl.textContent) {
      typeText(text, gen, onDone);
      return;
    }
    // আগের লেখা দ্রুত মুছে তারপর নতুনটা টাইপ হয়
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

  function showDateTime() {
    showCenterText(centerDateTimeText(), true, true, function (gen) {
      // তারিখ-সময় কিছুক্ষণ রেখে পরের টিপসে যাওয়া হয়; এই সময়ে
      // সেকেন্ডও লাইভ আপডেট হতে থাকে।
      holdThen(gen, reduced ? 0 : 4600, function () {
        tipIndex = (tipIndex + 1) % TIPS.length;
        showTip(true);
      }, true);
    });
  }

  function showTip(eraseFirst) {
    showCenterText(TIPS[tipIndex], false, eraseFirst, function (gen) {
      // একটা টিপস শেষ হলেই একই জায়গায় তারিখ-সময় আসে।
      holdThen(gen, reduced ? 0 : 4600, showDateTime, false);
    });
  }

  showTip(false);
})();
