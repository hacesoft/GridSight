<?php
/**
 * GridSight – rozhraní pro správu a čtení energetických archivů.
 * typová legenda proměnných: s = text, a = pole, o = objekt.
 * Historie: 2026-12-28 – kompaktní ovládání historie a posun časového okna.
 * Historie: 2026-12-27 – administrátorský import HEHF ze souboru nebo Nextcloud Files.
 */
declare(strict_types=1);

namespace OCA\HcGridSight\Controller;

use OCA\HcGridSight\AppInfo\Application;
use OCA\HcGridSight\Service\EnergyHistoryFormat;
use OCA\HcGridSight\Service\EnergyHistoryStore;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataResponse;
use OCP\Files\File;
use OCP\Files\IRootFolder;
use OCP\IRequest;
use OCP\IUserSession;

final class EnergyHistoryController extends Controller {
    //** -------------------------------------------------------------------
    /**
     * Převezme Nextcloud požadavek, služby historie a přístup do Files.
     * Vstupy: httpRequest (IRequest), store (EnergyHistoryStore), root (IRootFolder), users (IUserSession).
     * Výstup: void.
     * @return void
     */
    public function __construct(
        private IRequest $httpRequest,
        private EnergyHistoryStore $store,
        private IRootFolder $root,
        private IUserSession $users,
    ) {
        parent::__construct(Application::APP_ID,$httpRequest);
    }


