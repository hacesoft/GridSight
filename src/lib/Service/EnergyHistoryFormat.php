<?php
/**
 * GridSight – kontrola a výpočty denního formátu HEHF.
 * typová legenda proměnných: s = text, n = číslo, a = pole, o = objekt.
 * Historie: 2026-12-27 – import Victron VRM a zachování neznámých toků.
 */
declare(strict_types=1);

namespace OCA\HcGridSight\Service;

final class EnergyHistoryFormat {
    public const FIELDS = ['Gc','Gb','Pb','Pc','Bc','Pg','Bg','kwh'];
    public const MAX_BYTES = 10485760;
    public const MAX_DAYS = 20000;
    public const LINEA_COLUMNS = [
        'pv'=>'pv_mwh', 'house'=>'house_mwh', 'import'=>'grid_import_mwh',
        'export'=>'grid_export_mwh', 'charge'=>'batt_charge_mwh', 'discharge'=>'batt_discharge_mwh',
    ];
    public const COMPARABLE = ['pv','house','import','export','net'];

    //** -------------------------------------------------------------------
    /**
     * Ověří lokální kalendářní datum bez normalizace neplatného dne.
     * Vstupy: sDate (string), oZone (DateTimeZone).
     * Výstup: DateTimeImmutable – místní půlnoc; neplatná data odmítne.
     * @return \DateTimeImmutable
     */
    public static function day(string $sDate, \DateTimeZone $oZone): \DateTimeImmutable {
        $oDate = \DateTimeImmutable::createFromFormat('!Y-m-d', $sDate, $oZone);
        if (!$oDate || $oDate->format('Y-m-d') !== $sDate || $sDate < '1970-01-02') {
            throw new \InvalidArgumentException('Invalid calendar date.');
        }
        return $oDate;
    }


    //** -------------------------------------------------------------------
    /**
     * Ověří celý HEHF dokument před zápisem, ořízne prázdné okraje a spočítá mezery.
     * Vstupy: sJson (string) – původní obsah souboru, maximálně MAX_BYTES.
     * Výstup: array – ověřená hlavička a unikátní denní záznamy v pořadí dat.
     * Vedlejší účinky: žádné; neplatný soubor je odmítnut celý.
     * @return array
     */
    public static function parse(string $sJson): array {
        if (strlen($sJson) > self::MAX_BYTES) {
            throw new \InvalidArgumentException('History file is too large.');
        }
        try {
            $aData = json_decode($sJson, true, 64, JSON_THROW_ON_ERROR);
        } catch (\JsonException $oError) {
            throw new \InvalidArgumentException('Invalid history JSON.', 0, $oError);
        }
        if (!is_array($aData) || ($aData['format'] ?? null) !== 'hacesoft.energy.history'
            || ($aData['formatVersion'] ?? null) !== '1.0.0'
            || ($aData['source'] ?? null) !== 'victron-vrm'
            || ($aData['resolution'] ?? null) !== 'days' || ($aData['unit'] ?? null) !== 'kWh'
            || !is_int($aData['siteId'] ?? null) || $aData['siteId'] <= 0
            || !is_string($aData['timezone'] ?? null)
            || !in_array($aData['timezone'], \DateTimeZone::listIdentifiers(), true)
            || ($aData['fields'] ?? null) !== self::FIELDS
            || !is_array($aData['records'] ?? null) || !array_is_list($aData['records'])
            || count($aData['records']) > self::MAX_DAYS) {
            throw new \InvalidArgumentException('Unsupported HEHF history format.');
        }
        $oZone = new \DateTimeZone($aData['timezone']);
        $aRecords = [];
        $aSeen = [];
        $aNulls = array_fill_keys(self::FIELDS, 0);
        foreach ($aData['records'] as $nIndex => $aRow) {
            if (!is_array($aRow) || !is_string($aRow['date'] ?? null)
                || !is_int($aRow['timestamp'] ?? null)) {
                throw new \InvalidArgumentException('Invalid history record: ' . ($nIndex + 1));
            }
            $sDate = $aRow['date'];
            $oDate = self::day($sDate, $oZone);
            if ($oDate->getTimestamp() * 1000 !== $aRow['timestamp'] || isset($aSeen[$sDate])) {
                throw new \InvalidArgumentException('Invalid or duplicate history date: ' . $sDate);
            }
            $aSeen[$sDate] = true;
            $aValues = [];
            $nControl = 0.0;
            $bPresent = false;
            foreach (self::FIELDS as $sField) {
                if (!array_key_exists($sField, $aRow)
                    || ($aRow[$sField] !== null && ((!is_int($aRow[$sField]) && !is_float($aRow[$sField]))
                    || !is_finite((float)$aRow[$sField]) || $aRow[$sField] < 0 || $aRow[$sField] > 1e12))) {
                    throw new \InvalidArgumentException('Invalid history value: ' . $sDate . ' / ' . $sField);
                }
                $aValues[$sField] = $aRow[$sField] === null ? null : (float)$aRow[$sField] + 0.0;
                if ($sField !== 'kwh' && $aValues[$sField] !== null) {
                    $bPresent = true;
                    $nControl += $aValues[$sField];
                }
            }
            if (!$bPresent) {
                if ($aValues['kwh'] !== null && $aValues['kwh'] !== 0.0) {
                    throw new \InvalidArgumentException('Invalid VRM check total: ' . $sDate);
                }
                continue;
            }
            if ($aValues['kwh'] !== null && abs($aValues['kwh'] - $nControl) > max(1e-8, $nControl * 1e-10)) {
                throw new \InvalidArgumentException('Invalid VRM check total: ' . $sDate);
            }
            foreach ($aValues as $sField => $vValue) {
                if ($vValue === null) {
                    $aNulls[$sField]++;
                }
            }
            $aRecords[$sDate] = ['date'=>$sDate,'timestamp'=>$aRow['timestamp'],'values'=>$aValues];
        }
        if (!$aRecords) {
            throw new \InvalidArgumentException('No usable history records.');
        }
        ksort($aRecords);
        $sFrom = array_key_first($aRecords);
        $sTo = array_key_last($aRecords);
        $nDays = (int)self::day($sFrom, $oZone)->diff(self::day($sTo, $oZone))->days + 1;
        if ($nDays > self::MAX_DAYS) {
            throw new \InvalidArgumentException('History period is too long.');
        }
        return [
            'id'=>hash('sha256', $sJson), 'siteId'=>$aData['siteId'], 'timezone'=>$aData['timezone'],
            'formatVersion'=>'1.0.0', 'source'=>'victron-vrm', 'from'=>$sFrom, 'to'=>$sTo,
            'exportedAt'=>is_string($aData['exportedAt'] ?? null) ? substr($aData['exportedAt'],0,64) : null,
            'requestedFrom'=>is_string($aData['requestedPeriod']['from'] ?? null) ? substr($aData['requestedPeriod']['from'],0,10) : null,
            'count'=>count($aRecords), 'missingDays'=>$nDays-count($aRecords), 'nulls'=>$aNulls,
            'records'=>$aRecords,
        ];
    }


