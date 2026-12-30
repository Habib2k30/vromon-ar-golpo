// ভ্রমণ আর গল্প — অ্যাডমিন প্যানেল (/admin)
// লগইন: Firebase; শুধু মূল অ্যাডমিন (যাচাই করা ইমেইল)
// ঢুকতে পারবেন — অন্য ইমেইল, রোল থাকলেও, ঢুকতে পারবে না (2026-12-20)।
// প্রকাশ: GitHub Contents API
// দিয়ে স্ট্যাটিক ফাইল → অটো বিল্ড (SEO/AdSense নিরাপদ)। GitHub টোকেন
// ডিফল্টে এই ডিভাইসের localStorage-এ মনে থাকে।
(function () {
  "use strict";
  var OWNER = "Habib2k30", REPO = "vromon-ar-golpo", BRANCH = "main";
  var API = "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/";
  var TOKEN_KEY = "vrg-github-token";
  var PE = window.VRGPostEditor || {};
  var DISTRICTS = ["কক্সবাজার","কিশোরগঞ্জ","কুড়িগ্রাম","কুমিল্লা","কুষ্টিয়া","খাগড়াছড়ি","খুলনা","গাইবান্ধা","গাজীপুর","গোপালগঞ্জ","চট্টগ্রাম","চাঁদপুর","চাঁপাইনবাবগঞ্জ","চুয়াডাঙ্গা","জয়পুরহাট","জামালপুর","ঝালকাঠি","ঝিনাইদহ","টাঙ্গাইল","ঠাকুরগাঁও","ঢাকা","দিনাজপুর","নওগাঁ","নড়াইল","নরসিংদী","নাটোর","নারায়ণগঞ্জ","নীলফামারী","নেত্রকোণা","নোয়াখালী","পঞ্চগড়","পটুয়াখালী","পাবনা","পিরোজপুর","ফরিদপুর","ফেনী","বগুড়া","বরগুনা","বরিশাল","বাগেরহাট","বান্দরবান","ব্রাহ্মণবাড়িয়া","ভোলা","ময়মনসিংহ","মাগুরা","মাদারীপুর","মানিকগঞ্জ","মুন্সীগঞ্জ","মেহেরপুর","মৌলভীবাজার","যশোর","রংপুর","রাঙ্গামাটি","রাজবাড়ী","রাজশাহী","লক্ষ্মীপুর","লালমনিরহাট","শরীয়তপুর","শেরপুর","সাতক্ষীরা","সিরাজগঞ্জ","সিলেট","সুনামগঞ্জ","হবিগঞ্জ"];
  var CATEGORIES = ["দর্শনীয় স্থান","জেলা গাইড","হোটেল ও রিসোর্ট","বিশ্বভ্রমণ","ভ্রমণ টিপস"];
  var editing = { slug: "", sha: "", enSha: "" };
  var viewsData = null;
  // রোল: "owner" (মূল অ্যাডমিন) | "admin" | "moderator" | "audit"
  var myRole = null;
  var ROLE_LABEL = { owner: "👑 মূল অ্যাডমিন", admin: "🛡️ Admin",
    moderator: "🧑‍💼 Moderator", audit: "🔍 Audit" };
  var ROLE_TABS = {
    owner: ["dash", "posts", "editor", "hotel", "counter", "station", "views", "downloads", "trash", "tools", "roles", "ratings", "popups", "travelers"],
    admin: ["dash", "posts", "editor", "hotel", "counter", "station", "views", "downloads", "trash"],
    moderator: ["dash", "posts", "editor", "hotel", "counter", "station", "views", "downloads"],
    audit: ["dash", "views", "downloads"]
  };
  function canWrite() { return myRole === "owner" || myRole === "admin" || myRole === "moderator"; }
  function canDelete() { return myRole === "owner" || myRole === "admin"; }
  function tabAllowed(name) { return (ROLE_TABS[myRole] || []).indexOf(name) !== -1; }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/[0-9]/g, function (c) { return BN[+c]; }); }
  function say(id, msg, ok) {
    var el = $(id); if (!el) return;
    el.textContent = msg; el.className = "ap-status" + (ok ? " ap-ok" : "");
  }
  function token() {
    try {
      var sessionToken = sessionStorage.getItem(TOKEN_KEY);
      if (sessionToken && !localStorage.getItem(TOKEN_KEY)) {
        localStorage.setItem(TOKEN_KEY, sessionToken);
      }
      if (localStorage.getItem(TOKEN_KEY)) sessionStorage.removeItem(TOKEN_KEY);
      return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
    } catch (e) { return ""; }
  }
  function tokenRemembered() {
    try { return !!localStorage.getItem(TOKEN_KEY); } catch (e) { return false; }
  }
  function needToken(statusId) {
    if (token()) return true;
    say(statusId || "apStatus", "আগে ড্যাশবোর্ডে GitHub টোকেন বসান — টোকেন ছাড়া প্রকাশ করা যাবে না।");
    showTab("dash");
    var d = $("apTokenBox"); if (d) d.open = true;
    var i = $("apToken"); if (i) i.focus();
    return false;
  }

  // ---------- GitHub API ----------
  function gh(path, opts) {
    opts = opts || {};
    var headers = { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    var t = token(); if (t) headers.Authorization = "Bearer " + t;
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, { method: opts.method || "GET", headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) { var e = new Error(data.message || ("HTTP " + r.status)); e.status = r.status; throw e; }
        return data;
      });
    });
  }
  function ghError(e, what) {
    if (e.status === 401 || e.status === 403) return what + " হয়নি — টোকেন ভুল/মেয়াদ শেষ, অথবা টোকেনে এই repo-র Contents: Read and write অনুমতি নেই।";
    if (e.status === 404) return what + " হয়নি — ফাইল পাওয়া যায়নি অথবা টোকেনে এই repo বাছা হয়নি।";
    if (e.status === 409 || e.status === 422) return what + " হয়নি — ফাইলটা এর মধ্যে বদলে গেছে। আবার খুলে চেষ্টা করুন।";
    return what + " হয়নি — " + (e.message || "আবার চেষ্টা করুন।");
  }
  function getFile(path) {
    return gh(path + "?ref=" + BRANCH).then(function (d) {
      return { text: PE.b64decodeUtf8(d.content), sha: d.sha };
    });
  }
  function putFile(path, text, message, sha) {
    var body = { message: message, content: PE.b64encodeUtf8(text), branch: BRANCH };
    if (sha) body.sha = sha;
    return gh(path, { method: "PUT", body: body });
  }
  function putBinary(path, b64, message) {
    return gh(path, { method: "PUT", body: { message: message, content: b64, branch: BRANCH } });
  }
  function delFile(path, sha, message) {
    return gh(path, { method: "DELETE", body: { message: message, sha: sha, branch: BRANCH } });
  }
  // JSON তালিকা ফাইলে একটা আইটেম যোগ (content/*.json)
  function appendJson(path, item, message) {
    return getFile(path).catch(function (e) {
      if (e.status === 404) return { text: "[]", sha: "" };
      throw e;
    }).then(function (cur) {
      var arr;
      try { arr = JSON.parse(cur.text); if (!Array.isArray(arr)) arr = []; } catch (e) { arr = []; }
      arr.push(item);
      return putFile(path, JSON.stringify(arr, null, 1) + "\n", message, cur.sha || undefined)
        .then(function () { return arr.length; });
    });
  }

  // ---------- লগইন গেট (রোল যাচাইসহ) ----------
  var gateSeq = 0;
  function gate(user) {
    var login = $("apLogin"), panel = $("apPanel"), denied = $("apDenied"),
        checking = $("apChecking");
    if (!login) return;
    var seq = ++gateSeq;
    if (!user || !window.VRGAuth) {
      myRole = null;
      login.hidden = false; panel.hidden = true; denied.hidden = true;
      if (checking) checking.hidden = true;
      return;
    }
    login.hidden = true; panel.hidden = true; denied.hidden = true;
    if (checking) checking.hidden = false;
    VRGAuth.loadMyRole().then(function (r) {
      if (seq !== gateSeq) return; // এর মধ্যে লগইন অবস্থা বদলে গেছে
      if (checking) checking.hidden = true;
      if (r.role === "owner") {
        myRole = r.role;
        denied.hidden = true; panel.hidden = false;
        $("apWho").textContent = user.email;
        $("apRoleBadge").textContent = ROLE_LABEL[myRole] || myRole;
        initPanel();
        applyRoleUI();
      } else {
        myRole = null;
        panel.hidden = true; denied.hidden = false;
        $("apDeniedWho").textContent = user.email || "";
        $("apDeniedMsg").textContent =
          r.error === "email-not-verified"
            ? "মূল অ্যাডমিনের ইমেইল হলেও আগে ইমেইল যাচাই করতে হবে — যাচাইয়ের লিংক আপনার ইমেইলে গেছে। যাচাই না হলে প্যানেল খুলবে না।"
            : "এই অ্যাডমিন প্যানেলে শুধু মূল অ্যাডমিন ঢুকতে পারবেন। অন্য কোনো ইমেইল দিয়ে লগইন করলে প্যানেল খুলবে না — রোল (Admin / Moderator / Audit) দেওয়া থাকলেও নয়। সাধারণ ব্যবহারকারী হিসেবে সাইটের বাকি সব আগের মতোই ব্যবহার করতে পারবেন।";
      }
    });
  }
  // রোল অনুযায়ী ট্যাব/বাটন দেখানো-লুকানো
  function applyRoleUI() {
    document.querySelectorAll("[data-ap-tab]").forEach(function (b) {
      b.hidden = !tabAllowed(b.getAttribute("data-ap-tab"));
    });
    var newBtn = $("apNewPostBtn"); if (newBtn) newBtn.hidden = !canWrite();
    var tokenBox = $("apTokenBox"); if (tokenBox) tokenBox.hidden = !canWrite();
    var trashCard = $("apStatTrashCard"); if (trashCard) trashCard.hidden = !canDelete();
    var rolesSetup = $("apRolesSetup"); if (rolesSetup) rolesSetup.hidden = myRole !== "owner";
    // যে ট্যাবে আছি সেটা এই রোলে না থাকলে ড্যাশবোর্ডে ফেরত
    var current = document.querySelector("[data-ap-page]:not([hidden])");
    if (!current || !tabAllowed(current.getAttribute("data-ap-page"))) showTab("dash");
    renderDash();
  }

  // ---------- ট্যাব ----------
  function showTab(name) {
    if (myRole && !tabAllowed(name)) name = "dash";
    document.querySelectorAll("[data-ap-tab]").forEach(function (b) {
      b.classList.toggle("ap-tab-on", b.getAttribute("data-ap-tab") === name);
    });
    document.querySelectorAll("[data-ap-page]").forEach(function (p) {
      p.hidden = p.getAttribute("data-ap-page") !== name;
    });
    if (name === "posts") renderPosts();
    if (name === "trash") renderTrash();
    if (name === "views") renderViews();
    if (name === "downloads") renderDownloads();
    if (name === "roles") renderRoles();
    if (name === "tools" && window.VRGAdminTools) VRGAdminTools.render();
    if (name === "ratings" && window.VRGAdminRatings) VRGAdminRatings.render();
    if (name === "popups" && window.VRGAdminPopups) VRGAdminPopups.render();
    if (name === "travelers" && window.VRGAdminTravelers) VRGAdminTravelers.render();
  }

  // ---------- ড্যাশবোর্ড ----------
  function setStat(id, val) { var el = $(id); if (el) el.textContent = val; }
  function renderDash() {
    var posts = window.ADMIN_POSTS || [];
    var st = window.ADMIN_STATS || {};
    setStat("apStatPosts", bnNum(st.posts != null ? st.posts : posts.length));
    setStat("apStatGuides", st.districtGuides != null ? bnNum(st.districtGuides) : "—");
    setStat("apStatHotels", st.hotels != null ? bnNum(st.hotels) : "—");
    setStat("apStatBus", st.busRoutes != null ? bnNum(st.busRoutes) : "—");
    setStat("apStatStations", st.stations != null ? bnNum(st.stations) : "—");
    var cats = {};
    posts.forEach(function (p) { cats[p.category] = (cats[p.category] || 0) + 1; });
    $("apStatCats").textContent = Object.keys(cats).map(function (c) {
      var n = (c === "জেলা গাইড" && st.districtGuides != null) ? st.districtGuides : cats[c];
      return c + " " + bnNum(n);
    }).join(" · ");
    // সর্বশেষ ৫ পোস্ট (ADMIN_POSTS তারিখ অনুযায়ী সাজানো)
    $("apLatestPosts").innerHTML = posts.slice(0, 5).map(function (p) {
      return '<div class="ap-row"><div class="ap-row-main"><b>' + esc(p.title) + "</b>" +
        "<small>" + esc(p.category) + (p.district ? " · 📍 " + esc(p.district) : "") +
        " · " + esc(p.date || "") + "</small></div>" +
        '<div class="ap-row-btns">' +
        '<a class="ap-btn ap-btn-ghost" href="../posts/' + esc(p.slug) + '" target="_blank" rel="noopener">দেখুন</a>' +
        (canWrite() ? '<button type="button" class="ap-btn" data-ap-edit="' + esc(p.slug) + '">এডিট</button>' : "") +
        "</div></div>";
    }).join("") || '<p class="ap-empty">পোস্ট নেই।</p>';
    // ছবি ছাড়া পোস্টের সতর্কতা
    var coverless = st.coverless || [];
    $("apCoverWarn").hidden = !coverless.length;
    if (coverless.length) {
      $("apCoverWarnList").innerHTML = coverless.map(function (p) {
        return '<div class="ap-row"><div class="ap-row-main"><b>' + esc(p.title) + "</b>" +
          "<small>posts/" + esc(p.slug) + "</small></div>" +
          '<div class="ap-row-btns">' +
          '<a class="ap-btn ap-btn-ghost" href="../posts/' + esc(p.slug) + '" target="_blank" rel="noopener">দেখুন</a>' +
          (canWrite() ? '<button type="button" class="ap-btn" data-ap-edit="' + esc(p.slug) + '">ছবি বসান</button>' : "") +
          "</div></div>";
      }).join("");
    }
    $("apTokenState").textContent = token()
      ? (tokenRemembered()
        ? "✅ টোকেন এই ডিভাইসে সেভ আছে — ট্যাব/ব্রাউজার বন্ধ করলেও আবার বসাতে হবে না।"
        : "✅ টোকেন শুধু এই ট্যাবের সেশনে সেভ আছে (ট্যাব বন্ধ করলেই মুছে যাবে)।")
      : "এখনো টোকেন বসানো হয়নি — একবার বসিয়ে সেভ করলে এই ডিভাইসে মনে থাকবে।";
    if (window.VRGAuth && VRGAuth.loadAllUsers) {
      VRGAuth.loadAllUsers().then(function (users) {
        setStat("apStatUsers", bnNum(users.length));
      }).catch(function () { setStat("apStatUsers", "—"); });
    }
    if (window.VRGAuth && VRGAuth.loadViews) {
      VRGAuth.loadViews().then(function (views) {
        viewsData = views;
        var total = Object.keys(views).reduce(function (a, k) { return a + (Number(views[k]) || 0); }, 0);
        setStat("apStatViews", bnNum(total));
      }).catch(function () { setStat("apStatViews", "—"); });
    }
    if (window.VRGAuth && VRGAuth.loadPushCount) {
      VRGAuth.loadPushCount().then(function (n) {
        setStat("apStatPush", bnNum(n));
      }).catch(function () { setStat("apStatPush", "—"); });
    }
    if (window.VRGAuth && VRGAuth.loadDownloads) {
      VRGAuth.loadDownloads().then(function (dl) {
        var total = Object.keys(dl).reduce(function (a, k) { return a + (Number(dl[k]) || 0); }, 0);
        setStat("apStatDownloads", bnNum(total));
      }).catch(function () { setStat("apStatDownloads", "—"); });
    }
    // ট্র্যাশের সংখ্যা — Admin/মূল অ্যাডমিনের জন্য, GitHub টোকেন থাকলেই পড়া যায়
    if (!canDelete()) {
      setStat("apStatTrash", "—"); setStat("apStatTrashNote", "");
    } else if (token()) {
      setStat("apStatTrashNote", "");
      gh("content/trash?ref=" + BRANCH).then(function (items) {
        var mds = (Array.isArray(items) ? items : []).filter(function (i) { return /\.md$/.test(i.name); });
        setStat("apStatTrash", bnNum(mds.length));
      }).catch(function (e) {
        setStat("apStatTrash", e.status === 404 ? bnNum(0) : "—");
      });
    } else {
      setStat("apStatTrash", "—");
      setStat("apStatTrashNote", "টোকেন বসালে দেখাবে");
    }
  }

  // Scheduled/draft পোস্ট public JS-এ থাকে না (leak fix 2026-12-26);
  // token থাকলে GitHub থেকে frontmatter পড়ে তালিকায় যোগ হয়।
  var scheduledLoaded = false;
  function loadScheduledPosts() {
    if (scheduledLoaded || !token()) return;
    scheduledLoaded = true;
    var known = {};
    (window.ADMIN_POSTS || []).forEach(function (x) { known[x.slug] = 1; });
    gh("content/posts?ref=" + BRANCH).then(function (items) {
      var missing = (Array.isArray(items) ? items : [])
        .filter(function (i) { return /\.md$/.test(i.name) && !known[i.name.replace(/\.md$/, "")]; });
      return Promise.all(missing.map(function (i) {
        return getFile("content/posts/" + i.name).then(function (f) {
          var head = f.text.slice(0, 2000);
          function fm(k) { var m = head.match(new RegExp("^" + k + ":\\s*(.+)$", "m"));
            return m ? m[1].trim().replace(/^["']|["']$/g, "") : ""; }
          return { slug: i.name.replace(/\.md$/, ""), title: fm("title") || i.name,
            category: fm("category"), district: fm("district"),
            date: fm("date").slice(0, 10), draft: fm("draft"), published: fm("published") };
        }).catch(function () { return null; });
      }));
    }).then(function (extra) {
      extra = (extra || []).filter(Boolean);
      if (!extra.length) return;
      window.ADMIN_POSTS = extra.concat(window.ADMIN_POSTS || [])
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      renderDash(); renderPosts();
    }).catch(function () { scheduledLoaded = false; });
  }

  // ---------- পোস্ট তালিকা ----------
  function renderPosts() {
    loadScheduledPosts();
    var q = ($("apPostSearch").value || "").trim().toLowerCase();
    var cat = $("apPostCat").value, dist = $("apPostDist").value;
    var status = window.__apStatus || "";
    if (/ড্রাফট/.test(status)) status = "draft";
    else if (/শিডিউল/.test(status)) status = "schedule";
    else if (/লাইভ/.test(status)) status = "live";
    var nowF = PE.nowDhaka();
    var posts = (window.ADMIN_POSTS || []).filter(function (p) {
      var st = String(p.draft) === "true" ? "draft"
        : (p.published && p.published.slice(0, 16) > nowF ? "schedule" : "live");
      if (status && st !== status) return false;
      if (cat && p.category !== cat) return false;
      if (dist && p.district !== dist) return false;
      if (q && (p.title + " " + p.slug + " " + (p.district || "")).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    $("apPostCount").textContent = bnNum(posts.length) + "টি পোস্ট";
    var nowStr = PE.nowDhaka();
    $("apPostList").innerHTML = posts.slice(0, 300).map(function (p) {
      return '<div class="ap-row"><div class="ap-row-main"><b>' + esc(p.title) + "</b>" +
        '<small>' + esc(p.category) + (p.district ? " · 📍 " + esc(p.district) : "") +
        " · " + esc(p.date || "") + " · posts/" + esc(p.slug) + "</small>" +
        (String(p.draft) === "true"
          ? ' <span class="ap-status-badge ap-badge-draft">📝 ড্রাফট — লাইভ নয়</span>'
          : (p.published && p.published.slice(0, 16) > nowStr
            ? ' <span class="ap-status-badge ap-badge-schedule">🕐 শিডিউল — ' + esc(p.published.slice(0, 16).replace("T", " ")) + "-এর আগে লাইভ হবে না</span>"
            : "")) + "</div>" +
        '<div class="ap-row-btns">' +
        '<a class="ap-btn ap-btn-ghost" href="../posts/' + esc(p.slug) + '" target="_blank" rel="noopener">দেখুন</a>' +
        (canWrite() ? '<button type="button" class="ap-btn" data-ap-edit="' + esc(p.slug) + '">এডিট</button>' : "") +
        (canDelete() ? '<button type="button" class="ap-btn ap-btn-danger" data-ap-trash="' + esc(p.slug) +
        '" data-ap-title="' + esc(p.title) + '">ট্র্যাশে পাঠান</button>' : "") + "</div></div>";
    }).join("") || '<p class="ap-empty">কোনো পোস্ট মিলল না।</p>';
  }

  // ---------- এডিটর ----------
  function mode() {
    var r = document.querySelector('input[name="apMode"]:checked');
    return r ? r.value : "publish";
  }
  function setMode(m) {
    document.querySelectorAll('input[name="apMode"]').forEach(function (r) {
      r.checked = r.value === m;
    });
    syncModeUI();
  }
  var MODE_LABEL = { draft: "📝 ড্রাফট", schedule: "🕐 শিডিউল", publish: "🚀 এখনই প্রকাশ" };
  function syncModeUI() {
    var m = mode();
    document.querySelectorAll("[data-ap-mode-card]").forEach(function (c) {
      c.classList.toggle("ap-mode-on", c.getAttribute("data-ap-mode-card") === m);
    });
    $("apScheduleBox").hidden = m !== "schedule";
    var btn = $("apPublishBtn"), ed = !!(editing && editing.slug);
    btn.textContent = m === "draft" ? "📝 ড্রাফট সেভ করুন"
      : m === "schedule" ? "🕐 শিডিউল সেভ করুন"
      : ed ? "✅ আপডেট প্রকাশ করুন" : "🚀 এখনই প্রকাশ করুন";
    $("apModeNote").textContent = m === "draft" ? "ড্রাফট সাইটে লাইভ হবে না — পরে প্রকাশ করতে পারবেন।"
      : m === "schedule" ? "বেছে দেওয়া সময়ের আগে পোস্ট লাইভ হবে না।"
      : "সেভ করলেই লাইভ হবে (প্রায় ১ মিনিট)।";
  }
  function fields() {
    var m = mode();
    return {
      title: $("apTitle").value.trim(),
      slug: PE.slugify($("apSlug").value),
      category: $("apCategory").value,
      district: $("apDistrict").value,
      date: $("apDate").value,
      description: $("apDesc").value.trim(),
      cover: $("apCover").value.trim(),
      cover_credit: $("apCoverCredit").value.trim(),
      popular: $("apPopular").checked,
      mode: m,
      schedule_at: $("apScheduleAt").value,
      draft: m === "draft",
      published: m === "schedule" ? $("apScheduleAt").value : PE.nowDhaka(),
      body: $("apBody").value,
      title_en: $("apTitleEn").value.trim(),
      body_en: $("apBodyEn").value
    };
  }
  function fillEditor(f, slug, sha, skipAutosave) {
    $("apTitle").value = f.title || "";
    $("apSlug").value = slug || "";
    $("apSlug").readOnly = !!slug;
    $("apCategory").value = CATEGORIES.indexOf(f.category) !== -1 ? f.category : "ভ্রমণ টিপস";
    $("apDistrict").value = DISTRICTS.indexOf(f.district) !== -1 ? f.district : "";
    $("apDate").value = (f.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    $("apDesc").value = f.description || "";
    $("apCover").value = f.cover || "";
    $("apCoverCredit").value = f.cover_credit || "";
    $("apPopular").checked = String(f.popular) === "true";
    var m = f.mode || (String(f.draft) === "true" ? "draft"
      : (f.published && String(f.published).slice(0, 16) > PE.nowDhaka() ? "schedule" : "publish"));
    $("apScheduleAt").value = f.schedule_at ||
      (m === "schedule" ? String(f.published || "").slice(0, 16) : "");
    setMode(m);
    $("apBody").value = f.body || "";
    $("apTitleEn").value = f.title_en || "";
    $("apBodyEn").value = f.body_en || "";
    editing = { slug: slug || "", sha: sha || "", enSha: f.enSha || "" };
    $("apEditorHeading").textContent = slug ? "✏️ পোস্ট এডিট করুন" : "✍️ নতুন পোস্ট লিখুন";
    syncModeUI();
    resetChecklist(); renderPreview();
    if (!skipAutosave) autosave();
  }
  // প্রকাশ সফল হলে সব ঘর ফাঁকা করে নতুন পোস্টের জন্য তৈরি রাখা হয় —
  // শিরোনাম/slug/লেখা/কভার/ক্রেডিট/English/ছবি আপলোড/চেকলিস্ট/
  // অটোসেভ সব মুছে যায়, যাতে আগের পোস্ট ভুল করে আবার না যায়।
  function resetEditorForNewPost() {
    fillEditor({ category: "ভ্রমণ টিপস", date: PE.todayDhaka ? PE.todayDhaka() : "",
      mode: "publish" }, "", "", true);
    delete $("apSlug").dataset.touched;
    $("apCoverFile").value = "";
    $("apBodyFile").value = "";
    $("apBodyCredit").value = "";
    var en = $("apEnglishBox"); if (en) en.open = false;
    try { localStorage.removeItem("vrg-admin-draft"); } catch (e) {}
    $("apAutosave").textContent = "নতুন পোস্টের জন্য সব ঘর ফাঁকা করা হয়েছে।";
    renderPreview(); updateChecklist();
  }
  function renderPreview() {
    syncCoverPreview();
    var f = fields(), pv = $("apPreview");
    pv.innerHTML =
      (f.cover && PE.safeUrl(f.cover, true)
        ? '<img class="ap-pv-cover" src="' + esc(PE.safeUrl(f.cover, true)) + '" alt="' + esc(f.title || "কভার") + '" referrerpolicy="no-referrer">'
        : "") +
      "<h2>" + esc(f.title || "শিরোনাম এখানে আসবে") + "</h2>" +
      '<p class="ap-pv-meta">' + esc(f.category) + (f.district ? " · 📍 " + esc(f.district) : "") +
      " · " + esc(f.date) + " · " + MODE_LABEL[f.mode] +
      (f.mode === "schedule" && f.schedule_at ? " (" + esc(f.schedule_at.replace("T", " ")) + ")" : "") + "</p>" +
      (f.description ? "<p>" + esc(f.description) + "</p>" : "") +
      (f.cover_credit ? '<p class="ap-pv-credit">' + esc(f.cover_credit) + "</p>" : "") +
      (f.body.trim() ? PE.mdPreview(f.body) : '<p class="ap-empty">লেখা লিখলেই প্রিভিউ দেখাবে।</p>') +
      '<p class="ap-pv-url">ঠিকানা: posts/' + esc(f.slug || "…") + "</p>" +
      (PE.hasEnglish(f)
        ? '<div lang="en"><h2>' + esc(f.title_en || "English title") + "</h2>" +
          (f.body_en.trim() ? PE.mdPreview(f.body_en) : "") +
          '<p class="ap-pv-url">English page: en/posts/' + esc(f.slug || "…") + "</p></div>"
        : "");
  }
  function syncCoverPreview() {
    var box = $("apCoverPreview"), url = $("apCover").value.trim();
    var safe = url && PE.safeUrl(url, true);
    box.innerHTML = safe
      ? '<img src="' + esc(safe) + '" alt="কভার ছবি" referrerpolicy="no-referrer">'
      : "🖼️ কভার ছবি বসালে এখানে দেখা যাবে";
    $("apSlugPreview").textContent = PE.slugify($("apSlug").value) || "…";
  }
  var CHECK_IDS = ["apCheckFacts","apCheckCosts","apCheckWarnings","apCheckImage","apCheckDisclaimer","apCheckSocial","apCheckStyle"];
  function resetChecklist() {
    CHECK_IDS.forEach(function (id) { $(id).checked = false; });
    updateChecklist();
  }
  function updateChecklist() {
    var f = fields();
    var checked = CHECK_IDS.filter(function (id) { return $(id).checked; });
    // post-editor-এর CHECKLIST আইডি আলাদা — সংখ্যা দিয়ে মিলিয়ে দেখা
    var st = PE.checklistState(PE.CHECKLIST.slice(0, checked.length), f.mode === "draft");
    $("apCheckCount").textContent = "(" + bnNum(checked.length) + "/" + bnNum(CHECK_IDS.length) + " টিক)";
    var h = PE.checklistHints(f), notes = [];
    notes.push(h.disclaimer ? "✓ ডিসক্লেইমার আছে" : "⚠ ডিসক্লেইমার নেই");
    notes.push(h.social ? "✓ FB+YT লিংক আছে" : "⚠ FB+YT লিংক নেই");
    notes.push(h.headings >= 2 ? "✓ হেডিং আছে" : "⚠ হেডিং কম");
    notes.push(h.approx ? "✓ আনুমানিক ভাষা আছে" : "⚠ আনুমানিক ভাষা নেই");
    notes.push(h.coverCredit ? "✓ কভার ক্রেডিট ঠিক" : "⚠ কভার ক্রেডিট নেই");
    notes.push(h.brand ? "✓ ব্লগের নাম আছে" : "⚠ ব্লগের নাম নেই");
    $("apCheckHint").textContent = "অটো-ইঙ্গিত: " + notes.join(" · ");
    var btn = $("apPublishBtn");
    if (!btn.dataset.busy) btn.disabled = !st.ok;
    return st;
  }
  function autosave() {
    try {
      localStorage.setItem("vrg-admin-draft", JSON.stringify(fields()));
      $("apAutosave").textContent = "ড্রাফট এই ব্রাউজারে অটোসেভ হয়েছে।";
    } catch (e) {}
  }
  // ইংরেজি ঘর ভরা থাকলে content/posts-en/<slug>.md সেভ হয় (build-এ
  // en/posts/<slug> পেজ তৈরি হয়); দুটো ঘরই ফাঁকা করে দিলে আগের
  // ইংরেজি ফাইল মুছে যায়।
  function syncEnglish(f) {
    var path = "content/posts-en/" + f.slug + ".md";
    if (PE.hasEnglish(f)) {
      var put = function (sha) {
        return putFile(path, PE.buildEnglishMarkdown(f),
          (sha ? "English version edit: " : "English version: ") + f.title_en, sha);
      };
      var start = editing.enSha ? put(editing.enSha)
        : getFile(path).then(function (cur) { return put(cur.sha); },
            function (e) { if (e.status === 404) return put(""); throw e; });
      return start.then(function (res) {
        editing.enSha = (res.content && res.content.sha) || "";
        return true;
      });
    }
    if (editing.enSha) {
      return delFile(path, editing.enSha, "English version removed: " + f.slug)
        .then(function () { editing.enSha = ""; return false; },
              function (e) { if (e.status === 404) { editing.enSha = ""; return false; } throw e; });
    }
    return Promise.resolve(false);
  }
  function publish(ev) {
    ev.preventDefault();
    if (!canWrite()) { say("apStatus", "আপনার রোলে পোস্ট প্রকাশ করা যাবে না।"); return; }
    var f = fields();
    if (!f.title) { say("apStatus", "শিরোনাম লিখুন।"); return; }
    if (!f.slug) { say("apStatus", "ইংরেজি ঠিকানা (slug) লিখুন — যেমন: new-place-guide"); return; }
    if (!f.body.trim()) { say("apStatus", "মূল লেখা লিখুন।"); return; }
    if (PE.hasEnglish(f) && (!f.title_en || !f.body_en.trim())) {
      say("apStatus", "ইংরেজি সংস্করণ দিতে হলে English title ও English content — দুটোই লিখুন। না দিতে চাইলে দুটো ঘরই ফাঁকা রাখুন।");
      $(f.title_en ? "apBodyEn" : "apTitleEn").focus(); return;
    }
    if (f.cover && !PE.safeUrl(f.cover, true)) { say("apStatus", "কভার ছবির ঠিকানা ঠিক নয়।"); return; }
    if (f.cover && !f.cover_credit) { say("apStatus", "কভার ছবির ক্রেডিট বাধ্যতামূলক — লেখক/লাইসেন্স লিখুন।"); $("apCoverCredit").focus(); return; }
    if (f.mode === "schedule") {
      if (!f.schedule_at) { say("apStatus", "শিডিউলের তারিখ-সময় বেছে দিন।"); $("apScheduleAt").focus(); return; }
      if (f.schedule_at <= PE.nowDhaka()) {
        say("apStatus", "শিডিউলের সময় ভবিষ্যতের হতে হবে — এখনই লাইভ করতে চাইলে “এখনই প্রকাশ” বেছে নিন।");
        $("apScheduleAt").focus(); return;
      }
      f.date = f.schedule_at.slice(0, 10);
      f.published = f.schedule_at;
    }
    var st = updateChecklist();
    if (!st.ok) { say("apStatus", "প্রকাশের আগে ক্রস-চেক চেকলিস্টের সবগুলোতে টিক দিন।"); return; }
    if (!needToken("apStatus")) return;
    var btn = $("apPublishBtn"); btn.dataset.busy = "1"; btn.disabled = true;
    say("apStatus", f.mode === "draft" ? "ড্রাফট সেভ করা হচ্ছে…"
      : f.mode === "schedule" ? "শিডিউল সেভ করা হচ্ছে…" : "প্রকাশ করা হচ্ছে…");
    var path = "content/posts/" + f.slug + ".md";
    var put = function (sha) { return putFile(path, PE.buildMarkdown(f), (sha ? "পোস্ট এডিট: " : "নতুন পোস্ট: ") + f.title, sha); };
    var start = (editing.slug === f.slug && editing.sha) ? put(editing.sha)
      : getFile(path).then(function (cur) {
          if (!window.confirm("এই ঠিকানায় আগেই পোস্ট আছে। ওটার ওপরেই বসাবেন?")) {
            var e = new Error("cancel"); e.cancel = true; throw e;
          }
          return put(cur.sha);
        }, function (e) { if (e.status === 404) return put(""); throw e; });
    start.then(function (res) {
      editing.slug = f.slug; editing.sha = (res.content && res.content.sha) || "";
      return syncEnglish(f);
    }).then(function (enSaved) {
      if (f.mode === "publish") {
        // প্রকাশ হয়ে গেছে — ঘর ফাঁকা করে নতুন পোস্টের জন্য তৈরি
        resetEditorForNewPost();
      } else {
        $("apSlug").readOnly = true;
        try { localStorage.removeItem("vrg-admin-draft"); } catch (e) {}
        resetChecklist();
      }
      say("apStatus", f.mode === "draft"
        ? "✅ ড্রাফট সেভ হয়েছে — সাইটে লাইভ হয়নি। পোস্ট তালিকা থেকে পরে এডিট করে প্রকাশ করতে পারবেন।"
        : f.mode === "schedule"
        ? "✅ শিডিউল সেভ হয়েছে — " + f.schedule_at.replace("T", " ") +
          "-এর আগে পোস্ট লাইভ হবে না। সময় পার হওয়ার পর সাইট একবার rebuild হলেই লাইভ হবে (নতুন আপলোড/পোস্টে অটো হয়; না হলে GitHub Actions থেকে Build একবার চালান)।"
        : "✅ প্রকাশ হয়েছে! সাইট তৈরি হতে প্রায় ১ মিনিট লাগবে — posts/" + f.slug +
          (enSaved ? " · English: en/posts/" + f.slug : "") +
          " · নতুন পোস্টের জন্য সব ঘর ফাঁকা করা হয়েছে।", true);
    }).catch(function (e) {
      say("apStatus", e.cancel ? "বাতিল করা হয়েছে — অন্য ঠিকানা দিন।" : ghError(e, "প্রকাশ"));
    }).then(function () { delete btn.dataset.busy; updateChecklist(); });
  }
  function editPost(slug) {
    showTab("editor");
    say("apStatus", "পোস্ট লোড হচ্ছে…");
    getFile("content/posts/" + slug + ".md").then(function (cur) {
      var f = PE.parseMarkdown(cur.text);
      return getFile("content/posts-en/" + slug + ".md").then(function (en) {
        var em = PE.parseMarkdown(en.text);
        f.title_en = em.title || ""; f.body_en = em.body || ""; f.enSha = en.sha;
        return { f: f, sha: cur.sha };
      }, function (e) {
        if (e.status === 404) return { f: f, sha: cur.sha };
        throw e;
      });
    }).then(function (r) {
      fillEditor(r.f, slug, r.sha);
      say("apStatus", "✅ পোস্ট খোলা হয়েছে।", true);
    }).catch(function (e) { say("apStatus", ghError(e, "পোস্ট খোলা")); });
  }
  // টুলবার: লেখার ঘরে Markdown বসানো
  function wrapSelection(before, after, placeholder) {
    var ta = $("apBody"), s = ta.selectionStart, e = ta.selectionEnd;
    var sel = ta.value.slice(s, e) || placeholder;
    ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
    ta.focus();
    ta.setSelectionRange(s + before.length, s + before.length + sel.length);
    renderPreview(); updateChecklist(); autosave();
  }
  function linePrefix(prefix) {
    var ta = $("apBody"), s = ta.selectionStart;
    var ls = ta.value.lastIndexOf("\n", s - 1) + 1;
    ta.value = ta.value.slice(0, ls) + prefix + ta.value.slice(ls);
    ta.focus(); renderPreview(); updateChecklist(); autosave();
  }

  // ---------- ছবি আপলোড ----------
  function uploadImage(file, credit, statusId, done) {
    if (!file) { say(statusId, "ছবি বেছে নিন।"); return; }
    if (!String(credit || "").trim()) { say(statusId, "ছবির ক্রেডিট বাধ্যতামূলক — লেখক/লাইসেন্স লিখুন।"); return; }
    if (!needToken(statusId)) return;
    say(statusId, "ছবি ছোট করে আপলোড করা হচ্ছে…");
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var maxW = 1200, scale = Math.min(1, maxW / img.naturalWidth);
      var cv = document.createElement("canvas");
      cv.width = Math.round(img.naturalWidth * scale);
      cv.height = Math.round(img.naturalHeight * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      var dataUrl = cv.toDataURL("image/jpeg", 0.82);
      var b64 = dataUrl.split(",")[1];
      if (b64.length > 900000) { say(statusId, "ছবিটা অনেক বড় — ছোট ছবি দিন।"); return; }
      var name = (PE.slugify(file.name.replace(/\.[^.]+$/, "")) || "photo") + "-" + Date.now().toString(36) + ".jpg";
      var path = "images/uploads/" + name;
      putBinary(path, b64, "ছবি আপলোড: " + name).then(function () {
        say(statusId, "✅ ছবি আপলোড হয়েছে: " + path + " (সাইটে আসতে ~১ মিনিট)", true);
        done("../" + path, name);
      }).catch(function (e) { say(statusId, ghError(e, "ছবি আপলোড")); });
    };
    img.onerror = function () { say(statusId, "ছবিটা পড়া যায়নি — JPG/PNG/WebP দিন।"); };
    img.src = url;
  }

  // ---------- ট্র্যাশ (৩০ দিন) ----------
  function trashPost(slug, title) {
    if (!canDelete()) { say("apStatus", "আপনার রোলে পোস্ট মুছা যাবে না।"); return; }
    if (!window.confirm("“" + (title || slug) + "” ট্র্যাশে পাঠাবেন? ৩০ দিনের মধ্যে ফেরত আনা যাবে, তারপর নিজে নিজে মুছে যাবে।")) return;
    if (!needToken("apStatus")) return;
    say("apStatus", "ট্র্যাশে পাঠানো হচ্ছে…");
    getFile("content/posts/" + slug + ".md").then(function (cur) {
      var meta = PE.parseMarkdown(cur.text);
      meta.trashed = new Date().toISOString().slice(0, 10);
      meta.draft = "true";
      var body = meta.body; delete meta.body;
      var lines = ["---"];
      Object.keys(meta).forEach(function (k) {
        lines.push(k + ": " + (/^(date|published|popular|draft|trashed)$/.test(k) ? meta[k] : JSON.stringify(String(meta[k]))));
      });
      lines.push("---", "", body, "");
      return putFile("content/trash/" + slug + ".md", lines.join("\n"), "ট্র্যাশে পাঠানো: " + (title || slug))
        .then(function () { return delFile("content/posts/" + slug + ".md", cur.sha, "পোস্ট ট্র্যাশে: " + (title || slug)); });
    }).then(function () {
      say("apStatus", "✅ ট্র্যাশে গেছে। সাইট আপডেট হতে ~১ মিনিট লাগবে।", true);
      window.ADMIN_POSTS = (window.ADMIN_POSTS || []).filter(function (p) { return p.slug !== slug; });
      renderPosts(); renderDash();
    }).catch(function (e) { say("apStatus", ghError(e, "ট্র্যাশে পাঠানো")); });
  }
  function renderTrash() {
    var box = $("apTrashList");
    if (!token()) { box.innerHTML = '<p class="ap-empty">ট্র্যাশ দেখতে ড্যাশবোর্ডে GitHub টোকেন বসান।</p>'; return; }
    box.innerHTML = '<p class="ap-empty">লোড হচ্ছে…</p>';
    gh("content/trash?ref=" + BRANCH).then(function (items) {
      var mds = (Array.isArray(items) ? items : []).filter(function (i) { return /\.md$/.test(i.name); });
      if (!mds.length) { box.innerHTML = '<p class="ap-empty">ট্র্যাশ খালি।</p>'; return null; }
      return Promise.all(mds.map(function (i) {
        var slug = i.name.replace(/\.md$/, "");
        return getFile("content/trash/" + i.name).then(function (cur) {
          var meta = PE.parseMarkdown(cur.text);
          var t = Date.parse(meta.trashed || "");
          var ageDays = isNaN(t) ? 0 : Math.floor((Date.now() - t) / 86400000);
          if (ageDays > 30) {
            // ৩০ দিন পার — অটো মুছে ফেলা (প্যানেল খুললেই)
            return delFile("content/trash/" + i.name, cur.sha, "ট্র্যাশ ৩০ দিন পার, অটো মুছা: " + slug)
              .then(function () { return null; }).catch(function () { return null; });
          }
          return { slug: slug, name: i.name, title: meta.title || slug, left: Math.max(0, 30 - ageDays) };
        }).catch(function () { return { slug: slug, name: i.name, title: slug, left: null }; });
      })).then(function (rows) {
        rows = rows.filter(Boolean);
        if (!rows.length) { box.innerHTML = '<p class="ap-empty">ট্র্যাশ খালি।</p>'; return; }
        box.innerHTML = rows.map(function (r) {
          return '<div class="ap-row"><div class="ap-row-main"><b>' + esc(r.title) + "</b><small>content/trash/" + esc(r.name) +
            (r.left == null ? "" : " · আর " + bnNum(r.left) + " দিন পর অটো মুছবে") + "</small></div>" +
            '<div class="ap-row-btns"><button type="button" class="ap-btn" data-ap-restore="' + esc(r.slug) + '">ফেরত আনুন</button>' +
            '<button type="button" class="ap-btn ap-btn-danger" data-ap-purge="' + esc(r.slug) + '">এখনই মুছুন</button></div></div>';
        }).join("");
      });
    }).catch(function (e) {
      box.innerHTML = '<p class="ap-empty">' + esc(e.status === 404 ? "ট্র্যাশ খালি।" : ghError(e, "ট্র্যাশ দেখা")) + "</p>";
    });
  }
  function restorePost(slug) {
    if (!canDelete()) { say("apTrashStatus", "আপনার রোলে এটা করা যাবে না।"); return; }
    if (!needToken("apTrashStatus")) return;
    say("apTrashStatus", "ফেরত আনা হচ্ছে…");
    getFile("content/trash/" + slug + ".md").then(function (cur) {
      var meta = PE.parseMarkdown(cur.text);
      delete meta.trashed; meta.draft = "false";
      var body = meta.body; delete meta.body;
      var f = { title: meta.title || slug, category: meta.category, district: meta.district,
        date: meta.date, description: meta.description, cover: meta.cover,
        cover_credit: meta.cover_credit, popular: String(meta.popular) === "true",
        draft: false, body: body };
      return putFile("content/posts/" + slug + ".md", PE.buildMarkdown(f), "ট্র্যাশ থেকে ফেরত: " + slug)
        .then(function () { return delFile("content/trash/" + slug + ".md", cur.sha, "ট্র্যাশ থেকে সরানো: " + slug); });
    }).then(function () {
      say("apTrashStatus", "✅ ফেরত এসেছে — সাইটে আসতে ~১ মিনিট।", true); renderTrash();
    }).catch(function (e) { say("apTrashStatus", ghError(e, "ফেরত আনা")); });
  }
  function purgePost(slug) {
    if (!canDelete()) { say("apTrashStatus", "আপনার রোলে মুছা যাবে না।"); return; }
    if (!window.confirm("“" + slug + "” একেবারে মুছে ফেলবেন? আর ফেরত আনা যাবে না।")) return;
    if (!needToken("apTrashStatus")) return;
    getFile("content/trash/" + slug + ".md").then(function (cur) {
      return delFile("content/trash/" + slug + ".md", cur.sha, "ট্র্যাশ থেকে মুছা: " + slug);
    }).then(function () {
      return getFile("content/posts-en/" + slug + ".md").then(function (en) {
        return delFile("content/posts-en/" + slug + ".md", en.sha, "English version removed: " + slug);
      }, function () { return null; }).catch(function () { return null; });
    }).then(function () {
      say("apTrashStatus", "✅ মুছে ফেলা হয়েছে।", true); renderTrash();
    }).catch(function (e) { say("apTrashStatus", ghError(e, "মুছা")); });
  }

  // ---------- ভিউ ----------
  var viewRows = null; // সর্বশেষ লোড করা ভিউ তালিকা (সার্চে আবার লোড নয়)
  function bnPct(part, total) {
    if (!total) return bnNum(0) + "%";
    var p = Math.round((part / total) * 1000) / 10;
    return bnNum(p % 1 ? p.toFixed(1) : String(p)) + "%";
  }
  function setViewStat(id, text) { var el = $(id); if (el) el.textContent = text; }
  function drawViewList() {
    var box = $("apViewsList");
    if (!viewRows) return;
    var q = (($("apViewSearch") || {}).value || "").trim().toLowerCase();
    var rows = viewRows.filter(function (r) {
      if (!q) return true;
      return (r.title + " " + r.slug + " " + r.category + " " + r.district).toLowerCase().indexOf(q) !== -1;
    });
    if (!viewRows.length) {
      box.innerHTML = '<p class="ap-empty">' + (viewPeriod.kind === "all" ? "এখনো ভিউ জমেনি। Firestore Rules Publish করা না থাকলে ভিউ গুনবে না — ড্যাশবোর্ডের নোট দেখুন।" : "এই সময়ে দৈনিক ভিউ রেকর্ড নেই। দৈনিক রেকর্ড চালু হওয়ার আগের ভিউ তারিখের রিপোর্টে আসবে না — “সব সময়”তে মোট সংখ্যা দেখুন।") + "</p>";
      return;
    }
    if (!rows.length) {
      box.innerHTML = '<p class="ap-empty">এই খোঁজে ভিউ পাওয়া কোনো পোস্ট মিলল না।</p>';
      return;
    }
    var total = viewRows.reduce(function (a, r) { return a + r.count; }, 0);
    var max = viewRows[0].count || 1;
    box.innerHTML =
      (q ? '<p class="ap-note">খোঁজে মিলেছে ' + bnNum(rows.length) + "টি পোস্ট।</p>" : "") +
      rows.slice(0, 100).map(function (r) {
        var meta = [r.category, r.district].filter(Boolean).join(" · ");
        return '<div class="ap-view-row">' +
          '<span class="ap-view-rank">' + bnNum(r.rank) + "</span>" +
          '<div class="ap-view-main"><b>' + esc(r.title) + "</b>" +
          "<small>" + esc(meta ? meta + " · " : "") + "posts/" + esc(r.slug) +
          ' · <a href="../posts/' + esc(r.slug) + '" target="_blank" rel="noopener">দেখুন</a></small>' +
          '<div class="ap-bar"><i style="width:' + Math.max(3, Math.round((r.count / max) * 100)) + '%"></i></div></div>' +
          '<div class="ap-view-num"><b>' + bnNum(r.count) + "</b><small>মোটের " + bnPct(r.count, total) + "</small></div>" +
          "</div>";
      }).join("") +
      (rows.length > 100 ? '<p class="ap-note">প্রথম ১০০টি দেখানো হচ্ছে — বাকিগুলো সার্চে খুঁজুন।</p>' : "");
  }
  function drawViewCats(posts, bySlug, total) {
    var box = $("apViewCats");
    var cats = {};
    posts.forEach(function (p) {
      var c = p.category || "অন্যান্য";
      if (!cats[c]) cats[c] = { name: c, views: 0, viewed: 0, posts: 0 };
      cats[c].posts++;
      var n = bySlug[p.slug] || 0;
      if (n > 0) { cats[c].views += n; cats[c].viewed++; }
    });
    // তালিকার বাইরের slug (মুছা/নাম বদলানো পোস্ট) আলাদা করে সৎভাবে
    var known = {};
    posts.forEach(function (p) { known[p.slug] = true; });
    var outside = 0, outsidePosts = 0;
    Object.keys(bySlug).forEach(function (s) {
      if (!known[s] && bySlug[s] > 0) { outside += bySlug[s]; outsidePosts++; }
    });
    var list = Object.keys(cats).map(function (k) { return cats[k]; })
      .sort(function (a, b) { return b.views - a.views; });
    if (outside > 0) list.push({ name: "তালিকার বাইরে (মুছা/বদলানো পোস্ট)", views: outside, viewed: outsidePosts, posts: outsidePosts });
    var max = list.reduce(function (a, c) { return Math.max(a, c.views); }, 0) || 1;
    box.innerHTML = list.map(function (c) {
      return '<div class="ap-cat-row"><div class="ap-cat-head"><b>' + esc(c.name) + "</b>" +
        "<span><b>" + bnNum(c.views) + "</b> ভিউ · মোটের " + bnPct(c.views, total) + "</span></div>" +
        "<small>ভিউ পেয়েছে " + bnNum(c.viewed) + "/" + bnNum(c.posts) + "টি পোস্ট</small>" +
        '<div class="ap-bar"><i style="width:' + (c.views ? Math.max(3, Math.round((c.views / max) * 100)) : 0) + '%"></i></div></div>';
    }).join("");
  }
  // তারিখের রিপোর্ট: সব সময় = মোট সংখ্যা (views), বাকি = দৈনিক রেকর্ড (viewsDaily)
  var viewPeriod = { kind: "all", from: "", to: "", label: "সব সময় (মোট ভিউ)" };
  function dhakaToday() {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka",
        year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function addDays(iso, n) {
    var d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function periodRange(kind) {
    var today = dhakaToday();
    if (kind === "today") return { from: today, to: today, label: "আজ (" + today + ")" };
    if (kind === "week") {
      var dow = new Date(today + "T12:00:00Z").getUTCDay(); // রবিবার থেকে সপ্তাহ
      var from = addDays(today, -dow);
      return { from: from, to: today, label: "এই সপ্তাহ (" + from + " থেকে " + today + ")" };
    }
    if (kind === "month") {
      var f = today.slice(0, 8) + "01";
      return { from: f, to: today, label: "এই মাস (" + f + " থেকে " + today + ")" };
    }
    return null;
  }
  function setPeriod(kind, from, to) {
    document.querySelectorAll("[data-ap-period]").forEach(function (b) {
      b.classList.toggle("ap-tab-on", b.getAttribute("data-ap-period") === kind);
    });
    $("apCustomRange").hidden = kind !== "custom";
    if (kind === "all") {
      viewPeriod = { kind: "all", from: "", to: "", label: "সব সময় (মোট ভিউ)" };
    } else if (kind === "custom") {
      viewPeriod = { kind: "custom", from: from || "", to: to || "",
        label: "তারিখ: " + (from || "…") + " থেকে " + (to || "…") };
    } else {
      var r = periodRange(kind);
      viewPeriod = { kind: kind, from: r.from, to: r.to, label: r.label };
    }
    renderViews();
  }
  var lastReport = null; // PDF-এর জন্য সর্বশেষ রিপোর্টের তথ্য
  function drawViews(views) {
    var posts = window.ADMIN_POSTS || [];
    var info = {};
    posts.forEach(function (p) { info[p.slug] = p; });
    var bySlug = {};
    Object.keys(views).forEach(function (s) { bySlug[s] = Number(views[s]) || 0; });
    viewRows = Object.keys(bySlug)
      .filter(function (s) { return bySlug[s] > 0; })
      .map(function (s) {
        var p = info[s] || {};
        return { slug: s, count: bySlug[s], title: p.title || s,
          category: p.category || "", district: p.district || "" };
      })
      .sort(function (a, b) { return b.count - a.count; });
    viewRows.forEach(function (r, i) { r.rank = i + 1; });
    var total = viewRows.reduce(function (a, r) { return a + r.count; }, 0);
    var viewedKnown = posts.filter(function (p) { return (bySlug[p.slug] || 0) > 0; }).length;
    var noView = posts.length - viewedKnown;
    setViewStat("apViewTotal", bnNum(total));
    setViewStat("apViewPosts", bnNum(viewRows.length));
    setViewStat("apViewPostsNote", "মোট " + bnNum(posts.length) + "টি পোস্টের মধ্যে");
    setViewStat("apViewAvg", viewRows.length ? bnNum(Math.round((total / viewRows.length) * 10) / 10) : "—");
    setViewStat("apViewNone", bnNum(noView));
    setViewStat("apViewNoneNote", posts.length ? "মোট পোস্টের " + bnPct(noView, posts.length) : "");
    setViewStat("apViewUpdated", "রিপোর্ট: " + viewPeriod.label +
      " · সর্বশেষ হালনাগাদ: এইমাত্র · হিসাব Firestore থেকে লাইভ পড়া।");
    lastReport = { label: viewPeriod.label, total: total, rows: viewRows.slice(),
      postsTotal: posts.length, viewed: viewRows.length, noView: noView,
      bySlug: bySlug, posts: posts };
    drawViewList();
    drawViewCats(posts, bySlug, total);
  }
  function renderViews() {
    var box = $("apViewsList");
    if (!window.VRGAuth || !VRGAuth.loadViews) {
      box.innerHTML = '<p class="ap-empty">ভিউ পাওয়া যাচ্ছে না।</p>';
      $("apViewCats").innerHTML = '<p class="ap-empty">ভিউ পাওয়া যাচ্ছে না।</p>';
      return;
    }
    box.innerHTML = '<p class="ap-empty">লোড হচ্ছে…</p>';
    $("apViewCats").innerHTML = '<p class="ap-empty">লোড হচ্ছে…</p>';
    if (VRGAuth.loadAllUsers) {
      VRGAuth.loadAllUsers().then(function (users) {
        setViewStat("apViewUsers", bnNum(users.length));
      }).catch(function () { setViewStat("apViewUsers", "—"); });
    }
    if (VRGAuth.loadPushCount) {
      VRGAuth.loadPushCount().then(function (n) {
        setViewStat("apViewPush", bnNum(n));
      }).catch(function () { setViewStat("apViewPush", "—"); });
    }
    var load = viewPeriod.kind === "all"
      ? VRGAuth.loadViews().then(function (v) { viewsData = v; return v; })
      : VRGAuth.loadViewsDaily(viewPeriod.from, viewPeriod.to);
    load.then(drawViews).catch(function (e) {
      viewRows = null; lastReport = null;
      ["apViewTotal", "apViewPosts", "apViewAvg", "apViewNone"].forEach(function (id) { setViewStat(id, "—"); });
      setViewStat("apViewUpdated", "");
      var msg = e && e.message === "bad-range"
        ? "তারিখ ঠিক করে বাছুন — শুরুর তারিখ শেষের তারিখের আগে হতে হবে।"
        : "ভিউ পড়া যায়নি — Firestore Rules Publish করা হয়েছে কিনা দেখুন (ড্যাশবোর্ডের নোট)। তারিখের রিপোর্টের জন্য নতুন Rules লাগবেই।";
      box.innerHTML = '<p class="ap-empty">' + esc(msg) + "</p>";
      $("apViewCats").innerHTML = '<p class="ap-empty">ভিউ পড়া যায়নি।</p>';
    });
  }
  // ---------- কার্ড দেখা ও ডাউনলোডের হিসাব ----------
  // downloads/{cardId} + downloadsDaily (ডাউনলোড) আর cardViews/{cardId}
  // + cardViewsDaily (কতজন দেখেছেন) — দুটোই auth.js গোনে।
  // ছুটির ক্যালেন্ডার রঙ/ফরম্যাট অনুযায়ী আলাদা কার্ড; বাকি কার্ড ফাইলের
  // নাম অনুযায়ী। এখানে শুধু পড়া হয় — সংখ্যা বদলানো যায় না।
  var DL_CAL_THEMES = [
    { id: "blue", label: "নীল", sw: "#0d47a1" },
    { id: "green", label: "সবুজ", sw: "#00695c" },
    { id: "maroon", label: "মেরুন", sw: "#880e4f" },
    { id: "purple", label: "বেগুনি", sw: "#4527a0" },
    { id: "bw", label: "সাদা-কালো", sw: "#111111" }
  ];
  var DL_KNOWN = {
    "amar-vromon-grade": "আমার ভ্রমণ গ্রেড কার্ড",
    "vromon-ar-golpo-card": "কার্ড (পোস্টার/স্মার্ট টুল)",
    "vromonargolpo-photo": "ফটোকার্ড ছবি",
    "location-tag": "লোকেশন ট্যাগ কার্ড",
    "photo-contest": "ছবি প্রতিযোগিতার কার্ড",
    "vromon-trip": "ট্রিপ ক্যালেন্ডার ফাইল (.ics)"
  };
  function dlCardLabel(cardId) {
    var m = /^holiday-calendar-2027-(blue|green|maroon|purple|bw)-(png|pdf)$/.exec(cardId);
    if (m) {
      var t = DL_CAL_THEMES.filter(function (x) { return x.id === m[1]; })[0];
      return "ছুটির ক্যালেন্ডার ২০২৭ — " + (t ? t.label : m[1]) + " (" + m[2].toUpperCase() + ")";
    }
    if (DL_KNOWN[cardId]) return DL_KNOWN[cardId];
    return cardId.replace(/-/g, " ");
  }
  var dlRows = null;
  var dlPeriod = { kind: "all", from: "", to: "", label: "সব সময় (মোট ডাউনলোড)" };
  function setDlPeriod(kind, from, to) {
    document.querySelectorAll("[data-ap-dl-period]").forEach(function (b) {
      b.classList.toggle("ap-tab-on", b.getAttribute("data-ap-dl-period") === kind);
    });
    $("apDlCustomRange").hidden = kind !== "custom";
    if (kind === "all") {
      dlPeriod = { kind: "all", from: "", to: "", label: "সব সময় (মোট ডাউনলোড)" };
    } else if (kind === "custom") {
      dlPeriod = { kind: "custom", from: from || "", to: to || "",
        label: "তারিখ: " + (from || "…") + " থেকে " + (to || "…") };
    } else {
      var r = periodRange(kind);
      dlPeriod = { kind: kind, from: r.from, to: r.to, label: r.label };
    }
    renderDownloads();
  }
  function drawDlCalendar(byCard, byView) {
    var box = $("apDlCalendar");
    byView = byView || {};
    var rows = DL_CAL_THEMES.map(function (t) {
      var png = byCard["holiday-calendar-2027-" + t.id + "-png"] || 0;
      var pdf = byCard["holiday-calendar-2027-" + t.id + "-pdf"] || 0;
      var views = byView["holiday-calendar-2027-" + t.id] || 0;
      return { theme: t, png: png, pdf: pdf, total: png + pdf, views: views };
    });
    var calTotal = rows.reduce(function (a, r) { return a + r.total; }, 0);
    var calViews = byView["holiday-calendar-2027"] || 0;
    var max = rows.reduce(function (a, r) { return Math.max(a, r.total); }, 0) || 1;
    setViewStat("apDlCalTotal", bnNum(calTotal));
    setViewStat("apDlViews", bnNum(calViews));
    box.innerHTML = rows.map(function (r) {
      return '<div class="ap-cat-row"><div class="ap-cat-head"><b>' +
        '<i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' +
        r.theme.sw + ';margin-right:6px"></i>' + esc(r.theme.label) + "</b>" +
        "<span>👀 <b>" + bnNum(r.views) + "</b> দেখেছেন · ⬇️ <b>" + bnNum(r.total) + "</b> ডাউনলোড" +
        (calTotal ? " · ক্যালেন্ডারের মোটের " + bnPct(r.total, calTotal) : "") + "</span></div>" +
        "<small>PNG " + bnNum(r.png) + " · PDF " + bnNum(r.pdf) +
        (r.views ? " · দেখার পর ডাউনলোড " + bnPct(r.total, r.views) : "") + "</small>" +
        '<div class="ap-bar"><i style="width:' +
        (r.total ? Math.max(3, Math.round((r.total / max) * 100)) : 0) + '%"></i></div></div>';
    }).join("") +
      ((calTotal || calViews) ? "" : '<p class="ap-empty">এই সময়ে ক্যালেন্ডার দেখা/ডাউনলোডের হিসাব এখনো জমেনি। Firestore Rules Publish করা না থাকলে হিসাব জমবে না — উপরের নোট দেখুন।</p>');
  }
  function drawDlList() {
    var box = $("apDlList");
    if (!dlRows) return;
    var q = (($("apDlSearch") || {}).value || "").trim().toLowerCase();
    var rows = dlRows.filter(function (r) {
      if (!q) return true;
      return (r.label + " " + r.card).toLowerCase().indexOf(q) !== -1;
    });
    if (!dlRows.length) {
      box.innerHTML = '<p class="ap-empty">' + (dlPeriod.kind === "all"
        ? "এখনো ডাউনলোডের হিসাব জমেনি। Firestore Rules Publish করা না থাকলে হিসাব জমবে না — উপরের নোট দেখুন।"
        : "এই সময়ে দৈনিক ডাউনলোড রেকর্ড নেই। হিসাব চালু হওয়ার আগের ডাউনলোড তারিখের রিপোর্টে আসবে না — “সব সময়”তে মোট সংখ্যা দেখুন।") + "</p>";
      return;
    }
    if (!rows.length) {
      box.innerHTML = '<p class="ap-empty">এই খোঁজে কোনো কার্ড মিলল না।</p>';
      return;
    }
    var total = dlRows.reduce(function (a, r) { return a + r.count; }, 0);
    var max = dlRows[0].count || 1;
    box.innerHTML =
      (q ? '<p class="ap-note">খোঁজে মিলেছে ' + bnNum(rows.length) + "টি কার্ড।</p>" : "") +
      rows.slice(0, 100).map(function (r) {
        return '<div class="ap-view-row">' +
          '<span class="ap-view-rank">' + bnNum(r.rank) + "</span>" +
          '<div class="ap-view-main"><b>' + esc(r.label) + "</b>" +
          "<small>" + esc(r.card) + (function () {
            var m = /^holiday-calendar-2027-(blue|green|maroon|purple|bw)-(png|pdf)$/.exec(r.card);
            var v = m ? (dlViews["holiday-calendar-2027-" + m[1]] || 0) : (dlViews[r.card] || 0);
            return v ? " · 👀 " + bnNum(v) + " জন এই রঙ দেখেছেন" : "";
          })() + "</small>" +
          '<div class="ap-bar"><i style="width:' + Math.max(3, Math.round((r.count / max) * 100)) + '%"></i></div></div>' +
          '<div class="ap-view-num"><b>' + bnNum(r.count) + "</b><small>মোটের " + bnPct(r.count, total) + "</small></div>" +
          "</div>";
      }).join("") +
      (rows.length > 100 ? '<p class="ap-note">প্রথম ১০০টি দেখানো হচ্ছে — বাকিগুলো সার্চে খুঁজুন।</p>' : "");
  }
  var dlViews = {};
  function drawDownloads(byCard, byView) {
    dlViews = byView || {};
    var clean = {};
    Object.keys(byCard || {}).forEach(function (k) { clean[k] = Number(byCard[k]) || 0; });
    dlRows = Object.keys(clean)
      .filter(function (k) { return clean[k] > 0; })
      .map(function (k) { return { card: k, count: clean[k], label: dlCardLabel(k) }; })
      .sort(function (a, b) { return b.count - a.count; });
    dlRows.forEach(function (r, i) { r.rank = i + 1; });
    var total = dlRows.reduce(function (a, r) { return a + r.count; }, 0);
    setViewStat("apDlTotal", bnNum(total));
    setViewStat("apDlCards", bnNum(dlRows.length));
    setViewStat("apDlTop", dlRows.length ? bnNum(dlRows[0].count) : "—");
    setViewStat("apDlTopNote", dlRows.length ? dlRows[0].label : "");
    setViewStat("apDlUpdated", "রিপোর্ট: " + dlPeriod.label +
      " · সর্বশেষ হালনাগাদ: এইমাত্র · হিসাব Firestore থেকে লাইভ পড়া।");
    drawDlCalendar(clean, dlViews);
    drawDlList();
  }
  function renderDownloads() {
    var box = $("apDlList");
    if (!box) return;
    if (!window.VRGAuth || !VRGAuth.loadDownloads) {
      box.innerHTML = '<p class="ap-empty">ডাউনলোডের হিসাব পাওয়া যাচ্ছে না।</p>';
      $("apDlCalendar").innerHTML = '<p class="ap-empty">ডাউনলোডের হিসাব পাওয়া যাচ্ছে না।</p>';
      return;
    }
    box.innerHTML = '<p class="ap-empty">লোড হচ্ছে…</p>';
    $("apDlCalendar").innerHTML = '<p class="ap-empty">লোড হচ্ছে…</p>';
    var loadDl = dlPeriod.kind === "all"
      ? VRGAuth.loadDownloads()
      : VRGAuth.loadDownloadsDaily(dlPeriod.from, dlPeriod.to);
    var loadVw = !VRGAuth.loadCardViews ? Promise.resolve({})
      : (dlPeriod.kind === "all"
        ? VRGAuth.loadCardViews()
        : VRGAuth.loadCardViewsDaily(dlPeriod.from, dlPeriod.to));
    Promise.allSettled([loadDl, loadVw]).then(function (res) {
      if (res[0].status !== "fulfilled") throw res[0].reason;
      // ভিউ পড়া না গেলে (Rules Publish বাকি) ডাউনলোডের হিসাব তবু দেখাবে
      drawDownloads(res[0].value, res[1].status === "fulfilled" ? res[1].value : {});
    }).catch(function (e) {
      dlRows = null;
      ["apDlTotal", "apDlCards", "apDlTop", "apDlCalTotal", "apDlViews"].forEach(function (id) { setViewStat(id, "—"); });
      setViewStat("apDlTopNote", "");
      setViewStat("apDlUpdated", "");
      var msg = e && e.message === "bad-range"
        ? "তারিখ ঠিক করে বাছুন — শুরুর তারিখ শেষের তারিখের আগে হতে হবে।"
        : "ডাউনলোডের হিসাব পড়া যায়নি — Firestore Rules Publish করা হয়েছে কিনা দেখুন (উপরের নোট)। তারিখের রিপোর্টের জন্য নতুন Rules লাগবেই।";
      box.innerHTML = '<p class="ap-empty">' + esc(msg) + "</p>";
      $("apDlCalendar").innerHTML = '<p class="ap-empty">ডাউনলোডের হিসাব পড়া যায়নি।</p>';
    });
  }

  // PDF ডাউনলোড: ব্রাউজারের print → "PDF হিসেবে সেভ" (আলাদা লাইব্রেরি নয়,
  // সাইট ধীর হবে না)। Audit রোলও পারবে।
  function downloadPdf() {
    if (!lastReport) { say("apStatus", "আগে রিপোর্ট লোড হতে দিন, তারপর PDF নামান।"); return; }
    var r = lastReport;
    var cats = {};
    r.posts.forEach(function (p) {
      var c = p.category || "অন্যান্য";
      if (!cats[c]) cats[c] = { name: c, views: 0, viewed: 0, posts: 0 };
      cats[c].posts++;
      var n = r.bySlug[p.slug] || 0;
      if (n > 0) { cats[c].views += n; cats[c].viewed++; }
    });
    var catList = Object.keys(cats).map(function (k) { return cats[k]; })
      .sort(function (a, b) { return b.views - a.views; });
    $("apPrintReport").innerHTML =
      "<h1>ভ্রমণ আর গল্প — ভিউ রিপোর্ট</h1>" +
      '<p class="pr-meta">রিপোর্টের সময়: ' + esc(r.label) +
      "<br>তৈরি: " + esc(dhakaToday()) + " · তৈরি করেছেন: " + esc(($("apWho") || {}).textContent || "") +
      " (" + esc(ROLE_LABEL[myRole] || "") + ")" +
      "<br>ভিউ আনুমানিক (একই ব্রাউজারে দিনে একবার গোনা)। তারিখের রিপোর্ট দৈনিক রেকর্ড থেকে — " +
      "দৈনিক রেকর্ড চালু হওয়ার আগের ভিউ তারিখে ভাগ করা নেই, সেগুলো শুধু মোট সংখ্যায় আছে। " +
      "সঠিক হিসাব GA4-তে।</p>" +
      '<div class="pr-stats">' +
      "<div><b>" + bnNum(r.total) + "</b>মোট আনুমানিক ভিউ</div>" +
      "<div><b>" + bnNum(r.viewed) + "</b>ভিউ পাওয়া পোস্ট (মোট " + bnNum(r.postsTotal) + "টির মধ্যে)</div>" +
      "<div><b>" + bnNum(r.noView) + "</b>ভিউ নেই এমন পোস্ট</div></div>" +
      "<h2>সবচেয়ে বেশি দেখা পোস্ট</h2>" +
      (r.rows.length
        ? "<table><tr><th>#</th><th>পোস্ট</th><th>ক্যাটাগরি · জেলা</th><th>ভিউ</th><th>মোটের %</th></tr>" +
          r.rows.slice(0, 100).map(function (x) {
            return "<tr><td>" + bnNum(x.rank) + "</td><td>" + esc(x.title) +
              "<br><small>posts/" + esc(x.slug) + "</small></td><td>" +
              esc([x.category, x.district].filter(Boolean).join(" · ")) + "</td><td>" +
              bnNum(x.count) + "</td><td>" + bnPct(x.count, r.total) + "</td></tr>";
          }).join("") + "</table>"
        : "<p>এই সময়ে কোনো ভিউ রেকর্ড নেই।</p>") +
      "<h2>ক্যাটাগরি অনুযায়ী ভিউ</h2>" +
      "<table><tr><th>ক্যাটাগরি</th><th>ভিউ</th><th>মোটের %</th><th>ভিউ পাওয়া পোস্ট</th></tr>" +
      catList.map(function (c) {
        return "<tr><td>" + esc(c.name) + "</td><td>" + bnNum(c.views) + "</td><td>" +
          bnPct(c.views, r.total) + "</td><td>" + bnNum(c.viewed) + "/" + bnNum(c.posts) + "</td></tr>";
      }).join("") + "</table>";
    var oldTitle = document.title;
    document.title = "vromon-ar-golpo-view-report-" + dhakaToday();
    window.print();
    setTimeout(function () { document.title = oldTitle; }, 500);
  }

  // ---------- রোল / টিম (শুধু মূল অ্যাডমিন) ----------
  function roleError(e, what) {
    if (e && e.code === "permission-denied") {
      return what + " হয়নি — Firestore Rules Publish করা হয়নি। Firebase Console → Firestore Database → Rules-এ নতুন firestore.rules বসিয়ে Publish করুন, তারপর আবার চেষ্টা করুন।";
    }
    if (e && e.message === "owner-protected") return "মূল অ্যাডমিনের রোল বদলানো/সরানো যাবে না — তিনি সবসময় Admin।";
    if (e && e.message === "bad-email") return "ইমেইল ঠিক করে লিখুন।";
    return what + " হয়নি — আবার চেষ্টা করুন।";
  }
  function renderRoles() {
    var box = $("apRoleList");
    if (myRole !== "owner") { box.innerHTML = '<p class="ap-empty">রোল শুধু মূল অ্যাডমিনই দেখতে/বদলাতে পারেন।</p>'; return; }
    box.innerHTML = '<p class="ap-empty">লোড হচ্ছে…</p>';
    var ownerRow = '<div class="ap-row"><div class="ap-row-main"><b>' +
      esc((VRGAuth.user() || {}).email || "মূল অ্যাডমিন") + "</b><small>মূল অ্যাডমিন — সবসময় Admin, সরানো/নামানো যাবে না</small></div>" +
      '<span class="ap-role-badge">👑 মূল অ্যাডমিন</span></div>';
    VRGAuth.listRoles().then(function (roles) {
      if (!roles.length) {
        box.innerHTML = ownerRow +
          '<p class="ap-empty">আর কাউকে রোল দেওয়া হয়নি। ওপরে ইমেইল দিয়ে যোগ করুন।</p>';
        return;
      }
      box.innerHTML = ownerRow + roles.map(function (r) {
        var opts = ["admin", "moderator", "audit"].map(function (x) {
          return '<option value="' + x + '"' + (r.role === x ? " selected" : "") + ">" +
            esc(ROLE_LABEL[x]) + "</option>";
        }).join("");
        return '<div class="ap-row"><div class="ap-row-main"><b>' + esc(r.email) + "</b>" +
          "<small>বর্তমান রোল: " + esc(ROLE_LABEL[r.role] || r.role || "অজানা") + "</small></div>" +
          '<div class="ap-row-btns">' +
          '<select class="ap-role-sel" data-ap-role-sel="' + esc(r.email) + '" aria-label="রোল বদলান">' + opts + "</select>" +
          '<button type="button" class="ap-btn ap-btn-danger" data-ap-role-remove="' + esc(r.email) + '">সরান</button>' +
          "</div></div>";
      }).join("");
    }).catch(function (e) {
      box.innerHTML = ownerRow + '<p class="ap-empty">' + esc(roleError(e, "রোলের তালিকা পড়া")) + "</p>";
    });
  }
  function roleSubmit(ev) {
    ev.preventDefault();
    if (myRole !== "owner") { say("apRoleStatus", "রোল শুধু মূল অ্যাডমিনই দিতে পারেন।"); return; }
    var email = $("apRoleEmail").value.trim().toLowerCase();
    var role = $("apRoleSelect").value;
    say("apRoleStatus", "রোল দেওয়া হচ্ছে…");
    VRGAuth.setRole(email, role).then(function () {
      say("apRoleStatus", "✅ " + email + "-কে " + (ROLE_LABEL[role] || role) +
        " রোল রেকর্ড করা হয়েছে। মনে রাখুন: এখন রোল থাকলেও তিনি প্যানেলে ঢুকতে পারবেন না — প্যানেল শুধু মূল অ্যাডমিনের জন্য।", true);
      $("apRoleEmail").value = "";
      renderRoles();
    }).catch(function (e) { say("apRoleStatus", roleError(e, "রোল দেওয়া")); });
  }

  // ---------- হোটেল / কাউন্টার / স্টেশন ফর্ম ----------
  function hotelSubmit(ev) {
    ev.preventDefault();
    if (!canWrite()) { say("apHotelStatus", "আপনার রোলে এটা যোগ করা যাবে না।"); return; }
    var item = {
      name: $("apHotelName").value.trim(),
      district: $("apHotelDistrict").value,
      area: $("apHotelArea").value.trim(),
      address: $("apHotelAddress").value.trim(),
      phone: $("apHotelPhone").value.trim(),
      rent: $("apHotelRent").value.trim(),
      star: $("apHotelStar").value,
      note: $("apHotelNote").value.trim(),
      added: new Date().toISOString().slice(0, 10)
    };
    if (!item.name || !item.district) { say("apHotelStatus", "হোটেলের নাম ও জেলা লাগবে।"); return; }
    if (!needToken("apHotelStatus")) return;
    say("apHotelStatus", "যোগ করা হচ্ছে…");
    appendJson("content/hotels-extra.json", item, "হোটেল যোগ: " + item.name).then(function () {
      say("apHotelStatus", "✅ হোটেল যোগ হয়েছে — হোটেল সেকশন, জেলার হোটেল পোস্ট ও সার্চে অটো যাবে (~১ মিনিট)।", true);
      ev.target.reset();
    }).catch(function (e) { say("apHotelStatus", ghError(e, "হোটেল যোগ")); });
  }
  function counterStopRow() {
    var row = document.createElement("div");
    row.className = "ap-stop-row";
    row.innerHTML =
      '<div><label>মাঝের জায়গা / কাউন্টার</label><input class="ap-stop-place" placeholder="যেমন: মাগুরা"></div>' +
      '<div><label>কাউন্টারের ঠিকানা (ঐচ্ছিক)</label><input class="ap-stop-address"></div>' +
      '<div><label>কাউন্টারের নম্বর (ঐচ্ছিক)</label><input class="ap-stop-phone" inputmode="tel"></div>' +
      '<button class="ap-btn ap-btn-danger" type="button">বাদ দিন</button>';
    row.querySelector("button").addEventListener("click", function () { row.remove(); });
    return row;
  }
  function resetCounterStops() {
    var box = $("apCounterStops"); if (!box) return;
    box.innerHTML = ""; box.appendChild(counterStopRow());
  }
  function counterStops() {
    return Array.prototype.map.call(document.querySelectorAll("#apCounterStops .ap-stop-row"), function (row) {
      return {
        place: row.querySelector(".ap-stop-place").value.trim(),
        counter_address: row.querySelector(".ap-stop-address").value.trim(),
        phone: row.querySelector(".ap-stop-phone").value.trim()
      };
    }).filter(function (x) { return x.place; });
  }
  function counterSubmit(ev) {
    ev.preventDefault();
    if (!canWrite()) { say("apCounterStatus", "আপনার রোলে এটা যোগ করা যাবে না।"); return; }
    var item = {
      route_from: $("apCounterFrom").value.trim(),
      route_to: $("apCounterTo").value.trim(),
      route_stops: counterStops(),
      operator: $("apCounterOperator").value.trim(),
      area: $("apCounterArea").value.trim(),
      counter_name: $("apCounterName").value.trim(),
      counter_address: $("apCounterAddress").value.trim(),
      phone: $("apCounterPhone").value.trim(),
      added: new Date().toISOString().slice(0, 10)
    };
    if (!item.route_from || !item.route_to || !item.operator) {
      say("apCounterStatus", "রুট (কোথা থেকে–কোথায়) ও গাড়ির নাম লাগবে।"); return;
    }
    if (!needToken("apCounterStatus")) return;
    say("apCounterStatus", "যোগ করা হচ্ছে…");
    appendJson("content/counters.json", item, "কাউন্টার/রুট যোগ: " + item.operator + " " + item.route_from + "–" + item.route_to)
      .then(function () {
        say("apCounterStatus", "✅ যোগ হয়েছে — বাস সেকশন ও সার্চে অটো যাবে, এলাকার নাম সার্চেও আসবে (~১ মিনিট)।", true);
        ev.target.reset(); resetCounterStops();
      }).catch(function (e) { say("apCounterStatus", ghError(e, "কাউন্টার যোগ")); });
  }
  function stationSubmit(ev) {
    ev.preventDefault();
    if (!canWrite()) { say("apStationStatus", "আপনার রোলে এটা যোগ করা যাবে না।"); return; }
    var item = {
      name: $("apStationName").value.trim(),
      district: $("apStationDistrict").value,
      code: $("apStationCode").value.trim().toUpperCase(),
      added: new Date().toISOString().slice(0, 10)
    };
    if (!item.name) { say("apStationStatus", "স্টেশনের নাম লাগবে।"); return; }
    if (!needToken("apStationStatus")) return;
    say("apStationStatus", "যোগ করা হচ্ছে…");
    appendJson("content/stations-extra.json", item, "ট্রেন স্টেশন যোগ: " + item.name).then(function () {
      say("apStationStatus", "✅ স্টেশন যোগ হয়েছে — ট্রেন সার্চে অটো আসবে (~১ মিনিট)।", true);
      ev.target.reset();
    }).catch(function (e) { say("apStationStatus", ghError(e, "স্টেশন যোগ")); });
  }

  // ---------- শুরু ----------
  var inited = false;
  function fillSelect(id, items, firstLabel) {
    var el = $(id); if (!el || el.options.length) return;
    el.innerHTML = '<option value="">' + esc(firstLabel) + "</option>" +
      items.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + "</option>"; }).join("");
  }
  function initPanel() {
    if (inited) { renderDash(); return; }
    inited = true;
    fillSelect("apDistrict", DISTRICTS, "জেলা বাছুন (ঐচ্ছিক)");
    fillSelect("apPostDist", DISTRICTS, "সব জেলা");
    fillSelect("apHotelDistrict", DISTRICTS, "জেলা বাছুন");
    fillSelect("apStationDistrict", DISTRICTS, "জেলা বাছুন (ঐচ্ছিক)");
    var catSel = $("apCategory");
    catSel.innerHTML = CATEGORIES.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + "</option>"; }).join("");
    var postCat = $("apPostCat");
    postCat.innerHTML = '<option value="">সব ক্যাটাগরি</option>' +
      CATEGORIES.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + "</option>"; }).join("");

    document.querySelectorAll("[data-ap-tab]").forEach(function (b) {
      b.addEventListener("click", function () { showTab(b.getAttribute("data-ap-tab")); });
    });
    $("apSignOut").addEventListener("click", function () { VRGAuth.signOut(); });
    var tokenCreateBtn = $("apTokenCreate");
    if (tokenCreateBtn) tokenCreateBtn.addEventListener("click", function () {
      var url = "https://github.com/settings/personal-access-tokens/new";
      var w = Math.min(980, (window.screen && screen.availWidth) || 980);
      var h = Math.min(820, (window.screen && screen.availHeight) || 820);
      var left = Math.max(0, ((window.screen && screen.availWidth) || w) / 2 - w / 2);
      var top = Math.max(0, ((window.screen && screen.availHeight) || h) / 2 - h / 2);
      var pop = window.open(url, "vrg-github-token",
        "popup=yes,width=" + w + ",height=" + h + ",left=" + left + ",top=" + top);
      if (pop) {
        pop.focus();
        say("apStatus", "ছোট popup উইন্ডোতে GitHub খুলেছে — টোকেন বানিয়ে কপি করে popup বন্ধ করুন, তারপর এখানে টোকেনটা বসান।", true);
      } else {
        window.open(url, "_blank", "noopener");
        say("apStatus", "popup আটকে গেছে, তাই নতুন ট্যাবে GitHub খুললাম — টোকেন বানিয়ে কপি করে এই ট্যাবে ফিরে এসে বসান।");
      }
    });
    $("apTokenSave").addEventListener("click", function () {
      var v = $("apToken").value.trim();
      if (!v) { say("apStatus", "টোকেনটা বসান।"); return; }
      var rememberBox = $("apTokenRemember");
      var remember = !rememberBox || rememberBox.checked;
      try {
        if (remember) {
          localStorage.setItem(TOKEN_KEY, v);
          sessionStorage.removeItem(TOKEN_KEY);
        } else {
          sessionStorage.setItem(TOKEN_KEY, v);
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch (e) {}
      $("apToken").value = ""; renderDash();
      say("apStatus", remember
        ? "✅ টোকেন এই ডিভাইসে সেভ হয়েছে — ট্যাব/ব্রাউজার বন্ধ করলেও আবার বসাতে হবে না।"
        : "✅ টোকেন শুধু এই ট্যাবের সেশনে সেভ হয়েছে।", true);
    });
    $("apTokenRemove").addEventListener("click", function () {
      try { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      renderDash(); say("apStatus", "টোকেন মুছে ফেলা হয়েছে।");
    });
    $("apViewSearch").addEventListener("input", drawViewList);
    $("apViewRefresh").addEventListener("click", renderViews);
    document.querySelectorAll("[data-ap-period]").forEach(function (b) {
      b.addEventListener("click", function () {
        var kind = b.getAttribute("data-ap-period");
        if (kind === "custom") {
          document.querySelectorAll("[data-ap-period]").forEach(function (x) {
            x.classList.toggle("ap-tab-on", x === b);
          });
          $("apCustomRange").hidden = false;
          if (!$("apFromDate").value) $("apFromDate").value = addDays(dhakaToday(), -6);
          if (!$("apToDate").value) $("apToDate").value = dhakaToday();
          return;
        }
        setPeriod(kind);
      });
    });
    $("apCustomGo").addEventListener("click", function () {
      setPeriod("custom", $("apFromDate").value, $("apToDate").value);
    });
    $("apPdfBtn").addEventListener("click", downloadPdf);
    document.querySelectorAll("[data-ap-dl-period]").forEach(function (b) {
      b.addEventListener("click", function () {
        var kind = b.getAttribute("data-ap-dl-period");
        if (kind === "custom") {
          document.querySelectorAll("[data-ap-dl-period]").forEach(function (x) {
            x.classList.toggle("ap-tab-on", x === b);
          });
          $("apDlCustomRange").hidden = false;
          if (!$("apDlFromDate").value) $("apDlFromDate").value = addDays(dhakaToday(), -6);
          if (!$("apDlToDate").value) $("apDlToDate").value = dhakaToday();
          return;
        }
        setDlPeriod(kind);
      });
    });
    $("apDlCustomGo").addEventListener("click", function () {
      setDlPeriod("custom", $("apDlFromDate").value, $("apDlToDate").value);
    });
    $("apDlSearch").addEventListener("input", drawDlList);
    $("apDlRefresh").addEventListener("click", renderDownloads);
    $("apRoleForm").addEventListener("submit", roleSubmit);
    $("apRoleRefresh").addEventListener("click", renderRoles);
    document.addEventListener("change", function (ev) {
      var sel = ev.target.closest && ev.target.closest("[data-ap-role-sel]");
      if (!sel) return;
      var email = sel.getAttribute("data-ap-role-sel"), role = sel.value;
      say("apRoleStatus", "রোল বদলানো হচ্ছে…");
      VRGAuth.setRole(email, role).then(function () {
        say("apRoleStatus", "✅ " + email + "-এর রোল এখন " + (ROLE_LABEL[role] || role) + "।", true);
        renderRoles();
      }).catch(function (e) { say("apRoleStatus", roleError(e, "রোল বদলানো")); renderRoles(); });
    });
    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest && ev.target.closest("[data-ap-role-remove]");
      if (!btn) return;
      var email = btn.getAttribute("data-ap-role-remove");
      if (!window.confirm(email + "-এর রোল রেকর্ড সরিয়ে ফেলবেন?")) return;
      say("apRoleStatus", "সরানো হচ্ছে…");
      VRGAuth.removeRole(email).then(function () {
        say("apRoleStatus", "✅ " + email + "-এর রোল সরানো হয়েছে।", true);
        renderRoles();
      }).catch(function (e) { say("apRoleStatus", roleError(e, "রোল সরানো")); });
    });
    $("apPostSearch").addEventListener("input", renderPosts);
    $("apPostCat").addEventListener("change", renderPosts);
    $("apPostDist").addEventListener("change", renderPosts);
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-ap-status]");
      if (!b) return;
      window.__apStatus = b.getAttribute("data-ap-status") || "";
      document.querySelectorAll("[data-ap-status]").forEach(function (x) {
        x.classList.toggle("ap-btn-ghost", x !== b);
      });
      renderPosts();
    });
    $("apNewPostBtn").addEventListener("click", function () {
      fillEditor({ category: "ভ্রমণ টিপস", body: PE.STARTER_BODY }, "", "");
      showTab("editor"); $("apTitle").focus();
    });
    document.addEventListener("click", function (ev) {
      var t = ev.target.closest && ev.target.closest("[data-ap-edit],[data-ap-trash],[data-ap-restore],[data-ap-purge],[data-ap-goto]");
      if (!t) return;
      if (t.hasAttribute("data-ap-goto")) { showTab(t.getAttribute("data-ap-goto")); return; }
      if (t.hasAttribute("data-ap-edit")) editPost(t.getAttribute("data-ap-edit"));
      else if (t.hasAttribute("data-ap-trash")) trashPost(t.getAttribute("data-ap-trash"), t.getAttribute("data-ap-title"));
      else if (t.hasAttribute("data-ap-restore")) restorePost(t.getAttribute("data-ap-restore"));
      else if (t.hasAttribute("data-ap-purge")) purgePost(t.getAttribute("data-ap-purge"));
    });
    // এডিটর ইনপুট
    $("apTitle").addEventListener("input", function () {
      if (!editing.slug && !$("apSlug").dataset.touched) {
        var s = PE.slugify($("apTitle").value);
        if (s) $("apSlug").value = s;
      }
      renderPreview(); updateChecklist(); autosave();
    });
    $("apSlug").addEventListener("input", function () { $("apSlug").dataset.touched = "1"; renderPreview(); autosave(); });
    document.querySelectorAll('input[name="apMode"]').forEach(function (r) {
      r.addEventListener("change", function () { syncModeUI(); renderPreview(); updateChecklist(); autosave(); });
    });
    ["apCategory","apDistrict","apDate","apDesc","apCover","apCoverCredit","apPopular","apScheduleAt","apBody","apTitleEn","apBodyEn"]
      .forEach(function (id) {
        $(id).addEventListener("input", function () { renderPreview(); updateChecklist(); autosave(); });
        $(id).addEventListener("change", function () { renderPreview(); updateChecklist(); autosave(); });
      });
    CHECK_IDS.forEach(function (id) { $(id).addEventListener("change", updateChecklist); });
    $("apEditorForm").addEventListener("submit", publish);
    // টুলবার
    var tools = {
      bold: function () { wrapSelection("**", "**", "গুরুত্বপূর্ণ লেখা"); },
      italic: function () { wrapSelection("*", "*", "লেখা"); },
      h2: function () { linePrefix("## "); },
      h3: function () { linePrefix("### "); },
      list: function () { linePrefix("- "); },
      quote: function () { linePrefix("> "); },
      link: function () {
        var url = window.prompt("লিংকের ঠিকানা (https://…):", "https://");
        if (url) wrapSelection("[", "](" + url.trim() + ")", "লিংকের লেখা");
      },
      table: function () { wrapSelection("\n| খাত | আনুমানিক খরচ |\n|---|---|\n| ", " | প্রায় ৳ |\n", "যাতায়াত"); }
    };
    document.querySelectorAll("[data-ap-tool]").forEach(function (b) {
      b.addEventListener("click", function () { tools[b.getAttribute("data-ap-tool")](); });
    });
    // ছবি আপলোড: কভার ও লেখার ভেতরে
    $("apCoverUploadBtn").addEventListener("click", function () {
      uploadImage($("apCoverFile").files[0], $("apCoverCredit").value, "apStatus", function (path) {
        $("apCover").value = path.replace(/^\.\.\//, "");
        renderPreview(); updateChecklist(); autosave();
      });
    });
    $("apBodyUploadBtn").addEventListener("click", function () {
      var credit = $("apBodyCredit").value;
      uploadImage($("apBodyFile").files[0], credit, "apStatus", function (path) {
        wrapSelection("\n![" + credit.trim() + "](", ")\n", path.replace(/^\.\.\//, ""));
      });
    });
    $("apHotelForm").addEventListener("submit", hotelSubmit);
    $("apCounterForm").addEventListener("submit", counterSubmit);
    resetCounterStops();
    $("apCounterStopAdd").addEventListener("click", function () {
      $("apCounterStops").appendChild(counterStopRow());
    });
    $("apStationForm").addEventListener("submit", stationSubmit);
    // অটোসেভ ড্রাফট ফেরত
    var restored = false;
    try {
      var draft = JSON.parse(localStorage.getItem("vrg-admin-draft") || "null");
      if (draft && (draft.title || draft.body)) {
        fillEditor(draft, "", ""); restored = true;
        $("apAutosave").textContent = "আগের অটোসেভ ড্রাফট ফেরত আনা হয়েছে।";
      }
    } catch (e) {}
    if (!restored) fillEditor({ category: "ভ্রমণ টিপস" }, "", "");
    renderDash();
  }

  function init() {
    var form = $("apLoginForm");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      say("apLoginStatus", "লগইন হচ্ছে…");
      VRGAuth.signInEmail($("apEmail").value, $("apPassword").value)
        .then(function () { say("apLoginStatus", ""); })
        .catch(function () { say("apLoginStatus", "লগইন হয়নি — ইমেইল/পাসওয়ার্ড মিলিয়ে দেখুন।"); });
    });
    $("apGoogleBtn").addEventListener("click", function () {
      say("apLoginStatus", "Google লগইন খুলছে…");
      VRGAuth.signIn(function () {
        say("apLoginStatus", "popup আটকে গেছে — Google-এর পেজে নিয়ে যাচ্ছি, সেখানে অ্যাকাউন্ট বেছে নিলেই এখানে ফিরে আসবেন…");
      }).catch(function (e) {
        say("apLoginStatus", VRGAuth.googleErrorMessage(e));
      });
    });
    // redirect থেকে ফিরে error হলে আসল কারণটা লগইন পেজেই দেখানো হয়
    if (VRGAuth.onAuthError) VRGAuth.onAuthError(function (err) {
      say("apLoginStatus", err.message);
    });
    // পাসওয়ার্ড বদলানো/যোগ করা (প্যানেলের ভেতরে)
    var pwForm = $("apPasswordForm");
    if (pwForm) {
      var refreshPw = function () {
        var hasPw = VRGAuth.hasPasswordProvider();
        var curRow = $("apCurrentPasswordRow");
        if (curRow) curRow.hidden = !hasPw;
        var noteEl = $("apPasswordNote");
        if (noteEl) noteEl.textContent = hasPw
          ? "বর্তমান পাসওয়ার্ড দিয়ে যাচাই করে নতুন পাসওয়ার্ড বসবে। বর্তমান পাসওয়ার্ড মনে না থাকলে নিচে ইমেইলে লিংক পাঠান — লিংক থেকে নিজে নতুন পাসওয়ার্ড বসাতে পারবেন।"
          : "আপনি Google দিয়ে ঢুকেছেন, এই অ্যাকাউন্টে এখনো পাসওয়ার্ড নেই। এখানে পাসওয়ার্ড বসালে পরে একই ইমেইল ও এই পাসওয়ার্ড দিয়েও অ্যাডমিনে লগইন করতে পারবেন।";
        var btn = $("apPasswordBtn");
        if (btn) btn.textContent = hasPw ? "নতুন পাসওয়ার্ড বসান" : "পাসওয়ার্ড যোগ করুন";
      };
      VRGAuth.onUser(refreshPw);
      pwForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var cur = $("apCurrentPassword").value, np = $("apNewPassword").value,
            np2 = $("apNewPassword2").value;
        if (VRGAuth.hasPasswordProvider() && !cur) { say("apPasswordStatus", "বর্তমান পাসওয়ার্ড লিখুন।"); return; }
        if (np.length < 6) { say("apPasswordStatus", "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।"); return; }
        if (np !== np2) { say("apPasswordStatus", "দুইবার লেখা নতুন পাসওয়ার্ড মেলেনি — আবার লিখুন।"); return; }
        $("apPasswordBtn").disabled = true;
        VRGAuth.changePassword(cur, np).then(function () {
          say("apPasswordStatus", "✅ পাসওয়ার্ড বসানো হয়েছে — এখন থেকে এই ইমেইল ও নতুন পাসওয়ার্ড দিয়েও লগইন করতে পারবেন।", true);
          pwForm.reset(); refreshPw();
        }).catch(function (e) {
          say("apPasswordStatus", VRGAuth.passwordErrorMessage(e));
        }).then(function () { $("apPasswordBtn").disabled = false; });
      });
      $("apPasswordLinkBtn").addEventListener("click", function () {
        var u = VRGAuth.user();
        if (!u || !u.email) { say("apPasswordStatus", "আগে লগইন করুন।"); return; }
        $("apPasswordLinkBtn").disabled = true;
        VRGAuth.resetPassword(u.email).then(function () {
          say("apPasswordStatus", "✅ পাসওয়ার্ড বসানোর লিংক আপনার ইমেইলে (" + u.email + ") পাঠানো হয়েছে — ইনবক্স (ও স্প্যাম ফোল্ডার) দেখে লিংকে ক্লিক করে নতুন পাসওয়ার্ড বসান।", true);
        }).catch(function (e) {
          say("apPasswordStatus", VRGAuth.passwordErrorMessage(e));
        }).then(function () { $("apPasswordLinkBtn").disabled = false; });
      });
    }
    $("apResetBtn").addEventListener("click", function () {
      var em = $("apEmail").value.trim();
      if (!em) { say("apLoginStatus", "আগে ইমেইল লিখুন।"); return; }
      VRGAuth.resetPassword(em).then(function () {
        say("apLoginStatus", "✅ পাসওয়ার্ড বদলের লিংক ইমেইলে পাঠানো হয়েছে।", true);
      }).catch(function (e) { say("apLoginStatus", "লিংক পাঠানো যায়নি — " + VRGAuth.passwordErrorMessage(e)); });
    });
    $("apDeniedSignOut").addEventListener("click", function () { VRGAuth.signOut(); });
    if (window.VRGAuth) VRGAuth.onUser(gate);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
