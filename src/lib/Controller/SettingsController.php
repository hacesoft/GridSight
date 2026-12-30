<?php

/**
 * Hacesoft GridSight – typová legenda proměnných (maďarská notace).
 * Historie: 2026-12-28 – výchozí paleta a prostorový časový režim.
 * Historie: 2026-12-28 – osobní jednotky a validované barvy energetických karet.
 * Historie: 2026-12-28 – kompaktní ovládání historie a posun časového okna.
 * Historie: 2026-11-21 – bezpečné sjednocení interních lokálních proměnných.
 * Historie: 2026-11-22 – ověření typů, významových komentářů a shody názvů vlastností.
 * Historie: 2026-12-27 – osobní volba priority a rozlišení energetické historie.
 * Historie: 2026-12-27 – nové osobní nastavení automatického rozlišení, kompatibilní se staršími klienty.
 * s – textový řetězec / identifikátor nebo cesta.
 * o – instance objektu nebo výjimka.
 * v – smíšená nebo zatím neurčená hodnota.
 * Výjimka: názvy parametrů PHP metod a veřejných vlastností se nemění,
 * protože jsou součástí rozhraní Nextcloud, DI a pojmenovaných argumentů.
 */

declare(strict_types=1);

namespace OCA\HcGridSight\Controller;

use OCA\HcGridSight\AppInfo\Application;
use OCA\HcGridSight\Service\HistoryService;
use OCA\HcGridSight\Service\LineaApiService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataResponse;
use OCP\IGroupManager;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;

class SettingsController extends Controller {
    private const SETTINGS_NAMESPACE = 'hc_gridsight_main';
    private const ARCHIVE_PREFERENCES = [
        'historySource'=>['auto','prefer-vrm','prefer-linea','only-egd','vrm','linea','compare','difference'],
        'historyEnergyGroup'=>['month','day','year'], // Kompatibilita se starším klientem; nová výchozí volba není měsíční.
        'historyEnergyResolution'=>['auto','day','month','year'],
        'historyEnergyGraphMode'=>['all','selected'],
        'historyEnergyMetric'=>['pv','all','house','grid','battery','import','export','net','charge','discharge','direct','batteryHouse','gridHouse','pvShare','batteryShare','gridShare','spot'],
        'historyOverview'=>['open','closed'],
        'historyArchiveView'=>['2d','3d'],
        'historyArchiveKind'=>['bars','lines','pies','spatial'],
        'historySpatialShape'=>['bars','surface'],
        'historySpatialSmooth'=>['off','on'],
        'historySpatialProjectionX'=>['off','on'],
        'historySpatialProjectionY'=>['off','on'],
        'historySpatialProjectionZ'=>['off','on'],
        'historyEnergyUnit'=>['kwh','auto'],
        'historyCardColors'=>['on','off'],
        'historyLifetime'=>['open','closed'],
        'historyLifetimeDetails'=>['open','closed'],
        'historyMeasurementDetails'=>['open','closed'],
        'historyValues'=>['open','closed'],
        'historyEnergyRange'=>['this-year','1h','6h','24h','7d','30d','today','yesterday','two-days','3m','this-half-year','6m','12m','2y','all','custom'],
    ];
    private const HISTORY_CARD_COLOR_DEFAULTS = [
        'historyColorPv'=>'#e0b56d',
        'historyColorHouse'=>'#91c36b',
        'historyColorGrid'=>'#df666c',
        'historyColorBattery'=>'#78afd3',
    ];
    private const HISTORY_CARD_COLOR_LEGACY = [
        'historyColorPv'=>'#d6a313',
        'historyColorHouse'=>'#159c9c',
        'historyColorGrid'=>'#3787d1',
        'historyColorBattery'=>'#36a76f',
    ];
    private const CHART_SERIES = ['pv','house','grid','export','battery','soc','spot','batteryTemp','rackTemp','inverter1Temp','inverter2Temp','inverter3Temp','forecastPv','forecastHouse'];

