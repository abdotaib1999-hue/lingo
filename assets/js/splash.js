"use strict";
/* js/splash.js - opening splash. Runs at once (before the app loads). The app calls window.splashReady() when the first screen is ready.
   Orbiting letters -> assemble into "Lingo." -> aurora sweep from the dot to the L -> fade out. */
(function () {
  var early = false;
  window.splashReady = function () { early = true; }; // safe to call before the splash has started
  var started = false;
  function boot() {
  var el = document.getElementById("splash");
  if (!el || started) return;
  started = true;
  var G = [
    { c: "L", o: "outer", a: 30, x: -66 }, { c: "i", o: "inner", a: 200, x: -34 }, { c: "n", o: "outer", a: 150, x: -6 },
    { c: "g", o: "inner", a: 320, x: 28 }, { c: "o", o: "outer", a: 270, x: 62 }, { c: ".", o: "inner", a: 85, x: 88, dot: true }
  ];
  var RAD = { outer: 155, inner: 95 }, SPEED = { outer: 115, inner: -145 };
  var CAP = { pt: "Preparando o seu espaço", fr: "Préparation de votre espace", de: "Dein Bereich wird vorbereitet" };
  var lang = (navigator.language || "en").slice(0, 2);
  if (CAP[lang]) el.querySelector(".sp__cap span:last-child").textContent = CAP[lang];

  var glyphs = el.querySelector(".sp__glyphs"), aur = el.querySelector(".sp__aur"), nodes = [], phase = "orbit";
  G.forEach(function (g) {
    var w = document.createElement("div"), t = document.createElement("div"), s = document.createElement("span");
    w.className = "sp__g"; t.className = "sp__tile"; s.className = g.dot ? "sp__sq" : "sp__ch"; s.textContent = g.dot ? "" : g.c;
    t.appendChild(s); w.appendChild(t); glyphs.appendChild(w); nodes.push(w);
  });

  var ready = false, t0 = performance.now(), last = 0;
  var MIN_ORBIT = 1000, ASSEMBLE = 700, SWEEP = 1100;
  function setPhase(p) {
    phase = p;
    el.classList.toggle("is-asm", p !== "orbit");
    el.classList.toggle("is-aur", p === "aur" || p === "exit");
    el.classList.toggle("is-exit", p === "exit");
  }
  function mask(p) {
    var edge = (1 - p) * 125 - 15, a = Math.max(0, 100 - (edge + 18)), b = Math.min(100, Math.max(0, 100 - edge));
    var m = "linear-gradient(to left,#000 " + a + "%,transparent " + b + "%)";
    aur.style.webkitMaskImage = m; aur.style.maskImage = m;
  }
  function exit() {
    setPhase("exit");
    setTimeout(function () { el.remove(); document.dispatchEvent(new Event("splashdone")); }, 700);
  }
  function sweep() {
    var s = performance.now();
    (function f(now) {
      var r = Math.min(1, (now - s) / SWEEP), e = r < .5 ? 4 * r * r * r : 1 - Math.pow(-2 * r + 2, 3) / 2;
      mask(e);
      if (r < 1) requestAnimationFrame(f); else setTimeout(exit, 250);
    })(s);
  }
  function assemble() {
    setPhase("asm");
    nodes.forEach(function (n, i) {
      n.style.transition = "transform 800ms cubic-bezier(0.22, 1, 0.36, 1)";
      n.style.transform = "translate3d(" + G[i].x + "px,0,0)";
    });
    setTimeout(function () { setPhase("aur"); sweep(); }, ASSEMBLE);
  }
  var ang = G.map(function (g) { return g.a; });
  function tick(ts) {
    if (phase !== "orbit") return;
    var dt = last ? (ts - last) / 1000 : 0; last = ts;
    G.forEach(function (g, i) {
      ang[i] = (ang[i] + SPEED[g.o] * dt) % 360;
      var r = ang[i] * Math.PI / 180;
      nodes[i].style.transform = "translate3d(" + Math.cos(r) * RAD[g.o] + "px," + Math.sin(r) * RAD[g.o] + "px,0)";
    });
    if (ready && ts - t0 >= MIN_ORBIT) { assemble(); return; }
    requestAnimationFrame(tick);
  }

  ready = early;
  window.splashReady = function () { ready = true; };
  setTimeout(function () { ready = true; }, 20000); // safety: never block the app forever

  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.classList.add("is-asm", "is-aur"); phase = "aur"; mask(1);
    window.splashReady = function () { setTimeout(exit, 300); };
    if (early) setTimeout(exit, 300);
    return;
  }
  requestAnimationFrame(tick);
  }
  if (document.getElementById("splash")) boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
