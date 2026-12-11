"use strict";
/* js/core/users.js - User cache, avatar colors and avatar element. */

// Load many users with ONE query per 30 ids (Firestore has no JOIN; "documentId in [...]" is the equivalent).
// force = true refreshes users that are already cached.
async function loadUsers(ids, force) {
  ids = [...new Set(ids)].filter((id) => id && (force || !U[id]));
  for (let i = 0; i < ids.length; i += 30) {
    const part = ids.slice(i, i + 30);
    try {
      const s = await getDocs(query(collection(db, "users"), where(documentId(), "in", part)));
      s.forEach((d) => { U[d.id] = { ...U[d.id], id: d.id, ...d.data() }; });
      part.forEach((id) => { if (!U[id]) U[id] = { id }; }); // deleted accounts: remember them as empty
    } catch {} // network trouble: cache nothing, so the next call tries again
  }
}
// user(id) still works one id at a time, but ids asked for in the same moment are fetched together.
const UQ = new Map(); let uTimer = 0;
function user(id) {
  if (U[id]) return Promise.resolve(U[id]);
  return new Promise((res) => {
    (UQ.get(id) || UQ.set(id, []).get(id)).push(res);
    clearTimeout(uTimer); uTimer = setTimeout(async () => {
      const batch = [...UQ]; UQ.clear();
      await loadUsers(batch.map((b) => b[0]));
      batch.forEach(([k, rs]) => rs.forEach((r) => r(U[k] || { id: k })));
    }, 10);
  });
}

const PAL=["#B5446E","#1F7A8C","#5B4FCF","#2F7D5B","#2D608B","#C2410C"];

const av=u=>{if(u.photo){const i=h("img","av");i.src=u.photo;return i}const d=h("div","av",(u.name||"?")[0].toUpperCase());d.style.cssText="background:"+PAL[[...(u.name||"?")].reduce((a,c)=>a+c.charCodeAt(0),0)%PAL.length]+";color:#fff";return d};
