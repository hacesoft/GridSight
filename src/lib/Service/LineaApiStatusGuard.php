<?php

/**
 * Hacesoft GridSight – typová legenda proměnných a kontrola kontraktu/čerstvosti LINEA.
 * Historie: 2026-12-16 – jednotné předpoklady pro LIVE i historický sběrač.
 * Maďarská notace: a – pole; n – číslo; s – řetězec.
 */

declare(strict_types=1);

namespace OCA\HcGridSight\Service;

use RuntimeException;

final class LineaApiStatusGuard {
    private const EXPECTED_SCHEMA = 1;
    private const MAX_MEASUREMENT_AGE_MS = 45000;

    //** -------------------------------------------------------------------
    /**
     * Ověří původ, verzi schématu a pouze-čtecí kontrakt LINEA.
     * Vstupy: $aStatus (array) – dekódovaná odpověď /api/v1/status.
     * Výstup: void; při nekompatibilním rozhraní vyhodí RuntimeException.
     * Vedlejší účinky: žádné.
     * @param array $aStatus Strukturovaná odpověď LINEA.
     * @return void
     */
    public static function requireCompatible(array $aStatus): void {
        $aApi = $aStatus['api'] ?? null;
        if (!is_array($aApi)
            || ($aApi['name'] ?? null) !== 'LINEA API'
            || ($aApi['readOnly'] ?? null) !== true
            || ($aApi['schema'] ?? null) === null
            || !is_numeric($aApi['schema'])
            || (string)$aApi['schema'] !== (string)self::EXPECTED_SCHEMA) {
            throw new RuntimeException('LINEA API contract is incompatible');
        }
    }

    //** -------------------------------------------------------------------
    /**
     * Odmítne nedostupná nebo zastaralá měření před zápisem do historie.
     * Vstupy: $aStatus (array) – již validovaný aktuální stav LINEA.
     * Výstup: void; při stale, neznámém stáří nebo nedostupné energii vyhodí LineaApiStaleException.
     * Vedlejší účinky: žádné; nepozměňuje odpověď ani čítače.
     * @param array $aStatus Stav LINEA se system.ageMs, system.stale a energy.available.
     * @return void
     */
    public static function requireFreshMeasurement(array $aStatus): void {
        self::requireCompatible($aStatus);
        $aSystem = $aStatus['system'] ?? [];
        $aEnergy = $aStatus['energy'] ?? [];
        $nAgeMs = $aSystem['ageMs'] ?? null;
        if (!is_array($aSystem) || !is_array($aEnergy)
            || ($aSystem['stale'] ?? true) !== false
            || ($aEnergy['available'] ?? false) !== true
            || !is_numeric($nAgeMs) || !is_finite((float)$nAgeMs)
            || (float)$nAgeMs < 0 || (float)$nAgeMs > self::MAX_MEASUREMENT_AGE_MS) {
            throw new LineaApiStaleException('LINEA measurement is stale or unavailable');
        }
    }
}
