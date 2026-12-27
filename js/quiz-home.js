// হোমপেজের কুইজ সেকশন — নিজের গ্লোবাল স্কোর + সবার লিডারবোর্ড (সেরা ৫)।
// ডেটা js/auth.js loadQuiz (Firestore quizScores); লগইন না থাকলে
// লিডারবোর্ড দেখানোর চেষ্টা হয় (Rules-এ public read থাকলে), না হলে লগইনের ডাক।
(function () {
  "use strict";
  var BN = "০১২৩৪৫৬৭৮৯";
  var IS_EN = document.documentElement.lang === "en" || /(^|\/)en(\/|$)/.test(location.pathname);
  function bn(n) { return IS_EN ? String(n) : String(n).replace(/[0-9]/g, function (d) { return BN[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var mineBox = document.getElementById("quizHomeMine");
  var boardBox = document.getElementById("quizHomeBoard");
  if (!mineBox || !boardBox) return;
  var user = null;

  function render(d) {
    var mine = d && d.mine, rows = (d && d.leaderboard) || [], err = d && d.boardError;
    if (user && mine && mine.totalGames) {
      var rank = 0;
      rows.forEach(function (r, idx) { if (r.uid === user.uid) rank = idx + 1; });
      mineBox.innerHTML = '<div class="quiz-home-global">'
        + '<span>🌍 ' + (IS_EN ? "Your global score" : "আপনার গ্লোবাল স্কোর") + '</span><strong>' + bn(mine.totalScore) + (IS_EN ? " points</strong>" : " পয়েন্ট</strong>")
        + "<small>" + (IS_EN ? "Best " : "সেরা ") + bn(mine.best) + (IS_EN ? "/10 · " : "/১০ · ") + bn(mine.totalGames) + (IS_EN ? " games" : " খেলা")
        + (rank ? (IS_EN ? " · Global rank #" : " · গ্লোবাল র‍্যাংক #") + bn(rank) : "") + "</small></div>";
    } else if (user) {
      mineBox.innerHTML = '<p class="quiz-home-note">' + (IS_EN ? "👋 You have not played the quiz yet — finish your first game and your global score will appear here." : "👋 এখনো কুইজ খেলেননি — প্রথম খেলা শেষ করলেই আপনার গ্লোবাল স্কোর এখানে উঠবে।") + "</p>";
    } else {
      mineBox.innerHTML = '<p class="quiz-home-note">' + (IS_EN ? "🔐 Log in and play to see your global score (total points and rank) here." : "🔐 লগইন করে খেললেই আপনার গ্লোবাল স্কোর (মোট পয়েন্ট ও র‍্যাংক) এখানে দেখাবে।") + "</p>";
    }
    if (err || !rows.length) {
      boardBox.innerHTML = '<p class="quiz-home-note">'
        + (err && !user ? (IS_EN ? "Log in to see the leaderboard — just go to the quiz page." : "লিডারবোর্ড দেখতে লগইন করুন — কুইজ পেজে গেলেই হবে।")
           : err ? (IS_EN ? "The leaderboard could not be loaded right now." : "লিডারবোর্ড এখন লোড করা যাচ্ছে না।")
           : (IS_EN ? "Nobody has finished the quiz yet — be the first name here!" : "এখনো কেউ কুইজ শেষ করেননি — প্রথম নামটা আপনারই হোক!"))
        + "</p>";
      return;
    }
    var medals = ["🥇", "🥈", "🥉"];
    boardBox.innerHTML = '<ol class="quiz-home-rows">' + rows.slice(0, 5).map(function (r, idx) {
      var me = user && r.uid === user.uid;
      return '<li class="' + (me ? "is-me" : "") + '"><span class="quiz-home-rank">'
        + (medals[idx] || bn(idx + 1)) + '</span><span class="quiz-home-name">' + esc(r.name)
        + (me ? (IS_EN ? " <b>(you)</b>" : " <b>(আপনি)</b>") : "") + '</span><span class="quiz-home-pts">'
        + bn(r.totalScore) + (IS_EN ? " points</span></li>" : " পয়েন্ট</span></li>");
    }).join("") + "</ol>";
  }
  function refresh() {
    if (!window.VRGAuth || !window.VRGAuth.loadQuiz) return;
    window.VRGAuth.loadQuiz().then(render).catch(function () { render(null); });
  }
  function boot(tries) {
    if (window.VRGAuth && window.VRGAuth.onUser) {
      window.VRGAuth.onUser(function (u) { user = u || null; refresh(); });
      return;
    }
    if (tries > 40) { render(null); return; }
    setTimeout(function () { boot(tries + 1); }, 150);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { boot(0); });
  else boot(0);
})();
