// বাস খুঁজুন — রুট ফিল্টার + বাংলা/English/Banglish সার্চ
(function () {
  "use strict";
  var fromSel = document.getElementById("busFrom");
  var toSel = document.getElementById("busTo");
  var search = document.getElementById("busSearch");
  var count = document.getElementById("busCount");
  var empty = document.getElementById("busEmpty");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".bus-card"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".bus-chip"));
  if (!fromSel || !toSel || !cards.length) return;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnNum(n) {
    return String(n).split("").map(function (c) {
      return c >= "0" && c <= "9" ? BN[+c] : c;
    }).join("");
  }
  // prep শুধু প্রথম খোঁজার সময়; DOM তালিকা একবারই ধরা।
  // hay = কার্ডের নিজের লেখা (রুট/স্টপ/অপারেটর/কাউন্টার) + data-en
  // (English অপারেটর নাম) — HTML-এ duplicate data-search নেই
  // (ভারী পেজ হালকা, 2026-12-29); TriSearch বাংলা থেকে
  // English/Banglish বাড়িয়ে নেয়।
  function cardHay(c) {
    return (c.textContent || "") + " " + (c.getAttribute("data-en") || "") +
      " " + (c.getAttribute("data-stops") || "").replace(/\|/g, " ");
  }
  var prep = null;
  function ensurePrep() {
    if (prep || !window.TriSearch) return;
    prep = cards.map(function (c) { return TriSearch.prepare(cardHay(c)); });
  }
  var extras = Array.prototype.slice.call(document.querySelectorAll(".bus-extra"));
  var promptEl = document.getElementById("busPrompt");
  // কাউন্টার নম্বর ও অপারেটর ডিরেক্টরি HTML-এ নেই —
  // js/bus-details.js প্রথম খোঁজা বা details খোলার সময় lazy আসে।
  var detailsPromise = null, detailsDone = false;
  function fillDetails() {
    var data = window.BUS_DETAILS || {};
    document.querySelectorAll("[data-detail]").forEach(function (el) {
      var body = data[el.getAttribute("data-detail")];
      if (!body || el.getAttribute("data-filled")) return;
      el.setAttribute("data-filled", "1");
      if (el.tagName === "DETAILS") el.insertAdjacentHTML("beforeend", body);
      else el.innerHTML = body;
    });
    detailsDone = true;
  }
  function loadDetails() {
    if (detailsDone) return Promise.resolve();
    if (detailsPromise) return detailsPromise;
    detailsPromise = new Promise(function (resolve) {
      var self = document.querySelector('script[src*="js/bus."]');
      var src = self ? self.getAttribute("src").replace(/bus(\.min)?\.js/, "bus-details.js")
                     : "js/bus-details.js";
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { fillDetails(); resolve(); };
      s.onerror = function () {
        detailsPromise = null; // পরের চেষ্টায় আবার লোড হবে
        document.querySelectorAll("details[data-detail]:not([data-filled])").forEach(function (el) {
          if (!el.querySelector(".bus-load-fail"))
            el.insertAdjacentHTML("beforeend",
              '<p class="bus-load-fail">নম্বর লোড হয়নি — ইন্টারনেট যাচাই করে আবার খুলুন।</p>');
        });
        resolve();
      };
      document.head.appendChild(s);
    });
    return detailsPromise;
  }
  document.addEventListener("toggle", function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-detail") && e.target.open)
      loadDetails();
  }, true);
  // progressive reveal: একবারে প্রথম ২৪টি কার্ড, বাকি "আরও দেখুন"-এ
  var PAGE = 24, shownLimit = PAGE, moreBtn = null;
  var grid = document.getElementById("busGrid") || (cards[0] && cards[0].parentNode);
  if (grid && grid.parentNode) {
    moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "bus-more-btn";
    moreBtn.textContent = "আরও বাসের রুট দেখুন ↓";
    moreBtn.hidden = true;
    grid.parentNode.insertBefore(moreBtn, grid.nextSibling);
    moreBtn.addEventListener("click", function () { shownLimit += PAGE; apply(false, true); });
  }
  function ensureOption(value, en) {
    [fromSel, toSel].forEach(function (sel) {
      var have = Array.prototype.some.call(sel.options, function (o) { return o.value === value; });
      if (!have) {
        var o = document.createElement("option");
        o.value = value; o.textContent = value;
        if (en) o.dataset.en = en;
        sel.appendChild(o);
      }
    });
    if (window.PlaceCombobox) { PlaceCombobox.refresh(fromSel); PlaceCombobox.refresh(toSel); }
  }
  function resolvePlace(v) {
    if (!v) return "";
    var opts = Array.prototype.map.call(fromSel.options, function (o) { return o.value; });
    if (opts.indexOf(v) !== -1) return v;
    // উপজেলা/থানা: option এখনো বসেনি (combobox পরে বসায়) — UPAZILAS থেকে মেলানো
    var upz = window.UPAZILAS || [];
    for (var u = 0; u < upz.length; u++) {
      var full = upz[u][0] + " (" + upz[u][2] + ")";
      if (v === upz[u][0] || v === full) { ensureOption(full, upz[u][1]); return full; }
    }
    // শুধু থানার নাম এলেও (যেমন ?to=শৈলকুপা) ওই উপজেলা বাছাই হবে
    for (var j = 0; j < opts.length; j++) {
      if (opts[j].indexOf(v + " (") === 0) return opts[j];
    }
    if (window.TriSearch) {
      var bn = TriSearch.resolveBn(v);
      if (bn && opts.indexOf(bn) !== -1) return bn;
      // কাছাকাছি বানান: প্রতিটি জায়গার সঙ্গে মিলিয়ে দেখা
      for (var i = 0; i < opts.length; i++) {
        if (opts[i] && TriSearch.matches(v, opts[i])) return opts[i];
      }
    }
    return "";
  }

  // সরাসরি রুট না থাকলে কাছের বড় শহর (হাব) হয়ে যাওয়ার সাজেশন —
  // সব জেলার জোড়ার জন্যই পথ বের করা যায় (গ্রাফে BFS)।
  var HUB = {
    "গাজীপুর":"ঢাকা","নারায়ণগঞ্জ":"ঢাকা","মানিকগঞ্জ":"ঢাকা","মুন্সীগঞ্জ":"ঢাকা",
    "নরসিংদী":"ঢাকা","ফরিদপুর":"ঢাকা","গোপালগঞ্জ":"ঢাকা","মাদারীপুর":"ঢাকা",
    "রাজবাড়ী":"ঢাকা","শরীয়তপুর":"ঢাকা","লক্ষ্মীপুর":"নোয়াখালী",
    "ঝিনাইদহ":"কুষ্টিয়া","মাগুরা":"যশোর","নড়াইল":"যশোর","চুয়াডাঙ্গা":"কুষ্টিয়া",
    "মেহেরপুর":"কুষ্টিয়া","নাটোর":"রাজশাহী","জয়পুরহাট":"বগুড়া",
    "ভোলা":"বরিশাল","বরগুনা":"পটুয়াখালী","ঝালকাঠি":"বরিশাল",
    "শেরপুর":"জামালপুর","সাজেক":"খাগড়াছড়ি"
  };
  // উপজেলা/থানা: "শৈলকুপা (ঝিনাইদহ)" বেছে নিলে ওই জেলার রুটের গাড়ি দেখায়
  function upazilaDistrict(v) {
    var m = /^(.+) \((.+)\)$/.exec(v || "");
    return m ? m[2] : "";
  }
  function effectivePlace(v) { return upazilaDistrict(v) || v; }
  function upazilaDistrictsForQuery(q) {
    // সার্চে থানার নাম (বাংলা/English/Banglish) লিখলেও ওই জেলার রুট আসবে
    var out = [];
    if (!q || !window.UPAZILAS) return out;
    window.UPAZILAS.forEach(function (u) {
      var hay = u[0] + " " + u[1] + " " + u[2];
      var hit = window.TriSearch ? TriSearch.matches(q, hay)
        : hay.toLowerCase().indexOf(q.toLowerCase()) !== -1;
      if (hit && out.indexOf(u[2]) === -1) out.push(u[2]);
    });
    return out;
  }
  var suggestBox = document.getElementById("busSuggest");
  // রুটের পুরো পথ: শুরু + মাঝের জেলা + শেষ — যেকোনো জোড়া মিললেই রুট আসবে
  function cardStops(card) {
    var mid = (card.getAttribute("data-stops") || "").split("|").filter(Boolean);
    return [card.getAttribute("data-from")].concat(mid, [card.getAttribute("data-to")]);
  }
  var _graph = null;
  function routeGraph() {
    if (_graph) return _graph;
    var g = {};
    cards.forEach(function (c) {
      var seq = cardStops(c);
      for (var i = 0; i + 1 < seq.length; i++) {
        (g[seq[i]] = g[seq[i]] || []).push(seq[i + 1]);
        (g[seq[i + 1]] = g[seq[i + 1]] || []).push(seq[i]);
      }
    });
    _graph = g;
    return g;
  }
  function findPath(from, to) {
    var g = routeGraph();
    var start = HUB[effectivePlace(from)] || effectivePlace(from),
        goal = HUB[effectivePlace(to)] || effectivePlace(to);
    if (!g[start] || !g[goal]) return null;
    var prev = {}; prev[start] = null;
    var queue = [start];
    while (queue.length) {
      var cur = queue.shift();
      if (cur === goal) break;
      (g[cur] || []).forEach(function (n) {
        if (!(n in prev)) { prev[n] = cur; queue.push(n); }
      });
    }
    if (!(goal in prev)) return null;
    var path = [], node = goal;
    while (node) { path.unshift(node); node = prev[node]; }
    var legs = [];
    if (upazilaDistrict(from))
      legs.push({ a: from, b: upazilaDistrict(from), local: true });
    else if (HUB[from] && HUB[from] !== from)
      legs.push({ a: from, b: HUB[from], local: true });
    for (var i = 0; i + 1 < path.length; i++)
      legs.push({ a: path[i], b: path[i + 1], local: false });
    if (upazilaDistrict(to))
      legs.push({ a: upazilaDistrict(to), b: to, local: true });
    else if (HUB[to] && HUB[to] !== to)
      legs.push({ a: HUB[to], b: to, local: true });
    return legs;
  }
  function showSuggestion(from, to) {
    if (!suggestBox) return;
    var legs = (from && to && from !== to) ? findPath(from, to) : null;
    if (!legs || !legs.length) { suggestBox.hidden = true; suggestBox.innerHTML = ""; return; }
    var html = "<h3>🧭 " + from + " → " + to + " যাওয়ার সাজেশন</h3>" +
      "<p>সরাসরি বাস না থাকলে এভাবে ভেঙে যাওয়া যায়। প্রতিটি অংশের অপারেটর, " +
      "ভাড়া ও কাউন্টার নম্বর দেখতে \u201Cরুট দেখুন\u201D চাপুন। " +
      "স্থানীয় অংশে জেলা শহরের বাসস্ট্যান্ড থেকে লোকাল/আন্তঃজেলা বাস মিলতে পারে — " +
      "ভাড়া ও সময় কাউন্টারে যাচাই করুন।</p><div class=\"bus-legs\">";
    legs.forEach(function (leg, i) {
      html += "<div class=\"bus-leg\"><strong>" + bnNum(i + 1) + ". " +
        leg.a + " → " + leg.b + "</strong>" +
        (leg.local
          ? "<small>স্থানীয় বাস — বাসস্ট্যান্ডে যাচাই করুন</small>"
          : "<button type=\"button\" data-leg-from=\"" + leg.a +
            "\" data-leg-to=\"" + leg.b + "\">রুট দেখুন →</button>") +
        "</div>";
    });
    html += "</div>";
    suggestBox.innerHTML = html;
    suggestBox.hidden = false;
    suggestBox.querySelectorAll("[data-leg-from]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        fromSel.value = btn.getAttribute("data-leg-from");
        toSel.value = btn.getAttribute("data-leg-to");
        if (search) search.value = "";
        apply(true);
      });
    });
  }
  function apply(scroll, keepLimit) {
    var fresh = Array.prototype.slice.call(document.querySelectorAll(".bus-card"));
    if (fresh.length !== cards.length) { cards = fresh; prep = null; }
    if (!keepLimit) shownLimit = PAGE;
    var fromRaw = fromSel.value, toRaw = toSel.value;
    var from = effectivePlace(fromRaw), to = effectivePlace(toRaw);
    var q = search ? search.value.trim() : "";
    if (q) ensurePrep();
    var hasQuery = !!(fromRaw || toRaw || q);
    if (hasQuery) loadDetails();
    // সার্চ-ফার্স্ট (ট্রেন পেজের মতো): শুরুতে শুধু হিরো + খোঁজার অংশ +
    // জনপ্রিয় রুট + প্রম্পট; রুট/নাম পছন্দ করলেই কেবল ওই রুটের বাস ও বাকি সেকশন
    extras.forEach(function (el) {
      var disp = hasQuery ? "" : "none";
      if (el.style.display !== disp) el.style.display = disp;
    });
    if (promptEl) promptEl.style.display = hasQuery ? "none" : "";
    if (!hasQuery) {
      chips.forEach(function (chip) { chip.classList.remove("active"); });
      if (count) count.textContent = "রুট পছন্দ করুন বা বাসের নাম লিখুন — শুধু ওই রুটের বাস দেখাবে।";
      if (empty) empty.hidden = true;
      if (moreBtn) moreBtn.hidden = true;
      if (suggestBox) { suggestBox.hidden = true; suggestBox.innerHTML = ""; }
      return;
    }
    var flags = cards.map(function (card, i) {
      var seq = cardStops(card);
      var ok = true;
      if (from && to) {
        ok = seq.indexOf(from) !== -1 && seq.indexOf(to) !== -1 && from !== to;
      } else if (from) {
        ok = seq.indexOf(from) !== -1;
      } else if (to) {
        ok = seq.indexOf(to) !== -1;
      }
      if (ok && q) {
        ok = (window.TriSearch && prep)
          ? TriSearch.matches(q, prep[i])
          : cardHay(card).toLowerCase().indexOf(q.toLowerCase()) !== -1;
        if (!ok) {
          var dists = upazilaDistrictsForQuery(q);
          ok = dists.some(function (d) { return seq.indexOf(d) !== -1; });
        }
      }
      return ok;
    });
    var shown = flags.filter(Boolean).length;
    chips.forEach(function (chip) {
      chip.classList.toggle("active",
        chip.getAttribute("data-bus-from") === fromRaw &&
        chip.getAttribute("data-bus-to") === toRaw && !q);
    });
    if (count) {
      count.textContent = (fromRaw || toRaw || q)
        ? bnNum(shown) + "টি রুট পাওয়া গেছে"
        : "মোট " + bnNum(cards.length) + "টি রুট";
    }
    if (empty) {
      if (!shown) {
        var msg = "এই পথে সরাসরি বাসের রুট আমাদের তালিকায় নেই।";
        if (from && to) {
          msg += " " + fromRaw + " থেকে ঢাকা বা কাছের বড় শহর হয়ে " + toRaw +
                 " যাওয়ার রুট দেখুন — ওপরে শুধু একদিক বেছে খুঁজুন, " +
                 "অথবা কাউন্টারে কল করে জেনে নিন।";
        } else {
          msg += " অন্য নাম, জেলা বা বাসের নাম দিয়ে খুঁজুন " +
                 "(বাংলা, English বা Banglish — যেকোনোভাবে)।";
        }
        empty.textContent = msg;
        empty.hidden = false;
      } else {
        empty.hidden = true;
      }
    }
    if (!shown && fromSel.value && toSel.value && !q) {
      var legs = findPath(fromSel.value, toSel.value);
      if (legs && legs.length) {
        var legKeys = {};
        legs.forEach(function (l) {
          if (!l.local) { legKeys[l.a + "|" + l.b] = true; legKeys[l.b + "|" + l.a] = true; }
        });
        cards.forEach(function (card, i) {
          var seq = cardStops(card), hit = false;
          for (var j = 0; j + 1 < seq.length; j++) {
            if (legKeys[seq[j] + "|" + seq[j + 1]]) { hit = true; break; }
          }
          if (hit && !flags[i]) { flags[i] = true; shown++; }
        });
        if (shown && count) count.textContent =
          fromRaw + " → " + toRaw + ": সরাসরি রুট নেই, নিচে অংশভিত্তিক " +
          bnNum(shown) + "টি রুটের বাস দেখানো হলো";
        if (empty) empty.hidden = true;
      }
      showSuggestion(fromSel.value, toSel.value);
    }
    else if (suggestBox) { suggestBox.hidden = true; suggestBox.innerHTML = ""; }
    // progressive reveal: মিলেছে যত, দেখাবে প্রথম shownLimitটি
    var displayed = 0;
    cards.forEach(function (card, i) {
      var show = flags[i] && displayed < shownLimit;
      if (show) displayed++;
      var disp = show ? "" : "none";
      if (card.style.display !== disp) card.style.display = disp;
    });
    if (moreBtn) {
      moreBtn.hidden = shown <= displayed;
      moreBtn.textContent = "আরও বাসের রুট দেখুন ↓ (আরও " + bnNum(shown - displayed) + "টি)";
    }
    if (count && shown > displayed && count.textContent.indexOf("দেখাচ্ছে") === -1) {
      count.textContent += " (দেখাচ্ছে " + bnNum(displayed) + "টি)";
    }
    if (scroll) {
      var filters = document.getElementById("busFilters");
      if (filters) filters.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  fromSel.addEventListener("change", function () { apply(false); });
  toSel.addEventListener("change", function () { apply(false); });
  if (search) {
    var onBusInput = function () { apply(false); };
    search.addEventListener("input", (window.TriSearch && TriSearch.debounce)
      ? TriSearch.debounce(onBusInput, 250) : onBusInput);
  }
  var swap = document.getElementById("busSwap");
  if (swap) swap.addEventListener("click", function () {
    var t = fromSel.value; fromSel.value = toSel.value; toSel.value = t;
    apply(false);
  });
  var reset = document.getElementById("busReset");
  if (reset) reset.addEventListener("click", function () {
    fromSel.value = ""; toSel.value = "";
    if (search) search.value = "";
    apply(false);
  });
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      fromSel.value = chip.getAttribute("data-bus-from");
      toSel.value = chip.getAttribute("data-bus-to");
      if (search) search.value = "";
      apply(true);
    });
  });
  // URL প্যারামিটার: /bus?from=ঢাকা&to=কক্সবাজার (English/Banglish-ও চলবে)
  try {
    var params = new URLSearchParams(window.location.search);
    var f = resolvePlace(params.get("from") || "");
    var t = resolvePlace(params.get("to") || "");
    var qq = params.get("q") || params.get("station") || "";
    if (f) fromSel.value = f;
    if (t) toSel.value = t;
    if (qq && search && !f && !t) search.value = qq;
  } catch (e) { /* পুরোনো ব্রাউজার */ }
  apply(false);
})();
