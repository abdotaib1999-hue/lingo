"use strict";
/* js/features/appearance.js - Accent color, text size and "show original" are saved on this device (PR). The controls are in profile-hub.js. */

const PR = (() => { try { return JSON.parse(localStorage.lingo || "{}"); } catch { return {}; } })();
const applyPR = () => {
  const r = document.documentElement.style, c = PR.ac;
  if (c) { r.setProperty("--ac", c); r.setProperty("--me", c); r.setProperty("--ac2", "color-mix(in srgb," + c + " 14%,var(--sf))"); }
  else ["--ac", "--me", "--ac2"].forEach((k) => r.removeProperty(k));
  document.body.style.fontSize = (PR.ts || 16) + "px";
};
const savePR = () => { try { localStorage.lingo = JSON.stringify(PR); } catch {} applyPR(); };
applyPR();
