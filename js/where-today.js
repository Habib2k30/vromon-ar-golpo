// আজ কোথায় যাব? — বাজেট, হাতে সময় আর যাত্রা শুরুর জেলা অনুযায়ী
// সাইটের নিজের দর্শনীয় স্থানের পোস্ট থেকে সাজেশন (js/where-today-data.js,
// tools/build_posts.py দিয়ে তৈরি)। খরচ/সময় পোস্টে দেওয়া আনুমানিক হিসাব —
// যাত্রা শুরুর জায়গা অনুযায়ী বদলাতে পারে, যাচাইয়ের সতর্কতাসহ।
(function () {
  "use strict";
  var form = document.getElementById("whereForm");
  var out = document.getElementById("whereResult");
  if (!form || !out || !window.WHERE_TODAY) return;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function taka(n) { return "৳" + bnNum(Math.round(n).toLocaleString("en-IN")); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function parseNum(raw) {
    var s = String(raw == null ? "" : raw).trim()
      .replace(/[০-৯]/g, function (d) { return BN.indexOf(d); })
      .replace(/[,،\s৳]/g, "");
    return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }
  var seed = 0;
  function shuffle(arr) {
    // একই স্কোরের মধ্যে প্রতিবার একটু বদলে আসবে ("আরেকবার সাজান")
    return arr.map(function (x) { return [Math.random(), x]; })
      .sort(function (a, b) { return a[0] - b[0]; })
      .map(function (x) { return x[1]; });
  }
  function suggest(scroll) {
    var fromSel = document.getElementById("whereFrom");
    var fromRaw = fromSel.value;
    // মান হতে পারে জেলা, "উপজেলা (জেলা)", "দর্শনীয় স্থান (জেলা)" বা নিজে লেখা নাম
    var divisions = window.WHERE_TODAY.divisions || {};
    var from = divisions[fromRaw] ? fromRaw : "";
    if (!from) {
      var m = /\(([^()]*)\)\s*$/.exec(fromRaw);
      if (m && divisions[m[1].trim()]) from = m[1].trim();
    }
    if (!from) {
      for (var d in divisions) if (fromRaw.indexOf(d) !== -1) { from = d; break; }
    }
    var fromLabel = (fromSel.selectedOptions && fromSel.selectedOptions[0]
      ? fromSel.selectedOptions[0].textContent.trim() : "") || fromRaw;
    var budget = parseNum(document.getElementById("whereBudget").value);
    var hours = parseFloat(document.getElementById("whereTime").value);
    var err = document.getElementById("whereError");
    if (!fromRaw || !(budget > 0) || !(hours > 0)) {
      err.hidden = false;
      err.textContent = "কোথা থেকে যাবেন, বাজেট আর হাতে সময় — তিনটাই বসান।";
      out.innerHTML = "";
      return;
    }
    err.hidden = true;
    var fromDiv = divisions[from] || "";
    var scored = window.WHERE_TODAY.places.map(function (p) {
      var score = 0, why = [];
      if (p.district === from) { score += 50; why.push("আপনার নিজের জেলায়"); }
      else if (fromDiv && p.division === fromDiv) { score += 30; why.push("একই বিভাগে (" + p.division + ")"); }
      if (p.costMax && p.costMax <= budget) { score += 30; why.push("বাজেটের মধ্যে"); }
      else if (p.costMin && p.costMin <= budget) { score += 15; why.push("বাজেটের কাছাকাছি"); }
      else if (!p.costMin) { score += 5; }
      if (p.hours && p.hours <= hours) { score += 20; why.push("হাতে থাকা সময়ে ঘোরা যাবে"); }
      else if (!p.hours) { score += 5; }
      if (p.popular) score += 5;
      return { p: p, score: score, why: why };
    }).filter(function (x) {
      // বাজেটের একদম বাইরে (সর্বনিম্ন খরচও বাজেটের দেড় গুণের বেশি) বাদ
      return !x.p.costMin || x.p.costMin <= budget * 1.5;
    });
    scored = shuffle(scored).sort(function (a, b) { return b.score - a.score; });
    var top = scored.slice(0, 6);
    if (!top.length) {
      out.innerHTML = '<div class="where-empty"><span class="where-empty-ico" aria-hidden="true">🧭</span><strong>এই বাজেটে মিলল না</strong><br>বাজেট একটু বাড়িয়ে আবার চেষ্টা করুন।</div>';
      return;
    }
    var timeLabel = document.getElementById("whereTime").selectedOptions[0].textContent;
    var cards = top.map(function (x, i) {
      var p = x.p;
      var cost = p.costMin
        ? taka(p.costMin) + (p.costMax && p.costMax !== p.costMin ? "–" + taka(p.costMax) : "")
        : "গাইডে দেখুন";
      var tags = x.why.map(function (w) {
        return '<li class="where-tag">✓ ' + esc(w) + "</li>";
      }).join("");
      return '<article class="where-card" style="animation-delay:' + (i * 70) + 'ms">' +
        '<a class="where-thumb" href="' + esc(p.url) + '" aria-label="' + esc(p.title) + '">' +
        (p.cover ? '<img src="' + esc(p.cover) + '" alt="' + esc(p.title) +
          '" loading="lazy" decoding="async" onerror="this.onerror=null;this.remove()">' : "") +
        '<span class="where-rank-badge">' + bnNum(i + 1) + " নম্বর সাজেশন</span>" +
        '<span class="where-district-badge">📍 ' + esc(p.district) + " জেলা</span></a>" +
        '<div class="where-body">' +
        '<h3><a href="' + esc(p.url) + '">' + esc(p.title) + "</a></h3>" +
        '<div class="where-facts">' +
        '<div class="where-fact"><small>💰 জনপ্রতি প্রায়</small><b>' + cost + "</b></div>" +
        '<div class="where-fact"><small>⏱️ কতক্ষণ লাগবে</small><b>' +
          esc(p.duration || "গাইডে দেখুন") + "</b></div></div>" +
        (tags ? '<ul class="where-tags" aria-label="কেন এই জায়গা">' + tags + "</ul>" : "") +
        '<a class="where-btn" href="' + esc(p.url) + '">গাইড পড়ুন →</a></div></article>';
    }).join("");
    out.innerHTML = '<div class="where-result-head"><p class="kicker">আপনার জন্য সাজেশন</p>' +
      "<h2>🧭 " + esc(from) + " থেকে · জনপ্রতি <span class=\"where-accent\">" + taka(budget) +
      "</span> · " + esc(timeLabel) + "</h2>" +
      '<p class="where-result-sub">বাজেট, সময় আর দূরত্ব মিলিয়ে সেরা ' + bnNum(top.length) +
      "টি জায়গা — পছন্দ না হলে আরেকবার সাজান।</p></div>" +
      '<div class="where-grid">' + cards + "</div>" +
      '<div class="where-actions"><button type="button" class="btn btn-outline" id="whereAgain">🔀 আরেকবার সাজান</button>' +
      '<button type="button" class="btn btn-outline" id="whereShare">📤 সাজেশন শেয়ার করুন</button></div>' +
      '<p class="where-note">খরচ ও সময় প্রতিটি পোস্টে দেওয়া আনুমানিক হিসাব — কোথা থেকে রওনা হচ্ছেন তার ওপর আসল খরচ বদলাবে। ' +
      "রওনা হওয়ার আগে গাইড পড়ে সর্বশেষ তথ্য যাচাই করে নিন। সাজেক ও বান্দরবানের নিষেধাজ্ঞার এলাকা সাজেশনে রাখা হয়নি।</p>";
    document.getElementById("whereAgain").addEventListener("click", function () { seed++; suggest(false); });
    document.getElementById("whereShare").addEventListener("click", function () {
      var text = "আজ কোথায় যাব? " + fromLabel + " থেকে জনপ্রতি " + taka(budget) + " বাজেটে আমার সাজেশন: " +
        top.slice(0, 3).map(function (x) { return x.p.title; }).join(" · ") +
        " — ভ্রমণ আর গল্প: https://vromonargolpo.com/where-today";
      if (navigator.share) { navigator.share({ title: "আজ কোথায় যাব?", text: text }).catch(function () {}); }
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
          document.getElementById("whereShare").textContent = "✅ কপি হয়েছে — পেস্ট করে শেয়ার করুন";
        }).catch(function () {});
      }
    });
    if (scroll) out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); suggest(true); });
  // বাজেট/সময়ের শর্টকাট চিপ
  function wireChips(attr, apply) {
    var chips = form.querySelectorAll("[" + attr + "]");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("is-on"); });
        chip.classList.add("is-on");
        apply(chip.getAttribute(attr));
        suggest(false);
      });
    });
  }
  wireChips("data-budget", function (v) { document.getElementById("whereBudget").value = v; });
  wireChips("data-time", function (v) { document.getElementById("whereTime").value = v; });
  document.getElementById("whereBudget").addEventListener("input", function () {
    form.querySelectorAll("[data-budget]").forEach(function (c) {
      c.classList.toggle("is-on", c.getAttribute("data-budget") === this.value.trim());
    }, this);
  });
  document.getElementById("whereTime").addEventListener("change", function () {
    var v = this.value;
    form.querySelectorAll("[data-time]").forEach(function (c) {
      c.classList.toggle("is-on", c.getAttribute("data-time") === v);
    });
  });
  document.getElementById("whereFrom").addEventListener("change", function () { suggest(false); });
  // পেজ খুললেই ডিফল্ট সাজেশন দেখাও (স্ক্রল ছাড়া)
  suggest(false);
})();
