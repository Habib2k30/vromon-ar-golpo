// ভ্রমণ আর গল্প — ফুল-টেক্সট সার্চ
// পোস্টের যেকোনো জায়গায় শব্দটা থাকলেই ফলাফলে আসবে (বাংলা ও ইংরেজি নাম দুটোই)।
// ইনডেক্স (js/search-index.js) সার্চ বাক্সে প্রথম ক্লিক/লেখার সময়ই লোড হয় —
// পেজ খোলার সময় বাড়তি ওজন নেই।
(function () {
  "use strict";
  var VERSION = "20261216z";
  var BN_DIGITS = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
                    "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

  // tools/build_posts.py-এর norm_text()-এর সঙ্গে মিলিয়ে রাখতে হবে
  function norm(s) {
    return String(s || "").normalize("NFC").toLowerCase()
      .replace(/\u09df/g, "\u09af\u09bc").replace(/\u09dc/g, "\u09a1\u09bc").replace(/\u09dd/g, "\u09a2\u09bc")
      .replace(/[‌‍]/g, "")
      .replace(/[০-৯]/g, function (d) { return BN_DIGITS[d]; })
      .replace(/(\d)[-,](?=\d)/g, "$1")
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\p{N}\p{M}\s]/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function bnNum(n) { return n.toLocaleString("bn-BD"); }

  var loadPromise = null, docs = null;
  function loadIndex(base) {
    if (docs) return Promise.resolve(docs);
    if (loadPromise) return loadPromise;
    loadPromise = new Promise(function (resolve, reject) {
      var start = function () {
      var s = document.createElement("script");
      s.src = base + "js/search-index.js?v=" + VERSION;
      s.onload = function () {
        try {
          var idx = window.SEARCH_INDEX;
          var vocab = idx.v.split(" ");
          docs = idx.d.map(function (d, i) {
            var body = idx.b[i] ? idx.b[i].split(" ").map(function (id) {
              return vocab[parseInt(id, 36)] || "";
            }).join(" ") : "";
            return {
              title: d[0], url: d[1], district: d[2], category: d[3], desc: d[4],
              aliases: d[5] || "", extra: d[6] || "", body: body,
              nTitle: norm(d[0]), nDistrict: norm(d[2]), nCategory: norm(d[3]),
              nDesc: norm(d[4]), nAliases: norm(d[5] || "")
            };
          });
          resolve(docs);
        } catch (e) { reject(e); }
      };
      s.onerror = reject;
      document.body.appendChild(s);
      };
      if (window.PLACE_ALIASES) start();
      else {
        var a = document.createElement("script");
        a.src = base + "js/aliases.js?v=" + VERSION;
        a.onload = start; a.onerror = start;
        document.body.appendChild(a);
      }
    });
    return loadPromise;
  }

  function countOcc(hay, needle) {
    var n = 0, i = hay.indexOf(needle);
    while (i !== -1 && n < 5) { n++; i = hay.indexOf(needle, i + needle.length); }
    return n;
  }

  function search(query) {
    var q = norm(query);
    if (!q || !docs) return [];
    var tokens = q.split(" ").filter(Boolean);
    var out = [];
    docs.forEach(function (d) {
      var score = 0;
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i], s = 0;
        if (d.nTitle.indexOf(t) !== -1) s += 100;
        if (d.nDistrict && d.nDistrict.indexOf(t) !== -1) s += 60;
        if (d.nAliases.indexOf(t) !== -1) s += 55;
        if (d.nCategory.indexOf(t) !== -1) s += 40;
        if (d.nDesc.indexOf(t) !== -1) s += 30;
        var occ = countOcc(d.body, t);
        if (occ) s += 10 + occ * 2;
        if (!s) return; // সব শব্দ মিলতে হবে
        score += s;
      }
      if (tokens.length > 1) {
        if (d.nTitle.indexOf(q) !== -1) score += 80;
        if (d.nAliases.indexOf(q) !== -1) score += 70;
        if (d.body.indexOf(q) !== -1) score += 40;
      }
      if (q === d.nDistrict) score += 80;
      // ইংরেজি নামটা যেই জেলা/জায়গার, সেই পোস্ট সবার আগে
      var aliases = window.PLACE_ALIASES || {};
      for (var bnName in aliases) {
        var engs = aliases[bnName];
        for (var k = 0; k < engs.length; k++) {
          if (norm(engs[k]) === q) {
            if (d.nDistrict === norm(bnName)) score += 160;
            if (d.nTitle.indexOf(norm(bnName)) !== -1) score += 120;
          }
        }
      }
      // স্টেশনের নাম লিখলে ট্রেন পেজ আগে
      if (d.url === "train" && d.extra) {
        var stations = d.extra.split("|");
        for (var m = 0; m < stations.length; m++) {
          if (q === norm(stations[m])) score += 110;
        }
        for (var bn2 in aliases) {
          if (stations.indexOf(bn2) === -1) continue;
          for (var n = 0; n < aliases[bn2].length; n++) {
            if (norm(aliases[bn2][n]) === q) score += 110;
          }
        }
        if (q === "কমলাপুর" || q === "kamalapur") score += 220;
      }
      out.push({ doc: d, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function highlight(text, tokens) {
    var safe = esc(text);
    tokens.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (t) {
      if (!t) return;
      var re = new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      safe = safe.replace(re, "<mark>$1</mark>");
    });
    return safe;
  }

  function snippet(d, tokens) {
    var src = d.body, pos = -1;
    for (var i = 0; i < tokens.length; i++) {
      pos = src.indexOf(tokens[i]);
      if (pos !== -1) break;
    }
    if (pos === -1) return d.desc || "";
    var start = Math.max(0, pos - 70), end = Math.min(src.length, pos + 110);
    return (start > 0 ? "… " : "") + src.slice(start, end) + (end < src.length ? " …" : "");
  }

  // ট্রেন পেজের ফলাফলে স্টেশন আগে থেকে বেছে দেওয়া
  function resultUrl(d, base, query) {
    var url = base + d.url;
    if (d.url === "train" && d.extra) {
      var q = norm(query), stations = d.extra.split("|");
      for (var i = 0; i < stations.length; i++) {
        if (q.indexOf(norm(stations[i])) !== -1) {
          return url + "?station=" + encodeURIComponent(stations[i]);
        }
      }
      var aliases = window.PLACE_ALIASES || {};
      for (var bn in aliases) {
        if (stations.indexOf(bn) === -1) continue;
        for (var j = 0; j < aliases[bn].length; j++) {
          if (q.indexOf(norm(aliases[bn][j])) !== -1) {
            return url + "?station=" + encodeURIComponent(bn);
          }
        }
      }
    }
    return url;
  }

  // ফোন নম্বর খোঁজা: বাংলা অঙ্ক, স্পেস/ড্যাশ, +880 আর 0 — সব রূপেই মিলবে
  function phoneVariants(query) {
    var digits = norm(query).replace(/\D/g, "");
    if (digits.length < 5) return [];
    var vars = [digits];
    if (digits.indexOf("880") === 0) vars.push("0" + digits.slice(3));
    if (digits.charAt(0) === "0") vars.push("88" + digits);
    return vars;
  }
  function matchedPhones(d, query) {
    var vars = phoneVariants(query);
    if (!vars.length) return [];
    var found = [], seen = {};
    var tokens = d.body.match(/\d{6,}/g) || [];
    tokens.forEach(function (tok) {
      var key = tok.slice(-9); // 017... আর +88017... একই নম্বর
      if (found.length >= 3 || seen[key]) return;
      for (var i = 0; i < vars.length; i++) {
        if (tok.indexOf(vars[i]) !== -1) { found.push(tok); seen[key] = true; break; }
      }
    });
    return found;
  }
  function phoneLink(tok) {
    var tel = tok.indexOf("880") === 0 ? "+" + tok : "+88" + tok;
    var label = tok.indexOf("880") === 0 ? "+" + tok : tok;
    return '<a class="search-hit-phone" href="tel:' + tel + '">📞 ' + label + '</a>';
  }

  // মূল ফলাফলের নিচে একই এলাকার দর্শনীয় স্থান সাজেশন
  // (যেমন ঝিনাইদহের হোটেল খুঁজলে নিচে ঝিনাইদহের দেখার জায়গাগুলো আসবে)
  function relatedDocs(found, shownCount) {
    var cleanDistrict = function (s) { return String(s || "").replace(/\s*\(.*?\)\s*$/, "").trim(); };
    var primary = found.length ? cleanDistrict(found[0].doc.district) : "";
    if (primary) {
      var rank = {};
      found.forEach(function (r, i) { if (!(r.doc.url in rank)) rank[r.doc.url] = i; });
      var seen = {}, rel = [];
      docs.filter(function (d) {
        return cleanDistrict(d.district) === primary && d.url.indexOf("posts/") === 0 &&
               d.url !== found[0].doc.url;
      }).sort(function (a, b) {
        var ca = a.category === "দর্শনীয় স্থান" ? 0 : a.category === "জেলা গাইড" ? 1 : 2;
        var cb = b.category === "দর্শনীয় স্থান" ? 0 : b.category === "জেলা গাইড" ? 1 : 2;
        if (ca !== cb) return ca - cb;
        return (rank[a.url] == null ? 999 : rank[a.url]) - (rank[b.url] == null ? 999 : rank[b.url]);
      }).forEach(function (d) {
        if (rel.length < 6 && !seen[d.url] && !seen[d.title]) {
          seen[d.url] = seen[d.title] = true;
          rel.push({ doc: d, score: 100 - rel.length });
        }
      });
      if (rel.length) return rel;
    }
    var shown = {};
    found.slice(0, shownCount).forEach(function (r) { shown[r.doc.url] = true; });
    var categories = {};
    found.slice(0, 5).forEach(function (r) {
      if (r.doc.category) categories[r.doc.category] = (categories[r.doc.category] || 0) + 1;
    });
    return docs.filter(function (d) { return !shown[d.url] && categories[d.category]; })
      .map(function (d) { return { doc: d, score: categories[d.category] }; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 6);
  }

  function attach(form) {
    var input = form.querySelector('input[type="search"]');
    var box = form.querySelector(".search-results");
    if (!input || !box) return;
    var base = form.getAttribute("data-base") || "";
    var timer = null, lastQuery = "";

    function render() {
      var query = input.value.trim();
      lastQuery = query;
      if (!query) { box.hidden = true; box.innerHTML = ""; return; }
      if (!docs) {
        box.innerHTML = '<p class="none">খুঁজছি… এক মুহূর্ত</p>';
        box.hidden = false;
        loadIndex(base).then(function () {
          if (input.value.trim() === lastQuery) render();
        }).catch(function () {
          box.innerHTML = '<p class="none">সার্চ লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p>';
          box.hidden = false;
        });
        return;
      }
      var tokens = norm(query).split(" ").filter(Boolean);
      var found = search(query);
      if (!found.length) {
        box.innerHTML = '<p class="none">“' + esc(query) + '” দিয়ে কিছু পাওয়া যায়নি। অন্য শব্দ বা জায়গার নাম দিয়ে খুঁজে দেখুন।</p>';
        box.hidden = false;
        return;
      }
      var show = found.slice(0, 20);
      box.innerHTML =
        '<p class="search-count">' + bnNum(found.length) + 'টি ফলাফল পাওয়া গেছে</p>' +
        show.map(function (r) {
          var d = r.doc;
          var meta = [d.district ? "📍 " + d.district : "", d.category].filter(Boolean).join(" · ");
          var phones = matchedPhones(d, query);
          return '<div class="search-hit"><a class="search-hit-main" href="' + esc(resultUrl(d, base, query)) + '">' +
            '<span class="search-hit-title">' + highlight(d.title, tokens) + '</span>' +
            (meta ? '<small class="search-hit-meta">' + esc(meta) + '</small>' : '') +
            '<span class="search-hit-snippet">' + highlight(snippet(d, tokens), tokens) + '</span></a>' +
            (phones.length
              ? '<span class="search-hit-phones">' + phones.map(phoneLink).join("") +
                '<a class="search-hit-post" href="' + esc(resultUrl(d, base, query)) + '">পোস্টে দেখুন →</a></span>'
              : '') + '</div>';
        }).join("") +
        (found.length > show.length
          ? '<p class="none">আরও ' + bnNum(found.length - show.length) + 'টি আছে — আরও শব্দ যোগ করে খোঁজ ছোট করুন।</p>'
          : "") +
        (function () {
          var rel = relatedDocs(found, show.length);
          if (!rel.length) return "";
          return '<p class="search-related-title">📍 এই এলাকায় আরও দেখুন — দর্শনীয় স্থান ও সম্পর্কিত পোস্ট</p>' +
            rel.map(function (r) {
              var d = r.doc;
              var meta = [d.district ? "📍 " + d.district : "", d.category].filter(Boolean).join(" · ");
              return '<a class="search-related" href="' + esc(base + d.url) + '">' +
                '<span>' + esc(d.title) + '</span><small>' + esc(meta) + '</small></a>';
            }).join("");
        })();
      box.hidden = false;
    }

    input.addEventListener("focus", function () { loadIndex(base).catch(function () {}); if (input.value.trim()) render(); });
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(render, 120);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { box.hidden = true; }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var first = box.querySelector("a.search-hit-main");
      if (first) { window.location.href = first.href; return; }
      render();
    });
    document.addEventListener("click", function (e) {
      if (!form.contains(e.target)) box.hidden = true;
    });
    // জনপ্রিয় খোঁজের বাটন (হোমপেজ)
    document.querySelectorAll("[data-search]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        input.value = btn.getAttribute("data-search");
        input.focus();
        render();
      });
    });
  }

  function init() {
    document.querySelectorAll("[data-site-search]").forEach(attach);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // পরীক্ষার জন্য
  window.SiteSearch = { norm: norm, load: loadIndex, search: search, matchedPhones: matchedPhones, relatedDocs: relatedDocs,
                        setDocs: function (d) { docs = d; } };
})();
