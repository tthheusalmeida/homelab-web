(function () {
  "use strict";
  var HL = (window.HL = window.HL || { palette: [0x22d3ee], state: {} });
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* ───── Tema claro/escuro ───── */
  function isDark() { return root.getAttribute("data-theme") !== "light"; }
  function syncMeta() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", isDark() ? "#0b0c0e" : "#f4f5f7");
  }
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("homelab.landing.theme", next); } catch (e) {}
    syncMeta();
    if (HL.setTheme) HL.setTheme(next === "dark");
  });
  syncMeta();
  if (HL.setTheme) HL.setTheme(isDark());

  /* ───── Barra de navegação ───── */
  var nav = document.getElementById("nav");
  function onNav() { nav.classList.toggle("scrolled", window.scrollY > 24); }
  window.addEventListener("scroll", onNav, { passive: true });
  onNav();

  /* ───── Revelar ao entrar na tela (inclui a sequência 1 → seta → 2 ...) ───── */
  var revealEls = document.querySelectorAll(".reveal, #flow");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); if (e.target.id === "flow") startFlow(); }
      });
    }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
    document.querySelectorAll("#flow [data-seq]").forEach(function (el) { el.classList.add("go", "done"); });
  }

  /* ───── Cartões inclinam suavemente com o mouse ───── */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(800px) rotateY(" + x * 7 + "deg) rotateX(" + -y * 7 + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }

  /* A colmeia com "dedo" (hover) agora vive em honey.js; no celular ela vira slide (slider.js). */

  /* ───── "Como usar": cada animação chama a próxima (passo → fluxo → passo ...) ───── */
  function startFlow() {
    var seq = Array.prototype.slice.call(document.querySelectorAll("#flow [data-seq]"));
    function play(i) {
      if (i >= seq.length) return;
      var el = seq[i], last = el.querySelector("[data-last]") || el.querySelector(".cell:last-child"), finished = false;
      function finish() {
        if (finished) return;
        finished = true;
        el.classList.add("done");
        play(i + 1);
      }
      if (last) last.addEventListener("animationend", function (ev) { if (ev.target === last) finish(); });
      el.classList.add("go");
      setTimeout(finish, 2200); // reserva, se o navegador não avisar o fim da animação
    }
    play(0);
  }

  /* ───── Voltar ao topo: aparece após o primeiro scroll e mostra o progresso da página ───── */
  var toTop = document.getElementById("to-top");
  if (toTop) {
    var ringFg = toTop.querySelector(".tt-fg");
    var topTick = false;
    var updateTop = function () {
      topTick = false;
      var y = window.pageYOffset;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var p = Math.min(1, y / max);
      ringFg.style.strokeDashoffset = String(100 * (1 - p));
      toTop.classList.toggle("show", y > 40);
    };
    window.addEventListener("scroll", function () { if (!topTick) { topTick = true; requestAnimationFrame(updateTop); } }, { passive: true });
    window.addEventListener("resize", updateTop);
    toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });
    updateTop();
  }

  /* ───── Preço do Pro: vem do servidor (que lê do Stripe); se a API não responder, fica o texto do HTML ───── */
  var priceEl = document.querySelector("[data-pro-price]");
  if (priceEl && window.fetch && location.protocol.indexOf("http") === 0) {
    fetch("/api/plans", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) {
        var shown = p && ((window.i18n && window.i18n.region() === "other" && p.proUsd) || p.pro); // fora do Brasil: preço em dólar (se existir)
        if (shown && shown.amount > 0) {
          priceEl.textContent = (shown.amount / 100).toLocaleString((window.i18n || {}).locale || "pt-BR", { style: "currency", currency: String(shown.currency).toUpperCase() });
        }
      })
      .catch(function () {});
  }
})();
