<?php
declare(strict_types=1);

// Idiomas: português na raiz (padrão) e inglês em /en/. As duas versões têm de andar juntas.
use Homelab\Compliance;

$siteDir = dirname(__DIR__) . '/site';
$read = static fn (string $rel): string => (string) file_get_contents($siteDir . '/' . $rel);

/** página em português => página em inglês */
$pairs = [
    'index.html' => 'en/index.html',
    'entrar/index.html' => 'en/login/index.html',
    'assinaturas/index.html' => 'en/subscription/index.html',
    'contato/index.html' => 'en/contact/index.html',
    'termos/index.html' => 'en/terms/index.html',
    'privacidade/index.html' => 'en/privacy/index.html',
    'arrependimento/index.html' => 'en/withdrawal/index.html',
];
$ptPath = static fn (string $rel): string => $rel === 'index.html' ? '/' : '/' . dirname($rel) . '/';
$enPath = static fn (string $rel): string => $rel === 'en/index.html' ? '/en/' : '/' . dirname($rel) . '/';

/** @return array<int,string> */
$ids = static function (string $html): array {
    preg_match_all('/\sid="([^"]+)"/', $html, $m);
    $out = array_values(array_unique($m[1]));
    sort($out);
    return $out;
};
/** @return array<int,string> scripts por nome de arquivo, na ordem */
$scripts = static function (string $html): array {
    preg_match_all('/<script[^>]*\ssrc="([^"]+)"/', $html, $m);
    return array_map(static fn (string $s): string => basename($s), $m[1]);
};

test('when listing the site, should have an English page for each Portuguese page', function () use ($pairs, $siteDir) {
    foreach ($pairs as $pt => $en) {
        ok(is_file("$siteDir/$pt") && is_file("$siteDir/$en"), "falta $en (par de $pt)");
    }
});
test('when comparing the two languages, should keep the same structure (ids and scripts) on every page', function () use ($pairs, $read, $ids, $scripts) {
    foreach ($pairs as $pt => $en) {
        eq($ids($read($pt)), $ids($read($en)), "ids diferentes entre $pt e $en (o JS depende deles)");
        $ptScripts = array_values(array_diff($scripts($read($pt)), ['lang-redirect.js']));
        eq($ptScripts, $scripts($read($en)), "scripts diferentes entre $pt e $en");
    }
});
test('when reading the English pages, should declare lang="en" and never lang="pt-BR" on the root', function () use ($pairs, $read) {
    foreach ($pairs as $pt => $en) {
        ok(str_contains($read($en), '<html lang="en">'), "$en sem lang=\"en\"");
        ok(str_contains($read($pt), '<html lang="pt-BR">'), "$pt sem lang=\"pt-BR\"");
    }
});
test('when reading the English pages, should link only to English pages, never back to the Portuguese ones', function () use ($pairs, $read) {
    $portuguese = '(entrar|assinaturas|contato|termos|privacidade|arrependimento)';
    foreach ($pairs as $en) {
        $html = preg_replace('/<a [^>]*data-lang="pt"[^>]*>/', '', $read($en)); // o link para o outro idioma é de propósito
        ok(!preg_match('#href="/' . $portuguese . '/#', $html), "$en leva a uma página em português");
        ok(!preg_match('#href="/\##', $html) && !preg_match('#href="/"#', (string) $html), "$en leva à landing em português");
        ok(!preg_match('#\s(src|href)="(?!https?:|/|\#|mailto:)#', $html), "$en tem caminho relativo (quebra dentro de /en/)");
    }
});
test('when reading each page, should offer a link to the other language that points at its twin', function () use ($pairs, $read, $ptPath, $enPath) {
    foreach ($pairs as $pt => $en) {
        ok(str_contains($read($pt), 'href="' . $enPath($en) . '" hreflang="en" lang="en" data-lang="en"'), "$pt sem link para " . $enPath($en));
        ok(str_contains($read($en), 'href="' . $ptPath($pt) . '" hreflang="pt-BR" lang="pt-BR" data-lang="pt"'), "$en sem link para " . $ptPath($pt));
    }
});
test('when reading the English pages, should load the language file before the other scripts', function () use ($pairs, $read, $scripts) {
    foreach ($pairs as $pt => $en) {
        foreach ([$pt, $en] as $rel) {
            $list = $scripts($read($rel));
            $pos = array_search('i18n.js', $list, true);
            ok($pos !== false, "$rel sem i18n.js");
            foreach (['main.js', 'consent.js', 'entrar.js', 'assinaturas.js', 'player.js', 'slider.js'] as $other) {
                $at = array_search($other, $list, true);
                ok($at === false || $at > $pos, "$rel: i18n.js precisa vir antes de $other");
            }
        }
    }
});
test('when reading the English pages, should keep the CSP of the Portuguese twin', function () use ($siteDir) {
    $dirs = ['entrar' => 'login', 'assinaturas' => 'subscription', 'contato' => 'contact', 'termos' => 'terms', 'privacidade' => 'privacy', 'arrependimento' => 'withdrawal'];
    foreach ($dirs as $pt => $en) {
        ok(is_file("$siteDir/en/$en/.htaccess"), "falta o .htaccess de /en/$en/");
        eq(file_get_contents("$siteDir/$pt/.htaccess"), file_get_contents("$siteDir/en/$en/.htaccess"), "CSP de /en/$en/ diferente da de /$pt/");
    }
});
test('when reading the legal pages in English, should carry the same version the API enforces', function () use ($read) {
    foreach (['en/terms', 'en/privacy', 'en/withdrawal'] as $page) {
        ok(str_contains($read("$page/index.html"), 'Version ' . Compliance::TERMS_VERSION), "/$page/ com versão diferente de Compliance::TERMS_VERSION");
    }
});
test('when reading the English withdrawal page, should state 7 days, full refund and art. 49', function () use ($read) {
    $html = $read('en/withdrawal/index.html');
    ok(str_contains($html, '7 days') && str_contains($html, 'full') && str_contains($html, 'art. 49'));
});
test('when reading the English checkout page, should show renewal and withdrawal terms next to the buy button', function () use ($read) {
    $html = $read('en/subscription/index.html');
    $button = strpos($html, 'id="subscribe"');
    $notice = strpos($html, 'id="checkout-terms"');
    $cardEnd = strpos($html, '</article>', (int) $button);
    ok($button !== false && $notice !== false && $notice > $button && $notice < $cardEnd, 'aviso dentro do mesmo cartão');
    $text = substr($html, (int) $notice, 900);
    foreach (['automatic renewal', 'cancel', '7 days', 'full refund'] as $needle) {
        ok(stripos($text, $needle) !== false, "aviso do checkout sem '$needle'");
    }
    ok(str_contains($html, 'id="withdraw-btn"'));
});
test('when reading the English sign-in page, should keep the terms box unchecked', function () use ($read) {
    $html = $read('en/login/index.html');
    ok(str_contains($html, 'id="terms-check"') && !preg_match('/id="terms-check"[^>]*\schecked/', $html));
});

