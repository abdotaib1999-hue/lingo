"use strict";
/* js/features/sounds.js - Short sounds: login, message sent, message deleted, new conversation, incoming message, button taps.
   They can be switched off in Profile > Appearance > Sounds (saved on this device). Files are in assets/sounds/. */

const SOUNDS = { login: ["login-success.mp3", 0.8], sent: ["message-sent.mp3", 0.55], del: ["message-deleted.mp3", 0.8], chat: ["new-conversation.mp3", 0.5], note: ["notification.mp3", 0.85], click: ["button-click.mp3", 0.34] };
const snd = {};
let loginAt = 0, knownChats = null, chatStamp = {};

function audioFor(name) {
  if (!snd[name]) { const a = new Audio("assets/sounds/" + SOUNDS[name][0]); a.preload = "auto"; snd[name] = a; }
  return snd[name];
}
function sound(name, vol) {
  if (PR.snd === false || document.hidden || !SOUNDS[name]) return;
  try { const a = audioFor(name); if (a._prime) return; a.volume = vol || SOUNDS[name][1]; a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
// Phones only allow sound after a tap: the first tap loads every sound and "unlocks" it (silently).
function unlockSounds() {
  Object.keys(SOUNDS).forEach((k) => {
    try {
      const a = audioFor(k); a._prime = true; a.muted = true;
      const done = () => { try { a.pause(); a.currentTime = 0; } catch (e) {} a.muted = false; a._prime = false; };
      const p = a.play(); if (p && p.then) p.then(done, done); else done();
    } catch (e) {}
  });
}
document.addEventListener("pointerdown", unlockSounds, { once: true, capture: true });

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
