<?php
/**
 * GridSight – oddělené úložiště importovaných denních energetických dat.
 * typová legenda proměnných: o = objekt, s = řetězec, a = pole.
 * Historie: 2026-12-27 – neměnné verze dnů, evidence importů a jejich vazeb.
 */
declare(strict_types=1);

namespace OCA\HcGridSight\Migration;

use OCP\DB\ISchemaWrapper;
use OCP\IDBConnection;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

final class Version009003Date20261227180000 extends SimpleMigrationStep {
    //** -------------------------------------------------------------------
    /**
     * Převezme spojení pro inicializaci zámku.
     * Vstupy: db (IDBConnection).
     * Výstup: void.
     * @return void
     */
    public function __construct(private IDBConnection $db) {}

    //** -------------------------------------------------------------------
    /**
     * Přidá výhradně nové tabulky; původní data ani schéma LINEA nemění.
     * Vstupy: output (IOutput), schemaClosure (Closure), options (array).
     * Výstup: ?ISchemaWrapper – rozšířené schéma.
     * @return ?ISchemaWrapper
     */
    public function changeSchema(IOutput $output, \Closure $schemaClosure, array $options): ?ISchemaWrapper {
        $oSchema = $schemaClosure();
        if (!$oSchema->hasTable('hc_gridsight_vrm_import')) {
            $oTable = $oSchema->createTable('hc_gridsight_vrm_import');
            $oTable->addColumn('id','string',['length'=>64]);
            $oTable->addColumn('site_id','bigint');
            $oTable->addColumn('timezone','string',['length'=>64]);
            $oTable->addColumn('first_day','string',['length'=>10]);
            $oTable->addColumn('last_day','string',['length'=>10]);
            $oTable->addColumn('imported_at','bigint');
            $oTable->addColumn('file_name','string',['length'=>255]);
            $oTable->addColumn('metadata','text');
            $oTable->setPrimaryKey(['id']);
        }
        if (!$oSchema->hasTable('hc_gridsight_vrm_day')) {
            $oTable = $oSchema->createTable('hc_gridsight_vrm_day');
            $oTable->addColumn('id','string',['length'=>64]);
            $oTable->addColumn('day','string',['length'=>10]);
            $oTable->addColumn('site_id','bigint');
            $oTable->addColumn('timezone','string',['length'=>64]);
            $oTable->addColumn('original_ts','bigint');
            $oTable->addColumn('payload','text');
            $oTable->setPrimaryKey(['id']);
            $oTable->addIndex(['day'],'hc_gs_vrm_day_idx');
        }
        if (!$oSchema->hasTable('hc_gridsight_vrm_link')) {
            $oTable = $oSchema->createTable('hc_gridsight_vrm_link');
            $oTable->addColumn('import_id','string',['length'=>64]);
            $oTable->addColumn('day_id','string',['length'=>64]);
            $oTable->setPrimaryKey(['import_id','day_id']);
            $oTable->addIndex(['day_id'],'hc_gs_vrm_link_idx');
        }
        if (!$oSchema->hasTable('hc_gridsight_vrm_lock')) {
            $oTable = $oSchema->createTable('hc_gridsight_vrm_lock');
            $oTable->addColumn('id','integer');
            $oTable->addColumn('revision','bigint',['default'=>0]);
            $oTable->setPrimaryKey(['id']);
        }
        return $oSchema;
    }


    //** -------------------------------------------------------------------
    /**
     * Založí jediný řádek pro transakční serializaci importů a mazání.
     * Vstupy: output (IOutput), schemaClosure (Closure), options (array).
     * Výstup: void; vloží řádek pouze pokud dosud neexistuje.
     * @return void
     */
    public function postSchemaChange(IOutput $output, \Closure $schemaClosure, array $options): void {
        $oQb = $this->db->getQueryBuilder();
        $oQb->select('id')->from('hc_gridsight_vrm_lock')
            ->where($oQb->expr()->eq('id',$oQb->createNamedParameter(1, \OCP\DB\QueryBuilder\IQueryBuilder::PARAM_INT)));
        $oResult = $oQb->executeQuery();
        $bMissing = $oResult->fetchOne() === false;
        $oResult->closeCursor();
        if ($bMissing) {
            $oQb = $this->db->getQueryBuilder();
            $oQb->insert('hc_gridsight_vrm_lock')->setValue('id',$oQb->createNamedParameter(1))
                ->setValue('revision',$oQb->createNamedParameter(0))->executeStatement();
        }
    }
}