    /**
     * Inicializuje instanci a převezme požadované závislosti.
     *
     * Vstupy: `$request` (IRequest) – HTTP požadavek Nextcloudu; `$linea` (LineaApiService) – klient HTTP rozhraní Node-RED LINEA; `$history` (HistoryService) – přístup k historii a sběrači; `$userSession` (IUserSession) – aktuální uživatelská relace; `$groupManager` (IGroupManager) – správa skupin a přístupových práv; `$config` (IConfig) – konfigurace aplikace Nextcloud.
     * Výstup: `void` – nastaví závislosti nebo počáteční stav instance; konstruktor žádnou hodnotu nevrací.
     *
     * @param IRequest $request HTTP požadavek Nextcloudu
     * @param LineaApiService $linea klient HTTP rozhraní Node-RED LINEA
     * @param HistoryService $history přístup k historii a sběrači
     * @param IUserSession $userSession aktuální uživatelská relace
     * @param IGroupManager $groupManager správa skupin a přístupových práv
     * @param IConfig $config konfigurace aplikace Nextcloud
     * @return void nastaví závislosti nebo počáteční stav instance; konstruktor žádnou hodnotu nevrací
     */
    public function __construct(
        IRequest $request,
        private LineaApiService $linea,
        private HistoryService $history,
        private IUserSession $userSession,
        private IGroupManager $groupManager,
        private IConfig $config,
    ) {
        parent::__construct(Application::APP_ID, $request);
    }

    /**
     * Načte administrátorská a osobní nastavení GridSight.
     *
     * Vstupy: `$namespace` (string) – technický prostor nastavení hc_gridsight_main.
     * Výstup: `DataResponse` – JSON s nastavením LINEA a uživatelskými přepínači grafů.
     *
     * @param string $namespace technický prostor nastavení hc_gridsight_main
     * @return DataResponse JSON s nastavením LINEA a uživatelskými přepínači grafů
     */
    #[NoAdminRequired]
    public function get(string $namespace = ''): DataResponse {
        if ($namespace !== self::SETTINGS_NAMESPACE) {
            return new DataResponse(['error' => 'Invalid settings namespace.'], 400);
        }

        $values = [
            'baseUrl' => $this->linea->getBaseUrl(),
            'refreshSeconds' => $this->linea->getRefreshSeconds(),
            'historyEnabled' => $this->history->isEnabled(),
            'canConfigure' => $this->isAdmin(),
        ];
        $sUserId = $this->userSession->getUser()?->getUID();
         $values['history3dInvert'] = $sUserId !== null && $this->config->getUserValue($sUserId, Application::APP_ID, 'history3dInvert', '0') === '1';
        foreach (self::CHART_SERIES as $vSeries) {
            $values['chart_' . $vSeries] = $sUserId === null ||
                $this->config->getUserValue($sUserId, Application::APP_ID, 'chart_' . $vSeries, '1') !== '0';
        }
        foreach (self::ARCHIVE_PREFERENCES as $sKey=>$aAllowed) {
            $sValue = $sUserId !== null ? $this->config->getUserValue($sUserId,Application::APP_ID,$sKey,$aAllowed[0]) : $aAllowed[0];
            // Starou nejednoznačnou volbu EG.D převedeme na skutečnou přednost.
            if ($sKey==='historySource' && $sValue==='egd') $sValue='auto';
            $values[$sKey] = in_array($sValue,$aAllowed,true) ? $sValue : $aAllowed[0];
        }
        $bLegacyPalette=$sUserId!==null && $this->config->getUserValue($sUserId,Application::APP_ID,'historyColorPalette','1')==='1';
        foreach (self::HISTORY_CARD_COLOR_DEFAULTS as $sKey=>$sDefault) {
            $sValue=$sUserId!==null ? $this->config->getUserValue($sUserId,Application::APP_ID,$sKey,$sDefault) : $sDefault;
            $sValue=strtolower($sValue);
            $values[$sKey]=preg_match('/^#[0-9a-f]{6}$/iD',$sValue)&&!($bLegacyPalette&&$sValue===self::HISTORY_CARD_COLOR_LEGACY[$sKey])?$sValue:$sDefault;
        }
        foreach (['historyDateFrom','historyDateTo'] as $sKey) {
            $sValue=$sUserId!==null ? $this->config->getUserValue($sUserId,Application::APP_ID,$sKey,'') : '';
            $values[$sKey]=self::isHistoryDate($sValue)?$sValue:'';
        }
        $sAnchor=$sUserId!==null ? $this->config->getUserValue($sUserId,Application::APP_ID,'historyIntervalAnchor','0') : '0';
        $values['historyIntervalAnchor']=preg_match('/^\d{1,10}$/D',$sAnchor)?$sAnchor:'0';
        return new DataResponse(['values' => $values]);
    }

