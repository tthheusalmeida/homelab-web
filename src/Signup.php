<?php
declare(strict_types=1);

namespace Homelab;

/**
 * De onde a pessoa se cadastrou, lido dos cabeçalhos que as páginas mandam (X-Site-Lang e X-Site-Region).
 * Define a moeda de cobrança: no Brasil paga em real; em qualquer outro lugar, em dólar.
 * É gravado uma vez no Firestore (users/{uid}) e nunca muda: o Stripe não troca a moeda de um cliente.
 * Sem cabeçalho (ex.: chamada do app) não há dado, e nada é inventado.
 */
final class Signup
{
    public const BRL = 'brl';
    public const USD = 'usd';

    /** @return array<string,string> só os campos que vieram válidos: signupOrigin, signupRegion, billingCurrency */
    public static function fromRequest(Request $request): array
    {
        $out = [];
        $lang = $request->headers['x-site-lang'] ?? '';
        if ($lang === 'pt' || $lang === 'en') {
            $out['signupOrigin'] = $lang;
        }
        $region = $request->headers['x-site-region'] ?? '';
        if ($region === 'br' || $region === 'other') {
            $out['signupRegion'] = $region;
            $out['billingCurrency'] = $region === 'br' ? self::BRL : self::USD;
        }
        return $out;
    }

    /** Moeda gravada do usuário; real quando ainda não se sabe. @param array<string,mixed> $user */
    public static function currencyOf(array $user): string
    {
        return ($user['billingCurrency'] ?? null) === self::USD ? self::USD : self::BRL;
    }
}
