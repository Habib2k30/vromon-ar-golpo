// জনপ্রিয় গাইড পেজ — হাতে বাছাই করা জনপ্রিয় গাইডের কার্ড
// (অ্যাডমিনে "জনপ্রিয় গাইডে দেখান" চিহ্নিত পোস্ট build_posts.py নিচে বসিয়ে দেয়)
(function () {
  var grid = document.getElementById("popularGrid");
  if (!grid || typeof popularGuides === "undefined") return;
  var seen = {};
  var all = popularGuides.concat(latestGuides).filter(function (g) {
    if (seen[g.url]) return false;
    seen[g.url] = true;
    return true;
  });
  grid.innerHTML = shuffleGuides(all).map(guideCardHTML).join("");
})();