    //** -------------------------------------------------------------------
    /**
     * Ověří datum osobního výběru historie bez převodu časové zóny.
     * Vstupy: vValue (mixed) – datum ISO YYYY-MM-DD.
     * Výstup: bool – skutečné kalendářní datum.
     * @return bool
     */
    private static function isHistoryDate(mixed $vValue): bool {
        return is_string($vValue) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$vValue,$aParts)===1
            && checkdate((int)$aParts[2],(int)$aParts[3],(int)$aParts[1]);
    }


    /**
     * Ověří oprávnění a uloží požadované nastavení GridSight.
     *
     * Vstupy: `$values` (array) – mapa ukládaných nastavení nebo diagnostiky; `$namespace` (string) – technický prostor nastavení hc_gridsight_main.
     * Výstup: `DataResponse` – JSON s potvrzeným nastavením nebo chybou přístupových práv.
     *
     * @param array $values mapa ukládaných nastavení nebo diagnostiky
     * @param string $namespace technický prostor nastavení hc_gridsight_main
     * @return DataResponse JSON s potvrzeným nastavením nebo chybou přístupových práv
     */
    #[NoAdminRequired]
    public function save(array $values = [], string $namespace = ''): DataResponse {
        if ($namespace !== self::SETTINGS_NAMESPACE) {
            return new DataResponse(['error' => 'Invalid settings namespace.'], 400);
        }

        try {
            $sUserId = $this->userSession->getUser()?->getUID();
            if ($sUserId === null) return new DataResponse(['error' => 'A user session is required.'], 401);
            if (!$this->isAdmin() && (array_key_exists('baseUrl', $values) || array_key_exists('historyEnabled', $values))) {
                return new DataResponse(['error' => 'Administrator privileges are required for global LINEA settings.'], 403);
            }
            // Zpětná kompatibilita staršího klienta; uložíme novou jednoznačnou hodnotu.
            if (($values['historySource']??null)==='egd') $values['historySource']='auto';
            foreach (self::ARCHIVE_PREFERENCES as $sKey=>$aAllowed) {
                if (array_key_exists($sKey,$values) && !in_array($values[$sKey],$aAllowed,true)) {
                    throw new \InvalidArgumentException('Invalid history preference.');
                }
            }
            foreach (self::HISTORY_CARD_COLOR_DEFAULTS as $sKey=>$sDefault) {
                if (array_key_exists($sKey,$values) &&
                    (!is_string($values[$sKey]) || !preg_match('/^#[0-9a-f]{6}$/iD',$values[$sKey]))) {
                    throw new \InvalidArgumentException('Invalid history card color.');
                }
            }
            if (array_key_exists('historyIntervalAnchor',$values) &&
                (!is_string($values['historyIntervalAnchor']) || !preg_match('/^\d{1,10}$/D',$values['historyIntervalAnchor']))) {
                throw new \InvalidArgumentException('Invalid history period.');
            }
            foreach (['historyDateFrom','historyDateTo'] as $sKey) {
                if (array_key_exists($sKey,$values) && !self::isHistoryDate($values[$sKey])) {
                    throw new \InvalidArgumentException('Invalid history period.');
                }
            }
            if (($values['historyEnergyRange']??null)==='custom' &&
                (!isset($values['historyDateFrom'],$values['historyDateTo']) || $values['historyDateFrom']>$values['historyDateTo'])) {
                throw new \InvalidArgumentException('Invalid history period.');
            }
            foreach (['historyDateFrom','historyDateTo'] as $sKey) {
                if (array_key_exists($sKey,$values)) $this->config->setUserValue($sUserId,Application::APP_ID,$sKey,$values[$sKey]);
            }
            if (array_key_exists('historyIntervalAnchor',$values)) {
                $this->config->setUserValue($sUserId,Application::APP_ID,'historyIntervalAnchor',$values['historyIntervalAnchor']);
            }
            foreach (self::ARCHIVE_PREFERENCES as $sKey=>$aAllowed) {
                if (array_key_exists($sKey,$values)) {
                    $this->config->setUserValue($sUserId,Application::APP_ID,$sKey,$values[$sKey]);
                }
            }
            if (array_intersect_key($values,self::HISTORY_CARD_COLOR_DEFAULTS)) {
                $bLegacyPalette=$this->config->getUserValue($sUserId,Application::APP_ID,'historyColorPalette','1')==='1';
                foreach (self::HISTORY_CARD_COLOR_DEFAULTS as $sKey=>$sDefault) {
                    if (array_key_exists($sKey,$values)) {
                        $this->config->setUserValue($sUserId,Application::APP_ID,$sKey,strtolower($values[$sKey]));
                    } elseif ($bLegacyPalette && strtolower($this->config->getUserValue($sUserId,Application::APP_ID,$sKey,''))===self::HISTORY_CARD_COLOR_LEGACY[$sKey]) {
                        $this->config->setUserValue($sUserId,Application::APP_ID,$sKey,$sDefault);
                    }
                }
                $this->config->setUserValue($sUserId,Application::APP_ID,'historyColorPalette','2');
            }
            if (array_key_exists('history3dInvert', $values)) {
                if (!is_bool($values['history3dInvert'])) throw new \InvalidArgumentException('Invalid 3D mouse preference');
                $this->config->setUserValue($sUserId, Application::APP_ID, 'history3dInvert', $values['history3dInvert'] ? '1' : '0');
            }
            foreach (self::CHART_SERIES as $vSeries) {
                $sKey = 'chart_' . $vSeries;
                if (!array_key_exists($sKey, $values)) continue;
                if (!is_bool($values[$sKey])) throw new \InvalidArgumentException('Invalid chart series preference: ' . $sKey);
            }
            foreach (self::CHART_SERIES as $vSeries) {
                $sKey = 'chart_' . $vSeries;
                if (!array_key_exists($sKey, $values)) continue;
                $this->config->setUserValue($sUserId, Application::APP_ID, $sKey, $values[$sKey] ? '1' : '0');
            }
            if (array_key_exists('refreshSeconds', $values)) {
                $this->linea->setRefreshSeconds((int)$values['refreshSeconds']);
            }

            if ($this->isAdmin()) {
                if (array_key_exists('baseUrl', $values)) {
                    $this->linea->setBaseUrl((string)$values['baseUrl']);
                }
                if (array_key_exists('historyEnabled', $values)) {
                    $this->history->setEnabled((bool)$values['historyEnabled']);
                }
            }

            return $this->get(self::SETTINGS_NAMESPACE);
        } catch (\Throwable $oE) {
            return new DataResponse(['error' => $oE->getMessage()], 400);
        }
    }

    /**
     * Provede test připojení k zadanému nebo uloženému LINEA API.
     *
     * Vstupy: `$baseUrl` (string) – základní URL LINEA pro kontrolu spojení.
     * Výstup: `DataResponse` – JSON s výsledkem ověření LINEA health na požadované URL.
     *
     * @param string $baseUrl základní URL LINEA pro kontrolu spojení
     * @return DataResponse JSON s výsledkem ověření LINEA health na požadované URL
     */
    #[NoAdminRequired]
    public function testConnection(string $baseUrl = ''): DataResponse {
        if (!$this->isAdmin()) {
            return new DataResponse(['ok' => false, 'error' => 'Administrator privileges are required.'], 403);
        }

        try {
            $vHealth = trim($baseUrl) !== '' ? $this->linea->healthAt($baseUrl) : $this->linea->health();
            return new DataResponse(['ok' => true, 'health' => $vHealth]);
        } catch (\Throwable $oE) {
            return new DataResponse(['ok' => false, 'error' => $oE->getMessage()], 502);
        }
    }

    /**
     * Ověří oprávnění přihlášeného uživatele ke správě společných dat.
     *
     * Vstupy: žádné vstupní parametry.
     * Výstup: `bool` – true pouze u uživatele oprávněného provádět administrátorské změny.
     * @return bool true pouze u uživatele oprávněného provádět administrátorské změny
     */
    private function isAdmin(): bool {
        $sUserId = $this->userSession->getUser()?->getUID();
        return $sUserId !== null && $this->groupManager->isAdmin($sUserId);
    }
}
