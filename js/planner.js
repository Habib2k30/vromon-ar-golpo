// ট্রিপ প্ল্যানার — সম্পূর্ণ ক্লায়েন্ট-সাইড, সাইটের নিজের ডেটা দিয়ে:
// js/hotels-data.js (HOTELS: ৬৪ জেলা, হোটেল ও আনুমানিক ভাড়া),
// js/place-pins-data.js (PLACE_PINS: দর্শনীয় স্থান), js/posts-index.js
// (POSTS_INDEX: জেলা গাইড/হোটেল পোস্ট), js/guides-data.js (জনপ্রিয় গাইড)।
// কোনো তথ্য বানানো হয় না; ভাড়া/খরচ সব আনুমানিক — যাচাইয়ের সতর্কতাসহ।
(function () {
  "use strict";
  var form = document.getElementById("planForm");
  var out = document.getElementById("planResult");
  if (!form || !out) return;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function taka(n) { return "৳" + Math.round(n).toLocaleString("bn-BD"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function parseNum(raw) {
    var s = String(raw == null ? "" : raw).trim()
      .replace(/[০-৯]/g, function (d) { return BN.indexOf(d); })
      .replace(/[,،\s]/g, "");
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  var hotels = [], pins = [], postsIndex = {};
  var districtBn = {}, slugs = [];
  // ডেটা lazy (audit 2026-12-25): hotels/place-pins/posts-index মিলিয়ে
  // ~১.২MB — পেজ খুললেই নয়, জেলার ঘরে focus/submit-এ লোড হবে।
  var dataPromise = null;
  function loadData() {
    if (dataPromise) return dataPromise;
    var base = /\/en\//.test(location.pathname) ? "../" : "";
    var ver = "";
    var tag = document.querySelector('script[src*="planner.js"]');
    if (tag) { var m = /[?&]v=([^&]+)/.exec(tag.src); if (m) ver = "?v=" + m[1]; }
    function one(src) {
      return new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = base + src + ver;
        s.onload = resolve; s.onerror = reject;
        document.body.appendChild(s);
      });
    }
    dataPromise = Promise.all([
      one("js/hotels-data.js"), one("js/place-pins-data.js"),
      one("js/posts-index.js"), one("js/guides-data.js")
    ]).then(function () {
      hotels = (typeof HOTELS !== "undefined" && Array.isArray(HOTELS)) ? HOTELS : [];
      pins = window.PLACE_PINS || [];
      postsIndex = window.POSTS_INDEX || {};
      initDistricts();
    });
    return dataPromise;
  }

  function initDistricts() {
    districtBn = {};
    hotels.forEach(function (h) { if (h.slug && h.district) districtBn[h.slug] = h.district; });
    Object.keys(postsIndex).forEach(function (slug) {
      if (!districtBn[slug]) districtBn[slug] = slug;
    });
    slugs = Object.keys(districtBn).sort(function (a, b) {
      return districtBn[a].localeCompare(districtBn[b], "bn");
    });
    var list = document.getElementById("planDistrictList");
    if (list) {
      list.innerHTML = slugs.map(function (slug) {
        return '<option value="' + esc(districtBn[slug]) + '" label="' + esc(slug) + '"></option>';
      }).join("");
    }
  }
  function resolveDistrict(raw) {
    var q = String(raw || "").trim().toLowerCase();
    if (!q) return null;
    for (var i = 0; i < slugs.length; i++) {
      if (districtBn[slugs[i]] === raw.trim() || slugs[i] === q) return slugs[i];
    }
    var hits = slugs.filter(function (slug) {
      return districtBn[slug].indexOf(raw.trim()) >= 0 || slug.indexOf(q) >= 0;
    });
    return hits.length === 1 ? hits[0] : null;
  }

  function buildPlan() {
    var err = document.getElementById("planError");
    function fail(msg) { err.textContent = msg; err.hidden = false; out.innerHTML = ""; }
    err.hidden = true;
    var slug = resolveDistrict(document.getElementById("planDistrict").value);
    if (!slug) return fail("তালিকা থেকে একটি জেলা বেছে নিন — বাংলা নাম বা ইংরেজি নাম (যেমন sylhet) লিখলেও চলবে।");
    var days = parseNum(document.getElementById("planDays").value);
    var people = parseNum(document.getElementById("planPeople").value);
    var budget = parseNum(document.getElementById("planBudget").value);
    var perPerson = document.getElementById("planBudgetType").value === "per";
    if (!days || days < 1 || days > 30 || days % 1) return fail("দিনসংখ্যা ১–৩০-এর মধ্যে পূর্ণ সংখ্যায় লিখুন।");
    if (!people || people < 1 || people > 100 || people % 1) return fail("কতজন যাবেন ১–১০০-এর মধ্যে পূর্ণ সংখ্যায় লিখুন।");
    if (budget === null || budget < 0) return fail("বাজেটের ঘরে শুধু সংখ্যা লিখুন — বাংলা (০-৯) বা ইংরেজি সংখ্যা চলবে।");

    var bn = districtBn[slug];
    var total = perPerson ? budget * people : budget;
    var nights = Math.max(days - 1, 0);

    // দর্শনীয় স্থান: জনপ্রিয় আগে, তারপর নাম অনুযায়ী; দিনে সমান ভাগ
    var places = pins.filter(function (p) { return p.district === bn; })
      .sort(function (a, b) {
        if (!!b.pop !== !!a.pop) return b.pop ? 1 : -1;
        return String(a.name).localeCompare(String(b.name), "bn");
      });
    // দূরের জায়গা (সেন্ট মার্টিন/ইনানী/টেকনাফ…) একই দিনে মূল জায়গার
    // সঙ্গে নয় — প্রতিটার আলাদা দিন; দিন কম হলে "আলাদা দিন লাগবে" তালিকায়
    // (audit 2026-12-25: একদিনে Cox+Saint Martin+Inani অবাস্তব ছিল)।
    var FAR = ["সেন্ট মার্টিন", "ইনানী", "টেকনাফ", "সাজেক", "বগালেক",
               "কেওক্রাডং", "নাফাখুম", "দেবতাখুম", "থানচি", "রুমা",
               "সোনাদিয়া", "মহেশখালী", "কুতুবদিয়া", "নিঝুম", "হাতিয়া"];
    var isFar = function (p) {
      return FAR.some(function (f) { return String(p.name).indexOf(f) >= 0; });
    };
    var near = places.filter(function (p) { return !isFar(p); });
    var far = places.filter(isFar);
    var perDay = 4; // দিনে সর্বোচ্চ ৪টি কাছের জায়গা
    var scheduled = [], leftover = [];
    var nearDays = Math.min(days, Math.ceil(near.length / perDay) || 0);
    for (var nd = 0; nd < nearDays; nd++)
      scheduled.push(near.slice(nd * perDay, (nd + 1) * perDay));
    leftover = near.slice(nearDays * perDay);
    far.forEach(function (p) {
      if (scheduled.length < days) scheduled.push([p]);
      else leftover.push(p);
    });
    while (scheduled.length < days) scheduled.push([]);
    var dayCards = "";
    for (var d = 0; d < days; d++) {
      var chunk = scheduled[d] || [];
      var ord = ["১ম","২য়","৩য়","৪র্থ","৫ম","৬ষ্ঠ","৭ম","৮ম","৯ম","১০ম"][d] || bnNum(d + 1) + "তম";
      dayCards += '<div class="plan-day"><h3>' + ord + " দিন</h3>" +
        (chunk.length
          ? "<ul>" + chunk.map(function (p) {
              return '<li><a href="posts/' + esc(p.slug) + '">' + esc(p.name) + "</a>" +
                (p.cat ? ' <span class="plan-cat">(' + esc(p.cat) + ")</span>" : "") + "</li>";
            }).join("") + "</ul>"
          : "<p>এই দিনটা নিজের মতো ঘোরা বা বিশ্রামের জন্য রাখুন — জেলা গাইড দেখে পছন্দমতো সাজিয়ে নিন।</p>") +
        "</div>";
    }
    if (!places.length) {
      dayCards = '<p class="plan-note">এই জেলার দর্শনীয় স্থানের তালিকা এখনো সাইটে যোগ হয়নি — নিচের জেলা গাইড থেকে পরিকল্পনা করুন।</p>';
    } else if (leftover.length) {
      dayCards += '<div class="plan-day"><h3>আরও জায়গা — আলাদা দিন লাগবে</h3><ul>' +
        leftover.map(function (p) {
          return '<li><a href="posts/' + esc(p.slug) + '">' + esc(p.name) + "</a></li>";
        }).join("") + "</ul><p>দূরত্ব ও যাতায়াতের সময়ের কারণে এগুলো উপরের দিনগুলোতে " +
        "একসঙ্গে রাখা হয়নি — দিন বাড়ালে বা আলাদা ট্রিপে রাখুন।</p></div>";
    }

    // হোটেল: ভাড়া জানা আছে এমনগুলোর মধ্যে সবচেয়ে কম ভাড়ার ৫টি
    var distHotels = hotels.filter(function (h) { return h.slug === slug; });
    var priced = distHotels.filter(function (h) { return h.priceMin > 0; })
      .sort(function (a, b) { return a.priceMin - b.priceMin; });
    var hotelRows = priced.slice(0, 5).map(function (h) {
      return "<tr><td>" + esc(h.name) +
        (h.area ? '<br><span class="plan-cat">' + esc(h.area) + "</span>" : "") + "</td><td>" +
        esc(h.type || "হোটেল") + (h.star ? " (" + bnNum(h.star) + "★)" : "") + "</td><td>" +
        esc(h.price || taka(h.priceMin)) + "</td></tr>";
    }).join("");
    var hotelHtml = priced.length
      ? '<div style="overflow-x:auto"><table class="plan-table"><thead><tr><th>হোটেল</th><th>ধরন</th>' +
        "<th>আনুমানিক ভাড়া (প্রতি রাত)</th></tr></thead><tbody>" + hotelRows + "</tbody></table></div>" +
        "<p>সাইটে " + esc(bn) + " জেলার মোট " + bnNum(distHotels.length) + "টি হোটেল/রিসোর্টের তথ্য আছে; " +
        "উপরে সবচেয়ে কম আনুমানিক ভাড়ার " + bnNum(Math.min(5, priced.length)) + "টি দেখানো হলো। " +
        "ভাড়া আনুমানিক ও বদলাতে পারে — বুকিংয়ের আগে হোটেলে ফোন করে যাচাই করুন।</p>"
      : '<p class="plan-note">এই জেলার হোটেলের ভাড়ার তথ্য সাইটে এখনো নেই — হোটেল পেজে দেখুন ও ফোনে যাচাই করুন।</p>';

    // বাজেটের পরামর্শমূলক আনুমানিক ভাগ (তথ্য নয়, হিসাবের সুবিধার জন্য)
    var split = nights > 0
      ? [["থাকা", 35], ["খাওয়া", 30], ["যাতায়াত", 20], ["ঘোরা ও অন্যান্য", 15]]
      : [["থাকা (দিনের ভ্রমণ)", 0], ["খাওয়া", 40], ["যাতায়াত", 40], ["ঘোরা ও অন্যান্য", 20]];
    var budgetRows = split.map(function (row) {
      var amt = total * row[1] / 100;
      return "<tr><td>" + row[0] + "</td><td>" + bnNum(row[1]) + "%</td><td>" + taka(amt) +
        "</td><td>" + taka(amt / people) + "</td></tr>";
    }).join("");
    var stayAmt = total * split[0][1] / 100;
    var stayWarn = "";
    if (nights > 0 && priced.length) {
      var cheapest = priced[0].priceMin * nights;
      stayWarn = cheapest > stayAmt
        ? '<p class="plan-note plan-warn">সতর্কতা: থাকার জন্য ধরা আনুমানিক ' + taka(stayAmt) +
          ", অথচ সাইটে এই জেলার সবচেয়ে কম ভাড়ার হোটেলেও " + bnNum(nights) + " রাতে আনুমানিক " +
          taka(cheapest) + " লাগতে পারে। বাজেট বাড়ানো বা দিন কমানোর কথা ভাবুন — ভাড়া যাচাই করে নিন।</p>"
        : "<p>থাকার আনুমানিক বরাদ্দ " + taka(stayAmt) + " — সাইটের সবচেয়ে কম ভাড়া অনুযায়ী " +
          bnNum(nights) + " রাতে আনুমানিক " + taka(cheapest) + " থেকে শুরু হতে পারে (যাচাই করুন)।</p>";
    }

    // পোস্ট লিংক: জেলা গাইড + হোটেল পোস্ট (posts-index থেকে)
    var posts = postsIndex[slug] || [];
    var guide = posts.filter(function (p) { return p.category === "জেলা গাইড"; })[0];
    var hotelPost = posts.filter(function (p) { return p.category === "হোটেল ও রিসোর্ট"; })[0];
    var featured = (typeof popularGuides !== "undefined" ? popularGuides : [])
      .filter(function (g) { return g.url === "districts/" + slug; })[0];
    var hillWarn = ["rangamati", "khagrachhari", "bandarban"].indexOf(slug) >= 0
      ? '<p class="plan-note plan-warn">পাহাড়ি এলাকায় ভ্রমণের আগে জেলা প্রশাসনের সর্বশেষ নির্দেশনা ও প্রবেশের নিয়ম যাচাই করে নিন — পরিস্থিতি অনুযায়ী নিয়ম বদলাতে পারে।</p>'
      : "";

    out.innerHTML =
      "<h2>" + esc(bn) + " — " + bnNum(days) + " দিনের আনুমানিক প্ল্যান (" + bnNum(people) + " জন)</h2>" +
      "<p>মোট বাজেট " + taka(total) + " (জনপ্রতি " + taka(total / people) + ")" +
      (nights ? ", " + bnNum(nights) + " রাত থাকা" : ", দিনের ভ্রমণ") +
      "। নিচের প্ল্যান সাইটের নিজের গাইড ও হোটেল তথ্য থেকে সাজানো — সব খরচ আনুমানিক, ভ্রমণের আগে যাচাই করুন।</p>" +
      hillWarn +
      (featured ? "<p>" + esc(featured.desc || "") + "</p>" : "") +
      "<h3>দিন অনুযায়ী যা যা দেখবেন</h3>" +
      (places.length ? '<div class="plan-days">' + dayCards + "</div>" : dayCards) +
      "<h3>থাকার অপশন (আনুমানিক ভাড়াসহ)</h3>" + hotelHtml +
      "<h3>বাজেটের আনুমানিক ভাগ</h3>" +
      '<div style="overflow-x:auto"><table class="plan-table"><thead><tr><th>খাত</th><th>ভাগ</th>' +
      "<th>মোট</th><th>জনপ্রতি</th></tr></thead><tbody>" + budgetRows + "</tbody></table></div>" +
      "<p>এই ভাগ শুধু পরিকল্পনার সুবিধার জন্য পরামর্শমূলক হিসাব — আসল খরচ জায়গা, মৌসুম ও পছন্দ অনুযায়ী বদলাবে।</p>" +
      stayWarn +
      "<h3>যাতায়াত ও বিস্তারিত</h3>" +
      '<div class="plan-links">' +
      '<a class="btn btn-primary" href="districts/' + esc(slug) + '">' + esc(bn) + " জেলা গাইড</a>" +
      (guide ? '<a class="btn btn-outline" href="' + esc(guide.url) + '">পূর্ণাঙ্গ ভ্রমণ গাইড পোস্ট</a>' : "") +
      (hotelPost ? '<a class="btn btn-outline" href="' + esc(hotelPost.url) + '">হোটেলের ফোন ও ভাড়া</a>' : "") +
      '<a class="btn btn-outline" href="hotels">সব হোটেল ও রিসোর্ট</a>' +
      '<a class="btn btn-outline" href="bus">বাস খুঁজুন</a>' +
      '<a class="btn btn-outline" href="train">ট্রেনের তথ্য</a>' +
      '<a class="btn btn-outline" href="calculator">বাজেট ক্যালকুলেটর</a></div>' +
      '<p class="plan-note">মনে রাখবেন: খরচ, রুট ও ভাড়া বদলাতে পারে; দেওয়া হিসাব শুধু প্রাথমিক ধারণা। ' +
      "ভ্রমণের আগে সর্বশেষ তথ্য যাচাই করে নিন।</p>";
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  var districtInput = document.getElementById("planDistrict");
  if (districtInput) districtInput.addEventListener("focus", function () {
    loadData().catch(function () { /* submit-এ আবার চেষ্টা হবে */ });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    loadData().then(buildPlan).catch(function () {
      var err = document.getElementById("planError");
      if (err) {
        err.textContent = "ডেটা লোড করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।";
        err.hidden = false;
      }
    }).then(function () { if (btn) btn.disabled = false; });
  });
})();
