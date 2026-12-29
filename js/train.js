// ট্রেনের তথ্য — সার্চ, স্টেশন ও রুট ফিল্টার (কার্ডের ওপর কাজ করে)
// স্টেশন ফিল্টার: ট্রেনের data-stations তালিকায় স্টেশন থাকলেই মিলবে
// (শুরুর/শেষ/মাঝের স্টেশন সবই ধরা হয়, দুই দিকের যাত্রাই দেখায়)।
(function () {
  var search = document.getElementById("trainSearch");
  var fromSel = document.getElementById("trainFrom");
  var toSel = document.getElementById("trainTo");
  var countEl = document.getElementById("trainCount");
  var reset = document.getElementById("trainReset");
  var swap = document.getElementById("trainSwap");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".train-route-chips button"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".train-card"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-route-section]"));
  if (!search || !fromSel || !toSel || !countEl || !cards.length) return;
  var bnDigits = function (s) {
    var map = {"০":"0","১":"1","২":"2","৩":"3","৪":"4","৫":"5","৬":"6","৭":"7","৮":"8","৯":"9"};
    return s.replace(/[০-৯]/g, function (d) { return map[d]; });
  };
  var norm = function (s) { return bnDigits(String(s || "")).toLowerCase().trim(); };
  var toBn = function (n) { return String(n).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[+d]; }); };
  // prep শুধু প্রথম খোঁজার সময়; DOM তালিকা একবারই ধরা।
  // hay = কার্ডের নিজের লেখা (নাম/নম্বর/সময়/শ্রেণি) + স্টেশন তালিকা
  // — HTML-এ duplicate data-train নেই (ভারী পেজ হালকা, 2026-12-29);
  // TriSearch বাংলা নাম থেকে English/Banglish বাড়িয়ে নেয়।
  function cardHay(el) {
    return "train ট্রেন " + (el.textContent || "") + " " +
      (el.getAttribute("data-stations") || "").replace(/\|/g, " ") + " " +
      (el.getAttribute("data-route") || "");
  }
  var prepDone = false;
  function ensurePrep() {
    if (prepDone || !window.TriSearch) return;
    prepDone = true;
    cards.forEach(function (el) { el._prep = TriSearch.prepare(cardHay(el)); });
  }
  var extras = Array.prototype.slice.call(document.querySelectorAll(".train-extra"));
  var promptEl = document.getElementById("trainPrompt");
  var stopChips = [];
  // কার্ডের ভারী অংশ (স্টপেজ চিপ, রুট লাইন, ভাড়া) HTML-এ নেই —
  // js/train-details.js প্রথম খোঁজা বা details খোলার সময় lazy আসে।
  var detailsPromise = null, detailsDone = false;
  function fillDetails() {
    var data = window.TRAIN_DETAILS || {};
    document.querySelectorAll("[data-detail]").forEach(function (el) {
      var body = data[el.getAttribute("data-detail")];
      if (!body || el.getAttribute("data-filled")) return;
      el.setAttribute("data-filled", "1");
      if (el.tagName === "DETAILS") el.insertAdjacentHTML("beforeend", body);
      else el.innerHTML = body;
    });
    stopChips = Array.prototype.slice.call(document.querySelectorAll(".stop-chip"));
    detailsDone = true;
  }
  function loadDetails() {
    if (detailsDone) return Promise.resolve();
    if (detailsPromise) return detailsPromise;
    detailsPromise = new Promise(function (resolve) {
      var self = document.querySelector('script[src*="js/train."]');
      var src = self ? self.getAttribute("src").replace(/train(\.min)?\.js/, "train-details.js")
                     : "js/train-details.js";
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { fillDetails(); apply(false, true); resolve(); };
      s.onerror = function () {
        detailsPromise = null; // পরের চেষ্টায় আবার লোড হবে
        document.querySelectorAll("details[data-detail]:not([data-filled])").forEach(function (el) {
          if (!el.querySelector(".tc-load-fail"))
            el.insertAdjacentHTML("beforeend",
              '<p class="tc-load-fail">তথ্য লোড হয়নি — ইন্টারনেট যাচাই করে আবার খুলুন।</p>');
        });
        resolve();
      };
      document.head.appendChild(s);
    });
    return detailsPromise;
  }
  // details খুললেই (সার্চ ছাড়া সরাসরি এলেও) lazy অংশ আসবে
  document.addEventListener("toggle", function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-detail") && e.target.open)
      loadDetails();
  }, true);
  // progressive reveal: একবারে প্রথম ২৪টি কার্ড, বাকি "আরও দেখুন"-এ
  var PAGE = 24, shownLimit = PAGE, moreBtn = null;
  if (sections.length && sections[0].parentNode) {
    moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "train-more-btn";
    moreBtn.textContent = "আরও ট্রেন দেখুন ↓";
    moreBtn.hidden = true;
    sections[0].parentNode.appendChild(moreBtn);
    moreBtn.addEventListener("click", function () { shownLimit += PAGE; apply(false, true); });
  }
  var activeRoute = "";

  var STATION_ALIAS = {"জামালপুর টাউন":"জামালপুর","জামালপুর শহর":"জামালপুর",
    "দেওয়ানগঞ্জ বাজার":"দেওয়ানগঞ্জ","বোনার পাড়া":"বোনারপাড়া","নওয়াপাড়া":"নোয়াপাড়া",
    "কালুখালি":"কালুখালী","কমলাপুর":"ঢাকা","ঢাকা কমলাপুর":"ঢাকা"};
  function canon(s) { s = norm(s); return STATION_ALIAS[s] || s; }
  function stationList(el) {
    if (!el._stations) el._stations = (el.getAttribute("data-stations") || "").split("|").map(canon);
    return el._stations;
  }
  function serves(el, station) {
    if (!station) return true;
    return stationList(el).indexOf(station) !== -1;
  }
  // কঠোর রুট ফিল্টার: দুই স্টেশনই এই ট্রেনের নিজের স্টপেজ তালিকায়
  // থাকতে হবে এবং একই যাত্রাপথে পড়তে হবে (যাওয়া বা ফেরা — যেকোনো
  // একদিকে ক্রম মিললেই চলবে, কারণ ট্রেন দুই দিকেই চলে)।
  function servesRoute(el, from, to) {
    if (!from && !to) return true;
    if (!from || !to) return serves(el, from || to);
    var list = stationList(el);
    var i = list.indexOf(from), j = list.indexOf(to);
    return i !== -1 && j !== -1 && i !== j;
  }

  function apply(scroll, keepLimit) {
    if (!keepLimit) shownLimit = PAGE;
    var q = norm(search.value), from = canon(fromSel.value), to = canon(toSel.value);
    if (q) ensurePrep();
    var hasQuery = !!(q || from || to || activeRoute);
    if (hasQuery) loadDetails();
    // শুরুতে শুধু সার্চ সেকশন — রুট/সার্চ পছন্দ করলেই কেবল ওই রুটের ট্রেন
    extras.forEach(function (el) {
      var disp = hasQuery ? "" : "none";
      if (el.style.display !== disp) el.style.display = disp;
    });
    if (promptEl) promptEl.style.display = hasQuery ? "none" : "";
    if (!hasQuery) {
      cards.forEach(function (el) { el.style.display = "none"; });
      sections.forEach(function (sec) { sec.style.display = "none"; });
      if (moreBtn) moreBtn.hidden = true;
      countEl.textContent = "রুট পছন্দ করুন বা ট্রেনের নাম লিখুন — শুধু ওই রুটের ট্রেন দেখাবে।";
      countEl.classList.remove("none");
      return;
    }
    if (from && from === to) to = ""; // একই স্টেশন দুইবার দিলে একবারই ধরুন
    var seen = {}, visible = 0, matched = 0;
    cards.forEach(function (el) {
      var route = el.getAttribute("data-route") || "";
      var ok = (!q || (window.TriSearch ? TriSearch.matches(search.value, el._prep)
                        : norm(cardHay(el)).indexOf(q) !== -1)) &&
               servesRoute(el, from, to) &&
               (!activeRoute || route === activeRoute);
      if (ok) matched++;
      var show = ok && visible < shownLimit;
      var disp2 = show ? "" : "none";
      if (el.style.display !== disp2) el.style.display = disp2;
      if (show) { visible++; seen[route] = true; }
    });
    if (moreBtn) {
      moreBtn.hidden = matched <= visible;
      moreBtn.textContent = "আরও ট্রেন দেখুন ↓ (আরও " + toBn(matched - visible) + "টি)";
    }
    sections.forEach(function (sec) {
      sec.style.display = seen[sec.getAttribute("data-route-section")] ? "" : "none";
    });
    var label = "";
    if (fromSel.value && toSel.value && fromSel.value !== toSel.value)
      label = " — শুধু " + fromSel.value + " ⇄ " + toSel.value + " রুটের ট্রেন";
    else if (fromSel.value || toSel.value)
      label = " — " + (fromSel.value || toSel.value) + " স্টেশনের ট্রেন";
    // বাছাই করা স্টেশন কার্ডের স্টপেজ চিপে হাইলাইট করুন
    stopChips.forEach(function (chip) {
      var s = canon(chip.textContent);
      chip.classList.toggle("match", !!((from && s === from) || (to && s === to)));
    });
    countEl.textContent = matched
      ? "🚆 " + toBn(matched) + "টি ট্রেন পাওয়া গেছে" + label +
        (matched > visible ? " (দেখাচ্ছে " + toBn(visible) + "টি)" : "")
      : "এই পথে আমাদের তালিকায় কোনো ট্রেনের তথ্য পাওয়া যায়নি। ছোট বা হল্ট স্টেশনে সব ট্রেন দাঁড়ায় না — অফিসিয়াল ই-টিকিট সাইটে (eticket.railway.gov.bd) যাচাই করে নিন।";
    countEl.classList.toggle("none", !matched);
    if (scroll && countEl.scrollIntoView) {
      var filters = document.getElementById("trainFilters");
      if (filters) filters.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function clearRoute() {
    activeRoute = "";
    chips.forEach(function (c) { c.classList.remove("active"); c.setAttribute("aria-pressed", "false"); });
  }
  function setRoute(route, scroll) {
    activeRoute = route;
    chips.forEach(function (c) {
      var on = activeRoute !== "" && (c.getAttribute("data-route-chip") || "") === activeRoute;
      c.classList.toggle("active", on);
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
    apply(scroll);
  }

  // সার্চ/স্টেশন বদলালে রুট চিপ ছেড়ে দিন — নইলে দুই ফিল্টার মিলে ০ ফল আসতে পারে
  var onSearchInput = function () { clearRoute(); apply(false); };
  search.addEventListener("input", (window.TriSearch && TriSearch.debounce)
    ? TriSearch.debounce(onSearchInput, 250) : onSearchInput);
  search.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); apply(true); }
  });
  fromSel.addEventListener("change", function () { clearRoute(); apply(true); });
  toSel.addEventListener("change", function () { clearRoute(); apply(true); });
  if (swap) swap.addEventListener("click", function () {
    var t = fromSel.value; fromSel.value = toSel.value; toSel.value = t;
    clearRoute(); apply(true);
  });
  chips.forEach(function (chip) {
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", function () {
      var route = chip.getAttribute("data-route-chip") || "";
      search.value = ""; fromSel.value = ""; toSel.value = "";
      setRoute(activeRoute === route ? "" : route, true);
    });
  });
  document.querySelectorAll("[data-route-jump]").forEach(function (a) {
    a.addEventListener("click", function () {
      search.value = ""; fromSel.value = ""; toSel.value = "";
      setRoute(a.getAttribute("data-route-jump") || "", false);
    });
  });
  if (reset) reset.addEventListener("click", function () {
    search.value = ""; fromSel.value = ""; toSel.value = ""; setRoute("", true);
  });
  // মূল সার্চ থেকে এলে স্টেশন আগে থেকে বেছে দেওয়া (?station=পঞ্চগড় / ?from= / ?to= / ?q=)
  (function () {
    var params = new URLSearchParams(location.search);
    var engToBn = { "kamalapur": "ঢাকা", "dhaka": "ঢাকা", "airport": "বিমানবন্দর",
      "biman bandar": "বিমানবন্দর", "chattogram": "চট্টগ্রাম", "chittagong": "চট্টগ্রাম",
      "cox's bazar": "কক্সবাজার", "coxs bazar": "কক্সবাজার", "sylhet": "সিলেট",
      "rajshahi": "রাজশাহী", "khulna": "খুলনা", "benapole": "বেনাপোল",
      "rangpur": "রংপুর", "dinajpur": "দিনাজপুর", "panchagarh": "পঞ্চগড়",
      "lalmonirhat": "লালমনিরহাট", "kurigram": "কুড়িগ্রাম", "chilahati": "চিলাহাটি",
      "mymensingh": "ময়মনসিংহ", "jamalpur": "জামালপুর", "dewanganj": "দেওয়ানগঞ্জ",
      "noakhali": "নোয়াখালী", "sirajganj": "সিরাজগঞ্জ", "cumilla": "কুমিল্লা",
      "comilla": "কুমিল্লা", "feni": "ফেনী", "sreemangal": "শ্রীমঙ্গল",
      "jashore": "যশোর", "jessore": "যশোর", "kushtia": "কুষ্টিয়া",
      "faridpur": "ফরিদপুর", "bogura": "বগুড়া", "bogra": "বগুড়া",
      "tangail": "টাঙ্গাইল", "akhaura": "আখাউড়া", "ishwardi": "ঈশ্বরদী",
      "burimari": "বুড়িমারী", "chapainawabganj": "চাঁপাইনবাবগঞ্জ", "কমলাপুর": "ঢাকা" };
    function pick(sel, value) {
      if (!value) return false;
      var v = engToBn[norm(value)] || (window.TriSearch ? TriSearch.resolveBn(value) : "") || value;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === v) { sel.value = v; return true; }
      }
      return false;
    }
    var station = params.get("station");
    var picked = pick(fromSel, params.get("from") || station);
    picked = pick(toSel, params.get("to")) || picked;
    if (!picked && station) search.value = station;
    var q = params.get("q");
    if (q) search.value = q;
  })();
  apply(false);
})();

