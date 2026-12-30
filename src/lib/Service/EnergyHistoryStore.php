<?php
/**
 * GridSight – transakční evidence VRM a výběr dlouhodobých údajů LINEA/VRM.
 * typová legenda proměnných: s = text, n = číslo, a = pole, o = objekt, b = bool, v = smíšený typ.
 * Historie: 2026-12-28 – skutečné hodinové buňky pro denní prostorovou historii.
 * Historie: 2026-12-28 – samostatný časově vážený archiv ceny SPOT.
 * Historie: 2026-12-28 – skutečné krajní dny podle povoleného zdroje.
 * Historie: 2026-12-28 – kompaktní ovládání historie a posun časového okna.
 * Historie: 2026-12-27 – import bez zápisu do měření LINEA.
 * 2026-12-27 – parametrizovaný řádkový zámek kompatibilní s Nextcloud DBAL a MariaDB.
 * Historie: 2026-12-27 – společná odpověď pro všechny energetické toky bez opakovaných dotazů.
 */
declare(strict_types=1);

namespace OCA\HcGridSight\Service;

use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;

final class EnergyHistoryStore {
    private const IMPORTS = 'hc_gridsight_vrm_import';
    private const DAYS = 'hc_gridsight_vrm_day';
    private const LINKS = 'hc_gridsight_vrm_link';

    //** -------------------------------------------------------------------
    /**
     * Převezme databázové spojení Nextcloudu.
     * Vstupy: db (IDBConnection).
     * Výstup: void.
     * @return void
     */
    public function __construct(private IDBConnection $db) {}


    //** -------------------------------------------------------------------
    /**
     * Načte řádky z jedné z interních tabulek podle rovnosti sloupců.
     * Vstupy: sTable (string), aWhere (array).
     * Výstup: array – odpovídající řádky.
     * @return array
     */
    private function rows(string $sTable, array $aWhere=[]): array {
        $oQb = $this->db->getQueryBuilder();
        $oQb->select('*')->from($sTable);
        foreach ($aWhere as $sColumn=>$vValue) {
            $oQb->andWhere($oQb->expr()->eq($sColumn,$oQb->createNamedParameter($vValue)));
        }
        $oResult = $oQb->executeQuery();
        $aRows = $oResult->fetchAllAssociative();
        $oResult->closeCursor();
        return $aRows;
    }


    //** -------------------------------------------------------------------
    /**
     * Vloží řádek do výhradně importní tabulky.
     * Vstupy: sTable (string), aValues (array).
     * Výstup: void; provede DB zápis uvnitř transakce.
     * @return void
     */
    private function insert(string $sTable, array $aValues): void {
        $oQb = $this->db->getQueryBuilder();
        $oQb->insert($sTable);
        foreach ($aValues as $sColumn=>$vValue) {
            $oQb->setValue($sColumn,$oQb->createNamedParameter($vValue));
        }
        $oQb->executeStatement();
    }


    //** -------------------------------------------------------------------
    /**
     * Odstraní explicitně určené záznamy pouze z importních tabulek.
     * Vstupy: sTable (string), sColumn (string), sId (string).
     * Výstup: void; DB zápis uvnitř transakce.
     * @return void
     */
    private function remove(string $sTable, string $sColumn, string $sId): void {
        $oQb = $this->db->getQueryBuilder();
        $oQb->delete($sTable)->where($oQb->expr()->eq($sColumn,$oQb->createNamedParameter($sId)))
            ->executeStatement();
    }


    //** -------------------------------------------------------------------
    /**
     * Serializuje všechny změny historie jedním databázovým zámkem.
     * Vstupy: žádné; musí být otevřena transakce.
     * Výstup: void; aktualizace jediného interního řádku drží zámek do commitu.
     * @return void
     */
    private function lock(): void {
        // Sloupec revision slouží pouze k získání exkluzivního zámku.
        // QueryBuilder hodnotu předává jako parametr, nikoli název sloupce.
        // MariaDB může při zápisu stejné hodnoty vrátit 0 změněných řádků.
        // Druhá hodnota zajistí skutečnou změnu existujícího řádku.
        foreach ([0, 1] as $nRevision) {
            $oQb = $this->db->getQueryBuilder();
            $nAffected = $oQb->update('hc_gridsight_vrm_lock')
                ->set('revision', $oQb->createNamedParameter($nRevision, IQueryBuilder::PARAM_INT))
                ->where($oQb->expr()->eq('id', $oQb->createNamedParameter(1, IQueryBuilder::PARAM_INT)))
                ->executeStatement();
            if ($nAffected === 1) {
                return;
            }
            if ($nAffected !== 0) {
                throw new \RuntimeException('Unexpected history lock update result.');
            }
        }

        throw new \RuntimeException('History migration is not complete.');
    }


    //** -------------------------------------------------------------------
    /**
     * Vrátí verze denních hodnot v požadovaném rozsahu.
     * Vstupy: sFrom, sTo (string) – lokální data včetně krajů.
     * Výstup: array – řádky po dnech; více verzí označuje konflikt.
     * @return array
     */
    private function versions(string $sFrom, string $sTo): array {
        $oQb = $this->db->getQueryBuilder();
        $oQb->select('*')->from(self::DAYS)
            ->where($oQb->expr()->gte('day',$oQb->createNamedParameter($sFrom)))
            ->andWhere($oQb->expr()->lte('day',$oQb->createNamedParameter($sTo)))
            ->orderBy('day','ASC');
        $oResult = $oQb->executeQuery();
        $aDays = [];
        while ($aRow = $oResult->fetchAssociative()) {
            $aDays[$aRow['day']][] = $aRow;
        }
        $oResult->closeCursor();
        return $aDays;
    }


