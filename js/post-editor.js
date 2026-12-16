// ভ্রমণ আর গল্প — নিজের পোস্ট এডিটর (Sveltia/Netlify ছাড়া)
// অ্যাডমিন ট্যাব থেকে সরাসরি GitHub Contents API দিয়ে content/posts/<slug>.md
// তৈরি/এডিট/মুছা হয়। Fine-grained PAT শুধু এই ব্রাউজারের localStorage-এ
// থাকে, GitHub ছাড়া আর কোথাও পাঠানো হয় না।
(function () {
  "use strict";
  var OWNER = "Habib2k30", REPO = "vromon-ar-golpo", BRANCH = "main";
  var API = "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/";
  var TOKEN_KEY = "vrg-github-token";
  var editing = { slug: "", sha: "" };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function token() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } }
  function say(msg, ok) {
    var el = $("peStatus");
    if (el) { el.textContent = msg; el.className = "admin-note pe-status" + (ok ? " pe-ok" : ""); }
  }

  // ---------- বিশুদ্ধ ফাংশন (টেস্টযোগ্য) ----------
  function slugify(s) {
    return String(s || "").toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-")
      .slice(0, 80).replace(/-+$/, "");
  }
  function yamlStr(s) { return '"' + String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\s*\n\s*/g, " ") + '"'; }
  function buildMarkdown(f) {
    var lines = ["---",
      "title: " + yamlStr(f.title),
      "category: " + yamlStr(f.category || "ভ্রমণ টিপস")];
    if (f.district) lines.push("district: " + yamlStr(f.district));
    lines.push("date: " + (f.date || todayDhaka()));
    if (f.description) lines.push("description: " + yamlStr(f.description));
    if (f.cover) lines.push("cover: " + yamlStr(f.cover));
    if (f.cover_credit) lines.push("cover_credit: " + yamlStr(f.cover_credit));
    lines.push("popular: " + (f.popular ? "true" : "false"));
    lines.push("draft: " + (f.draft ? "true" : "false"));
    lines.push("---", "", String(f.body || "").trim(), "");
    return lines.join("\n");
  }
  function parseMarkdown(text) {
    var meta = {}, body = String(text || "");
    if (body.indexOf("---") === 0) {
      var end = body.indexOf("\n---", 3);
      if (end !== -1) {
        body.slice(3, end).split(/\r?\n/).forEach(function (ln) {
          var m = ln.match(/^(\w+):\s*(.*)$/);
          if (!m) return;
          var v = m[2].trim();
          if (/^".*"$/.test(v)) { try { v = JSON.parse(v); } catch (e) { v = v.slice(1, -1); } }
          else v = v.replace(/^'|'$/g, "");
          meta[m[1]] = v;
        });
        body = body.slice(end + 4).replace(/^\r?\n/, "");
      }
    }
    meta.body = body.trim();
    return meta;
  }
  function b64encodeUtf8(s) {
    var bytes = new TextEncoder().encode(s), bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }
  function b64decodeUtf8(b64) {
    var bin = atob(String(b64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function apiPayload(f, sha) {
    var p = {
      message: (sha ? "পোস্ট এডিট: " : "নতুন পোস্ট: ") + f.title,
      content: b64encodeUtf8(buildMarkdown(f)),
      branch: BRANCH
    };
    if (sha) p.sha = sha;
    return p;
  }
  function todayDhaka() {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  // নিরাপদ ছোট Markdown প্রিভিউ (HTML escape করে তারপর ফরম্যাট)
  function mdPreview(md) {
    var lines = esc(md).split(/\r?\n/), out = [], inList = false;
    function inline(s) {
      return s
        .replace(/!\[([^\]]*)\]\((https?:[^)\s]+)\)/g, '<img alt="$1" src="$2" loading="lazy">')
        .replace(/\[([^\]]+)\]\((https?:[^)\s]+|[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    }
    lines.forEach(function (ln) {
      var t = ln.trim();
      if (/^[-*]\s+/.test(t)) {
        if (!inList) { out.push("<ul>"); inList = true; }
        out.push("<li>" + inline(t.replace(/^[-*]\s+/, "")) + "</li>"); return;
      }
      if (inList) { out.push("</ul>"); inList = false; }
      if (!t) return;
      var h = t.match(/^(#{1,4})\s+(.*)$/);
      if (h) { var n = Math.min(h[1].length + 1, 5); out.push("<h" + n + ">" + inline(h[2]) + "</h" + n + ">"); }
      else if (/^---+$/.test(t)) out.push("<hr>");
      else if (/^&gt;\s?/.test(t)) out.push("<blockquote>" + inline(t.replace(/^&gt;\s?/, "")) + "</blockquote>");
      else out.push("<p>" + inline(t) + "</p>");
    });
    if (inList) out.push("</ul>");
    return out.join("\n");
  }

  var api = { slugify: slugify, buildMarkdown: buildMarkdown, parseMarkdown: parseMarkdown,
    apiPayload: apiPayload, mdPreview: mdPreview, b64encodeUtf8: b64encodeUtf8, b64decodeUtf8: b64decodeUtf8 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.VRGPostEditor = api;
  if (typeof document === "undefined") return;

  // ---------- GitHub API ----------
  function gh(path, opts) {
    opts = opts || {};
    var headers = { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    var t = token();
    if (t) headers.Authorization = "Bearer " + t;
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, { method: opts.method || "GET", headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          var e = new Error(data.message || ("HTTP " + r.status)); e.status = r.status; throw e;
        }
        return data;
      });
    });
  }
  function filePath(slug) { return "content/posts/" + slug + ".md"; }
  function needToken() {
    if (token()) return true;
    say("আগে উপরে GitHub টোকেন বসিয়ে সেভ করুন — টোকেন ছাড়া পোস্ট প্রকাশ করা যাবে না।");
    var box = $("peTokenBox"); if (box) box.open = true;
    var inp = $("peToken"); if (inp) inp.focus();
    return false;
  }
  function ghError(e, what) {
    if (e.status === 401 || e.status === 403) return what + " হয়নি — টোকেন ভুল/মেয়াদ শেষ, অথবা টোকেনে এই repo-র Contents: Read and write অনুমতি নেই। নতুন টোকেন বানিয়ে বসান।";
    if (e.status === 404) return what + " হয়নি — ফাইল পাওয়া যায়নি (আগেই মুছে গেছে?) অথবা টোকেনে এই repo বাছা হয়নি।";
    if (e.status === 409 || e.status === 422) return what + " হয়নি — ফাইলটা এর মধ্যে বদলে গেছে। পোস্টটা আবার এডিটে খুলে তারপর প্রকাশ করুন।";
    return what + " হয়নি — " + (e.message || "আবার চেষ্টা করুন।");
  }

  // ---------- ফর্ম ----------
  function fields() {
    return {
      title: ($("peTitle").value || "").trim(),
      slug: slugify($("peSlug").value),
      category: $("peCategory").value,
      district: $("peDistrict").value,
      date: $("peDate").value || todayDhaka(),
      description: ($("peDesc").value || "").trim(),
      cover: ($("peCover").value || "").trim(),
      cover_credit: ($("peCoverCredit").value || "").trim(),
      popular: $("pePopular").checked,
      draft: $("peDraft").checked,
      body: $("peBody").value || ""
    };
  }
  function fill(f, slug, sha) {
    $("peTitle").value = f.title || "";
    $("peSlug").value = slug || "";
    $("peCategory").value = f.category || "ভ্রমণ টিপস";
    $("peDistrict").value = f.district || "";
    $("peDate").value = (f.date || todayDhaka()).slice(0, 10);
    $("peDesc").value = f.description || "";
    $("peCover").value = f.cover || "";
    $("peCoverCredit").value = f.cover_credit || "";
    $("pePopular").checked = String(f.popular) === "true";
    $("peDraft").checked = String(f.draft) === "true";
    $("peBody").value = f.body || "";
    editing = { slug: slug || "", sha: sha || "" };
    $("peSlug").readOnly = !!slug;
    $("peHeading").textContent = slug ? "✏️ পোস্ট এডিট করুন" : "✍️ নতুন পোস্ট লিখুন";
    $("pePublishBtn").textContent = slug ? "✅ আপডেট প্রকাশ করুন" : "🚀 পোস্ট প্রকাশ করুন";
    renderPreview();
  }
  function openEditor() {
    var box = $("postEditor");
    if (!box) return;
    box.hidden = false;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function renderPreview() {
    var f = fields(), pv = $("pePreview");
    if (!pv) return;
    pv.innerHTML =
      (f.cover ? '<img class="pe-pv-cover" src="' + esc(f.cover) + '" alt="">' : "") +
      "<h2>" + esc(f.title || "শিরোনাম এখানে আসবে") + "</h2>" +
      '<p class="pe-pv-meta">' + esc(f.category) + (f.district ? " · 📍 " + esc(f.district) : "") +
      " · " + esc(f.date) + (f.popular ? " · ⭐ জনপ্রিয়" : "") + (f.draft ? " · ড্রাফট" : "") + "</p>" +
      (f.description ? '<p class="pe-pv-desc">' + esc(f.description) + "</p>" : "") +
      (f.cover_credit ? '<p class="pe-pv-credit">' + esc(f.cover_credit) + "</p>" : "") +
      '<div class="pe-pv-body">' + (f.body.trim() ? mdPreview(f.body) : '<p class="profile-empty">মূল লেখা লিখলেই এখানে প্রিভিউ দেখাবে।</p>') + "</div>" +
      '<p class="pe-pv-url">ঠিকানা হবে: posts/' + esc(f.slug || "…") + "</p>";
  }

  function publish(ev) {
    ev.preventDefault();
    var f = fields();
    if (!f.title) { say("শিরোনাম লিখুন।"); $("peTitle").focus(); return; }
    if (!f.slug) { say("ইংরেজি ঠিকানা (slug) লিখুন — যেমন: coxs-bazar-new-post"); $("peSlug").focus(); return; }
    if (!f.body.trim()) { say("মূল লেখা লিখুন।"); $("peBody").focus(); return; }
    if (f.cover && !f.cover_credit && !window.confirm("কভার ছবির ক্রেডিট দেওয়া হয়নি। কপিরাইটমুক্ত ছবি হলে লেখক/লাইসেন্স লেখা উচিত। তবু প্রকাশ করবেন?")) return;
    if (!needToken()) return;
    var btn = $("pePublishBtn"); btn.disabled = true;
    say("GitHub-এ প্রকাশ করা হচ্ছে…");
    var doPut = function (sha) {
      return gh(filePath(f.slug), { method: "PUT", body: apiPayload(f, sha) });
    };
    var start = editing.slug === f.slug && editing.sha
      ? doPut(editing.sha)
      : gh(filePath(f.slug) + "?ref=" + BRANCH).then(function (cur) {
          if (!window.confirm("এই ঠিকানায় (posts/" + f.slug + ") আগেই একটা পোস্ট আছে। ওটার ওপরেই নতুন লেখা বসাবেন?")) {
            var e = new Error("cancel"); e.cancel = true; throw e;
          }
          return doPut(cur.sha);
        }, function (e) {
          if (e.status === 404) return doPut("");
          throw e;
        });
    start.then(function (res) {
      editing = { slug: f.slug, sha: (res.content && res.content.sha) || "" };
      $("peSlug").readOnly = true;
      say("✅ প্রকাশ হয়েছে! ওয়েবসাইট তৈরি হতে প্রায় ১ মিনিট লাগবে, তারপর এখানে দেখা যাবে: posts/" + f.slug, true);
    }).catch(function (e) {
      if (!e.cancel) say(ghError(e, "প্রকাশ"));
      else say("প্রকাশ বাতিল করা হয়েছে — অন্য ইংরেজি ঠিকানা দিন।");
    }).then(function () { btn.disabled = false; });
  }

  function editPost(slug) {
    openEditor();
    say("পোস্ট লোড হচ্ছে…");
    gh(filePath(slug) + "?ref=" + BRANCH).then(function (data) {
      fill(parseMarkdown(b64decodeUtf8(data.content)), slug, data.sha);
      say("✅ পোস্ট খোলা হয়েছে — বদলে “আপডেট প্রকাশ করুন” চাপুন।", true);
    }).catch(function (e) { say(ghError(e, "পোস্ট খোলা")); });
  }
  function deletePost(slug, title) {
    if (!window.confirm("“" + (title || slug) + "” পোস্টটা সত্যিই মুছে ফেলবেন? ওয়েবসাইট থেকেও চলে যাবে।")) return;
    if (!needToken()) return;
    say("মুছা হচ্ছে…");
    gh(filePath(slug) + "?ref=" + BRANCH).then(function (cur) {
      return gh(filePath(slug), { method: "DELETE",
        body: { message: "পোস্ট মুছা: " + (title || slug), sha: cur.sha, branch: BRANCH } });
    }).then(function () {
      say("✅ পোস্ট মুছে ফেলা হয়েছে। ওয়েবসাইট আপডেট হতে প্রায় ১ মিনিট লাগবে।", true);
      var row = document.querySelector('[data-admin-row="' + slug + '"]');
      if (row) row.remove();
      if (editing.slug === slug) fill({}, "", "");
    }).catch(function (e) { say(ghError(e, "মুছা")); });
  }

  function init() {
    var form = $("postEditorForm");
    if (!form || form.dataset.listener) return;
    form.dataset.listener = "1";
    // টোকেন বাক্স
    var tInp = $("peToken"), tState = $("peTokenState");
    function tokenState() {
      if (tState) tState.textContent = token()
        ? "✅ টোকেন এই ব্রাউজারে সেভ আছে।"
        : "এখনো টোকেন বসানো হয়নি — প্রথমবার একবার বসালেই হবে।";
      var box = $("peTokenBox"); if (box && !token()) box.open = true;
    }
    tokenState();
    $("peTokenSave").addEventListener("click", function () {
      var v = (tInp.value || "").trim();
      if (!v) { say("টোকেনটা বসান (github_pat_ দিয়ে শুরু হয়)।"); return; }
      try { localStorage.setItem(TOKEN_KEY, v); } catch (e) {}
      tInp.value = ""; tokenState();
      say("✅ টোকেন সেভ হয়েছে — এখন পোস্ট প্রকাশ করা যাবে।", true);
    });
    $("peTokenRemove").addEventListener("click", function () {
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      tokenState(); say("টোকেন এই ব্রাউজার থেকে মুছে ফেলা হয়েছে।");
    });
    // নতুন পোস্ট বাটন → এডিটর (Sveltia নয়)
    var newBtn = $("adminNewPostBtn");
    if (newBtn) newBtn.addEventListener("click", function () {
      fill({ category: "ভ্রমণ টিপস", date: todayDhaka(),
        body: "## ভূমিকা\n\nএখানে লেখা শুরু করুন…\n\n## যা যা দেখবেন\n\n- \n\n## কিভাবে যাবেন\n\n\n## খরচের ধারণা\n\n\nবিঃদ্রঃ খরচ, রুট ও ভাড়া বদলাতে পারে — যাওয়ার আগে সর্বশেষ তথ্য যাচাই করে নিন।" }, "", "");
      openEditor(); say("");
      $("peTitle").focus();
    });
    var allBtn = $("adminAllPostsBtn");
    if (allBtn) allBtn.addEventListener("click", function () {
      var s = $("adminPostSearch");
      if (s) { s.scrollIntoView({ behavior: "smooth", block: "center" }); s.focus(); }
    });
    // শিরোনাম থেকে slug সাজেশন (ইংরেজি অংশ থাকলে), জেলা থেকে fallback
    $("peTitle").addEventListener("input", function () {
      if (!editing.slug && !$("peSlug").dataset.touched) {
        var s = slugify($("peTitle").value);
        if (s) $("peSlug").value = s;
      }
      renderPreview();
    });
    $("peSlug").addEventListener("input", function () { $("peSlug").dataset.touched = "1"; renderPreview(); });
    ["peCategory", "peDistrict", "peDate", "peDesc", "peCover", "peCoverCredit", "pePopular", "peDraft", "peBody"]
      .forEach(function (id) { $(id).addEventListener("input", renderPreview); $(id).addEventListener("change", renderPreview); });
    form.addEventListener("submit", publish);
    $("peCloseBtn").addEventListener("click", function () { $("postEditor").hidden = true; });
    // পোস্ট তালিকার এডিট/মুছা বাটন (profile.js বানায়)
    document.addEventListener("click", function (ev) {
      var ed = ev.target.closest && ev.target.closest("[data-edit-slug]");
      if (ed) { editPost(ed.getAttribute("data-edit-slug")); return; }
      var del = ev.target.closest && ev.target.closest("[data-del-slug]");
      if (del) deletePost(del.getAttribute("data-del-slug"), del.getAttribute("data-del-title"));
    });
    fill({ category: "ভ্রমণ টিপস", date: todayDhaka() }, "", "");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
