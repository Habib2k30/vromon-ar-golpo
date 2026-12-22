// যোগাযোগ ফর্ম — পূরণ করে পাঠালে বার্তা info@vromonargolpo.com-এ ইমেইল হয়ে আসে।
// সাইট static (GitHub Pages), তাই FormSubmit-এর free form-to-email সেবা ব্যবহার হয়:
// POST https://formsubmit.co/ajax/info@vromonargolpo.com
// প্রথমবার FormSubmit ওই ঠিকানায় activation ইমেইল পাঠায় — লিংকে ক্লিক না করা
// পর্যন্ত বার্তা পৌঁছাবে না। _replyto-তে পাঠানো ব্যক্তির ইমেইল থাকে, তাই
// Gmail থেকে Reply দিলেই উত্তর তাঁর কাছেই যাবে (info@ শুধু গ্রহণ করে)।
(function () {
  "use strict";
  var form = document.getElementById("contactForm");
  if (!form) return;
  var status = document.getElementById("contactStatus");
  var btn = document.getElementById("contactSend");
  var ENDPOINT = "https://formsubmit.co/ajax/info@vromonargolpo.com";
  var INFO = "info@vromonargolpo.com";
  var startedAt = Date.now();
  var sending = false;

  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }
  function setStatus(msg, ok) {
    if (!status) return;
    status.textContent = msg;
    status.className = "submit-status " + (ok ? "ok" : "err");
    status.hidden = false;
  }
  function fail(msg) {
    setStatus(msg + " চাইলে সরাসরি ইমেইল করুন: " + INFO, false);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;

    // honeypot: মানুষ এই ঘর দেখে না — ভরা থাকলে bot ধরে চুপচাপ বাদ
    if (val("cHoney")) { form.reset(); return; }
    // খুব দ্রুত পাঠালে (bot) আটকানো হয়
    if (Date.now() - startedAt < 3000) {
      setStatus("⚠️ একটু সময় নিয়ে লিখে তারপর পাঠান।", false);
      return;
    }

    var name = val("cName"), email = val("cEmail"),
        topic = val("cTopic"), subject = val("cSubject"),
        message = val("cMessage");
    var required = [
      ["cName", name, "আপনার নাম"], ["cEmail", email, "আপনার ইমেইল"],
      ["cSubject", subject, "বিষয়"], ["cMessage", message, "বার্তা"]
    ];
    for (var i = 0; i < required.length; i++) {
      if (!required[i][1]) {
        setStatus("⚠️ " + required[i][2] + " ঘরটি পূরণ করুন।", false);
        document.getElementById(required[i][0]).focus();
        return;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setStatus("⚠️ সঠিক ইমেইল ঠিকানা লিখুন — উত্তর এই ঠিকানাতেই যাবে।", false);
      document.getElementById("cEmail").focus();
      return;
    }
    // একই ব্রাউজার থেকে বারবার পাঠানো আটকানো (৬০ সেকেন্ড বিরতি)
    try {
      var last = Number(localStorage.getItem("vrg-contact-last") || 0);
      if (Date.now() - last < 60000) {
        setStatus("⚠️ একটু আগেই একটি বার্তা পাঠানো হয়েছে — এক মিনিট পর আবার চেষ্টা করুন।", false);
        return;
      }
    } catch (err) {}

    sending = true;
    if (btn) { btn.disabled = true; btn.textContent = "⏳ পাঠানো হচ্ছে…"; }
    setStatus("⏳ বার্তা পাঠানো হচ্ছে…", true);

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        "নাম": name,
        "ইমেইল": email,
        "বিষয়ের ধরন": topic,
        "বিষয়": subject,
        "বার্তা": message,
        "_subject": "যোগাযোগ ফর্ম: " + subject.slice(0, 120),
        "_replyto": email,
        "_template": "table",
        "_captcha": "false",
        "_url": location.href
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        return { ok: r.ok, data: data };
      });
    }).then(function (res) {
      var msg = String((res.data && res.data.message) || "");
      if (res.ok && /success/i.test(msg)) {
        try { localStorage.setItem("vrg-contact-last", String(Date.now())); } catch (err) {}
        form.reset();
        startedAt = Date.now();
        setStatus("✅ ধন্যবাদ! আপনার বার্তা " + INFO + "-এ পাঠানো হয়েছে। উত্তর আপনার ইমেইলেই যাবে।", true);
      } else if (/activat/i.test(msg)) {
        // FormSubmit-এর একবারের activation বাকি — মালিককে জানানো দরকার
        fail("⚠️ বার্তা পাঠানোর ব্যবস্থা এখনো চালু হয়নি (একবারের activation বাকি)।");
      } else {
        fail("⚠️ বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।");
      }
    }).catch(function () {
      fail("⚠️ ইন্টারনেট সংযোগের সমস্যায় বার্তা পাঠানো যায়নি।");
    }).then(function () {
      sending = false;
      if (btn) { btn.disabled = false; btn.textContent = "✉️ বার্তা পাঠান"; }
    });
  });
})();
