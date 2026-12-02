/* Carrega o three.js (600 KB) e a cena 3D de fundo depois que a página já apareceu e o navegador está livre,
   para o texto e os botões não esperarem a leitura desse arquivo. A cena nasce montando o logo, então chegar um
   instante depois só empurra essa animação para depois do véu de carregamento. */
(function () {
  "use strict";
  var started = false;
  function add(src, done) {
    var s = document.createElement("script");
    s.src = src;
    if (done) s.onload = done;
    document.body.appendChild(s);
  }
  function start() {
    if (started) return;
    started = true;
    add("/assets/vendor/three.min.js", function () { add("/scene.js"); });
  }
  function schedule() {
    if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 1200 });
    else setTimeout(start, 300);
  }
  if (document.readyState === "complete") schedule(); else window.addEventListener("load", schedule);
})();
