// Future7 স্মার্ট টুলস — বাজেট প্ল্যান, ভিড় মিটার, স্থানীয় ইভেন্ট,
// ছবি এডিট ফিল্টার ও ভ্রমণ সঙ্গী। কোনো বাইরের API নেই: সব হিসাব
// সাইটের নিজের ডেটা (SMART_TOOLS + সরকারি ছুটি) দিয়ে ব্রাউজারেই হয়।
// খরচ/ভিড় সবই আনুমানিক ধারণা — পেজে স্পষ্ট লেখা আছে।
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || {};
  var places = DATA.places || [], districts = DATA.districts || [],
      hotels = DATA.hotels || [];
  var $ = function (id) { return document.getElementById(id); };
  if (!$("ai-budget-plan") && !$("crowd-meter") && !$("local-events") && !$("photo-filter") && !$("travel-companion")) return;
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) {
    return String(n).replace(/\d/g, function (d) { return BN[d]; });
  }
  function money(n) {
    return "৳" + bn(Math.max(0, Math.round(n)).toLocaleString("en-IN"));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function fillDistricts(sel, def) {
    if (!sel) return;
    sel.innerHTML = districts.map(function (d) {
      return '<option value="' + esc(d.name) + '"' +
        (d.name === def ? " selected" : "") + ">" + esc(d.name) +
        " — " + esc(d.division) + " বিভাগ</option>";
    }).join("");
  }
  function districtByName(name) {
    for (var i = 0; i < districts.length; i++)
      if (districts[i].name === name) return districts[i];
    return districts[0] || null;
  }
  function placesOf(district) {
    return places.filter(function (p) { return p.district === district; });
  }
  function haversineKm(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার",
    "শুক্রবার", "শনিবার"];
  function bnDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return iso || "";
    return bn(+p[2]) + " " + MONTHS[Math.max(0, Math.min(11, +p[1] - 1))] + " " + bn(p[0]);
  }
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }
  function holidayOn(iso) {
    var all = window.HOLIDAYS_ALL || [];
    for (var i = 0; i < all.length; i++)
      if (all[i].date === iso) return all[i];
    return null;
  }
  function closedWarning(district) {
    if (district === "রাঙ্গামাটি")
      return "⚠️ সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ (রাঙ্গামাটি প্রশাসনের নির্দেশনা, পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — প্ল্যানে সাজেক রাখা হয়নি। যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।";
    if (district === "বান্দরবান")
      return "⚠️ বান্দরবানের রুমা, থানচি ও রোয়াংছড়ি উপজেলায় পর্যটক ভ্রমণে নিষেধাজ্ঞা রয়েছে (পরবর্তী নির্দেশ না দেওয়া পর্যন্ত) — ওই এলাকায় যাবেন না। যাওয়ার আগে জেলা প্রশাসনের সর্বশেষ নোটিশ যাচাই করুন।";
    return "";
  }
  function isClosedPlace(p) {
    return /সাজেক/.test(p.name || "") ||
      /রুমা|থানচি|রোয়াংছড়ি|নাফাখুম|বগা লেক|কেওক্রাডং/.test(p.name || "");
  }

  ["f7AiFrom", "f7AiDistrict", "f7EventDistrict", "f7CompDistrict"]
    .forEach(function (id) {
      fillDistricts($(id), id === "f7AiFrom" ? "ঢাকা" : "কক্সবাজার");
    });

  /* ---------- ১) ভ্রমণ বাজেট প্ল্যান (API ছাড়া, সাইটের ডেটা থেকে) ---------- */
  var lastPlanText = "";
  function makePlan() {
    if (!$("ai-budget-plan")) return;
    var from = districtByName($("f7AiFrom").value);
    var dest = districtByName($("f7AiDistrict").value);
    var budget = Math.max(500, Math.round(+$("f7AiBudget").value || 10000));
    // দিন/জন ভগ্নাংশ হলে কাছের পূর্ণ সংখ্যা — আধা রাতের হোটেল নয়
    var days = Math.min(15, Math.max(1, Math.round(+$("f7AiDays").value || 2)));
    var persons = Math.min(20, Math.max(1, Math.round(+$("f7AiPersons").value || 2)));
    var style = $("f7AiStyle").value;
    var nights = Math.max(0, days - 1);
    var km = haversineKm(from, dest);
    // যাতায়াত: সড়ক দূরত্ব আনুমানিক (সরলরেখা × ১.৩), জনপ্রতি কিমি-প্রতি
    // আনুমানিক ভাড়া — সবই ধারণা, আসল ভাড়া যাচাই করতে হবে।
    var roadKm = km == null ? null : Math.round(km * 1.3);
    var perKm = style === "comfort" ? 3.2 : 2.2;
    var transport = roadKm == null ? 800 * persons
      : Math.max(300, Math.round(roadKm * 2 * perKm / 50) * 50) * persons;
    var sameDistrict = !!(from && dest && from.name === dest.name);
    // নিজের জেলাতেই ঘোরা: দূরপাল্লার ভাড়া নয়, স্থানীয় যাতায়াত আনুমানিক
    if (sameDistrict) transport = 200 * persons;
    // হোটেল: সাইটের নিজের তালিকার সবচেয়ে কম দামের দিকের হোটেলগুলো থেকে
    var dh = hotels.filter(function (h) {
      return h.d === dest.name && h.pm;
    }).sort(function (a, b) { return a.pm - b.pm; });
    var rooms = Math.ceil(persons / 2);
    var hotelPerNight = dh.length
      ? dh[Math.min(dh.length - 1, Math.floor(dh.length * 0.25))].pm
      : (style === "comfort" ? 3500 : 1800);
    if (style === "comfort" && dh.length)
      hotelPerNight = dh[Math.min(dh.length - 1, Math.floor(dh.length * 0.6))].pm;
    var hotelCost = hotelPerNight * rooms * nights;
    var foodPerDay = style === "comfort" ? 900 : 550;
    var food = foodPerDay * persons * days;
    var local = (sameDistrict ? 250 : 350) * persons * days; // স্থানীয় যাতায়াত আনুমানিক
    var entry = 200 * persons * days; // প্রবেশ ফি/ছোট খরচ আনুমানিক
    var total = transport + hotelCost + food + local + entry;
    var perPerson = total / persons;
    var diff = budget - total;
    // দিন অনুযায়ী জায়গা ভাগ (বন্ধ জায়গা বাদ)
    var spots = placesOf(dest.name).filter(function (p) {
      return !isClosedPlace(p);
    });
    // দূরের জায়গা (সেন্ট মার্টিন/ইনানী…) কাছের জায়গার সঙ্গে একদিনে নয়
    var FAR = ["সেন্ট মার্টিন", "ইনানী", "টেকনাফ", "সাজেক", "বগালেক",
               "কেওক্রাডং", "নাফাখুম", "সোনাদিয়া", "মহেশখালী", "নিঝুম"];
    var isFar = function (p) {
      return FAR.some(function (f) { return String(p.name).indexOf(f) >= 0; });
    };
    var nearSpots = spots.filter(function (p) { return !isFar(p); });
    var farSpots = spots.filter(isFar);
    var chunks = [], leftoverSpots = [];
    var nearDays = Math.min(days, Math.ceil(nearSpots.length / 4) || 0);
    for (var nd = 0; nd < nearDays; nd++)
      chunks.push(nearSpots.slice(nd * 4, (nd + 1) * 4));
    leftoverSpots = nearSpots.slice(nearDays * 4);
    farSpots.forEach(function (p) {
      if (chunks.length < days) chunks.push([p]);
      else leftoverSpots.push(p);
    });
    while (chunks.length < days) chunks.push([]);
    var dayHtml = "", dayText = [];
    for (var d = 0; d < days; d++) {
      var todays = chunks[d] || [];
      var label = d === 0 ? "পৌঁছে বিশ্রাম, তারপর" :
        (d === days - 1 ? "শেষ দিন" : "ঘোরাঘুরি");
      var items = todays.length ? todays.map(function (p) {
        return '<a href="' + root() + "posts/" + esc(p.slug) + '">' +
          esc(p.name) + "</a>";
      }).join(" · ") : "জেলা গাইড দেখে পছন্দের জায়গা বেছে নিন";
      dayHtml += '<div class="f7-day"><b>' + bn(d + 1) + "ম দিন</b><span>" +
        label + ": " + items + "</span></div>";
      dayText.push(bn(d + 1) + "ম দিন: " +
        (todays.map(function (p) { return p.name; }).join(", ") || "নিজের পছন্দ"));
    }
    if (leftoverSpots.length) {
      dayHtml += '<div class="f7-day"><b>আরও জায়গা</b><span>আলাদা দিন লাগবে: ' +
        leftoverSpots.map(function (p) { return esc(p.name); }).join(" · ") +
        "</span></div>";
    }
    var warn = closedWarning(dest.name);
    var verdict = diff >= 0
      ? "✅ বাজেটের মধ্যে আছে — প্রায় " + money(diff) + " হাতে থাকবে (আনুমানিক)।"
      : "⚠️ বাজেটের চেয়ে প্রায় " + money(-diff) +
        " বেশি লাগতে পারে। দিন কমালে, কম দামের হোটেল নিলে বা দল বড় হলে খরচ কমবে।";
    var rows = [
      ["🚌 যাতায়াত (আসা-যাওয়া)", transport,
        roadKm ? "সড়কপথে প্রায় " + bn(roadKm) + " কিমি আনুমানিক" : "আনুমানিক"],
      ["🏨 হোটেল (" + bn(nights) + " রাত, " + bn(rooms) + " রুম)", hotelCost,
        sameDistrict ? "নিজের জেলা — বাসায় ফিরলে এই খরচ লাগবে না (ঐচ্ছিক)"
          : (dh.length ? "সাইটের তালিকার হোটেলের আনুমানিক দাম থেকে" : "আনুমানিক ধারণা")],
      ["🍽️ খাবার (" + bn(days) + " দিন)", food, "জনপ্রতি দিনে প্রায় " + money(foodPerDay)],
      ["🛺 স্থানীয় যাতায়াত", local, "রিকশা/নৌকা/স্থানীয় বাস আনুমানিক"],
      ["🎟️ প্রবেশ ফি ও ছোট খরচ", entry, "আনুমানিক"]
    ];
    $("f7AiResult").innerHTML =
      (warn ? '<p class="f5-alert">' + esc(warn) + "</p>" : "") +
      '<div class="f7-plan-head"><strong>' + esc(from.name) + " → " +
      esc(dest.name) + "</strong><span>" + bn(days) + " দিন · " +
      bn(persons) + " জন · মোট আনুমানিক <b>" + money(total) +
      "</b> (জনপ্রতি " + money(perPerson) + ")</span></div>" +
      '<p class="f7-verdict">' + verdict +
      (sameDistrict && hotelCost
        ? " নিজের জেলায় ঘুরলে হোটেল ছাড়া আনুমানিক " + money(total - hotelCost) + "।"
        : "") + "</p>" +
      '<div class="f5-table-wrap"><table class="f5-table"><thead><tr>' +
      "<th>খরচের খাত</th><th>আনুমানিক</th><th>কীভাবে ধরা</th></tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr><th>" + r[0] + "</th><td><b>" + money(r[1]) +
          "</b></td><td>" + esc(r[2]) + "</td></tr>";
      }).join("") + "</tbody></table></div>" + dayHtml +
      '<p class="st-note">এই প্ল্যান কোনো বাইরের API ছাড়া সাইটের নিজের জায়গা-হোটেলের তথ্য থেকে ব্রাউজারেই তৈরি। সব খরচ আনুমানিক ধারণা মাত্র — ভাড়া, হোটেলের দাম ও প্রবেশ ফি বদলাতে পারে, যাওয়ার আগে যাচাই করুন। <a href="' +
      root() + "districts/" + esc(dest.slug) + '">' + esc(dest.name) +
      ' জেলা গাইড</a> · <a href="' + root() + 'hotels">হোটেলের তালিকা</a></p>';
    lastPlanText = "আমার ভ্রমণ প্ল্যান: " + from.name + " → " + dest.name +
      " (" + bn(days) + " দিন, " + bn(persons) + " জন)\nমোট আনুমানিক " +
      money(total) + " (জনপ্রতি " + money(perPerson) + ")\n" +
      dayText.join("\n") + "\nখরচ আনুমানিক — যাচাই করে নিন।\n" +
      "https://vromonargolpo.com/smart-tools/ai-budget-plan";
  }
  safeInit("ai-budget-plan", function () {
  $("f7AiBtn").addEventListener("click", makePlan);
  $("f7AiCopy").addEventListener("click", function () {
    if (!lastPlanText) makePlan();
    var done = function () { $("f7AiCopy").textContent = "✅ কপি হয়েছে"; };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(lastPlanText).then(done, done);
    else done();
    setTimeout(function () {
      if ($("f7AiCopy")) $("f7AiCopy").textContent = "📋 প্ল্যান কপি করুন";
    }, 2000);
  });
  });

  /* ---------- ২) ভিড় মিটার (আনুমানিক ধারণা, লাইভ তথ্য নয়) ---------- */
  var FAMOUS = ["কক্সবাজার", "সেন্ট মার্টিন", "সুন্দরবন", "কুয়াকাটা",
    "শ্রীমঙ্গল", "জাফলং", "বিছানাকান্দি", "টাঙ্গুয়ার হাওর", "রাঙ্গামাটি",
    "কাপ্তাই", "লালবাগ", "আহসান মঞ্জিল", "পতেঙ্গা", "সাজেক", "বান্দরবান",
    "নিঝুম", "ষাট গম্বুজ", "পাহাড়পুর"];
  safeInit("crowd-meter", function () {
  $("f7CrowdPlace").innerHTML = places.map(function (p) {
    return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
      " — " + esc(p.district) + "</option>";
  }).join("");
  // ডিফল্ট কক্সবাজার সৈকত জাতীয় জায়গা
  var defPlace = places.filter(function (p) {
    return /কক্সবাজার/.test(p.name);
  })[0];
  if (defPlace) $("f7CrowdPlace").value = defPlace.slug;
  $("f7CrowdDate").value = todayIso();
  });
  function crowdScore(p, date, hour) {
    var score = 25, reasons = [];
    var famous = FAMOUS.some(function (f) {
      return (p.name + p.district).indexOf(f) >= 0;
    });
    if (famous) { score += 25; reasons.push("বিখ্যাত জায়গা — সাধারণত ভিড় বেশি থাকে"); }
    var dow = date.getDay();
    if (dow === 5 || dow === 6) {
      score += 25; reasons.push(DAYS[dow] + " — সাপ্তাহিক ছুটির দিন");
    }
    var iso = date.getFullYear() + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
    var hol = holidayOn(iso);
    if (hol) {
      score += 25;
      reasons.push("সরকারি ছুটি: " + hol.name +
        (hol.moon ? " (চাঁদ দেখার ওপর নির্ভরশীল, তারিখ বদলাতে পারে)" : ""));
    }
    var m = date.getMonth();
    if (m === 11 || m === 0 || m === 1) {
      score += 12; reasons.push("শীতের মৌসুম — ভ্রমণের ভরা সময়");
    } else if (m >= 5 && m <= 8) {
      score -= 8; reasons.push("বর্ষা মৌসুম — সাধারণত ভিড় কম থাকে");
    }
    if (hour >= 10 && hour <= 13) { score += 10; reasons.push("দুপুরের দিক — দিনের সবচেয়ে ব্যস্ত সময়"); }
    else if (hour >= 16 && hour <= 19) { score += 12; reasons.push("বিকেল-সন্ধ্যা — সূর্যাস্ত দেখতে ভিড় বাড়ে"); }
    else if (hour < 8) { score -= 12; reasons.push("খুব সকাল — তুলনামূলক ফাঁকা থাকে"); }
    return { score: Math.max(5, Math.min(98, score)), reasons: reasons };
  }
  function renderCrowd() {
    if (!$("f7CrowdPlace") || !$("f7CrowdResult")) return;
    var p = places.filter(function (x) {
      return x.slug === $("f7CrowdPlace").value;
    })[0] || places[0];
    if (!p) return;
    var dateVal = $("f7CrowdDate").value || todayIso();
    var date = new Date(dateVal + "T12:00:00");
    var hour = +$("f7CrowdTime").value;
    var r = crowdScore(p, date, hour);
    var level = r.score >= 75 ? ["🔴 খুব ভিড় হতে পারে", "#c62828"] :
      r.score >= 55 ? ["🟠 মোটামুটি ভিড় হতে পারে", "#ef6c00"] :
      r.score >= 35 ? ["🟡 হালকা ভিড় হতে পারে", "#f9a825"] :
      ["🟢 তুলনামূলক ফাঁকা থাকতে পারে", "#2e7d32"];
    var warn = isClosedPlace(p) ? closedWarning(p.district) : "";
    $("f7CrowdResult").innerHTML =
      (warn ? '<p class="f5-alert">' + esc(warn) + "</p>" : "") +
      '<div class="f7-crowd-head"><strong>' + esc(p.name) + "</strong><span>" +
      DAYS[date.getDay()] + ", " + bnDate(dateVal) + "</span></div>" +
      '<div class="f7-meter"><div class="f7-meter-fill" style="width:' +
      r.score + "%;background:" + level[1] + '"></div></div>' +
      '<p class="f7-crowd-level" style="color:' + level[1] + '">' +
      level[0] + " — আনুমানিক " + bn(r.score) + "%</p>" +
      (r.reasons.length
        ? "<ul class=\"f7-reasons\">" + r.reasons.map(function (x) {
            return "<li>" + esc(x) + "</li>";
          }).join("") + "</ul>"
        : '<p class="st-note">বিশেষ কোনো ভিড়ের কারণ পাওয়া যায়নি।</p>') +
      '<p class="st-note">এটি লাইভ তথ্য নয় — ছুটির দিন, মৌসুম, সময় আর জায়গার জনপ্রিয়তা থেকে হিসাব করা আনুমানিক ধারণা। আসল অবস্থা দিনভেদে বদলাতে পারে। <a href="' +
      root() + "posts/" + esc(p.slug) + '">জায়গার গাইড পড়ুন →</a></p>';
  }
  safeInit("crowd-meter", function () {
    ["f7CrowdPlace", "f7CrowdDate", "f7CrowdTime"].forEach(function (id) {
      $(id).addEventListener("change", renderCrowd);
    });
    renderCrowd();
  });

  /* ---------- ৩) স্থানীয় ইভেন্ট (সরকারি ছুটি + মৌসুমি ধারণা) ---------- */
  safeInit("local-events", function () { $("f7EventFrom").value = todayIso(); });
  function renderEvents() {
    if (!$("f7EventDistrict") || !$("f7EventResult")) return;
    var dest = districtByName($("f7EventDistrict").value);
    var from = $("f7EventFrom").value || todayIso();
    var all = (window.HOLIDAYS_ALL || []).filter(function (h) {
      return h.date >= from;
    }).slice(0, 8);
    var spots = placesOf(dest.name).filter(function (p) {
      return !isClosedPlace(p);
    }).slice(0, 4);
    var warn = closedWarning(dest.name);
    $("f7EventResult").innerHTML =
      (warn ? '<p class="f5-alert">' + esc(warn) + "</p>" : "") +
      '<h3 class="f5-subhead">📅 সামনের সরকারি ছুটি ও উৎসবের দিন</h3>' +
      (all.length ? all.map(function (h) {
        var d = new Date(h.date + "T12:00:00");
        return '<div class="f7-event"><span class="f7-event-date">' +
          bnDate(h.date) + "<small>" + DAYS[d.getDay()] + "</small></span>" +
          "<span><b>" + esc(h.name) + "</b><small>" + esc(h.type) +
          (h.moon ? " · চাঁদ দেখার ওপর নির্ভরশীল, তারিখ বদলাতে পারে" : "") +
          (h.note ? " · " + esc(h.note) : "") + "</small></span></div>";
      }).join("") : '<p class="st-note">এই তারিখের পরের ছুটির তথ্য হালনাগাদ হচ্ছে — সরকারি ঘোষণা যাচাই করুন।</p>') +
      '<h3 class="f5-subhead">📍 ' + esc(dest.name) +
      " গেলে যা দেখবেন</h3>" +
      '<div class="f5-guide-links">' + spots.map(function (p) {
        return '<a href="' + root() + "posts/" + esc(p.slug) + '">' +
          esc(p.name) + "</a>";
      }).join("") +
      '<a href="' + root() + "districts/" + esc(dest.slug) + '">জেলা গাইড →</a></div>' +
      '<p class="st-note">স্থানীয় মেলা/উৎসবের নির্দিষ্ট তারিখ এলাকাভেদে বদলায় — আমরা যাচাই ছাড়া তারিখ বানিয়ে দেখাই না। যাওয়ার আগে জেলা প্রশাসন/স্থানীয় ঘোষণা যাচাই করুন। মেলা ও উৎসবের ধারণা পেতে <a href="' +
      root() + 'public-holidays">সরকারি ছুটির তালিকা</a> দেখুন।</p>';
  }
  safeInit("local-events", function () {
    $("f7EventBtn").addEventListener("click", renderEvents);
    renderEvents();
  });

  /* ---------- ৪) ছবি এডিট ফিল্টার (Canvas, ছবি ফোনেই থাকে) ---------- */
  var filterImg = null, filterName = "original";
  var PRESETS = {
    original: [100, 100, 100, 0, 0],
    sunset: [108, 112, 135, 18, 25],
    sea: [105, 108, 130, -12, 0],
    hill: [102, 110, 125, 0, 0],
    cinema: [98, 118, 88, 0, 22],
    bw: [104, 112, 0, 0, 0]
  };
  function drawFilter() {
    var canvas = $("f7FilterCanvas");
    if (!filterImg) return;
    var maxW = 1080;
    var scale = Math.min(1, maxW / filterImg.naturalWidth);
    canvas.width = Math.round(filterImg.naturalWidth * scale);
    canvas.height = Math.round(filterImg.naturalHeight * scale);
    var ctx = canvas.getContext("2d");
    var b = +$("f7Bright").value, c = +$("f7Contrast").value,
        s = +$("f7Saturate").value;
    var preset = PRESETS[filterName] || PRESETS.original;
    ctx.filter = "brightness(" + b + "%) contrast(" + c +
      "%) saturate(" + s + "%) hue-rotate(" + preset[3] +
      "deg) sepia(" + preset[4] + "%)";
    ctx.drawImage(filterImg, 0, 0, canvas.width, canvas.height);
    ctx.filter = "none";
    // নিচে ব্র্যান্ড লাইন — বদলানো/মোছা যাবে না
    var barH = Math.max(44, Math.round(canvas.height * 0.055));
    var grad = ctx.createLinearGradient(0, canvas.height - barH * 1.8, 0, canvas.height);
    grad.addColorStop(0, "rgba(4,20,42,0)");
    grad.addColorStop(1, "rgba(4,20,42,.88)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, canvas.height - barH * 1.8, canvas.width, barH * 1.8);
    ctx.fillStyle = "#fff";
    ctx.font = "700 " + Math.round(barH * 0.52) + "px 'Hind Siliguri',sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("vromonargolpo.com", canvas.width / 2,
      canvas.height - barH * 0.38);
    canvas.hidden = false;
  }
  safeInit("photo-filter", function () {
  $("f7FilterUpload").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      filterImg = img;
      drawFilter();
      $("f7FilterStatus").textContent =
        "ছবি তৈরি — ফিল্টার বেছে ডাউনলোড করুন। ছবি সার্ভারে যায়নি।";
    };
    img.onerror = function () {
      $("f7FilterStatus").textContent = "ছবিটা পড়া যায়নি, অন্য ছবি দিন।";
    };
    img.src = url;
  });
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-f7-filter]"), function (btn) {
      btn.addEventListener("click", function () {
        filterName = btn.getAttribute("data-f7-filter");
        var preset = PRESETS[filterName] || PRESETS.original;
        $("f7Bright").value = preset[0];
        $("f7Contrast").value = preset[1];
        $("f7Saturate").value = preset[2];
        Array.prototype.forEach.call(
          document.querySelectorAll("[data-f7-filter]"), function (b) {
            b.classList.toggle("f7-chip-on", b === btn);
          });
        drawFilter();
      });
    });
  ["f7Bright", "f7Contrast", "f7Saturate"].forEach(function (id) {
    $(id).addEventListener("input", drawFilter);
  });
  $("f7FilterDownload").addEventListener("click", function () {
    var canvas = $("f7FilterCanvas");
    if (!filterImg) {
      $("f7FilterStatus").textContent = "আগে একটা ছবি আপলোড করুন।";
      return;
    }
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], "vromonargolpo-photo.png",
        { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "vromonargolpo-photo.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, "image/png");
  });
  });

  /* ---------- ৫) ভ্রমণ সঙ্গী খোঁজা (আমন্ত্রণ লিংক, ভুয়া প্রোফাইল নয়) ---------- */
  function compData() {
    return {
      n: $("f7CompName").value.trim().slice(0, 40),
      d: $("f7CompDistrict").value,
      t: $("f7CompDate").value,
      i: $("f7CompInterest").value,
      b: $("f7CompBudget").value
    };
  }
  function encodeComp(obj) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeComp(s) {
    try {
      s = s.replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }
  function compSummary(c) {
    return (c.n ? esc(c.n) + " · " : "") + esc(c.d) +
      (c.t ? " · " + bnDate(c.t) : "") + " · " + esc(c.i) +
      (c.b ? " · বাজেট " + esc(c.b) : "");
  }
  safeInit("travel-companion", function () {
  $("f7CompDate").value = todayIso();
  $("f7CompLinkBtn").addEventListener("click", function () {
    var c = compData();
    var url = location.origin + location.pathname +
      "?companion=" + encodeComp(c) + "#travel-companion";
    var text = "আমি " + c.d + " যাওয়ার প্ল্যান করছি" +
      (c.t ? " (" + bnDate(c.t) + ")" : "") +
      " — তুমিও গেলে এই লিংকে তোমার প্ল্যান মিলিয়ে দেখো: " + url;
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ সঙ্গী — ভ্রমণ আর গল্প", text: text, url: url })
        .catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        $("f7CompResult").innerHTML =
          '<p class="f7-verdict">✅ আমন্ত্রণ লিংক কপি হয়েছে — বন্ধুকে পাঠিয়ে দিন।</p>';
      });
    }
    $("f7CompResult").innerHTML =
      '<p class="f7-verdict">🔗 আপনার আমন্ত্রণ লিংক তৈরি:</p>' +
      '<p class="f7-link-box">' + esc(url) + "</p>" +
      '<p class="st-note">বন্ধু লিংক খুলে নিজের প্ল্যান দিলে দুজনের মিলের শতাংশ দেখাবে। কোনো তথ্য সার্ভারে সেভ হয় না — লিংকের ভেতরেই থাকে, তাই অপরিচিত কাউকে পাঠাবেন না।</p>';
  });
  // আমন্ত্রণ লিংক থেকে এলে বন্ধুর প্ল্যান দেখিয়ে তুলনা
  var compParam = new URLSearchParams(location.search).get("companion");
  var friend = compParam ? decodeComp(compParam) : null;
  if (friend && friend.d) {
    $("f7CompFriend").innerHTML =
      '<div class="f7-friend"><strong>👋 বন্ধুর প্ল্যান</strong><span>' +
      compSummary(friend) + "</span><small>নিচে আপনার প্ল্যান দিয়ে " +
      "“মিল দেখুন” চাপলেই দুজনের মিলের শতাংশ দেখাবে।</small></div>";
    $("f7CompDistrict").value = friend.d;
    if (friend.t) $("f7CompDate").value = friend.t;
    var matchBtn = document.createElement("button");
    matchBtn.type = "button";
    matchBtn.className = "st-btn st-btn-main";
    matchBtn.textContent = "💚 মিল দেখুন";
    matchBtn.addEventListener("click", function () {
      var mine = compData();
      var score = 0, why = [];
      if (mine.d === friend.d) { score += 45; why.push("একই জায়গা: " + mine.d); }
      if (mine.t && friend.t) {
        var diffDays = Math.abs(
          (new Date(mine.t) - new Date(friend.t)) / 86400000);
        if (diffDays === 0) { score += 30; why.push("একই তারিখ"); }
        else if (diffDays <= 3) { score += 18; why.push("তারিখ কাছাকাছি"); }
        else if (diffDays <= 7) { score += 8; why.push("একই সপ্তাহে"); }
      }
      if (mine.i === friend.i) { score += 15; why.push("একই পছন্দ: " + mine.i); }
      if (mine.b && mine.b === friend.b) { score += 10; why.push("বাজেটের ধারণা একই"); }
      var label = score >= 75 ? "🎉 দারুণ মিল — একসাথে প্ল্যান করা যায়!" :
        score >= 45 ? "👍 ভালো মিল — কথা বলে তারিখ ঠিক করুন।" :
        "🤔 মিল কম — জায়গা বা তারিখ বদলে আবার দেখুন।";
      $("f7CompResult").innerHTML =
        '<div class="f7-match-score"><b>' + bn(score) + "%</b><span>" +
        label + "</span></div>" +
        (why.length ? '<ul class="f7-reasons">' + why.map(function (w) {
          return "<li>" + esc(w) + "</li>";
        }).join("") + "</ul>" : "") +
        '<p class="st-note">অপরিচিত কারো সঙ্গে গেলে পরিচয় যাচাই করুন, পরিবারকে জানিয়ে যান, টাকা-পয়সার হিসাব আগেই পরিষ্কার করুন।</p>';
    });
    $("f7CompActions").appendChild(matchBtn);
  }
  });
})();
