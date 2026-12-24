// ভ্রমণ আর গল্প — স্মার্ট টুলস অন/অফ (অ্যাডমিন থেকে নিয়ন্ত্রণ)
// Index-safe: টুল অফ থাকলেও পেজের URL, সাইটম্যাপ, canonical, title,
// meta ও JSON-LD একই থাকে — শুধু ব্রাউজারে কার্ড/লিংক লুকায় আর সরাসরি
// পেজে গেলে "বন্ধ আছে" নোটিশ দেখায়। কোনো noindex/redirect/404 নয়।
// কনফিগ: Firestore siteConfig/tools {disabled:[slug...]} (public read,
// লেখা শুধু মূল অ্যাডমিন — firestore.rules)। কনফিগ না পেলে (নেটওয়ার্ক/
// rules Publish না হলে) সব টুল অন থাকে — fail open, পেজ কখনো ফাঁকা নয়।
(function () {
  "use strict";
  var PROJECT = "vromon-ar-golpo";
  // Firebase web apiKey — js/auth.js-এর একই public config (গোপন নয়)
  var API_KEY = "AIzaSyDX_UWS8aS9phkb_imMA9Je026JWcT98cM";
  var CACHE_KEY = "vrg-tools-off-v1";
  var TTL = 5 * 60 * 1000;
  var isEn = document.documentElement.lang === "en";
  var BN = "০১২৩৪৫৬৭৮৯";
  var disabled = [];
  var offSet = {};

  function num(n) {
    return isEn ? String(n)
      : String(n).replace(/[0-9]/g, function (d) { return BN[+d]; });
  }
  function clean(list) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (s) {
      s = String(s || "").trim().toLowerCase();
      if (/^[a-z0-9][a-z0-9-]{0,79}$/.test(s) && !seen[s]) {
        seen[s] = 1; out.push(s);
      }
    });
    return out;
  }
  function isOff(slug) { return !!offSet[String(slug || "").toLowerCase()]; }

  function slugOfLink(a) {
    var s = a.getAttribute && a.getAttribute("data-tool-slug");
    if (s) return s.toLowerCase();
    try {
      var m = /\/(?:en\/)?smart-tools\/([a-z0-9-]+)\/?$/
        .exec(new URL(a.href, location.href).pathname);
      return m ? m[1] : "";
    } catch (e) { return ""; }
  }
  function pageSlug() {
    var el = document.querySelector("[data-tool-page]");
    if (el) return (el.getAttribute("data-tool-page") || "").toLowerCase();
    var m = /\/(?:en\/)?smart-tools\/([a-z0-9-]+)\/?$/.exec(location.pathname);
    return m ? m[1] : "";
  }

  function applyLinks() {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var slug = slugOfLink(a);
      if (!slug) return;
      if (isOff(slug)) {
        a.setAttribute("data-tool-off", "1");
        a.style.display = "none";
        a.setAttribute("aria-hidden", "true");
      } else if (a.hasAttribute("data-tool-off")) {
        a.removeAttribute("data-tool-off");
        a.removeAttribute("aria-hidden");
        a.style.display = "";
      }
    });
    // তালিকার আইটেমে শুধু বন্ধ টুলের লিংকই থাকলে পুরো আইটেম লুকাও
    document.querySelectorAll("li").forEach(function (li) {
      var links = li.querySelectorAll("a[data-tool-off]");
      if (!links.length) {
        if (li.hasAttribute("data-tool-off-li")) {
          li.removeAttribute("data-tool-off-li"); li.style.display = "";
        }
        return;
      }
      var all = li.querySelectorAll("a[href]");
      var rest = li.textContent;
      all.forEach(function (a) { rest = rest.split(a.textContent).join(""); });
      var onlyOff = all.length === links.length &&
        /^[\s,·•ও\-—:;()]*$/.test(rest);
      if (onlyOff) {
        li.setAttribute("data-tool-off-li", "1"); li.style.display = "none";
      }
    });
  }

  function applyHub() {
    var totalVisible = 0, totalAll = 0;
    document.querySelectorAll(".smart-group-section").forEach(function (sec) {
      var cards = sec.querySelectorAll(".smart-group-grid a[href]");
      var visible = 0;
      cards.forEach(function (a) {
        if (!a.hasAttribute("data-tool-off")) visible++;
      });
      totalVisible += visible; totalAll += cards.length;
      sec.style.display = visible ? "" : "none";
      var chip = sec.querySelector(".smart-split-chips span");
      if (chip) {
        if (!chip.dataset.orig) chip.dataset.orig = chip.textContent;
        chip.textContent = chip.dataset.orig.replace(/[0-9০-৯]+/, num(visible));
      }
      var nav = document.querySelector(
        '.st-group-nav a[href="#' + sec.id + '"]');
      if (nav) {
        nav.style.display = visible ? "" : "none";
        var cnt = nav.querySelector("span");
        if (cnt) {
          if (!cnt.dataset.orig) cnt.dataset.orig = cnt.textContent;
          cnt.textContent = cnt.dataset.orig.replace(/[0-9০-৯]+/, num(visible));
        }
      }
    });
    var sub = document.querySelector(".st-hero-sub");
    if (sub && totalAll) {
      if (!sub.dataset.orig) sub.dataset.orig = sub.textContent;
      sub.textContent = disabled.length
        ? sub.dataset.orig.replace(/[0-9০-৯]+/, num(totalVisible))
        : sub.dataset.orig;
    }
    // হাবের খোঁজ আবার চালাও যাতে বন্ধ টুল খুঁজলেও না আসে/ফিরলে আসে
    var input = document.getElementById("stToolSearch");
    if (input && input.value) {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function applyToolPage() {
    var slug = pageSlug();
    if (!slug) return;
    var wrap = document.querySelector(".tool-page-wrap");
    var card = wrap && wrap.querySelector(".st-card");
    var notice = document.getElementById("toolOffNotice");
    if (isOff(slug)) {
      if (!notice && wrap) {
        notice = document.createElement("div");
        notice.id = "toolOffNotice";
        notice.setAttribute("role", "status");
        notice.style.cssText = "background:#fff8e1;border:1px solid #f0d48a;" +
          "border-radius:14px;padding:22px 18px;text-align:center;margin:0 0 18px";
        notice.innerHTML = isEn
          ? "<h2 style=\"margin:0 0 8px\">🧰 This tool is temporarily off</h2>" +
            "<p style=\"margin:0 0 14px\">Sorry — this tool is switched off " +
            "for now. It will be back soon. Meanwhile, try the other tools.</p>" +
            "<p style=\"margin:0\"><a class=\"text-link\" href=\"../smart-tools\">" +
            "✨ See all smart tools →</a></p>"
          : "<h2 style=\"margin:0 0 8px\">🧰 এই টুলটি এখন বন্ধ আছে</h2>" +
            "<p style=\"margin:0 0 14px\">দুঃখিত — এই টুলটি আপাতত বন্ধ রাখা " +
            "হয়েছে। শীঘ্রই আবার চালু হবে। ততক্ষণ অন্য টুলগুলো দেখুন।</p>" +
            "<p style=\"margin:0\"><a class=\"text-link\" href=\"../smart-tools\">" +
            "✨ সব স্মার্ট টুলস দেখুন →</a></p>";
        wrap.insertBefore(notice, wrap.firstChild);
      }
      if (card) {
        card.style.display = "none";
        card.setAttribute("aria-hidden", "true");
        try { card.inert = true; } catch (e) {}
        card.querySelectorAll("button,input,select,textarea,a[href]")
          .forEach(function (el) {
            el.disabled = true;
            el.setAttribute("tabindex", "-1");
          });
      }
      document.querySelectorAll(".tool-hero-cta").forEach(function (a) {
        a.style.display = "none";
      });
    } else {
      if (notice) notice.remove();
      if (card && card.style.display === "none") {
        card.style.display = "";
        card.removeAttribute("aria-hidden");
        try { card.inert = false; } catch (e) {}
        card.querySelectorAll("button,input,select,textarea")
          .forEach(function (el) { el.disabled = false; });
      }
      document.querySelectorAll(".tool-hero-cta").forEach(function (a) {
        a.style.display = "";
      });
    }
    // সম্পর্কিত/আগের-পরের: সব লিংক বন্ধ হলে পুরো ব্লক লুকাও
    [".tool-related", ".tool-prevnext"].forEach(function (sel) {
      var box = document.querySelector(sel);
      if (!box) return;
      var links = box.querySelectorAll(
        ".tool-related-card,.tool-prevnext-link");
      if (!links.length) return;
      var any = false;
      links.forEach(function (a) {
        if (!a.hasAttribute("data-tool-off")) any = true;
      });
      box.style.display = any ? "" : "none";
    });
  }

  function apply(list) {
    disabled = clean(list);
    offSet = {};
    disabled.forEach(function (s) { offSet[s] = 1; });
    if (document.body) {
      applyLinks();
      applyHub();
      applyToolPage();
    }
    try {
      document.dispatchEvent(new CustomEvent("vag-tools-config", {
        detail: { disabled: disabled.slice() }
      }));
    } catch (e) {}
    return disabled.slice();
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var v = JSON.parse(raw);
      if (v && Array.isArray(v.d) && typeof v.t === "number") return v;
    } catch (e) {}
    return null;
  }
  function writeCache(list) {
    try {
      localStorage.setItem(CACHE_KEY,
        JSON.stringify({ d: list, t: Date.now() }));
    } catch (e) {}
  }
  function dropCache() {
    try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
  }

  function fetchConfig() {
    var url = "https://firestore.googleapis.com/v1/projects/" + PROJECT +
      "/databases/(default)/documents/siteConfig/tools?key=" +
      encodeURIComponent(API_KEY);
    var opts = { credentials: "omit" };
    var timer = null;
    if (window.AbortController) {
      var ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, 6000);
    }
    return fetch(url, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (r.status === 404) return []; // ডক এখনো তৈরি হয়নি = সব অন
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json().then(function (doc) {
        var vals = doc && doc.fields && doc.fields.disabled &&
          doc.fields.disabled.arrayValue &&
          doc.fields.disabled.arrayValue.values;
        return clean((vals || []).map(function (v) {
          return v && v.stringValue;
        }));
      });
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  var ready;
  var cache = readCache();
  if (cache) apply(cache.d); // সঙ্গে সঙ্গে (ফ্লিকার কম)
  if (cache && Date.now() - cache.t < TTL) {
    ready = Promise.resolve(disabled.slice());
  } else {
    ready = fetchConfig().then(function (list) {
      writeCache(list);
      return apply(list);
    }).catch(function () {
      // fail open: কনফিগ পাওয়া না গেলে সব টুল অন
      dropCache();
      return apply([]);
    });
  }

  window.VAGTools = {
    isOff: isOff,
    disabled: function () { return disabled.slice(); },
    ready: ready,
    apply: apply,
    refresh: function () {
      return fetchConfig().then(function (list) {
        writeCache(list); return apply(list);
      }).catch(function () { dropCache(); return apply([]); });
    }
  };
})();