// ───────── Textos dos scripts ─────────
test('when a script wraps text in t("..."), should have an English translation for it', function () use ($siteDir, $read) {
    $dict = $read('assets/js/i18n.js');
    $files = ['assets/js/consent.js', 'assets/js/entrar.js', 'assets/js/assinaturas.js', 'player.js', 'slider.js'];
    $found = 0;
    foreach ($files as $rel) {
        preg_match_all('/\bt\(("(?:[^"\\\\]|\\\\.)*")/', $read($rel), $m);
        foreach ($m[1] as $literal) {
            $found++;
            ok(str_contains($dict, "    $literal: \""), "$rel: sem tradução em i18n.js para $literal");
        }
    }
    ok($found > 60, 'esperava dezenas de textos traduzidos');
});
test('when the scripts load assets, should use absolute paths so they work inside /en/', function () use ($siteDir, $read) {
    foreach (['player.js', 'recursos.js', 'boot3d.js'] as $rel) {
        ok(!preg_match('#"assets/#', $read($rel)), "$rel usa caminho relativo para assets/");
    }
    ok(str_contains($read('boot3d.js'), '"/scene.js"'), 'boot3d.js precisa carregar /scene.js');
});
test('when the account scripts redirect, should resolve the page through the language helper', function () use ($read) {
    ok(str_contains($read('assets/js/entrar.js'), 'path("subscription")'), 'entrar.js volta para a assinatura no idioma certo');
    $js = $read('assets/js/assinaturas.js');
    ok(str_contains($js, 'path("login")') && str_contains($js, 'path("home")'), 'assinaturas.js usa i18n.path');
    ok(str_contains($js, 'lang: window.i18n.lang'), 'assinaturas.js avisa a API do idioma');
});

