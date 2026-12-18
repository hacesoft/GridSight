<?php
/**
 * Hacesoft GridSight – typová legenda proměnných a trvalé čítače baterie.
 * Historie: 2026-11-23 – počáteční převzetí starší historie a denní inkrementy.
 * Historie: 2026-11-23 – nemožná energetická účinnost nad 100 % se vrací jako null.
 * Legenda: n = celé/desetinné číslo, b = logický stav, s = text,
 * a = pole, v = proměnlivá hodnota, o = objekt, fn = callback.
 * Výjimka: veřejná API/DB pole a parametry frameworku zůstávají kompatibilní.
 */
declare(strict_types=1);
namespace OCA\HcGridSight\Service;

use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;

/**
 * Udržuje dvě trvalé energie a počet vzorků; historické bloky zůstávají zdrojem
 * pro denní agregaci a pro jednorázový přechod ze starších vydání aplikace.
 */
final class BatteryTotalStore {
    private const TABLE = 'hc_gridsight_battery_total';
    private const HIST = 'hc_gridsight_hist';
    private const DAY = 86400; // Původní historické 24h bloky jsou UTC.

    /**
     * Vytvoří službu pro trvalé bateriové čítače.
     * Vstupy: `$db` – databázové spojení Nextcloudu.
     * Výstup: instance služby; bez dalších vedlejších účinků.
     * @param IDBConnection $db databázové spojení
     * @return void konstruktor vytvoří službu bez výsledné hodnoty
     */
    public function __construct(private IDBConnection $db) {}

    /**
     * Vrátí uložené čítače dokončených dnů plus aktuální nedokončený den.
     * Vstupy: `$nNow` – unixový čas odečtu.
     * Výstup: nabito, vybito, bilance, ověřená účinnost (0–100 % nebo null),
     * počet vzorků a začátek měření.
     * Vedlejší účinek: při prvním volání může jednorázově přenést starou historii.
     * @return array<string,mixed> kumulativní bateriová bilance od začátku GridSight
     */
    public function readTotals(int $nNow): array {
        $nCurrentDay = intdiv($nNow, self::DAY) * self::DAY;
        $aState = $this->ensureInitialized($nCurrentDay);
        $aState = $this->catchUp($aState, $nCurrentDay, $nNow);
        $aLive = $this->queryAggregated($nCurrentDay, $nCurrentDay + self::DAY);
        $nCharged = (int)$aState['total_charge_mwh'] + self::toMilliWh($aLive['chargedKWh']);
        $nDischarged = (int)$aState['total_discharge_mwh'] + self::toMilliWh($aLive['dischargedKWh']);
        $nSamples = (int)$aState['total_samples'] + (int)$aLive['samples'];
        $nStart = (int)$aState['first_ts'];
        if ($nStart <= 0 && $aLive['hasData']) $nStart = (int)$aLive['fromTs'];
        if ($aLive['hasData'] && $nStart > 0) $nStart = min($nStart, (int)$aLive['fromTs']);
        $bHasData = $nSamples > 0;
        return [
            'hasData' => $bHasData,
            'chargedKWh' => $bHasData ? $nCharged / 1000000 : null,
            'dischargedKWh' => $bHasData ? $nDischarged / 1000000 : null,
            'balanceKWh' => $bHasData ? ($nCharged - $nDischarged) / 1000000 : null,
            'efficiencyPct' => $bHasData ? BatteryLifetimeTotals::efficiencyPct($nCharged, $nDischarged) : null,
            'sampleCount' => $nSamples,
            'fromTs' => $bHasData && $nStart > 0 ? $nStart : null,
            'toTs' => $nNow,
            'source' => 'gridsight_daily_total',
        ];
    }

