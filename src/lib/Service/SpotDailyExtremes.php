<?php
/**
 * Hacesoft GridSight – typová legenda proměnných (maďarská notace).
 * Historie: 2026-11-22 – přímý příjem oficiálních denních mezí SPOT z LINEA bez výpočtu.
 * s – řetězec nebo datum; n – číslo / unixový čas; b – logická hodnota;
 * a – pole, o – objekt, v – vstupní hodnota s proměnlivým typem.
 * Názvy polí LINEA API (today, minPrice atd.) jsou veřejný kontrakt a nepřejmenovávají se.
 */

declare(strict_types=1);

namespace OCA\HcGridSight\Service;

/** Zpracuje pouze již zveřejněná minima a maxima, bez výpočtu z hodinové řady. */
final class SpotDailyExtremes {
    /**
     * Vybere dnešní a zítřejší oficiální minimum a maximum z existující odpovědi LINEA.
     * Vstupy: `$status` – celý JSON `/api/v1/status`; `$now` – unixový čas pro určení dnů v Praze.
     * Výstup: seznam 0–2 řádků s datem, minimem a maximem v CZK/kWh; neúplné či chybné zdroje se vynechají.
     * Vedlejší účinky: žádné; nikdy neprochází `prices[]`, nesčítá a neprůměruje ceny.
     * @param array $status oficiální stav LINEA
     * @param ?int $now čas kontroly; null znamená aktuální čas
     * @return array seznam úplných oficiálních denních cenových mezí
     */
    public static function extract(array $status, ?int $now = null): array {
        $vSpot = $status['spot'] ?? null;
        if (!is_array($vSpot) || ($vSpot['available'] ?? false) !== true) {
            return [];
        }
        $nNow = $now ?? time();
        $oToday = (new \DateTimeImmutable('@' . $nNow))->setTimezone(new \DateTimeZone('Europe/Prague'));
        $sToday = $oToday->format('Y-m-d');
        $sTomorrow = $oToday->modify('+1 day')->format('Y-m-d');
        $aResult = [];
        foreach (['today' => $sToday, 'tomorrow' => $sTomorrow] as $sKey => $sExpectedDay) {
            $vDay = $vSpot[$sKey] ?? null;
            if (!is_array($vDay) || ($vDay['available'] ?? false) !== true
                || ($vDay['date'] ?? null) !== $sExpectedDay) {
                continue;
            }
            $vMinimum = $vDay['minPrice'] ?? null;
            $vMaximum = $vDay['maxPrice'] ?? null;
            if (!self::validPrice($vMinimum) || !self::validPrice($vMaximum)
                || $vMinimum > $vMaximum) {
                continue;
            }
            $aResult[] = ['day' => $sExpectedDay, 'minPrice' => $vMinimum, 'maxPrice' => $vMaximum];
        }
        return $aResult;
    }

    /**
     * Ověří, že LINEA poskytla skutečné konečné JSON číslo (nikoli null či text).
     * Vstupy: `$vPrice` – neověřená hodnota ceny z JSON.
     * Výstup: `bool` – true pro konečnou číselnou hodnotu včetně nuly a záporných cen.
     * Vedlejší účinky: žádné.
     * @param mixed $vPrice zdrojová hodnota SPOT ceny
     * @return bool platnost oficiální ceny
     */
    private static function validPrice(mixed $vPrice): bool {
        return (is_int($vPrice) || is_float($vPrice)) && is_finite((float)$vPrice)
            && abs((float)$vPrice) <= 1000000;
    }
}
