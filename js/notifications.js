// ভ্রমণ আর গল্প — নোটিফিকেশন বেল (প্রোফাইলের পাশে)
// উৎস: Firestore "notifications" কালেকশন (অ্যাডমিন প্যানেল থেকে পাঠানো)।
// সেটা না পেলে/খালি থাকলে সর্বশেষ পোস্টগুলোই আপডেট হিসেবে দেখায়।
// লোড হয় শুধু বেলে ক্লিক/ফোকাস করলে (lazy) — প্রতি পেজে Firestore
// SDK বা query চলে না। তাই নতুনের ব্যাজও প্রথমবার বেল খোলার পর আসে।
// সৎ নোট: এটা সাইট খোলা থাকলে দেখা নোটিফিকেশন। সাইট বন্ধ থাকলেও
// ফোনে পুশ পাঠাতে Firebase Cloud Messaging (FCM) + VAPID key +
// service worker সেটআপ আলাদা করে লাগবে — পরে করা যাবে।
(function () {
  "use strict";
  var wraps = Array.prototype.slice.call(document.querySelectorAll("[data-bell-wrap]"));
  if (!wraps.length) return;
  var script = document.currentScript;
  var base = "";
  if (script && script.src) base = script.src.replace(/js\/notifications(\.min)?\.js.*$/, "");
  // নিজের script URL-এর ?v= — HTML-এ ক্যাশ-বাস্ট বদলালেই lazy স্ক্রিপ্টও মিলবে
  var VERSION = (script && /[?&]v=([^&]+)/.exec(script.src || "")) ? decodeURIComponent(/[?&]v=([^&]+)/.exec(script.src)[1]) : "20261218audit";
  var READ_KEY = "vrg-notif-read";
  var SHOWN_KEY = "vrg-notif-shown";
  var BN = "০১২৩৪৫৬৭৮৯";
  var IS_EN = document.documentElement.lang === "en" || /(^|\/)en(\/|$)/.test(location.pathname);
  function bn(n) { return IS_EN ? String(n) : String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function loadList(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "null");
      return Array.isArray(v) ? v : null;
    } catch (e) { return null; }
  }
  function saveList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list.slice(-200))); } catch (e) {}
  }
  var readIds = loadList(READ_KEY);
  var firstVisit = readIds === null;
  if (firstVisit) readIds = [];
  var items = [];
  var loaded = false;

  function isRead(id) { return readIds.indexOf(id) !== -1; }
  function unreadCount() {
    return items.filter(function (x) { return !isRead(x.id); }).length;
  }
  function whenText(time) {
    if (!time) return "";
    var d = new Date(time), now = new Date();
    var days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) -
      new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (days <= 0) return IS_EN ? "Today" : "আজ";
    if (days === 1) return IS_EN ? "Yesterday" : "গতকাল";
    if (days < 30) return IS_EN ? days + (days === 1 ? " day ago" : " days ago") : bn(days) + " দিন আগে";
    try { return d.toLocaleDateString(IS_EN ? "en-GB" : "bn-BD", { day: "numeric", month: "long", year: "numeric" }); }
    catch (e) { return ""; }
  }
  // লিংক শুধু এই সাইটের: আপেক্ষিক পথ, #অ্যাংকর, বা এই সাইটের https ঠিকানা।
  // javascript:/data:/অন্য সাইটের লিংক বাদ (আইটেম তখন বাটন হিসেবে থাকে)।
  function itemHref(x) {
    var link = String(x.link || "").trim();
    if (!link || link.length > 500 || /[\s<>"']/.test(link) || /^\/\//.test(link)) return "";
    if (/^#[^\s]*$/.test(link)) return link;
    if (/^https:\/\/habib2k30\.github\.io\/vromon-ar-golpo(\/[^\s]*)?$/.test(link)) return link;
    if (/^\//.test(link)) {
      // রুট-আপেক্ষিক: সাইটের বেস পথের ভেতরে রাখা হয়
      return base + link.replace(/^\/+/, "").replace(/^vromon-ar-golpo\//, "");
    }
    if (/^[A-Za-z0-9._~-]+(\/[A-Za-z0-9._~%/-]*)?([?#][^\s]*)?$/.test(link)) {
      return base + link;
    }
    return "";
  }
  function panelHtml() {
    var list;
    if (!loaded) {
      list = '<p class="nav-bell-empty">' + (IS_EN ? "Loading…" : "লোড হচ্ছে…") + '</p>';
    } else if (!items.length) {
      list = '<p class="nav-bell-empty">' + (IS_EN ? "No notifications yet. New posts and updates will appear here." : "এখনো কোনো নোটিফিকেশন নেই। নতুন পোস্ট বা আপডেট এলে এখানে দেখা যাবে।") + '</p>';
    } else {
      list = '<div class="nav-bell-list">' + items.map(function (x) {
        var href = itemHref(x);
        var inner = '<span class="nav-bell-dot' + (isRead(x.id) ? " is-read" : "") + '" aria-hidden="true"></span>' +
          '<span class="nav-bell-txt"><strong>' + esc(x.title) + "</strong>" +
          (x.body ? "<small>" + esc(x.body) + "</small>" : "") +
          (x.time ? '<small class="nav-bell-when">' + esc(whenText(x.time)) + "</small>" : "") +
          "</span>";
        var cls = "nav-bell-item" + (isRead(x.id) ? " is-read" : "");
        return href
          ? '<a class="' + cls + '" href="' + esc(href) + '" data-notif-id="' + esc(x.id) + '">' + inner + "</a>"
          : '<button type="button" class="' + cls + '" data-notif-id="' + esc(x.id) + '">' + inner + "</button>";
      }).join("") + "</div>";
    }
    var permBtn = "";
    if ("Notification" in window && Notification.permission === "default") {
      permBtn = '<button type="button" class="nav-bell-perm" data-bell-perm>🔔 ' + (IS_EN ? "Turn on browser notifications" : "ব্রাউজারে নোটিফিকেশন চালু করুন") + '</button>';
    }
    return '<div class="nav-bell-head"><strong>🔔 ' + (IS_EN ? "Notifications" : "নোটিফিকেশন") + '</strong>' +
      (unreadCount() ? '<button type="button" class="nav-bell-allread" data-bell-allread>' + (IS_EN ? "Mark all as read" : "সব পড়া হয়েছে") + '</button>' : "") +
      "</div>" + list + permBtn +
      '<p class="nav-bell-note">' + (IS_EN ? "New updates will appear here when you open the bell." : "নতুন আপডেট বেল খুললেই এখানে দেখা যাবে। সাইট বন্ধ থাকলেও ফোনে পুশ পাঠাতে পরে আলাদা সেটআপ (FCM) লাগবে।") + '</p>';
  }
  function render() {
    var n = unreadCount();
    wraps.forEach(function (w) {
      var badge = w.querySelector(".nav-bell-badge");
      if (badge) {
        badge.hidden = !n;
        badge.textContent = n > 9 ? bn(9) + "+" : bn(n);
      }
      var btn = w.querySelector(".nav-bell");
      if (btn) btn.setAttribute("aria-label", IS_EN ? (n ? "Notifications — " + n + " new" : "Notifications") : (n ? "নোটিফিকেশন — " + bn(n) + "টি নতুন" : "নোটিফিকেশন"));
      var panel = w.querySelector(".nav-bell-panel");
      if (panel) panel.innerHTML = panelHtml();
    });
  }
  function markRead(id) {
    if (!isRead(id)) { readIds.push(id); saveList(READ_KEY, readIds); }
    render();
  }
  function markAllRead() {
    items.forEach(function (x) { if (!isRead(x.id)) readIds.push(x.id); });
    saveList(READ_KEY, readIds);
    render();
  }
  function closeAll(except) {
    wraps.forEach(function (w) {
      if (w === except) return;
      w.classList.remove("open");
      var b = w.querySelector(".nav-bell");
      if (b) b.setAttribute("aria-expanded", "false");
      var p = w.querySelector(".nav-bell-panel");
      if (p) p.hidden = true;
    });
  }
  wraps.forEach(function (w) {
    var btn = w.querySelector(".nav-bell");
    var panel = w.querySelector(".nav-bell-panel");
    if (!btn || !panel) return;
    // বেলে ফোকাস/মাউস এলেই লোড শুরু (ক্লিকের আগেই তৈরি থাকে)
    btn.addEventListener("focus", ensureLoad);
    btn.addEventListener("mouseenter", ensureLoad);
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      ensureLoad();
      var opening = !w.classList.contains("open");
      closeAll(w);
      w.classList.toggle("open", opening);
      btn.setAttribute("aria-expanded", opening ? "true" : "false");
      panel.hidden = !opening;
      if (opening) render();
    });
    panel.addEventListener("click", function (ev) {
      var all = ev.target.closest("[data-bell-allread]");
      if (all) { markAllRead(); return; }
      var perm = ev.target.closest("[data-bell-perm]");
      if (perm) {
        if ("Notification" in window) {
          Notification.requestPermission().then(function () { render(); maybeShowBrowser(); });
        }
        return;
      }
      var item = ev.target.closest("[data-notif-id]");
      if (item) markRead(item.getAttribute("data-notif-id"));
    });
  });
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest("[data-bell-wrap]")) closeAll(null);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeAll(null);
  });

  function maybeShowBrowser() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    var shown = loadList(SHOWN_KEY) || [];
    var fresh = items.filter(function (x) {
      return !isRead(x.id) && shown.indexOf(x.id) === -1;
    }).slice(0, 3);
    fresh.forEach(function (x) {
      try {
        var n = new Notification(x.title, {
          body: x.body || (IS_EN ? "A new update on Vromon Ar Golpo" : "ভ্রমণ আর গল্পে নতুন আপডেট"),
          icon: base + "images/logo.png"
        });
        var href = itemHref(x);
        if (href) n.onclick = function () { window.focus(); location.href = href; };
      } catch (e) {}
      shown.push(x.id);
    });
    if (fresh.length) saveList(SHOWN_KEY, shown);
  }
  function finish(list) {
    items = list.slice(0, 15);
    loaded = true;
    if (firstVisit) {
      // প্রথমবার: শুধু সবশেষ ৩টি নতুন দেখাক, বাকিগুলো পড়া ধরা হোক
      items.slice(3).forEach(function (x) { if (!isRead(x.id)) readIds.push(x.id); });
      saveList(READ_KEY, readIds);
      firstVisit = false;
    }
    render();
    maybeShowBrowser();
  }
  function loadLatestPosts() {
    return new Promise(function (resolve) {
      if (window.LATEST_UPDATES) { resolve(window.LATEST_UPDATES); return; }
      var el = document.createElement("script");
      el.src = base + "js/latest-updates.js?v=" + VERSION;
      el.onload = function () { resolve(window.LATEST_UPDATES || []); };
      el.onerror = function () { resolve([]); };
      document.body.appendChild(el);
    }).then(function (posts) {
      return (posts || []).filter(function (p) {
        // scheduled পোস্ট সময়ের আগে বেলে নয় (audit 2026-12-26)
        if (String(p.draft) === "true") return false;
        var when = p.published ? new Date(p.published + ":00+06:00").getTime()
                 : (p.date ? new Date(p.date + "T23:59:59+06:00").getTime() : 0);
        return !when || when <= Date.now();
      }).map(function (p) {
        return {
          id: "post-" + p.slug,
          title: ((IS_EN ? "New post: " : "নতুন পোস্ট: ") + String((IS_EN && p.title_en) || p.title || "")).slice(0, 200),
          body: (IS_EN ? [p.category_en || p.category, p.district_en || p.district] : [p.category, p.district]).filter(Boolean).join(" · ").slice(0, 500),
          link: (IS_EN ? "en/posts/" : "posts/") + p.slug,
          time: p.date ? new Date(p.date + "T12:00:00").getTime() : 0
        };
      });
    });
  }
  var loadStarted = false;
  function ensureLoad() {
    if (loadStarted) return;
    loadStarted = true;
    load();
  }
  function load() {
    var fromDb = (window.VRGAuth && window.VRGAuth.loadNotifications)
      ? window.VRGAuth.loadNotifications().catch(function () { return []; })
      : Promise.resolve([]);
    fromDb.then(function (dbItems) {
      dbItems = Array.isArray(dbItems) ? dbItems : [];
      if (dbItems.length >= 5) { finish(dbItems); return null; }
      return loadLatestPosts().then(function (posts) {
        var seen = {};
        var merged = dbItems.concat(posts).filter(function (x) {
          if (seen[x.id]) return false;
          seen[x.id] = true;
          return true;
        }).sort(function (a, b) { return (b.time || 0) - (a.time || 0); });
        finish(merged);
      });
    }).catch(function () {
      loadLatestPosts().then(finish).catch(function () { finish([]); });
    });
  }
  render();
  // আগে প্রতি পেজেই load() চলত (Firestore SDK + query)। এখন শুধু
  // বেল খুললে/ফোকাস করলে লোড হয় — পেজ হালকা থাকে।
})();
