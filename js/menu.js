// মোবাইল মেনু — সব পেজে ব্যবহার হয়
(function () {
  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("mainNav");
  if (!btn || !nav) return;
  btn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) nav.classList.remove("open");
  });
})();
