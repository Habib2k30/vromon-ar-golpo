// ভ্রমণ আর গল্প — সব পোস্টে পাঠকের স্টার রেটিং
// গড় রেটিং সবাই দেখতে পারবে; রেটিং দিতে/বদলাতে/সরাতে লগইন লাগবে।
// একজন ব্যবহারকারী এক পোস্টে একটাই রেটিং দিতে পারবেন (js/auth.js +
// firestore.rules-এ postRatings/postRatingStats দিয়ে যাচাই হয়)।
(function () {
  "use strict";

  var BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  var TEXT = {
    bn: {
      loadingAverage: "গড় রেটিং লোড হচ্ছে…",
      noRatings: "এখনো কেউ রেটিং দেননি — প্রথম রেটিংটি আপনার হোক।",
      average: function (avg, count) {
        return "গড় রেটিং " + avg + "/৫ · মোট " + count + "টি রেটিং";
      },
      checkingLogin: "গড় রেটিং উপরে দেখুন — ইচ্ছে হলে স্টারে চাপ দিয়ে নিজের রেটিংও দিন।",
      loginNeeded: "ধন্যবাদ! রেটিংটা সেভ করতে শুধু একবার লগইন লাগবে — লগইনের পর স্টারে আবার চাপ দিলেই হবে, পরে বদলাতেও পারবেন।",
      login: "G  Google দিয়ে লগইন করুন",
      emailLogin: "ইমেইল দিয়ে লগইন",
      loggingIn: "Google লগইনের জানালা খুলছে…",
      redirecting: "Google-এর পেজে যাওয়া হচ্ছে — লগইন শেষে এখানেই ফিরে আসবেন।",
      loginFailed: "লগইন হয়নি। আবার চেষ্টা করুন, অথবা ইমেইল দিয়ে লগইন করুন।",
      choose: "স্টারে চাপ দিয়ে আপনার রেটিং দিন।",
      mine: function (stars) { return "আপনার রেটিং " + stars + "/৫ — বদলাতে অন্য স্টারে চাপ দিন।"; },
      saving: "রেটিং সেভ হচ্ছে…",
      saved: function (stars) { return "ধন্যবাদ! আপনার " + stars + "/৫ রেটিং সেভ হয়েছে।"; },
      removing: "আপনার রেটিং সরানো হচ্ছে…",
      removed: "আপনার রেটিং সরানো হয়েছে।",
      remove: "আমার রেটিং সরান",
      unavailable: "গড় রেটিং এখন দেখানো যাচ্ছে না — একটু পরে আবার দেখুন।",
      saveFailed: "রেটিং সেভ হয়নি — রেটিং চালু না থাকলে বা নেটের সমস্যায় এমন হতে পারে। পরে আবার চেষ্টা করুন।",
      starLabel: function (stars) { return stars + " স্টার রেটিং দিন"; }
    },
    en: {
      loadingAverage: "Loading average rating…",
      noRatings: "No ratings yet — be the first to rate this post.",
      average: function (avg, count) {
        return "Average rating " + avg + "/5 · " + count + (count === "1" ? " rating" : " ratings");
      },
      checkingLogin: "See the average above — tap a star if you would like to rate too.",
      loginNeeded: "Thanks! Sign in once to save your rating, then tap a star again. You can change it later.",
      login: "G  Sign in with Google",
      emailLogin: "Sign in with email",
      loggingIn: "Opening Google sign-in…",
      redirecting: "Going to Google — you will return here after signing in.",
      loginFailed: "Sign-in did not complete. Try again, or sign in with email.",
      choose: "Tap a star to give your rating.",
      mine: function (stars) { return "Your rating is " + stars + "/5 — tap another star to change it."; },
      saving: "Saving your rating…",
      saved: function (stars) { return "Thank you! Your " + stars + "/5 rating has been saved."; },
      removing: "Removing your rating…",
      removed: "Your rating has been removed.",
      remove: "Remove my rating",
      unavailable: "The average rating could not be shown right now — please check again later.",
      saveFailed: "Your rating was not saved — ratings may not be enabled yet, or there may be a network problem. Please try again later.",
      starLabel: function (stars) { return "Rate " + stars + (stars === 1 ? " star" : " stars"); }
    }
  };

  function bnNum(value) {
    return String(value).replace(/[0-9]/g, function (d) { return BN_DIGITS[Number(d)]; });
  }
  function formatNumber(value, lang, decimals) {
    var text = Number(value || 0).toFixed(decimals || 0);
    return lang === "bn" ? bnNum(text) : text;
  }

  function injectStyle() {
    if (document.getElementById("postRatingStyle")) return;
    var style = document.createElement("style");
    style.id = "postRatingStyle";
    style.textContent = [
      ".post-rating{margin:34px 0;padding:24px;border:1.5px solid #c9dcf2;border-radius:22px;",
      "background:linear-gradient(145deg,#fff8ee,#eef4fc);box-shadow:0 14px 34px rgba(13,71,161,.10)}",
      ".post-like-row{display:flex;gap:10px;margin:14px 0}",
      ".post-like-btn{font:inherit;font-weight:700;padding:10px 22px;border-radius:999px;border:1.5px solid #c9dcf2;background:#fff;cursor:pointer}",
      ".post-like-btn.is-on{background:#0d47a1;color:#fff;border-color:#0d47a1}",
      ".post-comment-label{display:block;font-weight:700;margin-top:8px}",
      ".post-comment{display:block;width:100%;margin-top:6px;padding:10px;border:1.5px solid #c9dcf2;border-radius:12px;font:inherit}",
      ".post-comment-save{margin-top:10px;font:inherit;font-weight:700;padding:10px 20px;border:0;border-radius:999px;background:#0d47a1;color:#fff;cursor:pointer}",
      ".post-rating-kicker{margin:0 0 5px;color:#e65100;font-weight:900;letter-spacing:.02em}",
      ".post-rating h2{margin:0;color:#0b2a52;font-family:\"Noto Serif Bengali\",serif;line-height:1.35}",
      ".post-rating-average{margin:10px 0 0;color:#335;font-size:1.08rem;font-weight:800;line-height:1.7}",
      ".post-rating-average-stars{color:#ffb300;letter-spacing:.08em;text-shadow:0 2px 8px rgba(255,179,0,.35)}",
      ".post-rating-control{margin-top:18px;padding-top:18px;border-top:1px solid #d7e6f7}",
      ".post-rating-stars{display:flex;flex-wrap:wrap;gap:4px;align-items:center}",
      ".post-rating-star{width:52px;height:52px;min-width:52px;border:0;border-radius:50%;background:transparent;",
      "color:#b0bec5;font:inherit;font-size:2.35rem;line-height:1;cursor:pointer;padding:4px}",
      ".post-rating-star:hover:not(:disabled),.post-rating-star:focus-visible{color:#ffb300;outline:3px solid rgba(245,124,0,.35);outline-offset:1px}",
      ".post-rating-star.is-on{color:#ffb300;text-shadow:0 3px 10px rgba(255,179,0,.45)}",
      ".post-rating-star:disabled{cursor:not-allowed;opacity:.72}",
      ".post-rating-status{margin:10px 0 0;color:#335;line-height:1.75;font-weight:700}",
      ".post-rating-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}",
      ".post-rating-login,.post-rating-remove{min-height:48px;border-radius:999px;padding:11px 20px;",
      "font:inherit;font-weight:900;cursor:pointer}",
      ".post-rating-login{border:0;background:#f57c00;color:#fff;box-shadow:0 10px 24px rgba(245,124,0,.28)}",
      ".post-rating-login:disabled{cursor:wait;opacity:.7}",
      ".post-rating-email{color:#0d47a1;font-weight:900;text-decoration:underline;text-underline-offset:3px}",
      ".post-rating-remove{border:1.5px solid #ffcdd2;background:#fff;color:#b71c1c}",
      ".post-rating-remove:disabled{cursor:wait;opacity:.65}",
      "@media(max-width:560px){.post-rating{padding:20px 16px}.post-rating-star{width:48px;height:48px;min-width:48px;font-size:2.15rem}}"
    ].join("");
    document.head.appendChild(style);
  }

  function initOne(box) {
    var slug = box.getAttribute("data-slug") || "";
    var lang = box.getAttribute("data-lang") === "en" ||
      /^\/en(?:\/|$)/.test(window.location.pathname) ||
      (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0 ? "en" : "bn";
    var t = TEXT[lang];
    var averageEl = box.querySelector("[data-rating-average]");
    var statusEl = box.querySelector("[data-rating-status]");
    var stars = Array.prototype.slice.call(box.querySelectorAll("[data-rating-star]"));
    var loginBtn = box.querySelector("[data-rating-login]");
    var emailLink = box.querySelector("[data-rating-email]");
    var removeBtn = box.querySelector("[data-rating-remove]");
    // মন্তব্য (ঐচ্ছিক, লগইন লাগবে) + লাইক/ডিসলাইক (অ্যাকাউন্ট ছাড়া)
    var extra = document.createElement("div");
    extra.innerHTML =
      '<div class="post-like-row" role="group" aria-label="লাইক">' +
      '<button type="button" class="post-like-btn" data-like="like">👍 <span data-like-count>০</span></button>' +
      '<button type="button" class="post-like-btn" data-like="dislike">👎 <span data-dislike-count>০</span></button></div>' +
      '<label class="post-comment-label">' + (lang === "en" ? "Your comment (optional)" : "আপনার মন্তব্য (ঐচ্ছিক)") +
      '<textarea class="post-comment" data-rating-comment maxlength="500" rows="3" placeholder="' +
      (lang === "en" ? "Write a short comment…" : "ছোট করে মন্তব্য লিখুন…") + '"></textarea></label>' +
      '<button type="button" class="post-comment-save" data-comment-save>' +
      (lang === "en" ? "Save rating with comment" : "মন্তব্যসহ রেটিং সেভ করুন") + '</button>';
    box.appendChild(extra);
    var commentEl = extra.querySelector("[data-rating-comment]");
    var likeBtns = Array.prototype.slice.call(extra.querySelectorAll("[data-like]"));
    var currentUser = null;
    var authKnown = false;
    var loginPrompt = false; // লগইন বাটন শুধু স্টারে চাপ দিলেই আসবে
    var timedOut = false;
    var busy = false;
    var loadSeq = 0;
    var state = { sum: 0, count: 0, average: 0, mine: 0 };
    var selected = 0; // চাপ দেওয়া স্টার — সেভ না হওয়া পর্যন্ত রঙিন থাকবে


    // লাইক/ডিসলাইক — ডিভাইসে একবার (localStorage), অ্যাকাউন্ট লাগে না
    var likeKey = "vrg-like-" + slug;
    var myLike = "";
    try { myLike = localStorage.getItem(likeKey) || ""; } catch (e) {}
    function renderLikes(d) {
      extra.querySelector("[data-like-count]").textContent = formatNumber(d.likes, lang, 0);
      extra.querySelector("[data-dislike-count]").textContent = formatNumber(d.dislikes, lang, 0);
      likeBtns.forEach(function (b) {
        var on = b.getAttribute("data-like") === myLike;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function waitAuthLike(tries) {
      if (window.VRGAuth && window.VRGAuth.loadPostLikes) {
        window.VRGAuth.loadPostLikes(slug).then(renderLikes).catch(function () {});
        return;
      }
      if (tries < 60) setTimeout(function () { waitAuthLike(tries + 1); }, 250);
    }
    waitAuthLike(0);
    likeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var want = btn.getAttribute("data-like");
        var next = myLike === want ? "" : want;
        if (!window.VRGAuth || !window.VRGAuth.setPostLike) return;
        btn.disabled = true;
        window.VRGAuth.setPostLike(slug, myLike, next).then(function (d) {
          myLike = next;
          try { next ? localStorage.setItem(likeKey, next) : localStorage.removeItem(likeKey); } catch (e) {}
          renderLikes(d);
        }).catch(function () {}).then(function () { btn.disabled = false; });
      });
    });
    var commentSave = extra.querySelector("[data-comment-save]");
    if (commentSave) commentSave.addEventListener("click", function () {
      if (!currentUser) { loginPrompt = true; renderStars(0); setStatus(t.loginNeeded); return; }
      var want = selected || state.mine;
      if (!want) { setStatus(lang === "en" ? "Tap a star first." : "আগে স্টারে চাপ দিয়ে রেটিং দিন।"); return; }
      if (busy || !window.VRGAuth || !window.VRGAuth.ratePost) return;
      busy = true; setStatus(t.saving);
      window.VRGAuth.ratePost(slug, want, commentEl.value.trim(), state.mine).then(function (next) {
        busy = false; selected = 0; applyState(next, t.saved(formatNumber(want, lang, 0)));
      }).catch(function () { busy = false; setStatus(t.saveFailed); });
    });

    stars.forEach(function (btn) {
      var value = Number(btn.getAttribute("data-rating-star")) || 0;
      btn.setAttribute("aria-label", t.starLabel(lang === "bn" ? bnNum(value) : value));
    });
    if (loginBtn) loginBtn.textContent = t.login;
    if (emailLink) emailLink.textContent = t.emailLogin;
    if (removeBtn) removeBtn.textContent = t.remove;

    function averageStars() {
      var rounded = Math.round(state.average || 0);
      var out = "";
      for (var i = 1; i <= 5; i++) out += i <= rounded ? "★" : "☆";
      return out;
    }

    function renderAverage() {
      if (!averageEl) return;
      if (!state.count) {
        averageEl.textContent = t.noRatings;
        return;
      }
      averageEl.innerHTML = "";
      var starSpan = document.createElement("span");
      starSpan.className = "post-rating-average-stars";
      starSpan.setAttribute("aria-hidden", "true");
      starSpan.textContent = averageStars() + " ";
      averageEl.appendChild(starSpan);
      averageEl.appendChild(document.createTextNode(
        t.average(formatNumber(state.average, lang, 1), formatNumber(state.count, lang, 0))));
    }

    function renderStars(hoverValue) {
      var shown = hoverValue || selected || state.mine || 0;
      stars.forEach(function (btn) {
        var value = Number(btn.getAttribute("data-rating-star")) || 0;
        btn.classList.toggle("is-on", value <= shown);
        btn.setAttribute("aria-pressed", value === state.mine ? "true" : "false");
        btn.disabled = busy; // অতিথিও স্টারে চাপ দিতে পারবেন — তখনই লগইনের কথা আসবে
      });
      if (removeBtn) {
        removeBtn.hidden = !(authKnown && currentUser && state.mine);
        removeBtn.disabled = busy;
      }
      if (loginBtn) {
        loginBtn.hidden = !(loginPrompt && authKnown && !currentUser);
        loginBtn.disabled = busy;
      }
      if (emailLink) emailLink.hidden = !(loginPrompt && authKnown && !currentUser);
    }

    function setStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function defaultStatus() {
      if (!authKnown) return t.checkingLogin;
      if (!currentUser) return loginPrompt ? t.loginNeeded : t.checkingLogin;
      if (state.mine) return t.mine(formatNumber(state.mine, lang, 0));
      if (selected) return lang === "en"
        ? "Tap the star again to save your rating."
        : "রেটিংটা সেভ করতে স্টারে আবার চাপ দিন।";
      return t.choose;
    }

    function applyState(next, statusText) {
      if (next && typeof next === "object") {
        state = {
          sum: Math.max(0, Number(next.sum) || 0),
          count: Math.max(0, Math.floor(Number(next.count) || 0)),
          average: Math.max(0, Number(next.average) || 0),
          mine: Math.max(0, Math.min(5, Math.floor(Number(next.mine) || 0)))
        };
        if (!state.average && state.count) state.average = state.sum / state.count;
      }
      if (commentEl && next && typeof next.myComment === 'string' && document.activeElement !== commentEl) commentEl.value = next.myComment;
      renderAverage();
      renderStars(0);
      setStatus(statusText || defaultStatus());
    }

    function loadRating() {
      var seq = ++loadSeq;
      var settled = false;
      setTimeout(function () {
        if (settled || seq !== loadSeq) return;
        if (averageEl && averageEl.textContent === t.loadingAverage) {
          averageEl.textContent = t.unavailable;
        }
      }, 10000);
      if (!window.VRGAuth || !window.VRGAuth.loadPostRating) {
        applyState(state, t.unavailable);
        return;
      }
      window.VRGAuth.loadPostRating(slug).then(function (next) {
        settled = true;
        if (seq !== loadSeq) return;
        applyState(next);
      }).catch(function () {
        settled = true;
        if (seq !== loadSeq) return;
        // গড় লোড না হলে ভুয়া ০/কেউ দেননি দেখানো হয় না।
        if (averageEl) averageEl.textContent = t.unavailable;
        renderStars(0);
        setStatus(defaultStatus());
      });
    }

    stars.forEach(function (btn) {
      var value = Number(btn.getAttribute("data-rating-star")) || 0;
      btn.addEventListener("mouseenter", function () {
        if (!btn.disabled) renderStars(value);
      });
      btn.addEventListener("focus", function () {
        if (!btn.disabled) renderStars(value);
      });
      btn.addEventListener("click", function () {
        if (busy) return;
        selected = value;
        if (!currentUser) {
          loginPrompt = true;
          renderStars(value);
          setStatus(authKnown ? t.loginNeeded : t.checkingLogin);
          if (loginBtn && !loginBtn.hidden) loginBtn.focus();
          return;
        }
        if (!window.VRGAuth || !window.VRGAuth.ratePost) return;
        busy = true;
        renderStars(value);
        setStatus(t.saving);
        window.VRGAuth.ratePost(slug, value, commentEl ? commentEl.value.trim() : "", state.mine).then(function (next) {
          busy = false; selected = 0;
          applyState(next, t.saved(formatNumber(value, lang, 0)));
        }).catch(function () {
          busy = false;
          renderStars(0);
          setStatus(t.saveFailed);
          loadRating();
        });
      });
    });
    var starWrap = box.querySelector(".post-rating-stars");
    if (starWrap) {
      starWrap.addEventListener("mouseleave", function () { renderStars(0); });
      starWrap.addEventListener("focusout", function () {
        window.setTimeout(function () {
          if (!starWrap.contains(document.activeElement)) renderStars(0);
        }, 0);
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener("click", function () {
        if (busy || !currentUser || !window.VRGAuth || !window.VRGAuth.removePostRating) return;
        busy = true;
        renderStars(0);
        setStatus(t.removing);
        window.VRGAuth.removePostRating(slug).then(function (next) {
          busy = false;
          applyState(next, t.removed);
        }).catch(function () {
          busy = false;
          renderStars(0);
          setStatus(t.saveFailed);
          loadRating();
        });
      });
    }

    if (loginBtn) {
      loginBtn.addEventListener("click", function () {
        if (busy || !window.VRGAuth || !window.VRGAuth.signIn) return;
        busy = true;
        renderStars(0);
        setStatus(t.loggingIn);
        window.VRGAuth.signIn(function () { setStatus(t.redirecting); })
          .then(function () {
            busy = false;
            renderStars(0);
            setStatus(defaultStatus());
          })
          .catch(function () {
            busy = false;
            renderStars(0);
            setStatus(t.loginFailed);
          });
      });
    }

    if (averageEl) averageEl.textContent = t.loadingAverage;
    applyState(state, t.checkingLogin);

    function start() {
      if (!window.VRGAuth || !window.VRGAuth.onUser) {
        authKnown = true;
        applyState(state, t.unavailable);
        if (averageEl) averageEl.textContent = t.unavailable;
        return;
      }
      window.VRGAuth.onUser(function (user) {
        currentUser = user || null;
        authKnown = true;
        timedOut = false;
        renderStars(0);
        setStatus(defaultStatus());
        loadRating();
      });
    }

    // auth.js এখন idle-এ lazy লোড হয় (ফোন অপ্টিমাইজ) — এলে তবেই start,
    // নইলে "unavailable" দেখাত। সর্বোচ্চ ~15 সেকেন্ড অপেক্ষা।
    function waitAuth(tries) {
      if (window.VRGAuth && window.VRGAuth.onUser) { start(); return; }
      if (tries === 32 && !authKnown) {
        // ~৮ সেকেন্ডেও auth না এলে "লোড হচ্ছে…" ঝুলিয়ে না রেখে নরম বার্তা
        timedOut = true;
        if (averageEl && averageEl.textContent === t.loadingAverage) {
          averageEl.textContent = t.unavailable;
        }
        setStatus(t.checkingLogin);
      }
      if (tries > 60) { start(); return; }
      setTimeout(function () { waitAuth(tries + 1); }, 250);
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { waitAuth(0); }, { once: true });
    } else {
      waitAuth(0);
    }
  }

  injectStyle();
  document.querySelectorAll("[data-post-rating]").forEach(initOne);
})();
