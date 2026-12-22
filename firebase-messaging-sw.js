// ভ্রমণ আর গল্প — পুশ নোটিফিকেশন service worker (Firebase Cloud Messaging)
// এই ফাইল সাইটের রুটে থাকতে হয়। GitHub Pages-এ সাইট subpath-এ
// (vromonargolpo.com/) চললেও এই ফাইল সেই ফোল্ডারের
// রুটেই থাকে, তাই scope হয় .../vromon-ar-golpo/ — js/push.js সেভাবেই
// register করে। Firebase ফ্রি (Spark) প্ল্যানেই চলে, পেইড কিছু লাগে না।
/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

// js/auth.js-এর একই Firebase config (public config, গোপন কিছু নয়)
firebase.initializeApp({
    apiKey: "AIzaSyDX_UWS8aS9phkb_imMA9Je026JWcT98cM",            // ← এখানে বসান
    authDomain: "vromon-ar-golpo.firebaseapp.com",        // ← যেমন: your-project.firebaseapp.com
    projectId: "vromon-ar-golpo",         // ← যেমন: your-project
    storageBucket: "vromon-ar-golpo.firebasestorage.app",
    messagingSenderId: "16180777658",
    appId: "1:16180777658:web:4f2f8ae80a6de67bd5a883"              // ← এখানে বসান
  });

var messaging = firebase.messaging();

// সাইটের রুট (scope) থেকে ছবি/লিংক বানানো — subpath-এও ঠিক থাকে
function siteUrl(path) {
  return new URL(path, self.registration.scope).href;
}
// নোটিফিকেশনের লিংক শুধু এই সাইটের ভেতরের পথ হতে পারবে;
// বাইরের/সন্দেহজনক লিংক হলে হোমপেজে যাবে।
function safeLink(raw) {
  var home = self.registration.scope;
  if (!raw || typeof raw !== "string") return home;
  try {
    var u = new URL(raw, home);
    if (u.origin !== new URL(home).origin) return home;
    if (u.href.indexOf(home) !== 0) return home;
    return u.href;
  } catch (e) {
    return home;
  }
}

// ট্যাব বন্ধ/ব্যাকগ্রাউন্ডে থাকলে নোটিফিকেশন দেখানো
messaging.onBackgroundMessage(function (payload) {
  var n = (payload && payload.notification) || {};
  var d = (payload && payload.data) || {};
  var title = n.title || d.title || "ভ্রমণ আর গল্প";
  var body = n.body || d.body || "নতুন ভ্রমণ গাইড এসেছে — দেখে নিন।";
  var link = safeLink(d.link || d.url || (payload.fcmOptions && payload.fcmOptions.link));
  self.registration.showNotification(title, {
    body: body,
    icon: siteUrl("images/avatar.png"),
    badge: siteUrl("images/avatar.png"),
    lang: "bn",
    dir: "auto",
    data: { link: link }
  });
});

// নোটিফিকেশনে ক্লিক: খোলা ট্যাব থাকলে সেটাতেই যাওয়া, না থাকলে নতুন ট্যাব
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var link = safeLink(event.notification.data && event.notification.data.link);
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(self.registration.scope) === 0 && "focus" in list[i]) {
          if ("navigate" in list[i]) list[i].navigate(link);
          return list[i].focus();
        }
      }
      return clients.openWindow(link);
    })
  );
});

// অফলাইন প্যাক: স্মার্ট টুলস থেকে সেভ করা পেজ ইন্টারনেট ছাড়া খুলবে।
// শুধু নিজের সাইটের GET অনুরোধ; admin/বাইরের লিংক ক্যাশ হয় না।
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/admin") >= 0) return;
  event.respondWith(
    caches.open("vrg-offline-v1").then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        var network = fetch(req).then(function (res) {
          if (res && res.ok && (req.mode === "navigate" ||
              /\.(?:css|js|png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname))) {
            cache.put(req, res.clone());
          }
          return res;
        }).catch(function () { return cached; });
        // সেভ করা পেজ থাকলে আগে সেটাই (অফলাইনে চলবে), পেছনে হালনাগাদ
        return cached || network;
      });
    })
  );
});
