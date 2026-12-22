// ভ্রমণ আর গল্প — নিজের পোস্ট এডিটর (Sveltia/Netlify ছাড়া)
// অ্যাডমিন ট্যাব থেকে সরাসরি GitHub Contents API দিয়ে content/posts/<slug>.md
// তৈরি/এডিট/মুছা হয়। Fine-grained PAT ডিফল্টে এই ডিভাইসের
// localStorage-এ মনে থাকে (ট্যাব/ব্রাউজার বন্ধ করলেও আবার বসাতে হয় না;
// সাইন আউট/অ্যাকাউন্ট মুছলে মুছে যায়),
// GitHub ছাড়া আর কোথাও পাঠানো হয় না।
(function () {
  "use strict";
  var OWNER = "Habib2k30", REPO = "vromon-ar-golpo", BRANCH = "main";
  var API = "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/";
  var TOKEN_KEY = "vrg-github-token";
  var editing = { slug: "", sha: "", enSha: "" };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // আগের sessionStorage টোকেন থাকলে localStorage-এ তুলে রাখা হয়,
  // যাতে ট্যাব বন্ধ করার পর আবার টোকেন বসাতে না হয়।
  function migrateToken() {
    try {
      var sessionToken = sessionStorage.getItem(TOKEN_KEY);
      if (sessionToken && !localStorage.getItem(TOKEN_KEY)) {
        localStorage.setItem(TOKEN_KEY, sessionToken);
      }
      if (localStorage.getItem(TOKEN_KEY)) sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }
  function token() {
    migrateToken();
    try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ""; }
    catch (e) { return ""; }
  }
  function tokenRemembered() {
    try { return !!localStorage.getItem(TOKEN_KEY); } catch (e) { return false; }
  }
  function saveToken(v, remember) {
    try {
      if (remember === false) {
        sessionStorage.setItem(TOKEN_KEY, v);
        localStorage.removeItem(TOKEN_KEY);
      } else {
        localStorage.setItem(TOKEN_KEY, v);
        sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch (e) {}
  }
  function clearToken() {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {}
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  }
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
    lines.push("published: " + (f.published || nowDhaka()));
    if (f.description) lines.push("description: " + yamlStr(f.description));
    if (f.cover) lines.push("cover: " + yamlStr(f.cover));
    if (f.cover_credit) lines.push("cover_credit: " + yamlStr(f.cover_credit));
    lines.push("popular: " + (f.popular ? "true" : "false"));
    lines.push("draft: " + (f.draft ? "true" : "false"));
    lines.push("---", "", String(f.body || "").trim(), "");
    return lines.join("\n");
  }
  // ইংরেজি সংস্করণের ফাইল (content/posts-en/<slug>.md) — বাংলা পোস্টের
  // একই slug, build-এ en/posts/<slug> পেজ তৈরি হয়।
  function buildEnglishMarkdown(f) {
    var lines = ["---",
      "title: " + yamlStr(f.title_en),
      "lang: en",
      "translation_of: " + yamlStr(f.slug || "")];
    if (f.date) lines.push("date: " + f.date);
    lines.push("published: " + (f.published || nowDhaka()));
    lines.push("---", "", String(f.body_en || "").trim(), "");
    return lines.join("\n");
  }
  function hasEnglish(f) {
    return !!(String(f.title_en || "").trim() || String(f.body_en || "").trim());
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
  // এখনকার সময়, Asia/Dhaka (YYYY-MM-DDTHH:MM) — published/শিডিউলের জন্য।
  // শিডিউল পোস্টে published ভবিষ্যতের হয়; build-এ ওই সময়ের আগে পোস্ট লুকানো থাকে।
  function nowDhaka() {
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric",
        month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
        .formatToParts(new Date()), o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      return o.year + "-" + o.month + "-" + o.day + "T" + (o.hour === "24" ? "00" : o.hour) + ":" + o.minute;
    } catch (e) { return new Date().toISOString().slice(0, 16); }
  }
  // লিংক/ছবির ঠিকানা যাচাই: শুধু http/https/mailto, #অ্যাংকর ও আপেক্ষিক পথ।
  // javascript:/data:/vbscript:/প্রোটোকল-ছাড়া //অন্য-সাইট — সব বাদ।
  // ইনপুট HTML-escaped থাকতে পারে (&amp; ইত্যাদি) — যাচাইয়ের আগে খুলে নেওয়া হয়।
  function safeUrl(raw, isImage) {
    var u = String(raw == null ? "" : raw).trim()
      .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    if (!u || /[\s<>"'\\]/.test(u) || /^\/\//.test(u)) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (!isImage && /^mailto:[^\s@]+@[^\s@]+$/i.test(u)) return u;
    if (/^#[^\s]*$/.test(u)) return u;
    if (/^(\/|\.\/|\.\.\/)/.test(u) && !/^\/\//.test(u)) return u;
    // আপেক্ষিক পথ: স্কিমের কোলন থাকা যাবে না (javascript: ইত্যাদি বাদ পড়ে)
    if (/^[A-Za-z0-9._~%/-]+([?#][^\s]*)?$/.test(u) && u.indexOf(":") === -1) return u;
    return "";
  }
  // নিরাপদ ছোট Markdown প্রিভিউ (HTML escape করে তারপর ফরম্যাট)
  function mdPreview(md) {
    var lines = esc(md).split(/\r?\n/), out = [], inList = false;
    function inline(s) {
      return s
        .replace(/!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, function (m, alt, url) {
          var ok = safeUrl(url, true);
          return ok ? '<img alt="' + alt + '" src="' + esc(ok) + '" loading="lazy" referrerpolicy="no-referrer">'
                    : alt;
        })
        .replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, function (m, text, url) {
          var ok = safeUrl(url, false);
          if (!ok) return text;
          var ext = /^https?:\/\//i.test(ok);
          return '<a href="' + esc(ok) + '"' +
            (ext ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + text + "</a>";
        })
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

  // প্রকাশের আগে ক্রস-চেক চেকলিস্ট (সব পোস্টে একই নিয়ম)
  var CHECKLIST = ["peCheckFacts", "peCheckCosts", "peCheckWarnings",
    "peCheckImage", "peCheckDisclaimer", "peCheckSocial", "peCheckStyle"];
  function checklistState(checkedIds, isDraft) {
    var done = {};
    (checkedIds || []).forEach(function (id) { done[id] = true; });
    var missing = CHECKLIST.filter(function (id) { return !done[id]; });
    // ড্রাফট লাইভ হয় না, তাই ড্রাফটে টিক ছাড়াই সেভ চলবে;
    // প্রকাশ/আপডেটে সবগুলো টিক বাধ্যতামূলক।
    return { ok: !!isDraft || missing.length === 0, missing: missing,
             doneCount: CHECKLIST.length - missing.length, total: CHECKLIST.length };
  }
  // লেখা দেখে অটো-ইঙ্গিত (টিক নিজে দিতে হবে, এটা শুধু সাহায্য)
  function checklistHints(f) {
    var body = String(f.body || "");
    return {
      disclaimer: /বিঃদ্রঃ|বদলাতে পারে|বদলে যেতে পারে/.test(body),
      social: body.indexOf("facebook.com/Vromonargolpo") !== -1 &&
              body.indexOf("facebook.com/groups/985112460059912") !== -1 &&
              body.indexOf("youtube.com/@HabibTheBangladeshiTraveler") !== -1,
      headings: (body.match(/^##\s/gm) || []).length,
      approx: /আনুমানিক|প্রায়|যাচাই/.test(body),
      coverCredit: !f.cover || !!String(f.cover_credit || "").trim(),
      brand: body.indexOf("ভ্রমণ আর গল্প") !== -1
    };
  }
  var STARTER_BODY = [
    "## ভূমিকা", "", "এখানে লেখা শুরু করুন… মাঝখানে স্বাভাবিকভাবে একবার ভ্রমণ আর গল্প-এর উল্লেখ রাখুন।", "",
    "## সংক্ষেপে জেনে নিন", "", "- কোথায়: ", "- কয়দিন লাগবে: ", "- সেরা সময়: ", "",
    "## যা যা দেখবেন", "", "### জায়গার নাম", "",
    "**ইতিহাস/পরিচিতি:** ", "", "**কী দেখবেন:** ", "", "**সেরা সময়:** ", "**কতক্ষণ লাগবে:** ", "**ব্যবহারিক টিপস:** ", "",
    "## কীভাবে যাবেন", "", "", "## কোথায় থাকবেন", "", "",
    "## কী খাবেন", "", "", "## খরচের ধারণা", "",
    "| খাত | আনুমানিক খরচ |", "|---|---|", "| যাতায়াত | প্রায় ৳ |", "| থাকা (১ রাত) | প্রায় ৳ |", "| খাওয়া ও অন্যান্য | প্রায় ৳ |", "| **মোট (জনপ্রতি)** | **প্রায় ৳** |", "",
    "## টিপস ও সতর্কতা", "", "- বন্ধ/বিধিনিষেধ থাকলে সবার আগে সতর্কতা লিখুন।", "",
    "বিঃদ্রঃ সময়ের সঙ্গে সঙ্গে খরচ, রুট, ভাড়া, মৌসুম ও সরকারি নির্দেশনা বদলে যেতে পারে। এখানে দেওয়া খরচগুলো শুধু একটা প্রাথমিক ধারণা — রওনা হওয়ার আগে সর্বশেষ তথ্য ও নির্দেশনা যাচাই করে নিন।", "",
    "**আমাদের সাথে যুক্ত থাকুন**", "",
    '- আমাদের ফেসবুক অফিসিয়াল পেজ — <a href="https://www.facebook.com/Vromonargolpo" style="color: #1155cc; text-decoration: underline; font-weight: bold;">ভ্রমণ আর গল্প</a>',
    '- আমাদের ফেসবুক গ্রুপ — <a href="https://www.facebook.com/groups/985112460059912" style="color: #1155cc; text-decoration: underline; font-weight: bold;">ভ্রমণ আর গল্প</a>',
    '- আমাদের ইউটিউব চ্যানেল — <a href="https://www.youtube.com/@HabibTheBangladeshiTraveler" style="color: #1155cc; text-decoration: underline; font-weight: bold;">Habib - The Bangladeshi Traveler</a>', ""
  ].join("\n");

  var api = { slugify: slugify, buildMarkdown: buildMarkdown, buildEnglishMarkdown: buildEnglishMarkdown, hasEnglish: hasEnglish, parseMarkdown: parseMarkdown,
    apiPayload: apiPayload, mdPreview: mdPreview, CHECKLIST: CHECKLIST,
    checklistState: checklistState, nowDhaka: nowDhaka, todayDhaka: todayDhaka, checklistHints: checklistHints, STARTER_BODY: STARTER_BODY, b64encodeUtf8: b64encodeUtf8, b64decodeUtf8: b64decodeUtf8, safeUrl: safeUrl };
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
  function enFilePath(slug) { return "content/posts-en/" + slug + ".md"; }
  // ইংরেজি ঘর ভরা থাকলে ইংরেজি ফাইল সেভ, দুটোই ফাঁকা করে দিলে আগের
  // ইংরেজি ফাইল মুছে যায় (ইংরেজি পেজও তখন থাকবে না)।
  function syncEnglish(f) {
    if (hasEnglish(f)) {
      var put = function (sha) {
        var body = { message: (sha ? "English version edit: " : "English version: ") + f.title_en,
          content: b64encodeUtf8(buildEnglishMarkdown(f)), branch: BRANCH };
        if (sha) body.sha = sha;
        return gh(enFilePath(f.slug), { method: "PUT", body: body });
      };
      var start = editing.enSha ? put(editing.enSha)
        : gh(enFilePath(f.slug) + "?ref=" + BRANCH).then(function (cur) { return put(cur.sha); },
            function (e) { if (e.status === 404) return put(""); throw e; });
      return start.then(function (res) {
        editing.enSha = (res.content && res.content.sha) || "";
        return true;
      });
    }
    if (editing.enSha) {
      return gh(enFilePath(f.slug), { method: "DELETE",
        body: { message: "English version removed: " + f.slug, sha: editing.enSha, branch: BRANCH } })
        .then(function () { editing.enSha = ""; return false; },
              function (e) { if (e.status === 404) { editing.enSha = ""; return false; } throw e; });
    }
    return Promise.resolve(false);
  }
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
      body: $("peBody").value || "",
      title_en: ($("peTitleEn") ? $("peTitleEn").value : "").trim(),
      body_en: $("peBodyEn") ? $("peBodyEn").value : ""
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
    if ($("peTitleEn")) $("peTitleEn").value = f.title_en || "";
    if ($("peBodyEn")) $("peBodyEn").value = f.body_en || "";
    editing = { slug: slug || "", sha: sha || "", enSha: f.enSha || "" };
    $("peSlug").readOnly = !!slug;
    $("peHeading").textContent = slug ? "✏️ পোস্ট এডিট করুন" : "✍️ নতুন পোস্ট লিখুন";
    $("pePublishBtn").textContent = slug ? "✅ আপডেট প্রকাশ করুন" : "🚀 পোস্ট প্রকাশ করুন";
    resetChecklist();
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
      (f.cover && safeUrl(f.cover, true)
        ? '<img class="pe-pv-cover" src="' + esc(safeUrl(f.cover, true)) + '" alt="' + esc(f.title || "কভার ছবি") + '" width="1200" height="675" referrerpolicy="no-referrer">'
        : (f.cover ? '<p class="pe-pv-credit">⚠️ কভার ছবির ঠিকানা ঠিক নয় — http/https বা আপেক্ষিক পথ দিন।</p>' : "")) +
      "<h2>" + esc(f.title || "শিরোনাম এখানে আসবে") + "</h2>" +
      '<p class="pe-pv-meta">' + esc(f.category) + (f.district ? " · 📍 " + esc(f.district) : "") +
      " · " + esc(f.date) + (f.popular ? " · ⭐ জনপ্রিয়" : "") + (f.draft ? " · ড্রাফট" : "") + "</p>" +
      (f.description ? '<p class="pe-pv-desc">' + esc(f.description) + "</p>" : "") +
      (f.cover_credit ? '<p class="pe-pv-credit">' + esc(f.cover_credit) + "</p>" : "") +
      '<div class="pe-pv-body">' + (f.body.trim() ? mdPreview(f.body) : '<p class="profile-empty">মূল লেখা লিখলেই এখানে প্রিভিউ দেখাবে।</p>') + "</div>" +
      '<p class="pe-pv-url">ঠিকানা হবে: posts/' + esc(f.slug || "…") + "</p>" +
      (hasEnglish(f)
        ? '<div class="pe-pv-en" lang="en"><h2>' + esc(f.title_en || "English title") + "</h2>" +
          (f.body_en.trim() ? mdPreview(f.body_en) : "") +
          '<p class="pe-pv-url">English page: en/posts/' + esc(f.slug || "…") + "</p></div>"
        : "");
  }

  function checkedIds() {
    return CHECKLIST.filter(function (id) { var el = $(id); return el && el.checked; });
  }
  function resetChecklist() {
    CHECKLIST.forEach(function (id) { var el = $(id); if (el) el.checked = false; });
    updateChecklistUI();
  }
  function updateChecklistUI() {
    var f;
    try { f = fields(); } catch (e) { return; }
    var st = checklistState(checkedIds(), f.draft);
    var count = $("peCheckCount");
    if (count) count.textContent = "(" + st.doneCount + "/" + st.total + " টিক দেওয়া হয়েছে)";
    var hint = $("peCheckHint");
    if (hint) {
      var h = checklistHints(f), notes = [];
      notes.push(h.disclaimer ? "✓ লেখায় ডিসক্লেইমার আছে" : "⚠ লেখায় ডিসক্লেইমার পাওয়া যায়নি (টেমপ্লেট থেকে বসবে)");
      notes.push(h.social ? "✓ লেখায় FB+YT লিংক আছে" : "⚠ লেখায় FB+YT লিংক নেই (টেমপ্লেটের বাটন আসবে)");
      notes.push(h.headings >= 2 ? "✓ " + h.headings + "টি ## হেডিং (TOC আসবে)" : "⚠ ## হেডিং কম — TOC আসবে না");
      notes.push(h.approx ? "✓ আনুমানিক/যাচাই ভাষা আছে" : "⚠ আনুমানিক/যাচাই ভাষা পাওয়া যায়নি");
      notes.push(h.coverCredit ? "✓ কভার ক্রেডিট ঠিক আছে" : "⚠ কভার ছবির ক্রেডিট দেওয়া হয়নি");
      notes.push(h.brand ? "✓ “ভ্রমণ আর গল্প” উল্লেখ আছে" : "⚠ “ভ্রমণ আর গল্প” উল্লেখ নেই");
      hint.textContent = "অটো-ইঙ্গিত: " + notes.join(" · ");
    }
    var btn = $("pePublishBtn");
    if (btn && !btn.dataset.publishing) {
      btn.disabled = !st.ok;
      btn.title = st.ok ? "" : "আগে ক্রস-চেক চেকলিস্টের সবগুলোতে টিক দিন";
    }
    var box = $("peCrosscheck");
    if (box) box.classList.toggle("pe-crosscheck-done", st.missing.length === 0);
    return st;
  }

  function publish(ev) {
    ev.preventDefault();
    var f = fields();
    if (!f.title) { say("শিরোনাম লিখুন।"); $("peTitle").focus(); return; }
    if (!f.slug) { say("ইংরেজি ঠিকানা (slug) লিখুন — যেমন: coxs-bazar-new-post"); $("peSlug").focus(); return; }
    if (!f.body.trim()) { say("মূল লেখা লিখুন।"); $("peBody").focus(); return; }
    if (hasEnglish(f) && (!f.title_en || !f.body_en.trim())) {
      say("ইংরেজি সংস্করণ দিতে হলে English title ও English content — দুটোই লিখুন। না দিতে চাইলে দুটো ঘরই ফাঁকা রাখুন।");
      ($(f.title_en ? "peBodyEn" : "peTitleEn") || $("peTitle")).focus(); return;
    }
    if (f.cover && !safeUrl(f.cover, true)) {
      say("কভার ছবির ঠিকানা ঠিক নয় — http/https লিংক বা সাইটের আপেক্ষিক পথ দিন (javascript:/data: চলবে না)।");
      $("peCover").focus(); return;
    }
    var check = updateChecklistUI();
    if (check && !check.ok) {
      say("প্রকাশের আগে ক্রস-চেক চেকলিস্টের সবগুলোতে টিক দিন — এখনো " + check.missing.length + "টি বাকি। Gemini/ChatGPT/Google বা অন্য সোর্স দিয়ে মিলিয়ে তারপর টিক দিন।");
      var box = $("peCrosscheck");
      if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
      var first = $(check.missing[0]); if (first) first.focus();
      return;
    }
    if (f.cover && !f.cover_credit && !window.confirm("কভার ছবির ক্রেডিট দেওয়া হয়নি। কপিরাইটমুক্ত ছবি হলে লেখক/লাইসেন্স লেখা উচিত। তবু প্রকাশ করবেন?")) return;
    if (!needToken()) return;
    var btn = $("pePublishBtn"); btn.dataset.publishing = "1"; btn.disabled = true;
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
      editing.slug = f.slug; editing.sha = (res.content && res.content.sha) || "";
      return syncEnglish(f);
    }).then(function (enSaved) {
      $("peSlug").readOnly = true;
      resetChecklist();
      say("✅ প্রকাশ হয়েছে! ওয়েবসাইট তৈরি হতে প্রায় ১ মিনিট লাগবে, তারপর এখানে দেখা যাবে: posts/" + f.slug +
        (enSaved ? " · English: en/posts/" + f.slug : ""), true);
    }).catch(function (e) {
      if (!e.cancel) say(ghError(e, "প্রকাশ"));
      else say("প্রকাশ বাতিল করা হয়েছে — অন্য ইংরেজি ঠিকানা দিন।");
    }).then(function () { delete btn.dataset.publishing; updateChecklistUI(); });
  }

  function editPost(slug) {
    openEditor();
    say("পোস্ট লোড হচ্ছে…");
    gh(filePath(slug) + "?ref=" + BRANCH).then(function (data) {
      var f = parseMarkdown(b64decodeUtf8(data.content));
      return gh(enFilePath(slug) + "?ref=" + BRANCH).then(function (en) {
        var em = parseMarkdown(b64decodeUtf8(en.content));
        f.title_en = em.title || ""; f.body_en = em.body || ""; f.enSha = en.sha;
        return { f: f, sha: data.sha };
      }, function (e) {
        if (e.status === 404) return { f: f, sha: data.sha };
        throw e;
      });
    }).then(function (r) {
      fill(r.f, slug, r.sha);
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
      return gh(enFilePath(slug) + "?ref=" + BRANCH).then(function (en) {
        return gh(enFilePath(slug), { method: "DELETE",
          body: { message: "English version removed: " + slug, sha: en.sha, branch: BRANCH } });
      }, function () { return null; }).catch(function () { return null; });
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
        ? (tokenRemembered()
          ? "✅ টোকেন এই ডিভাইসে সেভ আছে — ট্যাব/ব্রাউজার বন্ধ করলেও আবার বসাতে হবে না।"
          : "✅ টোকেন শুধু এই ট্যাবের সেশনে সেভ আছে (ট্যাব বন্ধ করলেই মুছে যাবে)।")
        : "এখনো টোকেন বসানো হয়নি — একবার বসিয়ে সেভ করলে এই ডিভাইসে মনে থাকবে।";
      var box = $("peTokenBox"); if (box && !token()) box.open = true;
    }
    tokenState();
    $("peTokenSave").addEventListener("click", function () {
      var v = (tInp.value || "").trim();
      if (!v) { say("টোকেনটা বসান (github_pat_ দিয়ে শুরু হয়)।"); return; }
      var rememberBox = $("peTokenRemember");
      var remember = !rememberBox || rememberBox.checked;
      saveToken(v, remember);
      tInp.value = ""; tokenState();
      say(remember
        ? "✅ টোকেন এই ডিভাইসে সেভ হয়েছে — ট্যাব/ব্রাউজার বন্ধ করলেও আবার বসাতে হবে না।"
        : "✅ টোকেন শুধু এই ট্যাবের সেশনে সেভ হয়েছে।", true);
    });
    $("peTokenRemove").addEventListener("click", function () {
      clearToken();
      tokenState(); say("টোকেন মুছে ফেলা হয়েছে।");
    });
    // নতুন পোস্ট বাটন → এডিটর (Sveltia নয়)
    var newBtn = $("adminNewPostBtn");
    if (newBtn) newBtn.addEventListener("click", function () {
      fill({ category: "ভ্রমণ টিপস", date: todayDhaka(), body: STARTER_BODY }, "", "");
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
      renderPreview(); updateChecklistUI();
    });
    $("peSlug").addEventListener("input", function () { $("peSlug").dataset.touched = "1"; renderPreview(); });
    ["peCategory", "peDistrict", "peDate", "peDesc", "peCover", "peCoverCredit", "pePopular", "peDraft", "peBody", "peTitleEn", "peBodyEn"]
      .forEach(function (id) {
        if (!$(id)) return;
        $(id).addEventListener("input", function () { renderPreview(); updateChecklistUI(); });
        $(id).addEventListener("change", function () { renderPreview(); updateChecklistUI(); });
      });
    CHECKLIST.forEach(function (id) {
      var el = $(id); if (el) el.addEventListener("change", updateChecklistUI);
    });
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
