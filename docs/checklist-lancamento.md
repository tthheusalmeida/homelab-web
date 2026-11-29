# Checklist de lançamento (site e app)

Tudo o que falta fazer, em ordem, para sair do ambiente local de teste e colocar o HomeLab no ar com cobrança de verdade.
Marque item a item. Tudo aqui vale para **produção**; nos testes locais o `.env.local` e o modo de teste do Stripe seguem como estão (`chaves-e-testes.md`).

> Revisão de código, não teste de invasão: antes de abrir ao público, peça a alguém (ou a uma ferramenta) para testar de fora.

## 1. Stripe (passar do modo de teste para o modo real)
- [ ] Ativar a conta do Stripe (dados da empresa e conta bancária). Sem isso não existe modo real.
- [ ] Criar no modo **real** o produto "HomeLab Pro" com o preço mensal e anotar o `price_…` (é outro id, diferente do de teste).
- [ ] Criar uma **chave restrita** (`rk_live_…`) só com as permissões que o site usa: escrita em Checkout Sessions, Billing Portal Sessions, Refunds e Subscriptions (cancelar); leitura em Prices e Charges. Não use a chave secreta completa.
- [ ] Criar o webhook (Desenvolvedores > Webhooks) para `https://SEU-DOMINIO/api/webhook` com os 4 eventos: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Anotar o `whsec_…` dele (diferente do `whsec_` do `stripe listen`).
- [ ] Ativar o **portal do cliente** no modo real (Configurações > Faturamento > Portal do cliente).
- [ ] Cadastrar a URL dos Termos no painel do Stripe e só então ligar `STRIPE_REQUIRE_TERMS_CONSENT=true` (senão o checkout falha).
- [ ] Decidir se vai ter cupom (ex.: 100% para testadores): criar cupom e código promocional com limite de usos e validade; o checkout já aceita código. Se for dar Pro sem cartão, ajustar o checkout para `payment_method_collection: if_required`.
- [ ] Conferir as taxas da sua conta (Configurações > Faturamento) para saber o que sobra de cada assinatura.

## 2. Firebase
- [ ] Projeto de **produção** (pode ser o mesmo, mas o ideal é separar do de teste).
- [ ] Authentication > Domínios autorizados: adicionar o domínio do site.
- [ ] Google Cloud > Credenciais: **restringir a chave de API web por referenciador HTTP** (só o seu domínio). A chave aparece no site, então a restrição é a proteção dela.
- [ ] Conta de serviço com **só** o papel de acesso ao Firestore (Cloud Datastore User); gerar o JSON e passar para base64 (`FIREBASE_SERVICE_ACCOUNT_B64`).
- [ ] Publicar as regras do Firestore (`firestore.rules`, que negam todo acesso direto de cliente).
- [ ] Ligar a política de **TTL** da coleção `accessLogs` no campo `expireAt` (os logs duram cerca de 6 meses e depois somem sozinhos).
- [ ] Pensar em backup do Firestore (exportação periódica); o banco é onde ficam os planos e os consentimentos.

## 3. GitHub: variáveis e segredos
### Site (`homelab-web`, ambiente `production`)
Em Settings > Environments > `production`: restringir à branch `main` e exigir aprovação.

| Tipo | Nome | Observação |
|---|---|---|
| Secret | `SSH_PRIVATE_KEY` | chave **só de deploy** (`ssh-keygen -t ed25519`); a pública vai no painel da hospedagem |
| Secret | `SSH_KNOWN_HOSTS` | saída de `ssh-keyscan -p 65002 <host>`; confira a impressão digital com o painel |
| Secret | `FIREBASE_SERVICE_ACCOUNT_B64` | conta de serviço de produção, em base64 |
| Secret | `STRIPE_SECRET_KEY` | a chave **restrita real** (`rk_live_…`) |
| Secret | `STRIPE_WEBHOOK_SECRET` | o `whsec_…` do webhook real |
| Secret | `SIGNING_SECRET_KEY` | a secreta Ed25519 (`php tools/gen-signing-keys.php`, linha SECRET) |
| Variable | `SSH_HOST`, `SSH_USER`, `SSH_PORT`, `REMOTE_ROOT` | dados da hospedagem (porta da Hostinger: 65002) |
| Variable | `SITE_URL` | `https://seudominio.com` |
| Variable | `FIREBASE_PROJECT_ID`, `STRIPE_PRO_PRICE_ACTIVE` | públicas |
| Variable (opcional) | `STRIPE_PRO_PRICES_ACCEPTED` | ids de preços antigos que ainda valem como Pro, separados por vírgula |
| Variable (opcional) | `STRIPE_REQUIRE_TERMS_CONSENT`, `REQUIRE_AGE_VERIFICATION` | `true` só quando o item correspondente estiver pronto |

