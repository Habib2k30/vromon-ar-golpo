// ভ্রমণ আর গল্প — অ্যাডমিন "📣 পপআপ" ট্যাব
// পপআপ কার্ড তৈরি/এডিট/অন-অফ/মোছা + লাইভ প্রিভিউ। অবস্থা Firestore
// siteConfig/popups-এ সেভ হয় (VRGAuth.savePopupsConfig — শুধু মূল
// অ্যাডমিন)। আগে কখনো সেভ না হলে DEFAULT সতর্কতা পপআপটাই তালিকায়
// দেখায় (সাইটেও সেটাই চলে); সেভ করলেই সেটা এডিটযোগ্য হয়ে যায়।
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
    var el = $("apPopupsStatus");
    if (!el) return;
    el.textContent = msg;
    el.className = "ap-status" + (ok ? " ap-ok" : "");
  }

  var WHERE_LABEL = {
    homepage: "🏠 হোমপেজে", post: "✍️ পোস্ট পেজে", all: "🌐 সব পেজে"
  };
  var TRIGGER_LABEL = {
    delay: "⏱️ পেজ খোলার কিছুক্ষণ পরে",
    "scroll-middle": "📜 স্ক্রলে মাঝামাঝি এলে",
    "scroll-end": "📜 স্ক্রলে শেষের দিকে এলে"
  };
  var REPEAT_LABEL = {
    session: "একই visit/session-এ একবার",
    once: "একবারই (আর কখনো নয়)",
    days: "কয়েকদিন পর আবার"
  };

  function defaultPopup() {
    return {
      id: "default-warning",
      title: "একটু সতর্কতা",
      text: "আমাদের সাইটটি নতুন। কিছু তথ্যে গরমিল থাকতে পারে — ঠিক " +
        "করার কাজ চলছে। যাওয়ার আগে গুরুত্বপূর্ণ তথ্য যাচাই করে নিন।\n\n" +
        "ভুল তথ্য পেলে জানান:",
      link: "mailto:info@vromonargolpo.com",
      linkText: "info@vromonargolpo.com",
      link2: "contact",
      linkText2: "অথবা যোগাযোগ পেজে",
      note: "আপনার সহযোগিতা আমাদের আরও দূর এগিয়ে নিয়ে যাবে।",
      button: "বুঝেছি",
      enabled: true,
      where: "post",
      trigger: "scroll-middle",
      repeat: "session",
      repeatDays: 7,
      displaySeconds: 10,
      startDate: "",
      endDate: ""
    };
  }
  function blankPopup() {
    return {
      id: "popup-" + Date.now().toString(36),
      title: "", text: "", link: "", linkText: "",
      link2: "", linkText2: "", note: "", button: "বুঝেছি",
      enabled: true, where: "homepage", trigger: "delay",
      repeat: "session", repeatDays: 7, displaySeconds: 10,
      startDate: "", endDate: ""
    };
  }

  var popups = [];
  var editingId = null;   // null = নতুন
  var loaded = false;
  var saving = false;
  var neverSaved = false;

  function summaryLine(p) {
    var bits = [WHERE_LABEL[p.where] || p.where,
                TRIGGER_LABEL[p.trigger] || p.trigger];
    bits.push(p.repeat === "days"
      ? bnNum(p.repeatDays) + " দিন পর আবার"
      : (REPEAT_LABEL[p.repeat] || p.repeat));
    bits.push(p.displaySeconds > 0
      ? bnNum(p.displaySeconds) + " সেকেন্ডে নিজে বন্ধ"
      : "নিজে বন্ধ হবে না");
    if (p.startDate || p.endDate) {
      bits.push("তারিখ: " + (p.startDate || "শুরু থেকে") + " → " +
        (p.endDate || "শেষ নেই"));
    }
    return bits.join(" · ");
  }

  function renderList() {
    var box = $("apPopupsList");
    if (!box) return;
    if (!popups.length) {
      box.innerHTML = '<p class="ap-empty">কোনো পপআপ নেই — সাইটে ' +
        "কিছু দেখাবে না। নতুন বানাতে নিচের ফর্ম ব্যবহার করুন।</p>";
      return;
    }
    box.innerHTML = popups.map(function (p) {
      return '<div class="ap-row"><div class="ap-row-main">' +
        "<b>" + (p.enabled ? "✅" : "⛔") + " " + esc(p.title) + "</b>" +
        "<small>" + esc(summaryLine(p)) + "</small></div>" +
        '<div class="ap-row-btns">' +
        '<button type="button" class="ap-btn ap-btn-ghost" data-popup-toggle="' +
        esc(p.id) + '">' + (p.enabled ? "অফ করুন" : "অন করুন") + "</button>" +
        '<button type="button" class="ap-btn ap-btn-ghost" data-popup-edit="' +
        esc(p.id) + '">✏️ এডিট</button>' +
        '<button type="button" class="ap-btn ap-btn-danger" data-popup-delete="' +
        esc(p.id) + '">🗑️ মুছুন</button>' +
        "</div></div>";
    }).join("");
  }

  function fillForm(p) {
    editingId = p ? p.id : null;
    var v = p || blankPopup();
    if (!p) editingId = null;
    $("apPopupTitle").value = v.title;
    $("apPopupText").value = v.text;
    $("apPopupLink").value = v.link;
    $("apPopupLinkText").value = v.linkText;
    $("apPopupLink2").value = v.link2;
    $("apPopupLinkText2").value = v.linkText2;
    $("apPopupNote").value = v.note;
    $("apPopupButton").value = v.button;
    $("apPopupEnabled").checked = !!v.enabled;
    $("apPopupWhere").value = v.where;
    $("apPopupTrigger").value = v.trigger;
    $("apPopupRepeat").value = v.repeat;
    $("apPopupRepeatDays").value = v.repeatDays;
    $("apPopupDisplaySeconds").value = v.displaySeconds;
    $("apPopupStartDate").value = v.startDate;
    $("apPopupEndDate").value = v.endDate;
    $("apPopupFormTitle").textContent = p
      ? "✏️ পপআপ এডিট: " + p.title : "➕ নতুন পপআপ";
    syncRepeatDays();
    renderPreview();
  }

  function readForm() {
    return {
      id: editingId || ("popup-" + Date.now().toString(36)),
      title: $("apPopupTitle").value.trim(),
      text: $("apPopupText").value.trim(),
      link: $("apPopupLink").value.trim(),
      linkText: $("apPopupLinkText").value.trim(),
      link2: $("apPopupLink2").value.trim(),
      linkText2: $("apPopupLinkText2").value.trim(),
      note: $("apPopupNote").value.trim(),
      button: $("apPopupButton").value.trim() || "বুঝেছি",
      enabled: $("apPopupEnabled").checked,
      where: $("apPopupWhere").value,
      trigger: $("apPopupTrigger").value,
      repeat: $("apPopupRepeat").value,
      repeatDays: Math.max(1, Math.min(365,
        Math.round(Number($("apPopupRepeatDays").value) || 7))),
      displaySeconds: Math.max(0, Math.min(120,
        Math.round(Number($("apPopupDisplaySeconds").value) || 0))),
      startDate: $("apPopupStartDate").value || "",
      endDate: $("apPopupEndDate").value || ""
    };
  }

  function syncRepeatDays() {
    var row = $("apPopupRepeatDaysRow");
    if (row) row.style.display =
      $("apPopupRepeat").value === "days" ? "" : "none";
  }

  function safeHref(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "mailto:" + s;
    if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;
    if (/^\/\//.test(s) || /^[a-z][a-z0-9+.-]*:/i.test(s)) return "";
    return "../" + s.replace(/^\//, "");
  }
  function previewLink(link, linkText) {
    var href = safeHref(link);
    if (!href) return "";
    return '<p style="margin:0 0 6px;text-align:center">' +
      '<a href="' + esc(href) + '" target="_blank" rel="noopener" ' +
      'style="color:#0d47a1;font-weight:800">' +
      esc(linkText || link) + "</a></p>";
  }
  function renderPreview() {
    var box = $("apPopupPreview");
    if (!box) return;
    var p = readForm();
    box.innerHTML =
      '<div style="max-width:440px;margin:0 auto;background:#fff;' +
      'border:1px solid #c2dcfa;border-radius:18px;overflow:hidden;' +
      'box-shadow:0 10px 30px rgba(4,11,20,.18);text-align:center">' +
      '<div style="background:linear-gradient(180deg,#e3f0fd,#ffffff);' +
      'padding:16px 20px 4px;text-align:center">' +
      '<img src="../images/logo-transparent.png" alt="ভ্রমণ আর গল্প" ' +
      'style="display:block;margin:0 auto;width:min(210px,72%);height:auto"></div>' +
      '<div style="padding:6px 20px 20px;text-align:center">' +
      '<h3 style="margin:8px 0;color:#c62828;text-align:center">⚠ ' +
      esc(p.title || "শিরোনাম") + "</h3>" +
      '<p style="margin:0 0 12px;line-height:1.7;text-align:center;' +
      'white-space:pre-line">' + esc(p.text || "লেখা…") + "</p>" +
      previewLink(p.link, p.linkText) +
      previewLink(p.link2, p.linkText2) +
      (p.note ? '<p style="margin:12px 0 16px;text-align:center">' +
        esc(p.note) + "</p>" : '<div style="height:10px"></div>') +
      '<button type="button" style="display:block;width:100%;' +
      'min-height:50px;border:2px solid #0d47a1;border-radius:999px;' +
      'background:linear-gradient(135deg,#1565c0,#0d47a1);color:#fff;' +
      'font:inherit;font-weight:800;cursor:pointer">' +
      esc(p.button) + "</button>" +
      "</div></div>" +
      '<p class="ap-note" style="text-align:center;margin-top:10px">' +
      esc(summaryLine(p)) + "</p>";
  }

  function errorText(e, what) {
    if (e && e.code === "permission-denied") {
      return what + " হয়নি — Firestore Rules Publish করা হয়নি। " +
        "Firebase Console → Firestore Database → Rules-এ নতুন " +
        "firestore.rules বসিয়ে Publish করুন, তারপর আবার চেষ্টা করুন।";
    }
    if (e && e.message === "not-owner") {
      return what + " হয়নি — শুধু মূল অ্যাডমিনই পপআপ বদলাতে পারবেন।";
    }
    return what + " হয়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন।";
  }

  function saveAll(doneMsg) {
    if (saving || !window.VRGAuth) return;
    saving = true;
    say("সেভ হচ্ছে…", true);
    VRGAuth.savePopupsConfig(popups).then(function (saved) {
      saving = false;
      popups = saved;
      neverSaved = false;
      renderList();
      say(doneMsg || "✅ সেভ হয়েছে — সাইটে দেখাতে সর্বোচ্চ কয়েক " +
        "মিনিট লাগতে পারে।", true);
    }).catch(function (e) {
      saving = false;
      say(errorText(e, "সেভ"));
    });
  }

  function submitForm() {
    var p = readForm();
    if (!p.title) { say("শিরোনাম লিখুন।"); return; }
    if (!p.text) { say("লেখা (text) লিখুন।"); return; }
    if (p.startDate && p.endDate && p.endDate < p.startDate) {
      say("শেষের তারিখ শুরুর তারিখের আগে হতে পারে না।"); return;
    }
    var idx = -1;
    popups.forEach(function (x, i) { if (x.id === p.id) idx = i; });
    if (idx !== -1) popups[idx] = p; else popups.push(p);
    editingId = p.id;
    renderList();
    saveAll("✅ পপআপ সেভ হয়েছে — সাইটে দেখাতে সর্বোচ্চ কয়েক " +
      "মিনিট লাগতে পারে।");
  }

  function render() {
    if (loaded || !window.VRGAuth) { renderList(); return; }
    say("বর্তমান পপআপ লোড হচ্ছে…", true);
    VRGAuth.loadPopupsConfig().then(function (cfg) {
      loaded = true;
      if (cfg.popups === null) {
        neverSaved = true;
        popups = [defaultPopup()];
        say("এখনো কিছু সেভ হয়নি — সাইটে এই DEFAULT সতর্কতা " +
          "পপআপটাই চলছে। বদলে সেভ করলেই আপনারটা চলবে।", true);
      } else {
        popups = cfg.popups;
        say("", true);
      }
      renderList();
      fillForm(popups[0] || null);
    }).catch(function (e) {
      loaded = true;
      popups = [defaultPopup()];
      renderList();
      fillForm(popups[0]);
      say(errorText(e, "বর্তমান পপআপ পড়া"));
    });
  }

  function bind() {
    var list = $("apPopupsList");
    if (list) {
      list.addEventListener("click", function (e) {
        var t = e.target.closest ? e.target : null;
        if (!t) return;
        var edit = t.closest("[data-popup-edit]");
        var del = t.closest("[data-popup-delete]");
        var tog = t.closest("[data-popup-toggle]");
        if (edit) {
          var id = edit.getAttribute("data-popup-edit");
          var found = popups.filter(function (p) {
            return p.id === id;
          })[0];
          if (found) fillForm(found);
        } else if (del) {
          var did = del.getAttribute("data-popup-delete");
          var dp = popups.filter(function (p) {
            return p.id === did;
          })[0];
          if (!window.confirm("“" + (dp ? dp.title : did) +
              "” পপআপটা মুছে ফেলবেন?")) return;
          popups = popups.filter(function (p) { return p.id !== did; });
          if (editingId === did) fillForm(popups[0] || null);
          renderList();
          saveAll("✅ মুছে সেভ হয়েছে।");
        } else if (tog) {
          var tid = tog.getAttribute("data-popup-toggle");
          popups.forEach(function (p) {
            if (p.id === tid) p.enabled = !p.enabled;
          });
          renderList();
          saveAll("✅ অন/অফ সেভ হয়েছে।");
        }
      });
    }
    var form = $("apPopupForm");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        submitForm();
      });
      form.addEventListener("input", function () {
        syncRepeatDays();
        renderPreview();
      });
      form.addEventListener("change", function () {
        syncRepeatDays();
        renderPreview();
      });
    }
    var newBtn = $("apPopupNew");
    if (newBtn) newBtn.addEventListener("click", function () {
      fillForm(null);
      say("নতুন পপআপের তথ্য লিখে “💾 সেভ করুন” চাপুন।", true);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
  window.VRGAdminPopups = { render: render };
})();
