/*
 * Idioma do site. O português fica na raiz (/) e é o padrão; o inglês fica em /en/.
 * O idioma da página vem do <html lang>. Nos scripts, escreva o texto em português dentro de t("...") e coloque a
 * tradução em EN abaixo: sem tradução, o texto em português aparece (tests/i18n.test.php barra isso).
 * Carregue este arquivo antes dos outros scripts da página. Também serve aos módulos (window.i18n).
 */
(function () {
  "use strict";

  var lang = String(document.documentElement.lang || "pt").toLowerCase().indexOf("en") === 0 ? "en" : "pt";

  var PATHS = {
    pt: { home: "/", terms: "/termos/", privacy: "/privacidade/", withdrawal: "/arrependimento/", contact: "/contato/", login: "/entrar/", subscription: "/assinaturas/" },
    en: { home: "/en/", terms: "/en/terms/", privacy: "/en/privacy/", withdrawal: "/en/withdrawal/", contact: "/en/contact/", login: "/en/login/", subscription: "/en/subscription/" },
  };

  var EN = {
    // cookies (consent.js)
    "Análise de uso": "Usage analytics",
    "Mostra como o site é usado, sem identificar você, para melhorarmos a página.": "Shows how the site is used, without identifying you, so we can improve the page.",
    "Marketing": "Marketing",
    "Mede campanhas e permite anúncios mais relevantes em outros sites.": "Measures campaigns and allows more relevant ads on other sites.",
    "Armazenamento essencial, sempre ativo": "Essential storage, always on",
    "Essenciais": "Essential",
    "Tema, sua escolha de cookies e o login. Necessários para o site funcionar; sempre ativos.": "Theme, your cookie choice and sign-in. Needed for the site to work; always on.",
    "Política de privacidade e cookies": "Privacy and cookie policy",
    "Usamos só o essencial para o site funcionar. Análise de uso e marketing ficam desligados até você escolher. Leia a ": "We only use what the site needs to work. Usage analytics and marketing stay off until you choose. Read the ",
    "Rejeitar tudo": "Reject all",
    "Aceitar tudo": "Accept all",
    "Salvar escolhas": "Save choices",
    "Personalizar": "Customize",
    "Sua privacidade": "Your privacy",

    // login (entrar.js)
    "Pronto! Voltando para o app…": "Done! Going back to the app…",
    "Você já pode fechar esta aba.": "You can close this tab now.",
    "Entrando…": "Signing in…",
    "Antes de continuar": "Before you continue",
    "Para usar o CognIA, leia e aceite os Termos de Uso e a Política de Privacidade.": "To use CognIA, please read and accept the Terms of Use and the Privacy Policy.",
    "Não foi possível registrar o aceite agora. Tente de novo em instantes.": "We could not record your acceptance right now. Please try again in a moment.",
    "Não foi possível confirmar sua conta agora. Tente de novo em instantes.": "We could not confirm your account right now. Please try again in a moment.",
    "Falta verificar sua idade": "We still need to verify your age",
    "Por lei, precisamos verificar que você é maior de idade. Essa etapa estará disponível em breve; volte depois.": "By law, we must verify that you are an adult. This step will be available soon; please come back later.",
    "root@cognia:~$ sessão iniciada": "root@cognia:~$ session started",
    "Você está logado": "You are signed in",
    "Link do app inválido. Abra o login de novo pelo aplicativo.": "Invalid app link. Open the sign-in again from the app.",
    "Login ainda não configurado neste ambiente.": "Sign-in is not set up in this environment yet.",
    "O navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo.": "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.",
    "Não foi possível entrar com o Google. Tente de novo.": "We could not sign you in with Google. Please try again.",

    // assinatura (assinaturas.js)
    "Estude à vontade; o app confirma a assinatura online a cada 30 dias.": "Study as much as you like; the app confirms your subscription online every 30 days.",
    "Você não está logado": "You are not signed in",
    "Entre com sua conta Google para ver seu plano e assinar o Pro.": "Sign in with your Google account to see your plan and subscribe to Pro.",
    "VISITANTE": "VISITOR",
    "Você pode desistir da compra até {date}, sem justificar, com reembolso integral.": "You can withdraw from the purchase until {date}, with no reason needed, for a full refund.",
    "Cancelada: seus recursos valem até {date}": "Canceled: your features remain until {date}",
    "Assinatura ativa. Renova em {date}": "Subscription active. Renews on {date}",
    "CANCELADA": "CANCELED",
    "ATIVO": "ACTIVE",
    "Você pode reativar a qualquer momento antes de {date}.": "You can reactivate at any time before {date}.",
    "Obrigado por apoiar o CognIA! Renova em {date}.": "Thank you for supporting CognIA! Renews on {date}.",
    "Teste grátis": "Free trial",
    "Termina hoje ou amanhã": "Ends today or tomorrow",
    "Faltam {n} dias": "{n} days left",
    "TESTE": "TRIAL",
    "SEU PLANO": "YOUR PLAN",
    "Teste encerrado": "Trial ended",
    "Você continua vendo os resumos e transcrições que já fez. Assine para voltar a gerar.": "You can still see the summaries and transcripts you already made. Subscribe to keep generating.",
    "ENCERRADO": "ENDED",
    "Pagamento recebido! Confirmando sua assinatura…": "Payment received! Confirming your subscription…",
    "Tudo certo! Seu plano Pro está ativo. Reabra o app para liberar os recursos.": "All set! Your Pro plan is active. Reopen the app to unlock the features.",
    "Ainda estamos confirmando. Atualize esta página em alguns instantes.": "We are still confirming. Refresh this page in a few moments.",
    "Pagamento cancelado. Você pode assinar quando quiser.": "Payment canceled. You can subscribe whenever you like.",
    "Não foi possível carregar": "Could not load",
    "ERRO": "ERROR",
    "Não foi possível carregar sua assinatura agora. Tente de novo em instantes.": "We could not load your subscription right now. Please try again in a moment.",
    "Falta verificar a sua idade para assinar. Em breve essa etapa estará disponível.": "We still need to verify your age before you can subscribe. This step will be available soon.",
    "Você já tem o plano Pro.": "You already have the Pro plan.",
    "Desistir da compra e pedir reembolso": "Withdraw from the purchase and request a refund",
    "Confirmar: cancelar e reembolsar": "Confirm: cancel and refund",
    "Pronto! Sua assinatura foi cancelada e o reembolso integral foi solicitado. O prazo para aparecer na fatura depende da operadora do cartão.": "Done! Your subscription was canceled and a full refund was requested. How long it takes to show on your statement depends on your card issuer.",
    "O prazo de 7 dias já passou. Você ainda pode cancelar em “Gerenciar assinatura”.": "The 7-day period is over. You can still cancel under “Manage subscription”.",
    "Esta compra já foi cancelada e reembolsada.": "This purchase was already canceled and refunded.",
    "Não foi possível pedir o reembolso agora. Tente de novo ou escreva para o nosso e-mail de contato.": "We could not request the refund right now. Try again or write to our contact e-mail.",
    "Conta: {email}": "Account: {email}",
    "Não foi possível abrir o pagamento. Tente de novo.": "We could not open the payment page. Please try again.",
    "Não foi possível abrir o portal. Tente de novo.": "We could not open the portal. Please try again.",

    // vídeos (player.js)
    "Mapa mental": "Mind map",
    "A IA monta o mapa do resumo em colmeia. Edite, guarde e baixe em PNG.": "The AI builds the summary map as a honeycomb. Edit it, save it and download it as PNG.",
    "Página › Mapa mental": "Page › Mind map",
    "Busca rápida": "Quick search",
    "Ctrl K abre a busca em qualquer tela. Navegue só com o teclado.": "Ctrl K opens search on any screen. Navigate with the keyboard only.",
    "Livros": "Books",
    "Agrupe páginas com sumário, busca e progresso de leitura.": "Group pages with a table of contents, search and reading progress.",
    "Biblioteca › Livros": "Library › Books",
    "Buscar no texto": "Search in the text",
    "Ctrl F acha a frase inteira e destaca cada ocorrência.": "Ctrl F finds the whole phrase and highlights each match.",
    "Páginas › Ctrl F": "Pages › Ctrl F",
    "Transcrição com tempo": "Timed transcript",
    "Marcas de tempo e linha do tempo que abrem o vídeo no ponto certo.": "Timestamps and a timeline that open the video at the right spot.",
    "Página › Transcrição": "Page › Transcript",
    "Seu visual": "Your look",
    "Tema claro ou escuro e a cor de destaque que você escolher.": "Light or dark theme and the accent color you choose.",
    "Configurações › Aparência": "Settings › Appearance",
    "Consumo da IA": "AI usage",
    "Acompanhe requisições e custo, sem surpresa na fatura.": "Track requests and cost, with no surprises on your bill.",
    "IA › Consumo": "AI › Usage",
    "Backup em um clique": "One-click backup",
    "Um único .zip com o que você escolher levar.": "A single .zip with whatever you choose to take along.",
    "Configurações › Backup": "Settings › Backup",
    "Vídeo ampliado": "Enlarged video",
    "Fechar": "Close",
    "Reproduzir ou pausar": "Play or pause",
    "Posição do vídeo": "Video position",
    "Velocidade": "Speed",
    "Repetir": "Loop",
    "Tela cheia": "Full screen",
    "Este vídeo ainda não está disponível.": "This video is not available yet.",
    "Ampliar": "Enlarge",
    "Ampliar o vídeo: {title}": "Enlarge the video: {title}",

    // colmeia em slide (slider.js)
    "carrossel": "carousel",
    "Itens": "Items",
    "Ir para o item {i} de {n}": "Go to item {i} of {n}",
  };

  /** Texto em português (ou a tradução, em /en/). {chave} é trocada pelos valores de `vars`. */
  function t(pt, vars) {
    var s = lang === "en" && Object.prototype.hasOwnProperty.call(EN, pt) ? EN[pt] : pt;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m; });
    return s;
  }

  /* Os links de idioma ([data-lang]) lembram a escolha e levam junto a busca (?next=...) e o âncora da página. */
  function wireSwitch() {
    var links = document.querySelectorAll("a[data-lang]");
    Array.prototype.forEach.call(links, function (a) {
      a.setAttribute("href", a.getAttribute("href") + location.search + location.hash);
      a.addEventListener("click", function () {
        try { localStorage.setItem("homelab.lang", a.getAttribute("data-lang")); } catch (e) { /* sem armazenamento */ }
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireSwitch); else wireSwitch();

  /* Região do visitante: "br" (fuso horário do Brasil) ou "other". Define a moeda da cobrança (real no Brasil, dólar fora).
     Mesma regra de lang-redirect.js; sem consulta de IP. Sem fuso disponível, vale o idioma pt-BR. */
  var BRAZIL = /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Maceio|Araguaina|Santarem|Manaus|Porto_Velho|Boa_Vista|Campo_Grande|Cuiaba|Rio_Branco|Eirunepe|Noronha)$/;
  function region() {
    var zone = "";
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* sem Intl */ }
    if (zone) return BRAZIL.test(zone) ? "br" : "other";
    return /^pt-BR$/i.test(navigator.language || "") ? "br" : "other";
  }

  window.i18n = {
    lang: lang,
    locale: lang === "en" ? "en-US" : "pt-BR",
    region: region,
    t: t,
    /** Caminho de uma página no idioma atual: home, terms, privacy, withdrawal, contact, login, subscription. */
    path: function (page) { return PATHS[lang][page] || PATHS[lang].home; },
    dictionary: EN,
  };
})();
