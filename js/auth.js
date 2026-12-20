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
  // মূল অ্যাডমিন (OWNER_EMAIL) সবসময় Admin — তাকে সরানো/নামানো যায় না।
  // বাকিদের রোল Firestore-এর roles/{email} ডকুমেন্টে থাকে; শুধু মূল
  // অ্যাডমিনই রোল যোগ/বদল/সরাতে পারেন (firestore.rules-এও একই নিয়ম,
  // Rules Publish না করলে রোল কাজ করবে না)। রোল না থাকলে প্যানেলে ঢোকা যাবে না।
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
    return isOwner(user) || myRole === "admin" || myRole === "audit";
  }
  function canSeeViews() {
    return isOwner(user) || validRole(myRole);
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
    // নিজের রোল পড়া: মূল অ্যাডমিন হলে "owner", নইলে roles/{email} থেকে।
    // ফেরত: {role: "owner"|"admin"|"moderator"|"audit"|null, error: কোড|null}
    // error থাকলে সাধারণত Firestore Rules Publish করা হয়নি (permission-denied)।
    loadMyRole: function () {
      if (!configured || !user) { myRole = null; return Promise.resolve({ role: null, error: null }); }
      if (isOwner(user)) { myRole = "owner"; return Promise.resolve({ role: "owner", error: null }); }
      if (!user.email || user.emailVerified !== true) {
        myRole = null; return Promise.resolve({ role: null, error: "email-not-verified" });
      }
      var em = normEmail(user.email);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "roles", em));
      }).then(function (snap) {
        var r = snap.exists() ? String((snap.data() || {}).role || "") : "";
        myRole = validRole(r) ? r : null;
        return { role: myRole, error: null };
      }).catch(function (e) {
        myRole = null;
        return { role: null, error: (e && e.code) || "error" };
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
    // মূল অ্যাডমিন/Admin/Audit: সব ইউজারের তালিকা (Firestore rules-এ অ্যাডমিন read অনুমতি লাগবে)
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
    // রোল থাকলেই: তারিখের রেঞ্জে দৈনিক ভিউ (রিপোর্টের জন্য)।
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
    // রোল থাকলেই (Admin/Moderator/Audit): সব পোস্টের আনুমানিক ভিউ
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
    // মূল অ্যাডমিন/Admin/Audit: নোটিফিকেশন সাবস্ক্রাইবার (pushTokens) সংখ্যা
    loadPushCount: function () {
      if (!configured || !user || !canSeeStats()) return Promise.reject(new Error("not-allowed"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.query(m.fsMod.collection(db, "pushTokens"), m.fsMod.limit(1000)));
      }).then(function (snap) { return snap.size; });
    },
    user: function () { return user; },
    onUser: function (fn) { listeners.push(fn); fn(user); },
    signIn: function () {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadAuthSdk().then(function (m) {
        var provider = new m.authMod.GoogleAuthProvider();
        return m.authMod.signInWithPopup(auth, provider);
      });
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
        return m.fsMod.deleteDoc(m.fsMod.doc(db, "users", uid)).catch(function () {})
          .then(function () { return m.authMod.deleteUser(auth.currentUser); })
          .then(function () { clearLocalUserData(); });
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
      window.VRGAuth.signIn().catch(function (e) {
        btn.disabled = false;
        if (e && e.code !== "auth/popup-closed-by-user") {
          say("সাইন ইন হয়নি — আবার চেষ্টা করুন। (" + (e.code || e.message || "") + ")");
        }
      });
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
