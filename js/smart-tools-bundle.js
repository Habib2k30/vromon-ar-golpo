// Smart Tools bundle — tools/build_posts.py দিয়ে তৈরি, হাতে বদলাবেন না

/* ==== js/smart-tools.js ==== */
// স্মার্ট ভ্রমণ টুলস — AR পোস্টকার্ড, ভয়েস গাইড, অফলাইন ম্যাপ,
// খাবার ম্যাপ ও ছবি থেকে জায়গা চেনা। সব ব্রাউজারেই চলে;
// ছবি/ক্যামেরা সার্ভারে যায় না।
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || { places: [] };
  var places = DATA.places || [];
  var $ = function (id) { return document.getElementById(id); };
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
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
  function stopArStream() {
    if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
    stream = null;
    var v = $("stArVideo");
    if (v) { v.srcObject = null; v.hidden = true; }
  }
  function arPlace() { return placeBySlug($("stArPlace") && $("stArPlace").value); }
  function arOverlay() {
    var p = arPlace(), box = $("stArOverlay");
    if (!p || !box) return;
    box.innerHTML = "<strong>" + esc(p.name) + "</strong><span>📍 " + esc(p.district) +
      ", বাংলাদেশ</span><small>" + esc(p.desc || "") + "</small><b>vromonargolpo.com</b>";
  }
  if ($("stArPlace")) $("stArPlace").addEventListener("change", arOverlay);
  safeInit("ar-postcard", arOverlay);
  function arStatus(t) { if ($("stArStatus")) $("stArStatus").textContent = t; }
  if ($("stArStart")) $("stArStart").addEventListener("click", function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      arStatus("এই ব্রাউজারে ক্যামেরা চালু করা যাচ্ছে না — নিচে ছবি আপলোড করে কার্ড বানান।");
      return;
    }
    stopArStream();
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
    stopArStream();
    arStatus("ক্যামেরা বন্ধ করা হয়েছে।");
  });
  window.addEventListener("pagehide", stopArStream);
  if ($("stArUpload")) $("stArUpload").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      stopArStream();
      arImg = img;
      var ph = $("stArPhoto");
      if (ph) { ph.src = url; ph.hidden = false; }
      arStatus("ছবি বসানো হয়েছে — এখন কার্ড ডাউনলোড করুন।");
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      arStatus("⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।");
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
      logo.src = siteRoot() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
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

  /* ---------- ২) ভয়েস গাইড (বাংলা ভয়েস) ---------- */
  // পড়া হয় ডিভাইসের নিজের বাংলা ভয়েসে (Web Speech API)।
  // বাংলা ভয়েস না থাকলে ভুল উচ্চারণে পড়া হয় না — কী করতে
  // হবে জানিয়ে লেখা পড়তে বলা হয়। বাইরের অনির্ভরযোগ্য TTS
  // endpoint ব্যবহার করা হয় না।
  var voiceGen = 0;        // প্রতিবার শুরু/বন্ধে বাড়ে — পুরোনো utterance-এর callback বাতিল
  var voicePlaying = false;
  var voiceChunks = [];
  var voiceIdx = 0;
  var cachedBnVoice = null;
  function voicePlace() { return placeBySlug($("stVoicePlace") && $("stVoicePlace").value); }
  function voiceText() {
    // পর্দায় দেখানো লেখা — হুবহু গাইডের তথ্য
    var p = voicePlace();
    if (!p) return "";
    // voice লেখা আলাদা js/smart-tools-voice.js-এ (শুধু এই টুলে লোড হয়);
    // পুরোনো একত্র ডেটায় p.voice থাকলে সেটাই আগে
    var voice = p.voice || (window.SMART_TOOLS_VOICE || {})[p.slug] || "";
    return p.name + "। " + p.district + " জেলা, " + p.division + " বিভাগ। " + ((p.desc || "") + " " + voice).trim();
  }
  function bnDigits(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN[d]; });
  }
  function numVal(s) {
    return parseFloat(String(s).replace(/,/g, "").replace(/[০-৯]/g, function (d) {
      return String(BN.indexOf(d));
    }));
  }
  // পড়ার লেখা: দেখানো লেখা থেকে আলাদা করে উচ্চারণের জন্য পরিষ্কার।
  // তথ্য বদলায় না — শুধু টাকা/সংখ্যা/সংক্ষেপ বাংলায় পড়ার মতো হয়,
  // ছবির ক্রেডিটের ইংরেজি টুকরো বাদ যায়।
  function spokenText() {
    var s = voiceText();
    if (!s) return "";
    s = s.replace(/https?:\/\/\S+/g, " ");
    // ছবির ক্রেডিটের টুকরো (…wikimedia commons cc by sa… / jpg width 900)
    s = s.replace(/ছবি\s+[^।]*?wikimedia[^।]*?ছবির উৎস/g, " ");
    s = s.replace(/\S*jpg\s+width\s+[0-9০-৯]+/gi, " ");
    // পরিচিত ইংরেজি সংক্ষেপ বাংলায়
    s = s.replace(/\bQR\b/g, "কিউ আর")
         .replace(/\bnid\b/gi, "এনআইডি")
         .replace(/\beca\b/gi, "ইসিএ")
         .replace(/\bcarew\s+co\b/gi, " ");
    // বাকি খাঁটি ইংরেজি টুকরো (মূলত ক্রেডিট) পড়া হবে না
    s = s.replace(/[A-Za-z][A-Za-z._-]*/g, " ");
    // টাকার রেঞ্জ: ৳800–2100 / ৳800 2100 → ৮০০ থেকে ২১০০ টাকা
    // (দ্বিতীয় অঙ্ক বড় হলেই রেঞ্জ; নাহলে তথ্য যেমন আছে তেমনই)
    s = s.replace(/৳\s*([0-9০-৯][0-9০-৯,]*)\s*(?:[–—-]\s*|\s+)([0-9০-৯][0-9০-৯,]*)/g,
      function (m, a, b) {
        return numVal(b) > numVal(a)
          ? bnDigits(a.replace(/,/g, "")) + " থেকে " + bnDigits(b.replace(/,/g, "")) + " টাকা"
          : bnDigits(a.replace(/,/g, "")) + " টাকা " + bnDigits(b.replace(/,/g, ""));
      });
    // একক টাকার অঙ্ক: ৳500 → ৫০০ টাকা
    s = s.replace(/৳\s*([0-9০-৯][0-9০-৯,]*)/g, function (m, a) {
      return bnDigits(a.replace(/,/g, "")) + " টাকা";
    });
    s = s.replace(/৳/g, " টাকা ");
    // সংখ্যার রেঞ্জ এককসহ: 15 30 মিনিট → ১৫ থেকে ৩০ মিনিট
    s = s.replace(/([0-9০-৯]+)\s*[–—-]\s*([0-9০-৯]+)/g, function (m, a, b) {
      return numVal(b) > numVal(a) ? bnDigits(a) + " থেকে " + bnDigits(b) : m;
    });
    s = s.replace(/([0-9০-৯]+)\s+([0-9০-৯]+)\s+(মিনিট|ঘণ্টা|কিলোমিটার|মিটার|ফুট|দিন|রাত)/g,
      function (m, a, b, u) {
        return numVal(b) > numVal(a)
          ? bnDigits(a) + " থেকে " + bnDigits(b) + " " + u
          : bnDigits(a) + " " + bnDigits(b) + " " + u;
      });
    s = s.replace(/([0-9০-৯]+)\s*%/g, function (m, a) { return bnDigits(a) + " শতাংশ"; });
    s = bnDigits(s);
    // বিরামচিহ্ন: কোলন/ড্যাশে থামা, স্ল্যাশে "বা", বন্ধনী বাদ
    s = s.replace(/\s*[:：]\s*/g, "। ")
         .replace(/\s*[—–]\s*/g, ", ")
         .replace(/\s*\/\s*/g, " বা ")
         .replace(/[()[\]{}*_#>|~^=+"“”‘’]/g, " ")
         .replace(/\s+/g, " ")
         .replace(/\s+([।,;!?])/g, "$1")
         .replace(/([।!?])\s*([।!?])+/g, "$1")
         .trim();
    if (s && !/[।!?]$/.test(s)) s += "।";
    return s;
  }
  // লম্বা লেখা ছোট ছোট অংশে — Chrome-এ লম্বা utterance মাঝপথে
  // থেমে যাওয়ার সমস্যা এড়াতে; প্রতিটা অংশ বাক্যের শেষে থামে।
  function voiceSplit(s) {
    var sentences = s.match(/[^।!?]+[।!?]?/g) || [];
    var chunks = [];
    sentences.forEach(function (sent) {
      sent = sent.trim();
      if (!sent) return;
      if (!/[।!?]$/.test(sent)) sent += "।";
      while (sent.length > 160) {
        var cut = sent.lastIndexOf(", ", 160);
        if (cut < 60) cut = sent.lastIndexOf(" ", 160);
        if (cut < 40) break;
        var part = sent.slice(0, cut).trim();
        if (!/[।!?]$/.test(part)) part += "।";
        chunks.push(part);
        sent = sent.slice(cut + 1).trim();
      }
      if (sent) chunks.push(sent);
    });
    return chunks;
  }
  // বাংলা ভয়েস বাছাই: bn-BD > bn-IN > অন্য bn-* > নামে Bengali/Bangla
  function pickBnVoice(voices) {
    var list = (voices || []).slice();
    function lang(v) { return String(v.lang || "").toLowerCase().replace(/_/g, "-"); }
    var tiers = [
      function (v) { return lang(v) === "bn-bd"; },
      function (v) { return lang(v) === "bn-in"; },
      function (v) { return /^bn($|-)/.test(lang(v)); },
      function (v) { return /bengali|bangla/i.test(v.name || ""); }
    ];
    for (var i = 0; i < tiers.length; i++) {
      var hit = list.filter(tiers[i]);
      if (hit.length) {
        // একই ধাপে ডিভাইসের নিজের (local) ভয়েস আগে — অফলাইনেও চলবে
        hit.sort(function (a, b) { return (b.localService ? 1 : 0) - (a.localService ? 1 : 0); });
        return hit[0];
      }
    }
    return null;
  }
  function refreshBnVoice() {
    if (!("speechSynthesis" in window)) return null;
    var voices = speechSynthesis.getVoices() || [];
    if (voices.length) cachedBnVoice = pickBnVoice(voices);
    return cachedBnVoice;
  }
  if ("speechSynthesis" in window) {
    refreshBnVoice();
    // অনেক ব্রাউজারে ভয়েসের তালিকা দেরিতে আসে
    if (speechSynthesis.addEventListener) {
      speechSynthesis.addEventListener("voiceschanged", refreshBnVoice);
    } else {
      speechSynthesis.onvoiceschanged = refreshBnVoice;
    }
  }
  // ভয়েসের তালিকা আসা পর্যন্ত অল্প অপেক্ষা, তারপর সিদ্ধান্ত
  function withBnVoice(cb) {
    var v = refreshBnVoice();
    if (v) { cb(v); return; }
    var waited = 0;
    var timer = setInterval(function () {
      waited += 150;
      v = refreshBnVoice();
      if (v || waited >= 1800) {
        clearInterval(timer);
        cb(v || null);
      }
    }, 150);
  }
  function voiceStatus(t) { if ($("stVoiceStatus")) $("stVoiceStatus").textContent = t; }
  function voiceStop(silent) {
    voiceGen++;
    voicePlaying = false;
    voiceChunks = [];
    voiceIdx = 0;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (!silent) voiceStatus("বন্ধ করা হয়েছে।");
  }
  function voiceShow() {
    var p = voicePlace();
    if ($("stVoiceText")) $("stVoiceText").textContent = voiceText();
    if ($("stVoiceGuide") && p) {
      $("stVoiceGuide").href = siteRoot() + "posts/" + p.slug;
      $("stVoiceGuide").textContent = "📖 " + p.name + " গাইড পড়ুন →";
    }
  }
  if ($("stVoicePlace")) $("stVoicePlace").addEventListener("change", function () {
    if (voicePlaying) voiceStop(true);
    voiceShow();
    voiceStatus("");
  });
  safeInit("voice-guide", voiceShow);
  function speakNext(gen) {
    if (gen !== voiceGen) return;
    if (voiceIdx >= voiceChunks.length) {
      voicePlaying = false;
      voiceStatus("শোনা শেষ।");
      return;
    }
    var utter = new SpeechSynthesisUtterance(voiceChunks[voiceIdx]);
    utter.lang = ((cachedBnVoice && cachedBnVoice.lang) || "bn-BD").replace(/_/g, "-");
    if (cachedBnVoice) utter.voice = cachedBnVoice;
    utter.rate = parseFloat(($("stVoiceRate") || {}).value || "0.95") || 0.95;
    utter.onend = function () {
      if (gen !== voiceGen) return;
      voiceIdx++;
      speakNext(gen);
    };
    utter.onerror = function (e) {
      if (gen !== voiceGen) return;
      if (e && (e.error === "interrupted" || e.error === "canceled")) return;
      voicePlaying = false;
      voiceStatus("ভয়েস চালু করা যায়নি — আবার শুনুন চাপুন, বা নিচের লেখাটা পড়ে নিন।");
    };
    speechSynthesis.speak(utter);
  }
  if ($("stVoicePlay")) $("stVoicePlay").addEventListener("click", function () {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      voiceStatus("এই ব্রাউজারে ভয়েস শোনা যাচ্ছে না — নিচের লেখাটা পড়ে নিন।");
      return;
    }
    if (voicePlaying && speechSynthesis.paused) {
      speechSynthesis.resume();
      voiceStatus("বাংলা ভয়েসে শোনাচ্ছে…");
      return;
    }
    if (voicePlaying && speechSynthesis.speaking) return;
    voiceStop(true);
    var gen = voiceGen;
    voiceStatus("বাংলা ভয়েস খুঁজছি…");
    withBnVoice(function (v) {
      if (gen !== voiceGen) return;
      if (!v) {
        voiceStatus("এই ডিভাইসে বাংলা ভয়েস পাওয়া যায়নি, তাই ভুল উচ্চারণে পড়া হচ্ছে না। " +
          "বাংলা ভয়েস যোগ করুন: অ্যান্ড্রয়েডে সেটিংস → অ্যাক্সেসিবিলিটি → টেক্সট-টু-স্পিচ (TTS) থেকে বাংলা ভয়েস ডাউনলোড করুন; " +
          "আইফোনে সেটিংস → অ্যাক্সেসিবিলিটি → স্পোকেন কনটেন্ট → ভয়েসেস থেকে বাংলা বেছে নিন; " +
          "কম্পিউটারে সেটিংস থেকে বাংলা ভাষার স্পিচ/ভয়েস যোগ করুন। তারপর আবার শুনুন চাপুন। " +
          "ততক্ষণ নিচের লেখাটা পড়ে নিন।");
        return;
      }
      cachedBnVoice = v;
      voiceChunks = voiceSplit(spokenText());
      voiceIdx = 0;
      if (!voiceChunks.length) {
        voiceStatus("পড়ার মতো লেখা পাওয়া যায়নি — নিচের লেখাটা পড়ে নিন।");
        return;
      }
      voicePlaying = true;
      voiceStatus("বাংলা ভয়েসে শোনাচ্ছে…");
      speakNext(gen);
    });
  });
  if ($("stVoicePause")) $("stVoicePause").addEventListener("click", function () {
    if ("speechSynthesis" in window && voicePlaying && speechSynthesis.speaking && !speechSynthesis.paused) {
      speechSynthesis.pause();
      voiceStatus("থামানো হয়েছে — আবার শুনুন চাপলে চলবে।");
    }
  });
  if ($("stVoiceStop")) $("stVoiceStop").addEventListener("click", function () {
    voiceStop(false);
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
      root + "emergency", root + "css/style.min.css", root + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png")];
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
  safeInit("food-map-tool", foodShow);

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
  // মিলের হিসাব ৮×৮ হ্যাশে হয় — বড় ছবি নামানোর দরকার নেই।
  // Wikimedia ছবিতে width=64 চাওয়া হয়, আর হ্যাশ পেজ খোলা থাকলে
  // ক্যাশে থাকে বলে দ্বিতীয়বার আর ডাউনলোড হয় না।
  var photoHashCache = {};
  function thumbUrl(src) {
    return /commons\.wikimedia\.org\/wiki\/Special:FilePath\//.test(src || "")
      ? String(src).replace(/([?&]width=)\d+/, "$164")
      : src;
  }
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
        var cached = photoHashCache[p.slug];
        var got = cached ? Promise.resolve(cached)
          : loadImg(thumbUrl(p.img)).then(function (im) {
              var h = ahash(im);
              photoHashCache[p.slug] = h;
              return h;
            });
        return got.then(function (h) {
          var same = 0;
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


/* ==== js/future5-tools.js ==== */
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


/* ==== js/future6-tools.js ==== */
// Future6 স্মার্ট টুলস — সূর্যোদয় টাইমার, তারা দেখার ম্যাপ, নদী ভ্রমণ
// প্ল্যান, উৎসব ক্যালেন্ডার ও ছবি প্রতিযোগিতা। সব ব্রাউজারেই চলে;
// জেলা/জায়গা/লঞ্চ রুট সাইটের নিজের ডেটা থেকে, ছুটি js/holidays.js
// থেকে, মেঘের খবর Open-Meteo থেকে (থাকলে)। ছবি সার্ভারে যায় না।
(function () {
  "use strict";
  var DATA = window.SMART_TOOLS || {};
  var districts = DATA.districts || [], riverRoutes = DATA.riverRoutes || [];
  var $ = function (id) { return document.getElementById(id); };
  if (!$("sunrise-timer") && !$("star-map") && !$("river-plan") && !$("festival-calendar") && !$("photo-contest")) return;
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার",
    "শুক্রবার", "শনিবার"];
  function bn(n) {
    return String(n).replace(/\d/g, function (d) { return BN[d]; });
  }
  function bn2(n) { return bn((n < 10 ? "0" : "") + n); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  // ঢাকার আজকের তারিখ (YYYY-MM-DD)
  function dhakaToday() {
    // en-CA ফরম্যাট ধরে নেওয়া যাবে না (পুরোনো Safari-তে বদলে যায়) —
    // অংশগুলো আলাদা করে পড়া হয়, না পারলে UTC+6 হিসাব (ঢাকায় DST নেই)।
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      if (/^\d{4}$/.test(o.year || "") && /^\d{2}$/.test(o.month || "") &&
          /^\d{2}$/.test(o.day || ""))
        return o.year + "-" + o.month + "-" + o.day;
    } catch (e) {}
    return new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  }
  function parseDate(v) {
    var p = String(v || "").split("-");
    if (p.length !== 3) return null;
    var y = +p[0], m = +p[1], d = +p[2];
    if (!(y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31))
      return null;
    var dt = new Date(Date.UTC(y, m - 1, d, 12));
    return (dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) ? dt : null;
  }
  function fmtDateBn(v) {
    var d = parseDate(v);
    if (!d) return v;
    return DAYS[d.getUTCDay()] + ", " + bn(d.getUTCDate()) + " " +
      MONTHS[d.getUTCMonth()] + " " + bn(d.getUTCFullYear());
  }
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
  fillDistricts($("f6SunDistrict"), "কক্সবাজার");
  fillDistricts($("f6StarDistrict"), "কক্সবাজার");

  /* ---------- সূর্যের হিসাব (আনুমানিক, জেলা সদরের স্থানাঙ্কে) ---------- */
  function sunTimes(dateStr, lat, lng) {
    var d = parseDate(dateStr);
    if (!d || lat == null) return null;
    var rad = Math.PI / 180;
    var start = Date.UTC(d.getUTCFullYear(), 0, 0);
    var doy = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(),
      d.getUTCDate()) - start) / 864e5);
    var lngHour = lng / 15;
    function calc(isRise) {
      var t = doy + ((isRise ? 6 : 18) - lngHour) / 24;
      var M = 0.9856 * t - 3.289;
      var L = M + 1.916 * Math.sin(M * rad) +
        0.020 * Math.sin(2 * M * rad) + 282.634;
      L = ((L % 360) + 360) % 360;
      var RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad;
      RA = ((RA % 360) + 360) % 360;
      RA += Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90;
      RA /= 15;
      var sinDec = 0.39782 * Math.sin(L * rad);
      var cosDec = Math.cos(Math.asin(sinDec));
      var cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(lat * rad)) /
        (cosDec * Math.cos(lat * rad));
      if (cosH > 1 || cosH < -1) return null;
      var H = isRise ? 360 - Math.acos(cosH) / rad : Math.acos(cosH) / rad;
      H /= 15;
      var T = H + RA - 0.06571 * t - 6.622;
      var UT = ((T - lngHour) % 24 + 24) % 24;
      return (UT + 6) % 24; // বাংলাদেশ সময় (UTC+6)
    }
    var rise = calc(true), set = calc(false);
    if (rise == null || set == null) return null;
    return { rise: rise, set: set };
  }
  function fmtHour(h) {
    var hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    if (mm === 60) { hh = (hh + 1) % 24; mm = 0; }
    var part = hh < 4 ? "রাত" : hh < 12 ? "সকাল" : hh < 15 ? "দুপুর" :
      hh < 18 ? "বিকেল" : hh < 20 ? "সন্ধ্যা" : "রাত";
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return part + " " + bn(h12) + ":" + bn2(mm);
  }
  function durBn(hours) {
    var h = Math.floor(hours), m = Math.round((hours - h) * 60);
    if (m === 60) { h++; m = 0; }
    return bn(h) + " ঘণ্টা" + (m ? " " + bn(m) + " মিনিট" : "");
  }

  /* ---------- ১) সূর্যোদয় টাইমার ---------- */
  var sunTimer = null;
  function renderSun() {
    if (!$("f6SunDistrict") || !$("f6SunResult")) return;
    var d = districtByName($("f6SunDistrict").value);
    var dateStr = $("f6SunDate").value || dhakaToday();
    var box = $("f6SunResult");
    if (!d || d.lat == null) { box.innerHTML = ""; return; }
    var st = sunTimes(dateStr, d.lat, d.lng);
    if (!st) {
      box.innerHTML = '<p class="st-status">এই তারিখে হিসাব করা গেল না।</p>';
      return;
    }
    var isToday = dateStr === dhakaToday();
    box.innerHTML =
      '<div class="f6-sun-panel">' +
      '<div class="f6-sun-main"><span>🌅 সূর্যোদয়</span><strong>' +
      fmtHour(st.rise) + '</strong><small>গোল্ডেন আওয়ার: ' +
      fmtHour(st.rise) + " – " + fmtHour(st.rise + 1) + "</small></div>" +
      '<div class="f6-sun-mid"><span class="f6-sun-count" id="f6SunCount"></span>' +
      "<small>" + esc(d.name) + " · " + fmtDateBn(dateStr) +
      "<br>দিনের দৈর্ঘ্য প্রায় " + durBn(st.set - st.rise) + "</small></div>" +
      '<div class="f6-sun-main"><span>🌇 সূর্যাস্ত</span><strong>' +
      fmtHour(st.set) + '</strong><small>গোল্ডেন আওয়ার: ' +
      fmtHour(st.set - 1) + " – " + fmtHour(st.set) + "</small></div></div>" +
      '<p class="st-note">জেলা সদরের স্থানাঙ্কে আনুমানিক হিসাব — জায়গাভেদে ' +
      "কয়েক মিনিট এদিক-ওদিক হতে পারে। সূর্যোদয় দেখতে অন্তত ২০ মিনিট " +
      "আগে পৌঁছান।</p>";
    if (sunTimer) { clearInterval(sunTimer); sunTimer = null; }
    var countEl = $("f6SunCount");
    function tick() {
      if (!countEl || !document.body.contains(countEl)) {
        if (sunTimer) clearInterval(sunTimer);
        return;
      }
      if (!isToday) {
        countEl.textContent = "⏰ " + fmtDateBn(dateStr);
        return;
      }
      var now = new Date(Date.now() + 6 * 3600e3);
      var cur = now.getUTCHours() + now.getUTCMinutes() / 60 +
        now.getUTCSeconds() / 3600;
      var target = null, label = "";
      if (cur < st.rise) { target = st.rise; label = "সূর্যোদয়ের বাকি"; }
      else if (cur < st.set) { target = st.set; label = "সূর্যাস্তের বাকি"; }
      if (target == null) {
        countEl.textContent = "🌙 আজকের সূর্যাস্ত হয়ে গেছে";
        return;
      }
      var diff = Math.round((target - cur) * 3600);
      var hh = Math.floor(diff / 3600), mm = Math.floor(diff % 3600 / 60),
        ss = diff % 60;
      countEl.textContent = "⏳ " + label + " " + bn(hh) + ":" + bn2(mm) +
        ":" + bn2(ss);
    }
    tick();
    if (isToday) sunTimer = setInterval(tick, 1000);
    try {
      localStorage.setItem("vrg-f6-sun", JSON.stringify(
        { district: d.name, date: dateStr }));
    } catch (e) {}
  }
  safeInit("sunrise-timer", function () {
  $("f6SunDate").value = dhakaToday();
  try {
    var savedSun = JSON.parse(localStorage.getItem("vrg-f6-sun") || "null");
    if (savedSun && savedSun.district &&
        districtByName(savedSun.district).name === savedSun.district)
      $("f6SunDistrict").value = savedSun.district;
  } catch (e) {}
  $("f6SunDistrict").addEventListener("change", renderSun);
  $("f6SunDate").addEventListener("change", renderSun);
  document.querySelectorAll("[data-f6-sun-spot]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $("f6SunDistrict").value = btn.getAttribute("data-f6-sun-spot");
      renderSun();
      $("sunrise-timer").scrollIntoView({ behavior: "smooth" });
    });
  });
  $("f6SunRemind").addEventListener("click", function () {
    var status = $("f6SunStatus");
    var d = districtByName($("f6SunDistrict").value);
    var dateStr = $("f6SunDate").value || dhakaToday();
    var st = d && sunTimes(dateStr, d.lat, d.lng);
    if (!st) { status.textContent = "আগে জেলা ও তারিখ বেছে নিন।"; return; }
    try {
      localStorage.setItem("vrg-f6-sun-remind", JSON.stringify(
        { district: d.name, date: dateStr, rise: st.rise }));
    } catch (e) {}
    var msg = "রিমাইন্ডার সেভ হলো: " + fmtDateBn(dateStr) + " " + d.name +
      "এ সূর্যোদয় প্রায় " + fmtHour(st.rise) + "।";
    if (!("Notification" in window)) {
      status.textContent = msg + " এই ব্রাউজারে নোটিফিকেশন নেই — " +
        "সাইট খুললেই এখানে মনে করিয়ে দেব।";
      return;
    }
    Notification.requestPermission().then(function (perm) {
      status.textContent = msg + (perm === "granted"
        ? " সাইট খোলা থাকলে সূর্যোদয়ের ৩০ মিনিট আগে নোটিফিকেশন পাবেন।"
        : " নোটিফিকেশন বন্ধ আছে — সাইট খুললেই এখানে মনে করিয়ে দেব।");
    }).catch(function () { status.textContent = msg; });
  });
  // রিমাইন্ডার: পেজ খোলা থাকলেও মিনিটে মিনিটে দেখা হয়, যাতে
  // ৩০-মিনিটের জানালায় ঢুকলেই খবর মেলে; একই রিমাইন্ডারে একবারই
  // নোটিফিকেশন, তারিখ পেরোলে/পেজ ছাড়লে interval বন্ধ।
  var sunRemindTimer = null, sunRemindNotified = "";
  function checkSunReminder() {
    try {
      var r = JSON.parse(localStorage.getItem("vrg-f6-sun-remind") || "null");
      if (!r || !r.date || r.date < dhakaToday()) {
        if (sunRemindTimer) { clearInterval(sunRemindTimer); sunRemindTimer = null; }
        return;
      }
      if (r.date !== dhakaToday()) return;
      var now = new Date(Date.now() + 6 * 3600e3);
      var cur = now.getUTCHours() + now.getUTCMinutes() / 60;
      if (cur >= r.rise - 0.5 && cur < r.rise) {
        var el = $("f6SunStatus");
        if (el) el.textContent = "🌅 মনে করিয়ে দিচ্ছি: " + r.district +
          "এ আজ সূর্যোদয় প্রায় " + fmtHour(r.rise) + " — এখনই বের হোন!";
        var key = r.date + "|" + r.district + "|" + r.rise;
        if (sunRemindNotified !== key && "Notification" in window &&
            Notification.permission === "granted") {
          sunRemindNotified = key;
          new Notification("🌅 সূর্যোদয় আসছে", {
            body: r.district + "এ সূর্যোদয় প্রায় " + fmtHour(r.rise) });
        }
      }
    } catch (e) {}
  }
  checkSunReminder();
  sunRemindTimer = setInterval(checkSunReminder, 60000);
  window.addEventListener("pagehide", function () {
    if (sunRemindTimer) { clearInterval(sunRemindTimer); sunRemindTimer = null; }
    if (sunTimer) { clearInterval(sunTimer); sunTimer = null; }
  });
  renderSun();
  });

  /* ---------- ২) তারা দেখার ম্যাপ ---------- */
  var CONSTELLATIONS = [
    "কালপুরুষ (Orion), বৃষ, মিথুন — শীতের আকাশের সেরা",
    "কালপুরুষ, কুকুর (Canis Major), সিংহ উঠছে",
    "সিংহ, কন্যা, সপ্তর্ষিমণ্ডল মাথার ওপরে",
    "কন্যা, তুলা, বিছা (Scorpius) উঠছে",
    "বিছা, ধনু, ছায়াপথের কেন্দ্র দেখা যায়",
    "ধনু, ঈগল (Aquila), রাজহাঁস (Cygnus) — গ্রীষ্মের ত্রিভুজ",
    "গ্রীষ্মের ত্রিভুজ, বিছা ডুবছে, ছায়াপথ স্পষ্ট",
    "রাজহাঁস, পেগাসাস উঠছে, ছায়াপথ এখনো ভালো",
    "পেগাসাস, অ্যান্ড্রোমিডা, মীন",
    "অ্যান্ড্রোমিডা, ত্রিভুজ, কালপুরুষ ফিরছে",
    "বৃষ, কালপুরুষ, রোহিণী (Pleiades) তারা-গুচ্ছ",
    "কালপুরুষ, বৃষ, মিথুন — তারা দেখার সেরা মাস"
  ];
  function moonInfo(dateStr) {
    var d = parseDate(dateStr) || new Date();
    var synodic = 29.53058867;
    var known = Date.UTC(2000, 0, 6, 18, 14);
    var age = ((d.getTime() - known) / 864e5) % synodic;
    if (age < 0) age += synodic;
    var illum = (1 - Math.cos(2 * Math.PI * age / synodic)) / 2;
    var name = age < 1.8 ? "অমাবস্যা" : age < 6.4 ? "শুক্লপক্ষের চাঁদ" :
      age < 8.4 ? "প্রথম চতুর্থাংশ" : age < 13.8 ? "পূর্ণিমার দিকে বাড়ছে" :
      age < 15.8 ? "পূর্ণিমা" : age < 21.1 ? "কৃষ্ণপক্ষে কমছে" :
      age < 23.1 ? "শেষ চতুর্থাংশ" : "অমাবস্যার দিকে কমছে";
    return { age: age, illum: illum, name: name };
  }
  function drawStarCanvas(moon) {
    var cv = $("f6StarCanvas");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var W = cv.width, H = cv.height;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#040b1e"); g.addColorStop(1, "#0d2a52");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var seed = 42;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var dim = 1 - moon.illum * 0.75;
    for (var i = 0; i < 260; i++) {
      var x = rnd() * W, y = rnd() * H * 0.92, r = rnd() * 1.6 + 0.4;
      ctx.globalAlpha = (0.35 + rnd() * 0.65) * dim;
      ctx.fillStyle = rnd() > 0.85 ? "#ffd180" : "#ffffff";
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // চাঁদ: আলোকিত অংশ অনুযায়ী
    var mx = W - 92, my = 78, mr = 42;
    ctx.fillStyle = "#f5f0dc";
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(4,11,30,.92)";
    var k = Math.cos(2 * Math.PI * moon.age / 29.53058867);
    ctx.beginPath();
    ctx.ellipse(mx + (moon.age < 14.77 ? -1 : 1) * mr * Math.abs(k) * 0.9,
      my, mr * Math.abs(k), mr, 0, 0, 7);
    if (moon.illum < 0.98) ctx.fill();
    ctx.fillStyle = "#dcecfb";
    ctx.font = "700 19px 'Hind Siliguri',sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(moon.name, mx, my + mr + 28);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(220,236,251,.85)";
    ctx.font = "600 17px 'Hind Siliguri',sans-serif";
    ctx.fillText("আকাশের নমুনা ছবি — আসল আকাশ জায়গা ও মেঘ অনুযায়ী বদলায়", 18, H - 16);
  }
  var starSeq = 0;
  function renderStar() {
    if (!$("f6StarDistrict") || !$("f6StarResult")) return;
    var d = districtByName($("f6StarDistrict").value);
    var dateStr = $("f6StarDate").value || dhakaToday();
    var moon = moonInfo(dateStr);
    var month = (parseDate(dateStr) || new Date()).getUTCMonth();
    drawStarCanvas(moon);
    var score = Math.round((1 - moon.illum) * 70) + 30;
    var verdict = score >= 80 ? "দারুণ রাত — ছায়াপথও দেখা যেতে পারে" :
      score >= 60 ? "ভালো রাত — অনেক তারা দেখা যাবে" :
      score >= 45 ? "মোটামুটি — উজ্জ্বল তারাগুলো দেখা যাবে" :
      "চাঁদের আলো বেশি — তারা কম দেখা যাবে";
    $("f6StarResult").innerHTML =
      '<div class="f6-star-stats">' +
      "<div><span>🌙 চাঁদ</span><strong>" + esc(moon.name) + "</strong><small>আলো প্রায় " +
      bn(Math.round(moon.illum * 100)) + "%</small></div>" +
      "<div><span>⭐ তারা দেখার স্কোর</span><strong>" + bn(score) +
      "/১০০</strong><small>" + esc(verdict) + "</small></div>" +
      "<div><span>🔭 এই মাসে আকাশে</span><strong>" +
      esc(CONSTELLATIONS[month].split("—")[0].trim()) + "</strong><small>" +
      esc(CONSTELLATIONS[month]) + "</small></div></div>" +
      '<p class="st-status" id="f6StarCloud">☁️ মেঘের খবর দেখা হচ্ছে…</p>' +
      '<p class="st-note">স্কোর চাঁদের আলো থেকে আনুমানিক। শহরের আলো থেকে ' +
      "দূরে, অন্ধকার জায়গায় চোখ অভ্যস্ত হতে ২০ মিনিট সময় দিন। " +
      "সাজেক বর্তমানে পর্যটকদের জন্য বন্ধ — এখন সেখানে যাওয়ার পরিকল্পনা করবেন না।</p>";
    var seq = ++starSeq;
    var cloudEl = $("f6StarCloud");
    if (!d || d.lat == null || !window.fetch) {
      if (cloudEl) cloudEl.textContent = "";
      return;
    }
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + d.lat +
      "&longitude=" + d.lng + "&hourly=cloud_cover&timezone=Asia%2FDhaka" +
      "&start_date=" + dateStr + "&end_date=" + dateStr;
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      if (seq !== starSeq || !cloudEl) return;
      var times = (j.hourly && j.hourly.time) || [];
      var cover = (j.hourly && j.hourly.cloud_cover) || [];
      var vals = [];
      times.forEach(function (t, i) {
        var hh = +String(t).slice(11, 13);
        if (hh >= 20 && hh <= 23 && cover[i] != null) vals.push(cover[i]);
      });
      if (!vals.length) {
        cloudEl.textContent = "☁️ ওই রাতের মেঘের পূর্বাভাস এখন পাওয়া যাচ্ছে না " +
          "(সাধারণত ৭ দিনের মধ্যে পাওয়া যায়)।";
        return;
      }
      var avg = Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length);
      cloudEl.textContent = "☁️ " + d.name + "এ রাত ৮টা–১২টায় মেঘ প্রায় " +
        bn(avg) + "% (Open-Meteo) — " +
        (avg <= 25 ? "আকাশ পরিষ্কার থাকার সম্ভাবনা বেশি।" :
         avg <= 55 ? "আংশিক মেঘ থাকতে পারে।" :
         "মেঘ বেশি, তারা দেখা কঠিন হতে পারে।");
    }).catch(function () {
      if (seq === starSeq && cloudEl)
        cloudEl.textContent = "☁️ মেঘের খবর এখন আনা গেল না — ইন্টারনেট যাচাই করুন।";
    });
  }
  safeInit("star-map", function () {
    $("f6StarDate").value = dhakaToday();
    $("f6StarDistrict").addEventListener("change", renderStar);
    $("f6StarDate").addEventListener("change", renderStar);
    renderStar();
  });

  /* ---------- ৩) নদী ভ্রমণ প্ল্যান ---------- */
  function fareNumbers(text) {
    var en = String(text || "").replace(/[০-৯]/g, function (c) {
      return "০১২৩৪৫৬৭৮৯".indexOf(c);
    });
    return (en.match(/\d[\d,]*/g) || []).map(function (n) {
      return +n.replace(/,/g, "");
    }).filter(function (n) { return n >= 50; });
  }
  function money(n) { return "৳" + bn(Math.round(n).toLocaleString("en-IN")); }
  var routeSel = $("f6RiverRoute");
  if (routeSel) routeSel.innerHTML = riverRoutes.map(function (r, i) {
    return '<option value="' + i + '">' + esc(r.title) + "</option>";
  }).join("");
  function renderRiver() {
    if (!routeSel || !$("f6RiverResult")) return null;
    var r = riverRoutes[+routeSel.value || 0];
    var box = $("f6RiverResult");
    if (!r) {
      box.innerHTML = '<p class="st-status">রুটের তথ্য পাওয়া গেল না — ' +
        '<a href="' + root() + 'launch">লঞ্চের তথ্য</a> পেজে দেখুন।</p>';
      return;
    }
    var persons = Math.max(1, Math.min(50, +$("f6RiverPersons").value || 1));
    var cls = $("f6RiverClass").value;
    var fareText = cls === "deck" ? r.deck : r.cabin;
    var nums = fareNumbers(fareText);
    var est = "";
    if (cls === "deck" && nums.length) {
      var lo = Math.min.apply(null, nums), hi = Math.max.apply(null, nums);
      est = "ডেক ভাড়া আনুমানিক " + money(lo * persons) +
        (hi > lo ? " – " + money(hi * persons) : "") +
        " (" + bn(persons) + " জন, একদিকে)";
    } else if (nums.length) {
      est = "কেবিন ভাড়া (লঞ্চভেদে): " + esc(r.cabin) +
        " — " + bn(persons) + " জনের জন্য কাউন্টারে মিলিয়ে নিন";
    } else {
      est = "ভাড়া কাউন্টারে যাচাই করুন: " + esc(fareText || "");
    }
    box.innerHTML =
      '<div class="f6-route">' +
      '<div class="f6-route-head"><strong>⛴️ ' + esc(r.title) + "</strong>" +
      "<span>" + (r.type === "day" ? "☀️ দিনের যাত্রা" : "🌙 রাতের যাত্রা") +
      "</span></div>" +
      '<ol class="f6-steps">' +
      "<li><b>ঘাটে পৌঁছান</b><small>" + esc(r.from || "সদরঘাট লঞ্চ টার্মিনাল, ঢাকা") +
      " — ছাড়ার অন্তত ৪৫–৬০ মিনিট আগে</small></li>" +
      "<li><b>লঞ্চ ছাড়ে</b><small>" + esc(r.depart || "ঘাটে যাচাই করুন") + "</small></li>" +
      "<li><b>নদীপথে যাত্রা</b><small>সময় লাগে " + esc(r.duration || "—") + "</small></li>" +
      "<li><b>নামবেন</b><small>" + esc(r.ghat || "গন্তব্যের ঘাট") + "</small></li></ol>" +
      '<div class="f6-est">💰 ' + est + "</div>" +
      (r.note ? '<p class="st-note">' + esc(r.note) + "</p>" : "") +
      '<p class="st-note">ভাড়া ও সূচি বদলাতে পারে — রওনার আগে ঘাটে/কাউন্টারে ' +
      "যাচাই করুন। অতিরিক্ত যাত্রীবোঝাই লঞ্চে উঠবেন না, লাইফ জ্যাকেট কোথায় " +
      "আছে জেনে নিন। সব রুট: <a href=\"" + root() +
      'launch">লঞ্চের তথ্য</a></p></div>';
    return { route: r, persons: persons, cls: cls, est: est };
  }
  safeInit("river-plan", function () {
  ["f6RiverRoute", "f6RiverPersons", "f6RiverClass"].forEach(function (id) {
    $(id).addEventListener("change", renderRiver);
    $(id).addEventListener("input", renderRiver);
  });
  $("f6RiverCopy").addEventListener("click", function () {
    var p = renderRiver();
    if (!p) return;
    var text = "⛴️ নদী ভ্রমণ প্ল্যান: " + p.route.title + "\n" +
      "ছাড়ে: " + (p.route.depart || "") + " · সময়: " +
      (p.route.duration || "") + "\nনামার ঘাট: " + (p.route.ghat || "") +
      "\n" + p.est + "\nভাড়া/সূচি যাচাই: vromonargolpo.com/launch";
    var done = function () {
      $("f6RiverStatus").textContent = "📋 প্ল্যান কপি হয়েছে — বন্ধুদের পাঠিয়ে দিন।";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(function () {
        $("f6RiverStatus").textContent = text;
      });
    else $("f6RiverStatus").textContent = text;
    try { localStorage.setItem("vrg-f6-river", text); } catch (e) {}
  });
  renderRiver();
  });

  /* ---------- ৪) উৎসব ক্যালেন্ডার ---------- */
  var HOLIDAYS = (window.HOLIDAYS_ALL || []).slice()
    .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var FEST_WORDS = ["ঈদ", "বৈশাখ", "পূজা", "বড়দিন", "বুদ্ধপূর্ণিমা",
    "শবে", "আশুরা", "মহররম", "জন্মাষ্টমী", "সংক্রান্তি", "বিজু", "সাংগ্রাই"];
  function isFest(h) {
    return FEST_WORDS.some(function (w) { return h.name.indexOf(w) >= 0; });
  }
  function addDays(dateStr, n) {
    var d = parseDate(dateStr);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function isWeekend(dateStr) {
    var day = parseDate(dateStr).getUTCDay();
    return day === 5 || day === 6; // শুক্র-শনি
  }
  function longStretches() {
    var holidaySet = {};
    HOLIDAYS.forEach(function (h) { holidaySet[h.date] = h; });
    var today = dhakaToday();
    var stretches = [], cur = null;
    for (var i = -3; i < 400; i++) {
      var ds = addDays(today, i);
      var off = isWeekend(ds) || holidaySet[ds];
      if (off) {
        if (!cur) cur = { start: ds, end: ds, names: [] };
        cur.end = ds;
        if (holidaySet[ds] && cur.names.indexOf(holidaySet[ds].name) < 0)
          cur.names.push(holidaySet[ds].name);
      } else if (cur) {
        cur.days = Math.round((parseDate(cur.end) - parseDate(cur.start)) / 864e5) + 1;
        if (cur.days >= 3 && cur.end >= today && cur.names.length)
          stretches.push(cur);
        cur = null;
      }
    }
    return stretches.slice(0, 6);
  }
  var festFilter = "all";
  function renderFest() {
    if (!$("f6FestResult")) return;
    var today = dhakaToday();
    var upcoming = HOLIDAYS.filter(function (h) { return h.date >= today; });
    var box = $("f6FestResult");
    if (!upcoming.length) {
      box.innerHTML = '<p class="st-status">পরের ছুটির তথ্য হালনাগাদ হচ্ছে — ' +
        'সরকারি ঘোষণা এলে এখানে দেখা যাবে। ততক্ষণ <a href="' + root() +
        'public-holidays">সরকারি ছুটি</a> পেজে দেখুন, যাওয়ার আগে যাচাই করুন।</p>';
      return;
    }
    var next = upcoming[0];
    var daysLeft = Math.round((parseDate(next.date) - parseDate(today)) / 864e5);
    var html = '<div class="f6-fest-next"><span>🎉 পরের ছুটি</span><strong>' +
      esc(next.name) + "</strong><small>" + fmtDateBn(next.date) + " · " +
      (daysLeft === 0 ? "আজই!" : "আর " + bn(daysLeft) + " দিন") +
      (next.moon ? " · 🌙 চাঁদ দেখার ওপর নির্ভরশীল, সরকারি ঘোষণা যাচাই করুন" : "") +
      "</small></div>";
    if (festFilter === "long") {
      var stretches = longStretches();
      html += '<h3 class="f5-subhead">🏖️ সামনের লম্বা ছুটি (শুক্র-শনিসহ)</h3>';
      html += stretches.length ? stretches.map(function (s) {
        return '<div class="f6-holiday"><div><strong>' + bn(s.days) +
          " দিনের ছুটি</strong><small>" + fmtDateBn(s.start) + " – " +
          fmtDateBn(s.end) + "</small></div><span>" +
          esc(s.names.join(" · ")) + "</span></div>";
      }).join("") : '<p class="st-status">সামনে লম্বা ছুটি পাওয়া গেল না।</p>';
    } else {
      var list = upcoming.filter(function (h) {
        return festFilter !== "fest" || isFest(h);
      }).slice(0, 10);
      html += list.map(function (h) {
        var dl = Math.round((parseDate(h.date) - parseDate(today)) / 864e5);
        return '<div class="f6-holiday"><div><strong>' + esc(h.name) +
          "</strong><small>" + fmtDateBn(h.date) +
          (h.note ? " · " + esc(h.note) : "") + "</small></div><span>" +
          (dl === 0 ? "আজ" : bn(dl) + " দিন বাকি") +
          (h.moon ? " 🌙" : "") + "</span></div>";
      }).join("");
    }
    var lastHoliday = HOLIDAYS.length ? HOLIDAYS[HOLIDAYS.length - 1].date : "";
    if (lastHoliday && lastHoliday < addDays(today, 180))
      html += '<p class="st-note">এর পরের ছুটির তথ্য হালনাগাদ হচ্ছে — ' +
        'সরকারি ঘোষণা যাচাই করে প্ল্যান করুন।</p>';
    html += '<p class="st-note">🌙 চিহ্নিত ছুটি চাঁদ দেখার ওপর নির্ভরশীল — ' +
      "তারিখ বদলাতে পারে, সরকারি ঘোষণা যাচাই করুন। ছুটির প্ল্যান বানাতে " +
      '<a href="' + root() + 'where-today">আজ কোথায় যাব?</a> আর সব ছুটি ' +
      '<a href="' + root() + 'public-holidays">সরকারি ছুটির ক্যালেন্ডারে</a>।</p>';
    box.innerHTML = html;
  }
  safeInit("festival-calendar", function () {
  document.querySelectorAll("[data-f6-fest]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      festFilter = btn.getAttribute("data-f6-fest");
      document.querySelectorAll("[data-f6-fest]").forEach(function (b) {
        b.classList.toggle("f6-chip-on", b === btn);
      });
      renderFest();
    });
  });
  renderFest();
  });

  /* ---------- ৫) ছবি প্রতিযোগিতা ---------- */
  var THEMES = ["সূর্যাস্তের রঙ", "নদী ও নৌকা", "পাহাড়-মেঘ", "সবুজ গ্রাম",
    "ঐতিহাসিক স্থাপনা", "সমুদ্র সৈকত", "চা বাগান ও হাওর", "শহরের গল্প"];
  function weekInfo() {
    var now = new Date(Date.now() + 6 * 3600e3);
    var day = (now.getUTCDay() + 6) % 7; // সোমবার=0
    var monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(),
      now.getUTCDate() - day));
    var weekNo = Math.floor(monday.getTime() / (7 * 864e5));
    var sunday = new Date(monday.getTime() + 6 * 864e5);
    return { theme: THEMES[((weekNo % THEMES.length) + THEMES.length) % THEMES.length],
      key: monday.toISOString().slice(0, 10),
      until: sunday.toISOString().slice(0, 10) };
  }
  var wk = weekInfo();
  safeInit("photo-contest", function () {
    $("f6ContestTheme").innerHTML = "এই সপ্তাহের থিম: <strong>" +
      esc(wk.theme) + "</strong> · শেষ " + fmtDateBn(wk.until);
  });
  var contestImg = null;
  function loadEntries() {
    try {
      return JSON.parse(localStorage.getItem("vrg-f6-contest") || "[]")
        .filter(function (e) { return e.week === wk.key; });
    } catch (e) { return []; }
  }
  function saveEntries(list) {
    try {
      var old = JSON.parse(localStorage.getItem("vrg-f6-contest") || "[]")
        .filter(function (e) { return e.week !== wk.key; });
      localStorage.setItem("vrg-f6-contest",
        JSON.stringify(old.concat(list).slice(-24)));
      return true;
    } catch (e) { return false; }
  }
  function renderEntries() {
    if (!$("f6ContestGallery")) return;
    var list = loadEntries().slice().sort(function (a, b) {
      return (b.votes || 0) - (a.votes || 0);
    });
    var box = $("f6ContestGallery");
    if (!list.length) {
      box.innerHTML = '<p class="st-note">এই সপ্তাহে এখনো কোনো ছবি জমা ' +
        "পড়েনি — প্রথম ছবিটা আপনারই হোক!</p>";
      return;
    }
    box.innerHTML = list.map(function (e, i) {
      return '<figure class="f6-entry">' +
        (i === 0 && e.votes ? '<span class="f6-entry-badge">🏆 এগিয়ে</span>' : "") +
        '<img src="' + e.img + '" alt="' + esc(e.place || "প্রতিযোগিতার ছবি") + '">' +
        "<figcaption><strong>" + esc(e.place || "নামহীন জায়গা") +
        "</strong><small>ছবি: " + esc(e.name || "অজানা") + "</small>" +
        '<button type="button" class="f6-vote" data-f6-vote="' + e.id + '">' +
        (e.voted ? "❤️ ভোট দিয়েছেন" : "🤍 ভোট দিন") + " · " +
        bn(e.votes || 0) + "</button></figcaption></figure>";
    }).join("");
    box.querySelectorAll("[data-f6-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var entries = loadEntries();
        entries.forEach(function (e) {
          if (String(e.id) === btn.getAttribute("data-f6-vote") && !e.voted) {
            e.voted = true; e.votes = (e.votes || 0) + 1;
          }
        });
        saveEntries(entries);
        renderEntries();
      });
    });
  }
  safeInit("photo-contest", function () {
  $("f6ContestUpload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 900 / Math.max(img.width, img.height));
      var cv = document.createElement("canvas");
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      contestImg = cv.toDataURL("image/jpeg", 0.82);
      var prev = $("f6ContestPreview");
      prev.src = contestImg; prev.hidden = false;
      URL.revokeObjectURL(img.src);
    };
    img.onerror = function () {
      $("f6ContestStatus").textContent = "⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।";
    };
    img.src = URL.createObjectURL(file);
  });
  $("f6ContestSubmit").addEventListener("click", function () {
    var status = $("f6ContestStatus");
    if (!contestImg) { status.textContent = "আগে ছবি বেছে নিন।"; return; }
    var entries = loadEntries();
    entries.push({
      id: Date.now(), week: wk.key, img: contestImg,
      name: $("f6ContestName").value.trim(),
      place: $("f6ContestPlace").value.trim(), votes: 0, voted: false
    });
    if (!saveEntries(entries)) {
      status.textContent = "ব্রাউজারে জায়গা নেই — পুরোনো ছবি মুছে আবার চেষ্টা করুন।";
      return;
    }
    status.textContent = "🎉 ছবি জমা হলো! নিচে গ্যালারিতে দেখুন, শেয়ার কার্ড " +
      "বানিয়ে ফেসবুক গ্রুপে পোস্ট করলে বন্ধুরাও ভোট দিতে পারবে।";
    renderEntries();
  });
  function contestCard() {
    return new Promise(function (resolve, reject) {
      if (!contestImg) { reject(new Error("no-img")); return; }
      var W = 1080, H = 1350;
      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var ctx = cv.getContext("2d");
      var img = new Image();
      img.onload = function () {
        var s = Math.max(W / img.width, H / img.height);
        ctx.drawImage(img, (W - img.width * s) / 2,
          (H - img.height * s) / 2, img.width * s, img.height * s);
        var g = ctx.createLinearGradient(0, H - 520, 0, H);
        g.addColorStop(0, "rgba(4,20,42,0)");
        g.addColorStop(1, "rgba(4,20,42,.94)");
        ctx.fillStyle = g; ctx.fillRect(0, H - 520, W, 520);
        ctx.textAlign = "center"; ctx.fillStyle = "#ffd180";
        ctx.font = "800 44px 'Hind Siliguri',sans-serif";
        ctx.fillText("📸 ছবি প্রতিযোগিতা · " + wk.theme, W / 2, H - 330);
        ctx.fillStyle = "#fff";
        ctx.font = "800 76px 'Noto Serif Bengali',serif";
        ctx.fillText($("f6ContestPlace").value.trim() || "আমার ভ্রমণ", W / 2, H - 240);
        ctx.font = "600 40px 'Hind Siliguri',sans-serif";
        ctx.fillStyle = "#dcecfb";
        ctx.fillText("ছবি: " + ($("f6ContestName").value.trim() || "ভ্রমণপ্রেমী"),
          W / 2, H - 180);
        ctx.font = "600 34px 'Hind Siliguri',sans-serif";
        ctx.fillText("নিজের ছবি জমা দিতে আসুন", W / 2, H - 112);
        ctx.font = "800 46px 'Hind Siliguri',sans-serif";
        ctx.fillStyle = "#fff";
        var label = "vromonargolpo";
        var w1 = ctx.measureText(label).width;
        ctx.font = "800 46px 'Hind Siliguri',sans-serif";
        var w2 = ctx.measureText(".com").width;
        var x0 = W / 2 - (w1 + w2) / 2;
        ctx.textAlign = "left";
        ctx.fillText(label, x0, H - 48);
        ctx.fillStyle = "#ff9800";
        ctx.fillText(".com", x0 + w1, H - 48);
        // বাঁকা কমলা দাগ
        ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 6; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, H - 30);
        ctx.quadraticCurveTo(W / 2, H - 8, x0 + w1 + w2, H - 30);
        ctx.stroke();
        var logo = new Image();
        logo.onload = function () {
          var lw = 300, lh = lw * logo.height / logo.width;
          ctx.drawImage(logo, W - lw - 36, 30, lw, lh);
          cv.toBlob(resolve, "image/png");
        };
        logo.onerror = function () { cv.toBlob(resolve, "image/png"); };
        logo.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
      };
      img.onerror = reject;
      img.src = contestImg;
    });
  }
  $("f6ContestShare").addEventListener("click", function () {
    var status = $("f6ContestStatus");
    contestCard().then(function (blob) {
      if (!blob) throw new Error("blob");
      var file = new File([blob], "photo-contest.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file],
          title: "ছবি প্রতিযোগিতা — ভ্রমণ আর গল্প" });
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "photo-contest.png";
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      status.textContent = "⬇️ শেয়ার কার্ড ডাউনলোড হলো — ফেসবুকে পোস্ট করুন। " +
        "iPhone-এ ছবি সেভ না হলে শেয়ার বোতাম থেকে Save Image করুন।";
    }).catch(function (e) {
      if (e && e.name === "AbortError") return;
      status.textContent = contestImg
        ? "কার্ড বানানো গেল না — আবার চেষ্টা করুন।"
        : "আগে ছবি বেছে নিন, তারপর শেয়ার কার্ড বানান।";
    });
  });
  $("f6ContestCaption").addEventListener("click", function () {
    var text = "📸 ছবি প্রতিযোগিতা — থিম: " + wk.theme + "\n" +
      ($("f6ContestPlace").value.trim() || "আমার ভ্রমণ") +
      " 🏔️ #ভ্রমণ #বাংলাদেশ #TravelBangladesh\n" +
      "নিজের ছবি জমা দিন: https://vromonargolpo.com/smart-tools/photo-contest";
    var done = function () {
      $("f6ContestStatus").textContent = "📋 ক্যাপশন কপি হয়েছে।";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done).catch(function () {
        $("f6ContestStatus").textContent = text;
      });
    else $("f6ContestStatus").textContent = text;
  });
  renderEntries();
  });
})();


/* ==== js/future7-tools.js ==== */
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


/* ==== js/future8-tools.js ==== */
/* ভ্রমণ আর গল্প — গ্রুপ চ্যাট + ভ্রমণ পয়েন্ট রিওয়ার্ড (/smart-tools)
   গ্রুপ চ্যাট: লগইন লাগবে, আমন্ত্রণ লিংকের রুম কোড জানলেই বন্ধুরা ঢুকতে পারবে।
   মেসেজ Firestore groupRooms-এর রুমে থাকে (firestore.rules Publish লাগবে)।
   রিওয়ার্ড: পয়েন্ট ব্রাউজারে + লগইন থাকলে অ্যাকাউন্টে (travelGrade.rewardJson)।
   পয়েন্ট শুধু মজা/ব্যাজের জন্য — টাকা বা ছাড়ের প্রতিশ্রুতি নয়। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  // প্রতি টুল আলাদা init: নিজের কার্ড থাকলেই চলবে, একটা টুল
  // ভাঙলেও (throw) বাকি টুলগুলো থামবে না।
  function safeInit(rootId, fn) {
    if (rootId && !$(rootId)) return;
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn("smart-tool init failed:", rootId, e);
    }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function todayKey() {
    var d = new Date(Date.now() + 6 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function shareOrCopy(text, url, statusEl, okMsg) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url }).catch(function () {});
      if (statusEl) statusEl.textContent = okMsg;
      return;
    }
    var full = text + "\n" + url;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(full).then(function () {
        if (statusEl) statusEl.textContent = "📋 লিংক কপি হয়েছে — বন্ধুদের পাঠান।";
      }).catch(function () { if (statusEl) statusEl.textContent = full; });
    } else if (statusEl) statusEl.textContent = full;
  }

  /* ---------------- গ্রুপ চ্যাট ---------------- */
  var room = "", pollTimer = null, lastIds = "";
  function roomFromUrl() {
    try {
      var m = /[?&]room=([A-Za-z0-9-]{4,24})/.exec(location.search);
      return m ? m[1].toUpperCase() : "";
    } catch (e) { return ""; }
  }
  function setRoom(code, announce) {
    room = String(code || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
    try { if (room) localStorage.setItem("vrg-group-room", room); } catch (e) {}
    var codeEl = $("f8RoomCode"); if (codeEl) codeEl.value = room;
    var head = $("f8ChatHead");
    if (head) head.innerHTML = room
      ? "💬 রুম কোড: <b>" + esc(room) + "</b> — আমন্ত্রণ লিংক পাঠালে বন্ধুরা এই রুমেই ঢুকবে।"
      : "নতুন রুম বানান অথবা বন্ধুর দেওয়া রুম কোড বসিয়ে যোগ দিন।";
    lastIds = "";
    loadMessages(announce);
    if (pollTimer) clearInterval(pollTimer);
    if (room) pollTimer = setInterval(function () { loadMessages(false); }, 8000);
  }
  function chatStatus(msg) { var el = $("f8ChatStatus"); if (el) el.textContent = msg; }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function renderMessages(list) {
    var box = $("f8ChatBox"); if (!box) return;
    var me = currentUser();
    if (!list.length) {
      box.innerHTML = '<p class="f8-empty">এখনো কোনো মেসেজ নেই — প্রথম মেসেজটা আপনিই পাঠান! 👋</p>';
      return;
    }
    box.innerHTML = list.map(function (m) {
      var own = me && m.uid === me.uid;
      var when = m.createdAtMs ? new Date(m.createdAtMs).toLocaleString("bn-BD",
        { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
      var pic = m.photo
        ? '<img class="f8-avatar" src="' + esc(m.photo) + '" alt="" loading="lazy">'
        : '<span class="f8-avatar f8-avatar-letter">' + esc((m.name || "ভ").slice(0, 1)) + "</span>";
      return '<div class="f8-msg' + (own ? " f8-msg-own" : "") + '">' + pic +
        '<div class="f8-bubble"><b>' + esc(m.name || "ভ্রমণপ্রেমী") + "</b>" +
        "<p>" + esc(m.text) + "</p><small>" + esc(when) +
        (own ? ' · <button type="button" class="f8-del" data-f8-del="' + esc(m.id) + '">মুছুন</button>' : "") +
        "</small></div></div>";
    }).join("");
    box.scrollTop = box.scrollHeight;
    Array.prototype.forEach.call(box.querySelectorAll("[data-f8-del]"), function (b) {
      b.addEventListener("click", function () {
        if (!window.VRGAuth || !window.VRGAuth.deleteGroupMessage) return;
        window.VRGAuth.deleteGroupMessage(room, b.getAttribute("data-f8-del")).then(function (ok) {
          chatStatus(ok ? "মেসেজ মুছে গেছে।" : "মুছতে পারলাম না — আবার চেষ্টা করুন।");
          lastIds = ""; loadMessages(false);
        });
      });
    });
  }
  function loadMessages(announce) {
    var box = $("f8ChatBox"); if (!box) return;
    if (!room) { box.innerHTML = '<p class="f8-empty">রুমে ঢুকলেই এখানে সবার মেসেজ দেখা যাবে।</p>'; return; }
    if (!currentUser()) {
      box.innerHTML = '<p class="f8-empty">চ্যাট করতে আগে লগইন করুন — <a href="' + root() + 'profile">প্রোফাইল পেজে লগইন করুন →</a></p>';
      return;
    }
    if (!window.VRGAuth || !window.VRGAuth.loadGroupMessages) return;
    window.VRGAuth.loadGroupMessages(room).then(function (list) {
      if (list === null) {
        if (announce) chatStatus("⚠️ চ্যাট এখন চালু হয়নি — Firebase-এ নতুন নিয়ম Publish হলে কাজ করবে।");
        return;
      }
      var ids = list.map(function (m) { return m.id; }).join(",");
      if (ids === lastIds) return;
      lastIds = ids;
      renderMessages(list);
      if (announce) chatStatus("✅ রুমে ঢুকেছেন — বন্ধুদের আমন্ত্রণ লিংক পাঠান।");
    });
  }
  function initChat() {
    if (!$("group-chat")) return;
    var saved = "";
    try { saved = localStorage.getItem("vrg-group-room") || ""; } catch (e) {}
    setRoom(roomFromUrl() || saved, false);
    $("f8NewRoom").addEventListener("click", function () {
      var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", code = "VRG-";
      var rnd = new Uint32Array(10);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(rnd)
        : rnd.forEach(function (_, i) { rnd[i] = Math.floor(Math.random() * 4294967296); });
      for (var i = 0; i < 10; i++) code += chars[rnd[i] % chars.length];
      setRoom(code, true);
    });
    $("f8JoinRoom").addEventListener("click", function () {
      var code = $("f8RoomCode").value.trim().toUpperCase();
      if (code.length < 4) { chatStatus("সঠিক রুম কোড বসান (কমপক্ষে ৪ অক্ষর)।"); return; }
      setRoom(code, true);
    });
    $("f8Invite").addEventListener("click", function () {
      if (!room) { chatStatus("আগে রুম বানান বা রুমে ঢুকুন।"); return; }
      var url = location.origin + location.pathname + "?room=" + encodeURIComponent(room) + "#group-chat";
      shareOrCopy("আমাদের ভ্রমণ গ্রুপ চ্যাটে যোগ দাও! রুম কোড: " + room, url,
        $("f8ChatStatus"), "📤 আমন্ত্রণ পাঠানো হচ্ছে…");
      claimReward("invite", 10, "বন্ধুকে আমন্ত্রণ");
    });
    function send() {
      var input = $("f8ChatInput"), text = input.value.trim();
      if (!room) { chatStatus("আগে রুম বানান বা রুমে ঢুকুন।"); return; }
      if (!text) return;
      if (!currentUser()) { chatStatus("মেসেজ পাঠাতে আগে লগইন করুন।"); return; }
      input.value = "";
      window.VRGAuth.sendGroupMessage(room, text).then(function (ok) {
        if (ok) { lastIds = ""; loadMessages(false); }
        else chatStatus("⚠️ মেসেজ যায়নি — Firebase-এ নতুন নিয়ম Publish হলে চ্যাট চালু হবে।");
      });
    }
    $("f8Send").addEventListener("click", send);
    $("f8ChatInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); send(); }
    });
    window.addEventListener("vrg-profile-data", function () { lastIds = ""; loadMessages(false); });
  }

  /* ---------------- ভ্রমণ পয়েন্ট রিওয়ার্ড ---------------- */
  var reward = { points: 0, claimed: {}, history: [] };
  var rewardLoaded = false;
  function loadRewardLocal() {
    if (rewardLoaded) return;
    rewardLoaded = true;
    try {
      var raw = JSON.parse(localStorage.getItem("vrg-reward") || "null");
      if (raw && typeof raw === "object") {
        reward.points = Math.max(0, Math.min(100000, Number(raw.points) || 0));
        reward.claimed = (raw.claimed && typeof raw.claimed === "object") ? raw.claimed : {};
        reward.history = Array.isArray(raw.history) ? raw.history.slice(0, 30) : [];
      }
    } catch (e) {}
  }
  function saveReward() {
    try { localStorage.setItem("vrg-reward", JSON.stringify(reward)); } catch (e) {}
    renderReward();
    // লগইন থাকলে অ্যাকাউন্টেও সেভ (travelGrade-এর বাকি তথ্য অক্ষত রেখে)
    if (window.VRGAuth && window.VRGAuth.loadTravelGrade && currentUser()) {
      window.VRGAuth.loadTravelGrade().then(function (g) {
        g = g || { visited: [] };
        var slim = { points: reward.points, claimed: reward.claimed,
                     history: reward.history.slice() };
        while (JSON.stringify(slim).length > 2000 && slim.history.length)
          slim.history.pop();
        if (JSON.stringify(slim).length > 2000) return false;
        g.rewardJson = JSON.stringify(slim);
        return window.VRGAuth.saveTravelGrade(g);
      }).then(function (ok) {
        var el = $("f8RewardSave");
        if (el) el.textContent = ok
          ? "☁️ পয়েন্ট আপনার অ্যাকাউন্টে সেভ আছে।"
          : "💾 পয়েন্ট এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
      }).catch(function () {});
    }
  }
  var LEVELS = [
    { at: 0, name: "🌱 নতুন ভ্রমণপ্রেমী" }, { at: 50, name: "🥉 ব্রোঞ্জ ভ্রমণপ্রেমী" },
    { at: 150, name: "🥈 সিলভার ভ্রমণপ্রেমী" }, { at: 300, name: "🥇 গোল্ড ভ্রমণপ্রেমী" },
    { at: 600, name: "👑 প্লাটিনাম ভ্রমণপ্রেমী" }
  ];
  function levelOf(p) {
    var cur = LEVELS[0], next = null;
    LEVELS.forEach(function (l) { if (p >= l.at) cur = l; });
    LEVELS.forEach(function (l) { if (!next && l.at > p) next = l; });
    return { cur: cur, next: next };
  }
  function renderReward() {
    var box = $("f8RewardBox"); if (!box) return;
    var lv = levelOf(reward.points);
    var pct = lv.next
      ? Math.max(0, Math.min(100, Math.round(
          (reward.points - lv.cur.at) / (lv.next.at - lv.cur.at) * 100)))
      : 100;
    box.innerHTML =
      '<div class="f8-reward-head"><div><span>আমার ভ্রমণ পয়েন্ট</span>' +
      "<strong>⭐ " + bn(reward.points) + "</strong></div>" +
      '<div class="f8-level">' + esc(lv.cur.name) + "</div></div>" +
      '<div class="f7-meter"><div class="f7-meter-fill" style="width:' + pct +
      '%;background:linear-gradient(90deg,#ff9800,#f4511e)"></div></div>' +
      "<p>" + (lv.next
        ? "পরের লেভেল <b>" + esc(lv.next.name) + "</b> পেতে আর <b>" +
          bn(lv.next.at - reward.points) + " পয়েন্ট</b> লাগবে।"
        : "সর্বোচ্চ লেভেলে পৌঁছে গেছেন — অভিনন্দন! 🎉") + "</p>" +
      (reward.history.length
        ? '<ul class="f8-history">' + reward.history.slice(0, 6).map(function (h) {
            return "<li>⭐ +" + bn(h.pts) + " — " + esc(h.label) + " <small>(" + esc(h.day) + ")</small></li>";
          }).join("") + "</ul>"
        : "");
    Array.prototype.forEach.call(document.querySelectorAll("[data-f8-claim]"), function (b) {
      var key = b.getAttribute("data-f8-claim");
      var done = reward.claimed[key] === todayKey();
      b.disabled = done;
      b.textContent = done ? "✅ আজকেরটা নেওয়া হয়েছে" : b.getAttribute("data-f8-label");
    });
  }
  function claimReward(key, pts, label) {
    // গ্রুপ চ্যাট পেজে initReward চলে না — সেভ করা পয়েন্ট না পড়ে
    // claim করলে আগের পয়েন্ট মুছে যেত, তাই আগে লোড বাধ্যতামূলক।
    loadRewardLocal();
    if (reward.claimed[key] === todayKey()) return false;
    reward.claimed[key] = todayKey();
    reward.points += pts;
    reward.history.unshift({ pts: pts, label: label, day: todayKey() });
    reward.history = reward.history.slice(0, 30);
    saveReward();
    var el = $("f8RewardStatus");
    if (el) el.textContent = "🎉 +" + bn(pts) + " পয়েন্ট পেলেন — " + label + "!";
    return true;
  }
  function initReward() {
    if (!$("travel-reward")) return;
    loadRewardLocal();
    renderReward();
    // অ্যাকাউন্টে বেশি পয়েন্ট থাকলে সেটাই নেওয়া হবে
    if (window.VRGAuth && window.VRGAuth.loadTravelGrade) {
      var tries = 0;
      (function pull() {
        if (!currentUser()) { if (++tries < 10) setTimeout(pull, 1500); return; }
        window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && g.rewardJson) {
            try {
              var acc = JSON.parse(g.rewardJson);
              if (acc && Number(acc.points) > reward.points) {
                reward.points = Number(acc.points) || 0;
                reward.claimed = acc.claimed || reward.claimed;
                reward.history = Array.isArray(acc.history) ? acc.history : reward.history;
                try { localStorage.setItem("vrg-reward", JSON.stringify(reward)); } catch (e) {}
                renderReward();
              }
            } catch (e) {}
          }
          var el = $("f8RewardSave");
          if (el) el.textContent = "☁️ লগইন করা আছে — পয়েন্ট অ্যাকাউন্টেও সেভ হবে।";
        }).catch(function () {});
      })();
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-f8-claim]"), function (b) {
      b.addEventListener("click", function () {
        claimReward(b.getAttribute("data-f8-claim"),
          Number(b.getAttribute("data-f8-pts")) || 0,
          b.getAttribute("data-f8-task") || "ভ্রমণ কাজ");
      });
    });
    var shareBtn = $("f8RewardShare");
    if (shareBtn) shareBtn.addEventListener("click", function () {
      var lv = levelOf(reward.points);
      shareOrCopy("আমার ভ্রমণ পয়েন্ট ⭐ " + bn(reward.points) + " — " + lv.cur.name +
        "! তুমিও পয়েন্ট জমাও ভ্রমণ আর গল্পে।",
        "https://vromonargolpo.com/smart-tools/travel-reward",
        $("f8RewardStatus"), "📤 শেয়ার হচ্ছে…");
      claimReward("share", 10, "পয়েন্ট শেয়ার");
    });
  }

  function init() {
    safeInit("group-chat", initChat);
    safeInit("travel-reward", initReward);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();


/* ==== js/future9-tools.js ==== */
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


/* ==== js/future10-tools.js ==== */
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


/* ==== js/future12-tools.js ==== */
/* Future12 ভাইরাল টুলস — আমার বাংলাদেশ র‍্যাংক, বন্ধুকে চ্যালেঞ্জ কার্ড,
   ৬৪ জেলা সার্টিফিকেট (ভেতরে ভ্রমণ আর গল্পের মেইন লোগো), ভ্রমণ বছর
   রিক্যাপ ও ছবি থেকে পোস্টার। হিসাব ভ্রমণ গ্রেডের আসল টিক থেকে
   (ব্রাউজার/অ্যাকাউন্ট), র‍্যাংক gradeScores বোর্ড থেকে — বানানো নয়।
   কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। ছবি ফোনেই থাকে। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("bangladesh-rank") && !$("friend-challenge-card") && !$("district-certificate") && !$("travel-year-recap") && !$("photo-poster")) return;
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
  var DATA = window.TRAVEL_GRADE || { places: [] };
  var PLACES = DATA.places || [], BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bn1(n) { return bn(Number(n || 0).toFixed(1)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function gradeOf(p) {
    return p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "A-" :
      p >= 50 ? "B" : p >= 40 ? "C" : "D";
  }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return bn(iso || "");
    if (+iso.slice(5, 7) < 1 || +iso.slice(5, 7) > 12 ||
        +iso.slice(8, 10) < 1 || +iso.slice(8, 10) > 31) return bn(iso);
    try {
      return new Date(iso + "T12:00:00+06:00").toLocaleDateString("bn-BD",
        { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return bn(iso); }
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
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
  function shareOrCopy(text, url, statusEl) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url })
        .then(function () { if (statusEl) statusEl.textContent = "📤 শেয়ার হয়েছে।"; })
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
  function copyText(text, statusEl) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (statusEl) statusEl.textContent = "📋 ক্যাপশন কপি হয়েছে।";
      }).catch(function () { if (statusEl) statusEl.textContent = text; });
    } else if (statusEl) statusEl.textContent = text;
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

  /* ---------- গ্রেডের অবস্থা ---------- */
  var grade = { visited: [], visitedAt: {}, customName: "", district: "", rankOptIn: false };
  var board = null, accountName = "";
  function applyGrade(d) {
    if (!d || typeof d !== "object") return;
    grade.visited = (Array.isArray(d.visited) ? d.visited : [])
      .filter(function (s) { return BY_SLUG[s]; });
    grade.visitedAt = {};
    (Array.isArray(d.visitedAt) ? d.visitedAt : []).forEach(function (x) {
      var m = String(x).split("|");
      if (BY_SLUG[m[0]] && /^\d{4}-\d{2}-\d{2}$/.test(m[1] || "")) grade.visitedAt[m[0]] = m[1];
    });
    grade.customName = String(d.customName || "").slice(0, 100);
    grade.district = String(d.district || "").slice(0, 60);
    grade.rankOptIn = d.rankOptIn === true;
  }
  try { applyGrade(JSON.parse(localStorage.getItem("vrg-travel-grade") || "null")); } catch (e) {}
  function stats() {
    var pts = 0, dist = {};
    grade.visited.forEach(function (s) {
      pts += BY_SLUG[s].points || 0;
      dist[BY_SLUG[s].district] = true;
    });
    pts = Math.round(pts * 100) / 100;
    return { points: pts, grade: gradeOf(pts), places: grade.visited.length,
             districts: Object.keys(dist).length, districtSet: dist };
  }
  function weekKey() {
    var d = new Date(Date.now() + 6 * 3600 * 1000);
    var day = (d.getUTCDay() + 6) % 7; // সোমবার = 0
    d.setUTCDate(d.getUTCDate() - day);
    return d.toISOString().slice(0, 10);
  }
  function ranks() {
    var out = { total: null, week: null, boardSize: 0, weekSize: 0 };
    if (!Array.isArray(board) || !board.length) return out;
    var u = currentUser();
    var mine = null;
    board.forEach(function (r) { if (u && r.uid === u.uid) mine = r; });
    if (!mine) return out;
    out.boardSize = board.length;
    out.total = board.filter(function (r) {
      return (Number(r.points) || 0) > (Number(mine.points) || 0);
    }).length + 1;
    var wk = weekKey();
    var weekRows = board.filter(function (r) { return r.weekKey === wk; });
    out.weekSize = weekRows.length;
    if (mine.weekKey === wk) {
      out.week = weekRows.filter(function (r) {
        return (Number(r.weekPoints) || 0) > (Number(mine.weekPoints) || 0);
      }).length + 1;
    }
    return out;
  }

  /* ---------- সেটিং সেভ (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var settings = { name: "", district: "", certDate: "", recapYear: "",
                   posterPlace: "", posterLocation: "", posterQuote: "",
                   posterTheme: "sunset", posterColor: "#ffffff" };
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    Object.keys(settings).forEach(function (k) {
      if (typeof raw[k] === "string") settings[k] = raw[k].slice(0, 200);
    });
    if (!/^#[0-9a-fA-F]{6}$/.test(settings.posterColor)) settings.posterColor = "#ffffff";
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future12") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future12", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture12) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 10000);
      if (!json) {
        var note = $("f12SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি।";
        return;
      }
      window.VRGAuth.saveFuture12(json)
        .then(function (ok) {
          var el = $("f12SaveNote");
          if (el) el.textContent = ok
            ? "☁️ নাম ও পোস্টারের সেটিং আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 সেটিং এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    return settings.name.trim() || accountName || grade.customName.trim() || "ভ্রমণপ্রেমী";
  }

  /* ---------- ক্যানভাস সাহায্য ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawLogo(ctx, x, y, w) {
    if (!logoReady) return 0;
    var h = w * logoImg.naturalHeight / logoImg.naturalWidth;
    ctx.drawImage(logoImg, x, y, w, h);
    return h;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 24) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function cardShell(ctx, W, H, title, sub) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0a2a5e"); g.addColorStop(0.55, "#0d47a1"); g.addColorStop(1, "#06204a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.06)";
    [[120, 220, 190], [980, 180, 150], [920, 1180, 220], [90, 1220, 160]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 56, 82);
    drawLogo(ctx, W - 356, 34, 300);
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, title, W - 140, 72, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 230);
    if (sub) {
      ctx.fillStyle = "#ffd9a0"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(sub, W / 2, 292);
    }
  }
  function cardFoot(ctx, W, H, line) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,.94)";
    ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(line || "নিজেরটা জানতে আসুন", W / 2, H - 118);
    ctx.font = "900 44px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(a, (W - wa - wb) / 2, H - 58);
    ctx.fillStyle = "#ff9800";
    ctx.fillText(b, (W - wa - wb) / 2 + wa, H - 58);
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo((W - wa - wb) / 2, H - 38);
    ctx.quadraticCurveTo(W / 2, H - 20, (W + wa + wb) / 2, H - 38);
    ctx.stroke();
  }
  function statBox(ctx, x, y, w, value, label) {
    roundRect(ctx, x, y, w, 168, 28);
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, value, w - 28, 58, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(value, x + w / 2, y + 78);
    ctx.fillStyle = "#cfe4fb"; ctx.font = "700 31px 'Hind Siliguri',sans-serif";
    ctx.fillText(label, x + w / 2, y + 130);
  }
  function gradeRing(ctx, cx, cy, r, gradeText, pct) {
    ctx.lineWidth = 22; ctx.strokeStyle = "rgba(255,255,255,.22)";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    var g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, "#ffc107"); g.addColorStop(1, "#ff7043");
    ctx.strokeStyle = g; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, pct)));
    ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "900 " + Math.round(r * 0.92) + "px 'Hind Siliguri',sans-serif";
    ctx.fillText(gradeText, cx, cy + r * 0.34);
  }

  /* ---------- ১. বাংলাদেশ র‍্যাংক ---------- */
  function renderRank() {
    if (!$("bangladesh-rank")) return;
    var st = stats(), rk = ranks();
    var rankLine = rk.total
      ? "🏆 র‍্যাংক বোর্ডে " + bn(rk.total) + " নম্বর (" + bn(rk.boardSize) + " জনের মধ্যে)" +
        (rk.week ? " · এই সপ্তাহে " + bn(rk.week) + " নম্বর" : "")
      : (grade.rankOptIn
          ? "র‍্যাংক বোর্ডের তথ্য এখনো আসেনি — হালনাগাদ চাপুন।"
          : "র‍্যাংক বোর্ডে যোগ দিলে অবস্থান দেখা যাবে (ভ্রমণ গ্রেড পেজ থেকে)।");
    $("f12RankResult").innerHTML =
      '<div class="f12-stats">' +
      '<div class="f12-stat"><b>' + esc(st.grade) + '</b><span>আমার গ্রেড</span></div>' +
      '<div class="f12-stat"><b>' + bn1(st.points) + '</b><span>পয়েন্ট / ১০০</span></div>' +
      '<div class="f12-stat"><b>' + bn(st.places) + '</b><span>ঘোরা জায়গা</span></div>' +
      '<div class="f12-stat"><b>' + bn(st.districts) + '/৬৪</b><span>ঘোরা জেলা</span></div></div>' +
      '<div class="f12-progress"><i style="width:' + Math.min(100, st.points) + '%"></i></div>' +
      '<p class="f12-rank-line">' + esc(rankLine) + '</p>' +
      (st.places ? '' : '<p class="st-note">এখনো কোনো জায়গায় টিক নেই — <a href="' + root() + 'travel-grade">ভ্রমণ গ্রেডে</a> ঘোরা জায়গায় টিক দিলেই র‍্যাংক তৈরি হবে।</p>');
    var c = $("f12RankCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    cardShell(ctx, W, H, "আমার বাংলাদেশ র‍্যাংক", "🇧🇩 কয়টা জায়গা ঘুরেছেন, গ্রেড কত?");
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, cardName(), W - 160, 58, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), W / 2, 382);
    gradeRing(ctx, W / 2, 590, 132, st.grade, st.points / 100);
    ctx.fillStyle = "#ffd9a0"; ctx.font = "800 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn1(st.points) + " / ১০০ পয়েন্ট", W / 2, 792);
    statBox(ctx, 76, 842, 288, bn(st.places), "ঘোরা জায়গা");
    statBox(ctx, 396, 842, 288, bn(st.districts) + "/৬৪", "ঘোরা জেলা");
    statBox(ctx, 716, 842, 288, rk.total ? "#" + bn(rk.total) : "—", "র‍্যাংক বোর্ডে");
    if (rk.week) {
      ctx.fillStyle = "#fff"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
      ctx.fillText("👑 এই সপ্তাহে " + bn(rk.week) + " নম্বর", W / 2, 1082);
    }
    cardFoot(ctx, W, H, "নিজের র‍্যাংক জানতে আসুন");
  }

  /* ---------- ২. চ্যালেঞ্জ কার্ড ---------- */
  var incoming = null;
  try {
    var q = new URLSearchParams(location.search).get("f12challenge");
    if (q) incoming = decodeObj(q);
  } catch (e) {}
  function cleanPerson(o) {
    if (!o || typeof o !== "object") return null;
    var pts = Math.max(0, Math.min(100, Number(o.points) || 0));
    return { name: String(o.name || "বন্ধু").slice(0, 100), points: pts,
             grade: gradeOf(pts),
             places: Math.max(0, Math.min(400, Math.round(Number(o.places) || 0))),
             districts: Math.max(0, Math.min(64, Math.round(Number(o.districts) || 0))) };
  }
  incoming = cleanPerson(incoming);
  function mePerson() {
    var st = stats();
    return { name: cardName(), points: st.points, grade: st.grade,
             places: st.places, districts: st.districts };
  }
  function renderChallenge() {
    if (!$("friend-challenge-card")) return;
    var me = mePerson(), fr = incoming;
    var html = '<div class="f10-vs">' +
      '<div class="f10-vs-side"><span class="f10-avatar">' + esc(me.name.charAt(0) || "ভ") + '</span>' +
      '<b>' + esc(me.name) + '</b><div class="f10-grade-ring">' + esc(me.grade) + '</div>' +
      '<div>' + bn1(me.points) + ' পয়েন্ট · ' + bn(me.places) + ' জায়গা · ' + bn(me.districts) + ' জেলা</div>' +
      '<div class="f10-bar"><i style="width:' + Math.min(100, me.points) + '%"></i></div></div>' +
      '<div class="f10-vs-mid">VS</div>';
    if (fr) {
      html += '<div class="f10-vs-side"><span class="f10-avatar">' + esc(fr.name.charAt(0) || "ব") + '</span>' +
        '<b>' + esc(fr.name) + '</b><div class="f10-grade-ring">' + esc(fr.grade) + '</div>' +
        '<div>' + bn1(fr.points) + ' পয়েন্ট · ' + bn(fr.places) + ' জায়গা · ' + bn(fr.districts) + ' জেলা</div>' +
        '<div class="f10-bar"><i style="width:' + Math.min(100, fr.points) + '%"></i></div></div></div>' +
        '<p class="f10-winner">' + (me.points === fr.points
          ? "🤝 দুজনেই সমান!"
          : "🏆 এগিয়ে আছেন: " + esc(me.points > fr.points ? me.name : fr.name)) + '</p>';
    } else {
      html += '<div class="f10-vs-side"><span class="f10-avatar">?</span><b>বন্ধু</b>' +
        '<div class="f10-grade-ring">?</div><div>চ্যালেঞ্জ লিংক পাঠান — বন্ধু নিজের গ্রেড দিলেই তুলনা হবে</div></div></div>';
    }
    $("f12ChallengeResult").innerHTML = html;
    var c = $("f12ChallengeCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    cardShell(ctx, W, H, "বন্ধুকে চ্যালেঞ্জ", "⚔️ কার ভ্রমণ গ্রেড বেশি?");
    function side(cx, person, label) {
      ctx.textAlign = "center"; ctx.fillStyle = "#ffd9a0";
      ctx.font = "800 34px 'Hind Siliguri',sans-serif";
      ctx.fillText(label, cx, 392);
      ctx.fillStyle = "#fff";
      fitFont(ctx, person.name, 430, 50, "800", "'Noto Serif Bengali',serif");
      ctx.fillText(person.name, cx, 458);
      gradeRing(ctx, cx, 640, 112, person.grade, person.points / 100);
      ctx.fillStyle = "#fff"; ctx.font = "800 40px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn1(person.points) + " পয়েন্ট", cx, 836);
      ctx.fillStyle = "#cfe4fb"; ctx.font = "700 34px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(person.places) + " জায়গা · " + bn(person.districts) + " জেলা", cx, 892);
    }
    side(292, me, "আমি");
    side(788, fr || { name: "বন্ধু", points: 0, grade: "?", places: 0, districts: 0 }, "বন্ধু");
    ctx.textAlign = "center"; ctx.fillStyle = "#ff9800";
    ctx.font = "900 64px 'Hind Siliguri',sans-serif";
    ctx.fillText("VS", W / 2, 662);
    ctx.fillStyle = "#fff"; ctx.font = "800 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(fr
      ? (me.points === fr.points ? "🤝 দুজনেই সমান!"
         : "🏆 এগিয়ে: " + (me.points > fr.points ? me.name : fr.name))
      : "তুমি পারবে আমাকে হারাতে?", W / 2, 1010);
    cardFoot(ctx, W, H, "চ্যালেঞ্জ নিতে আসুন");
  }

  /* ---------- ৩. ৬৪ জেলা সার্টিফিকেট ---------- */
  function renderCertificate() {
    if (!$("district-certificate")) return;
    var st = stats(), done = st.districts >= 64;
    var date = settings.certDate || dhakaToday();
    $("f12CertResult").innerHTML =
      '<div class="f12-stats">' +
      '<div class="f12-stat"><b>' + bn(st.districts) + '/৬৪</b><span>ঘোরা জেলা</span></div>' +
      '<div class="f12-stat"><b>' + bn(st.places) + '</b><span>ঘোরা জায়গা</span></div>' +
      '<div class="f12-stat"><b>' + esc(st.grade) + '</b><span>গ্রেড</span></div>' +
      '<div class="f12-stat"><b>' + bn1(st.points) + '</b><span>পয়েন্ট / ১০০</span></div></div>' +
      '<div class="f12-progress"><i style="width:' + Math.round(st.districts / 64 * 100) + '%"></i></div>' +
      '<p class="f12-rank-line">' + (done
        ? "🎉 অভিনন্দন! ৬৪ জেলাই সম্পন্ন — সার্টিফিকেট তৈরি।"
        : "আর " + bn(64 - st.districts) + " জেলা বাকি — এখন অগ্রগতির কার্ড ডাউনলোড হবে।") + '</p>';
    var c = $("f12CertCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#e8f1fc"); bg.addColorStop(1, "#d7e6f7");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(date), 56, 80);
    drawLogo(ctx, W - 356, 30, 300);
    ctx.textAlign = "right"; ctx.fillStyle = "#0d47a1";
    ctx.font = "900 34px 'Hind Siliguri',sans-serif";
    ctx.fillText("vromonargolpo.com", W - 56, 150);
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 356, 166);
    ctx.quadraticCurveTo(W - 206, 182, W - 56, 166); ctx.stroke();
    // সার্টিফিকেট প্যানেল
    roundRect(ctx, 56, 196, W - 112, 1010, 34);
    ctx.fillStyle = "#fffaf0"; ctx.fill();
    ctx.strokeStyle = "#c9930a"; ctx.lineWidth = 6; ctx.stroke();
    roundRect(ctx, 78, 218, W - 156, 966, 26);
    ctx.strokeStyle = "#0d47a1"; ctx.lineWidth = 3; ctx.stroke();
    [[78, 218], [W - 78, 218], [78, 1184], [W - 78, 1184]].forEach(function (pt) {
      ctx.fillStyle = "#c9930a";
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 13, 0, 7); ctx.fill();
    });
    // ব্যাজ
    var badge = done ? "বাংলাদেশ ভ্রমণ সম্পন্ন" : "৬৪ জেলার পথে";
    ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 72;
    roundRect(ctx, (W - bw) / 2, 268, bw, 68, 34);
    ctx.fillStyle = "#0d47a1"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.fillText(badge, W / 2, 314);
    ctx.fillStyle = "#5d4037"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(done ? "সম্মাননা সার্টিফিকেট" : "অগ্রগতির সার্টিফিকেট", W / 2, 404);
    ctx.fillStyle = "#263238";
    fitFont(ctx, cardName(), W - 260, 76, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), W / 2, 500);
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(W / 2 - 220, 532);
    ctx.quadraticCurveTo(W / 2, 552, W / 2 + 220, 532); ctx.stroke();
    ctx.fillStyle = "#455a64"; ctx.font = "700 37px 'Hind Siliguri',sans-serif";
    wrap(ctx, done
      ? "বাংলাদেশের ৬৪ জেলার সবগুলোতে ভ্রমণ সম্পন্ন করেছেন"
      : "বাংলাদেশের " + bn(st.districts) + " জেলায় ভ্রমণ করেছেন — ৬৪ জেলার পথে এগিয়ে চলেছেন",
      W / 2, 606, W - 300, 52, 2);
    var pill = st.grade + "  |  " + bn1(st.points) + " পয়েন্ট  |  " + bn(st.places) + " জায়গা";
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var pw = ctx.measureText(pill).width + 80;
    roundRect(ctx, (W - pw) / 2, 724, pw, 76, 38);
    ctx.fillStyle = "#ff9800"; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(pill, W / 2, 776);
    // সিল
    var sx = W / 2, sy = 940;
    ctx.fillStyle = "#0d47a1";
    ctx.beginPath(); ctx.moveTo(sx - 58, sy + 62); ctx.lineTo(sx - 18, sy + 62);
    ctx.lineTo(sx - 38, sy + 168); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff7043";
    ctx.beginPath(); ctx.moveTo(sx + 18, sy + 62); ctx.lineTo(sx + 58, sy + 62);
    ctx.lineTo(sx + 38, sy + 168); ctx.closePath(); ctx.fill();
    var sg = ctx.createRadialGradient(sx - 30, sy - 34, 12, sx, sy, 104);
    sg.addColorStop(0, "#ffe082"); sg.addColorStop(1, "#c9930a");
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, 98, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff8e1"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(sx, sy, 82, 0, 7); ctx.stroke();
    ctx.fillStyle = "#5d4037"; ctx.font = "900 62px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(st.districts), sx, sy + 12);
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("জেলা", sx, sy + 54);
    // তারিখ + প্রদানকারী (ভেতরে মেইন লোগো হুবহু)
    ctx.textAlign = "left"; ctx.fillStyle = "#546e7a";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText("তারিখ", 140, 1082);
    ctx.fillStyle = "#263238"; ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(date), 140, 1134);
    ctx.textAlign = "right"; ctx.fillStyle = "#546e7a";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText("প্রদানকারী", W - 140, 1046);
    drawLogo(ctx, W - 440, 1062, 300);
    ctx.textAlign = "center"; ctx.fillStyle = "#33506e";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের সার্টিফিকেট জানতে আসুন", W / 2, H - 78);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif"; ctx.fillStyle = "#0d47a1";
    ctx.fillText("vromonargolpo.com", W / 2, H - 30);
  }

  /* ---------- ৪. বছর রিক্যাপ ---------- */
  function recapStats(year) {
    var places = [], dist = {}, pts = 0;
    Object.keys(grade.visitedAt).forEach(function (slug) {
      if (grade.visited.indexOf(slug) === -1) return;
      if (grade.visitedAt[slug].slice(0, 4) !== String(year)) return;
      places.push(BY_SLUG[slug]);
      dist[BY_SLUG[slug].district] = true;
      pts += BY_SLUG[slug].points || 0;
    });
    places.sort(function (a, b) { return (b.points || 0) - (a.points || 0); });
    return { places: places, districts: Object.keys(dist).length,
             points: Math.round(pts * 100) / 100 };
  }
  function renderRecap() {
    if (!$("travel-year-recap")) return;
    var year = settings.recapYear || dhakaToday().slice(0, 4);
    var r = recapStats(year), st = stats();
    $("f12RecapResult").innerHTML =
      '<div class="f12-stats">' +
      '<div class="f12-stat"><b>' + bn(r.places.length) + '</b><span>নতুন জায়গা</span></div>' +
      '<div class="f12-stat"><b>' + bn(r.districts) + '</b><span>জেলা</span></div>' +
      '<div class="f12-stat"><b>+' + bn1(r.points) + '</b><span>নতুন পয়েন্ট</span></div>' +
      '<div class="f12-stat"><b>' + esc(st.grade) + '</b><span>এখনকার গ্রেড</span></div></div>' +
      (r.places.length
        ? '<div class="f12-list">' + r.places.slice(0, 12).map(function (p) {
            return '<span>📍 ' + esc(p.name) + '</span>';
          }).join("") + '</div>'
        : '<p class="st-note">' + bn(year) + ' সালে টিক দেওয়ার তারিখসহ কোনো জায়গা নেই। <a href="' + root() + 'travel-grade">ভ্রমণ গ্রেডে</a> নতুন জায়গায় টিক দিলে তারিখসহ রিক্যাপে আসবে।</p>');
    var c = $("f12RecapCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    cardShell(ctx, W, H, "আমার ভ্রমণ " + bn(year), "📅 এক বছরের স্মৃতি এক কার্ডে");
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    fitFont(ctx, cardName(), W - 160, 56, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), W / 2, 384);
    statBox(ctx, 76, 440, 288, bn(r.places.length), "নতুন জায়গা");
    statBox(ctx, 396, 440, 288, bn(r.districts), "জেলা");
    statBox(ctx, 716, 440, 288, "+" + bn1(r.points), "নতুন পয়েন্ট");
    ctx.fillStyle = "#ffd9a0"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("সেরা স্মৃতি", W / 2, 700);
    ctx.fillStyle = "#fff";
    var best = r.places.length ? r.places[0].name : "এ বছর নতুন টিক নেই";
    fitFont(ctx, best, W - 180, 58, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(best, W / 2, 772);
    ctx.fillStyle = "#cfe4fb"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    wrap(ctx, r.places.slice(1, 7).map(function (p) { return p.name; }).join(" · "),
         W / 2, 856, W - 200, 50, 3);
    gradeRing(ctx, W / 2, 1086, 76, st.grade, st.points / 100);
    cardFoot(ctx, W, H, "নিজের রিক্যাপ জানতে আসুন");
  }

  /* ---------- ৫. ছবি থেকে পোস্টার ---------- */
  var posterImg = null;
  var THEMES = {
    sunset: ["rgba(255,112,67,.30)", "rgba(13,20,60,.88)"],
    sea: ["rgba(0,150,199,.26)", "rgba(2,48,89,.90)"],
    hill: ["rgba(56,142,60,.24)", "rgba(8,45,35,.90)"],
    night: ["rgba(63,81,181,.30)", "rgba(5,8,38,.92)"],
    city: ["rgba(255,193,7,.20)", "rgba(20,24,40,.90)"]
  };
  function renderPoster() {
    if (!$("photo-poster")) return;
    var c = $("f12PosterCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    if (posterImg) {
      var scale = Math.max(W / posterImg.naturalWidth, H / posterImg.naturalHeight);
      var w = posterImg.naturalWidth * scale, h = posterImg.naturalHeight * scale;
      ctx.drawImage(posterImg, (W - w) / 2, (H - h) / 2, w, h);
    } else {
      var g0 = ctx.createLinearGradient(0, 0, W, H);
      g0.addColorStop(0, "#42a5f5"); g0.addColorStop(1, "#0d47a1");
      ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.font = "800 44px 'Hind Siliguri',sans-serif";
      ctx.fillText("📸 নিজের ছবি আপলোড করুন", W / 2, 560);
    }
    var theme = THEMES[settings.posterTheme] || THEMES.sunset;
    var g = ctx.createLinearGradient(0, H * 0.34, 0, H);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.45, theme[0]); g.addColorStop(1, theme[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 12;
    ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 56, 84);
    ctx.shadowBlur = 0;
    drawLogo(ctx, W - 356, 34, 300);
    var color = settings.posterColor || "#ffffff";
    ctx.textAlign = "center"; ctx.fillStyle = color;
    ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 16;
    var place = settings.posterPlace.trim() || "আমার ভ্রমণ";
    fitFont(ctx, place, W - 140, 104, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(place, W / 2, 1006);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W / 2 - 120, 1042); ctx.lineTo(W / 2 + 120, 1042); ctx.stroke();
    ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 12;
    ctx.font = "700 40px 'Hind Siliguri',sans-serif";
    var y = wrap(ctx, settings.posterQuote.trim() || "ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি",
                 W / 2, 1114, W - 200, 52, 2);
    ctx.font = "800 44px 'Hind Siliguri',sans-serif";
    ctx.fillText("📍 " + (settings.posterLocation.trim() || "বাংলাদেশ"), W / 2, Math.max(y + 18, 1216));
    ctx.shadowBlur = 0;
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(a, (W - wa - wb) / 2, H - 42);
    ctx.fillStyle = "#ff9800";
    ctx.fillText(b, (W - wa - wb) / 2 + wa, H - 42);
  }

  function renderAll() {
    safeInit("bangladesh-rank", renderRank);
    safeInit("friend-challenge-card", renderChallenge);
    safeInit("district-certificate", renderCertificate);
    safeInit("travel-year-recap", renderRecap);
    safeInit("photo-poster", renderPoster);
  }

  /* ---------- ফর্ম বসানো ---------- */
  function fillDistricts() {
    var sel = $("f12District");
    if (!sel) return;
    sel.innerHTML = '<option value="">— জেলা বেছে নিন —</option>' + DISTRICTS.map(function (d) {
      return '<option value="' + esc(d.name) + '">' + esc(d.name) +
        " (" + esc(d.division) + ")</option>";
    }).join("");
    sel.value = settings.district || grade.district || "";
  }
  function applySettings() {
    [["f12Name", settings.name], ["f12CertName", settings.name],
     ["f12RecapName", settings.name],
     ["f12CertDate", settings.certDate || dhakaToday()],
     ["f12RecapYear", settings.recapYear || dhakaToday().slice(0, 4)],
     ["f12PosterPlace", settings.posterPlace],
     ["f12PosterLocation", settings.posterLocation],
     ["f12PosterQuote", settings.posterQuote],
     ["f12PosterTheme", settings.posterTheme || "sunset"],
     ["f12PosterColor", settings.posterColor || "#ffffff"]
    ].forEach(function (pair) {
      var el = $(pair[0]); if (el) el.value = pair[1];
    });
    fillDistricts();
  }
  function bindName(id) {
    var el = $(id);
    if (!el) return;
    el.addEventListener("input", function () {
      settings.name = this.value.slice(0, 100);
      ["f12Name", "f12CertName", "f12RecapName"].forEach(function (x) {
        if (x !== id && $(x)) $(x).value = settings.name;
      });
      saveSettings(); renderAll();
    });
  }
  safeInit(null, function () {
  bindName("f12Name"); bindName("f12CertName"); bindName("f12RecapName");
  if ($("f12District")) $("f12District").addEventListener("change", function () {
    settings.district = this.value; saveSettings();
  });
  if ($("f12CertDate")) $("f12CertDate").addEventListener("change", function () {
    settings.certDate = this.value; saveSettings(); renderCertificate();
  });
  if ($("f12RecapYear")) $("f12RecapYear").addEventListener("input", function () {
    settings.recapYear = this.value.slice(0, 4); saveSettings(); renderRecap();
  });
  [["f12PosterPlace", "posterPlace"], ["f12PosterLocation", "posterLocation"],
   ["f12PosterQuote", "posterQuote"]].forEach(function (pair) {
    if (!$(pair[0])) return;
    $(pair[0]).addEventListener("input", function () {
      settings[pair[1]] = this.value.slice(0, 200);
      saveSettings(); renderPoster();
    });
  });
  if ($("f12PosterTheme")) $("f12PosterTheme").addEventListener("change", function () {
    settings.posterTheme = this.value; saveSettings(); renderPoster();
  });
  if ($("f12PosterColor")) $("f12PosterColor").addEventListener("input", function () {
    settings.posterColor = this.value; saveSettings(); renderPoster();
  });
  if ($("f12PosterUpload")) $("f12PosterUpload").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var img = new Image();
    img.onload = function () {
      posterImg = img; renderPoster();
      $("f12PosterStatus").textContent = "✅ ছবি বসেছে — পোস্টার ডাউনলোড/শেয়ার করুন।";
    };
    img.onerror = function () {
      $("f12PosterStatus").textContent = "⚠️ ছবিটা পড়া যায়নি, অন্য ছবি দিন।";
    };
    img.src = URL.createObjectURL(f);
  });

  });
  /* ---------- বাটন ---------- */
  function loadBoard() {
    if (!window.VRGAuth || !window.VRGAuth.loadGradeBoard) return Promise.resolve();
    return window.VRGAuth.loadGradeBoard().then(function (rows) {
      if (Array.isArray(rows)) { board = rows; renderRank(); }
    }).catch(function () {});
  }
  safeInit("bangladesh-rank", function () {
  $("f12RankRefresh").addEventListener("click", function () {
    $("f12RankStatus").textContent = "🔄 র‍্যাংক আনা হচ্ছে…";
    loadBoard().then(function () {
      $("f12RankStatus").textContent = board
        ? "✅ র‍্যাংক হালনাগাদ হয়েছে।"
        : "⚠️ র‍্যাংক বোর্ড এখনো চালু হয়নি (Firebase নিয়ম Publish লাগবে) — গ্রেড-পয়েন্ট ঠিক আছে।";
    });
  });
  $("f12RankDownload").addEventListener("click", function () {
    renderRank();
    downloadCanvas($("f12RankCanvas"), "bangladesh-rank.png", $("f12RankStatus"));
  });
  $("f12RankCaption").addEventListener("click", function () {
    var st = stats(), rk = ranks();
    copyText("🇧🇩 আমার বাংলাদেশ র‍্যাংক: গ্রেড " + st.grade + ", " + bn1(st.points) +
      " পয়েন্ট, " + bn(st.places) + " জায়গা, " + bn(st.districts) + "/৬৪ জেলা" +
      (rk.total ? ", র‍্যাংক #" + bn(rk.total) : "") +
      "!\nনিজেরটা জানুন: https://vromonargolpo.com/smart-tools/bangladesh-rank\n" +
      "#ভ্রমণআরগল্প #বাংলাদেশর‍্যাংক #ভ্রমণগ্রেড", $("f12RankStatus"));
  });
  });
  safeInit("friend-challenge-card", function () {
  $("f12ChallengeSend").addEventListener("click", function () {
    var me = mePerson();
    var url = location.origin + location.pathname.replace(/\/en\//, "/") +
      "?f12challenge=" + encodeObj(me) + "#friend-challenge-card";
    shareOrCopy("⚔️ " + me.name + " তোমাকে ভ্রমণ চ্যালেঞ্জ পাঠিয়েছে! গ্রেড " + me.grade +
      ", " + bn1(me.points) + " পয়েন্ট। তুমি পারবে হারাতে?", url, $("f12ChallengeStatus"));
  });
  $("f12ChallengeDownload").addEventListener("click", function () {
    renderChallenge();
    downloadCanvas($("f12ChallengeCanvas"), "friend-challenge-card.png", $("f12ChallengeStatus"));
  });
  $("f12ChallengeCaption").addEventListener("click", function () {
    var me = mePerson();
    copyText("⚔️ ভ্রমণ চ্যালেঞ্জ! আমার গ্রেড " + me.grade + ", " + bn1(me.points) +
      " পয়েন্ট, " + bn(me.places) + " জায়গা। তুমি পারবে হারাতে?\n" +
      "https://vromonargolpo.com/smart-tools/friend-challenge-card\n" +
      "#ভ্রমণআরগল্প #ভ্রমণচ্যালেঞ্জ", $("f12ChallengeStatus"));
  });
  });
  safeInit("district-certificate", function () {
  $("f12CertDownload").addEventListener("click", function () {
    renderCertificate();
    downloadCanvas($("f12CertCanvas"), "64-district-certificate.png", $("f12CertStatus"));
  });
  $("f12CertCaption").addEventListener("click", function () {
    var st = stats();
    copyText(st.districts >= 64
      ? "🏅 বাংলাদেশের ৬৪ জেলাই ঘোরা শেষ! গ্রেড " + st.grade + ", " + bn1(st.points) +
        " পয়েন্ট।\nhttps://vromonargolpo.com/smart-tools/district-certificate\n#ভ্রমণআরগল্প #৬৪জেলা"
      : "🏅 ৬৪ জেলার পথে: " + bn(st.districts) + "/৬৪ জেলা, গ্রেড " + st.grade + "!\n" +
        "https://vromonargolpo.com/smart-tools/district-certificate\n#ভ্রমণআরগল্প #৬৪জেলা",
      $("f12CertStatus"));
  });
  });
  safeInit("travel-year-recap", function () {
  $("f12RecapDownload").addEventListener("click", function () {
    renderRecap();
    downloadCanvas($("f12RecapCanvas"), "travel-year-recap.png", $("f12RecapStatus"));
  });
  $("f12RecapCaption").addEventListener("click", function () {
    var year = settings.recapYear || dhakaToday().slice(0, 4);
    var r = recapStats(year);
    copyText("📅 আমার ভ্রমণ " + bn(year) + ": " + bn(r.places.length) + " নতুন জায়গা, " +
      bn(r.districts) + " জেলা, +" + bn1(r.points) + " পয়েন্ট!\n" +
      "https://vromonargolpo.com/smart-tools/travel-year-recap\n#ভ্রমণআরগল্প #ভ্রমণরিক্যাপ",
      $("f12RecapStatus"));
  });
  });
  safeInit("photo-poster", function () {
  $("f12PosterDownload").addEventListener("click", function () {
    renderPoster();
    downloadCanvas($("f12PosterCanvas"), "travel-poster.png", $("f12PosterStatus"));
  });
  $("f12PosterCaption").addEventListener("click", function () {
    copyText("🖼️ " + (settings.posterPlace.trim() || "আমার ভ্রমণ") + " — " +
      (settings.posterQuote.trim() || "ভ্রমণ করি, গল্প লিখি, স্মৃতি গড়ি") + "\n" +
      "নিজের পোস্টার বানান: https://vromonargolpo.com/smart-tools/photo-poster\n" +
      "#ভ্রমণআরগল্প #ভ্রমণপোস্টার", $("f12PosterStatus"));
  });

  });
  /* ---------- অ্যাকাউন্ট থেকে আসল তথ্য ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadTravelGrade) {
        jobs.push(window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && Array.isArray(g.visited) && g.visited.length) applyGrade(g);
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture12) {
        jobs.push(window.VRGAuth.loadFuture12().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applySettings(); renderAll(); loadBoard();
        var el = $("f12SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — গ্রেড অ্যাকাউন্ট থেকে এসেছে, সেটিং অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, applySettings);
  renderAll();
  safeInit("bangladesh-rank", function () { loadBoard(); });
  safeInit(null, pullAccount);
})();


/* ==== js/future13-tools.js ==== */
/* Future13 — ভ্রমণ মুড কার্ড, ভ্রমণ কুইজ লিগ (সাপ্তাহিক পোডিয়াম),
   আমার ম্যাপ পোস্টার (আসল ৬৪ জেলার সীমানা)।
   মুডের জায়গা/খরচ/সময় সাইটের নিজের গাইড ডেটা থেকে (আনুমানিক),
   লিগ quizScores বোর্ডের এই সপ্তাহের আসল স্কোর থেকে — বানানো নয়।
   ম্যাপে ঘোরা জেলা প্রোফাইল + ভ্রমণ গ্রেডের টিক থেকে।
   কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("travel-mood-card") && !$("travel-quiz-league") && !$("my-map-poster")) return;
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
  var PLACES = (window.SMART_TOOLS || {}).places || [];
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var WHERE = (window.WHERE_TODAY || {}).places || [];
  var GRADE_PLACES = (window.TRAVEL_GRADE || {}).places || [];
  var BY_SLUG = {}, WHERE_BY_SLUG = {}, GRADE_BY_SLUG = {}, DIST_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  WHERE.forEach(function (p) {
    var slug = String(p.url || "").replace(/^posts\//, "");
    if (slug) WHERE_BY_SLUG[slug] = p;
  });
  GRADE_PLACES.forEach(function (p) { GRADE_BY_SLUG[p.slug] = p; });
  DISTRICTS.forEach(function (d) { DIST_SLUG[d.name] = d.slug; });
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bnMoney(n) {
    return bn(Number(n || 0).toLocaleString("en-IN"));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaNow() { return new Date(Date.now() + 6 * 3600 * 1000); }
  function dhakaToday() { return dhakaNow().toISOString().slice(0, 10); }
  function prettyDate(iso) {
    try {
      return new Date(iso + "T12:00:00+06:00").toLocaleDateString("bn-BD",
        { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return bn(iso); }
  }
  function weekKey() {
    var d = dhakaNow(), day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day);
    return d.toISOString().slice(0, 10);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 ক্যাপশন কপি হয়েছে।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }

  /* ---------- সেটিং (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var settings = { mood: "calm", moodIndex: 0, name: "", mapColor: "#f57c00" };
  var accountName = "";
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    if (["calm", "adventure", "family", "budget"].indexOf(raw.mood) >= 0) settings.mood = raw.mood;
    settings.moodIndex = Math.max(0, Math.min(20, Math.round(Number(raw.moodIndex) || 0)));
    if (typeof raw.name === "string") settings.name = raw.name.slice(0, 100);
    if (/^#[0-9a-fA-F]{6}$/.test(raw.mapColor || "")) settings.mapColor = raw.mapColor;
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future13") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future13", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture13) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 5000);
      if (!json) {
        var note = $("f13SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি।";
        return;
      }
      window.VRGAuth.saveFuture13(json)
        .then(function (ok) {
          var el = $("f13SaveNote");
          if (el) el.textContent = ok
            ? "☁️ মুড ও ম্যাপের সেটিং আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 সেটিং এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    var custom = settings.name.trim();
    if (custom) return custom;
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ভ্রমণপ্রেমী";
  }

  /* ---------- ক্যানভাস সাহায্য ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawLogo(ctx, x, y, w) {
    if (!logoReady) return 0;
    var h = w * logoImg.naturalHeight / logoImg.naturalWidth;
    ctx.drawImage(logoImg, x, y, w, h);
    return h;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 22) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function lightShell(ctx, W, H, title, sub) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#eef4fc"); g.addColorStop(1, "#dde9f7");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(13,71,161,.07)";
    [[90, 180, 170], [1010, 120, 210], [980, 1220, 190], [70, 1260, 150]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
    drawLogo(ctx, 52, 34, 330);
    ctx.textAlign = "right"; ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#f57c00";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, title, W - 140, 76, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 226);
    if (sub) {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(sub, W / 2, 284);
    }
  }
  function lightFoot(ctx, W, H, line) {
    ctx.textAlign = "center"; ctx.fillStyle = "#0d47a1";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প", W / 2, H - 76);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
    ctx.fillText(line || "নিজেরটা জানতে আসুন — vromonargolpo.com", W / 2, H - 28);
  }
  function statBox(ctx, x, y, w, value, label, dark) {
    roundRect(ctx, x, y, w, 150, 26);
    ctx.fillStyle = dark ? "rgba(255,255,255,.13)" : "#e6effa"; ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = dark ? "#fff" : "#0b2a52";
    fitFont(ctx, value, w - 24, 50, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(value, x + w / 2, y + 68);
    ctx.fillStyle = dark ? "#cfe4fb" : "#607d9b";
    ctx.font = "700 30px 'Hind Siliguri',sans-serif";
    ctx.fillText(label, x + w / 2, y + 116);
  }

  /* ---------- ১. ভ্রমণ মুড কার্ড ---------- */
  var MOODS = {
    calm: { label: "শান্ত", icon: "🌊", line: "সমুদ্রের ধারে একটা শান্ত দিন",
      slugs: ["coxs-bazar-sea-beach", "kuakata-sea-beach", "sreemangal-tea-garden"],
      tags: "সূর্যাস্ত | ধীরে ঘোরা" },
    adventure: { label: "রোমাঞ্চ", icon: "🧭", line: "নদী, বন আর দ্বীপের রোমাঞ্চ",
      slugs: ["tanguar-haor-sunamganj", "sundarbans-karamjal", "saint-martin-island"],
      tags: "নৌকা | প্রকৃতি | অভিযান" },
    family: { label: "পরিবার", icon: "👨‍👩‍👧", line: "পরিবার নিয়ে সহজ একটা দিন",
      slugs: ["ahsan-manzil", "lalbagh-fort", "patenga-sea-beach"],
      tags: "সহজ যাতায়াত | সবাই মিলে" },
    budget: { label: "বাজেট", icon: "💰", line: "কম খরচে সুন্দর একটা ঘোরাঘুরি",
      slugs: ["lalbagh-fort", "ahsan-manzil", "sreemangal-tea-garden"],
      tags: "কম খরচ | কাছের জায়গা" }
  };
  var moodImg = null, moodImgSlug = "";
  function moodPlace() {
    var mood = MOODS[settings.mood] || MOODS.calm;
    var list = mood.slugs.filter(function (s) { return BY_SLUG[s]; });
    if (!list.length) return null;
    var slug = list[settings.moodIndex % list.length];
    return { mood: mood, place: BY_SLUG[slug], where: WHERE_BY_SLUG[slug] || null, slug: slug };
  }
  function costText(where) {
    if (!where || !where.costMin) return "গাইডে দেখুন";
    return "প্রায় ৳" + bnMoney(where.costMin) + "–" + bnMoney(where.costMax || where.costMin);
  }
  function renderMood() {
    if (!$("travel-mood-card")) return;
    var cur = moodPlace();
    document.querySelectorAll(".f13-mood-btn").forEach(function (btn) {
      var on = btn.getAttribute("data-mood") === settings.mood;
      btn.classList.toggle("f13-mood-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (!cur) return;
    var p = cur.place, w = cur.where;
    var duration = w && w.duration ? w.duration : "গাইডে দেখুন";
    $("f13MoodResult").innerHTML =
      '<div class="f13-mood-hero">' +
      (p.img ? '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy">' : "") +
      '<span class="f13-mood-badge">আজকের মুড: ' + esc(cur.mood.label) + '</span>' +
      '<div class="f13-mood-hero-text"><b>' + esc(cur.mood.line) + '</b>' +
      '<span>' + esc(p.name) + ' · ' + esc(p.district) + ' | ' + esc(cur.mood.tags) + '</span></div></div>' +
      '<div class="f12-stats f13-stats3">' +
      '<div class="f12-stat"><b>' + esc(duration.split(";")[0]) + '</b><span>সময় লাগবে</span></div>' +
      '<div class="f12-stat"><b>' + esc(costText(w)) + '</b><span>জনপ্রতি আনুমানিক খরচ</span></div>' +
      '<div class="f12-stat"><b>' + esc(p.district) + '</b><span>জেলা</span></div></div>' +
      '<p class="st-note">খরচ ও সময় সাইটের গাইডের আনুমানিক হিসাব — যাওয়ার আগে গাইডে যাচাই করে নিন।' +
      (p.credit ? " ছবি: " + esc(p.credit) : "") + '</p>' +
      '<div class="st-actions"><a class="st-btn st-btn-blue" href="' + root() + 'posts/' +
      esc(cur.slug) + '">📖 ' + esc(p.name) + ' গাইড পড়ুন</a></div>';
    if (p.img && moodImgSlug !== cur.slug) {
      moodImgSlug = cur.slug; moodImg = null;
      var im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function () { if (moodImgSlug === cur.slug) { moodImg = im; drawMoodCanvas(); } };
      im.onerror = function () { if (moodImgSlug === cur.slug) { moodImg = null; drawMoodCanvas(); } };
      im.src = p.img;
    }
    drawMoodCanvas();
  }
  function drawMoodCanvas() {
    if (!$("f13MoodCanvas")) return;
    var cur = moodPlace(); if (!cur) return;
    var p = cur.place, w = cur.where;
    var c = $("f13MoodCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    lightShell(ctx, W, H, "ভ্রমণ মুড কার্ড", "আজ আপনার মন কেমন, সেই অনুযায়ী জায়গা");
    roundRect(ctx, 64, 330, W - 128, 820, 36);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.save();
    roundRect(ctx, 104, 380, W - 208, 470, 30); ctx.clip();
    if (moodImg && moodImg.naturalWidth) {
      var s = Math.max((W - 208) / moodImg.naturalWidth, 470 / moodImg.naturalHeight);
      ctx.drawImage(moodImg, 104 + ((W - 208) - moodImg.naturalWidth * s) / 2,
        380 + (470 - moodImg.naturalHeight * s) / 2,
        moodImg.naturalWidth * s, moodImg.naturalHeight * s);
    } else {
      var g = ctx.createLinearGradient(0, 380, 0, 850);
      g.addColorStop(0, "#42a5f5"); g.addColorStop(1, "#0d47a1");
      ctx.fillStyle = g; ctx.fillRect(104, 380, W - 208, 470);
    }
    var shade = ctx.createLinearGradient(0, 560, 0, 850);
    shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.78)");
    ctx.fillStyle = shade; ctx.fillRect(104, 380, W - 208, 470);
    ctx.restore();
    var badge = "আজকের মুড: " + cur.mood.label;
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 56;
    roundRect(ctx, 128, 404, bw, 62, 31);
    ctx.fillStyle = "#fff3e0"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#e65100";
    ctx.fillText(badge, 128 + bw / 2, 446);
    ctx.fillStyle = "#fff";
    fitFont(ctx, cur.mood.line, W - 280, 58, "800", "'Noto Serif Bengali',serif");
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 12;
    ctx.fillText(cur.mood.line, W / 2, 752);
    ctx.fillStyle = "#ffe0b2"; ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(p.name + " · " + p.district + " | " + cur.mood.tags, W / 2, 806);
    ctx.shadowBlur = 0;
    statBox(ctx, 104, 890, 272, (w && w.duration ? w.duration.split(";")[0] : "গাইডে দেখুন"), "সময়", false);
    statBox(ctx, 404, 890, 272, costText(w), "জনপ্রতি আনুমানিক", false);
    statBox(ctx, 704, 890, 272, p.district, "জেলা", false);
    ctx.textAlign = "center"; ctx.fillStyle = "#33506e";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText(cardName() + " · " + prettyDate(dhakaToday()), W / 2, 1108);
    lightFoot(ctx, W, H, "মুড বাছুন, জায়গা পান — vromonargolpo.com");
  }

  /* ---------- ২. ভ্রমণ কুইজ লিগ ---------- */
  var league = { rows: [], mine: null, history: [], error: false, loaded: false };
  function nextFriday9pm() {
    var d = dhakaNow();
    var add = (5 - d.getUTCDay() + 7) % 7; // শুক্রবার = 5
    if (add === 0 && d.getUTCHours() >= 21) add = 7;
    d.setUTCDate(d.getUTCDate() + add);
    return d;
  }
  function avatarHtml(row, cls) {
    if (row.photo) return '<img class="' + cls + '" src="' + esc(row.photo) + '" alt="">';
    return '<span class="' + cls + ' f13-avatar-letter">' +
      esc(String(row.name || "ভ").trim().charAt(0) || "ভ") + '</span>';
  }
  function renderLeague() {
    var box = $("f13LeagueResult");
    if (!box) return;
    var wk = weekKey();
    var rows = league.rows.filter(function (r) { return r.weekKey === wk && r.weekScore > 0; })
      .sort(function (a, b) {
        return b.weekScore - a.weekScore || (b.bestStreak || 0) - (a.bestStreak || 0) ||
          (a.weekGames || 0) - (b.weekGames || 0);
      });
    var u = currentUser();
    var myRow = null, myRank = 0;
    rows.forEach(function (r, i) { if (u && r.uid === u.uid) { myRow = r; myRank = i + 1; } });
    var friday = nextFriday9pm();
    var fridayText = "শুক্রবার রাত ৯টা (" + prettyDate(friday.toISOString().slice(0, 10)) + ")";
    if (!league.loaded) {
      box.innerHTML = '<p class="st-status">লিগের তথ্য আসছে…</p>';
    } else if (league.error) {
      box.innerHTML = '<p class="st-note">লিগ বোর্ড এখনো চালু হয়নি — Firebase নিয়ম Publish হলে এই সপ্তাহের আসল স্কোর এখানে দেখা যাবে। ততক্ষণ <a href="' +
        root() + 'quiz">কুইজ খেলুন</a>, স্কোর অ্যাকাউন্টে সেভ থাকবে।</p>';
    } else if (!rows.length) {
      box.innerHTML = '<p class="st-note">এই সপ্তাহে এখনো কেউ লিগে স্কোর করেনি। <a href="' +
        root() + 'quiz">কুইজ খেলে</a> প্রথম পোডিয়ামে উঠুন! (লগইন করে খেলতে হবে, স্কোর নিজে নিজে লিগে যাবে।)</p>';
    } else {
      var top = rows.slice(0, 3);
      var order = [1, 0, 2]; // বামে ২, মাঝে ১, ডানে ৩
      var podium = '<div class="f13-podium"><span class="f13-league-badge">এই সপ্তাহের লিগ</span><div class="f13-podium-row">';
      order.forEach(function (idx) {
        var r = top[idx];
        if (!r) { podium += '<div class="f13-podium-slot"></div>'; return; }
        var mine = u && r.uid === u.uid;
        podium += '<div class="f13-podium-slot f13-rank-' + (idx + 1) + (mine ? " f13-mine" : "") + '">' +
          (idx === 0 ? '<div class="f13-crown">👑</div>' : "") +
          '<div class="f13-podium-avatar">' + avatarHtml(r, "f13-avatar") +
          '<span class="f13-rank-badge">' + bn(idx + 1) + '</span></div>' +
          (mine ? '<span class="f13-you-badge">আপনার অবস্থান</span>' : "") +
          '<b>' + esc(r.name) + '</b>' +
          '<span class="f13-points-pill">' + bn(r.weekScore) + ' পয়েন্ট</span></div>';
      });
      podium += '</div></div>';
      var strip = "";
      if (myRow) {
        strip = '<div class="f13-my-strip"><span><b class="f13-you">আপনি</b> ' +
          esc(myRow.name) + ' · ' + bn(myRank) + ' নম্বর</span><span>' +
          bn(myRow.weekScore) + 'টি সঠিক | ধারা ' + bn(myRow.bestStreak || 0) + '</span></div>';
      } else if (league.mine && league.mine.totalGames) {
        strip = '<div class="f13-my-strip"><span><b class="f13-you">আপনি</b> ' +
          esc(cardName()) + '</span><span>সেরা ' + bn(league.mine.best) + '/১০ · মোট ' +
          bn(league.mine.totalScore) + ' পয়েন্ট — এই সপ্তাহে খেললেই লিগে উঠবেন</span></div>';
      } else {
        strip = '<div class="f13-my-strip"><span><b class="f13-you">আপনি</b></span>' +
          '<span>লগইন করে কুইজ খেললেই লিগে নাম উঠবে</span></div>';
      }
      var max = rows[0].weekScore || 1;
      var rest = rows.slice(3, 10).map(function (r, i) {
        var mine = u && r.uid === u.uid;
        return '<div class="f13-league-row' + (mine ? " f13-mine-row" : "") + '">' +
          '<span class="f13-row-rank">' + bn(i + 4) + '</span>' + avatarHtml(r, "f13-avatar-sm") +
          '<span class="f13-row-main"><b>' + esc(r.name) + (mine ? " (আপনি)" : "") + '</b>' +
          '<span class="f13-row-bar"><i style="width:' +
          Math.max(4, Math.round(r.weekScore / max * 100)) + '%"></i></span></span>' +
          '<b class="f13-row-points">' + bn(r.weekScore) + '</b></div>';
      }).join("");
      box.innerHTML = podium + strip + rest +
        '<div class="f13-next-round"><span>পরের রাউন্ড<small>' + esc(fridayText) +
        '</small></span><a class="st-btn st-btn-main" href="' + root() +
        'quiz">🧠 কুইজ খেলুন</a></div>' +
        '<p class="st-note">পয়েন্ট = এই সপ্তাহে (সোমবার–রবিবার) কুইজে মোট সঠিক উত্তর। বানানো স্কোর দেখানো হয় না।</p>';
    }
    drawLeagueCanvas(rows, myRank, fridayText);
  }
  function drawLeagueCanvas(rows, myRank, fridayText) {
    var c = $("f13LeagueCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    lightShell(ctx, W, H, "ভ্রমণ কুইজ লিগ", "প্রতি সপ্তাহে বন্ধুদের সঙ্গে জ্ঞানের লড়াই");
    roundRect(ctx, 64, 330, W - 128, 830, 36);
    ctx.fillStyle = "#fff"; ctx.fill();
    roundRect(ctx, 104, 370, W - 208, 430, 30);
    var g = ctx.createLinearGradient(0, 370, 0, 800);
    g.addColorStop(0, "#0a2a5e"); g.addColorStop(1, "#06204a");
    ctx.fillStyle = g; ctx.fill();
    ctx.textAlign = "center";
    var badge = "এই সপ্তাহের লিগ";
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 64;
    roundRect(ctx, (W - bw) / 2, 398, bw, 62, 31);
    ctx.fillStyle = "#fff3e0"; ctx.fill();
    ctx.fillStyle = "#e65100"; ctx.fillText(badge, W / 2, 440);
    if (!rows.length) {
      ctx.fillStyle = "#fff";
      wrap(ctx, "এই সপ্তাহে এখনো কেউ স্কোর করেনি — কুইজ খেলে প্রথম পোডিয়ামে উঠুন!",
        W / 2, 590, W - 340, 56, 3);
    } else {
      var slots = [{ i: 1, x: 300, y: 590, r: 62, col: "#b0bec5", pill: "#90a4ae" },
                   { i: 0, x: 540, y: 552, r: 74, col: "#ffc107", pill: "#ffb300" },
                   { i: 2, x: 780, y: 590, r: 62, col: "#ff7043", pill: "#f4511e" }];
      var u = currentUser();
      slots.forEach(function (s) {
        var r = rows[s.i]; if (!r) return;
        if (s.i === 0) {
          ctx.font = "64px sans-serif"; ctx.fillStyle = "#ffc107";
          ctx.fillText("👑", s.x, s.y - s.r - 18);
        }
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7);
        ctx.fillStyle = "#fff"; ctx.fill();
        ctx.lineWidth = 9; ctx.strokeStyle = s.col; ctx.stroke();
        ctx.fillStyle = "#0b2a52";
        ctx.font = "900 " + Math.round(s.r * 0.9) + "px 'Hind Siliguri',sans-serif";
        ctx.fillText(String(r.name || "ভ").trim().charAt(0) || "ভ", s.x, s.y + s.r * 0.34);
        ctx.beginPath(); ctx.arc(s.x + s.r - 6, s.y + s.r - 10, 26, 0, 7);
        ctx.fillStyle = s.col; ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "900 32px 'Hind Siliguri',sans-serif";
        ctx.fillText(bn(s.i + 1), s.x + s.r - 6, s.y + s.r + 2);
        if (u && r.uid === u.uid) {
          ctx.font = "800 27px 'Hind Siliguri',sans-serif";
          var yw = ctx.measureText("আপনার অবস্থান").width + 36;
          roundRect(ctx, s.x - yw / 2, s.y + s.r + 14, yw, 44, 22);
          ctx.fillStyle = "#fff"; ctx.fill();
          ctx.fillStyle = "#e65100"; ctx.fillText("আপনার অবস্থান", s.x, s.y + s.r + 45);
        }
        ctx.fillStyle = "#fff";
        fitFont(ctx, r.name, 250, 42, "800", "'Hind Siliguri',sans-serif");
        ctx.fillText(r.name, s.x, 730);
        var pill = bn(r.weekScore) + " পয়েন্ট";
        ctx.font = "900 34px 'Hind Siliguri',sans-serif";
        var pw = ctx.measureText(pill).width + 52;
        ctx.fillStyle = s.pill;
        roundRect(ctx, s.x - pw / 2, 740, pw, 52, 18); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(pill, s.x, 777);
      });
    }
    var y = 850;
    if (myRank) {
      roundRect(ctx, 104, y, W - 208, 76, 24);
      ctx.fillStyle = "#fff3e0"; ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = "#e65100";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText("আপনি", 140, y + 50);
      ctx.fillStyle = "#0b2a52";
      fitFont(ctx, cardName(), 430, 36, "800", "'Hind Siliguri',sans-serif");
      ctx.fillText(cardName(), 250, y + 50);
      ctx.textAlign = "right"; ctx.fillStyle = "#0d47a1";
      ctx.font = "800 34px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(myRank) + " নম্বর", W - 140, y + 50);
      y += 104;
    }
    rows.slice(3, myRank ? 5 : 6).forEach(function (r, i) {
      roundRect(ctx, 104, y, W - 208, 72, 22);
      ctx.fillStyle = "#eef4fc"; ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = "#f57c00";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(i + 4), 140, y + 48);
      ctx.fillStyle = "#0b2a52";
      fitFont(ctx, r.name, 520, 38, "800", "'Hind Siliguri',sans-serif");
      ctx.fillText(r.name, 205, y + 48);
      ctx.textAlign = "right"; ctx.fillStyle = "#0d47a1";
      ctx.font = "900 38px 'Hind Siliguri',sans-serif";
      ctx.fillText(bn(r.weekScore), W - 140, y + 48);
      y += 92;
    });
    ctx.textAlign = "center"; ctx.fillStyle = "#33506e";
    ctx.font = "700 34px 'Hind Siliguri',sans-serif";
    ctx.fillText("পরের রাউন্ড: " + fridayText, W / 2, 1128);
    lightFoot(ctx, W, H, "লিগে উঠুন, বন্ধুদের চ্যালেঞ্জ পাঠান — vromonargolpo.com");
  }
  function loadLeague() {
    if (!$("travel-quiz-league")) return;
    if (!window.VRGAuth || !window.VRGAuth.loadQuiz) {
      league.loaded = true; league.error = true; renderLeague(); return;
    }
    window.VRGAuth.loadQuiz().then(function (d) {
      league.loaded = true;
      if (!d) { league.error = true; }
      else {
        league.rows = d.leaderboard || [];
        league.mine = d.mine || null;
        league.history = d.history || [];
        league.error = !!d.boardError;
      }
      renderLeague();
    }).catch(function () {
      league.loaded = true; league.error = true; renderLeague();
    });
  }

  /* ---------- ৩. আমার ম্যাপ পোস্টার ---------- */
  var gradeVisited = [];
  try {
    var g0 = JSON.parse(localStorage.getItem("vrg-travel-grade") || "null");
    if (g0 && Array.isArray(g0.visited)) gradeVisited = g0.visited;
  } catch (e) {}
  function visitedDistrictSlugs() {
    var set = {};
    try {
      (JSON.parse(localStorage.getItem("vrg-visited-districts") || "[]") || [])
        .forEach(function (s) { if (typeof s === "string") set[s] = true; });
    } catch (e) {}
    gradeVisited.forEach(function (slug) {
      var p = GRADE_BY_SLUG[slug];
      if (p && DIST_SLUG[p.district]) set[DIST_SLUG[p.district]] = true;
    });
    var valid = {};
    (window.BD_DISTRICTS || []).forEach(function (d) { valid[d.slug] = true; });
    return Object.keys(set).filter(function (s) { return valid[s]; });
  }
  function drawMap(ctx, x, y, w, visited, fill, empty) {
    var D = window.BD_DISTRICTS || [], P = window.BD_PATHS || {};
    if (!D.length || !window.Path2D) return;
    var s = w / 460;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    D.forEach(function (d) {
      if (!P[d.slug]) return;
      var path = new Path2D(P[d.slug]);
      ctx.fillStyle = visited.indexOf(d.slug) >= 0 ? fill : empty;
      ctx.fill(path);
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = 1.6 / s;
      ctx.stroke(path);
    });
    ctx.restore();
  }
  function renderMapPoster() {
    if (!$("my-map-poster")) return;
    var visited = visitedDistrictSlugs();
    var pct = Math.round(visited.length / 64 * 100);
    var names = (window.BD_DISTRICTS || [])
      .filter(function (d) { return visited.indexOf(d.slug) >= 0; })
      .map(function (d) { return d.name; });
    $("f13MapResult").innerHTML =
      '<div class="f12-stats f13-stats3">' +
      '<div class="f12-stat"><b>' + bn(visited.length) + '/৬৪</b><span>জেলা ঘোরা</span></div>' +
      '<div class="f12-stat"><b>' + bn(pct) + '%</b><span>বাংলাদেশ সম্পন্ন</span></div>' +
      '<div class="f12-stat"><b>' + bn(64 - visited.length) + 'টি</b><span>বাকি জেলা</span></div></div>' +
      '<div class="f12-progress"><i style="width:' + pct + '%"></i></div>' +
      (visited.length
        ? '<div class="f12-list">' + names.slice(0, 24).map(function (n) {
            return '<span>📍 ' + esc(n) + '</span>';
          }).join("") + (names.length > 24
            ? '<span>+' + bn(names.length - 24) + ' জেলা</span>' : "") + '</div>'
        : '<p class="st-note">এখনো ঘোরা জেলা টিক নেই — <a href="' + root() +
          'profile">প্রোফাইলে</a> বা <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> টিক দিলেই ম্যাপ রঙিন হবে।</p>');
    var c = $("f13MapCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    lightShell(ctx, W, H, "আমার ম্যাপ পোস্টার", "ঘোরা জেলাগুলো রঙে ভরে নিজের ম্যাপ বানান");
    roundRect(ctx, 64, 330, W - 128, 860, 36);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.strokeStyle = "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
    var mw = 400, mh = mw * 652 / 460;
    var mx = (W - mw) / 2, my = 356;
    drawMap(ctx, mx, my, mw, visited, settings.mapColor, "#cfdff2");
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    ctx.shadowColor = "rgba(255,255,255,.9)"; ctx.shadowBlur = 8;
    [["রংপুর", 150, 118], ["সিলেট", 392, 218], ["ঢাকা", 248, 338],
     ["খুলনা", 168, 512], ["কক্সবাজার", 398, 612]].forEach(function (l) {
      ctx.fillText(l[0], mx + l[1] * mw / 460, my + l[2] * mw / 460);
    });
    ctx.shadowBlur = 0;
    var name = cardName();
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    var nw = Math.min(W - 260, ctx.measureText(name).width + 84);
    roundRect(ctx, (W - nw) / 2, my + mh - 6, nw, 72, 36);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.fillStyle = "#fff";
    fitFont(ctx, name, nw - 56, 38, "800", "'Hind Siliguri',sans-serif");
    ctx.fillText(name, W / 2, my + mh + 42);
    statBox(ctx, 104, 1020, 272, bn(visited.length) + "/৬৪", "জেলা ঘোরা", false);
    statBox(ctx, 404, 1020, 272, bn(pct) + "%", "বাংলাদেশ সম্পন্ন", false);
    statBox(ctx, 704, 1020, 272, bn(64 - visited.length) + "টি", "বাকি জেলা", false);
    lightFoot(ctx, W, H, "ম্যাপ পোস্টার ডাউনলোড করে শেয়ার করুন — vromonargolpo.com");
  }

  function renderAll() {
    safeInit("travel-mood-card", renderMood);
    safeInit("travel-quiz-league", renderLeague);
    safeInit("my-map-poster", renderMapPoster);
  }
  function applySettings() {
    if ($("f13Name")) $("f13Name").value = settings.name;
    if ($("f13MapName")) $("f13MapName").value = settings.name;
    if ($("f13MapColor")) $("f13MapColor").value = settings.mapColor;
  }

  /* ---------- ইভেন্ট ---------- */
  safeInit("travel-mood-card", function () {
  document.querySelectorAll(".f13-mood-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      settings.mood = btn.getAttribute("data-mood");
      settings.moodIndex = 0;
      saveSettings(); renderMood();
    });
  });
  $("f13MoodNext").addEventListener("click", function () {
    settings.moodIndex = (settings.moodIndex + 1) % 3;
    saveSettings(); renderMood();
  });
  $("f13Name").addEventListener("input", function () {
    settings.name = this.value.slice(0, 100);
    if ($("f13MapName")) $("f13MapName").value = settings.name;
    saveSettings(); drawMoodCanvas(); renderMapPoster();
  });
  if ($("f13MapName")) $("f13MapName").addEventListener("input", function () {
    settings.name = this.value.slice(0, 100);
    if ($("f13Name")) $("f13Name").value = settings.name;
    saveSettings(); drawMoodCanvas(); renderMapPoster();
  });
  if ($("f13MapColor")) $("f13MapColor").addEventListener("input", function () {
    settings.mapColor = this.value;
    saveSettings(); renderMapPoster();
  });
  $("f13MoodDownload").addEventListener("click", function () {
    drawMoodCanvas();
    downloadCanvas($("f13MoodCanvas"), "travel-mood-card.png", $("f13MoodStatus"));
  });
  $("f13MoodCaption").addEventListener("click", function () {
    var cur = moodPlace(); if (!cur) return;
    copyText(cur.mood.icon + " আজকের মুড: " + cur.mood.label + " — " + cur.place.name +
      ", " + cur.place.district + "। " + cur.mood.line + "।\n" +
      "নিজের মুড কার্ড বানান: https://vromonargolpo.com/smart-tools/travel-mood-card\n" +
      "#ভ্রমণআরগল্প #ভ্রমণমুড", $("f13MoodStatus"));
  });
  });
  safeInit("travel-quiz-league", function () {
  $("f13LeagueRefresh").addEventListener("click", function () {
    league.loaded = false; renderLeague(); loadLeague();
  });
  $("f13LeagueDownload").addEventListener("click", function () {
    renderLeague();
    downloadCanvas($("f13LeagueCanvas"), "travel-quiz-league.png", $("f13LeagueStatus"));
  });
  $("f13LeagueCaption").addEventListener("click", function () {
    copyText("🧠 ভ্রমণ কুইজ লিগ — এই সপ্তাহে পোডিয়ামে কে? কুইজ খেলে লিগে ওঠো!\n" +
      "https://vromonargolpo.com/smart-tools/travel-quiz-league\n" +
      "#ভ্রমণআরগল্প #ভ্রমণকুইজ", $("f13LeagueStatus"));
  });
  });
  safeInit("my-map-poster", function () {
  if ($("f13MapName") && !$("travel-mood-card"))
    $("f13MapName").addEventListener("input", function () {
      settings.name = this.value.slice(0, 100);
      saveSettings(); renderMapPoster();
    });
  if ($("f13MapColor") && !$("travel-mood-card"))
    $("f13MapColor").addEventListener("input", function () {
      settings.mapColor = this.value;
      saveSettings(); renderMapPoster();
    });
  $("f13MapDownload").addEventListener("click", function () {
    renderMapPoster();
    downloadCanvas($("f13MapCanvas"), "my-map-poster.png", $("f13MapStatus"));
  });
  $("f13MapCaption").addEventListener("click", function () {
    var visited = visitedDistrictSlugs();
    copyText("🗺️ আমার বাংলাদেশ ম্যাপ: " + bn(visited.length) + "/৬৪ জেলা ঘোরা (" +
      bn(Math.round(visited.length / 64 * 100)) + "%)!\n" +
      "নিজের ম্যাপ পোস্টার বানান: https://vromonargolpo.com/smart-tools/my-map-poster\n" +
      "#ভ্রমণআরগল্প #৬৪জেলা", $("f13MapStatus"));
  });

  });
  /* ---------- অ্যাকাউন্ট থেকে আসল তথ্য ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadTravelGrade) {
        jobs.push(window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && Array.isArray(g.visited) && g.visited.length) gradeVisited = g.visited;
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture13) {
        jobs.push(window.VRGAuth.loadFuture13().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applySettings(); renderAll(); loadLeague();
        var el = $("f13SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — মুড ও ম্যাপের সেটিং অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, applySettings);
  renderAll();
  safeInit("travel-quiz-league", loadLeague);
  safeInit(null, pullAccount);
})();


/* ==== js/future14-tools.js ==== */
/* Future14 — ভ্রমণ উইশলিস্ট, ছবি ক্যাপশন কার্ড, জেলা কুইজ।
   জায়গা/ছবি/ক্রেডিট সাইটের নিজের গাইড ডেটা থেকে, খরচ আনুমানিক।
   উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর লগইন থাকলে
   অ্যাকাউন্টে (future14Json), না থাকলে ব্রাউজারে সেভ থাকে।
   নিজের ছবি ফোনেই থাকে। কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("travel-wishlist") && !$("photo-caption-card") && !$("district-quiz")) return;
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
  var PLACES = ((window.SMART_TOOLS || {}).places || []).filter(function (p) {
    return p.district !== "বান্দরবান" && String(p.name).indexOf("সাজেক") < 0;
  });
  var WHERE = (window.WHERE_TODAY || {}).places || [];
  var BY_SLUG = {}, WHERE_BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  WHERE.forEach(function (p) {
    var slug = String(p.url || "").replace(/^posts\//, "");
    if (slug) WHERE_BY_SLUG[slug] = p;
  });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bnMoney(n) { return bn(Number(n || 0).toLocaleString("en-IN")); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaNow() { return new Date(Date.now() + 6 * 3600 * 1000); }
  function thisMonth() { return dhakaNow().toISOString().slice(0, 7); }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    if (!m) return "মাস ঠিক হয়নি";
    return MONTHS[Math.max(0, Math.min(11, +m[2] - 1))] + " " + bn(m[1]);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — ফেসবুকে পেস্ট করুন।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- সেভ (ব্রাউজার + অ্যাকাউন্ট) ---------- */
  var state = {
    wishlist: [],
    caption: { slug: "coxs-bazar-sea-beach", place: "", district: "", name: "",
               month: thisMonth(), idx: 0, seed: 0 },
    quiz: { best: 0, total: 0, correct: 0, bestStreak: 0 }
  };
  var accountName = "";
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.wishlist)) {
      state.wishlist = raw.wishlist.filter(function (w) {
        return w && BY_SLUG[w.slug];
      }).slice(0, 60).map(function (w) {
        return { slug: w.slug,
                 month: /^\d{4}-\d{2}$/.test(w.month || "") ? w.month : "",
                 budget: Math.max(0, Math.min(10000000, Math.round(Number(w.budget) || 0))),
                 done: w.done === true };
      });
    }
    if (raw.caption && typeof raw.caption === "object") {
      var c = raw.caption;
      if (BY_SLUG[c.slug]) state.caption.slug = c.slug;
      state.caption.place = String(c.place || "").slice(0, 100);
      state.caption.district = String(c.district || "").slice(0, 60);
      state.caption.name = String(c.name || "").slice(0, 100);
      if (/^\d{4}-\d{2}$/.test(c.month || "")) state.caption.month = c.month;
      state.caption.idx = Math.max(0, Math.min(20, Math.round(Number(c.idx) || 0)));
      state.caption.seed = Math.max(0, Math.min(9999, Math.round(Number(c.seed) || 0)));
    }
    if (raw.quiz && typeof raw.quiz === "object") {
      ["best", "total", "correct", "bestStreak"].forEach(function (k) {
        state.quiz[k] = Math.max(0, Math.min(1000000, Math.round(Number(raw.quiz[k]) || 0)));
      });
    }
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future14") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future14", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture14) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f14SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture14(json)
        .then(function (ok) {
          var el = $("f14SaveNote");
          if (el) el.textContent = ok
            ? "☁️ উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    if (state.caption.name.trim()) return state.caption.name.trim();
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ইমন";
  }

  /* ---------- ক্যানভাস সাহায্য ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawLogo(ctx, x, y, w) {
    if (!logoReady) return 0;
    var h = w * logoImg.naturalHeight / logoImg.naturalWidth;
    ctx.drawImage(logoImg, x, y, w, h);
    return h;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 22) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function lightShell(ctx, W, H, title, sub) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fff8ee"); g.addColorStop(1, "#e3eefb");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(13,71,161,.07)";
    [[90, 180, 170], [1010, 120, 210], [980, 1220, 190], [70, 1260, 150]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill();
    });
    drawLogo(ctx, 52, 34, 330);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#f57c00";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, title, W - 140, 76, "800", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 226);
    if (sub) {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(sub, W / 2, 284);
    }
  }
  function lightFoot(ctx, W, H, line) {
    ctx.textAlign = "center"; ctx.fillStyle = "#0d47a1";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প", W / 2, H - 76);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
    ctx.fillText(line || "নিজেরটা বানাতে আসুন — vromonargolpo.com", W / 2, H - 28);
  }
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  /* ---------- ১. ভ্রমণ উইশলিস্ট ---------- */
  function approxCost(slug) {
    var w = WHERE_BY_SLUG[slug];
    if (w && w.costMin) return { min: w.costMin, max: w.costMax || w.costMin };
    return null;
  }
  function wishCost(w) {
    if (w.budget) return { min: w.budget, max: w.budget, own: true };
    return approxCost(w.slug);
  }
  function renderWishlist() {
    var box = $("f14WishResult");
    if (!box) return;
    var list = state.wishlist;
    if (!list.length) {
      box.innerHTML = '<p class="st-note">এখনো কিছু যোগ হয়নি — উপরে জায়গা বেছে “উইশলিস্টে যোগ করুন” চাপুন। সাজেক বন্ধ ও বান্দরবানের নিষেধাজ্ঞার জায়গা তালিকায় রাখা হয়নি।</p>';
      drawWishCanvas();
      return;
    }
    var totalMin = 0, totalMax = 0, done = 0;
    var html = list.map(function (w, i) {
      var p = BY_SLUG[w.slug], c = wishCost(w);
      if (w.done) done++;
      else if (c) { totalMin += c.min; totalMax += c.max; }
      var cost = c
        ? (c.own ? "নিজের বাজেট ৳" + bnMoney(c.min)
                 : "আনুমানিক ৳" + bnMoney(c.min) + (c.max > c.min ? "–" + bnMoney(c.max) : ""))
        : "খরচ গাইডে দেখুন";
      return '<div class="f14-wish-item' + (w.done ? " f14-wish-done" : "") + '">' +
        (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : "") +
        '<div class="f14-wish-main"><b>' + esc(p.name) + '</b>' +
        '<span>📍 ' + esc(p.district) + " · 🗓️ " + esc(monthLabel(w.month)) + "</span>" +
        '<span class="f14-wish-cost">💰 ' + esc(cost) + "</span>" +
        (p.credit ? '<small>' + esc(p.credit) + "</small>" : "") + "</div>" +
        '<div class="f14-wish-actions">' +
        '<a class="st-btn" href="' + root() + "posts/" + esc(p.slug) + '">গাইড</a>' +
        '<button type="button" class="st-btn" data-wish-done="' + i + '">' +
          (w.done ? "↩️ বাকি" : "✅ ঘোরা হয়েছে") + "</button>" +
        '<button type="button" class="st-btn" data-wish-del="' + i + '" aria-label="মুছুন">🗑️</button>' +
        "</div></div>";
    }).join("");
    box.innerHTML =
      '<div class="f14-stats">' +
      "<div><b>" + bn(list.length) + "টি</b><span>মোট জায়গা</span></div>" +
      "<div><b>" + bn(done) + "টি</b><span>ঘোরা হয়েছে</span></div>" +
      "<div><b>৳" + bnMoney(totalMin) + (totalMax > totalMin ? "–" + bnMoney(totalMax) : "") +
      "</b><span>বাকিগুলোর আনুমানিক মোট</span></div></div>" + html +
      '<p class="st-note">খরচ সাইটের গাইডের আনুমানিক হিসাব (ঢাকা থেকে জনপ্রতি) — যাওয়ার আগে যাচাই করুন।</p>';
    box.querySelectorAll("[data-wish-done]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var w = state.wishlist[+btn.getAttribute("data-wish-done")];
        if (w) { w.done = !w.done; saveState(); renderWishlist(); }
      });
    });
    box.querySelectorAll("[data-wish-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.wishlist.splice(+btn.getAttribute("data-wish-del"), 1);
        saveState(); renderWishlist();
      });
    });
    drawWishCanvas();
  }
  function drawWishCanvas() {
    var canvas = $("f14WishCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = 1080, H = 1350;
    lightShell(ctx, W, H, "আমার ভ্রমণ উইশলিস্ট", "যেখানে যেতে চাই — মাস ও আনুমানিক খরচসহ");
    var list = state.wishlist.slice(0, 5);
    var y = 350;
    if (!list.length) {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 40px 'Hind Siliguri',sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("এখনো জায়গা যোগ হয়নি", W / 2, 640);
    }
    list.forEach(function (w, i) {
      var p = BY_SLUG[w.slug], c = wishCost(w);
      roundRect(ctx, 80, y, W - 160, 140, 28);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(150, y + 70, 36, 0, 7);
      ctx.fillStyle = w.done ? "#2e7d32" : "#f57c00"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = "900 40px 'Hind Siliguri',sans-serif";
      ctx.fillText(w.done ? "✓" : bn(i + 1), 150, y + 84);
      ctx.textAlign = "left"; ctx.fillStyle = "#0b2a52";
      fitFont(ctx, p.name, W - 430, 44, "800", "'Noto Serif Bengali',serif");
      ctx.fillText(p.name, 215, y + 62);
      ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
      ctx.fillText(p.district + " · " + monthLabel(w.month), 215, y + 112);
      ctx.textAlign = "right"; ctx.fillStyle = "#e65100";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(c ? "৳" + bnMoney(c.min) + (c.max > c.min ? "+" : "") : "গাইডে", W - 115, y + 84);
      y += 162;
    });
    if (state.wishlist.length > 5) {
      ctx.textAlign = "center"; ctx.fillStyle = "#607d9b";
      ctx.font = "700 34px 'Hind Siliguri',sans-serif";
      ctx.fillText("আরও " + bn(state.wishlist.length - 5) + "টি জায়গা তালিকায় আছে", W / 2, y + 20);
    }
    lightFoot(ctx, W, H, "নিজের উইশলিস্ট বানাতে আসুন — vromonargolpo.com");
  }

  /* ---------- ২. ছবি ক্যাপশন কার্ড ---------- */
  var captionImg = null, captionImgKey = "";
  function captionPlace() {
    var p = BY_SLUG[state.caption.slug] || PLACES[0] || {};
    return {
      place: state.caption.place.trim() || p.name || "বাংলাদেশ",
      district: state.caption.district.trim() || p.district || "",
      img: p.img || "", credit: p.credit || "", slug: p.slug || ""
    };
  }
  function captionOptions() {
    var c = captionPlace(), place = c.place;
    var all = [
      place + " — মনটা আজ এখানেই রয়ে গেল।",
      "কিছু জায়গা ছবিতে নয়, মনে থেকে যায় — " + place + "।",
      place + "র হাওয়ায় আজ অন্যরকম শান্তি।",
      "আবার আসব — " + place + ", কথা দিলাম।",
      "ভ্রমণ মানে শুধু জায়গা নয়, গল্প জমানো — " + place + "।",
      place + " দেখে বুঝলাম, বাংলাদেশ কত সুন্দর!",
      "একটা দিন, একটা জায়গা, অনেক স্মৃতি — " + place + "।",
      place + " — যেখানে সময়টা ধীরে চলে।",
      "ছবিটা ছোট, স্মৃতিটা বড় — " + place + "।",
      "মন খারাপের ওষুধ? " + place + " ঘুরে আসা।",
      place + "র প্রতিটা কোণে নতুন গল্প।",
      "বাংলাদেশের বুকে আরেকটা ভালোবাসা — " + place + "।"
    ];
    var out = [];
    for (var i = 0; i < 3; i++) out.push(all[(state.caption.seed + i * 4) % all.length]);
    return out;
  }
  function captionHashtags() {
    var c = captionPlace();
    var tags = ["#ভ্রমণআরগল্প", "#বাংলাদেশভ্রমণ"];
    var placeTag = "#" + c.place.replace(/[\s\-–—,।]+/g, "");
    if (placeTag.length > 2) tags.push(placeTag);
    if (c.district) tags.push("#" + c.district.replace(/[\s\-–—,।]+/g, ""));
    tags.push("#travelbangladesh");
    return tags.filter(function (t, i) { return tags.indexOf(t) === i; });
  }
  function chosenCaption() {
    var opts = captionOptions();
    return opts[Math.min(state.caption.idx, opts.length - 1)] || opts[0];
  }
  function renderCaption() {
    var box = $("f14CaptionResult");
    if (!box) return;
    var opts = captionOptions();
    box.innerHTML =
      '<p class="f14-caption-label">পছন্দের ক্যাপশন বাছুন' +
      '<button type="button" class="st-btn f14-new-caption" id="f14CaptionNew">🔀 নতুন ক্যাপশন</button></p>' +
      opts.map(function (text, i) {
        var on = i === Math.min(state.caption.idx, opts.length - 1);
        return '<button type="button" class="f14-caption-opt' + (on ? " f14-caption-on" : "") +
          '" data-caption-idx="' + i + '" aria-pressed="' + on + '">' +
          "<span>" + esc(text) + "</span>" + (on ? "<b>✓</b>" : "") + "</button>";
      }).join("") +
      '<div class="f14-hashtags">' +
      captionHashtags().map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") +
      "</div>";
    box.querySelectorAll("[data-caption-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.caption.idx = +btn.getAttribute("data-caption-idx");
        saveState(); renderCaption();
      });
    });
    $("f14CaptionNew").addEventListener("click", function () {
      state.caption.seed = (state.caption.seed + 1) % 12;
      state.caption.idx = 0;
      saveState(); renderCaption();
    });
    loadCaptionImage();
  }
  function loadCaptionImage() {
    if (captionImg && captionImgKey === "upload") { drawCaptionCanvas(); return; }
    var c = captionPlace();
    var src = c.img || (root() + "images/home-cover.jpg");
    if (captionImgKey === src && captionImg) { drawCaptionCanvas(); return; }
    captionImgKey = src;
    var img = new Image();
    if (/^https?:/.test(src)) img.crossOrigin = "anonymous";
    img.onload = function () { captionImg = img; drawCaptionCanvas(); };
    img.onerror = function () {
      if (src.indexOf("home-cover") < 0) {
        captionImgKey = "";
        var fb = new Image();
        fb.onload = function () { captionImg = fb; captionImgKey = "fallback"; drawCaptionCanvas(); };
        fb.src = root() + "images/home-cover.jpg";
      } else drawCaptionCanvas();
    };
    img.src = src;
    drawCaptionCanvas();
  }
  function drawCaptionCanvas() {
    var canvas = $("f14CaptionCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = 1080, H = 1350;
    var c = captionPlace();
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#42a5f5"); g.addColorStop(1, "#0d47a1");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (captionImg) coverDraw(ctx, captionImg, 0, 0, W, H);
    g = ctx.createLinearGradient(0, H * 0.42, 0, H);
    g.addColorStop(0, "rgba(4,24,54,0)");
    g.addColorStop(0.55, "rgba(4,24,54,.55)");
    g.addColorStop(1, "rgba(4,24,54,.94)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, "rgba(255,255,255,.88)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 300);
    drawLogo(ctx, 52, 34, 330);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#f57c00";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
    // লোকেশন ও তারিখের পিল
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var loc = "📍 " + c.place;
    var lw = Math.min(W - 420, ctx.measureText(loc).width + 56);
    roundRect(ctx, 52, 196, lw, 68, 34);
    ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.fill();
    ctx.fillStyle = "#0b2a52"; ctx.textAlign = "center";
    fitFont(ctx, loc, lw - 40, 36, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(loc, 52 + lw / 2, 242);
    var date = monthLabel(state.caption.month);
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var dw = ctx.measureText(date).width + 56;
    roundRect(ctx, W - 52 - dw, 196, dw, 68, 34);
    ctx.fillStyle = "rgba(6,32,74,.88)"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(date, W - 52 - dw / 2, 242);
    // ক্যাপশন
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 16;
    fitFont(ctx, chosenCaption(), W - 170, 64, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, chosenCaption(), W / 2, H - 330, W - 170, 86, 3);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 6);
    ctx.quadraticCurveTo(W / 2, y + 28, W / 2 + 90, y + 6); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#ffe0b2";
    ctx.font = "800 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(c.place + (c.district ? ", " + c.district : "") + " | ছবি: " + cardName(),
      W / 2, y + 82);
    ctx.fillStyle = "#fff"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প · vromonargolpo.com", W / 2, H - 44);
  }

  /* ---------- ৩. জেলা কুইজ ---------- */
  var quiz = { round: 0, score: 0, streak: 0, current: null, options: [],
               answered: false, used: {} };
  function quizPool() {
    return PLACES.filter(function (p) { return p.img && p.district; });
  }
  function newQuizQuestion() {
    if (!$("district-quiz")) return;
    var pool = quizPool().filter(function (p) { return !quiz.used[p.slug]; });
    if (!pool.length) { quiz.used = {}; pool = quizPool(); }
    if (!pool.length) return;
    var place = pool[Math.floor(Math.random() * pool.length)];
    quiz.used[place.slug] = true;
    var districts = [];
    PLACES.forEach(function (p) {
      if (p.district !== place.district && districts.indexOf(p.district) < 0)
        districts.push(p.district);
    });
    var sameDiv = shuffle(districts.filter(function (d) {
      return PLACES.some(function (p) { return p.district === d && p.division === place.division; });
    }));
    var others = shuffle(districts.filter(function (d) { return sameDiv.indexOf(d) < 0; }));
    var wrong = sameDiv.slice(0, 2).concat(others).slice(0, 3);
    quiz.current = place;
    quiz.options = shuffle([place.district].concat(wrong));
    quiz.answered = false;
    renderQuiz();
  }
  function renderQuiz() {
    var box = $("f14QuizResult");
    if (!box || !quiz.current) return;
    var p = quiz.current;
    box.innerHTML =
      '<div class="f14-stats">' +
      "<div><b>" + bn(Math.min(quiz.round + 1, 10)) + "/১০</b><span>প্রশ্ন</span></div>" +
      "<div><b>" + bn(quiz.score) + "</b><span>এই রাউন্ডে সঠিক</span></div>" +
      "<div><b>🔥 " + bn(quiz.streak) + "</b><span>ধারা · সেরা স্কোর " + bn(state.quiz.best) + "/১০</span></div></div>" +
      '<figure class="f14-quiz-figure"><img src="' + esc(p.img) +
      '" alt="জেলা কুইজের ছবি — কোন জেলার জায়গা?" loading="lazy">' +
      (p.credit ? "<figcaption>" + esc(p.credit) + "</figcaption>" : "") + "</figure>" +
      '<p class="f14-quiz-q">ছবির জায়গাটি কোন জেলায়?</p>' +
      '<div class="f14-quiz-options">' +
      quiz.options.map(function (d, i) {
        return '<button type="button" class="f14-quiz-opt" data-quiz-opt="' + i + '">' +
          esc(["ক", "খ", "গ", "ঘ"][i] + ". " + d) + "</button>";
      }).join("") + "</div>" +
      '<div id="f14QuizAnswer" aria-live="polite"></div>';
    box.querySelectorAll("[data-quiz-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        answerQuiz(quiz.options[+btn.getAttribute("data-quiz-opt")], btn);
      });
    });
    drawQuizCanvas();
  }
  function answerQuiz(choice, btn) {
    if (quiz.answered || !quiz.current) return;
    quiz.answered = true;
    var p = quiz.current, right = choice === p.district;
    quiz.round++;
    state.quiz.total++;
    if (right) {
      quiz.score++; quiz.streak++; state.quiz.correct++;
      if (quiz.streak > state.quiz.bestStreak) state.quiz.bestStreak = quiz.streak;
    } else quiz.streak = 0;
    if (quiz.round >= 10 && quiz.score > state.quiz.best) state.quiz.best = quiz.score;
    saveState();
    var box = $("f14QuizResult");
    box.querySelectorAll("[data-quiz-opt]").forEach(function (b, i) {
      b.disabled = true;
      if (quiz.options[i] === p.district) b.classList.add("f14-quiz-right");
      else if (b === btn) b.classList.add("f14-quiz-wrong");
    });
    var finished = quiz.round >= 10;
    $("f14QuizAnswer").innerHTML =
      '<p class="f14-quiz-note">' + (right ? "✅ ঠিক হয়েছে! " : "❌ হয়নি। ") +
      "ছবিটি <b>" + esc(p.name) + "</b>, " + esc(p.district) + " জেলা। " +
      '<a href="' + root() + "posts/" + esc(p.slug) + '">গাইড পড়ুন →</a></p>' +
      (finished
        ? '<p class="f14-quiz-note">🏆 রাউন্ড শেষ — ১০টিতে <b>' + bn(quiz.score) +
          "টি</b> সঠিক। সেরা স্কোর " + bn(state.quiz.best) + "/১০।</p>"
        : "") +
      '<div class="st-actions"><button type="button" class="st-btn st-btn-main" id="f14QuizNext">' +
      (finished ? "🔁 আবার খেলুন" : "➡️ পরের প্রশ্ন") + "</button></div>";
    $("f14QuizNext").addEventListener("click", function () {
      if (quiz.round >= 10) { quiz.round = 0; quiz.score = 0; quiz.streak = 0; }
      newQuizQuestion();
    });
    drawQuizCanvas();
  }
  function drawQuizCanvas() {
    var canvas = $("f14QuizCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = 1080, H = 1350;
    lightShell(ctx, W, H, "জেলা কুইজ", "ছবি দেখে জেলা চিনুন — ১০ প্রশ্নের রাউন্ড");
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b2a52";
    ctx.font = "900 150px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(quiz.score) + "/১০", W / 2, 560);
    ctx.fillStyle = "#607d9b"; ctx.font = "800 42px 'Hind Siliguri',sans-serif";
    ctx.fillText(quiz.round >= 10 ? "এই রাউন্ডের স্কোর" : "এখন পর্যন্ত সঠিক", W / 2, 640);
    roundRect(ctx, 180, 720, W - 360, 34, 17);
    ctx.fillStyle = "#d7e6f7"; ctx.fill();
    if (quiz.score > 0) {
      roundRect(ctx, 180, 720, (W - 360) * quiz.score / 10, 34, 17);
      ctx.fillStyle = "#f57c00"; ctx.fill();
    }
    ctx.fillStyle = "#0b2a52"; ctx.font = "800 44px 'Hind Siliguri',sans-serif";
    ctx.fillText("সেরা স্কোর " + bn(state.quiz.best) + "/১০ · সেরা ধারা 🔥 " +
      bn(state.quiz.bestStreak), W / 2, 860);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 38px 'Hind Siliguri',sans-serif";
    ctx.fillText(cardName() + " · মোট " + bn(state.quiz.total) + "টি প্রশ্ন খেলেছেন", W / 2, 940);
    lightFoot(ctx, W, H, "নিজের স্কোর জানতে আসুন — vromonargolpo.com");
  }

  /* ---------- ফর্ম সাজানো ও ইভেন্ট ---------- */
  function fillPlaceSelect(sel, selected) {
    if (!sel) return;
    sel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '"' +
        (p.slug === selected ? " selected" : "") + ">" +
        esc(p.name + " (" + p.district + ")") + "</option>";
    }).join("");
  }
  function applyState() {
    fillPlaceSelect($("f14CaptionSlug"), state.caption.slug);
    if ($("f14CaptionPlace")) $("f14CaptionPlace").value = state.caption.place;
    if ($("f14CaptionDistrict")) $("f14CaptionDistrict").value = state.caption.district;
    if ($("f14CaptionName")) $("f14CaptionName").value = state.caption.name;
    if ($("f14CaptionMonth")) $("f14CaptionMonth").value = state.caption.month;
  }
  function renderAll() {
    safeInit("travel-wishlist", renderWishlist);
    safeInit("photo-caption-card", renderCaption);
    safeInit("district-quiz", drawQuizCanvas);
  }

  safeInit("travel-wishlist", function () {
    fillPlaceSelect($("f14WishSlug"), "coxs-bazar-sea-beach");
    if ($("f14WishMonth")) $("f14WishMonth").value = thisMonth();
  });
  safeInit(null, applyState);
  renderAll();
  safeInit("district-quiz", newQuizQuestion);

  safeInit("travel-wishlist", function () {
  $("f14WishAdd").addEventListener("click", function () {
    var slug = $("f14WishSlug").value;
    var status = $("f14WishStatus");
    if (!BY_SLUG[slug]) return;
    if (state.wishlist.some(function (w) { return w.slug === slug && !w.done; })) {
      status.textContent = "ℹ️ এই জায়গা ইতিমধ্যে উইশলিস্টে আছে।";
      return;
    }
    state.wishlist.push({
      slug: slug,
      month: $("f14WishMonth").value || "",
      budget: Math.max(0, Math.round(Number($("f14WishBudget").value) || 0)),
      done: false
    });
    saveState(); renderWishlist();
    status.textContent = "✅ " + BY_SLUG[slug].name + " উইশলিস্টে যোগ হয়েছে।";
  });
  $("f14WishDownload").addEventListener("click", function () {
    drawWishCanvas();
    downloadCanvas($("f14WishCanvas"), "travel-wishlist.png", $("f14WishStatus"));
  });
  $("f14WishCaption").addEventListener("click", function () {
    var lines = state.wishlist.map(function (w, i) {
      var p = BY_SLUG[w.slug], c = wishCost(w);
      return bn(i + 1) + ". " + p.name + " (" + p.district + ") — " +
        monthLabel(w.month) + (c ? ", আনুমানিক ৳" + bnMoney(c.min) : "") +
        (w.done ? " ✅" : "");
    });
    copyText("🧳 আমার ভ্রমণ উইশলিস্ট\n" + (lines.join("\n") || "এখনো খালি") +
      "\nনিজেরটা বানান: https://vromonargolpo.com/smart-tools/travel-wishlist\n" +
      "#ভ্রমণআরগল্প #উইশলিস্ট", $("f14WishStatus"));
  });

  });
  safeInit("photo-caption-card", function () {
  $("f14CaptionSlug").addEventListener("change", function () {
    state.caption.slug = this.value;
    state.caption.place = ""; state.caption.district = "";
    if ($("f14CaptionPlace")) $("f14CaptionPlace").value = "";
    if ($("f14CaptionDistrict")) $("f14CaptionDistrict").value = "";
    if (captionImgKey !== "upload") { captionImg = null; captionImgKey = ""; }
    saveState(); renderCaption();
  });
  [["f14CaptionPlace", "place"], ["f14CaptionDistrict", "district"],
   ["f14CaptionName", "name"], ["f14CaptionMonth", "month"]].forEach(function (pair) {
    var el = $(pair[0]);
    if (!el) return;
    el.addEventListener("input", function () {
      state.caption[pair[1]] = this.value.slice(0, 100);
      saveState(); renderCaption();
    });
  });
  $("f14CaptionUpload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      captionImg = img; captionImgKey = "upload";
      drawCaptionCanvas();
      $("f14CaptionStatus").textContent = "📸 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।";
    };
    img.onerror = function () {
      $("f14CaptionStatus").textContent = "⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।";
    };
    img.src = url;
  });
  $("f14CaptionDownload").addEventListener("click", function () {
    drawCaptionCanvas();
    downloadCanvas($("f14CaptionCanvas"), "photo-caption-card.png", $("f14CaptionStatus"));
  });
  $("f14CaptionCopy").addEventListener("click", function () {
    copyText(chosenCaption() + "\n" + captionHashtags().join(" ") +
      "\nhttps://vromonargolpo.com/smart-tools/photo-caption-card",
      $("f14CaptionStatus"));
  });

  });
  safeInit("district-quiz", function () {
  $("f14QuizDownload").addEventListener("click", function () {
    drawQuizCanvas();
    downloadCanvas($("f14QuizCanvas"), "district-quiz-score.png", $("f14QuizStatus"));
  });
  $("f14QuizCaption").addEventListener("click", function () {
    copyText("🧠 জেলা কুইজে আমার স্কোর " + bn(quiz.score) + "/১০! ছবি দেখে জেলা চিনতে পারো?\n" +
      "https://vromonargolpo.com/smart-tools/district-quiz\n#ভ্রমণআরগল্প #জেলাকুইজ",
      $("f14QuizStatus"));
  });

  });
  /* ---------- অ্যাকাউন্ট থেকে আসল তথ্য ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadFuture14) {
        jobs.push(window.VRGAuth.loadFuture14().then(function (json) {
          if (json) { try { cleanState(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applyState(); renderAll();
        var el = $("f14SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — উইশলিস্ট, ক্যাপশনের সেটিং ও জেলা কুইজের স্কোর অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }
  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, pullAccount);
})();


/* ==== js/future15-tools.js ==== */
/* Future15 — ভ্রমণ প্যাকিং লিস্ট ও আমার ট্রিপ কার্ড।
   স্টিকার ইচ্ছাকৃতভাবে যোগ করা হয়নি। প্যাকিংয়ের টিক ও ট্রিপ কার্ডের
   লেখা লগইন থাকলে অ্যাকাউন্টে (future15Json), না থাকলে ব্রাউজারে সেভ।
   নিজের ছবি ফোনেই থাকে; কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("packing-list") && !$("my-trip-card")) return;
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
  var PLACES = ((window.SMART_TOOLS || {}).places || []).filter(function (p) {
    return p.district !== "বান্দরবান" && String(p.name).indexOf("সাজেক") < 0;
  });
  var WHERE = (window.WHERE_TODAY || {}).places || [];
  var BY_SLUG = {}, WHERE_BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  WHERE.forEach(function (p) {
    var slug = String(p.url || "").replace(/^posts\//, "");
    if (slug) WHERE_BY_SLUG[slug] = p;
  });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bnMoney(n) { return bn(Number(n || 0).toLocaleString("en-IN")); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function dateLabel(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || "");
    if (!m) return "তারিখ ঠিক হয়নি";
    return bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, +m[2] - 1))] + " " + bn(m[1]);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }

  var PACKS = {
    sea: { label: "🌊 সমুদ্র", items: [
      ["ticket", "🎟️", "টিকিট ও পরিচয়পত্র"], ["clothes", "👕", "হালকা পোশাক ও বাড়তি জামা"],
      ["swim", "🩳", "গোসলের পোশাক"], ["towel", "🧺", "তোয়ালে ও পলিব্যাগ"],
      ["sunscreen", "🧴", "সানস্ক্রিন ও ময়েশ্চারাইজার"], ["sunglass", "🕶️", "সানগ্লাস ও টুপি"],
      ["sandal", "🩴", "স্যান্ডেল"], ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"],
      ["medicine", "💊", "প্রয়োজনীয় ওষুধ"], ["water", "💧", "পানির বোতল"],
      ["cash", "💵", "নগদ টাকা ও কার্ড"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]},
    hill: { label: "⛰️ পাহাড়", items: [
      ["ticket", "🎟️", "টিকিট ও পরিচয়পত্র"], ["shoe", "🥾", "হাঁটার জুতা"],
      ["jacket", "🧥", "হালকা জ্যাকেট"], ["raincoat", "☂️", "রেইনকোট / ছাতা"],
      ["torch", "🔦", "টর্চলাইট"], ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"],
      ["medicine", "💊", "প্রয়োজনীয় ওষুধ"], ["water", "💧", "পানির বোতল"],
      ["snack", "🍪", "শুকনো খাবার"], ["cash", "💵", "নগদ টাকা"],
      ["bag", "🎒", "ছোট ব্যাকপ্যাক"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]},
    city: { label: "🏙️ শহর", items: [
      ["ticket", "🎟️", "টিকিট ও পরিচয়পত্র"], ["clothes", "👕", "পরিষ্কার পোশাক"],
      ["shoe", "👟", "আরামদায়ক জুতা"], ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"],
      ["headphone", "🎧", "হেডফোন"], ["medicine", "💊", "প্রয়োজনীয় ওষুধ"],
      ["water", "💧", "পানির বোতল"], ["cash", "💵", "নগদ টাকা ও কার্ড"],
      ["umbrella", "☂️", "ছাতা"], ["toiletries", "🪥", "টুথব্রাশ ও প্রসাধনী"],
      ["bag", "👜", "ছোট ব্যাগ"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]},
    family: { label: "👨‍👩‍👧‍👦 পরিবার", items: [
      ["ticket", "🎟️", "সবার টিকিট ও পরিচয়পত্র"], ["clothes", "👕", "সবার বাড়তি পোশাক"],
      ["child", "🧸", "বাচ্চার প্রয়োজনীয় জিনিস"], ["medicine", "💊", "ওষুধ ও ফার্স্ট এইড"],
      ["snack", "🍪", "শুকনো খাবার"], ["water", "💧", "পানির বোতল"],
      ["charger", "🔌", "চার্জার ও পাওয়ার ব্যাংক"], ["towel", "🧺", "তোয়ালে ও টিস্যু"],
      ["cash", "💵", "নগদ টাকা ও কার্ড"], ["umbrella", "☂️", "ছাতা / রেইনকোট"],
      ["bag", "🎒", "ছোট ব্যাকপ্যাক"], ["camera", "📸", "ক্যামেরা / ফোনের জায়গা খালি"]
    ]}
  };

  var state = {
    packing: { type: "sea", checked: {}, custom: [] },
    trip: { slug: "coxs-bazar-sea-beach", from: "ঢাকা", to: "", date: dhakaToday(),
            people: "", budget: 0, name: "", note: "" }
  };
  var accountName = "";
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (raw.packing && typeof raw.packing === "object") {
      if (PACKS[raw.packing.type]) state.packing.type = raw.packing.type;
      state.packing.checked = {};
      if (raw.packing.checked && typeof raw.packing.checked === "object") {
        Object.keys(raw.packing.checked).slice(0, 200).forEach(function (k) {
          if (/^[a-z0-9_-]{1,80}$/i.test(k) && raw.packing.checked[k] === true) {
            state.packing.checked[k] = true;
          }
        });
      }
      state.packing.custom = (Array.isArray(raw.packing.custom) ? raw.packing.custom : [])
        .slice(0, 40).map(function (x, i) {
          return { id: "custom-" + i + "-" + String((x && x.id) || i).replace(/[^a-z0-9-]/gi, "").slice(0, 30),
                   label: String((x && x.label) || "").trim().slice(0, 80) };
        }).filter(function (x) { return x.label; });
    }
    if (raw.trip && typeof raw.trip === "object") {
      var t = raw.trip;
      if (BY_SLUG[t.slug]) state.trip.slug = t.slug;
      state.trip.from = String(t.from || "ঢাকা").slice(0, 80);
      state.trip.to = String(t.to || "").slice(0, 100);
      if (/^\d{4}-\d{2}-\d{2}$/.test(t.date || "")) state.trip.date = t.date;
      state.trip.people = String(t.people || "").slice(0, 140);
      state.trip.budget = Math.max(0, Math.min(10000000, Math.round(Number(t.budget) || 0)));
      state.trip.name = String(t.name || "").slice(0, 100);
      state.trip.note = String(t.note || "").slice(0, 160);
    }
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future15") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future15", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture15) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f15SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture15(json)
        .then(function (ok) {
          var el = $("f15SaveNote");
          if (el) el.textContent = ok
            ? "☁️ প্যাকিংয়ের টিক ও ট্রিপ কার্ডের লেখা আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    if (state.trip.name.trim()) return state.trip.name.trim();
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ইমন";
  }

  /* ---------- ক্যানভাস ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawLogo(ctx, x, y, w) {
    if (!logoReady) return 0;
    var h = w * logoImg.naturalHeight / logoImg.naturalWidth;
    ctx.drawImage(logoImg, x, y, w, h);
    return h;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 22) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function brandTop(ctx, W, dark) {
    drawLogo(ctx, 52, 34, 330);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = dark ? "#ffffff" : "#0d47a1";
    ctx.shadowColor = dark ? "rgba(0,0,0,.45)" : "transparent";
    ctx.shadowBlur = dark ? 10 : 0;
    ctx.fillText(a, W - 52 - wa - wb, 92);
    ctx.fillStyle = "#ffb74d";
    ctx.fillText(b, W - 52 - wb, 92);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 112);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 130, W - 52, 112); ctx.stroke();
  }
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  /* ---------- ১. প্যাকিং লিস্ট ---------- */
  function packItems() {
    var base = PACKS[state.packing.type].items.map(function (x) {
      return { id: state.packing.type + "-" + x[0], icon: x[1], label: x[2] };
    });
    return base.concat(state.packing.custom.map(function (x) {
      return { id: x.id, icon: "➕", label: x.label, custom: true };
    }));
  }
  function packProgress() {
    var items = packItems();
    var done = items.filter(function (x) { return state.packing.checked[x.id]; }).length;
    return { done: done, total: items.length,
             pct: items.length ? Math.round(done * 100 / items.length) : 0 };
  }
  function renderPacking() {
    var box = $("f15PackResult");
    if (!box) return;
    var p = packProgress();
    var buttons = Object.keys(PACKS).map(function (key) {
      return '<button type="button" class="f15-type-btn' +
        (key === state.packing.type ? " f15-type-on" : "") +
        '" data-pack-type="' + key + '" aria-pressed="' + (key === state.packing.type) + '">' +
        esc(PACKS[key].label) + "</button>";
    }).join("");
    var items = packItems().map(function (x) {
      var on = !!state.packing.checked[x.id];
      return '<label class="f15-pack-item' + (on ? " f15-pack-done" : "") + '">' +
        '<input type="checkbox" data-pack-id="' + esc(x.id) + '"' + (on ? " checked" : "") + ">" +
        '<span class="f15-pack-icon" aria-hidden="true">' + x.icon + "</span>" +
        "<span>" + esc(x.label) + "</span>" +
        (x.custom ? '<button type="button" class="f15-pack-del" data-pack-del="' +
          esc(x.id) + '" aria-label="মুছুন">✕</button>' : "") +
        "</label>";
    }).join("");
    box.innerHTML =
      '<div class="f15-type-btns" role="group" aria-label="ভ্রমণের ধরন বাছুন">' + buttons + "</div>" +
      '<div class="f15-progress-head"><b>গোছানো হয়েছে ' + bn(p.done) + "/" + bn(p.total) +
      '</b><span>' + bn(p.pct) + "%</span></div>" +
      '<div class="f15-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
      p.pct + '"><span style="width:' + p.pct + '%"></span></div>' +
      (p.pct === 100 ? '<p class="f15-ready">🎉 সব গোছানো শেষ — এবার রওনা!</p>' : "") +
      '<div class="f15-pack-grid">' + items + "</div>";
    box.querySelectorAll("[data-pack-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.packing.type = btn.getAttribute("data-pack-type");
        saveState(); renderPacking();
      });
    });
    box.querySelectorAll("[data-pack-id]").forEach(function (input) {
      input.addEventListener("change", function () {
        var id = input.getAttribute("data-pack-id");
        if (input.checked) state.packing.checked[id] = true;
        else delete state.packing.checked[id];
        saveState(); renderPacking();
      });
    });
    box.querySelectorAll("[data-pack-del]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        var id = btn.getAttribute("data-pack-del");
        state.packing.custom = state.packing.custom.filter(function (x) { return x.id !== id; });
        delete state.packing.checked[id];
        saveState(); renderPacking();
      });
    });
    drawPackingCanvas();
  }
  function drawPackingCanvas() {
    var canvas = $("f15PackCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fff8ee"); g.addColorStop(1, "#e3eefb");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    brandTop(ctx, W, false);
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "800 76px 'Noto Serif Bengali',serif";
    ctx.fillText("ভ্রমণ প্যাকিং লিস্ট", W / 2, 226);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 38px 'Hind Siliguri',sans-serif";
    ctx.fillText(PACKS[state.packing.type].label + " ভ্রমণের জন্য", W / 2, 284);
    var p = packProgress();
    ctx.fillStyle = "#ffffff"; roundRect(ctx, 90, 330, W - 180, 150, 34); ctx.fill();
    ctx.strokeStyle = "#c9dcf2"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#0b2a52"; ctx.font = "900 54px 'Hind Siliguri',sans-serif";
    ctx.fillText("গোছানো " + bn(p.done) + "/" + bn(p.total) + " · " + bn(p.pct) + "%", W / 2, 405);
    ctx.fillStyle = "#dbe9f8"; roundRect(ctx, 150, 432, W - 300, 22, 11); ctx.fill();
    if (p.pct) {
      ctx.fillStyle = "#f57c00";
      roundRect(ctx, 150, 432, Math.max(22, (W - 300) * p.pct / 100), 22, 11); ctx.fill();
    }
    var items = packItems().slice(0, 12), y = 560;
    ctx.textAlign = "left";
    items.forEach(function (x, i) {
      var col = i % 2, row = Math.floor(i / 2);
      var xx = col ? 560 : 100, yy = y + row * 88;
      var on = !!state.packing.checked[x.id];
      ctx.fillStyle = on ? "#e8f5e9" : "#ffffff";
      roundRect(ctx, xx, yy - 48, 420, 68, 20); ctx.fill();
      ctx.strokeStyle = on ? "#81c784" : "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = on ? "#2e7d32" : "#0b2a52";
      ctx.font = "800 32px 'Hind Siliguri',sans-serif";
      var label = (on ? "✓ " : "○ ") + x.label;
      fitFont(ctx, label, 380, 32, "800", "'Hind Siliguri',sans-serif");
      ctx.fillText(label, xx + 22, yy - 4);
    });
    ctx.textAlign = "center"; ctx.fillStyle = "#0d47a1";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ আর গল্প", W / 2, H - 76);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 33px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের লিস্ট বানান — vromonargolpo.com", W / 2, H - 28);
  }

  /* ---------- ২. আমার ট্রিপ কার্ড ---------- */
  var tripImg = null, tripImgKey = "";
  function tripPlace() { return BY_SLUG[state.trip.slug] || PLACES[0] || {}; }
  function tripCost() {
    if (state.trip.budget) return { text: "৳" + bnMoney(state.trip.budget), own: true };
    var w = WHERE_BY_SLUG[state.trip.slug];
    if (w && w.costMin) {
      return { text: "আনুমানিক ৳" + bnMoney(w.costMin) +
        (w.costMax && w.costMax !== w.costMin ? "–" + bnMoney(w.costMax) : "") };
    }
    return { text: "খরচ পরে ঠিক হবে" };
  }
  function renderTrip() {
    if (!$("my-trip-card")) return;
    var p = tripPlace(), box = $("f15TripResult");
    if (box) {
      box.innerHTML = '<div class="f15-trip-summary"><b>' +
        esc(state.trip.from || "ঢাকা") + " → " + esc(state.trip.to.trim() || p.name || "বাংলাদেশ") +
        "</b><span>📅 " + esc(dateLabel(state.trip.date)) + " · 💰 " + esc(tripCost().text) +
        (state.trip.people.trim() ? " · 👨‍👩‍👧‍👦 " + esc(state.trip.people.trim()) : "") +
        '</span>' + (p.slug ? '<a href="' + root() + "posts/" + esc(p.slug) +
          '">জায়গার গাইড দেখুন →</a>' : "") + "</div>";
    }
    if (tripImgKey === "upload" && tripImg) { drawTripCanvas(); return; }
    var src = p.img || (root() + "images/home-cover.jpg");
    if (tripImgKey === src && tripImg) { drawTripCanvas(); return; }
    tripImgKey = src;
    var img = new Image();
    img.onload = function () { tripImg = img; drawTripCanvas(); };
    img.onerror = function () {
      if (src.indexOf("home-cover") >= 0) { tripImg = null; drawTripCanvas(); return; }
      var fb = new Image();
      fb.onload = function () { tripImg = fb; tripImgKey = "fallback"; drawTripCanvas(); };
      fb.onerror = function () { tripImg = null; drawTripCanvas(); };
      fb.src = root() + "images/home-cover.jpg";
    };
    img.src = src;
  }
  function drawTripCanvas() {
    var canvas = $("f15TripCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var p = tripPlace();
    if (tripImg) coverDraw(ctx, tripImg, 0, 0, W, H);
    else {
      var bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#0d47a1"); bg.addColorStop(1, "#071426");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }
    var shade = ctx.createLinearGradient(0, H * 0.34, 0, H);
    shade.addColorStop(0, "rgba(3,16,34,0)");
    shade.addColorStop(0.55, "rgba(3,16,34,.58)");
    shade.addColorStop(1, "rgba(3,16,34,.94)");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(3,16,34,.34)"; ctx.fillRect(0, 0, W, 190);
    brandTop(ctx, W, true);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd180"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("✈️ আমার ট্রিপ", W / 2, 650);
    var route = (state.trip.from.trim() || "ঢাকা") + " → " +
      (state.trip.to.trim() || p.name || "বাংলাদেশ");
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
    fitFont(ctx, route, W - 130, 86, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, route, W / 2, 745, W - 130, 102, 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 4);
    ctx.quadraticCurveTo(W / 2, y + 30, W / 2 + 90, y + 4); ctx.stroke();
    y += 76;
    var chips = ["📅 " + dateLabel(state.trip.date), "💰 " + tripCost().text];
    if (state.trip.people.trim()) chips.push("👨‍👩‍👧‍👦 " + state.trip.people.trim());
    ctx.font = "800 36px 'Hind Siliguri',sans-serif";
    chips.slice(0, 3).forEach(function (chip) {
      fitFont(ctx, chip, W - 220, 36, "800", "'Hind Siliguri',sans-serif");
      var w = Math.min(W - 150, ctx.measureText(chip).width + 64);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      roundRect(ctx, (W - w) / 2, y - 46, w, 66, 33); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fillText(chip, W / 2, y);
      y += 82;
    });
    if (state.trip.note.trim()) {
      ctx.fillStyle = "#eaf3ff"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
      y = wrap(ctx, state.trip.note.trim(), W / 2, y + 8, W - 180, 50, 2);
    }
    ctx.fillStyle = "#ffd180"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণে: " + cardName(), W / 2, H - 92);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    ctx.fillText("vromonargolpo", W / 2 - 48, H - 38);
    ctx.fillStyle = "#ffb74d"; ctx.textAlign = "left";
    ctx.fillText(".com", W / 2 + 176, H - 38);
    ctx.textAlign = "center";
  }
  function applyState() {
    var sel = $("f15TripSlug");
    if (sel) sel.value = state.trip.slug;
    [["f15TripFrom", state.trip.from], ["f15TripTo", state.trip.to],
     ["f15TripDate", state.trip.date], ["f15TripPeople", state.trip.people],
     ["f15TripBudget", state.trip.budget || ""], ["f15TripName", state.trip.name],
     ["f15TripNote", state.trip.note]].forEach(function (pair) {
      var el = $(pair[0]); if (el) el.value = pair[1];
    });
  }
  function renderAll() {
    safeInit("packing-list", renderPacking);
    safeInit("my-trip-card", renderTrip);
  }

  /* ---------- শুরু ও ইভেন্ট ---------- */
  var slugSel = $("f15TripSlug");
  if (slugSel) {
    slugSel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
        " (" + esc(p.district) + ")</option>";
    }).join("");
    if (!BY_SLUG[state.trip.slug] && PLACES[0]) state.trip.slug = PLACES[0].slug;
    slugSel.addEventListener("change", function () {
      state.trip.slug = this.value;
      if (tripImgKey !== "upload") { tripImg = null; tripImgKey = ""; }
      saveState(); renderTrip();
    });
  }
  safeInit(null, applyState);
  renderAll();

  safeInit("packing-list", function () {
  $("f15PackAdd").addEventListener("click", function () {
    var input = $("f15PackCustom");
    var label = String(input.value || "").trim().slice(0, 80);
    if (!label) { $("f15PackStatus").textContent = "আগে জিনিসের নাম লিখুন।"; return; }
    if (state.packing.custom.length >= 40) {
      $("f15PackStatus").textContent = "সর্বোচ্চ ৪০টি নিজের জিনিস যোগ করা যাবে।"; return;
    }
    state.packing.custom.push({
      id: "custom-" + Date.now().toString(36) + "-" + state.packing.custom.length,
      label: label
    });
    input.value = "";
    saveState(); renderPacking();
    $("f15PackStatus").textContent = "➕ তালিকায় যোগ হয়েছে।";
  });
  $("f15PackCustom").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") { ev.preventDefault(); $("f15PackAdd").click(); }
  });
  $("f15PackReset").addEventListener("click", function () {
    packItems().forEach(function (x) { delete state.packing.checked[x.id]; });
    saveState(); renderPacking();
    $("f15PackStatus").textContent = "🔄 এই তালিকার টিক মুছে গেছে।";
  });
  $("f15PackCopy").addEventListener("click", function () {
    var p = packProgress();
    var lines = packItems().map(function (x) {
      return (state.packing.checked[x.id] ? "✅ " : "⬜ ") + x.label;
    });
    copyText("🎒 ভ্রমণ প্যাকিং লিস্ট (" + PACKS[state.packing.type].label + ") — " +
      bn(p.done) + "/" + bn(p.total) + " গোছানো\n" + lines.join("\n") +
      "\nনিজের লিস্ট: https://vromonargolpo.com/smart-tools/packing-list\n#ভ্রমণআরগল্প",
      $("f15PackStatus"));
  });
  $("f15PackDownload").addEventListener("click", function () {
    drawPackingCanvas();
    downloadCanvas($("f15PackCanvas"), "packing-list-card.png", $("f15PackStatus"));
  });

  });
  safeInit("my-trip-card", function () {
  [["f15TripFrom", "from"], ["f15TripTo", "to"], ["f15TripDate", "date"],
   ["f15TripPeople", "people"], ["f15TripName", "name"], ["f15TripNote", "note"]]
    .forEach(function (pair) {
      var el = $(pair[0]); if (!el) return;
      el.addEventListener("input", function () {
        state.trip[pair[1]] = this.value.slice(0, 160);
        saveState(); renderTrip();
      });
    });
  $("f15TripBudget").addEventListener("input", function () {
    state.trip.budget = Math.max(0, Math.min(10000000, Math.round(Number(this.value) || 0)));
    saveState(); renderTrip();
  });
  $("f15TripUpload").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      tripImg = img; tripImgKey = "upload"; drawTripCanvas();
      $("f15TripStatus").textContent = "📸 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।";
    };
    img.onerror = function () {
      $("f15TripStatus").textContent = "⚠️ ছবিটা পড়া যায়নি — অন্য ছবি দিন।";
    };
    img.src = URL.createObjectURL(file);
  });
  $("f15TripDownload").addEventListener("click", function () {
    drawTripCanvas();
    downloadCanvas($("f15TripCanvas"), "my-trip-card.png", $("f15TripStatus"));
  });
  $("f15TripCaption").addEventListener("click", function () {
    var p = tripPlace();
    copyText("✈️ আমার ট্রিপ: " + (state.trip.from.trim() || "ঢাকা") + " → " +
      (state.trip.to.trim() || p.name || "বাংলাদেশ") + "\n📅 " +
      dateLabel(state.trip.date) + " · 💰 " + tripCost().text +
      (state.trip.people.trim() ? "\n👨‍👩‍👧‍👦 সঙ্গে: " + state.trip.people.trim() : "") +
      "\nনিজের ট্রিপ কার্ড বানান: https://vromonargolpo.com/smart-tools/my-trip-card" +
      "\n#ভ্রমণআরগল্প #আমারট্রিপ", $("f15TripStatus"));
  });

  });
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadFuture15) {
        jobs.push(window.VRGAuth.loadFuture15().then(function (json) {
          if (json) { try { cleanState(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applyState(); renderAll();
        var el = $("f15SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — প্যাকিংয়ের টিক ও ট্রিপ কার্ডের লেখা অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }
  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  safeInit(null, pullAccount);
})();


/* ==== js/future16-tools.js ==== */
/* Future16 — আমার সেরা ছবি।
   সর্বোচ্চ ৪টি নিজের ছবি থেকে সেরা বাছাই, রেটিং ও বন্ধুদের ভোট।
   নিজের ছবি ফোনেই থাকে; জায়গা-ক্যাপশন-রেটিং-ভোট লগইন থাকলে
   অ্যাকাউন্টে (future16Json), না থাকলে ব্রাউজারে সেভ।
   বন্ধুর ভোট লিংকে ছবি যায় না — শুধু জায়গা/ক্যাপশনের তালিকা যায়;
   বন্ধু বেছে ফেরত লিংক পাঠালে ভোট যোগ হয়। কার্ডে মেইন লোগো
   হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("my-best-photo")) return;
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
  var PLACES = ((window.SMART_TOOLS || {}).places || []).filter(function (p) {
    return p.district !== "বান্দরবান" && String(p.name).indexOf("সাজেক") < 0;
  });
  var BY_SLUG = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function dhakaMonth() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
  }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    if (!m) return "তারিখ ঠিক হয়নি";
    return MONTHS[Math.max(0, Math.min(11, +m[2] - 1))] + " " + bn(m[1]);
  }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function encodePayload(obj) {
    var raw = unescape(encodeURIComponent(JSON.stringify(obj)));
    return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePayload(text) {
    try {
      var raw = atob(String(text || "").replace(/-/g, "+").replace(/_/g, "/"));
      return JSON.parse(decodeURIComponent(escape(raw)));
    } catch (e) { return null; }
  }

  var DEFAULTS = [
    { slug: "coxs-bazar-sea-beach", caption: "সমুদ্রের ধারে সেরা বিকেল" },
    { slug: "saint-martin-island", caption: "নীল পানির দ্বীপে একদিন" },
    { slug: "sreemangal-tea-garden", caption: "চা বাগানের সবুজে হারিয়ে" },
    { slug: "jaflong-sylhet", caption: "পাহাড় আর নদীর মিলন" }
  ];
  var state = {
    selected: 0, votedFor: -1, name: "", month: dhakaMonth(),
    voteIds: [],
    candidates: DEFAULTS.map(function (d) {
      return { slug: d.slug, label: "", district: "", caption: d.caption,
               votes: 0, rating: 0 };
    })
  };
  var accountName = "";
  var uploads = [null, null, null, null]; // {img, url} — শুধু এই ফোনে

  function placeOf(c) { return BY_SLUG[c.slug] || {}; }
  function labelOf(c) {
    return (c.label || "").trim() || placeOf(c).name || "বাংলাদেশ";
  }
  function districtOf(c) {
    return (c.district || "").trim() || placeOf(c).district || "";
  }
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.candidates) && raw.candidates.length) {
      state.candidates = raw.candidates.slice(0, 4).map(function (x, i) {
        x = (x && typeof x === "object") ? x : {};
        return {
          slug: BY_SLUG[x.slug] ? x.slug : DEFAULTS[i % 4].slug,
          label: String(x.label || "").slice(0, 100),
          district: String(x.district || "").slice(0, 60),
          caption: String(x.caption || DEFAULTS[i % 4].caption).slice(0, 160),
          votes: Math.max(0, Math.min(100000, Math.round(Number(x.votes) || 0))),
          rating: Math.max(0, Math.min(5, Math.round(Number(x.rating) || 0)))
        };
      });
      while (state.candidates.length < 4) {
        var d = DEFAULTS[state.candidates.length];
        state.candidates.push({ slug: d.slug, label: "", district: "",
          caption: d.caption, votes: 0, rating: 0 });
      }
    }
    state.selected = Math.max(0, Math.min(3, Math.round(Number(raw.selected) || 0)));
    state.votedFor = (typeof raw.votedFor === "number" && raw.votedFor >= 0 && raw.votedFor <= 3)
      ? Math.round(raw.votedFor) : -1;
    state.name = String(raw.name || "").slice(0, 100);
    if (/^\d{4}-\d{2}$/.test(raw.month || "")) state.month = raw.month;
    state.voteIds = (Array.isArray(raw.voteIds) ? raw.voteIds : [])
      .filter(function (x) { return typeof x === "string" && /^[A-Za-z0-9-]{4,40}$/.test(x); })
      .slice(-200);
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future16") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future16", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture16) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f16SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture16(json)
        .then(function (ok) {
          var el = $("f16SaveNote");
          if (el) el.textContent = ok
            ? "☁️ জায়গা, ক্যাপশন, রেটিং ও ভোট আপনার অ্যাকাউন্টে সেভ আছে (ছবি ফোনেই থাকে)।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function cardName() {
    if (state.name.trim()) return state.name.trim();
    if (accountName) return accountName;
    try {
      var p = JSON.parse(localStorage.getItem("vrg-profile") || "{}");
      if (p.displayName) return String(p.displayName).slice(0, 100);
    } catch (e) {}
    return "ইমন";
  }
  function totalVotes() {
    return state.candidates.reduce(function (s, c) { return s + c.votes; }, 0);
  }
  function districtCount() {
    var seen = {};
    state.candidates.forEach(function (c) {
      var d = districtOf(c); if (d) seen[d] = true;
    });
    return Object.keys(seen).length;
  }
  function bestIndex() {
    var best = state.selected, top = -1;
    state.candidates.forEach(function (c, i) {
      if (c.votes > top) { top = c.votes; best = i; }
    });
    return top > 0 ? best : state.selected;
  }

  /* ---------- ক্যানভাস ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; drawCanvas(); };
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 22) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  var siteImgs = {}, siteImgLoading = {};
  function candidateImg(i, cb) {
    if (uploads[i] && uploads[i].img) return uploads[i].img;
    var src = placeOf(state.candidates[i]).img || (root() + "images/home-cover.jpg");
    if (siteImgs[src]) return siteImgs[src];
    if (!siteImgLoading[src]) {
      siteImgLoading[src] = true;
      var img = new Image();
      img.onload = function () { siteImgs[src] = img; if (cb) cb(); };
      img.onerror = function () {
        var fb = new Image();
        fb.onload = function () { siteImgs[src] = fb; if (cb) cb(); };
        fb.src = root() + "images/home-cover.jpg";
      };
      img.src = src;
    }
    return null;
  }
  function thumbSrc(i) {
    if (uploads[i] && uploads[i].url) return uploads[i].url;
    return placeOf(state.candidates[i]).img || (root() + "images/home-cover.jpg");
  }

  function drawCanvas() {
    var canvas = $("f16Canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var i = bestIndex(), c = state.candidates[i];
    /* সাদা হেডার — মেইন লোগো হুবহু, ডানে লিংক */
    ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, W, 190);
    if (logoReady) {
      var lw = 330, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, 52, Math.max(10, (190 - lh) / 2), lw, lh);
    }
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 100);
    ctx.fillStyle = "#f57c00"; ctx.fillText(b, W - 52 - wb, 100);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 122);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 140, W - 52, 122); ctx.stroke();

    var img = candidateImg(i, drawCanvas);
    if (img) coverDraw(ctx, img, 0, 190, W, H - 190);
    else {
      var bg = ctx.createLinearGradient(0, 190, W, H);
      bg.addColorStop(0, "#0d47a1"); bg.addColorStop(1, "#071426");
      ctx.fillStyle = bg; ctx.fillRect(0, 190, W, H - 190);
    }
    var shade = ctx.createLinearGradient(0, H * 0.52, 0, H);
    shade.addColorStop(0, "rgba(3,16,34,0)");
    shade.addColorStop(0.55, "rgba(3,16,34,.55)");
    shade.addColorStop(1, "rgba(3,16,34,.94)");
    ctx.fillStyle = shade; ctx.fillRect(0, 190, W, H - 190);

    /* জায়গার পিল (বামে) ও সোনালি সেরা ব্যাজ (ডানে) */
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var pill = "📍 " + labelOf(c);
    fitFont(ctx, pill, 520, 36, "900", "'Hind Siliguri',sans-serif");
    var pw = Math.min(580, ctx.measureText(pill).width + 56);
    ctx.fillStyle = "rgba(255,255,255,.94)";
    roundRect(ctx, 52, 232, pw, 68, 34); ctx.fill();
    ctx.fillStyle = "#0b2a52"; ctx.textAlign = "center";
    ctx.fillText(pill, 52 + pw / 2, 278);
    var badge = "🏆 সেরা ছবি";
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 56;
    var gold = ctx.createLinearGradient(W - 52 - bw, 232, W - 52, 300);
    gold.addColorStop(0, "#ffb300"); gold.addColorStop(1, "#f57c00");
    ctx.fillStyle = gold;
    roundRect(ctx, W - 52 - bw, 232, bw, 68, 34); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(badge, W - 52 - bw / 2, 278);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd180"; ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(monthLabel(state.month) +
      (districtOf(c) ? " · " + districtOf(c) : ""), W / 2, 880);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
    fitFont(ctx, c.caption || labelOf(c), W - 150, 80, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, c.caption || labelOf(c), W / 2, 968, W - 150, 96, 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 2);
    ctx.quadraticCurveTo(W / 2, y + 28, W / 2 + 90, y + 2); ctx.stroke();
    y += 70;
    ctx.fillStyle = "#eaf3ff"; ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("ছবি: " + cardName(), W / 2, y);
    y += 66;
    var chips = ["❤️ ভোট " + bn(c.votes)];
    if (c.rating) chips.push("⭐ " + bn(c.rating) + "/৫");
    chips.push("🗺️ " + bn(districtCount()) + " জেলা");
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var widths = chips.map(function (chip) { return ctx.measureText(chip).width + 52; });
    var totalW = widths.reduce(function (s, w) { return s + w; }, 0) + (chips.length - 1) * 18;
    var x = (W - totalW) / 2;
    chips.forEach(function (chip, k) {
      ctx.fillStyle = "rgba(255,255,255,.16)";
      roundRect(ctx, x, y - 44, widths[k], 62, 31); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fillText(chip, x + widths[k] / 2, y);
      x += widths[k] + 18;
    });
    ctx.fillStyle = "#ffffff"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের সেরা ছবি বাছুন — vromonargolpo", W / 2 - 42, H - 34);
    ctx.fillStyle = "#ffb74d"; ctx.textAlign = "left";
    ctx.fillText(".com", W / 2 + 352, H - 34);
    ctx.textAlign = "center";
  }

  /* ---------- রেন্ডার ---------- */
  function applyState() {
    var c = state.candidates[state.selected];
    var sel = $("f16Slug"); if (sel) sel.value = c.slug;
    [["f16Label", c.label], ["f16District", c.district],
     ["f16Caption", c.caption], ["f16Name", state.name],
     ["f16Month", state.month]].forEach(function (pair) {
      var el = $(pair[0]); if (el) el.value = pair[1];
    });
  }
  function render() {
    var box = $("f16Result");
    if (!box) return;
    var best = bestIndex();
    var thumbs = state.candidates.map(function (c, i) {
      var on = i === state.selected;
      return '<div class="f16-thumb' + (on ? " f16-thumb-on" : "") + '">' +
        '<button type="button" class="f16-thumb-pick" data-f16-pick="' + i +
        '" aria-pressed="' + on + '" aria-label="' + esc(labelOf(c)) + ' বাছুন">' +
        '<img src="' + esc(thumbSrc(i)) + '" alt="' + esc(labelOf(c)) + '" loading="lazy">' +
        (on ? '<span class="f16-tick" aria-hidden="true">✓</span>' : "") +
        (i === best && totalVotes() > 0 ? '<span class="f16-best-badge">🏆 সেরা</span>' : "") +
        "</button>" +
        '<div class="f16-thumb-meta"><b>' + esc(labelOf(c)) + "</b>" +
        "<small>" + esc(districtOf(c)) + " · ❤️ " + bn(c.votes) +
        (c.rating ? " · ⭐ " + bn(c.rating) + "/৫" : "") + "</small></div>" +
        '<button type="button" class="f16-vote-btn' +
        (state.votedFor === i ? " f16-vote-on" : "") + '" data-f16-vote="' + i + '">' +
        (state.votedFor === i ? "❤️ আপনার ভোট" : "🤍 ভোট দিন") + "</button></div>";
    }).join("");
    var c = state.candidates[state.selected];
    var stars = [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="f16-star' + (n <= c.rating ? " f16-star-on" : "") +
        '" data-f16-star="' + n + '" aria-label="' + bn(n) + ' স্টার" aria-pressed="' +
        (n <= c.rating) + '">★</button>';
    }).join("");
    var credit = uploads[state.selected]
      ? "নিজের ছবি — ফোনেই থাকে, সার্ভারে যায় না।"
      : (placeOf(c).credit || "");
    box.innerHTML =
      '<p class="f16-label">📸 ছবি বাছুন <small>(সর্বোচ্চ ৪টি নিজের ছবি আপলোড করা যাবে)</small></p>' +
      '<div class="f16-thumbs">' + thumbs + "</div>" +
      '<div class="f16-stats">' +
      "<div><b>❤️ " + bn(totalVotes()) + "</b><span>মোট ভোট</span></div>" +
      "<div><b>" + (c.rating ? "⭐ " + bn(c.rating) + "/৫" : "⭐ —") +
      "</b><span>বেছে নেওয়া ছবির রেটিং</span></div>" +
      "<div><b>🗺️ " + bn(districtCount()) + "</b><span>জেলার ছবি</span></div></div>" +
      '<div class="f16-rate"><span>বেছে নেওয়া ছবিকে রেটিং দিন:</span>' + stars + "</div>" +
      (credit ? '<p class="st-note">' + esc(credit) + "</p>" : "") +
      '<ol class="f16-steps"><li><b>১</b> ছবি বাছুন</li><li><b>২</b> সেরা করুন</li>' +
      "<li><b>৩</b> কার্ড শেয়ার করুন</li></ol>";
    box.querySelectorAll("[data-f16-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selected = Number(btn.getAttribute("data-f16-pick"));
        saveState(); applyState(); render();
      });
    });
    box.querySelectorAll("[data-f16-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-f16-vote"));
        if (state.votedFor === i) {
          state.candidates[i].votes = Math.max(0, state.candidates[i].votes - 1);
          state.votedFor = -1;
        } else {
          if (state.votedFor >= 0) {
            state.candidates[state.votedFor].votes =
              Math.max(0, state.candidates[state.votedFor].votes - 1);
          }
          state.candidates[i].votes += 1;
          state.votedFor = i;
          state.selected = i;
        }
        saveState(); applyState(); render();
      });
    });
    box.querySelectorAll("[data-f16-star]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = Number(btn.getAttribute("data-f16-star"));
        var cur = state.candidates[state.selected];
        cur.rating = cur.rating === n ? 0 : n;
        saveState(); render();
      });
    });
    drawCanvas();
  }

  /* ---------- বন্ধুর ভোট লিংক ---------- */
  function voteLink() {
    var payload = {
      owner: cardName(), month: state.month,
      items: state.candidates.map(function (c) {
        return { label: labelOf(c), district: districtOf(c), caption: c.caption };
      })
    };
    return location.origin + location.pathname + "?bestVote=" +
      encodePayload(payload) + "#my-best-photo";
  }
  function handleIncoming() {
    var params = new URLSearchParams(location.search);
    var ret = params.get("bestVoteReturn");
    if (ret) {
      var data = decodePayload(ret);
      if (data && typeof data.choice === "number" && data.id) {
        if (state.voteIds.indexOf(data.id) >= 0) {
          $("f16Status").textContent = "ℹ️ এই ভোট আগেই যোগ হয়েছে।";
        } else {
          var idx = -1;
          state.candidates.forEach(function (c, i) {
            if (labelOf(c) === data.label) idx = i;
          });
          if (idx < 0 && data.choice >= 0 && data.choice <= 3) idx = data.choice;
          if (idx >= 0) {
            state.candidates[idx].votes += 1;
            state.voteIds.push(data.id);
            state.selected = idx;
            saveState();
            $("f16Status").textContent = "❤️ বন্ধুর ভোট যোগ হয়েছে — " +
              labelOf(state.candidates[idx]) + " এখন " +
              bn(state.candidates[idx].votes) + " ভোট।";
          }
        }
      }
      history.replaceState(null, "", location.pathname + "#my-best-photo");
      return;
    }
    var ask = params.get("bestVote");
    if (!ask) return;
    var payload = decodePayload(ask);
    if (!payload || !Array.isArray(payload.items) || !payload.items.length) return;
    var panel = $("f16FriendVote");
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = "<h3>❤️ " + esc(payload.owner || "বন্ধু") +
      "-এর সেরা ছবি কোনটা?</h3>" +
      "<p>একটা বেছে ভোট দিন — তারপর ফেরত লিংকটা বন্ধুকে পাঠালেই ভোট যোগ হবে। " +
      "ছবি লিংকে আসে না, জায়গা আর ক্যাপশন দেখে বাছুন।</p>" +
      '<div class="f16-friend-opts">' +
      payload.items.slice(0, 4).map(function (item, i) {
        return '<button type="button" class="f16-friend-opt" data-f16-friend="' + i + '">' +
          "<b>📍 " + esc(item.label || "জায়গা") + "</b>" +
          "<small>" + esc(item.district || "") +
          (item.caption ? " · " + esc(item.caption) : "") + "</small></button>";
      }).join("") + "</div>" +
      '<p class="st-status" id="f16FriendStatus" aria-live="polite"></p>';
    panel.querySelectorAll("[data-f16-friend]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.getAttribute("data-f16-friend"));
        var id = "v" + Date.now().toString(36) +
          Math.random().toString(36).slice(2, 8);
        var back = location.origin + location.pathname + "?bestVoteReturn=" +
          encodePayload({ choice: i, label: payload.items[i].label, id: id }) +
          "#my-best-photo";
        panel.querySelectorAll("[data-f16-friend]").forEach(function (b) {
          b.classList.toggle("f16-friend-on", b === btn);
        });
        var st = $("f16FriendStatus");
        if (navigator.share) {
          navigator.share({ title: "আমার ভোট", text: "আমার ভোট: " +
            (payload.items[i].label || "") + "\n" + back, url: back })
            .catch(function () { copyText(back, st); });
          if (st) st.textContent = "📤 ফেরত লিংক পাঠান — বন্ধু খুললেই ভোট যোগ হবে।";
        } else {
          copyText(back, st);
          if (st) st.textContent = "📋 ফেরত লিংক কপি হয়েছে — বন্ধুকে পাঠান, খুললেই ভোট যোগ হবে।";
        }
      });
    });
  }

  /* ---------- শুরু ও ইভেন্ট ---------- */
  var slugSel = $("f16Slug");
  if (slugSel) {
    slugSel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
        " (" + esc(p.district) + ")</option>";
    }).join("");
    slugSel.addEventListener("change", function () {
      state.candidates[state.selected].slug = this.value;
      saveState(); render();
    });
  }
  applyState(); render(); handleIncoming(); render();

  $("f16Upload").addEventListener("change", function () {
    var files = Array.prototype.slice.call(this.files || []).slice(0, 4);
    if (!files.length) return;
    var loaded = 0;
    files.forEach(function (file, i) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        uploads[i] = { img: img, url: url };
        if (++loaded === files.length) {
          state.selected = 0;
          saveState(); applyState(); render();
          $("f16Status").textContent = "📸 " + bn(files.length) +
            "টি নিজের ছবি বসেছে — ছবি ফোনেই থাকবে। এবার সেরাটা বাছুন।";
        }
      };
      img.onerror = function () { if (++loaded === files.length) render(); };
      img.src = url;
    });
    this.value = "";
  });
  [["f16Label", "label"], ["f16District", "district"], ["f16Caption", "caption"]]
    .forEach(function (pair) {
      var el = $(pair[0]); if (!el) return;
      el.addEventListener("input", function () {
        state.candidates[state.selected][pair[1]] = this.value.slice(0, 160);
        saveState(); render();
      });
    });
  $("f16Name").addEventListener("input", function () {
    state.name = this.value.slice(0, 100); saveState(); drawCanvas();
  });
  $("f16Month").addEventListener("input", function () {
    if (/^\d{4}-\d{2}$/.test(this.value)) state.month = this.value;
    saveState(); drawCanvas();
  });
  $("f16MakeBest").addEventListener("click", function () {
    var i = state.selected;
    if (state.votedFor !== i) {
      if (state.votedFor >= 0) {
        state.candidates[state.votedFor].votes =
          Math.max(0, state.candidates[state.votedFor].votes - 1);
      }
      state.candidates[i].votes += 1;
      state.votedFor = i;
    }
    saveState(); render();
    $("f16Status").textContent = "🏆 " + labelOf(state.candidates[i]) +
      " সেরা ছবি হয়েছে — এবার কার্ড শেয়ার করুন।";
  });
  $("f16VoteLink").addEventListener("click", function () {
    var link = voteLink();
    if (navigator.share) {
      navigator.share({ title: "আমার সেরা ছবি কোনটা?",
        text: "আমার ৪টি ছবির মধ্যে সেরা কোনটা? ভোট দিন:\n" + link, url: link })
        .catch(function () { copyText(link, $("f16Status")); });
      $("f16Status").textContent = "📤 ভোটের লিংক পাঠান — বন্ধু বেছে ফেরত লিংক পাঠালে ভোট যোগ হবে।";
    } else {
      copyText(link, $("f16Status"));
      $("f16Status").textContent = "📋 ভোটের লিংক কপি হয়েছে — বন্ধুদের পাঠান।";
    }
  });
  $("f16Download").addEventListener("click", function () {
    drawCanvas();
    downloadCanvas($("f16Canvas"), "my-best-photo-card.png", $("f16Status"));
  });
  $("f16CaptionCopy").addEventListener("click", function () {
    var c = state.candidates[bestIndex()];
    copyText("🏆 আমার সেরা ছবি: " + labelOf(c) +
      (districtOf(c) ? " (" + districtOf(c) + ")" : "") + "\n" +
      (c.caption || "") + "\n❤️ ভোট " + bn(c.votes) +
      (c.rating ? " · ⭐ " + bn(c.rating) + "/৫" : "") +
      "\nনিজের সেরা ছবি বাছুন: https://vromonargolpo.com/smart-tools/my-best-photo" +
      "\n#ভ্রমণআরগল্প #আমারসেরাছবি", $("f16Status"));
  });

  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadFuture16) {
        jobs.push(window.VRGAuth.loadFuture16().then(function (json) {
          if (json) { try { cleanState(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        applyState(); render();
        var el = $("f16SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — জায়গা, ক্যাপশন, রেটিং ও ভোট অ্যাকাউন্টেও সেভ হবে (ছবি ফোনেই থাকে)।";
      });
    })();
  }
  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  pullAccount();
})();


/* ==== js/future17-tools.js ==== */
/* Future17 — সপ্তাহের সেরা গল্প।
   এই সপ্তাহের (সোমবার–রবিবার) নিজের ও বন্ধুদের আসল গল্প থেকে
   ভোট, রেটিং ও পড়ার হিসাব মিলিয়ে সেরা গল্প বাছাই হয়।
   বানানো গল্প/ভোট দেখানো হয় না: গল্প আসে ভ্রমণ গল্প টুল থেকে,
   নিজে যোগ করে, অথবা বন্ধুর পাঠানো লিংক থেকে। বন্ধুর ভোট
   ফেরত লিংকে আসে। লেখা লগইন থাকলে অ্যাকাউন্টে (future17Json),
   না থাকলে ব্রাউজারে সেভ; নিজের ছবি ফোনেই থাকে।
   কার্ডে মেইন লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("weekly-best-story")) return;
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
  var PLACES = ((window.SMART_TOOLS || {}).places || []).filter(function (p) {
    return p.district !== "বান্দরবান" && String(p.name).indexOf("সাজেক") < 0;
  });
  var BY_SLUG = {}, BY_NAME = {};
  PLACES.forEach(function (p) { BY_SLUG[p.slug] = p; BY_NAME[p.name] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function dhakaDate(offset) {
    return new Date(Date.now() + 6 * 3600 * 1000 + (offset || 0) * 86400000)
      .toISOString().slice(0, 10);
  }
  function weekKeyOf(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) iso = dhakaDate(0);
    var d = new Date(iso + "T12:00:00Z");
    var shift = (d.getUTCDay() + 6) % 7; /* সোমবার = সপ্তাহের শুরু */
    d.setUTCDate(d.getUTCDate() - shift);
    return d.toISOString().slice(0, 10);
  }
  function addDays(iso, n) {
    var d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    return bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]);
  }
  var THIS_WEEK = weekKeyOf(dhakaDate(0));
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function shareOrCopy(text, url, el) {
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ আর গল্প", text: text, url: url })
        .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে।"; })
        .catch(function () {});
      return;
    }
    copyText(text + (url ? "\n" + url : ""), el);
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function encodePayload(obj) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodePayload(text) {
    try {
      return JSON.parse(decodeURIComponent(escape(
        atob(String(text || "").replace(/-/g, "+").replace(/_/g, "/")))));
    } catch (e) { return null; }
  }
  function newId(prefix) {
    return prefix + Date.now().toString(36) +
      Math.random().toString(36).slice(2, 7);
  }

  var state = { entries: [], votedId: "", voteIds: [], readIds: [],
                ratings: {}, name: "" };
  var accountName = "";
  var uploadImg = null; /* নিজের ছবি — শুধু এই ফোনে */
  var openId = "";

  function cleanEntry(x) {
    x = (x && typeof x === "object") ? x : {};
    var date = /^\d{4}-\d{2}-\d{2}$/.test(x.date || "") ? x.date : dhakaDate(0);
    return {
      id: /^[A-Za-z0-9-]{4,40}$/.test(x.id || "") ? x.id : newId("w"),
      title: String(x.title || "").slice(0, 140),
      place: String(x.place || "বাংলাদেশ").slice(0, 120),
      district: String(x.district || "").slice(0, 60),
      slug: BY_SLUG[x.slug] ? x.slug : "",
      author: String(x.author || "").slice(0, 100),
      date: date, week: weekKeyOf(date),
      text: String(x.text || "").slice(0, 900),
      votes: Math.max(0, Math.min(100000, Math.round(Number(x.votes) || 0))),
      ratingSum: Math.max(0, Math.min(500000, Math.round(Number(x.ratingSum) || 0))),
      ratingCount: Math.max(0, Math.min(100000, Math.round(Number(x.ratingCount) || 0))),
      reads: Math.max(0, Math.min(1000000, Math.round(Number(x.reads) || 0))),
      own: x.own === true
    };
  }
  function cleanState(raw) {
    if (!raw || typeof raw !== "object") return;
    if (Array.isArray(raw.entries)) {
      var seen = {};
      state.entries = raw.entries.map(cleanEntry).filter(function (e) {
        if (!e.title || seen[e.id]) return false;
        seen[e.id] = 1; return true;
      }).slice(0, 12);
    }
    state.votedId = typeof raw.votedId === "string" ? raw.votedId.slice(0, 40) : "";
    state.voteIds = (Array.isArray(raw.voteIds) ? raw.voteIds : [])
      .filter(function (x) { return typeof x === "string" && /^[A-Za-z0-9-]{4,40}$/.test(x); })
      .slice(-200);
    state.readIds = (Array.isArray(raw.readIds) ? raw.readIds : [])
      .filter(function (x) { return typeof x === "string"; }).slice(-100);
    state.ratings = {};
    if (raw.ratings && typeof raw.ratings === "object") {
      Object.keys(raw.ratings).slice(0, 50).forEach(function (k) {
        var v = Math.round(Number(raw.ratings[k]) || 0);
        if (v >= 1 && v <= 5) state.ratings[k.slice(0, 40)] = v;
      });
    }
    state.name = String(raw.name || "").slice(0, 100);
  }
  try { cleanState(JSON.parse(localStorage.getItem("vrg-future17") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem("vrg-future17", JSON.stringify(state)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture17) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(state, 20000);
      if (!json) {
        var note = $("f17SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture17(json)
        .then(function (ok) {
          var el = $("f17SaveNote");
          if (el) el.textContent = ok
            ? "☁️ গল্প, ভোট ও রেটিং আপনার অ্যাকাউন্টে সেভ আছে (ছবি ফোনেই থাকে)।"
            : "💾 এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 600);
  }
  function loadAccount() {
    var u = currentUser();
    if (u && u.displayName) accountName = String(u.displayName).slice(0, 100);
    if (!window.VRGAuth || !window.VRGAuth.loadFuture17) return;
    window.VRGAuth.loadFuture17().then(function (json) {
      if (!json) { saveState(); return; }
      try {
        var before = JSON.stringify(state.entries.map(function (e) { return e.id; }));
        cleanState(JSON.parse(json));
        try { localStorage.setItem("vrg-future17", JSON.stringify(state)); } catch (e) {}
        if (JSON.stringify(state.entries.map(function (e) { return e.id; })) !== before ||
            state.entries.length) { applyState(); render(); }
      } catch (e) {}
    }).catch(function () {});
  }

  function weekEntries() {
    return state.entries.filter(function (e) { return e.week === THIS_WEEK; });
  }
  function avgRating(e) {
    return e.ratingCount ? e.ratingSum / e.ratingCount : 0;
  }
  function ranked() {
    return weekEntries().slice().sort(function (a, b) {
      return (b.votes - a.votes) || (avgRating(b) - avgRating(a)) ||
        (b.reads - a.reads) || (a.date < b.date ? -1 : 1);
    });
  }
  function best() {
    var r = ranked();
    return r.length ? r[0] : null;
  }
  function placeOf(e) {
    return (e && BY_SLUG[e.slug]) || (e && BY_NAME[e.place]) || {};
  }
  function authorOf(e) {
    return (e.author || "").trim() || (e.own ? (state.name || accountName) : "") ||
      "ভ্রমণপ্রেমী";
  }

  /* ---------- ক্যানভাস ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; drawCanvas(); };
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 22) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 4;
    }
    return size;
  }
  function wrap(ctx, text, cx, y, maxW, lineH, maxLines) {
    var words = String(text || "").split(/\s+/), line = "", lines = 0;
    ctx.textAlign = "center";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, y); y += lineH; lines++;
        if (lines >= maxLines) return y;
        line = words[i];
      } else line = test;
    }
    if (line && lines < maxLines) { ctx.fillText(line, cx, y); y += lineH; }
    return y;
  }
  function coverDraw(ctx, img, x, y, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  }
  var siteImgs = {}, siteImgLoading = {};
  function entryImg(e, cb) {
    if (uploadImg) return uploadImg;
    var src = placeOf(e).img || (root() + "images/home-cover.jpg");
    if (siteImgs[src]) return siteImgs[src];
    if (!siteImgLoading[src]) {
      siteImgLoading[src] = true;
      var img = new Image();
      img.onload = function () { siteImgs[src] = img; if (cb) cb(); };
      img.onerror = function () {
        var fb = new Image();
        fb.onload = function () { siteImgs[src] = fb; if (cb) cb(); };
        fb.src = root() + "images/home-cover.jpg";
      };
      img.src = src;
    }
    return null;
  }
  function drawCanvas() {
    var canvas = $("f17Canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    var e = best() || { title: "এই সপ্তাহের সেরা গল্প", place: "বাংলাদেশ",
      district: "", author: "", date: dhakaDate(0), text: "গল্প যোগ করে ভোট নিন — সেরা গল্প এখানে আসবে।",
      votes: 0, ratingSum: 0, ratingCount: 0, reads: 0, slug: "", own: true };
    ctx.fillStyle = "#fffdf7"; ctx.fillRect(0, 0, W, 190);
    if (logoReady) {
      var lw = 330, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, 52, Math.max(10, (190 - lh) / 2), lw, lh);
    }
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var a = "vromonargolpo", b = ".com";
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    ctx.textAlign = "left"; ctx.fillStyle = "#0d47a1";
    ctx.fillText(a, W - 52 - wa - wb, 100);
    ctx.fillStyle = "#f57c00"; ctx.fillText(b, W - 52 - wb, 100);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(W - 52 - wa - wb, 122);
    ctx.quadraticCurveTo(W - 52 - (wa + wb) / 2, 140, W - 52, 122); ctx.stroke();

    var img = entryImg(e, drawCanvas);
    if (img) coverDraw(ctx, img, 0, 190, W, H - 190);
    else {
      var bg = ctx.createLinearGradient(0, 190, W, H);
      bg.addColorStop(0, "#0d47a1"); bg.addColorStop(1, "#071426");
      ctx.fillStyle = bg; ctx.fillRect(0, 190, W, H - 190);
    }
    var shade = ctx.createLinearGradient(0, H * 0.44, 0, H);
    shade.addColorStop(0, "rgba(3,16,34,0)");
    shade.addColorStop(0.5, "rgba(3,16,34,.6)");
    shade.addColorStop(1, "rgba(3,16,34,.95)");
    ctx.fillStyle = shade; ctx.fillRect(0, 190, W, H - 190);

    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var pill = "📍 " + e.place;
    fitFont(ctx, pill, 500, 36, "900", "'Hind Siliguri',sans-serif");
    var pw = Math.min(560, ctx.measureText(pill).width + 56);
    ctx.fillStyle = "rgba(255,255,255,.94)";
    roundRect(ctx, 52, 232, pw, 68, 34); ctx.fill();
    ctx.fillStyle = "#0b2a52"; ctx.textAlign = "center";
    ctx.fillText(pill, 52 + pw / 2, 278);
    var badge = "🏆 সপ্তাহের সেরা";
    ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    var bw = ctx.measureText(badge).width + 56;
    var gold = ctx.createLinearGradient(W - 52 - bw, 232, W - 52, 300);
    gold.addColorStop(0, "#ffb300"); gold.addColorStop(1, "#f57c00");
    ctx.fillStyle = gold;
    roundRect(ctx, W - 52 - bw, 232, bw, 68, 34); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(badge, W - 52 - bw / 2, 278);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd180"; ctx.font = "900 36px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(e.date) + (e.district ? " · " + e.district : ""), W / 2, 760);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18;
    fitFont(ctx, e.title, W - 150, 76, "800", "'Noto Serif Bengali',serif");
    var y = wrap(ctx, e.title, W / 2, 848, W - 150, 92, 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(W / 2 - 90, y + 2);
    ctx.quadraticCurveTo(W / 2, y + 28, W / 2 + 90, y + 2); ctx.stroke();
    y += 64;
    ctx.fillStyle = "#eaf3ff"; ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    y = wrap(ctx, e.text, W / 2, y, W - 190, 50, 3);
    y += 16;
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("✍️ " + authorOf(e), W / 2, y);
    y += 66;
    var chips = ["❤️ ভোট " + bn(e.votes)];
    if (e.ratingCount) chips.push("⭐ " + bn(avgRating(e).toFixed(1)) + "/৫");
    chips.push("👀 পড়া " + bn(e.reads));
    ctx.font = "800 34px 'Hind Siliguri',sans-serif";
    var widths = chips.map(function (chip) { return ctx.measureText(chip).width + 52; });
    var totalW = widths.reduce(function (s, w) { return s + w; }, 0) + (chips.length - 1) * 18;
    var x = (W - totalW) / 2;
    chips.forEach(function (chip, k) {
      ctx.fillStyle = "rgba(255,255,255,.16)";
      roundRect(ctx, x, y - 44, widths[k], 62, 31); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.fillText(chip, x + widths[k] / 2, y);
      x += widths[k] + 18;
    });
    ctx.fillStyle = "#ffffff"; ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের গল্প লিখুন — vromonargolpo", W / 2 - 42, H - 34);
    ctx.fillStyle = "#ffb74d"; ctx.textAlign = "left";
    ctx.fillText(".com", W / 2 + 352, H - 34);
    ctx.textAlign = "center";
  }

  /* ---------- রেন্ডার ---------- */
  function applyState() {
    var nameEl = $("f17Name");
    if (nameEl && !nameEl.value) nameEl.value = state.name || accountName || "";
    var dateEl = $("f17Date");
    if (dateEl && !dateEl.value) dateEl.value = dhakaDate(0);
  }
  function starsHtml(e) {
    var mine = state.ratings[e.id] || 0;
    return [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="f16-star' + (n <= mine ? " f16-star-on" : "") +
        '" data-f17-star="' + esc(e.id) + ":" + n + '" aria-label="' + bn(n) +
        ' স্টার" aria-pressed="' + (n <= mine) + '">★</button>';
    }).join("");
  }
  function render() {
    var box = $("f17Result");
    if (!box) return;
    var r = ranked();
    var weekLabel = prettyDate(THIS_WEEK) + " – " + prettyDate(addDays(THIS_WEEK, 6));
    var head = '<p class="f16-label">🏆 এই সপ্তাহের গল্প <small>(' + esc(weekLabel) +
      ' · সোমবার নতুন সপ্তাহ শুরু)</small></p>';
    if (!r.length) {
      box.innerHTML = head +
        '<div class="f17-empty"><b>এই সপ্তাহে এখনো কোনো গল্প নেই।</b>' +
        '<p>নিচে নিজের গল্প যোগ করুন, অথবা <a href="' + root() + 'smart-tools/travel-story">ভ্রমণ গল্প</a> টুলে লেখা গল্প আনুন। বন্ধুর গল্পের লিংক খুললেও এখানে যোগ হবে।</p></div>' +
        '<ol class="f16-steps"><li><b>১</b> গল্প লিখুন</li><li><b>২</b> ভোট দিন</li>' +
        '<li><b>৩</b> সেরা গল্প শেয়ার করুন</li></ol>';
      drawCanvas();
      return;
    }
    var top = r[0];
    var totalVotes = r.reduce(function (s, e) { return s + e.votes; }, 0);
    var html = head +
      '<div class="f17-best">' +
      '<span class="f17-best-badge">🏆 সপ্তাহের সেরা</span>' +
      '<h3>' + esc(top.title) + "</h3>" +
      '<p class="f17-meta">📍 ' + esc(top.place) +
      (top.district ? " · " + esc(top.district) : "") + " · ✍️ " +
      esc(authorOf(top)) + " · " + esc(prettyDate(top.date)) + "</p>" +
      '<p class="f17-text">' + esc(top.text) + "</p>" +
      '<div class="f16-stats">' +
      "<div><b>❤️ " + bn(top.votes) + "</b><span>সেরা গল্পের ভোট</span></div>" +
      "<div><b>" + (top.ratingCount ? "⭐ " + bn(avgRating(top).toFixed(1)) + "/৫" : "⭐ —") +
      "</b><span>রেটিং (" + bn(top.ratingCount) + " জন)</span></div>" +
      "<div><b>👀 " + bn(top.reads) + "</b><span>পড়া হয়েছে</span></div></div>" +
      '<p class="st-note">মোট ভোট ' + bn(totalVotes) + " · এই সপ্তাহে গল্প " +
      bn(r.length) + "টি · ভোট বেশি, তারপর রেটিং, তারপর পড়া — এই হিসাবে সেরা বাছা হয়।</p></div>";
    html += '<div class="f17-list">' + r.map(function (e, i) {
      var voted = state.votedId === e.id;
      var open = openId === e.id;
      return '<div class="f17-item' + (i === 0 ? " f17-item-best" : "") + '">' +
        '<div class="f17-rank">' + bn(i + 1) + "</div>" +
        '<div class="f17-body"><b>' + esc(e.title) + "</b>" +
        "<small>📍 " + esc(e.place) + " · ✍️ " + esc(authorOf(e)) + " · " +
        esc(prettyDate(e.date)) + " · ❤️ " + bn(e.votes) +
        (e.ratingCount ? " · ⭐ " + bn(avgRating(e).toFixed(1)) + "/৫" : "") +
        " · 👀 " + bn(e.reads) + "</small>" +
        (open ? '<p class="f17-text">' + esc(e.text) + "</p>" +
          '<div class="f16-rate"><span>রেটিং দিন:</span>' + starsHtml(e) + "</div>" : "") +
        '<div class="f17-actions">' +
        '<button type="button" class="st-btn" data-f17-read="' + esc(e.id) + '">' +
        (open ? "📖 বন্ধ করুন" : "📖 পড়ুন") + "</button>" +
        '<button type="button" class="f16-vote-btn' + (voted ? " f16-vote-on" : "") +
        '" data-f17-vote="' + esc(e.id) + '">' +
        (voted ? "❤️ আপনার ভোট" : "🤍 ভোট দিন") + "</button>" +
        (e.own ? '<button type="button" class="st-btn" data-f17-share="' + esc(e.id) +
          '">🔗 গল্পের লিংক পাঠান</button>' +
          '<button type="button" class="st-btn" data-f17-del="' + esc(e.id) +
          '">🗑️ মুছুন</button>' : "") +
        "</div></div></div>";
    }).join("") + "</div>" +
      '<ol class="f16-steps"><li><b>১</b> গল্প লিখুন</li><li><b>২</b> ভোট দিন</li>' +
      '<li><b>৩</b> সেরা গল্প শেয়ার করুন</li></ol>';
    box.innerHTML = html;
    box.querySelectorAll("[data-f17-read]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-f17-read");
        var e = state.entries.filter(function (x) { return x.id === id; })[0];
        if (openId === id) { openId = ""; render(); return; }
        openId = id;
        if (e && state.readIds.indexOf(id) < 0) {
          e.reads += 1; state.readIds.push(id); saveState();
        }
        render();
      });
    });
    box.querySelectorAll("[data-f17-vote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-f17-vote");
        state.entries.forEach(function (e) {
          if (e.id === state.votedId && e.id !== id)
            e.votes = Math.max(0, e.votes - 1);
          if (e.id === id)
            e.votes = state.votedId === id ? Math.max(0, e.votes - 1) : e.votes + 1;
        });
        state.votedId = state.votedId === id ? "" : id;
        saveState(); render();
      });
    });
    box.querySelectorAll("[data-f17-star]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-f17-star").split(":");
        var id = parts[0], n = Number(parts[1]);
        var e = state.entries.filter(function (x) { return x.id === id; })[0];
        if (!e) return;
        var old = state.ratings[id] || 0;
        if (old) e.ratingSum = Math.max(0, e.ratingSum - old);
        else e.ratingCount += 1;
        e.ratingSum += n;
        state.ratings[id] = n;
        saveState(); render();
      });
    });
    box.querySelectorAll("[data-f17-share]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var e = state.entries.filter(function (x) {
          return x.id === btn.getAttribute("data-f17-share");
        })[0];
        if (!e) return;
        var url = location.origin + location.pathname + "?storyAdd=" +
          encodePayload({ id: e.id, title: e.title, place: e.place,
            district: e.district, slug: e.slug, author: authorOf(e),
            date: e.date, text: e.text }) + "#weekly-best-story";
        shareOrCopy("✍️ আমার ভ্রমণ গল্প: " + e.title + " — " + e.place +
          "\nপড়ে ভোট দিন 👇", url, $("f17Status"));
      });
    });
    box.querySelectorAll("[data-f17-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-f17-del");
        state.entries = state.entries.filter(function (e) { return e.id !== id; });
        if (state.votedId === id) state.votedId = "";
        saveState(); render();
        $("f17Status").textContent = "🗑️ গল্প মুছে গেছে।";
      });
    });
    drawCanvas();
  }

  /* ---------- লিংক: বন্ধুর গল্প / ভোট ---------- */
  function handleIncoming() {
    var params = new URLSearchParams(location.search);
    var add = params.get("storyAdd");
    if (add) {
      var data = decodePayload(add);
      if (data && data.title) {
        var entry = cleanEntry(data);
        entry.own = false; entry.votes = 0;
        entry.ratingSum = 0; entry.ratingCount = 0; entry.reads = 0;
        if (!state.entries.some(function (e) { return e.id === entry.id; })) {
          state.entries.unshift(entry);
          state.entries = state.entries.slice(0, 12);
          saveState();
          $("f17Status").textContent = "✅ বন্ধুর গল্প যোগ হয়েছে — পড়ে ভোট দিন।";
        } else {
          $("f17Status").textContent = "ℹ️ এই গল্প আগেই যোগ আছে।";
        }
        openId = entry.id;
      }
    }
    var ret = params.get("storyVoteReturn");
    if (ret) {
      var rdata = decodePayload(ret);
      if (rdata && rdata.id && rdata.voteId) {
        if (state.voteIds.indexOf(rdata.voteId) >= 0) {
          $("f17Status").textContent = "ℹ️ এই ভোট আগেই যোগ হয়েছে।";
        } else {
          var target = state.entries.filter(function (e) {
            return e.id === rdata.id;
          })[0];
          if (target) {
            target.votes += 1;
            state.voteIds.push(rdata.voteId);
            saveState();
            $("f17Status").textContent = "❤️ বন্ধুর ভোট যোগ হয়েছে — “" +
              target.title + "” এখন " + bn(target.votes) + " ভোট।";
          } else {
            $("f17Status").textContent =
              "⚠️ ভোটের গল্পটা এই ফোনে নেই — আগে গল্পের লিংক খুলুন।";
          }
        }
      }
    }
    var ask = params.get("storyVoteAsk");
    if (ask) {
      var adata = decodePayload(ask);
      var panel = $("f17FriendVote");
      if (adata && Array.isArray(adata.items) && adata.items.length && panel) {
        panel.hidden = false;
        panel.innerHTML = "<h3>❤️ এই সপ্তাহের সেরা গল্পে ভোট দিন</h3>" +
          "<p>বন্ধু আপনার ভোট চেয়েছেন। পছন্দের গল্প বাছুন — ফেরত লিংক পাঠালেই ভোট যোগ হবে।</p>" +
          '<div class="f16-friend-opts">' + adata.items.slice(0, 12).map(function (it) {
            return '<button type="button" class="f16-friend-opt" data-f17-ask="' +
              esc(it.id) + '"><b>' + esc(it.title) + "</b><small>📍 " +
              esc(it.place) + " · ✍️ " + esc(it.author) + "</small></button>";
          }).join("") + "</div>" +
          '<p class="st-status" id="f17AskStatus" aria-live="polite"></p>';
        panel.querySelectorAll("[data-f17-ask]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            panel.querySelectorAll("[data-f17-ask]").forEach(function (b) {
              b.classList.toggle("f16-friend-on", b === btn);
            });
            var back = location.origin + location.pathname + "?storyVoteReturn=" +
              encodePayload({ id: btn.getAttribute("data-f17-ask"),
                voteId: newId("v") }) + "#weekly-best-story";
            shareOrCopy("❤️ সপ্তাহের সেরা গল্পে আমার ভোট — এই লিংক খুললেই ভোট যোগ হবে 👇",
              back, $("f17AskStatus"));
          });
        });
        panel.scrollIntoView({ behavior: "smooth" });
      }
    }
  }

  /* ---------- ফর্ম ---------- */
  function fillPlaces() {
    var sel = $("f17Slug");
    if (!sel) return;
    sel.innerHTML = '<option value="">জায়গা বাছুন (ছবির জন্য)</option>' +
      PLACES.map(function (p) {
        return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
          " (" + esc(p.district) + ")</option>";
      }).join("");
  }
  function importOwnStories() {
    var stories = [];
    try {
      var raw = JSON.parse(localStorage.getItem("vrg-future10") || "null");
      if (raw && Array.isArray(raw.stories)) stories = raw.stories;
    } catch (e) {}
    if (!stories.length) {
      $("f17Status").textContent =
        "ℹ️ ভ্রমণ গল্প টুলে সেভ করা গল্প এই ব্রাউজারে নেই — আগে সেখানে গল্প লিখে সেভ করুন, অথবা নিচে সরাসরি যোগ করুন।";
      return;
    }
    var added = 0;
    stories.forEach(function (s) {
      var entry = cleanEntry({ id: s.id, title: s.title, place: s.place,
        district: s.district, date: s.date, text: s.text,
        author: state.name || accountName, own: true });
      if (!entry.title) return;
      if (state.entries.some(function (e) { return e.id === entry.id; })) return;
      state.entries.unshift(entry); added++;
    });
    state.entries = state.entries.slice(0, 12);
    saveState(); render();
    $("f17Status").textContent = added
      ? "✅ " + bn(added) + "টি গল্প যোগ হয়েছে।" +
        (weekEntries().length ? "" : " (তারিখ এই সপ্তাহের বাইরে হলে সেরা গল্পের তালিকায় আসবে না।)")
      : "ℹ️ আপনার গল্পগুলো আগেই যোগ আছে।";
  }
  function init() {
    fillPlaces();
    applyState();
    render();
    handleIncoming();
    render();
    loadAccount();
    if (window.VRGAuth && window.VRGAuth.onUser) {
      window.VRGAuth.onUser(function () { loadAccount(); applyState(); render(); });
    }
    logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
    $("f17Slug").addEventListener("change", function () {
      var p = BY_SLUG[$("f17Slug").value];
      if (p) { $("f17Place").value = p.name; $("f17District").value = p.district; }
    });
    $("f17Upload").addEventListener("change", function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () { uploadImg = img; drawCanvas();
        $("f17Status").textContent = "🖼️ নিজের ছবি কার্ডে বসেছে (ফোনেই থাকে)।"; };
      img.src = URL.createObjectURL(file);
    });
    $("f17Import").addEventListener("click", importOwnStories);
    $("f17Add").addEventListener("click", function () {
      var title = $("f17Title").value.trim();
      var text = $("f17Text").value.trim();
      if (!title || !text) {
        $("f17Status").textContent = "⚠️ শিরোনাম আর গল্প দুটোই লিখুন।";
        return;
      }
      state.name = $("f17Name").value.trim().slice(0, 100);
      var entry = cleanEntry({
        id: newId("w"), title: title,
        place: $("f17Place").value.trim() || "বাংলাদেশ",
        district: $("f17District").value.trim(),
        slug: $("f17Slug").value, author: state.name || accountName,
        date: $("f17Date").value || dhakaDate(0), text: text, own: true
      });
      state.entries.unshift(entry);
      state.entries = state.entries.slice(0, 12);
      openId = entry.id;
      saveState(); render();
      $("f17Status").textContent = entry.week === THIS_WEEK
        ? "✅ গল্প এই সপ্তাহের তালিকায় যোগ হয়েছে — ভোটের লিংক বন্ধুদের পাঠান।"
        : "✅ গল্প সেভ হয়েছে, তবে তারিখ এই সপ্তাহের বাইরে বলে সেরা গল্পের তালিকায় নেই।";
    });
    $("f17VoteLink").addEventListener("click", function () {
      var r = ranked();
      if (!r.length) {
        $("f17Status").textContent = "⚠️ আগে এই সপ্তাহের গল্প যোগ করুন।";
        return;
      }
      var url = location.origin + location.pathname + "?storyVoteAsk=" +
        encodePayload({ week: THIS_WEEK, items: r.map(function (e) {
          return { id: e.id, title: e.title, place: e.place,
                   author: authorOf(e) };
        }) }) + "#weekly-best-story";
      shareOrCopy("🏆 এই সপ্তাহের সেরা ভ্রমণ গল্প কোনটা? ভোট দিন 👇",
        url, $("f17Status"));
    });
    $("f17Download").addEventListener("click", function () {
      if (!best()) {
        $("f17Status").textContent = "⚠️ আগে এই সপ্তাহের গল্প যোগ করুন।";
        return;
      }
      drawCanvas();
      downloadCanvas($("f17Canvas"), "soptaher-sera-golpo.png", $("f17Status"));
    });
    $("f17Caption").addEventListener("click", function () {
      var e = best();
      if (!e) {
        $("f17Status").textContent = "⚠️ আগে এই সপ্তাহের গল্প যোগ করুন।";
        return;
      }
      shareOrCopy("🏆 সপ্তাহের সেরা গল্প: " + e.title + " — " + e.place +
        "\n✍️ " + authorOf(e) + " · ❤️ " + bn(e.votes) + " ভোট" +
        "\n#ভ্রমণআরগল্প #সপ্তাহেরসেরাগল্প #ভ্রমণগল্প",
        "https://vromonargolpo.com/smart-tools/weekly-best-story", $("f17Status"));
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();


/* ==== js/future18-tools.js ==== */
/* Future18 — জেলা পাসপোর্ট।
   খোলা পাসপোর্টের মতো দুই পাতা: বামে নাম, ঘোরা জেলা/৬৪, প্রোগ্রেস,
   গ্রেড ও পয়েন্ট; ডানে ঘোরা জেলার গোল স্ট্যাম্প (মাস-বছরসহ)।
   স্ট্যাম্প আসে আসল তথ্য থেকে — প্রোফাইলের ঘোরা জেলা, ভ্রমণ গ্রেডের
   টিক (তারিখসহ), আর নিজে যোগ করা স্ট্যাম্প। বানানো জেলা দেখানো হয় না।
   নিজের স্ট্যাম্প ও নাম লগইন থাকলে অ্যাকাউন্টে (future18Json),
   না থাকলে ব্রাউজারে সেভ। শেয়ার কার্ডে মেইন লোগো হুবহু +
   vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("district-passport")) return;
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
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var BY_SLUG = {}, BY_NAME = {};
  DISTRICTS.forEach(function (d) { BY_SLUG[d.slug] = d; BY_NAME[d.name] = d; });
  var GRADE_PLACES = (window.TRAVEL_GRADE || {}).places || [];
  var GRADE_BY_SLUG = {};
  GRADE_PLACES.forEach(function (p) { GRADE_BY_SLUG[p.slug] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var COLORS = ["#0d47a1", "#f57c00", "#c62828", "#2e7d32", "#6a1b9a",
    "#00838f", "#ad1457", "#4527a0", "#ef6c00"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bn1(n) { return bn(Number(n || 0).toFixed(1)); }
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
  function gradeOf(p) {
    return p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "A-" :
      p >= 50 ? "B" : p >= 40 ? "C" : "D";
  }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    return bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]);
  }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    if (!m) return "";
    return MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]);
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 ক্যাপশন কপি হয়েছে।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }

  /* ---------- অবস্থা ---------- */
  var settings = { name: "", stamps: {} }; /* stamps: slug -> "YYYY-MM" */
  var accountName = "";
  var grade = { visited: [], visitedAt: {}, customName: "" };
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    settings.name = String(raw.name || "").slice(0, 100);
    settings.stamps = {};
    if (raw.stamps && typeof raw.stamps === "object") {
      Object.keys(raw.stamps).slice(0, 64).forEach(function (slug) {
        var ym = String(raw.stamps[slug] || "");
        if (BY_SLUG[slug] && /^\d{4}-\d{2}$/.test(ym)) settings.stamps[slug] = ym;
      });
    }
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future18") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future18", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture18) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 20000);
      if (!json) {
        var note = $("f18SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture18(json)
        .then(function (ok) {
          var el = $("f18SaveNote");
          if (el) el.textContent = ok
            ? "☁️ নিজের স্ট্যাম্প ও নাম আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 স্ট্যাম্প এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function applyGrade(d) {
    if (!d || typeof d !== "object") return;
    grade.visited = (Array.isArray(d.visited) ? d.visited : [])
      .filter(function (s) { return GRADE_BY_SLUG[s]; });
    grade.visitedAt = {};
    (Array.isArray(d.visitedAt) ? d.visitedAt : []).forEach(function (x) {
      var m = String(x).split("|");
      if (GRADE_BY_SLUG[m[0]] && /^\d{4}-\d{2}-\d{2}$/.test(m[1] || "")) grade.visitedAt[m[0]] = m[1];
    });
    grade.customName = String(d.customName || "").slice(0, 100);
  }
  try { applyGrade(JSON.parse(localStorage.getItem("vrg-travel-grade") || "null")); } catch (e) {}

  function cardName() {
    return settings.name.trim() || accountName || grade.customName.trim() || "ভ্রমণপ্রেমী";
  }
  /* সব উৎস মিলিয়ে স্ট্যাম্প: slug -> {district, ym, source} */
  function allStamps() {
    var map = {};
    try {
      (JSON.parse(localStorage.getItem("vrg-visited-districts") || "[]") || [])
        .forEach(function (slug) {
          if (BY_SLUG[slug]) map[slug] = { ym: "", source: "profile" };
        });
    } catch (e) {}
    grade.visited.forEach(function (slug) {
      var p = GRADE_BY_SLUG[slug], d = p && BY_NAME[p.district];
      if (!d) return;
      var ym = (grade.visitedAt[slug] || "").slice(0, 7);
      if (!map[d.slug]) map[d.slug] = { ym: ym, source: "grade" };
      else if (ym && (!map[d.slug].ym || ym < map[d.slug].ym)) map[d.slug].ym = ym;
    });
    Object.keys(settings.stamps).forEach(function (slug) {
      if (!map[slug]) map[slug] = { ym: settings.stamps[slug], source: "own" };
      else if (!map[slug].ym) map[slug].ym = settings.stamps[slug];
    });
    return Object.keys(map).map(function (slug) {
      return { slug: slug, name: BY_SLUG[slug].name,
               division: BY_SLUG[slug].division || "",
               ym: map[slug].ym, source: map[slug].source };
    }).sort(function (a, b) {
      if (a.ym && b.ym && a.ym !== b.ym) return a.ym < b.ym ? -1 : 1;
      if (a.ym && !b.ym) return -1;
      if (!a.ym && b.ym) return 1;
      return a.name < b.name ? -1 : 1;
    });
  }
  function stats() {
    var pts = 0;
    grade.visited.forEach(function (s) { pts += GRADE_BY_SLUG[s].points || 0; });
    pts = Math.round(pts * 100) / 100;
    var stamps = allStamps();
    return { stamps: stamps, visited: stamps.length,
             remaining: 64 - stamps.length,
             pct: Math.round(stamps.length / 64 * 100),
             points: pts, grade: gradeOf(pts), places: grade.visited.length };
  }

  /* ---------- পেজের পাসপোর্ট ---------- */
  function stampHtml(st, i) {
    var color = COLORS[i % COLORS.length];
    return '<div class="f18-stamp" style="--stamp:' + color + '">' +
      '<b>' + esc(st.name) + '</b>' +
      '<small>' + (st.ym ? esc(monthLabel(st.ym)) : "ঘোরা হয়েছে") + '</small>' +
      '<span class="f18-stamp-tick">✓</span></div>';
  }
  function render() {
    var s = stats();
    var shown = s.stamps.slice(0, 9);
    var ownList = Object.keys(settings.stamps).map(function (slug) {
      return { slug: slug, name: BY_SLUG[slug].name, ym: settings.stamps[slug] };
    });
    $("f18Result").innerHTML =
      '<div class="f18-passport">' +
      '<div class="f18-page f18-page-left">' +
      '<span class="f18-pass-badge">🇧🇩 বাংলাদেশ ভ্রমণ পাসপোর্ট</span>' +
      '<h3>' + esc(cardName()) + '</h3>' +
      '<div class="f18-big"><b>' + bn(s.visited) + ' / ৬৪</b><span>জেলা ঘোরা</span></div>' +
      '<div class="f12-progress"><i style="width:' + s.pct + '%"></i></div>' +
      '<div class="f18-grade-row"><span class="f18-grade">' + esc(s.grade) + '</span>' +
      '<span><b>' + bn1(s.points) + ' পয়েন্ট</b><small>ভ্রমণ গ্রেড · ' +
      bn(s.places) + 'টি জায়গা</small></span></div>' +
      '<p class="f18-left-note">স্ট্যাম্প আসে প্রোফাইলের ঘোরা জেলা, ভ্রমণ গ্রেডের টিক আর নিজে যোগ করা স্ট্যাম্প থেকে।</p>' +
      '</div>' +
      '<div class="f18-page f18-page-right">' +
      '<p class="f18-stamps-title">জেলার স্ট্যাম্প</p>' +
      (shown.length
        ? '<div class="f18-stamps">' + shown.map(stampHtml).join("") + '</div>' +
          (s.stamps.length > 9
            ? '<p class="f18-more">আরও ' + bn(s.stamps.length - 9) + 'টি জেলার স্ট্যাম্প কার্ডের তালিকায় আছে</p>' : "")
        : '<p class="st-note">এখনো কোনো স্ট্যাম্প নেই — নিচে জেলা বেছে প্রথম স্ট্যাম্প যোগ করুন, অথবা <a href="' +
          root() + 'profile">প্রোফাইলে</a> ঘোরা জেলা টিক দিন / <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> জায়গায় টিক দিন।</p>') +
      '</div></div>' +
      '<div class="f12-stats f13-stats3">' +
      '<div class="f12-stat"><b>' + bn(s.visited) + 'টি</b><span>ঘোরা জেলা</span></div>' +
      '<div class="f12-stat"><b>' + bn(s.remaining) + 'টি</b><span>বাকি জেলা</span></div>' +
      '<div class="f12-stat"><b>' + bn(s.pct) + '%</b><span>বাংলাদেশ সম্পন্ন</span></div></div>' +
      (s.stamps.length
        ? '<div class="f12-list">' + s.stamps.map(function (st) {
            return '<span>📍 ' + esc(st.name) +
              (st.ym ? ' <small>(' + esc(monthLabel(st.ym)) + ')</small>' : '') + '</span>';
          }).join("") + '</div>' : "") +
      (ownList.length
        ? '<p class="f16-label">নিজে যোগ করা স্ট্যাম্প <small>(মুছতে চাইলে ✕ চাপুন)</small></p>' +
          '<div class="f18-own">' + ownList.map(function (o) {
            return '<span>' + esc(o.name) + ' · ' + esc(monthLabel(o.ym)) +
              ' <button type="button" class="f18-del" data-del="' + esc(o.slug) +
              '" aria-label="' + esc(o.name) + ' স্ট্যাম্প মুছুন">✕</button></span>';
          }).join("") + '</div>' : "") +
      '<ol class="f16-steps"><li><b>১</b> জেলা ঘুরুন</li>' +
      '<li><b>২</b> স্ট্যাম্প নিন</li><li><b>৩</b> পাসপোর্ট শেয়ার করুন</li></ol>';
    document.querySelectorAll("[data-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        delete settings.stamps[btn.getAttribute("data-del")];
        saveSettings(); render();
        $("f18Status").textContent = "🗑️ স্ট্যাম্প মোছা হয়েছে।";
      });
    });
    drawCard(s);
  }

  /* ---------- শেয়ার কার্ড (1080×1350) ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; render(); };
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 20) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 3;
    }
    return size;
  }
  function drawStamp(ctx, cx, cy, r, st, i) {
    var color = COLORS[i % COLORS.length];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((i % 5) - 2) * 0.045);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r - 12, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = "center";
    fitFont(ctx, st.name, r * 1.7, 34, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(st.name, 0, -2);
    ctx.font = "700 24px 'Hind Siliguri',sans-serif";
    ctx.fillText(st.ym ? monthLabel(st.ym) : "ঘোরা হয়েছে", 0, 34);
    ctx.font = "900 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("✓", 0, -r + 40);
    ctx.restore();
  }
  function drawCard(s) {
    s = s || stats();
    var c = $("f18Canvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#e3f0fd"); g.addColorStop(1, "#fff8ee");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* তারিখ বামে, মেইন লোগো ডানে হুবহু */
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 64, 84);
    if (logoReady) {
      var lw = 210, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, W - 64 - lw, 28, lw, lh);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "900 62px 'Noto Serif Bengali',serif";
    ctx.fillText("জেলা পাসপোর্ট", W / 2, 208);
    ctx.fillStyle = "#f57c00";
    roundRect(ctx, W / 2 - 90, 230, 180, 10, 5); ctx.fill();
    /* খোলা পাসপোর্ট */
    var px = 64, py = 282, pw = W - 128, ph = 640;
    ctx.shadowColor = "rgba(11,42,82,.22)"; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
    roundRect(ctx, px, py, pw, ph, 34);
    ctx.fillStyle = "#fffdf6"; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "#e3d3ae"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = "#e8ddc2"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2, py + 26); ctx.lineTo(W / 2, py + ph - 26); ctx.stroke();
    /* বাম পাতা */
    var lx = px + 44, lw2 = pw / 2 - 88;
    ctx.textAlign = "left";
    roundRect(ctx, lx, py + 40, 330, 52, 26);
    ctx.fillStyle = "#0d47a1"; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 27px 'Hind Siliguri',sans-serif";
    ctx.fillText("🇧🇩 বাংলাদেশ ভ্রমণ পাসপোর্ট", lx + 24, py + 76);
    ctx.fillStyle = "#0b2a52";
    fitFont(ctx, cardName(), lw2, 52, "900", "'Noto Serif Bengali',serif");
    ctx.fillText(cardName(), lx, py + 168);
    ctx.fillStyle = "#f57c00";
    ctx.font = "900 84px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(s.visited) + " / ৬৪", lx, py + 278);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("জেলা ঘোরা", lx, py + 326);
    roundRect(ctx, lx, py + 352, lw2, 26, 13);
    ctx.fillStyle = "#e3eefb"; ctx.fill();
    if (s.pct > 0) {
      roundRect(ctx, lx, py + 352, Math.max(26, lw2 * s.pct / 100), 26, 13);
      var pg = ctx.createLinearGradient(lx, 0, lx + lw2, 0);
      pg.addColorStop(0, "#ffb300"); pg.addColorStop(1, "#f57c00");
      ctx.fillStyle = pg; ctx.fill();
    }
    /* গ্রেড রিং */
    var gx = lx + 62, gy = py + 478;
    ctx.beginPath(); ctx.arc(gx, gy, 58, 0, Math.PI * 2);
    ctx.strokeStyle = "#e3eefb"; ctx.lineWidth = 14; ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, s.points / 100));
    ctx.strokeStyle = "#f57c00"; ctx.lineCap = "round"; ctx.stroke(); ctx.lineCap = "butt";
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.font = "900 44px 'Hind Siliguri',sans-serif";
    ctx.fillText(s.grade, gx, gy + 16);
    ctx.textAlign = "left";
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn1(s.points) + " পয়েন্ট", lx + 148, gy - 2);
    ctx.fillStyle = "#607d9b"; ctx.font = "700 28px 'Hind Siliguri',sans-serif";
    ctx.fillText("ভ্রমণ গ্রেড · " + bn(s.places) + "টি জায়গা", lx + 148, gy + 42);
    /* ডান পাতা — স্ট্যাম্প */
    var rx = W / 2 + 44, rw = pw / 2 - 88;
    ctx.textAlign = "left"; ctx.fillStyle = "#0b2a52";
    ctx.font = "900 34px 'Noto Serif Bengali',serif";
    ctx.fillText("জেলার স্ট্যাম্প", rx, py + 76);
    var shown = s.stamps.slice(0, 9);
    if (shown.length) {
      shown.forEach(function (st, i) {
        var col = i % 3, row = Math.floor(i / 3);
        drawStamp(ctx, rx + rw / 6 + col * rw / 3, py + 196 + row * 178, 78, st, i);
      });
      if (s.stamps.length > 9) {
        ctx.textAlign = "center"; ctx.fillStyle = "#607d9b";
        ctx.font = "700 28px 'Hind Siliguri',sans-serif";
        ctx.fillText("আরও " + bn(s.stamps.length - 9) + "টি জেলার স্ট্যাম্প আছে",
          rx + rw / 2, py + ph - 34);
      }
    } else {
      ctx.fillStyle = "#607d9b"; ctx.font = "700 30px 'Hind Siliguri',sans-serif";
      ctx.fillText("এখনো স্ট্যাম্প নেই —", rx, py + 180);
      ctx.fillText("প্রথম জেলা ঘুরলেই স্ট্যাম্প বসবে।", rx, py + 228);
    }
    /* হিসাব */
    var stats3 = [[bn(s.visited) + "টি", "ঘোরা জেলা"],
                  [bn(s.remaining) + "টি", "বাকি জেলা"],
                  [bn(s.pct) + "%", "বাংলাদেশ সম্পন্ন"]];
    stats3.forEach(function (it, i) {
      var x = 104 + i * 300;
      roundRect(ctx, x, 966, 272, 118, 26);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.strokeStyle = "#d7e6f7"; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
      ctx.font = "900 46px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[0], x + 136, 1024);
      ctx.fillStyle = "#607d9b"; ctx.font = "700 27px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[1], x + 136, 1062);
    });
    /* নিচের বার — লিংক লক, বাঁকা কমলা দাগ */
    roundRect(ctx, 64, 1130, W - 128, 156, 30);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের জেলা পাসপোর্ট জানতে আসুন", W / 2, 1192);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var base = "vromonargolpo", tld = ".com";
    var bw = ctx.measureText(base).width, tw = ctx.measureText(tld).width;
    var sx = W / 2 - (bw + tw) / 2;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(base, sx, 1248);
    ctx.fillStyle = "#ffb300";
    ctx.fillText(tld, sx + bw, 1248);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, 1266);
    ctx.quadraticCurveTo(W / 2, 1282, sx + bw + tw, 1262);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(sx + bw + tw + 16, 1260, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#f57c00"; ctx.fill();
  }

  /* ---------- ফর্ম ও ইভেন্ট ---------- */
  var sel = $("f18District");
  if (sel) {
    sel.innerHTML = DISTRICTS.map(function (d) {
      return '<option value="' + esc(d.slug) + '">' + esc(d.name) +
        (d.division ? " (" + esc(d.division) + ")" : "") + '</option>';
    }).join("");
  }
  if ($("f18Month")) $("f18Month").value = dhakaToday().slice(0, 7);
  if ($("f18Name")) $("f18Name").value = settings.name;
  $("f18Add").addEventListener("click", function () {
    var slug = sel ? sel.value : "";
    var ym = ($("f18Month") && $("f18Month").value) || dhakaToday().slice(0, 7);
    if (!BY_SLUG[slug]) { $("f18Status").textContent = "⚠️ আগে জেলা বাছুন।"; return; }
    if (!/^\d{4}-\d{2}$/.test(ym)) ym = dhakaToday().slice(0, 7);
    var existed = allStamps().some(function (st) { return st.slug === slug; });
    settings.stamps[slug] = ym;
    saveSettings(); render();
    $("f18Status").textContent = existed
      ? "✅ " + BY_SLUG[slug].name + " স্ট্যাম্পের মাস হালনাগাদ হয়েছে (" + monthLabel(ym) + ")।"
      : "🎉 " + BY_SLUG[slug].name + " জেলার স্ট্যাম্প যোগ হয়েছে (" + monthLabel(ym) + ")।";
  });
  $("f18Name").addEventListener("input", function () {
    settings.name = this.value.slice(0, 100);
    saveSettings(); render();
  });
  $("f18Download").addEventListener("click", function () {
    drawCard();
    downloadCanvas($("f18Canvas"), "district-passport.png", $("f18Status"));
  });
  $("f18Caption").addEventListener("click", function () {
    var s = stats();
    copyText("🛂 আমার জেলা পাসপোর্ট: " + bn(s.visited) + "/৬৪ জেলা ঘোরা (" +
      bn(s.pct) + "%), গ্রেড " + s.grade + " · " + bn1(s.points) + " পয়েন্ট!\n" +
      "নিজের জেলা পাসপোর্ট বানান: https://vromonargolpo.com/smart-tools/district-passport\n" +
      "#ভ্রমণআরগল্প #জেলাপাসপোর্ট #৬৪জেলা", $("f18Status"));
  });

  /* ---------- অ্যাকাউন্ট থেকে আসল তথ্য ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadTravelGrade) {
        jobs.push(window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && Array.isArray(g.visited) && g.visited.length) applyGrade(g);
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture18) {
        jobs.push(window.VRGAuth.loadFuture18().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        if ($("f18Name")) $("f18Name").value = settings.name;
        render();
        var el = $("f18SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — নিজের স্ট্যাম্প ও নাম অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  render();
  pullAccount();
})();


/* ==== js/future19-tools.js ==== */
/* Future19 — আমার ভ্রমণ সিনেমা কার্ড, জেলা ব্যাজ সংগ্রহ,
   ভ্রমণ বছর ক্যালেন্ডার।
   সিনেমা কার্ড: নিজের ছবি (ফোনেই থাকে) বা বেছে নেওয়া জায়গার আসল
   ছবি ফিল্মের ফ্রেমে; খরচ নিজে লেখা, আনুমানিক।
   ব্যাজ ও ক্যালেন্ডার আসে আসল তথ্য থেকে — প্রোফাইলের ঘোরা জেলা,
   ভ্রমণ গ্রেডের টিক (তারিখসহ) আর জেলা পাসপোর্টের স্ট্যাম্প।
   লেখা/পরিকল্পনা লগইন থাকলে অ্যাকাউন্টে (future19Json), না থাকলে
   ব্রাউজারে সেভ। শেয়ার কার্ডে মেইন লোগো হুবহু +
   vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("travel-cinema-card") && !$("district-badge-collection") &&
      !$("travel-year-calendar")) return;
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
  var PLACES = ((window.SMART_TOOLS || {}).places || []).filter(function (p) {
    return p.district !== "বান্দরবান" && p.name.indexOf("সাজেক") === -1;
  });
  var DISTRICTS = (window.SMART_TOOLS || {}).districts || [];
  var PLACE_BY_SLUG = {}, DIST_BY_SLUG = {}, DIST_BY_NAME = {};
  PLACES.forEach(function (p) { PLACE_BY_SLUG[p.slug] = p; });
  DISTRICTS.forEach(function (d) { DIST_BY_SLUG[d.slug] = d; DIST_BY_NAME[d.name] = d; });
  var GRADE_PLACES = (window.TRAVEL_GRADE || {}).places || [];
  var GRADE_BY_SLUG = {};
  GRADE_PLACES.forEach(function (p) { GRADE_BY_SLUG[p.slug] = p; });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var MONTHS_SHORT = ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];
  var COLORS = ["#c89212", "#f57c00", "#0d47a1", "#00897b", "#7b1fa2",
    "#1976d2", "#c62828", "#ef6c00", "#2e7d32", "#00838f", "#ad1457", "#4527a0"];
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function bn1(n) { return bn(Number(n || 0).toFixed(1)); }
  function money(n) {
    n = Math.round(Number(n) || 0);
    return "৳" + bn(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","));
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function root() { var p = location.pathname.split("/").filter(Boolean); var i = p.indexOf("smart-tools"); if (i < 0) return "./"; var up = (p.length - 1 - i) + (i > 0 && p[i - 1] === "en" ? 1 : 0); return up > 0 ? "../".repeat(up) : "./"; }
  function currentUser() {
    try { return window.VRGAuth && window.VRGAuth.user ? window.VRGAuth.user() : null; }
    catch (e) { return null; }
  }
  function gradeOf(p) {
    return p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "A-" :
      p >= 50 ? "B" : p >= 40 ? "C" : "D";
  }
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function monthLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    return m ? MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function monthShort(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    return m ? MONTHS_SHORT[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function copyText(text, el) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = "📋 ক্যাপশন কপি হয়েছে।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 18) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 3;
    }
    return size;
  }
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; renderAll(); };
  function drawHeader(ctx, W, title) {
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 64, 84);
    if (logoReady) {
      var lw = 210, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, W - 64 - lw, 28, lw, lh);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, title, W - 160, 62, "900", "'Noto Serif Bengali',serif");
    ctx.fillText(title, W / 2, 208);
    ctx.fillStyle = "#f57c00";
    roundRect(ctx, W / 2 - 90, 230, 180, 10, 5); ctx.fill();
  }
  function drawBottomBar(ctx, W, line) {
    roundRect(ctx, 64, 1130, W - 128, 156, 30);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText(line, W / 2, 1192);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var base = "vromonargolpo", tld = ".com";
    var bw = ctx.measureText(base).width, tw = ctx.measureText(tld).width;
    var sx = W / 2 - (bw + tw) / 2;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(base, sx, 1248);
    ctx.fillStyle = "#ffb300";
    ctx.fillText(tld, sx + bw, 1248);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, 1266);
    ctx.quadraticCurveTo(W / 2, 1282, sx + bw + tw, 1262);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(sx + bw + tw + 16, 1260, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#f57c00"; ctx.fill();
  }
  function bgGradient(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#e3f0fd"); g.addColorStop(1, "#fff8ee");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- অবস্থা ---------- */
  var thisYear = Number(dhakaToday().slice(0, 4));
  var settings = {
    cinema: { slug: "coxs-bazar-sea-beach", title: "", name: "", tags: "",
              budget: "", days: "", from: "", month: dhakaToday().slice(0, 7) },
    badgeName: "", calName: "", calYear: thisYear, plans: {}
  };
  var accountName = "";
  var grade = { visited: [], visitedAt: {}, customName: "" };
  var passportStamps = {};
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    var c = (raw.cinema && typeof raw.cinema === "object") ? raw.cinema : {};
    settings.cinema = {
      slug: PLACE_BY_SLUG[c.slug] ? c.slug : settings.cinema.slug,
      title: String(c.title || "").slice(0, 120),
      name: String(c.name || "").slice(0, 100),
      tags: String(c.tags || "").slice(0, 120),
      budget: String(c.budget || "").replace(/[^0-9]/g, "").slice(0, 9),
      days: String(c.days || "").replace(/[^0-9]/g, "").slice(0, 3),
      from: String(c.from || "").slice(0, 80),
      month: /^\d{4}-\d{2}$/.test(c.month || "") ? c.month : dhakaToday().slice(0, 7)
    };
    settings.badgeName = String(raw.badgeName || "").slice(0, 100);
    settings.calName = String(raw.calName || "").slice(0, 100);
    var y = Number(raw.calYear);
    settings.calYear = (y >= 2000 && y <= thisYear + 2) ? y : thisYear;
    settings.plans = {};
    if (raw.plans && typeof raw.plans === "object") {
      Object.keys(raw.plans).slice(0, 60).forEach(function (ym) {
        if (/^\d{4}-\d{2}$/.test(ym) && String(raw.plans[ym] || "").trim())
          settings.plans[ym] = String(raw.plans[ym]).slice(0, 100);
      });
    }
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future19") || "null")); } catch (e) {}
  try {
    var f18 = JSON.parse(localStorage.getItem("vrg-future18") || "null");
    if (f18 && f18.stamps && typeof f18.stamps === "object") passportStamps = f18.stamps;
  } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future19", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture19) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 20000);
      if (!json) {
        var shown = false;
        ["f19CinemaSaveNote", "f19BadgeSaveNote", "f19CalSaveNote"]
          .forEach(function (id) {
            var el = $(id);
            if (el) { shown = true; el.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।"; }
          });
        if (!shown) {
          var st = document.querySelector("[data-tool-page] .st-status");
          if (st) st.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        }
        return;
      }
      window.VRGAuth.saveFuture19(json)
        .then(function (ok) {
          ["f19CinemaSaveNote", "f19BadgeSaveNote", "f19CalSaveNote"].forEach(function (id) {
            var el = $(id);
            if (el) el.textContent = ok
              ? "☁️ লেখা ও পরিকল্পনা আপনার অ্যাকাউন্টে সেভ আছে। নিজের ছবি ফোনেই থাকে।"
              : "💾 লেখা এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
          });
        }).catch(function () {});
    }, 500);
  }
  function applyGrade(d) {
    if (!d || typeof d !== "object") return;
    grade.visited = (Array.isArray(d.visited) ? d.visited : [])
      .filter(function (s) { return GRADE_BY_SLUG[s]; });
    grade.visitedAt = {};
    (Array.isArray(d.visitedAt) ? d.visitedAt : []).forEach(function (x) {
      var m = String(x).split("|");
      if (GRADE_BY_SLUG[m[0]] && /^\d{4}-\d{2}-\d{2}$/.test(m[1] || "")) grade.visitedAt[m[0]] = m[1];
    });
    grade.customName = String(d.customName || "").slice(0, 100);
  }
  try { applyGrade(JSON.parse(localStorage.getItem("vrg-travel-grade") || "null")); } catch (e) {}
  function cardName(custom) {
    return String(custom || "").trim() || accountName ||
      grade.customName.trim() || "ভ্রমণপ্রেমী";
  }
  function totalPoints() {
    var pts = 0;
    grade.visited.forEach(function (s) { pts += GRADE_BY_SLUG[s].points || 0; });
    return Math.round(pts * 100) / 100;
  }
  /* ঘোরা জেলা: slug -> {ym} (প্রোফাইল + গ্রেড টিক + পাসপোর্ট স্ট্যাম্প) */
  function visitedDistricts() {
    var map = {};
    try {
      (JSON.parse(localStorage.getItem("vrg-visited-districts") || "[]") || [])
        .forEach(function (slug) { if (DIST_BY_SLUG[slug]) map[slug] = { ym: "" }; });
    } catch (e) {}
    grade.visited.forEach(function (slug) {
      var p = GRADE_BY_SLUG[slug], d = p && DIST_BY_NAME[p.district];
      if (!d) return;
      var ym = (grade.visitedAt[slug] || "").slice(0, 7);
      if (!map[d.slug]) map[d.slug] = { ym: ym };
      else if (ym && (!map[d.slug].ym || ym < map[d.slug].ym)) map[d.slug].ym = ym;
    });
    Object.keys(passportStamps || {}).forEach(function (slug) {
      var ym = String(passportStamps[slug] || "");
      if (!DIST_BY_SLUG[slug] || !/^\d{4}-\d{2}$/.test(ym)) return;
      if (!map[slug]) map[slug] = { ym: ym };
      else if (!map[slug].ym) map[slug].ym = ym;
    });
    return map;
  }

  /* ================= 🎬 সিনেমা কার্ড ================= */
  var ownImg = null, placeImg = null, placeImgSlug = "";
  function cinemaPlace() { return PLACE_BY_SLUG[settings.cinema.slug] || PLACES[0] || {}; }
  function loadPlaceImg() {
    var p = cinemaPlace();
    if (!p.img || placeImgSlug === p.slug) return;
    placeImgSlug = p.slug;
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () { placeImg = img; drawCinema(); };
    img.onerror = function () { placeImg = null; drawCinema(); };
    img.src = p.img;
  }
  function cinemaTags() {
    return settings.cinema.tags.split(",").map(function (t) { return t.trim(); })
      .filter(Boolean).slice(0, 3);
  }
  function renderCinema() {
    if (!$("travel-cinema-card")) return;
    var p = cinemaPlace(), c = settings.cinema;
    $("f19CinemaResult").innerHTML =
      '<p class="st-note">🎬 <b>' + esc(c.title.trim() || p.name || "আমার ভ্রমণ") +
      '</b> · 📍 ' + esc(p.name || "") + (p.district ? " (" + esc(p.district) + ")" : "") +
      ' · <a href="' + root() + 'posts/' + esc(p.slug || "") + '">গাইড পড়ুন →</a>' +
      (ownImg ? '<br>📱 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।'
              : (p.credit ? '<br>ছবি: ' + esc(p.credit) : "")) + '</p>' +
      '<ol class="f16-steps"><li><b>১</b> ছবি বাছুন</li>' +
      '<li><b>২</b> সিনেমা কার্ড বানান</li><li><b>৩</b> শেয়ার করুন</li></ol>';
    loadPlaceImg();
    drawCinema();
  }
  function drawCinema() {
    var cv = $("f19CinemaCanvas");
    if (!cv) return;
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    var p = cinemaPlace(), c = settings.cinema;
    bgGradient(ctx, W, H);
    drawHeader(ctx, W, "আমার ভ্রমণ সিনেমা কার্ড");
    /* ফিল্ম ফ্রেম */
    var fx = 64, fy = 282, fw = W - 128, fh = 800;
    ctx.shadowColor = "rgba(5,20,43,.4)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16;
    roundRect(ctx, fx, fy, fw, fh, 42);
    ctx.fillStyle = "#071a36"; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(255,179,0,.45)"; ctx.lineWidth = 2; ctx.stroke();
    /* ফিল্মের ছিদ্র */
    ctx.fillStyle = "#e8eef6";
    for (var i = 0; i < 8; i++) {
      roundRect(ctx, fx + 26, fy + 42 + i * 96, 34, 56, 12); ctx.fill();
      roundRect(ctx, fx + fw - 60, fy + 42 + i * 96, 34, 56, 12); ctx.fill();
    }
    /* ছবি */
    var ix = fx + 92, iy = fy + 40, iw = fw - 184, ih = 430;
    ctx.save();
    roundRect(ctx, ix, iy, iw, ih, 28); ctx.clip();
    var img = ownImg || placeImg;
    if (img && img.naturalWidth) {
      var sc = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
    } else {
      var ig = ctx.createLinearGradient(ix, iy, ix, iy + ih);
      ig.addColorStop(0, "#42a5f5"); ig.addColorStop(1, "#0d47a1");
      ctx.fillStyle = ig; ctx.fillRect(ix, iy, iw, ih);
    }
    var tg = ctx.createLinearGradient(0, iy + ih - 190, 0, iy + ih);
    tg.addColorStop(0, "rgba(4,18,38,0)"); tg.addColorStop(1, "rgba(4,18,38,.82)");
    ctx.fillStyle = tg; ctx.fillRect(ix, iy, iw, ih);
    ctx.restore();
    /* পিল: জায়গা বামে, মাস ডানে */
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    var placeTxt = p.district || p.name || "";
    var pw1 = ctx.measureText(placeTxt).width + 52;
    roundRect(ctx, ix + 26, iy + 26, pw1, 58, 29);
    ctx.fillStyle = "rgba(255,255,255,.94)"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    ctx.fillText(placeTxt, ix + 26 + pw1 / 2, iy + 66);
    var monthTxt = monthLabel(c.month);
    var pw2 = ctx.measureText(monthTxt).width + 52;
    roundRect(ctx, ix + iw - 26 - pw2, iy + 26, pw2, 58, 29);
    ctx.fillStyle = "rgba(7,26,54,.82)"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(monthTxt, ix + iw - 26 - pw2 / 2, iy + 66);
    /* প্লে বাটন গ্লো-রিংসহ */
    var cx = W / 2, cy = iy + ih / 2 - 26;
    ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,179,0,.28)"; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fill();
    var pg = ctx.createRadialGradient(cx - 18, cy - 20, 8, cx, cy, 58);
    pg.addColorStop(0, "#ffb300"); pg.addColorStop(1, "#f57c00");
    ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 26); ctx.lineTo(cx - 16, cy + 26); ctx.lineTo(cx + 30, cy);
    ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill();
    /* শিরোনাম ছবির নিচে */
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 14;
    fitFont(ctx, c.title.trim() || p.name || "আমার ভ্রমণ", iw - 60, 58, "900",
      "'Noto Serif Bengali',serif");
    ctx.fillText(c.title.trim() || p.name || "আমার ভ্রমণ", cx, iy + ih - 34);
    ctx.shadowBlur = 0;
    /* সোনালি বাঁকা দাগ + অভিনয়ে */
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 130, fy + 522);
    ctx.quadraticCurveTo(cx, fy + 538, cx + 130, fy + 518);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(cx, fy + 530, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffb300"; ctx.fill();
    ctx.fillStyle = "#fff";
    fitFont(ctx, "অভিনয়ে: " + cardName(c.name) + "  |  " + monthTxt,
      fw - 220, 42, "800", "'Hind Siliguri',sans-serif");
    ctx.fillText("অভিনয়ে: " + cardName(c.name) + "  |  " + monthTxt, cx, fy + 592);
    /* ট্যাগ চিপ */
    var tags = cinemaTags();
    if (tags.length) {
      ctx.font = "800 30px 'Hind Siliguri',sans-serif";
      var widths = tags.map(function (t) { return ctx.measureText(t).width + 56; });
      var total = widths.reduce(function (a, b) { return a + b; }, 0) + (tags.length - 1) * 22;
      var tx = cx - total / 2;
      tags.forEach(function (t, i) {
        roundRect(ctx, tx, fy + 622, widths[i], 56, 28);
        ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center";
        ctx.fillText(t, tx + widths[i] / 2, fy + 660);
        tx += widths[i] + 22;
      });
    }
    /* গ্লাস স্ট্যাট বার */
    var sx = fx + 92, sw = fw - 184, sy = fy + 700;
    roundRect(ctx, sx, sy, sw, 72, 22);
    ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2; ctx.stroke();
    var stats = [
      [c.budget ? money(c.budget) : "—", "আনুমানিক খরচ"],
      [c.days ? bn(c.days) + " দিন" : "—", "ভ্রমণ"],
      [c.from.trim() ? c.from.trim() + " থেকে" : "—", "শুরু"]
    ];
    stats.forEach(function (it, i) {
      var x = sx + sw * (i + 0.5) / 3;
      if (i) {
        ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + sw * i / 3, sy + 14);
        ctx.lineTo(sx + sw * i / 3, sy + 58); ctx.stroke();
      }
      ctx.textAlign = "center"; ctx.fillStyle = "#ffb300";
      fitFont(ctx, it[0], sw / 3 - 30, 34, "900", "'Hind Siliguri',sans-serif");
      ctx.fillText(it[0], x, sy + 38);
      ctx.fillStyle = "#bcd3ee"; ctx.font = "700 23px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[1], x, sy + 64);
    });
    drawBottomBar(ctx, W, "নিজের সিনেমা কার্ড বানাতে আসুন");
  }

  /* ================= 🏅 জেলা ব্যাজ ================= */
  function badgeList() {
    var visited = visitedDistricts();
    return DISTRICTS.map(function (d, i) {
      var v = visited[d.slug];
      return { slug: d.slug, name: d.name, division: d.division || "",
               visited: !!v, ym: v ? v.ym : "", color: COLORS[i % COLORS.length] };
    });
  }
  function badgeStats() {
    var list = badgeList();
    var got = list.filter(function (b) { return b.visited; });
    return { list: list, got: got, count: got.length,
             remaining: 64 - got.length,
             pct: Math.round(got.length / 64 * 100) };
  }
  function renderBadge() {
    if (!$("district-badge-collection")) return;
    var s = badgeStats();
    var filter = ($("f19BadgeFilter") && $("f19BadgeFilter").value) || "all";
    var shown = s.list.filter(function (b) {
      return filter === "all" || (filter === "visited") === b.visited;
    });
    $("f19BadgeResult").innerHTML =
      '<div class="f19-badge-band"><div><span>সংগ্রহ হয়েছে</span>' +
      '<b>' + bn(s.count) + ' <small>/ ৬৪ জেলা</small></b></div>' +
      '<span class="f19-badge-pct">সম্পন্ন ' + bn(s.pct) + '%</span>' +
      '<div class="f19-badge-bar"><i style="width:' + s.pct + '%"></i></div></div>' +
      (s.count === 0
        ? '<p class="st-note">এখনো কোনো ব্যাজ সংগ্রহ হয়নি — <a href="' + root() +
          'profile">প্রোফাইলে</a> ঘোরা জেলা টিক দিন, <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> জায়গায় টিক দিন, অথবা <a href="' + root() + 'smart-tools/district-passport">জেলা পাসপোর্টে</a> স্ট্যাম্প যোগ করুন — ব্যাজ নিজে নিজে আসবে।</p>'
        : "") +
      '<div class="f19-badges">' + shown.map(function (b) {
        return '<div class="f19-badge' + (b.visited ? "" : " f19-badge-off") + '">' +
          '<span class="f19-medal" style="--medal:' + b.color + '">' +
          '<i class="f19-ribbon"></i><b>' + (b.visited ? "✓" : "?") + '</b>' +
          (b.visited ? '<small>★</small>' : "") + '</span>' +
          '<strong>' + esc(b.name) + '</strong>' +
          '<span>' + (b.visited ? (b.ym ? esc(monthShort(b.ym)) : "ঘোরা হয়েছে") : "বাকি") +
          '</span></div>';
      }).join("") + '</div>' +
      '<ol class="f16-steps"><li><b>১</b> জেলা ঘুরুন</li>' +
      '<li><b>২</b> ব্যাজ নিন</li><li><b>৩</b> সংগ্রহ শেয়ার করুন</li></ol>';
    drawBadge(s);
  }
  function drawMedal(ctx, cx, cy, r, b) {
    /* ফিতা */
    ctx.fillStyle = b.visited ? "#0d47a1" : "#c7d2e0";
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.55); ctx.lineTo(cx - r * 0.1, cy + r * 0.55);
    ctx.lineTo(cx - r * 0.26, cy + r * 1.28); ctx.lineTo(cx - r * 0.42, cy + r * 1.05);
    ctx.lineTo(cx - r * 0.58, cy + r * 1.28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = b.visited ? "#f57c00" : "#aebdd2";
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.1, cy + r * 0.55); ctx.lineTo(cx + r * 0.42, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.58, cy + r * 1.28); ctx.lineTo(cx + r * 0.42, cy + r * 1.05);
    ctx.lineTo(cx + r * 0.26, cy + r * 1.28); ctx.closePath(); ctx.fill();
    /* ডট-রিং */
    ctx.fillStyle = b.visited ? "#e8a812" : "#c7d2e0";
    for (var i = 0; i < 24; i++) {
      var a = i / 24 * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    var g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r * 0.92);
    if (b.visited) { g.addColorStop(0, "#ffffff55"); g.addColorStop(0.25, b.color); g.addColorStop(1, b.color); }
    else { g.addColorStop(0, "#f2f6fb"); g.addColorStop(1, "#dde7f2"); }
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = b.visited ? "#fff" : "#c7d2e0"; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = b.visited ? "#fff" : "#7d92ad";
    ctx.font = "900 " + Math.round(r * 0.85) + "px 'Hind Siliguri',sans-serif";
    ctx.fillText(b.visited ? "✓" : "?", cx, cy + r * 0.28);
    if (b.visited) {
      ctx.fillStyle = "#ffd54f";
      ctx.font = "900 " + Math.round(r * 0.42) + "px 'Hind Siliguri',sans-serif";
      ctx.fillText("★", cx, cy + r * 0.72);
    }
  }
  function drawBadge(s) {
    var cv = $("f19BadgeCanvas");
    if (!cv) return;
    s = s || badgeStats();
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    bgGradient(ctx, W, H);
    drawHeader(ctx, W, "জেলা ব্যাজ সংগ্রহ");
    /* সারাংশ ব্যান্ড */
    var bx = 64, by = 282, bw = W - 128, bh = 150;
    var g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, "#0d47a1"); g.addColorStop(1, "#071a36");
    roundRect(ctx, bx, by, bw, bh, 32);
    ctx.fillStyle = g; ctx.fill();
    ctx.textAlign = "left"; ctx.fillStyle = "#bcd3ee";
    ctx.font = "800 30px 'Hind Siliguri',sans-serif";
    ctx.fillText("সংগ্রহ হয়েছে — " + cardName(settings.badgeName), bx + 40, by + 52);
    ctx.fillStyle = "#fff";
    ctx.font = "900 64px 'Hind Siliguri',sans-serif";
    ctx.fillText(bn(s.count) + " / ৬৪ জেলা", bx + 40, by + 122);
    var pctTxt = "সম্পন্ন " + bn(s.pct) + "%";
    ctx.font = "900 32px 'Hind Siliguri',sans-serif";
    var pw = ctx.measureText(pctTxt).width + 56;
    roundRect(ctx, bx + bw - 40 - pw, by + 34, pw, 60, 30);
    ctx.fillStyle = "#f57c00"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.fillText(pctTxt, bx + bw - 40 - pw / 2, by + 76);
    roundRect(ctx, bx + 40, by + bh - 26, bw - 80, 14, 7);
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fill();
    if (s.pct > 0) {
      roundRect(ctx, bx + 40, by + bh - 26, Math.max(14, (bw - 80) * s.pct / 100), 14, 7);
      ctx.fillStyle = "#ffb300"; ctx.fill();
    }
    /* ১২টি ব্যাজ: সংগ্রহ আগে, তারপর বাকি */
    var ordered = s.got.concat(s.list.filter(function (b) { return !b.visited; }));
    var shown = ordered.slice(0, 12);
    shown.forEach(function (b, i) {
      var col = i % 4, row = Math.floor(i / 4);
      var cx = 64 + (W - 128) * (col + 0.5) / 4;
      var cy = 548 + row * 196;
      drawMedal(ctx, cx, cy, 62, b);
      ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
      fitFont(ctx, b.name, (W - 128) / 4 - 16, 34, "900", "'Hind Siliguri',sans-serif");
      ctx.fillText(b.name, cx, cy + 122);
      ctx.fillStyle = b.visited ? "#f57c00" : "#7d92ad";
      ctx.font = "700 26px 'Hind Siliguri',sans-serif";
      ctx.fillText(b.visited ? (b.ym ? monthShort(b.ym) : "ঘোরা হয়েছে") : "বাকি", cx, cy + 156);
    });
    if (s.count > 12 || s.remaining > 0) {
      ctx.textAlign = "center"; ctx.fillStyle = "#607d9b";
      ctx.font = "700 28px 'Hind Siliguri',sans-serif";
      ctx.fillText(s.count > 12
        ? "আরও " + bn(s.count - 12) + "টি ব্যাজ সংগ্রহে আছে · বাকি " + bn(s.remaining) + " জেলা"
        : "বাকি " + bn(s.remaining) + " জেলার ব্যাজ এখনো সংগ্রহ হয়নি", W / 2, 1096);
    }
    drawBottomBar(ctx, W, "নিজের জেলা ব্যাজ সংগ্রহ জানতে আসুন");
  }

  /* ================= 📅 বছর ক্যালেন্ডার ================= */
  function calData(year) {
    var months = [];
    for (var m = 1; m <= 12; m++) months.push({ places: [], districts: {}, points: 0 });
    var yearPlaces = 0, yearDistricts = {}, yearPoints = 0;
    grade.visited.forEach(function (slug) {
      var date = grade.visitedAt[slug] || "";
      if (Number(date.slice(0, 4)) !== year) return;
      var p = GRADE_BY_SLUG[slug];
      var idx = Number(date.slice(5, 7)) - 1;
      if (idx < 0 || idx > 11) return;
      months[idx].places.push(p.name);
      months[idx].districts[p.district] = true;
      months[idx].points += p.points || 0;
      yearPlaces++;
      yearDistricts[p.district] = true;
      yearPoints += p.points || 0;
    });
    return { months: months, yearPlaces: yearPlaces,
             yearDistricts: Object.keys(yearDistricts).length,
             yearPoints: Math.round(yearPoints * 100) / 100,
             totalPoints: totalPoints() };
  }
  function planFor(year, idx) {
    var ym = year + "-" + ("0" + (idx + 1)).slice(-2);
    return settings.plans[ym] || "";
  }
  function renderCalendar() {
    if (!$("travel-year-calendar")) return;
    var year = settings.calYear, d = calData(year);
    $("f19CalResult").innerHTML =
      '<p class="f19-cal-year-pill">' + bn(year) + ' সালের ভ্রমণ</p>' +
      '<div class="f19-cal-grid">' + d.months.map(function (mo, i) {
        var plan = planFor(year, i);
        var visited = mo.places.length > 0;
        var names = Object.keys(mo.districts);
        return '<div class="f19-cal-card' + (visited ? " f19-cal-on" : "") +
          '" style="--cal:' + COLORS[i % COLORS.length] + '">' +
          '<span class="f19-cal-strip"></span>' +
          '<b>' + MONTHS_SHORT[i] + '</b>' +
          '<span class="f19-cal-tick">' + (visited ? "✓" : "+") + '</span>' +
          '<strong>' + (visited
            ? esc(names[0]) + (names.length > 1 ? " +" + bn(names.length - 1) : "")
            : (plan ? esc(plan) : "পরিকল্পনা করুন")) + '</strong>' +
          (visited
            ? '<small>' + bn(mo.places.length) + 'টি জায়গা</small>'
            : (plan ? '<small>পরিকল্পনা <button type="button" class="f19-plan-del" data-plan-del="' +
                year + "-" + ("0" + (i + 1)).slice(-2) + '" aria-label="পরিকল্পনা মুছুন">✕</button></small>'
                    : '<small>ফাঁকা মাস</small>')) +
          '</div>';
      }).join("") + '</div>' +
      '<div class="f19-cal-stats">' +
      '<div><b>' + bn(d.yearPlaces) + '</b><span>নতুন জায়গা</span></div>' +
      '<div><b>' + bn(d.yearDistricts) + '</b><span>জেলা</span></div>' +
      '<div><b>' + bn1(d.yearPoints) + '</b><span>এই বছরের পয়েন্ট</span></div>' +
      '<div><span class="f19-cal-grade">' + gradeOf(d.totalPoints) + '</span>' +
      '<span>মোট গ্রেড</span></div></div>' +
      (d.yearPlaces === 0
        ? '<p class="st-note">এই বছরে টিকের তারিখসহ কোনো জায়গা নেই — <a href="' + root() +
          'travel-grade">ভ্রমণ গ্রেডে</a> জায়গায় টিক দিলেই মাসের কার্ডে বসবে। ফাঁকা মাসে নিচে পরিকল্পনা যোগ করুন।</p>'
        : "") +
      '<ol class="f16-steps"><li><b>১</b> ভ্রমণ টিক দিন</li>' +
      '<li><b>২</b> ক্যালেন্ডার তৈরি</li><li><b>৩</b> শেয়ার করুন</li></ol>';
    document.querySelectorAll("[data-plan-del]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        delete settings.plans[btn.getAttribute("data-plan-del")];
        saveSettings(); renderCalendar();
        $("f19CalStatus").textContent = "🗑️ পরিকল্পনা মোছা হয়েছে।";
      });
    });
    drawCalendar(d);
  }
  function drawCalendar(d) {
    var cv = $("f19CalCanvas");
    if (!cv) return;
    var year = settings.calYear;
    d = d || calData(year);
    var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
    bgGradient(ctx, W, H);
    drawHeader(ctx, W, "ভ্রমণ বছর ক্যালেন্ডার");
    var pill = bn(year) + " সালের ভ্রমণ — " + cardName(settings.calName);
    ctx.font = "900 34px 'Hind Siliguri',sans-serif";
    var pw = Math.min(W - 160, ctx.measureText(pill).width + 72);
    roundRect(ctx, W / 2 - pw / 2, 262, pw, 62, 31);
    ctx.fillStyle = "#fff3e0"; ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#e65100";
    fitFont(ctx, pill, pw - 40, 34, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(pill, W / 2, 304);
    /* ১২ মাসের কার্ড */
    var gx = 64, gy = 352, gw = W - 128, cw = (gw - 3 * 22) / 4, ch = 168;
    d.months.forEach(function (mo, i) {
      var col = i % 4, row = Math.floor(i / 4);
      var x = gx + col * (cw + 22), y = gy + row * (ch + 22);
      var visited = mo.places.length > 0;
      var plan = planFor(year, i);
      var color = COLORS[i % COLORS.length];
      ctx.shadowColor = "rgba(11,42,82,.12)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      roundRect(ctx, x, y, cw, ch, 24);
      ctx.fillStyle = visited ? "#fff7ea" : "#f2f6fb"; ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = visited ? "#f57c00" : "#d7e6f7"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.save();
      roundRect(ctx, x, y, cw, ch, 24); ctx.clip();
      ctx.fillStyle = visited ? color : "#c7d2e0";
      ctx.fillRect(x, y, cw, 16);
      ctx.restore();
      ctx.textAlign = "center";
      ctx.fillStyle = visited ? "#0d47a1" : "#607d9b";
      ctx.font = "900 36px 'Hind Siliguri',sans-serif";
      ctx.fillText(MONTHS_SHORT[i], x + cw / 2, y + 62);
      ctx.beginPath(); ctx.arc(x + cw / 2, y + 102, 24, 0, Math.PI * 2);
      ctx.fillStyle = visited ? color : "#fff"; ctx.fill();
      if (!visited) { ctx.strokeStyle = "#b9cadd"; ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.fillStyle = visited ? "#fff" : "#7d92ad";
      ctx.font = "900 32px 'Hind Siliguri',sans-serif";
      ctx.fillText(visited ? "✓" : "+", x + cw / 2, y + 114);
      var names = Object.keys(mo.districts);
      var label = visited
        ? names[0] + (names.length > 1 ? " +" + bn(names.length - 1) : "")
        : (plan || "পরিকল্পনা করুন");
      ctx.fillStyle = visited ? "#0b2a52" : "#607d9b";
      fitFont(ctx, label, cw - 20, 30, visited ? "900" : "700", "'Hind Siliguri',sans-serif");
      ctx.fillText(label, x + cw / 2, y + 152);
    });
    /* স্ট্যাট বার */
    var sy = gy + 3 * (ch + 22) + 8;
    var g = ctx.createLinearGradient(gx, sy, gx + gw, sy + 130);
    g.addColorStop(0, "#0d47a1"); g.addColorStop(1, "#071a36");
    roundRect(ctx, gx, sy, gw, 130, 30);
    ctx.fillStyle = g; ctx.fill();
    var stats = [[bn(d.yearPlaces), "নতুন জায়গা"], [bn(d.yearDistricts), "জেলা"],
                 [bn1(d.yearPoints), "এই বছরের পয়েন্ট"]];
    stats.forEach(function (it, i) {
      var x = gx + gw * (i + 0.5) / 4;
      if (i) {
        ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx + gw * i / 4, sy + 22);
        ctx.lineTo(gx + gw * i / 4, sy + 108); ctx.stroke();
      }
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = "900 52px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[0], x, sy + 68);
      ctx.fillStyle = "#bcd3ee"; ctx.font = "700 26px 'Hind Siliguri',sans-serif";
      ctx.fillText(it[1], x, sy + 104);
    });
    var gx2 = gx + gw * 3.5 / 4;
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx + gw * 3 / 4, sy + 22);
    ctx.lineTo(gx + gw * 3 / 4, sy + 108); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx2, sy + 52, 40, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 6; ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    ctx.fillText(gradeOf(d.totalPoints), gx2, sy + 66);
    ctx.fillStyle = "#bcd3ee"; ctx.font = "700 26px 'Hind Siliguri',sans-serif";
    ctx.fillText("মোট গ্রেড", gx2, sy + 116);
    drawBottomBar(ctx, W, "নিজের ভ্রমণ বছর ক্যালেন্ডার জানতে আসুন");
  }

  function renderAll() {
    safeInit("travel-cinema-card", renderCinema);
    safeInit("district-badge-collection", renderBadge);
    safeInit("travel-year-calendar", renderCalendar);
  }

  /* ---------- ফর্ম ও ইভেন্ট ---------- */
  function fillInputs() {
    var c = settings.cinema;
    if ($("f19CinemaSlug")) $("f19CinemaSlug").value = c.slug;
    if ($("f19CinemaMonth")) $("f19CinemaMonth").value = c.month;
    if ($("f19CinemaTitle")) $("f19CinemaTitle").value = c.title;
    if ($("f19CinemaName")) $("f19CinemaName").value = c.name;
    if ($("f19CinemaTags")) $("f19CinemaTags").value = c.tags;
    if ($("f19CinemaBudget")) $("f19CinemaBudget").value = c.budget;
    if ($("f19CinemaDays")) $("f19CinemaDays").value = c.days;
    if ($("f19CinemaFrom")) $("f19CinemaFrom").value = c.from;
    if ($("f19BadgeName")) $("f19BadgeName").value = settings.badgeName;
    if ($("f19CalName")) $("f19CalName").value = settings.calName;
    if ($("f19CalYear")) $("f19CalYear").value = String(settings.calYear);
  }
  var slugSel = $("f19CinemaSlug");
  if (slugSel) {
    slugSel.innerHTML = PLACES.map(function (p) {
      return '<option value="' + esc(p.slug) + '">' + esc(p.name) +
        " (" + esc(p.district) + ")</option>";
    }).join("");
  }
  var yearSel = $("f19CalYear");
  if (yearSel) {
    var years = [];
    for (var y = thisYear + 1; y >= thisYear - 4; y--) years.push(y);
    yearSel.innerHTML = years.map(function (yy) {
      return '<option value="' + yy + '">' + bn(yy) + ' সাল</option>';
    }).join("");
  }
  var planMonthSel = $("f19CalPlanMonth");
  if (planMonthSel) {
    planMonthSel.innerHTML = MONTHS.map(function (m, i) {
      return '<option value="' + (i + 1) + '">' + m + '</option>';
    }).join("");
    planMonthSel.value = String(Number(dhakaToday().slice(5, 7)));
  }
  fillInputs();

  function bindCinema(id, key, max) {
    var el = $(id);
    if (!el) return;
    el.addEventListener("input", function () {
      settings.cinema[key] = this.value.slice(0, max);
      saveSettings(); renderCinema();
    });
    el.addEventListener("change", function () {
      settings.cinema[key] = this.value.slice(0, max);
      saveSettings(); renderCinema();
    });
  }
  bindCinema("f19CinemaSlug", "slug", 120);
  bindCinema("f19CinemaMonth", "month", 7);
  bindCinema("f19CinemaTitle", "title", 120);
  bindCinema("f19CinemaName", "name", 100);
  bindCinema("f19CinemaTags", "tags", 120);
  bindCinema("f19CinemaBudget", "budget", 9);
  bindCinema("f19CinemaDays", "days", 3);
  bindCinema("f19CinemaFrom", "from", 80);
  if ($("f19CinemaUpload")) {
    $("f19CinemaUpload").addEventListener("change", function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () {
        ownImg = img; renderCinema();
        $("f19CinemaStatus").textContent = "📱 নিজের ছবি বসেছে — ছবি ফোনেই থাকবে।";
      };
      img.onerror = function () {
        $("f19CinemaStatus").textContent = "⚠️ ছবিটা পড়া যায়নি, অন্য ছবি দিন।";
      };
      img.src = URL.createObjectURL(file);
    });
  }
  if ($("f19CinemaDownload")) $("f19CinemaDownload").addEventListener("click", function () {
    drawCinema();
    downloadCanvas($("f19CinemaCanvas"), "travel-cinema-card.png", $("f19CinemaStatus"));
  });
  if ($("f19CinemaCaption")) $("f19CinemaCaption").addEventListener("click", function () {
    var p = cinemaPlace(), c = settings.cinema;
    var tags = cinemaTags().map(function (t) { return "#" + t.replace(/\s+/g, ""); }).join(" ");
    copyText("🎬 " + (c.title.trim() || p.name) + " — অভিনয়ে: " + cardName(c.name) +
      " · 📍 " + (p.name || "") + " · " + monthLabel(c.month) +
      (c.budget ? "\nআনুমানিক খরচ " + money(c.budget) + " (যাচাই করে নিন)" : "") +
      "\nনিজের সিনেমা কার্ড বানান: https://vromonargolpo.com/smart-tools/travel-cinema-card\n" +
      "#ভ্রমণআরগল্প #সিনেমাকার্ড " + tags, $("f19CinemaStatus"));
  });
  if ($("f19BadgeName")) $("f19BadgeName").addEventListener("input", function () {
    settings.badgeName = this.value.slice(0, 100);
    saveSettings(); drawBadge();
  });
  if ($("f19BadgeFilter")) $("f19BadgeFilter").addEventListener("change", renderBadge);
  if ($("f19BadgeDownload")) $("f19BadgeDownload").addEventListener("click", function () {
    drawBadge();
    downloadCanvas($("f19BadgeCanvas"), "district-badge-collection.png", $("f19BadgeStatus"));
  });
  if ($("f19BadgeCaption")) $("f19BadgeCaption").addEventListener("click", function () {
    var s = badgeStats();
    copyText("🏅 আমার জেলা ব্যাজ সংগ্রহ: " + bn(s.count) + "/৬৪ জেলা (" + bn(s.pct) +
      "% সম্পন্ন), বাকি " + bn(s.remaining) + " জেলা!\n" +
      "নিজের ব্যাজ সংগ্রহ দেখুন: https://vromonargolpo.com/smart-tools/district-badge-collection\n" +
      "#ভ্রমণআরগল্প #জেলাব্যাজ #৬৪জেলা", $("f19BadgeStatus"));
  });
  if ($("f19CalYear")) $("f19CalYear").addEventListener("change", function () {
    settings.calYear = Number(this.value) || thisYear;
    saveSettings(); renderCalendar();
  });
  if ($("f19CalName")) $("f19CalName").addEventListener("input", function () {
    settings.calName = this.value.slice(0, 100);
    saveSettings(); drawCalendar();
  });
  if ($("f19CalPlanAdd")) $("f19CalPlanAdd").addEventListener("click", function () {
    var month = Number(($("f19CalPlanMonth") || {}).value) || 1;
    var place = String(($("f19CalPlanPlace") || {}).value || "").trim().slice(0, 100);
    if (!place) { $("f19CalStatus").textContent = "⚠️ আগে কোথায় যেতে চান লিখুন।"; return; }
    var ym = settings.calYear + "-" + ("0" + month).slice(-2);
    settings.plans[ym] = place;
    if ($("f19CalPlanPlace")) $("f19CalPlanPlace").value = "";
    saveSettings(); renderCalendar();
    $("f19CalStatus").textContent = "✅ " + MONTHS[month - 1] + " " + bn(settings.calYear) +
      " — " + place + " পরিকল্পনা যোগ হয়েছে।";
  });
  if ($("f19CalDownload")) $("f19CalDownload").addEventListener("click", function () {
    drawCalendar();
    downloadCanvas($("f19CalCanvas"), "travel-year-calendar.png", $("f19CalStatus"));
  });
  if ($("f19CalCaption")) $("f19CalCaption").addEventListener("click", function () {
    var d = calData(settings.calYear);
    copyText("📅 আমার " + bn(settings.calYear) + " সালের ভ্রমণ ক্যালেন্ডার: " +
      bn(d.yearPlaces) + "টি নতুন জায়গা, " + bn(d.yearDistricts) + " জেলা, " +
      bn1(d.yearPoints) + " পয়েন্ট, মোট গ্রেড " + gradeOf(d.totalPoints) + "!\n" +
      "নিজের ক্যালেন্ডার বানান: https://vromonargolpo.com/smart-tools/travel-year-calendar\n" +
      "#ভ্রমণআরগল্প #ভ্রমণক্যালেন্ডার", $("f19CalStatus"));
  });

  /* ---------- অ্যাকাউন্ট থেকে আসল তথ্য ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      var jobs = [];
      if (window.VRGAuth.loadTravelGrade) {
        jobs.push(window.VRGAuth.loadTravelGrade().then(function (g) {
          if (g && Array.isArray(g.visited) && g.visited.length) applyGrade(g);
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture19) {
        jobs.push(window.VRGAuth.loadFuture19().then(function (json) {
          if (json) { try { cleanSettings(JSON.parse(json)); } catch (e) {} }
        }).catch(function () {}));
      }
      if (window.VRGAuth.loadFuture18) {
        jobs.push(window.VRGAuth.loadFuture18().then(function (json) {
          if (!json) return;
          try {
            var f18 = JSON.parse(json);
            if (f18 && f18.stamps && typeof f18.stamps === "object")
              passportStamps = f18.stamps;
          } catch (e) {}
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        fillInputs(); renderAll();
        ["f19CinemaSaveNote", "f19BadgeSaveNote", "f19CalSaveNote"].forEach(function (id) {
          var el = $(id);
          if (el) el.textContent = "☁️ লগইন করা আছে — লেখা ও পরিকল্পনা অ্যাকাউন্টেও সেভ হবে। নিজের ছবি ফোনেই থাকে।";
        });
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  renderAll();
  pullAccount();
})();


/* ==== js/future20-tools.js ==== */
/* Future20 — ভ্রমণ কুইজ চ্যালেঞ্জ (বন্ধু বনাম বন্ধু)।
   সাইটের নিজের ৪৭৯ প্রশ্নের ব্যাংক (js/quiz-data.js) থেকে ১০ প্রশ্ন,
   ২ মিনিট। চ্যালেঞ্জ লিংক পাঠালে বন্ধু হুবহু একই ১০ প্রশ্ন একই
   অপশন-ক্রমে খেলবে; শেষে ফেরত লিংক পাঠালে দুজনের স্কোর VS
   প্যানেলে ও শেয়ার কার্ডে দেখা যাবে। সার্ভারে কিছু সেভ হয় না —
   স্কোর লিংকেই থাকে (বানানো স্কোর দেখানো হয় না, লিংকের স্কোরই
   দেখায়)। নাম ও চ্যালেঞ্জের ইতিহাস লগইন থাকলে অ্যাকাউন্টে
   (future20Json), না থাকলে ব্রাউজারে সেভ। শেয়ার কার্ডে মেইন
   লোগো হুবহু + vromonargolpo.com লক। */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  if (!$("quiz-challenge")) return;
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
  var BANK = ((window.VRG_QUIZ || {}).questions || []).filter(function (q) {
    return q && q.q && Array.isArray(q.o) && q.o.length >= 2 &&
      typeof q.a === "number" && q.o[q.a] != null;
  });
  var BN = "০১২৩৪৫৬৭৮৯";
  var MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  var TOTAL_Q = 10, TIME_SEC = 120;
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
  function dhakaToday() {
    return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? bn(Number(m[3])) + " " + MONTHS[Math.max(0, Math.min(11, Number(m[2]) - 1))] + " " + bn(m[1]) : "";
  }
  function safePhoto(u) {
    u = String(u || "");
    return (/^https:\/\/[A-Za-z0-9.-]+\//.test(u) && u.length <= 500) ? u : "";
  }
  function copyText(text, el, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (el) el.textContent = okMsg || "📋 কপি হয়েছে।";
      }).catch(function () { if (el) el.textContent = text; });
    } else if (el) el.textContent = text;
  }
  function downloadCanvas(canvas, name, el) {
    canvas.toBlob(function (blob) {
      if (!blob) { if (el) el.textContent = "⚠️ ছবি তৈরি হয়নি, আবার চেষ্টা করুন।"; return; }
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "ভ্রমণ আর গল্প" })
          .then(function () { if (el) el.textContent = "📤 শেয়ার হয়েছে — Save Image দিলে Photos-এ থাকবে।"; })
          .catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      if (el) el.textContent = "⬇️ ডাউনলোড হয়েছে।";
    }, "image/png");
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitFont(ctx, text, maxW, start, weight, family) {
    var size = start;
    while (size > 18) {
      ctx.font = weight + " " + size + "px " + family;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 3;
    }
    return size;
  }
  /* লিংকে ডেটা: base64url(JSON) — ইউনিকোড নামও যাবে */
  function enc(obj) {
    var s = btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
    return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function dec(str) {
    try {
      str = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
      while (str.length % 4) str += "=";
      return JSON.parse(decodeURIComponent(escape(atob(str))));
    } catch (e) { return null; }
  }
  function mulberry(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- অবস্থা ---------- */
  var settings = { name: "", history: [] };
  var accountName = "", accountPhoto = "";
  function cleanPlayer(p) {
    if (!p || typeof p !== "object") return null;
    var score = (p.score == null) ? null :
      Math.max(0, Math.min(TOTAL_Q, Math.floor(Number(p.score) || 0)));
    return {
      name: String(p.name || "ভ্রমণপ্রেমী").slice(0, 100) || "ভ্রমণপ্রেমী",
      photo: safePhoto(p.photo), score: score
    };
  }
  function cleanSettings(raw) {
    if (!raw || typeof raw !== "object") return;
    settings.name = String(raw.name || "").slice(0, 100);
    settings.history = [];
    (Array.isArray(raw.history) ? raw.history : []).slice(0, 30).forEach(function (h) {
      if (!h || typeof h !== "object") return;
      var a = cleanPlayer(h.a), b = cleanPlayer(h.b);
      if (!a || !b) return;
      settings.history.push({
        id: String(h.id || "").slice(0, 40),
        date: /^\d{4}-\d{2}-\d{2}$/.test(h.date || "") ? h.date : dhakaToday(),
        a: a, b: b
      });
    });
  }
  try { cleanSettings(JSON.parse(localStorage.getItem("vrg-future20") || "null")); } catch (e) {}
  var saveTimer = null;
  function saveSettings() {
    try { localStorage.setItem("vrg-future20", JSON.stringify(settings)); } catch (e) {}
    if (!currentUser() || !window.VRGAuth || !window.VRGAuth.saveFuture20) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var json = accountJson(settings, 20000);
      if (!json) {
        var note = $("f20SaveNote") ||
          document.querySelector("[data-tool-page] .st-status");
        if (note) note.textContent = "💾 তথ্য বড় হয়ে গেছে — এই ব্রাউজারে সেভ আছে, অ্যাকাউন্টে সেভ হয়নি। পুরোনো কিছু মুছলে আবার সেভ হবে।";
        return;
      }
      window.VRGAuth.saveFuture20(json)
        .then(function (ok) {
          var el = $("f20SaveNote");
          if (el) el.textContent = ok
            ? "☁️ নাম ও চ্যালেঞ্জের ইতিহাস আপনার অ্যাকাউন্টে সেভ আছে।"
            : "💾 নাম ও ইতিহাস এই ব্রাউজারে সেভ আছে (অ্যাকাউন্ট সেভ চালু হতে Firebase নিয়ম Publish লাগবে)।";
        }).catch(function () {});
    }, 500);
  }
  function myName() {
    var v = String(($("f20Name") || {}).value || "").trim().slice(0, 100);
    return v || settings.name || accountName || "ভ্রমণপ্রেমী";
  }
  function recordHistory(id, a, b) {
    var found = null;
    settings.history.forEach(function (h) { if (h.id === id) found = h; });
    if (found) { found.a = a; found.b = b; found.date = dhakaToday(); }
    else settings.history.unshift({ id: id, date: dhakaToday(), a: a, b: b });
    settings.history = settings.history.slice(0, 30);
    saveSettings();
  }

  /* ---------- VS অবস্থা ---------- */
  var vs = null;            // {id, a:{name,photo,score}, b:{name,photo,score|null}}
  var inviteLink = "", returnLink = "";
  var incoming = null;      // বন্ধুর পাঠানো চ্যালেঞ্জ {id,seed,q,from}
  var session = null;       // চলমান খেলা

  function winnerText() {
    if (!vs || vs.b.score == null) return "⏳ বন্ধুর খেলার অপেক্ষায়";
    if (vs.a.score > vs.b.score) return "🏆 " + vs.a.name + " এগিয়ে আছেন";
    if (vs.b.score > vs.a.score) return "🏆 " + vs.b.name + " এগিয়ে আছেন";
    return "🤝 ড্র — দুজনেই সমান!";
  }
  function avatarHtml(p, cls) {
    if (p.photo) return '<img class="f20-avatar ' + cls + '" src="' + esc(p.photo) +
      '" alt="' + esc(p.name) + '" referrerpolicy="no-referrer" loading="lazy">';
    var ch = esc((p.name || "ভ").trim().charAt(0) || "ভ");
    return '<span class="f20-avatar f20-avatar-initial ' + cls + '" aria-hidden="true">' + ch + "</span>";
  }
  function playerHtml(p, label) {
    var score = (p.score == null) ? "?" : bn(p.score);
    var pct = (p.score == null) ? 0 : Math.round(p.score / TOTAL_Q * 100);
    return '<div class="f20-player">' + avatarHtml(p, "") +
      "<strong>" + esc(p.name) + "</strong>" +
      (label ? '<span class="f20-you">' + esc(label) + "</span>" : "") +
      '<span class="f20-score">' + score + "<small>/" + bn(TOTAL_Q) + "</small></span>" +
      '<span class="f20-bar"><i style="width:' + pct + '%"></i></span></div>';
  }
  function renderVs() {
    var box = $("f20Result");
    if (!box) return;
    if (!vs) {
      box.innerHTML =
        '<div class="f20-empty"><b>⚔️ বন্ধু বনাম বন্ধু — ' + bn(TOTAL_Q) +
        " প্রশ্ন, " + bn(2) + " মিনিট</b>" +
        "<p>নিজে খেলে চ্যালেঞ্জ লিংক বন্ধুকে পাঠান। বন্ধু হুবহু একই " +
        bn(TOTAL_Q) + "টি প্রশ্ন খেলে ফেরত লিংক পাঠালেই দুজনের স্কোর " +
        "পাশাপাশি দেখা যাবে — কে বেশি জানে বাংলাদেশ?</p></div>";
      return;
    }
    box.innerHTML =
      '<div class="f20-vs"><p class="f20-vs-band">বন্ধু বনাম বন্ধু — ' +
      bn(TOTAL_Q) + " প্রশ্ন — " + bn(2) + ' মিনিট</p>' +
      '<div class="f20-vs-grid">' + playerHtml(vs.a, "") +
      '<span class="f20-vs-badge">VS</span>' + playerHtml(vs.b, "") +
      '</div><p class="f20-winner">' + esc(winnerText()) + "</p></div>";
  }
  function renderHistory() {
    var box = $("f20History");
    if (!box) return;
    if (!settings.history.length) { box.innerHTML = ""; return; }
    var wins = 0, done = 0;
    settings.history.forEach(function (h) {
      if (h.b.score == null) return;
      done++;
      var meIsA = h.a.name === myName();
      var mine = meIsA ? h.a.score : h.b.score;
      var opp = meIsA ? h.b.score : h.a.score;
      if (mine > opp) wins++;
    });
    box.innerHTML = '<div class="f20-history"><h3>🗂️ আমার চ্যালেঞ্জের ইতিহাস</h3>' +
      '<p class="f20-history-sum">মোট ' + bn(settings.history.length) +
      "টি চ্যালেঞ্জ · শেষ হয়েছে " + bn(done) + "টি · জিতেছেন " + bn(wins) + "টিতে</p>" +
      settings.history.slice(0, 8).map(function (h) {
        return '<div class="f20-history-row"><span>' + esc(h.a.name) + " <b>" +
          bn(h.a.score) + "</b> — <b>" +
          (h.b.score == null ? "?" : bn(h.b.score)) + "</b> " + esc(h.b.name) +
          "</span><small>" + esc(prettyDate(h.date)) + "</small></div>";
      }).join("") + "</div>";
  }

  /* ---------- খেলা ---------- */
  function pickQuestions() {
    var order = shuffled(BANK.map(function (_, i) { return i; }), Math.random);
    var seen = {}, seenQ = {}, picked = [];
    for (var i = 0; i < order.length && picked.length < TOTAL_Q; i++) {
      var slug = String(BANK[order[i]].id || order[i]).split(":").pop();
      // একই প্রশ্নের লেখা (ভিন্ন সঠিক উত্তরসহ) এক খেলায় দুবার নয়
      if (seen[slug] || seenQ[BANK[order[i]].q]) continue;
      seen[slug] = 1;
      seenQ[BANK[order[i]].q] = 1;
      picked.push(order[i]);
    }
    return picked;
  }
  function optionsFor(qIndex, seed) {
    var q = BANK[qIndex];
    var rnd = mulberry((seed ^ Math.imul(qIndex + 1, 2654435761)) >>> 0);
    return shuffled(q.o.map(function (text, i) {
      return { text: text, correct: i === q.a };
    }), rnd);
  }
  function startGame(mode, qIndices, seed, challenger, id) {
    if (BANK.length < TOTAL_Q) {
      $("f20Status").textContent = "⚠️ প্রশ্ন লোড হয়নি, পেজটি আবার খুলুন।";
      return;
    }
    session = {
      mode: mode, q: qIndices, seed: seed, challenger: challenger || null,
      id: id || ("qc" + Date.now().toString(36) +
        Math.floor(Math.random() * 1e6).toString(36)),
      idx: 0, score: 0, locked: false,
      deadline: Date.now() + TIME_SEC * 1000, timer: null
    };
    $("f20Play").hidden = false;
    session.timer = setInterval(tickTimer, 250);
    tickTimer();
    showQuestion();
    $("f20Play").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function tickTimer() {
    if (!session) return;
    var left = Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000));
    var el = $("f20Timer");
    if (el) {
      el.textContent = "⏱️ " + bn(Math.floor(left / 60)) + ":" +
        bn(("0" + (left % 60)).slice(-2));
      el.classList.toggle("f20-timer-low", left <= 15);
    }
    if (left <= 0) finishGame(true);
  }
  function showQuestion() {
    if (!session) return;
    var qIndex = session.q[session.idx];
    var q = BANK[qIndex];
    session.locked = false;
    $("f20Progress").textContent = "প্রশ্ন " + bn(session.idx + 1) + " / " +
      bn(TOTAL_Q) + " · স্কোর " + bn(session.score);
    $("f20ProgressBar").style.width = Math.round(session.idx / TOTAL_Q * 100) + "%";
    $("f20Tag").textContent = q.tag || "বাংলাদেশ ভ্রমণ";
    $("f20Question").textContent = q.q;
    $("f20Why").textContent = "";
    var letters = ["ক", "খ", "গ", "ঘ", "ঙ"];
    $("f20Options").innerHTML = optionsFor(qIndex, session.seed).map(function (o, i) {
      return '<button type="button" class="f20-option" data-correct="' +
        (o.correct ? "1" : "0") + '"><span>' + letters[i] + "</span>" +
        esc(o.text) + "</button>";
    }).join("");
    Array.prototype.forEach.call($("f20Options").children, function (btn) {
      btn.addEventListener("click", function () { answer(btn); });
    });
  }
  function answer(btn) {
    if (!session || session.locked) return;
    session.locked = true;
    var q = BANK[session.q[session.idx]];
    var ok = btn.getAttribute("data-correct") === "1";
    if (ok) session.score++;
    Array.prototype.forEach.call($("f20Options").children, function (b) {
      b.disabled = true;
      if (b.getAttribute("data-correct") === "1") b.classList.add("f20-opt-right");
      else if (b === btn) b.classList.add("f20-opt-wrong");
    });
    $("f20Why").textContent = (ok ? "✅ ঠিক! " : "❌ ভুল। ") + (q.why || "");
    $("f20Progress").textContent = "প্রশ্ন " + bn(session.idx + 1) + " / " +
      bn(TOTAL_Q) + " · স্কোর " + bn(session.score);
    var answeredSession = session;
    setTimeout(function () {
      // মাঝখানে নতুন খেলা শুরু হলে পুরোনো timeout নতুন খেলায় গড়াবে না
      if (!session || session !== answeredSession) return;
      session.idx++;
      if (session.idx >= TOTAL_Q) finishGame(false);
      else showQuestion();
    }, 950);
  }
  function pageUrl(params) {
    return location.origin + location.pathname + "?" + params + "#quiz-challenge";
  }
  function finishGame(timedOut) {
    if (!session) return;
    clearInterval(session.timer);
    var s = session;
    session = null;
    $("f20Play").hidden = true;
    var me = { name: myName(), photo: accountPhoto, score: s.score };
    settings.name = me.name;
    if (s.mode === "accept" && s.challenger) {
      vs = { id: s.id, a: s.challenger, b: me };
      returnLink = pageUrl("qcr=" + enc({ v: 1, id: s.id, a: vs.a, b: vs.b }));
      inviteLink = "";
      $("f20Status").textContent = (timedOut ? "⏱️ সময় শেষ! " : "🎉 খেলা শেষ! ") +
        "আপনার স্কোর " + bn(s.score) + "/" + bn(TOTAL_Q) +
        " — এবার ফেরত লিংকটা " + vs.a.name + "-কে পাঠান।";
    } else {
      vs = { id: s.id, a: me, b: { name: "বন্ধু", photo: "", score: null } };
      inviteLink = pageUrl("qc=" + enc({
        v: 1, id: s.id, seed: s.seed, q: s.q, from: me
      }));
      returnLink = "";
      $("f20Status").textContent = (timedOut ? "⏱️ সময় শেষ! " : "🎉 খেলা শেষ! ") +
        "আপনার স্কোর " + bn(s.score) + "/" + bn(TOTAL_Q) +
        " — এবার চ্যালেঞ্জ লিংকটা বন্ধুকে পাঠান।";
    }
    recordHistory(vs.id, vs.a, vs.b);
    updateLinkButtons();
    renderVs(); renderHistory(); drawCard();
    $("quiz-challenge").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function updateLinkButtons() {
    var share = $("f20ShareLink");
    if (share) {
      share.hidden = !(inviteLink || returnLink);
      share.textContent = returnLink
        ? "📤 ফেরত লিংক পাঠান (ফলাফলসহ)"
        : "📤 বন্ধুকে চ্যালেঞ্জ পাঠান";
    }
  }

  /* ---------- লিংক থেকে আসা ---------- */
  function readIncoming() {
    var params = new URLSearchParams(location.search);
    var qc = dec(params.get("qc"));
    var qcr = dec(params.get("qcr"));
    if (qcr && qcr.a && qcr.b) {
      var a = cleanPlayer(qcr.a), b = cleanPlayer(qcr.b);
      if (a && b && a.score != null && b.score != null) {
        vs = { id: String(qcr.id || "").slice(0, 40), a: a, b: b };
        recordHistory(vs.id, a, b);
        $("f20Status").textContent = "🎉 চ্যালেঞ্জের ফলাফল এসেছে — " + winnerText() + "!";
        return;
      }
    }
    if (qc && Array.isArray(qc.q) && qc.from) {
      var from = cleanPlayer(qc.from);
      var q = qc.q.map(function (n) { return Math.floor(Number(n)); })
        .filter(function (n, i, arr) {
          return n >= 0 && n < BANK.length && arr.indexOf(n) === i;
        }).slice(0, TOTAL_Q);
      if (from && from.score != null && q.length === TOTAL_Q) {
        incoming = {
          id: String(qc.id || "").slice(0, 40),
          seed: Math.floor(Number(qc.seed) || 1) >>> 0,
          q: q, from: from
        };
        vs = { id: incoming.id, a: from,
               b: { name: myName(), photo: accountPhoto, score: null } };
        var box = $("f20Incoming");
        if (box) {
          box.hidden = false;
          box.innerHTML = "<b>⚔️ " + esc(from.name) + " আপনাকে চ্যালেঞ্জ পাঠিয়েছেন!</b>" +
            "<p>তাঁর স্কোর <b>" + bn(from.score) + "/" + bn(TOTAL_Q) +
            "</b> — হুবহু একই " + bn(TOTAL_Q) + "টি প্রশ্ন, " + bn(2) +
            " মিনিটে খেলে দেখুন পারবেন তো? শেষে ফেরত লিংক পাঠাতে ভুলবেন না।</p>";
        }
        $("f20Start").textContent = "⚔️ চ্যালেঞ্জ গ্রহণ করে খেলুন";
        $("f20Status").textContent = "⚔️ বন্ধুর চ্যালেঞ্জ এসেছে — নাম লিখে খেলা শুরু করুন।";
      }
    }
  }

  /* ---------- শেয়ার কার্ড (1080×1350) ---------- */
  var logoImg = new Image(), logoReady = false;
  logoImg.onload = function () { logoReady = true; drawCard(); };
  var photoCache = {};
  function loadPhoto(url) {
    if (!url) return null;
    if (photoCache[url]) return photoCache[url].img;
    var entry = { img: null };
    photoCache[url] = entry;
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = function () { entry.img = img; drawCard(); };
    img.onerror = function () { entry.img = null; };
    img.src = url;
    return null;
  }
  function drawAvatar(ctx, p, cx, cy, r, ring) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath();
    var img = loadPhoto(p.photo);
    if (img) {
      ctx.clip();
      var scale = Math.max((r * 2) / img.naturalWidth, (r * 2) / img.naturalHeight);
      var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    } else {
      ctx.fillStyle = ring; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = "900 " + Math.round(r * 0.95) + "px 'Hind Siliguri',sans-serif";
      ctx.fillText((p.name || "ভ").trim().charAt(0) || "ভ", cx, cy + r * 0.36);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = ring; ctx.lineWidth = 10; ctx.stroke();
  }
  function drawCard() {
    var canvas = $("f20Canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = 1080, H = 1350;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#e3f0fd"); g.addColorStop(1, "#fff8ee");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* হেডার: তারিখ বামে, মেইন লোগো ডানে হুবহু */
    ctx.textAlign = "left"; ctx.fillStyle = "#33506e";
    ctx.font = "700 32px 'Hind Siliguri',sans-serif";
    ctx.fillText(prettyDate(dhakaToday()), 64, 84);
    if (logoReady) {
      var lw = 210, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth;
      ctx.drawImage(logoImg, W - 64 - lw, 28, lw, lh);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#0b2a52";
    fitFont(ctx, "ভ্রমণ কুইজ চ্যালেঞ্জ", W - 160, 64, "900", "'Noto Serif Bengali',serif");
    ctx.fillText("ভ্রমণ কুইজ চ্যালেঞ্জ", W / 2, 212);
    ctx.fillStyle = "#f57c00";
    roundRect(ctx, W / 2 - 90, 234, 180, 10, 5); ctx.fill();
    ctx.fillStyle = "#33506e";
    ctx.font = "700 36px 'Hind Siliguri',sans-serif";
    ctx.fillText("বন্ধুকে চ্যালেঞ্জ পাঠান — কে বেশি জানে বাংলাদেশ?", W / 2, 302);
    /* গাঢ় ব্যান্ড */
    roundRect(ctx, 64, 340, W - 128, 92, 46);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("বন্ধু বনাম বন্ধু — " + bn(TOTAL_Q) + " প্রশ্ন — " + bn(2) + " মিনিট", W / 2, 398);
    var a = vs ? vs.a : { name: myName(), photo: accountPhoto, score: null };
    var b = vs ? vs.b : { name: "বন্ধু", photo: "", score: null };
    drawAvatar(ctx, a, 300, 610, 118, "#0d47a1");
    drawAvatar(ctx, b, 780, 610, 118, "#f57c00");
    /* VS ব্যাজ */
    ctx.beginPath(); ctx.arc(W / 2, 610, 62, 0, Math.PI * 2);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "900 52px 'Hind Siliguri',sans-serif";
    ctx.fillText("VS", W / 2, 630);
    [ [a, 300, "#0d47a1"], [b, 780, "#f57c00"] ].forEach(function (row) {
      var p = row[0], cx = row[1], color = row[2];
      ctx.fillStyle = "#0b2a52";
      fitFont(ctx, p.name, 400, 44, "900", "'Hind Siliguri',sans-serif");
      ctx.fillText(p.name, cx, 792);
      ctx.fillStyle = color;
      ctx.font = "900 84px 'Hind Siliguri',sans-serif";
      ctx.fillText((p.score == null ? "?" : bn(p.score)) + "/" + bn(TOTAL_Q), cx, 892);
      roundRect(ctx, cx - 170, 922, 340, 22, 11);
      ctx.fillStyle = "#dbe8f7"; ctx.fill();
      if (p.score != null && p.score > 0) {
        roundRect(ctx, cx - 170, 922, Math.max(22, 340 * p.score / TOTAL_Q), 22, 11);
        ctx.fillStyle = color; ctx.fill();
      }
    });
    /* বিজয়ী / অপেক্ষা ব্যাজ */
    var label = vs ? winnerText() : "⚔️ চ্যালেঞ্জ পাঠিয়ে বন্ধুকে হারান";
    ctx.font = "900 38px 'Hind Siliguri',sans-serif";
    var tw = Math.min(W - 180, ctx.measureText(label).width + 90);
    roundRect(ctx, W / 2 - tw / 2, 982, tw, 78, 39);
    var wg = ctx.createLinearGradient(W / 2 - tw / 2, 0, W / 2 + tw / 2, 0);
    wg.addColorStop(0, "#ffb300"); wg.addColorStop(1, "#f57c00");
    ctx.fillStyle = wg; ctx.fill();
    ctx.fillStyle = "#fff";
    fitFont(ctx, label, tw - 60, 38, "900", "'Hind Siliguri',sans-serif");
    ctx.fillText(label, W / 2, 1034);
    /* নিচের বার: লাইন + লিংক লক */
    roundRect(ctx, 64, 1130, W - 128, 156, 30);
    ctx.fillStyle = "#0b2a52"; ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 38px 'Hind Siliguri',sans-serif";
    ctx.fillText("নিজের কুইজ চ্যালেঞ্জ পাঠাতে আসুন", W / 2, 1192);
    ctx.font = "900 40px 'Hind Siliguri',sans-serif";
    var base = "vromonargolpo", tld = ".com";
    var bw = ctx.measureText(base).width, twd = ctx.measureText(tld).width;
    var sx = W / 2 - (bw + twd) / 2;
    ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText(base, sx, 1248);
    ctx.fillStyle = "#ffb300";
    ctx.fillText(tld, sx + bw, 1248);
    ctx.strokeStyle = "#f57c00"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, 1266);
    ctx.quadraticCurveTo(W / 2, 1282, sx + bw + twd, 1262);
    ctx.stroke(); ctx.lineCap = "butt";
    ctx.beginPath(); ctx.arc(sx + bw + twd + 16, 1260, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#f57c00"; ctx.fill();
  }

  /* ---------- বাটন ---------- */
  if ($("f20Name")) {
    $("f20Name").value = settings.name || "";
    $("f20Name").addEventListener("input", function () {
      settings.name = this.value.slice(0, 100);
      saveSettings();
      if (!vs) drawCard();
    });
  }
  if ($("f20Start")) $("f20Start").addEventListener("click", function () {
    settings.name = myName();
    saveSettings();
    if (incoming) {
      startGame("accept", incoming.q, incoming.seed, incoming.from, incoming.id);
      incoming = null;
      if ($("f20Incoming")) $("f20Incoming").hidden = true;
      this.textContent = "⚔️ নতুন চ্যালেঞ্জ শুরু করুন";
    } else {
      startGame("new", pickQuestions(),
        Math.floor(Math.random() * 0xffffffff) >>> 0, null, null);
    }
  });
  if ($("f20ShareLink")) $("f20ShareLink").addEventListener("click", function () {
    var link = returnLink || inviteLink;
    if (!link) return;
    var text = returnLink
      ? "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জের ফলাফল দেখুন: " + link
      : "⚔️ আমি " + bn(vs.a.score) + "/" + bn(TOTAL_Q) +
        " পেয়েছি! একই " + bn(TOTAL_Q) + " প্রশ্নে আমাকে হারাতে পারবেন? " + link;
    if (navigator.share) {
      navigator.share({ title: "ভ্রমণ কুইজ চ্যালেঞ্জ", text: text, url: link })
        .catch(function () { copyText(link, $("f20Status"), "🔗 লিংক কপি হয়েছে — বন্ধুকে পাঠান।"); });
    } else {
      copyText(link, $("f20Status"), "🔗 লিংক কপি হয়েছে — বন্ধুকে পাঠান।");
    }
  });
  if ($("f20Download")) $("f20Download").addEventListener("click", function () {
    drawCard();
    downloadCanvas($("f20Canvas"), "quiz-challenge-card.png", $("f20Status"));
  });
  if ($("f20Caption")) $("f20Caption").addEventListener("click", function () {
    var link = inviteLink || returnLink ||
      "https://vromonargolpo.com/smart-tools/quiz-challenge";
    var head = vs && vs.b.score != null
      ? "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ: " + vs.a.name + " " + bn(vs.a.score) +
        "/" + bn(TOTAL_Q) + " বনাম " + vs.b.name + " " + bn(vs.b.score) +
        "/" + bn(TOTAL_Q) + " — " + winnerText() + "!"
      : "⚔️ ভ্রমণ কুইজ চ্যালেঞ্জ — " + bn(TOTAL_Q) +
        " প্রশ্নে কে বেশি জানে বাংলাদেশ?";
    copyText(head + "\nনিজের চ্যালেঞ্জ পাঠান: " + link +
      "\n#ভ্রমণআরগল্প #কুইজচ্যালেঞ্জ #বাংলাদেশ", $("f20Status"),
      "📋 ক্যাপশন কপি হয়েছে।");
  });

  /* ---------- অ্যাকাউন্ট থেকে নাম-ছবি ও ইতিহাস ---------- */
  function pullAccount() {
    var tries = 0;
    (function pull() {
      var u = currentUser();
      if (!u) { if (++tries < 12) setTimeout(pull, 1500); return; }
      accountName = String(u.displayName || "").slice(0, 100);
      accountPhoto = safePhoto(u.photoURL);
      if (!settings.name && accountName && $("f20Name")) $("f20Name").value = accountName;
      var jobs = [];
      if (window.VRGAuth.loadFuture20) {
        jobs.push(window.VRGAuth.loadFuture20().then(function (json) {
          if (json) {
            var local = settings.history;
            try { cleanSettings(JSON.parse(json)); } catch (e) {}
            local.forEach(function (h) {
              if (!settings.history.some(function (x) { return x.id === h.id; }))
                settings.history.push(h);
            });
            settings.history = settings.history.slice(0, 30);
            if (settings.name && $("f20Name") && !$("f20Name").value)
              $("f20Name").value = settings.name;
          }
        }).catch(function () {}));
      }
      Promise.all(jobs).then(function () {
        renderHistory(); drawCard();
        var el = $("f20SaveNote");
        if (el) el.textContent = "☁️ লগইন করা আছে — নাম ও চ্যালেঞ্জের ইতিহাস অ্যাকাউন্টেও সেভ হবে।";
      });
    })();
  }

  logoImg.src = root() + (document.documentElement.lang==="en"?"images/logo-english-transparent.png":"images/logo-transparent.png");
  readIncoming();
  updateLinkButtons();
  renderVs(); renderHistory(); drawCard();
  pullAccount();
})();
