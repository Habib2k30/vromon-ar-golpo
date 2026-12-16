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
  function isAdmin(u) {
    return !!(u && u.email && ADMIN_EMAILS.indexOf(String(u.email).trim().toLowerCase()) !== -1);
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
  function localHistory() {
    try {
      var v = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(v) ? v.filter(function (x) { return x && x.slug; }) : [];
    } catch (e) { return []; }
  }
  function saveLocalHistory(list) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 30))); } catch (e) {}
  }
  function mergeHistory(a, b) {
    var by = {};
    (a || []).concat(b || []).forEach(function (x) {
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
    saveLocalHistory(mergeHistory([item], localHistory()));
    if (configured && user && db) pushHistory();
  }
  function pushHistory() {
    if (!configured || !user || !db) return;
    loadSdk().then(function (m) {
      return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
        { history: localHistory(), updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
    }).catch(function () {});
  }
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  var app = null, auth = null, db = null, user = null, loading = null;
  var listeners = [];

  function localPlan() {
    try {
      var v = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]");
      return Array.isArray(v) ? v.filter(function (s) { return typeof s === "string"; }) : [];
    } catch (e) { return []; }
  }
  function saveLocalPlan(list) {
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
    try { savedName = (JSON.parse(localStorage.getItem("vrg-profile") || "{}").displayName) || ""; } catch (e) {}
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
      if (u && u.photoURL) {
        if (!img || img.getAttribute("src") !== u.photoURL) {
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
          img.src = u.photoURL;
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

  function loadSdk() {
    if (loading) return loading;
    loading = Promise.all([
      import(SDK + "firebase-app.js"),
      import(SDK + "firebase-auth.js"),
      import(SDK + "firebase-firestore.js")
    ]).then(function (mods) {
      var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
      app = appMod.initializeApp(FIREBASE_CONFIG);
      auth = authMod.getAuth(app);
      db = fsMod.getFirestore(app);
      authMod.onAuthStateChanged(auth, function (u) {
        user = u || null;
        emit();
        if (user) syncPlan();
      });
      return { authMod: authMod, fsMod: fsMod };
    });
    return loading;
  }

  // লগইনের পর: ক্লাউডের প্ল্যান + এই ব্রাউজারের প্ল্যান মিলিয়ে (union)
  // দুই জায়গাতেই সেভ — কোনো জায়গা হারাবে না।
  function syncPlan() {
    if (!user || !db) return Promise.resolve();
    return loadSdk().then(function (m) {
      var ref = m.fsMod.doc(db, "users", user.uid);
      return m.fsMod.getDoc(ref).then(function (snap) {
        var cloud = (snap.exists() && Array.isArray(snap.data().plan)) ? snap.data().plan : [];
        var cloudHist = (snap.exists() && Array.isArray(snap.data().history)) ? snap.data().history : [];
        saveLocalHistory(mergeHistory(cloudHist, localHistory()));
        var merged = cloud.slice();
        localPlan().forEach(function (s) { if (merged.indexOf(s) === -1) merged.push(s); });
        saveLocalPlan(merged);
        var loc = approxCountry();
        var syncData={
          plan: merged,
          email: user.email || "",
          country: loc.country, timezone: loc.timezone, language: loc.language,
          history: localHistory(),
          updatedAt: m.fsMod.serverTimestamp()
        };
        if(user.displayName) syncData.name=user.displayName;
        return m.fsMod.setDoc(ref, syncData, { merge: true });
      });
    }).catch(function () { /* অফলাইন হলে লোকাল প্ল্যানই থাকবে */ });
  }

  // প্ল্যান বদলালে (পিন-ম্যাপ থেকে) ক্লাউডেও পাঠানো
  function pushPlan() {
    if (!configured || !user || !db) return;
    loadSdk().then(function (m) {
      return m.fsMod.setDoc(m.fsMod.doc(db, "users", user.uid),
        { plan: localPlan(), updatedAt: m.fsMod.serverTimestamp() }, { merge: true });
    }).catch(function () {});
  }
  window.addEventListener("vrg-plan-changed", pushPlan);

  window.VRGAuth = {
    configured: configured,
    ADMIN_EMAILS: ADMIN_EMAILS,
    isAdmin: isAdmin,
    approxCountry: approxCountry,
    // শুধু অ্যাডমিন: সব ইউজারের তালিকা (Firestore rules-এ অ্যাডমিন read অনুমতি লাগবে)
    loadAllUsers: function () {
      if (!configured || !user || !isAdmin(user)) return Promise.reject(new Error("not-admin"));
      return loadSdk().then(function (m) {
        return m.fsMod.getDocs(m.fsMod.collection(db, "users"));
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
          if (v.title) out.push({ id: "db-" + d.id, docId: d.id, title: String(v.title),
            body: String(v.body || ""), link: String(v.link || ""), time: t });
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
      return loadSdk().then(function (m) {
        return m.fsMod.addDoc(m.fsMod.collection(db, "notifications"), {
          title: title,
          body: String(data.body || "").trim().slice(0, 500),
          link: String(data.link || "").trim().slice(0, 500),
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
    user: function () { return user; },
    onUser: function (fn) { listeners.push(fn); fn(user); },
    signIn: function () {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadSdk().then(function (m) {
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
            var saveDoc = m.fsMod.setDoc(m.fsMod.doc(db, "users", u.uid), {
              displayName: name || "", name: name || "", email: em,
              updatedAt: m.fsMod.serverTimestamp()
            }, { merge: true }).catch(function () {});
            if (name && m.authMod.updateProfile) {
              return m.authMod.updateProfile(u, { displayName: name })
                .catch(function () {}).then(function () { return saveDoc; })
                .then(function () { return cred; });
            }
            return saveDoc.then(function () { return cred; });
          });
      });
    },
    // ইমেইল + পাসওয়ার্ডে লগইন
    signInEmail: function (email, password) {
      if (!configured) return Promise.reject(new Error("not-configured"));
      return loadSdk().then(function (m) {
        return m.authMod.signInWithEmailAndPassword(
          auth, String(email || "").trim().toLowerCase(), password);
      });
    },
    // পাসওয়ার্ড ভুললে: ইমেইলে রিসেট লিংক পাঠানো
    resetPassword: function (email) {
      if (!configured) return Promise.reject(new Error("not-configured"));
      var em = String(email || "").trim().toLowerCase();
      if (!em) return Promise.reject(new Error("bad-email"));
      return loadSdk().then(function (m) {
        return m.authMod.sendPasswordResetEmail(auth, em);
      });
    },
    signOut: function () {
      if (!configured) return Promise.resolve();
      return loadSdk().then(function (m) { return m.authMod.signOut(auth); });
    },
    syncPlan: syncPlan,
    history: localHistory,
    clearHistory: function () {
      saveLocalHistory([]);
      if (configured && user && db) pushHistory();
    },
    // প্রোফাইল তথ্য (নাম/জেলা/অবদান-পরিসংখ্যান) Firestore users/{uid} থেকে
    loadProfile: function () {
      if (!configured || !user) return Promise.resolve(null);
      return loadSdk().then(function (m) {
        return m.fsMod.getDoc(m.fsMod.doc(db, "users", user.uid));
      }).then(function (snap) {
        var d = snap.exists() ? snap.data() : {};
        var out = { _exists: snap.exists(), displayName: d.displayName || d.name || "", district: d.district || "",
                    history: Array.isArray(d.history) ? d.history : [],
                    visited: Array.isArray(d.visited) ? d.visited : [],
                    visitedCountries: Array.isArray(d.visitedCountries) ? d.visitedCountries : [],
                    visitedPhotos: (d.visitedPhotos && typeof d.visitedPhotos === "object") ? d.visitedPhotos : {},
                    stats: d.stats || null };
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
          .then(function () { return m.authMod.deleteUser(auth.currentUser); });
      });
    },
    saveProfile: function (data) {
      if (!configured || !user) return Promise.resolve(false);
      data = data || {};
      function strList(v) {
        return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string" && x; }) : [];
      }
      var photos = {};
      if (data.visitedPhotos && typeof data.visitedPhotos === "object") {
        Object.keys(data.visitedPhotos).forEach(function (k) {
          var v = data.visitedPhotos[k];
          if (typeof v === "string" && v.indexOf("data:image/") === 0) photos[k] = v;
        });
      }
      var payload = {
        email: user.email || "",
        visited: strList(data.visited),
        visitedCountries: strList(data.visitedCountries),
        visitedPhotos: photos
      };
      if(Object.prototype.hasOwnProperty.call(data,"displayName") && typeof data.displayName==="string"){
        payload.displayName=data.displayName; payload.name=data.displayName;
      }
      if(Object.prototype.hasOwnProperty.call(data,"district") && typeof data.district==="string"){
        payload.district=data.district;
      }
      return loadSdk().then(function (m) {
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
    loadSdk().catch(function () {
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
      work.then(function () {
        say(emailMode === "register" ? "অ্যাকাউন্ট খোলা হয়েছে — স্বাগতম!" : "লগইন হয়েছে — স্বাগতম!");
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
      window.VRGAuth.signOut().then(function(){say("সাইন আউট হয়েছে।");})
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
        if (u.photoURL) { img.src = u.photoURL; img.hidden = false; } else img.hidden = true; }
      var savedName=""; try{savedName=(JSON.parse(localStorage.getItem("vrg-profile")||"{}").displayName)||"";}catch(e){}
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

  // কনফিগ থাকলে আগের লগইন অবস্থা ফিরিয়ে আনা (সব পেজে সিঙ্কের জন্য)
  if (configured) loadSdk().catch(function () {});
})();