    //** -------------------------------------------------------------------
    /**
     * Načte evidenci importů a jejich metadat bez energetických dat.
     * Vstupy: žádné.
     * Výstup: array – seznam provedených importů.
     * @return array
     */
    public function imports(): array {
        $aImports = $this->rows(self::IMPORTS);
        usort($aImports, static fn(array $aLeft,array $aRight): int => (int)$aRight['imported_at'] <=> (int)$aLeft['imported_at']);
        foreach ($aImports as &$aImport) {
            $aImport['metadata'] = json_decode($aImport['metadata'],true,32,JSON_THROW_ON_ERROR);
        }
        unset($aImport);
        return $aImports;
    }


    //** -------------------------------------------------------------------
    /**
     * Kontroluje shodu instalace a časové zóny s archivem jediné instalace LINEA.
     * Vstupy: aImport (array) – metadata ověřeného souboru.
     * Výstup: void; odmítne přimíchání jiné instalace.
     * @return void
     */
    private function checkSite(array $aImport): void {
        foreach ($this->rows(self::IMPORTS) as $aExisting) {
            if ((int)$aExisting['site_id'] !== $aImport['siteId'] || $aExisting['timezone'] !== $aImport['timezone']) {
                throw new \InvalidArgumentException('History belongs to a different VRM installation or time zone.');
            }
        }
    }


    //** -------------------------------------------------------------------
    /**
     * Provede náhled nad aktuální databází; nepočítá dny z pomocných bloků.
     * Vstupy: aImport (array) – validovaná hlavička a records.
     * Výstup: array – nové, shodné, konfliktní, překrývající LINEA a vzorek.
     * @return array
     */
    public function preview(array $aImport): array {
        $this->checkSite($aImport);
        $aExisting = $this->versions($aImport['from'],$aImport['to']);
        $aLinea = $this->lineaDays($aImport['from'],$aImport['to'],new \DateTimeZone($aImport['timezone']));
        $aSummary = $aImport;
        unset($aSummary['records']);
        $aSummary += ['new'=>0,'identical'=>0,'conflicts'=>0,'lineaOverlap'=>0,'invalid'=>0];
        $aSummary['alreadyImported'] = (bool)$this->rows(self::IMPORTS,['id'=>$aImport['id']]);
        foreach ($aImport['records'] as $sDay=>$aRecord) {
            if (isset($aLinea[$sDay])) {
                $aSummary['lineaOverlap']++;
            }
            $sId = EnergyHistoryFormat::recordId($aImport,$aRecord);
            $aVersions = $aExisting[$sDay] ?? [];
            if (in_array($sId,array_column($aVersions,'id'),true)) {
                $aSummary['identical']++;
            } elseif ($aVersions) {
                $aSummary['conflicts']++;
            } else {
                $aSummary['new']++;
            }
        }
        $aSummary['sample'] = array_values(array_slice($aImport['records'],0,5));
        return $aSummary;
    }


    //** -------------------------------------------------------------------
    /**
     * Uloží verze a vazby v jedné transakci, stejné hodnoty fyzicky neduplikuje.
     * Vstupy: aImport (array), sName (string) – bezpečný název souboru, sExpectedId (string) – otisk náhledu.
     * Výstup: array – skutečný výsledek importu; při chybě rollback všech změn.
     * @return array
     */
    public function commit(array $aImport, string $sName, string $sExpectedId): array {
        if (!hash_equals($aImport['id'],$sExpectedId)) {
            throw new \InvalidArgumentException('History file changed after preview.');
        }
        $this->db->beginTransaction();
        try {
            $this->lock();
            $aSummary = $this->preview($aImport);
            if (!$aSummary['alreadyImported']) {
                $aStored = $aSummary;
                unset($aStored['sample']);
                $aStored['target'] = 'default';
                $this->insert(self::IMPORTS,[
                    'id'=>$aImport['id'],'site_id'=>$aImport['siteId'],'timezone'=>$aImport['timezone'],
                    'first_day'=>$aImport['from'],'last_day'=>$aImport['to'],'imported_at'=>time(),
                    'file_name'=>$sName,'metadata'=>json_encode($aStored,JSON_THROW_ON_ERROR),
                ]);
                $aExisting = $this->versions($aImport['from'],$aImport['to']);
                foreach ($aImport['records'] as $sDay=>$aRecord) {
                    $sId = EnergyHistoryFormat::recordId($aImport,$aRecord);
                    if (!in_array($sId,array_column($aExisting[$sDay] ?? [],'id'),true)) {
                        $this->insert(self::DAYS,[
                            'id'=>$sId,'day'=>$sDay,'site_id'=>$aImport['siteId'],'timezone'=>$aImport['timezone'],
                            'original_ts'=>$aRecord['timestamp'],
                            'payload'=>json_encode($aRecord['values'],JSON_THROW_ON_ERROR|JSON_PRESERVE_ZERO_FRACTION),
                        ]);
                    }
                    $this->insert(self::LINKS,['import_id'=>$aImport['id'],'day_id'=>$sId]);
                }
            }
            $this->db->commit();
            return $aSummary;
        } catch (\Throwable $oError) {
            $this->db->rollBack();
            throw $oError;
        }
    }


    //** -------------------------------------------------------------------
    /**
     * Odstraní jediný import; sdílené verze ponechá, osiřelé smaže.
     * Vstupy: sId (string) – otisk importu.
     * Výstup: void; transakční změna pouze ve VRM tabulkách.
     * @return void
     */
    public function deleteImport(string $sId): void {
        if (!preg_match('/^[a-f0-9]{64}$/D',$sId)) {
            throw new \InvalidArgumentException('Invalid history import identifier.');
        }
        $this->db->beginTransaction();
        try {
            $this->lock();
            $aLinks = $this->rows(self::LINKS,['import_id'=>$sId]);
            $this->remove(self::LINKS,'import_id',$sId);
            foreach ($aLinks as $aLink) {
                if (!$this->rows(self::LINKS,['day_id'=>$aLink['day_id']])) {
                    $this->remove(self::DAYS,'id',$aLink['day_id']);
                }
            }
            $this->remove(self::IMPORTS,'id',$sId);
            $this->db->commit();
        } catch (\Throwable $oError) {
            $this->db->rollBack();
            throw $oError;
        }
    }


