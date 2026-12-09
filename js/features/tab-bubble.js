"use strict";
/* js/features/tab-bubble.js - The bottom tab bar's active pill slides from tab to tab with a spring
   (the same idea as Framer Motion's shared "bubble" layout animation, rebuilt in plain JS with the Motion library). */
(function () {
  var nav = document.querySelector(".tabs");
  if (!nav) return;
  var bub = document.createElement("span"), ready = false;
  bub.className = "tbub"; bub.setAttribute("aria-hidden", "true");
  bub.style.position = "absolute"; bub.style.left = "0"; bub.style.top = "0"; bub.style.zIndex = "0"; bub.style.pointerEvents = "none";
  nav.insertBefore(bub, nav.firstChild); nav.classList.add("has-bubble");
  var A = window.Motion && window.Motion.animate;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function target() {
    var b = nav.querySelector("button.on");
    return b && b.offsetWidth ? { x: b.offsetLeft, w: b.offsetWidth, t: b.offsetTop, h: b.offsetHeight } : null;
  }
  function now() { // where the pill is right now (it may be in the middle of moving)
    var r = bub.getBoundingClientRect(), n = nav.getBoundingClientRect();
    return { x: r.left - n.left - nav.clientLeft, w: r.width };
  }
  function place(animated) {
    var t = target(); if (!t) return;
    bub.style.top = t.t + "px"; bub.style.height = t.h + "px";
    if (animated && ready && A && !reduce) {
      var from = now(); bub.style.transition = "none";
      A(bub, { x: [from.x, t.x], width: [from.w, t.w] }, { type: "spring", bounce: 0.2, duration: 0.6 });
    } else {
      bub.style.transition = ready && !reduce ? "transform .4s cubic-bezier(.22,1,.36,1),width .4s cubic-bezier(.22,1,.36,1)" : "none";
      bub.style.transform = "translateX(" + t.x + "px)"; bub.style.width = t.w + "px";
    }
    ready = true;
  }
  new MutationObserver(function () { place(true); }).observe(nav, { attributes: true, attributeFilter: ["class"], subtree: true });
  if (window.ResizeObserver) new ResizeObserver(function () { place(false); }).observe(nav);
  window.addEventListener("resize", function () { place(false); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(false); });
  place(false);
})();
