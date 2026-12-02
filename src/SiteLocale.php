<?php
declare(strict_types=1);

namespace Homelab;

/**
 * Idioma do site de quem chamou a API (corpo {"lang":"en"}): português (padrão, na raiz) ou inglês (em /en/).
 * Só decide o que muda para o visitante: idioma do Stripe, aviso do pagamento e para onde ele volta. Nunca preço nem usuário.
 */
final class SiteLocale
{
    private const NOTICE_PT = 'A assinatura renova automaticamente todo mês até você cancelar, pelo portal em /assinaturas. Você pode desistir em até 7 dias após a compra, sem justificar, com reembolso integral.';
    private const NOTICE_EN = 'The subscription renews automatically every month until you cancel, through the portal at /en/subscription. You can withdraw within 7 days of the purchase, with no reason needed, for a full refund.';

    private function __construct(private bool $english)
    {
    }

    public static function fromRequest(Request $request): self
    {
        return new self(($request->json()['lang'] ?? null) === 'en');
    }

    /** Código de idioma aceito pelo Stripe Checkout. */
    public function stripeLocale(): string
    {
        return $this->english ? 'en' : 'pt-BR';
    }

    /** Página de assinatura no idioma, onde o Stripe devolve a pessoa. */
    public function subscriptionPath(): string
    {
        return $this->english ? '/en/subscription/' : '/assinaturas/';
    }

    public function renewalNotice(): string
    {
        return $this->english ? self::NOTICE_EN : self::NOTICE_PT;
    }
}