    //** -------------------------------------------------------------------
    /**
     * Sestaví místní denní součty LINEA bez překryvu rozlišení.
     * Vstupy: sFrom, sTo (string), oZone (DateTimeZone).
     * Výstup: array – nejlepší pokrytí dne z jediného rozlišení, kWh a příznak úplnosti.
     * Denní UTC agregáty se nesmí přisoudit jinému místnímu dni. LINEA nemá historické pokrytí po senzorech.
     * @return array
     */
    public function lineaDays(string $sFrom, string $sTo, \DateTimeZone $oZone): array {
        $nStart = EnergyHistoryFormat::day($sFrom,$oZone)->getTimestamp();
        $nEnd = EnergyHistoryFormat::day($sTo,$oZone)->modify('+1 day')->getTimestamp();
        $aBest = [];
        foreach ([300,900,3600,86400] as $nResolution) {
            $oQb = $this->db->getQueryBuilder();
            $oQb->select('ts','coverage_sec','sample_count',...array_values(EnergyHistoryFormat::LINEA_COLUMNS))
                ->from('hc_gridsight_hist')
                ->where($oQb->expr()->eq('resolution',$oQb->createNamedParameter($nResolution,IQueryBuilder::PARAM_INT)))
                ->andWhere($oQb->expr()->gte('ts',$oQb->createNamedParameter($nStart,IQueryBuilder::PARAM_INT)))
                ->andWhere($oQb->expr()->lt('ts',$oQb->createNamedParameter($nEnd,IQueryBuilder::PARAM_INT)))
                ->orderBy('ts','ASC');
            $oResult = $oQb->executeQuery();
            $aDays = [];
            while ($aRow = $oResult->fetchAssociative()) {
                $nTs = (int)$aRow['ts'];
                $oDate = (new \DateTimeImmutable('@'.$nTs))->setTimezone($oZone);
                $sDay = $oDate->format('Y-m-d');
                $oStart = EnergyHistoryFormat::day($sDay,$oZone);
                $nDayEnd = $oStart->modify('+1 day')->getTimestamp();
                if ($nTs+$nResolution > $nDayEnd || (int)$aRow['sample_count'] <= 0
                    || (int)$aRow['coverage_sec'] <= 0) {
                    continue;
                }
                if (!isset($aDays[$sDay])) {
                    $aDays[$sDay] = [
                        'seconds'=>$nDayEnd-$oStart->getTimestamp(),'covered'=>0,'resolution'=>$nResolution,
                        'values'=>array_fill_keys(array_keys(EnergyHistoryFormat::LINEA_COLUMNS),0.0),
                    ];
                }
                $aDays[$sDay]['covered'] += min($nResolution,(int)$aRow['coverage_sec']);
                foreach (EnergyHistoryFormat::LINEA_COLUMNS as $sMetric=>$sColumn) {
                    if ($aRow[$sColumn] === null) {
                        $aDays[$sDay]['values'][$sMetric] = null;
                    } elseif ($aDays[$sDay]['values'][$sMetric] !== null) {
                        $aDays[$sDay]['values'][$sMetric] += (float)$aRow[$sColumn]/1000000;
                    }
                }
            }
            $oResult->closeCursor();
            foreach ($aDays as $sDay=>$aDay) {
                $aDay['complete'] = $aDay['covered'] >= $aDay['seconds'] * 0.995;
                $aDay['values']['net'] = isset($aDay['values']['import'],$aDay['values']['export'])
                    ? $aDay['values']['import']-$aDay['values']['export'] : null;
                if (!isset($aBest[$sDay]) || (!$aBest[$sDay]['complete'] && $aDay['covered'] > $aBest[$sDay]['covered'])) {
                    $aBest[$sDay] = $aDay;
                }
            }
        }
        return $aBest;
    }



    //** -------------------------------------------------------------------
    /**
     * Sečte úplné čtvrthodiny EG.D za místní kalendářní den.
     * Vstupy: sFrom, sTo (string), oZone (DateTimeZone), bIncludePartial (bool) – zahrnout existenci neúplných dnů.
     * Výstup: array – pouze odběr, dodávka a čistý odběr; žádná domnělá výroba či spotřeba.
     * @return array
     */
    public function egdDays(string $sFrom, string $sTo, \DateTimeZone $oZone, bool $bIncludePartial=false): array {
        $nStart=EnergyHistoryFormat::day($sFrom,$oZone)->getTimestamp();
        $nEnd=EnergyHistoryFormat::day($sTo,$oZone)->modify('+1 day')->getTimestamp();
        $oQb=$this->db->getQueryBuilder();
        $oQb->select('ts','import_mwh','export_mwh')->from('hc_gridsight_edg_intervals')
            ->where($oQb->expr()->gte('ts',$oQb->createNamedParameter($nStart,IQueryBuilder::PARAM_INT)))
            ->andWhere($oQb->expr()->lt('ts',$oQb->createNamedParameter($nEnd,IQueryBuilder::PARAM_INT)))
            ->orderBy('ts','ASC');
        $oResult=$oQb->executeQuery();
        $aDays=[];
        while($aRow=$oResult->fetchAssociative()) {
            $nTs=(int)$aRow['ts'];
            $sDay=(new \DateTimeImmutable('@'.$nTs))->setTimezone($oZone)->format('Y-m-d');
            $oStart=EnergyHistoryFormat::day($sDay,$oZone);
            $nDayEnd=$oStart->modify('+1 day')->getTimestamp();
            if($nTs+900>$nDayEnd || $aRow['import_mwh']===null || $aRow['export_mwh']===null) continue;
            $aDays[$sDay]??=['seconds'=>$nDayEnd-$oStart->getTimestamp(),'count'=>0,'import'=>0.0,'export'=>0.0,'next'=>$oStart->getTimestamp(),'valid'=>true];
            $aDay=&$aDays[$sDay];
            $aDay['valid']=$aDay['valid'] && $nTs===$aDay['next'];
            $aDay['next']=$nTs+900;
            $aDay['count']++;
            $aDay['import']+=(float)$aRow['import_mwh']/1000000;
            $aDay['export']+=(float)$aRow['export_mwh']/1000000;
            unset($aDay);
        }
        $oResult->closeCursor();
        $aComplete=[];
        foreach($aDays as $sDay=>$aDay) {
            $bComplete=$aDay['valid'] && $aDay['count']*900===$aDay['seconds'];
            if($bComplete) {
                $aComplete[$sDay]=['import'=>$aDay['import'],'export'=>$aDay['export'],'net'=>$aDay['import']-$aDay['export']];
            } elseif($bIncludePartial) {
                // Pouze informace, že záznam existuje. Neúplný EG.D den nelze vydávat za úplný.
                $aComplete[$sDay]=['import'=>null,'export'=>null,'net'=>null];
            }
        }
        return $aComplete;
    }


