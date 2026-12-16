// ভ্রমণ বাজেট ক্যালকুলেটর — calculator পেজের জন্য
(function () {
  var bn = function (n) { return Math.round(n).toLocaleString("bn-BD"); };
  var ids = ["calcPeople", "calcDays", "calcPerDay", "calcTransport"];
  var form = document.getElementById("calcForm");
  if (!form) return;
  function updateCalc() {
    var v = ids.map(function (id) { return Math.max(0, +document.getElementById(id).value || 0); });
    var total = v[0] * v[1] * v[2] + v[3];
    document.getElementById("calcTotal").textContent = "৳" + bn(total);
    document.getElementById("calcPerPerson").textContent = v[0] > 0 ? "জনপ্রতি ৳" + bn(total / v[0]) : "";
  }
  ids.forEach(function (id) { document.getElementById(id).addEventListener("input", updateCalc); });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  updateCalc();
})();