    /**
     * Zapíše součty ukončených UTC dnů bez opakovaného přičítání.
     * Vstupy: `$nNow` – čas dokončené dávky sběru.
     * Výstup: void; zaktualizuje trvalý čítač a checkpoint.
     * Vedlejší efekt: databázový zápis pouze při přechodu na nový den.
     * @return void zápis denních přírůstků bez opakovaného započtení
     */
    public function synchronizeFinishedDays(int $nNow): void {
        $nCurrentDay = intdiv($nNow, self::DAY) * self::DAY;
        $aState = $this->ensureInitialized($nCurrentDay);
        $this->catchUp($aState, $nCurrentDay, $nNow);
    }

    /**
     * Převezme historické údaje jednou při aktualizaci existující instalace.
     * Vstupy: `$nCurrentDay` – začátek probíhajícího UTC dne.
     * Výstup: uložený souhrn počátečního stavu.
     * Vedlejší efekt: vytvoří jediný checkpointový řádek, pokud dosud chybí.
     * @return array<string,mixed> čítače a datum posledního uzavřeného dne
     */
    private function ensureInitialized(int $nCurrentDay): array {
        $aState = $this->state();
        if ($aState !== null) return $aState;
        // Pro již existující instalaci se historie přepočítá pouze jednou,
        // ještě před následnými denními přírůstky. Dnešek není součástí základny.
        $aPast = $this->queryAggregated(0, $nCurrentDay);
        $nTime = time();
        $oQb = $this->db->getQueryBuilder();
        $oQb->insert(self::TABLE);
        foreach ([
            'id' => 1,
            'total_charge_mwh' => self::toMilliWh($aPast['chargedKWh']),
            'total_discharge_mwh' => self::toMilliWh($aPast['dischargedKWh']),
            'total_samples' => (int)$aPast['samples'],
            'first_ts' => $aPast['hasData'] ? (int)$aPast['fromTs'] : 0,
            'last_day_ts' => $nCurrentDay - self::DAY,
            'updated_at' => $nTime,
        ] as $sField => $nValue) {
            $oQb->setValue($sField, $oQb->createNamedParameter($nValue, IQueryBuilder::PARAM_INT));
        }
        try {
            $oQb->executeStatement();
        } catch (\Throwable $oError) {
            // Při souběžné inicializaci může uspět jiný proces; cizí chyby nepolykat.
            if (($aState = $this->state()) === null) throw $oError;
            return $aState;
        }
        return $this->state() ?? throw new \RuntimeException('Battery total initialization was not persisted.');
    }

    /**
     * Dohoní dosud nezaúčtované dokončené dny, včetně dnů bez měření.
     * Vstupy: `$aState` – poslední trvalé součty, `$nCurrentDay` – dnešní UTC půlnoc,
     * `$nNow` – čas zápisu.
     * Výstup: aktuální stav čítačů po dokončených dnech.
     * Vedlejší efekt: atomické porovnání a aktualizace checkpointu pro každý den.
     * @param array<string,mixed> $aState aktuální checkpoint
     * @return array<string,mixed> nově uložený checkpoint
     */
    private function catchUp(array $aState, int $nCurrentDay, int $nNow): array {
        for ($nDay = (int)$aState['last_day_ts'] + self::DAY; $nDay < $nCurrentDay; $nDay += self::DAY) {
            $aDay = $this->queryAggregated($nDay, $nDay + self::DAY);
            $nCharged = (int)$aState['total_charge_mwh'] + self::toMilliWh($aDay['chargedKWh']);
            $nDischarged = (int)$aState['total_discharge_mwh'] + self::toMilliWh($aDay['dischargedKWh']);
            $nSamples = (int)$aState['total_samples'] + (int)$aDay['samples'];
            $nFirstTs = (int)$aState['first_ts'];
            if ($aDay['hasData'] && ($nFirstTs <= 0 || (int)$aDay['fromTs'] < $nFirstTs)) {
                $nFirstTs = (int)$aDay['fromTs'];
            }
            $oQb = $this->db->getQueryBuilder();
            $oQb->update(self::TABLE)
                ->set('total_charge_mwh', $oQb->createNamedParameter($nCharged, IQueryBuilder::PARAM_INT))
                ->set('total_discharge_mwh', $oQb->createNamedParameter($nDischarged, IQueryBuilder::PARAM_INT))
                ->set('total_samples', $oQb->createNamedParameter($nSamples, IQueryBuilder::PARAM_INT))
                ->set('first_ts', $oQb->createNamedParameter($nFirstTs, IQueryBuilder::PARAM_INT))
                ->set('last_day_ts', $oQb->createNamedParameter($nDay, IQueryBuilder::PARAM_INT))
                ->set('updated_at', $oQb->createNamedParameter($nNow, IQueryBuilder::PARAM_INT))
                ->where($oQb->expr()->eq('id', $oQb->createNamedParameter(1, IQueryBuilder::PARAM_INT)))
                ->andWhere($oQb->expr()->eq('last_day_ts', $oQb->createNamedParameter((int)$aState['last_day_ts'], IQueryBuilder::PARAM_INT)));
            if ($oQb->executeStatement() !== 1) {
                // Checkpoint mezitím posunul jiný proces. Znovu čti místo přičítání.
                $aState = $this->state() ?? throw new \RuntimeException('Missing battery total state after concurrent update.');
                $nDay = (int)$aState['last_day_ts'];
                continue;
            }
            $aState = ['id'=>1, 'total_charge_mwh'=>$nCharged,
                'total_discharge_mwh'=>$nDischarged, 'total_samples'=>$nSamples,
                'first_ts'=>$nFirstTs, 'last_day_ts'=>$nDay, 'updated_at'=>$nNow];
        }
        return $aState;
    }

