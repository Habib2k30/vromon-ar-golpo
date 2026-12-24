/* Future9 স্মার্ট টুলস — ক্যালেন্ডার শেয়ার, স্থানীয় আবহাওয়া রিপোর্ট,
   ছবি লোকেশন ট্যাগ, ট্রিপ বাজেট অ্যালার্ট ও বন্ধু রিভিউ।
   ক্যালেন্ডার/বাজেট/রিভিউ ব্রাউজারে + লগইন থাকলে অ্যাকাউন্টে সেভ থাকে।
   আবহাওয়া Open-Meteo থেকে আসে; ছবি ফোনেই থাকে। */
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || {};
  var places = DATA.places || [], districts = DATA.districts || [];
  function $(id) { return document.getElementById(id); }
  if (!$("calendar-share") && !$("local-weather-report") && !$("photo-location-tag") && !$("trip-budget-alert") && !$("friend-review")) return;
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  // অ্যাকাউন্টে সেভের JSON: সীমা পেরোলে কেটে নষ্ট JSON পাঠানো
  // যাবে না — null ফিরলে অ্যাকাউন্ট সেভ বাদ, ব্রাউজারের কপি থাকে।
  function accountJson(obj, cap) {
    var s = JSON.stringify(obj);
    return s.length <= cap ? s : null;
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "৳" + bn(Math.round(Number(n) || 0).toLocaleString("en-IN")); }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function toolUrl(slug, query) {
    var p = location.pathname.split("/").filter(Boolean);
    var i = p.indexOf("smart-tools");
    var en = (i > 0 && p[i - 1] === "en") ? "en/" : "";
    return "https://vromonargolpo.com/" + en + "smart-tools/" + slug +
      (query ? "?" + query : "");
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function shareOrCopy(text, url, statusEl, okMsg) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url })
        .then(function () { if (statusEl) statusEl.textContent = okMsg || "📤 শেয়ার হয়েছে।"; })
        .catch(function () {});
      return;
    }
    var full = text + (url ? "\n" + url : "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(full).then(function () {
        if (statusEl) statusEl.textContent = "📋 কপি হয়েছে — বন্ধুদের পাঠান।";
      }).catch(function () { if (statusEl) statusEl.textContent = full; });
    } else if (statusEl) statusEl.textContent = full;
  }
  function encodeObj(o) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(o))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeObj(s) {
    try {
      s = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }
  function dhakaToday(offset) {
    var d = new Date(Date.now() + 6 * 3600 * 1000 + (offset || 0) * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return iso || "";
    if (+iso.slice(5, 7) < 1 || +iso.slice(5, 7) > 12 ||
        +iso.slice(8, 10) < 1 || +iso.slice(8, 10) > 31) return bn(iso);
    try {
      return new Date(iso + "T12:00:00+06:00").toLocaleDateString("bn-BD",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return bn(iso); }
  }

  /* ---------- সেভ করা অবস্থা (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var state = { calendar: {}, budget: { total: 15000, expenses: [] }, reviews: [] };
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (raw.calendar && typeof raw.calendar === "object") state.calendar = raw.calendar;
    if (raw.budget && typeof raw.budget === "object") {
      state.budget.total = Math.max(0, Number(raw.budget.total) || 0);
      state.budget.expenses = (Array.isArray(raw.budget.expenses) ? raw.budget.expenses : [])
        .slice(0, 100).map(function (x) {
          return { label: String(x.label || "").slice(0, 80),
                   amount: Math.max(0, Number(x.amount) || 0) };
        }).filter(function (x) { return x.label && x.amount > 0; });
    }
    if (Array.isArray(raw.reviews)) {
      state.reviews = raw.reviews.slice(0, 100).map(function (x) {
        return { place: String(x.place || "").slice(0, 120),
                 slug: String(x.slug || "").slice(0, 100),
                 district: String(x.district || "").slice(0, 60),
                 name: String(x.name || "").slice(0, 80),
                 rating: Math.max(1, Math.min(5, Number(x.rating) || 5)),
                 text: String(x.text || "").slice(0, 600),
                 date: String(x.date || "").slice(0, 20) };
      }).filter(function (x) { return x.place && x.text; });
    }
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future9") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future9", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture9) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f9SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture9(json).then(function (ok) {
        var el = $("f9SaveNote");
        if (el) el.textContent = ok
          ? "☁️ ক্যালেন্ডার, বাজেট ও রিভিউ আপনার অ্যাকাউন্টে সেভ আছে।"
          : "💾 তথ্য এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
      }).catch(function () {});
    }, 500);
  }
  function pullAccount() {
    if (!window.VRGAuth || !window.VRGAuth.loadFuture9) return;
    var tries = 0;
    (function pull() {
      if (!currentUser()) { if (++tries < 10) setTimeout(pull, 1500); return; }
      window.VRGAuth.loadFuture9().then(function (json) {
        if (json) {
          try {
            cleanState(JSON.parse(json));
            try { localStorage.setItem("vrg-future9", JSON.stringify(state)); } catch (e) {}
            applyCalendar(); renderBudget(); renderReviews();
          } catch (e) {}
        }
        var el = $("f9SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — ক্যালেন্ডার, বাজেট ও রিভিউ অ্যাকাউন্টেও সেভ হবে।";
      }).catch(function () {});
    })();
  }

  function fillDistricts(sel, def) {
    if (!sel) return;
    sel.innerHTML = districts.map(function (d) {
      return '<option value="' + esc(d.name) + '"' + (d.name === def ? " selected" : "") +
        ">" + esc(d.name) + " — " + esc(d.division) + " বিভাগ</option>";
    }).join("");
  }
  function fillPlaces(sel) {
    if (!sel) return;
    sel.innerHTML = places.map(function (p, i) {
      return '<option value="' + i + '">' + esc(p.name) + " — " + esc(p.district) + "</option>";
    }).join("");
  }
  function districtByName(name) {
    for (var i = 0; i < districts.length; i++)
      if (districts[i].name === name) return districts[i];
    return districts[0] || null;
  }

  /* ---------- ১. ভ্রমণ ক্যালেন্ডার শেয়ার ---------- */
  function calendarData() {
    return {
      title: ($("f9CalTitle").value || "ভ্রমণ").trim().slice(0, 120),
      place: ($("f9CalPlace").value || "").trim().slice(0, 120),
      start: $("f9CalStart").value || dhakaToday(1),
      end: $("f9CalEnd").value || $("f9CalStart").value || dhakaToday(1),
      time: $("f9CalTime").value || "08:00",
      note: ($("f9CalNote").value || "").trim().slice(0, 500)
    };
  }
  function applyCalendar() {
    if (!$("calendar-share")) return;
    var c = state.calendar || {};
    if (c.title) $("f9CalTitle").value = c.title;
    if (c.place) $("f9CalPlace").value = c.place;
    $("f9CalStart").value = c.start || dhakaToday(7);
    $("f9CalEnd").value = c.end || c.start || dhakaToday(8);
    if (c.time) $("f9CalTime").value = c.time;
    if (c.note) $("f9CalNote").value = c.note;
    renderCalendar();
  }
  function renderCalendar() {
    var c = calendarData(), box = $("f9CalResult");
    if (!box) return;
    var days = Math.max(1, Math.round((new Date(c.end) - new Date(c.start)) / 86400000) + 1);
    box.innerHTML = '<div class="f9-summary"><span>📅 ' + esc(prettyDate(c.start)) +
      (c.end !== c.start ? " → " + esc(prettyDate(c.end)) : "") + "</span>" +
      "<strong>" + esc(c.title) + "</strong>" +
      (c.place ? "<p>📍 " + esc(c.place) + " · 🕗 সকাল/সময় " + bn(c.time) +
        " · " + bn(days) + " দিনের ট্রিপ</p>" : "") +
      (c.note ? "<p>" + esc(c.note) + "</p>" : "") + "</div>";
  }
  function icsEscape(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;")
      .replace(/,/g, "\\,").replace(/\n/g, "\\n");
  }
  function icsDate(date, time) {
    return date.replace(/-/g, "") + "T" + (time || "08:00").replace(":", "") + "00";
  }
  function initCalendar() {
    if (!$("calendar-share")) return;
    ["f9CalTitle", "f9CalPlace", "f9CalStart", "f9CalEnd", "f9CalTime", "f9CalNote"]
      .forEach(function (id) {
        $(id).addEventListener("input", function () {
          if (id === "f9CalStart" && $("f9CalEnd").value < $("f9CalStart").value)
            $("f9CalEnd").value = $("f9CalStart").value;
          state.calendar = calendarData(); renderCalendar(); saveState();
        });
      });
    var incoming = null;
    try {
      var m = /[?&]trip=([A-Za-z0-9_-]+)/.exec(location.search);
      if (m) incoming = decodeObj(m[1]);
    } catch (e) {}
    if (incoming && incoming.title) {
      state.calendar = incoming;
      $("f9CalStatus").textContent = "🎉 বন্ধুর ট্রিপ পেয়েছেন — তারিখ দেখে ক্যালেন্ডারে যোগ করুন।";
      saveState();
    }
    applyCalendar();
    $("f9CalShare").addEventListener("click", function () {
      var c = calendarData(); state.calendar = c; saveState();
      var url = toolUrl("calendar-share", "trip=" + encodeObj(c));
      shareOrCopy("📅 " + c.title + "\n📍 " + c.place + "\n🗓️ " + prettyDate(c.start) +
        (c.end !== c.start ? " → " + prettyDate(c.end) : "") +
        "\nট্রিপের তারিখ ক্যালেন্ডারে যোগ করো:", url, $("f9CalStatus"));
    });
    $("f9CalGoogle").addEventListener("click", function () {
      var c = calendarData();
      var endDate = new Date(c.end + "T" + c.time + ":00+06:00");
      endDate = new Date(endDate.getTime() + 3600000);
      function g(d) {
        return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      }
      var url = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
        "&text=" + encodeURIComponent(c.title) +
        "&dates=" + g(new Date(c.start + "T" + c.time + ":00+06:00")) + "/" + g(endDate) +
        "&details=" + encodeURIComponent((c.note || "") + "\nভ্রমণ আর গল্প: https://vromonargolpo.com") +
        "&location=" + encodeURIComponent(c.place);
      window.open(url, "_blank", "noopener");
    });
    $("f9CalIcs").addEventListener("click", function () {
      var c = calendarData();
      var end = new Date(c.end + "T" + c.time + ":00+06:00");
      end = new Date(end.getTime() + 3600000);
      var endLocal = new Date(end.getTime() + 6 * 3600000).toISOString();
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Vromon Ar Golpo//Travel//BN",
        "BEGIN:VEVENT", "UID:" + Date.now() + "@vromonargolpo.com",
        "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""),
        "DTSTART;TZID=Asia/Dhaka:" + icsDate(c.start, c.time),
        "DTEND;TZID=Asia/Dhaka:" + endLocal.slice(0, 10).replace(/-/g, "") + "T" +
          endLocal.slice(11, 19).replace(/:/g, ""),
        "SUMMARY:" + icsEscape(c.title), "LOCATION:" + icsEscape(c.place),
        "DESCRIPTION:" + icsEscape((c.note || "") + "\nhttps://vromonargolpo.com"),
        "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY",
        "DESCRIPTION:" + icsEscape("আগামীকাল ট্রিপ: " + c.title), "END:VALARM",
        "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
      a.download = "vromon-trip.ics";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      $("f9CalStatus").textContent = "⬇️ ক্যালেন্ডার ফাইল নেমেছে — খুললেই ফোনের ক্যালেন্ডারে যোগ হবে।";
    });
  }

  /* ---------- ২. স্থানীয় আবহাওয়া রিপোর্ট ---------- */
  var WEATHER_BN = {
    0: "☀️ পরিষ্কার আকাশ", 1: "🌤️ বেশিরভাগ পরিষ্কার", 2: "⛅ আংশিক মেঘলা",
    3: "☁️ মেঘলা", 45: "🌫️ কুয়াশা", 48: "🌫️ কুয়াশা", 51: "🌦️ হালকা গুঁড়ি বৃষ্টি",
    53: "🌦️ গুঁড়ি বৃষ্টি", 55: "🌧️ গুঁড়ি বৃষ্টি", 61: "🌦️ হালকা বৃষ্টি",
    63: "🌧️ বৃষ্টি", 65: "🌧️ ভারী বৃষ্টি", 80: "🌦️ হালকা ঝরনা বৃষ্টি",
    81: "🌧️ ঝরনা বৃষ্টি", 82: "⛈️ ভারী ঝরনা বৃষ্টি", 95: "⛈️ বজ্রঝড়",
    96: "⛈️ শিলাসহ বজ্রঝড়", 99: "⛈️ শিলাসহ বজ্রঝড়"
  };
  function initWeather() {
    if (!$("local-weather-report")) return;
    fillDistricts($("f9WeatherDistrict"), "কক্সবাজার");
    var dateEl = $("f9WeatherDate");
    dateEl.min = dhakaToday(0); dateEl.max = dhakaToday(15); dateEl.value = dhakaToday(1);
    $("f9WeatherBtn").addEventListener("click", function () {
      var d = districtByName($("f9WeatherDistrict").value);
      var box = $("f9WeatherResult");
      if (!d || d.lat == null) { box.innerHTML = "<p>এই জেলার স্থানাঙ্ক পাওয়া যায়নি।</p>"; return; }
      box.innerHTML = "<p>⏳ আবহাওয়া আনা হচ্ছে…</p>";
      var url = "https://api.open-meteo.com/v1/forecast?latitude=" + d.lat +
        "&longitude=" + d.lng +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset" +
        "&timezone=Asia%2FDhaka&forecast_days=16";
      fetch(url).then(function (r) { return r.json(); }).then(function (j) {
        var cur = j.current || {}, daily = j.daily || {};
        var idx = (daily.time || []).indexOf(dateEl.value);
        if (idx < 0) idx = 0;
        var rain = daily.precipitation_probability_max
          ? daily.precipitation_probability_max[idx] : null;
        var warn = "";
        if (rain != null && rain >= 60) warn = "🌧️ বৃষ্টির সম্ভাবনা বেশি — ছাতা/রেইনকোট নিন, নৌকা বা পাহাড়ের প্ল্যানে সতর্ক থাকুন।";
        else if (rain != null && rain >= 30) warn = "🌦️ মাঝে মাঝে বৃষ্টি হতে পারে — হালকা ছাতা সঙ্গে রাখুন।";
        else warn = "✅ বৃষ্টির সম্ভাবনা কম — ঘোরার জন্য ভালো দিন হতে পারে।";
        var cards = (daily.time || []).slice(Math.max(0, idx - 0), idx + 4).map(function (t, k) {
          var i = idx + k;
          return '<div class="f9-weather-day"><b>' + esc(prettyDate(t).split(",")[0]) + "</b>" +
            "<span>" + esc(WEATHER_BN[daily.weather_code[i]] || "🌤️ আবহাওয়া") + "</span>" +
            "<strong>" + bn(Math.round(daily.temperature_2m_min[i])) + "°–" +
            bn(Math.round(daily.temperature_2m_max[i])) + "°C</strong>" +
            "<small>🌧️ " + bn(daily.precipitation_probability_max[i] == null ? "—" :
              daily.precipitation_probability_max[i]) + "% · 💨 " +
            bn(Math.round(daily.wind_speed_10m_max[i] || 0)) + " কিমি/ঘণ্টা</small></div>";
        }).join("");
        box.innerHTML =
          '<div class="f9-summary"><span>📍 ' + esc(d.name) + " জেলা সদর এলাকা</span>" +
          "<strong>" + bn(Math.round(cur.temperature_2m)) + "°C · " +
          esc(WEATHER_BN[cur.weather_code] || "আবহাওয়া") + "</strong>" +
          "<p>অনুভূত " + bn(Math.round(cur.apparent_temperature)) + "°C · আর্দ্রতা " +
          bn(cur.relative_humidity_2m) + "% · বাতাস " + bn(Math.round(cur.wind_speed_10m)) +
          " কিমি/ঘণ্টা</p><p><b>" + esc(prettyDate(dateEl.value)) + ":</b> " + esc(warn) +
          "</p><p>🌅 সূর্যোদয় " + bn(String(daily.sunrise[idx] || "").slice(11, 16)) +
          " · 🌇 সূর্যাস্ত " + bn(String(daily.sunset[idx] || "").slice(11, 16)) + "</p></div>" +
          '<div class="f9-weather-grid">' + cards + "</div>" +
          '<p class="st-note">তথ্য: Open-Meteo পূর্বাভাস, জেলা সদরের স্থানাঙ্কে। পাহাড়/সমুদ্রে আবহাওয়া দ্রুত বদলাতে পারে — রওনার আগে আবার দেখে নিন।</p>';
      }).catch(function () {
        box.innerHTML = "<p>⚠️ আবহাওয়া আনা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন।</p>";
      });
    });
  }

  /* ---------- ৩. ছবি লোকেশন ট্যাগ ---------- */
  var tagImage = null;
  function drawTag() {
    var canvas = $("f9TagCanvas"), ctx = canvas.getContext("2d");
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H; canvas.hidden = false;
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0d47a1"); grad.addColorStop(1, "#061a33");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    if (tagImage) {
      var scale = Math.max(W / tagImage.width, H / tagImage.height);
      var w = tagImage.width * scale, h = tagImage.height * scale;
      ctx.drawImage(tagImage, (W - w) / 2, (H - h) / 2, w, h);
    } else {
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.font = "700 52px 'Hind Siliguri',sans-serif"; ctx.textAlign = "center";
      ctx.fillText("📸 নিজের ছবি আপলোড করুন", W / 2, H / 2);
    }
    var shade = ctx.createLinearGradient(0, H - 520, 0, H);
    shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.82)");
    ctx.fillStyle = shade; ctx.fillRect(0, H - 520, W, 520);
    var place = ($("f9TagPlace").value || "আমার ভ্রমণ").trim();
    var district = ($("f9TagDistrict").value || "").trim();
    var date = $("f9TagDate").value || dhakaToday(0);
    var tags = ($("f9TagTags").value || "").trim();
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 14;
    ctx.font = "800 72px 'Noto Serif Bengali','Hind Siliguri',serif";
    ctx.fillText("📍 " + place, 56, H - 238, W - 112);
    ctx.font = "700 42px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#ffd54f";
    ctx.fillText((district ? district + " · " : "") + prettyDate(date), 56, H - 168, W - 112);
    if (tags) {
      ctx.font = "600 36px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#cfe7ff";
      ctx.fillText(tags, 56, H - 108, W - 112);
    }
    ctx.shadowBlur = 0;
    ctx.font = "800 34px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#fff";
    ctx.fillText("ভ্রমণ আর গল্প", 56, 76);
    ctx.textAlign = "right"; ctx.fillStyle = "#ffb74d";
    ctx.fillText("vromonargolpo.com", W - 56, H - 42);
    return canvas;
  }
  function initTag() {
    if (!$("photo-location-tag")) return;
    fillPlaces($("f9TagPlaceSelect"));
    $("f9TagDate").value = dhakaToday(0);
    function syncPlace() {
      var p = places[Number($("f9TagPlaceSelect").value) || 0];
      if (!p) return;
      $("f9TagPlace").value = p.name;
      $("f9TagDistrict").value = p.district;
      if (!$("f9TagTags").value)
        $("f9TagTags").value = "#ভ্রমণআরগল্প #বাংলাদেশভ্রমণ";
      drawTag();
    }
    $("f9TagPlaceSelect").addEventListener("change", syncPlace);
    ["f9TagPlace", "f9TagDistrict", "f9TagDate", "f9TagTags"].forEach(function (id) {
      $(id).addEventListener("input", drawTag);
    });
    $("f9TagUpload").addEventListener("change", function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () { tagImage = img; drawTag();
        $("f9TagStatus").textContent = "✅ ছবি বসেছে — লোকেশন ট্যাগ দেখে ডাউনলোড করুন।"; };
      img.onerror = function () { $("f9TagStatus").textContent = "⚠️ ছবিটা পড়া যায়নি।"; };
      img.src = URL.createObjectURL(file);
    });
    syncPlace();
    $("f9TagDownload").addEventListener("click", function () {
      var canvas = drawTag();
      canvas.toBlob(function (blob) {
        if (!blob) return;
        var file = new File([blob], "location-tag.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: "ভ্রমণ আর গল্প",
            text: "📍 " + $("f9TagPlace").value + " — vromonargolpo.com" }).catch(function () {});
          $("f9TagStatus").textContent = "📤 শেয়ার শিট খুলেছে — Save Image দিলে Photos-এ যাবে।";
          return;
        }
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "location-tag.png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        $("f9TagStatus").textContent = "⬇️ লোকেশন ট্যাগ ছবি ডাউনলোড হয়েছে।";
      }, "image/png");
    });
    $("f9TagCaption").addEventListener("click", function () {
      var text = "📍 " + $("f9TagPlace").value +
        ($("f9TagDistrict").value ? ", " + $("f9TagDistrict").value : "") +
        "\n" + ($("f9TagTags").value || "") + "\nভ্রমণ আর গল্প — https://vromonargolpo.com";
      shareOrCopy(text, "", $("f9TagStatus"));
    });
  }

  /* ---------- ৪. ট্রিপ বাজেট অ্যালার্ট ---------- */
  function budgetTotals() {
    var spent = state.budget.expenses.reduce(function (s, x) { return s + x.amount; }, 0);
    var total = Math.max(0, Number(state.budget.total) || 0);
    return { total: total, spent: spent, left: total - spent,
             pct: total ? Math.round(spent / total * 100) : 0 };
  }
  function renderBudget() {
    if (!$("f9BudgetTotal") || !$("f9BudgetResult")) return;
    $("f9BudgetTotal").value = state.budget.total || "";
    var t = budgetTotals(), box = $("f9BudgetResult");
    var level = t.pct >= 100 ? ["🚨 বাজেট শেষ/পেরিয়ে গেছে", "#c62828"]
      : t.pct >= 90 ? ["⚠️ বাজেট প্রায় শেষ — সাবধানে খরচ করুন", "#ef6c00"]
      : t.pct >= 70 ? ["🟡 বাজেটের ৭০% পেরিয়েছে", "#f9a825"]
      : ["✅ বাজেট ঠিক পথে আছে", "#0d47a1"];
    box.innerHTML = '<div class="f9-summary"><span>' + level[0] + "</span>" +
      "<strong>" + money(t.spent) + " / " + money(t.total) + "</strong>" +
      '<div class="f7-meter"><div class="f7-meter-fill" style="width:' +
      Math.min(100, t.pct) + "%;background:" + level[1] + '"></div></div>' +
      "<p>খরচ হয়েছে <b>" + bn(t.pct) + "%</b> · বাকি <b>" +
      (t.left >= 0 ? money(t.left) : "−" + money(-t.left)) + "</b></p></div>" +
      (state.budget.expenses.length
        ? '<div class="f9-list">' + state.budget.expenses.map(function (x, i) {
            return '<div class="f9-list-row"><span>' + esc(x.label) + "</span><b>" +
              money(x.amount) + '</b><button type="button" data-f9-del-expense="' + i +
              '" aria-label="খরচ মুছুন">✕</button></div>';
          }).join("") + "</div>"
        : '<p class="st-note">এখনো খরচ যোগ করা হয়নি — হোটেল, বাস, খাবার একে একে যোগ করুন।</p>');
    Array.prototype.forEach.call(box.querySelectorAll("[data-f9-del-expense]"), function (b) {
      b.addEventListener("click", function () {
        state.budget.expenses.splice(Number(b.getAttribute("data-f9-del-expense")), 1);
        renderBudget(); saveState();
      });
    });
  }
  function notifyBudget() {
    if (!$("f9BudgetStatus")) return;
    var t = budgetTotals();
    if (t.pct < 70) return;
    var msg = t.pct >= 100 ? "বাজেট পেরিয়ে গেছে: " + money(t.spent) + " / " + money(t.total)
      : "বাজেটের " + bn(t.pct) + "% খরচ হয়েছে, বাকি " + money(Math.max(0, t.left));
    $("f9BudgetStatus").textContent = "🔔 " + msg;
    if ("Notification" in window && Notification.permission === "granted") {
      try { new Notification("ভ্রমণ বাজেট অ্যালার্ট", { body: msg }); } catch (e) {}
    }
  }
  function initBudget() {
    if (!$("trip-budget-alert")) return;
    renderBudget();
    $("f9BudgetTotal").addEventListener("input", function () {
      state.budget.total = Math.max(0, Number(this.value) || 0);
      renderBudget(); saveState();
    });
    $("f9ExpenseAdd").addEventListener("click", function () {
      var label = ($("f9ExpenseLabel").value || "").trim();
      var amount = Number($("f9ExpenseAmount").value) || 0;
      if (!label || amount <= 0) {
        $("f9BudgetStatus").textContent = "খরচের নাম ও টাকার পরিমাণ দুটোই দিন।"; return;
      }
      state.budget.expenses.unshift({ label: label.slice(0, 80), amount: amount });
      $("f9ExpenseLabel").value = ""; $("f9ExpenseAmount").value = "";
      renderBudget(); saveState(); notifyBudget();
      if (budgetTotals().pct < 70)
        $("f9BudgetStatus").textContent = "✅ খরচ যোগ হয়েছে।";
    });
    $("f9BudgetNotify").addEventListener("click", function () {
      if (!("Notification" in window)) {
        $("f9BudgetStatus").textContent = "এই ব্রাউজারে নোটিফিকেশন নেই — পেজেই অ্যালার্ট দেখা যাবে।";
        return;
      }
      Notification.requestPermission().then(function (p) {
        $("f9BudgetStatus").textContent = p === "granted"
          ? "🔔 অ্যালার্ট চালু — বাজেটের ৭০% পেরোলেই খবর পাবেন (সাইট খোলা থাকলে)।"
          : "নোটিফিকেশন বন্ধ আছে — পেজেই অ্যালার্ট দেখা যাবে।";
        notifyBudget();
      });
    });
    $("f9BudgetClear").addEventListener("click", function () {
      state.budget.expenses = []; renderBudget(); saveState();
      $("f9BudgetStatus").textContent = "খরচের তালিকা মুছে গেছে।";
    });
  }

  /* ---------- ৫. বন্ধু রিভিউ ---------- */
  function stars(n) {
    var out = "";
    for (var i = 1; i <= 5; i++) out += i <= n ? "★" : "☆";
    return out;
  }
  function renderReviews() {
    var box = $("f9ReviewList");
    if (!box) return;
    if (!state.reviews.length) {
      box.innerHTML = '<p class="st-note">এখনো কোনো রিভিউ নেই — নিজের বা বন্ধুর অভিজ্ঞতা লিখে রাখুন।</p>';
      return;
    }
    var avg = state.reviews.reduce(function (s, x) { return s + x.rating; }, 0) /
      state.reviews.length;
    box.innerHTML = '<div class="f9-summary"><span>আমার সংগ্রহের রিভিউ</span><strong>' +
      stars(Math.round(avg)) + " " + bn(avg.toFixed(1)) + " / ৫</strong><p>" +
      bn(state.reviews.length) + "টি রিভিউ সেভ আছে</p></div>" +
      '<div class="f9-list">' + state.reviews.map(function (x, i) {
        return '<article class="f9-review"><div><b>' + esc(x.place) + "</b>" +
          (x.district ? " <small>" + esc(x.district) + "</small>" : "") +
          '<span class="f9-stars">' + stars(x.rating) + "</span></div><p>" +
          esc(x.text) + "</p><small>— " + esc(x.name || "ভ্রমণপ্রেমী") +
          (x.date ? " · " + esc(prettyDate(x.date)) : "") + "</small>" +
          (x.slug ? ' · <a class="text-link" href="' + root() + "posts/" + esc(x.slug) +
            '">গাইড পড়ুন →</a>' : "") +
          ' <button type="button" data-f9-del-review="' + i + '">মুছুন</button></article>';
      }).join("") + "</div>";
    Array.prototype.forEach.call(box.querySelectorAll("[data-f9-del-review]"), function (b) {
      b.addEventListener("click", function () {
        state.reviews.splice(Number(b.getAttribute("data-f9-del-review")), 1);
        renderReviews(); saveState();
      });
    });
  }
  function initReviews() {
    if (!$("friend-review")) return;
    fillPlaces($("f9ReviewPlace"));
    renderReviews();
    var incoming = null;
    try {
      var m = /[?&]review=([A-Za-z0-9_-]+)/.exec(location.search);
      if (m) incoming = decodeObj(m[1]);
    } catch (e) {}
    if (incoming && incoming.place && incoming.text) {
      var exists = state.reviews.some(function (x) {
        return x.place === incoming.place && x.text === incoming.text && x.name === incoming.name;
      });
      if (!exists) {
        state.reviews.unshift(incoming); cleanState(state); renderReviews(); saveState();
      }
      $("f9ReviewStatus").textContent = "🎉 বন্ধুর রিভিউ আপনার সংগ্রহে যোগ হয়েছে।";
    }
    $("f9ReviewAdd").addEventListener("click", function () {
      var p = places[Number($("f9ReviewPlace").value) || 0] || {};
      var text = ($("f9ReviewText").value || "").trim();
      if (!text) { $("f9ReviewStatus").textContent = "রিভিউয়ের লেখা দিন।"; return; }
      var review = {
        place: p.name || "ভ্রমণের জায়গা", slug: p.slug || "", district: p.district || "",
        name: ($("f9ReviewName").value || "").trim().slice(0, 80) || "ভ্রমণপ্রেমী",
        rating: Number($("f9ReviewRating").value) || 5,
        text: text.slice(0, 600), date: dhakaToday(0)
      };
      state.reviews.unshift(review);
      $("f9ReviewText").value = "";
      renderReviews(); saveState();
      $("f9ReviewStatus").textContent = "✅ রিভিউ সেভ হয়েছে।";
    });
    $("f9ReviewShare").addEventListener("click", function () {
      var latest = state.reviews[0];
      if (!latest) {
        $("f9ReviewStatus").textContent = "আগে একটি রিভিউ যোগ করুন, তারপর শেয়ার করুন।";
        return;
      }
      var url = toolUrl("friend-review", "review=" + encodeObj(latest));
      shareOrCopy(stars(latest.rating) + " " + latest.place + "\n“" + latest.text +
        "”\n— " + latest.name + "\nরিভিউটা তোমার সংগ্রহে যোগ করো:",
        url, $("f9ReviewStatus"));
    });
  }

  function init() {
    safeInit("calendar-share", initCalendar);
    safeInit("local-weather-report", initWeather);
    safeInit("photo-location-tag", initTag);
    safeInit("trip-budget-alert", initBudget);
    safeInit("friend-review", initReviews);
    safeInit(null, pullAccount);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