    //** -------------------------------------------------------------------
    /**
     * Určí implicitní časový rozsah skutečné historie, nikoli požadovaného stažení.
     * Vstupy: oZone (DateTimeZone), sMode (string) – povolené zdroje.
     * Výstup: array – počátek a konec (včetně), bez uměle vložených dnů.
     * @return array
     */
    private function bounds(\DateTimeZone $oZone, string $sMode='auto'): array {
        // Vše zahrnuje jen zdroje, které zvolený režim skutečně může použít.
        $aSources=match($sMode) {
            'linea'=>['linea'],
            'vrm'=>['vrm'],
            'only-egd'=>['egd'],
            'compare','difference'=>['linea','vrm'],
            default=>['linea','vrm','egd'],
        };
        $aFirst=[];
        $aLast=[];
        foreach (['linea'=>'hc_gridsight_hist','egd'=>'hc_gridsight_edg_intervals','vrm'=>self::DAYS] as $sSource=>$sTable) {
            if (!in_array($sSource,$aSources,true)) continue;
            $sColumn=$sSource==='vrm'?'day':'ts';
            foreach (['ASC','DESC'] as $sOrder) {
                $oQb=$this->db->getQueryBuilder();
                $oQb->select($sColumn)->from($sTable);
                if ($sSource==='linea') {
                    // UTC denní agregáty nemají obecně hranice místních dnů.
                    $oQb->where($oQb->expr()->lt('resolution',$oQb->createNamedParameter(86400,IQueryBuilder::PARAM_INT)))
                        ->andWhere($oQb->expr()->gte('sample_count',$oQb->createNamedParameter(1,IQueryBuilder::PARAM_INT)))
                        ->andWhere($oQb->expr()->gte('coverage_sec',$oQb->createNamedParameter(1,IQueryBuilder::PARAM_INT)));
                }
                $oQb->orderBy($sColumn,$sOrder)->setMaxResults(1);
                $oResult=$oQb->executeQuery();
                $vValue=$oResult->fetchOne();
                $oResult->closeCursor();
                if ($vValue===false || $vValue===null) continue;
                $sDate=$sSource==='vrm'?(string)$vValue:
                    (new \DateTimeImmutable('@'.(int)$vValue))->setTimezone($oZone)->format('Y-m-d');
                if ($sOrder==='ASC') $aFirst[]=$sDate;
                else $aLast[]=$sDate;
            }
        }
        $sToday=(new \DateTimeImmutable('today',$oZone))->format('Y-m-d');
        return [$aFirst?min($aFirst):$sToday,$aLast?max($aLast):$sToday];
    }


    //** -------------------------------------------------------------------
    /**
     * Vrátí skutečné čtvrthodinové hodnoty pro krátký časový rozsah.
     * Vstupy: sRange (string), sMetric (string), oZone (DateTimeZone), aImports (array), bFlows (bool) – zahrnout všechny hlavní energetické toky; nAnchor (int) – volitelný konec hodinového rozsahu.
     * Výstup: array – měřené intervaly EG.D/LINEA; denní VRM se nikdy nerozpočítává.
     * @return array
     */
    private function intervalHistory(string $sRange,string $sMetric,\DateTimeZone $oZone,array $aImports,bool $bFlows=false,int $nAnchor=0): array {
        // Pevné konce čtvrthodin umožňují přesný posun bez překrývání měření.
        $nNow=time();
        $nTo=intdiv($nAnchor>0?min($nAnchor,$nNow):$nNow,900)*900;
        $aBounds=HistoryRange::bounds($sRange,$nTo,0,$oZone);
        $nFrom=(int)(ceil($aBounds['from']/900)*900);
        $nTo=intdiv($aBounds['to'],900)*900;
        return $this->measuredIntervals($nFrom,$nTo,900,$sMetric,$oZone,$aImports,$bFlows);
    }


