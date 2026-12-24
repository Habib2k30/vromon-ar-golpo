/* Future10 স্মার্ট টুলস — ভ্রমণ রুট ম্যাপ, ছবি অ্যালবাম, ট্রিপ নোট,
   বন্ধু চ্যালেঞ্জ, ভ্রমণ গল্প লেখা ও বন্ধুর লোকেশন শেয়ার।
   (স্থানীয় দোকান খোঁজা মালিকের নির্দেশে বাদ।)
   নোট/গল্প/চ্যালেঞ্জ ব্রাউজারে + লগইন থাকলে অ্যাকাউন্টে সেভ থাকে।
   ছবি ফোনেই থাকে। লোকেশন শেয়ার: লগইন + অনুমতি + রুম কোড লাগবে,
   শেয়ার বন্ধ করলে নিজের অবস্থান মুছে যায়। */
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || {};
  var places = DATA.places || [], districts = DATA.districts || [];
  function $(id) { return document.getElementById(id); }
  if (!$("route-map") && !$("photo-album") && !$("trip-note") && !$("friend-challenge") && !$("travel-story") && !$("friend-location-share")) return;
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
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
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
        { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return bn(iso); }
  }
  function distKm(a, b) {
    var R = 6371, p = Math.PI / 180;
    var dLat = (b.lat - a.lat) * p, dLng = (b.lng - a.lng) * p;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * p) * Math.cos(b.lat * p) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function gradeOf(p) {
    return p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "A-" :
      p >= 50 ? "B" : p >= 40 ? "C" : "D";
  }
  function downloadCanvas(canvas, name, statusEl) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (statusEl) statusEl.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (statusEl) statusEl.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (statusEl) statusEl.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function brandBar(ctx, W, H) {
    ctx.shadowBlur = 0; ctx.textAlign = "left";
    ctx.font = "800 34px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 10;
    ctx.fillText("ভ্রমণ আর গল্প", 56, 76);
    ctx.textAlign = "right"; ctx.fillStyle = "#ffb74d";
    ctx.fillText("vromonargolpo.com", W - 56, H - 42);
    ctx.shadowBlur = 0;
  }
  function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, x, y); y += lineH; }
    return y;
  }

  /* ---------- সেভ করা অবস্থা (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var state = { notes: [], stories: [], album: { title: "", place: "", date: "" },
                challenge: { name: "", points: "", places: "", districts: "" } };
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.notes)) {
      state.notes = raw.notes.slice(0, 50).map(function (x) {
        return { id: String(x.id || "").slice(0, 40),
                 title: String(x.title || "").slice(0, 120),
                 date: String(x.date || "").slice(0, 20),
                 hotel: String(x.hotel || "").slice(0, 160),
                 transport: String(x.transport || "").slice(0, 160),
                 text: String(x.text || "").slice(0, 1500),
                 checks: (Array.isArray(x.checks) ? x.checks : []).slice(0, 40)
                   .map(function (c) {
                     return { label: String(c.label || "").slice(0, 120),
                              done: c.done === true };
                   }).filter(function (c) { return c.label; }) };
      }).filter(function (x) { return x.title; });
    }
    if (Array.isArray(raw.stories)) {
      state.stories = raw.stories.slice(0, 50).map(function (x) {
        return { id: String(x.id || "").slice(0, 40),
                 title: String(x.title || "").slice(0, 140),
                 place: String(x.place || "").slice(0, 120),
                 district: String(x.district || "").slice(0, 60),
                 date: String(x.date || "").slice(0, 20),
                 text: String(x.text || "").slice(0, 3000) };
      }).filter(function (x) { return x.title && x.text; });
    }
    if (raw.album && typeof raw.album === "object") {
      state.album = { title: String(raw.album.title || "").slice(0, 120),
                      place: String(raw.album.place || "").slice(0, 120),
                      date: String(raw.album.date || "").slice(0, 20) };
    }
    if (raw.challenge && typeof raw.challenge === "object") {
      state.challenge = { name: String(raw.challenge.name || "").slice(0, 80),
        points: String(raw.challenge.points || "").slice(0, 10),
        places: String(raw.challenge.places || "").slice(0, 10),
        districts: String(raw.challenge.districts || "").slice(0, 10) };
    }
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future10") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future10", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture10) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 30000);
      if (!json) {
        var note = $("f10SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture10(json).then(function (ok) {
        var el = $("f10SaveNote");
        if (el) el.textContent = ok
          ? "☁️ ট্রিপ নোট, গল্প ও চ্যালেঞ্জ আপনার অ্যাকাউন্টে সেভ আছে।"
          : "💾 তথ্য এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
      }).catch(function () {});
    }, 500);
  }
  function pullAccount() {
    if (!window.VRGAuth || !window.VRGAuth.loadFuture10) return;
    var tries = 0;
    (function pull() {
      if (!currentUser()) { if (++tries < 10) setTimeout(pull, 1500); return; }
      window.VRGAuth.loadFuture10().then(function (json) {
        if (json) {
          try {
            cleanState(JSON.parse(json));
            try { localStorage.setItem("vrg-future10", JSON.stringify(state)); } catch (e) {}
            applyAlbum(); applyChallenge(); renderNotes(); renderStories();
          } catch (e) {}
        }
        var el = $("f10SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — ট্রিপ নোট, গল্প ও চ্যালেঞ্জ অ্যাকাউন্টেও সেভ হবে।";
      }).catch(function () {});
    })();
  }

  function fillDistricts(sel, def) {
    if (!sel) return;
    sel.innerHTML = districts.map(function (d) {
      return '<option value="' + esc(d.name) + '"' +
        (d.name === def ? " selected" : "") + ">" + esc(d.name) +
        " (" + esc(d.division) + ")</option>";
    }).join("");
  }
  function fillPlaces(sel) {
    if (!sel) return;
    sel.innerHTML = '<option value="">— জায়গা বেছে নিন —</option>' +
      places.map(function (p) {
        return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
          " (" + esc(p.district) + ")</option>";
      }).join("");
  }
  function placeBySlug(slug) {
    for (var i = 0; i < places.length; i++) if (places[i].slug === slug) return places[i];
    return null;
  }
  function districtByName(name) {
    for (var i = 0; i < districts.length; i++) if (districts[i].name === name) return districts[i];
    return null;
  }

  /* ---------- ১. ভ্রমণ রুট ম্যাপ ---------- */
  var lastRouteText = "";
  function renderRoute() {
    if (!$("route-map")) return;
    var from = districtByName($("f10RouteFrom").value);
    var to = districtByName($("f10RouteTo").value);
    var box = $("f10RouteResult");
    if (!from || !to || from.lat == null || to.lat == null) {
      box.innerHTML = '<p class="st-note">দুই জেলা বেছে নিন।</p>'; return;
    }
    if (from.name === to.name) {
      box.innerHTML = '<p class="st-note">একই জেলা — অন্য গন্তব্য বেছে নিন।</p>'; return;
    }
    var straight = distKm(from, to);
    var road = Math.round(straight * 1.35);
    var hMin = Math.max(1, Math.round(road / 45)), hMax = Math.max(hMin + 1, Math.round(road / 32));
    // পথের কাছের জেলা: সরলরেখা থেকে দূরত্ব কম ও দুই প্রান্তের মাঝে
    var vx = to.lng - from.lng, vy = to.lat - from.lat;
    var len2 = vx * vx + vy * vy;
    var mid = districts.filter(function (d) {
      if (d.name === from.name || d.name === to.name || d.lat == null) return false;
      var t = ((d.lng - from.lng) * vx + (d.lat - from.lat) * vy) / len2;
      if (t < 0.12 || t > 0.88) return false;
      var px = from.lng + t * vx, py = from.lat + t * vy;
      var off = Math.sqrt((d.lng - px) * (d.lng - px) + (d.lat - py) * (d.lat - py));
      d._t = t;
      return off < 0.45;
    }).sort(function (a, b) { return a._t - b._t; }).slice(0, 6);
    var destPlaces = places.filter(function (p) { return p.district === to.name; }).slice(0, 8);
    var warn = "";
    if (to.name === "রাঙ্গামাটি")
      warn = '<p class="st-note">⚠️ সাজেক এখন পর্যটকদের জন্য বন্ধ (জেলা প্রশাসনের নোটিশ) — যাওয়ার আগে যাচাই করুন।</p>';
    if (to.name === "বান্দরবান")
      warn = '<p class="st-note">⚠️ রুমা, থানচি ও রোয়াংছড়িতে পর্যটক যাওয়া নিষেধ আছে — যাওয়ার আগে জেলা প্রশাসনের নোটিশ যাচাই করুন।</p>';
    lastRouteText = "🗺️ " + from.name + " → " + to.name +
      "\nআনুমানিক সড়ক দূরত্ব প্রায় " + bn(road) + " কিমি, সময় প্রায় " +
      bn(hMin) + "–" + bn(hMax) + " ঘণ্টা (যানজটে বেশি লাগতে পারে)।" +
      (mid.length ? "\nপথে পড়তে পারে: " + mid.map(function (d) { return d.name; }).join(", ") : "") +
      "\nগাইড: https://vromonargolpo.com/districts/" + (to.slug || "");
    box.innerHTML =
      '<div class="f10-route-line"><span>📍 ' + esc(from.name) + "</span><i></i>" +
      mid.map(function (d) { return "<span>" + esc(d.name) + "</span><i></i>"; }).join("") +
      "<span>🏁 " + esc(to.name) + "</span></div>" +
      '<div class="f9-weather-grid">' +
      '<div class="f9-stat"><small>আনুমানিক সড়ক দূরত্ব</small><strong>প্রায় ' + bn(road) + " কিমি</strong></div>" +
      '<div class="f9-stat"><small>আনুমানিক সময়</small><strong>প্রায় ' + bn(hMin) + "–" + bn(hMax) + " ঘণ্টা</strong></div>" +
      '<div class="f9-stat"><small>গন্তব্যের দর্শনীয় জায়গা</small><strong>' +
        bn(places.filter(function (p) { return p.district === to.name; }).length) + "টি</strong></div>" +
      "</div>" + warn +
      (destPlaces.length
        ? '<p class="f10-sub">🏁 ' + esc(to.name) + " গিয়ে যা দেখবেন</p><div class=\"f10-chips\">" +
          destPlaces.map(function (p) {
            return '<a href="' + root() + "posts/" + esc(p.slug) + '">' + esc(p.name) + "</a>";
          }).join("") + "</div>"
        : "") +
      '<div class="st-actions">' +
      '<a class="st-btn st-btn-blue" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/' +
        encodeURIComponent(from.name + ", Bangladesh") + "/" +
        encodeURIComponent(to.name + ", Bangladesh") + '">🗺️ Google Maps-এ রুট</a>' +
      '<a class="st-btn" href="' + root() + "districts/" + esc(to.slug || "") + '">📖 ' +
        esc(to.name) + " জেলা গাইড</a></div>" +
      '<p class="st-note">দূরত্ব জেলা সদরের স্থানাঙ্ক থেকে আনুমানিক হিসাব — আসল সড়ক ও সময় যানজট অনুযায়ী বদলাতে পারে, যাওয়ার আগে যাচাই করুন।</p>';
  }
  function initRoute() {
    if (!$("route-map")) return;
    fillDistricts($("f10RouteFrom"), "ঢাকা");
    fillDistricts($("f10RouteTo"), "কক্সবাজার");
    $("f10RouteBtn").addEventListener("click", renderRoute);
    $("f10RouteSwap").addEventListener("click", function () {
      var a = $("f10RouteFrom").value;
      $("f10RouteFrom").value = $("f10RouteTo").value;
      $("f10RouteTo").value = a; renderRoute();
    });
    $("f10RouteCopy").addEventListener("click", function () {
      if (!lastRouteText) renderRoute();
      shareOrCopy(lastRouteText, "https://vromonargolpo.com/smart-tools/route-map",
        $("f10RouteStatus"));
    });
    renderRoute();
  }

  /* ---------- ২. ছবি অ্যালবাম ---------- */
  var albumImages = [];
  function applyAlbum() {
    if (!$("photo-album")) return;
    $("f10AlbumTitle").value = state.album.title || "";
    $("f10AlbumPlace").value = state.album.place || "";
    $("f10AlbumDate").value = state.album.date || dhakaToday(0);
  }
  function drawAlbum() {
    var canvas = $("f10AlbumCanvas"), ctx = canvas.getContext("2d");
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0d47a1"); grad.addColorStop(1, "#061a33");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    var imgs = albumImages.slice(0, 6);
    if (imgs.length) {
      var cols = imgs.length === 1 ? 1 : 2;
      var rows = Math.ceil(imgs.length / cols);
      var top = 130, bottom = H - 300, gap = 14;
      var cw = (W - 112 - gap * (cols - 1)) / cols;
      var ch = (bottom - top - gap * (rows - 1)) / rows;
      imgs.forEach(function (img, i) {
        var x = 56 + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap);
        var scale = Math.max(cw / img.width, ch / img.height);
        var w = img.width * scale, h = img.height * scale;
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
        ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h);
        ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4;
        ctx.strokeRect(x, y, cw, ch);
      });
    } else {
      ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.textAlign = "center";
      ctx.font = "700 52px 'Hind Siliguri',sans-serif";
      ctx.fillText("📸 ট্রিপের ছবি আপলোড করুন", W / 2, H / 2 - 60);
      ctx.font = "600 38px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#cfe7ff";
      ctx.fillText("সর্বোচ্চ ৬টি ছবি এক অ্যালবাম কার্ডে", W / 2, H / 2);
    }
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12;
    ctx.font = "800 64px 'Noto Serif Bengali','Hind Siliguri',serif";
    ctx.fillText(($("f10AlbumTitle").value || "আমার ভ্রমণ অ্যালবাম").trim(),
      56, H - 190, W - 112);
    ctx.font = "700 42px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#ffd54f";
    var sub = [($("f10AlbumPlace").value || "").trim(),
               prettyDate($("f10AlbumDate").value || dhakaToday(0))]
      .filter(Boolean).join(" · ");
    ctx.fillText("📍 " + sub, 56, H - 118, W - 112);
    brandBar(ctx, W, H);
    return canvas;
  }
  function initAlbum() {
    if (!$("photo-album")) return;
    applyAlbum(); drawAlbum();
    ["f10AlbumTitle", "f10AlbumPlace", "f10AlbumDate"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        state.album = { title: $("f10AlbumTitle").value.slice(0, 120),
                        place: $("f10AlbumPlace").value.slice(0, 120),
                        date: $("f10AlbumDate").value };
        saveState(); drawAlbum();
      });
    });
    $("f10AlbumUpload").addEventListener("change", function (ev) {
      var files = Array.prototype.slice.call(ev.target.files || []).slice(0, 6);
      albumImages = [];
      var grid = $("f10AlbumGrid"); grid.innerHTML = "";
      if (!files.length) { drawAlbum(); return; }
      var done = 0;
      files.forEach(function (file, idx) {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
          albumImages[idx] = img;
          var thumb = document.createElement("img");
          thumb.src = url; thumb.alt = "অ্যালবামের ছবি " + bn(idx + 1);
          grid.appendChild(thumb);
          if (++done === files.length) {
            albumImages = albumImages.filter(Boolean);
            drawAlbum();
            $("f10AlbumStatus").textContent =
              "✅ " + bn(albumImages.length) + "টি ছবি বসেছে — কার্ড ডাউনলোড করুন।";
          }
        };
        img.onerror = function () { if (++done === files.length) drawAlbum(); };
        img.src = url;
      });
    });
    $("f10AlbumDownload").addEventListener("click", function () {
      downloadCanvas(drawAlbum(), "vromon-album.png", $("f10AlbumStatus"));
    });
    $("f10AlbumCaption").addEventListener("click", function () {
      var title = ($("f10AlbumTitle").value || "আমার ভ্রমণ অ্যালবাম").trim();
      var place = ($("f10AlbumPlace").value || "").trim();
      shareOrCopy("📸 " + title + (place ? " — " + place : "") +
        "\n#ভ্রমণআরগল্প #বাংলাদেশভ্রমণ",
        "https://vromonargolpo.com/smart-tools/photo-album", $("f10AlbumStatus"));
    });
  }

  /* ---------- ৩. ট্রিপ নোট ---------- */
  var editingNoteId = "";
  function renderNotes() {
    var box = $("f10NoteList");
    if (!box) return;
    if (!state.notes.length) {
      box.innerHTML = '<p class="st-note">এখনো কোনো ট্রিপ নোট নেই — উপরে লিখে সেভ করুন।</p>';
      return;
    }
    box.innerHTML = state.notes.map(function (n) {
      var done = n.checks.filter(function (c) { return c.done; }).length;
      return '<div class="f9-review"><strong>🗒️ ' + esc(n.title) + "</strong>" +
        (n.date ? " · " + esc(prettyDate(n.date)) : "") +
        (n.hotel ? "<p>🏨 " + esc(n.hotel) + "</p>" : "") +
        (n.transport ? "<p>🚌 " + esc(n.transport) + "</p>" : "") +
        (n.text ? "<p>" + esc(n.text) + "</p>" : "") +
        (n.checks.length
          ? '<p class="f10-sub">✅ চেকলিস্ট ' + bn(done) + "/" + bn(n.checks.length) + "</p>" +
            n.checks.map(function (c, i) {
              return '<label class="f10-check"><input type="checkbox" data-note="' +
                esc(n.id) + '" data-idx="' + i + '"' + (c.done ? " checked" : "") +
                "> <span" + (c.done ? ' class="f10-done"' : "") + ">" +
                esc(c.label) + "</span></label>";
            }).join("")
          : "") +
        '<div class="st-actions">' +
        '<button type="button" class="st-btn" data-note-edit="' + esc(n.id) + '">✏️ এডিট</button>' +
        '<button type="button" class="st-btn st-btn-blue" data-note-share="' + esc(n.id) + '">📤 পাঠান</button>' +
        '<button type="button" class="st-btn" data-note-del="' + esc(n.id) + '">🗑️ মুছুন</button>' +
        "</div></div>";
    }).join("");
    box.querySelectorAll("input[type=checkbox]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var note = state.notes.filter(function (n) { return n.id === cb.dataset.note; })[0];
        if (!note) return;
        note.checks[+cb.dataset.idx].done = cb.checked;
        saveState(); renderNotes();
      });
    });
    box.querySelectorAll("[data-note-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.notes = state.notes.filter(function (n) { return n.id !== btn.dataset.noteDel; });
        saveState(); renderNotes();
        $("f10NoteStatus").textContent = "🗑️ নোট মুছে গেছে।";
      });
    });
    box.querySelectorAll("[data-note-edit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = state.notes.filter(function (x) { return x.id === btn.dataset.noteEdit; })[0];
        if (!n) return;
        editingNoteId = n.id;
        $("f10NoteTitle").value = n.title; $("f10NoteDate").value = n.date || "";
        $("f10NoteHotel").value = n.hotel; $("f10NoteTransport").value = n.transport;
        $("f10NoteText").value = n.text;
        $("f10NoteChecks").value = n.checks.map(function (c) { return c.label; }).join("\n");
        $("f10NoteStatus").textContent = "✏️ এডিট হচ্ছে — বদলে আবার সেভ করুন।";
        $("trip-note").scrollIntoView({ behavior: "smooth" });
      });
    });
    box.querySelectorAll("[data-note-share]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = state.notes.filter(function (x) { return x.id === btn.dataset.noteShare; })[0];
        if (!n) return;
        var lines = ["🗒️ " + n.title + (n.date ? " · " + prettyDate(n.date) : "")];
        if (n.hotel) lines.push("🏨 " + n.hotel);
        if (n.transport) lines.push("🚌 " + n.transport);
        if (n.text) lines.push(n.text);
        n.checks.forEach(function (c) {
          lines.push((c.done ? "✅ " : "⬜ ") + c.label);
        });
        shareOrCopy(lines.join("\n"),
          "https://vromonargolpo.com/smart-tools/trip-note", $("f10NoteStatus"));
      });
    });
  }
  function initNote() {
    if (!$("trip-note")) return;
    $("f10NoteDate").value = dhakaToday(0);
    renderNotes();
    $("f10NoteSave").addEventListener("click", function () {
      var title = $("f10NoteTitle").value.trim();
      if (!title) { $("f10NoteStatus").textContent = "⚠️ ট্রিপের নাম লিখুন।"; return; }
      var old = state.notes.filter(function (n) { return n.id === editingNoteId; })[0];
      var doneMap = {};
      if (old) old.checks.forEach(function (c) { doneMap[c.label] = c.done; });
      var note = {
        id: editingNoteId || ("n" + Date.now().toString(36)),
        title: title.slice(0, 120), date: $("f10NoteDate").value,
        hotel: $("f10NoteHotel").value.trim().slice(0, 160),
        transport: $("f10NoteTransport").value.trim().slice(0, 160),
        text: $("f10NoteText").value.trim().slice(0, 1500),
        checks: $("f10NoteChecks").value.split("\n").map(function (s) {
          return s.trim().slice(0, 120);
        }).filter(Boolean).slice(0, 40).map(function (label) {
          return { label: label, done: !!doneMap[label] };
        })
      };
      if (old) state.notes[state.notes.indexOf(old)] = note;
      else state.notes.unshift(note);
      state.notes = state.notes.slice(0, 50);
      editingNoteId = "";
      saveState(); renderNotes();
      $("f10NoteStatus").textContent = currentUser()
        ? "✅ নোট সেভ হয়েছে (অ্যাকাউন্টেও যাবে)।"
        : "✅ নোট এই ব্রাউজারে সেভ হয়েছে — লগইন করলে অ্যাকাউন্টেও থাকবে।";
    });
  }

  /* ---------- ৪. বন্ধু চ্যালেঞ্জ ---------- */
  var challengeFriend = null;
  function myChallenge() {
    return { name: $("f10ChName").value.trim().slice(0, 80),
             points: Math.max(0, Math.min(100, Number($("f10ChPoints").value) || 0)),
             places: Math.max(0, Math.min(400, Math.round(Number($("f10ChPlaces").value) || 0))),
             districts: Math.max(0, Math.min(64, Math.round(Number($("f10ChDistricts").value) || 0))) };
  }
  function applyChallenge() {
    if (!$("friend-challenge")) return;
    $("f10ChName").value = state.challenge.name || "";
    $("f10ChPoints").value = state.challenge.points || "";
    $("f10ChPlaces").value = state.challenge.places || "";
    $("f10ChDistricts").value = state.challenge.districts || "";
    if (challengeFriend) renderChallenge();
  }
  function challengeSide(p, label) {
    var name = p.name || label;
    return '<div class="f10-vs-side"><div class="f10-avatar">' +
      esc(name.trim().charAt(0) || "?") + "</div><strong>" + esc(name) + "</strong>" +
      '<div class="f10-grade-ring">' + gradeOf(p.points) + "</div>" +
      "<p>" + bn(p.points.toFixed(1)) + "/১০০ পয়েন্ট<br>" + bn(p.places) +
      " জায়গা · " + bn(p.districts) + " জেলা</p>" +
      '<div class="f10-bar"><i style="width:' + Math.min(100, p.points) + '%"></i></div></div>';
  }
  function renderChallenge() {
    if (!$("f10ChResult")) return;
    var me = myChallenge(), box = $("f10ChResult");
    if (!challengeFriend) {
      box.innerHTML = '<p class="st-note">নিজের তথ্য লিখে চ্যালেঞ্জ লিংক পাঠান — বন্ধু লিংক খুলে নিজের তথ্য দিলেই তুলনা দেখা যাবে।</p>';
      return;
    }
    var fr = challengeFriend;
    var winner = me.points === fr.points ? "🤝 সমান সমান!"
      : me.points > fr.points
        ? "🏆 এগিয়ে আছেন " + esc(me.name || "আপনি")
        : "🏆 এগিয়ে আছেন " + esc(fr.name || "বন্ধু");
    box.innerHTML = '<div class="f10-vs">' + challengeSide(fr, "বন্ধু") +
      '<div class="f10-vs-mid">VS</div>' + challengeSide(me, "আপনি") + "</div>" +
      '<p class="f10-winner">' + winner + "</p>" +
      '<p class="st-note">পয়েন্ট ভ্রমণ গ্রেড থেকে আসে — <a href="' + root() +
      'travel-grade">নিজের গ্রেড দেখুন</a>।</p>';
  }
  function initChallenge() {
    if (!$("friend-challenge")) return;
    // ভ্রমণ গ্রেডের সেভ করা তথ্য থাকলে নিজে নিজে বসবে
    try {
      var g = JSON.parse(localStorage.getItem("vrg-travel-grade") || "null");
      if (g && typeof g.points === "number" && !state.challenge.points) {
        state.challenge.points = String(g.points);
        state.challenge.places = String((g.visited || []).length);
        if (g.customName) state.challenge.name = g.customName;
      }
    } catch (e) {}
    var m = /[?&]challenge=([A-Za-z0-9_-]+)/.exec(location.search);
    if (m) {
      var f = decodeObj(m[1]);
      if (f && typeof f === "object") {
        challengeFriend = {
          name: String(f.name || "").slice(0, 80),
          points: Math.max(0, Math.min(100, Number(f.points) || 0)),
          places: Math.max(0, Math.min(400, Math.round(Number(f.places) || 0))),
          districts: Math.max(0, Math.min(64, Math.round(Number(f.districts) || 0))) };
        $("f10ChStatus").textContent = "⚔️ " + (challengeFriend.name || "বন্ধু") +
          " চ্যালেঞ্জ পাঠিয়েছেন — নিজের তথ্য লিখলেই তুলনা দেখা যাবে।";
      }
    }
    applyChallenge(); renderChallenge();
    ["f10ChName", "f10ChPoints", "f10ChPlaces", "f10ChDistricts"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        var me = myChallenge();
        state.challenge = { name: me.name, points: String(me.points || ""),
          places: String(me.places || ""), districts: String(me.districts || "") };
        saveState(); renderChallenge();
      });
    });
    $("f10ChSend").addEventListener("click", function () {
      var me = myChallenge();
      if (!me.name) { $("f10ChStatus").textContent = "⚠️ আগে নিজের নাম লিখুন।"; return; }
      var url = location.origin + location.pathname + "?challenge=" +
        encodeObj(me) + "#friend-challenge";
      shareOrCopy("⚔️ ভ্রমণ চ্যালেঞ্জ! আমার গ্রেড " + gradeOf(me.points) + " (" +
        bn(me.points.toFixed(1)) + "/১০০ পয়েন্ট, " + bn(me.places) +
        " জায়গা ঘুরেছি)। তুমি কত পাবে? লিংক খুলে নিজের তথ্য দাও:",
        url, $("f10ChStatus"));
    });
  }

  /* ---------- ৫. ভ্রমণ গল্প লেখা ---------- */
  var storyImage = null;
  function renderStories() {
    var box = $("f10StoryList");
    if (!box) return;
    if (!state.stories.length) {
      box.innerHTML = '<p class="st-note">এখনো কোনো গল্প সেভ নেই — উপরে নিজের কথায় লিখে সেভ করুন।</p>';
      return;
    }
    box.innerHTML = state.stories.map(function (s) {
      return '<div class="f9-review"><strong>✍️ ' + esc(s.title) + "</strong>" +
        "<p>📍 " + esc(s.place) + (s.district ? ", " + esc(s.district) : "") +
        (s.date ? " · " + esc(prettyDate(s.date)) : "") + "</p><p>" +
        esc(s.text.length > 280 ? s.text.slice(0, 280) + "…" : s.text) + "</p>" +
        '<div class="st-actions">' +
        '<button type="button" class="st-btn" data-story-load="' + esc(s.id) + '">📖 খুলুন</button>' +
        '<button type="button" class="st-btn st-btn-blue" data-story-share="' + esc(s.id) + '">📤 পাঠান</button>' +
        '<button type="button" class="st-btn" data-story-del="' + esc(s.id) + '">🗑️ মুছুন</button>' +
        "</div></div>";
    }).join("");
    box.querySelectorAll("[data-story-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.stories = state.stories.filter(function (s) { return s.id !== btn.dataset.storyDel; });
        saveState(); renderStories();
        $("f10StoryStatus").textContent = "🗑️ গল্প মুছে গেছে।";
      });
    });
    box.querySelectorAll("[data-story-load]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var s = state.stories.filter(function (x) { return x.id === btn.dataset.storyLoad; })[0];
        if (!s) return;
        $("f10StoryTitle").value = s.title; $("f10StoryPlace").value = s.place;
        $("f10StoryDistrict").value = s.district; $("f10StoryDate").value = s.date || "";
        $("f10StoryText").value = s.text;
        drawStory();
        $("travel-story").scrollIntoView({ behavior: "smooth" });
      });
    });
    box.querySelectorAll("[data-story-share]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var s = state.stories.filter(function (x) { return x.id === btn.dataset.storyShare; })[0];
        if (!s) return;
        shareOrCopy("✍️ " + s.title + "\n📍 " + s.place +
          (s.district ? ", " + s.district : "") + "\n" + s.text,
          "https://vromonargolpo.com/smart-tools/travel-story", $("f10StoryStatus"));
      });
    });
  }
  function drawStory() {
    var canvas = $("f10StoryCanvas"), ctx = canvas.getContext("2d");
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#0d47a1"); grad.addColorStop(1, "#061a33");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    if (storyImage) {
      var scale = Math.max(W / storyImage.width, H / storyImage.height);
      var w = storyImage.width * scale, h = storyImage.height * scale;
      ctx.drawImage(storyImage, (W - w) / 2, (H - h) / 2, w, h);
    }
    var shade = ctx.createLinearGradient(0, H - 760, 0, H);
    shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.86)");
    ctx.fillStyle = shade; ctx.fillRect(0, H - 760, W, 760);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 14;
    var place = ($("f10StoryPlace").value || "").trim();
    var district = ($("f10StoryDistrict").value || "").trim();
    var date = $("f10StoryDate").value || dhakaToday(0);
    ctx.font = "700 40px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#ffd54f";
    ctx.fillText("📍 " + (place || "বাংলাদেশ") +
      (district ? ", " + district : "") + " · " + prettyDate(date), 56, H - 560, W - 112);
    ctx.fillStyle = "#fff";
    ctx.font = "800 66px 'Noto Serif Bengali','Hind Siliguri',serif";
    var y = wrapText(ctx, ($("f10StoryTitle").value || "আমার ভ্রমণ গল্প").trim(),
      56, H - 470, W - 112, 82, 2);
    ctx.font = "500 40px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#e3f0fd";
    wrapText(ctx, ($("f10StoryText").value || "").trim(), 56, y + 16, W - 112, 56, 5);
    brandBar(ctx, W, H);
    return canvas;
  }
  function initStory() {
    if (!$("travel-story")) return;
    fillPlaces($("f10StoryPlaceSelect"));
    $("f10StoryDate").value = dhakaToday(0);
    renderStories(); drawStory();
    $("f10StoryPlaceSelect").addEventListener("change", function () {
      var p = placeBySlug(this.value);
      if (!p) return;
      $("f10StoryPlace").value = p.name;
      $("f10StoryDistrict").value = p.district;
      drawStory();
    });
    ["f10StoryTitle", "f10StoryPlace", "f10StoryDistrict", "f10StoryDate", "f10StoryText"]
      .forEach(function (id) { $(id).addEventListener("input", drawStory); });
    $("f10StoryUpload").addEventListener("change", function (ev) {
      var file = (ev.target.files || [])[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () { storyImage = img; drawStory(); };
      img.src = URL.createObjectURL(file);
    });
    $("f10StorySave").addEventListener("click", function () {
      var title = $("f10StoryTitle").value.trim();
      var text = $("f10StoryText").value.trim();
      if (!title || !text) {
        $("f10StoryStatus").textContent = "⚠️ শিরোনাম আর গল্প দুটোই লিখুন।"; return;
      }
      var story = { id: "s" + Date.now().toString(36),
        title: title.slice(0, 140),
        place: ($("f10StoryPlace").value.trim() || "বাংলাদেশ").slice(0, 120),
        district: $("f10StoryDistrict").value.trim().slice(0, 60),
        date: $("f10StoryDate").value, text: text.slice(0, 3000) };
      state.stories = state.stories.filter(function (s) {
        return !(s.title === story.title && s.date === story.date);
      });
      state.stories.unshift(story);
      state.stories = state.stories.slice(0, 50);
      saveState(); renderStories();
      $("f10StoryStatus").textContent = currentUser()
        ? "✅ গল্প সেভ হয়েছে (অ্যাকাউন্টেও যাবে)। ছবি ফোনেই থাকে।"
        : "✅ গল্প এই ব্রাউজারে সেভ হয়েছে — লগইন করলে অ্যাকাউন্টেও থাকবে। ছবি ফোনেই থাকে।";
    });
    $("f10StoryDownload").addEventListener("click", function () {
      downloadCanvas(drawStory(), "vromon-golpo.png", $("f10StoryStatus"));
    });
    $("f10StoryCaption").addEventListener("click", function () {
      var title = ($("f10StoryTitle").value || "আমার ভ্রমণ গল্প").trim();
      var place = ($("f10StoryPlace").value || "").trim();
      shareOrCopy("✍️ " + title + (place ? " — " + place : "") +
        "\n#ভ্রমণআরগল্প #ভ্রমণগল্প",
        "https://vromonargolpo.com/smart-tools/travel-story", $("f10StoryStatus"));
    });
  }

  /* ---------- ৬. বন্ধুর লোকেশন শেয়ার ---------- */
  var locRoom = "", locWatch = null, locPoll = null, locExpiry = 0, myPos = null;
  function locStatus(msg) { $("f10LocStatus").textContent = msg; }
  function cleanRoom(v) {
    return String(v || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  }
  function agoText(ms) {
    var s = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (s < 60) return "এইমাত্র";
    if (s < 3600) return bn(Math.round(s / 60)) + " মিনিট আগে";
    return bn(Math.round(s / 3600)) + " ঘণ্টা আগে";
  }
  function renderLocMembers(members) {
    var box = $("f10LocList");
    var now = Date.now();
    var live = (members || []).filter(function (m) { return m.expiresAt > now; });
    if (!live.length) {
      box.innerHTML = '<p class="st-note">এখনো কেউ লোকেশন শেয়ার করছেন না। আমন্ত্রণ লিংক পাঠান, বন্ধু অনুমতি দিলেই এখানে দেখা যাবে।</p>';
      return;
    }
    box.innerHTML = live.map(function (m) {
      var dist = "";
      if (myPos && m.lat != null)
        dist = " · আমার থেকে প্রায় " +
          bn(distKm(myPos, { lat: m.lat, lng: m.lng }).toFixed(1)) + " কিমি";
      return '<div class="f9-list-row">' +
        (m.photo ? '<img class="f10-loc-photo" src="' + esc(m.photo) + '" alt="">'
                 : '<span class="f10-avatar f10-avatar-sm">' +
                   esc((m.name || "?").trim().charAt(0)) + "</span>") +
        "<span><strong>" + esc(m.name || "ভ্রমণপ্রেমী") + "</strong>" +
        (m.mine ? " (আপনি)" : "") + "<br><small>" + agoText(m.updatedAtMs) +
        " আপডেট" + dist + "</small></span>" +
        '<a class="st-btn" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' +
        m.lat + "," + m.lng + '">🗺️ ম্যাপ</a></div>';
    }).join("");
  }
  function pollLoc() {
    if (!locRoom || !window.VRGAuth || !window.VRGAuth.loadLocationShares) return;
    window.VRGAuth.loadLocationShares(locRoom).then(function (members) {
      if (members === null) {
        locStatus("⚠️ লোকেশন শেয়ার এখনো চালু হয়নি (Firebase নিয়ম Publish লাগবে) অথবা লগইন করা নেই।");
        return;
      }
      renderLocMembers(members);
    }).catch(function () {});
  }
  function stopLoc(silent) {
    if (locWatch !== null && navigator.geolocation) navigator.geolocation.clearWatch(locWatch);
    locWatch = null;
    if (locPoll) { clearInterval(locPoll); locPoll = null; }
    if (locRoom && window.VRGAuth && window.VRGAuth.deleteLocationShare)
      window.VRGAuth.deleteLocationShare(locRoom).then(function () { pollLoc(); });
    if (!silent) locStatus("⏹️ লোকেশন শেয়ার বন্ধ — আপনার অবস্থান মুছে গেছে।");
  }
  function startLoc() {
    if (!currentUser()) {
      locStatus("⚠️ আগে লগইন করুন — লগইন ছাড়া লোকেশন শেয়ার হবে না।");
      return;
    }
    locRoom = cleanRoom($("f10LocRoom").value);
    if (locRoom.length < 4) {
      locStatus("⚠️ আগে রুম বানান বা বন্ধুর রুম কোড লিখুন।"); return;
    }
    if (!navigator.geolocation) {
      locStatus("⚠️ এই ফোনে লোকেশন পাওয়া যাচ্ছে না।"); return;
    }
    var mins = Number($("f10LocDuration").value) || 60;
    locExpiry = Date.now() + mins * 60000;
    locStatus("📍 লোকেশনের অনুমতি চাওয়া হচ্ছে…");
    if (locWatch !== null) navigator.geolocation.clearWatch(locWatch);
    locWatch = navigator.geolocation.watchPosition(function (pos) {
      myPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (Date.now() > locExpiry) { stopLoc(); return; }
      if (window.VRGAuth && window.VRGAuth.saveLocationShare) {
        window.VRGAuth.saveLocationShare(locRoom, myPos.lat, myPos.lng, locExpiry)
          .then(function (ok) {
            locStatus(ok
              ? "✅ লোকেশন শেয়ার চলছে (রুম " + locRoom + ") — শুধু আমন্ত্রিত বন্ধুরাই দেখতে পারবেন।"
              : "⚠️ সেভ হয়নি (Firebase নিয়ম Publish লাগবে)।");
            pollLoc();
          });
      }
    }, function () {
      locStatus("⚠️ লোকেশনের অনুমতি পাওয়া যায়নি — ফোনের লোকেশন চালু করে অনুমতি দিন।");
    }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 });
    if (locPoll) clearInterval(locPoll);
    locPoll = setInterval(pollLoc, 10000);
    pollLoc();
  }
  function initLocation() {
    if (!$("friend-location-share")) return;
    var m = /[?&]loc=([A-Za-z0-9-]+)/.exec(location.search);
    if (m) {
      $("f10LocRoom").value = cleanRoom(m[1]);
      locRoom = cleanRoom(m[1]);
      locStatus("📍 বন্ধু লোকেশন শেয়ারের আমন্ত্রণ পাঠিয়েছেন (রুম " + locRoom +
        ") — লগইন করে “শেয়ার শুরু করুন” চাপলেই দুজনের অবস্থান দেখা যাবে।");
    }
    $("f10LocCreate").addEventListener("click", function () {
      var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", code = "VRG-";
      var rnd = new Uint32Array(10);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(rnd)
        : rnd.forEach(function (_, i) { rnd[i] = Math.floor(Math.random() * 4294967296); });
      for (var i = 0; i < 10; i++) code += chars[rnd[i] % chars.length];
      $("f10LocRoom").value = code; locRoom = code;
      locStatus("✅ রুম তৈরি: " + code + " — আমন্ত্রণ লিংক পাঠিয়ে “শেয়ার শুরু করুন” চাপুন।");
    });
    $("f10LocInvite").addEventListener("click", function () {
      locRoom = cleanRoom($("f10LocRoom").value);
      if (locRoom.length < 4) { locStatus("⚠️ আগে রুম বানান।"); return; }
      var url = location.origin + location.pathname + "?loc=" + locRoom +
        "#friend-location-share";
      shareOrCopy("📍 ট্রিপে আমার লোকেশন দেখো (রুম " + locRoom +
        ")। লিংক খুলে লগইন করে শেয়ার শুরু করলেই দুজনের অবস্থান একসাথে দেখা যাবে:",
        url, $("f10LocStatus"));
    });
    $("f10LocStart").addEventListener("click", startLoc);
    $("f10LocStop").addEventListener("click", function () { stopLoc(false); });
    window.addEventListener("beforeunload", function () {
      if (locWatch !== null) stopLoc(true);
    });
  }

  safeInit("route-map", initRoute);
  safeInit("photo-album", initAlbum);
  safeInit("trip-note", initNote);
  safeInit("friend-challenge", initChallenge);
  safeInit("travel-story", initStory);
  safeInit("friend-location-share", initLocation);
  safeInit(null, pullAccount);
})();
