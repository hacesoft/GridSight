<?php
/**
 * Hacesoft GridSight – typová legenda proměnných (maďarská notace).
 * Historie: 2026-11-22 – nová denní tabulka pro oficiální SPOT minima a maxima.
 * o – objekt / schéma; b – logický příznak; s – řetězec.
 * Parametry Nextcloud migračního API mají předepsané názvy a typy.
 */

declare(strict_types=1);

namespace OCA\HcGridSight\Migration;

use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

final class Version009001Date20261122183000 extends SimpleMigrationStep {
    /**
     * Vytvoří jednu trvalou dvojici oficiálních SPOT mezí na kalendářní den.
     * Vstupy: `$output` – hlášení migrace; `$schemaClosure` – poskytne schéma; `$options` – volby Nextcloudu.
     * Výstup: nové schéma při změně, jinak null. Stávající tabulky a data nedotýká.
     * @param IOutput $output výstup migrací
     * @param \Closure $schemaClosure vrací aktuální databázové schéma
     * @param array $options volby migračního frameworku
     * @return ?ISchemaWrapper upravené schéma nebo null bez změny
     */
    public function changeSchema(IOutput $output, \Closure $schemaClosure, array $options): ?ISchemaWrapper {
        $oSchema = $schemaClosure();
        if ($oSchema->hasTable('hc_gridsight_spot_day')) {
            return null;
        }
        $oTable = $oSchema->createTable('hc_gridsight_spot_day');
        $oTable->addColumn('day', 'string', ['notnull' => true, 'length' => 10]);
        $oTable->addColumn('min_price_x1000000', 'bigint', ['notnull' => true]);
        $oTable->addColumn('max_price_x1000000', 'bigint', ['notnull' => true]);
        $oTable->addColumn('recorded_at', 'bigint', ['notnull' => true]);
        $oTable->setPrimaryKey(['day']);
        return $oSchema;
    }
}
