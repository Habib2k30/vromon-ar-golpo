// মোবাইল মেনু + "সমগ্র বাংলাদেশ" ড্রপডাউন মেগা-মেনু — সব পেজে ব্যবহার হয়
// ড্রপডাউন JS দিয়ে তৈরি হয় যাতে প্রতিটা পেজে ৬৪ লিংক বসাতে না হয়;
// JS না থাকলেও "সমগ্র বাংলাদেশ" লিংক districts/ পেজে নিয়ে যায়।
(function () {
  var IS_EN = document.documentElement.lang === "en" || /(^|\/)en(\/|$)/.test(location.pathname);
  function enName(slug) {
    var special = {"coxs-bazar":"Cox's Bazar","chattogram":"Chattogram"};
    if (special[slug]) return special[slug];
    return slug.split("-").map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(" ");
  }
  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("mainNav");
  if (btn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open);
      btn.setAttribute("aria-label", IS_EN ? (open ? "Close menu" : "Open menu") : (open ? "মেনু বন্ধ করুন" : "মেনু খুলুন"));
    };
    btn.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target) && !btn.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); btn.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1024) setOpen(false); });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && !e.target.closest("[data-district-menu]")) nav.classList.remove("open");
    });
  }

  // ⋮ (তিন ডট) মেনু: ক্লিক/ট্যাপে খোলে, বাইরে ক্লিক বা Escape-এ বন্ধ
  var moreWrap = document.querySelector("[data-more-menu]");
  if (moreWrap) {
    var moreBtn = moreWrap.querySelector(".nav-more-btn");
    var closeMore = function () {
      moreWrap.classList.remove("open");
      if (moreBtn) moreBtn.setAttribute("aria-expanded", "false");
    };
    if (moreBtn) {
      moreBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = moreWrap.classList.toggle("open");
        moreBtn.setAttribute("aria-expanded", open);
      });
    }
    moreWrap.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMore();
    });
    document.addEventListener("click", function (e) {
      if (!moreWrap.contains(e.target)) closeMore();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && moreWrap.classList.contains("open")) {
        closeMore();
        if (moreBtn) moreBtn.focus();
      }
    });
  }

  // "ভ্রমণ আর গল্প" ড্রপডাউন: hover/focus-এ CSS-এ খোলে; ক্লিক/ট্যাপে টগল
  // (মোবাইলে অ্যাকর্ডিয়ন), Escape/বাইরে ক্লিকে বন্ধ, aria-expanded আপডেট
  var storyWrap = document.querySelector("[data-story-menu]");
  if (storyWrap) {
    var storyBtn = storyWrap.querySelector(".story-toggle");
    var setStory = function (open) {
      storyWrap.classList.toggle("open", open);
      storyWrap.classList.toggle("closed", !open);
      if (storyBtn) storyBtn.setAttribute("aria-expanded", open);
    };
    if (storyBtn) {
      storyBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var isOpen = !storyWrap.classList.contains("closed") &&
          (storyWrap.classList.contains("open") || storyWrap.matches(":hover") || storyWrap.matches(":focus-within"));
        setStory(!isOpen);
      });
    }
    storyWrap.addEventListener("mouseenter", function () {
      storyWrap.classList.remove("closed");
      if (storyBtn) storyBtn.setAttribute("aria-expanded", "true");
    });
    storyWrap.addEventListener("mouseleave", function () { setStory(false); storyWrap.classList.remove("closed"); });
    storyWrap.addEventListener("focusin", function (e) {
      // Escape-এর পর বাটনে ফোকাস ফিরলে যেন প্যানেল আবার না খোলে
      if (!storyWrap.contains(e.relatedTarget)) storyWrap.classList.remove("closed");
      if (storyBtn) storyBtn.setAttribute("aria-expanded", "true");
    });
    storyWrap.addEventListener("focusout", function (e) {
      if (!storyWrap.contains(e.relatedTarget)) setStory(false);
    });
    storyWrap.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        setStory(false);
        if (storyBtn) storyBtn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!storyWrap.contains(e.target) && storyWrap.classList.contains("open")) setStory(false);
    });
  }

  var wrap = document.querySelector("[data-district-menu]");
  if (!wrap) return;
  var toggle = wrap.querySelector(".nav-drop-toggle");
  if (!toggle) return;
  // লিংক থেকে পেজের আপেক্ষিক পথ বের করা ("" বা "../")
  var base = toggle.getAttribute("href").replace(/districts\/?$/, ""); if (base && base.slice(-1) !== "/") base += "/";

  var DIVISIONS = [["ঢাকা", "dhaka", [["ঢাকা", "dhaka"], ["গাজীপুর", "gazipur"], ["নারায়ণগঞ্জ", "narayanganj"], ["টাঙ্গাইল", "tangail"], ["কিশোরগঞ্জ", "kishoreganj"], ["মানিকগঞ্জ", "manikganj"], ["মুন্সীগঞ্জ", "munshiganj"], ["নরসিংদী", "narsingdi"], ["ফরিদপুর", "faridpur"], ["গোপালগঞ্জ", "gopalganj"], ["মাদারীপুর", "madaripur"], ["রাজবাড়ী", "rajbari"], ["শরীয়তপুর", "shariatpur"]]], ["চট্টগ্রাম", "chattogram", [["চট্টগ্রাম", "chattogram"], ["কক্সবাজার", "coxs-bazar"], ["বান্দরবান", "bandarban"], ["রাঙ্গামাটি", "rangamati"], ["খাগড়াছড়ি", "khagrachhari"], ["কুমিল্লা", "cumilla"], ["চাঁদপুর", "chandpur"], ["ব্রাহ্মণবাড়িয়া", "brahmanbaria"], ["ফেনী", "feni"], ["নোয়াখালী", "noakhali"], ["লক্ষ্মীপুর", "lakshmipur"]]], ["খুলনা", "khulna", [["খুলনা", "khulna"], ["যশোর", "jashore"], ["কুষ্টিয়া", "kushtia"], ["সাতক্ষীরা", "satkhira"], ["বাগেরহাট", "bagerhat"], ["ঝিনাইদহ", "jhenaidah"], ["মাগুরা", "magura"], ["নড়াইল", "narail"], ["চুয়াডাঙ্গা", "chuadanga"], ["মেহেরপুর", "meherpur"]]], ["রাজশাহী", "rajshahi", [["রাজশাহী", "rajshahi"], ["বগুড়া", "bogura"], ["পাবনা", "pabna"], ["সিরাজগঞ্জ", "sirajganj"], ["নওগাঁ", "naogaon"], ["নাটোর", "natore"], ["চাঁপাইনবাবগঞ্জ", "chapainawabganj"], ["জয়পুরহাট", "joypurhat"]]], ["বরিশাল", "barishal", [["বরিশাল", "barishal"], ["পটুয়াখালী", "patuakhali"], ["ভোলা", "bhola"], ["বরগুনা", "barguna"], ["পিরোজপুর", "pirojpur"], ["ঝালকাঠি", "jhalokathi"]]], ["সিলেট", "sylhet", [["সিলেট", "sylhet"], ["মৌলভীবাজার", "moulvibazar"], ["হবিগঞ্জ", "habiganj"], ["সুনামগঞ্জ", "sunamganj"]]], ["রংপুর", "rangpur", [["রংপুর", "rangpur"], ["দিনাজপুর", "dinajpur"], ["কুড়িগ্রাম", "kurigram"], ["গাইবান্ধা", "gaibandha"], ["লালমনিরহাট", "lalmonirhat"], ["নীলফামারী", "nilphamari"], ["পঞ্চগড়", "panchagarh"], ["ঠাকুরগাঁও", "thakurgaon"]]], ["ময়মনসিংহ", "mymensingh", [["ময়মনসিংহ", "mymensingh"], ["জামালপুর", "jamalpur"], ["নেত্রকোণা", "netrokona"], ["শেরপুর", "sherpur"]]]];

  var panel = document.createElement("div");
  panel.className = "drop-panel";
  var html = '<a class="drop-all" href="' + base + 'districts/">' + (IS_EN ? "See all districts →" : "সব জেলা দেখুন →") + '</a>';
  DIVISIONS.forEach(function (div) {
    // বিভাগের নামে ক্লিক -> বিভাগ পেজ (জেলা + সব পোস্ট); hover/মোবাইল ট্যাপে জেলার সাবমেনু
    html += '<div class="drop-div"><a class="drop-div-link" href="' + base + "divisions/" + div[1] + '" aria-haspopup="true" aria-expanded="false">' +
      (IS_EN ? enName(div[1]) + ' Division' : div[0] + ' বিভাগ') + ' <span class="drop-arrow" aria-hidden="true">›</span></a><div class="drop-sub">' +
      '<a class="drop-div-all" href="' + base + "divisions/" + div[1] + '">' + (IS_EN ? 'All posts in ' + enName(div[1]) + ' Division →' : div[0] + ' বিভাগের সব পোস্ট →') + '</a>';
    div[2].forEach(function (d) {
      html += '<a href="' + base + "districts/" + d[1] + '">' + (IS_EN ? enName(d[1]) : d[0]) + "</a>";
    });
    html += "</div></div>";
  });
  panel.innerHTML = html;
  wrap.appendChild(panel);

  var mobile = function () { return window.matchMedia("(max-width:1024px)").matches; };
  function setExpanded(open) { toggle.setAttribute("aria-expanded", open); }

  wrap.addEventListener("mouseenter", function () { wrap.classList.remove("closed"); setExpanded(true); });
  wrap.addEventListener("mouseleave", function () { wrap.classList.remove("closed", "open"); setExpanded(false); });
  wrap.addEventListener("focusin", function () { wrap.classList.remove("closed"); setExpanded(true); });
  wrap.addEventListener("focusout", function (e) {
    if (!wrap.contains(e.relatedTarget)) { wrap.classList.remove("open"); setExpanded(false); }
  });
  wrap.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      wrap.classList.add("closed");
      wrap.classList.remove("open");
      setExpanded(false);
      toggle.focus();
    }
  });

  // মোবাইল/টাচে প্রথম ট্যাপে ড্রপডাউন খুলবে, প্যানেলের "সব জেলা" লিংকে সব জেলা পেজ
  toggle.addEventListener("click", function (e) {
    if (mobile() || window.matchMedia("(hover:none)").matches) {
      e.preventDefault();
      var open = wrap.classList.toggle("open");
      wrap.classList.remove("closed");
      setExpanded(open);
    }
  });
  // মোবাইলে বিভাগে ট্যাপ করলে সেই বিভাগের জেলাগুলো খুলবে (অ্যাকর্ডিয়ন)
  panel.addEventListener("click", function (e) {
    var link = e.target.closest(".drop-div-link");
    if (link && mobile()) {
      e.preventDefault();
      var div = link.parentElement;
      var wasOpen = div.classList.contains("open");
      panel.querySelectorAll(".drop-div.open").forEach(function (d) {
        d.classList.remove("open");
        d.querySelector(".drop-div-link").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        div.classList.add("open");
        link.setAttribute("aria-expanded", "true");
      }
    }
    // জেলার লিংকে ক্লিক হলে মোবাইল মেনু বন্ধ
    if (e.target.closest("a") && !link && nav) nav.classList.remove("open");
  });
})();

// হেডার সার্চ — সব পেজে; search.js প্রথম খোলায় লোড হয়
(function () {
  var btn = document.querySelector("[data-header-search-btn]");
  var form = document.querySelector(".header-search");
  if (!btn || !form) return;
  var loaded = false;
  btn.addEventListener("click", function () {
    form.hidden = !form.hidden;
    if (!form.hidden) {
      if (!loaded) {
        loaded = true;
        // পেজে lazy search ট্যাগ থাকলে সেটার ঠিকানাই (min/version মিলবে);
        // search আগে থেকেই defer লোড থাকলে আবার নয়
        var lazy = document.querySelector('script[data-lazy-src*="js/search."]');
        var already = document.querySelector('script[src*="js/search."]');
        if (!already) {
          var base = form.getAttribute("data-base") || "";
          var s = document.createElement("script");
          s.src = lazy ? lazy.getAttribute("data-lazy-src")
                       : base + "js/search.min.js?v=20261226speed1";
          s.defer = true;
          document.body.appendChild(s);
        }
      }
      var input = form.querySelector("input");
      if (input) setTimeout(function () { input.focus(); }, 50);
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !form.hidden) { form.hidden = true; btn.focus(); }
  });
})();
