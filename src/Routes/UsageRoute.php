<?php
declare(strict_types=1);

namespace Homelab\Routes;

use Homelab\Compliance;
use Homelab\Entitlement;
use Homelab\Plans;
use Homelab\Request;
use Homelab\Response;
use Homelab\Route;
use Homelab\UsageQuota;
use Homelab\UserRepository;

/**
 * Reserva 1 criação do dia, do recurso pedido (contada no servidor: gerar com limite exige internet). Devolve o `reservation` que o app
 * confirma em /usage/complete quando o pipeline termina ou devolve em /usage/release se ele falha. 429 se a cota do
 * recurso no dia acabou; 409 se já há uma criação em andamento.
 */
final class UsageRoute implements Route
{
    public function __construct(private UserRepository $users, private UsageQuota $quota, private Entitlement $entitlement, private Plans $plans, private Compliance $compliance)
    {
    }

    public function method(): string { return 'POST'; }
    public function path(): string { return '/usage'; }
    public function rateLimitPerMinute(): int { return 60; }
    public function requiresAuth(): bool { return true; }

    public function handle(Request $request, ?array $identity, int $now): Response
    {
        $feature = $request->json()['feature'] ?? null;
        if (!is_string($feature) || !in_array($feature, Plans::DAILY_FEATURES, true)) {
            return new Response(400, ['error' => 'invalid_feature']);
        }
        $user = $this->users->ensure($identity, $now);
        $blocker = $this->compliance->blocker($user);
        if ($blocker !== null) {
            return new Response(403, ['error' => $blocker]);
        }
        $ent = $this->entitlement->compute($user, $now);
        if ($ent['plan'] === 'expired') {
            return new Response(403, ['error' => 'plan_expired']);
        }
        $result = $this->quota->reserve($identity['uid'], $feature, $this->plans->dailyLimit($ent['plan']), $now);
        if ($result['allowed']) {
            return new Response(200, ['reservation' => $result['reservation'], 'used' => $result['used'], 'limit' => $result['limit']]);
        }
        return new Response($result['reason'] === 'job_in_progress' ? 409 : 429, ['error' => $result['reason'], 'used' => $result['used'], 'limit' => $result['limit']]);
    }
}
