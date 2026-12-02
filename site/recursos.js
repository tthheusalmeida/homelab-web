/* Recursos: a lista à esquerda escolhe o vídeo mostrado na tela à direita.
   Cada item tem data-clip="nome" (assets/app/video/<nome>-<tema>.mp4|webm) e, opcionalmente, data-still="nome"
   (assets/app/<nome>-<tema>-1040.png), a captura que fica atrás enquanto o vídeo carrega. Sem nenhum dos dois,
   aparece o aviso "vídeo em breve". Os recursos passam sozinhos, um depois do outro, até a pessoa escolher um.
   A troca é um fundido cruzado: dois <video> se revezam, o novo carrega escondido e só entra (por cima) quando já
   tem imagem; o antigo continua visível até o novo ficar opaco, então a tela nunca pisca. */
(function () {
  "use strict";
  var root = document.getElementById("recursos");
  if (!root) return;
  var items = Array.prototype.slice.call(root.querySelectorAll(".feat-item"));
  var videos = Array.prototype.slice.call(root.querySelectorAll(".feat-stage video"));
  var stills = root.querySelectorAll(".feat-stage img");
  var soon = root.querySelector(".feat-soon");
  var title = root.querySelector(".feat-bar span");
  var prog = root.querySelector(".feat-prog i");
  var screen = root.querySelector(".feat-screen");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var conn = navigator.connection || {};
  var probe = document.createElement("video");
  /* H.264 primeiro: o VP9 por hardware falha em alguns drivers de vídeo (erro de decodificação no Chrome) */
  var useWebm = !(probe.canPlayType && probe.canPlayType('video/mp4; codecs="avc1.42E01E"')) && !!(probe.canPlayType && probe.canPlayType('video/webm; codecs="vp9"'));
  var pal = ["#22d3ee", "#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#60a5fa", "#fb923c"];
  var FADE_MS = 380, STILL_MS = 6000;
  var current = -1, auto = true, visible = false, timer = 0, startedAt = 0;
  var live = videos[0], spare = videos[1] || null; // live = o que está na tela; spare = o que carrega o próximo
  var token = 0;                                    // cada troca invalida os carregamentos anteriores

  function theme() { return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function hasClip() { return !!(items[current] && items[current].getAttribute("data-clip")); }

  function setStills(name) {
    Array.prototype.forEach.call(stills, function (img) {
      var t = img.classList.contains("t-light") ? "light" : "dark";
      if (name) img.src = "/assets/app/" + name + "-" + t + "-1040.png";
      img.hidden = !name;
    });
    return !!name;
  }

  function clearTimer() { clearTimeout(timer); timer = 0; }
  function paint(k) { if (prog) prog.style.width = Math.min(100, Math.max(0, k * 100)) + "%"; }
  function tickStill() {
    var k = (Date.now() - startedAt) / STILL_MS;
    paint(k);
    if (k >= 1) { timer = 0; next(); return; }
    timer = setTimeout(tickStill, 100);
  }
  function startStillTimer() {
    if (!auto || reduced || !visible) return;
    clearTimer();
    startedAt = Date.now();
    timer = setTimeout(tickStill, 100);
  }
  function play(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* autoplay barrado: fica a captura */ });
  }

  /* Põe o vídeo novo por cima, espera ele ficar opaco e só então apaga o antigo (sem transição, para não vazar o fundo). */
  function swapTo(incoming, myToken) {
    var outgoing = live;
    incoming.classList.add("top");
    outgoing.classList.remove("top");
    incoming.classList.add("on");
    live = incoming;
    spare = outgoing;
    setTimeout(function () {
      if (myToken !== token || outgoing === live) return;
      outgoing.classList.add("snap");
      outgoing.classList.remove("on");
      outgoing.pause();
      void outgoing.offsetWidth; // aplica o corte seco antes de devolver a transição
      outgoing.classList.remove("snap");
    }, FADE_MS + 40);
  }

  function select(i, byUser) {
    if (byUser) auto = false;
    current = (i + items.length) % items.length;
    var li = items[current];
    items.forEach(function (el, k) {
      el.classList.toggle("active", k === current);
      el.setAttribute("aria-pressed", k === current ? "true" : "false");
    });
    if (title) title.textContent = li.getAttribute("data-title") || "CognIA";
    clearTimer();
    paint(0);
    var myToken = ++token;
    var clip = li.getAttribute("data-clip"), still = li.getAttribute("data-still");
    var hasStill = setStills(still);
    soon.hidden = !!(clip || hasStill);
    if (clip && !conn.saveData && spare) {
      var incoming = spare;
      incoming.onloadeddata = function () {
        incoming.onloadeddata = null;
        if (myToken !== token) return;
        incoming.currentTime = 0;
        if (visible) play(incoming);
        swapTo(incoming, myToken);
      };
      incoming.onerror = function () { incoming.onerror = null; };
      incoming.loop = !auto;
      incoming.src = "/assets/app/video/" + clip + "-" + theme() + (useWebm ? ".webm" : ".mp4");
      incoming.load();
    } else {
      live.classList.remove("on");
      live.pause();
      startStillTimer();
    }
  }
  function next() { select(current + 1, false); }

  videos.forEach(function (v) {
    v.addEventListener("timeupdate", function () { if (v === live && v.duration) paint(v.currentTime / v.duration); });
    v.addEventListener("ended", function () { if (v === live && auto && !reduced) next(); });
  });

  items.forEach(function (el, i) {
    el.style.setProperty("--c", pal[i % pal.length]);
    el.addEventListener("click", function () { if (i !== current) select(i, true); else auto = false; });
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (!visible) { live.pause(); clearTimer(); return; }
      if (hasClip()) play(live); else startStillTimer();
    }, { threshold: 0.35 }).observe(screen);
  } else visible = true;

  // trocou o tema: recarrega o recurso atual no tema certo
  new MutationObserver(function () { select(current < 0 ? 0 : current, false); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) live.pause(); else if (visible && hasClip()) play(live);
  });

  select(0, false);
})();
