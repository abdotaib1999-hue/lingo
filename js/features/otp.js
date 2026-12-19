"use strict";
/* js/features/otp.js - Email code step after sign-in or sign-up. The Worker emails a 6-digit code; typing it confirms this sign-in. */

let otpTimer = 0, otpBusy = false, otpWid = null, otpTs = "", otpTsRes = null;

// Human check (Cloudflare Turnstile). Returns a fresh one-time token, or "" when the check is off or failed.
function otpLoadTs() {
  return new Promise((ok, fail) => {
    if (window.turnstile) return ok();
    const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.onload = ok; s.onerror = fail; document.head.append(s);
  });
}
async function otpHuman() {
  if (!CFG.turnstile) return "";
  try { await otpLoadTs(); } catch { return ""; }
  if (otpWid === null) otpWid = turnstile.render("#otpts", { sitekey: CFG.turnstile, callback: (t) => { otpTs = t; if (otpTsRes) { const r = otpTsRes; otpTsRes = null; r(); } }, "error-callback": () => { if (otpTsRes) { const r = otpTsRes; otpTsRes = null; r(); } } });
  if (!otpTs) await Promise.race([new Promise((r) => { otpTsRes = r; }), new Promise((r) => setTimeout(r, 25000))]);
  const t = otpTs; otpTs = ""; try { turnstile.reset(otpWid); } catch {} // the next send needs a new token
  return t;
}

// Is this sign-in confirmed with the emailed code? (Every sign-in method needs it. Off when CFG.otp is false.)
async function otpOk(u) {
  if (!CFG.otp) return true;
  const t = await u.getIdTokenResult(), c = t.claims;
  return Array.isArray(c.otp) && c.otp.includes(c.auth_time);
}
const otpMask = (e) => { const p = String(e).split("@"); return p[0].slice(0, 2) + "•••@" + (p[1] || ""); };

async function otpStart(u) {
  $("#otpc").value = ""; $("#otpx").textContent = ""; $("#otpe").textContent = otpMask(u.email || "");
  show("otp"); $("#otpc").focus();
  await otpSend();
}
function otpCool(s) {
  clearInterval(otpTimer); const b = $("#otpr"), label = _("Send a new code"); let n = s; b.disabled = true;
  const tick = () => { if (n <= 0) { clearInterval(otpTimer); b.disabled = false; b.textContent = label; return; } b.textContent = label + " (" + n + ")"; n--; };
  tick(); otpTimer = setInterval(tick, 1000);
}
async function otpSend() {
  $("#otpx").textContent = ""; $("#otpr").disabled = true;
  try {
    const ts = await otpHuman(), r = await fetch(CFG.worker + "/otp/send", { method: "POST", headers: await hd(), body: JSON.stringify({ ts }) }), j = await r.json().catch(() => ({}));
    if (r.ok) { otpCool(45); toast(_("Code sent")); }
    else if (r.status === 429 && j.error === "wait") otpCool(j.wait || 45);
    else if (r.status === 403 && j.error === "human check") { $("#otpx").textContent = _("Human check failed. Refresh the page and try again."); otpCool(10); }
    else if (r.status === 429 && j.error === "limit") { $("#otpx").textContent = _("Too many codes right now. Try again later."); otpCool(60); }
    else if (r.status === 429) { $("#otpx").textContent = _("Too many codes. Try again in an hour."); otpCool(60); }
    else { $("#otpx").textContent = _("Could not send the code. Try again.") + " (" + r.status + " " + (j.error || "no reply") + (j.detail ? ": " + j.detail : "") + ")"; otpCool(10); }
  } catch (e) { $("#otpx").textContent = _("No connection. Check your internet.") + " (network or CORS: " + (e && e.message || e) + ")"; otpCool(5); }
}
async function otpCheck() {
  if (otpBusy) return;
  const code = $("#otpc").value.replace(/\D/g, ""), e = $("#otpx");
  if (code.length !== 6) { e.textContent = _("Enter the 6-digit code."); return; }
  otpBusy = true; $("#otpv").disabled = true; e.textContent = "";
  try {
    const r = await fetch(CFG.worker + "/otp/verify", { method: "POST", headers: await hd(), body: JSON.stringify({ code }) }), j = await r.json().catch(() => ({}));
    if (r.ok) { await auth.currentUser.getIdToken(true); clearInterval(otpTimer); await enterApp(auth.currentUser); }
    else if (j.error === "wrong") e.textContent = _("That code is not right.") + (j.left > 0 ? " " + j.left + " " + _("tries left.") : "");
    else if (j.error === "expired") e.textContent = _("That code has expired. Send a new one.");
    else if (j.error === "locked") e.textContent = _("Too many wrong tries. Send a new code.");
    else e.textContent = _("Could not check the code. Try again.");
  } catch { e.textContent = _("No connection. Check your internet."); }
  otpBusy = false; $("#otpv").disabled = false;
}
$("#otpv").onclick = otpCheck;
$("#otpr").onclick = otpSend;
$("#otpo").onclick = () => { clearInterval(otpTimer); signOut(auth); };
$("#otpc").addEventListener("input", () => { const v = $("#otpc").value.replace(/\D/g, "").slice(0, 6); $("#otpc").value = v; if (v.length === 6) otpCheck(); });
$("#otpc").addEventListener("keydown", (e) => { if (e.key === "Enter") otpCheck(); });
if (typeof initShiny === "function") initShiny($("#otpv"));
