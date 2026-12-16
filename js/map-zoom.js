// ভ্রমণ আর গল্প — শেয়ার্ড ম্যাপ জুম/প্যান (হোমপেজ ম্যাপ + খাবারের ম্যাপ)
// মাউস হুইল জুম (কার্সরের জায়গায়), ড্র্যাগ প্যান, পিঞ্চ জুম, +/- ও রিসেট বাটন।
// viewBox বদলে জুম হয়; --map-zoom CSS ভ্যারিয়েবলে লেবেল/পিন counter-scale হয়।
(function () {
  "use strict";
  var WORLD = { x: 0, y: 0, w: 460, h: 652 }; // বাংলাদেশের সীমানার এলাকা
  var MIN_ZOOM = 1, MAX_ZOOM = 8;

  // কন্টেইনারের aspect অনুযায়ী পুরো দেশ দেখানো base viewBox
  function baseView(aspect) {
    var w, h;
    if (aspect > WORLD.w / WORLD.h) { h = WORLD.h; w = h * aspect; }
    else { w = WORLD.w; h = w / aspect; }
    return { x: WORLD.x + (WORLD.w - w) / 2, y: WORLD.y + (WORLD.h - h) / 2, w: w, h: h };
  }
  // view-কে দেশের এলাকার ভেতরে আটকে রাখা (জুম থাকলে কিনারা ছাড়িয়ে যাবে না)
  function clampView(v, base) {
    var zoom = base.w / v.w;
    if (zoom <= 1.001) return { x: base.x, y: base.y, w: base.w, h: base.h };
    var padX = v.w * 0.35, padY = v.h * 0.35;
    v.x = Math.max(WORLD.x - padX, Math.min(v.x, WORLD.x + WORLD.w - v.w + padX));
    v.y = Math.max(WORLD.y - padY, Math.min(v.y, WORLD.y + WORLD.h - v.h + padY));
    return v;
  }
  // (cx,cy) বিন্দুকে স্থির রেখে factor গুণ জুম
  function zoomAt(v, base, cx, cy, factor) {
    var zoom = base.w / v.w;
    var next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
    var f = next / zoom;
    if (f === 1) return clampView(v, base);
    var w = v.w / f, h = v.h / f;
    return clampView({
      x: cx - (cx - v.x) / f, y: cy - (cy - v.y) / f, w: w, h: h
    }, base);
  }
  window.MapZoomMath = { baseView: baseView, clampView: clampView, zoomAt: zoomAt, WORLD: WORLD };
  if (typeof document === "undefined") return;

  function attach(svg, opts) {
    opts = opts || {};
    if (!svg || svg.__zoomReady) return null;
    svg.__zoomReady = true;
    var box = svg.parentNode;
    var aspect = 460 / 652;
    function measure() {
      var r = svg.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) aspect = r.width / r.height;
      return aspect;
    }
    measure();
    var base = baseView(aspect);
    var view = { x: base.x, y: base.y, w: base.w, h: base.h };

    function apply() {
      svg.setAttribute("viewBox",
        view.x.toFixed(2) + " " + view.y.toFixed(2) + " " +
        view.w.toFixed(2) + " " + view.h.toFixed(2));
      var zoom = base.w / view.w;
      svg.style.setProperty("--map-zoom", zoom.toFixed(3));
      // লেবেল আংশিক বাড়ে — জুমে লেখা বড় ও পড়া সহজ, তবু গায়ে গায়ে লাগে না
      svg.style.setProperty("--label-grow", Math.min(1.7, Math.sqrt(zoom)).toFixed(3));
      svg.classList.toggle("zoomed-in", zoom > 1.15);
      svg.classList.toggle("labels-on", zoom >= 1.7);
      if (resetBtn) resetBtn.hidden = zoom <= 1.01;
      if (opts.onZoom) opts.onZoom(zoom);
    }
    function toMap(clientX, clientY) {
      var r = svg.getBoundingClientRect();
      return {
        x: view.x + (clientX - r.left) / r.width * view.w,
        y: view.y + (clientY - r.top) / r.height * view.h
      };
    }
    function zoomBy(factor, clientX, clientY) {
      var r = svg.getBoundingClientRect();
      var p = (clientX == null)
        ? { x: view.x + view.w / 2, y: view.y + view.h / 2 }
        : toMap(clientX, clientY);
      view = zoomAt(view, base, p.x, p.y, factor);
      apply();
    }
    function reset() {
      measure();
      base = baseView(aspect);
      view = { x: base.x, y: base.y, w: base.w, h: base.h };
      apply();
    }

    // +/- ও রিসেট বাটন (ম্যাপের ডানদিকে)
    var controls = document.createElement("div");
    controls.className = "map-zoom-controls";
    controls.innerHTML =
      '<button type="button" data-z="in" aria-label="ম্যাপ বড় করুন">+</button>' +
      '<button type="button" data-z="out" aria-label="ম্যাপ ছোট করুন">−</button>' +
      '<button type="button" data-z="reset" aria-label="পুরো ম্যাপ দেখুন" hidden>⌂</button>';
    box.appendChild(controls);
    var resetBtn = controls.querySelector('[data-z="reset"]');
    controls.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var z = b.getAttribute("data-z");
      if (z === "in") zoomBy(1.5);
      else if (z === "out") zoomBy(1 / 1.5);
      else reset();
    });

    // মাউস হুইল: কার্সরের জায়গায় জুম
    svg.addEventListener("wheel", function (e) {
      e.preventDefault();
      var f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016));
      zoomBy(f, e.clientX, e.clientY);
    }, { passive: false });
    svg.addEventListener("dblclick", function (e) {
      e.preventDefault();
      zoomBy(e.shiftKey ? 1 / 1.8 : 1.8, e.clientX, e.clientY);
    });

    // ড্র্যাগ প্যান + পিঞ্চ (Pointer Events)
    var pointers = new Map();
    var drag = null, pinch = null, suppressClick = false;
    svg.addEventListener("pointerdown", function (e) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        drag = { x: e.clientX, y: e.clientY, view: { x: view.x, y: view.y }, moved: false };
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        pinch = {
          dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
          view: { x: view.x, y: view.y, w: view.w, h: view.h }
        };
        drag = null;
      }
    });
    svg.addEventListener("pointermove", function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      var r = svg.getBoundingClientRect();
      if (pinch && pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (pinch.dist > 0) {
          // পিঞ্চ শুরুর view থেকে হিসাব — জমা ভুল হয় না
          var start = pinch.view;
          var cx = start.x + (pinch.mid.x - r.left) / r.width * start.w;
          var cy = start.y + (pinch.mid.y - r.top) / r.height * start.h;
          view = zoomAt({ x: start.x, y: start.y, w: start.w, h: start.h },
            base, cx, cy, dist / pinch.dist);
          // দুই আঙুলের মাঝখান সরে গেলে প্যানও হয়
          view.x -= (mid.x - pinch.mid.x) / r.width * view.w;
          view.y -= (mid.y - pinch.mid.y) / r.height * view.h;
          view = clampView(view, base);
          suppressClick = true;
          apply();
        }
      } else if (drag && pointers.size === 1) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        suppressClick = true;
        svg.classList.add("panning");
        view.x = drag.view.x - dx / r.width * view.w;
        view.y = drag.view.y - dy / r.height * view.h;
        view = clampView(view, base);
        apply();
      }
    });
    function endPointer(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 0) { drag = null; svg.classList.remove("panning"); }
    }
    svg.addEventListener("pointerup", endPointer);
    svg.addEventListener("pointercancel", endPointer);
    // ড্র্যাগ/পিঞ্চের পরের click যাতে জেলা/পিন খুলে না ফেলে
    svg.addEventListener("click", function (e) {
      if (suppressClick) {
        suppressClick = false;
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    // কীবোর্ড: + / − / 0
    svg.addEventListener("keydown", function (e) {
      if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomBy(1.4); }
      else if (e.key === "-") { e.preventDefault(); zoomBy(1 / 1.4); }
      else if (e.key === "0") { e.preventDefault(); reset(); }
    });
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var zoom = base.w / view.w;
        var cx = view.x + view.w / 2, cy = view.y + view.h / 2;
        measure();
        base = baseView(aspect);
        var w = base.w / zoom, h = base.h / zoom;
        view = clampView({ x: cx - w / 2, y: cy - h / 2, w: w, h: h }, base);
        apply();
      }, 150);
    });

    apply();
    return {
      zoomBy: zoomBy, reset: reset,
      getZoom: function () { return base.w / view.w; },
      focusPoint: function (x, y, zoom) {
        var w = base.w / (zoom || 2.4), h = base.h / (zoom || 2.4);
        view = clampView({ x: x - w / 2, y: y - h / 2, w: w, h: h }, base);
        apply();
      }
    };
  }
  window.attachMapZoom = attach;
})();
