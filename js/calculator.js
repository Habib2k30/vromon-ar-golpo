// ভ্রমণ বাজেট ক্যালকুলেটর — calculator পেজের জন্য
// বাংলা সংখ্যা (০-৯) ও ইংরেজি সংখ্যা দুটোই চলে। ঋণাত্মক, ভগ্নাংশ জন/দিন
// বা অস্বাভাবিক বড় মান নেওয়া হয় না — বাংলায় ভুলের বার্তা দেখায়।
(function () {
  "use strict";
  var form = document.getElementById("calcForm");
  if (!form) return;
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return Math.round(n).toLocaleString("bn-BD"); }
  function bnNum(n) { return String(n).replace(/\d/g, function (d) { return BN[d]; }); }

  // ঘর অনুযায়ী সীমা: [সর্বনিম্ন, সর্বোচ্চ, পূর্ণসংখ্যা বাধ্যতামূলক কিনা, নাম]
  var FIELDS = {
    calcPeople:    { min: 1, max: 100,      int: true,  label: "কতজন যাবেন" },
    calcDays:      { min: 1, max: 365,      int: true,  label: "কয়দিন থাকবেন" },
    calcPerDay:    { min: 0, max: 1000000,  int: false, label: "প্রতিদিন জনপ্রতি খরচ" },
    calcTransport: { min: 0, max: 10000000, int: false, label: "যাতায়াত খরচ" }
  };
  var ids = Object.keys(FIELDS);

  // ভুলের বার্তার জায়গা (HTML-এ না থাকলে নিজে বানিয়ে নেয়)
  var errEl = document.getElementById("calcError");
  if (!errEl) {
    errEl = document.createElement("p");
    errEl.id = "calcError";
    errEl.setAttribute("role", "alert");
    errEl.setAttribute("aria-live", "polite");
    errEl.hidden = true;
    form.appendChild(errEl);
  }

  // বাংলা/আরবি সংখ্যা → ইংরেজি; কমা ও ফাঁকা জায়গা বাদ
  function parseValue(raw) {
    var s = String(raw == null ? "" : raw).trim()
      .replace(/[০-৯]/g, function (d) { return BN.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[,،\s]/g, "");
    if (s === "") return { empty: true };
    if (!/^-?\d+(\.\d+)?$/.test(s)) return { error: "সংখ্যা" };
    var n = Number(s);
    if (!isFinite(n)) return { error: "সংখ্যা" };
    return { value: n };
  }

  function updateCalc() {
    var v = {}, firstError = "";
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      var f = FIELDS[id];
      if (!el) { v[id] = 0; return; }
      var p = parseValue(el.value);
      var msg = "";
      if (p.empty) {
        // খালি ঘর: হিসাবের জন্য সর্বনিম্ন ধরা হয়, তবে জন/দিন খালি থাকলে জানানো হয়
        v[id] = f.min;
        if (f.int) msg = "“" + f.label + "” ঘরে সংখ্যা লিখুন (বাংলা সংখ্যাও চলবে)।";
      } else if (p.error) {
        v[id] = f.min;
        msg = "“" + f.label + "” ঘরে শুধু সংখ্যা লিখুন — বাংলা (০-৯) বা ইংরেজি সংখ্যা চলবে।";
      } else if (p.value < 0) {
        v[id] = f.min;
        msg = "“" + f.label + "” ঋণাত্মক (মাইনাস) হতে পারে না।";
      } else if (f.int && Math.floor(p.value) !== p.value) {
        v[id] = Math.max(f.min, Math.floor(p.value));
        msg = "“" + f.label + "” পূর্ণসংখ্যা হতে হবে — ভগ্নাংশ চলবে না।";
      } else if (p.value < f.min || p.value > f.max) {
        v[id] = Math.min(f.max, Math.max(f.min, p.value));
        msg = "“" + f.label + "” " + bnNum(f.min) + " থেকে " + bnNum(f.max) +
          "-এর মধ্যে দিন।";
      } else {
        v[id] = p.value;
      }
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg && !firstError) firstError = msg;
    });

    var total = v.calcPeople * v.calcDays * v.calcPerDay + v.calcTransport;
    var totalEl = document.getElementById("calcTotal");
    var perEl = document.getElementById("calcPerPerson");
    if (totalEl) totalEl.textContent = "৳" + bn(total);
    if (perEl) {
      perEl.textContent = v.calcPeople > 0
        ? "জনপ্রতি ৳" + bn(total / v.calcPeople) : "";
    }
    errEl.hidden = !firstError;
    errEl.textContent = firstError ? "⚠️ " + firstError : "";
  }

  ids.forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    // বাংলা সংখ্যা টাইপের সুবিধা: সংখ্যার কীবোর্ড (HTML-এ থাকলেও ক্ষতি নেই)
    if (!el.getAttribute("inputmode")) el.setAttribute("inputmode", "numeric");
    el.addEventListener("input", updateCalc);
    el.addEventListener("change", updateCalc);
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); updateCalc(); });
  updateCalc();
})();