    //** -------------------------------------------------------------------
    /**
     * Sestaví měřené časové buňky bez překryvu agregátů a bez dělení denních součtů.
     * Vstupy: nFrom, nTo, nStep (int) – skutečné časové hranice a délka buňky 900/3600 s;
     * sMetric (string), oZone (DateTimeZone), aImports (array), bFlows (bool).
     * Výstup: array – každá časová buňka s hodnotou, původem a příznakem dílčího pokrytí.
     * @return array
     */
    private function measuredIntervals(int $nFrom,int $nTo,int $nStep,string $sMetric,\DateTimeZone $oZone,array $aImports,bool $bFlows): array {
        $aLinea=[];
        $aMetrics=array_unique(array_merge([$sMetric],$bFlows?array_keys(EnergyHistoryFormat::LINEA_COLUMNS):[]));
        $aLineaPresent=[];
        foreach([300,900,3600] as $nResolution) {
            if($nResolution>$nStep) continue;
            $nBlockStep=max(900,$nResolution);
            if($nResolution===3600) {
                // Hodinový součet poskládáme z nepřekrývajících se, nejlépe pokrytých čtvrthodin.
                $aHourly=[];
                foreach($aLinea as $sKey=>$aQuarterBlocks) {
                    foreach($aQuarterBlocks as $nQuarter=>$aBlock) {
                        $nHour=$nFrom+intdiv($nQuarter-$nFrom,3600)*3600;
                        $aHourly[$sKey][$nHour]??=['coverage'=>0,'value'=>0.0];
                        $aHourly[$sKey][$nHour]['coverage']+=$aBlock['coverage'];
                        $aHourly[$sKey][$nHour]['value']+=$aBlock['value'];
                    }
                }
                $aLinea=$aHourly;
            }
            $oQb=$this->db->getQueryBuilder();
            $oQb->select('ts','coverage_sec','sample_count',...array_values(EnergyHistoryFormat::LINEA_COLUMNS))
                ->from('hc_gridsight_hist')
                ->where($oQb->expr()->eq('resolution',$oQb->createNamedParameter($nResolution,IQueryBuilder::PARAM_INT)))
                ->andWhere($oQb->expr()->gte('ts',$oQb->createNamedParameter($nFrom,IQueryBuilder::PARAM_INT)))
                ->andWhere($oQb->expr()->lt('ts',$oQb->createNamedParameter($nTo,IQueryBuilder::PARAM_INT)))
                ->orderBy('ts','ASC');
            $oResult=$oQb->executeQuery();
            $aBlocks=[];
            while($aRow=$oResult->fetchAssociative()) {
                $nTs=(int)$aRow['ts'];
                $nBucket=$nFrom+intdiv($nTs-$nFrom,$nBlockStep)*$nBlockStep;
                if($nTs+$nResolution>min($nBucket+$nBlockStep,$nTo) || (int)$aRow['sample_count']<=0 || (int)$aRow['coverage_sec']<=0) continue;
                $aLineaPresent[$nFrom+intdiv($nTs-$nFrom,$nStep)*$nStep]=true;
                foreach($aMetrics as $sKey) {
                    $sColumn=EnergyHistoryFormat::LINEA_COLUMNS[$sKey] ?? null;
                    $vValue=$sColumn!==null ? $aRow[$sColumn] :
                        ($sKey==='net' && isset($aRow['grid_import_mwh'],$aRow['grid_export_mwh']) ?
                            (float)$aRow['grid_import_mwh']-(float)$aRow['grid_export_mwh'] : null);
                    if($vValue===null) continue;
                    $aBlocks[$sKey][$nBucket]??=['coverage'=>0,'value'=>0.0];
                    $aBlocks[$sKey][$nBucket]['coverage']+=min($nResolution,(int)$aRow['coverage_sec']);
                    $aBlocks[$sKey][$nBucket]['value']+=(float)$vValue/1000000;
                }
            }
            $oResult->closeCursor();
            foreach($aBlocks as $sKey=>$aMetricBlocks) {
                foreach($aMetricBlocks as $nBucket=>$aBlock) {
                    if(!isset($aLinea[$sKey][$nBucket]) ||
                        ($aLinea[$sKey][$nBucket]['coverage']<$nBlockStep*0.995 && $aBlock['coverage']>$aLinea[$sKey][$nBucket]['coverage'])) {
                        $aLinea[$sKey][$nBucket]=$aBlock;
                    }
                }
            }
        }
        $aEgd=[];
        $aEgdBuckets=[];
        $oQb=$this->db->getQueryBuilder();
        $oQb->select('ts','import_mwh','export_mwh')->from('hc_gridsight_edg_intervals')
            ->where($oQb->expr()->gte('ts',$oQb->createNamedParameter($nFrom,IQueryBuilder::PARAM_INT)))
            ->andWhere($oQb->expr()->lt('ts',$oQb->createNamedParameter($nTo,IQueryBuilder::PARAM_INT)));
        $oResult=$oQb->executeQuery();
        while($aRow=$oResult->fetchAssociative()) {
            if(!isset($aRow['import_mwh'],$aRow['export_mwh'])) continue;
            $nTs=(int)$aRow['ts'];
            $nBucket=$nFrom+intdiv($nTs-$nFrom,$nStep)*$nStep;
            if($nTs<$nFrom||$nTs+900>min($nBucket+$nStep,$nTo)||($nTs-$nBucket)%900!==0) continue;
            $aEgdBuckets[$nBucket]??=['slots'=>[],'import'=>0.0,'export'=>0.0];
            $aBucket=&$aEgdBuckets[$nBucket];
            if(!isset($aBucket['slots'][$nTs])) {
                $aBucket['slots'][$nTs]=true;
                $aBucket['import']+=(float)$aRow['import_mwh']/1000000;
                $aBucket['export']+=(float)$aRow['export_mwh']/1000000;
            }
            unset($aBucket);
        }
        $oResult->closeCursor();
        // Pouze všechny čtvrthodiny společně tvoří úplný hodinový údaj EG.D.
        foreach($aEgdBuckets as $nBucket=>$aBucket) {
            if(count($aBucket['slots'])*900!==$nStep) continue;
            $aEgd[$nBucket]=['import'=>$aBucket['import'],'export'=>$aBucket['export'],'net'=>$aBucket['import']-$aBucket['export']];
        }
        $aDays=[];
        for($nTs=$nFrom;$nTs<$nTo;$nTs+=$nStep) {
            $aBlock=$aLinea[$sMetric][$nTs]??null;
            $bComplete=$aBlock!==null && $aBlock['coverage']>=$nStep*0.995;
            $vLinea=$bComplete?$aBlock['value']:null;
            $vEgd=$aEgd[$nTs][$sMetric]??null;
            $aDay=[
                'date'=>(new \DateTimeImmutable('@'.$nTs))->setTimezone($oZone)->format('Y-m-d H:i P'),
                'linea'=>$vLinea,'egd'=>$vEgd,'vrm'=>null,'auto'=>$vEgd??$vLinea,'source'=>$vEgd!==null?'EG.D':($vLinea!==null?'LINEA':null),
                'lineaCoverage'=>$aBlock!==null?min(1,$aBlock['coverage']/$nStep):null,
                'lineaPartial'=>$aBlock!==null&&!$bComplete?$aBlock['value']:null,
                'vrmPresent'=>false,'lineaPresent'=>isset($aLineaPresent[$nTs]),'egdPresent'=>isset($aEgdBuckets[$nTs]),'conflict'=>false,'versions'=>[],'raw'=>null,'house'=>null,
            ];
            if($bFlows) {
                foreach(array_keys(EnergyHistoryFormat::LINEA_COLUMNS) as $sKey) {
                    $aFlow=$aLinea[$sKey][$nTs]??null;
                    $bFull=$aFlow!==null && $aFlow['coverage']>=$nStep*0.995;
                    $aDay['flows'][$sKey]=[
                        'linea'=>$bFull?$aFlow['value']:null,
                        'vrm'=>null,'egd'=>$aEgd[$nTs][$sKey]??null,
                        'lineaPartial'=>$aFlow!==null&&!$bFull?$aFlow['value']:null,
                        'lineaCoverage'=>$aFlow!==null?min(1,$aFlow['coverage']/$nStep):null,
                    ];
                }
            }
            $aDays[]=$aDay;
        }
        $oFrom=(new \DateTimeImmutable('@'.$nFrom))->setTimezone($oZone);
        $oTo=(new \DateTimeImmutable('@'.$nTo))->setTimezone($oZone);
        return ['from'=>$oFrom->format('Y-m-d'),'to'=>($nTo>$nFrom?$oTo->modify('-1 second'):$oTo)->format('Y-m-d'),
            'timeFrom'=>$oFrom->format('Y-m-d H:i P'),'timeTo'=>$oTo->format('Y-m-d H:i P'),
            'fromTs'=>$nFrom,'toTsExclusive'=>$nTo,
            'timezone'=>$oZone->getName(),'siteId'=>isset($aImports[0])?(int)$aImports[0]['site_id']:null,
            'interval'=>true,'intervalSeconds'=>$nStep,'latestIntervalEnd'=>intdiv(time(),900)*900,'comparable'=>false,'days'=>$aDays];
    }