    //** -------------------------------------------------------------------
    /**
     * Sečte jen úplnou množinu známých toků, bez nahrazování null nulou.
     * Vstupy: aValues (array), aKeys (array) – klíče vyžadovaných toků.
     * Výstup: ?float – součet nebo null.
     * @return ?float
     */
    private static function sum(array $aValues, array $aKeys): ?float {
        $nTotal = 0.0;
        foreach ($aKeys as $sKey) {
            if (!isset($aValues[$sKey])) {
                return null;
            }
            $nTotal += $aValues[$sKey];
        }
        return $nTotal;
    }


    //** -------------------------------------------------------------------
    /**
     * Odvodí fyzikálně odpovídající denní veličiny VRM v kWh.
     * Vstupy: aValues (array) – osm původních toků.
     * Výstup: array – energetické veličiny a podíly; kwh není spotřeba.
     * @return array
     */
    public static function derive(array $aValues): array {
        $aResult = [
            'pv'=>self::sum($aValues,['Pc','Pb','Pg']),
            'house'=>self::sum($aValues,['Gc','Pc','Bc']),
            'import'=>self::sum($aValues,['Gc','Gb']),
            'export'=>self::sum($aValues,['Pg','Bg']),
            'charge'=>self::sum($aValues,['Pb','Gb']),
            'discharge'=>self::sum($aValues,['Bc','Bg']),
            'direct'=>$aValues['Pc'], 'batteryHouse'=>$aValues['Bc'], 'gridHouse'=>$aValues['Gc'],
        ];
        $aResult['net'] = isset($aResult['import'], $aResult['export']) ? $aResult['import']-$aResult['export'] : null;
        foreach (['direct'=>'pvShare','batteryHouse'=>'batteryShare','gridHouse'=>'gridShare'] as $sKey=>$sShare) {
            $aResult[$sShare] = isset($aResult[$sKey],$aResult['house']) && $aResult['house'] > 0
                ? $aResult[$sKey]/$aResult['house']*100 : null;
        }
        return $aResult;
    }


    //** -------------------------------------------------------------------
    /**
     * Vytvoří jednoznačný otisk jednoho originálního denního souboru hodnot.
     * Vstupy: aImport (array) – hlavička; aRecord (array) – ověřený den.
     * Výstup: string – SHA-256 včetně zdroje, instalace, času a všech toků.
     * @return string
     */
    public static function recordId(array $aImport, array $aRecord): string {
        return hash('sha256', json_encode(
            [$aImport['source'],$aImport['siteId'],$aImport['timezone'],$aRecord],
            JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION
        ));
    }
}
