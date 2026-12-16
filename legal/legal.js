(function () {
  var o = window.OPERATOR || {};
  document.querySelectorAll("[data-op]").forEach(function (e) {
    var v = o[e.dataset.op] || "[not set]";
    e.textContent = v;
    if (/^\[/.test(v)) e.classList.add("todo");
  });
})();
