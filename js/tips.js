// টপ বারে ভ্রমণ টিপস — প্রতি ১০ মিনিটে নতুন টিপস (Asia/Dhaka সময় অনুযায়ী)
// কোন টিপস দেখাবে তা বর্তমান ১০-মিনিটের স্লট দিয়ে ঠিক হয়, তাই সব
// ভিজিটর একই সময়ে একই টিপস দেখেন এবং প্রতি ১০ মিনিটে বদলে যায়।
// টিপসটা কেউ এখনই টাইপ করছে এমনভাবে অক্ষরে অক্ষরে আসে, শেষে
// ব্লিংকিং কার্সরসহ থেমে থাকে। JS না থাকলে মূল ট্যাগলাইনটাই থাকে।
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
  if (!el) return;

  var SLOT_MS = 10 * 60 * 1000; // ১০ মিনিট
  var DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000; // Asia/Dhaka = UTC+6 (DST নেই)
  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var currentSlot = null;
  var timer = null;
  var generation = 0;

  // টাইপ করা লেখা + ব্লিংকিং কার্সর; পুরো টিপস aria-label-এ থাকে
  // যাতে স্ক্রিন রিডার অর্ধেক লেখা না পড়ে।
  var typedEl = document.createElement("span");
  typedEl.className = "tip-typed";
  typedEl.setAttribute("aria-hidden", "true");
  var cursorEl = document.createElement("span");
  cursorEl.className = "tip-cursor";
  cursorEl.setAttribute("aria-hidden", "true");
  el.textContent = "";
  el.appendChild(typedEl);
  el.appendChild(cursorEl);
  el.classList.remove("tip-fade-out");

  function slotNow() {
    return Math.floor((Date.now() + DHAKA_OFFSET_MS) / SLOT_MS);
  }
  function tipFor(slot) {
    var i = ((slot % TIPS.length) + TIPS.length) % TIPS.length;
    return "💡 ভ্রমণ টিপস: " + TIPS[i];
  }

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

  function typeText(text, gen) {
    var parts = graphemes(text);
    var i = 0;
    typedEl.textContent = "";
    (function step() {
      if (gen !== generation) return;
      if (i >= parts.length) return; // শেষ — কার্সর ব্লিংক করে থেমে থাকে
      var ch = parts[i++];
      typedEl.textContent += ch;
      var delay = 38 + Math.random() * 38;
      if (ch === " ") delay = 24;
      else if (/[।,:;!?—-]/.test(ch)) delay = 190;
      timer = setTimeout(step, delay);
    })();
  }

  function show(slot, eraseFirst) {
    var text = tipFor(slot);
    var gen = ++generation;
    if (timer) clearTimeout(timer);
    el.setAttribute("aria-label", text);
    if (reduced) {
      typedEl.textContent = text;
      cursorEl.style.display = "none";
      return;
    }
    cursorEl.style.display = "";
    if (!eraseFirst || !typedEl.textContent) {
      typeText(text, gen);
      return;
    }
    // আগের টিপস দ্রুত মুছে তারপর নতুনটা টাইপ হয়
    var parts = graphemes(typedEl.textContent);
    (function erase() {
      if (gen !== generation) return;
      if (!parts.length) {
        typedEl.textContent = "";
        timer = setTimeout(function () {
          if (gen === generation) typeText(text, gen);
        }, 260);
        return;
      }
      parts.pop();
      typedEl.textContent = parts.join("");
      timer = setTimeout(erase, 11);
    })();
  }

  currentSlot = slotNow();
  show(currentSlot, false);

  function checkSlot() {
    var s = slotNow();
    if (s !== currentSlot) {
      currentSlot = s;
      show(s, true);
    }
  }
  // প্রতি সেকেন্ডে দেখা হয়; ১০-মিনিটের স্লট বদলালেই নতুন টিপস টাইপ হয়
  setInterval(checkSlot, 1000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) checkSlot();
  });
})();