// প্রিমিয়াম মোশন: হিরোতে চলন্ত ট্রেন, স্ক্রল রিভিল, কার্ড টিল্ট (ডেটা/ফিল্টারে হাত নয়)
(function () {
  var hero = document.querySelector(".train-hero");
  if (hero) {
    var train = document.createElement("span");
    train.className = "hero-train";
    train.setAttribute("aria-hidden", "true");
    // ইঞ্জিনের পেছনে ৩টি বগি — জানালা, দরজা, চাকাসহ
    function bogie(cls) {
      var b = document.createElement("span");
      b.className = "ht-unit ht-bogie " + cls;
      b.innerHTML = '<span class="ht-roof"></span><span class="ht-wins"><i></i><i></i><i></i><i></i></span>' +
        '<span class="ht-door"></span><span class="ht-wheels"><i></i><i></i></span>';
      return b;
    }
    function link() { var l = document.createElement("span"); l.className = "ht-link"; return l; }
    var loco = document.createElement("span");
    loco.className = "ht-unit ht-loco";
    loco.innerHTML = '<span class="ht-smoke"></span><span class="ht-smoke s2"></span><span class="ht-smoke s3"></span>' +
      '<span class="ht-stack"></span><span class="ht-cab"><i></i></span><span class="ht-nose-win"></span>' +
      '<span class="ht-light"></span><span class="ht-wheels"><i></i><i></i><i></i></span>';
    train.appendChild(bogie("b3")); train.appendChild(link());
    train.appendChild(bogie("b2")); train.appendChild(link());
    train.appendChild(bogie("b1")); train.appendChild(link());
    train.appendChild(loco);
    hero.appendChild(train);
    var visible = true, start = null;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(hero);
    }
    (function move(ts) {
      if (visible) {
        if (start === null) start = ts;
        var tw = train.offsetWidth || 300;
        var w = hero.clientWidth + tw + 40;
        var x = ((ts - start) / 16000 % 1) * w - tw - 20;
        train.style.transform = "translateX(" + x + "px)";
      } else start = null;
      requestAnimationFrame(move);
    })(performance.now());
  }
  var revealEls = document.querySelectorAll(".route-card,.train-card,.station-card,.faq-item,.tip-card,.ticket-steps li");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "60px" });
    revealEls.forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }
  if (window.matchMedia && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".route-card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var rx = ((e.clientY - r.top) / r.height - .5) * -7;
        var ry = ((e.clientX - r.left) / r.width - .5) * 7;
        card.style.transform = "perspective(700px) rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }
})();

// ট্রেনের নামে ক্লিক করলেই রুট লাইন খুলবে/বন্ধ হবে
(function () {
  document.querySelectorAll(".train-card").forEach(function (card) {
    var head = card.querySelector(".tc-head h3");
    var route = card.querySelector(".tc-route");
    if (!head || !route) return;
    head.setAttribute("title", "ক্লিক করলে রুট লাইন দেখাবে");
    head.addEventListener("click", function () {
      route.open = !route.open;
      if (route.open) route.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
})();
