// ভ্রমণ আর গল্প — অ্যাডমিন "🧰 টুলস অন/অফ" ট্যাব
// তালিকা আসে js/smart-tools-list.js থেকে (build_posts.py তৈরি করে,
// SMART_GROUPS-এর সঙ্গে মিলিয়ে)। অবস্থা Firestore siteConfig/tools-এ
// সেভ হয় (VRGAuth.saveToolsConfig — শুধু মূল অ্যাডমিন)। অফ করা টুল
// সাইটে দেখায় না, কিন্তু পেজ Google index-এ আগের মতোই থাকে।
(function () {
  "use strict";
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) {
    return String(n).replace(/[0-9]/g, function (c) { return BN[+c]; });
  }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;",
               '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function say(msg, ok) {
    var el = $("apToolsStatus");
    if (!el) return;
    el.textContent = msg;
    el.className = "ap-status" + (ok ? " ap-ok" : "");
  }

  var groups = window.SMART_TOOLS_LIST || [];
  var allSlugs = [];
  groups.forEach(function (g) {
    (g.tools || []).forEach(function (t) { allSlugs.push(t.slug); });
  });
  var off = {};        // slug -> true হলে অফ (এখনো সেভ হয়নি এমন বদলসহ)
  var loaded = false;
  var saving = false;

  function offList() {
    return allSlugs.filter(function (s) { return off[s]; });
  }
  function metaText(extra) {
    var el = $("apToolsMeta");
    if (!el) return;
    var offCount = offList().length;
    el.textContent = "মোট " + bnNum(allSlugs.length) + "টি টুল · অন " +
      bnNum(allSlugs.length - offCount) + "টি · অফ " + bnNum(offCount) +
      "টি" + (extra ? " · " + extra : "");
  }
  function lastUpdatedText(cfg) {
    if (!cfg || !cfg.updatedAt) return "আগে কখনো সেভ হয়নি — সব টুল অন আছে।";
    var when = cfg.updatedAt.toLocaleString("bn-BD", {
      timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short"
    });
    return "শেষ বদল: " + when +
      (cfg.updatedBy ? " (" + cfg.updatedBy + ")" : "");
  }

  function rowHtml(t) {
    var isOff = !!off[t.slug];
    return '<div class="ap-tool-row" data-tool-row="' + esc(t.slug) +
      '" data-tool-hay="' + esc((t.name + " " + t.slug).toLowerCase()) + '">' +
      '<div class="ap-tool-main' + (isOff ? " ap-tool-off-name" : "") + '">' +
      "<b>" + esc(t.icon || "✨") + " " + esc(t.name) + "</b>" +
      '<small>smart-tools/' + esc(t.slug) + ' · <a href="../smart-tools/' +
      esc(t.slug) + '" target="_blank" rel="noopener">পেজ দেখুন ↗</a></small>' +
      "</div>" +
      '<button type="button" class="ap-switch" role="switch" ' +
      'aria-checked="' + (isOff ? "false" : "true") + '" ' +
      'aria-label="' + esc(t.name) + ' অন/অফ" data-tool-switch="' +
      esc(t.slug) + '"><span class="ap-switch-track" aria-hidden="true">' +
      '</span><span data-tool-state>' + (isOff ? "⛔ অফ" : "✅ অন") +
      "</span></button></div>";
  }

  function renderList() {
    var box = $("apToolsList");
    if (!box) return;
    if (!groups.length) {
      box.innerHTML = '<p class="ap-empty">টুলের তালিকা পাওয়া যায়নি — ' +
        "সাইট আবার বিল্ড করে আপলোড করুন।</p>";
      return;
    }
    box.innerHTML = groups.map(function (g) {
      var rows = (g.tools || []).map(rowHtml).join("");
      return '<div data-tool-group="' + esc(g.id) + '"><h3>' +
        esc(g.icon || "") + " " + esc(g.name) + " (" +
        bnNum((g.tools || []).length) + "টি)</h3>" + rows + "</div>";
    }).join("");
    applySearch();
  }

  function applySearch() {
    var input = $("apToolsSearch");
    var q = input ? input.value.trim().toLowerCase() : "";
    document.querySelectorAll("[data-tool-row]").forEach(function (row) {
      var hay = row.getAttribute("data-tool-hay") || "";
      row.style.display = !q || hay.indexOf(q) !== -1 ? "" : "none";
    });
    document.querySelectorAll("[data-tool-group]").forEach(function (g) {
      var any = false;
      g.querySelectorAll("[data-tool-row]").forEach(function (row) {
        if (row.style.display !== "none") any = true;
      });
      g.style.display = any ? "" : "none";
    });
  }

  function setOff(slug, isOff) {
    if (isOff) off[slug] = true; else delete off[slug];
    var btn = document.querySelector(
      '[data-tool-switch="' + slug + '"]');
    if (btn) {
      btn.setAttribute("aria-checked", isOff ? "false" : "true");
      var st = btn.querySelector("[data-tool-state]");
      if (st) st.textContent = isOff ? "⛔ অফ" : "✅ অন";
      var main = btn.parentElement.querySelector(".ap-tool-main");
      if (main) main.classList.toggle("ap-tool-off-name", isOff);
    }
    metaText();
  }

  function errorText(e, what) {
    if (e && e.code === "permission-denied") {
      return what + " হয়নি — Firestore Rules Publish করা হয়নি। " +
        "Firebase Console → Firestore Database → Rules-এ নতুন " +
        "firestore.rules বসিয়ে Publish করুন, তারপর আবার চেষ্টা করুন।";
    }
    if (e && e.message === "not-owner") {
      return what + " হয়নি — শুধু মূল অ্যাডমিনই টুল অন/অফ করতে পারবেন।";
    }
    return what + " হয়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন।";
  }

  function save() {
    if (saving || !window.VRGAuth) return;
    saving = true;
    say("সেভ হচ্ছে…", true);
    VRGAuth.saveToolsConfig(offList()).then(function (saved) {
      saving = false;
      // নিজের ব্রাউজারে সঙ্গে সঙ্গে দেখা যাক (ক্যাশ হালনাগাদ)
      try {
        localStorage.setItem("vrg-tools-off-v1",
          JSON.stringify({ d: saved, t: Date.now() }));
      } catch (e) {}
      metaText(lastUpdatedText({
        updatedAt: new Date(), updatedBy: (VRGAuth.user() || {}).email || ""
      }));
      say("✅ সেভ হয়েছে — অন " + bnNum(allSlugs.length - saved.length) +
        "টি, অফ " + bnNum(saved.length) +
        "টি। সাইটে দেখাতে সর্বোচ্চ কয়েক মিনিট লাগতে পারে।", true);
    }).catch(function (e) {
      saving = false;
      say(errorText(e, "সেভ"));
    });
  }

  function render() {
    renderList();
    if (loaded || !window.VRGAuth) { metaText(); return; }
    say("বর্তমান অবস্থা লোড হচ্ছে…", true);
    VRGAuth.loadToolsConfig().then(function (cfg) {
      loaded = true;
      off = {};
      (cfg.disabled || []).forEach(function (s) {
        if (allSlugs.indexOf(s) !== -1) off[s] = true;
      });
      renderList();
      metaText(lastUpdatedText(cfg));
      say("", true);
    }).catch(function (e) {
      // rules Publish না হলে পড়াও যাবে না — সব অন ধরে দেখাও, সেভে
      // পরিষ্কার বার্তা আসবে
      loaded = true;
      renderList();
      metaText();
      say(errorText(e, "বর্তমান অবস্থা পড়া"));
    });
  }

  function bind() {
    var list = $("apToolsList");
    if (list) {
      list.addEventListener("click", function (e) {
        var btn = e.target.closest
          ? e.target.closest("[data-tool-switch]") : null;
        if (!btn) return;
        var slug = btn.getAttribute("data-tool-switch");
        setOff(slug, !off[slug]);
        say("বদল সেভ করতে “💾 সেভ করুন” চাপুন।", true);
      });
    }
    var search = $("apToolsSearch");
    if (search) search.addEventListener("input", applySearch);
    var allOn = $("apToolsAllOn"), allOff = $("apToolsAllOff");
    if (allOn) allOn.addEventListener("click", function () {
      if (!window.confirm("সব টুল অন করবেন? তারপর সেভ করতে হবে।")) return;
      allSlugs.forEach(function (s) { setOff(s, false); });
      say("সব অন করা হয়েছে — “💾 সেভ করুন” চাপুন।", true);
    });
    if (allOff) allOff.addEventListener("click", function () {
      if (!window.confirm("সব টুল অফ করবেন? সাইটে কোনো টুলই দেখাবে না " +
          "(পেজগুলো Google index-এ থাকবে)। তারপর সেভ করতে হবে।")) return;
      allSlugs.forEach(function (s) { setOff(s, true); });
      say("সব অফ করা হয়েছে — “💾 সেভ করুন” চাপুন।", true);
    });
    ["apToolsSave", "apToolsSave2"].forEach(function (id) {
      var b = $(id);
      if (b) b.addEventListener("click", save);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
  window.VRGAdminTools = { render: render };
})();
