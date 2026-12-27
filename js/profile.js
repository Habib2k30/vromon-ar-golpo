// ভ্রমণ আর গল্প — প্রোফাইল পেজ: ট্যাব, ম্যাপ পাসপোর্ট, খোঁজদাতা কার্ড
// ডেটা: localStorage (vrg-profile / vrg-visited-districts / vrg-visited-countries
// / vrg-trip-plan); Google লগইন থাকলে Firestore-এও সিঙ্ক (js/auth.js)।
// জেলার সীমানা: js/food-data.js (geoBoundaries ADM2, CC BY 3.0 IGO)।
(function () {
  "use strict";
  // নিজের script URL-এর ?v= — HTML-এ ক্যাশ-বাস্ট বদলালেই lazy স্ক্রিপ্টও মিলবে
  var VERSION = (function () { var s = document.currentScript; var m = s && /[?&]v=([^&]+)/.exec(s.src || ""); return m ? decodeURIComponent(m[1]) : "20261218audit"; })();
  var BN = "০১২৩৪৫৬৭৮৯";
  var IS_EN = document.documentElement.lang === "en";
  function num(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(k, fb) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? fb : v; }
    catch (e) { return fb; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  // প্রোফাইল ছবির ঠিকানা: শুধু https/আপেক্ষিক (javascript:/data: নয়)
  function safePhotoUrl(raw) {
    var u = String(raw == null ? "" : raw).trim();
    if (!u || /[\s<>"']/.test(u) || /^\/\//.test(u)) return "";
    if (/^https:\/\//i.test(u)) return u;
    if (u.indexOf(location.origin + "/") === 0) return u;
    if (/^(\/|\.\/|\.\.\/)/.test(u)) return u;
    if (/^[A-Za-z0-9._~%/-]+([?#][^\s]*)?$/.test(u) && u.indexOf(":") === -1) return u;
    return "";
  }
  // ঘোরা জেলার ছবি: শুধু নিজের তোলা data:image (jpeg/png/webp)
  function safeDataPhoto(v) {
    return (typeof v === "string" &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) ? v : "";
  }
  function cleanPhotos(obj) {
    var out = {};
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      Object.keys(obj).slice(0, 64).forEach(function (k) {
        var v = safeDataPhoto(obj[k]);
        if (v && /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(k)) out[k] = v;
      });
    }
    return out;
  }

  var profile = lsGet("vrg-profile", {});           // {displayName, district, stats}
  function uniqStrings(v){var out=[];(Array.isArray(v)?v:[]).forEach(function(s){if(typeof s==="string"&&s&&out.indexOf(s)===-1)out.push(s);});return out;}
  var COUNTRY_SLUGS=["india","nepal","bhutan","thailand","malaysia","singapore","bali","maldives","sri-lanka","dubai","saudi-arabia","turkey","vietnam","china","japan","egypt"];
  var visited = uniqStrings(lsGet("vrg-visited-districts", [])); // [district slug]
  var visitedC = uniqStrings(lsGet("vrg-visited-countries", [])).filter(function(s){return COUNTRY_SLUGS.indexOf(s)!==-1;});
  var visitedPhotos = cleanPhotos(lsGet("vrg-visited-photos", {})); // {slug: dataURL jpeg}
  var user = null, districts = null;                // food-data থেকে
  var quizSummary = null;                           // কুইজ সারসংক্ষেপ (ক্লাউড থেকে)

  function stats() {
    var s = profile.stats || {};
    var contribPlaces = +s.places || 0, food = +s.food || 0,
        reviews = +s.reviews || 0, contribPhotos = +s.photos || 0;
    var ownPhotos = Object.keys(visitedPhotos).filter(function(k){return visited.indexOf(k)!==-1;}).length;
    var places = visited.length + contribPlaces;
    var photos = ownPhotos + contribPhotos;
    var quizPts = quizSummary ? Math.max(0, Math.floor(Number(quizSummary.totalScore) || 0)) : 0;
    var points = visited.length*10 + visitedC.length*20 + ownPhotos*5 + plan().length*2 +
      contribPlaces*10 + food*10 + reviews*5 + contribPhotos*2 + (+s.points||0) + quizPts;
    return { points: points, places: places, food: food, reviews: reviews, photos: photos };
  }
  function displayName() {
    var head = (document.getElementById("profileName") || {}).textContent || "";
    head = head.trim();
    return profile.displayName || (user && user.displayName) ||
      (head && head !== "ভ্রমণপ্রেমী" && head !== "ভ্রমণকারী" ? head : "") || "ভ্রমণপ্রেমী";
  }
  function renderCardIdentity() {
    var img = document.getElementById("cardPhotoImg");
    var fb = document.getElementById("cardPhotoFallback");
    var headImg = document.getElementById("profilePhoto");
    var src = safePhotoUrl(user && user.photoURL) ||
      (headImg && !headImg.hidden ? safePhotoUrl(headImg.src) : "");
    if (img) {
      img.referrerPolicy = "no-referrer";
      img.onerror = function(){ img.hidden=true; if(fb) fb.hidden=false; };
      if (src) { if (img.src !== src) img.src = src; img.hidden = false; if (fb) fb.hidden = true; }
      else { img.hidden = true; if (fb) fb.hidden = false; }
    }
    setText("cardName", displayName());
  }
  function plan() { var p = lsGet("vrg-trip-plan", []); return Array.isArray(p) ? p : []; }

  // ---------- ট্যাব ----------
  // অ্যাডমিন নিজের আলাদা ট্যাবে (🛠️ অ্যাডমিন) — শুধু অ্যাডমিন ইমেইলে ট্যাবটা দেখায়,
  // আর অ্যাডমিনের সবকিছু লুকানো থাকে যতক্ষণ না ওই ট্যাবে ক্লিক করা হয়।
  // ডিফল্ট ট্যাব সবসময় 🧳 আমার ভ্রমণ।
  var adminUser = null;
  function isAdminUser(u) {
    return !!(window.VRGAuth && window.VRGAuth.isAdmin && window.VRGAuth.isAdmin(u));
  }
  function activeTabName() {
    var t = document.querySelector("[data-profile-tab].active");
    return t ? t.getAttribute("data-profile-tab") : "travel";
  }
  function selectTab(name) {
    document.querySelectorAll("[data-profile-tab]").forEach(function (x) {
      var on = x.getAttribute("data-profile-tab") === name;
      x.classList.toggle("active", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll("[data-profile-panel]").forEach(function (pn) {
      pn.hidden = pn.getAttribute("data-profile-panel") !== name;
    });
    if (name === "admin") activateAdmin();
  }
  function initTabs() {
    document.querySelectorAll("[data-profile-tab]").forEach(function (t) {
      t.addEventListener("click", function () {
        var name = t.getAttribute("data-profile-tab");
        if (name === "admin" && !isAdminUser(adminUser)) return; // সাধারণ ইউজার ঢুকতে পারবে না
        selectTab(name);
      });
    });
  }

  // ---------- জেলার ম্যাপ (SVG) ----------
  function loadDistricts() {
    if (districts) return Promise.resolve(districts);
    if (window.FOOD_MAP_DATA) { districts = window.FOOD_MAP_DATA.foods; return Promise.resolve(districts); }
    return new Promise(function (res, rej) {
      var el = document.createElement("script");
      el.src = "js/food-data.js?v=" + VERSION;
      el.onload = function () { districts = window.FOOD_MAP_DATA.foods; res(districts); };
      el.onerror = function () { districts = null; rej(new Error("food-data-load")); };
      document.body.appendChild(el);
    });
  }
  function mapSvg(el, big) {
    if (!el || !districts) return;
    var NS = "http://www.w3.org/2000/svg";
    el.setAttribute("viewBox", "0 0 460 652");
    el.innerHTML = "";
    districts.forEach(function (d) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d.path);
      p.setAttribute("class", "profile-map-district" + (visited.indexOf(d.slug) !== -1 ? " visited" : "") +
        (visitedPhotos[d.slug] ? " has-photo" : ""));
      p.style.cursor = "pointer";
      p.addEventListener("click", function () { showMapPhoto(d); });
      var t = document.createElementNS(NS, "title");
      t.textContent = d.district + (visited.indexOf(d.slug) !== -1 ? " — ঘোরা হয়েছে" : "");
      p.appendChild(t);
      el.appendChild(p);
    });
  }
  function renderMaps() {
    loadDistricts().then(function () {
      var valid={}; districts.forEach(function(d){valid[d.slug]=1;});
      var cleaned=visited.filter(function(s){return valid[s];});
      if(cleaned.length!==visited.length){visited=cleaned;lsSet("vrg-visited-districts",visited);}
      renderVisitedPicker(); renderAll();
    }).catch(function () {});
  }

  // ---------- ঘোরা জেলা বাছাই ----------
  function renderVisitedPicker() {
    var box = document.getElementById("visitedPicker");
    if (!box || !districts || box.dataset.done) return;
    box.dataset.done = "1";
    box.innerHTML = districts.map(function (d) {
      return '<label class="visited-chip"><input type="checkbox" value="' + esc(d.slug) + '"' +
        (visited.indexOf(d.slug) !== -1 ? " checked" : "") + "> " + esc(d.district) + "</label>";
    }).join("");
    if(box.dataset.listener) return; box.dataset.listener="1";
    box.addEventListener("change", function (e) {
      var slug = e.target.value;
      if (e.target.checked && visited.indexOf(slug) === -1) visited.push(slug);
      if (!e.target.checked) visited = visited.filter(function (s) { return s !== slug; });
      lsSet("vrg-visited-districts", visited);
      saveCloudDebounced();
      renderAll();
      toast((e.target.checked ? "✅ " : "বাদ দেওয়া হয়েছে: ") + districtName(slug) +
        " — জেলা ঘোরা " + num(visited.length) + "/৬৪");
    });
  }
  function syncVisitedUI() {
    document.querySelectorAll("#visitedPicker input[type=checkbox]").forEach(function (cb) {
      cb.checked = visited.indexOf(cb.value) !== -1;
    });
    setText("visitedCount", num(visited.length) + "/৬৪");
    setText("visitedCount2", num(visited.length) + "/৬৪ জেলা ঘোরা");
    if (districts) { mapSvg(document.getElementById("bdMapMini")); mapSvg(document.getElementById("contribMap")); }
  }
  function toggleVisited(slug) {
    var on = visited.indexOf(slug) === -1;
    if (on) visited.push(slug);
    else visited = visited.filter(function (x) { return x !== slug; });
    lsSet("vrg-visited-districts", visited);
    saveCloudDebounced(); renderAll();
    toast((on ? "✅ " : "বাদ দেওয়া হয়েছে: ") + districtName(slug) +
      " — জেলা ঘোরা " + num(visited.length) + "/৬৪");
    return on;
  }

  // ---------- ঘোরা জেলার ছবি ----------
  var MAX_PHOTO_BYTES = 180000;      // প্রতি ছবি ~১৮০KB (dataURL অক্ষর)
  var MAX_TOTAL_PHOTO_BYTES = 700000; // মোট ~৭০০KB — Firestore ১MB ডক সীমার ভেতরে
  function photosTotal() {
    return Object.keys(visitedPhotos).reduce(function (a, k) { return a + String(visitedPhotos[k] || "").length; }, 0);
  }
  function districtName(slug) {
    var d = (districts || []).filter(function (x) { return x.slug === slug; })[0];
    return d ? d.district : slug;
  }
  function compressPhoto(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var maxSide = 800, quality = 0.82, out = "";
        for (var attempt = 0; attempt < 6; attempt++) {
          var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          var cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(img.width * scale));
          cv.height = Math.max(1, Math.round(img.height * scale));
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          out = cv.toDataURL("image/jpeg", quality);
          if (out.length <= MAX_PHOTO_BYTES) break;
          quality -= 0.14; maxSide = Math.round(maxSide * 0.78);
          if (quality < 0.3) break;
        }
        res(out);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("bad-image")); };
      img.src = url;
    });
  }
  function showMapPhoto(d) {
    var panel = document.getElementById("mapPhotoPanel");
    if (!panel) return;
    var photo = safeDataPhoto(visitedPhotos[d.slug]);
    var isVisited = visited.indexOf(d.slug) !== -1;
    panel.hidden = false;
    panel.innerHTML = "<b>📍 " + esc(d.district) + "</b>" +
      (isVisited ? " — ঘোরা হয়েছে ✅" : " — এখনো ঘোরা হয়নি") +
      (photo ? '<img class="map-photo-img" src="' + esc(photo) + '" alt="' + esc(d.district) + ' জেলায় আমার ছবি">'
             : '<p class="profile-empty">' + (isVisited
                 ? "এই জেলার ছবি এখনো দেওয়া হয়নি — নিচের তালিকা থেকে ছবি যোগ করুন।"
                 : "ঘুরে এলে উপরে জেলাটা বেছে নিয়ে নিজের ছবি রাখতে পারবেন।") + "</p>") +
      ' <button type="button" class="btn btn-primary" id="mapToggleVisited">' +
      (isVisited ? "ঘোরা তালিকা থেকে বাদ দিন" : "✅ ঘোরা হিসেবে চিহ্নিত করুন") + "</button>";
    var tb = document.getElementById("mapToggleVisited");
    if (tb) tb.addEventListener("click", function () { toggleVisited(d.slug); showMapPhoto(d); });
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function renderVisitedPhotos() {
    var box = document.getElementById("visitedPhotos");
    if (!box) return;
    if (!visited.length) {
      box.innerHTML = '<p class="profile-empty">আগে উপরে ঘোরা জেলাগুলো পছন্দ করুন — তারপর প্রতিটির পাশে ছবি দিতে পারবেন।</p>';
    } else {
      box.innerHTML = '<div class="visited-photo-grid">' + visited.map(function (slug) {
        var photo = safeDataPhoto(visitedPhotos[slug]);
        return '<div class="visited-photo-card">' +
          (photo ? '<img class="visited-photo-img" tabindex="0" role="button" aria-label="' +
                   esc(districtName(slug)) + ' জেলার ছবি বড় করে দেখুন" data-photo-view="' + esc(slug) +
                   '" src="' + esc(photo) +
                   '" alt="' + esc(districtName(slug)) + ' জেলায় আমার ছবি" loading="lazy">'
                 : '<div class="visited-photo-empty">📷</div>') +
          "<b>" + esc(districtName(slug)) + "</b>" +
          '<label class="btn btn-outline photo-btn" tabindex="0" role="button" aria-label="' +
          esc(districtName(slug)) + ' জেলার ' + (photo ? "ছবি বদলান" : "ছবি যোগ করুন") + '">' +
          (photo ? "ছবি বদলান" : "ছবি যোগ করুন") +
          '<input type="file" accept="image/*" hidden data-photo-input="' + esc(slug) + '"></label>' +
          (photo ? '<button type="button" class="photo-del" data-photo-del="' + esc(slug) + '">ছবি মুছুন</button>' : "") +
          "</div>";
      }).join("") + "</div>" +
      '<p class="profile-empty">ছবির জায়গা: ' + num(Math.round(photosTotal() / 1024)) + "KB / " +
      num(Math.round(MAX_TOTAL_PHOTO_BYTES / 1024)) + "KB</p>";
    }
    var card = document.getElementById("cardPhotos");
    if (card) {
      var withPhoto = visited.filter(function (slug) { return safeDataPhoto(visitedPhotos[slug]); }).slice(0, 4);
      card.innerHTML = withPhoto.map(function (slug) {
        return '<figure><img src="' + esc(safeDataPhoto(visitedPhotos[slug])) + '" alt="' + esc(districtName(slug)) +
          ' জেলায় আমার ছবি" loading="lazy"><figcaption>' + esc(districtName(slug)) + "</figcaption></figure>";
      }).join("");
    }
    if (!box.dataset.done) {
      box.dataset.done = "1";
      // কীবোর্ড: ছবি যোগ/বদলের লেবেল ও ছবিতে Enter/Space
      box.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var label = e.target.closest && e.target.closest("label.photo-btn");
        if (label) {
          e.preventDefault();
          var input = label.querySelector("input[type=file]");
          if (input) input.click();
          return;
        }
        var view = e.target.getAttribute && e.target.getAttribute("data-photo-view");
        if (view && safeDataPhoto(visitedPhotos[view])) {
          e.preventDefault();
          var d = (districts || []).filter(function (x) { return x.slug === view; })[0];
          if (d) showMapPhoto(d);
        }
      });
      box.addEventListener("change", function (e) {
        var slug = e.target.getAttribute && e.target.getAttribute("data-photo-input");
        if (!slug || !e.target.files || !e.target.files[0]) return;
        compressPhoto(e.target.files[0]).then(function (dataUrl) {
          var others = photosTotal() - String(visitedPhotos[slug] || "").length;
          if (others + dataUrl.length > MAX_TOTAL_PHOTO_BYTES) {
            window.alert("ছবির জায়গা শেষ — আগে কোনো ছবি মুছে তারপর নতুন ছবি দিন।");
            return;
          }
          visitedPhotos[slug] = dataUrl; if (user) dirtyBeforeLoad = true;
          try { localStorage.setItem("vrg-visited-photos", JSON.stringify(visitedPhotos)); }
          catch (err) {
            delete visitedPhotos[slug];
            window.alert("ব্রাউজারে জায়গা নেই — ছবি সেভ করা যায়নি।");
            return;
          }
          saveCloud(); renderAll();
        }).catch(function () { window.alert("ছবিটা পড়া যায়নি — অন্য ছবি চেষ্টা করুন।"); });
      });
      box.addEventListener("click", function (e) {
        var del = e.target.getAttribute && e.target.getAttribute("data-photo-del");
        if (del) {
          if (!window.confirm(IS_EN ? "Delete this district photo?" : districtName(del) + " জেলার ছবি মুছে ফেলবেন?")) return;
          delete visitedPhotos[del]; if (user) dirtyBeforeLoad = true;
          lsSet("vrg-visited-photos", visitedPhotos);
          saveCloud(); renderAll();
          return;
        }
        var view = e.target.getAttribute && e.target.getAttribute("data-photo-view");
        if (view && visitedPhotos[view]) {
          var d = (districts || []).filter(function (x) { return x.slug === view; })[0];
          if (d) showMapPhoto(d);
        }
      });
    }
  }
  function renderCountryPicker() {
    var box = document.getElementById("countryPicker");
    if (!box) return;
    box.querySelectorAll("input[type=checkbox]").forEach(function (cb) {
      cb.checked = visitedC.indexOf(cb.value) !== -1;
    });
    if (box.dataset.listener) return; box.dataset.listener = "1";
    box.addEventListener("change", function (e) {
      var slug = e.target.value;
      if (e.target.checked && visitedC.indexOf(slug) === -1) visitedC.push(slug);
      if (!e.target.checked) visitedC = visitedC.filter(function (s) { return s !== slug; });
      lsSet("vrg-visited-countries", visitedC);
      saveCloudDebounced();
      renderAll();
    });
  }
  function saveCloud(includeIdentity) {
    if (window.VRGAuth && window.VRGAuth.user()) {
      var data={ visited: visited, visitedCountries: visitedC, visitedPhotos: visitedPhotos };
      if(includeIdentity){ data.displayName=profile.displayName||""; data.district=profile.district||""; }
      return window.VRGAuth.saveProfile(data);
    }
    return Promise.resolve(false);
  }
  // চেকবক্স টগলে প্রতি ক্লিকে ক্লাউডে না পাঠিয়ে একটু থেমে (৬০০ms) একবার পাঠানো হয়
  var cloudTimer = null, cloudPendingUid = null;
  var dirtyBeforeLoad = false; // ক্লাউড লোডের আগেই ইউজার বদলালে তার বদলই থাকবে
  function saveCloudDebounced() {
    var u = window.VRGAuth && window.VRGAuth.user();
    // লগইন অবস্থায় বদলালেই কেবল ক্লাউড লোডের ওপর প্রাধান্য পায়;
    // anonymous বদল ক্লাউডের বিদ্যমান ডেটাকে overwrite করবে না।
    if (u) dirtyBeforeLoad = true;
    cloudPendingUid = u ? u.uid : null;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(function () {
      cloudTimer = null;
      var now = window.VRGAuth && window.VRGAuth.user();
      // এর মধ্যে সাইন আউট/অন্য অ্যাকাউন্ট হলে পুরনো সেভ যাবে না
      if (now && cloudPendingUid && now.uid === cloudPendingUid) saveCloud();
      cloudPendingUid = null;
    }, 600);
  }
  function flushCloudSave() {
    if (!cloudTimer) return;
    clearTimeout(cloudTimer); cloudTimer = null;
    var now = window.VRGAuth && window.VRGAuth.user();
    if (now && cloudPendingUid && now.uid === cloudPendingUid) saveCloud();
    cloudPendingUid = null;
  }
  window.addEventListener("beforeunload", flushCloudSave);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushCloudSave();
  });
  function toast(msg, ok) {
    var t = document.getElementById("profileToast");
    if (!t) { t = document.createElement("div"); t.id = "profileToast"; document.body.appendChild(t); }
    t.className = "profile-toast" + (ok === false ? " error" : "");
    t.setAttribute("role", "status"); t.textContent = msg; t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 4500);
  }
  function prefillEdit(force) {
    var nameEl = document.getElementById("editName");
    var distEl = document.getElementById("editDistrict");
    var headName = (document.getElementById("profileName") || {}).textContent || "";
    if (nameEl && (force || !nameEl.value.trim())) {
      nameEl.value = profile.displayName || (user && user.displayName) ||
        (headName && headName !== "ভ্রমণপ্রেমী" && headName !== "ভ্রমণকারী" ? headName.trim() : "");
    }
    if (distEl) distEl.value = profile.district || "";
  }

  // ---------- সেভ করা জায়গা (ট্রিপ প্ল্যান) ----------
  function renderSaved() {
    var box = document.getElementById("savedPlaces");
    if (!box) return;
    var list = plan().filter(function (slug) {
      return /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(slug);
    });
    if (!list.length) {
      box.innerHTML = '<p class="profile-empty">এখনো কোনো জায়গা সেভ করা হয়নি। ' +
        '<a href="map#places">ম্যাপে পিনে চাপ দিয়ে</a> “+ ট্রিপ প্ল্যানে যোগ করুন” বাটনে পছন্দের জায়গা সাজিয়ে রাখুন।</p>';
      return;
    }
    box.innerHTML = '<ol class="saved-list">' + list.map(function (slug, i) {
      var name = slug.replace(/-/g, " ");
      return "<li><span class=\"saved-no\">" + num(i + 1) + "</span>" +
        '<a href="posts/' + esc(slug) + '">' + esc(name) + "</a></li>";
    }).join("") + "</ol>" +
    '<p class="profile-empty">জায়গার পুরো নাম ও ছবি হোমপেজের ম্যাপের ট্রিপ প্ল্যানে দেখতে পাবেন।</p>';
    if (window.PLACE_PINS) fillSavedNames(list);
    else if(!window.__vrgPinsLoading){window.__vrgPinsLoading=1;var el=document.createElement("script");el.src="js/place-pins-data.js?v="+VERSION;el.onload=function(){fillSavedNames(plan());};document.body.appendChild(el);}
  }
  function fillSavedNames(list) {
    var by = {};
    (window.PLACE_PINS || []).forEach(function (p) { by[p.slug] = p; });
    document.querySelectorAll("#savedPlaces a").forEach(function (a, i) {
      if (by[list[i]]) a.textContent = by[list[i]].name + " — " + by[list[i]].district;
    });
  }

  // ---------- সব সংখ্যা/লেখা রিফ্রেশ ----------
  function setText(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
  function renderQuiz(quiz, history) {
    quizSummary = (quiz && typeof quiz === "object") ? quiz : null;
    var box = document.getElementById("profileQuiz");
    if (!box) { renderDashboard(); return; }
    function n(v) { v = Math.floor(Number(v) || 0); return v < 0 ? 0 : v; }
    if (!quiz || !n(quiz.totalGames)) {
      box.innerHTML = '<p class="profile-empty">এখনো কুইজ খেলেননি — খেললেই আপনার সব স্কোর এখানে সেভ থাকবে।</p>';
      renderDashboard();
      return;
    }
    var h = '<div class="stats-row">'
      + '<div class="stat-box"><strong>' + num(n(quiz.best)) + '/১০</strong><span>সেরা স্কোর</span></div>'
      + '<div class="stat-box"><strong>' + num(n(quiz.totalGames)) + '</strong><span>মোট খেলা</span></div>'
      + '<div class="stat-box"><strong>' + num(n(quiz.totalScore)) + '</strong><span>মোট পয়েন্ট</span></div>'
      + '<div class="stat-box"><strong>' + num(n(quiz.lastScore)) + '/' + num(n(quiz.lastTotal) || 10) + '</strong><span>শেষ স্কোর</span></div></div>';
    var hist = (Array.isArray(history) ? history : []).slice(0, 10);
    if (hist.length) {
      h += '<p class="profile-empty">আগের স্কোর: ' + hist.map(function (x) {
        return "<b>" + num(n(x.score)) + "/" + num(n(x.total)) + "</b>";
      }).join(" · ") + "</p>";
    }
    box.innerHTML = h;
    renderDashboard();
  }
  // ---------- উপরের ড্যাশবোর্ড: লেভেল, অগ্রগতি, সারসংক্ষেপ ----------
  function renderDashboard() {
    var s = stats();
    setText("dashPoints", num(s.points));
    setText("dashVisited", num(visited.length) + "/৬৪");
    setText("dashSaved", num(plan().length));
    var q = quizSummary;
    var games = q ? Math.max(0, Math.floor(Number(q.totalGames) || 0)) : 0;
    setText("dashQuiz", games ? num(Math.max(0, Math.floor(Number(q.best) || 0))) + "/১০" : "—");
    var levels = [[600, "👑 কিংবদন্তি ভ্রমণকারী"], [300, "🏆 অভিজ্ঞ ভ্রমণকারী"],
                  [150, "🗺️ জেলা অভিযাত্রী"], [50, "🧭 ঘোরাঘুরি শুরু হয়েছে"],
                  [0, "🌱 নতুন ভ্রমণপ্রেমী"]];
    var cur = levels[levels.length - 1], next = null;
    for (var i = 0; i < levels.length; i++) {
      if (s.points >= levels[i][0]) { cur = levels[i]; next = i > 0 ? levels[i - 1] : null; break; }
    }
    setText("profileLevelBadge", cur[1]);
    setText("profileLevelNote", "জেলা ঘোরা " + num(visited.length) + "/৬৪" +
      (next ? " · পরের লেভেল “" + next[1].replace(/^\S+\s/, "") + "” পেতে আরও " +
              num(next[0] - s.points) + " পয়েন্ট" : " · সর্বোচ্চ লেভেলে পৌঁছে গেছেন!"));
    var bar = document.getElementById("profileDistrictBar");
    if (bar) bar.style.width = Math.min(100, visited.length / 64 * 100) + "%";
    var wrap = document.getElementById("profileDistrictProgressWrap");
    if (wrap) wrap.setAttribute("aria-valuenow", String(Math.min(64, visited.length)));
    var done = 0, total = 6;
    if (displayName() && displayName() !== "ভ্রমণপ্রেমী") done++;
    if (profile.district) done++;
    if (user && user.photoURL) done++;
    if (visited.length) done++;
    if (plan().length) done++;
    if (games) done++;
    setText("profileComplete", "প্রোফাইল " + num(Math.round(done / total * 100)) + "% সম্পূর্ণ");
  }
  function renderAll() {
    var s = stats();
    setText("statPoints", num(s.points));
    setText("statPlaces", num(s.places));
    setText("statFood", num(s.food));
    setText("statReviews", num(s.reviews));
    setText("statPhotos", num(s.photos));
    setText("visitedCount", num(visited.length) + "/৬৪");
    setText("visitedCount2", num(visited.length) + "/৬৪ জেলা ঘোরা");
    setText("countryCount", num(visitedC.length) + "/১৬");
    setText("planCount2", num(plan().length));
    setText("profilePlanCount", num(plan().length));
    renderCardIdentity();
    setText("cardDistrict", profile.district ? profile.district + ", বাংলাদেশ" : "বাংলাদেশ");
    setText("profileDistrictLine", profile.district ? "📍 " + profile.district + " জেলা" : "");
    setText("cardStats", num(visited.length) + "/৬৪ জেলা ঘোরা · " +
      num(visitedC.length) + "/১৬ দেশ ঘোরা · " + num(s.points) + " পয়েন্ট");
    var nameEl = document.getElementById("profileName");
    if (nameEl && (profile.displayName || user)) nameEl.textContent = displayName();
    renderSaved(); renderVisitedPhotos(); syncVisitedUI(); renderDashboard();
  }

  // ---------- এডিট ----------
  function initEdit() {
    var nameInput = document.getElementById("editName");
    if (nameInput && !nameInput.getAttribute("maxlength")) {
      nameInput.setAttribute("maxlength", "100");
    }
    var btn = document.getElementById("profileEditBtn");
    var form = document.getElementById("profileEditForm");
    if (!btn || !form) return;
    function setEditOpen(open) {
      form.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "✕ বন্ধ করুন" : "✏️ এডিট করুন";
      if (open) { prefillEdit(true); var n = document.getElementById("editName"); if (n) n.focus(); }
    }
    form.hidden = true; // ডিফল্ট বন্ধ — শুধু এডিট বাটনে ক্লিক করলেই খুলবে
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () { setEditOpen(form.hidden); });
    var cancel = document.getElementById("profileEditCancel");
    if (cancel) cancel.addEventListener("click", function () { prefillEdit(true); setEditOpen(false); btn.focus(); });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { prefillEdit(true); setEditOpen(false); btn.focus(); }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = document.getElementById("profileSaveStatus");
      var saveBtn = document.getElementById("profileSaveBtn");
      function say(msg, ok) {
        if (status) { status.hidden = false; status.textContent = msg;
          status.className = "profile-save-status" + (ok === false ? " error" : " ok"); }
        toast(msg, ok);
      }
      var name = document.getElementById("editName").value.trim();
      var district = document.getElementById("editDistrict").value || "";
      if (!name) {
        say("আপনার নাম লিখুন — জেলা বাছা বাধ্যতামূলক নয়।", false);
        document.getElementById("editName").focus();
        return;
      }
      profile.displayName = name;
      profile.district = district;
      var localOk = lsSet("vrg-profile", profile);
      try { window.dispatchEvent(new CustomEvent("vrg-profile-updated")); } catch (e) {}
      renderAll();
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "সেভ হচ্ছে…"; }
      saveCloud(true).then(function (cloudOk) {
        if (cloudOk) say("✅ প্রোফাইল সেভ হয়েছে" + (district ? " — " + district + " জেলা" : "") + "।");
        else if (localOk) say("✅ এই ব্রাউজারে সেভ হয়েছে। অ্যাকাউন্টে সিঙ্ক হয়নি — ইন্টারনেট/লগইন দেখে আবার সেভ করুন।");
        else say("সেভ করা যায়নি — ব্রাউজারে জায়গা নেই বা সেটিংসে সমস্যা। অন্য ব্রাউজারে চেষ্টা করুন।", false);
        if (localOk || cloudOk) setEditOpen(false);
      }).catch(function () {
        say(localOk ? "✅ এই ব্রাউজারে সেভ হয়েছে। অ্যাকাউন্টে সিঙ্ক হয়নি — আবার চেষ্টা করুন।"
                    : "সেভ করা যায়নি — আবার চেষ্টা করুন।", localOk);
        if (localOk) setEditOpen(false);
      }).then(function () {
        if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "সেভ করুন"; }
      });
    });
  }

  // ---------- খোঁজদাতা কার্ড (canvas) ----------
  function drawCard() {
    return loadDistricts().then(function () {
      var W = 1080, H = 1350;
      var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      var c = cv.getContext("2d");
      var g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#141414"); g.addColorStop(.55, "#12437c"); g.addColorStop(1, "#0d47a1");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(255,255,255,.06)";
      for (var i = 0; i < 90; i++) { c.beginPath(); c.arc((i * 137) % W, (i * 211) % H, 3, 0, 7); c.fill(); }
      // কার্ডের ভেতরের সাদা প্যানেল
      c.fillStyle = "#fff";
      roundRect(c, 54, 54, W - 108, H - 108, 42); c.fill();
      // লোগো (বাঁয়ে) + খোঁজদাতা কার্ড (ডানে)
      c.fillStyle = "#141414"; c.font = "800 44px 'Noto Serif Bengali',serif";
      c.textAlign = "left"; c.fillText("ভ্রমণ আর গল্প", 104, 142);
      c.fillStyle = "#0d47a1"; c.font = "700 25px 'Hind Siliguri',sans-serif";
      c.fillText(IS_EN ? "Travel • Write stories • Make memories" : "ভ্রমণ করি • গল্প লিখি • স্মৃতি গড়ি", 106, 182);
      c.textAlign = "right"; c.fillStyle = "#141414";
      c.font = "800 40px 'Noto Serif Bengali',serif";
      c.fillText("খোঁজদাতা কার্ড", W - 104, 142);
      c.strokeStyle = "#c2dcfa"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(104, 216); c.lineTo(W - 104, 216); c.stroke();
      // ম্যাপ (ডানে)
      c.save();
      c.translate(W - 470, 250); c.scale(0.82, 0.82);
      districts.forEach(function (d) {
        var p = new Path2D(d.path);
        c.fillStyle = visited.indexOf(d.slug) !== -1 ? "#0d47a1" : "#d9e9fc";
        c.fill(p);
        c.strokeStyle = "#fff"; c.lineWidth = 1.4; c.stroke(p);
      });
      c.restore();
      // ছবি/অবতার (বাঁয়ে)
      return loadAvatar().then(function (img) {
        var cx = 252, cy = 430, r = 128;
        c.save();
        c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
        if (img) c.drawImage(img, cx - r, cy - r, r * 2, r * 2);
        else {
          c.fillStyle = "#ecf4fd"; c.fillRect(cx - r, cy - r, r * 2, r * 2);
          c.fillStyle = "#0d47a1"; c.font = "800 120px 'Hind Siliguri',sans-serif";
          c.textAlign = "center"; c.fillText(displayName().charAt(0) || "ভ", cx, cy + 44);
        }
        c.restore();
        c.strokeStyle = "#0d47a1"; c.lineWidth = 7;
        c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
        // নাম ও তথ্য
        c.textAlign = "center"; c.fillStyle = "#0d47a1";
        c.font = "700 34px 'Hind Siliguri',sans-serif";
        c.fillText("🧭 ভ্রমণপ্রেমী", W / 2, 660);
        c.fillStyle = "#141414"; c.font = "800 62px 'Noto Serif Bengali',serif";
        c.fillText(displayName(), W / 2, 738);
        c.fillStyle = "#4d5b6b"; c.font = "500 36px 'Hind Siliguri',sans-serif";
        c.fillText(profile.district ? profile.district + ", বাংলাদেশ" : "বাংলাদেশ", W / 2, 792);
        // পরিসংখ্যান
        var s = stats();
        var rows = [
          [num(visited.length) + "/৬৪", "জেলা ঘোরা"],
          [num(visitedC.length) + "/১৬", "দেশ ঘোরা"],
          [num(s.points), "মোট পয়েন্ট"],
          [num(plan().length), "প্ল্যানে জায়গা"]
        ];
        rows.forEach(function (row, i) {
          var x = 170 + i * 248;
          c.fillStyle = "#ecf4fd"; roundRect(c, x - 104, 842, 208, 150, 24); c.fill();
          c.fillStyle = "#0d47a1"; c.font = "800 52px 'Hind Siliguri',sans-serif";
          c.fillText(row[0], x, 916);
          c.fillStyle = "#3d3d3d"; c.font = "600 30px 'Hind Siliguri',sans-serif";
          c.fillText(row[1], x, 962);
        });
        return loadVisitedPhotoImgs().then(function (imgs) {
        imgs.forEach(function (item, i) {
          var x = W / 2 + (i - (imgs.length - 1) / 2) * 196;
          c.save(); roundRect(c, x - 88, 1012, 176, 132, 18); c.clip();
          c.drawImage(item.img, x - 88, 1012, 176, 132); c.restore();
          c.fillStyle = "#141414"; c.font = "600 25px 'Hind Siliguri',sans-serif";
          c.fillText(item.name, x, 1172);
        });
        c.fillStyle = "#4d5b6b"; c.font = "500 31px 'Hind Siliguri',sans-serif";
        c.fillText("কমলা রঙের জেলাগুলো আমার ঘোরা — বাকিগুলো একদিন ঘুরবো ইনশাআল্লাহ।", W / 2, 1222);
        c.fillStyle = "#141414"; c.font = "700 34px 'Hind Siliguri',sans-serif";
        c.fillText("vromonargolpo.com", W / 2, 1274);
        return cv;
        });
      });
    });
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function loadVisitedPhotoImgs() {
    var slugs = visited.filter(function (slug) { return safeDataPhoto(visitedPhotos[slug]); }).slice(0, 4);
    return Promise.all(slugs.map(function (slug) {
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () { res({ img: img, name: districtName(slug) }); };
        img.onerror = function () { res(null); };
        img.src = safeDataPhoto(visitedPhotos[slug]);
      });
    })).then(function (list) { return list.filter(Boolean); });
  }
  function loadAvatar() {
    return new Promise(function (res) {
      var headImg = document.getElementById("profilePhoto");
      var src = safePhotoUrl(user && user.photoURL) ||
        (headImg && !headImg.hidden ? safePhotoUrl(headImg.src) : "");
      if (!src) return res(null);
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () { res(img); };
      img.onerror = function () { res(null); };
      img.src = src;
    });
  }
  function initCard() {
    var dl = document.getElementById("cardDownloadBtn");
    var sh = document.getElementById("cardShareBtn");
    function busy(btn, fn) {
      if (!btn) return;
      btn.addEventListener("click", function () {
        btn.disabled = true;
        drawCard().then(fn).then(function(){toast("✅ খোঁজদাতা কার্ড তৈরি হয়েছে।");})
          .catch(function(){toast("কার্ড তৈরি করা যায়নি — আবার চেষ্টা করুন।",false);})
          .then(function () { btn.disabled = false; });
      });
    }
    busy(dl, function (cv) {
      var a = document.createElement("a");
      a.download = "vromon-ar-golpo-card.png";
      a.href = cv.toDataURL("image/png");
      a.click();
    });
    busy(sh, function (cv) {
      return new Promise(function (res) {
        cv.toBlob(function (blob) {
          if(!blob){res();throw new Error("card-blob");}
          var file = new File([blob], "vromon-ar-golpo-card.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: "আমার খোঁজদাতা কার্ড — ভ্রমণ আর গল্প" })
              .catch(function () {}).then(res);
          } else {
            var a = document.createElement("a");
            a.download = "vromon-ar-golpo-card.png";
            a.href = URL.createObjectURL(blob); a.click();
            res();
          }
        }, "image/png");
      });
    });
  }

  // ---------- অ্যাকাউন্ট মুছে ফেলা ----------
  function initDelete() {
    var btn = document.getElementById("deleteAccountBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var status = document.getElementById("authStatus");
      if (!window.VRGAuth || !window.VRGAuth.configured || !window.VRGAuth.user()) {
        if (status) {
          status.hidden = false;
          status.textContent = "লগইন চালু না থাকায় মুছার মতো অ্যাকাউন্ট নেই। এই ব্রাউজারের প্ল্যান মুছতে চাইলে ম্যাপের ট্রিপ প্ল্যান থেকে “সব মুছে ফেলুন” ব্যবহার করুন।";
        }
        return;
      }
      if (!window.confirm(IS_EN ? "Really delete your account and all saved data (trip plans, visited districts)? This cannot be undone." : "সত্যিই আপনার অ্যাকাউন্ট ও সেভ করা সব তথ্য (ট্রিপ প্ল্যান, ঘোরা জেলা) মুছে ফেলবেন? এটা ফিরিয়ে আনা যাবে না।")) return;
      if (!window.confirm("আবার নিশ্চিত করুন — অ্যাকাউন্ট মুছে ফেলা হবে।")) return;
      btn.disabled = true;
      window.VRGAuth.deleteAccount().then(function () {
        if (window.VRGAuth.clearLocalUserData) window.VRGAuth.clearLocalUserData();
        ["vrg-trip-plan", "vrg-history", "vrg-profile", "vrg-visited-districts",
         "vrg-visited-countries", "vrg-visited-photos", "vrg-data-uid", "vrg-github-token"]
          .forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
        try { sessionStorage.removeItem("vrg-github-token"); } catch (e) {}
        profile = {}; visited = []; visitedC = []; visitedPhotos = {};
        if (status) { status.hidden = false; status.textContent = "আপনার অ্যাকাউন্ট ও তথ্য মুছে ফেলা হয়েছে।"; }
        setTimeout(function () { location.reload(); }, 1200);
      }).catch(function (e) {
        btn.disabled = false;
        if (status) {
          status.hidden = false;
          status.textContent = (e && e.code === "auth/requires-recent-login")
            ? "নিরাপত্তার জন্য আবার সাইন ইন করে তারপর মুছুন।"
            : "মুছা যায়নি — আবার চেষ্টা করুন। (" + ((e && (e.code || e.message)) || "") + ")";
        }
      });
    });
  }


  // ---------- অ্যাডমিন ট্যাব (শুধু অ্যাডমিন ইমেইলে লগইন থাকলে ট্যাবটা আসে) ----------
  function initAdmin(u) {
    var panel = document.getElementById("adminPanel");
    var tab = document.getElementById("adminTab");
    if (!panel) return;
    var admin = isAdminUser(u);
    adminUser = admin ? u : null;
    if (!admin && u && window.VRGAuth.isAdminEmail && window.VRGAuth.isAdminEmail(u) &&
        !u.emailVerified && panel.dataset.unverifiedNote !== u.uid) {
      panel.dataset.unverifiedNote = u.uid;
      toast("⚠️ অ্যাডমিন ট্যাব দেখতে ইমেইল যাচাই (verification) সম্পূর্ণ করুন — ইমেইলে পাঠানো লিংকে ক্লিক করে আবার সাইন ইন করুন।", false);
    }
    if (tab) tab.hidden = !admin;
    if (!admin) {
      panel.hidden = true;
      panel.dataset.done = "";
      if (activeTabName() === "admin") selectTab("travel");
      return;
    }
    // অ্যাডমিন হলেও কনটেন্ট লুকানো থাকবে — শুধু 🛠️ অ্যাডমিন ট্যাবে ক্লিক করলেই খুলবে
    panel.hidden = activeTabName() !== "admin";
    if (activeTabName() === "admin") activateAdmin();
  }
  // অ্যাডমিন ট্যাব খুললেই প্রথমবার ডেটা লোড হয় (আগে নয়)
  function activateAdmin() {
    var panel = document.getElementById("adminPanel");
    if (!panel || !adminUser) return;
    panel.hidden = false;
    var u = adminUser;
    if (panel.dataset.done === (u && u.uid)) return;
    panel.dataset.done = (u && u.uid) || "1";
    // ইউজার সংখ্যা + দেশ অনুযায়ী
    window.VRGAuth.loadAllUsers().then(function (users) {
      setText("adminUserCount", num(users.length) + (users.length >= 200 ? "+" : ""));
      var byCountry = {};
      users.forEach(function (x) {
        var c = x.country || "অজানা";
        byCountry[c] = (byCountry[c] || 0) + 1;
      });
      var countries = Object.keys(byCountry).sort(function (a, b) { return byCountry[b] - byCountry[a]; });
      setText("adminCountryCount", num(countries.length));
      var cbox = document.getElementById("adminCountries");
      if (cbox) cbox.innerHTML = countries.length
        ? '<ul class="admin-country-list">' + countries.map(function (c) {
            return "<li><span>" + esc(c) + "</span><b>" + num(byCountry[c]) + " জন</b></li>";
          }).join("") + "</ul>"
        : '<p class="profile-empty">এখনো কোনো ইউজার নেই।</p>';
      var ubox = document.getElementById("adminUsers");
      if (ubox) ubox.innerHTML = users.length
        ? '<ul class="admin-user-list">' + users.slice(0, 30).map(function (x) {
            return "<li><b>" + esc(x.displayName || x.name || "ভ্রমণকারী") + "</b> " +
              "<span>" + esc(x.email || "") + "</span> " +
              "<small>" + esc(x.country || "অজানা") + (x.district ? " · " + esc(x.district) : "") + "</small></li>";
          }).join("") + "</ul>"
        : '<p class="profile-empty">এখনো কোনো ইউজার নেই।</p>';
    }).catch(function (e) {
      setText("adminUserCount", "—"); setText("adminCountryCount", "—");
      var cbox = document.getElementById("adminCountries");
      if (cbox) cbox.innerHTML = '<p class="profile-empty">ইউজারের তথ্য পড়া যায়নি। Firestore Rules-এ অ্যাডমিন read অনুমতি দেওয়া আছে কিনা দেখুন (firestore.rules ফাইলটি Firebase Console-এ বসান)।</p>';
    });
    // পোস্ট তালিকা: খোঁজা + এডিট/মুছা
    function renderPosts(list) {
      var box = document.getElementById("adminPostList");
      setText("adminPostCount", num(list.length) + "টি পোস্ট দেখাচ্ছে");
      if (!box) return;
      box.innerHTML = list.slice(0, 50).map(function (x) {
        return '<div class="admin-post-row" data-admin-row="' + esc(x.slug) + '"><div class="admin-post-info">' +
          '<a href="posts/' + esc(x.slug) + '">' + esc(x.title) + "</a>" +
          "<small>" + esc(x.category || "") + (x.district ? " · " + esc(x.district) : "") +
          (x.date ? " · " + esc(x.date) : "") + "</small></div>" +
          '<span class="admin-post-btns">' +
          '<button type="button" class="btn btn-outline admin-mini" data-edit-slug="' + esc(x.slug) + '">✏️ এডিট</button>' +
          '<button type="button" class="btn btn-danger admin-mini" data-del-slug="' + esc(x.slug) + '" data-del-title="' + esc(x.title) + '">🗑️ মুছুন</button>' +
          "</span></div>";
      }).join("") || '<p class="profile-empty">কোনো পোস্ট পাওয়া যায়নি।</p>';
    }
    function loadPosts() {
      if (window.ADMIN_POSTS) { renderPosts(window.ADMIN_POSTS); return; }
      var el = document.createElement("script");
      el.src = "js/admin-posts.js?v=" + VERSION;
      el.onload = function () { renderPosts(window.ADMIN_POSTS || []); };
      el.onerror = function () { renderPosts([]); };
      document.body.appendChild(el);
    }
    loadPosts();
    var search = document.getElementById("adminPostSearch");
    if (search && !search.dataset.listener) { search.dataset.listener="1"; search.addEventListener("input", function () {
      var q = search.value.trim();
      var all = window.ADMIN_POSTS || [];
      renderPosts(!q ? all : all.filter(function (x) {
        var hay = x.title + " " + x.slug.replace(/-/g, " ") + " " + (x.category || "") + " " + (x.district || "");
        return window.TriSearch ? TriSearch.matches(q, hay)
          : hay.toLowerCase().indexOf(q.toLowerCase()) !== -1;
      }));
    }); }
    // নোটিফিকেশন পাঠানো + সাম্প্রতিক তালিকা (Firestore notifications)
    var nForm = document.getElementById("adminNotifForm");
    var nStatus = document.getElementById("adminNotifStatus");
    function nSay(msg) { if (nStatus) nStatus.textContent = msg; }
    function loadNotifList() {
      var box = document.getElementById("adminNotifList");
      if (!box || !window.VRGAuth.loadNotifications) return;
      window.VRGAuth.loadNotifications().then(function (list) {
        box.innerHTML = list.length
          ? '<ul class="admin-user-list">' + list.slice(0, 10).map(function (x) {
              return "<li><b>🔔 " + esc(x.title) + "</b> <span>" + esc(x.body || "") + "</span> " +
                '<button type="button" class="btn btn-danger admin-mini" data-notif-del="' +
                esc(x.docId || "") + '">🗑️ মুছুন</button></li>';
            }).join("") + "</ul>"
          : '<p class="profile-empty">এখনো কোনো নোটিফিকেশন পাঠানো হয়নি।</p>';
      }).catch(function () {
        box.innerHTML = '<p class="profile-empty">নোটিফিকেশনের তালিকা পড়া যায়নি — Firestore Rules আপডেট করে Publish করেছেন কিনা দেখুন (firestore.rules)।</p>';
      });
    }
    loadNotifList();
    var nList = document.getElementById("adminNotifList");
    if (nList && !nList.dataset.listener) {
      nList.dataset.listener = "1";
      nList.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-notif-del]");
        if (!btn) return;
        if (!window.confirm("এই নোটিফিকেশনটি মুছে ফেলবেন?")) return;
        btn.disabled = true;
        window.VRGAuth.deleteNotification(btn.getAttribute("data-notif-del"))
          .then(function () { nSay("✅ নোটিফিকেশন মুছে ফেলা হয়েছে।"); loadNotifList(); })
          .catch(function () { btn.disabled = false; nSay("মুছা যায়নি — Firestore Rules Publish করা আছে কিনা দেখুন।"); });
      });
    }
    if (nForm && !nForm.dataset.listener) {
      nForm.dataset.listener = "1";
      nForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var title = (document.getElementById("adminNotifTitle") || {}).value || "";
        var body = (document.getElementById("adminNotifBody") || {}).value || "";
        var link = (document.getElementById("adminNotifLink") || {}).value || "";
        if (!title.trim()) { nSay("শিরোনাম লিখুন।"); return; }
        var sendBtn = document.getElementById("adminNotifSend");
        if (sendBtn) sendBtn.disabled = true;
        nSay("পাঠানো হচ্ছে…");
        window.VRGAuth.sendNotification({ title: title, body: body, link: link })
          .then(function () {
            nSay("✅ নোটিফিকেশন পাঠানো হয়েছে — সবার বেল 🔔-এ দেখা যাবে।");
            nForm.reset();
            loadNotifList();
          })
          .catch(function (e) {
            if (e && e.message === "bad-link") {
              nSay("লিংক ঠিক নয় — শুধু এই সাইটের আপেক্ষিক পথ (যেমন posts/...) বা এই সাইটের https ঠিকানা দেওয়া যাবে।");
              return;
            }
            nSay((e && e.code === "permission-denied")
              ? "পাঠানো যায়নি — Firestore Rules আপডেট করে Publish করতে হবে (firestore.rules ফাইলটি Firebase Console → Firestore → Rules-এ বসান)।"
              : "পাঠানো যায়নি — আবার চেষ্টা করুন। (" + ((e && (e.code || e.message)) || "") + ")");
          })
          .then(function () { if (sendBtn) sendBtn.disabled = false; });
      });
    }
  }


  // ---------- সম্প্রতি দেখেছেন ----------
  function renderHistory() {
    var box = document.getElementById("recentHistory");
    if (!box) return;
    var list = [];
    try { list = JSON.parse(localStorage.getItem("vrg-history") || "[]"); } catch (e) {}
    if (!Array.isArray(list) || !list.length) {
      box.innerHTML = '<p class="profile-empty">এখনো কোনো পোস্ট দেখা হয়নি। পোস্ট পড়লে এখানে সম্প্রতি দেখা পোস্টগুলো আসবে।</p>';
      return;
    }
    box.innerHTML = '<ol class="saved-list">' + list.slice(0, 15).map(function (x, i) {
      var when = x.time ? new Date(x.time).toLocaleDateString("bn-BD", { day: "numeric", month: "long" }) : "";
      // লিংক slug থেকেই বানানো হয় — সংরক্ষিত url (javascript: ইত্যাদি) বিশ্বাস করা হয় না
      var href = (x && /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(String(x.slug || "")))
        ? "posts/" + x.slug : "";
      var label = esc((x && (x.title || x.slug)) || "");
      return "<li><span class=\"saved-no\">" + num(i + 1) + "</span>" +
        (href ? '<a href="' + esc(href) + '">' + label + "</a>" : "<span>" + label + "</span>") +
        (when ? ' <small class="history-when">' + esc(when) + "</small>" : "") + "</li>";
    }).join("") + "</ol>";
  }
  function initHistory() {
    renderHistory();
    var btn = document.getElementById("clearHistoryBtn");
    if (btn) btn.addEventListener("click", function () {
      if (!window.confirm("সম্প্রতি দেখা পোস্টের ইতিহাস মুছে ফেলবেন?")) return;
      try { localStorage.removeItem("vrg-history"); } catch (e) {}
      if (window.VRGAuth && window.VRGAuth.clearHistory) window.VRGAuth.clearHistory();
      renderHistory();
    });
  }

  function init() {
    if (!document.getElementById("profileSignedIn")) return;
    initTabs(); initEdit(); initCard(); initDelete(); initHistory();
    renderCountryPicker(); renderAll(); renderMaps();
    (function hookAuth(tries) {
      if (!window.VRGAuth) {
        if (tries < 50) setTimeout(function () { hookAuth(tries + 1); }, 100);
        return;
      }
      var lastUid = null;
      window.VRGAuth.onUser(function (u) {
        user = u;
        if (!u) {
          initAdmin(u);
          // সত্যিকারের সাইন আউট (আগে লগইন ছিল): আগের ইউজারের তথ্য UI থেকেও সরানো
          // (লোকাল স্টোরেজ auth.js ইতিমধ্যে মুছে দিয়েছে)। প্রথম লোডে anonymous
          // অবস্থায় লোকাল ডেটা যেমন আছে তেমনই থাকে।
          if (lastUid) {
            profile = {}; visited = []; visitedC = []; visitedPhotos = {};
            quizSummary = null; renderQuiz(null, []);
            var ef = document.getElementById("profileEditForm");
            var eb = document.getElementById("profileEditBtn");
            if (ef) ef.hidden = true;
            if (eb) { eb.setAttribute("aria-expanded", "false"); eb.textContent = "✏️ এডিট করুন"; }
            dirtyBeforeLoad = false;
            var en = document.getElementById("editName");
            var ed = document.getElementById("editDistrict");
            if (en) en.value = "";
            if (ed) ed.value = "";
            var picker0 = document.getElementById("visitedPicker");
            if (picker0) { picker0.dataset.done = ""; picker0.innerHTML = ""; }
            renderHistory();
          }
          lastUid = null;
          renderAll(); prefillEdit();
          return;
        }
        var uid = u.uid;
        var isNewLogin = lastUid !== uid;
        lastUid = uid;
        // লোকাল ডেটা অন্য uid-এর হলে মুছে ফেলা হয় — আগের ইউজারের ডেটা
        // এই অ্যাকাউন্টে মিশবে না। ট্যাগ না থাকলে anonymous ডেটা seed হতে পারে।
        var maySeed = window.VRGAuth.prepareLocalForUser
          ? window.VRGAuth.prepareLocalForUser(uid) : true;
        if (!maySeed) {
          profile = {}; visited = []; visitedC = []; visitedPhotos = {};
          quizSummary = null; renderQuiz(null, []);
          dirtyBeforeLoad = false;
          renderHistory();
        }
        initAdmin(u);
        if (isNewLogin) {
          window.VRGAuth.loadProfile().then(function (d) {
            if (!d || !user || user.uid !== uid) return;
            var seedNeeded = false;
            // ক্লাউডে ফিল্ড থাকলে সেটাই মূল (খালি হলেও replace — মুছে ফেলা
            // জেলা/ছবি লোকাল থেকে ফিরে আসবে না)। ফিল্ড না থাকলে লোকাল
            // (anonymous) ডেটা দিয়ে ক্লাউড seed হয়।
            if (d._hasName) profile.displayName = d.displayName;
            else if (maySeed && profile.displayName) seedNeeded = true;
            if (d._hasDistrict) profile.district = d.district;
            else if (maySeed && profile.district) seedNeeded = true;
            profile.stats = d.stats || null;
            renderQuiz(d.quiz, d.quizHistory);
            if (dirtyBeforeLoad) {
              // ক্লাউড লোডের আগেই ইউজার নিজে বদলেছেন — তার বদলটাই ক্লাউডে যাবে
              seedNeeded = true;
            } else {
              if (d._hasVisited) visited = uniqStrings(d.visited);
              else if (maySeed && visited.length) seedNeeded = true;
              if (d._hasVisitedCountries) {
                visitedC = uniqStrings(d.visitedCountries).filter(function (x) {
                  return COUNTRY_SLUGS.indexOf(x) !== -1;
                });
              } else if (maySeed && visitedC.length) seedNeeded = true;
              if (d._hasVisitedPhotos) visitedPhotos = cleanPhotos(d.visitedPhotos);
              else if (maySeed && Object.keys(visitedPhotos).length) seedNeeded = true;
            }
            dirtyBeforeLoad = false;
            lsSet("vrg-profile", profile);
            lsSet("vrg-visited-districts", visited);
            lsSet("vrg-visited-countries", visitedC);
            try { localStorage.setItem("vrg-visited-photos", JSON.stringify(visitedPhotos)); } catch (e) {}
            if (seedNeeded) saveCloud(true);
            var box = document.getElementById("visitedPicker");
            if (box) { box.dataset.done = ""; box.innerHTML = ""; }
            renderCountryPicker(); renderAll(); renderMaps(); prefillEdit(); renderHistory();
          });
        }
        renderAll(); prefillEdit();
      });
    })(0);
    window.addEventListener("vrg-plan-synced", renderAll);
    window.addEventListener("vrg-history-synced", renderHistory);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
