"use strict";
/* js/shell.js - app-like behaviour: the page itself can't be dragged, pinch-zoomed or long-press-selected.
   Lists, chats and settings pages still scroll inside their own areas. Runs at once (loaded from index.html). */
(function () {
  function field(t) {
    var el = t && t.nodeType === 3 ? t.parentElement : t;
    return !!(el && el.closest && el.closest("input,textarea,select,[contenteditable='true']"));
  }
  // Can this element, or something around it, scroll by itself?
  function canScroll(el) {
    for (; el && el !== document.documentElement; el = el.parentElement) {
      var s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
      if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) return true;
    }
    return false;
  }
  // 1) Dragging the page: only allowed when the touch started in a text field or a scrollable area.
  var allow = false;
  document.addEventListener("touchstart", function (e) { allow = e.touches.length === 1 && (field(e.target) || canScroll(e.target)); }, { passive: true });
  document.addEventListener("touchmove", function (e) { if (e.touches.length > 1 || !allow) e.preventDefault(); }, { passive: false });
  // 2) Pinch zoom on iPhone Safari.
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
  // 3) Zoom with Ctrl + mouse wheel on a computer.
  window.addEventListener("wheel", function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  // 4) The browser's long-press menu (copy, save image, open link) on touch screens.
  if (window.matchMedia && matchMedia("(pointer: coarse)").matches) document.addEventListener("contextmenu", function (e) { if (!field(e.target)) e.preventDefault(); });
  // 5) No text selection outside text fields.
  document.addEventListener("selectstart", function (e) { if (!field(e.target)) e.preventDefault(); });
})();
