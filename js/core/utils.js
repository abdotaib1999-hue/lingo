"use strict";
/* js/core/utils.js - Small helpers: $, h (create element), show (screens), time and date formatting, toast. */

const $=s=>document.querySelector(s),base=l=>l.split("-")[0],key=l=>l.replace("-","_");

const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};

const show=id=>{document.querySelectorAll("section").forEach(s=>s.classList.toggle("on",s.id===id));document.body.classList.toggle("split",id==="home"||id==="chat")};

const emoOnly=t=>/^[\p{Extended_Pictographic}\s\u200d\ufe0f]*$/u.test(t);

const shrink=(f,max,q)=>new Promise(r=>{const i=new Image();i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=h("canvas");c.width=i.width*s;c.height=i.height*s;c.getContext("2d").drawImage(i,0,0,c.width,c.height);r(c.toDataURL("image/jpeg",q))};i.src=URL.createObjectURL(f)});

const dayLbl=ms=>{const d=new Date(ms),n=new Date(),same=(a,b)=>a.toDateString()===b.toDateString();return same(d,n)?_("Today"):same(d,new Date(Date.now()-864e5))?_("Yesterday"):d.toLocaleDateString(loc(),{day:"numeric",month:"short",year:d.getFullYear()===n.getFullYear()?undefined:"numeric"})};

const hm=ms=>new Date(ms).toLocaleTimeString(loc(),{hour:"2-digit",minute:"2-digit"});

const lt=ts=>{const ms=ts?.toMillis?.(),l=ms&&dayLbl(ms);return!ms?"":l===_("Today")?hm(ms):l};

let tt=0;

function toast(t,undo){const e=$("#toast");e.textContent=t;if(undo){const b=h("button","",_("Undo"));b.type="button";b.onclick=()=>{undo();e.hidden=true};e.append(" ",b)}e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?5000:1800)};

// ?debug: a log box that stays on screen (tap it to close). Used to find problems on a phone or PC.
const dlogOn = /[?&]debug\b/.test(location.search);
function dlog(m) {
  if (!dlogOn) return;
  let b = document.getElementById("dbg");
  if (!b) { b = document.createElement("pre"); b.id = "dbg"; b.style.cssText = "position:fixed;left:0;right:0;top:0;max-height:45vh;overflow:auto;margin:0;padding:8px;background:rgba(0,0,0,.88);color:#9cf;font:12px/1.35 monospace;z-index:99999;white-space:pre-wrap;-webkit-user-select:text;user-select:text"; b.onclick = () => b.remove(); document.body.append(b); }
  b.textContent += (performance.now() / 1000).toFixed(1) + "s  " + m + "\n";
}
if (dlogOn) {
  window.addEventListener("error", (e) => dlog("ERROR " + e.message + " (" + String(e.filename).split("/").pop() + ":" + e.lineno + ")"));
  window.addEventListener("unhandledrejection", (e) => dlog("PROMISE " + ((e.reason && e.reason.message) || e.reason)));
}
