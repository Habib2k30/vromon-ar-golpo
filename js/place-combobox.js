// ভ্রমণ আর গল্প — কোথা থেকে/কোথায়: টাইপ করা যায় এমন কম্বোবক্স
// আসল <select> থাকে (ফর্ম/ফিল্টার আগের মতোই), ওপরে টাইপের বাক্স:
// বাংলা / English / Banglish লিখলেই মিল থাকা স্টেশন/জায়গা নিচে আসে,
// আবার তালিকা খুলে স্ক্রল করেও বাছা যায়।
(function () {
  "use strict";
  var SEL = "#trainFrom,#trainTo,#busFrom,#busTo,#whereFrom,.train-widget-field select";
  function norm(s) {
    return window.TriSearch ? TriSearch.norm(s)
      : String(s || "").toLowerCase().trim();
  }
  function aliasesFor(name, en) {
    var a = (window.PLACE_ALIASES || {})[name] || [];
    return (en ? en + " " : "") + a.join(" ");
  }
  function isTrainSelect(sel) {
    if (/train/i.test(sel.id || "")) return true;
    var form = sel.closest ? sel.closest("form") : null;
    return !!(form && /(^|\/)train$/.test((form.getAttribute("action") || "").replace(/\/$/, "")));
  }
  function populateStations(sel) {
    if (!window.BR_STATIONS || !isTrainSelect(sel)) return;
    var selected = sel.value;
    var hadEmpty = sel.options.length && sel.options[0].value === "";
    sel.innerHTML = "";
    if (hadEmpty) {
      var empty = document.createElement("option");
      empty.value = ""; empty.textContent = "যেকোনো স্টেশন"; sel.appendChild(empty);
    }
    window.BR_STATIONS.forEach(function (pair) {
      var o = document.createElement("option");
      o.value = pair[0]; o.textContent = pair[0]; o.dataset.en = pair[1];
      sel.appendChild(o);
    });
    if (selected) sel.value = selected;
    if (selected && sel.value !== selected) {
      var extra = document.createElement("option");
      extra.value = selected; extra.textContent = selected; sel.appendChild(extra);
      sel.value = selected;
    }
  }
  function matches(query, name, en) {
    if (!query) return true;
    var hay = name + " " + aliasesFor(name, en);
    if (window.TriSearch) return TriSearch.matches(query, hay);
    return norm(hay).indexOf(norm(query)) !== -1;
  }
  function score(query, name, en) {
    var q = norm(query), n = norm(name);
    if (!q) return 3;
    if (n === q) return 0;
    if (n.indexOf(q) === 0) return 1;
    var alts = aliasesFor(name, en).toLowerCase().split(/\s+/);
    for (var i = 0; i < alts.length; i++) if (alts[i].indexOf(q) === 0) return 1;
    if (window.TriSearch && TriSearch.resolveBn(query) === name) return 0;
    return 2;
  }
  function populateUpazilas(sel) {
    // বাসের জায়গা তালিকায় সব উপজেলা/থানা (পোস্টের উইজেটেও)
    if (!window.UPAZILAS || isTrainSelect(sel)) return;
    var have = {};
    Array.prototype.forEach.call(sel.options, function (o) { have[o.value] = 1; });
    window.UPAZILAS.forEach(function (u) {
      var v = u[0] + " (" + u[2] + ")";
      if (have[u[0]] || have[v]) return;
      var o = document.createElement("option");
      o.value = v; o.textContent = v; o.dataset.en = u[1];
      sel.appendChild(o); have[v] = 1;
    });
  }
  // ঢাকা মহানগর পুলিশের ৫০ থানা (উপজেলা তালিকায় নেই) — DMP তালিকা যাচাই করা
  var DMP_THANAS = [
    ["আদাবর","Adabor"],["বিমানবন্দর","Airport"],["বাড্ডা","Badda"],["বনানী","Banani"],
    ["বংশাল","Bangshal"],["ভাষানটেক","Bhashantek"],["ক্যান্টনমেন্ট","Cantonment"],
    ["চকবাজার","Chawkbazar"],["দক্ষিণখান","Dakshinkhan"],["দারুসসালাম","Darussalam"],
    ["ডেমরা","Demra"],["ধানমন্ডি","Dhanmondi"],["গেন্ডারিয়া","Gandaria"],["গুলশান","Gulshan"],
    ["হাতিরঝিল","Hatirjheel"],["হাজারীবাগ","Hazaribagh"],["যাত্রাবাড়ী","Jatrabari"],
    ["কদমতলী","Kadamtoli"],["কাফরুল","Kafrul"],["কলাবাগান","Kalabagan"],
    ["কামরাঙ্গীরচর","Kamrangirchar"],["খিলগাঁও","Khilgaon"],["খিলক্ষেত","Khilkhet"],
    ["কোতোয়ালী","Kotwali"],["লালবাগ","Lalbagh"],["মিরপুর মডেল","Mirpur Model"],
    ["মোহাম্মদপুর","Mohammadpur"],["মতিঝিল","Motijheel"],["মুগদা","Mugda"],
    ["নিউমার্কেট","New Market"],["পল্লবী","Pallabi"],["পল্টন মডেল","Paltan Model"],
    ["রমনা মডেল","Ramna Model"],["রামপুরা","Rampura"],["রূপনগর","Rupnagar"],
    ["সবুজবাগ","Sabujbag"],["শাহ আলী","Shah Ali"],["শাহবাগ","Shahbag"],
    ["শাহজাহানপুর","Shahjahanpur"],["শেরেবাংলা নগর","Sher-e-Bangla Nagar"],
    ["শ্যামপুর","Shyampur"],["সূত্রাপুর","Sutrapur"],["তেজগাঁও","Tejgaon"],
    ["তেজগাঁও শিল্পাঞ্চল","Tejgaon Industrial"],["তুরাগ","Turag"],["উত্তরখান","Uttarkhan"],
    ["উত্তরা পূর্ব","Uttara East"],["উত্তরা পশ্চিম","Uttara West"],["ভাটারা","Vatara"],["ওয়ারী","Wari"]
  ];
  function populateThanas(sel) {
    // "আজ কোথায় যাব?" — থানার নামেও খোঁজা যাবে: প্রতিটি উপজেলার থানা
    // ("মোংলা থানা (বাগেরহাট)") + ঢাকা মহানগরের ৫০ থানা ("মিরপুর মডেল থানা (ঢাকা)")
    if (sel.id !== "whereFrom") return;
    var have = {};
    Array.prototype.forEach.call(sel.options, function (o) { have[o.value] = 1; });
    function add(name, en, district) {
      var v = name + " থানা (" + district + ")";
      if (have[v]) return;
      var o = document.createElement("option");
      o.value = v; o.textContent = v; o.dataset.en = en + " Thana";
      sel.appendChild(o); have[v] = 1;
    }
    (window.UPAZILAS || []).forEach(function (u) { add(u[0], u[1], u[2]); });
    DMP_THANAS.forEach(function (t) { add(t[0], t[1], "ঢাকা"); });
  }
  function populatePlaces(sel) {
    // "আজ কোথায় যাব?" — সব দর্শনীয় স্থানের নামও তালিকায় (জেলাসহ)
    if (sel.id !== "whereFrom" || !window.WHERE_TODAY) return;
    var have = {};
    Array.prototype.forEach.call(sel.options, function (o) { have[o.value] = 1; });
    (window.WHERE_TODAY.places || []).forEach(function (pl) {
      var v = pl.title + " (" + pl.district + ")";
      if (have[v]) return;
      var o = document.createElement("option");
      o.value = v; o.textContent = pl.title;
      // English/Banglish: পোস্টের slug + জেলার নাম/alias
      o.dataset.en = String(pl.url || "").replace(/^posts\//, "").replace(/-/g, " ") +
        " " + pl.district + " " + aliasesFor(pl.district, "");
      sel.appendChild(o); have[v] = 1;
    });
  }
  function enhance(sel) {
    if (sel.dataset.comboDone) return;
    sel.dataset.comboDone = "1";
    // option lazy (audit 2026-12-25): ৩০০–১,১০০ option পেজ খুললেই
    // DOM-এ নয় — combobox-এ focus/টাইপ করলেই বসবে। URL-এ from/to/
    // station থাকলে আগেই বসে, যাতে preset মান হারিয়ে না যায়।
    var populated = false;
    function ensurePopulated() {
      if (populated) return;
      populated = true;
      populateStations(sel);
      populateUpazilas(sel);
      populateThanas(sel);
      populatePlaces(sel);
      refreshOpts();
    }
    var opts = [];
    function refreshOpts() { opts = Array.prototype.map.call(sel.options, function (o) {
      return { value: o.value, text: o.textContent.trim(), en: o.dataset ? (o.dataset.en || "") : "" };
    }); }
    refreshOpts();
    sel._vrgRefreshOpts = function () { ensurePopulated(); refreshOpts(); };
    if (/[?&](from|to|station)=/.test(location.search)) ensurePopulated();
    var wrap = document.createElement("span");
    wrap.className = "place-combo";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add("place-combo-native");
    sel.setAttribute("aria-hidden", "true");
    sel.tabIndex = -1;

    var input = document.createElement("input");
    input.type = "text";
    input.className = "place-combo-input";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = sel.id === "whereFrom"
      ? "জেলা, উপজেলা/থানা বা জায়গার নাম লিখুন — বাংলা / English / Banglish"
      : "নাম লিখুন, অথবা তালিকা থেকে পছন্দ করুন";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-autocomplete", "list");
    if (sel.getAttribute("aria-label")) input.setAttribute("aria-label", sel.getAttribute("aria-label"));
    var list = document.createElement("span");
    list.className = "place-combo-list";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "place-combo-toggle";
    toggle.setAttribute("aria-label", "তালিকা খুলুন");
    toggle.textContent = "▾";
    wrap.appendChild(input);
    wrap.appendChild(toggle);
    wrap.appendChild(list);

    var active = -1, current = [];
    function labelFor(value) {
      for (var i = 0; i < opts.length; i++) if (opts[i].value === value) return opts[i].text;
      return value;
    }
    function syncFromSelect() {
      if (document.activeElement === input && !list.hidden) return;
      input.value = sel.value ? labelFor(sel.value) : "";
    }
    function choose(opt, fire) {
      sel.value = opt.value;
      input.value = opt.value ? opt.text : "";
      close();
      if (fire) sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function render(query) {
      current = opts.filter(function (o) { return matches(query, o.text, o.en); })
        .sort(function (a, b) { return score(query, a.text, a.en) - score(query, b.text, b.en); })
        .slice(0, 60);
      list.innerHTML = "";
      if (!current.length) {
        var none = document.createElement("span");
        none.className = "place-combo-none";
        none.textContent = "কিছু পাওয়া যায়নি — বানান বদলে লিখুন";
        list.appendChild(none);
      }
      current.forEach(function (o, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "place-combo-item" + (o.value === sel.value ? " is-selected" : "");
        b.setAttribute("role", "option");
        var en = aliasesFor(o.text, o.en).split(/\s+/).slice(0, 2).join(" ");
        b.innerHTML = "";
        var strong = document.createElement("strong");
        strong.textContent = o.text;
        b.appendChild(strong);
        if (en && o.value) {
          var small = document.createElement("small");
          small.textContent = en;
          b.appendChild(small);
        }
        b.addEventListener("mousedown", function (e) { e.preventDefault(); choose(o, true); });
        b.addEventListener("click", function () { choose(o, true); });
        list.appendChild(b);
      });
      active = current.length ? 0 : -1;
      paint();
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }
    function paint() {
      Array.prototype.forEach.call(list.querySelectorAll(".place-combo-item"), function (el, i) {
        el.classList.toggle("is-active", i === active);
        if (i === active) el.scrollIntoView({ block: "nearest" });
      });
    }
    function close() {
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
    }
    function resolveTyped() {
      ensurePopulated();
      var q = input.value.trim();
      if (!q) { if (sel.value && opts[0] && opts[0].value === "") choose(opts[0], true); else syncFromSelect(); return; }
      var exact = opts.filter(function (o) { return norm(o.text) === norm(q); })[0];
      if (exact) { choose(exact, true); return; }
      var found = opts.filter(function (o) { return o.value && matches(q, o.text, o.en); })
        .sort(function (a, b) { return score(q, a.text, a.en) - score(q, b.text, b.en); });
      if (found.length) choose(found[0], true);
      else if (sel.id === "whereFrom") {
        // নিজে লেখা নামও চলবে (তালিকায় না থাকলেও)
        var custom = { value: q, text: q, en: "" };
        var exists = opts.some(function (o) { return o.value === q; });
        if (!exists) {
          var o = document.createElement("option");
          o.value = q; o.textContent = q; sel.appendChild(o); refreshOpts();
        }
        choose(custom, true);
      }
      else syncFromSelect();
    }
    input.addEventListener("focus", function () { ensurePopulated(); render(""); input.select(); });
    input.addEventListener("input", function () { ensurePopulated(); render(input.value.trim()); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) render(input.value.trim());
        active = Math.max(0, Math.min(current.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
        paint();
      } else if (e.key === "Enter") {
        if (!list.hidden && current[active]) { e.preventDefault(); choose(current[active], true); }
        else resolveTyped();
      } else if (e.key === "Escape") { close(); syncFromSelect(); }
    });
    input.addEventListener("blur", function () {
      setTimeout(function () { if (document.activeElement !== input) { close(); resolveTyped(); } }, 120);
    });
    toggle.addEventListener("mousedown", function (e) {
      e.preventDefault();
      if (list.hidden) { input.focus(); render(""); } else close();
    });
    sel.addEventListener("change", syncFromSelect);
    var form = sel.closest ? sel.closest("form") : null;
    if (form) form.addEventListener("submit", function () { resolveTyped(); });
    syncFromSelect();
    return { sync: syncFromSelect, input: input };
  }
  function init() {
    var combos = Array.prototype.map.call(document.querySelectorAll(SEL), enhance).filter(Boolean);
    if (!combos.length) return;
    // সোয়াপ/রিসেট/চিপ ক্লিকে select-এর মান বদলালে টাইপের বাক্সও মিলিয়ে নেয়
    document.addEventListener("click", function () {
      setTimeout(function () { combos.forEach(function (c) { c.sync(); }); }, 30);
    });
    setInterval(function () {
      combos.forEach(function (c) {
        if (document.activeElement !== c.input) c.sync();
      });
    }, 600);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.PlaceCombobox = { matches: matches, score: score, refresh: function (sel) { if (sel && sel._vrgRefreshOpts) sel._vrgRefreshOpts(); } };
})();
