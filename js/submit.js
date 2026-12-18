// আমাদেরকে পাঠান — ফর্ম থেকে বার্তা তৈরি করে ফেসবুক গ্রুপ / ইমেইল / কপি
(function () {
  "use strict";
  var form = document.getElementById("submitForm");
  if (!form) return;
  var status = document.getElementById("submitStatus");
  var preview = document.getElementById("photoPreview");
  var photoInput = document.getElementById("fPhoto");
  var FB_GROUP = "https://www.facebook.com/groups/985112460059912";
  var EMAIL = "habibexpress4@gmail.com";

  // ঘর অনুযায়ী সর্বোচ্চ অক্ষর (maxlength অ্যাট্রিবিউট JS থেকেই বসানো হয়,
  // যাচাইয়ের সময়ও সীমা ছাড়ালে বাংলায় বার্তা দেখায়)
  var LIMITS = {
    fName: 100, fCredit: 100, fArea: 200, fTitle: 200,
    fDetails: 5000, fWhere: 2000, fTime: 100, fCost: 100, fContact: 200
  };
  var LABELS = {
    fName: "আপনার নাম", fCredit: "প্রকাশে কৃতিত্বের নাম", fArea: "এলাকা / ঠিকানা",
    fTitle: "শিরোনাম", fDetails: "বিস্তারিত লেখা", fWhere: "কোথায় পাওয়া যাবে / কীভাবে যাবেন",
    fTime: "সেরা সময় / মৌসুম", fCost: "আনুমানিক খরচ / দাম", fContact: "যোগাযোগ"
  };
  var MAX_PHOTOS = 10;
  var MAX_PHOTO_BYTES = 10 * 1024 * 1024;        // প্রতি ছবি সর্বোচ্চ ১০MB
  var MAX_TOTAL_PHOTO_BYTES = 25 * 1024 * 1024;  // সব ছবি মিলিয়ে সর্বোচ্চ ২৫MB
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }

  Object.keys(LIMITS).forEach(function (id) {
    var el = document.getElementById(id);
    if (el && !el.getAttribute("maxlength")) el.setAttribute("maxlength", String(LIMITS[id]));
  });

  function val(id) {
    var el = document.getElementById(id);
    var s = el ? el.value.trim() : "";
    // সীমার বেশি লেখা বার্তায় যাবে না (কপি/পেস্টে maxlength এড়ালেও)
    return LIMITS[id] ? s.slice(0, LIMITS[id]) : s;
  }
  function photoFiles() {
    return photoInput && photoInput.files
      ? Array.prototype.slice.call(photoInput.files) : [];
  }
  function photoNames() {
    return photoFiles().map(function (f) { return f.name; });
  }
  // ছবি যাচাই: সংখ্যা, ধরন, প্রতি ছবি ও মোট আকার — ভুল হলে বাংলা বার্তা
  function photoError() {
    var files = photoFiles();
    if (files.length > MAX_PHOTOS) {
      return "সর্বোচ্চ " + bnNum(MAX_PHOTOS) + "টি ছবি দেওয়া যাবে — এখন " +
        bnNum(files.length) + "টি বাছা হয়েছে। কমিয়ে আবার পছন্দ করুন।";
    }
    var total = 0;
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var isImage = /^image\//.test(f.type || "") ||
        /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name || "");
      if (!isImage) return "“" + f.name + "” ছবির ফাইল নয় — শুধু ছবি (JPG/PNG/WebP) দিন।";
      if (f.size > MAX_PHOTO_BYTES) {
        return "“" + f.name + "” ছবিটি অনেক বড় (" +
          bnNum(Math.round(f.size / 1024 / 1024)) + "MB) — প্রতি ছবি সর্বোচ্চ " +
          bnNum(MAX_PHOTO_BYTES / 1024 / 1024) + "MB হতে হবে। ছোট করে আবার দিন।";
      }
      total += f.size;
    }
    if (total > MAX_TOTAL_PHOTO_BYTES) {
      return "সব ছবি মিলিয়ে অনেক বড় হয়ে গেছে — মোট সর্বোচ্চ " +
        bnNum(MAX_TOTAL_PHOTO_BYTES / 1024 / 1024) + "MB হতে হবে। ছবি কমিয়ে বা ছোট করে দিন।";
    }
    return "";
  }
  function compose() {
    var lines = [];
    lines.push("📩 ভ্রমণ আর গল্প — তথ্য পাঠানো");
    lines.push("");
    lines.push("বিষয়: " + val("fCategory"));
    lines.push("শিরোনাম: " + val("fTitle"));
    lines.push("জেলা: " + val("fDistrict"));
    if (val("fArea")) lines.push("এলাকা / ঠিকানা: " + val("fArea"));
    lines.push("");
    lines.push("বিস্তারিত:");
    lines.push(val("fDetails"));
    if (val("fWhere")) { lines.push(""); lines.push("কোথায় পাওয়া যাবে / কীভাবে যাবেন:"); lines.push(val("fWhere")); }
    if (val("fTime")) lines.push("সেরা সময় / মৌসুম: " + val("fTime"));
    if (val("fCost")) lines.push("আনুমানিক খরচ / দাম: " + val("fCost"));
    lines.push("");
    lines.push("পাঠিয়েছেন: " + val("fName"));
    lines.push("প্রকাশে কৃতিত্বের নাম: " + (val("fCredit") || val("fName")));
    if (val("fContact")) lines.push("যোগাযোগ: " + val("fContact"));
    var names = photoNames();
    if (names.length) {
      lines.push("ছবি: " + names.join(", ") + " (ছবি আলাদা করে সংযুক্ত করে দিচ্ছি)");
    }
    lines.push("");
    lines.push("আমি নিশ্চিত করছি, এই লেখা ও ছবি আমার নিজের এবং ভ্রমণ আর গল্প ওয়েবসাইটে প্রকাশে আমার অনুমতি আছে।");
    return lines.join("\n");
  }
  function subject() {
    return "তথ্য পাঠানো: " + val("fCategory") + " — " + val("fTitle") +
      " (" + val("fDistrict") + ")";
  }
  function setStatus(msg, ok) {
    if (!status) return;
    status.textContent = msg;
    status.className = "submit-status " + (ok ? "ok" : "err");
    status.hidden = false;
  }
  // বার্তার সঙ্গে ক্লিকযোগ্য লিংক (পপআপ আটকে গেলে নিজে খোলার জন্য)
  function setStatusWithLink(msg, ok, href, linkText) {
    if (!status) return;
    status.textContent = msg + " ";
    var a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = linkText;
    status.appendChild(a);
    status.className = "submit-status " + (ok ? "ok" : "err");
    status.hidden = false;
  }
  function validate() {
    var required = [
      ["fName", "আপনার নাম"], ["fDistrict", "জেলা"], ["fCategory", "বিষয়"],
      ["fTitle", "শিরোনাম"], ["fDetails", "বিস্তারিত লেখা"]
    ];
    for (var i = 0; i < required.length; i++) {
      if (!val(required[i][0])) {
        setStatus("⚠️ " + required[i][1] + " ঘরটি পূরণ করুন।", false);
        document.getElementById(required[i][0]).focus();
        return false;
      }
    }
    var ids = Object.keys(LIMITS);
    for (var j = 0; j < ids.length; j++) {
      var el = document.getElementById(ids[j]);
      if (el && el.value.trim().length > LIMITS[ids[j]]) {
        setStatus("⚠️ “" + LABELS[ids[j]] + "” ঘরে সর্বোচ্চ " +
          bnNum(LIMITS[ids[j]]) + " অক্ষর লেখা যাবে — একটু ছোট করুন।", false);
        el.focus();
        return false;
      }
    }
    var pErr = photoError();
    if (pErr) {
      setStatus("⚠️ " + pErr, false);
      if (photoInput) photoInput.focus();
      return false;
    }
    var consent = document.getElementById("fConsent");
    if (consent && !consent.checked) {
      setStatus("⚠️ নিজের লেখা/ছবি ও প্রকাশের অনুমতির ঘরে টিক দিন।", false);
      consent.focus();
      return false;
    }
    return true;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy")); }
      catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  // Enter চাপলে ফর্ম নিজে থেকে পাঠানো/রিলোড হবে না — নিচের বাটন ব্যবহার করতে হবে।
  // (বড় লেখার ঘরে Enter দিয়ে নতুন লাইন দেওয়া যাবে।)
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    setStatus("নিচের বাটনগুলোর একটিতে চাপ দিন — ফেসবুক গ্রুপে পোস্ট, ইমেইল, অথবা লেখা কপি।", false);
  });
  form.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var t = e.target;
    var tag = t && t.tagName;
    if (tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
    if (t && (t.type === "checkbox" || t.type === "file")) return;
    e.preventDefault();
  });

  if (photoInput) {
    photoInput.addEventListener("change", function () {
      var err = photoError();
      if (preview) {
        preview.innerHTML = "";
        if (!err) {
          photoFiles().forEach(function (file) {
            if (!/^image\//.test(file.type || "")) return;
            var fig = document.createElement("figure");
            var img = document.createElement("img");
            img.alt = file.name;
            img.src = URL.createObjectURL(file);
            img.onload = function () { URL.revokeObjectURL(img.src); };
            var cap = document.createElement("figcaption");
            cap.textContent = file.name;
            fig.appendChild(img); fig.appendChild(cap);
            preview.appendChild(fig);
          });
        }
        preview.hidden = !preview.children.length;
      }
      if (err) setStatus("⚠️ " + err, false);
      else if (photoFiles().length) {
        setStatus("✅ " + bnNum(photoFiles().length) +
          "টি ছবি বাছা হয়েছে। পাঠানোর সময় ছবিগুলো আলাদা করে সংযুক্ত করে দেবেন।", true);
      }
    });
  }

  function on(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  }
  on("btnCopy", function () {
    if (!validate()) return;
    copyText(compose()).then(function () {
      setStatus("✅ লেখা কপি হয়েছে। এবার ফেসবুক গ্রুপে বা ইমেইলে পেস্ট করে, ছবি সংযুক্ত করে পাঠান।", true);
    }, function () {
      setStatus("⚠️ কপি করা যায়নি। লেখাটা নিজে নির্বাচন করে কপি করুন, অথবা ইমেইল বাটন ব্যবহার করুন।", false);
    });
  });

  on("btnFb", function () {
    if (!validate()) return;
    var text = compose();
    // পপআপ-ব্লকার এড়াতে ক্লিকের সঙ্গে সঙ্গেই (কপির আগেই) ট্যাব খোলা হয়
    var win = null;
    try { win = window.open("about:blank", "_blank"); } catch (e) { win = null; }
    if (win) { try { win.opener = null; } catch (e) {} }
    copyText(text).then(function () {
      if (win && !win.closed) {
        win.location.href = FB_GROUP;
        setStatus("✅ লেখা কপি হয়েছে — ফেসবুক গ্রুপ খুলছে। পোস্টের ঘরে পেস্ট করুন আর ছবি যোগ করে পোস্ট করুন।", true);
      } else {
        // পপআপ আটকে গেছে — নিজে খোলার লিংকসহ বার্তা
        setStatusWithLink("✅ লেখা কপি হয়েছে, কিন্তু ব্রাউজার নতুন ট্যাব খুলতে দেয়নি (পপআপ আটকানো)। নিজে এই লিংকে গিয়ে পেস্ট করে ছবি যোগ করে পোস্ট করুন:",
          false, FB_GROUP, "ফেসবুক গ্রুপ খুলুন");
      }
    }, function () {
      if (win && !win.closed) {
        win.location.href = FB_GROUP;
        setStatus("ফেসবুক গ্রুপ খুলছে। লেখা কপি হয়নি — আগে ‘লেখা কপি করুন’ চেপে নিন, তারপর পেস্ট করে ছবি যোগ করুন।", false);
      } else {
        setStatusWithLink("⚠️ লেখা কপি হয়নি এবং ব্রাউজার নতুন ট্যাবও খুলতে দেয়নি (পপআপ আটকানো)। আগে ‘লেখা কপি করুন’ চাপুন, তারপর এই লিংকে গিয়ে পেস্ট করুন:",
          false, FB_GROUP, "ফেসবুক গ্রুপ খুলুন");
      }
    });
  });

  on("btnMail", function () {
    if (!validate()) return;
    var href = "mailto:" + EMAIL +
      "?subject=" + encodeURIComponent(subject().slice(0, 200)) +
      "&body=" + encodeURIComponent(compose());
    if (href.length > 2000) {
      // অনেক ইমেইল অ্যাপ লম্বা mailto লিংক কেটে দেয় — কপি/ফেসবুক পথ দেখানো হয়
      setStatus("⚠️ লেখাটা অনেক লম্বা — ইমেইল অ্যাপে সরাসরি বসালে মাঝপথে কেটে যেতে পারে। ‘লেখা কপি করুন’ চেপে নিজের ইমেইলে পেস্ট করে পাঠান, অথবা ফেসবুক গ্রুপে পোস্ট করুন।", false);
      return;
    }
    setStatus("✉️ ইমেইল অ্যাপ খুলছে — লেখা বসানো আছে। ছবি থাকলে পাঠানোর আগে নিজে সংযুক্ত (attach) করে নিন।", true);
    window.location.href = href;
  });
})();
