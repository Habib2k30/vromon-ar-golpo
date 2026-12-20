/* ============================================================================
   ভ্রমণ আর গল্প — জরুরি নম্বর সার্চ কার্ড (emergency-search.js)
   ----------------------------------------------------------------------------
   কী করে:
   মেইন সার্চে জরুরি শব্দ লিখলে (ডাক্তার, অ্যাম্বুলেন্স, র‍্যাব, পুলিশ, থানা,
   ফায়ার সার্ভিস, হাসপাতাল, হেল্পলাইন, জরুরি — বাংলা/ইংরেজি/বাংলিশ সব রূপ)
   সার্চ রেজাল্টের ওপরে ওই জেলা/থানার নম্বর কার্ড দেখায়।
   উদাহরণ: "ঝিনাইদহের হেল্পলাইন নাম্বার", "ঝিনাইদহ পুলিশের নাম্বার",
   "শৈলকুপা পুলিশের নাম্বার" / "শোলকুপা থানার নাম্বার", "jhenaidah police
   number", "ঝিনাইদহ অ্যাম্বুলেন্স"। জায়গার নাম ছাড়া শুধু জরুরি শব্দ
   লিখলেও (যেমন "অ্যাম্বুলেন্স", "doctor") জাতীয় হটলাইন কার্ড আসে।

   ৯৯৯-এর নিয়ম (ব্যবহারকারীর নির্দেশ, ২০-১২-২০২৬):
   - অ্যাম্বুলেন্স, ফায়ার সার্ভিস আর পুলিশ খুঁজলে "জরুরি সেবা ৯৯৯" বড় কল
     বাটনসহ সবার প্রথমে আসবে, তারপর এলাকার বাকি নম্বর।
   - হেল্পলাইন/থানা/হাসপাতাল/ডাক্তার/র‍্যাব/জরুরি সার্চে এলাকার নম্বর কার্ড
     আগে আসবে; ৯৯৯ কার্ডের ভেতরে সাধারণ সারি হিসেবে থাকবে।
   - ৯৯৯ প্রতিটি পেজে/ফুটারে দেখানো হয় না — শুধু এই সার্চ কার্ডে।

   search পেজে বসানোর নিয়ম (search.html-এ মাত্র দুটি script ট্যাগ):
   aliases.js ও upazilas-data.js-এর পরে, defer দিয়ে —
       <script defer src="js/emergency-data.js"></script>
       <script defer src="js/emergency-search.js"></script>
   ব্যস। মডিউল নিজে #searchGrid-এর ঠিক ওপরে কার্ড বসায়, ?q= পড়ে,
   #searchPageInput-এ টাইপ করলেও কার্ড হালনাগাদ করে।
   চাইলে নিজের জায়গায় বসাতে পেজে <div id="emergencyCard"></div> রাখলেই
   কার্ড সেখানে যাবে।

   Window হুক (অন্য দল চাইলে ব্যবহার করতে পারবে):
       window.EmergencySearch.parse(query)      -> result object বা null
       window.EmergencySearch.cardHTML(query)   -> কার্ডের HTML string বা ""
       window.EmergencySearch.render(query, el) -> el-এ কার্ড বসায়
       window.EmergencySearch.mount()           -> auto-mount আবার চালায়
   কার্ড বসলে document-এ "emergency-search:render" CustomEvent যায়
   (event.detail = result object)।
   ============================================================================ */