    //** -------------------------------------------------------------------
    /**
     * Načte historické ceny SPOT bez sčítání cen nebo dvojího pokrytí.
     * Vstupy: nFrom, nTo (int) – skutečné hranice; nStep (int) – 900 nebo 3600 sekund.
     * Výstup: array – vážené součty ceny a pokryté sekundy. Uložená hodinová cena má přednost.
     * @return array
     */
    private function spotBuckets(int $nFrom,int $nTo,int $nStep): array {
        $aBest=[];
        $oQb=$this->db->getQueryBuilder();
        $oQb->select('hour_ts','price_x10000')->from('hc_gridsight_spot_hour')
            ->where($oQb->expr()->gte('hour_ts',$oQb->createNamedParameter(intdiv($nFrom,3600)*3600,IQueryBuilder::PARAM_INT)))
            ->andWhere($oQb->expr()->lt('hour_ts',$oQb->createNamedParameter($nTo,IQueryBuilder::PARAM_INT)));
        $oResult=$oQb->executeQuery();
        while($aRow=$oResult->fetchAssociative()) {
            if(!isset($aRow['price_x10000'])) continue;
            $nHour=(int)$aRow['hour_ts'];
            $nPrice=(float)$aRow['price_x10000']/10000;
            for($nTs=max($nFrom,$nHour);$nTs<min($nTo,$nHour+3600);$nTs+=$nStep) {
                $nCovered=min($nStep,$nTo-$nTs,$nHour+3600-$nTs);
                $aBest[$nTs]=['weighted'=>$nPrice*$nCovered,'covered'=>$nCovered];
            }
        }
        $oResult->closeCursor();

        // Starší databáze mohou mít cenu přímo v původním bloku. Jen chybějící
        // hodiny/čtvrthodiny se doplňují nepřekrývajícími skutečnými bloky stejného rozlišení.
        if(count($aBest)<intdiv($nTo-$nFrom,$nStep)) {
            foreach([300,900,3600] as $nResolution) {
                if($nResolution>$nStep) continue;
                $oQb=$this->db->getQueryBuilder();
                $oQb->select('ts','coverage_sec','sample_count','spot_x10000')->from('hc_gridsight_hist')
                    ->where($oQb->expr()->eq('resolution',$oQb->createNamedParameter($nResolution,IQueryBuilder::PARAM_INT)))
                    ->andWhere($oQb->expr()->gte('ts',$oQb->createNamedParameter($nFrom,IQueryBuilder::PARAM_INT)))
                    ->andWhere($oQb->expr()->lt('ts',$oQb->createNamedParameter($nTo,IQueryBuilder::PARAM_INT)));
                $oResult=$oQb->executeQuery();
                $aBlocks=[];
                while($aRow=$oResult->fetchAssociative()) {
                    if(!isset($aRow['spot_x10000'])||(int)$aRow['sample_count']<=0||(int)$aRow['coverage_sec']<=0) continue;
                    $nTs=(int)$aRow['ts'];
                    $nBucket=intdiv($nTs,$nStep)*$nStep;
                    if($nBucket<$nFrom||$nTs+$nResolution>min($nTo,$nBucket+$nStep)||($aBest[$nBucket]['covered']??0)>=$nStep) continue;
                    $nCovered=min($nResolution,(int)$aRow['coverage_sec']);
                    $aBlocks[$nBucket]??=['weighted'=>0.0,'covered'=>0];
                    $aBlocks[$nBucket]['weighted']+=(float)$aRow['spot_x10000']/10000*$nCovered;
                    $aBlocks[$nBucket]['covered']+=$nCovered;
                }
                $oResult->closeCursor();
                foreach($aBlocks as $nBucket=>$aBlock) {
                    if($aBlock['covered']>($aBest[$nBucket]['covered']??0)) $aBest[$nBucket]=$aBlock;
                }
            }
        }
        return $aBest;
    }


