/*
 * Escolha do idioma na primeira visita à landing em português (/): quem está no Brasil fica em português;
 * quem está em qualquer outra região vai para /en/. A região vem do fuso horário do navegador (sem consultar o
 * IP nem serviço externo, então nada sai do aparelho). Se o fuso não estiver disponível, vale o idioma pt-BR.
 * A escolha manual (link English / Português) é lembrada em localStorage e vence a detecção.
 * Robôs de busca ficam onde estão: cada idioma é indexado na própria URL.
 */
(function () {
  "use strict";
  var KEY = "homelab.lang";
  var path = location.pathname;
  if (path !== "/" && path !== "/index.html") return;
  if (/bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent || "")) return;

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* sem armazenamento */ }

  var BRAZIL = /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Maceio|Araguaina|Santarem|Manaus|Porto_Velho|Boa_Vista|Campo_Grande|Cuiaba|Rio_Branco|Eirunepe|Noronha)$/;
  function inBrazil() {
    var zone = "";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* sem Intl */ }
    if (zone) return BRAZIL.test(zone);
    return /^pt-BR$/i.test(navigator.language || "");
  }

  var wanted = saved === "pt" || saved === "en" ? saved : (inBrazil() ? "pt" : "en");
  if (wanted === "en") location.replace("/en/" + location.search + location.hash);
})();