(function (global) {
  "use strict";

  /* ---------- জরুরি শব্দ তালিকা (বাংলা / English / Banglish) ---------- */
  var KEYWORDS = {
    ambulance: ["অ্যাম্বুলেন্স", "এম্বুলেন্স", "অ্যাম্বুলেন্সের", "ambulance", "ambulanse", "ambulens"],
    fire: ["ফায়ার", "ফায়ার", "ফায়ার সার্ভিস", "ফায়ার সার্ভিস", "আগুন", "fire", "fayar"],
    police: ["পুলিশ", "পুলিশের", "police", "pulish", "polis", "পুলিশ সুপার", "এসপি"],
    thana: ["থানা", "থানার", "thana", "ওসি", "oc number", "officer in charge"],
    doctor: ["ডাক্তার", "ডাক্তারের", "চিকিৎসক", "doctor", "daktar", "dakter"],
    hospital: ["হাসপাতাল", "হাসপাতালের", "hospital", "haspatal", "haspital", "সদর হাসপাতাল"],
    rab: ["র‍্যাব", "র্যাব", "রাব", "rab"],
    helpline: ["হেল্পলাইন", "হেল্প লাইন", "হটলাইন", "হট লাইন", "helpline", "help line", "hotline", "hot line"],
    emergency: ["জরুরি", "জরুরী", "emergency", "joruri", "জরুরি সেবা", "জরুরি নম্বর", "জরুরি নাম্বার"]
  };
  /* শুধু এই তিন ক্ষেত্রে ৯৯৯ বড় করে সবার প্রথমে */
  var PRIORITY_999 = { ambulance: true, fire: true, police: true };
  /* "নাম্বার/ফোন" জাতীয় শব্দ: জায়গার নাম থাকলেই হেল্পলাইন কার্ড */
  var NUMBER_WORDS = ["নাম্বার", "নম্বর", "নাম্বারটা", "number", "numbar", "nambar", "phone", "ফোন", "mobile", "মোবাইল", "যোগাযোগ"];
  /* এগুলো থাকলে (জরুরি শব্দ ছাড়া) কার্ড নয় — হোটেল/ট্রেনের নম্বর খোঁজা হচ্ছে */
  var EXCLUDE_WORDS = ["হোটেল", "hotel", "ট্রেন", "train", "বাস", "bus", "টিকিট", "ticket", "রেস্টুরেন্ট", "restaurant", "রিসোর্ট", "resort"];

  /* বানান ভ্যারিয়েশন যা aliases.js-এ নেই */
  var EXTRA_ALIASES = {
    "শৈলকুপা": ["শোলকুপা", "শৈলকূপা", "শোলকূপা", "Shoilkupa", "Shailkupa", "Sholkupa", "Sailkupa"],
    "ঝিনাইদহ": ["ঝিনাইদহের", "Jhenaidah", "Jinaidah"],
    "কক্সবাজার": ["কক্স বাজার", "Coxsbazar", "Cox's Bazar"],
    "চট্টগ্রাম": ["চিটাগাং", "Chittagong"],
    "যশোর": ["Jessore"],
    "কুমিল্লা": ["Comilla"],
    "বগুড়া": ["Bogra"],
    "বরিশাল": ["Barisal"]
  };

  var BN_DIGITS = "০১২৩৪৫৬৭৮৯";

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[০-৯]/g, function (d) { return String(BN_DIGITS.indexOf(d)); })
      .replace(/[‌‍]/g, "")
      .replace(/[^a-z0-9\u0980-\u09FF]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function compact(s) { return norm(s).replace(/ /g, ""); }
  function bnDigits(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN_DIGITS[Number(d)]; });
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function hasAny(qCompact, words) {
    for (var i = 0; i < words.length; i++) {
      var w = compact(words[i]);
      if (w && qCompact.indexOf(w) !== -1) return true;
    }
    return false;
  }

  function data() { return global.EMERGENCY_DATA || null; }

  /* ---------- জায়গা শনাক্তকরণ ---------- */
  function districtIndex() {
    var d = data(), out = {};
    if (!d) return out;
    d.districts.forEach(function (row) {
      out[row[0]] = { bn: row[0], en: row[1], sp: row[2], spSource: row[3], aliases: row[4] || [] };
    });
    return out;
  }

  function placeCandidates() {
    var d = data(), list = [];
    if (!d) return list;
    var aliases = global.PLACE_ALIASES || {};
    function variants(bn, en, extra) {
      var v = [bn, en].concat(extra || []).concat(EXTRA_ALIASES[bn] || []);
      if (aliases[bn]) v = v.concat(aliases[bn]);
      return v;
    }
    d.districts.forEach(function (row) {
      list.push({ type: "district", bn: row[0], en: row[1], district: row[0], variants: variants(row[0], row[1], row[4]) });
    });
    d.thanas.forEach(function (t) {
      list.push({ type: "thana", bn: t.bn, en: t.en, district: t.district, thana: t, variants: variants(t.bn, t.en) });
    });
    (global.UPAZILAS || []).forEach(function (u) {
      list.push({ type: "upazila", bn: u[0], en: u[1], district: u[2], variants: variants(u[0], u[1]) });
    });
    return list;
  }

  function matchPlace(qCompact) {
    var candidates = placeCandidates();
    var districtHit = null, best = null;
    candidates.forEach(function (c) {
      c.variants.forEach(function (v) {
        var vc = compact(v);
        if (vc.length < 3 || qCompact.indexOf(vc) === -1) return;
        var score = vc.length;
        if (c.type === "thana") score += 6;
        else if (c.type === "upazila") score += 4;
        if (c.type === "district" && (!districtHit || score > districtHit.score)) {
          districtHit = { cand: c, score: score };
        }
        if (!best || score > best.score) best = { cand: c, score: score };
      });
    });
    if (!best) return null;
    /* জেলার নামও থাকলে সেই জেলার থানা/উপজেলাকেই প্রাধান্য (যেমন কালীগঞ্জ) */
    if (districtHit && best.cand.district !== districtHit.cand.bn) {
      var sameDistrict = null;
      candidates.forEach(function (c) {
        if (c.district !== districtHit.cand.bn || c.type === "district") return;
        c.variants.forEach(function (v) {
          var vc = compact(v);
          if (vc.length < 3 || qCompact.indexOf(vc) === -1) return;
          var score = vc.length + (c.type === "thana" ? 6 : 4);
          if (!sameDistrict || score > sameDistrict.score) sameDistrict = { cand: c, score: score };
        });
      });
      if (sameDistrict) best = sameDistrict;
      else if (best.cand.type !== "district" && best.score <= districtHit.score + 6) {
        best = districtHit;
      }
    }
    return best.cand;
  }

  /* ---------- নম্বর সাজানো ---------- */
  function row(label, number, source) {
    return number ? { label: label, number: number, source: source || "" } : null;
  }
  function nationalRow(number) {
    var d = data();
    for (var i = 0; i < d.national.length; i++) {
      if (d.national[i].number === number) return row(d.national[i].label, d.national[i].number, d.national[i].source);
    }
    return null;
  }

  function buildNumbers(category, place) {
    var d = data();
    var rows = [], seen = {};
    function add(r) {
      if (!r || seen[r.number]) return;
      seen[r.number] = true;
      rows.push(r);
    }
    var districts = districtIndex();
    var dist = place ? districts[place.district] : null;
    var extra = place ? (d.districtExtra[place.district] || {}) : {};
    var thana = place && place.thana ? place.thana : null;
    /* উপজেলা মিলেছে কিন্তু থানার নম্বর যাচাই করা নেই — একই উপজেলার থানা খুঁজি */
    if (place && !thana && place.type === "upazila") {
      d.thanas.forEach(function (t) {
        if (t.bn === place.bn && t.district === place.district) thana = t;
      });
    }

    var ocRow = thana ? row(thana.bn + " থানা — ওসি", thana.oc, thana.source) : null;
    var officeRow = thana && thana.office ? row(thana.bn + " থানা (অফিস ফোন)", thana.office, thana.source) : null;
    var controlRow = extra.control ? row(extra.control.label, extra.control.number, extra.control.source) : null;
    var spRow = dist ? row(dist.bn + " জেলা পুলিশ সুপার (এসপি) কার্যালয়", dist.sp, dist.spSource) : null;
    var spOfficeRow = extra.spOffice ? row(extra.spOffice.label, extra.spOffice.number, extra.spOffice.source) : null;
    var hospitalRow = extra.hospital ? row(extra.hospital.label, extra.hospital.number, extra.hospital.source) : null;
    var fireRow = null;
    if (thana && thana.fire) fireRow = row(thana.bn + " ফায়ার স্টেশন", thana.fire, thana.fireSource);
    else if (extra.fire) fireRow = row(extra.fire.label, extra.fire.number, extra.fire.source);
    var fireTelRow = extra.fireTel && (!thana || place.type === "district")
      ? row(extra.fireTel.label, extra.fireTel.number, extra.fireTel.source) : null;

    if (!place) {
      /* জায়গা ছাড়া শুধু জরুরি শব্দ — জাতীয় হটলাইন */
      if (category === "fire") { add(nationalRow("102")); }
      if (category === "doctor" || category === "hospital") { add(nationalRow("16263")); }
      if (category === "rab") { add(nationalRow("01777-720029")); }
      if (category === "police" || category === "helpline" || category === "emergency") {
        add(nationalRow("01320-222222"));
      }
      add(nationalRow("333"));
      add(nationalRow("109"));
      add(nationalRow("1098"));
      return { rows: rows, localVerified: false };
    }

    switch (category) {
      case "ambulance":
        add(hospitalRow); add(controlRow); add(ocRow); add(spRow);
        break;
      case "fire":
        add(fireRow); add(fireTelRow); add(nationalRow("102")); add(controlRow); add(spRow);
        break;
      case "police":
      case "thana":
        add(ocRow); add(officeRow); add(controlRow); add(spRow); add(spOfficeRow);
        add(nationalRow("01320-222222"));
        break;
      case "doctor":
      case "hospital":
        add(hospitalRow); add(nationalRow("16263")); add(controlRow); add(spRow);
        break;
      case "rab":
        add(nationalRow("01777-720029")); add(controlRow); add(ocRow); add(spRow);
        break;
      default: /* helpline / emergency / number */
        add(controlRow); add(ocRow); add(spRow); add(hospitalRow); add(fireRow);
        add(nationalRow("01320-222222")); add(nationalRow("333"));
        break;
    }
    var localVerified = !!(ocRow || controlRow || hospitalRow || fireRow);
    return { rows: rows, localVerified: localVerified, thana: thana };
  }

  /* ---------- কুয়েরি পার্স ---------- */
  var CATEGORY_ORDER = ["ambulance", "fire", "police", "thana", "doctor", "hospital", "rab", "helpline", "emergency"];
  var CATEGORY_LABEL = {
    ambulance: "অ্যাম্বুলেন্স", fire: "ফায়ার সার্ভিস", police: "পুলিশ", thana: "থানা",
    doctor: "ডাক্তার", hospital: "হাসপাতাল", rab: "র‍্যাব", helpline: "হেল্পলাইন",
    emergency: "জরুরি সেবা", number: "জরুরি নম্বর"
  };

  function parse(query) {
    var d = data();
    if (!d || !query) return null;
    var qCompact = compact(query);
    if (!qCompact) return null;

    var matched = [];
    CATEGORY_ORDER.forEach(function (cat) {
      if (hasAny(qCompact, KEYWORDS[cat])) matched.push(cat);
    });
    var place = matchPlace(qCompact);

    if (!matched.length) {
      /* জায়গা + "নাম্বার/ফোন" হলে হেল্পলাইন কার্ড; হোটেল/ট্রেন হলে নয় */
      if (place && hasAny(qCompact, NUMBER_WORDS) && !hasAny(qCompact, EXCLUDE_WORDS)) {
        matched = ["number"];
      } else {
        return null;
      }
    }
    var category = matched[0];
    var priority999 = matched.some(function (c) { return PRIORITY_999[c]; });
    var built = buildNumbers(category, place);

    var placeLabel = null;
    if (place) {
      placeLabel = place.type === "district"
        ? place.bn + " জেলা"
        : place.bn + ", " + place.district;
    }
    return {
      query: String(query),
      category: category,
      categories: matched,
      categoryLabel: CATEGORY_LABEL[category],
      priority999: priority999,
      place: place ? { bn: place.bn, en: place.en, district: place.district, type: place.type } : null,
      placeLabel: placeLabel,
      numbers: built.rows,
      localVerified: built.localVerified,
      updated: d.updated
    };
  }

  /* ---------- কার্ড HTML ---------- */
  var STYLE_ID = "emergency-search-style";
  var CSS = [
    ".emg-card{box-sizing:border-box;margin:14px 0;border:1px solid #0d47a1;border-radius:14px;overflow:hidden;background:#fff;color:#0b1526;font-family:inherit;box-shadow:0 2px 10px rgba(11,21,38,.08)}",
    ".emg-head{background:linear-gradient(135deg,#0b1526,#0d47a1);color:#fff;padding:12px 16px}",
    ".emg-head h2{margin:0;font-size:1.08rem;line-height:1.35;color:#fff}",
    ".emg-head p{margin:2px 0 0;font-size:.86rem;opacity:.88}",
    ".emg-999{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#0b1526;color:#fff;padding:14px 16px;text-decoration:none}",
    ".emg-999 .emg-999-label{font-size:1rem;font-weight:700;line-height:1.35}",
    ".emg-999 .emg-999-sub{font-size:.82rem;opacity:.85;font-weight:400}",
    ".emg-999 .emg-999-btn{background:#fff;color:#0d47a1;font-weight:800;font-size:1.5rem;border-radius:999px;padding:8px 22px;white-space:nowrap}",
    ".emg-list{list-style:none;margin:0;padding:6px 0}",
    ".emg-list li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 16px;border-top:1px solid #e6ecf5}",
    ".emg-list li:first-child{border-top:none}",
    ".emg-label{font-size:.95rem;line-height:1.4}",
    ".emg-call{background:#0d47a1;color:#fff!important;text-decoration:none;font-weight:700;border-radius:999px;padding:7px 16px;white-space:nowrap;font-size:.98rem}",
    ".emg-call:active{background:#0b1526}",
    ".emg-note{padding:10px 16px 12px;font-size:.82rem;color:#44546e;background:#f2f6fc;line-height:1.55}",
    "@media(max-width:560px){.emg-list li{flex-direction:column;align-items:flex-start;gap:6px}.emg-999{flex-direction:column;align-items:flex-start}}"
  ].join("\n");

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function callLink(number, cls) {
    var tel = String(number).replace(/[^0-9+]/g, "");
    return '<a class="' + cls + '" href="tel:' + esc(tel) + '">কল করুন ' + esc(bnDigits(number)) + "</a>";
  }

  function cardHTML(query) {
    var r = typeof query === "object" && query !== null ? query : parse(query);
    if (!r) return "";
    var html = '<section class="emg-card" aria-label="জরুরি নম্বর">';
    if (r.priority999) {
      html += '<a class="emg-999" href="tel:999">' +
        '<span class="emg-999-label">জরুরি সেবা ৯৯৯' +
        '<span class="emg-999-sub"><br>পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্স — ২৪ ঘণ্টা, বিনা খরচে</span></span>' +
        '<span class="emg-999-btn">কল ৯৯৯</span></a>';
    }
    var title = r.placeLabel
      ? r.placeLabel + " — " + r.categoryLabel + " নম্বর"
      : "জরুরি সেবা — " + r.categoryLabel + " নম্বর";
    html += '<div class="emg-head"><h2>' + esc(title) + "</h2>" +
      "<p>নম্বরে চাপলেই ফোন হবে</p></div>";
    html += '<ul class="emg-list">';
    r.numbers.forEach(function (n) {
      html += "<li><span class=\"emg-label\">" + esc(n.label) + "</span>" +
        callLink(n.number, "emg-call") + "</li>";
    });
    if (!r.priority999) {
      html += '<li><span class="emg-label">জাতীয় জরুরি সেবা (পুলিশ, ফায়ার, অ্যাম্বুলেন্স)</span>' +
        callLink("999", "emg-call") + "</li>";
    }
    html += "</ul>";
    var note = "নম্বর বদলাতে পারে — কল করার আগে যাচাই করে নিন।";
    if (r.place && !r.localVerified) {
      note += " এই এলাকার থানা/হাসপাতাল/ফায়ার স্টেশনের যাচাই করা স্থানীয় নম্বর এখনো যোগ হয়নি; জেলা পুলিশ সুপার কার্যালয় ও জাতীয় ৯৯৯-এ যোগাযোগ করুন।";
    }
    if (!r.place) {
      note += " এলাকার নম্বর পেতে জেলা বা থানার নামসহ খুঁজুন, যেমন: ঝিনাইদহ পুলিশের নাম্বার।";
    }
    html += '<div class="emg-note">' + esc(note) + "</div></section>";
    return html;
  }

  /* ---------- রেন্ডার / auto-mount ---------- */
  function render(query, el) {
    if (!el) return null;
    ensureStyle();
    var r = parse(query);
    el.innerHTML = r ? cardHTML(r) : "";
    el.hidden = !r;
    if (r && typeof document !== "undefined" && document.dispatchEvent) {
      try {
        document.dispatchEvent(new CustomEvent("emergency-search:render", { detail: r }));
      } catch (e) { /* পুরনো ব্রাউজার */ }
    }
    return r;
  }

  function mount() {
    if (typeof document === "undefined") return;
    var container = document.getElementById("emergencyCard");
    if (!container) {
      var grid = document.getElementById("searchGrid");
      if (!grid || !grid.parentNode) return;
      container = document.createElement("div");
      container.id = "emergencyCard";
      grid.parentNode.insertBefore(container, grid);
    }
    var input = document.getElementById("searchPageInput");
    var q = "";
    try { q = new URLSearchParams(global.location.search).get("q") || ""; } catch (e) { q = ""; }
    if (!q && input) q = input.value || "";
    render(q, container);
    if (input && !input.dataset.emergencyBound) {
      input.dataset.emergencyBound = "1";
      var timer = null;
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () { render(input.value, container); }, 250);
      });
    }
  }

  var api = { parse: parse, cardHTML: cardHTML, render: render, mount: mount };
  global.EmergencySearch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mount);
    } else {
      mount();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
