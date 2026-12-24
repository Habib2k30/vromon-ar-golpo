// Future5 স্মার্ট টুলস — আবহাওয়া অ্যালার্ট, হোটেল তুলনা, খরচ ভাগ,
// জরুরি SOS ও স্থানীয় গাইড। সব ব্রাউজারেই চলে; আবহাওয়া Open-Meteo
// থেকে লাইভ আসে, হোটেল/জায়গা সাইটের নিজের ডেটা থেকে।
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || {};
  var places = DATA.places || [], districts = DATA.districts || [],
      hotels = DATA.hotels || [];
  var $ = function (id) { return document.getElementById(id); };
  if (!$("weather-alert") && !$("hotel-compare") && !$("expense-split") && !$("emergency-sos") && !$("local-guide")) return;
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
    return "৳" + bn(Math.round(n).toLocaleString("en-IN"));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function enPrefix() {
    var p = location.pathname.split("/").filter(Boolean);
    var i = p.indexOf("smart-tools");
    return (i > 0 && p[i - 1] === "en") ? "en/" : "";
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
  ["f5WeatherDistrict", "f5HotelDistrict", "f5SosDistrict", "f5GuideDistrict"]
    .forEach(function (id) { fillDistricts($(id), "কক্সবাজার"); });

  /* ---------- ১) লাইভ আবহাওয়া অ্যালার্ট ---------- */
  var WMO = {
    0: ["☀️", "পরিষ্কার আকাশ"], 1: ["🌤️", "প্রায় পরিষ্কার"],
    2: ["⛅", "আংশিক মেঘলা"], 3: ["☁️", "মেঘলা"],
    45: ["🌫️", "কুয়াশা"], 48: ["🌫️", "কুয়াশা"],
    51: ["🌦️", "হালকা গুঁড়ি বৃষ্টি"], 53: ["🌦️", "গুঁড়ি বৃষ্টি"],
    55: ["🌧️", "গুঁড়ি বৃষ্টি"], 61: ["🌧️", "হালকা বৃষ্টি"],
    63: ["🌧️", "বৃষ্টি"], 65: ["🌧️", "ভারী বৃষ্টি"],
    80: ["🌦️", "বৃষ্টির ঝাপটা"], 81: ["🌧️", "বৃষ্টির ঝাপটা"],
    82: ["⛈️", "প্রবল বৃষ্টির ঝাপটা"], 95: ["⛈️", "বজ্রঝড়"],
    96: ["⛈️", "শিলাসহ বজ্রঝড়"], 99: ["⛈️", "শিলাসহ বজ্রঝড়"]
  };
  function wmo(code) { return WMO[code] || ["🌡️", "আবহাওয়া"]; }
  function fetchWeather(d) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + d.lat +
      "&longitude=" + d.lng +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max" +
      "&timezone=Asia%2FDhaka&forecast_days=3";
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
  }
  function weatherAlerts(j) {
    var out = [], daily = j.daily || {}, cur = j.current || {};
    var rain = (daily.precipitation_probability_max || [])[0] || 0;
    var rain2 = (daily.precipitation_probability_max || [])[1] || 0;
    var wind = Math.max(cur.wind_speed_10m || 0,
      (daily.wind_speed_10m_max || [])[0] || 0);
    var codes = daily.weather_code || [];
    if (codes.indexOf(95) >= 0 || codes.indexOf(96) >= 0 || codes.indexOf(99) >= 0)
      out.push("⛈️ বজ্রঝড়ের সম্ভাবনা আছে — খোলা জায়গা, নদী ও সমুদ্র এড়িয়ে চলুন।");
    if (rain >= 60) out.push("🌧️ আজ বৃষ্টির সম্ভাবনা বেশি (" + bn(rain) + "%) — ছাতা/রেইনকোট রাখুন, পাহাড়ি পথে সাবধান।");
    else if (rain2 >= 60) out.push("🌧️ আগামীকাল বৃষ্টির সম্ভাবনা বেশি (" + bn(rain2) + "%) — পরিকল্পনায় রাখুন।");
    if (wind >= 40) out.push("💨 বাতাস জোরে বইতে পারে (প্রায় " + bn(Math.round(wind)) + " কিমি/ঘণ্টা) — নৌকা/লঞ্চে ওঠার আগে যাচাই করুন।");
    if ((cur.temperature_2m || 0) >= 36)
      out.push("🥵 গরম বেশি — পানি সঙ্গে রাখুন, দুপুরে রোদ এড়িয়ে চলুন।");
    return out;
  }
  function showWeather() {
    if (!$("f5WeatherDistrict") || !$("f5WeatherResult")) return;
    var d = districtByName($("f5WeatherDistrict").value), box = $("f5WeatherResult");
    if (!d || d.lat == null) { box.innerHTML = "<p>এই জেলার স্থানাঙ্ক পাওয়া যায়নি।</p>"; return; }
    box.innerHTML = '<p class="st-status">আবহাওয়া আনা হচ্ছে…</p>';
    fetchWeather(d).then(function (j) {
      var cur = j.current || {}, daily = j.daily || {};
      var cond = wmo(cur.weather_code);
      var alerts = weatherAlerts(j);
      var days = ["আজ", "আগামীকাল", "পরশু"].map(function (label, i) {
        if (!daily.time || !daily.time[i]) return "";
        var c = wmo(daily.weather_code[i]);
        return '<div class="f5-day"><b>' + label + "</b><span>" + c[0] + " " +
          esc(c[1]) + "</span><small>" +
          bn(Math.round(daily.temperature_2m_min[i])) + "°–" +
          bn(Math.round(daily.temperature_2m_max[i])) + "° · বৃষ্টি " +
          bn(daily.precipitation_probability_max[i] || 0) + "%</small></div>";
      }).join("");
      box.innerHTML =
        (alerts.length ? '<div class="f5-alert">' + alerts.map(esc).join("<br>") + "</div>" : "") +
        '<div class="f5-weather-main"><div class="f5-temp">' + cond[0] + " " +
        bn(Math.round(cur.temperature_2m)) + "°C</div><div><strong>" +
        esc(d.name) + " — " + esc(cond[1]) + "</strong><br><small>অনুভূত " +
        bn(Math.round(cur.apparent_temperature)) + "°C · আর্দ্রতা " +
        bn(cur.relative_humidity_2m) + "% · বাতাস " +
        bn(Math.round(cur.wind_speed_10m)) + " কিমি/ঘণ্টা</small></div></div>" +
        '<div class="f5-days">' + days + "</div>" +
        '<p class="st-note">তথ্য: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · জেলা সদরের আনুমানিক হিসাব, জায়গাভেদে আলাদা হতে পারে।</p>';
      try {
        localStorage.setItem("vrg-weather-district", d.name);
        if (localStorage.getItem("vrg-weather-alert") === "1" &&
            alerts.length && "Notification" in window &&
            Notification.permission === "granted") {
          new Notification("ভ্রমণ আর গল্প — আবহাওয়া অ্যালার্ট",
            { body: d.name + ": " + alerts[0].replace(/<[^>]+>/g, "") });
        }
      } catch (e) {}
    }).catch(function () {
      box.innerHTML = '<p class="st-status">আবহাওয়া আনা যায়নি — ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।</p>';
    });
  }
  safeInit("weather-alert", function () {
  $("f5WeatherBtn").addEventListener("click", showWeather);
  $("f5WeatherDistrict").addEventListener("change", showWeather);
  $("f5WeatherNotify").addEventListener("click", function () {
    var on = false;
    try { on = localStorage.getItem("vrg-weather-alert") === "1"; } catch (e) {}
    if (on) {
      try { localStorage.setItem("vrg-weather-alert", "0"); } catch (e) {}
      $("f5WeatherNotify").textContent = "🔔 অ্যালার্ট চালু করুন";
      return;
    }
    try { localStorage.setItem("vrg-weather-alert", "1"); } catch (e) {}
    $("f5WeatherNotify").textContent = "🔕 অ্যালার্ট বন্ধ করুন";
    if ("Notification" in window && Notification.permission === "default")
      Notification.requestPermission();
    showWeather();
  });
  try {
    var savedD = localStorage.getItem("vrg-weather-district");
    if (savedD && districtByName(savedD)) $("f5WeatherDistrict").value = savedD;
    if (localStorage.getItem("vrg-weather-alert") === "1") {
      $("f5WeatherNotify").textContent = "🔕 অ্যালার্ট বন্ধ করুন";
      showWeather();
    }
  } catch (e) {}
  });

  /* ---------- ২) হোটেল দাম তুলনা ---------- */
  var compare = [];
  function hotelCard(h, idx) {
    var picked = compare.indexOf(idx) >= 0;
    return '<div class="f5-hotel"><div><strong>' + esc(h.n) + "</strong>" +
      (h.s ? ' <span class="f5-star">' + bn(h.s) + "★</span>" : "") +
      "<br><small>📍 " + esc(h.a || h.d) + (h.ty ? " · " + esc(h.ty) : "") +
      "</small></div><div class=\"f5-hotel-price\">" +
      esc(h.p || "দাম যাচাই করুন") + "<small>প্রতি রাত (আনুমানিক)</small></div>" +
      '<button type="button" class="st-btn' + (picked ? " st-btn-blue" : "") +
      '" data-f5-hotel="' + idx + '">' +
      (picked ? "✓ তুলনায় আছে" : "＋ তুলনায় যোগ") + "</button></div>";
  }
  function renderHotels() {
    if (!$("hotel-compare")) return;
    var dName = $("f5HotelDistrict").value;
    var budget = parseInt($("f5HotelBudget").value, 10) || 0;
    var sort = $("f5HotelSort").value;
    var list = hotels.map(function (h, i) { return { h: h, i: i }; })
      .filter(function (x) {
        return x.h.d === dName && (!budget || (x.h.pm && x.h.pm <= budget));
      });
    list.sort(function (a, b) {
      if (sort === "high") return (b.h.pm || 0) - (a.h.pm || 0);
      if (sort === "star") return (b.h.s || 0) - (a.h.s || 0) ||
        (a.h.pm || 1e9) - (b.h.pm || 1e9);
      return (a.h.pm || 1e9) - (b.h.pm || 1e9);
    });
    $("f5HotelList").innerHTML = list.length
      ? '<p class="st-status">' + esc(dName) + " জেলায় " + bn(list.length) +
        "টি হোটেল/রিসোর্ট পাওয়া গেছে</p>" +
        list.slice(0, 12).map(function (x) { return hotelCard(x.h, x.i); }).join("") +
        (list.length > 12 ? '<p class="st-note">আরও ' + bn(list.length - 12) +
          'টি আছে — বাজেট বদলে বা <a href="' + root() + 'hotels">হোটেল পেজে</a> দেখুন।</p>' : "")
      : '<p class="st-status">এই বাজেটে হোটেল পাওয়া যায়নি — বাজেট বাড়িয়ে দেখুন।</p>';
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-f5-hotel]"), function (btn) {
        btn.addEventListener("click", function () {
          var idx = parseInt(btn.getAttribute("data-f5-hotel"), 10);
          var at = compare.indexOf(idx);
          if (at >= 0) compare.splice(at, 1);
          else if (compare.length >= 3) {
            alert("একসাথে সর্বোচ্চ ৩টা হোটেল তুলনা করা যাবে।");
            return;
          } else compare.push(idx);
          renderHotels();
        });
      });
    renderCompare();
  }
  function renderCompare() {
    var box = $("f5HotelCompare");
    if (!compare.length) { box.innerHTML = ""; return; }
    var rows = [
      ["দাম (আনুমানিক)", function (h) { return esc(h.p || "যাচাই করুন"); }],
      ["এলাকা", function (h) { return esc(h.a || h.d); }],
      ["ধরন", function (h) { return esc(h.ty || "—"); }],
      ["স্টার", function (h) { return h.s ? bn(h.s) + "★" : "—"; }],
      ["ফোন", function (h) {
        return h.t ? '<a href="tel:' + esc(h.t) + '">' + esc(h.ph || h.t) + "</a>" : "—";
      }],
      ["ম্যাপ", function (h) {
        return '<a href="https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent(h.n + " " + h.d + " Bangladesh") +
          '" target="_blank" rel="noopener">ম্যাপে দেখুন →</a>';
      }]
    ];
    box.innerHTML = '<h3 class="f5-subhead">⚖️ পাশাপাশি তুলনা (' +
      bn(compare.length) + '/৩)</h3><div class="f5-table-wrap"><table class="f5-table"><thead><tr><th></th>' +
      compare.map(function (i) { return "<th>" + esc(hotels[i].n) + "</th>"; }).join("") +
      "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr><th>" + r[0] + "</th>" + compare.map(function (i) {
          return "<td>" + r[1](hotels[i]) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>" +
      '<button type="button" class="st-btn" id="f5CompareClear">তুলনা মুছুন</button>';
    $("f5CompareClear").addEventListener("click", function () {
      compare = []; renderHotels();
    });
  }
  safeInit("hotel-compare", function () {
    ["f5HotelDistrict", "f5HotelBudget", "f5HotelSort"].forEach(function (id) {
      $(id).addEventListener("change", renderHotels);
    });
    renderHotels();
  });

  /* ---------- ৩) খরচ ভাগ ক্যালকুলেটর ---------- */
  var expenseKey = "vrg-expense-split";
  var members = [{ name: "আমি", paid: "" }, { name: "বন্ধু ১", paid: "" }];
  try {
    var saved = JSON.parse(localStorage.getItem(expenseKey) || "null");
    if (saved && saved.length >= 2) members = saved;
  } catch (e) {}
  function renderExpense() {
    if (!$("f5ExpenseRows")) return;
    $("f5ExpenseRows").innerHTML = members.map(function (m, i) {
      return '<div class="f5-expense-row">' +
        '<input type="text" data-f5-name="' + i + '" value="' + esc(m.name) +
        '" aria-label="নাম" maxlength="40">' +
        '<input type="number" inputmode="decimal" min="0" data-f5-paid="' + i +
        '" value="' + esc(m.paid) + '" placeholder="কত দিয়েছেন (৳)" aria-label="পরিমাণ">' +
        (members.length > 2
          ? '<button type="button" class="f5-remove" data-f5-remove="' + i +
            '" aria-label="বাদ দিন">✕</button>' : "") + "</div>";
    }).join("");
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-f5-name],[data-f5-paid]"),
      function (input) {
        input.addEventListener("input", function () {
          var isName = input.hasAttribute("data-f5-name");
          var i = parseInt(input.getAttribute(
            isName ? "data-f5-name" : "data-f5-paid"), 10);
          if (isName) members[i].name = input.value;
          else members[i].paid = input.value;
          saveExpense(); expenseResult();
        });
      });
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-f5-remove]"), function (btn) {
        btn.addEventListener("click", function () {
          members.splice(parseInt(btn.getAttribute("data-f5-remove"), 10), 1);
          saveExpense(); renderExpense();
        });
      });
    expenseResult();
  }
  function saveExpense() {
    try { localStorage.setItem(expenseKey, JSON.stringify(members)); } catch (e) {}
  }
  function expenseCalc() {
    var paid = members.map(function (m) {
      return Math.max(0, parseFloat(String(m.paid).replace(/[০-৯]/g,
        function (d) { return BN.indexOf(d); })) || 0);
    });
    var total = paid.reduce(function (a, b) { return a + b; }, 0);
    var share = members.length ? total / members.length : 0;
    var bal = paid.map(function (p, i) {
      return { name: members[i].name || ("ব্যক্তি " + bn(i + 1)), amt: p - share };
    });
    var debtors = bal.filter(function (b) { return b.amt < -0.5; })
      .map(function (b) { return { name: b.name, amt: -b.amt }; });
    var creditors = bal.filter(function (b) { return b.amt > 0.5; })
      .map(function (b) { return { name: b.name, amt: b.amt }; });
    var settle = [];
    while (debtors.length && creditors.length) {
      var pay = Math.min(debtors[0].amt, creditors[0].amt);
      settle.push(debtors[0].name + " → " + creditors[0].name + ": " + money(pay));
      debtors[0].amt -= pay; creditors[0].amt -= pay;
      if (debtors[0].amt < 0.5) debtors.shift();
      if (creditors[0].amt < 0.5) creditors.shift();
    }
    return { total: total, share: share, settle: settle };
  }
  function expenseResult() {
    if (!$("f5ExpenseResult")) return;
    var r = expenseCalc();
    $("f5ExpenseResult").innerHTML = r.total
      ? '<div class="f5-expense-summary"><div><b>' + money(r.total) +
        "</b><span>মোট খরচ</span></div><div><b>" + money(r.share) +
        "</b><span>জনপ্রতি (" + bn(members.length) + " জন)</span></div></div>" +
        (r.settle.length
          ? '<ul class="f5-settle">' + r.settle.map(function (s) {
              return "<li>💸 " + esc(s) + "</li>";
            }).join("") + "</ul>"
          : '<p class="st-status">✅ সবার হিসাব সমান — কেউ কাউকে দিতে হবে না।</p>')
      : '<p class="st-status">কে কত দিয়েছেন লিখলেই হিসাব দেখাবে।</p>';
  }
  safeInit("expense-split", function () {
  $("f5ExpenseAdd").addEventListener("click", function () {
    if (members.length >= 20) return;
    members.push({ name: "বন্ধু " + bn(members.length), paid: "" });
    saveExpense(); renderExpense();
  });
  $("f5ExpenseCopy").addEventListener("click", function () {
    var r = expenseCalc();
    var text = "🧮 ভ্রমণের খরচ ভাগ — ভ্রমণ আর গল্প\nমোট: " + money(r.total) +
      " · জনপ্রতি: " + money(r.share) + "\n" +
      (r.settle.length ? r.settle.join("\n") : "সবার হিসাব সমান।") +
      "\nvromonargolpo.com/smart-tools/expense-split";
    function done() { alert("হিসাব কপি হয়েছে — বন্ধুদের পাঠিয়ে দিন।"); }
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(function () { alert(text); });
    else alert(text);
  });
  renderExpense();
  });

  /* ---------- ৪) জরুরি SOS ---------- */
  function renderSos() {
    if (!$("f5SosDistrict") || !$("f5SosResult")) return;
    var name = $("f5SosDistrict").value, box = $("f5SosResult");
    var data = window.EMERGENCY_DATA || {};
    var row = (data.districts || []).filter(function (d) {
      return d[0] === name;
    })[0];
    box.innerHTML = row
      ? '<div class="f5-sos-district"><strong>' + esc(name) +
        ' জেলার পুলিশ সুপার (এসপি) কার্যালয়</strong><br>' +
        '<a class="f5-sos-call" href="tel:+88' + esc(row[2].replace(/-/g, "")) +
        '">📞 ' + bn(row[2]) + "</a>" +
        '<small>নম্বরটি যাত্রার আগে যাচাই করে নিন; জরুরি অবস্থায় আগে ৯৯৯-এ কল করুন।</small></div>'
      : "";
  }
  safeInit("emergency-sos", function () {
  $("f5SosDistrict").addEventListener("change", renderSos);
  renderSos();
  $("f5SosLocation").addEventListener("click", function () {
    var box = $("f5SosResult");
    if (!navigator.geolocation) {
      box.innerHTML = '<p class="st-status">এই ব্রাউজারে লোকেশন পাওয়া যাচ্ছে না — ৯৯৯-এ কল করে জায়গার নাম বলুন।</p>';
      return;
    }
    box.innerHTML = '<p class="st-status">লোকেশন নেওয়া হচ্ছে…</p>';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude.toFixed(6),
          lng = pos.coords.longitude.toFixed(6);
      var link = "https://www.google.com/maps?q=" + lat + "," + lng;
      var text = "🆘 আমার জরুরি লোকেশন: " + link +
        "\n(ভ্রমণ আর গল্প SOS — vromonargolpo.com)";
      box.innerHTML = '<div class="f5-sos-district"><strong>আপনার লোকেশন তৈরি</strong><br>' +
        '<a href="' + link + '" target="_blank" rel="noopener">' + esc(link) + "</a></div>";
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard)
        navigator.clipboard.writeText(text).then(function () {
          alert("লোকেশনের লিংক কপি হয়েছে — যাকে পাঠাবেন তাকে পাঠিয়ে দিন।");
        });
    }, function () {
      box.innerHTML = '<p class="st-status">লোকেশনের অনুমতি পাওয়া যায়নি — ব্রাউজারে লোকেশন চালু করুন, অথবা ৯৯৯-এ কল করে জায়গার নাম বলুন।</p>';
    }, { timeout: 12000, maximumAge: 60000 });
  });
  });

  /* ---------- ৫) স্থানীয় গাইড খোঁজা ---------- */
  function renderGuide() {
    if (!$("f5GuideDistrict") || !$("f5GuideResult")) return;
    var d = districtByName($("f5GuideDistrict").value);
    if (!d) return;
    var here = places.filter(function (p) { return p.district === d.name; });
    var hotelCount = hotels.filter(function (h) { return h.d === d.name; }).length;
    $("f5GuideResult").innerHTML =
      '<div class="f5-guide-head"><strong>' + esc(d.name) + " জেলা</strong><span>" +
      esc(d.division) + " বিভাগ · " + bn(here.length) + "টি দর্শনীয় জায়গা · " +
      bn(hotelCount) + "টি হোটেল/রিসোর্ট</span></div>" +
      '<div class="f5-guide-links">' +
      '<a href="' + root() + "districts/" + esc(d.slug) + '">📖 জেলা গাইড পড়ুন</a>' +
      '<a href="' + root() + enPrefix() + 'smart-tools/hotel-compare">🏨 হোটেল তুলনা</a>' +
      '<a href="' + root() + enPrefix() + 'smart-tools/weather-alert">🌦️ আবহাওয়া দেখুন</a>' +
      '<a href="' + root() + 'food-map">🍽️ বিখ্যাত খাবার</a>' +
      '<a href="' + root() + 'emergency">🆘 জরুরি নম্বর</a></div>' +
      (here.length
        ? '<div class="f5-guide-places">' + here.slice(0, 8).map(function (p) {
            return '<a href="' + root() + "posts/" + esc(p.slug) + '">' +
              (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : "") +
              "<span>" + esc(p.name) + "</span></a>";
          }).join("") + "</div>"
        : "") +
      '<div class="f5-checklist"><strong>✅ গাইড নেওয়ার আগে যাচাই করুন</strong><ul>' +
      "<li>গাইডের পরিচয়পত্র ও ফোন নম্বর দেখে নিন</li>" +
      "<li>মোট খরচ, সময় আর কোথায় কোথায় যাবেন — আগেই ঠিক করুন</li>" +
      "<li>বড় অগ্রিম টাকা দেবেন না; কাজ শেষে বাকি টাকা দিন</li>" +
      "<li>বন্ধ/নিষিদ্ধ জায়গায় (যেমন সাজেক, বান্দরবানের নিষিদ্ধ উপজেলা) যাওয়ার প্রতিশ্রুতি দিলে সাবধান</li>" +
      "</ul></div>";
  }
  safeInit("local-guide", function () {
    $("f5GuideDistrict").addEventListener("change", renderGuide);
    renderGuide();
  });
})();
