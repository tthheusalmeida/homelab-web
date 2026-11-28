<?php
declare(strict_types=1);

namespace Homelab\Routes;

use Homelab\Request;
use Homelab\Response;
use Homelab\Route;
use Homelab\UsageQuota;

/**
 * Fecha uma reserva de /usage: `complete` confirma a criação (fica contada) e `release` devolve a cota do dia
 * (o pipeline falhou ou foi cancelado). Idempotente: repetir não muda nada. Só a reserva do próprio usuário vale.
 */
final class UsageCloseRoute implements Route
{
    public function __construct(private UsageQuota $quota, private string $path, private bool $refund)
    {
    }

    public function method(): string { return 'POST'; }
    public function path(): string { return $this->path; }
    public function rateLimitPerMinute(): int { return 60; }
    public function requiresAuth(): bool { return true; }

    public function handle(Request $request, ?array $identity, int $now): Response
    {
        $reservation = $request->json()['reservation'] ?? null;
        if (!is_string($reservation) || $reservation === '') {
            return new Response(400, ['error' => 'invalid_reservation']);
        }
        $key = $identity['uid'];
        $closed = $this->refund ? $this->quota->release($key, $reservation) : $this->quota->complete($key, $reservation);
        return new Response(200, ['closed' => $closed]);
    }
}
