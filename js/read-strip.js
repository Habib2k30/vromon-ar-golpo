// 'পড়ে দেখুন' স্ট্রিপের তীর বাটন — ট্র্যাককে এক পৃষ্ঠা করে স্ক্রল করে।
// মোবাইলে সোয়াইপই যথেষ্ট, তীর বাটন CSS দিয়ে লুকানো থাকে।
(function () {
  document.querySelectorAll(".read-strip").forEach(function (strip) {
    var track = strip.querySelector(".read-strip-track");
    var prev = strip.querySelector("[data-read-prev]");
    var next = strip.querySelector("[data-read-next]");
    if (!track || !prev || !next) return;
    function step() {
      var card = track.querySelector(".read-mini");
      return card ? card.offsetWidth + 16 : track.clientWidth;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 4;
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max;
    }
    prev.addEventListener("click", function () {
      track.scrollBy({ left: -step() * 2, behavior: "smooth" });
    });
    next.addEventListener("click", function () {
      track.scrollBy({ left: step() * 2, behavior: "smooth" });
    });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });
})();
