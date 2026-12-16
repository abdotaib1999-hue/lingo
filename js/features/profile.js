"use strict";
/* js/features/profile.js - First-time profile setup (name, username, language). The Profile tab is in profile-hub.js. */

L.forEach(([v, n]) => $("#lg").append(new Option(n, v)));
const setPv = (d) => { $("#pv").style.background = d ? `url(${d}) center/cover` : ""; $("#pt").textContent = d ? "" : "+"; };

function openSetup(edit, d) {
  editing = false; photoData = d.photo || "";
  $("#nm").value = d.name || ""; $("#usr").value = d.username || ""; $("#usr").disabled = false;
  $("#lg").value = d.lang || "EN-US"; setPv(photoData); $("#se").textContent = "";
  $("#st").textContent = _("Set up your profile");
  show("setup");
}
$("#pf").onchange = async (e) => { const f = e.target.files[0]; if (f) { photoData = await shrink(f, 128, .8); setPv(photoData); } };
$("#lg").onchange = () => { setUI($("#lg").value); fetchUI($("#lg").value); $("#st").textContent = _("Set up your profile"); };
$("#mb").onclick = () => openProfile();
$("#sv").onclick = async () => {
  const name = $("#nm").value.trim(), un = $("#usr").value.trim().toLowerCase(), lang = $("#lg").value, e = $("#se");
  if (!name) return e.textContent = _("Enter your name.");
  if (!/^[a-z0-9_]{3,20}$/.test(un)) return e.textContent = "Username: 3–20 letters, numbers or _";
  try {
    const b = writeBatch(db);
    b.set(doc(db, "usernames", un), { uid });
    b.set(doc(db, "users", uid), { name, username: un, lang, photo: photoData, tokens: [], consent: pendingConsent || { v: LEGAL_VERSION, t: Date.now() } });
    await b.commit();
    me = { tokens: [], name, lang, photo: photoData, username: un, consent: pendingConsent || { v: LEGAL_VERSION, t: Date.now() } }; delete U[uid]; home();
  } catch { e.textContent = _("That username is taken."); }
};
