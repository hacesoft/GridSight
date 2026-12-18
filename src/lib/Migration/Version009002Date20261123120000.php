<?php
/**
 * Hacesoft GridSight – typová legenda proměnných a trvalé součty baterie.
 * Historie: 2026-11-23 – zavedení dvou energetických čítačů a počtu vzorků.
 * Legenda: o = objekt schématu; b = logický stav.
 * Výjimka: signaturu migrace určuje Nextcloud.
 */
declare(strict_types=1);
namespace OCA\HcGridSight\Migration;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

final class Version009002Date20261123120000 extends SimpleMigrationStep {
    /**
     * Založí trvalý řádek pro akumulační součty, bez změny historických dat.
     * Vstupy: výstup migračního procesu, callback schématu a volby Nextcloudu.
     * Výstup: aktualizované schéma, nebo null, pokud tabulka již existuje.
     * @param IOutput $output výstup migračního procesu
     * @param \Closure $schemaClosure aktuální schéma databáze
     * @param array $options volby Nextcloud migrace
     * @return ?ISchemaWrapper změněné schéma nebo null
     */
    public function changeSchema(IOutput $output, \Closure $schemaClosure, array $options): ?ISchemaWrapper {
        $oSchema = $schemaClosure();
        if ($oSchema->hasTable('hc_gridsight_battery_total')) return null;
        $oTable = $oSchema->createTable('hc_gridsight_battery_total');
        $oTable->addColumn('id','integer',['notnull'=>true,'unsigned'=>true]);
        $oTable->addColumn('total_charge_mwh','bigint',['notnull'=>true,'default'=>0]);
        $oTable->addColumn('total_discharge_mwh','bigint',['notnull'=>true,'default'=>0]);
        $oTable->addColumn('total_samples','bigint',['notnull'=>true,'default'=>0]);
        $oTable->addColumn('first_ts','bigint',['notnull'=>true,'default'=>0]);
        $oTable->addColumn('last_day_ts','bigint',['notnull'=>true,'default'=>0]);
        $oTable->addColumn('updated_at','bigint',['notnull'=>true,'default'=>0]);
        $oTable->setPrimaryKey(['id']);
        return $oSchema;
    }
}
