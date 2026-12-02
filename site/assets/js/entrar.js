/* Login no navegador. Com ?app=1&port=...&state=..., devolve o login ao app desktop pela porta local. */
const { t, path } = window.i18n;
import { api, configured, loginWithGoogle, onUser, setText, show } from "./account.js";

const params = new URLSearchParams(location.search);
const fromApp = params.get("app") === "1";
const port = Number(params.get("port"));
const state = params.get("state") || "";
const appFlowValid = fromApp && Number.isInteger(port) && port >= 1024 && port <= 65535 && /^[A-Za-z0-9_-]{16,128}$/.test(state);
const NEXT = { assinaturas: path("subscription") };
const next = NEXT[params.get("next")] || null;

function fail(message) { setText("error-text", message); show("error", true); show("info", false); }
function info(message) { setText("info-text", message); show("info", true); show("error", false); }

function backToApp(user) {
  // O refresh token vai só para 127.0.0.1 (este computador) e o app confere o "state" que ele mesmo gerou.
  const url = "http://127.0.0.1:" + port + "/callback?state=" + encodeURIComponent(state) + "&refresh_token=" + encodeURIComponent(user.refreshToken);
  info(t("Pronto! Voltando para o app…"));
  setText("subtitle", t("Você já pode fechar esta aba."));
  location.replace(url);
}

const loginLabel = document.getElementById("login").textContent;
function setBusy(busy) {
  const btn = document.getElementById("login");
  btn.disabled = busy;
  btn.classList.toggle("loading", busy);
  btn.textContent = busy ? t("Entrando…") : loginLabel;
}

/** Pede o aceite explícito dos Termos e da Política vigentes. Resolve quando o servidor registrou o aceite. */
function askTerms(version) {
  return new Promise((resolve) => {
    const check = document.getElementById("terms-check");
    const accept = document.getElementById("terms-accept");
    setText("title", t("Antes de continuar"));
    setText("subtitle", t("Para usar o CognIA, leia e aceite os Termos de Uso e a Política de Privacidade."));
    show("login", false);
    show("terms-step", true);
    check.addEventListener("change", () => { accept.disabled = !check.checked; });
    accept.addEventListener("click", async () => {
      accept.disabled = true;
      accept.classList.add("loading");
      try {
        await api("/terms/accept", { method: "POST", body: { version } });
        show("terms-step", false);
        resolve();
      } catch (e) {
        accept.disabled = false;
        accept.classList.remove("loading");
        fail(t("Não foi possível registrar o aceite agora. Tente de novo em instantes."));
      }
    });
  });
}

async function afterLogin(user) {
  // O botão continua no lugar (só fica "carregando") até a resposta chegar: o card não muda de altura.
  setBusy(true);
  let me;
  try {
    me = await api("/me"); // o primeiro acesso cria o registro e inicia o trial (no servidor)
  } catch (e) {
    fail(t("Não foi possível confirmar sua conta agora. Tente de novo em instantes."));
    setBusy(false);
    return;
  }
  if (me.terms && !me.terms.accepted) await askTerms(me.terms.currentVersion);
  if (me.age && me.age.required && !me.age.verified) {
    // Autodeclaração de idade não vale: só entra quando a verificação (feita no servidor) estiver registrada.
    setText("title", t("Falta verificar sua idade"));
    setText("subtitle", t("Por lei, precisamos verificar que você é maior de idade. Essa etapa estará disponível em breve; volte depois."));
    show("login", false);
    return;
  }
  if (appFlowValid) return backToApp(user);
  if (next) return location.replace(next);
  document.querySelector(".acc-card").classList.add("done");
  setText("eyebrow", t("root@cognia:~$ sessão iniciada"));
  setText("title", t("Você está logado"));
  setText("subtitle", user.email || "");
  show("login", false);
  show("continue", true);
}

if (fromApp && !appFlowValid) fail(t("Link do app inválido. Abra o login de novo pelo aplicativo."));
if (!configured) fail(t("Login ainda não configurado neste ambiente."));

if (configured) {
  onUser((user) => { if (user) afterLogin(user); });
  const loginBtn = document.getElementById("login");
  loginBtn.addEventListener("click", async () => {
    show("error", false);
    loginBtn.classList.add("loading");
    try { await loginWithGoogle(); } catch (e) {
      if (e && e.code === "auth/popup-blocked") fail(t("O navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo."));
      else if (e && e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") fail(t("Não foi possível entrar com o Google. Tente de novo."));
    } finally {
      if (!loginBtn.disabled) loginBtn.classList.remove("loading"); // se o /me já está em andamento, o spinner continua
    }
  });
}
