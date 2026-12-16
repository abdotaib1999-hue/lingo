"use strict";
/* js/features/legal.js - "Before you start": everyone accepts the Terms and Privacy Policy once, and again when LEGAL_VERSION changes.
   The choice is saved on the user's profile (users/{uid}.consent). Change LEGAL_VERSION when the documents change in an important way. */

const LEGAL_VERSION = "2026-12-16";
let pendingConsent = null; // accepted by a new user whose profile does not exist yet
const needConsent = (d) => !d || !d.consent || d.consent.v !== LEGAL_VERSION;

function showConsent(next, isNew) {
  const box = $("#cok"), acc = $("#cacc");
  box.checked = false; acc.disabled = true; show("consent");
  box.onchange = () => { acc.disabled = !box.checked; };
  acc.onclick = async () => {
    if (!box.checked) return;
    acc.disabled = true;
    const c = { v: LEGAL_VERSION, t: Date.now() };
    try {
      if (isNew) pendingConsent = c;
      else { await updateDoc(doc(db, "users", uid), { consent: c }); me.consent = c; }
      next();
    } catch { acc.disabled = false; toast(_("Could not save. Try again.")); }
  };
  $("#cdec").onclick = () => signOut(auth);
}
if (typeof initShiny === "function") initShiny($("#cacc"));