// ───────── Redirecionamento por região ─────────
test('when reading the redirect script, should send only non-Brazil visitors from / to /en/ and respect a saved choice', function () use ($read) {
    $js = $read('assets/js/lang-redirect.js');
    ok(str_contains($js, 'America\\/(Sao_Paulo'), 'região pelo fuso horário do Brasil');
    ok(str_contains($js, 'homelab.lang'), 'lembra a escolha manual');
    ok(str_contains($js, 'path !== "/"'), 'só age na landing');
    ok(!preg_match('/fetch\(|XMLHttpRequest|https?:\/\//', preg_replace('#/\*.*?\*/#s', '', $js)), 'sem consulta de IP nem serviço externo');
    ok(str_contains($js, 'bot|crawl'), 'robôs de busca não são redirecionados');
});
test('when reading the Portuguese landing, should run the redirect before the page paints; the English one must not', function () use ($read) {
    $pt = $read('index.html');
    ok(str_contains($pt, 'lang-redirect.js'), 'landing em português sem o redirecionamento');
    ok(strpos($pt, 'lang-redirect.js') < strpos($pt, 'assets/css/fonts.css'), 'redirecionamento antes das folhas de estilo');
    ok(!str_contains($read('en/index.html'), 'lang-redirect.js'), 'a landing em inglês não pode redirecionar');
});

// ───────── API: o Stripe fala o idioma do site ─────────
$call = static fn (array $app, $request, int $now = NOW) => $app['router']->dispatch($request, $now);
$lastForm = static function (array $app): array {
    parse_str($app['http']->calls[array_key_last($app['http']->calls)]['body'], $form);
    return $form;
};
test('when the checkout is asked from the English site, should use the English Stripe page and come back to /en/subscription/', function () use ($call, $lastForm) {
    $app = makeApp();
    withTerms($app);
    $app['http']->reply('api.stripe.com/v1/checkout/sessions', 200, ['url' => 'https://checkout.stripe.com/c/pay/cs_1']);
    eq(200, $call($app, authed('POST', '/checkout', 'ana@example.com', '{"lang":"en"}'))->status);
    $form = $lastForm($app);
    eq('en', $form['locale']);
    ok(str_ends_with($form['success_url'], '/en/subscription/?status=ok'));
    ok(str_ends_with($form['cancel_url'], '/en/subscription/?status=cancel'));
    ok(str_contains($form['custom_text']['submit']['message'], 'renews automatically') && str_contains($form['custom_text']['submit']['message'], '7 days'));
});
test('when the checkout has no language or an unknown one, should stay in Portuguese', function () use ($call, $lastForm) {
    foreach (['', '{}', '{"lang":"fr"}', '{"lang":["en"]}'] as $body) {
        $app = makeApp();
        withTerms($app);
        $app['http']->reply('api.stripe.com/v1/checkout/sessions', 200, ['url' => 'https://checkout.stripe.com/c/pay/cs_1']);
        eq(200, $call($app, authed('POST', '/checkout', 'ana@example.com', $body))->status);
        $form = $lastForm($app);
        eq('pt-BR', $form['locale'], "corpo: $body");
        ok(str_ends_with($form['success_url'], '/assinaturas/?status=ok'));
    }
});
test('when the portal is opened from the English site, should return to /en/subscription/', function () use ($call, $lastForm) {
    $app = makeApp();
    withTerms($app);
    $app['router']->dispatch(authed('GET', '/me'), NOW);
    $app['router']->dispatch(stripeWebhook(subscriptionEvent('customer.subscription.created', 'ana@example.com', PRICE_NEW)), NOW);
    $app['http']->on('billing_portal/sessions', fn () => ['status' => 200, 'body' => '{"url":"https://billing.stripe.com/p/session/x"}']);
    eq(200, $call($app, authed('POST', '/portal', 'ana@example.com', '{"lang":"en"}'))->status);
    ok(str_ends_with($lastForm($app)['return_url'], '/en/subscription/'));
    eq(200, $call($app, authed('POST', '/portal'))->status);
    ok(str_ends_with($lastForm($app)['return_url'], '/assinaturas/'));
});

