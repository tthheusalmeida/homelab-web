# Idiomas

O CognIA Web tem duas versões. O nome da marca é o mesmo nas duas.

| | Português (padrão) | Inglês |
|---|---|---|
| Landing | `/` | `/en/` |
| Login | `/entrar/` | `/en/login/` |
| Assinatura | `/assinaturas/` | `/en/subscription/` |
| Contato | `/contato/` | `/en/contact/` |
| Termos | `/termos/` | `/en/terms/` |
| Privacidade e cookies | `/privacidade/` | `/en/privacy/` |
| Arrependimento | `/arrependimento/` | `/en/withdrawal/` |

## Quem vê qual

Só a landing em português (`/`) decide, na primeira visita, em `assets/js/lang-redirect.js`:

1. Se a pessoa já escolheu (link **English** / **Português**, guardado em `localStorage` como `homelab.lang`), vale a escolha.
2. Senão, o **fuso horário** do navegador: fusos do Brasil ficam em português; qualquer outro vai para `/en/`. Sem fuso disponível, vale o idioma `pt-BR`.

Não consulta IP nem serviço externo (nada sai do aparelho, e não precisa de aviso no banner de cookies). Robôs de busca não são redirecionados. Links profundos (`/termos/`, `/entrar/?app=1...`) nunca redirecionam: o app desktop continua abrindo `/entrar/` e a pessoa pode trocar de idioma no rodapé (a busca `?next=...` e o `#âncora` vão junto).

Se um dia o site ficar atrás da Cloudflare, dá para trocar a detecção por país real (cabeçalho `CF-IPCountry`) sem mexer nas páginas.

## Como é feito

- Cada página em inglês é uma cópia traduzida da portuguesa, com **os mesmos `id` e os mesmos scripts** (os JS dependem deles). `tests/i18n.test.php` confere isso, os links cruzados, o CSP (`.htaccess` igual ao da gêmea) e que nada em `/en/` aponta para uma página em português.
- Os caminhos em `/en/` são absolutos (`/assets/...`), senão quebram.
- Textos dentro de scripts: escreva em português em `t("...")` e ponha a tradução em `assets/js/i18n.js` (`window.i18n`). Sem tradução o teste falha. `i18n.path("login")` devolve a página no idioma certo; `i18n.locale` serve para datas e moeda.
- A API recebe `{"lang":"en"}` em `/checkout` e `/portal` (`src/SiteLocale.php`): idioma do Stripe Checkout, aviso ao lado do botão de pagar e a página para onde o Stripe devolve a pessoa. Preço e usuário continuam vindo do servidor.

## Ao mudar um texto

Mude a página portuguesa **e** a inglesa. Texto jurídico (termos, privacidade, arrependimento) segue a lei brasileira nas duas versões (CDC art. 49, LGPD, Marco Civil); a tradução em inglês não foi revisada por advogado.

## Pendente

- `hreflang` e `og:url` absolutos, quando houver domínio (o Google exige URL completa).
- Moeda: o Pro é cobrado em reais (R$) também em `/en/`. Preço em USD exige um preço a mais no Stripe e uma regra na API.
- `og:image` com o texto em inglês (hoje é a mesma imagem).
