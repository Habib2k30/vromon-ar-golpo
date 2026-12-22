// স্মার্ট ভ্রমণ টুলস — AR পোস্টকার্ড, ভয়েস গাইড, অফলাইন ম্যাপ,
// খাবার ম্যাপ ও ছবি থেকে জায়গা চেনা। সব ব্রাউজারেই চলে;
// ছবি/ক্যামেরা সার্ভারে যায় না।
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || { places: [] };
  var places = DATA.places || [];
  var $ = function (id) { return document.getElementById(id); };
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function siteRoot() {
    // হাব (/smart-tools), টুলের আলাদা পেজ (/smart-tools/<slug>) ও
    // English (/en/...) — সব জায়গা থেকে মূল সাইটের ফাইল পেতে
    var p = location.pathname.split("/").filter(Boolean);
    var i = p.indexOf("smart-tools");
    if (i < 0) return "./";
    var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0);
    return up > 0 ? "../".repeat(up) : "./";
  }
  function fillPlaces(sel, onlyImg) {
    if (!sel) return;
    sel.innerHTML = places.filter(function (p) { return !onlyImg || p.img; })
      .map(function (p, i) {
        return '<option value="' + esc(p.slug) + '">' + esc(p.name) + " — " + esc(p.district) + "</option>";
      }).join("");
  }
  function placeBySlug(slug) {
    for (var i = 0; i < places.length; i++) if (places[i].slug === slug) return places[i];
    return places[0] || null;
  }
  ["stArPlace", "stVoicePlace"].forEach(function (id) { fillPlaces($(id)); });

  /* ---------- ১) AR পোস্টকার্ড ---------- */
  var stream = null, arImg = null;
  function arPlace() { return placeBySlug($("stArPlace") && $("stArPlace").value); }
  function arOverlay() {
    var p = arPlace(), box = $("stArOverlay");
    if (!p || !box) return;
    box.innerHTML = "<strong>" + esc(p.name) + "</strong><span>📍 " + esc(p.district) +
      ", বাংলাদেশ</span><small>" + esc(p.desc || "") + "</small><b>vromonargolpo.com</b>";
  }
  if ($("stArPlace")) $("stArPlace").addEventListener("change", arOverlay);
  arOverlay();
  function arStatus(t) { if ($("stArStatus")) $("stArStatus").textContent = t; }
  if ($("stArStart")) $("stArStart").addEventListener("click", function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      arStatus("এই ব্রাউজারে ক্যামেরা চালু করা যাচ্ছে না — নিচে ছবি আপলোড করে কার্ড বানান।");
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(function (s) {
        stream = s;
        var v = $("stArVideo");
        v.srcObject = s; v.hidden = false;
        if ($("stArPhoto")) $("stArPhoto").hidden = true;
        arImg = null;
        arStatus("ক্যামেরা চালু — জায়গার দিকে ধরে কার্ড ডাউনলোড করুন।");
      })
      .catch(function () {
        arStatus("ক্যামেরার অনুমতি পাওয়া যায়নি — ছবি আপলোড করে কার্ড বানান।");
      });
  });
  if ($("stArStop")) $("stArStop").addEventListener("click", function () {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null;
    if ($("stArVideo")) { $("stArVideo").srcObject = null; $("stArVideo").hidden = true; }
    arStatus("ক্যামেরা বন্ধ করা হয়েছে।");
  });
  if ($("stArUpload")) $("stArUpload").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      arImg = img;
      var ph = $("stArPhoto");
      ph.src = url; ph.hidden = false;
      if ($("stArVideo")) $("stArVideo").hidden = true;
      arStatus("ছবি বসানো হয়েছে — এখন কার্ড ডাউনলোড করুন।");
    };
    img.src = url;
  });
  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    for (var i = 0; i < words.length && lines < maxLines; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y); y += lh; lines++; line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, x, y); y += lh; }
    return y;
  }
  function arCanvas(cb) {
    var p = arPlace();
    var c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#0b2547"; ctx.fillRect(0, 0, 1080, 1350);
    var src = null, sw = 0, sh = 0, v = $("stArVideo");
    if (stream && v && v.videoWidth) { src = v; sw = v.videoWidth; sh = v.videoHeight; }
    else if (arImg) { src = arImg; sw = arImg.naturalWidth; sh = arImg.naturalHeight; }
    function finish() {
      var g = ctx.createLinearGradient(0, 700, 0, 1350);
      g.addColorStop(0, "rgba(4,20,42,0)"); g.addColorStop(1, "rgba(4,20,42,.92)");
      ctx.fillStyle = g; ctx.fillRect(0, 700, 1080, 650);
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
      ctx.font = "700 76px 'Noto Serif Bengali','Hind Siliguri',serif";
      var y = wrapText(ctx, p ? p.name : "বাংলাদেশ", 540, 1030, 940, 92, 2);
      ctx.font = "600 44px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#ffd180";
      ctx.fillText("📍 " + (p ? p.district : "") + ", বাংলাদেশ", 540, y + 8);
      ctx.font = "500 34px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#e3f0fd";
      y = wrapText(ctx, p ? (p.desc || "") : "", 540, y + 64, 900, 46, 2);
      ctx.shadowBlur = 0;
      ctx.font = "700 36px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#fff";
      ctx.fillText("vromonargolpo", 500, 1306);
      var w = ctx.measureText("vromonargolpo").width;
      ctx.fillStyle = "#ff9800"; ctx.textAlign = "left";
      ctx.fillText(".com", 500 + w / 2, 1306);
      ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(390, 1322);
      ctx.quadraticCurveTo(540, 1338, 690, 1322); ctx.stroke();
      var logo = new Image();
      logo.onload = function () {
        ctx.drawImage(logo, 1080 - 250, 28, 220, 220);
        cb(c);
      };
      logo.onerror = function () { cb(c); };
      logo.src = siteRoot() + "images/logo-transparent.png";
    }
    if (src && sw && sh) {
      var scale = Math.max(1080 / sw, 1350 / sh);
      ctx.drawImage(src, (1080 - sw * scale) / 2, (1350 - sh * scale) / 2, sw * scale, sh * scale);
      finish();
    } else if (p && p.img) {
      var im = new Image(); im.crossOrigin = "anonymous";
      im.onload = function () {
        var s2 = Math.max(1080 / im.naturalWidth, 1350 / im.naturalHeight);
        ctx.drawImage(im, (1080 - im.naturalWidth * s2) / 2,
          (1350 - im.naturalHeight * s2) / 2, im.naturalWidth * s2, im.naturalHeight * s2);
        finish();
      };
      im.onerror = finish;
      im.src = p.img;
    } else finish();
  }
  function downloadBlob(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  if ($("stArDownload")) $("stArDownload").addEventListener("click", function () {
    arCanvas(function (c) {
      c.toBlob(function (blob) {
        if (!blob) { arStatus("কার্ড তৈরি করা যায়নি — আবার চেষ্টা করুন।"); return; }
        var file = null;
        try { file = new File([blob], "ar-postcard-vromonargolpo.png", { type: "image/png" }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: "AR পোস্টকার্ড — ভ্রমণ আর গল্প" })
            .catch(function () { downloadBlob(blob, "ar-postcard-vromonargolpo.png"); });
        } else downloadBlob(blob, "ar-postcard-vromonargolpo.png");
        arStatus("কার্ড তৈরি — ডাউনলোড/শেয়ার হচ্ছে।");
      }, "image/png");
    });
  });

  /* ---------- ২) ভয়েস গাইড ---------- */
  var utter = null;
  function voicePlace() { return placeBySlug($("stVoicePlace") && $("stVoicePlace").value); }
  function voiceText() {
    var p = voicePlace();
    if (!p) return "";
    return p.name + "। " + p.district + " জেলা, " + p.division + " বিভাগ। " + ((p.desc || "") + " " + (p.voice || "")).trim();
  }
  function voiceShow() {
    var p = voicePlace();
    if ($("stVoiceText")) $("stVoiceText").textContent = voiceText();
    if ($("stVoiceGuide") && p) {
      $("stVoiceGuide").href = siteRoot() + "posts/" + p.slug;
      $("stVoiceGuide").textContent = "📖 " + p.name + " গাইড পড়ুন →";
    }
  }
  if ($("stVoicePlace")) $("stVoicePlace").addEventListener("change", voiceShow);
  voiceShow();
  function voiceStatus(t) { if ($("stVoiceStatus")) $("stVoiceStatus").textContent = t; }
  if ($("stVoicePlay")) $("stVoicePlay").addEventListener("click", function () {
    if (!("speechSynthesis" in window)) {
      voiceStatus("এই ব্রাউজারে ভয়েস শোনা যাচ্ছে না — লেখাটা পড়ে নিন।");
      return;
    }
    if (speechSynthesis.paused) { speechSynthesis.resume(); voiceStatus("আবার চলছে…"); return; }
    speechSynthesis.cancel();
    utter = new SpeechSynthesisUtterance(voiceText());
    utter.lang = "bn-BD";
    utter.rate = parseFloat(($("stVoiceRate") || {}).value || "0.95");
    var voices = speechSynthesis.getVoices() || [];
    var bnVoice = voices.filter(function (v) { return /^bn/i.test(v.lang || ""); })[0];
    if (bnVoice) utter.voice = bnVoice;
    utter.onend = function () { voiceStatus("শোনা শেষ।"); };
    utter.onerror = function () { voiceStatus("ভয়েস চালু করা যায়নি — ডিভাইসে বাংলা ভয়েস আছে কিনা দেখুন।"); };
    speechSynthesis.speak(utter);
    voiceStatus(bnVoice ? "বাংলা ভয়েসে শোনাচ্ছে…" :
      "শোনাচ্ছে — ডিভাইসে বাংলা ভয়েস না থাকলে উচ্চারণ আলাদা হতে পারে।");
  });
  if ($("stVoicePause")) $("stVoicePause").addEventListener("click", function () {
    if ("speechSynthesis" in window && speechSynthesis.speaking) {
      speechSynthesis.pause(); voiceStatus("থামানো হয়েছে — আবার শুনুন চাপলে চলবে।");
    }
  });
  if ($("stVoiceStop")) $("stVoiceStop").addEventListener("click", function () {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    voiceStatus("বন্ধ করা হয়েছে।");
  });

  /* ---------- ৩) অফলাইন ম্যাপ / প্যাক ---------- */
  var districts = [];
  places.forEach(function (p) {
    if (!districts.some(function (d) { return d.name === p.district; }))
      districts.push({ name: p.district, slug: p.districtSlug || "" });
  });
  districts.sort(function (a, b) { return a.name.localeCompare(b.name, "bn"); });
  if ($("stOfflineDistrict")) {
    $("stOfflineDistrict").innerHTML = districts.map(function (d) {
      return '<option value="' + esc(d.slug) + '" data-name="' + esc(d.name) + '">' + esc(d.name) + "</option>";
    }).join("");
  }
  function offlineStatus(t) { if ($("stOfflineStatus")) $("stOfflineStatus").textContent = t; }
  function offlineUrls() {
    var sel = $("stOfflineDistrict"), slug = sel ? sel.value : "";
    var root = siteRoot();
    var urls = [root, root + "smart-tools", root + "map", root + "food-map",
      root + "emergency", root + "css/style.min.css", root + "images/logo-transparent.png"];
    if (slug) urls.push(root + "districts/" + slug);
    places.filter(function (p) { return p.districtSlug === slug; })
      .slice(0, 20).forEach(function (p) { urls.push(root + "posts/" + p.slug); });
    return urls;
  }
  if ($("stOfflineSave")) $("stOfflineSave").addEventListener("click", function () {
    if (!("caches" in window)) {
      offlineStatus("এই ব্রাউজারে অফলাইন সেভ চলবে না — প্যাক ফাইল ডাউনলোড করে রাখুন।");
      return;
    }
    offlineStatus("অফলাইন প্যাক সেভ হচ্ছে…");
    var register = ("serviceWorker" in navigator)
      ? navigator.serviceWorker.register(siteRoot() + "firebase-messaging-sw.js").catch(function () {})
      : Promise.resolve();
    register.then(function () { return caches.open("vrg-offline-v1"); })
      .then(function (cache) {
        var urls = offlineUrls();
        return Promise.allSettled(urls.map(function (u) { return cache.add(u); }))
          .then(function (res) {
            var ok = res.filter(function (r) { return r.status === "fulfilled"; }).length;
            offlineStatus("✅ " + bn(ok) + "টি পেজ অফলাইনে সেভ হয়েছে — ইন্টারনেট ছাড়া এই ব্রাউজারেই খুলবে।");
          });
      })
      .catch(function () { offlineStatus("সেভ করা যায়নি — আবার চেষ্টা করুন।"); });
  });
  if ($("stOfflinePack")) $("stOfflinePack").addEventListener("click", function () {
    var sel = $("stOfflineDistrict");
    var name = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].dataset.name : "";
    var pack = {
      site: "vromonargolpo.com", district: name,
      places: places.filter(function (p) { return p.district === name; })
        .map(function (p) {
          return { name: p.name, district: p.district, division: p.division,
                   description: p.desc, guide: "https://vromonargolpo.com/posts/" + p.slug };
        })
    };
    downloadBlob(new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" }),
      "offline-pack-" + (sel ? sel.value : "bangladesh") + ".json");
    offlineStatus("প্যাক ফাইল ডাউনলোড হয়েছে — জায়গার তালিকা ও গাইডের লিংকসহ।");
  });
  if ($("stOfflineClear")) $("stOfflineClear").addEventListener("click", function () {
    if ("caches" in window) caches.delete("vrg-offline-v1").then(function () {
      offlineStatus("অফলাইন সেভ মুছে ফেলা হয়েছে।");
    });
  });

  /* ---------- ৪) খাবার ম্যাপ (জেলা অনুযায়ী) ---------- */
  var foods = (window.FOOD_MAP_DATA && window.FOOD_MAP_DATA.foods) || [];
  if ($("stFoodDistrict")) {
    $("stFoodDistrict").innerHTML = foods.map(function (f) {
      return '<option value="' + esc(f.district) + '">' + esc(f.district) + "</option>";
    }).join("");
  }
  function foodShow() {
    var sel = $("stFoodDistrict"), box = $("stFoodResult");
    if (!sel || !box) return;
    var f = foods.filter(function (x) { return x.district === sel.value; })[0];
    if (!f) { box.innerHTML = "<p>খাবারের তথ্য পাওয়া যায়নি।</p>"; return; }
    box.innerHTML = "<h3>" + esc(f.emoji || "🍽️") + " " + esc(f.food) + "</h3>" +
      "<p>" + esc(f.why || "") + "</p>" +
      "<p><strong>কোথায় পাবেন:</strong> " + esc(f.where || "জেলার পরিচিত দোকান/রেস্তোরাঁয় খোঁজ নিন") + "</p>" +
      "<p><strong>মৌসুম:</strong> " + esc(f.season || "সারা বছর") +
      (f.gi ? " · 🏅 জিআই পণ্য" : "") + "</p>" +
      '<p class="st-note">দাম জায়গাভেদে বদলায় — কেনার আগে যাচাই করে নিন।</p>';
  }
  if ($("stFoodDistrict")) $("stFoodDistrict").addEventListener("change", foodShow);
  foodShow();

  /* ---------- ৫) ছবি থেকে জায়গা চেনা (ছবির মিল) ---------- */
  function ahash(img) {
    var c = document.createElement("canvas"); c.width = 8; c.height = 8;
    var ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, 8, 8);
    var d = ctx.getImageData(0, 0, 8, 8).data, vals = [], sum = 0;
    for (var i = 0; i < d.length; i += 4) {
      var v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      vals.push(v); sum += v;
    }
    var avg = sum / vals.length;
    return vals.map(function (v) { return v >= avg ? 1 : 0; });
  }
  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      if (/^https?:/i.test(src)) img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }
  function photoStatus(t) { if ($("stPhotoStatus")) $("stPhotoStatus").textContent = t; }
  if ($("stPhotoUpload")) $("stPhotoUpload").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var url = URL.createObjectURL(f);
    if ($("stPhotoPreview")) { $("stPhotoPreview").src = url; $("stPhotoPreview").hidden = false; }
    photoStatus("ছবি মিলিয়ে দেখা হচ্ছে…");
    loadImg(url).then(function (up) {
      var target = ahash(up);
      var withImg = places.filter(function (p) { return p.img; });
      var done = 0, results = [];
      var queue = withImg.slice();
      function worker() {
        var p = queue.shift();
        if (!p) return Promise.resolve();
        return loadImg(p.img).then(function (im) {
          var h = ahash(im), same = 0;
          for (var i = 0; i < 64; i++) if (h[i] === target[i]) same++;
          results.push({ p: p, score: Math.round(same / 64 * 100) });
        }).catch(function () {}).then(function () {
          done++;
          if (done % 40 === 0) photoStatus("মিলিয়ে দেখা হচ্ছে… " + bn(done) + "/" + bn(withImg.length));
          return worker();
        });
      }
      return Promise.all([worker(), worker(), worker(), worker(), worker(), worker()])
        .then(function () { return results; });
    }).then(function (results) {
      results.sort(function (a, b) { return b.score - a.score; });
      var top = results.slice(0, 5), box = $("stPhotoResult");
      if (!box) return;
      if (!top.length) {
        photoStatus("মিল খুঁজে পাওয়া যায়নি — অন্য ছবি দিয়ে চেষ্টা করুন।");
        box.innerHTML = "";
        return;
      }
      photoStatus("সবচেয়ে কাছাকাছি মিল পাওয়া জায়গাগুলো:");
      box.innerHTML = top.map(function (r) {
        return '<a class="st-match" href="' + siteRoot() + "posts/" + esc(r.p.slug) + '">' +
          (r.p.img ? '<img src="' + esc(r.p.img) + '" alt="" loading="lazy">' : "") +
          "<span><strong>" + esc(r.p.name) + "</strong><small>📍 " + esc(r.p.district) +
          " · মিল প্রায় " + bn(r.score) + "%</small></span></a>";
      }).join("") +
        '<p class="st-note">এটি ছবির রঙ/আকারের মিল থেকে আনুমানিক সাজেশন — নিশ্চিত হতে গাইডের ছবির সঙ্গে মিলিয়ে দেখুন।</p>';
    }).catch(function () {
      photoStatus("ছবিটা পড়া যায়নি — অন্য ছবি দিন।");
    });
  });
})();
