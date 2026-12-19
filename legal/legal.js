(function () {
  var o = window.OPERATOR || {};
  document.querySelectorAll("[data-op]").forEach(function (e) {
    var k = e.dataset.op, v = o[k] || (k === "dpo" ? o.email : "") || "[not set]"; // the DPO line shows your email unless operator.js has its own "dpo" value
    e.textContent = v;
    if (/^\[/.test(v)) e.classList.add("todo");
  });
})();