O deploy é manual (Actions > Deploy > Run workflow) e é barrado se os testes falharem ou se sobrar `*_DEFAULT` nos dados da empresa.

### App (`homelab`, repositório inteiro)
Em Settings > Secrets and variables > Actions > aba **Variables** (todas públicas; o app não precisa de nenhum segredo):

| Variável | Valor |
|---|---|
| `HOMELAB_SITE_URL` | `https://seudominio.com` (precisa ser https) |
| `HOMELAB_FIREBASE_API_KEY` | a `apiKey` web do Firebase (a mesma de `site/firebase-config.js`) |
| `HOMELAB_SIGNING_PUBLIC_KEY` | a chave **pública** Ed25519 que é par da `SIGNING_SECRET_KEY` do site (se não for, o app rejeita todo plano) |
| `HOMELAB_API_URL` (opcional) | só se a API não ficar em `<site>/api` |

Sem uma das três primeiras o build do release falha de propósito.

## 4. Hospedagem (Hostinger)
- [ ] SSH ligado no painel e a chave pública de deploy cadastrada.
- [ ] Versão do PHP em **8.2 ou mais** (conferir no painel); `display_errors` desligado.
- [ ] HTTPS ativo no domínio (o `.htaccess` redireciona e liga o HSTS; cuidado com `includeSubDomains` se houver outros subdomínios sem HTTPS).
- [ ] 1º deploy **sem** `prune` (a opção de apagar arquivos que não existem mais no repositório).
- [ ] Depois do deploy, por SSH: `php tools/check-env.php`.
- [ ] Conferir de fora: `https://dominio/src/…` e `https://dominio/private/…` dão 404; `https://dominio/api/me` sem login dá 401; `/api/plans` devolve o preço do Stripe; nada de PHP aparece em `public_html` além de `api/index.php`.
- [ ] **Nunca use FTP puro** (senha e arquivos em texto aberto). O deploy usa SSH com rsync; se precisar subir algo à mão, use SFTP.

## 5. Segurança
- [ ] `SIGNING_SECRET_KEY` só como secret do GitHub. Se vazar, qualquer um forja plano Pro offline: é preciso trocar o par de chaves e lançar versão nova do app.
- [ ] Trocar as ações do `deploy.yml` de `@v4` para SHA fixo (o próprio arquivo pede).
- [ ] Rate limit usa o IP direto da conexão: se colocar Cloudflare ou outro proxy na frente, ajustar para o cabeçalho confiável, senão todos viram "o mesmo IP".
- [ ] Girar a chave secreta de teste do Stripe que foi usada nos testes locais (ela passou por arquivos do computador e por conversa).
- [ ] Rodar `php tests/run.php` antes de cada deploy (o workflow já roda).

## 6. Conformidade e jurídico (ver `conformidade.md`)
- [ ] Preencher os dados da empresa (`site/assets/js/empresa.js`): `php tools/check-company.php` lista o que falta.
- [ ] Revisão de um advogado nos Termos, na Privacidade e na página de Arrependimento.
- [ ] Verificação de idade: está **desligada** até existir um método real; decidir antes de lançar.
- [ ] Política de privacidade citar os logs com IP (cerca de 6 meses) e os consentimentos.
- [ ] No app: aviso de direitos autorais ao importar, tela Sobre com os dados da empresa, e excluir/exportar dados (dependem de rotas e textos do site).

## 7. App desktop
- [ ] Variáveis do app cadastradas (seção 3) e o release rodando a partir da `main` (um merge com `feat` ou `fix` publica o instalador e o AppImage).
- [ ] O instalador não tem assinatura de código: o Windows mostra aviso de "editor desconhecido". Decidir se vale comprar o certificado.
- [ ] Testar o instalador numa máquina limpa: abrir, entrar com o Google, ver o teste grátis e o plano.
- [ ] Decisão em aberto: mostrar, na conta, também o **total criado de cada item** (hoje só o do dia): contar dentro do app ou a partir da biblioteca (recomendação: a partir da biblioteca).
- [ ] `ai.tools` ainda não libera nada no app: decidir o que é ou tirar do plano.

## 8. Roteiro de verificação depois de lançar
1. Entrar com o Google no site e no app: aparece o teste grátis com 7 dias.
2. Gerar uma criação e confirmar a cota (1 de cada por dia) e o bloqueio de "uma de cada vez".
3. Assinar com um cartão **real** de valor baixo (ou com um código de 100%): o plano vira Pro e o app mostra a comemoração.
4. Em até 7 dias, usar "Desistir da compra": reembolso integral e volta ao teste.
5. Abrir o portal do cliente, cancelar e ver "Cancelada: vale até …".
6. Ver o log do webhook no Stripe com resposta 200 e os dados no Firestore (`users/…`).
