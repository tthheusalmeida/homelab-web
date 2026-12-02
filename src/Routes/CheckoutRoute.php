<?php
declare(strict_types=1);

namespace Homelab\Routes;

use Homelab\Compliance;
use Homelab\Entitlement;
use Homelab\Plans;
use Homelab\Request;
use Homelab\Response;
use Homelab\Route;
use Homelab\SiteLocale;
use Homelab\Signup;
use Homelab\Stripe;
use Homelab\UserRepository;

/** Cria a sessão de pagamento. Preço e usuário vêm do servidor, nunca do corpo da requisição. */
final class CheckoutRoute implements Route
{
    public function __construct(
        private UserRepository $users,
        private Entitlement $entitlement,
        private Plans $plans,
        private Stripe $stripe,
        private string $siteUrl,
        private Compliance $compliance,
        private bool $requireTermsConsent = false,
    ) {
    }

    public function method(): string { return 'POST'; }
    public function path(): string { return '/checkout'; }
    public function rateLimitPerMinute(): int { return 10; }
    public function requiresAuth(): bool { return true; }

    public function handle(Request $request, ?array $identity, int $now): Response
    {
        $user = $this->users->ensure($identity, $now, Signup::fromRequest($request));
        $blocker = $this->compliance->blocker($user);
        if ($blocker !== null) {
            return new Response(403, ['error' => $blocker]);
        }
        if ($this->entitlement->compute($user, $now)['plan'] === 'pro') {
            return new Response(409, ['error' => 'already_pro']);
        }
        $key = $identity['uid'];
        $locale = SiteLocale::fromRequest($request);
        $params = [
            'mode' => 'subscription',
            'line_items' => [['price' => $this->plans->activePriceId(Signup::currencyOf($user)), 'quantity' => 1]],
            'client_reference_id' => $key,
            'subscription_data' => ['metadata' => ['userKey' => $key] + $this->originMetadata($user)],
            'allow_promotion_codes' => 'true',
            'locale' => $locale->stripeLocale(),
            // Termos de renovação automática e de arrependimento ao lado do botão de pagar do Stripe.
            'custom_text' => ['submit' => ['message' => $locale->renewalNotice()]],
            'success_url' => $this->siteUrl . $locale->subscriptionPath() . '?status=ok',
            'cancel_url' => $this->siteUrl . $locale->subscriptionPath() . '?status=cancel',
        ];
        if (is_string($user['stripeCustomerId'] ?? null)) {
            $params['customer'] = $user['stripeCustomerId'];
        } else {
            $params['customer_email'] = $identity['email'];
        }
        if ($this->requireTermsConsent) {
            $params['consent_collection'] = ['terms_of_service' => 'required']; // exige a URL dos Termos no painel do Stripe
        }
        $session = $this->stripe->post('/checkout/sessions', $params);
        $url = $session['url'] ?? null;
        if (!is_string($url) || !str_starts_with($url, 'https://checkout.stripe.com/')) {
            throw new \RuntimeException('unexpected checkout url');
        }
        return new Response(200, ['url' => $url]);
    }

    /** Origem e moeda do cadastro vão junto para o Stripe, para a cobrança e os relatórios. @return array<string,string> */
    private function originMetadata(array $user): array
    {
        $meta = ['billingCurrency' => Signup::currencyOf($user)];
        foreach (['signupOrigin', 'signupRegion'] as $field) {
            if (is_string($user[$field] ?? null)) {
                $meta[$field] = $user[$field];
            }
        }
        return $meta;
    }
}
