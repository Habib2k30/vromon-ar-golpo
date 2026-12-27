// ভ্রমণ আর গল্প — পুশ নোটিফিকেশন সাবস্ক্রাইব (Firebase Cloud Messaging)
// =====================================================================
// চালু করতে একটাই কাজ বাকি: নিচের VAPID_PUBLIC_KEY-তে Firebase Console
// থেকে পাওয়া Web Push certificate-এর public key বসানো।
//   Firebase Console → ⚙️ Project settings → Cloud Messaging ট্যাব →
//   Web configuration → Web Push certificates → "Generate key pair" →
//   Key pair কলামের লম্বা লেখাটা (B দিয়ে শুরু) কপি করে নিচে বসান।
// key বসালেই বাটন নিজে থেকে চালু হয়ে যাবে — আর কিছু বদলাতে হবে না।
// key না থাকলে বাটনে "শীঘ্রই আসছে" দেখাবে, কোনো error হবে না।
// সবই Firebase ফ্রি (Spark) প্ল্যানে চলে; পেইড কিছু লাগে না।
// টোকেন Firestore-এর pushTokens কালেকশনে জমা হয় (firestore.rules-এ
// নিয়ম দেওয়া আছে — Console-এ Publish করা থাকতে হবে)।
(function () {
  "use strict";
  if (window.__vrgPushInit) return;
  window.__vrgPushInit = true;

  // ⬇⬇⬇ এখানে VAPID public key বসান (উপরের নির্দেশনা দেখুন) ⬇⬇⬇
  var VAPID_PUBLIC_KEY = "BHhE0i0nYDVKyEODGS1SPJWgXua2HF7vzAaYXhbxKXp_VkTQgmigOdl-WhyCfTVOBR48N6RRmwQ41sUU2LsVFy8";
  // ⬆⬆⬆ শুধু এই এক লাইন বদলালেই পুশ নোটিফিকেশন চালু ⬆⬆⬆

  // js/auth.js-এর একই Firebase config (public config, গোপন কিছু নয়)
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyDX_UWS8aS9phkb_imMA9Je026JWcT98cM",            // ← এখানে বসান
    authDomain: "vromon-ar-golpo.firebaseapp.com",        // ← যেমন: your-project.firebaseapp.com
    projectId: "vromon-ar-golpo",         // ← যেমন: your-project
    storageBucket: "vromon-ar-golpo.firebasestorage.app",
    messagingSenderId: "16180777658",
    appId: "1:16180777658:web:4f2f8ae80a6de67bd5a883"              // ← এখানে বসান
  };
  var SDK = "https://www.gstatic.com/firebasejs/10.14.1/";
  var TOKEN_KEY = "vrg-push-token";

  var IS_EN = document.documentElement.lang === "en" || /(^|\/)en(\/|$)/.test(location.pathname);
  var vapidReady = /^[A-Za-z0-9_-]{80,}$/.test(VAPID_PUBLIC_KEY);

  // সাইটের রুট URL এই স্ক্রিপ্টের ঠিকানা থেকে — GitHub Pages subpath
  // (/vromon-ar-golpo/) হলেও service worker-এর scope ঠিক থাকে।
  var scriptEl = document.currentScript;
  var siteRoot = "";
  if (scriptEl && scriptEl.src) {
    siteRoot = scriptEl.src.replace(/js\/push(\.min)?\.js(\?.*)?$/, "");
  } else {
    siteRoot = new URL(".", window.location.href).href;
  }

  function loadCss() {
    if (document.querySelector('link[data-vrg-push-css]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = siteRoot + "css/push.min.css?v=20261226speed1";
    l.setAttribute("data-vrg-push-css", "1");
    document.head.appendChild(l);
  }

  // ---------- বাটনের বাক্স (পোস্টের পাশে বসে, সাইটের নিচে/ফুটারে নয়) ----------
  // ডেস্কটপে পোস্টের সাইডবারের (সূচিপত্রের) ঠিক নিচে, মোবাইলে পোস্টের
  // শেষে সম্পর্কিত পোস্টের আগে। পোস্ট পেজ না হলে বাক্স দেখায় না।
  var box, btn, offBtn, statusEl;
  function placeBox() {
    var article = document.querySelector(".guide-article");
    if (!article) return false;
    var toc = document.querySelector(".guide-layout > aside.toc") ||
              document.querySelector("aside.toc");
    var desktop = window.matchMedia("(min-width: 901px)").matches;
    if (desktop && toc) {
      var side = toc.parentElement;
      if (!side || !side.classList.contains("vrg-post-side")) {
        side = document.createElement("div");
        side.className = "vrg-post-side";
        toc.parentNode.insertBefore(side, toc);
        side.appendChild(toc);
      }
      if (box.parentNode !== side) side.appendChild(box);
    } else {
      var related = article.querySelector(".related-posts");
      if (related) {
        if (box.nextSibling !== related) article.insertBefore(box, related);
      } else if (box.parentNode !== article) {
        article.appendChild(box);
      }
    }
    return true;
  }
  function buildBox() {
    loadCss();
    box = document.createElement("div");
    box.className = "vrg-push-box";
    box.innerHTML =
      "<h3>🔔 " + (IS_EN ? "Get new guide updates" : "নতুন গাইডের খবর পান") + "</h3>" +
      (IS_EN ? "<p>Get a short browser notification whenever a new district guide or travel post is published. No spam — only new posts, and you can turn it off any time.</p>"
        : "<p>নতুন জেলা গাইড বা ভ্রমণ পোস্ট এলেই ব্রাউজারে ছোট্ট নোটিফিকেশন পাবেন। স্প্যাম নয় — শুধু নতুন পোস্টের খবর, যেকোনো সময় বন্ধ করা যাবে।</p>") +
      '<div class="vrg-push-row">' +
      '<button type="button" class="vrg-push-btn"></button>' +
      '<button type="button" class="vrg-push-btn vrg-push-off" hidden>' + (IS_EN ? "Turn off" : "বন্ধ করুন") + '</button>' +
      '<span class="vrg-push-status" role="status" aria-live="polite"></span>' +
      "</div>";
    btn = box.querySelector(".vrg-push-btn:not(.vrg-push-off)");
    offBtn = box.querySelector(".vrg-push-off");
    statusEl = box.querySelector(".vrg-push-status");
    btn.addEventListener("click", onSubscribeClick);
    offBtn.addEventListener("click", onUnsubscribeClick);

    if (!placeBox()) return false;
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(placeBox, 150);
    });
    render();
    return true;
  }

  function savedToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }
  function supported() {
    return "serviceWorker" in navigator && "Notification" in window &&
           "PushManager" in window;
  }

  function render(msg) {
    if (!btn) return;
    offBtn.hidden = true;
    btn.disabled = false;
    if (!vapidReady) {
      btn.textContent = IS_EN ? "🔔 Notifications coming soon" : "🔔 নোটিফিকেশন শীঘ্রই আসছে";
      btn.disabled = true;
      statusEl.textContent = msg || "";
      return;
    }
    if (!supported()) {
      btn.textContent = IS_EN ? "🔔 Notifications are not supported in this browser" : "🔔 এই ব্রাউজারে নোটিফিকেশন চলবে না";
      btn.disabled = true;
      statusEl.textContent = msg ||
        IS_EN ? "Open the site in Chrome, Edge or Firefox to turn this on. On iPhone, add the site to your Home Screen and open it from there." : "Chrome/Edge/Firefox-এ খুললে চালু করা যাবে। iPhone-এ সাইটটি হোম স্ক্রিনে যোগ করে সেখান থেকে খুলতে হয়।";
      return;
    }
    if (Notification.permission === "denied") {
      btn.textContent = IS_EN ? "🔕 Notifications are turned off" : "🔕 নোটিফিকেশন বন্ধ করা আছে";
      btn.disabled = true;
      statusEl.textContent = msg ||
        IS_EN ? "Allow notifications for this site in your browser settings to turn them on again." : "ব্রাউজারের সেটিংসে এই সাইটের নোটিফিকেশন Allow করলে আবার চালু করা যাবে।";
      return;
    }
    if (savedToken() && Notification.permission === "granted") {
      btn.textContent = IS_EN ? "✅ Notifications are on" : "✅ নোটিফিকেশন চালু আছে";
      btn.disabled = true;
      offBtn.hidden = false;
      statusEl.textContent = msg || "";
      return;
    }
    btn.textContent = IS_EN ? "🔔 Turn on notifications" : "🔔 নোটিফিকেশন চালু করুন";
    statusEl.textContent = msg || "";
  }

  // ---------- Firebase (শুধু দরকার হলেই লোড হয়) ----------
  var fbPromise = null;
  function loadFirebase() {
    if (fbPromise) return fbPromise;
    fbPromise = Promise.all([
      import(SDK + "firebase-app.js"),
      import(SDK + "firebase-messaging.js"),
      import(SDK + "firebase-firestore.js")
    ]).then(function (mods) {
      var appMod = mods[0], msgMod = mods[1], fsMod = mods[2];
      return msgMod.isSupported().then(function (ok) {
        if (!ok) throw new Error("unsupported");
        // auth.js আগে থেকে app বানিয়ে থাকলে সেটাই ব্যবহার — দ্বিতীয়বার নয়
        var app = appMod.getApps().length ? appMod.getApp()
                                          : appMod.initializeApp(FIREBASE_CONFIG);
        return {
          app: app,
          messaging: msgMod.getMessaging(app),
          msgMod: msgMod,
          db: fsMod.getFirestore(app),
          fsMod: fsMod
        };
      });
    }).catch(function (e) { fbPromise = null; throw e; });
    return fbPromise;
  }

  function registerSw() {
    return navigator.serviceWorker.register(siteRoot + "firebase-messaging-sw.js", {
      scope: siteRoot
    });
  }

  // টোকেনের SHA-256 হ্যাশ = ডকুমেন্ট আইডি (টোকেনে / থাকলেও সমস্যা নেই,
  // একই ব্রাউজার আবার এলে একই ডকুমেন্ট আপডেট হয়, ডুপ্লিকেট জমে না)
  function tokenDocId(token) {
    var data = new TextEncoder().encode(token);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }

  function saveToken(fb, token) {
    return tokenDocId(token).then(function (id) {
      return fb.fsMod.setDoc(fb.fsMod.doc(fb.db, "pushTokens", id), {
        token: token,
        lang: (document.documentElement.lang || "bn").slice(0, 10),
        userAgent: String(navigator.userAgent || "").slice(0, 300),
        updatedAt: fb.fsMod.serverTimestamp()
      }, { merge: true });
    });
  }

  function subscribe() {
    return Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") { render(); return null; }
      return Promise.all([loadFirebase(), registerSw()]).then(function (r) {
        var fb = r[0], reg = r[1];
        return fb.msgMod.getToken(fb.messaging, {
          vapidKey: VAPID_PUBLIC_KEY,
          serviceWorkerRegistration: reg
        }).then(function (token) {
          if (!token) throw new Error("no-token");
          try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
          // Firestore-এ সেভ ব্যর্থ হলেও (যেমন rules Publish হয়নি)
          // সাবস্ক্রিপশন নিজে কাজ করে — তাই error চাপা দেওয়া হয়।
          return saveToken(fb, token).catch(function () {}).then(function () {
            listenForeground(fb);
            render(IS_EN ? "Thank you! We will let you know when a new post arrives." : "ধন্যবাদ! নতুন পোস্ট এলেই খবর পাবেন।");
            return token;
          });
        });
      });
    });
  }

  var foregroundListening = false;
  function listenForeground(fb) {
    if (foregroundListening) return;
    foregroundListening = true;
    fb.msgMod.onMessage(fb.messaging, function (payload) {
      var n = (payload && payload.notification) || {};
      var title = n.title || (IS_EN ? "Vromon Ar Golpo" : "ভ্রমণ আর গল্প");
      if (statusEl) statusEl.textContent = "🔔 " + title + (n.body ? " — " + n.body : "");
    });
  }

  function onSubscribeClick() {
    if (!vapidReady || !supported()) { render(); return; }
    btn.disabled = true;
    btn.textContent = IS_EN ? "Please wait…" : "একটু অপেক্ষা করুন…";
    subscribe().catch(function () {
      render(IS_EN ? "Sorry, it could not be turned on. Check your internet connection and try again." : "দুঃখিত, এখন চালু করা গেল না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
    });
  }

  function onUnsubscribeClick() {
    offBtn.disabled = true;
    var token = savedToken();
    loadFirebase().then(function (fb) {
      var delDoc = token
        ? tokenDocId(token).then(function (id) {
            return fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, "pushTokens", id));
          }).catch(function () {})
        : Promise.resolve();
      return delDoc.then(function () {
        return fb.msgMod.deleteToken(fb.messaging).catch(function () {});
      });
    }).catch(function () {}).then(function () {
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      offBtn.disabled = false;
      render(IS_EN ? "Notifications have been turned off." : "নোটিফিকেশন বন্ধ করা হয়েছে।");
    });
  }

  function init() {
    if (!buildBox()) return;
    // আগে থেকে চালু থাকলে টোকেন চুপচাপ রিফ্রেশ (টোকেন বদলে গেলে নতুনটা জমা হয়)
    if (vapidReady && supported() && savedToken() &&
        Notification.permission === "granted") {
      subscribe().catch(function () {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
