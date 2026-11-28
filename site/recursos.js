/* Recursos: a lista à esquerda escolhe o vídeo (ou a captura) mostrado na tela à direita.
   Cada item tem data-clip="nome" (assets/app/video/<nome>-<tema>.mp4|webm) e/ou data-still="nome"
   (assets/app/<nome>-<tema>-1040.png). Sem nenhum dos dois, aparece o aviso "vídeo em breve".
   Os recursos passam sozinhos, um depois do outro, até a pessoa escolher um. */
(function () {
  "use strict";
  var root = document.getElementById("recursos");
  if (!root) return;
  var items = Array.prototype.slice.call(root.querySelectorAll(".feat-item"));
  var video = root.querySelector(".feat-stage video");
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
  var current = -1, auto = true, visible = false, timer = 0, startedAt = 0;
  var STILL_MS = 6000;

  function theme() { return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"; }

  function setStills(name) {
    Array.prototype.forEach.call(stills, function (img) {
      var t = img.classList.contains("t-light") ? "light" : "dark";
      if (name) img.src = "assets/app/" + name + "-" + t + "-1040.png";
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
  function play() {
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay barrado: fica a captura */ });
  }

  function select(i, byUser) {
    if (byUser) auto = false;
    current = (i + items.length) % items.length;
    var li = items[current];
    items.forEach(function (el, k) {
      el.classList.toggle("active", k === current);
      el.setAttribute("aria-pressed", k === current ? "true" : "false");
    });
    if (title) title.textContent = li.getAttribute("data-title") || "HomeLab";
    clearTimer();
    paint(0);
    var clip = li.getAttribute("data-clip"), still = li.getAttribute("data-still");
    var hasStill = setStills(still);
    video.pause();
    video.classList.remove("on");
    soon.hidden = !!(clip || hasStill);
    if (clip && !conn.saveData) {
      video.loop = !auto;
      video.src = "assets/app/video/" + clip + "-" + theme() + (useWebm ? ".webm" : ".mp4");
      if (visible) play();
    } else {
      video.removeAttribute("src");
      startStillTimer();
    }
  }
  function next() { select(current + 1, false); }

  video.addEventListener("playing", function () { video.classList.add("on"); });
  video.addEventListener("timeupdate", function () { if (video.duration) paint(video.currentTime / video.duration); });
  video.addEventListener("ended", function () { if (auto && !reduced) next(); });
  video.addEventListener("error", function () { video.classList.remove("on"); });

  items.forEach(function (el, i) {
    el.style.setProperty("--c", pal[i % pal.length]);
    el.addEventListener("click", function () { select(i, true); });
  });

  function hasClip() { return !!(items[current] && items[current].getAttribute("data-clip")); }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (!visible) { video.pause(); clearTimer(); return; }
      if (hasClip()) play(); else startStillTimer();
    }, { threshold: 0.35 }).observe(screen);
  } else visible = true;

  // trocou o tema: recarrega o recurso atual no tema certo
  new MutationObserver(function () { select(current < 0 ? 0 : current, false); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) video.pause(); else if (visible && hasClip()) play();
  });

  select(0, false);
})();
