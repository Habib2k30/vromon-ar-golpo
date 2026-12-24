/* ভ্রমণ আর গল্প — গ্রুপ চ্যাট + ভ্রমণ পয়েন্ট রিওয়ার্ড (/smart-tools)
   গ্রুপ চ্যাট: লগইন লাগবে, আমন্ত্রণ লিংকের রুম কোড জানলেই বন্ধুরা ঢুকতে পারবে।
   মেসেজ Firestore groupRooms-এর রুমে থাকে (firestore.rules Publish লাগবে)।
   রিওয়ার্ড: পয়েন্ট ব্রাউজারে + লগইন থাকলে অ্যাকাউন্টে (travelGrade.rewardJson)।
   পয়েন্ট শুধু মজা/ব্যাজের জন্য — টাকা বা ছাড়ের প্রতিশ্রুতি নয়। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function todayKey() {
    var d = new Date(Date.now() + 6 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function shareOrCopy(text, url, statusEl, okMsg) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url }).catch(function () {});
      if (statusEl) statusEl.textContent = okMsg;
      return;
    }
    var full = text + "\n" + url;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(full).then(function () {
        if (statusEl) statusEl.textContent = "📋 লিংক কপি হয়েছে — বন্ধুদের পাঠান।";
      }).catch(function () { if (statusEl) statusEl.textContent = full; });
    } else if (statusEl) statusEl.textContent = full;
  }

  /* ---------------- গ্রুপ চ্যাট ---------------- */
  var room = "", pollTimer = null, lastIds = "";
  function roomFromUrl() {
    try {
      var m = /[?&]room=([A-Za-z0-9-]{4,24})/.exec(location.search);
      return m ? m[1].toUpperCase() : "";
    } catch (e) { return ""; }
  }
  function setRoom(code, announce) {
    room = String(code || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
    try { if (room) localStorage.setItem("vrg-group-room", room); } catch (e) {}
    var codeEl = $("f8RoomCode"); if (codeEl) codeEl.value = room;
    var head = $("f8ChatHead");
    if (head) head.innerHTML = room
      ? "💬 রুম কোড: <b>" + esc(room) + "</b> — আমন্ত্রণ লিংক পাঠালে বন্ধুরা এই রুমেই ঢুকবে।"
      : "নতুন রুম বানান অথবা বন্ধুর দেওয়া রুম কোড বসিয়ে যোগ দিন।";
    lastIds = "";
    loadMessages(announce);
    if (pollTimer) clearInterval(pollTimer);
    if (room) pollTimer = setInterval(function () { loadMessages(false); }, 8000);
  }
  function chatStatus(msg) { var el = $("f8ChatStatus"); if (el) el.textContent = msg; }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function renderMessages(list) {
    var box = $("f8ChatBox"); if (!box) return;
    var me = currentUser();
    if (!list.length) {
      box.innerHTML = '<p class="f8-empty">এখনো কোনো মেসেজ নেই — প্রথম মেসেজটা আপনিই পাঠান! 👋</p>';
      return;
    }
    box.innerHTML = list.map(function (m) {
      var own = me && m.uid === me.uid;
      var when = m.createdAtMs ? new Date(m.createdAtMs).toLocaleString("bn-BD",
        { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
      var pic = m.photo
        ? '<img class="f8-avatar" src="' + esc(m.photo) + '" alt="" loading="lazy">'
        : '<span class="f8-avatar f8-avatar-letter">' + esc((m.name || "ভ").slice(0, 1)) + "</span>";
      return '<div class="f8-msg' + (own ? " f8-msg-own" : "") + '">' + pic +
        '<div class="f8-bubble"><b>' + esc(m.name || "ভ্রমণপ্রেমী") + "</b>" +
        "<p>" + esc(m.text) + "</p><small>" + esc(when) +
        (own ? ' · <button type="button" class="f8-del" data-f8-del="' + esc(m.id) + '">মুছুন</button>' : "") +
        "</small></div></div>";
    }).join("");
    box.scrollTop = box.scrollHeight;
    Array.prototype.forEach.call(box.querySelectorAll("[data-f8-del]"), function (b) {
      b.addEventListener("click", function () {
        if (!window.VRGAuth || !window.VRGAuth.deleteGroupMessage) return;
        window.VRGAuth.deleteGroupMessage(room, b.getAttribute("data-f8-del")).then(function (ok) {
          chatStatus(ok ? "মেসেজ মুছে গেছে।" : "মুছতে পারলাম না — আবার চেষ্টা করুন।");
          lastIds = ""; loadMessages(false);
        });
      });
    });
  }
  function loadMessages(announce) {
    var box = $("f8ChatBox"); if (!box) return;
    if (!room) { box.innerHTML = '<p class="f8-empty">রুমে ঢুকলেই এখানে সবার মেসেজ দেখা যাবে।</p>'; return; }
    if (!currentUser()) {
      box.innerHTML = '<p class="f8-empty">চ্যাট করতে আগে লগইন করুন — <a href="' + root() + 'profile">প্রোফাইল পেজে লগইন করুন →</a></p>';
      return;
    }
    if (!window.VRGAuth || !window.VRGAuth.loadGroupMessages) return;
    window.VRGAuth.loadGroupMessages(room).then(function (list) {
      if (list === null) {
        if (announce) chatStatus("⚠️ চ্যাট এখন চালু হয়নি — Firebase-এ নতুন নিয়ম Publish হলে কাজ করবে।");
        return;
      }
      var ids = list.map(function (m) { return m.id; }).join(",");
      if (ids === lastIds) return;
      lastIds = ids;
      renderMessages(list);
      if (announce) chatStatus("✅ রুমে ঢুকেছেন — বন্ধুদের আমন্ত্রণ লিংক পাঠান।");
    });
  }
  function initChat() {
    if (!$("group-chat")) return;
    var saved = "";
    try { saved = localStorage.getItem("vrg-group-room") || ""; } catch (e) {}
    setRoom(roomFromUrl() || saved, false);
    $("f8NewRoom").addEventListener("click", function () {
      var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", code = "VRG-";
      var rnd = new Uint32Array(10);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(rnd)
        : rnd.forEach(function (_, i) { rnd[i] = Math.floor(Math.random() * 4294967296); });
      for (var i = 0; i < 10; i++) code += chars[rnd[i] % chars.length];
      setRoom(code, true);
    });
    $("f8JoinRoom").addEventListener("click", function () {
      var code = $("f8RoomCode").value.trim().toUpperCase();
      if (code.length < 4) { chatStatus("সঠিক রুম কোড বসান (কমপক্ষে ৪ অক্ষর)।"); return; }
      setRoom(code, true);
    });
    $("f8Invite").addEventListener("click", function () {
      if (!room) { chatStatus("আগে রুম বানান বা রুমে ঢুকুন।"); return; }
      var url = location.origin + location.pathname + "?room=" + encodeURIComponent(room) + "#group-chat";
      shareOrCopy("আমাদের ভ্রমণ গ্রুপ চ্যাটে যোগ দাও! রুম কোড: " + room, url,
        $("f8ChatStatus"), "📤 আমন্ত্রণ পাঠানো হচ্ছে…");
      claimReward("invite", 10, "বন্ধুকে আমন্ত্রণ");
    });
    function send() {
      var input = $("f8ChatInput"), text = input.value.trim();
      if (!room) { chatStatus("আগে রুম বানান বা রুমে ঢুকুন।"); return; }
      if (!text) return;
      if (!currentUser()) { chatStatus("মেসেজ পাঠাতে আগে লগইন করুন।"); return; }
      input.value = "";
      window.VRGAuth.sendGroupMessage(room, text).then(function (ok) {
        if (ok) { lastIds = ""; loadMessages(false); }
        else chatStatus("⚠️ মেসেজ যায়নি — Firebase-এ নতুন নিয়ম Publish হলে চ্যাট চালু হবে।");
      });
    }
    $("f8Send").addEventListener("click", send);
    $("f8ChatInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); send(); }
    });
    window.addEventListener("vrg-profile-data", function () { lastIds = ""; loadMessages(false); });
  }

  /* ---------------- ভ্রমণ পয়েন্ট রিওয়ার্ড ---------------- */
  var reward = { points: 0, claimed: {}, history: [] };
  var rewardLoaded = false;
  function loadRewardLocal() {
    if (rewardLoaded) return;
    rewardLoaded = true;
    try {
      var raw = JSON.parse(localStorage.getItem("vrg-reward") || "null");
      if (raw && typeof raw === "object") {
        reward.points = Math.max(0, Math.min(100000, Number(raw.points) || 0));
        reward.claimed = (raw.claimed && typeof raw.claimed === "object") ? raw.claimed : {};
        reward.history = Array.isArray(raw.history) ? raw.history.slice(0, 30) : [];
      }
    } catch (e) {}
  }
  function saveReward() {
    try { localStorage.setItem("vrg-reward", JSON.stringify(reward)); } catch (e) {}
    renderReward();
    // লগইন থাকলে অ্যাকাউন্টেও সেভ (travelGrade-এর বাকি তথ্য অক্ষত রেখে)
    if (window.VRGAuth && window.VRGAuth.loadTravelGrade && currentUser()) {
      window.VRGAuth.loadTravelGrade().then(function (g) {
        g = g || { visited: [] };
        var slim = { points: reward.points, claimed: reward.claimed,
                     history: reward.history.slice() };
        while (JSON.stringify(slim).length > 2000 && slim.history.length)
          slim.history.pop();
        if (JSON.stringify(slim).length > 2000) return false;
        g.rewardJson = JSON.stringify(slim);
        return window.VRGAuth.saveTravelGrade(g);
      }).then(function (ok) {
        var el = $("f8RewardSave");
        if (el) el.textContent = ok
          ? "☁️ পয়েন্ট আপনার অ্যাকাউন্টে সেভ আছে।"
          : "💾 পয়েন্ট এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
      }).catch(function () {});
    }
  }
  var LEVELS = [
    { at: 0, name: "🌱 নতুন ভ্রমণপ্রেমী" }, { at: 50, name: "🥉 ব্রোঞ্জ ভ্রমণপ্রেমী" },
    { at: 150, name: "🥈 সিলভার ভ্রমণপ্রেমী" }, { at: 300, name: "🥇 গোল্ড ভ্রমণপ্রেমী" },
    { at: 600, name: "👑 প্লাটিনাম ভ্রমণপ্রেমী" }
  ];
  function levelOf(p) {
    var cur = LEVELS[0], next = null;
    LEVELS.forEach(function (l) { if (p >= l.at) cur = l; });
    LEVELS.forEach(function (l) { if (!next && l.at > p) next = l; });
    return { cur: cur, next: next };
  }
  function renderReward() {
    var box = $("f8RewardBox"); if (!box) return;
    var lv = levelOf(reward.points);
    var pct = lv.next
      ? Math.max(0, Math.min(100, Math.round(
          (reward.points - lv.cur.at) / (lv.next.at - lv.cur.at) * 100)))
      : 100;
    box.innerHTML =
      '<div class="f8-reward-head"><div><span>আমার ভ্রমণ পয়েন্ট</span>' +
      "<strong>⭐ " + bn(reward.points) + "</strong></div>" +
      '<div class="f8-level">' + esc(lv.cur.name) + "</div></div>" +
      '<div class="f7-meter"><div class="f7-meter-fill" style="width:' + pct +
      '%;background:linear-gradient(90deg,#ff9800,#f4511e)"></div></div>' +
      "<p>" + (lv.next
        ? "পরের লেভেল <b>" + esc(lv.next.name) + "</b> পেতে আর <b>" +
          bn(lv.next.at - reward.points) + " পয়েন্ট</b> লাগবে।"
        : "সর্বোচ্চ লেভেলে পৌঁছে গেছেন — অভিনন্দন! 🎉") + "</p>" +
      (reward.history.length
        ? '<ul class="f8-history">' + reward.history.slice(0, 6).map(function (h) {
            return "<li>⭐ +" + bn(h.pts) + " — " + esc(h.label) + " <small>(" + esc(h.day) + ")</small></li>";
          }).join("") + "</ul>"
        : "");
    Array.prototype.forEach.call(document.querySelectorAll("[data-f8-claim]"), function (b) {
      var key = b.getAttribute("data-f8-claim");
      var done = reward.claimed[key] === todayKey();
      b.disabled = done;
      b.textContent = done ? "✅ আজকেরটা নেওয়া হয়েছে" : b.getAttribute("data-f8-label");
    });
  }
  function claimReward(key, pts, label) {
    // গ্রুপ চ্যাট পেজে initReward চলে না — সেভ করা পয়েন্ট না পড়ে
    // claim করলে আগের পয়েন্ট মুছে যেত, তাই আগে লোড বাধ্যতামূলক।
    loadRewardLocal();
    if (reward.claimed[key] === todayKey()) return false;
    reward.claimed[key] = todayKey();
    reward.points += pts;
    reward.history.unshift({ pts: pts, label: label, day: todayKey() });
    reward.history = reward.history.slice(0, 30);
    saveReward();
    var el = $("f8RewardStatus");
    if (el) el.textContent = "🎉 +" + bn(pts) + " পয়েন্ট পেলেন — " + label + "!";
    return true;
  }
  function initReward() {
    if (!$("travel-reward")) return;
    loadRewardLocal();
    renderReward();
    // অ্যাকাউন্টে বেশি পয়েন্ট থাকলে সেটাই নেওয়া হবে
    if (window.VRGAuth && window.VRGAuth.loadTravelGrade) {
      var tries = 0;
      (function pull() {
        if (!currentUser()) { if (++tries < 10) setTimeout(pull, 1500); return; }
        window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && g.rewardJson) {
            try {
              var acc = JSON.parse(g.rewardJson);
              if (acc && Number(acc.points) > reward.points) {
                reward.points = Number(acc.points) || 0;
                reward.claimed = acc.claimed || reward.claimed;
                reward.history = Array.isArray(acc.history) ? acc.history : reward.history;
                try { localStorage.setItem("vrg-reward", JSON.stringify(reward)); } catch (e) {}
                renderReward();
              }
            } catch (e) {}
          }
          var el = $("f8RewardSave");
          if (el) el.textContent = "☁️ লগইন করা আছে — পয়েন্ট অ্যাকাউন্টেও সেভ হবে।";
        }).catch(function () {});
      })();
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-f8-claim]"), function (b) {
      b.addEventListener("click", function () {
        claimReward(b.getAttribute("data-f8-claim"),
          Number(b.getAttribute("data-f8-pts")) || 0,
          b.getAttribute("data-f8-task") || "ভ্রমণ কাজ");
      });
    });
    var shareBtn = $("f8RewardShare");
    if (shareBtn) shareBtn.addEventListener("click", function () {
      var lv = levelOf(reward.points);
      shareOrCopy("আমার ভ্রমণ পয়েন্ট ⭐ " + bn(reward.points) + " — " + lv.cur.name +
        "! তুমিও পয়েন্ট জমাও ভ্রমণ আর গল্পে।",
        "https://vromonargolpo.com/smart-tools/travel-reward",
        $("f8RewardStatus"), "📤 শেয়ার হচ্ছে…");
      claimReward("share", 10, "পয়েন্ট শেয়ার");
    });
  }

  function init() {
    safeInit("group-chat", initChat);
    safeInit("travel-reward", initReward);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
