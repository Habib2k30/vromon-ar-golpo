// ভ্রমণ আর গল্প — Google / ইমেইল লগইন (Firebase Auth) + ট্রিপ প্ল্যান সিঙ্ক (Firestore)
// ফোন/OTP নেই — শুধু Google আর ইমেইল+পাসওয়ার্ড। পাসওয়ার্ড ভুললে
// ইমেইলে রিসেট লিংক যায় (মেইলের নাম Firebase প্রজেক্টের public-facing
// name থেকে আসে — "ভ্রমণ আর গল্প" রাখতে হবে)।
// Firebase Console-এ Authentication → Sign-in method-এ Google ও
// Email/Password দুটোই চালু রাখতে হবে। সবই Firebase ফ্রি (Spark) প্ল্যানে চলে।
(function () {
  "use strict";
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
  var ADMIN_EMAILS = ["habibexpress4@gmail.com"];
  function isAdminEmail(u) {
    return !!(u && u.email && ADMIN_EMAILS.indexOf(String(u.email).trim().toLowerCase()) !== -1);
  }
  // অ্যাডমিন হতে ইমেইল মিললেই হবে না — ইমেইল যাচাই (verified) থাকতে হবে
  // (Firestore Rules-এও একই শর্ত আছে)।
  function isAdmin(u) {
    return isAdminEmail(u) && u.emailVerified === true;
  }
  // ----- টিম রোল (Admin / Moderator / Audit) -----
  // ⚠️ মালিকের নির্দেশ (2026-12-20): অ্যাডমিন প্যানেলে ঢুকতে পারবেন শুধু
  // মূল অ্যাডমিন (OWNER_EMAIL, ইমেইল যাচাই করা)। অন্য কোনো ইমেইল দিয়ে
  // লগইন করলে প্যানেল খুলবে না — রোল (Admin/Moderator/Audit) দেওয়া
  // থাকলেও নয়। রোলের তালিকা শুধু রেকর্ড হিসেবে থাকে; ভবিষ্যতে মালিক
  // চাইলে তবেই রোল দিয়ে ঢোকার ব্যবস্থা আবার চালু করা যাবে।
  // firestore.rules-এও অ্যাডমিন-সংক্রান্ত পড়া শুধু মূল অ্যাডমিনের।
  var OWNER_EMAIL = "habibexpress4@gmail.com";
  var ROLES = ["admin", "moderator", "audit"];
  var myRole = null; // "owner" | "admin" | "moderator" | "audit" | null
  function normEmail(e) { return String(e || "").trim().toLowerCase(); }
  function isOwner(u) {
    return !!(u && normEmail(u.email) === OWNER_EMAIL && u.emailVerified === true);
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
    "vrg-visited-districts", "vrg-visited-countries", "vrg-visited-photos",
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
  // পুরনো localStorage টোকেন থাকলে sessionStorage-এ সরিয়ে মুছে দেওয়া
  (function migrateLegacyToken() {
    try {
      var legacy = localStorage.getItem("vrg-github-token");
      if (legacy) {
        if (!sessionStorage.getItem("vrg-github-token")) {
          sessionStorage.setItem("vrg-github-token", legacy);
        }
        localStorage.removeItem("vrg-github-token");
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
  // ফুটার, বটম ন্যাভ) — গোল ছবি + "প্রোফাইল"; লগআউটে 👤 + আগের লেখা।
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
        var oldLabel = (a.textContent || "").replace("👤", "").trim() || "আমার প্রোফাইল";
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
      label.textContent = (u && inMain) ? "প্রোফাইল" : a.dataset.profileLabel;
      var tip = u ? ((name ? name + " — " : "") + "আমার প্রোফাইল") : "আমার প্রোফাইল";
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
    if (code === "auth/popup-blocked") msg = "ব্রাউজার Google লগইনের popup আটকে দিয়েছে।";
    else if (code === "auth/popup-closed-by-user") msg = "Google লগইনের জানালা বন্ধ হয়ে গেছে বা ব্রাউজার সেটি আটকে দিয়েছে।";
    else if (code === "auth/cancelled-popup-request") msg = "আগের Google লগইনের চেষ্টা বাতিল হয়ে গেছে।";
    else if (code === "auth/unauthorized-domain") msg = "এই ডোমেইন থেকে Google লগইনের অনুমতি নেই — ওয়েবসাইটের মালিককে Firebase Console-এ Authentication → Settings → Authorized domains-এ এই ডোমেইন যোগ করতে হবে।";
    else if (code === "auth/operation-not-allowed") msg = "Google লগইন এখনো চালু হয়নি — ওয়েবসাইটের মালিককে Firebase-এ Google sign-in চালু করতে হবে।";
    else if (code === "auth/account-exists-with-different-credential") msg = "এই ইমেইলে আগেই অন্য উপায়ে (ইমেইল+পাসওয়ার্ড) অ্যাকাউন্ট আছে — সেই উপায়ে লগইন করুন, অথবা নিচে “পাসওয়ার্ড ভুলে গেছেন / পাসওয়ার্ড সেট করুন” থেকে পাসওয়ার্ড বসান।";
    else if (code === "auth/network-request-failed") msg = "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।";
    else if (code === "auth/too-many-requests") msg = "অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।";
    else if (code === "auth/user-disabled") msg = "এই অ্যাকাউন্টটি বন্ধ করা আছে।";
    else if (code === "auth/web-storage-unsupported") msg = "এই ব্রাউজারে লগইনের তথ্য রাখা যাচ্ছে না — অন্য ব্রাউজারে চেষ্টা করুন, অথবা ব্রাউজারের cookie/storage অনুমতি চালু করুন।";
    else if (code === "auth/internal-error") msg = "Google লগইনে ভেতরের ত্রুটি হয়েছে — আবার চেষ্টা করুন।";
    else msg = "Google লগইন হয়নি — আবার চেষ্টা করুন।";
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
      close.setAttribute("aria-label", "বন্ধ করুন");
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
        if (wasUser && !user) { myRole = null; clearLocalUserData(); }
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

  window.VRGAuth = {
    configured: configured,
    ADMIN_EMAILS: ADMIN_EMAILS,
    OWNER_EMAIL: OWNER_EMAIL,
    ROLES: ROLES,
    isAdmin: isAdmin,
    isOwner: isOwner,
    isAdminEmail: isAdminEmail,
    myRole: function () { return myRole; },
    // প্যানেলে ঢোকার যাচাই: শুধু মূল অ্যাডমিন (OWNER_EMAIL, যাচাই করা)।
    // অন্য ইমেইল হলে রোল থাকলেও ঢোকা যাবে না (মালিকের নির্দেশ 2026-12-20)।
    // ফেরত: {role: "owner"|null, error: কোড|null}
    loadMyRole: function () {
      if (!configured || !user) { myRole = null; return Promise.resolve({ role: null, error: null }); }
      if (isOwner(user)) { myRole = "owner"; return Promise.resolve({ role: "owner", error: null }); }
      myRole = null;
      if (normEmail(user.email) === OWNER_EMAIL) {
        return Promise.resolve({ role: null, error: "email-not-verified" });
      }
      return Promise.resolve({ role: null, error: "owner-only" });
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
      if (em === OWNER_EMAIL) return Promise.reject(new Error("owner-protected"));
      if (!validRole(role)) return Promise.reject(new Error("bad-role"));
      return loadSdk().then(function (m) {
        return m.fsMod.setDoc(m.fsMod.doc(db, "roles", em), {
          email: em, role: role, addedBy: OWNER_EMAIL,
          updatedAt: m.fsMod.serverTimestamp()
        });
      });
    },
    // শুধু মূল অ্যাডমিন: রোল সরানো
    removeRole: function (email) {
      if (!configured || !isOwner(user)) return Promise.reject(new Error("not-owner"));
      var em = normEmail(email);
      if (em === OWNER_EMAIL) return Promise.reject(new Error("owner-protected"));
      return loadSdk().then(function (m) {
        return m.fsMod.deleteDoc(m.fsMod.doc(db, "roles", em));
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
    // শুধু মূল অ্যাডমিন: নোটিফিকেশন সাবস্ক্রাইবার (pushTokens) সংখ্যা
    loadPushCount: function () {
      if (!configured || !user || !canSeeStats()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "pushTokens"), m.fsMod.limit(1000)));
      }).then(function (snap) { return snap.size; });
    },
    user: function () { return user; },
    onUser: function (fn) { listeners.push(fn); fn(user); },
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
      if (code === "auth/weak-password") return "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential" ||
          code === "auth/invalid-login-credentials") return "বর্তমান পাসওয়ার্ড মেলেনি — ঠিক করে আবার লিখুন। পাসওয়ার্ড মনে না থাকলে ইমেইলে লিংক পাঠিয়ে নতুন পাসওয়ার্ড বসান।";
      if (code === "auth/requires-recent-login") return "নিরাপত্তার জন্য আবার লগইন করে তারপর পাসওয়ার্ড বদলান।";
      if (code === "auth/credential-already-in-use" || code === "auth/email-already-in-use") return "এই ইমেইলে আগেই পাসওয়ার্ড দেওয়া আছে — বর্তমান পাসওয়ার্ড দিয়ে বদলান, অথবা ইমেইলে লিংক পাঠিয়ে নতুন পাসওয়ার্ড বসান।";
      if (code === "auth/provider-already-linked") return "এই অ্যাকাউন্টে আগেই পাসওয়ার্ড যোগ করা আছে — বর্তমান পাসওয়ার্ড দিয়ে বদলান।";
      if (code === "auth/network-request-failed") return "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।";
      if (code === "auth/too-many-requests") return "অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।";
      return "পাসওয়ার্ড বসানো যায়নি — আবার চেষ্টা করুন।" + (code ? " (" + code + ")" : "");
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
        return Promise.all([
          m.fsMod.deleteDoc(m.fsMod.doc(db, "users", uid)).catch(function () {}),
          m.fsMod.deleteDoc(m.fsMod.doc(db, "quizScores", uid)).catch(function () {})
        ])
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
                        name: String(v.name || "ভ্রমণপ্রেমী").slice(0, 100),
                        best: q.best, totalGames: q.totalGames, totalScore: q.totalScore });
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
    saveQuizScore: function (score, total, name) {
      if (!configured || !user) return Promise.reject(new Error("not-logged-in"));
      score = Math.floor(Number(score) || 0);
      total = Math.floor(Number(total) || 0);
      if (total < 1 || total > 50 || score < 0 || score > total) {
        return Promise.reject(new Error("bad-score"));
      }
      var uid = user.uid;
      var cleanName = String(name || user.displayName || "ভ্রমণপ্রেমী").trim().slice(0, 100) || "ভ্রমণপ্রেমী";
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
            tx.set(boardRef, { name: cleanName, best: quiz.best,
                               totalGames: quiz.totalGames, totalScore: quiz.totalScore,
                               updatedAt: m.fsMod.serverTimestamp() });
            return quiz;
          });
        });
      });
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
      if (emailSubmit) emailSubmit.textContent = reg ? "অ্যাকাউন্ট খুলুন" : "লগইন করুন";
      if (emailTitle) emailTitle.textContent = reg ? "ইমেইলে নতুন অ্যাকাউন্ট" : "ইমেইলে লগইন";
      if (emailToggle) emailToggle.textContent = reg
        ? "আগেই অ্যাকাউন্ট আছে? লগইন করুন" : "অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট খুলুন";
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
        say("লগইন এখনো চালু হয়নি — ওয়েবসাইটের মালিককে Firebase সেটআপ শেষ করতে হবে। ততদিন ট্রিপ প্ল্যান এই ব্রাউজারেই সেভ থাকবে।");
        if (note) note.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      btn.addEventListener("click", notReady);
      if (emailForm) emailForm.addEventListener("submit", notReady);
      var rb0 = document.getElementById("resetBtn");
      if (rb0) rb0.addEventListener("click", notReady);
      return;
    }
    loadAuthSdk().catch(function () {
      say("লগইন সার্ভিস লোড হয়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
    });
    btn.addEventListener("click", function () {
      btn.disabled = true;
      say("Google লগইন খুলছে…");
      window.VRGAuth.signIn(function () {
        say("popup আটকে গেছে — Google-এর পেজে নিয়ে যাচ্ছি, সেখানে অ্যাকাউন্ট বেছে নিলেই এখানে ফিরে আসবেন…");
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
        return "এই ইমেইলে আগেই অ্যাকাউন্ট আছে — লগইন করুন। Google দিয়ে খুলে থাকলে Google ট্যাব থেকে সাইন ইন করুন।";
      }
      if (code === "auth/invalid-credential" || code === "auth/wrong-password" ||
          code === "auth/user-not-found" || code === "auth/invalid-login-credentials") {
        return "ইমেইল বা পাসওয়ার্ড মেলেনি। পাসওয়ার্ড মনে না থাকলে নিচে “পাসওয়ার্ড ভুলে গেছেন?” থেকে নতুন পাসওয়ার্ডের লিংক পাঠান।";
      }
      if (code === "auth/weak-password") return "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।";
      if (code === "auth/invalid-email") return "ইমেইল ঠিকানাটি ঠিকমতো লিখুন।";
      if (code === "auth/too-many-requests") return "অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।";
      if (code === "auth/network-request-failed") return "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না — সংযোগ দেখে আবার চেষ্টা করুন।";
      if (code === "auth/operation-not-allowed") return "ইমেইল লগইন এখনো চালু হয়নি — ওয়েবসাইটের মালিককে Firebase-এ Email/Password চালু করতে হবে।";
      return "হয়নি — আবার চেষ্টা করুন। (" + (code || (e && e.message) || "") + ")";
    }
    function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim()); }
    if (emailForm) emailForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = (document.getElementById("emailName") || {}).value || "";
      var email = (document.getElementById("emailAddress") || {}).value || "";
      var password = (document.getElementById("emailPassword") || {}).value || "";
      if (emailMode === "register" && !name.trim()) { say("আপনার নাম লিখুন।"); return; }
      if (!validEmail(email)) { say("সঠিক ইমেইল ঠিকানা লিখুন।"); return; }
      if (!password || password.length < 6) { say("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।"); return; }
      if (emailSubmit) emailSubmit.disabled = true;
      var work = emailMode === "register"
        ? window.VRGAuth.registerEmail(name.trim(), email, password)
        : window.VRGAuth.signInEmail(email, password);
      work.then(function (cred) {
        if (emailMode === "register") {
          say(cred && cred.verificationSent
            ? "অ্যাকাউন্ট খোলা হয়েছে — স্বাগতম! আপনার ইমেইলে যাচাইকরণ (verification) লিংক পাঠানো হয়েছে, ইনবক্স (ও স্প্যাম ফোল্ডার) দেখে লিংকে ক্লিক করে ইমেইল যাচাই করুন।"
            : "অ্যাকাউন্ট খোলা হয়েছে — স্বাগতম! ইমেইল যাচাইকরণ লিংক পাঠানো যায়নি, পরে আবার চেষ্টা করুন।");
        } else {
          say("লগইন হয়েছে — স্বাগতম!");
        }
      }).catch(function (e) {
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
        if (title) title.textContent = hasPw ? "🔑 পাসওয়ার্ড বদলান" : "🔑 পাসওয়ার্ড সেট করুন";
        if (submit) submit.textContent = hasPw ? "নতুন পাসওয়ার্ড বসান" : "পাসওয়ার্ড যোগ করুন";
        if (noteEl) noteEl.textContent = hasPw
          ? "বর্তমান পাসওয়ার্ড দিয়ে যাচাই করে নতুন পাসওয়ার্ড বসবে। বর্তমান পাসওয়ার্ড মনে না থাকলে নিচে ইমেইলে লিংক পাঠান — লিংক থেকে নিজে নতুন পাসওয়ার্ড বসাতে পারবেন।"
          : "আপনি Google দিয়ে ঢুকেছেন, এই অ্যাকাউন্টে এখনো পাসওয়ার্ড নেই। এখানে পাসওয়ার্ড বসালে পরে একই ইমেইল ও এই পাসওয়ার্ড দিয়েও লগইন করতে পারবেন।";
      };
      window.VRGAuth.onUser(refreshPwForm);
      pwForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var cur = (document.getElementById("currentPassword") || {}).value || "";
        var np = (document.getElementById("newPassword") || {}).value || "";
        var np2 = (document.getElementById("newPassword2") || {}).value || "";
        if (window.VRGAuth.hasPasswordProvider() && !cur) { pwSay("বর্তমান পাসওয়ার্ড লিখুন।"); return; }
        if (np.length < 6) { pwSay("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।"); return; }
        if (np !== np2) { pwSay("দুইবার লেখা নতুন পাসওয়ার্ড মেলেনি — আবার লিখুন।"); return; }
        var submit = document.getElementById("changePasswordBtn");
        if (submit) submit.disabled = true;
        window.VRGAuth.changePassword(cur, np).then(function () {
          pwSay("✅ পাসওয়ার্ড বসানো হয়েছে — এখন থেকে এই ইমেইল ও নতুন পাসওয়ার্ড দিয়েও লগইন করতে পারবেন।");
          pwForm.reset(); refreshPwForm(window.VRGAuth.user());
        }).catch(function (e) {
          pwSay(window.VRGAuth.passwordErrorMessage(e));
        }).then(function () { if (submit) submit.disabled = false; });
      });
      var pwLinkBtn = document.getElementById("passwordLinkBtn");
      if (pwLinkBtn) pwLinkBtn.addEventListener("click", function () {
        var u = window.VRGAuth.user();
        if (!u || !u.email) { pwSay("আগে লগইন করুন।"); return; }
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
      if (!validEmail(em)) { say("যে ইমেইল দিয়ে অ্যাকাউন্ট খুলেছিলেন, সেটি লিখুন।"); return; }
      resetBtn.disabled = true;
      window.VRGAuth.resetPassword(em).then(function () {
        say("পাসওয়ার্ড বদলানোর লিংক আপনার ইমেইলে পাঠানো হয়েছে — ইনবক্স (ও স্প্যাম ফোল্ডার) দেখুন। মেইলটি “ভ্রমণ আর গল্প” নাম থেকে আসবে।");
      }).catch(function (e) { say(authError(e, "reset")); })
        .then(function () { resetBtn.disabled = false; });
    });
    var outBtn = document.getElementById("googleSignOutBtn");
    if (outBtn) outBtn.addEventListener("click", function () {
      outBtn.disabled=true;
      window.VRGAuth.signOut().then(function(){
        var tok=document.getElementById("peToken"); if(tok) tok.value="";
        say("সাইন আউট হয়েছে। এই ব্রাউজারের প্রোফাইল, প্ল্যান, ইতিহাস, ঘোরা জেলা ও ছবি মুছে দেওয়া হয়েছে।");
      })
        .catch(function(){say("সাইন আউট হয়নি — আবার চেষ্টা করুন।");})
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
        say("⚠️ অ্যাডমিন সুবিধা ব্যবহার করতে ইমেইল যাচাই (verification) সম্পূর্ণ করতে হবে — ইমেইলে পাঠানো যাচাইকরণ লিংকে ক্লিক করে আবার সাইন ইন করুন।");
      }
      var savedName=""; try{var tg=localUidTag(); if(!tg||tg===u.uid) savedName=(JSON.parse(localStorage.getItem("vrg-profile")||"{}").displayName)||"";}catch(e){}
      if (name) name.textContent = savedName || u.displayName || (u.email?u.email.split("@")[0]:"ভ্রমণকারী");
      if (email) email.textContent = u.email || "";
      var planEl = document.getElementById("profilePlanCount");
      if (planEl) {
        var BN = "০১২৩৪৫৬৭৮৯";
        planEl.textContent = String(localPlan().length).replace(/\d/g, function (d) { return BN[d]; });
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { updateNavProfile(user); initProfile(); recordHistory(); });
  else { updateNavProfile(user); initProfile(); recordHistory(); }

  // কনফিগ থাকলে আগের লগইন অবস্থা ফিরিয়ে আনা (শুধু Auth — Firestore
  // লোড হবে লগইন থাকলে সিঙ্কে, নয়তো বেল/প্রোফাইল খুললে)
  if (configured) loadAuthSdk().catch(function () {});
})();
