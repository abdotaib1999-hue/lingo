"use strict";
/* js/features/profile-hub.js - Profile tab: a hub of settings pages.
   Pages use the address bar (#profile, #profile/account, ...), so the phone's Back button and the edge swipe work. */

IC.logout = '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>';
IC.ban = '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>';
IC.check = '<path d="M20 6 9 17l-5-5"/>';
document.querySelectorAll("#prof [data-i]").forEach((e) => { e.innerHTML = svgi(e.dataset.i); });

const PF_VIEWS = ["hub", "account", "look", "notif", "lock", "privacy", "blocked", "invite", "about"];
const PF_TITLE = { hub: "Profile", account: "Account", look: "Appearance", notif: "Notifications", lock: "App lock", privacy: "Privacy", blocked: "Blocked people", invite: "Invite friends", about: "About" };
const PF_ACC = [["", "Blue"], ["#7c3aed", "Violet"], ["#db2777", "Pink"], ["#e11d48", "Red"], ["#ea580c", "Orange"], ["#059669", "Green"], ["#0891b2", "Teal"]];
const PF_SZ = [[15, "Small"], [16, "Normal"], [18, "Large"]];
let pfView = "hub", pfDepth = 0;
const pfClearHash = () => { if (/^#profile/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); };

/* ---- routing ---- */
function openProfile() { if (!me) return; pfDepth = 0; if (/^#profile/.test(location.hash)) pfRender(); else location.hash = "#profile"; }
function pfGo(v) { pfDepth++; location.hash = "#profile/" + v; }
function pfBack() {
  if (pfDepth > 0) { pfDepth--; history.back(); return; }
  if (pfView === "hub") { history.back(); return; }
  location.replace(location.pathname + location.search + "#profile" + (pfView === "blocked" ? "/privacy" : ""));
}
function pfRender() {
  const m = location.hash.match(/^#profile(?:\/(\w+))?$/);
  if (!m) { if ($("#prof").classList.contains("on")) { pfDepth = 0; home(); } return; }
  if (!me) { pfClearHash(); return; }
  let v = m[1] || "hub"; if (!PF_VIEWS.includes(v)) v = "hub";
  pfView = v; show("prof");
  document.querySelectorAll("#prof .pf-v").forEach((s) => { s.hidden = s.id !== "pv-" + v; });
  $("#pftt").textContent = _(PF_TITLE[v]); $(".pf-main").scrollTop = 0;
  ({ hub: pfHub, account: pfAccount, look: pfLook, notif: notifUI, lock: () => lockUI(), privacy: () => { $("#shon").checked = me.showOnline !== false; }, blocked: pfBlocked, invite: () => { $("#pfil").hidden = true; }, about: () => {} })[v]();
  $("#pftt").focus({ preventScroll: true });
}
window.addEventListener("hashchange", pfRender);
pfClearHash(); // never start on a profile address
$("#pfback").onclick = pfBack;
document.querySelectorAll("#prof [data-go]").forEach((b) => { b.onclick = () => pfGo(b.dataset.go); });
{ let ex = 0, ey = 0; const p = $("#prof");
  p.addEventListener("touchstart", (e) => { ex = e.touches[0].clientX; ey = e.touches[0].clientY; }, { passive: true });
  p.addEventListener("touchend", (e) => { const t = e.changedTouches[0]; if (ex < 40 && t.clientX - ex > 80 && Math.abs(t.clientY - ey) < 60) pfBack(); }, { passive: true }); }

/* ---- hub ---- */
function pfFace(el, u) { el.style.backgroundImage = u.photo ? "url(" + u.photo + ")" : ""; el.textContent = u.photo ? "" : ((u.name || "?")[0] || "?").toUpperCase(); }
function pfHub() {
  pfFace($("#pfid-av"), me); $("#pfid-n").textContent = me.name || "";
  $("#pfid-s").textContent = "@" + (me.username || "") + " · " + (L.find((l) => l[0] === me.lang) ? L.find((l) => l[0] === me.lang)[1] : "");
  const lk = $("#hs-look"), d = h("span", "pf-dot"); lk.replaceChildren(); d.style.background = PR.ac || "#2F78DB";
  lk.append(d, _(PF_SZ.find((s) => s[0] === (PR.ts || 16))[1]));
  const nOn = typeof Notification !== "undefined" && Notification.permission === "granted" && !PR.pushOff;
  $("#hs-notif").textContent = _(nOn ? "On" : "Off"); $("#hs-lock").textContent = _(PR.lock && LS("lhash") ? "On" : "Off");
  $("#hs-priv").textContent = _(me.showOnline === false ? "Online hidden" : "Online shown");
}

/* ---- account: saves as you go ---- */
const pfSave = async (data, okMsg) => {
  try { await updateDoc(doc(db, "users", uid), data); Object.assign(me, data); delete U[uid]; toast(_(okMsg)); return true; }
  catch { toast(_("Could not save. Try again.")); return false; }
};
function pfAccount() {
  pfFace($("#pfpv"), me); $("#pfnm").value = me.name || ""; $("#pfnm").removeAttribute("aria-invalid"); $("#pfnme").textContent = "";
  $("#pfusr").value = "@" + (me.username || ""); $("#pflg").value = me.lang || "EN-US"; $("#pfrmp").hidden = !me.photo;
}
L.forEach(([v, n]) => $("#pflg").append(new Option(n, v)));
$("#pfchg").onclick = () => $("#pfpf").click();
$("#pfpf").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (await pfSave({ photo: await shrink(f, 128, .8) }, "Photo updated")) pfAccount(); };
$("#pfrmp").onclick = async () => { if (await pfSave({ photo: "" }, "Photo removed")) pfAccount(); };
$("#pfnm").onchange = async () => {
  const i = $("#pfnm"), v = i.value.trim();
  if (!v) { $("#pfnme").textContent = _("Enter your name."); i.setAttribute("aria-invalid", "true"); return; }
  $("#pfnme").textContent = ""; i.removeAttribute("aria-invalid"); if (v !== me.name) await pfSave({ name: v }, "Name saved");
};
$("#pflg").onchange = async () => {
  const v = $("#pflg").value;
  if (await pfSave({ lang: v }, "Language saved")) { setUI(v); fetchUI(v); } else $("#pflg").value = me.lang;
};

/* ---- appearance (saved on this device) ---- */
function pfLook() {
  const sw = $("#pfsw"), sz = $("#pfsz"); sw.replaceChildren(); sz.replaceChildren();
  PF_ACC.forEach(([c, n]) => { const b = h("button"), i = h("i"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String((PR.ac || "") === c)); b.setAttribute("aria-label", _(n));
    i.style.background = c || "#2F78DB"; i.innerHTML = svgi("check"); b.append(i); b.onclick = () => { PR.ac = c; savePR(); pfLook(); }; sw.append(b); });
  PF_SZ.forEach(([v, n]) => { const b = h("button", null, _(n)); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String((PR.ts || 16) === v)); b.onclick = () => { PR.ts = v; savePR(); pfLook(); }; sz.append(b); });
  $("#both").checked = !!PR.both; $("#snd").checked = PR.snd !== false; $("#pfpo").hidden = !PR.both; $("#pfpvw").style.setProperty("--fs", (PR.ts || 16) + "px");
}
$("#both").onchange = () => { PR.both = $("#both").checked; savePR(); $("#pfpo").hidden = !PR.both; };

/* ---- notifications ---- */
$("#nsw").onchange = async () => {
  const sw = $("#nsw"), er = $("#pfnterr"); er.textContent = "";
  if (sw.checked) {
    if (typeof Notification === "undefined") { sw.checked = false; er.textContent = _("This browser can't show notifications. On iPhone, add Lingo to your Home Screen first."); return; }
    if (Notification.permission === "denied") { sw.checked = false; er.textContent = _("Notifications are blocked in your browser settings. Allow them for this site, then try again."); return; }
    sw.disabled = true; $("#bell").click(); await new Promise((r) => setTimeout(r, 2500)); sw.disabled = false; notifUI();
    if (!sw.checked) er.textContent = _("Could not turn on notifications.");
  } else { sw.disabled = true; await disablePush(); sw.disabled = false; notifUI(); toast(_("Notifications off on this device")); }
};

/* ---- blocked people ---- */
async function pfBlocked() {
  const box = $("#pfbl"), empty = $("#pfbe"); box.replaceChildren();
  const bl = CHATS.filter((c) => !c.group && c.blocked === uid); empty.hidden = bl.length > 0; box.hidden = !bl.length;
  await loadUsers(bl.map((c) => c.members.find((x) => x !== uid)));
  for (const c of bl) {
    const u = await user(c.members.find((x) => x !== uid)), r = h("div", "pf-bli"), a = h("span", "pf-av"), b = h("button", "btn alt", _("Unblock"));
    pfFace(a, u); b.type = "button"; b.setAttribute("aria-label", _("Unblock") + " " + (u.name || ""));
    b.onclick = async () => {
      await updateDoc(doc(db, "chats", c.id), { blocked: deleteField() }).catch(() => {});
      r.remove(); empty.hidden = box.children.length > 0; box.hidden = !box.children.length;
      toast(_("Unblocked") + " " + (u.name || ""), () => updateDoc(doc(db, "chats", c.id), { blocked: uid }).then(pfBlocked).catch(() => {}));
    };
    r.append(a, h("b", "", u.name || "?"), b); box.append(r);
  }
}

/* ---- invite ---- */
$("#inv").onclick = async () => {
  const url = inviteUrl(), fb = $("#pfil");
  try { await navigator.clipboard.writeText(url); toast(_("Invite link copied")); }
  catch { fb.hidden = false; fb.value = url; fb.focus(); fb.select(); toast(_("Press and hold the link to copy it.")); }
};

/* ---- sign out and delete account ---- */
$("#pfso").onclick = async () => { if (await askDialog({ title: _("Sign out of Lingo?"), yes: _("Sign out") })) { pfClearHash(); signOut(auth); } };
$("#pfdel").onclick = async () => {
  const v = await askDialog({ title: _("Delete your account?"), text: _("This permanently deletes your profile and username. Your friends keep the messages you sent. Type your username to confirm."), yes: _("Delete account"), danger: true, input: true, match: me.username });
  if (v == null) return;
  try {
    const u = auth.currentUser, t = await u.getIdTokenResult();
    if (Date.now() / 1000 - Number(t.claims.auth_time) > 270) { toast(_("For safety, sign in again, then delete your account.")); return; }
    await deleteDoc(doc(db, "usernames", me.username)); await deleteDoc(doc(db, "users", uid)); await deleteUser(u);
    pfClearHash(); toast(_("Account deleted"));
  } catch { toast(_("Could not delete the account. Try again.")); }
};
