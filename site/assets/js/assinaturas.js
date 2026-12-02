/* Área de assinatura: mostra o plano (vindo do servidor) e leva ao pagamento/portal do Stripe. */
import { api, configured, logout, onUser, setText, show } from "./account.js";
import { snack } from "./snackbar.js";

const { t, path, locale } = window.i18n;

/* A página sempre abre no topo: sem isso o navegador devolve a rolagem de antes (ao recarregar), e parece que a página já começou "descida". */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);

const status = new URLSearchParams(location.search).get("status");
const fmtDate = (s) => new Date(s * 1000).toLocaleDateString(locale);
const fmtMoney = (cents, cur) => (cents / 100).toLocaleString(locale, { style: "currency", currency: String(cur).toUpperCase() });
const DAY = 86400;
const PRO_NOTE = t("Estude à vontade; o app confirma a assinatura online a cada 30 dias.");

/** Avisos e erros aparecem como snackbar (kind = "success", "info" ou "error"). */
function note(id, message, options) { snack(id, message, options); }

/** Um único lugar decide o que cada trecho da página mostra para cada situação do plano. */
function paint({ state, name, detail, pill, trialBadge, proBadge, proNote, cta, current }) {
  document.getElementById("status").dataset.state = state;
  setText("plan-name", name);
  setText("plan-detail", detail);
  setText("plan-pill", pill);
  setText("pro-note", proNote || PRO_NOTE);
  setText("pro-badge", proBadge);
  setText("trial-badge", trialBadge || "");
  show("trial-badge", Boolean(trialBadge));
  const card = (id, on, warn) => {
    const el = document.getElementById(id);
    el.classList.toggle("is-current", on);
    el.classList.toggle("warn", on && Boolean(warn));
  };
  card("trial-card", current === "trial");
  card("pro-card", current === "pro", state === "cancel");
  show("subscribe", cta === "subscribe");
  show("manage", cta === "manage");
  show("signin", cta === "signin");
}

function renderSignedOut() {
  paint({
    state: "expired", name: t("Você não está logado"), detail: t("Entre com sua conta Google para ver seu plano e assinar o Pro."),
    pill: t("VISITANTE"), proBadge: "PRO", cta: "signin", current: "",
  });
}

/** Desistência em até 7 dias (CDC, art. 49): só aparece para quem ainda está no prazo. */
function paintWithdrawal(me) {
  const until = me.plan === "pro" ? me.withdrawalUntil : null;
  show("withdraw", Boolean(until));
  if (until) setText("withdraw-text", t("Você pode desistir da compra até {date}, sem justificar, com reembolso integral.", { date: fmtDate(until) }));
  resetWithdrawButton();
}

function render(me) {
  paintWithdrawal(me);
  const now = Date.now() / 1000;
  if (me.plan === "pro") {
    const cancel = me.cancelsAtPeriodEnd;
    paint({
      state: cancel ? "cancel" : "pro", name: "CognIA Pro",
      detail: cancel ? t("Cancelada: seus recursos valem até {date}", { date: fmtDate(me.proValidUntil) }) : t("Assinatura ativa. Renova em {date}", { date: fmtDate(me.proValidUntil) }),
      pill: cancel ? t("CANCELADA") : t("ATIVO"), proBadge: cancel ? t("CANCELADA") : t("ATIVO"),
      proNote: cancel ? t("Você pode reativar a qualquer momento antes de {date}.", { date: fmtDate(me.proValidUntil) }) : t("Obrigado por apoiar o CognIA! Renova em {date}.", { date: fmtDate(me.proValidUntil) }),
      cta: "manage", current: "pro",
    });
  } else if (me.plan === "trial") {
    const days = Math.max(1, Math.ceil((me.trialEndsAt - now) / DAY));
    paint({
      state: "trial", name: t("Teste grátis"), detail: days === 1 ? t("Termina hoje ou amanhã") : t("Faltam {n} dias", { n: days }),
      pill: t("TESTE"), trialBadge: t("SEU PLANO"), proBadge: "PRO", cta: "subscribe", current: "trial",
    });
  } else {
    paint({
      state: "expired", name: t("Teste encerrado"),
      detail: t("Você continua vendo os resumos e transcrições que já fez. Assine para voltar a gerar."),
      pill: t("ENCERRADO"), trialBadge: t("ENCERRADO"), proBadge: "PRO", cta: "subscribe", current: "",
    });
  }
}

async function load() {
  const me = await api("/me");
  render(me);
  return me;
}

async function waitForPro() {
  note("info", t("Pagamento recebido! Confirmando sua assinatura…"), { duration: 30000 });
  let me = null;
  for (let i = 0; i < 15; i++) {
    me = await load();
    if (me.plan === "pro") { note("success", t("Tudo certo! Seu plano Pro está ativo. Reabra o app para liberar os recursos.")); return me; }
    await new Promise((r) => setTimeout(r, 2000));
  }
  note("info", t("Ainda estamos confirmando. Atualize esta página em alguns instantes."));
  return me;
}

