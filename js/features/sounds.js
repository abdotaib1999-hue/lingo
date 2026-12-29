"use strict";
/* js/features/sounds.js - Short sounds: login, message sent, message deleted, new conversation, incoming message, button taps.
   They can be switched off in Profile > Appearance > Sounds (saved on this device). Files are in assets/sounds/. */

const SOUNDS = { login: ["login-success.mp3", 0.8], sent: ["message-sent.mp3", 0.55], del: ["message-deleted.mp3", 0.8], chat: ["new-conversation.mp3", 0.5], note: ["notification.mp3", 0.85], click: ["button-click.mp3", 0.34] };
// Web Audio: every sound is downloaded and decoded once, then starts instantly (phones are slow and unreliable with <audio>).
const bufs = {};
let actx = null, loginAt = 0, knownChats = null, chatStamp = {};

function audioCtx() {
  if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
  return actx;
}
async function loadSound(name) {
  const c = audioCtx(); if (!c || bufs[name]) return;
  try {
    const data = await (await fetch("assets/sounds/" + SOUNDS[name][0])).arrayBuffer();
    bufs[name] = await new Promise((ok, no) => c.decodeAudioData(data, ok, no));
  } catch (e) {} // no network: tried again on the next use
}
function startSound(name, vol) {
  const c = actx, s = c.createBufferSource(), g = c.createGain();
  s.buffer = bufs[name]; g.gain.value = vol || SOUNDS[name][1]; s.connect(g); g.connect(c.destination); s.start(0);
}
function sound(name, vol) {
  if (PR.snd === false || document.hidden || !SOUNDS[name]) return;
  const c = audioCtx(); if (!c) return;
  if (!bufs[name]) { loadSound(name); return; }
  if (c.state === "running") { startSound(name, vol); return; }
  // Asleep (first tap, or the app was in the background): wake it, and only play if that is quick, never late.
  const t = Date.now(), p = c.resume();
  if (p && p.then) p.then(() => { if (Date.now() - t < 400) startSound(name, vol); }, () => {});
}
// Phones only allow sound after a touch. This runs on every touch, because iPhone puts audio to sleep again after a break.
function unlockSounds() {
  const c = audioCtx(); if (!c || c.state === "running") return;
  try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
}
["pointerdown", "touchend", "keydown"].forEach((n) => document.addEventListener(n, unlockSounds, { capture: true, passive: true }));
Object.keys(SOUNDS).forEach(loadSound); // get them ready before the first tap

// Button taps (the send button and the sign-in buttons have their own sound, so they carry data-nosound).
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("button, .ib, a.pf-hb, .row, .ch, .fr, [role=button], [role=radio]");
  if (b && !b.disabled && !b.closest("[data-nosound]")) sound("click");
}, true);

// Called with the latest list of chats: a new chat plays "new conversation", a new message from someone else plays "notification".
function chatSound(list) {
  const stamps = {}; let fresh = false, incoming = false, inOpen = false;
  list.forEach((c) => {
    const t = c.updated && c.updated.toMillis ? c.updated.toMillis() : 0; stamps[c.id] = t;
    if (!knownChats) return;
    if (!knownChats.has(c.id)) fresh = true;
    else if (t > (chatStamp[c.id] || 0) && c.lastFrom && c.lastFrom !== uid && !(c.muted && c.muted[uid]) && c.blocked !== uid) { incoming = true; if (cur && cur.id === c.id) inOpen = true; }
  });
  if (knownChats) { if (fresh) sound("chat"); else if (incoming) sound("note", inOpen ? 0.4 : 0); }
  knownChats = new Set(list.map((c) => c.id)); chatStamp = stamps;
}
function resetSounds() { knownChats = null; chatStamp = {}; loginAt = 0; }
// Plays once after a sign-in the person just did (not when the app reopens a saved session).
function loginSound() { if (loginAt && Date.now() - loginAt < 6e5) { loginAt = 0; sound("login"); } }

$("#snd").onchange = () => { PR.snd = $("#snd").checked; savePR(); if (PR.snd) { unlockSounds(); setTimeout(() => sound("click"), 60); } };