    //** -------------------------------------------------------------------
    /**
     * Načte jediný soubor z uploadu nebo čitelného uživatelského úložiště.
     * Vstupy: sPath (string) – cesta relativní k aktuální složce Files nebo prázdná pro upload.
     * Výstup: array – ověřený dokument a jméno souboru; nezapisuje do DB.
     * @return array
     */
    private function readFile(string $sPath): array {
        if ($sPath !== '') {
            $sUid = $this->users->getUser()?->getUID();
            if ($sUid === null || strlen($sPath)>4096 || str_contains($sPath,"\0")
                || preg_match('~(?:^|/)\.\.(?:/|$)~',$sPath)) {
                throw new \InvalidArgumentException('Invalid Nextcloud file path.');
            }
            try {
                $oFile = $this->root->getUserFolder($sUid)->get(ltrim($sPath,'/'));
                if (!$oFile instanceof File || !$oFile->isReadable()) {
                    throw new \InvalidArgumentException('History file is not readable.');
                }
                if ($oFile->getSize() > EnergyHistoryFormat::MAX_BYTES) {
                    throw new \InvalidArgumentException('History file is too large.');
                }
                $sName = $oFile->getName();
                $oStream = $oFile->fopen('r');
                if (!is_resource($oStream)) {
                    throw new \InvalidArgumentException('History file is not readable.');
                }
                try {
                    $sJson = stream_get_contents($oStream,EnergyHistoryFormat::MAX_BYTES+1);
                } finally {
                    fclose($oStream);
                }
                if ($sJson === false) {
                    throw new \InvalidArgumentException('History file is not readable.');
                }
            } catch (\OCP\Files\NotFoundException | \OCP\Files\NotPermittedException $oError) {
                throw new \InvalidArgumentException('History file is not readable.',0,$oError);
            }
        } else {
            $aUpload = $this->httpRequest->getUploadedFile('file');
            if (!is_array($aUpload) || ($aUpload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK
                || !is_string($aUpload['tmp_name'] ?? null) || !is_uploaded_file($aUpload['tmp_name'])) {
                throw new \InvalidArgumentException('History file upload failed.');
            }
            if (($aUpload['size'] ?? PHP_INT_MAX) > EnergyHistoryFormat::MAX_BYTES) {
                throw new \InvalidArgumentException('History file is too large.');
            }
            $sName = basename((string)($aUpload['name'] ?? 'history.json'));
            $sJson = file_get_contents($aUpload['tmp_name'], false, null, 0, EnergyHistoryFormat::MAX_BYTES+1);
            if ($sJson === false) {
                throw new \InvalidArgumentException('History file is not readable.');
            }
        }
        $sName = mb_substr($sName,0,255);
        return [EnergyHistoryFormat::parse($sJson),$sName];
    }


    //** -------------------------------------------------------------------
    /**
     * Vrátí náhled před importem; standardní ochrana Nextcloudu vyžaduje správce a CSRF.
     * Vstupy: path (string), target (string) – aktuální instalace GridSight.
     * Výstup: DataResponse – náhled nebo chyba validace (HTTP 400).
     * @return DataResponse
     */
    public function preview(string $path='', string $target=''): DataResponse {
        try {
            if ($target !== 'default') {
                throw new \InvalidArgumentException('Invalid GridSight installation.');
            }
            [$aImport,$sName] = $this->readFile($path);
            return new DataResponse(['ok'=>true,'data'=>$this->store->preview($aImport)+['fileName'=>$sName]]);
        } catch (\InvalidArgumentException $oError) {
            return new DataResponse(['ok'=>false,'error'=>$oError->getMessage()],400);
        }
    }


    //** -------------------------------------------------------------------
    /**
     * Znovu ověří soubor, porovná otisk náhledu a potvrdí jedinou transakci.
     * Vstupy: path (string), target (string), expectedId (string).
     * Výstup: DataResponse – výsledek nebo chyba; zápis pouze do importních tabulek.
     * @return DataResponse
     */
    public function commit(string $path='', string $target='', string $expectedId=''): DataResponse {
        try {
            if ($target !== 'default') {
                throw new \InvalidArgumentException('Invalid GridSight installation.');
            }
            [$aImport,$sName] = $this->readFile($path);
            return new DataResponse(['ok'=>true,'data'=>$this->store->commit($aImport,$sName,$expectedId)]);
        } catch (\InvalidArgumentException $oError) {
            return new DataResponse(['ok'=>false,'error'=>$oError->getMessage()],400);
        }
    }


    //** -------------------------------------------------------------------
    /**
     * Poskytne importní evidenci správci.
     * Vstupy: žádné.
     * Výstup: DataResponse – seznam importů.
     * @return DataResponse
     */
    public function imports(): DataResponse {
        return new DataResponse(['ok'=>true,'data'=>$this->store->imports()]);
    }


    //** -------------------------------------------------------------------
    /**
     * Odstraní konkrétní import jako správce.
     * Vstupy: id (string) – otisk importu.
     * Výstup: DataResponse – potvrzení nebo validační chyba; původní měření nemění.
     * @return DataResponse
     */
    public function deleteImport(string $id): DataResponse {
        try {
            $this->store->deleteImport($id);
            return new DataResponse(['ok'=>true]);
        } catch (\InvalidArgumentException $oError) {
            return new DataResponse(['ok'=>false,'error'=>$oError->getMessage()],400);
        }
    }


    //** -------------------------------------------------------------------
    /**
     * Čtení energetických statistik je dostupné stejně jako běžná historie GridSight.
     * Vstupy: from, to, metric, range (string) – místní období a veličina; range=hours načte skutečné hodiny nejvýše sedmi místních dnů; flows (string) – hodnota 1 přidá všechny hlavní toky; anchor (string) – volitelný konec hodinového období v unixových sekundách; source (string) – režim zdrojů pro hranice Vše.
     * Výstup: DataResponse – zdrojové denní nebo skutečné intervalové hodnoty.
     * @return DataResponse
     */
    #[NoAdminRequired]
    public function history(string $from='', string $to='', string $metric='pv', string $range='', string $flows='', string $anchor='', string $source='auto'): DataResponse {
        try {
            if ($anchor !== '' && !preg_match('/^\d{1,10}$/D', $anchor)) {
                throw new \InvalidArgumentException('Invalid history period.');
            }
            return new DataResponse(['ok'=>true,'data'=>$this->store->history($from,$to,$metric,$range,$flows==='1',(int)$anchor,$source)]);
        } catch (\InvalidArgumentException $oError) {
            return new DataResponse(['ok'=>false,'error'=>$oError->getMessage()],400);
        }
    }
}
