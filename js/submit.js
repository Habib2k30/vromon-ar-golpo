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

  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }
  function photoNames() {
    if (!photoInput || !photoInput.files.length) return [];
    return Array.prototype.map.call(photoInput.files, function (f) { return f.name; });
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
    if (val("fWhere")) { lines.push(""); lines.push("কোথায় পাওয়া যাবে / কিভাবে যাবেন:"); lines.push(val("fWhere")); }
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
    status.textContent = msg;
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
    if (!document.getElementById("fConsent").checked) {
      setStatus("⚠️ নিজের লেখা/ছবি ও প্রকাশের অনুমতির ঘরে টিক দিন।", false);
      document.getElementById("fConsent").focus();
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

  if (photoInput) {
    photoInput.addEventListener("change", function () {
      preview.innerHTML = "";
      Array.prototype.forEach.call(photoInput.files, function (file) {
        if (!/^image\//.test(file.type)) return;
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
      preview.hidden = !preview.children.length;
    });
  }

  document.getElementById("btnCopy").addEventListener("click", function () {
    if (!validate()) return;
    copyText(compose()).then(function () {
      setStatus("✅ লেখা কপি হয়েছে। এবার ফেসবুক গ্রুপে বা ইমেইলে পেস্ট করে, ছবি সংযুক্ত করে পাঠান।", true);
    }, function () {
      setStatus("⚠️ কপি করা যায়নি। লেখাটা নিজে নির্বাচন করে কপি করুন, অথবা ইমেইল বাটন ব্যবহার করুন।", false);
    });
  });

  document.getElementById("btnFb").addEventListener("click", function () {
    if (!validate()) return;
    var text = compose();
    copyText(text).then(function () {
      setStatus("✅ লেখা কপি হয়েছে — ফেসবুক গ্রুপ খুলছে। পোস্টের ঘরে পেস্ট করুন আর ছবি যোগ করে পোস্ট করুন।", true);
    }, function () {
      setStatus("ফেসবুক গ্রুপ খুলছে। লেখা কপি হয়নি — আগে ‘লেখা কপি করুন’ চেপে নিন, তারপর পেস্ট করে ছবি যোগ করুন।", false);
    }).then(function () {
      window.open(FB_GROUP, "_blank", "noopener");
    });
  });

  document.getElementById("btnMail").addEventListener("click", function () {
    if (!validate()) return;
    var href = "mailto:" + EMAIL +
      "?subject=" + encodeURIComponent(subject()) +
      "&body=" + encodeURIComponent(compose());
    setStatus("✉️ ইমেইল অ্যাপ খুলছে — লেখা বসানো আছে। ছবি থাকলে পাঠানোর আগে নিজে সংযুক্ত (attach) করে নিন।", true);
    window.location.href = href;
  });
})();