// ───────── Origem do cadastro (pt/en), para cobrança ─────────
$withLang = static function (string $method, string $path, string $lang, string $body = '') {
    return req($method, $path, ['Authorization' => 'Bearer ' . firebaseToken('ana@example.com'), 'X-Site-Lang' => $lang], $body);
};
test('when a user first signs in from the English site, should record signupOrigin=en and never overwrite it', function () use ($call, $withLang) {
    $app = makeApp();
    eq(200, $call($app, $withLang('GET', '/me', 'en'))->status);
    eq('en', $app['store']->get('users/' . userKey())['data']['signupOrigin']);
    $call($app, $withLang('GET', '/me', 'pt'));
    eq('en', $app['store']->get('users/' . userKey())['data']['signupOrigin'], 'a origem do primeiro cadastro não muda');
});
test('when a user first signs in from the Portuguese site, should record signupOrigin=pt', function () use ($call, $withLang) {
    $app = makeApp();
    $call($app, $withLang('GET', '/me', 'pt'));
    eq('pt', $app['store']->get('users/' . userKey())['data']['signupOrigin']);
});
test('when the header is missing or invalid, should not invent an origin; a later valid one fills it once', function () use ($call, $withLang) {
    $app = makeApp();
    $call($app, authed('GET', '/me'));
    ok(!isset($app['store']->get('users/' . userKey())['data']['signupOrigin']), 'chamada do app não tem origem');
    $call($app, $withLang('GET', '/me', 'fr'));
    ok(!isset($app['store']->get('users/' . userKey())['data']['signupOrigin']), 'valor inválido é ignorado');
    $call($app, $withLang('GET', '/me', 'en'));
    eq('en', $app['store']->get('users/' . userKey())['data']['signupOrigin']);
});
test('when the checkout is created, should send the signup origin to Stripe as subscription metadata', function () use ($call, $withLang, $lastForm) {
    $app = makeApp();
    withTerms($app);
    $call($app, $withLang('GET', '/me', 'en'));
    $app['http']->reply('api.stripe.com/v1/checkout/sessions', 200, ['url' => 'https://checkout.stripe.com/c/pay/cs_1']);
    eq(200, $call($app, $withLang('POST', '/checkout', 'en', '{"lang":"en"}'))->status);
    $form = $lastForm($app);
    eq('en', $form['subscription_data']['metadata']['signupOrigin']);
    ok(isset($form['subscription_data']['metadata']['userKey']));
});
test('when the account script calls the API, should send the site language header', function () use ($read) {
    ok(str_contains($read('assets/js/account.js'), '"X-Site-Lang"'));
});