    /**
     * Načte jeden řádek trvalých čítačů.
     * Vstupy: žádný.
     * Výstup: nalezený DB záznam nebo null; bez vedlejších účinků.
     * @return ?array<string,mixed> jeden uložený checkpoint
     */
    private function state(): ?array {
        $oQb = $this->db->getQueryBuilder();
        $oQb->select('*')->from(self::TABLE)
            ->where($oQb->expr()->eq('id', $oQb->createNamedParameter(1, IQueryBuilder::PARAM_INT)));
        $vRow = $oQb->executeQuery()->fetchAssociative();
        return $vRow === false ? null : $vRow;
    }

    /**
     * Připraví součet nepřekrývajících se historických agregátů v časovém intervalu.
     * Vstupy: `$nFrom`, `$nTo` – hranice intervalu v UTC sekundách (konec exkluzivní).
     * Výstup: nabití, vybití, počet vzorků a počátek období.
     * Vedlejší efekt: pouze čtení historické databáze.
     * @return array<string,mixed> energetický souhrn načtených historických bloků
     */
    private function queryAggregated(int $nFrom, int $nTo): array {
        $oQb = $this->db->getQueryBuilder();
        $oQb->select('resolution', 'ts', 'sample_count', 'batt_charge_mwh', 'batt_discharge_mwh')
            ->from(self::HIST)
            ->where($oQb->expr()->gte('ts', $oQb->createNamedParameter($nFrom, IQueryBuilder::PARAM_INT)))
            ->andWhere($oQb->expr()->lt('ts', $oQb->createNamedParameter($nTo, IQueryBuilder::PARAM_INT)))
            ->orderBy('resolution', 'DESC')->addOrderBy('ts', 'ASC');
        $oCursor = $oQb->executeQuery();
        try {
            $aRows = (static function () use ($oCursor): \Generator {
                while (($vRow = $oCursor->fetchAssociative()) !== false) yield $vRow;
            })();
            return BatteryLifetimeTotals::summarize($aRows);
        } finally {
            $oCursor->closeCursor();
        }
    }

    /**
     * Převede energii v kWh z agregátu na celé mWh pro přesný trvalý zápis.
     * Vstupy: `$vKwh` – číselná hodnota v kWh nebo null při nedostupnosti.
     * Výstup: integer mWh, při chybějící hodnotě nula.
     * @return int energie v mWh
     */
    private static function toMilliWh(mixed $vKwh): int {
        return $vKwh === null ? 0 : (int)round((float)$vKwh * 1000000);
    }
}