    //** -------------------------------------------------------------------
    /**
     * Připojí ceny k identickému časovému rozsahu energetické historie; žádná změna energetických součtů.
     * Vstupy: aHistory (array), oZone (DateTimeZone), sMode (string).
     * Výstup: array – denní či čtvrthodinová cena a hodinové body pro krátký kalendářní rozsah.
     * @return array
     */
    private function withSpot(array $aHistory,\DateTimeZone $oZone,string $sMode): array {
        $nFrom=$aHistory['fromTs'];
        $nTo=$aHistory['toTsExclusive'];
        $bInterval=!empty($aHistory['interval']);
        $nStep=$bInterval?($aHistory['intervalSeconds']??900):3600;
        $bAllowed=!in_array($sMode,['vrm','only-egd','compare','difference'],true);
        $aBuckets=$bAllowed?$this->spotBuckets($nFrom,$nTo,$nStep):[];
        $bHourly=!$bInterval&&count($aHistory['days'])<=7;
        $aPeriods=[];
        $aHours=[];
        foreach($aHistory['days'] as $aDay) {
            $sDate=$aDay['date'];
            if($bInterval) {
                $nStart=(new \DateTimeImmutable($sDate))->getTimestamp();
                $nEnd=$nStart+$nStep;
            } else {
                $oDay=EnergyHistoryFormat::day($sDate,$oZone);
                $nStart=$oDay->getTimestamp();
                $nEnd=$oDay->modify('+1 day')->getTimestamp();
            }
            $nWeighted=0.0;
            $nCovered=0;
            for($nTs=$nStart;$nTs<$nEnd;$nTs+=$nStep) {
                $aBucket=$aBuckets[$nTs]??['weighted'=>0.0,'covered'=>0];
                $nWeighted+=$aBucket['weighted'];
                $nCovered+=$aBucket['covered'];
                if($bHourly) $aHours[]=[
                    'date'=>(new \DateTimeImmutable('@'.$nTs))->setTimezone($oZone)->format('Y-m-d H:i P'),
                    'value'=>$aBucket['covered']>0?$aBucket['weighted']/$aBucket['covered']:null,
                    'covered'=>$aBucket['covered'],'seconds'=>$nStep,
                ];
            }
            $aPeriods[]=['date'=>$sDate,'value'=>$nCovered>0?$nWeighted/$nCovered:null,'covered'=>$nCovered,'seconds'=>$nEnd-$nStart];
        }
        $aHistory['spot']=['periods'=>$aPeriods,'hours'=>$aHours,'allowed'=>$bAllowed];
        return $aHistory;
    }


