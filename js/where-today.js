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
  function suggest() {
    var from = document.getElementById("whereFrom").value;
    var budget = parseNum(document.getElementById("whereBudget").value);
    var hours = parseFloat(document.getElementById("whereTime").value);
    var err = document.getElementById("whereError");
    if (!from || !(budget > 0) || !(hours > 0)) {
      err.hidden = false;
      err.textContent = "কোথা থেকে যাবেন, বাজেট আর হাতে সময় — তিনটাই বসান।";
      out.innerHTML = "";
      return;
    }
    err.hidden = true;
    var fromDiv = (window.WHERE_TODAY.divisions || {})[from] || "";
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
      out.innerHTML = '<p class="plan-note">এই বাজেটে মিলল না — বাজেট একটু বাড়িয়ে আবার চেষ্টা করুন।</p>';
      return;
    }
    var timeLabel = document.getElementById("whereTime").selectedOptions[0].textContent;
    var cards = top.map(function (x, i) {
      var p = x.p;
      var cost = p.costMin
        ? taka(p.costMin) + (p.costMax && p.costMax !== p.costMin ? "–" + taka(p.costMax) : "") + " (পোস্টের আনুমানিক হিসাব)"
        : "পোস্টে দেখুন";
      return '<article class="where-card">' +
        (p.cover ? '<a class="where-thumb" href="' + esc(p.url) + '"><img src="' + esc(p.cover) +
          '" alt="' + esc(p.title) + '" loading="lazy" decoding="async" onerror="this.onerror=null;this.remove()"></a>' : "") +
        '<div class="where-body"><p class="where-rank">' + bnNum(i + 1) + " নম্বর সাজেশন</p>" +
        '<h3><a href="' + esc(p.url) + '">' + esc(p.title) + "</a></h3>" +
        '<p class="where-meta">📍 ' + esc(p.district) + " জেলা" +
        (p.duration ? " · ⏱️ " + esc(p.duration) : "") + "</p>" +
        '<p class="where-meta">💰 জনপ্রতি প্রায় ' + cost + "</p>" +
        (x.why.length ? '<p class="where-why">কেন এইটা: ' + esc(x.why.join(" · ")) + "</p>" : "") +
        '<a class="btn btn-primary where-btn" href="' + esc(p.url) + '">গাইড পড়ুন →</a></div></article>';
    }).join("");
    out.innerHTML = "<h2>🧭 " + esc(from) + " থেকে, জনপ্রতি " + taka(budget) +
      " বাজেটে, " + esc(timeLabel) + " সময়ে — এই জায়গাগুলো</h2>" +
      '<div class="where-grid">' + cards + "</div>" +
      '<div class="plan-links"><button type="button" class="btn btn-outline" id="whereAgain">🔀 আরেকবার সাজান</button>' +
      '<button type="button" class="btn btn-outline" id="whereShare">📤 সাজেশন শেয়ার করুন</button></div>' +
      '<p class="plan-note">খরচ ও সময় প্রতিটি পোস্টে দেওয়া আনুমানিক হিসাব — কোথা থেকে রওনা হচ্ছেন তার ওপর আসল খরচ বদলাবে। ' +
      "রওনা হওয়ার আগে গাইড পড়ে সর্বশেষ তথ্য যাচাই করে নিন। সাজেক ও বান্দরবানের নিষেধাজ্ঞার এলাকা সাজেশনে রাখা হয়নি।</p>";
    document.getElementById("whereAgain").addEventListener("click", function () { seed++; suggest(); });
    document.getElementById("whereShare").addEventListener("click", function () {
      var text = "আজ কোথায় যাব? " + from + " থেকে জনপ্রতি " + taka(budget) + " বাজেটে আমার সাজেশন: " +
        top.slice(0, 3).map(function (x) { return x.p.title; }).join(" · ") +
        " — ভ্রমণ আর গল্প: https://vromonargolpo.com/where-today";
      if (navigator.share) { navigator.share({ title: "আজ কোথায় যাব?", text: text }).catch(function () {}); }
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
          document.getElementById("whereShare").textContent = "✅ কপি হয়েছে — পেস্ট করে শেয়ার করুন";
        }).catch(function () {});
      }
    });
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); suggest(); });
})();
