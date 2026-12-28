// ভ্রমণ আর গল্প — Google / ইমেইল লগইন (Firebase Auth) + ট্রিপ প্ল্যান সিঙ্ক (Firestore)
// ফোন/OTP নেই — শুধু Google আর ইমেইল+পাসওয়ার্ড। পাসওয়ার্ড ভুললে
// ইমেইলে রিসেট লিংক যায় (মেইলের নাম Firebase প্রজেক্টের public-facing
// name থেকে আসে — "ভ্রমণ আর গল্প" রাখতে হবে)।
// Firebase Console-এ Authentication → Sign-in method-এ Google ও
// Email/Password দুটোই চালু রাখতে হবে। সবই Firebase ফ্রি (Spark) প্ল্যানে চলে।
(function () {
  "use strict";
  var IS_EN = document.documentElement.lang === "en";
  function tr(bn, en) { return IS_EN ? en : bn; }
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyDX_UWS8aS9phkb_imMA9Je026JWcT98cM",            // ← এখানে বসান
    authDomain: "vromon-ar-golpo.firebaseapp.com",        // ← যেমন: your-project.firebaseapp.com
    projectId: "vromon-ar-golpo",         // ← যেমন: your-project
    storageBucket: "vromon-ar-golpo.firebasestorage.app",
    messagingSenderId: "16180777658",
    appId: "1:16180777658:web:4f2f8ae80a6de67bd5a883"              // ← এখানে বসান
  };
  var configured = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.authDomain &&
                      FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);
  // অডিট ২০২৬-১২-২৫: মূল অ্যাডমিনের ব্যক্তিগত ইমেইল public JS-এ
  // আর লেখা নেই (spam/phishing-এর টার্গেট হতো)। ক্লায়েন্টে শুধু
  // salt-সহ SHA-256 hash থাকে — সাইন-ইন করা ইউজারের ইমেইলের hash
  // মিললেই তিনি মূল অ্যাডমিন বলে UI খোলে। সৎ সীমা: hash দুর্বল
  // সুরক্ষা (ইমেইল আন্দাজ করা গেলে hash মিলিয়ে যাচাই করা যায়);
  // আসল নিরাপত্তা Firestore Rules-এ server-side (শুধু যাচাই-করা
  // মূল অ্যাডমিনই অ্যাডমিন ডেটা পড়তে/লিখতে পারেন) — সেটাই আসল
  // গেট, এই hash শুধু UI দেখানো/লুকানোর জন্য।
  var OWNER_EMAIL_HASH =
    "1dbe298266b189501f0cf380b0fa2c1ec0536d9fa2fda6c5f18df357e0c6d665";
  var OWNER_HASH_SALT = "vrg-owner-v1:";
  // ছোট synchronous SHA-256 (শুধু ASCII ইনপুটের জন্য — salt+ইমেইল)।
  // crypto.subtle async, কিন্তু isAdmin/isOwner sync লাগে সব জায়গায়।
  function sha256Hex(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var maxWord = Math.pow(2, 32), result = "";
    var words = [], asciiBitLength = ascii.length * 8;
    var hash = sha256Hex.h = sha256Hex.h || [], k = sha256Hex.k = sha256Hex.k || [];
    var primeCounter = k.length, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while (ascii.length % 64 - 56) ascii += "\x00";
    for (var i = 0; i < ascii.length; i++) {
      var j = ascii.charCodeAt(i);
      if (j >> 8) return ""; // ASCII নয় — hash হবে না
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (var j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (var i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7]
          + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i]
          + (w[i] = (i < 16) ? w[i] : (
              w[i - 16]
              + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3))
              + w[i - 7]
              + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (var i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (var i = 0; i < 8; i++) {
      for (var j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }
  function isOwnerEmailValue(email) {
    var em = String(email || "").trim().toLowerCase();
    return !!em && sha256Hex(OWNER_HASH_SALT + em) === OWNER_EMAIL_HASH;
  }
  function isAdminEmail(u) {
    return !!(u && u.email && isOwnerEmailValue(u.email));
  }
  // অ্যাডমিন হতে ইমেইল মিললেই হবে না — ইমেইল যাচাই (verified) থাকতে হবে
  // (Firestore Rules-এও একই শর্ত আছে)।
  function isAdmin(u) {
    return !!(u && u.emailVerified === true &&
      (isAdminEmail(u) || (verifiedOwnerUid && u.uid === verifiedOwnerUid)));
  }
  // ----- টিম রোল (Admin / Moderator / Audit) -----
  // ⚠️ মালিকের নির্দেশ (2026-12-20): অ্যাডমিন প্যানেলে ঢুকতে পারবেন শুধু
  // মূল অ্যাডমিন (ইমেইল যাচাই করা)। অন্য কোনো ইমেইল দিয়ে
  // লগইন করলে প্যানেল খুলবে না — রোল (Admin/Moderator/Audit) দেওয়া
  // থাকলেও নয়। রোলের তালিকা শুধু রেকর্ড হিসেবে থাকে; ভবিষ্যতে মালিক
  // চাইলে তবেই রোল দিয়ে ঢোকার ব্যবস্থা আবার চালু করা যাবে।
  // firestore.rules-এও অ্যাডমিন-সংক্রান্ত পড়া শুধু মূল অ্যাডমিনের।
  var ROLES = ["admin", "moderator", "audit"];
  var myRole = null; // "owner" | "admin" | "moderator" | "audit" | null
  // siteConfig/admins ডকে uid মিললে loadMyRole এটা বসায় — তখন
  // hash না মিললেও (ইমেইল বদলালে) প্যানেলের সব কাজ চলবে।
  // আসল নিরাপত্তা Firestore Rules-এ (সেখানেও uid শাখা আছে)।
  var verifiedOwnerUid = null;
  function normEmail(e) { return String(e || "").trim().toLowerCase(); }
  function isOwner(u) {
    return !!(u && u.emailVerified === true &&
      (isOwnerEmailValue(u.email) ||
       (verifiedOwnerUid && u.uid === verifiedOwnerUid)));
  }
  function validRole(r) { return ROLES.indexOf(r) !== -1; }
  // হিসাব (ভিউ/ইউজার/সাবস্ক্রাইবার) কে দেখতে পারবে — Rules-এর সঙ্গে মিলিয়ে
  function canSeeStats() {
    return isOwner(user);
  }
  function canSeeViews() {
    return isOwner(user);
  }
  // প্রোফাইল ছবির ঠিকানা: শুধু https বা আপেক্ষিক পথ (javascript:/data: নয়)
  function safePhotoUrl(raw) {
    var u = String(raw == null ? "" : raw).trim();
    if (!u || /[\s<>"']/.test(u) || /^\/\//.test(u)) return "";
    if (/^https:\/\//i.test(u)) return u;
    if (/^(\/|\.\/|\.\.\/)/.test(u)) return u;
    if (/^[A-Za-z0-9._~%/-]+([?#][^\s]*)?$/.test(u) && u.indexOf(":") === -1) return u;
    return "";
  }
  // ----- লোকাল ইউজার ডেটা: সাইন আউট/অ্যাকাউন্ট মুছলে মুছে যায় -----
  // কুকি সম্মতি (vrg-cookie-consent) ও ভাষার পছন্দ (vag-lang) রাখা হয়।
  var DATA_UID_KEY = "vrg-data-uid";
  var LOCAL_USER_KEYS = ["vrg-profile", "vrg-history", "vrg-trip-plan",
    "vrg-visited-districts", "vrg-visited-countries", "vrg-visited-photos", "vrg-card-history",
    "vrg-travel-grade",
    DATA_UID_KEY];
  function clearLocalUserData() {
    LOCAL_USER_KEYS.forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
    // GitHub টোকেন (sessionStorage + পুরনো localStorage কপি দুটোই)
    try { sessionStorage.removeItem("vrg-github-token"); } catch (e) {}
    try { localStorage.removeItem("vrg-github-token"); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("vrg-plan-synced", { detail: [] })); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("vrg-profile-updated")); } catch (e) {}
  }
  // মালিকের নির্দেশে টোকেন এই ডিভাইসে মনে থাকে (localStorage), যাতে
  // ট্যাব/ব্রাউজার বন্ধ করলে বারবার বসাতে না হয়। আগের sessionStorage
  // টোকেন থাকলে সেটাই localStorage-এ তুলে রাখা হয়। সাইন আউট/অ্যাকাউন্ট
  // মুছলে clearLocalUserData() দুই জায়গা থেকেই টোকেন মুছে দেয়।
  (function migrateLegacyToken() {
    try {
      var sessionToken = sessionStorage.getItem("vrg-github-token");
      if (sessionToken && !localStorage.getItem("vrg-github-token")) {
        localStorage.setItem("vrg-github-token", sessionToken);
      }
      if (localStorage.getItem("vrg-github-token")) {
        sessionStorage.removeItem("vrg-github-token");
      }
    } catch (e) {}
  })();
  function localUidTag() {
    try { return localStorage.getItem(DATA_UID_KEY) || ""; } catch (e) { return ""; }
  }
  // লগইনের সময়: লোকাল ডেটা অন্য uid-এর হলে মুছে ফেলা হয় (আগের ইউজারের
  // ডেটা নতুন অ্যাকাউন্টে মিশবে না)। ট্যাগ না থাকলে সেটা লগইন-ছাড়া
  // (anonymous) ডেটা — প্রথম লগইনে অ্যাকাউন্টে তোলা যায়।
  // ফেরত: লোকাল ডেটা দিয়ে ক্লাউড seed করা যাবে কিনা।
  function prepareLocalForUser(uid) {
    var tag = localUidTag();
    if (tag && tag !== uid) {
      clearLocalUserData();
      try { localStorage.setItem(DATA_UID_KEY, uid); } catch (e) {}
      return false;
    }
    try { localStorage.setItem(DATA_UID_KEY, uid); } catch (e) {}
    return true;
  }
  // আনুমানিক দেশ: ব্রাউজারের টাইমজোন থেকে (সঠিক অবস্থান নয়)
  var TZ_COUNTRY = {"Asia/Dhaka":"বাংলাদেশ","Asia/Kolkata":"ভারত","Asia/Karachi":"পাকিস্তান",
    "Asia/Kathmandu":"নেপাল","Asia/Thimphu":"ভুটান","Asia/Colombo":"শ্রীলঙ্কা",
    "Asia/Bangkok":"থাইল্যান্ড","Asia/Kuala_Lumpur":"মালয়েশিয়া","Asia/Singapore":"সিঙ্গাপুর",
    "Asia/Jakarta":"ইন্দোনেশিয়া","Asia/Dubai":"সংযুক্ত আরব আমিরাত","Asia/Riyadh":"সৌদি আরব",
    "Asia/Tokyo":"জাপান","Asia/Shanghai":"চীন","Europe/London":"যুক্তরাজ্য",
    "America/New_York":"যুক্তরাষ্ট্র","America/Chicago":"যুক্তরাষ্ট্র","America/Denver":"যুক্তরাষ্ট্র",
    "America/Los_Angeles":"যুক্তরাষ্ট্র","America/Toronto":"কানাডা","Australia/Sydney":"অস্ট্রেলিয়া"};
  function approxCountry() {
    var tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return { country: TZ_COUNTRY[tz] || "অজানা", timezone: tz,
             language: (navigator.language || "") };
  }
  var PLAN_KEY = "vrg-trip-plan";
  var HISTORY_KEY = "vrg-history";
  // ইতিহাসের আইটেম যাচাই: slug নিরাপদ হলেই রাখা হয়, লিংক slug থেকেই
  // নতুন করে বানানো হয় (সংরক্ষিত url বিশ্বাস করা হয় না — javascript: ইত্যাদি বাদ)।
  function sanitizeHistory(list) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (x) {
      if (!x || typeof x.slug !== "string") return;
      var slug = x.slug.trim();
      if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(slug) || seen[slug]) return;
      seen[slug] = 1;
      out.push({ slug: slug,
        title: String(x.title || slug).slice(0, 200),
        url: "posts/" + slug,
        time: (typeof x.time === "number" && isFinite(x.time) && x.time > 0)
          ? Math.min(x.time, Date.now() + 86400000) : 0 });
    });
    return out.sort(function (a, b) { return b.time - a.time; }).slice(0, 30);
  }
  function sanitizePlan(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (x) {
      if (typeof x !== "string") return;
      var slug = x.trim();
      if (/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(slug) && out.indexOf(slug) === -1) out.push(slug);
    });
    return out.slice(0, 200);
  }
  // এই সেশনে দেখা পোস্ট (ক্লাউড ইতিহাসের ওপর শুধু এগুলোই যোগ হয়,
  // পুরনো লোকাল ইতিহাস নয় — মুছে ফেলা ইতিহাস ফিরে আসবে না)
  var recordedThisSession = {};
  function localHistory() {
    try {
      return sanitizeHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"));
    } catch (e) { return []; }
  }
  function saveLocalHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(sanitizeHistory(list))); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("vrg-history-synced")); } catch (e) {}
  }
  function mergeHistory(a, b) {
    var by = {};
    sanitizeHistory(a).concat(sanitizeHistory(b)).forEach(function (x) {
      if (!x || !x.slug) return;
      if (!by[x.slug] || (x.time || 0) > (by[x.slug].time || 0)) by[x.slug] = x;
    });
    return Object.keys(by).map(function (k) { return by[k]; })
      .sort(function (x, y) { return (y.time || 0) - (x.time || 0); }).slice(0, 30);
  }
  // পোস্ট পেজ খুললে ইতিহাসে যোগ (শিরোনাম + লিংক + সময়)
  function recordHistory() {
    var m = location.pathname.match(/\/posts\/([^\/.]+)(?:\.html)?\/?$/);
    if (!m || m[1] === "index" || m[1].indexOf("category-") === 0) return;
    var title = (document.querySelector("h1") || {}).textContent || document.title;
    title = String(title).replace(/\s*\|\s*ভ্রমণ আর গল্প\s*$/, "").trim();
    var item = { slug: m[1], title: title, url: "posts/" + m[1], time: Date.now() };
    recordedThisSession[m[1]] = 1;
    saveLocalHistory(mergeHistory([item], localHistory()));
    if (configured && user) pushHistory();
  }
  function pushHistory(forceEmpty) {
    if (!configured || !user) return;
    var uid = user.uid;
    loadSdk().then(function (m) {
      var ref = m.fsMod.doc(db, "users", uid);
      if (forceEmpty) {
        recordedThisSession = {};
        return m.fsMod.setDoc(ref,
          { history: [], updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
      }
      // ক্লাউডে ইতিহাস থাকলে সেটাই মূল — এই সেশনে দেখা পোস্ট শুধু যোগ হয়
      return m.fsMod.getDoc(ref).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var hist;
        if (snap.exists() && Array.isArray(d.history)) {
          var sessionItems = localHistory().filter(function (x) {
            return recordedThisSession[x.slug];
          });
          hist = mergeHistory(sanitizeHistory(d.history), sessionItems);
          saveLocalHistory(hist);
        } else {
          hist = localHistory();
        }
        return m.fsMod.setDoc(ref,
          { history: hist, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
      });
    }).catch(function () {});
  }
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  var app = null, auth = null, db = null, user = null;
  var listeners = [];

  function localPlan() {
    try { return sanitizePlan(JSON.parse(localStorage.getItem(PLAN_KEY) || "[]")); }
    catch (e) { return []; }
  }
  function saveLocalPlan(list) {
    list = sanitizePlan(list);
    try { localStorage.setItem(PLAN_KEY, JSON.stringify(list)); } catch (e) {}
    // হোমপেজের পিন-ম্যাপ প্যানেলকে জানানো (কাউন্ট/তালিকা রিফ্রেশ)
    try { window.dispatchEvent(new CustomEvent("vrg-plan-synced", { detail: list })); } catch (e) {}
  }
  function emit() {
    updateNavProfile(user);
    listeners.forEach(function (fn) { try { fn(user); } catch (e) {} });
  }

  // ---------- মেনুর প্রোফাইল পিলে ছবি ----------
  // লগইন থাকলে সব .nav-profile (ডেস্কটপ মেনু, মোবাইল হ্যামবার্গার, ⋮ মেনু,
  // ফুটার, বটম ন্যাভ) — গোল ছবি + tr("প্রোফাইল", "Profile"); লগআউটে 👤 + আগের লেখা।
  // ছবি লোড না হলে (Google ছবি মাঝে মাঝে আটকায়) 👤-তেই ফিরে যায়।
  function updateNavProfile(u) {
    if (!document.querySelectorAll) return;
    var savedName = "";
    try {
      var tag = localUidTag();
      if (u && (!tag || tag === u.uid)) {
        savedName = (JSON.parse(localStorage.getItem("vrg-profile") || "{}").displayName) || "";
      }
    } catch (e) {}
    var name = u ? (savedName || u.displayName || "") : "";
    document.querySelectorAll(".nav-profile").forEach(function (a) {
      var avatar = a.querySelector(".nav-profile-avatar");
      var label = a.querySelector(".nav-profile-label");
      if (!avatar || !label) {
        // পুরনো মার্কআপ (শুধু 👤 লেখা) হলেও নিজে গুছিয়ে নেয়
        var oldLabel = (a.textContent || "").replace("👤", "").trim() || tr("আমার প্রোফাইল", "My Profile");
        a.textContent = "";
        avatar = document.createElement("span");
        avatar.className = "nav-profile-avatar";
        avatar.setAttribute("aria-hidden", "true");
        label = document.createElement("span");
        label.className = "nav-profile-label";
        label.textContent = oldLabel;
        a.appendChild(avatar);
        a.appendChild(label);
      }
      if (!a.dataset.profileLabel) a.dataset.profileLabel = label.textContent.trim();
      var inMain = !!(a.closest && a.closest(".main-nav"));
      a.classList.toggle("is-logged-in", !!u);
      label.textContent = (u && inMain) ? tr("প্রোফাইল", "Profile") : a.dataset.profileLabel;
      var tip = u ? ((name ? name + " — " : "") + tr("আমার প্রোফাইল", "My Profile")) : tr("আমার প্রোফাইল", "My Profile");
      a.title = tip;
      a.setAttribute("aria-label", tip);
      var img = avatar.querySelector("img");
      var photoUrl = u ? safePhotoUrl(u.photoURL) : "";
      if (u && photoUrl) {
        if (!img || img.getAttribute("src") !== photoUrl) {
          avatar.textContent = "";
          img = document.createElement("img");
          img.alt = "";
          img.referrerPolicy = "no-referrer";
          img.decoding = "async";
          img.onerror = function () {
            avatar.textContent = "";
            var ico = document.createElement("span");
            ico.className = "nav-profile-ico";
            ico.textContent = "👤";
            avatar.appendChild(ico);
          };
          img.src = photoUrl;
          avatar.appendChild(img);
        }
      } else if (!avatar.querySelector(".nav-profile-ico")) {
        avatar.textContent = "";
        var ico2 = document.createElement("span");
        ico2.className = "nav-profile-ico";
        ico2.textContent = "👤";
        avatar.appendChild(ico2);
      }
    });
  }
  // প্রোফাইল পেজে নাম বদলালে পিলের title-ও সাথে সাথে বদলায়
  window.addEventListener("vrg-profile-updated", function () { updateNavProfile(user); });

  // Firebase লোড দুই ধাপে: প্রতি পেজে শুধু app+auth (প্রোফাইল পিল ও
  // লগইন অবস্থার জন্য)। Firestore মডিউল লোড হয় শুধু দরকার হলে —
  // লগইন থাকলে সিঙ্কে, বেল খুললে নোটিফিকেশনে, প্রোফাইল/অ্যাডমিন কাজে।
  // লগইন-ছাড়া ভিজিটরে Firestore SDK বা নোটিফিকেশন query চলেই না।
  // ----- Google লগইনের error বাংলায় -----
  // popup আটকে গেলে (ব্রাউজার ব্লক / COOP / popup বন্ধ) redirect পদ্ধতিতে
  // যাওয়া হয় — নতুন ডোমেইনে popup অনেক সময় নীরবে ব্যর্থ হয়।
  var REDIRECT_FLAG = "vrg-google-redirect";
  var lastAuthError = null, authErrorListeners = [];
  function googleErrorMessage(e) {
    var code = (e && e.code) || "";
    var msg;
    if (code === "auth/popup-blocked") msg = tr("ব্রাউজার Google লগইনের popup আটকে দিয়েছে।", "The browser blocked the Google sign-in popup.");
    else if (code === "auth/popup-closed-by-user") msg = tr("Google লগইনের জানালা বন্ধ হয়ে গেছে বা ব্রাউজার সেটি আটকে দিয়েছে।", "The Google sign-in window was closed or blocked by the browser.");
    else if (code === "auth/cancelled-popup-request") msg = tr("আগের Google লগইনের চেষ্টা বাতিল হয়ে গেছে।", "The previous Google sign-in attempt was cancelled.");
    else if (code === "auth/unauthorized-domain") msg = tr("এই ডোমেইন থেকে Google লগইনের অনুমতি নেই — ওয়েবসাইটের মালিককে Firebase Console-এ Authentication → Settings → Authorized domains-এ এই ডোমেইন যোগ করতে হবে।", "Google sign-in isn't allowed from this domain — the site owner must add this domain in Firebase Console → Authentication → Settings → Authorized domains.");
    else if (code === "auth/operation-not-allowed") msg = tr("Google লগইন এখনো চালু হয়নি — ওয়েবসাইটের মালিককে Firebase-এ Google sign-in চালু করতে হবে।", "Google sign-in isn't enabled yet — the site owner must enable Google sign-in in Firebase.");
    else if (code === "auth/account-exists-with-different-credential") msg = tr("এই ইমেইলে আগেই অন্য উপায়ে (ইমেইল+পাসওয়ার্ড) অ্যাকাউন্ট আছে — সেই উপায়ে লগইন করুন, অথবা নিচে “পাসওয়ার্ড ভুলে গেছেন / পাসওয়ার্ড সেট করুন” থেকে পাসওয়ার্ড বসান।", "An account already exists with this email using another method (email + password) — sign in that way, or set a password via ‘Forgot password / Set password’ below.");
    else if (code === "auth/network-request-failed") msg = tr("ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।", "No internet connection — check your connection and try again.");
    else if (code === "auth/too-many-requests") msg = tr("অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।", "Too many attempts — wait a while and try again.");
    else if (code === "auth/user-disabled") msg = tr("এই অ্যাকাউন্টটি বন্ধ করা আছে।", "This account is disabled.");
    else if (code === "auth/web-storage-unsupported") msg = tr("এই ব্রাউজারে লগইনের তথ্য রাখা যাচ্ছে না — অন্য ব্রাউজারে চেষ্টা করুন, অথবা ব্রাউজারের cookie/storage অনুমতি চালু করুন।", "Sign-in data can't be stored in this browser — try another browser, or allow cookies/storage.");
    else if (code === "auth/internal-error") msg = tr("Google লগইনে ভেতরের ত্রুটি হয়েছে — আবার চেষ্টা করুন।", "Something went wrong with Google sign-in — please try again.");
    else msg = tr("Google লগইন হয়নি — আবার চেষ্টা করুন।", "Google sign-in didn't work — please try again.");
    return code ? msg + " (" + code + ")" : msg;
  }
  function reportAuthError(e) {
    lastAuthError = { code: (e && e.code) || "", message: googleErrorMessage(e) };
    authErrorListeners.forEach(function (fn) { try { fn(lastAuthError); } catch (err) {} });
    // পেজে যেখানেই থাকুন, কারণটা চোখে পড়ার মতো করে দেখানো হয়
    try {
      var old = document.getElementById("vrgAuthErrorBanner");
      if (old) old.remove();
      var bar = document.createElement("div");
      bar.id = "vrgAuthErrorBanner";
      bar.setAttribute("role", "alert");
      bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;" +
        "background:#fff3f3;color:#7a1010;border:1px solid #e0a3a3;border-radius:12px;" +
        "padding:12px 44px 12px 14px;font-size:15px;line-height:1.5;" +
        "box-shadow:0 8px 28px rgba(0,0,0,.18);max-width:640px;margin:0 auto";
      bar.textContent = "⚠️ " + lastAuthError.message;
      var close = document.createElement("button");
      close.type = "button"; close.textContent = "✕";
      close.setAttribute("aria-label", tr("বন্ধ করুন", "Close"));
      close.style.cssText = "position:absolute;right:8px;top:8px;border:0;background:none;" +
        "font-size:16px;cursor:pointer;color:#7a1010";
      close.addEventListener("click", function () { bar.remove(); });
      bar.appendChild(close);
      document.body.appendChild(bar);
    } catch (err) {}
  }
  function hasPasswordProvider(u) {
    return !!(u && (u.providerData || []).some(function (p) {
      return p && p.providerId === "password";
    }));
  }
  var authLoading = null, fsLoading = null, authModRef = null, fsModRef = null;
  function loadAuthSdk() {
    if (authLoading) return authLoading;
    authLoading = Promise.all([
      import(SDK + "firebase-app.js"),
      import(SDK + "firebase-auth.js")
    ]).then(function (mods) {
      var appMod = mods[0], authMod = mods[1];
      authModRef = authMod;
      app = appMod.initializeApp(FIREBASE_CONFIG);
      auth = authMod.getAuth(app);
      authMod.onAuthStateChanged(auth, function (u) {
        var wasUser = user;
        user = u || null;
        // সাইন আউট হলেই (যেভাবেই হোক) লোকাল ইউজার ডেটা ও টোকেন মুছে যায়
        if (wasUser && !user) { myRole = null; verifiedOwnerUid = null; clearLocalUserData(); }
        emit();
        if (user) syncPlan();
      });
      // redirect পদ্ধতিতে Google থেকে ফিরলে লগইন এখানেই সম্পূর্ণ হয়
      var redirectPending = false;
      try { redirectPending = sessionStorage.getItem(REDIRECT_FLAG) === "1"; } catch (e) {}
      if (redirectPending && authMod.getRedirectResult) {
        authMod.getRedirectResult(auth).then(function () {
          try { sessionStorage.removeItem(REDIRECT_FLAG); } catch (e) {}
        }).catch(function (e) {
          try { sessionStorage.removeItem(REDIRECT_FLAG); } catch (err) {}
          reportAuthError(e);
        });
      }
      return { authMod: authMod, fsMod: fsModRef };
    }).catch(function (e) { authLoading = null; throw e; });
    return authLoading;
  }
  function loadSdk() {
    if (fsLoading) return fsLoading;
    fsLoading = loadAuthSdk().then(function () {
      return import(SDK + "firebase-firestore.js");
    }).then(function (fsMod) {
      fsModRef = fsMod;
      db = fsMod.getFirestore(app);
      return { authMod: authModRef, fsMod: fsMod };
    }).catch(function (e) { fsLoading = null; throw e; });
    return fsLoading;
  }

  // লগইনের পর সিঙ্ক: ক্লাউড ডকে plan/history ফিল্ড থাকলে সেটাই মূল
  // (replace — অন্য ডিভাইসে মুছে ফেলা জিনিস লোকাল থেকে ফিরে আসবে না)।
  // ফিল্ড না থাকলে (নতুন অ্যাকাউন্ট) এই ব্রাউজারের লগইন-ছাড়া ডেটা দিয়ে
  // seed হয় — তবে লোকাল ডেটা অন্য uid-এর হলে আগেই মুছে ফেলা হয়।
  // ব্যতিক্রম: এই সেশনে দেখা পোস্ট ক্লাউড ইতিহাসে যোগ হয়।
  function syncPlan() {
    if (!user) return Promise.resolve();
    var uid = user.uid;
    var maySeed = prepareLocalForUser(uid);
    return loadSdk().then(function (m) {
      var ref = m.fsMod.doc(db, "users", uid);
      return m.fsMod.getDoc(ref).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var hist;
        if (snap.exists() && Array.isArray(d.history)) {
          var sessionItems = localHistory().filter(function (x) {
            return recordedThisSession[x.slug];
          });
          hist = mergeHistory(sanitizeHistory(d.history), sessionItems);
        } else {
          hist = maySeed ? localHistory() : [];
        }
        saveLocalHistory(hist);
        var plan = (snap.exists() && Array.isArray(d.plan))
          ? sanitizePlan(d.plan)
          : (maySeed ? localPlan() : []);
        saveLocalPlan(plan);
        var loc = approxCountry();
        var syncData = {
          plan: plan,
          email: user.email || "",
          country: loc.country, timezone: loc.timezone, language: loc.language,
          history: hist,
          updatedAt: m.fsMod.serverTimestamp()
        };
        if (user.displayName) syncData.name = String(user.displayName).slice(0, 100);
        return m.fsMod.setDoc(ref, syncData, { merge: true });
      });
    }).catch(function () { /* অফলাইন হলে লোকাল প্ল্যানই থাকবে */ });
  }

  // প্ল্যান বদলালে (পিন-ম্যাপ থেকে) ক্লাউডেও পাঠানো
  function pushPlan() {
    if (!configured || !user) return;
    loadSdk().then(function (m) {
      return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
        { plan: localPlan(), updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
    }).catch(function () {});
  }
  window.addEventListener("vrg-plan-changed", pushPlan);

  // নোটিফিকেশনের লিংক: খালি, #অ্যাংকর, আপেক্ষিক পথ, অথবা এই সাইটেরই
  // https ঠিকানা (firestore.rules-এও একই নিয়ম)। অন্য কিছু বাদ।
  function validNotifLink(link) {
    if (!link) return true;
    if (link.length > 500 || /[\s<>"']/.test(link) || /^\/\//.test(link)) return false;
    if (/^#[^\s]*$/.test(link)) return true;
    if (/^\/[^/\s][^\s]*$/.test(link)) return true;
    if (/^[A-Za-z0-9._~-]+(\/[A-Za-z0-9._~%/-]*)?([?#][^\s]*)?$/.test(link)) return true;
    return /^https:\/\/habib2k30\.github\.io\/vromon-ar-golpo(\/[^\s]*)?$/.test(link);
  }

  // ভ্রমণ গ্রেডের ডেটা পরিষ্কার করা (load/save দুই জায়গাতেই এক নিয়ম)
  function cleanTravelGrade(g) {
    g = (g && typeof g === "object") ? g : {};
    var visited = [];
    (Array.isArray(g.visited) ? g.visited : []).forEach(function (x) {
      if (typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(x) &&
          visited.indexOf(x) === -1) visited.push(x.slice(0, 80));
    });
    var pts = Number(g.points) || 0;
    function strList(v,max){var o=[];(Array.isArray(v)?v:[]).forEach(function(x){if(typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9-|]*$/.test(x)&&o.indexOf(x)===-1)o.push(x.slice(0,100));});return o.slice(0,max);}
    function jsonStr(v,max,isArr){if(typeof v!=="string"||v.length>max)return "";try{var x=JSON.parse(v);return (isArr?Array.isArray(x):(x&&typeof x==="object"&&!Array.isArray(x)))?v:"";}catch(e){return "";}}
    return {
      visited: visited.slice(0, 400),
      nameMode: g.nameMode === "custom" ? "custom" : "account",
      customName: String(g.customName || "").slice(0, 100),
      area: String(g.area || "").slice(0, 30),
      points: Math.max(0, Math.min(100, Math.round(pts * 100) / 100)),
      grade: ["A+", "A", "A-", "B", "C", "D"].indexOf(g.grade) !== -1 ? g.grade : "D",
      visitedAt: strList(g.visitedAt,400), badges: strList(g.badges,400),
      challengeDone: strList(g.challengeDone,60),
      district: String(g.district||"").slice(0,60), rankOptIn: g.rankOptIn===true,
      groupTripJson: jsonStr(g.groupTripJson,6000,false),
      diaryJson: jsonStr(g.diaryJson,20000,true),
      reminderJson: jsonStr(g.reminderJson,1000,false),
      photoQuizJson: jsonStr(g.photoQuizJson,1000,false),
      rewardJson: jsonStr(g.rewardJson,2000,false),
      future9Json: jsonStr(g.future9Json,20000,false),
      future10Json: jsonStr(g.future10Json,30000,false),
      future12Json: jsonStr(g.future12Json,10000,false),
      future13Json: jsonStr(g.future13Json,5000,false),
      future14Json: jsonStr(g.future14Json,20000,false),
      future15Json: jsonStr(g.future15Json,20000,false),
      future16Json: jsonStr(g.future16Json,20000,false),
      future17Json: jsonStr(g.future17Json,20000,false),
      future18Json: jsonStr(g.future18Json,20000,false),
      future19Json: jsonStr(g.future19Json,20000,false),
      future20Json: jsonStr(g.future20Json,20000,false)
    };
  }

  // ----- সব পোস্টে পাঠকের স্টার রেটিং -----
  // নিজের রেটিং: postRatings/{slug}__{uid} (শুধু নিজে পড়তে পারবে),
  // সবার গড়: postRatingStats/{slug} (sum/count, সবাই পড়তে পারবে)।
  // দুটোই এক transaction-এ বদলায়; firestore.rules-এও একই হিসাব
  // যাচাই হয়, তাই গড়ে ভুয়া সংখ্যা বসানো যায় না। নাম/ইমেইল সেভ হয় না।
  function validPostSlug(slug) {
    return /^[a-z0-9][a-z0-9-]{0,119}$/.test(String(slug || ""));
  }
  function cleanPostRating(stats, mine) {
    var sum = Math.max(0, Math.floor(Number(stats && stats.sum) || 0));
    var count = Math.max(0, Math.floor(Number(stats && stats.count) || 0));
    if (count && (sum < count || sum > count * 5)) { sum = 0; count = 0; }
    return {
      sum: sum,
      count: count,
      average: count ? Math.round((sum / count) * 10) / 10 : 0,
      mine: Math.max(0, Math.min(5, Math.floor(Number(mine) || 0)))
    };
  }
  function loadPostRating(slug) {
    if (!configured || !validPostSlug(slug)) return Promise.reject(new Error("bad-post-rating"));
    var uid = user ? user.uid : null;
    return loadSdk().then(function (m) {
      var statsP = m.fsMod.getDoc(m.fsMod.doc(db, "postRatingStats", slug));
      var mineP = uid
        ? m.fsMod.getDoc(m.fsMod.doc(db, "postRatings", slug + "__" + uid))
            .catch(function () { return null; })
        : Promise.resolve(null);
      return Promise.all([statsP, mineP]);
    }).then(function (snaps) {
      var stats = snaps[0].exists() ? snaps[0].data() : null;
      var md = snaps[1] && snaps[1].exists() ? snaps[1].data() : null;
      var mine = md && !md.hidden ? md.stars : 0;
      var out = cleanPostRating(stats, mine);
      out.myComment = md ? String(md.comment || "") : "";
      out.myHidden = !!(md && md.hidden);
      return out;
    });
  }
  function ratePost(slug, stars, comment, oldMineHint) {
    stars = Math.floor(Number(stars) || 0);
    if (!configured || !user) return Promise.reject(new Error("login-required"));
    if (!validPostSlug(slug) || stars < 1 || stars > 5) {
      return Promise.reject(new Error("bad-post-rating"));
    }
    var uid = user.uid;
    return loadSdk().then(function (m) {
      var ratingRef = m.fsMod.doc(db, "postRatings", slug + "__" + uid);
      var statsRef = m.fsMod.doc(db, "postRatingStats", slug);
      return m.fsMod.runTransaction(db, function (tx) {
        return tx.get(statsRef).then(function (statsSnap) {
          var oldMine = Math.max(0, Math.min(5,
            Math.floor(Number(oldMineHint) || 0)));
          var old = cleanPostRating(statsSnap.exists() ? statsSnap.data() : null, oldMine);
          var next = {
            sum: old.sum - oldMine + stars,
            count: old.count + (oldMine ? 0 : 1)
          };
          tx.set(ratingRef, {
            slug: slug, uid: uid, stars: stars,
            name: String((user && user.displayName) || "").slice(0, 120),
            email: String((user && user.email) || "").slice(0, 254),
            comment: String(comment || "").slice(0, 500), hidden: false,
            updatedAt: m.fsMod.serverTimestamp()
          });
          tx.set(statsRef, {
            slug: slug, sum: next.sum, count: next.count,
            updatedAt: m.fsMod.serverTimestamp()
          });
          return cleanPostRating(next, stars);
        });
      });
    });
  }
  function removePostRating(slug) {
    if (!configured || !user) return Promise.reject(new Error("login-required"));
    if (!validPostSlug(slug)) return Promise.reject(new Error("bad-post-rating"));
    var uid = user.uid;
    return loadSdk().then(function (m) {
      var ratingRef = m.fsMod.doc(db, "postRatings", slug + "__" + uid);
      var statsRef = m.fsMod.doc(db, "postRatingStats", slug);
      return m.fsMod.runTransaction(db, function (tx) {
        return Promise.all([tx.get(ratingRef), tx.get(statsRef)]).then(function (snaps) {
          if (!snaps[0].exists()) {
            return cleanPostRating(snaps[1].exists() ? snaps[1].data() : null, 0);
          }
          var oldMine = snaps[0].data().hidden ? 0 : Math.max(0, Math.min(5,
            Math.floor(Number(snaps[0].data().stars) || 0)));
          var old = cleanPostRating(snaps[1].exists() ? snaps[1].data() : null, oldMine);
          var next = oldMine ? { sum: old.sum - oldMine, count: old.count - 1 }
                             : { sum: old.sum, count: old.count };
          tx.delete(ratingRef);
          if (!oldMine) { /* hidden ছিল — গড় আগেই বাদ */ }
          else if (next.count > 0) {
            tx.set(statsRef, {
              slug: slug, sum: next.sum, count: next.count,
              updatedAt: m.fsMod.serverTimestamp()
            });
          } else {
            next = { sum: 0, count: 0 };
            if (snaps[1].exists()) tx.delete(statsRef);
          }
          return cleanPostRating(next, 0);
        });
      });
    });
  }
  function deleteAllPostRatings(uid) {
    if (!configured || !uid) return Promise.resolve();
    return loadSdk().then(function (m) {
      var q = m.fsMod.query(
        m.fsMod.collection(db, "postRatings"),
        m.fsMod.where("uid", "==", uid),
        m.fsMod.limit(1000));
      return m.fsMod.getDocs(q).then(function (snap) {
        var slugs = [];
        snap.forEach(function (d) {
          var slug = d.data() && d.data().slug;
          if (validPostSlug(slug)) slugs.push(slug);
        });
        // একটার পর একটা — প্রতিটায় গড়ের হিসাবও ঠিক থাকে।
        return slugs.reduce(function (chain, slug) {
          return chain.then(function () {
            return removePostRating(slug).catch(function () {});
          });
        }, Promise.resolve());
      });
    }).catch(function () {});
  }


  // ----- লাইক/ডিসলাইক (অ্যাকাউন্ট ছাড়া, ডিভাইসে একবার) -----
  function cleanLikes(d){return{likes:Math.max(0,Math.floor(Number(d&&d.likes)||0)),
    dislikes:Math.max(0,Math.floor(Number(d&&d.dislikes)||0))};}
  function loadPostLikes(slug){
    if(!configured||!validPostSlug(slug))return Promise.reject(new Error("bad"));
    return loadSdk().then(function(m){
      return m.fsMod.getDoc(m.fsMod.doc(db,"postLikeStats",slug));
    }).then(function(s){return cleanLikes(s.exists()?s.data():null);});
  }
  function setPostLike(slug,prev,next){
    // prev/next: "" | "like" | "dislike"
    if(!configured||!validPostSlug(slug))return Promise.reject(new Error("bad"));
    return loadSdk().then(function(m){
      var ref=m.fsMod.doc(db,"postLikeStats",slug);
      return m.fsMod.runTransaction(db,function(tx){
        return tx.get(ref).then(function(s){
          var cur=cleanLikes(s.exists()?s.data():null);
          if(prev==="like")cur.likes=Math.max(0,cur.likes-1);
          if(prev==="dislike")cur.dislikes=Math.max(0,cur.dislikes-1);
          if(next==="like")cur.likes+=1;
          if(next==="dislike")cur.dislikes+=1;
          tx.set(ref,{slug:slug,likes:cur.likes,dislikes:cur.dislikes,
            updatedAt:m.fsMod.serverTimestamp()});
          return cur;
        });
      });
    });
  }
  function loadTopLiked(limit){
    // জনপ্রিয় স্কোর = ভিউ + লাইক×১০ − ডিসলাইক×৫
    if(!configured)return Promise.reject(new Error("bad"));
    return loadSdk().then(function(m){
      return Promise.all([
        m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db,"postLikeStats"),
          m.fsMod.orderBy("likes","desc"),m.fsMod.limit(24))),
        m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db,"views"),
          m.fsMod.orderBy("count","desc"),m.fsMod.limit(24)))
      ]);
    }).then(function(snaps){
      var map={};
      snaps[0].forEach(function(d){var v=cleanLikes(d.data());
        map[d.id]={slug:d.id,likes:v.likes,dislikes:v.dislikes,views:0};});
      snaps[1].forEach(function(d){var c=Math.max(0,Number(d.data().count)||0);
        if(!map[d.id])map[d.id]={slug:d.id,likes:0,dislikes:0,views:0};
        map[d.id].views=c;});
      return Object.keys(map).map(function(k){var x=map[k];
        x.score=x.views+x.likes*10-x.dislikes*5;return x;})
        .filter(function(x){return x.score>0;})
        .sort(function(a,b){return b.score-a.score;})
        .slice(0,limit||12);
    });
  }
  // ----- অ্যাডমিন: সব রেটিং/মন্তব্য + লাইক হিসাব -----
  function loadAllRatings(){
    if(!configured||!isOwner(user))return Promise.reject(new Error("not-owner"));
    return loadSdk().then(function(m){
      return Promise.all([
        m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db,"postRatings"),m.fsMod.limit(1000))),
        m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db,"postLikeStats"),m.fsMod.limit(1000)))
      ]);
    }).then(function(snaps){
      var ratings=[],likes={};
      snaps[0].forEach(function(d){var v=d.data()||{};ratings.push({id:d.id,
        slug:String(v.slug||""),uid:String(v.uid||""),stars:Number(v.stars)||0,
        name:String(v.name||""),email:String(v.email||""),
        comment:String(v.comment||""),hidden:!!v.hidden,
        updatedAt:v.updatedAt&&v.updatedAt.toDate?v.updatedAt.toDate().toISOString():""});});
      snaps[1].forEach(function(d){likes[d.id]=cleanLikes(d.data());});
      ratings.sort(function(a,b){return a.updatedAt<b.updatedAt?1:-1;});
      return{ratings:ratings,likes:likes};
    });
  }
  function adminModerateRating(id,action){
    // action: "hide" | "unhide" | "delete" — গড়ের হিসাবও ঠিক থাকে
    if(!configured||!isOwner(user))return Promise.reject(new Error("not-owner"));
    return loadSdk().then(function(m){
      var ref=m.fsMod.doc(db,"postRatings",id);
      return m.fsMod.runTransaction(db,function(tx){
        return tx.get(ref).then(function(s){
          if(!s.exists())return;
          var v=s.data(),slug=v.slug,stars=Math.max(0,Math.min(5,Number(v.stars)||0));
          var statsRef=m.fsMod.doc(db,"postRatingStats",slug);
          return tx.get(statsRef).then(function(ss){
            var cur=cleanPostRating(ss.exists()?ss.data():null,0);
            var wasCounted=!v.hidden;
            if(action==="delete"){
              tx.delete(ref);
              if(wasCounted){
                if(cur.count>1)tx.set(statsRef,{slug:slug,sum:cur.sum-stars,count:cur.count-1,updatedAt:m.fsMod.serverTimestamp()});
                else if(ss.exists())tx.delete(statsRef);
              }
            }else if(action==="hide"&&wasCounted){
              tx.update(ref,{hidden:true,updatedAt:m.fsMod.serverTimestamp()});
              if(cur.count>1)tx.set(statsRef,{slug:slug,sum:cur.sum-stars,count:cur.count-1,updatedAt:m.fsMod.serverTimestamp()});
              else if(ss.exists())tx.delete(statsRef);
            }else if(action==="unhide"&&!wasCounted){
              tx.update(ref,{hidden:false,updatedAt:m.fsMod.serverTimestamp()});
              tx.set(statsRef,{slug:slug,sum:cur.sum+stars,count:cur.count+1,updatedAt:m.fsMod.serverTimestamp()});
            }
          });
        });
      });
    });
  }

  // ----- ট্রাভেলার reaction (লগইন লাগবে, একজন একজনের জন্য একটাই) -----
  // নিজেরটা: travelerReactions/{uid}_{slug} {uid, slug, type}
  // সবার হিসাব: travelerReactionStats/{slug} {love,like,wow,fire,clap,total}
  var REACTION_TYPES = ["love", "like", "wow", "fire", "clap"];
  function cleanReactions(d) {
    var out = { total: 0 };
    REACTION_TYPES.forEach(function (t) {
      out[t] = Math.max(0, Math.floor(Number(d && d[t]) || 0));
      out.total += out[t];
    });
    return out;
  }
  function loadTravelerReactions(slugs) {
    if (!configured || !Array.isArray(slugs)) return Promise.reject(new Error("bad"));
    var uid = user ? user.uid : null;
    return loadSdk().then(function (m) {
      var statsP = Promise.all(slugs.map(function (slug) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "travelerReactionStats", slug))
          .then(function (s) { return [slug, cleanReactions(s.exists() ? s.data() : null)]; })
          .catch(function () { return [slug, cleanReactions(null)]; });
      }));
      var mineP = uid ? Promise.all(slugs.map(function (slug) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "travelerReactions", uid + "_" + slug))
          .then(function (s) {
            var t = s.exists() ? String(s.data().type || "") : "";
            return [slug, REACTION_TYPES.indexOf(t) !== -1 ? t : ""];
          }).catch(function () { return [slug, ""]; });
      })) : Promise.resolve([]);
      return Promise.all([statsP, mineP]);
    }).then(function (r) {
      var stats = {}, mine = {};
      r[0].forEach(function (x) { stats[x[0]] = x[1]; });
      r[1].forEach(function (x) { if (x[1]) mine[x[0]] = x[1]; });
      return { stats: stats, mine: mine };
    });
  }
  function setTravelerReaction(slug, type) {
    // type: "" (তুলে নেওয়া) | love/like/wow/fire/clap; লগইন ছাড়া নয়
    if (!configured || !user) return Promise.reject(new Error("login-required"));
    if (!validPostSlug(slug) || (type && REACTION_TYPES.indexOf(type) === -1)) {
      return Promise.reject(new Error("bad-reaction"));
    }
    var uid = user.uid;
    return loadSdk().then(function (m) {
      var myRef = m.fsMod.doc(db, "travelerReactions", uid + "_" + slug);
      var statsRef = m.fsMod.doc(db, "travelerReactionStats", slug);
      return m.fsMod.runTransaction(db, function (tx) {
        return Promise.all([tx.get(myRef), tx.get(statsRef)]).then(function (snaps) {
          var oldType = snaps[0].exists() ? String(snaps[0].data().type || "") : "";
          if (REACTION_TYPES.indexOf(oldType) === -1) oldType = "";
          var cur = cleanReactions(snaps[1].exists() ? snaps[1].data() : null);
          if (oldType === type) return { stats: cur, mine: type };
          if (oldType) cur[oldType] = Math.max(0, cur[oldType] - 1);
          if (type) cur[type] += 1;
          cur.total = REACTION_TYPES.reduce(function (a, t) { return a + cur[t]; }, 0);
          if (type) {
            tx.set(myRef, { uid: uid, slug: slug, type: type,
              updatedAt: m.fsMod.serverTimestamp() });
          } else if (snaps[0].exists()) {
            tx.delete(myRef);
          }
          var doc = { slug: slug, total: cur.total,
            updatedAt: m.fsMod.serverTimestamp() };
          REACTION_TYPES.forEach(function (t) { doc[t] = cur[t]; });
          if (cur.total > 0) tx.set(statsRef, doc);
          else if (snaps[1].exists()) tx.delete(statsRef);
          return { stats: cur, mine: type };
        });
      });
    });
  }

  window.VRGAuth = {
    configured: configured,
    // মূল অ্যাডমিনের ইমেইল public কোডে নেই — সাইন-ইন থাকলে
    // নিজের ইমেইলই (user.email) ব্যবহার হয় যেখানে দরকার।
    isOwnerEmailValue: isOwnerEmailValue,
    ROLES: ROLES,
    isAdmin: isAdmin,
    isOwner: isOwner,
    isAdminEmail: isAdminEmail,
    myRole: function () { return myRole; },
    // প্যানেলে ঢোকার যাচাই: শুধু মূল অ্যাডমিন (যাচাই করা ইমেইল)।
    // অন্য ইমেইল হলে রোল থাকলেও ঢোকা যাবে না (মালিকের নির্দেশ 2026-12-20)।
    // ফেরত: {role: "owner"|null, error: কোড|null}
    loadMyRole: function () {
      if (!configured || !user) { myRole = null; verifiedOwnerUid = null; return Promise.resolve({ role: null, error: null }); }
      // Fail-safe: hash মিললেই মূল অ্যাডমিন — কোনো Firestore ডক
      // বানানো ছাড়াই আগের মতোই লগইন চলবে (zero-action)।
      if (isOwner(user)) { myRole = "owner"; return Promise.resolve({ role: "owner", error: null }); }
      myRole = null;
      if (isOwnerEmailValue(user.email)) {
        return Promise.resolve({ role: null, error: "email-not-verified" });
      }
      // ঐচ্ছিক uid-ভিত্তিক রোল ডক: siteConfig/admins {uids: ["<uid>"]}
      // — ভবিষ্যতে ইমেইল বদলালে মালিক Firebase Console থেকে এই ডক
      // বানিয়ে নিজের uid বসাতে পারবেন (ইমেইল লাগবে না)। Rules-এ
      // এই ডক শুধু তালিকায় থাকা uid নিজেই পড়তে পারে; ডক না থাকলে
      // বা Rules Publish না হলে নীরবে owner-only-তেই ফিরে যায়।
      if (!user.emailVerified || !user.uid) {
        return Promise.resolve({ role: null, error: "owner-only" });
      }
      var uid = user.uid;
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "siteConfig", "admins"));
      }).then(function (snap) {
        var uids = snap.exists() && snap.data() ? snap.data().uids : null;
        if (Array.isArray(uids) && uids.indexOf(uid) !== -1) {
          verifiedOwnerUid = uid;
          myRole = "owner";
          return { role: "owner", error: null };
        }
        return { role: null, error: "owner-only" };
      }).catch(function () {
        return { role: null, error: "owner-only" };
      });
    },
    // শুধু মূল অ্যাডমিন: সব রোলের তালিকা
    listRoles: function () {
      if (!configured || !isOwner(user)) return Promise.reject(new Error("not-owner"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "roles"), m.fsMod.limit(200)));
      }).then(function (snap) {
        var out = [];
        snap.forEach(function (d) {
          var v = d.data() || {};
          out.push({ email: d.id, role: String(v.role || ""),
            addedBy: String(v.addedBy || "") });
        });
        return out.sort(function (a, b) { return a.email < b.email ? -1 : 1; });
      });
    },
    // শুধু মূল অ্যাডমিন: রোল যোগ/বদল (মূল অ্যাডমিনের নিজেরটা বদলানো যাবে না)
    setRole: function (email, role) {
      if (!configured || !isOwner(user)) return Promise.reject(new Error("not-owner"));
      var em = normEmail(email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return Promise.reject(new Error("bad-email"));
      if (isOwnerEmailValue(em)) return Promise.reject(new Error("owner-protected"));
      if (!validRole(role)) return Promise.reject(new Error("bad-role"));
      return loadSdk().then(function (m) {
        return m.fsMod.setDoc(m.fsMod.doc(db, "roles", em), {
          email: em, role: role, addedBy: normEmail(user.email),
          updatedAt: m.fsMod.serverTimestamp()
        });
      });
    },
    // শুধু মূল অ্যাডমিন: রোল সরানো
    removeRole: function (email) {
      if (!configured || !isOwner(user)) return Promise.reject(new Error("not-owner"));
      var em = normEmail(email);
      if (isOwnerEmailValue(em)) return Promise.reject(new Error("owner-protected"));
      return loadSdk().then(function (m) {
        return m.fsMod.deleteDoc(m.fsMod.doc(db, "roles", em));
      });
    },
    // স্মার্ট টুলস অন/অফ: siteConfig/tools {disabled, updatedAt, updatedBy}
    // পড়া সবার জন্য (rules-এ public get), লেখা শুধু মূল অ্যাডমিন।
    loadToolsConfig: function () {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "siteConfig", "tools"));
      }).then(function (snap) {
        if (!snap.exists()) return { disabled: [], updatedAt: null, updatedBy: "" };
        var d = snap.data() || {};
        var at = null;
        try {
          at = d.updatedAt && d.updatedAt.toDate ? d.updatedAt.toDate() : null;
        } catch (e) {}
        return {
          disabled: Array.isArray(d.disabled)
            ? d.disabled.filter(function (s) {
                return typeof s === "string" &&
                  /^[a-z0-9][a-z0-9-]{0,79}$/.test(s);
              }).slice(0, 53)
            : [],
          updatedAt: at,
          updatedBy: String(d.updatedBy || "")
        };
      });
    },
    saveToolsConfig: function (disabled) {
      if (!configured || !isOwner(user)) {
        return Promise.reject(new Error("not-owner"));
      }
      var clean = [], seen = {};
      (Array.isArray(disabled) ? disabled : []).forEach(function (s) {
        s = String(s || "").trim().toLowerCase();
        if (/^[a-z0-9][a-z0-9-]{0,79}$/.test(s) && !seen[s]) {
          seen[s] = 1; clean.push(s);
        }
      });
      return loadSdk().then(function (m) {
        return m.fsMod.setDoc(m.fsMod.doc(db, "siteConfig", "tools"), {
          disabled: clean.slice(0, 53),
          updatedAt: m.fsMod.serverTimestamp(),
          updatedBy: normEmail(user.email)
        });
      }).then(function () { return clean.slice(0, 53); });
    },
    // পপআপ কার্ড: siteConfig/popups {popups:[...], updatedAt, updatedBy}
    // পড়া সবার জন্য (rules-এ public get), লেখা শুধু মূল অ্যাডমিন।
    // ডক না থাকলে popups: null — সাইটে DEFAULT সতর্কতা পপআপ চলে।
    loadPopupsConfig: function () {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "siteConfig", "popups"));
      }).then(function (snap) {
        if (!snap.exists()) {
          return { popups: null, updatedAt: null, updatedBy: "" };
        }
        var d = snap.data() || {};
        var at = null;
        try {
          at = d.updatedAt && d.updatedAt.toDate ? d.updatedAt.toDate() : null;
        } catch (e) {}
        return {
          popups: Array.isArray(d.popups) ? d.popups.slice(0, 20) : [],
          updatedAt: at,
          updatedBy: String(d.updatedBy || "")
        };
      });
    },
    savePopupsConfig: function (popups) {
      if (!configured || !isOwner(user)) {
        return Promise.reject(new Error("not-owner"));
      }
      function cleanOne(p) {
        p = p || {};
        function dateOk(s) {
          s = String(s || "").trim();
          return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
        }
        var out = {
          id: String(p.id || "").trim().toLowerCase()
            .replace(/[^a-z0-9-]/g, "").slice(0, 60) || "popup",
          title: String(p.title || "").trim().slice(0, 120),
          text: String(p.text || "").trim().slice(0, 1500),
          link: String(p.link || "").trim().slice(0, 300),
          linkText: String(p.linkText || "").trim().slice(0, 120),
          link2: String(p.link2 || "").trim().slice(0, 300),
          linkText2: String(p.linkText2 || "").trim().slice(0, 120),
          note: String(p.note || "").trim().slice(0, 300),
          button: String(p.button || tr("বুঝেছি", "Got it")).trim().slice(0, 60) || tr("বুঝেছি", "Got it"),
          enabled: p.enabled !== false,
          where: ["homepage", "post", "all"].indexOf(p.where) !== -1
            ? p.where : "post",
          trigger: ["delay", "scroll-middle", "scroll-end"]
            .indexOf(p.trigger) !== -1 ? p.trigger : "scroll-middle",
          repeat: ["session", "once", "days"].indexOf(p.repeat) !== -1
            ? p.repeat : "session",
          repeatDays: Math.max(1, Math.min(365,
            Math.round(Number(p.repeatDays) || 7))),
          displaySeconds: Math.max(0, Math.min(120,
            Math.round(Number(p.displaySeconds) || 0))),
          startDate: dateOk(p.startDate),
          endDate: dateOk(p.endDate)
        };
        return (out.title && out.text) ? out : null;
      }
      var clean = [], seen = {};
      (Array.isArray(popups) ? popups : []).slice(0, 20)
        .forEach(function (p) {
          var c = cleanOne(p);
          if (c && !seen[c.id]) { seen[c.id] = 1; clean.push(c); }
        });
      return loadSdk().then(function (m) {
        return m.fsMod.setDoc(m.fsMod.doc(db, "siteConfig", "popups"), {
          popups: clean,
          updatedAt: m.fsMod.serverTimestamp(),
          updatedBy: normEmail(user.email)
        });
      }).then(function () {
        try {
          localStorage.setItem("vrg-popups-v1",
            JSON.stringify({ d: clean, t: Date.now() }));
        } catch (e) {}
        return clean;
      });
    },
    clearLocalUserData: clearLocalUserData,
    prepareLocalForUser: prepareLocalForUser,
    approxCountry: approxCountry,
    // শুধু মূল অ্যাডমিন: সব ইউজারের তালিকা (Firestore rules-এ অ্যাডমিন read অনুমতি লাগবে)
    loadAllUsers: function () {
      if (!configured || !user || !canSeeStats()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        // পুরো কালেকশন নয় — সর্বোচ্চ ২০০ জন। orderBy("updatedAt") দেওয়া
        // হয়নি, কারণ ওই ফিল্ড-ছাড়া পুরনো ডক তাহলে তালিকা থেকে বাদ পড়ত।
        var q = m.fsMod.query(m.fsMod.collection(db, "users"), m.fsMod.limit(200));
        return m.fsMod.getDocs(q);
      }).then(function (snap) {
        var out = [];
        snap.forEach(function (d) { var v = d.data() || {}; v.uid = d.id; out.push(v); });
        return out;
      });
    },
    // নোটিফিকেশন: Firestore "notifications" কালেকশন (সবার পড়া যায়,
    // লেখা শুধু অ্যাডমিন — firestore.rules-এ নিয়ম থাকতে হবে)
    loadNotifications: function () {
      if (!configured) return Promise.resolve([]);
      return loadSdk().then(function (m) {
        var q = m.fsMod.query(m.fsMod.collection(db, "notifications"),
          m.fsMod.orderBy("createdAt", "desc"), m.fsMod.limit(20));
        return m.fsMod.getDocs(q);
      }).then(function (snap) {
        var out = [];
        snap.forEach(function (d) {
          var v = d.data() || {};
          var t = 0;
          if (v.createdAt && v.createdAt.toMillis) t = v.createdAt.toMillis();
          else if (v.createdAt && v.createdAt.seconds) t = v.createdAt.seconds * 1000;
          if (v.title) out.push({ id: "db-" + d.id, docId: d.id,
            title: String(v.title).slice(0, 200),
            body: String(v.body || "").slice(0, 500),
            link: validNotifLink(String(v.link || "").trim())
              ? String(v.link || "").trim().slice(0, 500) : "",
            time: t });
        });
        return out;
      });
    },
    // শুধু অ্যাডমিন: নোটিফিকেশন পাঠানো
    sendNotification: function (data) {
      if (!configured || !user || !isAdmin(user)) return Promise.reject(new Error("not-admin"));
      data = data || {};
      var title = String(data.title || "").trim().slice(0, 200);
      if (!title) return Promise.reject(new Error("no-title"));
      var link = String(data.link || "").trim().slice(0, 500);
      if (!validNotifLink(link)) return Promise.reject(new Error("bad-link"));
      return loadSdk().then(function (m) {
        return m.fsMod.addDoc(m.fsMod.collection(db, "notifications"), {
          title: title,
          body: String(data.body || "").trim().slice(0, 500),
          link: link,
          createdBy: user.email || "",
          createdAt: m.fsMod.serverTimestamp()
        });
      });
    },
    // শুধু অ্যাডমিন: নোটিফিকেশন মুছা
    deleteNotification: function (docId) {
      if (!configured || !user || !isAdmin(user)) return Promise.reject(new Error("not-admin"));
      return loadSdk().then(function (m) {
        return m.fsMod.deleteDoc(m.fsMod.doc(db, "notifications", String(docId)));
      });
    },
    // পোস্ট ভিউ গণনা (আনুমানিক): Firestore views/{slug} count +১।
    // Rules-এ শুধু ঠিক +১ অনুমোদিত; দিনে একবার/ব্রাউজার js/views.js সামলায়।
    countView: function (slug) {
      if (!configured || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(String(slug || ""))) return Promise.resolve(false);
      // বাংলাদেশের তারিখ (Asia/Dhaka) — দৈনিক রিপোর্ট এই তারিখেই ভাগ হয়
      var today;
      try {
        today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
          year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      } catch (e) { today = new Date().toISOString().slice(0, 10); }
      return loadSdk().then(function (m) {
        // মোট সংখ্যা (আগের মতোই) + দৈনিক রেকর্ড (তারিখের রিপোর্টের জন্য)
        var total = m.fsMod.setDoc(m.fsMod.doc(db, "views", slug), {
          count: m.fsMod.increment(1), updatedAt: m.fsMod.serverTimestamp()
        }, { merge: true });
        var daily = m.fsMod.setDoc(m.fsMod.doc(db, "viewsDaily", today + "_" + slug), {
          date: today, slug: slug,
          count: m.fsMod.increment(1), updatedAt: m.fsMod.serverTimestamp()
        }, { merge: true });
        return Promise.allSettled([total, daily]);
      }).then(function (r) {
        return r.some(function (x) { return x.status === "fulfilled"; });
      }).catch(function () { return false; });
    },
    // শুধু মূল অ্যাডমিন: তারিখের রেঞ্জে দৈনিক ভিউ (রিপোর্টের জন্য)।
    // দৈনিক রেকর্ড চালু হওয়ার আগের ভিউ এতে নেই — সেগুলো শুধু মোট সংখ্যায় আছে।
    loadViewsDaily: function (from, to) {
      if (!configured || !user || !canSeeViews()) return Promise.reject(new Error("not-allowed"));
      var dRe = /^\d{4}-\d{2}-\d{2}$/;
      if (!dRe.test(String(from || "")) || !dRe.test(String(to || "")) || from > to) {
        return Promise.reject(new Error("bad-range"));
      }
      return loadSdk().then(function (m) {
        var q = m.fsMod.query(m.fsMod.collection(db, "viewsDaily"),
          m.fsMod.where("date", ">=", from), m.fsMod.where("date", "<=", to),
          m.fsMod.limit(5000));
        return m.fsMod.getDocs(q);
      }).then(function (snap) {
        var out = {};
        snap.forEach(function (d) {
          var v = d.data() || {};
          if (v.slug) out[v.slug] = (out[v.slug] || 0) + (Number(v.count) || 0);
        });
        return out;
      });
    },
    // শুধু মূল অ্যাডমিন: সব পোস্টের আনুমানিক ভিউ
    loadViews: function () {
      if (!configured || !user || !canSeeViews()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "views"), m.fsMod.limit(1000)));
      }).then(function (snap) {
        var out = {};
        snap.forEach(function (d) { var v = d.data() || {}; out[d.id] = Number(v.count) || 0; });
        return out;
      });
    },
    // কার্ড ডাউনলোড গণনা (আনুমানিক): Firestore downloads/{cardId} count +১,
    // সঙ্গে দৈনিক রেকর্ড downloadsDaily/{তারিখ_cardId} (অ্যাডমিনের তারিখের
    // রিপোর্টের জন্য)। লগইন লাগে না; Rules-এ শুধু ঠিক +১ অনুমোদিত,
    // সংখ্যা পড়া শুধু মূল অ্যাডমিনের। ডাউনলোড বাটনে চাপ পড়লেই গোনা হয় —
    // ফাইল সেভ বাতিল করলে/শেয়ার (Save Image) করলে গোনা নাও হতে পারে।
    countDownload: function (cardId) {
      cardId = String(cardId || "");
      if (!configured || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(cardId)) return Promise.resolve(false);
      var today;
      try {
        today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
          year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      } catch (e) { today = new Date().toISOString().slice(0, 10); }
      return loadSdk().then(function (m) {
        var total = m.fsMod.setDoc(m.fsMod.doc(db, "downloads", cardId), {
          count: m.fsMod.increment(1), updatedAt: m.fsMod.serverTimestamp()
        }, { merge: true });
        var daily = m.fsMod.setDoc(m.fsMod.doc(db, "downloadsDaily", today + "_" + cardId), {
          date: today, card: cardId,
          count: m.fsMod.increment(1), updatedAt: m.fsMod.serverTimestamp()
        }, { merge: true });
        return Promise.allSettled([total, daily]);
      }).then(function (r) {
        return r.some(function (x) { return x.status === "fulfilled"; });
      }).catch(function () { return false; });
    },
    // শুধু মূল অ্যাডমিন: সব কার্ডের মোট ডাউনলোড
    loadDownloads: function () {
      if (!configured || !user || !canSeeViews()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "downloads"), m.fsMod.limit(1000)));
      }).then(function (snap) {
        var out = {};
        snap.forEach(function (d) { var v = d.data() || {}; out[d.id] = Number(v.count) || 0; });
        return out;
      });
    },
    // শুধু মূল অ্যাডমিন: তারিখের রেঞ্জে দৈনিক ডাউনলোড (রিপোর্টের জন্য)
    loadDownloadsDaily: function (from, to) {
      if (!configured || !user || !canSeeViews()) return Promise.reject(new Error("not-allowed"));
      var dRe = /^\d{4}-\d{2}-\d{2}$/;
      if (!dRe.test(String(from || "")) || !dRe.test(String(to || "")) || from > to) {
        return Promise.reject(new Error("bad-range"));
      }
      return loadSdk().then(function (m) {
        var q = m.fsMod.query(m.fsMod.collection(db, "downloadsDaily"),
          m.fsMod.where("date", ">=", from), m.fsMod.where("date", "<=", to),
          m.fsMod.limit(5000));
        return m.fsMod.getDocs(q);
      }).then(function (snap) {
        var out = {};
        snap.forEach(function (d) {
          var v = d.data() || {};
          if (v.card) out[v.card] = (out[v.card] || 0) + (Number(v.count) || 0);
        });
        return out;
      });
    },
    // কার্ড দেখার গণনা (আনুমানিক): Firestore cardViews/{cardId} count +১,
    // সঙ্গে দৈনিক রেকর্ড cardViewsDaily/{তারিখ_cardId}। ক্যালেন্ডারের
    // সেকশন/রঙের প্রিভিউ চোখে পড়লেই গোনা হয় (নিচের trackCardViews);
    // একই ব্রাউজারে একই কার্ড দিনে একবারই গুনবে। লগইন লাগে না;
    // Rules-এ শুধু ঠিক +১, সংখ্যা পড়া শুধু মূল অ্যাডমিনের।
    countCardView: function (cardId) {
      cardId = String(cardId || "");
      if (!configured || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(cardId)) return Promise.resolve(false);
      var today;
      try {
        today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
          year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      } catch (e) { today = new Date().toISOString().slice(0, 10); }
      return loadSdk().then(function (m) {
        var total = m.fsMod.setDoc(m.fsMod.doc(db, "cardViews", cardId), {
          count: m.fsMod.increment(1), updatedAt: m.fsMod.serverTimestamp()
        }, { merge: true });
        var daily = m.fsMod.setDoc(m.fsMod.doc(db, "cardViewsDaily", today + "_" + cardId), {
          date: today, card: cardId,
          count: m.fsMod.increment(1), updatedAt: m.fsMod.serverTimestamp()
        }, { merge: true });
        return Promise.allSettled([total, daily]);
      }).then(function (r) {
        return r.some(function (x) { return x.status === "fulfilled"; });
      }).catch(function () { return false; });
    },
    // শুধু মূল অ্যাডমিন: সব কার্ডের মোট ভিউ (কতজন দেখেছেন, আনুমানিক)
    loadCardViews: function () {
      if (!configured || !user || !canSeeViews()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "cardViews"), m.fsMod.limit(1000)));
      }).then(function (snap) {
        var out = {};
        snap.forEach(function (d) { var v = d.data() || {}; out[d.id] = Number(v.count) || 0; });
        return out;
      });
    },
    // শুধু মূল অ্যাডমিন: তারিখের রেঞ্জে দৈনিক কার্ড ভিউ (রিপোর্টের জন্য)
    loadCardViewsDaily: function (from, to) {
      if (!configured || !user || !canSeeViews()) return Promise.reject(new Error("not-allowed"));
      var dRe = /^\d{4}-\d{2}-\d{2}$/;
      if (!dRe.test(String(from || "")) || !dRe.test(String(to || "")) || from > to) {
        return Promise.reject(new Error("bad-range"));
      }
      return loadSdk().then(function (m) {
        var q = m.fsMod.query(m.fsMod.collection(db, "cardViewsDaily"),
          m.fsMod.where("date", ">=", from), m.fsMod.where("date", "<=", to),
          m.fsMod.limit(5000));
        return m.fsMod.getDocs(q);
      }).then(function (snap) {
        var out = {};
        snap.forEach(function (d) {
          var v = d.data() || {};
          if (v.card) out[v.card] = (out[v.card] || 0) + (Number(v.count) || 0);
        });
        return out;
      });
    },
    // শুধু মূল অ্যাডমিন: নোটিফিকেশন সাবস্ক্রাইবার (pushTokens) সংখ্যা
    loadPushCount: function () {
      if (!configured || !user || !canSeeStats()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "pushTokens"), m.fsMod.limit(1000)));
      }).then(function (snap) { return snap.size; });
    },
    user: function () { return user; },
    onUser: function (fn) { listeners.push(fn); fn(user); },
    // পোস্ট রেটিং: গড় সবাই দেখবে, দিতে/বদলাতে/সরাতে লগইন লাগবে।
    loadPostRating: loadPostRating,
    ratePost: ratePost,
    removePostRating: removePostRating,
    loadPostLikes: loadPostLikes,
    loadTravelerReactions: loadTravelerReactions,
    setTravelerReaction: setTravelerReaction,
    setPostLike: setPostLike,
    loadTopLiked: loadTopLiked,
    loadAllRatings: loadAllRatings,
    adminModerateRating: adminModerateRating,
    googleErrorMessage: googleErrorMessage,
    hasPasswordProvider: function () { return hasPasswordProvider(user); },
    onAuthError: function (fn) {
      authErrorListeners.push(fn);
      if (lastAuthError) fn(lastAuthError);
    },
    // Google লগইন: আগে popup, popup আটকালে/বন্ধ হলে নিজে থেকে redirect —
    // redirect-এ পেজ Google-এ যায়, ফিরে এলে getRedirectResult লগইন শেষ করে।
    signIn: function (onRedirect) {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadAuthSdk().then(function (m) {
        var provider = new m.authMod.GoogleAuthProvider();
        return m.authMod.signInWithPopup(auth, provider).catch(function (e) {
          var code = (e && e.code) || "";
          var fallback = ["auth/popup-closed-by-user", "auth/popup-blocked",
            "auth/cancelled-popup-request",
            "auth/operation-not-supported-in-this-environment",
            "auth/internal-error"].indexOf(code) !== -1;
          if (!fallback || !m.authMod.signInWithRedirect) throw e;
          try { sessionStorage.setItem(REDIRECT_FLAG, "1"); } catch (err) {}
          if (onRedirect) { try { onRedirect(e); } catch (err) {} }
          return m.authMod.signInWithRedirect(auth, provider).then(function () {
            return new Promise(function () {}); // পেজ Google-এ চলে যাচ্ছে
          }).catch(function (e2) {
            try { sessionStorage.removeItem(REDIRECT_FLAG); } catch (err) {}
            throw e2;
          });
        });
      });
    },
    // পাসওয়ার্ড বদলানো/যোগ করা (লগইন থাকা অবস্থায়):
    // - ইমেইল+পাসওয়ার্ড অ্যাকাউন্ট: বর্তমান পাসওয়ার্ড দিয়ে যাচাই করে নতুন বসে
    // - Google দিয়ে ঢুকলে (পাসওয়ার্ড নেই): একই ইমেইলে নতুন পাসওয়ার্ড যোগ হয়,
    //   পরে ইমেইল+পাসওয়ার্ড দিয়েও লগইন করা যাবে
    changePassword: function (currentPassword, newPassword) {
      if (!configured || !user) return Promise.reject(new Error("not-configured"));
      var np = String(newPassword || "");
      if (np.length < 6) return Promise.reject({ code: "auth/weak-password" });
      if (!user.email) return Promise.reject({ code: "auth/invalid-email" });
      var em = normEmail(user.email);
      return loadAuthSdk().then(function (m) {
        var cred = m.authMod.EmailAuthProvider.credential(em, np);
        if (hasPasswordProvider(user)) {
          var cur = m.authMod.EmailAuthProvider.credential(em, String(currentPassword || ""));
          return m.authMod.reauthenticateWithCredential(auth.currentUser, cur)
            .then(function () { return m.authMod.updatePassword(auth.currentUser, np); });
        }
        return m.authMod.linkWithCredential(auth.currentUser, cred);
      });
    },
    passwordErrorMessage: function (e) {
      var code = (e && e.code) || "";
      if (code === "auth/weak-password") return tr("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।", "Password must be at least 6 characters.");
      if (code === "auth/wrong-password" || code === "auth/invalid-credential" ||
          code === "auth/invalid-login-credentials") return tr("বর্তমান পাসওয়ার্ড মেলেনি — ঠিক করে আবার লিখুন। পাসওয়ার্ড মনে না থাকলে ইমেইলে লিংক পাঠিয়ে নতুন পাসওয়ার্ড বসান।", "Current password doesn't match — check and retype it. If you've forgotten it, set a new password via an email link.");
      if (code === "auth/requires-recent-login") return tr("নিরাপত্তার জন্য আবার লগইন করে তারপর পাসওয়ার্ড বদলান।", "For security, sign in again, then change your password.");
      if (code === "auth/credential-already-in-use" || code === "auth/email-already-in-use") return tr("এই ইমেইলে আগেই পাসওয়ার্ড দেওয়া আছে — বর্তমান পাসওয়ার্ড দিয়ে বদলান, অথবা ইমেইলে লিংক পাঠিয়ে নতুন পাসওয়ার্ড বসান।", "This email already has a password — change it with the current password, or set a new one via an email link.");
      if (code === "auth/provider-already-linked") return tr("এই অ্যাকাউন্টে আগেই পাসওয়ার্ড যোগ করা আছে — বর্তমান পাসওয়ার্ড দিয়ে বদলান।", "This account already has a password added — change it with the current password.");
      if (code === "auth/network-request-failed") return tr("ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।", "No internet connection — check your connection and try again.");
      if (code === "auth/too-many-requests") return tr("অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।", "Too many attempts — wait a while and try again.");
      return tr("পাসওয়ার্ড বসানো যায়নি — আবার চেষ্টা করুন।", "The password couldn't be set — please try again.") + (code ? " (" + code + ")" : "");
    },
    // ইমেইল + পাসওয়ার্ডে নতুন অ্যাকাউন্ট
    registerEmail: function (name, email, password) {
      if (!configured) return Promise.reject(new Error("not-configured"));
      var em = String(email || "").trim().toLowerCase();
      return loadSdk().then(function (m) {
        return m.authMod.createUserWithEmailAndPassword(auth, em, password)
          .then(function (cred) {
            var u = cred.user;
            cred.verificationSent = false;
            // ইমেইল যাচাইকরণ লিংক পাঠানো (ব্যর্থ হলেও অ্যাকাউন্ট খোলা থাকবে)
            var verify = m.authMod.sendEmailVerification
              ? m.authMod.sendEmailVerification(u)
                  .then(function () { cred.verificationSent = true; })
                  .catch(function () {})
              : Promise.resolve();
            var cleanName = String(name || "").slice(0, 100);
            var saveDoc = m.fsMod.setDoc(m.fsMod.doc(db, "users", u.uid), {
              displayName: cleanName, name: cleanName, email: em,
              updatedAt: m.fsMod.serverTimestamp()
            }, { merge: true }).catch(function () {});
            var profile = (cleanName && m.authMod.updateProfile)
              ? m.authMod.updateProfile(u, { displayName: cleanName }).catch(function () {})
              : Promise.resolve();
            return Promise.all([verify, saveDoc, profile]).then(function () { return cred; });
          });
      });
    },
    // ইমেইল + পাসওয়ার্ডে লগইন
    signInEmail: function (email, password) {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadAuthSdk().then(function (m) {
        return m.authMod.signInWithEmailAndPassword(
          auth, String(email || "").trim().toLowerCase(), password);
      });
    },
    // পাসওয়ার্ড ভুললে: ইমেইলে রিসেট লিংক পাঠানো
    resetPassword: function (email) {
      if (!configured) return Promise.reject(new Error("not-configured"));
      var em = String(email || "").trim().toLowerCase();
      if (!em) return Promise.reject(new Error("bad-email"));
      return loadAuthSdk().then(function (m) {
        return m.authMod.sendPasswordResetEmail(auth, em);
      });
    },
    signOut: function () {
      if (!configured) { clearLocalUserData(); return Promise.resolve(); }
      return loadAuthSdk().then(function (m) { return m.authMod.signOut(auth); })
        .then(function () { clearLocalUserData(); });
    },
    syncPlan: syncPlan,
    history: localHistory,
    clearHistory: function () {
      saveLocalHistory([]);
      recordedThisSession = {};
      if (configured && user) pushHistory(true);
    },
    // প্রোফাইল তথ্য (নাম/জেলা/অবদান-পরিসংখ্যান) Firestore users/{uid} থেকে
    loadProfile: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        // ছবি: নতুন JSON স্ট্রিং ফরম্যাট, না থাকলে পুরনো map ফরম্যাট
        var photos = {};
        if (typeof d.visitedPhotosJson === "string" && d.visitedPhotosJson) {
          try {
            var parsed = JSON.parse(d.visitedPhotosJson);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) photos = parsed;
          } catch (e) {}
        } else if (d.visitedPhotos && typeof d.visitedPhotos === "object" &&
                   !Array.isArray(d.visitedPhotos)) {
          photos = d.visitedPhotos;
        }
        function strList(v, max) {
          var out = [];
          (Array.isArray(v) ? v : []).forEach(function (x) {
            if (typeof x === "string" && x && out.indexOf(x) === -1) out.push(x.slice(0, 60));
          });
          return out.slice(0, max);
        }
        // _has* পতাকা: ক্লাউডে ফিল্ড থাকলে সেটাই মূল (খালি হলেও),
        // না থাকলে লোকাল ডেটা দিয়ে seed হবে — মুছে ফেলা জিনিস ফিরবে না।
        var out = { _exists: snap.exists(),
                    _hasName: ("displayName" in d) || ("name" in d),
                    _hasDistrict: "district" in d,
                    _hasVisited: Array.isArray(d.visited),
                    _hasVisitedCountries: Array.isArray(d.visitedCountries),
                    _hasVisitedPhotos: ("visitedPhotosJson" in d) || ("visitedPhotos" in d),
                    _hasHistory: Array.isArray(d.history),
                    displayName: String(d.displayName || d.name || "").slice(0, 100),
                    district: String(d.district || "").slice(0, 60),
                    history: sanitizeHistory(d.history),
                    visited: strList(d.visited, 64),
                    visitedCountries: strList(d.visitedCountries, 16),
                    visitedPhotos: photos,
                    quiz: (d.quiz && typeof d.quiz === "object") ? d.quiz : null,
                    quizHistory: Array.isArray(d.quizHistory) ? d.quizHistory.slice(0, 50) : [],
                    cardHistory: Array.isArray(d.cardHistory) ? d.cardHistory.slice(0, 100) : [],
                    travelGrade: (d.travelGrade && typeof d.travelGrade === "object")
                      ? cleanTravelGrade(d.travelGrade) : null,
                    stats: (d.stats && typeof d.stats === "object") ? d.stats : null };
        try { window.dispatchEvent(new CustomEvent("vrg-profile-data", { detail: out })); } catch (e) {}
        return out;
      }).catch(function () { return null; });
    },
    // অ্যাকাউন্ট মুছে ফেলা: আগে Firestore ডেটা, তারপর Firebase user
    deleteAccount: function () {
      if (!configured || !user) return Promise.reject(new Error("not-configured"));
      var uid = user.uid;
      return loadSdk().then(function (m) {
        if(!auth.currentUser) throw {code:"auth/requires-recent-login"};
        // আগে নিজের পোস্ট রেটিংগুলো গড় থেকে সরানো হয়, তারপর বাকি ডেটা।
        return deleteAllPostRatings(uid).then(function () {
          return Promise.all([
            m.fsMod.deleteDoc(m.fsMod.doc(db, "users", uid)).catch(function () {}),
            m.fsMod.deleteDoc(m.fsMod.doc(db, "quizScores", uid)).catch(function () {}),
            m.fsMod.deleteDoc(m.fsMod.doc(db, "gradeScores", uid)).catch(function () {})
          ]);
        })
          .then(function () { return m.authMod.deleteUser(auth.currentUser); })
          .then(function () { clearLocalUserData(); });
      });
    },

    // ----- ভ্রমণ কুইজ: স্কোর সেভ + লিডারবোর্ড -----
    // নিজের সব স্কোর users/{uid}-এ (quiz সারসংক্ষেপ + quizHistory তালিকা),
    // লিডারবোর্ডের জন্য quizScores/{uid}-এ শুধু নাম/সেরা/মোট (ইমেইল নয়)।
    // Rules: quizScores পড়া সবার জন্য খোলা (গ্লোবাল লিডারবোর্ড হোমপেজেও
    // দেখায়; শুধু নাম/স্কোর, ইমেইল নয়), লেখা শুধু নিজেরটা।
    // লগইন না থাকলে mine=null, শুধু লিডারবোর্ড আসে।
    loadQuiz: function () {
      if (!configured) return Promise.resolve(null);
      var uid = user ? user.uid : null;
      function cleanQuiz(q) {
        q = (q && typeof q === "object") ? q : {};
        function n(v, max) { v = Math.floor(Number(v) || 0); return v < 0 ? 0 : Math.min(v, max); }
        return { best: n(q.best, 50), totalGames: n(q.totalGames, 100000),
                 totalScore: n(q.totalScore, 1000000),
                 lastScore: n(q.lastScore, 50), lastTotal: n(q.lastTotal, 50) };
      }
      function cleanHist(list) {
        var out = [];
        (Array.isArray(list) ? list : []).forEach(function (x) {
          if (!x || typeof x !== "object") return;
          var s = Math.floor(Number(x.score) || 0), tt = Math.floor(Number(x.total) || 0);
          if (tt < 1 || tt > 50 || s < 0 || s > tt) return;
          out.push({ score: s, total: tt,
                     at: (typeof x.at === "number" && isFinite(x.at) && x.at > 0) ? x.at : 0 });
        });
        return out.slice(0, 50);
      }
      return loadSdk().then(function (m) {
        var mineP = !uid ? Promise.resolve({ mine: null, history: [] })
          : m.fsMod.getDoc(m.fsMod.doc(db, "users", uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          return { mine: cleanQuiz(d.quiz), history: cleanHist(d.quizHistory) };
        });
        var boardP = m.fsMod.getDocs(m.fsMod.query(
          m.fsMod.collection(db, "quizScores"),
          m.fsMod.orderBy("best", "desc"), m.fsMod.limit(50)
        )).then(function (snap) {
          var rows = [];
          snap.forEach(function (doc) {
            var v = doc.data() || {};
            var q = cleanQuiz(v);
            if (!q.totalGames) return;
            rows.push({ uid: doc.id,
                        name: String(v.name || tr("ভ্রমণপ্রেমী", "Travel Lover")).slice(0, 100),
                        photo: /^https:\/\//.test(v.photo || "") ? String(v.photo).slice(0, 500) : "",
                        best: q.best, totalGames: q.totalGames, totalScore: q.totalScore,
                        weekKey: /^\d{4}-\d{2}-\d{2}$/.test(v.weekKey || "") ? v.weekKey : "",
                        weekScore: Math.max(0, Math.min(100000, Math.floor(Number(v.weekScore) || 0))),
                        weekGames: Math.max(0, Math.min(100000, Math.floor(Number(v.weekGames) || 0))),
                        bestStreak: Math.max(0, Math.min(50, Math.floor(Number(v.bestStreak) || 0))) });
          });
          rows.sort(function (a, b) {
            return b.best - a.best || b.totalScore - a.totalScore || a.totalGames - b.totalGames;
          });
          return { leaderboard: rows.slice(0, 50), boardError: null };
        }).catch(function (e) {
          return { leaderboard: [], boardError: (e && e.code) || "error" };
        });
        return Promise.all([mineP, boardP]).then(function (r) {
          return { mine: r[0].mine, history: r[0].history,
                   leaderboard: r[1].leaderboard, boardError: r[1].boardError };
        });
      });
    },
    saveQuizScore: function (score, total, name, bestStreak) {
      if (!configured || !user) return Promise.reject(new Error("not-logged-in"));
      score = Math.floor(Number(score) || 0);
      total = Math.floor(Number(total) || 0);
      if (total < 1 || total > 50 || score < 0 || score > total) {
        return Promise.reject(new Error("bad-score"));
      }
      var uid = user.uid;
      var cleanName = String(name || user.displayName || tr("ভ্রমণপ্রেমী", "Travel Lover")).trim().slice(0, 100) || tr("ভ্রমণপ্রেমী", "Travel Lover");
      return loadSdk().then(function (m) {
        var userRef = m.fsMod.doc(db, "users", uid);
        var boardRef = m.fsMod.doc(db, "quizScores", uid);
        return m.fsMod.runTransaction(db, function (tx) {
          return Promise.all([tx.get(userRef), tx.get(boardRef)]).then(function (snaps) {
            var d = snaps[0].exists() ? snaps[0].data() : {};
            var old = (d.quiz && typeof d.quiz === "object") ? d.quiz : {};
            function n(v, max) { v = Math.floor(Number(v) || 0); return v < 0 ? 0 : Math.min(v, max); }
            var quiz = {
              best: Math.max(n(old.best, 50), score),
              totalGames: n(old.totalGames, 100000) + 1,
              totalScore: n(old.totalScore, 1000000) + score,
              lastScore: score, lastTotal: total
            };
            var hist = [{ score: score, total: total, at: Date.now() }];
            (Array.isArray(d.quizHistory) ? d.quizHistory : []).forEach(function (x) {
              if (x && typeof x === "object") hist.push(x);
            });
            tx.set(userRef, { quiz: quiz, quizHistory: hist.slice(0, 50),
                              updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
            var oldBoard = snaps[1].exists() ? snaps[1].data() : {};
            var wkDate = new Date(Date.now() + 6 * 3600 * 1000);
            wkDate.setUTCDate(wkDate.getUTCDate() - ((wkDate.getUTCDay() + 6) % 7));
            var wk = wkDate.toISOString().slice(0, 10);
            var sameWeek = oldBoard.weekKey === wk;
            var streakNow = Math.max(0, Math.min(50, Math.floor(Number(bestStreak) || 0)));
            var photo = String(user.photoURL || "");
            if (!/^https:\/\/[A-Za-z0-9.-]+\//.test(photo) || photo.length > 500) photo = "";
            tx.set(boardRef, { name: cleanName, photo: photo, best: quiz.best,
                               totalGames: quiz.totalGames, totalScore: quiz.totalScore,
                               weekKey: wk,
                               weekScore: (sameWeek ? Math.floor(Number(oldBoard.weekScore) || 0) : 0) + score,
                               weekGames: (sameWeek ? Math.floor(Number(oldBoard.weekGames) || 0) : 0) + 1,
                               bestStreak: sameWeek
                                 ? Math.max(Math.floor(Number(oldBoard.bestStreak) || 0), streakNow)
                                 : streakNow,
                               updatedAt: m.fsMod.serverTimestamp() });
            return quiz;
          });
        });
      });
    },
    // পোস্টার/ভাইরাল কার্ড হিস্ট্রি — অ্যাকাউন্টে থাকে (users/{uid}.cardHistory)
    loadCardHistory: function () {
      if (!configured || !user) return Promise.resolve([]);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        return Array.isArray(d.cardHistory) ? d.cardHistory.slice(0, 100) : [];
      }).catch(function () { return []; });
    },
    saveCardHistory: function (list) {
      if (!configured || !user) return Promise.resolve(false);
      var clean = (Array.isArray(list) ? list : []).slice(0, 100).map(function (x) {
        x = (x && typeof x === "object") ? x : {};
        return { mode: String(x.mode || "poster").slice(0, 30),
                 icon: String(x.icon || "").slice(0, 8),
                 title: String(x.title || "").slice(0, 80),
                 loc: String(x.loc || "").slice(0, 80),
                 when: String(x.when || "").slice(0, 40),
                 at: (typeof x.at === "number" && isFinite(x.at)) ? x.at : 0 };
      });
      return loadSdk().then(function (m) {
        return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
          { cardHistory: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    // আমার ভ্রমণ গ্রেড — অ্যাকাউন্টে থাকে (users/{uid}.travelGrade):
    // ঘোরা জায়গার slug তালিকা + কার্ডের নাম/ছবির এলাকা + পয়েন্ট/গ্রেড।
    // অ্যাকাউন্টে আগে কিছু না থাকলে loadTravelGrade null ফেরত দেয় —
    // তখন এই ব্রাউজারের টিকগুলো saveTravelGrade দিয়ে অ্যাকাউন্টে ওঠে।
    loadTravelGrade: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        if (!g || !Array.isArray(g.visited)) return null;
        return cleanTravelGrade(g);
      }).catch(function () { return null; });
    },
    saveTravelGrade: function (data) {
      if (!configured || !user) return Promise.resolve(false);
      var clean = cleanTravelGrade(data);
      return loadSdk().then(function (m) {
        // গ্রেড সেভে অন্য টুলের অ্যাকাউন্ট ডেটা (রিওয়ার্ড/future9/10/12) মুছবে না
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var old = cleanTravelGrade(d.travelGrade || {});
          ["rewardJson","future9Json","future10Json","future12Json","future13Json","future14Json","future15Json","future16Json","future17Json","future18Json","future19Json","future20Json"].forEach(function (k) {
            if (!clean[k] && old[k]) clean[k] = old[k];
          });
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture9: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future9Json === "string" ? g.future9Json : null;
      }).catch(function () { return null; });
    },
    saveFuture9: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future9Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture10: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future10Json === "string" ? g.future10Json : null;
      }).catch(function () { return null; });
    },
    saveFuture10: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 30000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future10Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture12: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future12Json === "string" ? g.future12Json : null;
      }).catch(function () { return null; });
    },
    saveFuture12: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 10000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future12Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture13: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future13Json === "string" ? g.future13Json : null;
      }).catch(function () { return null; });
    },
    saveFuture13: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 5000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future13Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture14: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future14Json === "string" ? g.future14Json : null;
      }).catch(function () { return null; });
    },
    saveFuture14: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future14Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture15: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future15Json === "string" ? g.future15Json : null;
      }).catch(function () { return null; });
    },
    saveFuture15: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future15Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture16: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future16Json === "string" ? g.future16Json : null;
      }).catch(function () { return null; });
    },
    saveFuture16: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future16Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture17: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future17Json === "string" ? g.future17Json : null;
      }).catch(function () { return null; });
    },
    saveFuture17: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future17Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture18: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future18Json === "string" ? g.future18Json : null;
      }).catch(function () { return null; });
    },
    saveFuture18: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future18Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture19: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future19Json === "string" ? g.future19Json : null;
      }).catch(function () { return null; });
    },
    saveFuture19: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future19Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadFuture20: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var g = (d.travelGrade && typeof d.travelGrade === "object") ? d.travelGrade : null;
        return g && typeof g.future20Json === "string" ? g.future20Json : null;
      }).catch(function () { return null; });
    },
    saveFuture20: function (json) {
      if (!configured || !user) return Promise.resolve(false);
      if (typeof json !== "string" || json.length > 20000) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid)).then(function (snap) {
          var d = snap.exists() ? snap.data() : {};
          var clean = cleanTravelGrade(d.travelGrade || {});
          clean.future20Json = json;
          return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
            { travelGrade: clean, updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
        });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    // রুম-সদস্য হওয়া: groupRooms/locationRooms-এর members/{uid} ডক।
    // rules-এ সদস্য ছাড়া রুমের মেসেজ/লোকেশন পড়া যায় না (অডিট ঠিক)।
    _joinRoom: function (kind, room) {
      return loadSdk().then(function (m) {
        return m.fsMod.setDoc(
          m.fsMod.doc(db, kind, room, "members", user.uid),
          { room: room, uid: user.uid, joinedAt: m.fsMod.serverTimestamp() });
      });
    },
    // বন্ধুর লোকেশন শেয়ার: locationRooms/{room}/shares/{uid} — সদস্য
    // বন্ধুরাই দেখতে পারবে; নিজেরটা নিজে মুছতে পারবে (rules লাগবে)।
    saveLocationShare: function (room, lat, lng, expiresAt) {
      if (!configured || !user) return Promise.resolve(false);
      room = String(room || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
      lat = Number(lat); lng = Number(lng); expiresAt = Number(expiresAt) || 0;
      if (room.length < 4 || !isFinite(lat) || !isFinite(lng) ||
          lat < -90 || lat > 90 || lng < -180 || lng > 180 ||
          expiresAt < Date.now() || expiresAt > Date.now() + 7 * 86400000)
        return Promise.resolve(false);
      var photo = String(user.photoURL || "");
      if (!/^https:\/\/[A-Za-z0-9.-]+\//.test(photo) || photo.length > 500) photo = "";
      return this._joinRoom("locationRooms", room).then(function () {
        return loadSdk();
      }).then(function (m) {
        return m.fsMod.setDoc(m.fsMod.doc(db, "locationRooms", room, "shares", user.uid), {
          uid: user.uid,
          name: String(user.displayName || tr("ভ্রমণপ্রেমী", "Travel Lover")).slice(0, 100),
          photo: photo, lat: lat, lng: lng, expiresAt: Math.round(expiresAt),
          updatedAt: m.fsMod.serverTimestamp() });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    loadLocationShares: function (room) {
      if (!configured || !user) return Promise.resolve(null);
      room = String(room || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
      if (room.length < 4) return Promise.resolve([]);
      return this._joinRoom("locationRooms", room).then(function () {
        return loadSdk();
      }).then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(
          m.fsMod.collection(db, "locationRooms", room, "shares"),
          m.fsMod.limit(50)));
      }).then(function (snap) {
        var out = [];
        snap.forEach(function (d) {
          var v = d.data() || {};
          out.push({ uid: String(v.uid || ""), mine: v.uid === user.uid,
            name: String(v.name || ""),
            photo: /^https:\/\//.test(v.photo || "") ? String(v.photo).slice(0, 500) : "",
            lat: Number(v.lat), lng: Number(v.lng),
            expiresAt: Number(v.expiresAt) || 0,
            updatedAtMs: v.updatedAt && v.updatedAt.toMillis ? v.updatedAt.toMillis() : 0 });
        });
        return out.sort(function (a, b) { return b.updatedAtMs - a.updatedAtMs; });
      }).catch(function () { return null; });
    },
    deleteLocationShare: function (room) {
      if (!configured || !user) return Promise.resolve(false);
      room = String(room || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
      if (room.length < 4) return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.deleteDoc(m.fsMod.doc(db, "locationRooms", room, "shares", user.uid));
      }).then(function () { return true; }).catch(function () { return false; });
    },
    // জেলা র‍্যাংক বোর্ড: gradeScores/{uid} — শুধু নাম/ছবি/জেলা/পয়েন্ট,
    // ইমেইল নয়। পড়া সবার জন্য, লেখা শুধু নিজের (rules Publish লাগবে)।
    loadGradeBoard: function () {
      if (!configured) return Promise.resolve(null);
      return loadSdk().then(function(m){
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db,"gradeScores"),m.fsMod.limit(500)));
      }).then(function(snap){var out=[];snap.forEach(function(d){var v=d.data()||{};v.uid=d.id;out.push(v);});
        return out.sort(function(a,b){return (b.points||0)-(a.points||0);});}).catch(function(){return null;});
    },
    saveGradeScore: function (data) {
      if (!configured || !user) return Promise.resolve(false);
      data=data||{};
      var photo=String(data.photo||"");
      if(!/^https:\/\/[A-Za-z0-9.-]+\//.test(photo)||photo.length>500) photo="";
      var clean={name:String(data.name||user.displayName||tr("ভ্রমণপ্রেমী", "Travel Lover")).slice(0,100),
        photo:photo,district:String(data.district||"").slice(0,60),
        points:Math.max(0,Math.min(100,Math.round((Number(data.points)||0)*100)/100)),
        grade:["A+","A","A-","B","C","D"].indexOf(data.grade)!==-1?data.grade:"D",
        visited:Math.max(0,Math.min(400,Math.round(Number(data.visited)||0))),
        districts:Math.max(0,Math.min(64,Math.round(Number(data.districts)||0))),
        weekPoints:Math.max(0,Math.min(100,Math.round((Number(data.weekPoints)||0)*100)/100)),
        weekVisited:Math.max(0,Math.min(400,Math.round(Number(data.weekVisited)||0))),
        weekKey:/^\d{4}-\d{2}-\d{2}$/.test(data.weekKey||"")?data.weekKey:""};
      return loadSdk().then(function(m){
        clean.updatedAt=m.fsMod.serverTimestamp();
        return m.fsMod.setDoc(m.fsMod.doc(db,"gradeScores",user.uid),clean);
      }).then(function(){return true;}).catch(function(){return false;});
    },
    // গ্রুপ চ্যাট: groupRooms/{room}/messages — লগইন + রুমের সদস্য হলেই
    // মেসেজ দেখা/পাঠানো যাবে (rules Publish লাগবে)।
    loadGroupMessages: function (room) {
      if (!configured || !user) return Promise.resolve(null);
      room = String(room || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
      if (room.length < 4) return Promise.resolve([]);
      return this._joinRoom("groupRooms", room).then(function () {
        return loadSdk();
      }).then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(
          m.fsMod.collection(db, "groupRooms", room, "messages"),
          m.fsMod.limit(200)));
      }).then(function (snap) {
        var out = [];
        snap.forEach(function (d) {
          var v = d.data() || {};
          out.push({ id: d.id, uid: String(v.uid || ""), name: String(v.name || ""),
            photo: /^https:\/\//.test(v.photo || "") ? String(v.photo).slice(0, 500) : "",
            text: String(v.text || "").slice(0, 500),
            createdAtMs: v.createdAt && v.createdAt.toMillis ? v.createdAt.toMillis() : 0 });
        });
        return out.sort(function (a, b) { return a.createdAtMs - b.createdAtMs; }).slice(-100);
      }).catch(function () { return null; });
    },
    sendGroupMessage: function (room, text) {
      if (!configured || !user) return Promise.resolve(false);
      room = String(room || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
      text = String(text || "").trim().slice(0, 500);
      if (room.length < 4 || !text) return Promise.resolve(false);
      var photo = String(user.photoURL || "");
      if (!/^https:\/\/[A-Za-z0-9.-]+\//.test(photo) || photo.length > 500) photo = "";
      return this._joinRoom("groupRooms", room).then(function () {
        return loadSdk();
      }).then(function (m) {
        return m.fsMod.addDoc(m.fsMod.collection(db, "groupRooms", room, "messages"), {
          uid: user.uid,
          name: String(user.displayName || tr("ভ্রমণপ্রেমী", "Travel Lover")).slice(0, 100),
          photo: photo, text: text, createdAt: m.fsMod.serverTimestamp() });
      }).then(function () { return true; }).catch(function () { return false; });
    },
    deleteGroupMessage: function (room, id) {
      room = String(room || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
      if (!configured || !user || room.length < 4 ||
          !/^[A-Za-z0-9]{1,64}$/.test(String(id || "")))
        return Promise.resolve(false);
      return loadSdk().then(function (m) {
        return m.fsMod.deleteDoc(m.fsMod.doc(db, "groupRooms", room, "messages", String(id)));
      }).then(function () { return true; }).catch(function () { return false; });
    },
    saveProfile: function (data) {
      if (!configured || !user) return Promise.resolve(false);
      data = data || {};
      function strList(v, max) {
        var out = [];
        (Array.isArray(v) ? v : []).forEach(function (x) {
          if (typeof x === "string" && x && out.indexOf(x) === -1) out.push(x.slice(0, 60));
        });
        return out.slice(0, max);
      }
      // ছবি: শুধু data:image (jpeg/png/webp), প্রতি ছবি ও মোট আকারের সীমা
      var photos = {}, photosTotal = 0;
      if (data.visitedPhotos && typeof data.visitedPhotos === "object") {
        Object.keys(data.visitedPhotos).slice(0, 64).forEach(function (k) {
          var v = data.visitedPhotos[k];
          if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(k)) return;
          if (typeof v !== "string" ||
              !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) return;
          if (v.length > 200000 || photosTotal + v.length > 700000) return;
          photos[k] = v; photosTotal += v.length;
        });
      }
      var payload = {
        email: user.email || "",
        visited: strList(data.visited, 64),
        visitedCountries: strList(data.visitedCountries, 16),
        // মোট আকারের সীমা Rules-এ যাচাইযোগ্য রাখতে ছবি JSON স্ট্রিং হিসেবে যায়
        visitedPhotosJson: (function () {
          var json = JSON.stringify(photos);
          while (json.length > 700000) {
            var keys = Object.keys(photos);
            if (!keys.length) break;
            delete photos[keys[keys.length - 1]];
            json = JSON.stringify(photos);
          }
          return json;
        })()
      };
      if(Object.prototype.hasOwnProperty.call(data,"displayName") && typeof data.displayName==="string"){
        payload.displayName=data.displayName.slice(0,100); payload.name=payload.displayName;
      }
      if(Object.prototype.hasOwnProperty.call(data,"district") && typeof data.district==="string"){
        payload.district=data.district.slice(0,60);
      }
      return loadSdk().then(function (m) {
        // পুরনো map ফরম্যাটের ছবি মুছে JSON ফরম্যাটে মাইগ্রেশন
        if (m.fsMod.deleteField) payload.visitedPhotos = m.fsMod.deleteField();
        payload.updatedAt = m.fsMod.serverTimestamp();
        return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid), payload, { merge: true });
      }).then(function () { return true; }).catch(function () { return false; });
    }
  };

  // ---------- কার্ড ডাউনলোড গণনা (সব পেজে অটো) ----------
  // যেকোনো ডাউনলোড লিংকে চাপ পড়লেই গোনা হয়:
  // - data-download-card থাকলে সেটাই কার্ডের পরিচয় (যেমন ছুটির
  //   ক্যালেন্ডার রঙ/ফরম্যাট অনুযায়ী আলাদা: holiday-calendar-2027-blue-png)
  // - না থাকলে download ফাইলের নাম থেকে পরিচয় (পোস্টার/গ্রেড/স্মার্ট
  //   টুলের কার্ডগুলো এভাবেই গোনা হয়)
  // অ্যাডমিন পেজের নিজের ডাউনলোড গোনা হয় না। শেয়ার (Save Image) গোনা
  // হয় না — শুধু আসল ডাউনলোড বাটন। হিসাব অ্যাডমিনের "ডাউনলোড" ট্যাবে।
  (function trackDownloads() {
    if (/\/admin(\/|$)/.test(location.pathname)) return;
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[download]") : null;
      if (!a) return;
      var cardId = a.getAttribute("data-download-card") || "";
      if (!cardId) {
        var name = a.getAttribute("download") || "";
        cardId = name.replace(/\.[a-z0-9]+$/i, "").toLowerCase()
          .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
      }
      if (cardId) window.VRGAuth.countDownload(cardId);
    }, true);
  })();

  // ---------- কার্ড দেখার গণনা (সব পেজে অটো) ----------
  // data-view-card থাকা অংশ পর্দায় এলেই (অন্তত ~৩৫% দেখা গেলে) সেই
  // কার্ডের ভিউ গোনা হয় — যেমন ছুটির ক্যালেন্ডার সেকশন
  // (holiday-calendar-2027) ও রঙের প্রিভিউ (holiday-calendar-2027-blue)।
  // একই ব্রাউজারে একই কার্ড দিনে একবারই গুনবে (localStorage), তাই
  // সংখ্যাটা মোটামুটি "কতজন দেখেছেন"। রঙ বদলালে holidays.js
  // VRGAuth.markCardView ডাকে। অ্যাডমিন পেজে গোনা হয় না।
  (function trackCardViews() {
    if (/\/admin(\/|$)/.test(location.pathname)) return;
    function markCardView(cardId) {
      cardId = String(cardId || "");
      if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(cardId)) return;
      try {
        var today;
        try {
          today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
            year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
        } catch (e) { today = new Date().toISOString().slice(0, 10); }
        var key = "vrg-card-viewed-" + today;
        var seen = JSON.parse(localStorage.getItem(key) || "[]");
        if (seen.indexOf(cardId) !== -1) return;
        seen.push(cardId);
        localStorage.setItem(key, JSON.stringify(seen.slice(-100)));
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i);
          if (k && k.indexOf("vrg-card-viewed-") === 0 && k !== key) localStorage.removeItem(k);
        }
      } catch (e) {}
      window.VRGAuth.countCardView(cardId);
    }
    window.VRGAuth.markCardView = markCardView;
    var els = document.querySelectorAll("[data-view-card]");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { markCardView(el.getAttribute("data-view-card")); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && en.intersectionRatio >= 0.35) {
          markCardView(en.target.getAttribute("data-view-card"));
          io.unobserve(en.target);
        }
      });
    }, { threshold: [0.35] });
    els.forEach(function (el) { io.observe(el); });
  })();

  // ---------- প্রোফাইল পেজের UI ----------
  function initProfile() {
    var btn = document.getElementById("googleSignInBtn");
    if (!btn) return;
    var note = document.getElementById("authSetupNote");
    var status = document.getElementById("authStatus");
    var signedOut = document.getElementById("profileSignedOut");
    var signedIn = document.getElementById("profileSignedIn");
    function say(msg) {
      if (status) { status.hidden = false; status.textContent = msg; }
    }
    // লগইন ট্যাব: Google | ইমেইল (config না থাকলেও ট্যাব বদলানো যাবে)
    var tabBtns = document.querySelectorAll("[data-auth-tab]");
    tabBtns.forEach(function (tb) {
      tb.addEventListener("click", function () {
        tabBtns.forEach(function (x) {
          var on = x === tb;
          x.classList.toggle("active", on);
          x.setAttribute("aria-selected", on ? "true" : "false");
        });
        document.querySelectorAll("[data-auth-panel]").forEach(function (panel) {
          panel.hidden = panel.getAttribute("data-auth-panel") !== tb.getAttribute("data-auth-tab");
        });
      });
    });
    // ইমেইল ফর্ম: লগইন ⇄ নতুন অ্যাকাউন্ট
    var emailMode = "login";
    var emailForm = document.getElementById("emailAuthForm");
    var nameRow = document.getElementById("emailNameRow");
    var emailSubmit = document.getElementById("emailSubmitBtn");
    var emailToggle = document.getElementById("emailModeToggle");
    var emailTitle = document.getElementById("emailFormTitle");
    function setEmailMode(mode) {
      emailMode = mode;
      var reg = mode === "register";
      if (nameRow) nameRow.hidden = !reg;
      if (emailSubmit) emailSubmit.textContent = reg ? tr("অ্যাকাউন্ট খুলুন", "Create account") : tr("লগইন করুন", "Log in");
      if (emailTitle) emailTitle.textContent = reg ? tr("ইমেইলে নতুন অ্যাকাউন্ট", "New account with email") : tr("ইমেইলে লগইন", "Log in with email");
      if (emailToggle) emailToggle.textContent = reg
        ? tr("আগেই অ্যাকাউন্ট আছে? লগইন করুন", "Already have an account? Log in") : tr("অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট খুলুন", "No account yet? Create one");
      var pw = document.getElementById("emailPassword");
      if (pw) pw.setAttribute("autocomplete", reg ? "new-password" : "current-password");
    }
    if (emailToggle) emailToggle.addEventListener("click", function () {
      setEmailMode(emailMode === "login" ? "register" : "login");
    });
    setEmailMode("login");
    // পাসওয়ার্ড ভুলে গেছেন? — রিসেট অংশ খোলা/বন্ধ
    var forgotToggle = document.getElementById("forgotToggle");
    var forgotBox = document.getElementById("forgotBox");
    if (forgotToggle && forgotBox) forgotToggle.addEventListener("click", function () {
      forgotBox.hidden = !forgotBox.hidden;
      if (!forgotBox.hidden) {
        var main = (document.getElementById("emailAddress") || {}).value || "";
        var reset = document.getElementById("resetEmail");
        if (reset && main && !reset.value) reset.value = main;
      }
    });

    if (!configured) {
      if (note) note.hidden = false;
      var notReady = function (ev) {
        if (ev) ev.preventDefault();
        say(tr("লগইন এখনো চালু হয়নি — ওয়েবসাইটের মালিককে Firebase সেটআপ শেষ করতে হবে। ততদিন ট্রিপ প্ল্যান এই ব্রাউজারেই সেভ থাকবে।", "Login isn't enabled yet — the site owner must finish the Firebase setup. Until then your trip plan stays saved in this browser."));
        if (note) note.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      btn.addEventListener("click", notReady);
      if (emailForm) emailForm.addEventListener("submit", notReady);
      var rb0 = document.getElementById("resetBtn");
      if (rb0) rb0.addEventListener("click", notReady);
      return;
    }
    loadAuthSdk().catch(function () {
      say(tr("লগইন সার্ভিস লোড হয়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", "The login service didn't load — check your internet connection and try again."));
    });
    btn.addEventListener("click", function () {
      btn.disabled = true;
      say(tr("Google লগইন খুলছে…", "Opening Google sign-in…"));
      window.VRGAuth.signIn(function () {
        say(tr("popup আটকে গেছে — Google-এর পেজে নিয়ে যাচ্ছি, সেখানে অ্যাকাউন্ট বেছে নিলেই এখানে ফিরে আসবেন…", "The popup was blocked — taking you to Google's page; pick your account there and you'll come back here…"));
      }).then(function () {
        btn.disabled = false;
      }).catch(function (e) {
        btn.disabled = false;
        say(window.VRGAuth.googleErrorMessage(e));
      });
    });
    // redirect থেকে ফিরে error হলে কারণটা এখানেও দেখানো হয়
    if (window.VRGAuth.onAuthError) window.VRGAuth.onAuthError(function (err) {
      say(err.message);
    });
    function authError(e, mode) {
      var code = (e && e.code) || "";
      if (code === "auth/email-already-in-use") {
        return tr("এই ইমেইলে আগেই অ্যাকাউন্ট আছে — লগইন করুন। Google দিয়ে খুলে থাকলে Google ট্যাব থেকে সাইন ইন করুন।", "An account already exists with this email — log in. If you created it with Google, sign in from the Google tab.");
      }
      if (code === "auth/invalid-credential" || code === "auth/wrong-password" ||
          code === "auth/user-not-found" || code === "auth/invalid-login-credentials") {
        return tr("ইমেইল বা পাসওয়ার্ড মেলেনি। পাসওয়ার্ড মনে না থাকলে নিচে “পাসওয়ার্ড ভুলে গেছেন?” থেকে নতুন পাসওয়ার্ডের লিংক পাঠান।", "Email or password didn't match. If you've forgotten your password, send yourself a reset link from ‘Forgot password?’ below.");
      }
      if (code === "auth/weak-password") return tr("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।", "Password must be at least 6 characters.");
      if (code === "auth/invalid-email") return tr("ইমেইল ঠিকানাটি ঠিকমতো লিখুন।", "Please write the email address correctly.");
      if (code === "auth/too-many-requests") return tr("অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।", "Too many attempts — wait a while and try again.");
      if (code === "auth/network-request-failed") return tr("ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।", "No internet connection — check your connection and try again.");
      if (code === "auth/operation-not-allowed") return tr("ইমেইল লগইন এখনো চালু হয়নি — ওয়েবসাইটের মালিককে Firebase-এ Email/Password চালু করতে হবে।", "Email login isn't enabled yet — the site owner must enable Email/Password in Firebase.");
      return "হয়নি — আবার চেষ্টা করুন। (" + (code || (e && e.message) || "") + ")";
    }

    // লগইন সীমা (২০২৬-১২-২২): একই ব্রাউজারে বারবার ভুল পাসওয়ার্ড দিলে
    // কিছুক্ষণ থামিয়ে দেওয়া হয়। এটা ব্রাউজারের দিকের বাধা — আসল সার্ভার
    // সীমা Firebase-এর নিজেরই আছে (auth/too-many-requests)।
    function loginGuard(key, maxFails, lockMs) {
      var data = { fails: 0, until: 0 };
      try { data = JSON.parse(localStorage.getItem(key) || "{}") || data; } catch (e) {}
      return {
        waitMinutes: function () {
          var left = (data.until || 0) - Date.now();
          return left > 0 ? Math.max(1, Math.ceil(left / 60000)) : 0;
        },
        fail: function () {
          data.fails = (data.fails || 0) + 1;
          if (data.fails >= maxFails) { data.until = Date.now() + lockMs; data.fails = 0; }
          try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
        },
        clear: function () { try { localStorage.removeItem(key); } catch (e) {} }
      };
    }
    function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim()); }
    if (emailForm) emailForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = (document.getElementById("emailName") || {}).value || "";
      var email = (document.getElementById("emailAddress") || {}).value || "";
      var password = (document.getElementById("emailPassword") || {}).value || "";
      if (emailMode === "register" && !name.trim()) { say(tr("আপনার নাম লিখুন।", "Please enter your name.")); return; }
      if (!validEmail(email)) { say(tr("সঠিক ইমেইল ঠিকানা লিখুন।", "Please enter a correct email address.")); return; }
      if (!password || password.length < 6) { say(tr("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।", "Password must be at least 6 characters.")); return; }
      var guard = loginGuard("vrg-login-guard", 5, 5 * 60 * 1000);
      if (emailMode === "login" && guard.waitMinutes()) {
        say("অনেকবার ভুল পাসওয়ার্ড দেওয়া হয়েছে — নিরাপত্তার জন্য প্রায় " + guard.waitMinutes() + " মিনিট পরে আবার চেষ্টা করুন। পাসওয়ার্ড মনে না থাকলে নিচে “পাসওয়ার্ড ভুলে গেছেন?” থেকে নতুন লিংক পাঠান।");
        if (forgotBox) forgotBox.hidden = false;
        return;
      }
      if (emailSubmit) emailSubmit.disabled = true;
      var work = emailMode === "register"
        ? window.VRGAuth.registerEmail(name.trim(), email, password)
        : window.VRGAuth.signInEmail(email, password);
      work.then(function (cred) {
        guard.clear();
        if (emailMode === "register") {
          say(cred && cred.verificationSent
            ? tr("অ্যাকাউন্ট খোলা হয়েছে — স্বাগতম! আপনার ইমেইলে যাচাইকরণ (verification) লিংক পাঠানো হয়েছে, ইনবক্স (ও স্প্যাম ফোল্ডার) দেখে লিংকে ক্লিক করে ইমেইল যাচাই করুন।", "Account created — welcome! A verification link has been sent to your email; check your inbox (and spam folder) and click it to verify.")
            : tr("অ্যাকাউন্ট খোলা হয়েছে — স্বাগতম! ইমেইল যাচাইকরণ লিংক পাঠানো যায়নি, পরে আবার চেষ্টা করুন।", "Account created — welcome! The verification link couldn't be sent; please try again later."));
        } else {
          say(tr("লগইন হয়েছে — স্বাগতম!", "Logged in — welcome!"));
        }
      }).catch(function (e) {
        if (emailMode === "login") guard.fail();
        say(authError(e, emailMode));
        if (emailMode === "login" && forgotBox) forgotBox.hidden = false;
      }).then(function () { if (emailSubmit) emailSubmit.disabled = false; });
    });
    // পাসওয়ার্ড বদলানো/যোগ করা (লগইন থাকলে)
    var pwForm = document.getElementById("changePasswordForm");
    if (pwForm) {
      var pwSay = function (msg) {
        var el = document.getElementById("changePasswordStatus");
        if (el) { el.hidden = false; el.textContent = msg; }
      };
      var refreshPwForm = function (u) {
        var curRow = document.getElementById("currentPasswordRow");
        var title = document.getElementById("changePasswordTitle");
        var noteEl = document.getElementById("changePasswordNote");
        var submit = document.getElementById("changePasswordBtn");
        var hasPw = window.VRGAuth.hasPasswordProvider();
        if (curRow) curRow.hidden = !hasPw;
        if (title) title.textContent = hasPw ? tr("🔑 পাসওয়ার্ড বদলান", "🔑 Change password") : tr("🔑 পাসওয়ার্ড সেট করুন", "🔑 Set a password");
        if (submit) submit.textContent = hasPw ? tr("নতুন পাসওয়ার্ড বসান", "Set new password") : tr("পাসওয়ার্ড যোগ করুন", "Add a password");
        if (noteEl) noteEl.textContent = hasPw
          ? tr("বর্তমান পাসওয়ার্ড দিয়ে যাচাই করে নতুন পাসওয়ার্ড বসবে। বর্তমান পাসওয়ার্ড মনে না থাকলে নিচে ইমেইলে লিংক পাঠান — লিংক থেকে নিজে নতুন পাসওয়ার্ড বসাতে পারবেন।", "Verify with your current password, then set a new one. If you've forgotten it, send yourself an email link below.")
          : tr("আপনি Google দিয়ে ঢুকেছেন, এই অ্যাকাউন্টে এখনো পাসওয়ার্ড নেই। এখানে পাসওয়ার্ড বসালে পরে একই ইমেইল ও এই পাসওয়ার্ড দিয়েও লগইন করতে পারবেন।", "You signed in with Google and this account has no password yet. Set one here and you'll also be able to log in with this email and password.");
      };
      window.VRGAuth.onUser(refreshPwForm);
      pwForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var cur = (document.getElementById("currentPassword") || {}).value || "";
        var np = (document.getElementById("newPassword") || {}).value || "";
        var np2 = (document.getElementById("newPassword2") || {}).value || "";
        if (window.VRGAuth.hasPasswordProvider() && !cur) { pwSay(tr("বর্তমান পাসওয়ার্ড লিখুন।", "Please enter your current password.")); return; }
        if (np.length < 6) { pwSay(tr("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।", "New password must be at least 6 characters.")); return; }
        if (np !== np2) { pwSay(tr("দুইবার লেখা নতুন পাসওয়ার্ড মেলেনি — আবার লিখুন।", "The two new passwords don't match — please retype.")); return; }
        var submit = document.getElementById("changePasswordBtn");
        if (submit) submit.disabled = true;
        window.VRGAuth.changePassword(cur, np).then(function () {
          pwSay(tr("✅ পাসওয়ার্ড বসানো হয়েছে — এখন থেকে এই ইমেইল ও নতুন পাসওয়ার্ড দিয়েও লগইন করতে পারবেন।", "✅ Password set — from now on you can also log in with this email and the new password."));
          pwForm.reset(); refreshPwForm(window.VRGAuth.user());
        }).catch(function (e) {
          pwSay(window.VRGAuth.passwordErrorMessage(e));
        }).then(function () { if (submit) submit.disabled = false; });
      });
      var pwLinkBtn = document.getElementById("passwordLinkBtn");
      if (pwLinkBtn) pwLinkBtn.addEventListener("click", function () {
        var u = window.VRGAuth.user();
        if (!u || !u.email) { pwSay(tr("আগে লগইন করুন।", "Please log in first.")); return; }
        pwLinkBtn.disabled = true;
        window.VRGAuth.resetPassword(u.email).then(function () {
          pwSay("✅ পাসওয়ার্ড বসানোর লিংক আপনার ইমেইলে (" + u.email + ") পাঠানো হয়েছে — ইনবক্স (ও স্প্যাম ফোল্ডার) দেখে লিংকে ক্লিক করে নতুন পাসওয়ার্ড বসান।");
        }).catch(function (e) {
          pwSay(window.VRGAuth.passwordErrorMessage(e));
        }).then(function () { pwLinkBtn.disabled = false; });
      });
    }
    var resetBtn = document.getElementById("resetBtn");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      var em = (document.getElementById("resetEmail") || {}).value || "";
      if (!validEmail(em)) { say(tr("যে ইমেইল দিয়ে অ্যাকাউন্ট খুলেছিলেন, সেটি লিখুন।", "Please enter the email you created the account with.")); return; }
      var resetGuard = loginGuard("vrg-reset-guard", 3, 10 * 60 * 1000);
      if (resetGuard.waitMinutes()) {
        say("অনেকবার লিংক পাঠানো হয়েছে — প্রায় " + resetGuard.waitMinutes() + " মিনিট পরে আবার চেষ্টা করুন। আগের মেইলটি ইনবক্স ও স্প্যাম ফোল্ডারে দেখুন।");
        return;
      }
      resetGuard.fail();
      resetBtn.disabled = true;
      window.VRGAuth.resetPassword(em).then(function () {
        say(tr("পাসওয়ার্ড বদলানোর লিংক আপনার ইমেইলে পাঠানো হয়েছে — ইনবক্স (ও স্প্যাম ফোল্ডার) দেখুন। মেইলটি “ভ্রমণ আর গল্প” নাম থেকে আসবে।", "A password-reset link has been sent to your email — check your inbox (and spam folder). The mail will come from ‘Vromon Ar Golpo’."));
      }).catch(function (e) { say(authError(e, "reset")); })
        .then(function () { resetBtn.disabled = false; });
    });
    var outBtn = document.getElementById("googleSignOutBtn");
    if (outBtn) outBtn.addEventListener("click", function () {
      outBtn.disabled=true;
      window.VRGAuth.signOut().then(function(){
        var tok=document.getElementById("peToken"); if(tok) tok.value="";
        say(tr("সাইন আউট হয়েছে। এই ব্রাউজারের প্রোফাইল, প্ল্যান, ইতিহাস, ঘোরা জেলা ও ছবি মুছে দেওয়া হয়েছে।", "Signed out. This browser's profile, plans, history, visited districts and photos have been deleted."));
      })
        .catch(function(){say(tr("সাইন আউট হয়নি — আবার চেষ্টা করুন।", "Sign-out didn't work — please try again."));})
        .then(function(){outBtn.disabled=false;});
    });
    window.VRGAuth.onUser(function (u) {
      if (signedOut) signedOut.hidden = !!u;
      if (signedIn) signedIn.hidden = !u;
      if (!u) return;
      var img = document.getElementById("profilePhoto");
      var name = document.getElementById("profileName");
      var email = document.getElementById("profileEmail");
      if (img) { img.referrerPolicy="no-referrer"; img.onerror=function(){img.hidden=true;};
        var pUrl = safePhotoUrl(u.photoURL);
        if (pUrl) { img.src = pUrl; img.hidden = false; } else img.hidden = true; }
      if (isAdminEmail(u) && !u.emailVerified) {
        say(tr("⚠️ অ্যাডমিন সুবিধা ব্যবহার করতে ইমেইল যাচাই (verification) সম্পূর্ণ করতে হবে — ইমেইলে পাঠানো যাচাইকরণ লিংকে ক্লিক করে আবার সাইন ইন করুন।", "⚠️ To use admin features you must complete email verification — click the verification link sent to your email, then sign in again."));
      }
      var savedName=""; try{var tg=localUidTag(); if(!tg||tg===u.uid) savedName=(JSON.parse(localStorage.getItem("vrg-profile")||"{}").displayName)||"";}catch(e){}
      if (name) name.textContent = savedName || u.displayName || (u.email?u.email.split("@")[0]:tr("ভ্রমণকারী", "Traveller"));
      if (email) email.textContent = u.email || "";
      var planEl = document.getElementById("profilePlanCount");
      if (planEl) {
        var BN = "০১২৩৪৫৬৭৮৯";
        planEl.textContent = IS_EN ? String(localPlan().length) : String(localPlan().length).replace(/\d/g, function (d) { return BN[d]; });
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { updateNavProfile(user); initProfile(); recordHistory(); });
  else { updateNavProfile(user); initProfile(); recordHistory(); }

  // কনফিগ থাকলে আগের লগইন অবস্থা ফিরিয়ে আনা (শুধু Auth — Firestore
  // লোড হবে লগইন থাকলে সিঙ্কে, নয়তো বেল/প্রোফাইল খুললে)
  if (configured) {
    var _redirectPending = false;
    try { _redirectPending = sessionStorage.getItem(REDIRECT_FLAG) === "1"; } catch (e) {}
    if (_redirectPending) loadAuthSdk().catch(function () {});
    else if (window.requestIdleCallback) requestIdleCallback(function () { loadAuthSdk().catch(function () {}); }, { timeout: 3000 });
    else setTimeout(function () { loadAuthSdk().catch(function () {}); }, 2000);
  }
})();