    //** -------------------------------------------------------------------
    /**
     * Zobrazí jednotlivé dny s původem, kvalitou, konflikty a oddělenými hodnotami.
     * Vstupy: sFrom, sTo (string) – volitelné hranice, sMetric, sRange (string) – veličina a předvolba; bFlows (bool) – přidat všechny hlavní toky; nAnchor (int) – volitelný konec hodinového rozsahu, sMode (string) – režim zdrojů pro hranice celé historie.
     * Výstup: array – dny pro zobrazení a agregaci v klientovi, bez jakéhokoli zápisu.
     * @return array
     */
    public function history(string $sFrom, string $sTo, string $sMetric, string $sRange='',bool $bFlows=false,int $nAnchor=0,string $sMode='auto'): array {
        if (!in_array($sMode,['auto','egd','prefer-vrm','prefer-linea','only-egd','vrm','linea','compare','difference'],true)) {
            throw new \InvalidArgumentException('Invalid history preference.');
        }
        $aMetrics = ['pv','house','import','export','net','charge','discharge','direct','batteryHouse','gridHouse','pvShare','batteryShare','gridShare','spot'];
        if (!in_array($sMetric,$aMetrics,true)) {
            throw new \InvalidArgumentException('Invalid history metric.');
        }
        $aImports = $this->rows(self::IMPORTS);
        $sZone = $aImports[0]['timezone'] ?? 'Europe/Prague';
        $oZone = new \DateTimeZone($sZone);
        if (in_array($sRange,['1h','6h','24h'],true)) {
            $aHistory=$this->intervalHistory($sRange,$sMetric,$oZone,$aImports,$bFlows,$nAnchor);
            return $sMetric==='spot'?$this->withSpot($aHistory,$oZone,$sMode):$aHistory;
        }
        if($sRange==='hours') {
            // Prostorový graf načítá nejvýše sedm místních kalendářních dnů na stránku.
            $oStart=EnergyHistoryFormat::day($sFrom,$oZone);
            $oEnd=EnergyHistoryFormat::day($sTo,$oZone);
            if($sTo<$sFrom||$oStart->diff($oEnd)->days>=7) {
                throw new \InvalidArgumentException('Invalid history period.');
            }
            $aHistory=$this->measuredIntervals($oStart->getTimestamp(),$oEnd->modify('+1 day')->getTimestamp(),3600,$sMetric,$oZone,$aImports,$bFlows);
            return $sMetric==='spot'?$this->withSpot($aHistory,$oZone,$sMode):$aHistory;
        }
        [$sFirst,$sLast] = $this->bounds($oZone,$sMode);
        if ($sRange !== '' && $sRange !== 'all') {
            $oToday=new \DateTimeImmutable('today',$oZone);
            $sTo=$oToday->format('Y-m-d');
            $sFrom=match($sRange) {
                'today'=>$sTo,
                'yesterday','two-days'=>$oToday->modify('-1 day')->format('Y-m-d'),
                '7d'=>$oToday->modify('-6 days')->format('Y-m-d'),
                '30d'=>$oToday->modify('-29 days')->format('Y-m-d'),
                default=>(new \DateTimeImmutable('@'.HistoryRange::bounds($sRange,time(),0,$oZone)['from']))->setTimezone($oZone)->format('Y-m-d'),
            };
            if($sRange==='yesterday') $sTo=$sFrom;
        }
        if ($sRange==='all') {
            $sFrom=$sFirst;
            $sTo=$sLast;
        }
        $sFrom = $sFrom ?: $sFirst;
        $sTo = $sTo ?: $sLast;
        $oStart = EnergyHistoryFormat::day($sFrom,$oZone);
        $oEnd = EnergyHistoryFormat::day($sTo,$oZone);
        if ($sTo < $sFrom || $oStart->diff($oEnd)->days >= EnergyHistoryFormat::MAX_DAYS) {
            throw new \InvalidArgumentException('Invalid history period.');
        }
        $aVrm = $this->versions($sFrom,$sTo);
        $aLinea = $this->lineaDays($sFrom,$sTo,$oZone);
        $aEgd = $this->egdDays($sFrom,$sTo,$oZone,true);
        $bComparable = in_array($sMetric,EnergyHistoryFormat::COMPARABLE,true);
        $aDays = [];
        for ($oDay=$oStart; $oDay<=$oEnd; $oDay=$oDay->modify('+1 day')) {
            $sDay = $oDay->format('Y-m-d');
            $aVersions = $aVrm[$sDay] ?? [];
            $aL = $aLinea[$sDay] ?? [];
            $vLinea = !empty($aL['complete']) ? ($aL['values'][$sMetric] ?? null) : null;
            $aRaw = count($aVersions) === 1 ? json_decode($aVersions[0]['payload'],true,32,JSON_THROW_ON_ERROR) : null;
            $aDerived = $aRaw !== null ? EnergyHistoryFormat::derive($aRaw) : [];
            $vVrm = $aDerived[$sMetric] ?? null;
            // EG.D je měření výměny se sítí, nikdy výroby, domu či baterie.
            $vEgd = in_array($sMetric,['import','export','net'],true) ? ($aEgd[$sDay][$sMetric] ?? null) : null;
            $sSource = $vEgd !== null ? 'EG.D' : ($vVrm !== null ? 'VRM' : ($vLinea !== null ? 'LINEA' : null));
            $aDay = [
                'date'=>$sDay,'linea'=>$vLinea,'vrm'=>$vVrm,'egd'=>$vEgd,
                'auto'=>$vEgd ?? $vVrm ?? $vLinea,
                'source'=>$sSource,'lineaCoverage'=>isset($aL['covered']) ? min(1,$aL['covered']/$aL['seconds']) : null,
                'lineaPartial'=>empty($aL['complete']) ? ($aL['values'][$sMetric] ?? null) : null,
                'vrmPresent'=>count($aVersions)>0,'lineaPresent'=>$aL!==[],'egdPresent'=>isset($aEgd[$sDay]),'conflict'=>count($aVersions)>1,
                'versions'=>count($aVersions)>1 ? array_map(static fn(array $aVersion): array => [
                    'id'=>$aVersion['id'],'values'=>json_decode($aVersion['payload'],true,32,JSON_THROW_ON_ERROR),
                ],$aVersions) : [],
                'raw'=>$aRaw, 'house'=>$aDerived['house'] ?? null,
            ];
            if($bFlows) {
                foreach(array_keys(EnergyHistoryFormat::LINEA_COLUMNS) as $sKey) {
                    $aDay['flows'][$sKey]=[
                        'linea'=>!empty($aL['complete'])?($aL['values'][$sKey]??null):null,
                        'vrm'=>$aDerived[$sKey]??null,
                        'egd'=>in_array($sKey,['import','export'],true)?($aEgd[$sDay][$sKey]??null):null,
                        'lineaPartial'=>empty($aL['complete'])?($aL['values'][$sKey]??null):null,
                        'lineaCoverage'=>$aDay['lineaCoverage'],
                    ];
                }
            }
            $aDays[]=$aDay;
        }
        $aHistory=['from'=>$sFrom,'to'=>$sTo,'first'=>$sFirst,'last'=>$sLast,'today'=>(new \DateTimeImmutable('today',$oZone))->format('Y-m-d'),'timezone'=>$sZone,
            'fromTs'=>$oStart->getTimestamp(),'toTsExclusive'=>$oEnd->modify('+1 day')->getTimestamp(),
            'siteId'=>isset($aImports[0]) ? (int)$aImports[0]['site_id'] : null,'comparable'=>$bComparable,'days'=>$aDays];
        return $sMetric==='spot'?$this->withSpot($aHistory,$oZone,$sMode):$aHistory;
    }
}
