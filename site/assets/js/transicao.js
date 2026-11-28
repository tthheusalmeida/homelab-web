/* Carregamento em colmeia e transição entre páginas.
   O véu (.hx-loader) já vem no HTML; some quando a página carrega (mínimo de 500 ms, para não piscar) e
   volta ao clicar num link interno, antes de trocar de página. */
(function () {
  "use strict";
  var veil = document.querySelector(".hx-loader");
  if (!veil) return;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var born = Date.now();

  function reveal() {
    var wait = reduced ? 0 : Math.max(0, 500 - (Date.now() - born));
    setTimeout(function () { veil.classList.remove("is-leaving"); veil.classList.add("is-done"); }, wait);
  }
  if (document.readyState === "complete") reveal(); else window.addEventListener("load", reveal);
  // voltar pelo histórico (cache da página): não deixa o véu preso
  window.addEventListener("pageshow", function (e) { if (e.persisted) reveal(); });

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // âncora na mesma página
    if (reduced) return;
    e.preventDefault();
    veil.classList.remove("is-done");
    veil.classList.add("is-leaving");
    setTimeout(function () { location.href = url.href; }, 240);
  });
})();
