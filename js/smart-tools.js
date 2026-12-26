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
