// ভ্রমণ আর গল্প — অ্যাডমিন "🧭 ট্রাভেলার" ট্যাব (শুধু মূল অ্যাডমিন)
// তালিকা content/travelers.json-এ GitHub Contents API দিয়ে সেভ হয়;
// সেভের পর অটো build-এ /travelers hub হালনাগাদ হয়।
// Habib সবসময় সবার ওপরে pinned — সরানো/নামানো যাবে না।
(function () {
  "use strict";
  var API = "https://api.github.com/repos/Habib2k30/vromon-ar-golpo/contents/";
  var PATH = "content/travelers.json";
  var HABIB = "habib-bangladeshi-traveler";
  var items = [], sha = "", loaded = false, saving = false, editing = -1;
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function say(msg, ok) {
    var el = $("apTravelersStatus"); if (!el) return;
    el.textContent = msg; el.className = "ap-status" + (ok ? " ap-ok" : "");
  }
  function token() {
    try { return localStorage.getItem("vrg-github-token") ||
      sessionStorage.getItem("vrg-github-token") || ""; } catch (e) { return ""; }
  }
  function gh(path, opts) {
    opts = opts || {};
    var headers = { "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28" };
    var t = token(); if (t) headers.Authorization = "Bearer " + t;
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, { method: opts.method || "GET", headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.message || ("HTTP " + r.status));
          e.status = r.status; throw e; }
        return d;
      });
    });
  }
  function b64encodeUtf8(s) {
    return btoa(unescape(encodeURIComponent(s)));
  }
  function b64decodeUtf8(s) {
    return decodeURIComponent(escape(atob(String(s).replace(/\s/g, ""))));
  }
  function ownerOnly() {
    if (!window.VRGAuth || !VRGAuth.loadMyRole) return Promise.resolve(false);
    return VRGAuth.loadMyRole().then(function (r) {
      return r && r.role === "owner";
    }).catch(function () { return false; });
  }
  function normalize() {
    items = items.filter(function (x) { return x && x.slug && x.name; });
    var habib = null, rest = [];
    items.forEach(function (x) {
      if (x.slug === HABIB) habib = x; else rest.push(x);
    });
    if (!habib) habib = { slug: HABIB, name: "Habib - The Bangladeshi Traveler",
      line: "৬৪ জেলার গাইড নিয়ে ভ্রমণ আর গল্প", picture: "", link: "", pinned: true };
    habib.pinned = true;
    items = [habib].concat(rest);
  }
  function render() {
    var box = $("apTravelersList"); if (!box) return;
    normalize();
    box.innerHTML = items.map(function (x, i) {
      var isHabib = x.slug === HABIB;
      return '<div class="ap-row"><div class="ap-row-main"><b>' + (i + 1) + ". " +
        esc(x.name) + (isHabib ? " 📌" : (x.pinned ? " 📌" : "")) + "</b>" +
        "<small>" + esc(x.line || "") + " · " + esc(x.link || ("posts/" + x.slug)) +
        "</small></div>" +
        '<button type="button" class="ap-btn ap-btn-ghost" data-tr-edit="' + i + '">✏️ এডিট</button>' +
        (isHabib ? "" :
          '<button type="button" class="ap-btn ap-btn-ghost" data-tr-up="' + i + '">⬆️</button>' +
          '<button type="button" class="ap-btn ap-btn-ghost" data-tr-down="' + i + '">⬇️</button>' +
          '<button type="button" class="ap-btn ap-btn-danger" data-tr-del="' + i + '">🗑️ সরান</button>') +
        "</div>";
    }).join("");
    var meta = $("apTravelersMeta");
    if (meta) meta.textContent = "মোট " + items.length +
      " জন ট্রাভেলার · Habib সবসময় সবার ওপরে pinned";
  }
  function load() {
    if (!token()) {
      say("আগে ড্যাশবোর্ডে GitHub টোকেন বসান — টোকেন ছাড়া তালিকা পড়া/সেভ করা যাবে না।");
      return;
    }
    say("তালিকা লোড হচ্ছে…", true);
    gh(PATH + "?ref=main").then(function (d) {
      sha = d.sha;
      items = JSON.parse(b64decodeUtf8(d.content));
      loaded = true; render(); say("", true);
    }).catch(function (e) {
      say("তালিকা পড়া হয়নি — টোকেন/ইন্টারনেট যাচাই করে আবার চেষ্টা করুন। (" +
        (e.message || e.status || "") + ")");
    });
  }
  function save() {
    if (saving) return;
    if (!token()) { say("আগে ড্যাশবোর্ডে GitHub টোকেন বসান।"); return; }
    saving = true; say("সেভ হচ্ছে…", true);
    ownerOnly().then(function (ok) {
      if (!ok) throw new Error("not-owner");
      normalize();
      var body = { message: "Admin: update travelers list",
        content: b64encodeUtf8(JSON.stringify(items, null, 1) + "\n"),
        branch: "main" };
      if (sha) body.sha = sha;
      return gh(PATH, { method: "PUT", body: body });
    }).then(function (d) {
      saving = false;
      if (d && d.content && d.content.sha) sha = d.content.sha;
      say("✅ সেভ হয়েছে — অটো build শেষ হলে /travelers পেজে দেখাবে (কয়েক মিনিট)।", true);
    }).catch(function (e) {
      saving = false;
      say(e.message === "not-owner"
        ? "সেভ হয়নি — শুধু মূল অ্যাডমিনই ট্রাভেলার বদলাতে পারবেন।"
        : "সেভ হয়নি — " + (e.message || "আবার চেষ্টা করুন।"));
    });
  }
  function fillForm(i) {
    editing = i;
    var x = i >= 0 ? items[i] : { slug: "", name: "", line: "", picture: "", link: "", pinned: false };
    $("apTrName").value = x.name || "";
    $("apTrSlug").value = x.slug || "";
    $("apTrSlug").disabled = x.slug === HABIB;
    $("apTrLine").value = x.line || "";
    $("apTrPicture").value = x.picture || "";
    $("apTrLink").value = x.link || "";
    $("apTrPinned").checked = !!x.pinned;
    $("apTrPinned").disabled = x.slug === HABIB;
    $("apTrFormTitle").textContent = i >= 0 ? "✏️ ট্রাভেলার এডিট" : "➕ নতুন ট্রাভেলার";
  }
  function uploadPicture(file, slug) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var b64 = String(reader.result).split(",")[1] || "";
        var ext = (file.name.split(".").pop() || "jpg").toLowerCase()
          .replace(/[^a-z0-9]/g, "") || "jpg";
        var path = "images/travelers/" + slug + "-" + Date.now() + "." + ext;
        gh(path, { method: "PUT", body: {
          message: "Admin: traveler picture " + slug, content: b64, branch: "main"
        } }).then(function () { resolve("/" + path); }).catch(reject);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  function submitForm(e) {
    e.preventDefault();
    var name = $("apTrName").value.trim();
    var slug = $("apTrSlug").value.trim().toLowerCase()
      .replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
    if (editing >= 0 && items[editing].slug === HABIB) slug = HABIB;
    if (!name || !slug) { say("নাম আর slug (ইংরেজি ঠিকানা) দুটোই লাগবে।"); return; }
    var dup = items.some(function (x, i) { return x.slug === slug && i !== editing; });
    if (dup) { say("এই slug আগে থেকেই আছে — অন্য slug দিন।"); return; }
    var item = { slug: slug, name: name, line: $("apTrLine").value.trim(),
      picture: $("apTrPicture").value.trim(), link: $("apTrLink").value.trim(),
      pinned: slug === HABIB ? true : $("apTrPinned").checked };
    var fileInput = $("apTrPictureFile");
    var file = fileInput && fileInput.files && fileInput.files[0];
    var done = function () {
      if (editing >= 0) items[editing] = item; else items.push(item);
      if (fileInput) fileInput.value = "";
      fillForm(-1); render();
      say("তালিকায় বসানো হয়েছে — “💾 সেভ করুন” চাপলেই প্রকাশ হবে।", true);
    };
    if (file) {
      if (!token()) { say("ছবি আপলোডে GitHub টোকেন লাগবে — ড্যাশবোর্ডে বসান।"); return; }
      say("ছবি আপলোড হচ্ছে…", true);
      ownerOnly().then(function (ok) {
        if (!ok) throw new Error("not-owner");
        return uploadPicture(file, slug);
      }).then(function (path) { item.picture = path; done(); })
        .catch(function (err) {
          say("ছবি আপলোড হয়নি — " + (err.message || "আবার চেষ্টা করুন।"));
        });
    } else done();
  }
  function bind() {
    var list = $("apTravelersList");
    if (list) list.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button") : null;
      if (!b) return;
      var i;
      if (b.hasAttribute("data-tr-edit")) fillForm(+b.getAttribute("data-tr-edit"));
      else if (b.hasAttribute("data-tr-del")) {
        i = +b.getAttribute("data-tr-del");
        if (items[i].slug === HABIB) return;
        if (!window.confirm(items[i].name + " কে তালিকা থেকে সরাবেন? (পোস্ট থাকবে, শুধু hub থেকে যাবে)")) return;
        items.splice(i, 1); render();
        say("সরানো হয়েছে — “💾 সেভ করুন” চাপলেই প্রকাশ হবে।", true);
      } else if (b.hasAttribute("data-tr-up")) {
        i = +b.getAttribute("data-tr-up");
        if (i <= 1) return; // Habib-এর ওপরে কেউ নয়
        var t = items[i - 1]; items[i - 1] = items[i]; items[i] = t; render();
      } else if (b.hasAttribute("data-tr-down")) {
        i = +b.getAttribute("data-tr-down");
        if (i < 1 || i >= items.length - 1) return;
        var t2 = items[i + 1]; items[i + 1] = items[i]; items[i] = t2; render();
      }
    });
    var form = $("apTravelerForm");
    if (form) form.addEventListener("submit", submitForm);
    var add = $("apTravelerNew");
    if (add) add.addEventListener("click", function () { fillForm(-1); });
    ["apTravelersSave", "apTravelersSave2"].forEach(function (id) {
      var b = $(id); if (b) b.addEventListener("click", save);
    });
    var reload = $("apTravelersReload");
    if (reload) reload.addEventListener("click", load);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else bind();
  window.VRGAdminTravelers = { render: function () {
    if (!loaded) load(); else render();
  } };
})();