// ───────── Moeda de cobrança: real no Brasil, dólar fora ─────────
const PRICE_USD = 'price_usd';
$withRegion = static function (string $method, string $path, string $region, string $body = '') {
    return req($method, $path, ['Authorization' => 'Bearer ' . firebaseToken('ana@example.com'), 'X-Site-Lang' => 'en', 'X-Site-Region' => $region], $body);
};
$stored = static fn (array $app): array => $app['store']->get('users/' . userKey())['data'];
test('when the first sign-in comes from Brazil, should save region br and billingCurrency brl in the database', function () use ($call, $withRegion, $stored) {
    $app = makeApp();
    $call($app, $withRegion('GET', '/me', 'br'));
    eq('br', $stored($app)['signupRegion']);
    eq('brl', $stored($app)['billingCurrency']);
});
test('when the first sign-in comes from anywhere else, should save region other and billingCurrency usd', function () use ($call, $withRegion, $stored) {
    $app = makeApp();
    $r = $call($app, $withRegion('GET', '/me', 'other'));
    eq('other', $stored($app)['signupRegion']);
    eq('usd', $stored($app)['billingCurrency']);
    eq('usd', $r->body['billingCurrency'], '/me informa a moeda ao site');
});
test('when the user signs in again from another region, should keep the first currency', function () use ($call, $withRegion, $stored) {
    $app = makeApp();
    $call($app, $withRegion('GET', '/me', 'br'));
    $call($app, $withRegion('GET', '/me', 'other'));
    eq('brl', $stored($app)['billingCurrency']);
    eq('br', $stored($app)['signupRegion']);
});
test('when the region is missing or invalid, should save no currency and bill in real by default', function () use ($call, $withLang, $stored) {
    $app = makeApp();
    $r = $call($app, $withLang('GET', '/me', 'en'));
    ok(!isset($stored($app)['billingCurrency']));
    eq('brl', $r->body['billingCurrency']);
    $call($app, req('GET', '/me', ['Authorization' => 'Bearer ' . firebaseToken('ana@example.com'), 'X-Site-Region' => 'mars']));
    ok(!isset($stored($app)['billingCurrency']));
});
test('when a foreign user checks out and a dollar price exists, should send the dollar price to Stripe', function () use ($call, $withRegion, $lastForm) {
    $app = makeApp(null, ['stripe' => ['proPriceActiveUsd' => PRICE_USD]]);
    withTerms($app);
    $call($app, $withRegion('GET', '/me', 'other'));
    $app['http']->reply('api.stripe.com/v1/checkout/sessions', 200, ['url' => 'https://checkout.stripe.com/c/pay/cs_1']);
    eq(200, $call($app, $withRegion('POST', '/checkout', 'other', '{"lang":"en"}'))->status);
    $form = $lastForm($app);
    eq(PRICE_USD, $form['line_items'][0]['price']);
    eq('usd', $form['subscription_data']['metadata']['billingCurrency']);
    eq('other', $form['subscription_data']['metadata']['signupRegion']);
});
test('when a Brazilian user checks out, should send the real price even if a dollar price exists', function () use ($call, $withRegion, $lastForm) {
    $app = makeApp(null, ['stripe' => ['proPriceActiveUsd' => PRICE_USD]]);
    withTerms($app);
    $call($app, $withRegion('GET', '/me', 'br'));
    $app['http']->reply('api.stripe.com/v1/checkout/sessions', 200, ['url' => 'https://checkout.stripe.com/c/pay/cs_1']);
    $call($app, $withRegion('POST', '/checkout', 'br', '{}'));
    eq(PRICE_NEW, $lastForm($app)['line_items'][0]['price']);
});
test('when no dollar price is configured, should bill a foreign user in real instead of failing', function () use ($call, $withRegion, $lastForm) {
    $app = makeApp();
    withTerms($app);
    $call($app, $withRegion('GET', '/me', 'other'));
    $app['http']->reply('api.stripe.com/v1/checkout/sessions', 200, ['url' => 'https://checkout.stripe.com/c/pay/cs_1']);
    eq(200, $call($app, $withRegion('POST', '/checkout', 'other', '{}'))->status);
    eq(PRICE_NEW, $lastForm($app)['line_items'][0]['price']);
});
test('when a subscription arrives on the dollar price, should count as Pro', function () use ($call, $withRegion) {
    $app = makeApp(null, ['stripe' => ['proPriceActiveUsd' => PRICE_USD]]);
    $call($app, $withRegion('GET', '/me', 'other'));
    $app['router']->dispatch(stripeWebhook(subscriptionEvent('customer.subscription.created', 'ana@example.com', PRICE_USD)), NOW);
    eq('pro', $call($app, $withRegion('GET', '/me', 'other'))->body['plan']);
});
test('when asking for plans, should return the real price and the dollar price', function () use ($call) {
    $app = makeApp(null, ['stripe' => ['proPriceActiveUsd' => PRICE_USD]]);
    $app['http']->on('api.stripe.com/v1/prices/' . PRICE_USD, fn () => ['status' => 200, 'body' => '{"unit_amount":599,"currency":"usd","recurring":{"interval":"month"}}']);
    $app['http']->on('api.stripe.com/v1/prices/' . PRICE_NEW, fn () => ['status' => 200, 'body' => '{"unit_amount":2990,"currency":"brl","recurring":{"interval":"month"}}']);
    $r = $call($app, req('GET', '/plans'));
    eq(2990, $r->body['pro']['amount']);
    eq('usd', $r->body['proUsd']['currency']);
});
test('when the pages call the API, should send the region and keep both region rules in sync', function () use ($read) {
    ok(str_contains($read('assets/js/account.js'), '"X-Site-Region"'));
    preg_match('/var BRAZIL = (\/\^America[^;]+);/', $read('assets/js/i18n.js'), $a);
    preg_match('/var BRAZIL = (\/\^America[^;]+);/', $read('assets/js/lang-redirect.js'), $b);
    ok(isset($a[1], $b[1]) && $a[1] === $b[1], 'i18n.js e lang-redirect.js precisam da mesma lista de fusos do Brasil');
});
