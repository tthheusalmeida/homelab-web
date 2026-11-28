<?php
declare(strict_types=1);

namespace Homelab;

use Homelab\Store\DocumentStore;

/**
 * Cota diária de criações: usage/{chave}_{dia}. O dia vira à meia-noite de São Paulo.
 *
 * A cota é **por recurso** (no trial, 1 de cada: resumo, infográfico, mapa mental, transcrição e resumo de vídeo) e funciona como reserva: o app reserva ao começar,
 * confirma quando o pipeline termina e devolve se ele falhar (o usuário tenta de novo sem perder o dia).
 * Enquanto há uma reserva aberta nenhuma outra começa, então não dá para rodar dois jobs e furar o limite.
 * Reserva que ninguém confirma nem devolve (app fechado no meio) expira sozinha.
 */
final class UsageQuota
{
    private const RETRIES = 4;
    /** Depois disto uma reserva esquecida deixa de travar novas criações. */
    public const RESERVATION_TTL_SECONDS = 7200;

    public function __construct(private DocumentStore $store)
    {
    }

    public static function dayKey(int $now): string
    {
        return (new \DateTimeImmutable('@' . $now))->setTimezone(new \DateTimeZone('America/Sao_Paulo'))->format('Ymd');
    }

    /**
     * Reserva 1 criação. `$limit` null = sem limite (nada trava).
     * @return array{allowed:bool,reason:?string,reservation:?string,used:int,limit:?int}
     */
    public function reserve(string $key, string $feature, ?int $limit, int $now): array
    {
        $day = self::dayKey($now);
        $path = $this->path($key, $day);
        for ($i = 0; $i < self::RETRIES; $i++) {
            $doc = $this->store->get($path);
            $counts = $this->counts($doc);
            $pending = $this->livePending($doc, $now);
            $used = $counts[$feature] ?? 0;
            if ($limit !== null && $pending !== []) {
                return ['allowed' => false, 'reason' => 'job_in_progress', 'reservation' => null, 'used' => $used, 'limit' => $limit];
            }
            if ($limit !== null && $used >= $limit) {
                return ['allowed' => false, 'reason' => 'quota_exceeded', 'reservation' => null, 'used' => $used, 'limit' => $limit];
            }
            $id = $day . '.' . bin2hex(random_bytes(8));
            $counts[$feature] = ($counts[$feature] ?? 0) + 1;
            $pending[$id] = ['feature' => $feature, 'at' => $now];
            if ($this->write($path, $doc, ['counts' => $counts, 'pending' => $pending, 'day' => $day])) {
                return ['allowed' => true, 'reason' => null, 'reservation' => $id, 'used' => $used + 1, 'limit' => $limit];
            }
        }
        throw new \RuntimeException('could not reserve quota');
    }

    /** O pipeline terminou: a criação fica contada e a reserva deixa de travar. */
    public function complete(string $key, string $reservation): bool
    {
        return $this->close($key, $reservation, false);
    }

    /** O pipeline falhou ou foi cancelado: devolve a criação ao dia. */
    public function release(string $key, string $reservation): bool
    {
        return $this->close($key, $reservation, true);
    }

    /** @return array{used:int,byFeature:array<string,int>,inProgress:bool} */
    public function usageToday(string $key, int $now): array
    {
        $doc = $this->store->get($this->path($key, self::dayKey($now)));
        $counts = $this->counts($doc);
        $byFeature = [];
        foreach (Plans::DAILY_FEATURES as $feature) {
            $byFeature[$feature] = $counts[$feature] ?? 0;
        }
        return ['used' => array_sum($byFeature), 'byFeature' => $byFeature, 'inProgress' => $this->livePending($doc, $now) !== []];
    }

    private function close(string $key, string $reservation, bool $refund): bool
    {
        if (!preg_match('/^(\d{8})\.[0-9a-f]{16}$/', $reservation, $m)) {
            return false;
        }
        $path = $this->path($key, $m[1]);
        for ($i = 0; $i < self::RETRIES; $i++) {
            $doc = $this->store->get($path);
            $pending = $this->pending($doc);
            if (!isset($pending[$reservation])) {
                return false; // já fechada: nada a fazer (idempotente)
            }
            $counts = $this->counts($doc);
            if ($refund) {
                $feature = (string) ($pending[$reservation]['feature'] ?? '');
                $counts[$feature] = max(0, ($counts[$feature] ?? 0) - 1);
            }
            unset($pending[$reservation]);
            if ($this->write($path, $doc, ['counts' => $counts, 'pending' => $pending])) {
                return true;
            }
        }
        throw new \RuntimeException('could not close reservation');
    }

    private function path(string $key, string $day): string
    {
        return 'usage/' . $key . '_' . $day;
    }

    /** @param array{data:array<string,mixed>,version:string}|null $doc @param array<string,mixed> $data */
    private function write(string $path, ?array $doc, array $data): bool
    {
        return $doc === null ? $this->store->create($path, $data) : $this->store->merge($path, $data, $doc['version']);
    }

    /** @param array{data:array<string,mixed>,version:string}|null $doc @return array<string,int> */
    private function counts(?array $doc): array
    {
        $counts = $doc['data']['counts'] ?? [];
        return is_array($counts) ? array_map('intval', $counts) : [];
    }

    /** @param array{data:array<string,mixed>,version:string}|null $doc @return array<string,array<string,mixed>> */
    private function pending(?array $doc): array
    {
        $pending = $doc['data']['pending'] ?? [];
        return is_array($pending) ? $pending : [];
    }

    /** Reservas abertas que ainda não expiraram. @param array{data:array<string,mixed>,version:string}|null $doc @return array<string,array<string,mixed>> */
    private function livePending(?array $doc, int $now): array
    {
        return array_filter($this->pending($doc), static fn ($p) => is_array($p) && $now - (int) ($p['at'] ?? 0) < self::RESERVATION_TTL_SECONDS);
    }
}