async function start() {
  try {
    const plans = api("/plans");
    const me = status === "ok" ? await waitForPro() : await load();
    // o preço mostrado é o da moeda gravada no cadastro (real ou dólar), a mesma que o checkout vai cobrar
    plans.then((p) => { const shown = (me && me.billingCurrency === "usd" && p.proUsd) || p.pro; if (shown) { const price = fmtMoney(shown.amount, shown.currency); setText("price", price); setText("price-terms", price); } }).catch(() => {});
    if (status === "cancel") note("info", t("Pagamento cancelado. Você pode assinar quando quiser."));
  } catch (e) {
    document.getElementById("status").dataset.state = "expired";
    setText("plan-name", t("Não foi possível carregar"));
    setText("plan-pill", t("ERRO"));
    note("error", t("Não foi possível carregar sua assinatura agora. Tente de novo em instantes."));
  }
}

async function go(route, button, errorText) {
  button.disabled = true;
  button.classList.add("loading");
  try {
    const { url } = await api(route, { method: "POST", body: { lang: window.i18n.lang } });
    location.assign(url);
  } catch (e) {
    button.disabled = false;
    button.classList.remove("loading");
    if (e.code === "terms_required") return location.assign(path("login") + "?next=assinaturas"); // aceitar os termos vigentes antes de pagar
    if (e.code === "age_required") return note("error", t("Falta verificar a sua idade para assinar. Em breve essa etapa estará disponível."));
    note("error", e.code === "already_pro" ? t("Você já tem o plano Pro.") : errorText);
  }
}

const WITHDRAW_LABEL = t("Desistir da compra e pedir reembolso");
let withdrawTimer = 0;
function resetWithdrawButton() {
  clearTimeout(withdrawTimer);
  const btn = document.getElementById("withdraw-btn");
  btn.textContent = WITHDRAW_LABEL;
  btn.dataset.confirm = "";
  btn.disabled = false;
  btn.classList.remove("loading");
}

/** Dois cliques: o primeiro pede confirmação (some sozinho em 8 s), o segundo desiste e pede o reembolso integral. */
async function withdraw(btn) {
  if (btn.dataset.confirm !== "1") {
    btn.dataset.confirm = "1";
    btn.textContent = t("Confirmar: cancelar e reembolsar");
    withdrawTimer = setTimeout(resetWithdrawButton, 8000);
    return;
  }
  clearTimeout(withdrawTimer);
  btn.disabled = true;
  btn.classList.add("loading");
  try {
    await api("/refund", { method: "POST", body: {} });
    note("success", t("Pronto! Sua assinatura foi cancelada e o reembolso integral foi solicitado. O prazo para aparecer na fatura depende da operadora do cartão."), { duration: 12000 });
    await load();
  } catch (e) {
    resetWithdrawButton();
    const messages = {
      withdrawal_period_over: t("O prazo de 7 dias já passou. Você ainda pode cancelar em “Gerenciar assinatura”."),
      already_withdrawn: t("Esta compra já foi cancelada e reembolsada."),
    };
    note("error", messages[e.code] || t("Não foi possível pedir o reembolso agora. Tente de novo ou escreva para o nosso e-mail de contato."));
    load().catch(() => {});
  }
}

/* Foto da conta Google dentro de um hexágono; sem foto (ou se falhar), a inicial do e-mail. */
function renderAvatar(user) {
  const box = document.getElementById("avatar");
  const img = document.getElementById("avatar-img");
  const initial = document.getElementById("avatar-initial");
  const letter = ((user.displayName || user.email || "?").trim()[0] || "?").toUpperCase();
  const who = document.getElementById("who");
  who.title = user.email || "";
  who.setAttribute("aria-label", t("Conta: {email}", { email: user.email || "" }));
  initial.textContent = letter;
  initial.hidden = false;
  img.hidden = true;
  box.hidden = false;
  if (!user.photoURL) return;
  img.onload = () => { img.hidden = false; initial.hidden = true; };
  img.onerror = () => { img.hidden = true; initial.hidden = false; };
  img.src = user.photoURL;
}

if (!configured) { renderSignedOut(); } else {
  onUser((user) => {
    show("userbar", Boolean(user));
    if (!user) return renderSignedOut();
    setText("user", user.email || "");
    renderAvatar(user);
    start();
  });
  document.getElementById("subscribe").addEventListener("click", (e) => go("/checkout", e.currentTarget, t("Não foi possível abrir o pagamento. Tente de novo.")));
  document.getElementById("manage").addEventListener("click", (e) => go("/portal", e.currentTarget, t("Não foi possível abrir o portal. Tente de novo.")));
  document.getElementById("withdraw-btn").addEventListener("click", (e) => withdraw(e.currentTarget));
  document.getElementById("logout").addEventListener("click", async () => { await logout(); location.assign(path("home")); });
}
