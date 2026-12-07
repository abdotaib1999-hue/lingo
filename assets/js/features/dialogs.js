"use strict";
/* js/features/dialogs.js - In-app confirm and text dialogs. Use these instead of the browser's confirm() / prompt(). */

function askDialog(o) {
  return new Promise(function (res) {
    var box = $("#cf"), yes = $("#cfy"), no = $("#cfn"), inp = $("#cfi"), prev = document.activeElement;
    var ok = function () { return !o.match || inp.value.trim().toLowerCase() === String(o.match).toLowerCase(); };
    $("#cft").textContent = o.title;
    $("#cfd").textContent = o.text || ""; $("#cfd").hidden = !o.text;
    inp.hidden = !o.input; inp.value = o.input ? (o.value || "") : "";
    yes.textContent = o.yes; yes.classList.toggle("danger", !!o.danger);
    yes.setAttribute("aria-disabled", String(!ok())); inp.oninput = function () { yes.setAttribute("aria-disabled", String(!ok())); };
    function done(v) {
      box.hidden = true; yes.onclick = no.onclick = box.onclick = inp.oninput = null;
      document.removeEventListener("keydown", key);
      if (prev && prev.focus) try { prev.focus(); } catch (e) {}
      res(v);
    }
    function key(e) {
      if (e.key === "Escape") done(null);
      else if (e.key === "Enter" && o.input) { e.preventDefault(); done(inp.value); }
      else if (e.key === "Tab") { // keep the keyboard inside the dialog
        var f = [inp, no, yes].filter(function (x) { return !x.hidden; }), i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    }
    document.addEventListener("keydown", key);
    yes.onclick = function () { if (ok()) done(o.input ? inp.value : true); };
    no.onclick = function () { done(null); };
    box.onclick = function (e) { if (e.target === box) done(null); };
    box.hidden = false;
    setTimeout(function () { (o.input ? inp : no).focus(); }, 50);
  });
}
const confirmAsk = (title, text, yes) => askDialog({ title, text, yes, danger: true }).then((v) => v === true);
const askText = (title, value, yes) => askDialog({ title, yes, input: true, value });
