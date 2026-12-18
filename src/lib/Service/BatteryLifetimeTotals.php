<?php
/**
 * Hacesoft GridSight – typová legenda proměnných (maďarská notace).
 * Účel: bateriový součet nad uloženou historií.
 * Historie: 2026-11-22 – zavedení typové legendy a českých kontraktů.
 * Historie: 2026-11-23 – trvalý součet z historických bloků bez dvojího započítání.
 * Historie: 2026-11-23 – validace účinnosti v intervalu 0–100 % (jinak null).
 * Legenda: n = číslo, b = logická hodnota, a = pole, v = smíšený vstup, s = řetězec.
 * Výjimky: názvy veřejných API/DB polí jsou neměnné kvůli kompatibilitě.
 */
declare(strict_types=1);
namespace OCA\HcGridSight\Service;

final class BatteryLifetimeTotals {
    /**
     * Vrátí energetickou účinnost z trvalých čítačů v mWh.
     * Vstupy: `$nChargedMwh` – energie nabitá od prvního měření;
     * `$nDischargedMwh` – energie vybitá za stejné období.
     * Výstup: procentní poměr vybito/nabito, nebo null při nulovém nabití,
     * záporných datech či výsledku přesahujícím 100 %.
     * Vedlejší účinky: žádné; trvalé hodnoty se neupravují ani nezaokrouhlují.
     * @param int $nChargedMwh celková nabitá energie v mWh
     * @param int $nDischargedMwh celková vybitá energie v mWh
     * @return ?float účinnost 0–100 %, jinak null
     */
    public static function efficiencyPct(int $nChargedMwh, int $nDischargedMwh): ?float {
        if ($nChargedMwh <= 0 || $nDischargedMwh < 0 || $nDischargedMwh > $nChargedMwh) return null;
        return ($nDischargedMwh / $nChargedMwh) * 100.0;
    }
    /**
     * Sčítá uloženou nabitou a vybitou energii s prioritou denních agregátů.
     * Vstupy: `$rows` – historické řádky seřazené resolution DESC, ts ASC, s energií v mWh.
     * Výstup: `array` – číselné součty v kWh, první/poslední čas a příznak dostupnosti.
     * Vedlejší účinky: žádné, databázi nemění.
     * @param iterable<array<string,mixed>> $rows proud historických řádků z databáze
     * @return array<string,mixed> přehled záznamů od začátku uchované historie GridSight
     */
    public static function summarize(iterable $rows): array {
        $aResolutions = [86400, 3600, 900, 300];
        $aCovered = [86400=>[], 3600=>[], 900=>[], 300=>[]];
        $nChargedMwh = 0;
        $nDischargedMwh = 0;
        $nFromTs = null;
        $nToTs = null;
        $nRows = 0;
        $nSamples = 0;
        foreach ($rows as $vRow) {
            $nResolution = (int)($vRow['resolution'] ?? 0);
            $nTimestamp = (int)($vRow['ts'] ?? -1);
            if (!isset($aCovered[$nResolution]) || $nTimestamp < 0) continue;
            // Nezapočítávej detailní blok, pokud je už zahrnutý ve vyšší agregaci.
            $bCovered = false;
            foreach ($aResolutions as $nParentResolution) {
                if ($nParentResolution <= $nResolution) break;
                $nParentTs = intdiv($nTimestamp, $nParentResolution) * $nParentResolution;
                if (isset($aCovered[$nParentResolution][$nParentTs])) {
                    $bCovered = true;
                    break;
                }
            }
            if ($bCovered || isset($aCovered[$nResolution][$nTimestamp])) continue;
            if ((int)($vRow['sample_count'] ?? 0) <= 0) continue;
            $aCovered[$nResolution][$nTimestamp] = true;
            $nChargedMwh += max(0, (int)($vRow['batt_charge_mwh'] ?? 0));
            $nDischargedMwh += max(0, (int)($vRow['batt_discharge_mwh'] ?? 0));
            $nFromTs = $nFromTs === null ? $nTimestamp : min($nFromTs, $nTimestamp);
            $nEndTs = $nTimestamp + $nResolution;
            $nToTs = $nToTs === null ? $nEndTs : max($nToTs, $nEndTs);
            $nSamples += max(0, (int)($vRow['sample_count'] ?? 0));
            $nRows++;
        }
        return [
            'hasData' => $nRows > 0,
            'chargedKWh' => $nRows > 0 ? $nChargedMwh / 1000000 : null,
            'dischargedKWh' => $nRows > 0 ? $nDischargedMwh / 1000000 : null,
            'balanceKWh' => $nRows > 0 ? ($nChargedMwh - $nDischargedMwh) / 1000000 : null,
            'samples' => $nSamples,
            'fromTs' => $nFromTs,
            'toTs' => $nToTs,
            'source' => 'gridsight_history',
        ];
    }
}
