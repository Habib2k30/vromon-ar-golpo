/* এই লেখায় (TOC) scrollspy — স্ক্রিনে যে বিষয়ের হেডলাইন/অংশ আছে,
   সাইডবারে সেটাই কমলা বোল্ড + বামে বার দিয়ে চিহ্নিত থাকে।
   ক্লিকে smooth scroll, লম্বা TOC নিজে স্ক্রল করে active আইটেম দেখায়। */
(function () {
  "use strict";
  var toc = document.querySelector(".toc");
  if (!toc) return;
  var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
  var items = [];
  links.forEach(function (a) {
    var id = decodeURIComponent(a.getAttribute("href").slice(1));
    var target = id && document.getElementById(id);
    if (target) items.push({ link: a, target: target, id: id });
  });
  if (!items.length) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var active = null;
  var lockUntil = 0;
  var ticking = false;

  function keepVisible(link) {
    // TOC বাক্সের ভেতরেই স্ক্রল — পেজ যেন না নড়ে
    var box = toc.getBoundingClientRect();
    var r = link.getBoundingClientRect();
    if (r.top < box.top + 8) toc.scrollTop -= (box.top + 8 - r.top);
    else if (r.bottom > box.bottom - 8) toc.scrollTop += (r.bottom - (box.bottom - 8));
  }

  function setActive(item) {
    if (!item || item === active) return;
    if (active) {
      active.link.classList.remove("active");
      active.link.removeAttribute("aria-current");
    }
    active = item;
    active.link.classList.add("active");
    active.link.setAttribute("aria-current", "true");
    keepVisible(active.link);
  }

  function spy() {
    ticking = false;
    if (Date.now() < lockUntil) return;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    // পড়ার লাইন: স্ক্রিনের মাঝামাঝি — হেডলাইন স্ক্রিনে এলেই তার বিষয় চিহ্নিত
    var line = Math.max(150, vh * 0.55);
    var current = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].target.getBoundingClientRect().top <= line) current = items[i];
      else break;
    }
    if (!current) current = items[0];
    // পেজের একদম শেষে শেষ বিষয়টাই চিহ্নিত
    var doc = document.documentElement;
    if (window.scrollY + vh >= doc.scrollHeight - 4) current = items[items.length - 1];
    setActive(current);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(spy);
    }
  }

  items.forEach(function (item) {
    item.link.addEventListener("click", function (e) {
      e.preventDefault();
      setActive(item);
      lockUntil = Date.now() + (reduced ? 50 : 900);
      item.target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      if (window.history && history.replaceState) {
        history.replaceState(null, "", "#" + item.id);
      }
      window.setTimeout(spy, reduced ? 60 : 950);
    });
  });

  // শেয়ার: লিংক কপি বাটন (TOC-র নিচে)
  var copyBtn = toc.querySelector("[data-copy-link]");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var url = window.location.href.split("#")[0];
      try { var _u = new URL(url); if (!_u.searchParams.get("utm_source")) { _u.searchParams.set("utm_source", "copy"); _u.searchParams.set("utm_medium", "share"); url = _u.toString(); } } catch (e) {}
      var done = function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = "✓";
        copyBtn.setAttribute("aria-label", "লিংক কপি হয়েছে");
        window.setTimeout(function () { copyBtn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (err) { /* ignore */ }
        ta.remove();
        done();
      }
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  spy();
})();
