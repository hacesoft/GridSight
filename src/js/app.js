/**
 * Hacesoft GridSight – legenda maďarské notace proměnných.
 * s – řetězec, identifikátor, formátovaná hodnota.
 * n – číslo, časový údaj či souřadnice.
 * b – logický stav (true/false).
 * a – pole či posloupnost prvků.
 * o – objekt, DOM prvek, událost nebo výjimka.
 * v – hodnota s nejednoznačným či proměnlivým typem.
 * m – mapa klíčů na hodnoty.
 * fn – funkce nebo callback.
 * Historie: 2026-12-29 – plynulá aktualizace historie, celý 3D rozsah, řezy a samostatné okno.
 * Historie: 2026-12-28 – spojitá prostorová plocha, vizuální vyhlazení špiček, řezy os X/Y.
 * Historie: 2026-12-28 – prostorové řádky měsíců/dnů s jejich skutečnými denními/hodinovými buňkami.
 * Historie: 2026-12-28 – součty směrových podílů, kalendářní 3D a historie SPOT.
 * Historie: 2026-12-28 – shodný zdroj a rozsah, měřené součty a kontrolní bilance.
 * Historie: 2026-12-28 – čtyři karty, společná kvalita a prostorový časový graf.
 * Historie: 2026-12-28 – vlastní barvy a jednotky energetických souhrnů.
 * Historie: 2026-12-28 – krátký formát dat, samostatné osobní podrobnosti měření.
 * Historie: 2026-12-28 – sjednocení historie, celkové statistiky a více typů grafů.
 * Historie: 2026-12-28 – kompaktní ovládání historie a posun časového okna.
 * Historie: 2026-11-21 – revize vnitřních názvů, komentářů a typových předpon.
 * Historie: 2026-11-22 – kontrola typů, callbacků a konkrétních návratových hodnot.
 * Historie: 2026-11-22 – oddělené údaje pro denní dodávku (kWh) a hrubý výnos (Kč).
 * Historie: 2026-11-22 – jednotný panel: hrubý výnos v Kč za dodanou energii v kWh.
 * Historie: 2026-11-23 – bateriové součty od počátku uchované historie GridSight.
 * Historie: 2026-11-23 – účinnost nad 100 % je nedostupná (pomlčka).
 * Historie: 2026-11-23 – odstraněno duplicitní vykreslení predikcí v SPOT; hodnoty zůstávají v kartách FVE a domu.
 * Historie: 2026-12-16 – jednotná odolná obnova LINEA, měření stáří a ochrana uložené LIVE cache.
 * Historie: 2026-12-18 – samostatná stránka About a výsuvné menu pro všechny šířky.
 * Historie: 2026-12-27 – import HEHF a souhrny energie s původem dat.
 * Historie: 2026-12-27 – rozlišení přednosti EG.D a výhradního síťového měření.
 * Historie: 2026-12-27 – automatické rozlišení historie podle skutečné délky období.
 * Historie: 2026-12-27 – všechny energetické grafy a souhrny respektují prioritu zdrojů.
 * Výjimky: názvy konstant a externích API polí se nemění kvůli kompatibilitě.
 */
(/**
 * Inicializuje soukromý JavaScript modul, zaregistruje jeho obsluhu a izoluje proměnné od ostatních aplikací.
 * Vstupy: žádné.
 * Výstup: `void` – provede inicializační a životní cyklus modulu bez veřejné návratové hodnoty.
 */ () => {
'use strict';
const APP='hc_gridsight';
const EXPECTED_API_SCHEMA=1;
let fnCurrentCleanup=null;
let bPageClosed=false,bStarted=false;

/**
 * Zobrazí chybový stav při neúspěšné inicializaci aplikace.
 * Vstupy: `oRoot` (object) – kořenový DOM prvek; `sTitle` (string) – nadpis chybového panelu; `sDetail` (string) – podrobná zpráva o chybě.
 * Výstup: `void` – nahradí kontejner přístupným upozorněním o chybě inicializace.
 */
function showStartupError(oRoot,sTitle,sDetail){
 oRoot.className='hc-app-startup-error';
 oRoot.replaceChildren();
 const oHeading=document.createElement('h2');oHeading.textContent=sTitle;
 const oMessage=document.createElement('p');oMessage.textContent=sDetail;
 oRoot.append(oHeading,oMessage);
}

/**
 * Připojí hlavní rozhraní do Nextcloudu a zaregistruje jeho životní cyklus.
 * Vstupy: `oBootstrapRoot` (object) – DOM kontejner pro aplikaci Nextcloud; `CORE` (mixed) – instance Hacesoft Shared App Core.
 * Výstup: `Promise<function>` – po inicializaci vrátí funkci pro korektní odpojení aplikace.
 */
async function mountApplication(oBootstrapRoot,CORE){
 let bDisposed=false;
 const oLifetime=new AbortController();
 const APP_VERSION=String(oBootstrapRoot.dataset.appVersion||'');
 const CORE_MIN_VERSION=String(oBootstrapRoot.dataset.requiredCoreVersion||'0.18.8');
 CORE.about.register({id:APP,name:'GridSight',version:APP_VERSION,repository:'https://github.com/hacesoft/GridSight',releaseNotes:'https://github.com/hacesoft/GridSight/releases',documentation:'https://github.com/hacesoft/GridSight#readme',core:'>='+CORE_MIN_VERSION});
 const oShellTemplate=document.getElementById('lm-app-shell-template');
 if(!(oShellTemplate instanceof HTMLTemplateElement))throw new Error('LINEA Monitor shell template is missing.');
 const oShellFragment=oShellTemplate.content.cloneNode(true);
 oBootstrapRoot.replaceChildren(oShellFragment);
 oShellTemplate.remove();
 oBootstrapRoot.classList.add('lm-app','hc-shared-app-core-layout');
 let nLastLayoutWidth=0;
  /**
 * Při změně skutečné šířky pracovní plochy naplánuje nové vykreslení grafu historie či denního SPOT přehledu.
 * Vstupy: `{width}` (object) – nová šířka pracovního prostoru od Shared App Core.
 * Výstup: `void` – při stejné šířce nic neprovede, jinak aktualizuje graf v následujícím snímku.
 */
 const fnHandleCoreLayoutResize=({width})=>{
  // Pinch changes visualViewport, not the CSS width of the allocated app area.
  if(width===nLastLayoutWidth)return;
  nLastLayoutWidth=width;
  window.requestAnimationFrame(/**
 * Provede naplánované překreslení grafu při následujícím animačním snímku.
 * Vstupy: žádné.
 * Výstup: void – změna grafu bez návratové hodnoty.
 */ ()=>{
   if(bDisposed)return;
   if(activeTab()==='history'&&aHistoryPoints.length>1)renderPowerChart(aHistoryPoints);
   else if(activeTab()==='live'&&vLatestStatus)renderSpotSchedule(vLatestStatus);
  });
 };
 const oLayoutController=CORE.layout.observe(oBootstrapRoot,{
  heightMode:'container',
  topOffset:0,
  onResize:fnHandleCoreLayoutResize,
 });
 oLayoutController.refresh('manual');
const LOGGER=CORE.logger;
/**
 * Vrátí DOM prvek GridSight podle HTML ID.
 * Vstupy: `sId` (string) – ID HTML prvku nebo šablony.
 * Výstup: `HTMLElement|null` – nalezený prvek nebo null.
 */
const $=sId=>document.getElementById(sId);
/**
 * Bezpečně escapuje text před vložením do HTML.
 * Vstupy: `sS` (string) – textový identifikátor nebo popisek.
 * Výstup: `string` – HTML-safe text s escapovanými nebezpečnými znaky.
 */
const esc=sS=>String(sS??'').replace(/[&<>'"]/g,/**
 * Nahradí speciální HTML znaky jejich bezpečnými entitami podle převodní tabulky.
 * Vstupy: `vC` (mixed) – znak pro HTML escapování.
 * Výstup: `string` – příslušná escapovaná HTML entita.
 */ vC=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[vC]));
/**
 * Rozpozná dostupnou konečnou číselnou hodnotu.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `boolean` – true pouze pro dostupnou konečnou číselnou hodnotu.
 */
const isValue=vV=>vV!==null&&vV!==undefined&&vV!==''&&Number.isFinite(Number(vV));
/**
 * Převede číslo na formátovaný text nebo pomlčku při nedostupnosti.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null; `nD` (number) – počet desetinných míst.
 * Výstup: `string` – číslo na požadovaná desetinná místa, jinak pomlčka.
 */
const num=(vV,nD=0)=>isValue(vV)?Number(vV).toFixed(nD):'—';
/**
 * Převede logický stav na lokalizovaný zapnuto/vypnuto.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `string` – lokalizované „Zapnuto“/„Vypnuto“ nebo pomlčka.
 */
const onoff=vV=>vV===true?t(APP,'On'):vV===false?t(APP,'Off'):'—';
/**
 * Převede logický stav na lokalizované ano/ne.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `string` – lokalizované „Ano“/„Ne“ nebo pomlčka.
 */
const yesno=vV=>vV===true?t(APP,'Yes'):vV===false?t(APP,'No'):'—';
const HELP={
 'energy.pv.powerW':t(APP,'Total instantaneous PV power. Source: LINEA / MPPT.'),
 'energy.pv.strings[].powerW':t(APP,'Instantaneous power of a specific MPPT string.'),
 'energy.pv.strings[].pvVoltageV':t(APP,'PV voltage of a specific MPPT string.'),
 'energy.pv.strings[].pvCurrentA':t(APP,'Calculated current of the PV string (power / PV voltage).'),
 'energy.pv.strings[].yieldTodayKWh':t(APP,"Today's yield of a specific MPPT string."),
 'energy.house.powerW':t(APP,'Total instantaneous house consumption.'),
 'energy.house.phases':t(APP,'Instantaneous house consumption split across phases L1, L2 and L3.'),
 'energy.grid.powerW':t(APP,'Power flow between the site and the grid. Positive means import, negative means export.'),
 'energy.grid.phases':t(APP,'Power flow between the site and the grid on each phase. Positive is import, negative is export.'),
 'energy.battery.socPct':t(APP,'Current battery state of charge.'),
 'energy.battery.powerW':t(APP,'Instantaneous battery power. Positive means charging, negative means discharging.'),
 'energy.battery.currentA':t(APP,'Instantaneous battery current.'),
 'energy.battery.voltageV':t(APP,'Current battery voltage.'),
 'energy.battery.batteryLifeSocLimitPct':t(APP,'Lower BatteryLife / ESS SOC limit.'),
 'ess.decision.gridPointW':t(APP,'Resulting requested Grid Point calculated by LINEA control logic.'),
 'ess.decision.predictionActive':t(APP,'Whether prediction logic is active in the current decision.'),
 'ess.decision.exportAllowed':t(APP,'Whether the current LINEA decision allows grid export.'),
 'ess.decision.reason':t(APP,'Machine-readable and optionally human-readable description of the current ESS decision.'),
 'ess.switches':t(APP,'Current states of the main ESS switches and strategies in LINEA.'),
 'ess.switches.controlModeEssAcGrid':t(APP,'Selects the ESS control target. On = AC Grid Set Point 2716/2717 (INT32, runtime RAM value refreshed periodically). Off = legacy ESS Control Loop Setpoint 2700 (INT16, written only on change).'),
 'ess.switches.spotGridCharging':t(APP,'Automatic battery charging from the grid during the cheapest continuous block of hours. Uses charging duration, maximum acceptable price and MAX Grid Point.'),
 'ess.switches.gridCharging':t(APP,'Immediate battery charging from the grid to the configured target SOC. The function turns off after the target SOC is reached.'),
 'ess.switches.gridConsumption':t(APP,'Allows use of the configured Grid Point / grid consumption within the main ESS logic.'),
 'ess.switches.energyThresholdInjector':t(APP,'A specific function that can set Grid Point when sufficient PV surplus is available. Surplus is evaluated from PV production, house consumption and balancing reserve.'),
 'ess.switches.nonBatteryPriority':t(APP,'Mode that limits unnecessary battery discharge at high consumption; missing power may be taken from the grid instead.'),
 'ess.switches.delayCharging':t(APP,'Delays normal battery charging during the configured time window so capacity remains available for expected later PV production.'),
 'ess.switches.dynamicSocReserve':t(APP,'Dynamically raises the morning SOC reserve so the battery has enough energy until usable PV production begins.'),
 'ess.switches.predictionThreshold':t(APP,'Requires sufficient predicted production for selected operations. Used especially for Morning Peak and Delay Charging.'),
 'ess.switches.socDeltaBeforeExport':t(APP,'During Delay Charging, allows export only after the defined SOC threshold is reached so a minimum energy reserve remains.'),
 'ess.switches.morningPeakBatterySales':t(APP,'Battery energy sale during the selected morning price peak when SOC, price, export and optional prediction conditions are met.'),
 'ess.switches.eveningPeakBatterySales':t(APP,'Battery energy sale during the selected evening price peak when SOC, price and export permission conditions are met.'),
 'ess.settings.balancingReserveW':t(APP,'Balancing power reserve used by LINEA.'),
 'ess.settings.setGridValueW':t(APP,'User-configured grid target value.'),
 'ess.settings.maxGridPointW':t(APP,'Power limit used for some battery operations, for example Morning/Evening Peak, GRID CHARGING and Spot-Grid Charging. It is not the same as Maximum Grid Feed-In register 2706.'),
 'ess.settings.spotThresholdPrice':t(APP,'Price threshold of the SPOT strategy.'),
 'ess.settings.morningSocSalesPct':t(APP,'Minimum fixed SOC reserve for morning battery sale. With Dynamic SOC Reserve active, the resulting reserve may be increased.'),
 'ess.settings.eveningSocSalesPct':t(APP,'Minimum SOC threshold for evening battery sale during the price peak.'),
 'ess.settings.gridChargingSocPct':t(APP,'Target SOC for manual GRID CHARGING. Grid charging turns itself off after this SOC is reached.'),
 'ess.settings.predictionThresholdKWh':t(APP,'Minimum predicted production energy threshold used by Prediction Threshold.'),
 'ess.settings.socDeltaBeforeExportPct':t(APP,'SOC threshold after which surplus export may be allowed during Delay Charging.'),
 'ess.settings.chargingDurationGridH':t(APP,'Number of hours for automatic Spot-Grid Charging. The cheapest continuous block of this duration is selected.'),
 'ess.settings.acceptablePriceGrid':t(APP,'Maximum acceptable SPOT price for automatic Spot-Grid Charging. Automatic charging does not start above this price.'),
 'ess.time.delayCharging':t(APP,'Time window in which normal battery charging is delayed so capacity remains available for expected later PV production.'),
 'spot.currentPrice':t(APP,'Current SPOT price used by LINEA. The price may also be negative.'),
 'forecast.solarYieldForecastKWh':t(APP,'Predicted PV production.'),
 'forecast.consumptionForecastKWh':t(APP,'Predicted site consumption.'),
 'solar':t(APP,'Sunrise, sunset and day length.'),
 'weather.today':t(APP,'Current textual weather summary from the LINEA weather source.'),
 'weather.rainProbabilityPct':t(APP,'Rain probability.'),
 'weather.trend':t(APP,'Weather trend provided by the LINEA source.'),
 'vrm.data.today.pvYieldKWh':t(APP,"Today's PV production according to Victron VRM."),
 'vrm.data.today.consumptionKWh':t(APP,"Today's consumption according to Victron VRM."),
 'vrm.data.today.gridImportKWh':t(APP,"Today's grid import according to Victron VRM."),
 'vrm.data.today.gridExportKWh':t(APP,"Today's grid export according to Victron VRM."),
 'vrm.data.today.batteryChargeKWh':t(APP,'Cumulative battery charge energy since Node-RED restart. This is not guaranteed to be a daily value.'),
 'vrm.data.today.batteryDischargeKWh':t(APP,'Cumulative battery discharge energy since Node-RED restart. This is not guaranteed to be a daily value.'),
 'temperatures':t(APP,'Rack/battery, inverter and other sensor temperatures. Source: Modbus.'),
 'shelly':t(APP,'Current states of selected Shelly inputs and outputs published by LINEA.'),
 'smoke':t(APP,'Shelly smoke detector states. A long time since the last report does not by itself indicate an error because the sensors may sleep.'),
 'ups':t(APP,'UPS operating data obtained through NUT.'),
 'climate':t(APP,'Daikin climate device operating data obtained through Onecta.'),
 'system.ageMs':t(APP,'Age of the main LINEA source snapshot.'),
 'system.stale':t(APP,'Indicates that the main source data exceeded the allowed age.'),
 'available':t(APP,'available=true means LINEA has usable data for the block. available=false means the client must not treat the block content as currently available.'),
 'null':t(APP,'A dash means the API returned null or the value is unavailable. Zero is a valid value.')
};
/**
 * Připraví přístupnou HTML nápovědu pro zvolenou veličinu.
 * Vstupy: `sKey` (string) – technický klíč veličiny či pole; `sText` (string) – zobrazený text.
 * Výstup: `string` – HTML nápověda veličiny se správným popisem z API kontraktu.
 */
const tip=(sKey,sText='?')=>`<span class="lm-help-tip" tabindex="0" title="${esc(HELP[sKey]||sKey)}" aria-label="${esc(HELP[sKey]||sKey)}">${esc(sText)}</span>`;
/**
 * Načte odpověď Nextcloud API a rozliší dočasný výpadek LINEA od skutečné chyby.
 * Vstupy: `sPath` (string) – relativní cesta Nextcloud API; `oOptions` (object) – volitelné nastavení fetch včetně hlaviček a těla.
 * Výstup: `Promise<object>` – dekódovaný JSON, při chybě vyhodí výjimku s odlišením nedostupnosti LINEA.
 */
const api=async(sPath,oOptions={})=>{
 const oHeaders={requesttoken:OC.requestToken,...(oOptions.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(oOptions.headers||{})};
 const bIsLineaEndpoint=['/api/linea/status','/api/linea/health'].includes(sPath);
 let vR,sText;
 // LIVE/health požadavky nesmějí viset neomezeně; ostatní (exporty) mají vlastní pravidla.
 const oRequestAbort=bIsLineaEndpoint?new AbortController():null;
 const fnAbortWithPage=()=>oRequestAbort?.abort();
 if(oRequestAbort)oLifetime.signal?.addEventListener?.('abort',fnAbortWithPage,{once:true});
 const vTimeout=oRequestAbort?setTimeout(()=>oRequestAbort.abort(),12000):null;
 try{
  vR=await fetch(OC.generateUrl('/apps/'+APP+sPath),{cache:'no-store',...oOptions,signal:oRequestAbort?.signal||oLifetime.signal,headers: oHeaders});
  sText=await vR.text();
 }catch(oE){
  // Skutečné opuštění stránky nevyvolá uživatelskou hlášku; timeout naopak ano.
  if(oE?.name==='AbortError'&&oLifetime.signal?.aborted)throw oE;
  const oFailure=new Error(bIsLineaEndpoint
   ?t(APP,'LINEA API is temporarily unavailable. Waiting for reconnection.')
   :t(APP,'Request failed'));
  oFailure.code=bIsLineaEndpoint?'linea_api_unavailable':'request_error';
  throw oFailure;
 }finally{
  if(vTimeout!==null)clearTimeout(vTimeout);
  if(oRequestAbort)oLifetime.signal?.removeEventListener?.('abort',fnAbortWithPage);
 }
 let oData={};try{oData=sText?JSON.parse(sText):{}}catch(_){oData={}}
 if(!vR.ok||oData.ok===false){
  const oFailure=new Error(oData.error||vR.statusText||t(APP,'Request failed'));
  // 502/503/504 na LINEA endpointu mohou vzniknout během restartu služby.
  oFailure.code=oData.code||(bIsLineaEndpoint&&[502,503,504].includes(vR.status)?'linea_api_unavailable':'request_error');
  throw oFailure;
 }
 return oData;
};
let nRefreshSeconds=2,vTimer=null,bLoading=false,vLatestStatus=null;
let nStatusFailureStreak=0,nStatusLastValidAt=0,bStatusPollingReady=false;
const MAX_STATUS_RETRY_SECONDS=60;
let bDailyLoading=false,nLastDailyFetchAt=0,sLastDailyDay='';
const SOFT_REFRESH_MS=5*60*1000;
let vSoftRefreshTimer=null,vSoftRefreshTick=null,nNextSoftRefreshAt=Date.now()+SOFT_REFRESH_MS;
/**
 * Převede datum poslední aktualizace na lidsky čitelný údaj.
 * Vstupy: `sIso` (string) – datum a čas ve formátu ISO.
 * Výstup: `string` – čitelný údaj o stáří poslední aktualizace, nebo pomlčka.
 */
function ageLabel(sIso){if(!sIso)return'—';const nMs=Date.now()-new Date(sIso).getTime();if(!Number.isFinite(nMs))return'—';const nS=Math.max(0,Math.round(nMs/1000));if(nS<60)return nS+' s';const nM=Math.round(nS/60);if(nM<60)return nM+' min';const nH=Math.round(nM/60);if(nH<48)return nH+' h';return Math.round(nH/24)+' d';}
/**
 * Nastaví čistý text v daném prvku stránky.
 * Vstupy: `sId` (string) – ID HTML prvku nebo šablony; `vValue` (mixed) – hodnota měření, která může být nedostupná.
 * Výstup: `void` – aktualizuje textový obsah nalezeného DOM prvku.
 */
function setText(sId,vValue){const oEl=$(sId);if(oEl&&oEl.textContent!==String(vValue??''))oEl.textContent=vValue;}
/**
 * Nastaví titulkovou nápovědu v prvku stránky.
 * Vstupy: `sId` (string) – ID HTML prvku nebo šablony; `vValue` (mixed) – hodnota měření, která může být nedostupná.
 * Výstup: `void` – aktualizuje HTML title nalezeného DOM prvku.
 */
function setTitle(sId,vValue){const oEl=$(sId);if(oEl)oEl.title=vValue||'';}
/**
 * Vykreslí bezpečný štítek pro dostupný logický stav.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `string` – bezpečně sestavený HTML štítek stavu ON/OFF/neznámý.
 */
function boolBadge(vV){return vV===true?'<span class="lm-state on">'+esc(t(APP,'ON'))+'</span>':vV===false?'<span class="lm-state off">'+esc(t(APP,'OFF'))+'</span>':'<span class="lm-state unknown">—</span>';}
/**
 * Vybere měrnou jednotku deklarovanou API nebo náhradní hodnotu.
 * Vstupy: `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API; `sPath` (string) – relativní cesta Nextcloud API; `sFallback` (string) – náhradní jednotka.
 * Výstup: `string` – jednotka daného pole LINEA nebo náhradní hodnota.
 */
function unit(vStatus,sPath,sFallback=''){return vStatus?.units?.[sPath]||sFallback;}
/**
 * Vytvoří text číselné hodnoty s jednotkou.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null; `sU` (string) – jednotka měřené hodnoty; `nD` (number) – počet desetinných míst.
 * Výstup: `string` – formátované měření s jednotkou, jinak pomlčka.
 */
function value(vV,sU='',nD=0){const sNumber=num(vV,nD);return sNumber==='—'?'—':sNumber+(sU?' '+sU:'');}
/**
 * Zkontroluje příznak dostupnosti datového bloku LINEA.
 * Vstupy: `vBlock` (mixed) – stav bloku LINEA s příznakem dostupnosti.
 * Výstup: `boolean` – true jen pro dostupný datový blok LINEA.
 */
function blockAvailable(vBlock){return vBlock?.available===true;}
/**
 * Ověří kompatibilitu a čtecí režim API LINEA.
 * Vstupy: `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API.
 * Výstup: `array` – seznam chybějících či nekompatibilních API položek.
 */
function validateContract(vStatus){
 const aProblems2=[];
 if(vStatus?.api?.name!=='LINEA API')aProblems2.push(t(APP,'Unexpected API:')+' '+(vStatus?.api?.name??'—'));
 if(Number(vStatus?.api?.schema)!==EXPECTED_API_SCHEMA)aProblems2.push(t(APP,'Unsupported LINEA API schema')+' '+(vStatus?.api?.schema??'—')+' ('+EXPECTED_API_SCHEMA+')');
 if(vStatus?.api?.readOnly!==true)aProblems2.push(t(APP,'API is not marked as read-only'));
 return aProblems2;
}
/**
 * Vykreslí živé hodnoty FVE, sítě, domu, baterie a zařízení.
 * Vstupy: `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API.
 * Výstup: `void` – aktualizuje všechny živé energetické, ESS a doplňkové panely.
 */
/**
 * Zobrazí oficiální denní SPOT minimum a maximum předané LINEA (dnes i zítra).
 * Vstupy: `oStatus` (object) – odpověď LINEA API včetně spot.today/tomorrow a jejich dostupnosti.
 * Výstup: `void` – nastaví čtyři hodnoty v kartě SPOT, nedostupné ponechá jako pomlčku.
 * Vedlejší účinky: změna textu DOM; nepočítá minimum, maximum ani průměr z prices[].
 */
function renderOfficialSpotDaily(oStatus){
 const vSpot=blockAvailable(oStatus?.spot)?oStatus.spot:null;
 const sToday=pragueDay();
 const oTomorrow=new Date(sToday+'T12:00:00');oTomorrow.setDate(oTomorrow.getDate()+1);
 const sTomorrow=[oTomorrow.getFullYear(),String(oTomorrow.getMonth()+1).padStart(2,'0'),String(oTomorrow.getDate()).padStart(2,'0')].join('-');
 for(const oPair of [{sKey:'today',sDate:sToday,sMinId:'lm-spot-min-today',sMaxId:'lm-spot-max-today'},
                      {sKey:'tomorrow',sDate:sTomorrow,sMinId:'lm-spot-min-tomorrow',sMaxId:'lm-spot-max-tomorrow'}]){
  const vDay=vSpot?.[oPair.sKey];
  const bValid=vDay?.available===true&&vDay?.date===oPair.sDate&&typeof vDay?.minPrice==='number'&&Number.isFinite(vDay.minPrice)
   && typeof vDay?.maxPrice==='number'&&Number.isFinite(vDay.maxPrice)&&vDay.minPrice<=vDay.maxPrice;
  setText(oPair.sMinId,bValid?value(vDay.minPrice,'CZK/kWh',2):'—');
  setText(oPair.sMaxId,bValid?value(vDay.maxPrice,'CZK/kWh',2):'—');
 }
}

function renderStatus(vStatus){
 const vContractProblems=validateContract(vStatus);
 if(vContractProblems.length)throw new Error(vContractProblems.join('. '));
 vLatestStatus=vStatus;
 const vEnergyOk=blockAvailable(vStatus.energy),vE=vEnergyOk?(vStatus.energy||{}):{},vPv=vE.pv||{},vHouse=vE.house||{},vGrid=vE.grid||{},vBatt=vE.battery||{};
 setText('lm-pv-power',num(vPv.powerW));setTitle('lm-pv-power',HELP['energy.pv.powerW']);
 setText('lm-house-power',num(vHouse.powerW));setTitle('lm-house-power',HELP['energy.house.powerW']);
 setText('lm-grid-power',num(vGrid.powerW));setTitle('lm-grid-power',HELP['energy.grid.powerW']);
 if(isValue(vGrid.powerW)) setText('lm-grid-direction',Number(vGrid.powerW)<0?t(APP,'W sale'):Number(vGrid.powerW)>0?t(APP,'W purchase'):'W'); else setText('lm-grid-direction','W');
 setText('lm-battery-soc',num(vBatt.socPct));setTitle('lm-battery-soc',HELP['energy.battery.socPct']);
 setText('lm-battery-power',(isValue(vBatt.powerW)&&Number(vBatt.powerW)>0?'+':'')+value(vBatt.powerW,unit(vStatus,'energy.battery.powerW','W')));setTitle('lm-battery-power',HELP['energy.battery.powerW']);
 const vFill=$('lm-battery-fill');if(vFill)vFill.style.width=isValue(vBatt.socPct)?Math.max(0,Math.min(100,Number(vBatt.socPct)))+'%':'0%';
 setText('lm-batt-current',value(vBatt.currentA,unit(vStatus,'energy.battery.currentA','A'),1));
 setText('lm-batt-voltage',value(vBatt.voltageV,unit(vStatus,'energy.battery.voltageV','V'),1));
 setText('lm-batt-limit',value(vBatt.batteryLifeSocLimitPct,unit(vStatus,'energy.battery.batteryLifeSocLimitPct','%'),1));
 const aStrings=Array.isArray(vPv.strings)?vPv.strings:[];
 const aValidYields=aStrings.filter(/**
 * Vybere z kolekce aStrings jen položky splňující podmínku nad yieldTodayKWh.
 * Vstupy: `vString` (mixed) – FV string s měřeným výkonem a denní výrobou.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vString=>isValue(vString.yieldTodayKWh));
 const vTotalYield=aValidYields.length?aValidYields.reduce(/**
 * Přičte nebo sloučí údaje položky aValidYields do průběžného akumulátoru podle polí yieldTodayKWh.
 * Vstupy: `vA` (mixed) – dosavadní akumulovaná hodnota; `vString` (mixed) – FV string s měřeným výkonem a denní výrobou.
 * Výstup: nová průběžná akumulovaná hodnota.
 */ (vA,vString)=>vA+Number(vString.yieldTodayKWh),0):null;
 setText('lm-pv-yield',value(vTotalYield,'kWh',2));
 $('lm-pv-strings').innerHTML=aStrings.length?aStrings.map(/**
 * Převede položku kolekce aStrings na HTML záznam pro UI z polí name, pvVoltageV, pv.
 * Vstupy: `vString` (mixed) – FV string s měřeným výkonem a denní výrobou.
 * Výstup: `string` – HTML karta měřeného FV stringu s napětím a výkonem
 */ vString=>`<div class="lm-string"><div><strong>${esc(vString.name)}</strong><small>${value(vString.pvVoltageV,unit(vStatus,'energy.pv.strings[].pvVoltageV','V'),2)} · ${value(vString.pvCurrentA,unit(vStatus,'energy.pv.strings[].pvCurrentA','A'),1)} ${tip('energy.pv.strings[].pvVoltageV')}</small></div><div><strong title="${esc(HELP['energy.pv.strings[].powerW'])}">${value(vString.powerW,unit(vStatus,'energy.pv.strings[].powerW','W'))}</strong><small title="${esc(HELP['energy.pv.strings[].yieldTodayKWh'])}">${value(vString.yieldTodayKWh,unit(vStatus,'energy.pv.strings[].yieldTodayKWh','kWh'),1)}</small></div></div>`).join(''):'<div class="lm-empty">—</div>';
 const vGp=vGrid.phases||{},vHp=vHouse.phases||{};['l1','l2','l3'].forEach(/**
 * Projde položky kolekce ['l1','l2','l3'] a aktualizuje odpovídající prvky rozhraní.
 * Vstupy: `sPhase` (string) – identifikátor elektrické fáze L1, L2 nebo L3.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ sPhase=>{setText('lm-grid-'+sPhase,value(vGp[sPhase+'PowerW'],'W'));setText('lm-house-'+sPhase,value(vHp[sPhase+'PowerW'],'W'));});
 const vG=isValue(vGrid.powerW)?Number(vGrid.powerW):null;setText('lm-grid-badge',vG===null?'—':vG<0?t(APP,'To grid'):vG>0?t(APP,'From grid'):t(APP,'Balanced'));setText('lm-grid-tech-total',value(vGrid.powerW,'W'));setText('lm-house-tech-total',value(vHouse.powerW,'W'));
 const vEssOk=blockAvailable(vStatus.ess),vEss=vEssOk?(vStatus.ess||{}):{},vDec=vEss.decision||{};
 setText('lm-grid-point',value(vDec.gridPointW,unit(vStatus,'ess.decision.gridPointW','W')));setText('lm-prediction',onoff(vDec.predictionActive));setText('lm-ess-state',vEssOk?t(APP,'Active'):t(APP,'Unavailable'));
 const sReason=vDec.reason||{};setText('lm-ess-reason',[sReason.code,sReason.text].filter(Boolean).join(' · ')||'—');
 renderEssDetails(vStatus,vEss);
 setText('lm-spot',blockAvailable(vStatus.spot)?value(vStatus.spot.currentPrice,unit(vStatus,'spot.currentPrice','CZK/kWh'),2):'—');
 renderOfficialSpotDaily(vStatus);
 const vSalePermission=$('lm-spot-export-state');
 if(vSalePermission){vSalePermission.textContent=vDec.exportAllowed===true?t(APP,'Allowed'):vDec.exportAllowed===false?t(APP,'Blocked'):'—';vSalePermission.className='lm-spot-permission '+(vDec.exportAllowed===true?'allowed':vDec.exportAllowed===false?'blocked':'unknown');}
 setText('lm-spot-threshold',value(vEss?.settings?.spotThresholdPrice,'CZK/kWh',2));
 setText('lm-forecast-pv',blockAvailable(vStatus.forecast)?value(vStatus.forecast.solarYieldForecastKWh,unit(vStatus,'forecast.solarYieldForecastKWh','kWh'),1):'—');
 setText('lm-forecast-cons',blockAvailable(vStatus.forecast)?value(vStatus.forecast.consumptionForecastKWh,unit(vStatus,'forecast.consumptionForecastKWh','kWh'),1):'—');
 setText('lm-sun',blockAvailable(vStatus.solar)?[vStatus.solar.sunrise,vStatus.solar.sunset].filter(Boolean).join(' – ')||'—':'—');
 setText('lm-day-length',blockAvailable(vStatus.solar)?(vStatus.solar.dayLength||'—'):'—');
 setText('lm-weather-today',blockAvailable(vStatus.weather)?(vStatus.weather.today||'—'):'—');
 setText('lm-weather-rain',blockAvailable(vStatus.weather)?value(vStatus.weather.rainProbabilityPct,unit(vStatus,'weather.rainProbabilityPct','%')):'—');
 setText('lm-weather-trend',blockAvailable(vStatus.weather)?(vStatus.weather.trend||'—'):'—');
 const vVrmOk=blockAvailable(vStatus.vrm),vVd=vVrmOk?(vStatus.vrm?.data||{}):{},vVrm=vVd.today||{};setText('lm-vrm-updated',vVrmOk?ageLabel(vVd.updatedAt):'—');
 setText('lm-vrm-pv',value(vVrm.pvYieldKWh,unit(vStatus,'vrm.data.today.pvYieldKWh','kWh'),2));setText('lm-vrm-cons',value(vVrm.consumptionKWh,unit(vStatus,'vrm.data.today.consumptionKWh','kWh'),2));setText('lm-vrm-import',value(vVrm.gridImportKWh,unit(vStatus,'vrm.data.today.gridImportKWh','kWh'),2));setText('lm-vrm-export',value(vVrm.gridExportKWh,unit(vStatus,'vrm.data.today.gridExportKWh','kWh'),2));
 // Compact daily energy balance: actual VRM values + LINEA day forecasts.
 const vFc=blockAvailable(vStatus.forecast)?(vStatus.forecast?.data||vStatus.forecast||{}):{};
 const vPvToday=vVrm.pvYieldKWh,vConsToday=vVrm.consumptionKWh,vPvForecast=vFc.solarYieldForecastKWh,vConsForecast=vFc.consumptionForecastKWh;
 setText('lm-balance-pv-today',value(vPvToday,'kWh',2));setText('lm-balance-pv-forecast',value(vPvForecast,'kWh',1));
 setText('lm-balance-house-today',value(vConsToday,'kWh',2));setText('lm-balance-house-forecast',value(vConsForecast,'kWh',1));
 setText('lm-balance-import',historyNum(vVrm.gridImportKWh,2));setText('lm-balance-export',historyNum(vVrm.gridExportKWh,2));setText('lm-balance-soc',num(vBatt.socPct));
 const nDayGridBalance=isValue(vVrm.gridImportKWh)&&isValue(vVrm.gridExportKWh)?Number(vVrm.gridImportKWh)-Number(vVrm.gridExportKWh):null;setText('lm-grid-day-balance',nDayGridBalance===null?'—':(nDayGridBalance>0?'+':'')+nDayGridBalance.toFixed(2)+' kWh');

 setText('lm-balance-charge',historyNum(vVrm.batteryChargeKWh,2));setText('lm-balance-discharge',historyNum(vVrm.batteryDischargeKWh,2));
  /**
 * Vypočte procento dokončení oproti plánované hodnotě a vykreslí průběhový ukazatel.
 * Vstupy: `sId` (string) – ID HTML prvku nebo šablony; `nActual` (number) – číselný parametr výpočtu; `vForecast` (mixed) – predikce výroby nebo spotřeby LINEA.
 * Výstup: `void` – upraví text i šířku příslušného průběhového ukazatele.
 */
 const setProgress=(sId,nActual,vForecast)=>{const oEl=$(sId);if(!oEl)return;const nPct=isValue(nActual)&&isValue(vForecast)&&Number(vForecast)>0?Math.max(0,Math.min(100,Number(nActual)/Number(vForecast)*100)):0;oEl.style.width=nPct+'%';};
 setProgress('lm-balance-pv-progress',vPvToday,vPvForecast);setProgress('lm-balance-house-progress',vConsToday,vConsForecast);
 const vOutlook=isValue(vPvForecast)&&isValue(vConsForecast)?Number(vPvForecast)-Number(vConsForecast):null;
 setText('lm-balance-outlook',vOutlook===null?'—':(vOutlook>=0?'+':'')+vOutlook.toFixed(1)+' kWh');
 setText('lm-balance-text',vOutlook===null?t(APP,'Energy outlook unavailable'):vOutlook>=0?t(APP,'Forecast production is higher than forecast consumption by')+' '+vOutlook.toFixed(1)+' kWh':t(APP,'Forecast consumption is higher than forecast production by')+' '+Math.abs(vOutlook).toFixed(1)+' kWh');
 setText('lm-house-tech-total',value(vHouse.powerW,'W'));setText('lm-grid-tech-total',value(vGrid.powerW,'W'));
 const vTemps=vStatus.hcTemperatures||{},vTechTemps=Array.isArray(vTemps.sensors)?vTemps.sensors:[];
 const vTempEl=$('lm-tech-temperatures');if(vTempEl)vTempEl.innerHTML=vTechTemps.length?vTechTemps.map(/**
 * Převede položku kolekce vTechTemps na HTML záznam pro UI z polí temperatures, name.
 * Vstupy: `vSensor` (mixed) – záznam teplotního čidla s názvem a aktuální teplotou.
 * Výstup: `string` – HTML řádek teplotního čidla
 */ vSensor=>`<div class="lm-tech-temp" title="${esc(HELP.temperatures)}"><span>🌡 ${esc(vSensor.name||t(APP,'Sensor'))}</span><strong>${value(vSensor.temperatureC,'°C',1)}</strong><small>${esc(t(APP,({inverter:'Inverter',rack:'Rack',battery:'Battery',sensor:'Sensor'})[vSensor.kind]||'Sensor'))}</small></div>`).join(''):'<div class="lm-empty">—</div>';
 setText('lm-house-temp-l1','🌡 '+value(vTemps.inverter1TempC,'°C',1));setText('lm-house-temp-l2','🌡 '+value(vTemps.inverter2TempC,'°C',1));setText('lm-house-temp-l3','🌡 '+value(vTemps.inverter3TempC,'°C',1));
 setText('lm-house-rack-temp',value(vTemps.rackTempC,'°C',1));setText('lm-batt-rack-temp',value(vTemps.rackTempC,'°C',1));
 const vClimateOk=blockAvailable(vStatus.climate),vCd=vClimateOk?(vStatus.climate?.data||{}):{};setText('lm-climate-updated',vClimateOk?ageLabel(vCd.updatedAt):'—');const vClimateEl=$('lm-climate');const aClimateOpen=[...vClimateEl.querySelectorAll('.lm-climate-device')].map(/**
 * Převede rozbalené panely klimatizace na uložené ID zařízení na odvozenou hodnotu z polí querySelector, open.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `number` – index rozbaleného panelu nebo -1
 */ (oEl,nI)=>oEl.querySelector('details')?.open?nI:-1).filter(/**
 * Vybere z kolekce [...vClimateEl.querySelectorAll('.lm-climate- jen položky splňující zadanou logickou podmínku.
 * Vstupy: `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ nI=>nI>=0);vClimateEl.innerHTML=(vCd.devices||[]).length?vCd.devices.map(/**
 * Převede položku kolekce vCd.devices na odvozenou hodnotu.
 * Vstupy: `vDevice` (mixed) – záznam zařízení a jeho dostupných telemetrických polí.
 * Výstup: `string` – HTML komponenta konkrétní klimatizační jednotky
 */ vDevice=>renderClimate(vDevice,vStatus)).join(''):'<div class="lm-empty">—</div>';aClimateOpen.forEach(/**
 * Po opětovném vykreslení obnoví původně rozbalené detaily klimatizačních zařízení.
 * Vstupy: `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ nI=>{const vD=vClimateEl.querySelectorAll('.lm-climate-device')[nI]?.querySelector('details');if(vD)vD.open=true;});
 const vShellyOk=blockAvailable(vStatus.shelly),vSd=vShellyOk?(vStatus.shelly?.data||{}):{};setText('lm-shelly-updated',vShellyOk?ageLabel(vSd.updatedAt):'—');
 const aShellyDevices=vSd.devices||[];
  /**
  * Rozpozná sledované Shelly vstupy podle dostupného názvu.
  * Vstupy: `vDevice` (mixed) – datový objekt jednoho zařízení.
  * Výstup: `boolean` – výsledek logického testu.
  */
 const isPrimaryShelly=vDevice=>{const sN=String(vDevice.name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');return sN.includes('bojler')||sN.includes('nocni proud')||sN.includes('nocni_proud');};
 const aShellyPrimary=aShellyDevices.filter(isPrimaryShelly),aShellyMore=aShellyDevices.filter(/**
 * Vybere z kolekce aShellyDevices jen položky splňující zadanou logickou podmínku.
 * Vstupy: `vDevice` (mixed) – záznam zařízení a jeho dostupných telemetrických polí.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vDevice=>!isPrimaryShelly(vDevice));
  /**
 * Sestaví HTML přehled stavu a typu jednoho zařízení Shelly.
 * Vstupy: `vDevice` (mixed) – datový objekt jednoho zařízení.
 * Výstup: `string` – escapovaný HTML prvek se stavem Shelly.
 */
 const shellyHtml=vDevice=>`<div class="lm-switch" title="${esc(HELP.shelly)}"><span>${esc(String(vDevice.name||'').trim())}<small>${esc(vDevice.kind||'—')} · ${esc(t(APP,'channel'))} ${vDevice.channel??'—'}</small></span>${vDevice.available===false?'<span class="lm-state unknown">N/A</span>':boolBadge(vDevice.state)}</div>`;
 $('lm-shelly-primary').innerHTML=aShellyPrimary.length?aShellyPrimary.map(shellyHtml).join(''):'<div class="lm-empty">—</div>';
 $('lm-shelly').innerHTML=aShellyMore.length?aShellyMore.map(shellyHtml).join(''):'<div class="lm-empty">—</div>';setText('lm-shelly-more-count',String(aShellyMore.length));
 const vSmoke=vSd.smokeDetectors||[];$('lm-smoke').innerHTML=vSmoke.length?vSmoke.map(/**
 * Převede položku kolekce vSmoke na HTML záznam pro UI z polí smoke, name.
 * Vstupy: `vDevice` (mixed) – záznam zařízení a jeho dostupných telemetrických polí.
 * Výstup: `string` – HTML řádek hlásiče kouře
 */ vDevice=>`<div class="lm-device-row" title="${esc(HELP.smoke)}"><div><strong>🔥 ${esc(vDevice.name)}</strong><small>${t(APP,'Battery')} ${value(vDevice.batteryPct,'%',0)} · ${value(vDevice.batteryVoltageV,'V',2)} · RSSI ${value(vDevice.rssiDbm,'dBm')} · ${t(APP,'seen')} ${ageLabel(vDevice.lastSeen)} · ${esc(t(APP,'age'))} ${value(vDevice.ageSec,'s')}</small><small>${esc(vDevice.wakeupReason||'—')}</small></div><span class="lm-state ${vDevice.alarm?'alarm':vDevice.ok===true?'on':'warn'}">${vDevice.alarm?t(APP,'ALARM'):vDevice.ok===true?t(APP,'OK'):'?'}</span></div>`).join(''):'<div class="lm-empty">'+esc(t(APP,'No smoke data'))+'</div>';
 const vU=blockAvailable(vStatus.ups)?vStatus.ups?.data:null;const vUpsSummary=$('lm-ups-summary'),vUpsDetails=$('lm-ups-details');if(vUpsSummary)vUpsSummary.innerHTML=vU?renderUpsSummary(vU,vStatus):'<div class="lm-empty">—</div>';if(vUpsDetails)vUpsDetails.innerHTML=vU?renderUpsDetails(vU,vStatus):'<div class="lm-empty">—</div>';setText('lm-ups-age',vU&&isValue(vU.updatedAt)?ageLabel(vU.updatedAt):'—');
 renderSpotSchedule(vStatus);renderForecastAvailability(vStatus);
 setText('lm-api-version','LINEA API '+(vStatus.api?.version||'—'));
 const sAge=isValue(vStatus.system?.ageMs)?Math.round(Number(vStatus.system.ageMs)/1000)+' s':'—';setText('lm-source-age',t(APP,'Source age')+' '+sAge);setTitle('lm-source-age',HELP['system.ageMs']);
 const vC=$('lm-connection');vC.className='lm-status '+(vStatus.system?.stale?'lm-status-warn':'lm-status-ok');vC.innerHTML='<span class="lm-dot"></span>'+(vStatus.system?.stale?t(APP,'LINEA stale'):t(APP,'LINEA online'));
}
/**
 * Vykreslí čtecí přehled stavů a nastavení ESS.
 * Vstupy: `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API; `vEss` (mixed) – stav rozhodnutí a nastavení ESS.
 * Výstup: `void` – vykreslí rozhodnutí, přepínače a parametry ESS.
 */
function renderEssDetails(vStatus,vEss){
 const vSw=vEss.switches||{},vSt=vEss.settings||{},vTm=vEss.time||{},vDc=vTm.delayCharging||{};
 const aSwitches=[
  [t(APP,'ESS AC Grid control'),'ess.switches.controlModeEssAcGrid',vSw.controlModeEssAcGrid],
  [t(APP,'SPOT grid charging'),'ess.switches.spotGridCharging',vSw.spotGridCharging],
  [t(APP,'Grid charging'),'ess.switches.gridCharging',vSw.gridCharging],
  [t(APP,'Grid consumption allowed'),'ess.switches.gridConsumption',vSw.gridConsumption],
  [t(APP,'Energy Threshold Injector'),'ess.switches.energyThresholdInjector',vSw.energyThresholdInjector],
  [t(APP,'Non-battery priority'),'ess.switches.nonBatteryPriority',vSw.nonBatteryPriority],
  [t(APP,'Delay Charging'),'ess.switches.delayCharging',vSw.delayCharging],
  [t(APP,'Dynamic SOC reserve'),'ess.switches.dynamicSocReserve',vSw.dynamicSocReserve],
  [t(APP,'Prediction threshold'),'ess.switches.predictionThreshold',vSw.predictionThreshold],
  [t(APP,'SOC delta before export'),'ess.switches.socDeltaBeforeExport',vSw.socDeltaBeforeExport],
  [t(APP,'Morning battery sale'),'ess.switches.morningPeakBatterySales',vSw.morningPeakBatterySales],
  [t(APP,'Evening battery sale'),'ess.switches.eveningPeakBatterySales',vSw.eveningPeakBatterySales]
 ];
 const vSwitchEl=$('lm-ess-switches');if(vSwitchEl)vSwitchEl.innerHTML=aSwitches.map(/**
 * Převede položku kolekce aSwitches na HTML záznam pro UI.
 * Vstupy: `[n,k,v]` (array) – položky rozloženého pole.
 * Výstup: `string` – HTML položka nastavení přepínače ESS
 */ ([n,k,v])=>`<div><dt>${esc(n)} ${tip(k)}</dt><dd>${boolBadge(v)}</dd></div>`).join('');
 const aSettings=[
  [t(APP,'Balancing reserve'),'ess.settings.balancingReserveW',vSt.balancingReserveW,'W',0],[t(APP,'Grid target'),'ess.settings.setGridValueW',vSt.setGridValueW,'W',0],[t(APP,'Max. Grid Point'),'ess.settings.maxGridPointW',vSt.maxGridPointW,'W',0],[t(APP,'SPOT threshold'),'ess.settings.spotThresholdPrice',vSt.spotThresholdPrice,'CZK/kWh',2],[t(APP,'Morning SOC'),'ess.settings.morningSocSalesPct',vSt.morningSocSalesPct,'%',0],[t(APP,'Evening SOC'),'ess.settings.eveningSocSalesPct',vSt.eveningSocSalesPct,'%',0],[t(APP,'Grid charging SOC'),'ess.settings.gridChargingSocPct',vSt.gridChargingSocPct,'%',0],[t(APP,'Prediction threshold'),'ess.settings.predictionThresholdKWh',vSt.predictionThresholdKWh,'kWh',1],[t(APP,'SOC delta before export'),'ess.settings.socDeltaBeforeExportPct',vSt.socDeltaBeforeExportPct,'%',0],[t(APP,'Grid charging duration'),'ess.settings.chargingDurationGridH',vSt.chargingDurationGridH,'h',1],[t(APP,'Acceptable GRID price'),'ess.settings.acceptablePriceGrid',vSt.acceptablePriceGrid,'CZK/kWh',2]
 ];
 const vSettingsEl=$('lm-ess-settings');if(vSettingsEl)vSettingsEl.innerHTML=aSettings.map(/**
 * Převede položku kolekce aSettings na HTML záznam pro UI.
 * Vstupy: `[n,k,v,u,d]` (array) – položky rozloženého pole.
 * Výstup: `string` – HTML položka číselného nastavení ESS
 */ ([n,k,v,u,d])=>`<div><dt>${esc(n)} ${tip(k)}</dt><dd>${value(v,unit(vStatus,k,u),d)}</dd></div>`).join('');
 setText('lm-delay-window',vDc.start&&vDc.stop?vDc.start+' – '+vDc.stop:'—');
 setText('lm-morning-hours',Array.isArray(vTm.morningPeakHours)?vTm.morningPeakHours.map(/**
 * Převede položku kolekce vTm.morningPeakHours na odvozenou hodnotu z polí padStart.
 * Vstupy: `vH` (mixed) – celá hodina špičkového tarifu (0–23).
 * Výstup: `string` – hodina ranní špičky ve formátu HH:00
 */ vH=>String(vH).padStart(2,'0')+':00').join(', '):'—');
 setText('lm-evening-hours',Array.isArray(vTm.eveningPeakHours)?vTm.eveningPeakHours.map(/**
 * Převede položku kolekce vTm.eveningPeakHours na odvozenou hodnotu z polí padStart.
 * Vstupy: `vH` (mixed) – celá hodina špičkového tarifu (0–23).
 * Výstup: `string` – hodina večerní špičky ve formátu HH:00
 */ vH=>String(vH).padStart(2,'0')+':00').join(', '):'—');
}
/**
 * Vybere a normalizuje přehled stavu UPS.
 * Vstupy: `vU` (mixed) – stav UPS nebo null, pokud chybí.
 * Výstup: `object` – normalizovaný popis stavu UPS včetně zatížení a baterie.
 */
function upsInfo(vU){
 const vRuntime=isValue(vU.battery?.runtimeSec)?Math.round(Number(vU.battery.runtimeSec)/60)+' min':'—';
 const aFlags=[];if(vU.status?.lowBattery)aFlags.push(t(APP,'LOW BATTERY'));if(vU.status?.charging)aFlags.push(t(APP,'CHARGING'));if(vU.status?.discharging)aFlags.push(t(APP,'DISCHARGING'));if(vU.status?.overload)aFlags.push(t(APP,'OVERLOAD'));if(vU.status?.replaceBattery)aFlags.push(t(APP,'REPLACE BATTERY'));if(vU.status?.bypass)aFlags.push(t(APP,'BYPASS'));
 const aErrorFlags=[];if(vU.online===false)aErrorFlags.push(t(APP,'OFFLINE'));if(vU.status?.lowBattery)aErrorFlags.push(t(APP,'LOW BATTERY'));if(vU.status?.overload)aErrorFlags.push(t(APP,'OVERLOAD'));if(vU.status?.replaceBattery)aErrorFlags.push(t(APP,'REPLACE BATTERY'));
 const sState=vU.onBattery?t(APP,'BATTERY'):vU.online?t(APP,'ONLINE'):t(APP,'OFFLINE');
 const sCls=vU.online&&!vU.onBattery?'on':vU.onBattery?'warn':'off';
 return {runtime: vRuntime,flags: aFlags,errorFlags: aErrorFlags,state: sState,cls: sCls};
}
/**
 * Zobrazí základní přehled provozu UPS.
 * Vstupy: `vU` (mixed) – stav UPS nebo null, pokud chybí; `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API.
 * Výstup: `string` – bezpečně escapovaná HTML karta základního stavu, zatížení a chyby UPS.
 */
function renderUpsSummary(vU,vStatus){
 const vUpsInfo=upsInfo(vU),vLoad=value(vU.load?.percent,'%',0),oErr=vUpsInfo.errorFlags.length?vUpsInfo.errorFlags.join(' · '):t(APP,'OK');
 return `<div class="lm-ups-basic" title="${esc(HELP.ups)}"><div class="lm-ups-basic-name"><strong>🔋 ${esc(vU.name||'UPS')}</strong><small>${esc(vU.status?.raw||'—')}</small></div><div class="lm-ups-basic-item"><span>${esc(t(APP,'Status'))}</span><b class="lm-state ${vUpsInfo.cls}">${esc(vUpsInfo.state)}</b></div><div class="lm-ups-basic-item"><span>${esc(t(APP,'Load'))}</span><b>${vLoad}</b></div><div class="lm-ups-basic-item lm-ups-basic-error ${vUpsInfo.errorFlags.length?'warn':'ok'}"><span>${esc(t(APP,'Error'))}</span><b>${esc(oErr)}</b></div></div>`;
}
/**
 * Zobrazí podrobnou diagnostiku UPS.
 * Vstupy: `vU` (mixed) – stav UPS nebo null, pokud chybí; `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API.
 * Výstup: `string` – HTML detail UPS s napětím, frekvencí, zatížením a stavem baterie.
 */
function renderUpsDetails(vU,vStatus){
 const vUpsInfo=upsInfo(vU);
 return `<div class="lm-ups" title="${esc(HELP.ups)}"><div class="lm-ups-flags"><span>${esc(t(APP,'Status'))}</span><strong>${esc(vU.status?.raw||'—')}${vUpsInfo.flags.length?' · '+esc(vUpsInfo.flags.join(' · ')):''}</strong></div><div class="lm-mini-grid"><div><span>${esc(t(APP,'Charge'))}</span><strong>${value(vU.battery?.chargePct,'%',0)}</strong></div><div><span>${esc(t(APP,'Runtime'))}</span><strong>${vUpsInfo.runtime}</strong></div><div><span>${esc(t(APP,'Load'))}</span><strong>${value(vU.load?.percent,'%',0)}</strong></div><div><span>${esc(t(APP,'Power'))}</span><strong>${value(vU.load?.realPowerW,'W',0)}</strong></div><div><span>${esc(t(APP,'Input'))}</span><strong>${value(vU.input?.voltageV,'V',0)}</strong></div><div><span>${esc(t(APP,'Output'))}</span><strong>${value(vU.output?.voltageV,'V',0)}</strong></div><div><span>${esc(t(APP,'Frequency'))}</span><strong>${value(vU.output?.frequencyHz,'Hz',1)}</strong></div><div><span>${esc(t(APP,'Battery voltage'))}</span><strong>${value(vU.battery?.voltageV,'V',1)}</strong></div></div></div>`;
}
/**
 * Zobrazí teploty, režim a stav dostupných klimatizačních zařízení.
 * Vstupy: `vDevice` (mixed) – datový objekt jednoho zařízení; `vStatus` (mixed) – strukturovaná aktuální odpověď LINEA API.
 * Výstup: `string` – HTML karta klimatizační jednotky včetně stavu a diagnostiky.
 */
function renderClimate(vDevice,vStatus){
 const vEn=vDevice.energy||{};const sStateClass=vDevice.error||vDevice.cloudUp===false?'warn':vDevice.on?'on':'off';const sStateText=vDevice.error?t(APP,'ERROR'):vDevice.cloudUp===false?t(APP,'CLOUD OFF'):vDevice.on?t(APP,'ON'):t(APP,'OFF');
 const sMode=String(vDevice.operationMode||'—');
 const aBars=[[t(APP,'Today'),vEn.todayKWh],[t(APP,'Week'),vEn.weekKWh],[t(APP,'Month'),vEn.monthKWh],[t(APP,'Cooling month'),vEn.coolingMonthKWh],[t(APP,'Heating month'),vEn.heatingMonthKWh]];const aNums=aBars.map(/**
 * Převede položku kolekce aBars na odvozenou hodnotu z polí max.
 * Vstupy: `vV` (mixed) – měřená hodnota nebo dvojice označení a číselné hodnoty.
 * Výstup: `number` – nezáporná hodnota výkonu pro výšku sloupce
 */ vV=>isValue(vV[1])?Math.max(0,Number(vV[1])):0),nMax=Math.max(1,...aNums);const sBarHtml=aBars.map(/**
 * Převede položku kolekce aBars na HTML záznam pro UI z polí max, toFixed.
 * Vstupy: `[label,v]` (array) – položky rozloženého pole; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `string` – HTML sloupec energetického přehledu se správným měřítkem
 */ ([label,v],nI)=>`<div class="lm-energy-bar"><span>${esc(label)}</span><i><em style="width:${Math.max(2,aNums[nI]/nMax*100).toFixed(1)}%"></em></i><strong>${value(v,'kWh',1)}</strong></div>`).join('');
 return `<article class="lm-climate-device" title="${esc(HELP.climate)}"><div class="lm-climate-summary"><div class="lm-climate-name"><strong>${esc(vDevice.name||t(APP,'Climate'))}</strong><small>${esc(t(APP,'Mode'))}: ${esc(sMode)}</small></div><div class="lm-climate-temp"><strong>${value(vDevice.roomTemperatureC,'°C',1)}</strong><small>${esc(t(APP,'room'))}</small></div><div class="lm-climate-outdoor"><strong>${value(vDevice.outdoorTemperatureC,'°C',1)}</strong><small>${esc(t(APP,'outside'))}</small></div><div class="lm-climate-target"><strong>${value(vDevice.setpointC,'°C',1)}</strong><small>${esc(t(APP,'Target'))}</small></div><span class="lm-state ${sStateClass}">${sStateText}</span></div><details class="lm-details lm-climate-details"><summary>${esc(t(APP,'Statistics and device details'))}</summary><div class="lm-climate-body"><div class="lm-energy-bars">${sBarHtml}</div><div class="lm-climate-meta"><span>${esc(t(APP,'Firmware'))}</span><strong>${esc(vDevice.firmwareVersion||'—')}${vDevice.firmwareChanged?' ⚠':''}</strong><span>${esc(t(APP,'Cloud'))}</span><strong>${vDevice.cloudUp===true?'OK':vDevice.cloudUp===false?t(APP,'Unavailable'):'—'}</strong></div></div></details>${vDevice.error===true?`<div class="lm-inline-warning">${esc(vDevice.errorCode||t(APP,'Climate error'))}</div>`:''}${vDevice.firmwareChanged===true?'<div class="lm-inline-warning">'+esc(t(APP,'Firmware changed'))+'</div>':''}</article>`;
}

/**
 * Převede lokální datum a hodinu na časový bod SPOT grafu.
 * Vstupy: `sDate` (string) – datum ve tvaru YYYY-MM-DD; `nHour` (number) – hodina v pražském čase.
 * Výstup: `number|null` – unixové sekundy pro hodinu nebo null při neplatném vstupu.
 */
function localDateHourTs(sDate,nHour){
 if(!sDate||!Number.isFinite(Number(nHour)))return null;
 const vHh=String(Math.max(0,Math.min(23,Number(nHour)))).padStart(2,'0');
 const oD=new Date(String(sDate)+'T'+vHh+':00:00');
 return Number.isFinite(oD.getTime())?Math.floor(oD.getTime()/1000):null;
}
/**
 * Převede hodinový rozpis SPOT na body grafu.
 * Vstupy: `vSpot` (mixed) – hodinové SPOT ceny a časová osa.
 * Výstup: `array` – body hodinové cenové křivky pro vykreslení.
 */
function spotSchedulePoints(vSpot){
 const aOut=[];
 for(const sDay of [vSpot?.today,vSpot?.tomorrow]){
  if(sDay?.available!==true||!Array.isArray(sDay.prices))continue;
  for(const oRow of sDay.prices){const nTs=localDateHourTs(sDay.date,oRow?.hour);if(nTs!==null&&isValue(oRow?.price))aOut.push({ts: nTs,price:Number(oRow.price),day:sDay===vSpot.today?'today':'tomorrow'});}
 }
 return aOut.sort(/**
 * Porovná dvojici položek a určí jejich pořadí podle pole ts.
 * Vstupy: `vA` (mixed) – první měřený bod pro určení pořadí; `vB` (mixed) – druhý měřený bod pro určení pořadí.
 * Výstup: záporné/nulové/kladné číslo pro pořadí položek.
 */ (vA,vB)=>vA.ts-vB.ts);
}
/**
 * Převede předpovědní časovou řadu na body grafu.
 * Vstupy: `vForecast` (mixed) – predikce výroby nebo spotřeby LINEA; `sKey` (string) – technický klíč veličiny či pole.
 * Výstup: `array` – normalizované časové body zvolené predikce.
 */
function forecastSeriesPoints(vForecast,sKey){
 const nInterval=Math.max(1,Number(vForecast?.intervalMinutes)||15),aRows=vForecast?.series?.[sKey];if(!Array.isArray(aRows))return[];
 return aRows.map(/**
 * Převede položku kolekce aRows na datový záznam z polí timestampMs, timestamp, getTime.
 * Vstupy: `vR` (mixed) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `object` – normalizovaný časový bod předpovědi a energie
 */ vR=>{const nMs=isValue(vR?.timestampMs)?Number(vR.timestampMs):(vR?.timestamp?new Date(vR.timestamp).getTime():NaN);const vE=isValue(vR?.energyKWh)?Number(vR.energyKWh):null;return Number.isFinite(nMs)&&vE!==null?{ts:Math.floor(nMs/1000),energyKWh:vE,powerW:vE*1000*60/nInterval}:null;}).filter(Boolean).sort(/**
 * Porovná dvojici položek a určí jejich pořadí podle pole ts.
 * Vstupy: `vA` (mixed) – první měřený bod pro určení pořadí; `vB` (mixed) – druhý měřený bod pro určení pořadí.
 * Výstup: záporné/nulové/kladné číslo pro pořadí položek.
 */ (vA,vB)=>vA.ts-vB.ts);
}
/**
 * Vypočte korekci předpovědi podle dostupných údajů.
 * Vstupy: `oStatus` (object) – datový objekt posledního stavu LINEA; `vSolarPoints` (mixed) – časová řada předpovědi sluneční výroby; `nNow` (number) – unixový čas použitý ve výpočtu.
 * Výstup: `number` – korekční koeficient predikce vůči aktuálnímu výkonu.
 */
function forecastCorrectionFactor(oStatus,vSolarPoints,nNow=Date.now()/1000){
 const nActual=oStatus?.vrm?.data?.today?.pvYieldKWh;if(!isValue(nActual)||!vSolarPoints.length)return 1;
 const oD=new Date(nNow*1000),vDayStart=new Date(oD.getFullYear(),oD.getMonth(),oD.getDate()).getTime()/1000;
 const vPredicted=vSolarPoints.filter(/**
 * Vybere z kolekce vSolarPoints jen položky splňující podmínku nad ts.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vP=>vP.ts>=vDayStart&&vP.ts<=nNow).reduce(/**
 * Přičte nebo sloučí údaje položky vSolarPoints.filter(/**
 * Zkontroluje dostupnost a nezápornost energie u předpovězených bodů.
 * Vstupy: `vA` (mixed) – první hodnota z porovnávané nebo zobrazované dvojice; `vP` (mixed) – časový bod předpovědi výroby nebo spotřeby.
 * Výstup: nová průběžná akumulovaná hodnota.
 */ (vA,vP)=>vA+Number(vP.energyKWh||0),0);
 if(vPredicted<0.35)return 1;
 return Math.max(.45,Math.min(1.65,Number(nActual)/vPredicted));
}
/**
 * Sestaví spojitou SVG čáru se schody pro hodinové hodnoty.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů; `sKey` (string) – technický klíč veličiny či pole; `fnX` (function) – funkce převádějící hodnotu/čas na souřadnici X; `fnY` (function) – funkce převádějící hodnotu na souřadnici Y; `nIntervalSec` (number) – časové rozlišení v sekundách.
 * Výstup: `string` – SVG path schodového průběhu bez spojování chybějících měření.
 */
function stepPath(aPoints,sKey,fnX,fnY,nIntervalSec=3600,nLimit=Infinity) {
 const aParts=[];
 let bActive=false;
 for(let nI=0;nI<aPoints.length;nI++) {
  const oPoint=aPoints[nI],vValue=oPoint[sKey];
  if(!isValue(vValue)||oPoint.ts>=nLimit) {bActive=false;continue;}
  const nEnd=Math.min(oPoint.ts+(Number(oPoint.resolutionSec)||nIntervalSec),aPoints[nI+1]?.ts??Infinity,nLimit);
  if(!bActive) aParts.push('M '+fnX(oPoint.ts).toFixed(1)+' '+fnY(Number(vValue)).toFixed(1));
  aParts.push('H '+fnX(nEnd).toFixed(1));
  const oNext=aPoints[nI+1];
  bActive=Boolean(oNext&&oNext.ts===nEnd&&nEnd<nLimit&&isValue(oNext[sKey]));
  if(bActive) aParts.push('V '+fnY(Number(oNext[sKey])).toFixed(1));
 }
 return aParts.join(' ');
}
/**
 * Vykreslí hodinové ceny SPOT a cenový práh.
 * Vstupy: `oStatus` (object) – datový objekt posledního stavu LINEA.
 * Výstup: `void` – vykreslí SPOT ceny, předpovědi a jejich porovnání.
 */
function renderSpotSchedule(oStatus){
 const oEl=$('lm-spot-price-chart');if(!oEl)return;
 const vSpot=blockAvailable(oStatus?.spot)?oStatus.spot:null;
 if(!vSpot){oEl.innerHTML='<div class="lm-empty">'+esc(t(APP,'Hourly SPOT schedule is not available yet.'))+'</div>';return;}
 const sToday=spotSchedulePoints({today:vSpot.today,tomorrow:null});
 const vTomorrow=spotSchedulePoints({today:null,tomorrow:vSpot.tomorrow});
 const aAll=[...sToday,...vTomorrow].sort(/**
 * Porovná dvojici položek a určí jejich pořadí podle pole ts.
 * Vstupy: `vA` (mixed) – první měřený bod pro určení pořadí; `vB` (mixed) – druhý měřený bod pro určení pořadí.
 * Výstup: záporné/nulové/kladné číslo pro pořadí položek.
 */ (vA,vB)=>vA.ts-vB.ts);
 if(!aAll.length){oEl.innerHTML='<div class="lm-empty">'+esc(t(APP,'Hourly SPOT schedule is not available yet.'))+'</div>';return;}
 const nThreshold=blockAvailable(oStatus?.ess)&&isValue(oStatus.ess?.settings?.spotThresholdPrice)?Number(oStatus.ess.settings.spotThresholdPrice):null;
 const vIntervalSec=Math.max(1,Number(vSpot.intervalMinutes)||60)*60;
 const nAvailableWidth=Math.floor(oEl.clientWidth||oBootstrapRoot.clientWidth||window.innerWidth);
 const bMobile=nAvailableWidth<760;
 const nW=bMobile?Math.max(260,nAvailableWidth):760,nH=bMobile?180:190,nL=bMobile?46:54,nR=bMobile?38:16,nT=24,nB=bMobile?38:40,nPlotW=nW-nL-nR,nPlotH=nH-nT-nB;
 const nT0=aAll[0].ts,nT1=aAll[aAll.length-1].ts+vIntervalSec;
 const aVals=aAll.map(/**
 * Převede položku kolekce aAll na odvozenou hodnotu z polí price.
 * Vstupy: `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce.
 * Výstup: `number` – číselná hodinová cena SPOT v Kč/kWh
 */ vP=>vP.price);if(nThreshold!==null)aVals.push(nThreshold);
 const nMin=Math.min(0,...aVals),nMax=Math.max(0,...aVals),nPad=Math.max(.15,(nMax-nMin)*.1),vLo=nMin-nPad,vHi=nMax+nPad;
  /**
  * Převádí čas a hodinovou cenu SPOT na souřadnice SVG grafu.
  * Vstupy: `nTs` (number) – časový okamžik v unixových sekundách.
  * Výstup: `void` – bez návratové hodnoty.
  */
 const x=nTs=>nL+(nTs-nT0)/(nT1-nT0||1)*nPlotW,/** Vypočte svislou souřadnici měřené hodnoty na časovém grafu. Vstupy: `vV` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ y=vV=>nT+(vHi-vV)/(vHi-vLo||1)*nPlotH;
 let sGrid='';for(let nI=0;nI<=4;nI++){const vV=vHi-(vHi-vLo)*nI/4,nPy=y(vV);sGrid+=`<line x1="${nL}" y1="${nPy}" x2="${nW-nR}" y2="${nPy}" class="lm-spot-mini-grid"/><text x="${nL-5}" y="${nPy+4}" class="lm-spot-mini-y">${vV.toFixed(2)}</text>`;}
 const nTickCount=bMobile?2:4;
 let sTicks='';for(let nI=0;nI<=nTickCount;nI++){const nTs=nT0+(nT1-nT0)*nI/nTickCount,nPx=x(nTs);const sLabel=new Date(nTs*1000).toLocaleString([],{day:'numeric',month:'numeric',hour:'2-digit',...(bMobile?{}:{minute:'2-digit'})});sTicks+=`<text x="${nPx}" y="${nH-8}" class="lm-spot-mini-x">${esc(sLabel)}</text>`;}
 const vMidnight=vTomorrow.length?vTomorrow[0].ts:null;
 const vDivider=vMidnight!==null&&sToday.length?`<line x1="${x(vMidnight)}" y1="${nT}" x2="${x(vMidnight)}" y2="${nH-nB}" class="lm-spot-midnight"/>`:'';
 const vShade=vMidnight!==null&&sToday.length?`<rect x="${x(vMidnight)}" y="${nT}" width="${Math.max(0,nW-nR-x(vMidnight))}" height="${nPlotH}" class="lm-spot-tomorrow-shade"/>`:'';
 const nNow=Date.now()/1000,vNowLine=nNow>=nT0&&nNow<=nT1?`<line x1="${x(nNow)}" y1="${nT}" x2="${x(nNow)}" y2="${nH-nB}" class="lm-spot-mini-now"/>`:'';
 const vThresholdLine=nThreshold===null?'':`<line x1="${nL}" y1="${y(nThreshold)}" x2="${nW-nR}" y2="${y(nThreshold)}" class="lm-spot-threshold-line"/><text x="${nW-nR-3}" y="${y(nThreshold)-4}" class="lm-spot-threshold-label">${esc(t(APP,'SPOT threshold'))} ${nThreshold.toFixed(2)}</text>`;
  /**
 * Určí CSS třídu hodinové SPOT ceny podle nastavené hranice.
 * Vstupy: `nPrice` (number) – číselný parametr výpočtu.
 * Výstup: `string` – `no-threshold`, `above` nebo `below`.
 */
 const priceClass=nPrice=>nThreshold===null?'no-threshold':nPrice>=nThreshold?'above':'below';
 const sSegments=aAll.map(/**
 * Převede položku kolekce aAll na odvozenou hodnotu z polí ts, toFixed, price.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `string` – SVG vodorovný segment hodinové SPOT ceny
 */ vP=>`<path d="M ${x(vP.ts).toFixed(1)} ${y(vP.price).toFixed(1)} H ${x(vP.ts+vIntervalSec).toFixed(1)}" class="lm-spot-price-segment ${priceClass(vP.price)} ${vP.day==='tomorrow'?'tomorrow':''}"/>`).join('');
 // Join only adjacent hours. Split a crossing at the threshold so every
 // part of the step keeps the same meaning and color as its price side.
 const sConnectors=aAll.slice(0,-1).map(/**
 * Převede položku kolekce aAll.slice(0,-1) na datový záznam z polí ts, price, toFixed.
 * Vstupy: `vP` (mixed) – historické časově označené měření; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `string` – SVG spojnice sousedních rozdílných cen nebo prázdný řetězec
 */ (vP,nI)=>{
  const vNext=aAll[nI+1];if(vNext.ts!==vP.ts+vIntervalSec||vNext.price===vP.price)return'';
  const sPx=x(vNext.ts).toFixed(1),sStart=y(vP.price).toFixed(1),sEnd=y(vNext.price).toFixed(1);
  const vNextStyle=vNext.day==='tomorrow'?'tomorrow':'';
  if(nThreshold!==null&&(vP.price>=nThreshold)!==(vNext.price>=nThreshold)){
   const sSplit=y(nThreshold).toFixed(1);
   return `<path d="M ${sPx} ${sStart} V ${sSplit}" class="lm-spot-price-segment ${priceClass(vP.price)} ${vNextStyle}"/><path d="M ${sPx} ${sSplit} V ${sEnd}" class="lm-spot-price-segment ${priceClass(vNext.price)} ${vNextStyle}"/>`;
  }
  return `<path d="M ${sPx} ${sStart} V ${sEnd}" class="lm-spot-price-segment ${priceClass(vNext.price)} ${vNextStyle}"/>`;
 }).join('');
 const sMarker=aAll.map(/**
 * Převede položku kolekce aAll na odvozenou hodnotu z polí ts, max.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `string` – neviditelná SVG plocha pro tooltip SPOT ceny
 */ vP=>`<rect x="${x(vP.ts)}" y="${nT}" width="${Math.max(2,x(vP.ts+vIntervalSec)-x(vP.ts))}" height="${nPlotH}" fill="transparent"><title>${esc(new Date(vP.ts*1000).toLocaleString())} · ${vP.price.toFixed(2)} CZK/kWh${nThreshold===null?'':' · '+esc(vP.price>=nThreshold?t(APP,'Above threshold'):t(APP,'Below threshold'))}</title></rect>`).join('');
 oEl.innerHTML=`<div class="lm-spot-schedule-head"><strong>${esc(t(APP,'Hourly SPOT prices'))}</strong><span>${vTomorrow.length?esc(t(APP,'Tomorrow prices available')):esc(t(APP,'Tomorrow prices not published yet'))}</span></div><div class="lm-spot-combined-head"><span>${esc(vSpot.today?.date||vSpot.tomorrow?.date||'')}</span>${vTomorrow.length?`<span>${esc(vSpot.tomorrow?.date||'')}</span>`:''}</div>${nThreshold===null?'':`<div class="lm-spot-threshold-legend"><span class="above">● ${esc(t(APP,'Above threshold'))}</span><span class="below">● ${esc(t(APP,'Below threshold'))}</span><span>${esc(t(APP,'SPOT threshold'))}: ${nThreshold.toFixed(2)} CZK/kWh</span></div>`}<svg viewBox="0 0 ${nW} ${nH}" role="img" aria-label="${esc(t(APP,'Hourly SPOT prices'))}">${vShade}${sGrid}<line x1="${nL}" y1="${y(0)}" x2="${nW-nR}" y2="${y(0)}" class="lm-spot-zero"/>${vThresholdLine}${vDivider}${sSegments}${sConnectors}${vNowLine}${sTicks}${sMarker}</svg>`;
}
/**
 * Vyhodnotí a zobrazí dostupnost předpovědních dat.
 * Vstupy: `oStatus` (object) – datový objekt posledního stavu LINEA.
 * Výstup: `void` – zobrazuje informaci o dostupnosti předpovědi.
 */
function renderForecastAvailability(oStatus){
 const oEl=$('lm-forecast-series-note');if(!oEl)return;const vF=blockAvailable(oStatus?.forecast)?oStatus.forecast:null;if(!vF){oEl.textContent=t(APP,'Detailed VRM forecast is unavailable.');return;}
 const vPv=forecastSeriesPoints(vF,'solarYield'),vCons=forecastSeriesPoints(vF,'consumption'),vFactor=forecastCorrectionFactor(oStatus,vPv);
 oEl.textContent=t(APP,'VRM forecast')+' · '+(Number(vF.intervalMinutes)||15)+' min · '+vPv.length+' / '+vCons.length+' '+t(APP,'points')+(Math.abs(vFactor-1)>.03?' · '+t(APP,'PV correction')+' '+vFactor.toFixed(2)+'×':'');
}

/**
 * Určí současný kalendářní den v časové zóně Praha.
 * Vstupy: žádné.
 * Výstup: `string` – aktuální datum v časové zóně Praha.
 */
function pragueDay(){const aParts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());/**
 * Vrátí zvolenou část rozparsovaného data.
 * Vstupy: `sKey` (string) – technický klíč veličiny či pole.
 * Výstup: `string` – číselná část data z formátovače časového pásma.
 */
const part=sKey=>aParts.find(/**
 * Vyhledá požadovanou položku v aParts podle type.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `boolean` – true při shodě vyhledávaného identifikátoru.
 */ vP=>vP.type===sKey)?.value||'';return `${part('year')}-${part('month')}-${part('day')}`;}
/**
 * Načte denní dodávku do sítě a orientační hrubý výnos oceněný historickým SPOTem.
 * Vstupy: `bForce` (boolean) – ignoruje minutové omezení opakovaného načítání.
 * Výstup: `Promise<void>` – aktualizuje dvě číselné složky jediné věty Kč za kWh; při chybě zobrazí pomlčky.
 * Vedlejší účinek: dotaz na čtecí API historie a titulky s upozorněním na neúplná data.
 */
let bBatteryTotalsLoading=false,nLastBatteryTotalsFetchAt=0;
/**
 * Zobrazí dlouhodobé bateriové součty z vlastní databáze GridSight.
 * Vstup: `bForce` (boolean) – vynutí nové načtení bez intervalu 60 sekund.
 * Výstup: `Promise<void>` – zobrazí nabité, vybité, saldo v kWh, ověřenou účinnost
 * (0–100 % nebo pomlčku) a den počátku historie.
 * Vedlejší účinek: čtecí HTTP dotaz, pouze úprava existujících DOM prvků.
 */
async function loadBatteryTotals(bForce=false){
 if(bBatteryTotalsLoading||bDisposed)return;
 if(!bForce&&Date.now()-nLastBatteryTotalsFetchAt<60000)return;
 bBatteryTotalsLoading=true;nLastBatteryTotalsFetchAt=Date.now();
 try{
  const vResponse=await api('/api/history/battery-lifetime');
  if(bDisposed)return;
  const vTotal=vResponse.data||{};
  const bValid=vTotal.hasData===true&&isValue(vTotal.chargedKWh)&&isValue(vTotal.dischargedKWh);
  setText('lm-vrm-batt-charge',bValid?Number(vTotal.chargedKWh).toFixed(3)+' kWh':'—');
  setText('lm-vrm-batt-discharge',bValid?Number(vTotal.dischargedKWh).toFixed(3)+' kWh':'—');
  const nBalance=bValid?Number(vTotal.balanceKWh):null;
  setText('lm-battery-energy-balance',nBalance===null||!Number.isFinite(nBalance)?'—':(nBalance>0?'+':'')+nBalance.toFixed(3)+' kWh');
  const nEfficiency=bValid&&isValue(vTotal.efficiencyPct)?Number(vTotal.efficiencyPct):null;
  setText('lm-battery-efficiency',nEfficiency!==null&&Number.isFinite(nEfficiency)&&nEfficiency>=0&&nEfficiency<=100?nEfficiency.toFixed(1)+' %':'—');
  const nFromTs=bValid?Number(vTotal.fromTs):null;
  const sDate=Number.isFinite(nFromTs)&&nFromTs>0
   ?new Intl.DateTimeFormat(undefined,{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(nFromTs*1000))
   :null;
  setText('lm-battery-total-period',sDate?t(APP,'Recorded since {date}').replace('{date}',sDate):t(APP,'No stored battery history'));
  setTitle('lm-battery-total-period',t(APP,'Totals cover recorded GridSight history only, not the entire battery lifetime.'));
 }catch(oError){
  if(!bDisposed){
   setText('lm-vrm-batt-charge','—');setText('lm-vrm-batt-discharge','—');setText('lm-battery-energy-balance','—');setText('lm-battery-efficiency','—');
   setText('lm-battery-total-period',t(APP,'Battery history unavailable'));
   nLastBatteryTotalsFetchAt=0;
  }
 }finally{bBatteryTotalsLoading=false;}
}

async function loadDailyRevenue(bForce=false){
 if(bDailyLoading||bDisposed)return;
 const sDay=pragueDay();
 if(sDay!==sLastDailyDay){
  setText('lm-spot-sale-kwh','—');
  setText('lm-spot-sale-value','—');
  nLastDailyFetchAt=0;
 }
 if(!bForce&&Date.now()-nLastDailyFetchAt<60000)return;
 bDailyLoading=true;nLastDailyFetchAt=Date.now();
 try{
  const vR=await api('/api/history/daily');if(bDisposed)return;
  sLastDailyDay=String(vR.data?.day||'');
  if(sLastDailyDay!==pragueDay()){
   setText('lm-spot-sale-kwh','—');setText('lm-spot-sale-value','—');
   nLastDailyFetchAt=0;return;
  }
  const vD=vR.data||{};
  const bHasExport=vD.hasData===true&&isValue(vD.exportKWh);
  const bComplete=vD.hasData===true&&Number(vD.unpricedExportKWh)===0;
  const bHasSale=bComplete&&isValue(vD.saleCzk);
  setText('lm-spot-sale-kwh',bHasExport?Number(vD.exportKWh).toFixed(2)+' kWh':'—');
  setText('lm-spot-sale-value',bHasSale?Number(vD.saleCzk).toFixed(2)+' Kč':'—');
  setTitle('lm-spot-sale-kwh',t(APP,'Measured energy exported to the grid today, from completed five-minute intervals.'));
  setTitle('lm-spot-sale-value',vD.hasData&&Number(vD.unpricedExportKWh)>0
   ?t(APP,'SPOT price is missing for part of today’s export; a complete sale amount cannot be shown.')
   :t(APP,'Estimated gross SPOT value of measured exports, not the final invoiced payment.'));
 }catch(oError){
  if(!bDisposed){
   setText('lm-spot-sale-kwh','—');setText('lm-spot-sale-value','—');
   setTitle('lm-spot-sale-kwh',t(APP,'Daily sale data unavailable.'));
   setTitle('lm-spot-sale-value',t(APP,'Daily sale data unavailable.'));
  }
 }finally{bDailyLoading=false;}
}
//** -------------------------------------------------------------------
/**
 * Obnoví stav LINEA, zpracuje nedostupnost a vykreslí LIVE.
 * Vstupy: žádné.
 * Výstup: `Promise<void>` – načte živý stav, rozliší výpadek API a aktualizuje data.
 */
async function loadStatus(){
 if(bLoading||bDisposed)return;
 bLoading=true;
 try{
  const vR=await api('/api/linea/status');
  const vStatus=vR.data;
  // Validace před označením odpovědi za poslední platnou: schema, původ a čtecí režim.
  const aProblems=validateContract(vStatus);
  if(aProblems.length)throw new Error(aProblems.join('. '));
  const vSourceAgeMs=vStatus?.system?.ageMs;
  const bStale=vStatus?.system?.stale===true||!isValue(vSourceAgeMs)||Number(vSourceAgeMs)<0||Number(vSourceAgeMs)>45000;
  if(!bStale||!vLatestStatus){
   renderStatus(vStatus);
   if(!bStale)nStatusLastValidAt=Date.now();
  }
  if(bStale){
   nStatusFailureStreak++;
   const oNotice=$('lm-error');
   oNotice.textContent=t(APP,'LINEA data is stale. Waiting for fresh measurements.');
   oNotice.className='lm-alert lm-alert-info';oNotice.hidden=false;
   const oConnection=$('lm-connection');oConnection.className='lm-status lm-status-warn';
   oConnection.innerHTML='<span class="lm-dot"></span>'+esc(t(APP,'LINEA stale'));
  }else{
   nStatusFailureStreak=0;
   const oNotice=$('lm-error');oNotice.hidden=true;oNotice.className='lm-alert';
   void loadDailyRevenue();
   void loadBatteryTotals();
  }
 }catch(oE){
  if(bDisposed||oE?.name==='AbortError')return;
  nStatusFailureStreak++;
  const bUnavailable=oE?.code==='linea_api_unavailable';
  const oNotice=$('lm-error');
  const sAge=nStatusLastValidAt
   ?' · '+t(APP,'Last valid update')+': '+ageLabel(new Date(nStatusLastValidAt).toISOString())
   :'';
  oNotice.textContent=(bUnavailable
   ?t(APP,'LINEA API is temporarily unavailable. Waiting for reconnection.')
   :oE.message)+sAge;
  oNotice.className=bUnavailable?'lm-alert lm-alert-info':'lm-alert';
  oNotice.hidden=false;
  const oConnection=$('lm-connection');
  oConnection.className='lm-status '+(bUnavailable?'lm-status-warn':'lm-status-error');
  oConnection.innerHTML='<span class="lm-dot"></span>'+esc(t(APP,'LINEA offline'));
 }finally{
  bLoading=false;
  // Jediný časovač – žádné překrývající se dotazy při zpomaleném API.
  if(bStatusPollingReady&&!bDisposed)schedule();
 }
}

let vHistoryBounds=null;
let sHistoryRange='this-year',bHistoryLoaded=false,nHistoryRequest=0;
let sHistoryDataKey='';
/**
 * Formátuje číslo z historie na požadovaný počet desetinných míst.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null; `nD` (number) – počet desetinných míst.
 * Výstup: `string` – formátované číslo nebo pomlčka při chybějícím měření.
 */
const historyNum=(vV,nD=2)=>isValue(vV)?Number(vV).toFixed(nD):'—';
/**
 * Zformátuje čas historického vzorku.
 * Vstupy: `nTs` (number) – časový okamžik v unixových sekundách; `bWithDate` (boolean) – zda zobrazit i datum.
 * Výstup: `string` – místní datum/čas historického bodu.
 */
function formatHistoryTime(nTs,bWithDate=false){const oD=new Date(Number(nTs)*1000);if(!Number.isFinite(oD.getTime()))return'—';return bWithDate?oD.toLocaleString():oD.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}
/**
 * Převede měřené body na SVG cestu grafu s mezerami.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů; `sKey` (string) – technický klíč veličiny či pole; `fnX` (function) – funkce převádějící hodnotu/čas na souřadnici X; `fnY` (function) – funkce převádějící hodnotu na souřadnici Y.
 * Výstup: `string` – SVG cesta historické křivky bez mezilehlých neplatných bodů.
 */
function polylinePath(aPoints,sKey,fnX,fnY){let sD='',bStarted2=false,oPrevious=null;for(const vP of aPoints){if(oPrevious?.resolutionSec&&Number(vP.ts)>Number(oPrevious.ts)+Number(oPrevious.resolutionSec))bStarted2=false;oPrevious=vP;const vV=vP[sKey];if(!isValue(vV)){bStarted2=false;continue;}const nPx=fnX(Number(vP.ts)),nPy=fnY(Number(vV));sD+=(bStarted2?' L ':' M ')+nPx.toFixed(1)+' '+nPy.toFixed(1);bStarted2=true;}return sD.trim();}
/**
 * Připraví zobrazené body vybraných historických křivek.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů; `aKeys` (array) – seznam názvů číselných polí historické řady.
 * Výstup: `array` – vyhlazená měření pro graf při zachování chybějících hodnot.
 */
function smoothHistoryPoints(aPoints,aKeys){
 const aOut=(aPoints||[]).map(/**
 * Převede položku kolekce (aPoints||[]) na datový záznam z polí vP.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `object` – mělká kopie historického měření
 */ vP=>({...vP}));
 for(const sKey of aKeys){
  for(let nI=0;nI<aOut.length;nI++){
   const vC=aPoints[nI]?.[sKey];if(!isValue(vC))continue;
   const vPrev=nI>0&&isValue(aPoints[nI-1]?.[sKey])?Number(aPoints[nI-1][sKey]):Number(vC);
   const vNext=nI+1<aPoints.length&&isValue(aPoints[nI+1]?.[sKey])?Number(aPoints[nI+1][sKey]):Number(vC);
   aOut[nI][sKey]=vPrev*.25+Number(vC)*.5+vNext*.25;
  }
 }
 return aOut;
}
const HISTORY_SERIES=[
 ['pv','PV'],['house','House'],['grid','Grid'],['export','Sale power'],['battery','Battery'],['soc','Battery SOC'],['spot','SPOT'],
 ['batteryTemp','Battery temperature'],['rackTemp','Rack temperature'],
 ['inverter1Temp','Inverter 1'],['inverter2Temp','Inverter 2'],['inverter3Temp','Inverter 3'],
 ['forecastPv','PV forecast'],['forecastHouse','Consumption forecast']
];
let aHistoryPoints=[],vHistoryVisible=Object.fromEntries(HISTORY_SERIES.map(/**
 * Převede položku kolekce HISTORY_SERIES na odvozenou hodnotu.
 * Vstupy: `[key]` (array) – položky rozloženého pole.
 * Výstup: `array` – dvojice `[klíč série, true]` pro výchozí nastavení viditelnosti
 */ ([key])=>[key,true])),oHistoryAllowed={...vHistoryVisible},vHistoryZoom=null,nHistorySelectedTs=null,vHistoryChartStatus=null,vHistoryChartNow=null;
const TEMPERATURE_SERIES=['batteryTemp','rackTemp','inverter1Temp','inverter2Temp','inverter3Temp'];
/**
 * Upraví legendu podle dostupných teplotních měření.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů.
 * Výstup: `void` – upraví dostupnost popisků teplotních řad.
 */
function updateTemperatureLegend(aPoints){
 for(const oSeries of TEMPERATURE_SERIES){
  const oBtn=document.querySelector(`[data-series="${oSeries}"]`);
  if(!oBtn)continue;
  oBtn.hidden=!oHistoryAllowed[oSeries]||!aPoints.some(/**
 * Ověří podmínku nad položkou pole.
 * Vstupy: `vP` (mixed).
 * Výstup: `boolean` – stav splnění právě ověřované podmínky.
 */ vP=>isValue(vP[oSeries+'C']));
  oBtn.disabled=false;
 }
}
/**
 * Promítne osobní nastavení do viditelnosti křivek.
 * Vstupy: `aValues` (array) – mapa/pole uložených uživatelských nastavení.
 * Výstup: `void` – zapne nebo vypne uživatelsky vybrané řady grafů.
 */
function applyHistoryPreferences(aValues){
 bHistory3dInvert=aValues.history3dInvert===true;
 for(const [key] of HISTORY_SERIES){
  const bAllowed=aValues['chart_'+key]!==false,vWasAllowed=oHistoryAllowed[key];
  oHistoryAllowed[key]=bAllowed;
  if(!bAllowed)vHistoryVisible[key]=false;
  else if(!vWasAllowed)vHistoryVisible[key]=true;
  const oBtn=document.querySelector(`[data-series="${key}"]`);
  if(oBtn){oBtn.hidden=!bAllowed;oBtn.classList.toggle('active',vHistoryVisible[key]);oBtn.setAttribute('aria-pressed',String(vHistoryVisible[key]));}
 }
 if(activeTab()==='history'&&aHistoryPoints.length>1)renderPowerChart(aHistoryPoints);
}
/**
 * Vykreslí časový graf energií a interaktivní výběr vzorků.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů.
 * Výstup: `void` – vykreslí hlavní graf výkonů a spotových cen z historických dat.
 */
function renderPowerChart(aPoints){
 const oEl=$('lm-history-power-chart');if(!oEl)return;aHistoryPoints=Array.isArray(aPoints)?aPoints:[];
 let vShown=aHistoryPoints;if(vHistoryBounds)vShown=vShown.filter(oPoint=>Number(oPoint.ts)>=vHistoryBounds.from&&Number(oPoint.ts)<vHistoryBounds.to);if(vHistoryZoom)vShown=vShown.filter(/**
 * Vybere z kolekce vShown jen položky splňující podmínku nad ts.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vP=>Number(vP.ts)>=vHistoryZoom[0]&&Number(vP.ts)<=vHistoryZoom[1]);
 updateTemperatureLegend(vShown);
 if(vShown.length<2){oEl.innerHTML='<div class="lm-empty">'+esc(t(APP,'There are not yet at least two completed five-minute intervals. The fast collector creates them automatically from approximately one-second data.'))+'</div>';return;}
 const oStatus=vHistoryChartStatus||vLatestStatus||{},vForecast=blockAvailable(oStatus.forecast)?oStatus.forecast:null,vSpotBlock=blockAvailable(oStatus.spot)?oStatus.spot:null;
 const vPvFcRaw=forecastSeriesPoints(vForecast,'solarYield'),vHouseFc=forecastSeriesPoints(vForecast,'consumption').filter(oPoint=>!vHistoryBounds||oPoint.ts>=vHistoryBounds.from&&oPoint.ts<vHistoryBounds.to),nNowTs=vHistoryChartNow??Date.now()/1000,vPvFactor=forecastCorrectionFactor(oStatus,vPvFcRaw,nNowTs);
 const aPvFc=vPvFcRaw.filter(oPoint=>!vHistoryBounds||oPoint.ts>=vHistoryBounds.from&&oPoint.ts<vHistoryBounds.to).map(/**
 * Převede položku kolekce vPvFcRaw na datový záznam z polí vP, ts, powerW.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `object` – bod předpovědi s upraveným výkonem FVE pro budoucí období
 */ vP=>({...vP,powerW:vP.ts>=nNowTs?vP.powerW*vPvFactor:vP.powerW})),vSpotFc=spotSchedulePoints(vSpotBlock).filter(oPoint=>!vHistoryBounds||oPoint.ts>=vHistoryBounds.from&&oPoint.ts<vHistoryBounds.to);
 const nAvailableWidth=Math.floor(oEl.clientWidth||oBootstrapRoot.clientWidth||window.innerWidth),bMobile=nAvailableWidth<760;
 const nW=Math.max(220,nAvailableWidth),nH=bMobile?348:Math.min(490,Math.max(365,Math.round(nW*.31)));
 const nL=bMobile?57:78,nR=bMobile?108:130,nT=26,nB=bMobile?41:52;
 const aTempKeys=['batteryTempC','rackTempC','inverter1TempC','inverter2TempC','inverter3TempC'];
 const bHasTemps=vShown.some(/**
 * Ověří podmínku nad položkou pole.
 * Vstupy: `vP` (mixed).
 * Výstup: `boolean` – stav splnění právě ověřované podmínky.
 */ vP=>aTempKeys.some(/**
 * Ověří podmínku nad položkou pole.
 * Vstupy: `sKey` (string).
 * Výstup: `boolean` – stav splnění právě ověřované podmínky.
 */ sKey=>isValue(vP[sKey])));
 const vTemperatureLane=bHasTemps?86:0,nPlotW=nW-nL-nR,nPlotH=nH-nT-nB-vTemperatureLane,vTempTop=nT+nPlotH+19,vTempH=vTemperatureLane-27;
 const aRaw=vShown.map(/**
 * Převede položku kolekce vShown na datový záznam z polí vP, gridW, max.
 * Vstupy: `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce.
 * Výstup: `object` – bod historie s vypočteným kladným exportním výkonem
 */ vP=>({...vP,exportW:isValue(vP.gridW)?Math.max(0,-Number(vP.gridW)):null}));
 const aKeys=[['pvW','pv'],['houseW','house'],['gridW','grid'],['exportW','export'],['batteryW','battery']],vVisual=aRaw,aValues=[];
 // Fix the data domain for this range; legend switches must never rescale it.
 for(const vP of aRaw)for(const [k] of aKeys)if(isValue(vP[k]))aValues.push(Number(vP[k]));
 for(const vP of aPvFc)if(isValue(vP.powerW))aValues.push(Number(vP.powerW));
 for(const vP of vHouseFc)if(isValue(vP.powerW))aValues.push(Number(vP.powerW));
 let nMin=aValues.length?Math.min(0,...aValues):-1,nMax=aValues.length?Math.max(0,...aValues):1;if(nMax===nMin){nMax+=1;nMin-=1;}const vPad=(nMax-nMin)*.08;nMax+=vPad;nMin-=vPad;
 const aHistSpot=vShown.filter(/**
 * Vybere z kolekce vShown jen položky splňující podmínku nad spotPrice.
 * Vstupy: `vP` (mixed) – časový bod s cenou SPOT.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vP=>isValue(vP.spotPrice)).map(/**
 * Převede filtrované historické SPOT body na číselné ceny pro rozsah grafu.
 * Vybere historické body se skutečně dostupnou cenou SPOT.
 * Vstupy: `vP` (mixed) – časový bod s cenou SPOT.
 * Výstup: `number` – dostupná historická cena SPOT
 */ vP=>Number(vP.spotPrice)),aAllSpot=[...aHistSpot,...vSpotFc.map(/**
 * Převede položku kolekce vSpotFc na odvozenou hodnotu z polí price.
 * Vstupy: `vP` (mixed) – časový bod s cenou SPOT.
 * Výstup: `number` – cena předpovězeného hodinového SPOT bodu
 */ vP=>vP.price)];let vSmin=aAllSpot.length?Math.min(...aAllSpot):0,vSmax=aAllSpot.length?Math.max(...aAllSpot):1;if(vSmax===vSmin){vSmax+=.5;vSmin-=.5;}const vSpad=(vSmax-vSmin)*.08;vSmax+=vSpad;vSmin-=vSpad;
 let nT0=Number(vShown[0].ts),nT1=Number(vShown[vShown.length-1].ts)||nT0+1;
 if(!vHistoryZoom&&vHistoryBounds){nT0=vHistoryBounds.from;nT1=Math.max(nT0+1,vHistoryBounds.to);}
 if(!vHistoryZoom&&!vHistoryBounds){const aHorizons=[];if(aPvFc.length)aHorizons.push(aPvFc[aPvFc.length-1].ts);if(vHouseFc.length)aHorizons.push(vHouseFc[vHouseFc.length-1].ts);if(vSpotFc.length)aHorizons.push(vSpotFc[vSpotFc.length-1].ts+(Number(vSpotBlock?.intervalMinutes)||60)*60);if(aHorizons.length)nT1=Math.max(nT1,...aHorizons);}
  /**
 * Ponechá v historických bodech jen vzorky ležící ve vybraném časovém intervalu.
 * Vstupy: `vArr` (mixed) – vstupní údaj z LINEA nebo rozhraní.
 * Výstup: `array` – časově filtrované vzorky historie.
 */
 const within=vArr=>vArr.filter(/**
 * Vybere z kolekce vArr jen položky splňující podmínku nad ts.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vP=>vP.ts>=nT0&&vP.ts<=nT1),vPvF=within(aPvFc),vHouseF=within(vHouseFc),vSpotF=within(vSpotFc);
  /**
  * Přepočítá čas, výkon, cenu a SOC na souřadnice 2D historického grafu.
  * Vstupy: `vT` (mixed) – vstupní údaj z LINEA nebo rozhraní.
  * Výstup: `void` – bez návratové hodnoty.
  */
 const x=vT=>nL+((vT-nT0)/(nT1-nT0||1))*nPlotW,/** Vypočte svislou souřadnici měřené hodnoty na časovém grafu. Vstupy: `vV` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ y=vV=>nT+((nMax-vV)/(nMax-nMin))*nPlotH,/** Převede cenu SPOT na samostatnou svislou osu SVG grafu. Vstupy: `vV` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ ys=vV=>nT+((vSmax-vV)/(vSmax-vSmin))*nPlotH,/** Převede procenta SOC baterie na svislou souřadnici grafu. Vstupy: `vV` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ ysoc=vV=>nT+((100-Math.max(0,Math.min(100,vV)))/100)*nPlotH;
 let sGrid='';for(let nI=0;nI<=5;nI++){const vV=nMax-(nMax-nMin)*nI/5,nPy=y(vV);sGrid+=`<line x1="${nL}" y1="${nPy}" x2="${nW-nR}" y2="${nPy}" class="lm-chart-grid"/><text x="${nL-8}" y="${nPy+4}" class="lm-chart-y">${Math.round(vV)} W</text>`;if(nI%2===0){const nPct=100-nI*20;sGrid+=`<text x="${nW-nR+9}" y="${nPy+4}" class="lm-chart-y lm-chart-y-soc">${nPct}%</text>`;}if(aAllSpot.length&&nI%2===0){const vSv=vSmax-(vSmax-vSmin)*nI/5;sGrid+=`<text x="${nW-45}" y="${nPy+4}" class="lm-chart-y lm-chart-y-right">${vSv.toFixed(2)}</text>`;}}
 const nTickCount=bMobile?2:Math.max(4,Math.min(8,Math.floor(nW/210)));
 let sXt='';for(let nI=0;nI<=nTickCount;nI++){const nTs=nT0+(nT1-nT0)*nI/nTickCount,nPx=x(nTs);const sLabel=bMobile&&nT1-nT0>86400?new Date(nTs*1000).toLocaleDateString([],{day:'numeric',month:'numeric'}):formatHistoryTime(nTs,(nT1-nT0)>86400);sXt+=`<line x1="${nPx}" y1="${nT}" x2="${nPx}" y2="${nH-nB}" class="lm-chart-grid lm-chart-grid-v"/><text x="${nPx}" y="${nH-12}" class="lm-chart-x">${esc(sLabel)}</text>`;}
 let sPaths=aKeys.filter(/**
 * Vybere z kolekce aKeys jen položky splňující zadanou logickou podmínku.
 * Vstupy: `[k,c]` (array) – položky rozloženého pole.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ ([k,c])=>vHistoryVisible[c]).map(/**
 * Vytvoří SVG cesty pro zapnuté energetické série historie.
 * Vybere pouze aktivní historické řady povolené uživatelem.
 * Vstupy: `[k,c]` (array) – položky rozloženého pole.
 * Výstup: `string` – SVG křivka zvolené řady historických výkonů
 */ ([k,c])=>`<path d="${polylinePath(vVisual,k,x,y)}" class="lm-chart-line ${c}"/>`).join('');
 if(vHistoryVisible.soc)sPaths+=`<path d="${polylinePath(vShown,'socPct',x,ysoc)}" class="lm-chart-line soc"/>`;
 if(vHistoryVisible.spot){sPaths+=`<path d="${stepPath(vShown,'spotPrice',x,ys,Number(vShown[0]?.resolutionSec)||3600,nT1)}" class="lm-chart-line spot"/>`;if(vSpotF.length)sPaths+=`<path d="${stepPath(vSpotF,'price',x,ys,(Number(vSpotBlock?.intervalMinutes)||60)*60,nT1)}" class="lm-chart-line spot-forecast"/>`;}
 if(vHistoryVisible.forecastPv&&vPvF.length)sPaths+=`<path d="${polylinePath(vPvF,'powerW',x,y)}" class="lm-chart-line forecast-pv"/>`;
 if(vHistoryVisible.forecastHouse&&vHouseF.length)sPaths+=`<path d="${polylinePath(vHouseF,'powerW',x,y)}" class="lm-chart-line forecast-house"/>`;
 if(bHasTemps){
  const aTemps=vShown.flatMap(/**
 * Ze všech viditelných bodů historie sesbírá dostupné teploty pro výpočet rozsahu svislé osy.
 * Vstupy: `vP` (mixed) – historické měření s dostupnými teplotami.
 * Výstup: `array` – teploty jednoho historického vzorku pro všechny dostupné senzory.
 */ vP=>aTempKeys.map(/**
 * Vrátí hodnotu zvoleného teplotního senzoru pro jeden vzorek historie.
 * Vstupy: `sKey` (string) – název datového pole teplotního senzoru nebo měření.
 * Výstup: `number|null|undefined` – údaj teploty aktuálního senzoru
 */ sKey=>vP[sKey])).filter(isValue).map(Number),nLow=Math.floor((Math.min(...aTemps)-2)/5)*5,nHigh=Math.ceil((Math.max(...aTemps)+2)/5)*5;
    /**
 * Převede hodnotu teploty na svislou souřadnici samostatné teplotní osy grafu.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `number` – pozice v pixelech ve vykreslované SVG ploše.
 */
  const yt=vV=>vTempTop+((nHigh-Number(vV))/(nHigh-nLow||1))*vTempH;
  sPaths+=`<line x1="${nL}" y1="${vTempTop-8}" x2="${nW-nR}" y2="${vTempTop-8}" class="lm-chart-grid"/><text x="${nL-8}" y="${vTempTop+8}" class="lm-chart-y">${nHigh}°C</text><text x="${nL-8}" y="${vTempTop+vTempH}" class="lm-chart-y">${nLow}°C</text>`;
  if(vHistoryVisible.batteryTemp)sPaths+=`<path d="${polylinePath(vShown,'batteryTempC',x,yt)}" class="lm-chart-line battery-temp"/>`;
  if(vHistoryVisible.rackTemp)sPaths+=`<path d="${polylinePath(vShown,'rackTempC',x,yt)}" class="lm-chart-line rack-temp"/>`;
  for(const nI of [1,2,3])if(vHistoryVisible['inverter'+nI+'Temp'])sPaths+=`<path d="${polylinePath(vShown,'inverter'+nI+'TempC',x,yt)}" class="lm-chart-line inverter-${nI}-temp"/>`;
 }
 const vNowX=(nNowTs>=nT0&&nNowTs<=nT1)?x(nNowTs):null,vFutureShade=vNowX!==null?`<rect x="${vNowX}" y="${nT}" width="${Math.max(0,nW-nR-vNowX)}" height="${nPlotH}" class="lm-chart-future"/><line x1="${vNowX}" y1="${nT}" x2="${vNowX}" y2="${nH-nB}" class="lm-chart-now"/>`:'';
 oEl.innerHTML=`<div class="lm-chart-stage"><svg class="lm-history-svg" viewBox="0 0 ${nW} ${nH}" role="img" aria-label="${esc(t(APP,'Energy flow history'))}"><text x="${nW-nR+9}" y="14" class="lm-chart-axis-title lm-chart-axis-soc">%</text><text x="${nW-6}" y="14" class="lm-chart-axis-title">CZK/kWh</text>${sGrid}${sXt}${vFutureShade}<line x1="${nL}" y1="${y(0)}" x2="${nW-nR}" y2="${y(0)}" class="lm-chart-zero"/>${sPaths}<line id="lm-chart-cursor" class="lm-chart-cursor" x1="0" y1="${nT}" x2="0" y2="${nH-nB}" visibility="hidden"/><rect id="lm-chart-selection" class="lm-chart-selection" x="0" y="${nT}" width="0" height="${nPlotH}" visibility="hidden"/><rect class="lm-chart-hit" x="${nL}" y="${nT}" width="${nPlotW}" height="${nH-nB-nT}"/></svg></div><div id="lm-chart-tooltip" class="lm-chart-tooltip lm-chart-tooltip-below" role="status" aria-live="polite">${esc(t(APP,'Tap a point in the chart to inspect values.'))}</div><div class="lm-chart-hint">${esc(t(APP,'Tap to inspect values; drag with a mouse to zoom.'))}</div>`;
 const vSvg=oEl.querySelector('svg'),vHit=oEl.querySelector('.lm-chart-hit'),vCursor=$('lm-chart-cursor'),vTip=$('lm-chart-tooltip'),vSel=$('lm-chart-selection');let vDragStart=null;
  /**
 * Převede souřadnice pointeru v okně prohlížeče do souřadnic SVG grafu.
 * Vstupy: `vE` (mixed) – vstupní údaj z LINEA nebo rozhraní.
 * Výstup: `object` – dvojice souřadnic `{x,y}` nebo náhradní bod při nemožnosti transformace.
 */
 const svgPoint=vE=>{try{const vP=vSvg.createSVGPoint();vP.x=vE.clientX;vP.y=vE.clientY;const vM=vSvg.getScreenCTM();if(vM){const vQ=vP.matrixTransform(vM.inverse());return{x:vQ.x,y:vQ.y};}}catch(_){}const vR=vSvg.getBoundingClientRect();return{x:(vE.clientX-vR.left)*nW/vR.width,y:(vE.clientY-vR.top)*nH/vR.height};};
  /**
  * Vyhledá nejbližší vzorek k požadovanému času.
  * Vstupy: `vArr` (mixed) – vstupní údaj z LINEA nebo rozhraní; `nTs` (number) – časový okamžik v unixových sekundách; `vTol` (mixed) – vstupní údaj z LINEA nebo rozhraní.
  * Výstup: `object | null` – nejbližší vzorek ve zvolené toleranci nebo null.
  */
 const nearestByTs=(vArr,nTs,vTol)=>{if(!vArr.length)return null;const vP=vArr.reduce(/**
 * Přičte nebo sloučí údaje položky vArr do průběžného akumulátoru podle polí abs, ts.
 * Vstupy: `vA` (mixed) – dosavadní akumulovaná hodnota; `vB` (mixed) – aktuální příspěvek do akumulace.
 * Výstup: nová průběžná akumulovaná hodnota.
 */ (vA,vB)=>Math.abs(Number(vB.ts)-nTs)<Math.abs(Number(vA.ts)-nTs)?vB:vA);return Math.abs(Number(vP.ts)-nTs)<=vTol?vP:null;};
  /**
 * Vyhledá hodnoty pro vybraný čas grafu a aktualizuje informační panel měření.
 * Vstupy: `nTs` (number) – časový okamžik v unixových sekundách.
 * Výstup: `void` – upraví čtené hodnoty a čas na obrazovce.
 */
 const updateReadout=nTs=>{
  nHistorySelectedTs=nTs;const vClampedX=x(nTs);vCursor.setAttribute('x1',vClampedX);vCursor.setAttribute('x2',vClampedX);vCursor.setAttribute('visibility','visible');
  const vP=nearestByTs(vShown,nTs,Math.max(450,Number(vShown[0]?.resolutionSec||300)*1.5)),vPf=nearestByTs(vPvF,nTs,Math.max(900,(Number(vForecast?.intervalMinutes)||15)*60)),vHf=nearestByTs(vHouseF,nTs,Math.max(900,(Number(vForecast?.intervalMinutes)||15)*60)),vSf=nearestByTs(vSpotF,nTs,2400);const vSale=vP&&isValue(vP.saleCzk)?Number(vP.saleCzk):null;
  const aRows=[
   oHistoryAllowed.pv?`<span>☀ FVE <b>${vP?historyNum(vP.pvW,0):'—'} W</b></span>`:null,
   oHistoryAllowed.house?`<span>🏠 ${esc(t(APP,'House'))} <b>${vP?historyNum(vP.houseW,0):'—'} W</b></span>`:null,
   oHistoryAllowed.grid?`<span>⚡ ${esc(t(APP,'Grid'))} <b>${vP?historyNum(vP.gridW,0):'—'} W</b></span>`:null,
   oHistoryAllowed.export?`<span>↑ ${esc(t(APP,'Sale power'))} <b>${vP&&isValue(vP.gridW)?historyNum(Math.max(0,-Number(vP.gridW)),0):'—'} W</b></span>`:null,
   oHistoryAllowed.battery?`<span>🔋 ${esc(t(APP,'Battery'))} <b>${vP?historyNum(vP.batteryW,0):'—'} W</b></span>`:null,
   oHistoryAllowed.soc?`<span>🔋 SOC <b>${vP?historyNum(vP.socPct,1):'—'} %</b></span>`:null,
   oHistoryAllowed.spot?`<span>💰 SPOT <b>${vP?historyNum(vP.spotPrice,2):'—'} CZK/kWh</b></span>`:null,
   oHistoryAllowed.batteryTemp&&vShown.some(/**
 * Ověří podmínku nad položkou pole.
 * Vstupy: `oPoint` (object).
 * Výstup: `boolean` – stav splnění právě ověřované podmínky.
 */ oPoint=>isValue(oPoint.batteryTempC))?`<span>🌡 ${esc(t(APP,'Battery temperature'))} <b>${vP?historyNum(vP.batteryTempC,1):'—'} °C</b></span>`:null,
   oHistoryAllowed.rackTemp&&vShown.some(/**
 * Ověří podmínku nad položkou pole.
 * Vstupy: `oPoint` (object).
 * Výstup: `boolean` – stav splnění právě ověřované podmínky.
 */ oPoint=>isValue(oPoint.rackTempC))?`<span>🌡 ${esc(t(APP,'Rack temperature'))} <b>${vP?historyNum(vP.rackTempC,1):'—'} °C</b></span>`:null,
   ...[1,2,3].map(/**
 * Převede položku kolekce [1,2,3] na odvozenou hodnotu z polí some.
 * Vstupy: `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `boolean` – true, pokud má daný měnič zobrazit teplotu
 */ nI=>oHistoryAllowed['inverter'+nI+'Temp']&&vShown.some(/**
 * Ověří podmínku nad položkou pole.
 * Vstupy: `oPoint` (object).
 * Výstup: `boolean` – stav splnění právě ověřované podmínky.
 */ oPoint=>isValue(oPoint['inverter'+nI+'TempC']))?`<span>🌡 ${esc(t(APP,'Inverter'))} ${nI} <b>${vP?historyNum(vP['inverter'+nI+'TempC'],1):'—'} °C</b></span>`:null),
   `<span>↑ ${esc(t(APP,'Sale in interval'))} <b>${vP?historyNum(vP.gridExportKWh,3):'—'} kWh</b></span>`,
   `<span>💵 ${esc(t(APP,'Sale value'))} <b>${vSale===null?'—':vSale.toFixed(3)} CZK</b></span>`,
   oHistoryAllowed.forecastPv?`<span>☀ ${esc(t(APP,'PV forecast'))} <b>${vPf?historyNum(vPf.powerW,0):'—'} W</b></span>`:null,
   oHistoryAllowed.forecastHouse?`<span>🏠 ${esc(t(APP,'Consumption forecast'))} <b>${vHf?historyNum(vHf.powerW,0):'—'} W</b></span>`:null,
   oHistoryAllowed.spot?`<span>💰 ${esc(t(APP,'SPOT schedule'))} <b>${vSf?historyNum(vSf.price,2):'—'} CZK/kWh</b></span>`:null
  ];
  vTip.innerHTML=`<strong>${esc(formatHistoryTime(nTs,true))}</strong>${aRows.filter(Boolean).join('')}`;
 };
  /**
 * Při kliknutí nebo tažení v grafu převede bod ukazatele na čas a vybere interval nebo aktuální měření.
 * Vstupy: `vE` (mixed) – vstupní údaj z LINEA nebo rozhraní.
 * Výstup: `void` – změní výběr grafu a informační panel.
 */
 const selectAt=vE=>{const nPx=Math.max(nL,Math.min(nW-nR,svgPoint(vE).x));updateReadout(nT0+((nPx-nL)/nPlotW)*(nT1-nT0));if(vDragStart!==null){const nA=Math.min(vDragStart,nPx),nB=Math.max(vDragStart,nPx);vSel.setAttribute('x',nA);vSel.setAttribute('width',nB-nA);vSel.setAttribute('visibility','visible');}};
 vHit.addEventListener('pointerdown',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{selectAt(vE);if(vE.pointerType==='touch')return;vDragStart=Math.max(nL,Math.min(nW-nR,svgPoint(vE).x));vHit.setPointerCapture?.(vE.pointerId);});
 vHit.addEventListener('pointermove',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{if(vE.pointerType!=='touch'||vE.buttons)selectAt(vE);});
 vHit.addEventListener('pointerup',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{if(vE.pointerType==='touch'){selectAt(vE);return;}if(vDragStart===null)return;const nEnd=Math.max(nL,Math.min(nW-nR,svgPoint(vE).x));if(Math.abs(nEnd-vDragStart)>25){const nA=Math.min(vDragStart,nEnd),nB=Math.max(vDragStart,nEnd);vHistoryZoom=[nT0+((nA-nL)/nPlotW)*(nT1-nT0),nT0+((nB-nL)/nPlotW)*(nT1-nT0)];$('lm-history-zoom-reset').hidden=false;}vDragStart=null;renderPowerChart(aHistoryPoints);});
 if(nHistorySelectedTs!==null&&nHistorySelectedTs>=nT0&&nHistorySelectedTs<=nT1)updateReadout(nHistorySelectedTs);
}
/**
 * Vykreslí graf historického stavu nabití baterie.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů.
 * Výstup: `void` – vykreslí graf SOC baterie a dostupných teplot.
 */
function renderSocChart(aPoints){
 const oEl=$('lm-history-soc-chart');if(!oEl)return;const aValid=(aPoints||[]).filter(/**
 * Vybere z kolekce (aPoints||[]) jen položky splňující podmínku nad socPct.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vP=>isValue(vP.socPct));if(aValid.length<2){oEl.innerHTML='<div class="lm-empty">'+esc(t(APP,'No SOC data yet.'))+'</div>';return;}
 const nW=1000,nH=220,nL=58,nR=18,nT=16,nB=42,nPlotW=nW-nL-nR,nPlotH=nH-nT-nB,nT0=Number(aValid[0].ts),nT1=Number(aValid[aValid.length-1].ts)||nT0+1;
  /**
  * Převádí čas a hodinovou cenu SPOT na souřadnice SVG grafu.
  * Vstupy: `vT` (mixed) – vstupní údaj z LINEA nebo rozhraní.
  * Výstup: `void` – bez návratové hodnoty.
  */
 const x=vT=>nL+((vT-nT0)/(nT1-nT0||1))*nPlotW,/** Vypočte svislou souřadnici měřené hodnoty na časovém grafu. Vstupy: `vV` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ y=vV=>nT+((100-vV)/100)*nPlotH;let sGrid='';for(const vV of [0,25,50,75,100]){const nPy=y(vV);sGrid+=`<line x1="${nL}" y1="${nPy}" x2="${nW-nR}" y2="${nPy}" class="lm-chart-grid"/><text x="${nL-9}" y="${nPy+4}" class="lm-chart-y">${vV}%</text>`;}
 let sXt='';for(let nI=0;nI<=4;nI++){const nTs=nT0+(nT1-nT0)*nI/4,nPx=x(nTs);sXt+=`<text x="${nPx}" y="${nH-13}" class="lm-chart-x">${esc(formatHistoryTime(nTs,(nT1-nT0)>86400))}</text>`;}
 oEl.innerHTML=`<svg class="lm-history-svg" viewBox="0 0 ${nW} ${nH}" role="img" aria-label="${esc(t(APP,'Historical battery state of charge'))}">${sGrid}${sXt}<path d="${polylinePath(aValid,'socPct',x,y)}" class="lm-chart-line soc"/></svg>`;
}
/**
 * Zobrazí poslední známé události sběrače.
 * Vstupy: `vEvents` (mixed) – seznam událostí historie.
 * Výstup: `void` – vyplní seznam událostí historie nebo stav bez dat.
 */
function renderHistoryEvents(vEvents){const oEl=$('lm-history-events');if(!oEl)return;if(!Array.isArray(vEvents)||!vEvents.length){oEl.innerHTML='<div class="lm-empty">'+esc(t(APP,'No events yet.'))+'</div>';return;}oEl.innerHTML=vEvents.map(/**
 * Převede položku kolekce vEvents na HTML záznam pro UI z polí severity, ts, toLocaleString.
 * Vstupy: `vEv` (mixed) – záznam události včetně času a závažnosti.
 * Výstup: `string` – HTML řádek události historie se závažností a časem
 */ vEv=>`<div class="lm-event ${esc(vEv.severity||'info')}"><time>${esc(new Date(Number(vEv.ts)*1000).toLocaleString())}</time><strong>${esc(vEv.title||vEv.type||t(APP,'Event'))}</strong><small>${esc(vEv.oldValue??'')} ${vEv.oldValue!==null&&vEv.newValue!==null?'→':''} ${esc(vEv.newValue??'')}</small></div>`).join('');}
// Interactive local canvas surface: no network assets or changes to stored measurements.
let sHistoryView='2d',nHistoryResolution=300,nHistory3dFrame=0;
let bHistory3dInvert=false;
const oH3={yaw:-.7,pitch:.55,roll:0,zoom:1,panX:0,panY:0,cells:[],mesh:null};
/**
 * Sestaví řídkou mřížku agregovaných hodnot pro 3D graf.
 * Vstupy: `aPoints` (array) – pole historických nebo předpovědních bodů; `sKey` (string) – technický klíč veličiny či pole; `vResolution` (mixed) – požadované rozlišení historie.
 * Výstup: `object|null` – výšková mřížka 3D historie pro danou veličinu nebo null.
 */
function makeHistorySurface(aPoints,sKey,vResolution,oBounds=null){
 const aValid=(aPoints||[]).filter(/**
 * Vybere z kolekce (aPoints||[]) jen položky splňující podmínku nad isFinite, ts.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vP=>Number.isFinite(Number(vP.ts))).sort(/**
 * Porovná dvojici položek a určí jejich pořadí podle pole ts.
 * Vstupy: `vA` (mixed) – první měřený bod pro určení pořadí; `vB` (mixed) – druhý měřený bod pro určení pořadí.
 * Výstup: záporné/nulové/kladné číslo pro pořadí položek.
 */ (vA,vB)=>vA.ts-vB.ts);
 if(!aValid.length)return null;
 const oFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});/**
 * Rozloží unixový čas na pražský kalendářní den a minutu dne pro 3D mřížku.
 * Vstupy: `nTs` (number) – časový okamžik v unixových sekundách.
 * Výstup: `object` – {day: pořadový UTC den v pražském čase, minute: minuta dne}.
 */
const dateParts=nTs=>{const aParts=oFormatter.formatToParts(new Date(nTs*1000));const oO=Object.fromEntries(aParts.map(/**
 * Převede položku kolekce aParts na odvozenou hodnotu z polí type, value.
 * Vstupy: `oPart` (object) – dvojice `type` a `value` z Intl.DateTimeFormat.
 * Výstup: `array` – dvojice `[type,value]` pro převod časových polí na objekt
 */ oPart=>[oPart.type,oPart.value]));return {day:Date.UTC(+oO.year,+oO.month-1,+oO.day)/86400000,minute:+oO.hour*60 + +oO.minute};};
 const vFirst=dateParts(oBounds?.from??aValid[0].ts),vLast=dateParts(oBounds?Math.max(oBounds.from,oBounds.to-1):aValid[aValid.length-1].ts);
 const vDays=vLast.day-vFirst.day+1,nRows=Math.min(64,vDays),nCols=Math.max(2,Math.min(96,Math.floor(86400/Math.max(300,vResolution))));
 const vBuckets=Array.from({length:nRows},/**
 * Pro každý den vytvoří pole prázdných hodinových buněk 3D povrchu.
 * Vstupy: žádné.
 * Výstup: `array` – řádek prázdných hodinových buněk 3D grafu.
 */ ()=>Array.from({length:nCols},/**
 * Založí buňku 3D mřížky s nulovým součtem, počtem měření a neobsazeným časem.
 * Vstupy: žádné.
 * Výstup: `object` – prázdná buňka s nulovým součtem, počtem a časem null.
 */ ()=>({sum:0,count:0,ts:null,raw:null})));
 for(const vP of aValid){const vD=dateParts(+vP.ts),nR=Math.min(nRows-1,Math.floor((vD.day-vFirst.day)*nRows/vDays)),nC=Math.min(nCols-1,Math.floor(vD.minute*nCols/1440));const vB=vBuckets[nR][nC];if(isValue(vP[sKey])){const nWeight=Math.max(1,Number(vP.coverageSec)||Number(vP.resolutionSec)||1);vB.sum+=Number(vP[sKey])*nWeight;vB.count+=nWeight;vB.ts=+vP.ts;vB.raw=Number(vP[sKey]);}}
 const aValues=vBuckets.flat().filter(/**
 * Vybere z kolekce vBuckets.flat() jen položky splňující podmínku nad count.
 * Vstupy: `vB` (mixed) – druhá hodnota z porovnávané nebo zobrazované dvojice.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vB=>vB.count).map(/**
 * Vypočte průměr naměřené veličiny v každé obsazené 3D buňce.
 * Ověří položku p na odvozenou hodnotu z polí sum, count.
 * Vstupy: `vB` (mixed) – druhá hodnota z porovnávané nebo zobrazované dvojice.
 * Výstup: `number` – aritmetický průměr naměřené hodnoty v dané buňce
 */ vB=>vB.sum/vB.count);if(!aValues.length)return null;
 const nLow=Math.min(...aValues),nHigh=Math.max(...aValues);
 return {buckets: vBuckets,rows: nRows,cols: nCols,low: nLow,high: nHigh,days: vDays,firstDay:vFirst.day,key: sKey,resolution: vResolution};
}
/**
 * Naplánuje překreslení 3D plochy v dalším snímku prohlížeče.
 * Vstupy: žádné.
 * Výstup: `void` – naplánuje jediné překreslení Canvas v animovaném snímku.
 */
function h3Schedule(){if(nHistory3dFrame||bDisposed)return;nHistory3dFrame=requestAnimationFrame(/**
 * Provede naplánované překreslení grafu při následujícím animačním snímku.
 * Vstupy: žádné.
 * Výstup: void – změna grafu bez návratové hodnoty.
 */ ()=>{nHistory3dFrame=0;drawHistorySurface();});}
/**
 * Převede výšku povrchu na uživatelskou barevnou škálu.
 * Vstupy: `vValue` (mixed) – hodnota měření, která může být nedostupná; `nLow` (number) – dolní hranice zobrazené hodnoty; `nHigh` (number) – horní hranice zobrazené hodnoty.
 * Výstup: `string` – RGB barva interpolovaná z uživatelské škály.
 */
function h3Color(vValue,nLow,nHigh){/**
 * Přečte barevnou hodnotu HEX ze zadaného ovládacího prvku a rozloží ji na kanály RGB.
 * Vstupy: `sId` (string) – ID HTML prvku nebo šablony.
 * Výstup: `number[]` – tři barevné kanály v rozsahu 0–255.
 */
const read=sId=>{const sS=$(sId)?.value||'#000000';return [1,3,5].map(/**
 * Převede položku kolekce [1,3,5] na odvozenou hodnotu z polí slice.
 * Vstupy: `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `number` – jedna složka barvy RGB 0–255
 */ nI=>parseInt(sS.slice(nI,nI+2),16));};const vA=read('lm-3d-low'),vB=read('lm-3d-high'),vF=nHigh===nLow?.5:Math.max(0,Math.min(1,(vValue-nLow)/(nHigh-nLow)));return `rgb(${vA.map(/**
 * Převede položku kolekce vA na odvozenou hodnotu z polí round.
 * Vstupy: `nX` (number) – aktuální záznam příslušného datového vstupu; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `number` – interpolovaná a zaokrouhlená barevná složka RGB
 */ (nX,nI)=>Math.round(nX+(vB[nI]-nX)*vF)).join(',')})`;}
/**
 * Vykreslí 3D historii na plátno včetně chybějících měření.
 * Vstupy: žádné.
 * Výstup: `void` – vykreslí 3D plochu a interakční mřížku Canvas.
 */
function drawHistorySurface(){
 if(sHistoryView!=='3d'||activeTab()!=='history')return;
 const oCanvas=$('lm-3d-canvas');if(!oCanvas)return;const vCtx=oCanvas.getContext('2d');if(!vCtx)return;
 const vTop=oCanvas.getBoundingClientRect().top;oCanvas.style.height=Math.max(280,(window.innerHeight||800)-vTop-68)+'px';
 const oRect=oCanvas.getBoundingClientRect(),nW=Math.max(320,oRect.width),nHeight=Math.max(280,oRect.height),nDpr=Math.min(2,window.devicePixelRatio||1);oCanvas.width=nW*nDpr;oCanvas.height=nHeight*nDpr;vCtx.scale(nDpr,nDpr);vCtx.fillStyle='#141c29';vCtx.fillRect(0,0,nW,nHeight);
 const vM=oH3.mesh;oH3.cells=[];if(!vM){vCtx.fillStyle='#fff';vCtx.font='14px sans-serif';vCtx.fillText(t(APP,'No historical data have been stored yet.'),20,40);return;}
 const vScale=Math.min(nW,nHeight)*.33*oH3.zoom,nCy=Math.cos(oH3.yaw),nSy=Math.sin(oH3.yaw),nCp=Math.cos(oH3.pitch),nSp=Math.sin(oH3.pitch),nCr=Math.cos(oH3.roll),nSr=Math.sin(oH3.roll);
  /**
 * Promítne trojrozměrný bod včetně natočení a posunu kamery do souřadnic Canvas.
 * Vstupy: `nX` (number) – souřadnice X nebo číslo podle kontextu funkce; `nY` (number) – souřadnice Y nebo číslo podle kontextu funkce; `nZ` (number) – souřadnice Z.
 * Výstup: `object` – souřadnice plátna a hloubka `{x,y,depth}`.
 */
 const project=(nX,nY,nZ)=>{const vA=nX*nCy-nY*nSy,vB=nX*nSy+nY*nCy,vC=vB*nCp-nZ*nSp,vD=vB*nSp+nZ*nCp;return {x:nW/2+oH3.panX+(vA*nCr-vC*nSr)*vScale,y:nHeight*.57+oH3.panY+(vA*nSr+vC*nCr)*vScale,depth:vD};};
  /**
  * Převádí sloupec, řádek a hodnotu měření na souřadnice 3D povrchu.
  * Vstupy: `vC` (mixed) – vstupní údaj z LINEA nebo rozhraní.
  * Výstup: `void` – bez návratové hodnoty.
  */
 const x=vC=>-1+2*vC/vM.cols,/** Vypočte svislou souřadnici měřené hodnoty na časovém grafu. Vstupy: `vR` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ y=vR=>-1+2*vR/vM.rows,/** Převede naměřenou hodnotu na normalizovanou výšku 3D povrchu. Vstupy: `vV` – měřená hodnota nebo index. Výstup: `number` – číselná souřadnice grafu. */ z=vV=>((vV-vM.low)/(vM.high-vM.low||1))*1.3;
 const nStrength=Number($('lm-3d-smooth')?.value||0);
  /**
  * Vrátí agregovanou hodnotu 3D buňky a případné vyhlazení.
  * Vstupy: `vR` (mixed) – vstupní údaj z LINEA nebo rozhraní; `vC` (mixed) – vstupní údaj z LINEA nebo rozhraní.
  * Výstup: `number | null` – hodnota z 3D buňky po vyhlazení nebo null pro chybějící vzorek.
  */
 const displayValue=(vR,vC)=>{const vB=vM.buckets[vR][vC];if(!vB.count)return null;const nRaw=vB.sum/vB.count;if(!nStrength)return nRaw;let nSum=nRaw*4,nN=4;for(const [dr,dc] of [[0,-1],[0,1],[-1,0],[1,0]]){const vB2=vM.buckets[vR+dr]?.[vC+dc];if(vB2?.count){nSum+=vB2.sum/vB2.count;nN++;}}return nRaw*(1-nStrength/100)+(nSum/nN)*(nStrength/100);};
 const aFaces=[];
 for(let nR=0;nR<vM.rows;nR++)for(let nC=0;nC<vM.cols;nC++){const vB=vM.buckets[nR][nC],vV=displayValue(nR,nC),bMissing=vV===null;
 // Cell corners share means of neighbouring valid samples. Missing cells stay on the base plane.
  /**
  * Vypočte vrchol povrchu z okolních dostupných buněk.
  * Vstupy: `vRr` (mixed) – vstupní údaj z LINEA nebo rozhraní; `vCc` (mixed) – vstupní údaj z LINEA nebo rozhraní.
  * Výstup: `number` – vypočtená výška vrcholu 3D buňky.
  */
 const corner=(vRr,vCc)=>{if(bMissing)return 0;let nSum=0,nN=0;for(const vDr of [-1,0])for(const vDc of [-1,0]){const vR2=vRr+vDr,vC2=vCc+vDc;if(vR2>=0&&vR2<vM.rows&&vC2>=0&&vC2<vM.cols){const vVv=displayValue(vR2,vC2);if(vVv!==null){nSum+=vVv;nN++;}}}return z(nN?nSum/nN:vV);};
 const aVertices=[[nR,nC],[nR,nC+1],[nR+1,nC+1],[nR+1,nC]].map(/**
 * Převede položku kolekce [[nR,nC],[nR,nC+1],[nR+1,nC+1],[nR+1,nC]] na odvozenou hodnotu.
 * Vstupy: `[rr,cc]` (array) – položky rozloženého pole.
 * Výstup: `object` – promítnutý vrchol stěny 3D grafu
 */ ([rr,cc])=>project(x(cc),y(rr),corner(rr,cc)));
 aFaces.push({vertices: aVertices,depth:aVertices.reduce(/**
 * Přičte nebo sloučí údaje položky aVertices do průběžného akumulátoru podle polí depth.
 * Vstupy: `nSum` (number) – dosud nasčítaná hodnota průběžného výpočtu; `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce.
 * Výstup: nová průběžná akumulovaná hodnota.
 */ (nSum,vP)=>nSum+vP.depth,0)/4,b: vB,r: nR,c: nC,v: vV,missing: bMissing});}
 aFaces.sort(/**
 * Porovná dvojici položek a určí jejich pořadí podle pole depth.
 * Vstupy: `vA` (mixed) – první měřený bod pro určení pořadí; `vB` (mixed) – druhý měřený bod pro určení pořadí.
 * Výstup: záporné/nulové/kladné číslo pro pořadí položek.
 */ (vA,vB)=>vA.depth-vB.depth);
 for(const vF of aFaces){vCtx.beginPath();vF.vertices.forEach(/**
 * Projde položky kolekce vF.vertices a provede popsanou změnu dat nebo stavu.
 * Vstupy: `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ (vP,nI)=>nI?vCtx.lineTo(vP.x,vP.y):vCtx.moveTo(vP.x,vP.y));vCtx.closePath();vCtx.fillStyle=vF.missing?$('lm-3d-gap').value:h3Color(vF.v,vM.low,vM.high);vCtx.fill();vCtx.strokeStyle='rgba(255,255,255,.07)';vCtx.lineWidth=.5;vCtx.stroke();oH3.cells.push(vF);}
 vCtx.strokeStyle='#b9cadb';vCtx.fillStyle='#e9eef5';vCtx.lineWidth=1;vCtx.font='12px sans-serif';
  /**
 * Nakreslí osu 3D grafu mezi dvěma body a doplní její popisek.
 * Vstupy: `vA` (mixed) – vstupní údaj z LINEA nebo rozhraní; `vB` (mixed) – vstupní údaj z LINEA nebo rozhraní; `sLabel` (string) – viditelný popisek.
 * Výstup: `void` – kreslí do kontextu Canvas, nic nevrací.
 */
 const line=(vA,vB,sLabel)=>{const vP=project(...vA),vQ=project(...vB);vCtx.beginPath();vCtx.moveTo(vP.x,vP.y);vCtx.lineTo(vQ.x,vQ.y);vCtx.stroke();vCtx.fillText(sLabel,vQ.x+5,vQ.y);};
 line([-1,-1,0],[1.15,-1,0],'00:00 → 24:00');line([-1,-1,0],[-1,1.15,0],t(APP,'Date'));line([-1,-1,0],[-1,-1,1.5],t(APP,vM.key==='spot'?'SPOT':HISTORY_SERIES.find(/**
 * Vyhledá požadovanou položku v HISTORY_SERIES podle key.
 * Vstupy: `aSeries` (array) – aktuální záznam příslušného datového vstupu.
 * Výstup: `boolean` – true při shodě vyhledávaného identifikátoru.
 */ aSeries=>aSeries[0]===vM.key)?.[1]||vM.key));
 const sUnit=vM.key==='soc'?'%':vM.key==='spot'?'CZK/kWh':TEMPERATURE_SERIES.includes(vM.key)?'°C':'W';
 vCtx.fillText(`${vM.low.toFixed(2)} → ${vM.high.toFixed(2)} ${sUnit}`,16,24);vCtx.fillText(`${vM.days} ${t(APP,'days')} · ${vM.rows} × ${vM.cols}`,16,44);
  /**
 * Převede pořadový den používaný na 3D ose na místní text data.
 * Vstupy: `vD` (mixed) – vstupní údaj z LINEA nebo rozhraní.
 * Výstup: `string` – formátované datum pro popisek grafu.
 */
 const dayString=vD=>new Date(vD*86400000).toLocaleDateString(undefined,{timeZone:'UTC'});vCtx.fillText(`${dayString(vM.firstDay)} → ${dayString(vM.firstDay+vM.days-1)}`,16,64);
}
/**
 * Připraví 3D model pro vybranou veličinu a období.
 * Vstupy: žádné.
 * Výstup: `void` – vytvoří datový model 3D pro zvolenou řadu.
 */
function h3Generate(){const sKey=$('lm-3d-series')?.value||'pv';const oFields={pv:'pvW',house:'houseW',grid:'gridW',battery:'batteryW',soc:'socPct',spot:'spotPrice',batteryTemp:'batteryTempC',rackTemp:'rackTempC',inverter1Temp:'inverter1TempC',inverter2Temp:'inverter2TempC',inverter3Temp:'inverter3TempC'};const aPoints=aHistoryPoints.map(/**
 * Převede položku kolekce aHistoryPoints na datový záznam z polí vP, gridW, max.
 * Vstupy: `vP` (mixed) – historické časově označené měření.
 * Výstup: `object` – normalizovaný bod 3D historie s hodnotou vybrané řady
 */ vP=>({...vP,[sKey]:sKey==='export'?(isValue(vP.gridW)?Math.max(0,-Number(vP.gridW)):null):vP[oFields[sKey]]}));oH3.mesh=makeHistorySurface(aPoints,sKey,nHistoryResolution,vHistoryBounds);h3Schedule();}
/**
 * Přepne zobrazení historie mezi 2D a 3D.
 * Vstupy: `vView` (mixed) – vybraný režim zobrazení historie.
 * Výstup: `void` – přepne režim historie a aktualizuje ovládací prvky.
 */
function setHistoryView(vView){sHistoryView=vView;document.querySelectorAll('[data-history-view]').forEach(/**
 * Projde položky kolekce document.querySelectorAll('[data-history-view a aktualizuje odpovídající prvky rozhraní.
 * Vstupy: `vB` (mixed) – druhá hodnota z porovnávané nebo zobrazované dvojice.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ vB=>{vB.classList.toggle('active',vB.dataset.historyView===vView);vB.setAttribute('aria-pressed',String(vB.dataset.historyView===vView));});$('lm-history-2d').hidden=vView!=='2d';$('lm-history-3d').hidden=vView!=='3d';if(vView==='3d')h3Generate();else renderPowerChart(aHistoryPoints);}
/**
 * Nastaví ovládání 3D pohledu myší, klávesnicí a dotykem.
 * Vstupy: žádné.
 * Výstup: `void` – napojí události myši/dotyku na 3D graf.
 */
function initializeHistorySurface(){
 const vSelect=$('lm-3d-series');if(!vSelect)return;
 for(const [key,label] of HISTORY_SERIES){if(key.startsWith('forecast'))continue;const oO=document.createElement('option');oO.value=key;oO.textContent=t(APP,label);vSelect.append(oO);}
 document.querySelectorAll('[data-history-view]').forEach(/**
 * Připojí událost změny 2D/3D zobrazení pro každý přepínač historie.
 * Vstupy: `vB` (mixed) – druhá hodnota z porovnávané nebo zobrazované dvojice.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ vB=>vB.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>setHistoryView(vB.dataset.historyView),{signal:oLifetime.signal}));
 vSelect.addEventListener('change',h3Generate,{signal:oLifetime.signal});
 for(const sId of ['lm-3d-low','lm-3d-high','lm-3d-gap','lm-3d-smooth'])$(sId).addEventListener('input',h3Schedule,{signal:oLifetime.signal});
 $('lm-3d-reset').addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{Object.assign(oH3,{yaw:-.7,pitch:.55,roll:0,zoom:1,panX:0,panY:0});h3Schedule();},{signal:oLifetime.signal});
 const oCanvas=$('lm-3d-canvas'),oPointers=new Map();let vPinch=null,bMoved=false;
 oCanvas.addEventListener('contextmenu',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>vE.preventDefault(),{signal:oLifetime.signal});
 oCanvas.addEventListener('wheel',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{vE.preventDefault();oH3.zoom=Math.max(.25,Math.min(6,oH3.zoom*Math.exp(-vE.deltaY*.001)));h3Schedule();},{passive:false,signal:oLifetime.signal});
 oCanvas.addEventListener('pointerdown',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{oCanvas.focus({preventScroll:true});oCanvas.setPointerCapture(vE.pointerId);oPointers.set(vE.pointerId,{x:vE.clientX,y:vE.clientY});bMoved=false;vPinch=null;},{signal:oLifetime.signal});
 oCanvas.addEventListener('pointermove',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{const vOld=oPointers.get(vE.pointerId);if(vOld){const vDirection=bHistory3dInvert?-1:1,nDx=vOld.x-vE.clientX,nDy=(vE.clientY-vOld.y)*vDirection;bMoved=bMoved||Math.abs(nDx)+Math.abs(nDy)>2;oPointers.set(vE.pointerId,{x:vE.clientX,y:vE.clientY});if(oPointers.size===2){const [a,b]=[...oPointers.values()],nDistance=Math.hypot(a.x-b.x,a.y-b.y);if(vPinch)oH3.zoom=Math.max(.25,Math.min(6,oH3.zoom*nDistance/vPinch));vPinch=nDistance;}else if(vE.buttons===2){oH3.panX+=nDx;oH3.panY+=nDy;}else if(vE.shiftKey){oH3.roll+=nDx*.01;}else{oH3.yaw+=nDx*.01;oH3.pitch=Math.max(-1.4,Math.min(1.4,oH3.pitch+nDy*.01));}h3Schedule();return;}
 const oRect=oCanvas.getBoundingClientRect(),nPx=vE.clientX-oRect.left,nPy=vE.clientY-oRect.top;
  /**
  * Ověří, zda vybraný bod leží uvnitř polygonu.
  * Vstupy: `aVertices` (array) – vstupní seznam hodnot.
  * Výstup: `boolean` – výsledek logického testu.
  */
 const inside=aVertices=>{let bYes=false;for(let nI=0,vJ=aVertices.length-1;nI<aVertices.length;vJ=nI++){const vA=aVertices[nI],vB=aVertices[vJ];if((vA.y>nPy)!==(vB.y>nPy)&&nPx<(vB.x-vA.x)*(nPy-vA.y)/(vB.y-vA.y)+vA.x)bYes=!bYes;}return bYes;};
 const vF=[...oH3.cells].reverse().find(/**
 * Vyhledá požadovanou položku v [...oH3.cells].reverse() podle vertices.
 * Vstupy: `vF` (mixed) – stěna 3D plochy s vrcholy a hloubkou.
 * Výstup: `boolean` – true při shodě vyhledávaného identifikátoru.
 */ vF=>inside(vF.vertices)),oHint=$('lm-3d-hint');if(!vF){oHint.textContent='';return;}
 oHint.textContent=vF.missing?t(APP,'Missing data'):`${formatHistoryTime(vF.b.ts,true)} · ${(vF.b.sum/vF.b.count).toFixed(2)} · ${t(APP,'Original bucket mean')}`;
 },{signal:oLifetime.signal});
  /**
 * Ukončí interakci pointeru nad 3D grafem a zruší režim přibližování gestem.
 * Vstupy: `vE` (mixed) – vstupní údaj z LINEA nebo rozhraní.
 * Výstup: `void` – odstraní pointer z aktivního seznamu a resetuje pinch stav.
 */
 const release=vE=>{oPointers.delete(vE.pointerId);vPinch=null;};oCanvas.addEventListener('pointerup',release,{signal:oLifetime.signal});oCanvas.addEventListener('pointercancel',release,{signal:oLifetime.signal});
 oCanvas.addEventListener('keydown',/**
 * Obslouží událost rozhraní.
 * Vstupy: `vE` (mixed).
 * Výstup: `void` – provede vedlejší účinek.
 */ vE=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(vE.key))return;vE.preventDefault();if(vE.key==='Home'){$('lm-3d-reset').click();return;}const nDx=vE.key==='ArrowLeft'?.08:vE.key==='ArrowRight'?-.08:0,nDy=(vE.key==='ArrowUp'?-.08:vE.key==='ArrowDown'?.08:0)*(bHistory3dInvert?-1:1);if(vE.shiftKey)oH3.roll+=nDx||nDy;else{oH3.yaw+=nDx;oH3.pitch=Math.max(-1.4,Math.min(1.4,oH3.pitch+nDy));}h3Schedule();},{signal:oLifetime.signal});
 window.addEventListener('resize',h3Schedule,{signal:oLifetime.signal});
}

/**
 * Vykreslí historické grafy, události a diagnostiku sběrače.
 * Vstupy: oData (object) – JSON odpověď ze služby historie; bChart (boolean) – výhradní NR graf v jeho skutečném období.
 * Výstup: void – aktualizuje diagnostiku a události; součty a graf pouze pro požadavek grafu, nikoli diagnostický rozsah 24 hodin.
 */
function renderHistory(oData,bChart=false,bQuiet=false){
 const aPoints=oData?.points||[],vSummary=oData?.summary||{},vCollector=oData?.collector||{};
 const sResolution=(oData.resolutionsSec||[oData.resolutionSec]).filter(Number.isFinite).join(' / ')||'—';
 if(bChart) {
    nHistoryResolution=Number(oData?.resolutionSec)||300;
    // Součty popisují přesně stejný výběr jako hlavní karty historie.
    // Samotný graf výkonu a SPOT zůstává u původních časových měření NR.
    const mTotals=new Map(aArchiveFlowPlots.map(oPlot=>[oPlot.metric,oPlot.total?.auto]));
    for(const [sId,sMetric] of [['pv','pv'],['house','house'],['import','import'],['export','export'],['batt-charge','charge'],['batt-discharge','discharge']]) {
        setText('lm-h-'+sId+'-kwh',archiveNumber(mTotals.get(sMetric),'kWh'));
    }
    setText('lm-h-export-value',historyNum(vSummary.spotSaleValue,2));
    setText('lm-history-meta',`${aPoints.length} ${t(APP,'points')} · ${sResolution} s`);
 }
 setText('lm-history-resolution',sResolution+' s');setText('lm-history-count',String(vCollector.fiveMinuteBuckets??vCollector.rawSamples??'—'));setText('lm-history-last',vCollector.lastCollectedAt?new Date(Number(vCollector.lastCollectedAt)*1000).toLocaleString():'—');
 const vDb=vCollector.database||{};/**
 * Převede velikost databáze v bajtech na B/kB/MB/GB.
 * Vstupy: `vBytes` (mixed) – počet bajtů, případně chybějící hodnota.
 * Výstup: `string` – velikost databáze v B/kB/MB/GB nebo pomlčka.
 */
const formatBytes=(vBytes)=>{if(!isValue(vBytes))return'—';let nN=Number(vBytes);if(nN<1024)return nN+' B';if(nN<1024*1024)return (nN/1024).toFixed(1)+' kB';if(nN<1024*1024*1024)return (nN/1024/1024).toFixed(1)+' MB';return (nN/1024/1024/1024).toFixed(2)+' GB';};setText('lm-history-db-size',vDb.available===false?'—':formatBytes(vDb.bytes));setText('lm-history-db-size-checked',vDb.checkedAt?new Date(Number(vDb.checkedAt)*1000).toLocaleString():'—');
 const vFast=vCollector.fastCollector||{};setText('lm-history-fast-state',!vFast.online?t(APP,'OFFLINE'):vFast.writeProblem?t(APP,'ONLINE, DB write missing'):t(APP,'ONLINE'));setText('lm-history-buffer',`${vFast.bufferCount??'—'} / 3600`);setText('lm-history-polls',`${vFast.pollOk??'—'} / ${vFast.pollErrors??'—'}`);
 const vSt=$('lm-history-state');if(vSt){const bActive=vCollector.enabled&&vFast.online&&!vFast.writeProblem;vSt.textContent=!vCollector.enabled?t(APP,'Disabled'):vFast.writeProblem?t(APP,'DB write problem'):vFast.online?t(APP,'Active'):t(APP,'Collector offline');vSt.className='lm-pill '+(bActive?'lm-history-on':vFast.writeProblem?'lm-history-bad':'');}
 const oErr=$('lm-history-error');if(oErr&&vCollector.enabled&&(vFast.lastError||vFast.writeProblem)){oErr.textContent=vFast.lastError?(t(APP,'Fast collector:')+' '+vFast.lastError):t(APP,'Collector is polling LINEA, but no 5-minute aggregate has been written recently. Restart the collector and inspect its log.');oErr.hidden=false;}
 if(bChart) {
    const bChartChanged=!bQuiet||JSON.stringify(aHistoryPoints)!==JSON.stringify(aPoints)||
        JSON.stringify(vHistoryChartStatus?.forecast)!==JSON.stringify(vLatestStatus?.forecast)||
        JSON.stringify(vHistoryChartStatus?.spot)!==JSON.stringify(vLatestStatus?.spot);
    vHistoryChartStatus=vLatestStatus;
    vHistoryChartNow=Date.now()/1000;
    aHistoryPoints=aPoints;
    if(bChartChanged&&activeTab()==='history'&&$('lm-archive-mode').value==='linea'&&$('lm-archive-measured').open) {
        if(sHistoryView==='3d') h3Generate();
        else renderPowerChart(aPoints);
    }
 }
 renderHistoryEvents(oData?.events||[]);
}
/**
 * Načte vybraný rozsah historie ze serveru a aktualizuje stránku.
 * Vstupy: `bForce` (boolean) – zda vynutit nové načtení namísto cache.
 * Výstup: `Promise<void>` – načte data historie včetně ochrany proti souběžným změnám období.
 */
async function loadHistory(bForce=false,bQuiet=false) {
    const bChart=activeTab()==='history';
    if(bChart&&($('lm-archive-mode').value!=='linea'||!$('lm-archive-measured').open||!oArchiveData)) return;
    const oBounds=bChart?{from:Number(oArchiveData.fromTs),to:Number(oArchiveData.toTsExclusive)}:null;
    const sKey=oBounds?oBounds.from+':'+oBounds.to:'diagnostics';
    if(bHistoryLoaded&&!bForce&&sHistoryDataKey===sKey) return;
    const nRequest=++nHistoryRequest;
    const oErr=$('lm-history-error');
    if(oBounds) vHistoryBounds=oBounds;
    if(oBounds&&(!bQuiet||!aHistoryPoints.length)) {
        $('lm-history-range-status').textContent=$('lm-archive-status').textContent+' · NR / LINEA · '+t(APP,'Loading…');
        for(const sId of ['pv-kwh','house-kwh','import-kwh','export-kwh','export-value','batt-charge-kwh','batt-discharge-kwh']) setText('lm-h-'+sId,'—');
        setText('lm-history-meta','—');
        $('lm-history-power-chart').textContent=t(APP,'Loading…');
        aHistoryPoints=[];
        oH3.mesh=null;
        if(sHistoryView==='3d') h3Schedule();
    }
    try {
        const sQuery=oBounds?'from='+oBounds.from+'&to='+(oBounds.to-1):'range=24h';
        const oResult=await api('/api/history?'+sQuery);
        if(nRequest!==nHistoryRequest||bDisposed) return;
        if(oBounds&&($('lm-archive-mode').value!=='linea'||oArchiveData?.fromTs!==oBounds.from||oArchiveData?.toTsExclusive!==oBounds.to)) return;
        if(oErr) oErr.hidden=true;
        renderHistory(oResult.data||{},bChart,bQuiet);
        if(oBounds) {
            const aPoints=oResult.data?.points||[];
            const sMeasured=aPoints.length?archiveRangeLabel(archiveTimestamp(aPoints[0].ts,oArchiveData?.timezone),archiveTimestamp(aPoints[aPoints.length-1].ts,oArchiveData?.timezone)):'—';
            $('lm-history-range-status').textContent=$('lm-archive-status').textContent+' · NR / LINEA · '+t(APP,'Measured LINEA history')+': '+sMeasured;
        }
        bHistoryLoaded=true;
        sHistoryDataKey=sKey;
    } catch(oError) {
        if(nRequest===nHistoryRequest&&!bDisposed&&oErr) {
            oErr.textContent=oError.message;
            oErr.hidden=false;
        }
    }
}

let vAnalysisData=null,bAnalysisLoading=false,bAnalysisCanConfigure=false,bAnalysisProfileLoaded=false,sAnalysisPriceUnit='MWh';
/**
 * Zformátuje měnovou částku nebo nedostupnost.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `string` – formátovaná částka v korunách nebo pomlčka.
 */
const money=vV=>isValue(vV)?Number(vV).toLocaleString([],{minimumFractionDigits:2,maximumFractionDigits:2})+' Kč':'—';
/**
 * Zformátuje energii v kWh nebo nedostupnost.
 * Vstupy: `vV` (mixed) – hodnota měření s možným null.
 * Výstup: `string` – formátovaná energie v kWh nebo pomlčka.
 */
const energy=vV=>isValue(vV)?Number(vV).toLocaleString([],{minimumFractionDigits:2,maximumFractionDigits:2})+' kWh':'—';
/**
 * Převede minuty dne na čas HH:MM.
 * Vstupy: `nN` (number) – číselný parametr výpočtu.
 * Výstup: `string` – čas ve formátu HH:MM.
 */
const minuteLabel=nN=>String(Math.floor(nN/60)).padStart(2,'0')+':'+String(nN%60).padStart(2,'0');
/**
 * Převede rozpis HDO do editovatelného textového formátu.
 * Vstupy: `vSchedules` (mixed) – časové rozpisy HDO.
 * Výstup: `string` – řádky HDO s daty a intervaly ve formátu importního editoru.
 */
function scheduleText(vSchedules){return (vSchedules||[]).map(/**
 * Převede položku kolekce (vSchedules||[]) na odvozenou hodnotu z polí from, to, ntWindows.
 * Vstupy: `vSchedule` (mixed) – aktuální záznam příslušného datového vstupu.
 * Výstup: `string` – text jednoho období HDO včetně oken nízkého tarifu
 */ vSchedule=>`${vSchedule.from};${vSchedule.to};${(vSchedule.ntWindows||[]).map(/**
 * Převede položku kolekce (vSchedule.ntWindows||[]) na odvozenou hodnotu.
 * Vstupy: `[a,b]` (array) – položky rozloženého pole.
 * Výstup: `string` – časové okno HDO ve formátu HH:MM-HH:MM
 */ ([a,b])=>minuteLabel(a)+'-'+minuteLabel(b)).join(',')}`).join('\n');}
/**
 * Ověří a rozloží textové intervaly HDO.
 * Vstupy: `vRaw` (mixed) – text zadaného rozpisu HDO.
 * Výstup: `array` – validované časové rozpisy HDO, jinak výjimka.
 */
function parseScheduleText(vRaw){
 const aLines=String(vRaw||'').split(/\r?\n/).map(/**
 * Převede položku kolekce String(vRaw||'').split(/\r?\n/) na odvozenou hodnotu z polí trim.
 * Vstupy: `sS` (string) – textový řádek ke zpracování nebo oddělená hodnota.
 * Výstup: `string` – řádek vstupního souboru bez okrajových mezer
 */ sS=>sS.trim()).filter(Boolean);
 return aLines.map(/**
 * Převede položku kolekce aLines na datový záznam z polí split, map.
 * Vstupy: `vLine` (mixed) – jeden řádek textového záznamu HDO.
 * Výstup: `object` – záznam HDO se začátkem, koncem a intervaly NT
 */ vLine=>{
  const aParts=vLine.split(';').map(/**
 * Převede položku kolekce vLine.split(';') na odvozenou hodnotu z polí trim.
 * Vstupy: `sS` (string) – textový řádek ke zpracování nebo oddělená hodnota.
 * Výstup: `string` – očištěné textové pole oddělené středníkem
 */ sS=>sS.trim());
  if(aParts.length!==3||!aParts[2])throw new Error(t(APP,'Invalid HDO line:')+' '+vLine);
  const aNtWindows=aParts[2].split(',').map(/**
 * Převede položku kolekce aParts[2].split(',') na datový záznam z polí exec, trim.
 * Vstupy: `sWindow` (object) – textový úsek HDO ve tvaru HH:MM-HH:MM.
 * Výstup: `array` – číselná dvojice začátku a konce intervalu HDO
 */ sWindow=>{
   const vMatch=/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/.exec(sWindow.trim());
   if(!vMatch)throw new Error(t(APP,'Invalid HDO window:')+' '+sWindow);
   return [Number(vMatch[1])*60+Number(vMatch[2]),Number(vMatch[3])*60+Number(vMatch[4])];
  });
  return {from:aParts[0],to:aParts[1],ntWindows: aNtWindows};
 });
}
const ANALYSIS_FIELDS=['ean','distributor','meterType','distributionTariff','mainBreaker','usage','hdoSchedules'];
/**
 * Přečte editované řádky smluv z formuláře.
 * Vstupy: žádné.
 * Výstup: `array` – řádky smluv a dodavatelů pro formulář analýzy.
 */
function contractRows(){
 return [...$('lm-analysis-contract-rows').querySelectorAll('.lm-analysis-entry')].map(/**
 * Převede položku kolekce [...$('lm-analysis-contract-rows').querySelec na datový záznam.
 * Vstupy: `oRow` (object) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `object` – smlouva vytvořená z formulářového řádku
 */ oRow=>{
    /**
   * Vytvoří text číselné hodnoty s jednotkou.
   * Vstupy: `sName` (string) – název formulářového pole.
   * Výstup: `string` – formátované měření s jednotkou, jinak pomlčka.
   */
  const value=sName=>oRow.querySelector(`[name="${sName}"]`).value.trim();
  return {start:value('start'),durationMonths:Number(value('durationMonths')),supplier:value('supplier'),product:value('product'),sourceUrl:value('sourceUrl')};
 });
}
/**
 * Přečte editované řádky cenových období z formuláře.
 * Vstupy: žádné.
 * Výstup: `array` – časové úseky cenových podmínek.
 */
function priceRows(){
 return [...$('lm-analysis-price-rows').querySelectorAll('.lm-analysis-entry')].map(/**
 * Převede položku kolekce [...$('lm-analysis-price-rows').querySelector na datový záznam.
 * Vstupy: `oRow` (object) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `object` – cenové období vytvořené z formulářového řádku
 */ oRow=>{
    /**
   * Vytvoří text číselné hodnoty s jednotkou.
   * Vstupy: `sName` (string) – název formulářového pole.
   * Výstup: `string` – formátované měření s jednotkou, jinak pomlčka.
   */
  const value=sName=>oRow.querySelector(`[name="${sName}"]`).value.trim();
  return {from:value('from'),to:oRow.dataset.to||'',contractStart:value('contractStart'),vtCzkKWh:analysisRateToStored(value('vtCzkKWh')),
   ntCzkKWh:analysisRateToStored(value('ntCzkKWh')),fixedCzkMonth:value('fixedCzkMonth'),greenCzkKWh:analysisRateToStored(value('greenCzkKWh')),
   greenEnabled:oRow.querySelector('[name="greenEnabled"]').checked,sourceUrl:value('sourceUrl')};
 });
}
/**
 * Převede interní jednotku ceny na jednotku formuláře.
 * Vstupy: `vValue` (mixed) – hodnota měření, která může být nedostupná.
 * Výstup: `string|number` – cenová sazba upravená pro editor.
 */
function analysisRateToInput(vValue){
 if(vValue===''||vValue===null||vValue===undefined)return '';
 const nN=Number(vValue);
 return sAnalysisPriceUnit==='MWh'?(Math.round(nN*100000)/100).toFixed(2):String(nN);
}
/**
 * Převede zvolenou jednotku ceny do formátu pro ukládání.
 * Vstupy: `vValue` (mixed) – hodnota měření, která může být nedostupná.
 * Výstup: `number|null` – sazba převedená pro uložení do profilu.
 */
function analysisRateToStored(vValue){
 if(vValue==='')return '';
 const nN=Number(vValue);
 return sAnalysisPriceUnit==='MWh'?Number((nN/1000).toFixed(5)):nN;
}
/**
 * Sestaví popsaný a bezpečně escapovaný formulářový prvek.
 * Vstupy: `sName` (string) – název formulářového pole; `sLabel` (string) – viditelný popisek; `sValue` (string) – řetězcová hodnota formulářového pole; `sType` (string) – typ formulářového vstupu; `sExtra` (string) – volitelné HTML atributy formuláře; `sSuffix` (string) – textová jednotka za názvem položky.
 * Výstup: `string` – HTML formulářový input s atributy a popiskem.
 */
const analysisField=(sName,sLabel,sValue='',sType='text',sExtra='',sSuffix='')=>`<label>${esc(t(APP,sLabel))}${sSuffix?' ('+esc(sSuffix)+')':''}<input name="${sName}" type="${sType}" value="${esc(sValue)}" ${sExtra}></label>`;
/**
 * Vykreslí řádky historie smluv.
 * Vstupy: `aRows` (array) – seznam řádků smluv, tarifů nebo výkazů.
 * Výstup: `void` – překreslí řádky smluv v editoru.
 */
function renderContractRows(aRows){
 const oHost=$('lm-analysis-contract-rows');
 oHost.innerHTML=aRows.map(/**
 * Převede položku kolekce aRows na HTML záznam pro UI.
 * Vstupy: `vC` (mixed) – záznam smlouvy, sazby nebo nastavení; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `string` – HTML formulář pro jednu smlouvu
 */ (vC,nI)=>`<div class="lm-analysis-entry" data-index="${nI}"><div class="lm-analysis-entry-head"><strong>${esc(t(APP,'Contract'))} ${nI+1}</strong><button type="button" data-remove-contract="${nI}" ${bAnalysisCanConfigure?'':'hidden'}>${esc(t(APP,'Remove'))}</button></div><div class="lm-analysis-entry-grid">
 ${analysisField('start','Supply start date',vC.start||'','date')}
 ${analysisField('durationMonths','Contract duration in months',vC.durationMonths??36,'number','min="1" max="120"')}
 ${analysisField('supplier','Supplier',vC.supplier||'')}
 ${analysisField('product','Product',vC.product||'')}
 ${analysisField('sourceUrl','Contract source URL',vC.sourceUrl||'','url')}
 <small>${esc(t(APP,'Contract end:'))} ${esc(vC.to||t(APP,'calculated on save'))}</small></div></div>`).join('');
 for(const oInput of oHost.querySelectorAll('input'))oInput.disabled=!bAnalysisCanConfigure;
}
/**
 * Vykreslí řádky tarifních a cenových období.
 * Vstupy: `aRows` (array) – seznam řádků smluv, tarifů nebo výkazů.
 * Výstup: `void` – překreslí řádky cenových období v editoru.
 */
function renderPriceRows(aRows){
 const oHost=$('lm-analysis-price-rows'),aContracts=contractRows().filter(/**
 * Vybere z kolekce contractRows() jen položky splňující podmínku nad start.
 * Vstupy: `vC` (mixed) – záznam smlouvy, sazby nebo nastavení.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vC=>vC.start);
 const sUnit=sAnalysisPriceUnit==='MWh'?'Kč/MWh':'Kč/kWh',vStep=sAnalysisPriceUnit==='MWh'?'0.01':'0.00001';
 oHost.innerHTML=aRows.map(/**
 * Převede položku kolekce aRows na datový záznam z polí contractStart, from, length.
 * Vstupy: `vP` (mixed) – historické časově označené měření; `nI` (number) – pořadové číslo/index právě zpracovávané položky.
 * Výstup: `string` – HTML formulář jednoho cenového období
 */ (vP,nI)=>{
  const bSelected=vP.contractStart||(!vP.from&&aContracts.length===1?aContracts[0].start:'');
  const vOptions=`<option value="">${esc(t(APP,'No linked contract'))}</option>`+aContracts.map(/**
 * Převede položku kolekce aContracts na odvozenou hodnotu z polí start, product.
 * Vstupy: `vC` (mixed) – záznam smlouvy, sazby nebo nastavení.
 * Výstup: `string` – HTML volba smlouvy pro přiřazení k ceníku
 */ vC=>`<option value="${esc(vC.start)}" ${bSelected===vC.start?'selected':''}>${esc(vC.start+' · '+vC.product)}</option>`).join('');
  return `<div class="lm-analysis-entry" data-index="${nI}" data-to="${esc(vP.to||'')}"><div class="lm-analysis-entry-head"><strong>${esc(t(APP,'Price list'))} ${nI+1}</strong><button type="button" data-remove-price="${nI}" ${bAnalysisCanConfigure?'':'hidden'}>${esc(t(APP,'Remove'))}</button></div><div class="lm-analysis-entry-grid">
  <label>${esc(t(APP,'Contract'))}<select name="contractStart">${vOptions}</select></label>
  ${analysisField('from','Price change date (blank = contract start)',vP.from||'','date')}
  ${analysisField('vtCzkKWh','Total high tariff incl. VAT',analysisRateToInput(vP.vtCzkKWh),'number',`min="0" step="${vStep}"`,sUnit)}
  ${analysisField('ntCzkKWh','Total low tariff incl. VAT',analysisRateToInput(vP.ntCzkKWh),'number',`min="0" step="${vStep}"`,sUnit)}
  ${analysisField('fixedCzkMonth','Total fixed CZK/month incl. VAT',vP.fixedCzkMonth??'','number','min="0" step="0.01"')}
  ${analysisField('greenCzkKWh','Optional green fee incl. VAT',analysisRateToInput(vP.greenCzkKWh??0),'number',`min="0" step="${vStep}"`,sUnit)}
  <label class="lm-analysis-checkbox"><input name="greenEnabled" type="checkbox" ${vP.greenEnabled?'checked':''}> ${esc(t(APP,'Green electricity is contracted'))}</label>
  ${analysisField('sourceUrl','Price list source URL',vP.sourceUrl||'','url')}
  <small>${esc(t(APP,'Price valid through:'))} ${esc(vP.to||t(APP,'end of the start year'))}</small></div></div>`;
 }).join('');
 for(const oInput of oHost.querySelectorAll('input,select'))oInput.disabled=!bAnalysisCanConfigure;
}
/**
 * Vyplní analytický formulář uloženými údaji.
 * Vstupy: `oProfile` (object) – uložený profil odběrného místa a smluv.
 * Výstup: `void` – předvyplní editor uloženými hodnotami.
 */
function fillAnalysisProfile(oProfile){
 const oForm=$('lm-analysis-profile-form');if(!oForm)return;
 $('lm-analysis-price-unit').value=sAnalysisPriceUnit;
 for(const sName of ANALYSIS_FIELDS){
  const oInput=oForm.elements.namedItem(sName);if(!oInput)continue;
  oInput.value=sName==='hdoSchedules'?scheduleText(oProfile.hdoSchedules):oProfile[sName]??'';
  oInput.disabled=!bAnalysisCanConfigure;
 }
 const aContracts=Array.isArray(oProfile.contracts)?oProfile.contracts:
  (oProfile.supplier||oProfile.product||oProfile.contractStart?[{start:oProfile.contractStart||'',durationMonths:oProfile.durationMonths||36,supplier:oProfile.supplier||'',product:oProfile.product||'',sourceUrl:''}]:[]);
 const aPeriods=Array.isArray(oProfile.pricePeriods)&&oProfile.pricePeriods.length?oProfile.pricePeriods:
  (oProfile.priceValidFrom?[{from:oProfile.priceValidFrom,to:oProfile.priceValidTo||'',vtCzkKWh:oProfile.vtCzkKWh,
   ntCzkKWh:oProfile.ntCzkKWh,fixedCzkMonth:oProfile.fixedCzkMonth,greenCzkKWh:oProfile.greenCzkKWh||0,
   greenEnabled:oProfile.greenEnabled===true,sourceUrl:oProfile.sourceUrl||''}]:[]);
 renderContractRows(aContracts);
 renderPriceRows(aPeriods);
 for(const oButton of ['lm-analysis-add-contract','lm-analysis-add-price'])$(oButton).hidden=!bAnalysisCanConfigure;
 $('lm-analysis-profile-file').disabled=!bAnalysisCanConfigure;
 oForm.querySelector('button[type="submit"]').hidden=!bAnalysisCanConfigure;
 $('lm-analysis-dropzone').hidden=!bAnalysisCanConfigure;
 $('lm-analysis-file').disabled=!bAnalysisCanConfigure;
 bAnalysisProfileLoaded=true;
}
/**
 * Zobrazí již uložený profil odběrného místa.
 * Vstupy: `oProfile` (object) – uložený profil odběrného místa a smluv.
 * Výstup: `void` – zobrazí současný profil odběrného místa a ceníků.
 */
function renderStoredAnalysisProfile(oProfile){
 const aContracts=Array.isArray(oProfile.contracts)?oProfile.contracts:(oProfile.contractStart?[oProfile]:[]);
 const aPrices=Array.isArray(oProfile.pricePeriods)?oProfile.pricePeriods:[];
  /**
 * Převede energetickou hodnotu v MWh na kWh a připraví formátování pro český přehled.
 * Vstupy: `vValue` (mixed) – hodnota měření, která může být nedostupná.
 * Výstup: `string` – lokalizovaně formátované číslo v kWh.
 */
 const mwh=vValue=>(Number(vValue)*1000).toLocaleString([],{minimumFractionDigits:2,maximumFractionDigits:2});
 const vRanges=aPrices.map(/**
 * Převede položku kolekce aPrices na odvozenou hodnotu z polí from, to, vtCzkKWh.
 * Vstupy: `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce.
 * Výstup: `string` – textový popis uloženého cenového období
 */ vP=>vP.from+'–'+vP.to+' (VT/NT '+mwh(vP.vtCzkKWh)+' / '+mwh(vP.ntCzkKWh)+' Kč/MWh; '+money(vP.fixedCzkMonth)+' '+t(APP,'monthly')+')').join(', ')||t(APP,'none');
 const vHdo=(oProfile.hdoSchedules||[]).map(/**
 * Převede položku kolekce (oProfile.hdoSchedules||[]) na odvozenou hodnotu z polí from, to, ntWindows.
 * Vstupy: `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce.
 * Výstup: `string` – textový popis uloženého rozvrhu HDO
 */ vP=>vP.from+'–'+vP.to+' (NT: '+(vP.ntWindows||[]).length+')').join(', ')||t(APP,'none');
 setText('lm-analysis-stored-profile',t(APP,'Stored in GridSight:')+' '+t(APP,'Contracts')+' '+aContracts.length+' · '+t(APP,'Price periods')+' '+vRanges);
 setText('lm-analysis-stored-hdo','HDO: '+vHdo);
}
/**
 * Přečte a normalizuje nastavení analýzy z formuláře.
 * Vstupy: žádné.
 * Výstup: `object` – validovaná struktura hodnot z aktuálních formulářů.
 */
function readAnalysisProfile(){
 const oForm=$('lm-analysis-profile-form'),oP={};
 for(const sName of ANALYSIS_FIELDS){
  const oInput=oForm.elements.namedItem(sName);
  oP[sName]=sName==='hdoSchedules'?parseScheduleText(oInput.value):oInput.value.trim();
 }
 oP.contracts=contractRows();oP.pricePeriods=priceRows();
 return oP;
}
/**
 * Zobrazí čtvrthodinové a denní detaily vybraného reportu.
 * Vstupy: žádné.
 * Výstup: `void` – vykreslí detail výpočtu pro jednotlivé čtvrthodiny.
 */
function renderAnalysisDay(){
 const oData=vAnalysisData?.month,bSelected=$('lm-analysis-day')?.value,oHost=$('lm-analysis-intervals');if(!oHost)return;
 if(!oData||!bSelected){oHost.innerHTML='<div class="lm-empty">—</div>';return;}
 const aRows=oData.intervals.filter(/**
 * Vybere z kolekce oData.intervals jen položky splňující podmínku nad day.
 * Vstupy: `oRow` (object) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ oRow=>oRow.day===bSelected);
 const oSource={schedule:t(APP,'HDO schedule'),shelly:t(APP,'Shelly history'),snapshot:t(APP,'Shelly diagnostic snapshot')};
 oHost.innerHTML=`<table class="lm-analysis-table"><thead><tr><th>${esc(t(APP,'Time'))}</th><th>${esc(t(APP,'Tariff'))}</th><th>${esc(t(APP,'Grid purchase'))}</th><th>${esc(t(APP,'Grid export'))}</th><th>${esc(t(APP,'Consumption'))} · LINEA</th><th>${esc(t(APP,'PV production'))} · LINEA</th><th title="${esc(t(APP,'LINEA data coverage'))}">LINEA %</th><th>${esc(t(APP,'Variable cost'))}</th><th>${esc(t(APP,'House without PV and battery'))}</th></tr></thead><tbody>${aRows.map(/**
 * Převede položku kolekce aRows na odvozenou hodnotu z polí localTime, slice, tariffSource.
 * Vstupy: `oRow` (object) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `string` – HTML řádek čtvrthodinového vyúčtování
 */ oRow=>`<tr><td>${esc(oRow.localTime.slice(11))}</td><td title="${esc(oSource[oRow.tariffSource]||t(APP,'Unknown HDO state'))}">${esc(oRow.tariff||'—')}</td><td>${energy(oRow.importKWh)}</td><td>${energy(oRow.exportKWh)}</td><td>${energy(oRow.houseKWh)}</td><td>${energy(oRow.pvKWh)}</td><td>${Number(oRow.lineaCoveragePct).toFixed(1)} %</td><td>${money(oRow.variableCzk)}</td><td>${money(oRow.hypotheticalVariableCzk)}</td></tr>`).join('')}</tbody></table>`;
}
/**
 * Vykreslí finanční analýzu, tarify a souhrn importů.
 * Vstupy: žádné.
 * Výstup: `void` – vykreslí souhrn cen, tarifů, měření a rozdílů EG.D.
 */
function renderAnalysis(){
 const oData=vAnalysisData||{},vMonth=oData.month,vSummary=vMonth?.summary;
 const vMonthPicker=$('lm-analysis-month');
 vMonthPicker.innerHTML=(oData.reports||[]).map(/**
 * Převede položku kolekce (oData.reports||[]) na odvozenou hodnotu z polí period, selectedPeriod, importKWh.
 * Vstupy: `vR` (mixed) – nahraný report distributora.
 * Výstup: `string` – HTML volba měsíčního reportu distributora
 */ vR=>`<option value="${esc(vR.period)}" ${vR.period===oData.selectedPeriod?'selected':''}>${esc(vR.period)} · ${energy(vR.importKWh)}</option>`).join('');
 if(!bAnalysisProfileLoaded)fillAnalysisProfile(oData.profile||{});
 const vLiveHdo=oData.shellyStatus||{},vPolarity=vLiveHdo.onMeansNt;
 setText('lm-analysis-shelly-status',t(APP,'Shelly Noční proud:')+' '+(vPolarity===true?'ON = NT · OFF = VT':vPolarity===false?'OFF = NT · ON = VT':t(APP,'polarity is waiting for one complete 20/4-hour day'))+' · '+t(APP,'verified days:')+' '+(vLiveHdo.days||0));
 renderStoredAnalysisProfile(oData.profile||{});
 setText('lm-report-detail-title',t(APP,'ED.G report')+' '+(oData.selectedPeriod||'—'));
 const vImports=$('lm-analysis-imports');
 vImports.innerHTML=(oData.reports||[]).length?`<div class="lm-analysis-table-wrap"><table class="lm-analysis-table"><thead><tr><th>${esc(t(APP,'Selection'))}</th><th>${esc(t(APP,'Month'))}</th><th>EAN</th><th>${esc(t(APP,'Grid import'))}</th><th>${esc(t(APP,'Grid export'))}</th><th>${esc(t(APP,'Intervals'))}</th><th>${esc(t(APP,'Imported'))}</th><th></th></tr></thead><tbody>${oData.reports.map(/**
 * Převede položku kolekce oData.reports na odvozenou hodnotu z polí period, peri.
 * Vstupy: `vR` (mixed) – nahraný report distributora.
 * Výstup: `string` – HTML řádek reportu se zaškrtávacím polem
 */ vR=>`<tr><td><input type="checkbox" data-report-select value="${esc(vR.period)}" aria-label="${esc(vR.period)}"></td><td>${esc(vR.period)} <button type="button" data-report-open="${esc(vR.period)}">${esc(t(APP,'Open detail'))}</button></td><td>${esc(vR.ean)}</td><td>${energy(vR.importKWh)}</td><td>${energy(vR.exportKWh)}</td><td>${vR.rows}</td><td>${esc(new Date(vR.importedAt*1000).toLocaleString())}</td><td>${bAnalysisCanConfigure?`<button type="button" data-report-delete="${esc(vR.period)}">${esc(t(APP,'Remove'))}</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:esc(t(APP,'No reports stored yet.'));
 const vSales=$('lm-sale-list');
 const vSaleForm=$('lm-sale-form');if(vSaleForm)for(const oInput of vSaleForm.querySelectorAll('input,button'))oInput.disabled=!bAnalysisCanConfigure;
 if(vSales)vSales.innerHTML=`<div class="lm-analysis-table-wrap"><table class="lm-analysis-table"><thead><tr><th>${esc(t(APP,'Period'))}</th><th>${esc(t(APP,'Document'))}</th><th>${esc(t(APP,'Actual payment'))}</th><th>${esc(t(APP,'Gross SPOT'))}</th><th>${esc(t(APP,'Difference'))}</th><th>${esc(t(APP,'Coverage'))}</th><th>${esc(t(APP,'ED.G export'))}</th><th></th></tr></thead><tbody>${(oData.statements||[]).map(/**
 * Převede položku kolekce (oData.statements||[]) na odvozenou hodnotu z polí from, to, document.
 * Vstupy: `vR` (mixed) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `string` – HTML řádek uloženého vyúčtování Delta Green
 */ vR=>`<tr><td>${esc(vR.from)} – ${esc(vR.to)}</td><td>${esc(vR.document)}<br>${esc(vR.saleEan)}</td><td>${money(vR.amountCzk)}</td><td>${vR.spotCzk===null?'—':money(vR.spotCzk)}</td><td>${vR.differenceCzk===null?'—':money(vR.differenceCzk)}</td><td>${vR.coveragePct}%</td><td>${vR.distributorExportKWh===null?'—':energy(vR.distributorExportKWh)}</td><td>${bAnalysisCanConfigure?`<button type="button" data-sale-edit="${esc(vR.id)}">${esc(t(APP,'Edit'))}</button><button type="button" data-sale-delete="${esc(vR.id)}">${esc(t(APP,'Remove'))}</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;

 const oHost=$('lm-analysis-summary'),vDailyHost=$('lm-analysis-days'),vDayPicker=$('lm-analysis-day');
 if(!vMonth){oHost.innerHTML='<div class="lm-card lm-empty">'+esc(t(APP,'Import the first ED.G monthly report to see measurements.'))+'</div>';vDailyHost.innerHTML='—';vDayPicker.innerHTML='';renderAnalysisDay();return;}
  /**
 * Sestaví bezpečný HTML fragment souhrnné karty finanční analýzy.
 * Vstupy: `sLabel` (string) – viditelný popisek; `vV` (mixed) – hodnota měření s možným null; `sSmall` (string) – textový identifikátor nebo popisek.
 * Výstup: `string` – karta s popiskem, hodnotou a volitelnou poznámkou.
 */
 const card=(sLabel,vV,sSmall='')=>`<article class="lm-card"><small>${esc(sLabel)}</small><strong>${esc(vV)}</strong>${sSmall?`<p>${esc(sSmall)}</p>`:''}</article>`;
 const aNotes=[];
 if(!vSummary.priceValid)aNotes.push(t(APP,'No valid price list covers this full month.')+' '+t(APP,'Saved price periods:')+' '+((oData.profile?.pricePeriods||[]).map(/**
 * Převede položku kolekce (oData.profile?.pricePeriods||[]) na odvozenou hodnotu z polí from, to.
 * Vstupy: `vP` (mixed) – datový řádek z aktuálně zpracovávané kolekce.
 * Výstup: `string` – textový interval platnosti ceníku
 */ vP=>vP.from+'–'+vP.to).join(', ')||t(APP,'none'))+'.');
 if((vSummary.incompleteSchedules||[]).length)aNotes.push(t(APP,'D57d HDO schedule does not add up to 20 hours of NT; it was ignored:')+' '+vSummary.incompleteSchedules.join(', ')+'.');
 if(!vSummary.tariffComplete && !vSummary.partialPrice?.complete)aNotes.push(t(APP,'HDO is missing for some intervals; check the HDO schedule or the Shelly recording.'));
 const vShelly=vSummary.shellyCalibration||{},vSources=vSummary.tariffSources||{};
 if((vSources.shelly||0)+(vSources.snapshot||0)>0)aNotes.push(t(APP,'Shelly tariff mapping:')+' '+(vShelly.onMeansNt===true?'ON = NT':vShelly.onMeansNt===false?'OFF = NT':'—')+' ('+vShelly.days+' '+t(APP,'complete days')+').');
 else if((vSources.unknown||0)>0 && vShelly.onMeansNt===null)aNotes.push(t(APP,'The Shelly polarity is not confirmed by a complete 20/4-hour day. Earlier missing recordings cannot be reconstructed.'));
 if(vSummary.lineaCoveragePct<99.5)aNotes.push(t(APP,'LINEA house history is incomplete; the no-PV comparison is unavailable.'));
 if(!oData.profile?.contractStart)aNotes.push(t(APP,'Supply start date has not been confirmed.'));
 const vPartial=vSummary.partialPrice,vRange=vPartial?vPartial.from+'–'+vPartial.to+' · '+vPartial.days+' '+t(APP,'priced days'):'';
 const vPartialCards=vPartial?card(t(APP,'Partial variable cost'),money(vPartial.variableCzk),vRange)+card(t(APP,'Partial fixed cost'),money(vPartial.fixedCzk),vRange)+card(t(APP,'Partial estimated purchase'),money(vPartial.estimatedTotalCzk),vRange):'';
 oHost.innerHTML=`<div class="lm-analysis-cards">${card(t(APP,'Distributor grid purchase'),energy(vSummary.importKWh))}${card(t(APP,'Distributor grid export'),energy(vSummary.exportKWh))}${card(t(APP,'High / low tariff'),`${energy(vSummary.vtKWh)} / ${energy(vSummary.ntKWh)}`,vSummary.unknownKWh>0?t(APP,'Unassigned:')+' '+energy(vSummary.unknownKWh):'')}${card(t(APP,'Variable purchase cost'),money(vSummary.variableCzk))}${card(t(APP,'Fixed monthly cost'),money(vSummary.fixedCzk))}${card(t(APP,'Estimated total purchase'),money(vSummary.estimatedTotalCzk))}${vPartialCards}${card(t(APP,'House without PV and battery'),money(vSummary.hypotheticalVariableCzk),t(APP,'Hypothetical variable electricity cost at the same times.'))}${card(t(APP,'Difference in variable cost'),money(vSummary.differenceCzk),t(APP,'PV and battery combined; grid battery charging can affect this value.'))}${card(t(APP,'LINEA data coverage'),vSummary.lineaCoveragePct.toFixed(2)+' %',t(APP,'Covered house load:')+' '+energy(vSummary.houseCoveredKWh)+' · '+t(APP,'PV production:')+' '+energy(vSummary.pvCoveredKWh))}</div>${aNotes.length?`<p class="lm-analysis-warning">${aNotes.map(esc).join(' ')}</p>`:''}`;
 vDailyHost.innerHTML=`<div class="lm-analysis-table-wrap"><table class="lm-analysis-table"><thead><tr><th>${esc(t(APP,'Day'))}</th><th>${esc(t(APP,'Grid purchase'))}</th><th>${esc(t(APP,'Grid export'))}</th><th>VT</th><th>NT</th><th>${esc(t(APP,'Variable cost'))}</th></tr></thead><tbody>${vMonth.daily.map(/**
 * Převede položku kolekce vMonth.daily na odvozenou hodnotu z polí day, importKWh, exportKWh.
 * Vstupy: `oRow` (object) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `string` – HTML řádek denní bilance elektřiny
 */ oRow=>`<tr><td>${esc(oRow.day)}</td><td>${energy(oRow.importKWh)}</td><td>${energy(oRow.exportKWh)}</td><td>${energy(oRow.vtKWh)}</td><td>${energy(oRow.ntKWh)}</td><td>${oRow.unknownIntervals>0||!oRow.priceAvailable?'—':money(oRow.variableCzk)}</td></tr>`).join('')}</tbody></table></div>`;
 const vChosen=vDayPicker.value;
 vDayPicker.innerHTML=vMonth.daily.map(/**
 * Převede položku kolekce vMonth.daily na odvozenou hodnotu z polí day.
 * Vstupy: `oRow` (object) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `string` – HTML volba dne pro detailní přehled
 */ oRow=>`<option value="${esc(oRow.day)}" ${vChosen===oRow.day?'selected':''}>${esc(oRow.day)}</option>`).join('');
 renderAnalysisDay();
}
/**
 * Načte podklady měsíční analýzy a aktualizuje formuláře.
 * Vstupy: `sPeriod` (string) – měsíc YYYY-MM zvolený pro EG.D analýzu.
 * Výstup: `Promise<void>` – načte výkaz a přepočítá zobrazení měsíční analýzy.
 */
async function loadAnalysis(sPeriod='',bQuiet=false){
 if(bAnalysisLoading||bDisposed)return;
 bAnalysisLoading=true;const aErrors=[$('lm-analysis-error'),$('lm-analysis-data-error')];
 try{const vR=await api('/api/analysis'+(sPeriod?'?period='+encodeURIComponent(sPeriod):''));const bChanged=!bQuiet||JSON.stringify(vAnalysisData)!==JSON.stringify(vR.data);vAnalysisData=vR.data;for(const oErr of aErrors)if(oErr)oErr.hidden=true;if(bChanged)renderAnalysis();}
 catch(oE){for(const oErr of aErrors)if(oErr){oErr.textContent=oE.message;oErr.hidden=false;}}
 finally{bAnalysisLoading=false;}
}
/**
 * Zaregistruje obsluhu importu, exportu a správy analytických údajů.
 * Vstupy: žádné.
 * Výstup: `void` – připojí události pro editaci, import a export výkazů.
 */
function bindAnalysis(){
  /**
 * Zobrazí vybranou část výsledků energetické analýzy a skryje ostatní části.
 * Vstupy: `sKey` (string) – technický klíč veličiny či pole.
 * Výstup: `void` – přepne aktivní část rozhraní.
 */
 const showPane=sKey=>{
  document.querySelectorAll('[data-analysis-view]').forEach(/**
 * Projde položky kolekce document.querySelectorAll('[data-analysis-vie a provede popsanou změnu dat nebo stavu.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oEl=>oEl.hidden=oEl.dataset.analysisView!==(sKey==='contracts'||sKey==='hdo'?'settings':sKey));
  document.querySelectorAll('[data-analysis-pane]').forEach(/**
 * Nastaví nebo připojí ovládání přepínání panelů energetické analýzy.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oEl=>oEl.setAttribute('aria-pressed',String(oEl.dataset.analysisPane===sKey)));
  const oHdo=$('lm-analysis-profile-form')?.elements.namedItem('hdoSchedules');
  const oForm=$('lm-analysis-profile-form');
  document.querySelectorAll('[data-hdo-only]').forEach(/**
 * Projde položky kolekce document.querySelectorAll('[data-hdo-only]') a provede popsanou změnu dat nebo stavu.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oEl=>oEl.hidden=sKey!=='hdo');
  $('lm-analysis-stored-profile').hidden=sKey!=='contracts';
  if(oForm)Array.from(oForm.children).forEach(/**
 * Projde položky kolekce Array.from(oForm.children) a aktualizuje odpovídající prvky rozhraní.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oEl=>{
   if(oEl.classList.contains('lm-analysis-actions'))return;
   oEl.hidden=sKey==='hdo'?!(oEl.contains(oHdo)||oEl===oHdo):sKey==='contracts'?(oEl.contains(oHdo)||oEl===oHdo):false;
  });
  oLayoutController?.refresh?.('manual');
 };
 document.querySelectorAll('[data-analysis-pane]').forEach(/**
 * Nastaví nebo připojí ovládání přepínání panelů energetické analýzy.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oEl=>oEl.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>showPane(oEl.dataset.analysisPane),{signal:oLifetime.signal}));
 showPane('reports');
 $('lm-analysis-imports')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async oEvent=>{
  const vOpened=oEvent.target.closest('[data-report-open]')?.dataset.reportOpen;
  if(vOpened){await loadAnalysis(vOpened);if(vAnalysisData?.selectedPeriod===vOpened){$('lm-report-details').hidden=false;for(const oEl of $('lm-report-details').querySelectorAll('details'))oEl.open=true;$('lm-report-details').scrollIntoView({block:'start',behavior:'smooth'});}return;}
  const vPeriod=oEvent.target.closest('[data-report-delete]')?.dataset.reportDelete;
  if(!vPeriod||!bAnalysisCanConfigure||!confirm(t(APP,'Remove imported report {period}? LINEA history will be kept.').replace('{period}',vPeriod)))return;
  try{await api('/api/analysis/report/'+encodeURIComponent(vPeriod),{method:'DELETE'});await loadAnalysis();}
  catch(oE){setText('lm-analysis-import-state',oE.message);}
 },{signal:oLifetime.signal});
 $('lm-report-export')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async()=>{
  const aPeriods=Array.from(document.querySelectorAll('[data-report-select]:checked')).map(/**
 * Převede položku kolekce Array.from(document.querySelectorAll('[data-r na odvozenou hodnotu z polí value.
 * Vstupy: `oEl` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: `string` – identifikátor označeného reportu
 */ oEl=>oEl.value);
  if(!aPeriods.length){setText('lm-analysis-import-state',t(APP,'Select at least one report.'));return;}
  try{
   const oResponse2=await fetch(OC.generateUrl('/apps/'+APP+'/api/analysis/export'),{method:'POST',headers:{'Content-Type':'application/json',requesttoken:OC.requestToken},body:JSON.stringify({periods: aPeriods}),signal:oLifetime.signal});
   if(!oResponse2.ok){const oErr=await oResponse2.json();throw new Error(oErr.error||t(APP,'Export failed.'));}
   const sUrl=URL.createObjectURL(await oResponse2.blob()),oLink=document.createElement('a');oLink.href=sUrl;oLink.download='gridsight-reports.zip';oLink.click();setTimeout(/**
 * Zpracuje časovanou aktualizaci údajů nebo stavu rozhraní.
 * Vstupy: žádné.
 * Výstup: void – vedlejší účinek časovače.
 */ ()=>URL.revokeObjectURL(sUrl),1000);
  }catch(oE){setText('lm-analysis-import-state',oE.message);}
 },{signal:oLifetime.signal});
 const vSaleForm=$('lm-sale-form');
 vSaleForm?.addEventListener('reset',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{vSaleForm.elements.namedItem('id').value='';},{signal:oLifetime.signal});
 vSaleForm?.addEventListener('submit',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async oEvent=>{
  oEvent.preventDefault();if(!bAnalysisCanConfigure)return;
  const vStatement=Object.fromEntries(new FormData(vSaleForm));
  try{await api('/api/analysis/statement',{method:'POST',body:JSON.stringify({statement: vStatement})});vSaleForm.reset();setText('lm-sale-state',t(APP,'Statement saved.'));await loadAnalysis(vAnalysisData?.selectedPeriod||'');}
  catch(oE){setText('lm-sale-state',oE.message);}
 },{signal:oLifetime.signal});
 $('lm-sale-list')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async oEvent=>{
  const vEdit=oEvent.target.closest('[data-sale-edit]')?.dataset.saleEdit,vDel=oEvent.target.closest('[data-sale-delete]')?.dataset.saleDelete;
  if(!bAnalysisCanConfigure)return;
  if(vEdit){const oRow=vAnalysisData.statements.find(/**
 * Vyhledá požadovanou položku v vAnalysisData.statements podle id.
 * Vstupy: `vR` (mixed) – vstupní datový řádek se sloupci právě vytvářeného přehledu.
 * Výstup: `boolean` – true při shodě vyhledávaného identifikátoru.
 */ vR=>vR.id===vEdit);for(const sKey of ['id','from','to','amountCzk','saleEan','document'])vSaleForm.elements.namedItem(sKey).value=oRow[sKey];vSaleForm.scrollIntoView({block:'nearest'});}
  if(vDel&&confirm(t(APP,'Delete statement?')))try{await api('/api/analysis/statement/'+vDel,{method:'DELETE'});await loadAnalysis(vAnalysisData?.selectedPeriod||'');}catch(oE){setText('lm-sale-state',oE.message);}
 },{signal:oLifetime.signal});
 $('lm-analysis-month')?.addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>void loadAnalysis(oEvent.target.value),{signal:oLifetime.signal});
 $('lm-analysis-day')?.addEventListener('change',renderAnalysisDay,{signal:oLifetime.signal});
 $('lm-analysis-price-unit')?.addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
  const aPrices=priceRows();sAnalysisPriceUnit=oEvent.target.value==='kWh'?'kWh':'MWh';renderPriceRows(aPrices);
 },{signal:oLifetime.signal});
 $('lm-analysis-add-contract')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{
  const aPrices=priceRows();renderContractRows([...contractRows(),{start:'',durationMonths:36,supplier:'',product:'',sourceUrl:''}]);renderPriceRows(aPrices);
 },{signal:oLifetime.signal});
 $('lm-analysis-add-price')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{
  const aPrices=priceRows(),vLast=aPrices.at(-1)||{},aContracts=contractRows().filter(/**
 * Vybere z kolekce contractRows() jen položky splňující podmínku nad start.
 * Vstupy: `vC` (mixed) – záznam smlouvy, sazby nebo nastavení.
 * Výstup: `boolean` – true jen pokud aktuální záznam splňuje podmínku výběru.
 */ vC=>vC.start);
  aPrices.push({from:'',to:'',contractStart:aContracts.at(-1)?.start||'',vtCzkKWh:vLast.vtCzkKWh??'',
   ntCzkKWh:vLast.ntCzkKWh??'',fixedCzkMonth:vLast.fixedCzkMonth??'',greenCzkKWh:vLast.greenCzkKWh??0,
   greenEnabled:vLast.greenEnabled??false,sourceUrl:vLast.sourceUrl||''});renderPriceRows(aPrices);
 },{signal:oLifetime.signal});
 $('lm-analysis-contract-rows')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
  const nIndex=oEvent.target.closest('[data-remove-contract]')?.dataset.removeContract;if(nIndex===undefined)return;
  const aPrices=priceRows(),aRows=contractRows();aRows.splice(Number(nIndex),1);renderContractRows(aRows);renderPriceRows(aPrices);
 },{signal:oLifetime.signal});
 $('lm-analysis-contract-rows')?.addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
  if(oEvent.target.name==='start')renderPriceRows(priceRows());
 },{signal:oLifetime.signal});
 $('lm-analysis-price-rows')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
  const nIndex=oEvent.target.closest('[data-remove-price]')?.dataset.removePrice;if(nIndex===undefined)return;
  const aRows=priceRows();aRows.splice(Number(nIndex),1);renderPriceRows(aRows);
 },{signal:oLifetime.signal});
 $('lm-analysis-price-rows')?.addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
  if(oEvent.target.name!=='from')return;
  const oRow=oEvent.target.closest('.lm-analysis-entry');oRow.dataset.to='';
  oRow.querySelector('small').textContent=t(APP,'Price valid through:')+' '+t(APP,'end of the start year');
 },{signal:oLifetime.signal});
 const vZone=$('lm-analysis-dropzone'),vPicker=$('lm-analysis-file'),oStatus=$('lm-analysis-import-state');
 let bImporting=false;
  /**
 * Načte a vyhodnotí jeden vybraný soubor analýzy a zobrazí stav importu.
 * Vstupy: `oFile` (object) – soubor XLSX připravený k importu.
 * Výstup: `Promise<void>` – asynchronně aktualizuje seznam a stav importu.
 */
 const importFile=async oFile=>{
  if(!bAnalysisCanConfigure||bImporting)return;
  if(!oFile||!oFile.name.toLowerCase().endsWith('.xlsx')){oStatus.textContent=t(APP,'Select an XLSX file.');return;}
  if(oFile.size>5_000_000){oStatus.textContent=t(APP,'The XLSX file exceeds 5 MB.');return;}
  bImporting=true;vZone.setAttribute('aria-busy','true');vPicker.disabled=true;
  const oBody=new FormData();oBody.append('file',oFile,oFile.name);
  oStatus.textContent=t(APP,'Importing report…')+' '+oFile.name;
  try{const vResult=await api('/api/analysis/report',{method:'POST',body: oBody});oStatus.textContent=vResult.result.unchanged?t(APP,'This report is already imported.'):t(APP,'Report imported:')+' '+vResult.result.period+' · '+vResult.result.rows+' '+t(APP,'intervals');bAnalysisProfileLoaded=false;await loadAnalysis(vResult.result.period);}
  catch(oE){oStatus.textContent=oE.message+' ('+oFile.name+')';}
  finally{bImporting=false;vZone.removeAttribute('aria-busy');vPicker.disabled=!bAnalysisCanConfigure;vPicker.value='';}
 };
 vZone?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{if(bAnalysisCanConfigure&&!bImporting)vPicker.click();},{signal:oLifetime.signal});
 vZone?.addEventListener('keydown',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{if(oEvent.key==='Enter'||oEvent.key===' '){oEvent.preventDefault();if(bAnalysisCanConfigure&&!bImporting)vPicker.click();}},{signal:oLifetime.signal});
  /**
 * Postupně zpracuje všechny soubory vybrané pro import a vypíše výsledky.
 * Vstupy: `aFiles` (array) – seznam souborů XLSX k dávkovému importu.
 * Výstup: `Promise<void>` – po dokončení všech importů aktualizuje stavové hlášení.
 */
 const importFiles=async aFiles=>{const aMessages=[];for(const oFile of Array.from(aFiles||[])){await importFile(oFile);aMessages.push(oFile.name+': '+oStatus.textContent);}oStatus.textContent=aMessages.join('\n');};
 vPicker?.addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>void importFiles(Array.from(vPicker.files||[])),{signal:oLifetime.signal});
 vZone?.addEventListener('dragover',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{if(!bAnalysisCanConfigure||bImporting)return;oEvent.preventDefault();oEvent.dataTransfer.dropEffect='copy';vZone.classList.add('is-dragover');},{signal:oLifetime.signal});
 vZone?.addEventListener('dragleave',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>vZone.classList.remove('is-dragover'),{signal:oLifetime.signal});
 vZone?.addEventListener('drop',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
  if(!bAnalysisCanConfigure||bImporting)return;
  oEvent.preventDefault();vZone.classList.remove('is-dragover');
  const aFiles=oEvent.dataTransfer?.files;
  if(!aFiles?.length)return;
  void importFiles(Array.from(aFiles));
 },{signal:oLifetime.signal});
 $('lm-analysis-profile-file')?.addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async oEvent=>{
  const oFile=oEvent.target.files?.[0];if(!oFile)return;
  try{if(oFile.size>20000)throw new Error(t(APP,'Profile file is too large.'));fillAnalysisProfile(JSON.parse(await oFile.text()));setText('lm-analysis-profile-state',t(APP,'Profile loaded. Save to apply it.'));}
  catch(oE){setText('lm-analysis-profile-state',oE.message);}
 },{signal:oLifetime.signal});
 $('lm-analysis-profile-form')?.addEventListener('submit',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async oEvent=>{
  oEvent.preventDefault();const oStatus=$('lm-analysis-profile-state');
  try{const oProfile=readAnalysisProfile(),vSaved=await api('/api/analysis/profile',{method:'PUT',body:JSON.stringify({profile: oProfile})});vAnalysisData={...(vAnalysisData||{}),profile:vSaved.profile};fillAnalysisProfile(vSaved.profile);renderStoredAnalysisProfile(vSaved.profile);oStatus.textContent=t(APP,'Profile saved.');await loadAnalysis(vAnalysisData?.selectedPeriod||'');}
  catch(oE){oStatus.textContent=oE.message;}
 },{signal:oLifetime.signal});
}
bindAnalysis();

//** -------------------------------------------------------------------
/**
 * Nastaví periodickou obnovu živých dat.
 * Vstupy: žádné.
 * Výstup: `void` – restartuje časovač pravidelného dotazování LINEA.
 */
function schedule(){
 if(bDisposed)return;
 bStatusPollingReady=true;
 clearTimeout(vTimer);
 // Při opakovaných chybách 2×, 4×, 8×… až 60 sekund; po obnově běžný interval.
 const nSeconds=nStatusFailureStreak===0
  ?Math.max(1,nRefreshSeconds)
  :Math.min(MAX_STATUS_RETRY_SECONDS,Math.max(2,nRefreshSeconds)*Math.pow(2,Math.min(5,nStatusFailureStreak-1)));
 vTimer=setTimeout(/**
  * Spustí naplánované načtení LINEA bez překrytí předchozího požadavku.
  * Vstupy: žádné.
  * Výstup: void; provede nový HTTP požadavek a naplánuje další cyklus.
  */ ()=>{void loadStatus();},nSeconds*1000);
}
/**
 * Vrátí název právě aktivní záložky.
 * Vstupy: žádné.
 * Výstup: `string` – ID právě aktivní záložky aplikace.
 */
function activeTab(){return document.querySelector('.lm-tab.active')?.dataset.tab||'live';}
/**
 * Převede zbývající interval na MM:SS.
 * Vstupy: `nMs` (number) – časový interval v milisekundách.
 * Výstup: `string` – zbývající čas ve formátu MM:SS.
 */
function formatCountdown(nMs){const nTotal=Math.max(0,Math.ceil(nMs/1000));const nM=Math.floor(nTotal/60),vSec=nTotal%60;return `${nM}:${String(vSec).padStart(2,'0')}`;}
/**
 * Aktualizuje indikátor automatického obnovení.
 * Vstupy: žádné.
 * Výstup: `void` – aktualizuje text a stav odpočtu automatického obnovení.
 */
function updateAutoRefreshUi(){
 const oLabel=$('lm-auto-refresh-countdown');if(!oLabel)return;
 if(document.hidden){oLabel.textContent=t(APP,'paused');return;}
 oLabel.textContent=formatCountdown(nNextSoftRefreshAt-Date.now());
}
/**
 * Nastaví další čas automatické aktualizace.
 * Vstupy: žádné.
 * Výstup: `void` – přenastaví čas příští měkké aktualizace.
 */
function resetSoftRefreshClock(){nNextSoftRefreshAt=Date.now()+SOFT_REFRESH_MS;updateAutoRefreshUi();}
/**
 * Provede aktualizaci dostupných údajů bez obnovení celé stránky.
 * Vstupy: `{fromVisibility=false}` (object) – příznak návratu uživatele na viditelnou záložku.
 * Výstup: `Promise<void>` – aktualizuje data aktivní oblasti bez změny stránky.
 */
async function softRefresh({fromVisibility=false}={}){
 if(document.hidden||softRefresh.running||bDisposed)return;
 if(fromVisibility&&Date.now()<nNextSoftRefreshAt){updateAutoRefreshUi();return;}
 softRefresh.running=true;
 const vTab=activeTab();
 // LIVE already polls continuously, but do one explicit fresh read every five minutes.
 // HISTORY receives a full data refresh only when it is the active tab. This preserves
 // zoom, hidden/visible series and open details because those states live in JS/DOM.
 try{
  if(vTab==='history') await loadArchive(false,true);
  else if(['collector','events'].includes(vTab)) await loadHistory(true,true);
  else if(['analysis'].includes(vTab))await loadAnalysis(vAnalysisData?.selectedPeriod||'',true);
  else await loadStatus();
 }finally{softRefresh.running=false;resetSoftRefreshClock();}
}
/**
 * Naplánuje kontrolu automatického obnovení.
 * Vstupy: žádné.
 * Výstup: `void` – naplánuje další kontrolu časovače obnovení.
 */
function scheduleSoftRefresh(){if(bDisposed)return;
 clearInterval(vSoftRefreshTimer);clearInterval(vSoftRefreshTick);
 resetSoftRefreshClock();
 vSoftRefreshTimer=setInterval(/**
 * Zpracuje časovanou aktualizaci údajů nebo stavu rozhraní.
 * Vstupy: žádné.
 * Výstup: void – vedlejší účinek časovače.
 */ ()=>{if(!document.hidden)softRefresh();},SOFT_REFRESH_MS);
 vSoftRefreshTick=setInterval(updateAutoRefreshUi,1000);
}
let oArchiveData = null;
let sArchivePreset='this-year';
let nArchiveAnchor=0;
let bArchiveDateDraft=false;
let sArchiveGroup='auto',sArchiveView='2d',sArchiveKind='bars';
let oArchiveAppearance=archiveAppearanceValues({});
let aArchiveDisplayPlots=[];
let oArchiveLifetime=null,nArchiveLifetimeAt=0,sArchiveLifetimeMode='',oArchiveLifetimeRequest=null;
let aArchiveFlowPlots=[],aArchiveLifetimePlots=[];
let oArchivePlot=null,oArchiveCustom=null;
let bArchivePreferencesReady=false;
let oArchiveSaveQueue=Promise.resolve();
let nArchiveRequest = 0;
let sArchiveMetric = '';
let oImportPreview = null;
let bImportBusy = false;


//** -------------------------------------------------------------------
/**
 * Rozloží datum z API bez převodu časového pásma počítače.
 * Vstupy: sValue (string) – kalendářní období nebo místní čas s volitelným UTC posunem.
 * Výstup: object|null – původní kalendářní části, čas a posun.
 */
function archivePeriodParts(sValue) {
    const aMatch=String(sValue??'').match(/^(\d{4})(?:-(\d{2})(?:-(\d{2})(?:[ T](\d{2}:\d{2})(?::\d{2})?(?:\s*([+-]\d{2}:\d{2}|Z))?)?)?)?$/);
    if(!aMatch) return null;
    return {year:aMatch[1],month:aMatch[2]?String(Number(aMatch[2])):'',day:aMatch[3]?String(Number(aMatch[3])):'',time:aMatch[4]||'',offset:aMatch[5]||''};
}


//** -------------------------------------------------------------------
/**
 * Formátuje časový údaj pro popisek, tabulku nebo osu bez změny původních časů.
 * Vstupy: sValue (string), bAxis (boolean) – krátká osa, bOffset (boolean) – zobrazit UTC posun.
 * Výstup: string – den.měsíc.rok, případně čas; u měsíce měsíc.rok.
 */
function archivePeriodLabel(sValue,bAxis=false,bOffset=false) {
    const oDate=archivePeriodParts(sValue);
    if(!oDate) return String(sValue??'');
    if(!oDate.month) return oDate.year;
    if(!oDate.day) return oDate.month+'.'+oDate.year;
    const sDate=oDate.day+'.'+oDate.month+'.'+(bAxis?'':oDate.year);
    return sDate+(oDate.time?' '+oDate.time:'')+(bOffset&&oDate.offset?' '+oDate.offset:'');
}


//** -------------------------------------------------------------------
/**
 * Připraví místní čas měření z epochy v časovém pásmu instalace.
 * Vstupy: nTs (number) – sekundy od Unix epochy, sZone (string) – pásmo instalace.
 * Výstup: string – původní místní čas s posunem, nebo prázdný údaj.
 */
function archiveTimestamp(nTs,sZone) {
    const oDate=new Date(Number(nTs)*1000);
    if(!Number.isFinite(oDate.getTime())) return '';
    try {
        const oFormat=new Intl.DateTimeFormat('en-GB',{timeZone:sZone||undefined,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'});
        const oParts=Object.fromEntries(oFormat.formatToParts(oDate).map(oPart=>[oPart.type,oPart.value]));
        const sOffset=oParts.timeZoneName.replace(/^GMT/,'')||'+00:00';
        return oParts.year+'-'+oParts.month+'-'+oParts.day+' '+oParts.hour+':'+oParts.minute+' '+sOffset;
    } catch(oError) {
        return '';
    }
}


//** -------------------------------------------------------------------
/**
 * Sbalí společný měsíc, rok a časový posun v rozsahu kalendářních dnů či měření.
 * Vstupy: sFrom, sTo (string) – skutečné krajní hodnoty; bOffset (boolean) – výslovný UTC posun.
 * Výstup: string – krátký rozsah, změna UTC posunu je vždy viditelná.
 */
function archiveRangeLabel(sFrom,sTo,bOffset=false) {
    if(!sFrom||!sTo) return archivePeriodLabel(sFrom||sTo||'');
    const oFrom=archivePeriodParts(sFrom),oTo=archivePeriodParts(sTo);
    if(!oFrom||!oTo||!oFrom.day||!oTo.day) {
        return sFrom===sTo?archivePeriodLabel(sFrom):archivePeriodLabel(sFrom)+' – '+archivePeriodLabel(sTo);
    }
    const bYear=oFrom.year===oTo.year;
    const bMonth=bYear&&oFrom.month===oTo.month;
    const bDay=bMonth&&oFrom.day===oTo.day;
    const bTime=Boolean(oFrom.time||oTo.time);
    const bOffsetChange=oFrom.offset!==oTo.offset;
    const sFirstOffset=bOffsetChange&&oFrom.offset?' '+oFrom.offset:'';
    const sLastOffset=(bOffset||bOffsetChange)&&oTo.offset?' '+oTo.offset:'';
    if(bTime) {
        if(bDay&&oFrom.time&&oTo.time) {
            const sDate=archivePeriodLabel(sFrom.split(/[ T]/)[0]);
            return sDate+' · '+oFrom.time+sFirstOffset+(oFrom.time===oTo.time&&!bOffsetChange?'':'–'+oTo.time)+sLastOffset;
        }
        const sFirst=archivePeriodLabel(sFrom,bYear,false);
        return sFirst+sFirstOffset+' – '+archivePeriodLabel(sTo,false,false)+sLastOffset;
    }
    if(bDay) return archivePeriodLabel(sTo);
    if(bMonth) return oFrom.day+'–'+archivePeriodLabel(sTo);
    return archivePeriodLabel(sFrom,bYear)+' – '+archivePeriodLabel(sTo);
}


//** -------------------------------------------------------------------
/**
 * Vrátí pořadí použitelných zdrojů pro danou veličinu.
 * Vstupy: sMetric, sMode (string).
 * Výstup: array – výhradně zdroje, které mohou veličinu měřit.
 */
function archiveSourcePriority(sMetric,sMode) {
    return (({
        auto:['egd','vrm','linea'],egd:['egd','vrm','linea'],
        'prefer-vrm':['vrm','egd','linea'],'prefer-linea':['linea','egd','vrm'],
        'only-egd':['egd'],vrm:['vrm'],linea:['linea']
    })[sMode]||['egd','vrm','linea']).filter(sSource=>
        (sSource!=='egd'||['import','export','net'].includes(sMetric))&&
        (sMetric!=='spot'||sSource==='linea'));
}


//** -------------------------------------------------------------------
/**
 * Vybere jedno měření podle stejné priority pro všechny vizualizace.
 * Vstupy: oFlow (object), aPriority (array).
 * Výstup: object|null – vybraná hodnota, zdroj a příznak dílčího měření.
 */
function archiveSelectedFlow(oFlow,aPriority) {
    const sSource=aPriority.find(sKey=>Number.isFinite(oFlow?.[sKey]));
    if(sSource) return {source:sSource,value:oFlow[sSource],partial:false};
    if(aPriority.includes('linea')&&Number.isFinite(oFlow?.lineaPartial)) {
        return {source:'linea',value:oFlow.lineaPartial,partial:true};
    }
    return null;
}


//** -------------------------------------------------------------------
/**
 * Agreguje dny pro zvolené období; procentní podíly váží spotřebou domu.
 * Vstupy: aDays (array), sMetric (string), sGrouping (string), sMode (string) – priorita či výhradní zdroj.
 * Výstup: array – samostatné součty zdrojů, společné dny a počty pokrytí.
 */
function archiveAggregate(aDays,sMetric,sGrouping,sMode='auto') {
    const mGroups = new Map();
    const bShare = sMetric.endsWith('Share');
    const bBattery = ['charge','discharge'].includes(sMetric);
    // Elektroměr distributora měří pouze výměnu v předávacím místě.
    // Historická volba 'egd' znamená od 1.2.3 přednost s doplněním, nikoli výhradní zdroj.
    const bEgdGrid = ['import','export','net'].includes(sMetric);
    const aPriority=archiveSourcePriority(sMetric,sMode);
    for (const oDay of aDays) {
        const sKey = sGrouping==='all' ? 'all' : sGrouping==='interval' ? oDay.date : oDay.date.slice(0,sGrouping==='year'?4:sGrouping==='month'?7:10);
        if (!mGroups.has(sKey)) {
            mGroups.set(sKey,{
                period:sKey,days:0,linea:0,vrm:0,egd:0,auto:0,lineaCount:0,vrmCount:0,egdCount:0,autoCount:0,
                autoLinea:0,autoVrm:0,autoEgd:0,availableLinea:0,availableVrm:0,availableEgd:0,common:0,pairLinea:0,pairVrm:0,partial:0,selectedPartial:0,conflicts:0,
                weights:{linea:0,vrm:0,egd:0,auto:0},selected:{linea:0,vrm:0,egd:0},detail:null
            });
        }
        const oGroup = mGroups.get(sKey);
        oGroup.days++;
        oGroup.availableLinea+=Number(oDay.lineaPresent===true||Number.isFinite(oDay.linea)||Number.isFinite(oDay.lineaPartial));
        oGroup.availableVrm+=Number(oDay.vrmPresent===true||Number.isFinite(oDay.vrm));
        oGroup.availableEgd+=Number(oDay.egdPresent===true||Number.isFinite(oDay.egd));
        oGroup.conflicts += Number(oDay.conflict);
        oGroup.partial += Number(oDay.lineaCoverage!==null && oDay.lineaCoverage<0.995);
        if (sGrouping==='day'||sGrouping==='interval') oGroup.detail=oDay;
        const nWeight=bShare?oDay.house:1;
        if(nWeight>0) {
            for (const sSource of ['linea','vrm','egd']) {
                if(sSource==='egd'&&!bEgdGrid) continue;
                const vValue=oDay[sSource];
                if (!Number.isFinite(vValue)) continue;
                oGroup[sSource]+=vValue*nWeight;
                oGroup.weights[sSource]+=nWeight;
                oGroup[sSource+'Count']++;
            }
            const oSelected=archiveSelectedFlow(oDay,aPriority);
            if(oSelected) {
                const {source:sSelected,value:vSelected,partial:bPartial}=oSelected;
                if(bPartial) oGroup.selectedPartial++;
                oGroup.auto+=vSelected*nWeight;
                oGroup.weights.auto+=nWeight;
                oGroup.autoCount++;
                oGroup.selected[sSelected]+=vSelected;
                if(sSelected==='linea') oGroup.autoLinea++;
                if(sSelected==='vrm') oGroup.autoVrm++;
                if(sSelected==='egd') oGroup.autoEgd++;
            }
        }
        if (Number.isFinite(oDay.linea) && Number.isFinite(oDay.vrm)) {
            oGroup.common++;
            oGroup.pairLinea+=oDay.linea;
            oGroup.pairVrm+=oDay.vrm;
        }
    }
    for (const oGroup of mGroups.values()) {
        for (const sSource of ['linea','vrm','egd','auto']) {
            oGroup[sSource]=oGroup[sSource+'Count']
                ? oGroup[sSource]/(bShare?oGroup.weights[sSource]:1) : null;
        }
        // AC a DC nesmíme sčítat do jednoho energetického totalu, ani při automatické volbě.
        oGroup.mixedBattery=bBattery && oGroup.autoLinea>0 && oGroup.autoVrm>0;
        if(oGroup.mixedBattery) oGroup.auto=null;
        oGroup.difference=oGroup.common?oGroup.pairLinea-oGroup.pairVrm:null;
        oGroup.deviation=oGroup.common&&oGroup.pairVrm!==0?oGroup.difference/oGroup.pairVrm*100:null;
    }
    return [...mGroups.values()];
}


//** -------------------------------------------------------------------
/**
 * Normalizuje osobní vzhled; neplatná barva vrací bezpečnou výchozí hodnotu.
 * Vstupy: oValues (object) – předvolby Nextcloudu.
 * Výstup: object – jednotka, povolení barev a čtyři ověřené hex barvy.
 */
function archiveAppearanceValues(oValues) {
    const oDefaults={historyColorPv:'#e0b56d',historyColorHouse:'#91c36b',historyColorGrid:'#df666c',historyColorBattery:'#78afd3'};
    const oColors=Object.fromEntries(Object.entries(oDefaults).map(([sKey,sDefault])=>[sKey,typeof oValues[sKey]==='string'&&/^#[0-9a-f]{6}$/i.test(oValues[sKey])?oValues[sKey].toLowerCase():sDefault]));
    return {...oColors,historyEnergyUnit:oValues.historyEnergyUnit==='auto'?'auto':'kwh',historyCardColors:oValues.historyCardColors==='off'?'off':'on'};
}


//** -------------------------------------------------------------------
/**
 * Určí zobrazovanou jednotku energie podle velikosti, nikoli podle uložených dat.
 * Vstupy: nValue (number) – původní hodnota; sUnit (string) – jednotka modelu.
 * Výstup: object – jednotka, dělitel a přesnost zachovávající setiny kWh.
 */
function archiveEnergyScale(nValue,sUnit='kWh') {
    if(sUnit==='kWh'&&oArchiveAppearance.historyEnergyUnit==='auto') {
        const nAbs=Math.abs(nValue);
        if(nAbs>=1e9) return {unit:'TWh',factor:1e9,digits:11};
        if(nAbs>=1e6) return {unit:'GWh',factor:1e6,digits:8};
        if(nAbs>=1e3) return {unit:'MWh',factor:1e3,digits:5};
    }
    return {unit:sUnit,factor:1,digits:sUnit==='CZK/kWh'?4:2};
}


//** -------------------------------------------------------------------
/**
 * Formátuje převedené číslo s desetinnými místy odpovídajícími původní přesnosti.
 * Vstupy: nValue (number), oScale (object) – dělitel a počet desetinných míst.
 * Výstup: string – lokalizované číslo bez názvu jednotky.
 */
function archiveScaledNumber(nValue,oScale) {
    if(!Number.isFinite(nValue)) return '—';
    return (nValue/oScale.factor).toLocaleString(typeof document==='object'?document.documentElement.lang||undefined:undefined,{minimumFractionDigits:2,maximumFractionDigits:oScale.digits});
}


//** -------------------------------------------------------------------
/**
 * Formátuje pouze pro zobrazení, původní hodnoty ponechává beze změny.
 * Vstupy: vValue (number|null), sUnit (string).
 * Výstup: string – lokalizované číslo s jednotkou nebo pomlčka.
 */
function archiveNumber(vValue,sUnit='') {
    if(vValue===null||!Number.isFinite(vValue)) return '—';
    const oScale=archiveEnergyScale(vValue,sUnit);
    return archiveScaledNumber(vValue,oScale)+(oScale.unit?' '+oScale.unit:'');
}


//** -------------------------------------------------------------------
/**
 * Vykreslí denní detail původních toků a případné konkurenční verze VRM.
 * Vstupy: oDay (object|null).
 * Výstup: string – bezpečně escapované HTML detailu.
 */
function archiveDetail(oDay) {
    if(!oDay) return '';
    const aParts=[];
    if(oDay.lineaCoverage!==null) {
        aParts.push('LINEA: '+archiveNumber(oDay.lineaCoverage*100,'%'));
        if(oDay.lineaPartial!==null) aParts.push(t(APP,'Partial LINEA value')+': '+archiveNumber(oDay.lineaPartial,'kWh'));
    }
    if(oDay.raw) aParts.push(JSON.stringify(oDay.raw,null,2));
    for(const oVersion of oDay.versions||[]) {
        aParts.push(oVersion.id.slice(0,12)+'\n'+JSON.stringify(oVersion.values,null,2));
    }
    return aParts.length?'<details><summary>'+esc(t(APP,'Details'))+'</summary><pre class="lm-archive-detail">'+esc(aParts.join('\n\n'))+'</pre></details>':'';
}


//** -------------------------------------------------------------------
/**
 * Připraví sloupce společného grafu bez změny hodnot či jednotek.
 * Vstupy: aGroups (array), sMetric (string), sMode (string).
 * Výstup: array – jednotlivá období s nezápornými i zápornými segmenty a mezerami.
 */
function archivePlotRows(aGroups,sMetric,sMode) {
    return aGroups.map(oGroup=>{
        let aBars=[];
        if(sMode==='compare') {
            if(oGroup.common) aBars=[[{source:'linea',value:oGroup.pairLinea}],[{source:'vrm',value:oGroup.pairVrm}]];
        } else if(sMode==='difference') {
            if(Number.isFinite(oGroup.difference)) aBars=[[{source:'mixed',value:oGroup.difference}]];
        } else if(oGroup.mixedBattery) {
            aBars=[[{source:'linea',value:oGroup.selected.linea}],[{source:'vrm',value:oGroup.selected.vrm}]];
        } else if(Number.isFinite(oGroup.auto)) {
            const aSources=['egd','vrm','linea'].filter(sKey=>oGroup['auto'+sKey[0].toUpperCase()+sKey.slice(1)]>0);
            if(aSources.length===1) aBars=[[{source:aSources[0],value:oGroup.auto}]];
            else if(!sMetric.endsWith('Share')&&Object.values(oGroup.selected).every(nValue=>nValue>=0)) {
                aBars=[aSources.map(sKey=>({source:sKey,value:oGroup.selected[sKey]}))];
            } else aBars=[[{source:'mixed',value:oGroup.auto}]];
        }
        return {period:oGroup.period,group:oGroup,bars:aBars,comparison:['compare','difference'].includes(sMode)};
    });
}


//** -------------------------------------------------------------------
/**
 * Vykreslí stejné energetické sloupce do 2D nebo prostorového pohledu.
 * Vstupy: aRows (array), sUnit (string), b3d (boolean), nWidth (number), nHeight (number).
 * Výstup: string – SVG; žádné dopočítávání chybějících dat ani převod kWh na W.
 */
function archivePlotSvg(aRows,sUnit,b3d,nWidth,nHeight) {
    const nL=76,nR=20,nT=18,nB=40;
    const nW=Math.max(nWidth,nL+nR+Math.max(1,aRows.length)*16);
    const nStep=(nW-nL-nR)/Math.max(1,aRows.length);
    let nMin=0,nMax=0;
    for(const oRow of aRows) for(const aBar of oRow.bars) {
        let nPos=0,nNeg=0;
        for(const oPart of aBar) {
            if(oPart.value>=0) nPos+=oPart.value;
            else nNeg+=oPart.value;
        }
        nMax=Math.max(nMax,nPos);
        nMin=Math.min(nMin,nNeg);
    }
    if(nMin===nMax) nMax=1;
    const oAxisScale=archiveEnergyScale(Math.max(Math.abs(nMin),Math.abs(nMax)),sUnit);
    const fnY=nValue=>nT+(nMax-nValue)/(nMax-nMin)*(nHeight-nT-nB);
    const nZero=fnY(0);
    const aSvg=[];
    for(let nI=0;nI<=4;nI++) {
        const nValue=nMax-(nMax-nMin)*nI/4,nY=fnY(nValue);
        aSvg.push('<line class="lm-energy-axis" x1="'+nL+'" y1="'+nY+'" x2="'+(nW-nR)+'" y2="'+nY+'"/>'+
            '<text x="'+(nL-7)+'" y="'+(nY+4)+'" text-anchor="end">'+esc(archiveScaledNumber(nValue,{...oAxisScale,digits:2}))+'</text>');
    }
    aSvg.push('<text x="8" y="12">'+esc(oAxisScale.unit)+'</text><line class="lm-energy-zero" x1="'+nL+'" y1="'+nZero+'" x2="'+(nW-nR)+'" y2="'+nZero+'"/>');
    const nEvery=Math.max(1,Math.ceil(118/nStep));
    for(let nI=0;nI<aRows.length;nI++) {
        const oRow=aRows[nI],nX=nL+nI*nStep;
        const nBarWidth=Math.min(80,nStep*.75)/Math.max(1,oRow.bars.length);
        const nDx=b3d?Math.min(7,nBarWidth*.35):0;
        if(!oRow.bars.length) aSvg.push('<line class="lm-energy-gap" x1="'+(nX+nStep*.2)+'" y1="'+nZero+'" x2="'+(nX+nStep*.8)+'" y2="'+nZero+'"/>');
        for(let nBIdx=0;nBIdx<oRow.bars.length;nBIdx++) {
            const nX0=nX+(nStep-nBarWidth*oRow.bars.length)/2+nBIdx*nBarWidth-nDx/2;
            const nX1=nX0+Math.max(1,nBarWidth-1-nDx);
            let nPos=0,nNeg=0;
            for(const oPart of oRow.bars[nBIdx]) {
                const bNegative=oPart.value<0;
                const nStart=bNegative?nNeg:nPos,nEnd=nStart+oPart.value;
                if(bNegative) nNeg=nEnd;else nPos=nEnd;
                const nY0=fnY(nStart),nY1=fnY(nEnd);
                const nTop=Math.min(nY0,nY1),nBottom=Math.max(nY0,nY1);
                const sClass='lm-energy-'+oPart.source;
                if(oPart.value===0) {
                    aSvg.push('<rect class="'+sClass+'" x="'+nX0+'" y="'+(nZero-1)+'" width="'+(nX1-nX0)+'" height="2"/>');
                    continue;
                }
                if(b3d) {
                    aSvg.push('<polygon class="'+sClass+' lm-energy-side" points="'+nX1+','+nTop+' '+(nX1+nDx)+','+(nTop-nDx)+' '+(nX1+nDx)+','+(nBottom-nDx)+' '+nX1+','+nBottom+'"/>');
                    aSvg.push('<polygon class="'+sClass+' lm-energy-top" points="'+nX0+','+nTop+' '+(nX0+nDx)+','+(nTop-nDx)+' '+(nX1+nDx)+','+(nTop-nDx)+' '+nX1+','+nTop+'"/>');
                }
                aSvg.push('<rect class="'+sClass+' lm-energy-front" x="'+nX0+'" y="'+nTop+'" width="'+(nX1-nX0)+'" height="'+Math.max(.4,nBottom-nTop)+'"/>');
            }
        }
        if(nI%nEvery===0 || nI===aRows.length-1 && nI%nEvery>nEvery/2) {
            const sLabel=archivePeriodLabel(oRow.period,true);
            aSvg.push('<text class="lm-energy-label" x="'+(nX+nStep/2)+'" y="'+(nHeight-12)+'">'+esc(sLabel)+'</text>');
        }
        const sDetail=archivePlotDetail(oRow,sUnit);
        aSvg.push('<rect class="lm-energy-hit" data-archive-index="'+nI+'" '+(aRows.length<=150?'tabindex="0" role="button" aria-label="'+esc(sDetail)+'"':'')+' x="'+nX+'" y="'+nT+'" width="'+nStep+'" height="'+(nHeight-nT-nB)+'"><title>'+esc(sDetail)+'</title></rect>');
    }
    return '<svg viewBox="0 0 '+nW+' '+nHeight+'" style="min-width:'+nW+'px;height:'+nHeight+'px" xmlns="http://www.w3.org/2000/svg">'+aSvg.join('')+'</svg>';
}


//** -------------------------------------------------------------------
/**
 * Zobrazí přesnou hodnotu a původ energetického období při výběru sloupce.
 * Vstupy: oRow (object), sUnit (string).
 * Výstup: string – čas, hodnota, původ a pokrytí, nikoli odhad.
 */
function archivePlotDetail(oRow,sUnit) {
    if(sUnit==='CZK/kWh') {
        return archivePeriodLabel(oRow.period,false,true)+' · '+archiveNumber(oRow.group.auto,sUnit)+' · NR / LINEA · '+
            t(APP,'Coverage')+': '+archiveNumber(oRow.group.seconds?100*oRow.group.covered/oRow.group.seconds:null,'%');
    }
    if(oRow.directions) return oRow.directions.map(oDirection=>oDirection.title+' · '+archivePlotDetail(oDirection.row,sUnit)).join(' | ');
    const oGroup=oRow.group;
    const sValues=oRow.bars.length?oRow.bars.flat().map(oPart=>
        ({linea:'NR',vrm:'VRM',egd:'EG.D',mixed:t(APP,'Total')})[oPart.source]+': '+archiveNumber(oPart.value,sUnit)).join(' · '):'—';
    const bInterval=oRow.period.includes(' ');
    return archivePeriodLabel(oRow.period,false,true)+' · '+sValues+' · EG.D / VRM / NR: '+archiveCountText(oRow.comparison?0:oGroup.autoEgd,bInterval,false)+' / '+archiveCountText(oRow.comparison?oGroup.common:oGroup.autoVrm,bInterval,false)+' / '+archiveCountText(oRow.comparison?oGroup.common:oGroup.autoLinea,bInterval,false)+
        (oGroup.selectedPartial?' · '+t(APP,'Partial LINEA value'):'');
}


//** -------------------------------------------------------------------
/**
 * Sestaví šest energetických průběhů ze stejné odpovědi a stejné agregace jako horní historie.
 * Vstupy: oData (object) – denní/čtvrthodinová měření všech toků; sGrouping, sMode (string) – rozlišení a zdroj.
 * Výstup: array – samostatný součet, sloupce a původ každé dostupné veličiny.
 */
function archiveBuildFlowPlots(oData,sGrouping,sMode) {
    const aMetrics=[
        ['pv',t(APP,'PV production')],['house',t(APP,'House consumption')],
        ['import',t(APP,'Grid import')],['export',t(APP,'Grid export')],
        ['charge',t(APP,'Battery charge')],['discharge',t(APP,'Battery discharge')]
    ];
    const bPair=['compare','difference'].includes(sMode);
    if(bPair&&oData.interval) return [];

    return aMetrics.filter(([sMetric])=>
        (sMode!=='only-egd'||['import','export'].includes(sMetric))&&
        (!bPair||!['charge','discharge'].includes(sMetric))
    ).map(([sMetric,sTitle])=>{
        // Hodnota horní vybrané veličiny nesmí být použita pro jinou veličinu.
        const aDays=oData.days.map(oDay=>({
            ...oDay,linea:null,vrm:null,egd:null,lineaPartial:null,lineaCoverage:null,
            ...oDay.flows?.[sMetric]
        }));
        const aGroups=archiveAggregate(aDays,sMetric,sGrouping,sMode);
        const oTotal=archiveAggregate(aDays,sMetric,'all',sMode)[0]??null;
        return {metric:sMetric,title:sTitle,rows:archivePlotRows(aGroups,sMetric,sMode),total:oTotal,comparison:bPair,interval:Boolean(oData.interval)};
    });
}


//** -------------------------------------------------------------------
/**
 * Spojí dvě orientace jednoho toku při zachování samostatných měření.
 * Vstupy: sMetric (string), sTitle (string), aParts (array) – průběhy obou směrů.
 * Výstup: object – společná časová osa, kladný první a záporný druhý směr.
 */
function archiveComposePlot(sMetric,sTitle,aParts) {
    const aRows=aParts[0]?.rows.map((oRow,nIndex)=>{
        const aDirections=aParts.map((oPart,nPart)=>({title:oPart.title,metric:oPart.metric,sign:nPart===1?-1:1,row:oPart.rows[nIndex]}));
        const aBars=aDirections.flatMap(oDirection=>oDirection.row.bars.map(aBar=>aBar.map(oValue=>({
            ...oValue,value:oValue.value*oDirection.sign,direction:oDirection.title,originalValue:oValue.value
        }))));
        return {...oRow,bars:aBars,directions:aDirections};
    })||[];
    return {metric:sMetric,title:sTitle,rows:aRows,unit:'kWh',parts:aParts};
}


//** -------------------------------------------------------------------
/**
 * Vrátí součet veličiny s odděleným AC/DC a případným srovnáním.
 * Vstupy: oPlot (object), sUnit (string).
 * Výstup: string – známé součty nebo pomlčka.
 */
function archiveFlowValue(oPlot,sUnit='kWh') {
    const oTotal=oPlot?.total;
    if(!oTotal) return '—';
    if(['charge','discharge'].includes(oPlot.metric)&&!oTotal.mixedBattery&&!oPlot.comparison&&Number.isFinite(oTotal.auto)) {
        return (oTotal.autoLinea?'NR · DC: ':oTotal.autoVrm?'VRM · AC: ':'')+archiveNumber(oTotal.auto,sUnit);
    }
    return oPlot.comparison?
        'NR: '+archiveNumber(oTotal.common?oTotal.pairLinea:null,sUnit)+' · VRM: '+archiveNumber(oTotal.common?oTotal.pairVrm:null,sUnit)+' · Δ '+archiveNumber(oTotal.difference,sUnit):
        archiveSelectedText(oTotal,sUnit);
}


//** -------------------------------------------------------------------
/**
 * Vrátí vlastní jednoduchou ikonu a ověřenou barvu skupiny energie.
 * Vstupy: sMetric (string) – interní identifikátor energetické veličiny.
 * Výstup: object – druh, hex barva a dekorativní SVG ikona.
 */
function archiveMetricAppearance(sMetric) {
    const sKind=['pv','direct','pvShare'].includes(sMetric)?'Pv':
        ['charge','discharge','battery','batteryHouse','batteryShare'].includes(sMetric)?'Battery':
        ['grid','import','export','net','gridHouse','gridShare'].includes(sMetric)?'Grid':'House';
    const oShapes={
        Pv:'<circle cx="18" cy="5.5" r="2.5"/><path d="M18 1v1m0 7v1m-4.5-4.5h1m7 0h1m-7.7-3.2.7.7m5.4 5.4.7.7m-6.8 0 .7-.7m5.4-5.4.7-.7"/><path d="M3 9h12l3 9H1l2-9Zm-1 4.5h14.5M7 9l-1 9m5-9 1 9m-3 0v3m-4 0h8"/>',
        House:'<path d="m2 11 10-8 10 8M5 10v11h14V10M10 21v-7h4v7"/><path d="M15.5 5.5V3H19v5"/>',
        Grid:'<path d="m9 2-6 20m12-20 6 20M9 2h6M7.5 7h9M5 14h14M5 14l11.5-7M19 14 7.5 7M3 22l16-8M21 22 5 14M4 7h16M2 14h20M2 7v3m20-3v3M1 14v3m22-3v3"/>',
        Battery:'<rect x="2" y="6" width="18" height="12" rx="2"/><path d="M20 10h2v4h-2M6 12h4m-2-2v4m5-2h4"/>'
    };
    return {kind:sKind,color:oArchiveAppearance['historyColor'+sKind],icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+oShapes[sKind]+'</svg>'};
}


//** -------------------------------------------------------------------
/**
 * Vrátí čtyři skupiny energetických karet od sítě po spotřebu domu.
 * Vstupy: žádné.
 * Výstup: array – klíč skupiny, název a samostatné směry.
 */
function archiveCardGroups() {
    return [
        {metric:'grid',title:t(APP,'Grid'),parts:[['import',t(APP,'Purchase')],['export',t(APP,'Sale')]]},
        {metric:'battery',title:t(APP,'Battery'),parts:[['charge',t(APP,'Battery charge')],['discharge',t(APP,'Battery discharge')]]},
        {metric:'pv',title:t(APP,'PV production'),parts:[['pv',null]]},
        {metric:'house',title:t(APP,'House consumption'),parts:[['house',null]]}
    ];
}


//** -------------------------------------------------------------------
/**
 * Vykreslí čtyři karty; každá má vlastní ikonu, u obousměrných toků dvě hodnoty.
 * Vstupy: aPlots (array), sSelected (string) – zvýrazněná skupina energetického grafu.
 * Výstup: string – HTML bez opakovaných karet kvality měření.
 */
function archiveStatsHtml(aPlots,sSelected='') {
    const mPlots=new Map(aPlots.map(oPlot=>[oPlot.metric,oPlot]));
    return '<div class="lm-archive-stat-grid">'+archiveCardGroups().map(oGroup=>{
        const oVisual=archiveMetricAppearance(oGroup.metric);
        const bActive=sSelected===oGroup.metric;
        return '<article data-energy-card="'+oGroup.metric+'" class="lm-archive-energy-card'+(oArchiveAppearance.historyCardColors==='off'?' lm-archive-energy-neutral':'')+(bActive?' lm-archive-energy-selected':'')+'" style="--lm-energy-accent:'+esc(oVisual.color)+'"><h5><span class="lm-archive-metric-icon">'+oVisual.icon+'</span><span>'+esc(oGroup.title)+'</span></h5>'+
            oGroup.parts.map(([sMetric,sLabel],nIndex)=>{
                const oPlot=mPlots.get(sMetric);
                const oTotal=oPlot?.total;
                const sValue=archiveFlowValue(oPlot,oPlot?.unit||'kWh');
                // AC a DC nepřičítáme; každý dostupný typ měření má vlastní řádek.
                const aValues=oTotal?.mixedBattery?[
                    'NR · DC: '+archiveNumber(oTotal.selected.linea,'kWh'),
                    'VRM · AC: '+archiveNumber(oTotal.selected.vrm,'kWh')
                ]:[sValue];
                return '<div class="lm-archive-stat-value">'+(sLabel?'<span class="lm-archive-direction">'+(nIndex===0?'↓ ':'↑ ')+esc(sLabel)+'</span>':'')+
                    aValues.map(sPart=>'<strong>'+esc(sPart)+'</strong>').join('')+'</div>';
            }).join('')+'</article>';
    }).join('')+'</div>';
}


//** -------------------------------------------------------------------
/**
 * Formátuje pokrytí, neúplné a konfliktní záznamy bez duplicitních energetických součtů.
 * Vstupy: oPlot (object|null), bInterval (boolean).
 * Výstup: string – kvalita měření konkrétního toku.
 */
function archiveMeasurementCell(oPlot,bInterval) {
    const oTotal=oPlot?.total;
    if(!oTotal) return '—';
    const nKnown=oPlot.comparison?oTotal.common:oTotal.autoCount;
    const sCoverage=archiveCountText(nKnown,bInterval,false)+' / '+archiveCountText(oTotal.days,bInterval,false)+(oTotal.days?' · '+archiveNumber(nKnown/oTotal.days*100,'%'):'');
    const aExtra=[];
    if(oTotal.selectedPartial) aExtra.push(t(APP,'Partial LINEA value')+': '+oTotal.selectedPartial);
    if(oTotal.conflicts) aExtra.push(t(APP,'Conflicting days')+': '+oTotal.conflicts);
    return '<strong>'+esc(sCoverage)+'</strong>'+(aExtra.length?'<small>'+esc(aExtra.join(' · '))+'</small>':'');
}


//** -------------------------------------------------------------------
/**
 * Sjednotí kvalitu celoživotního a vybraného období v jediné tabulce.
 * Vstupy: aLifetime, aSelected (array), bInterval (boolean).
 * Výstup: string – jedna tabulka se šesti směry a dvěma časovými rozsahy.
 */
function archiveMeasurementTable(aLifetime,aSelected,bInterval) {
    const mLifetime=new Map(aLifetime.map(oPlot=>[oPlot.metric,oPlot]));
    const mSelected=new Map(aSelected.map(oPlot=>[oPlot.metric,oPlot]));
    return '<div class="lm-archive-scroll"><table class="lm-archive-measurement-table"><thead><tr><th>'+esc(t(APP,'Parameter'))+'</th><th>'+esc(t(APP,'Since monitoring began'))+'</th><th>'+esc(t(APP,'Energy overview for the selected period'))+'</th></tr></thead><tbody>'+
        archiveCardGroups().flatMap(oGroup=>oGroup.parts.map(([sMetric,sLabel])=>{
            const oVisual=archiveMetricAppearance(oGroup.metric);
            return '<tr><th scope="row"><i style="background:'+esc(oVisual.color)+'"></i>'+esc(sLabel?oGroup.metric==='grid'?oGroup.title+' · '+sLabel:sLabel:oGroup.title)+'</th>'+
                '<td>'+archiveMeasurementCell(mLifetime.get(sMetric),false)+'</td><td>'+archiveMeasurementCell(mSelected.get(sMetric),bInterval)+'</td></tr>';
        })).join('')+'</tbody></table></div>';
}


//** -------------------------------------------------------------------
/**
 * Vytvoří samostatný cenový průběh. Ceny jsou časově vážené, nikdy se nesčítají.
 * Vstupy: oData (object), sGrouping (string).
 * Výstup: object – řádky, přesné pokrytí v sekundách a průměrná cena.
 */
function archiveSpotPlot(oData,sGrouping) {
    const aPeriods=(sGrouping==='hour'?oData.spot?.hours:oData.spot?.periods)||[];
    const mGroups=new Map();
    const oTotal={weighted:0,covered:0,seconds:0,auto:null};
    for(const oPeriod of aPeriods) {
        const sKey=['hour','interval'].includes(sGrouping)?oPeriod.date:oPeriod.date.slice(0,sGrouping==='year'?4:sGrouping==='month'?7:10);
        if(!mGroups.has(sKey)) mGroups.set(sKey,{period:sKey,weighted:0,covered:0,seconds:0,auto:null,autoLinea:0,autoEgd:0,autoVrm:0,detail:null});
        const oGroup=mGroups.get(sKey);
        for(const oTarget of [oGroup,oTotal]) {
            oTarget.seconds+=oPeriod.seconds;
            if(Number.isFinite(oPeriod.value)&&oPeriod.covered>0) {
                oTarget.weighted+=oPeriod.value*oPeriod.covered;
                oTarget.covered+=oPeriod.covered;
            }
        }
    }
    for(const oGroup of [...mGroups.values(),oTotal]) {
        oGroup.auto=oGroup.covered>0?oGroup.weighted/oGroup.covered:null;
        oGroup.autoLinea=oGroup.covered>0?1:0;
    }
    const aRows=[...mGroups.values()].map(oGroup=>({period:oGroup.period,group:oGroup,bars:Number.isFinite(oGroup.auto)?[[{source:'linea',value:oGroup.auto}]]:[]}));
    return {metric:'spot',title:t(APP,'SPOT price'),unit:'CZK/kWh',rows:aRows,total:oTotal,stepMinutes:sGrouping==='hour'?60:15};
}


//** -------------------------------------------------------------------
/**
 * Vykreslí tabulku cen a skutečné časové pokrytí jednotlivých období.
 * Vstupy: oPlot (object) – jediná cenová řada.
 * Výstup: string – cena, časové pokrytí a původ NR.
 */
function archiveSpotTable(oPlot) {
    return '<table class="lm-archive-table lm-archive-table-single"><thead><tr><th>'+esc(t(APP,'Period'))+'</th><th>'+esc(t(APP,'SPOT price'))+
        '</th><th>'+esc(t(APP,'Coverage'))+'</th><th>'+esc(t(APP,'Source'))+'</th></tr></thead><tbody>'+
        oPlot.rows.map(oRow=>'<tr data-period="'+esc(oRow.period)+'"><td>'+esc(archivePeriodLabel(oRow.period,false,true))+'</td><td><strong>'+esc(archiveNumber(oRow.group.auto,oPlot.unit))+
            '</strong></td><td>'+esc(archiveNumber(oRow.group.seconds?100*oRow.group.covered/oRow.group.seconds:null,'%'))+
            '</td><td>'+(oRow.group.covered?'NR / LINEA':'—')+'</td></tr>').join('')+'</tbody></table>';
}


//** -------------------------------------------------------------------
/**
 * Určí hlavní průběhy grafu (jedna veličina, dvě orientace nebo všechny toky).
 * Vstupy: oData (object), sGrouping, sMode, sMetric (string), aFlows (array).
 * Výstup: array – jednotný model grafů a tabulky.
 */
function archiveDisplayPlots(oData,sGrouping,sMode,sMetric,aFlows) {
    if(sMetric==='spot') {
        const oPlot=archiveSpotPlot(oData,sGrouping);
        return [{...oPlot,parts:[oPlot]}];
    }
    const fnFind=sKey=>aFlows.find(oPlot=>oPlot.metric===sKey);
    const fnSingle=oPlot=>({...oPlot,unit:'kWh',parts:[oPlot]});
    const aGrid=['import','export'].map(fnFind).filter(Boolean);
    const aBattery=['charge','discharge'].map(fnFind).filter(Boolean);
    const aCombined=[
        ...(aGrid.length===2?[archiveComposePlot('grid',t(APP,'Grid'),aGrid)]:[]),
        ...(aBattery.length===2?[archiveComposePlot('battery',t(APP,'Battery'),aBattery)]:[]),
        ...['pv','house'].map(fnFind).filter(Boolean).map(fnSingle)
    ];
    if(sMetric==='all') return aCombined;
    if(['grid','battery','pv','house'].includes(sMetric)) return aCombined.filter(oPlot=>oPlot.metric===sMetric);
    const oFlow=fnFind(sMetric);
    if(oFlow) return [fnSingle(oFlow)];
    if(['compare','difference'].includes(sMode)&&!oData.comparable) return [];
    const aGroups=archiveAggregate(oData.days,sMetric,sGrouping,sMode);
    const oTotal=archiveAggregate(oData.days,sMetric,'all',sMode)[0]??null;
    const oSingle={metric:sMetric,title:$('lm-archive-metric').selectedOptions[0]?.textContent||sMetric,
        rows:archivePlotRows(aGroups,sMetric,sMode),total:oTotal,comparison:['compare','difference'].includes(sMode),interval:Boolean(oData.interval),
        unit:sMetric.endsWith('Share')?'%':'kWh'};
    return [{...oSingle,parts:[oSingle]}];
}


//** -------------------------------------------------------------------
/**
 * Vykreslí lomené časové řady po skutečných bodech; mezery ani změny zdrojů nespojuje.
 * Vstupy: aRows (array), sUnit (string), b3d (boolean), nWidth, nHeight (number).
 * Výstup: string – SVG se stejnou osou a hodnotami jako sloupce.
 */
function archiveLineSvg(aRows,sUnit,b3d,nWidth,nHeight) {
    const nL=76,nR=20,nT=20,nB=40,nW=Math.max(nWidth,nL+nR+Math.max(1,aRows.length)*12);
    const nStep=(nW-nL-nR)/Math.max(1,aRows.length);
    const mSeries=new Map();
    let nMin=0,nMax=0;
    for(const [nIndex,oRow] of aRows.entries()) {
        for(const [nBar,aBar] of oRow.bars.entries()) for(const oPart of (aBar.length>1?[{...aBar[0],source:'mixed',value:aBar.reduce((nSum,oValue)=>nSum+oValue.value,0)}]:aBar)) {
            const sKey=(oPart.direction||'')+'|'+oPart.source+'|'+(oPart.direction?'':nBar);
            if(!mSeries.has(sKey)) mSeries.set(sKey,{source:oPart.source,direction:oPart.direction,values:new Map()});
            const oSeries=mSeries.get(sKey);
            const nValue=(oSeries.values.get(nIndex)||0)+oPart.value;
            oSeries.values.set(nIndex,nValue);
            nMin=Math.min(nMin,nValue);
            nMax=Math.max(nMax,nValue);
        }
    }
    if(nMin===nMax) nMax=1;
    const oAxisScale=archiveEnergyScale(Math.max(Math.abs(nMin),Math.abs(nMax)),sUnit);
    const fnY=nValue=>nT+(nMax-nValue)/(nMax-nMin)*(nHeight-nT-nB);
    const fnX=nIndex=>nL+(nIndex+.5)*nStep;
    const aSvg=['<text x="8" y="12">'+esc(oAxisScale.unit)+'</text>'];
    for(let nI=0;nI<=4;nI++) {
        const nValue=nMax-(nMax-nMin)*nI/4,nY=fnY(nValue);
        aSvg.push('<line class="lm-energy-axis" x1="'+nL+'" y1="'+nY+'" x2="'+(nW-nR)+'" y2="'+nY+'"/><text x="'+(nL-7)+'" y="'+(nY+4)+'" text-anchor="end">'+esc(archiveScaledNumber(nValue,{...oAxisScale,digits:2}))+'</text>');
    }
    aSvg.push('<line class="lm-energy-zero" x1="'+nL+'" x2="'+(nW-nR)+'" y1="'+fnY(0)+'" y2="'+fnY(0)+'"/>');
    const bPriceSteps=sUnit==='CZK/kWh'&&Boolean(archivePeriodParts(aRows[0]?.period)?.time);
    for(const oSeries of mSeries.values()) {
        const sClass='lm-energy-'+oSeries.source;
        if(bPriceSteps) {
            for(let nI=0;nI<aRows.length;nI++) {
                if(!oSeries.values.has(nI)) continue;
                const nY=fnY(oSeries.values.get(nI)),nX=fnX(nI),oGroup=aRows[nI].group;
                const bFull=oGroup.covered>=oGroup.seconds;
                if(bFull) {
                    const nLeft=nX-nStep/2,nRight=nX+nStep/2;
                    if(b3d) aSvg.push('<polygon class="'+sClass+' lm-energy-line-depth" points="'+nLeft+','+nY+' '+nRight+','+nY+' '+(nRight+5)+','+(nY-5)+' '+(nLeft+5)+','+(nY-5)+'"/>');
                    aSvg.push('<path class="'+sClass+' lm-energy-line-series" d="M '+nLeft+' '+nY+' H '+nRight+'"/>');
                    if(oSeries.values.has(nI+1)&&aRows[nI+1].group.covered>=aRows[nI+1].group.seconds) {
                        aSvg.push('<path class="'+sClass+' lm-energy-line-series" d="M '+nRight+' '+nY+' V '+fnY(oSeries.values.get(nI+1))+'"/>');
                    }
                }
                aSvg.push('<circle class="'+sClass+'" cx="'+nX+'" cy="'+nY+'" r="2.8"/>');
            }
            continue;
        }
        let aRun=[];
        const fnFlush=()=>{
            if(aRun.length>1) {
                const sPoints=aRun.map(aPoint=>aPoint.join(',')).join(' ');
                if(b3d) {
                    const sBack=[...aRun].reverse().map(([nX,nY])=>(nX+5)+','+(nY-5)).join(' ');
                    aSvg.push('<polygon class="'+sClass+' lm-energy-line-depth" points="'+sPoints+' '+sBack+'"/>');
                }
                aSvg.push('<polyline class="'+sClass+' lm-energy-line-series" points="'+sPoints+'"/>');
            }
            for(const [nX,nY] of aRun) aSvg.push('<circle class="'+sClass+'" cx="'+nX+'" cy="'+nY+'" r="2.8"/>');
            aRun=[];
        };
        for(let nI=0;nI<aRows.length;nI++) {
            if(oSeries.values.has(nI)) aRun.push([fnX(nI),fnY(oSeries.values.get(nI))]);
            else fnFlush();
        }
        fnFlush();
    }
    const nEvery=Math.max(1,Math.ceil(118/nStep));
    aRows.forEach((oRow,nI)=>{
        if(nI%nEvery===0) aSvg.push('<text class="lm-energy-label" x="'+fnX(nI)+'" y="'+(nHeight-12)+'">'+esc(archivePeriodLabel(oRow.period,true))+'</text>');
        const sDetail=esc(archivePlotDetail(oRow,sUnit));
        aSvg.push('<rect class="lm-energy-hit" data-archive-index="'+nI+'" '+(aRows.length<=150?'tabindex="0" role="button" aria-label="'+sDetail+'"':'')+' x="'+(fnX(nI)-nStep/2)+'" y="'+nT+'" width="'+nStep+'" height="'+(nHeight-nT-nB)+'"><title>'+sDetail+'</title></rect>');
    });
    return '<svg viewBox="0 0 '+nW+' '+nHeight+'" style="min-width:'+nW+'px;height:'+nHeight+'px" xmlns="http://www.w3.org/2000/svg">'+aSvg.join('')+'</svg>';
}


//** -------------------------------------------------------------------
/**
 * Sestaví podíly ze stejných součtů jako karty; směrové údaje VRM a AC/DC zůstávají oddělené.
 * Vstupy: oData (object), sMode, sMetric (string), aFlows (array) – již vypočtené energetické součty.
 * Výstup: array – díly v kWh, počty pokrytí a upozornění.
 */
function archiveMixes(oData,sMode,sMetric,aFlows=archiveBuildFlowPlots(oData,'all',sMode)) {
    if(['compare','difference'].includes(sMode)) return [];
    const aDays=oData.days;
    const aMix=[];
    const mTotals=new Map(aFlows.map(oPlot=>[oPlot.metric,oPlot.total]));
    const fnColor=sMetric=>archiveMetricAppearance(sMetric).color;
    const fnPart=(sKey,sLabel,sColor,sSource='')=>{
        const oTotal=mTotals.get(sKey);
        const sCountKey=({vrm:'autoVrm',linea:'autoLinea'})[sSource]||'autoCount';
        const nCount=oTotal?.[sCountKey]||0;
        const nValue=sSource?oTotal?.selected?.[sSource]:oTotal?.auto;
        return {label:sLabel,color:sColor,value:nCount&&Number.isFinite(nValue)?nValue:null,count:nCount,partial:sSource==='vrm'?0:oTotal?.selectedPartial||0};
    };
    const fnAddTotals=(sTitle,aParts,sNote='')=>{
        if(!aParts.every(oPart=>Number.isFinite(oPart.value)&&oPart.value>=0)) return;
        aMix.push({title:sTitle,days:aDays.length,interval:Boolean(oData.interval),parts:aParts,note:sNote,
            incomplete:aParts.some(oPart=>oPart.count<aDays.length||oPart.partial>0)});
    };
    const fnAddRouting=(sMetric,sTitle,aLabels,aColors,fnValues)=>{
        const oTotal=mTotals.get(sMetric);
        if(!Number.isFinite(oTotal?.auto)||oTotal.auto<0) return;
        const aSums=aLabels.map(()=>0);
        const aPriority=archiveSourcePriority(sMetric,sMode);
        let nCount=0,nUnknown=0,nUnknownCount=0,nUnknownPartial=0;
        for(const oDay of aDays) {
            const oSelected=archiveSelectedFlow(oDay.flows?.[sMetric],aPriority);
            if(!oSelected) continue;
            const aValues=oSelected.source==='vrm'?fnValues(oDay):null;
            const bValid=aValues?.length===aLabels.length&&aValues.every(nValue=>Number.isFinite(nValue)&&nValue>=0)&&
                Math.abs(aValues.reduce((nSum,nValue)=>nSum+nValue,0)-oSelected.value)<1e-8;
            if(bValid) {
                nCount++;
                aValues.forEach((nValue,nI)=>aSums[nI]+=nValue);
            } else {
                nUnknown+=oSelected.value;
                nUnknownCount++;
                if(oSelected.partial) nUnknownPartial++;
            }
        }
        // Bez naměřeného rozkladu nelze odhadovat jednotlivé fyzické toky.
        if(!nCount||nUnknown<0) return;
        const aParts=aLabels.map((sLabel,nI)=>({label:sLabel,color:aColors[nI],value:aSums[nI],count:nCount,partial:0}));
        if(nUnknownCount) aParts.push({label:t(APP,'Without measured breakdown'),color:'#9099a4',value:nUnknown,count:nUnknownCount,partial:nUnknownPartial});
        aMix.push({title:sTitle,days:aDays.length,interval:false,parts:aParts,
            note:nUnknownCount?t(APP,'Known VRM flows; other measured energy is shown without a breakdown.'):t(APP,'Measured VRM flows.'),
            incomplete:oTotal.autoCount<aDays.length||oTotal.selectedPartial>0});
    };
    if(['all','pv','house','grid','net','direct','gridHouse','pvShare','gridShare'].includes(sMetric)) {
        fnAddTotals(t(APP,'Energy entering the system'),[
            fnPart('pv',t(APP,'PV production'),fnColor('pv')),fnPart('import',t(APP,'Purchase'),fnColor('grid'))
        ],t(APP,'PV production and grid purchases; not the sources of house consumption.'));
    }
    if(['all','grid','net','pv','house','gridHouse','gridShare'].includes(sMetric)) {
        fnAddTotals(t(APP,'Grid exchange'),[
            fnPart('import',t(APP,'Purchase'),fnColor('grid')),fnPart('export',t(APP,'Sale'),'#e68c91')
        ]);
    }
    if(['all','battery','batteryHouse','batteryShare'].includes(sMetric)) {
        for(const [sSource,sName] of [['vrm','VRM · AC'],['linea','NR · DC']]) {
            fnAddTotals(t(APP,'Battery')+' · '+sName,[
                fnPart('charge',t(APP,'Battery charge'),fnColor('battery'),sSource),
                fnPart('discharge',t(APP,'Battery discharge'),'#aacfea',sSource)
            ],t(APP,'Battery exchange, not round-trip efficiency.'));
        }
    }
    if(!oData.interval&&['all','pv','house','direct','batteryHouse','gridHouse','pvShare','batteryShare','gridShare'].includes(sMetric)) {
        if(['all','house','direct','batteryHouse','gridHouse','pvShare','batteryShare','gridShare'].includes(sMetric)) fnAddRouting('house',t(APP,'House energy sources'),[t(APP,'Direct PV consumption'),t(APP,'Consumption from battery'),t(APP,'Direct grid consumption')],[fnColor('pv'),fnColor('battery'),fnColor('grid')],oDay=>
            [oDay.raw?.Pc,oDay.raw?.Bc,oDay.raw?.Gc]);
        if(['all','pv','direct','pvShare'].includes(sMetric)) fnAddRouting('pv',t(APP,'PV energy destinations'),[t(APP,'House'),t(APP,'Battery'),t(APP,'Grid')],[fnColor('house'),fnColor('battery'),fnColor('grid')],oDay=>
            [oDay.raw?.Pc,oDay.raw?.Pb,oDay.raw?.Pg]);
    }
    return aMix;
}


//** -------------------------------------------------------------------
/**
 * Porovná skutečné vstupy a výstupy; rozdíl není ztráta ani energie uložená v baterii.
 * Vstupy: aFlows (array) – stejné součty jako energetické karty; sMode, sMetric (string).
 * Výstup: string – přehled bilančních součtů, bez dopočtených toků.
 */
function archiveBalanceHtml(aFlows,sMode,sMetric) {
    if(['compare','difference','only-egd'].includes(sMode)||!['all','pv','house','grid','net','direct','gridHouse','pvShare','gridShare'].includes(sMetric)) return '';
    const mTotals=new Map(aFlows.map(oPlot=>[oPlot.metric,oPlot.total]));
    const aTotals=['pv','import','house','export'].map(sKey=>mTotals.get(sKey));
    if(!aTotals.every(oTotal=>Number.isFinite(oTotal?.auto))) return '';
    const [oPv,oImport,oHouse,oExport]=aTotals;
    const nIn=oPv.auto+oImport.auto,nOut=oHouse.auto+oExport.auto;
    const bIncomplete=aTotals.some(oTotal=>oTotal.autoCount<oTotal.days||oTotal.selectedPartial>0);
    const fnRow=(sLabel,nValue)=>'<div><span>'+esc(sLabel)+'</span><strong>'+esc(archiveNumber(nValue,'kWh'))+'</strong></div>';
    return '<article class="lm-archive-balance"><h5>'+esc(t(APP,'Energy balance check'))+'</h5>'+
        '<div class="lm-balance-flows"><div><h6>'+esc(t(APP,'Inputs'))+'</h6>'+fnRow(t(APP,'PV production'),oPv.auto)+fnRow(t(APP,'Purchase'),oImport.auto)+fnRow(t(APP,'Total'),nIn)+'</div>'+
        '<div><h6>'+esc(t(APP,'Outputs'))+'</h6>'+fnRow(t(APP,'House consumption'),oHouse.auto)+fnRow(t(APP,'Sale'),oExport.auto)+fnRow(t(APP,'Total'),nOut)+'</div></div>'+
        '<div class="lm-balance-result">'+fnRow(t(APP,'Inputs minus outputs'),nIn-nOut)+'</div>'+
        '<p class="lm-help">'+esc(t(APP,'The difference may include battery energy change, losses, different metering boundaries or missing data. It is not a measured loss.'))+'</p>'+
        (bIncomplete?'<p class="lm-balance-warning">'+esc(t(APP,'Incomplete coverage: comparison uses available measured totals.'))+'</p>':'')+'</article>';
}

//** -------------------------------------------------------------------
/**
 * Vykreslí stejné vypočtené podíly v plochém nebo prostorově stínovaném prstenci.
 * Vstupy: oMix (object), b3d (boolean).
 * Výstup: string – SVG a přehled hodnot, podíly bez zaokrouhlení ve výpočtu.
 */
function archivePieHtml(oMix,b3d) {
    const nTotal=oMix.parts.reduce((nSum,oPart)=>nSum+oPart.value,0);
    const oTotalScale=archiveEnergyScale(nTotal,'kWh');
    const nRadius=62,nCirc=2*Math.PI*nRadius;
    let nOffset=0;
    const aArcs=oMix.parts.map(oPart=>{
        const nLength=nTotal?nCirc*oPart.value/nTotal:0;
        const sArc='<circle cx="92" cy="82" r="'+nRadius+'" fill="none" stroke="'+oPart.color+'" stroke-width="36" stroke-dasharray="'+nLength+' '+Math.max(0,nCirc-nLength)+'" stroke-dashoffset="'+(-nOffset)+'" transform="rotate(-90 92 82)"><title>'+esc(oPart.label+': '+archiveNumber(oPart.value,'kWh')+' · '+archiveNumber(nTotal?100*oPart.value/nTotal:null,'%'))+'</title></circle>';
        nOffset+=nLength;
        return nLength>0?sArc:'';
    }).join('');
    return '<article class="lm-archive-pie"><div class="lm-pie-head"><h5>'+esc(oMix.title)+'</h5>'+
        (oMix.note?'<p class="lm-help lm-pie-note">'+esc(oMix.note)+'</p>':'')+
        (oMix.incomplete?'<p class="lm-balance-warning">'+esc(t(APP,'Incomplete coverage: shares use available measured totals.'))+'</p>':'')+'</div>'+
        '<svg viewBox="0 0 184 184" role="img" aria-label="'+esc(oMix.title)+'">'+(nTotal>0?
            (b3d?'<g class="lm-pie-depth" transform="translate(0 10)">'+aArcs+'</g>':'')+aArcs:
            '<circle cx="92" cy="82" r="'+nRadius+'" fill="none" stroke="var(--color-border)" stroke-width="36"/>')+
        '<text x="92" y="80" text-anchor="middle" class="lm-pie-total">'+esc(archiveScaledNumber(nTotal,oTotalScale))+'</text><text x="92" y="96" text-anchor="middle">'+esc(oTotalScale.unit)+'</text></svg>'+
        '<div class="lm-pie-values">'+oMix.parts.map(oPart=>'<div><span><i style="background:'+oPart.color+'"></i>'+esc(oPart.label)+'<small class="lm-pie-coverage">'+esc(archiveCountText(oPart.count,oMix.interval,false)+' / '+archiveCountText(oMix.days,oMix.interval,false)+(oPart.partial?' · '+t(APP,'Partial LINEA value')+': '+oPart.partial:''))+'</small></span><b>'+esc(archiveNumber(oPart.value,'kWh'))+'</b><strong>'+esc(archiveNumber(nTotal?100*oPart.value/nTotal:null,'%'))+'</strong></div>').join('')+'</div></article>';
}



//** -------------------------------------------------------------------
/**
 * Určí jemnější skutečné buňky prostorového grafu, zatímco souhrn si ponechá zvolené rozlišení.
 * Vstupy: sGrouping (string) – rozlišení tabulky; sMode, sMetric (string).
 * Výstup: object – rozlišení buněk, nutnost hodinového dotazu a případné upozornění.
 */
function archiveSpatialResolution(sGrouping,sMode,sMetric) {
    if(sGrouping==='year') return {grouping:'month',hourly:false,note:''};
    if(sGrouping==='month') return {grouping:'day',hourly:false,note:''};
    if(sGrouping==='day') {
        // Denní VRM, jeho odvozené podíly a společná porovnání nemají hodinový ekvivalent.
        if(['vrm','compare','difference'].includes(sMode)||['direct','batteryHouse','gridHouse','pvShare','batteryShare','gridShare'].includes(sMetric)) {
            return {grouping:'day',hourly:false,note:t(APP,'Hourly values are unavailable for this source or metric. Showing actual daily values in monthly rows.')};
        }
        return {grouping:'interval',hourly:true,note:t(APP,'Hourly coverage can differ from daily totals. VRM provides daily totals only.')};
    }
    return {grouping:sGrouping,hourly:false,note:''};
}


//** -------------------------------------------------------------------
/**
 * Sestaví jemnější průběh přímo z dodaných skutečných záznamů, nikdy z nadřazeného součtu.
 * Vstupy: oData (object), sGrouping, sMode, sMetric (string).
 * Výstup: array – samostatný model 3D, s délkou buňky pro hodiny nebo čtvrthodiny.
 */
function archiveSpatialPlots(oData,sGrouping,sMode,sMetric) {
    const aFlows=archiveBuildFlowPlots(oData,sGrouping,sMode);
    return archiveDisplayPlots(oData,sGrouping,sMode,sMetric,aFlows).map(oPlot=>({
        ...oPlot,stepMinutes:oData.interval?((oData.intervalSeconds||900)/60):sGrouping==='hour'?60:15
    }));
}


//** -------------------------------------------------------------------
/**
 * Načte celé vybrané období v omezených sedmidenních dávkách; staré odpovědi ignoruje.
 * Vstupy: oGraph (object), oSession (object) – vybraný rozsah a zdroj.
 * Výstup: Promise<void> – všechny skutečné hodinové hodnoty a úplná kalendářní mřížka.
 */
async function archiveLoadSpatialHours(oGraph,oSession,bQuiet=false) {
    const fnCurrent=()=>archiveRenderSpatialSelection.hourly===oSession&&oArchiveData===oSession.owner&&
        sArchiveKind==='spatial'&&sArchiveMetric===oSession.metric&&$('lm-archive-mode').value===oSession.mode&&
        $('lm-archive-overview').open&&archiveResolveGrouping(oArchiveData,sArchiveGroup)==='day'&&
        !(typeof bDisposed!=='undefined'&&bDisposed);
    if(oSession.data) {
        if(fnCurrent()) archiveRenderSpatial(oGraph,archiveSpatialPlots(oSession.data,'interval',oSession.mode,oSession.metric),oSession.note,oSession.days,bQuiet);
        return;
    }
    if(oSession.loading) return;
    oSession.loading=true;
    const aChunks=[];
    for(let nI=0;nI<oSession.days.length;nI+=7) {
        const aDates=oSession.days.slice(nI,nI+7);
        const aDays=oSession.owner.days.slice(nI,nI+7);
        // U starších dnů bez jakéhokoli intervalového zdroje nevytváříme tisíce zbytečných požadavků.
        // Jejich kalendářní řádky přesto zůstanou v mřížce.
        const bNeeded=oSession.metric==='spot'?oSession.owner.spot?.periods?.slice(nI,nI+7).some(oDay=>oDay.covered>0)!==false:
            aDays.some(oDay=>oDay.lineaPresent!==false||oDay.egdPresent!==false);
        if(bNeeded) aChunks.push(aDates);
    }
    const aResults=new Array(aChunks.length);
    let nCursor=0,nDone=0,bFailed=false;
    const fnProgress=()=>{if(!bFailed&&fnCurrent()&&!bQuiet) oGraph.textContent=t(APP,'Loading full selected period…')+' '+nDone+' / '+aChunks.length;};
    fnProgress();
    const sApiMetric=({all:'pv',grid:'import',battery:'charge'})[oSession.metric]||oSession.metric;
    const fnWorker=async()=>{
        while(!bFailed&&nCursor<aChunks.length&&fnCurrent()) {
            const nIndex=nCursor++,aDates=aChunks[nIndex];
            const oParams=new URLSearchParams({metric:sApiMetric,flows:'1',from:aDates[0],to:aDates.at(-1),range:'hours',source:oSession.mode});
            const oResponse=await api('/api/energy-history?'+oParams.toString());
            if(!Array.isArray(oResponse.data?.days)) throw new Error(t(APP,'No historical data have been stored yet.'));
            aResults[nIndex]=oResponse.data;
            nDone++;
            fnProgress();
        }
    };
    try {
        // Omezené souběžné čtení; žádné stránkování ani vynechání dostupných hodin.
        await Promise.all(Array.from({length:Math.min(3,aChunks.length)},fnWorker));
        if(!fnCurrent()) return;
        const oFirst=aResults[0]||{};
        oSession.data={...oSession.owner,...oFirst,interval:true,intervalSeconds:3600,comparable:false,
            days:aResults.flatMap(oPart=>oPart.days),
            spot:{allowed:oSession.owner.spot?.allowed,periods:aResults.flatMap(oPart=>oPart.spot?.periods||[])}};
        archiveRenderSpatial(oGraph,archiveSpatialPlots(oSession.data,'interval',oSession.mode,oSession.metric),oSession.note,oSession.days,bQuiet);
        archiveSpatialStatus(oGraph,'');
    } catch(oError) {
        bFailed=true;
        if(fnCurrent()&&bQuiet) archiveSpatialStatus(oGraph,t(APP,'Refresh failed; previous values remain displayed.'));
        else if(fnCurrent()) oGraph.innerHTML='<p class="lm-help">'+esc(oError.message||t(APP,'No historical data have been stored yet.'))+
            '</p><button type="button" data-spatial-action="retry">'+esc(t(APP,'Refresh'))+'</button>';
    } finally {oSession.loading=false;}
}


//** -------------------------------------------------------------------
/**
 * Vybere mřížku X/Y podle rozlišení nadřazeného období a skutečné dostupnosti dat.
 * Vstupy: oGraph (object).
 * Výstup: void – denní/měsíční body přímo z archivu, hodinová stránka z měřených intervalů.
 */
function archiveRenderSpatialSelection(oGraph,bQuiet=false) {
    const sMode=$('lm-archive-mode').value;
    const sGrouping=archiveResolveGrouping(oArchiveData,sArchiveGroup);
    const oResolution=archiveSpatialResolution(sGrouping,sMode,sArchiveMetric);
    if(oResolution.hourly) {
        // SPOT pro krátký kalendářní rozsah již poskytuje skutečné hodiny v hlavní odpovědi.
        if(sArchiveMetric==='spot'&&oArchiveData.spot?.hours?.length) {
            archiveRenderSpatialSelection.hourly=null;
            archiveRenderSpatial(oGraph,archiveSpatialPlots(oArchiveData,'hour',sMode,sArchiveMetric),oResolution.note,[],bQuiet);
            return;
        }
        let oSession=archiveRenderSpatialSelection.hourly;
        if(!oSession||oSession.owner!==oArchiveData||oSession.mode!==sMode||oSession.metric!==sArchiveMetric) {
            oSession={owner:oArchiveData,mode:sMode,metric:sArchiveMetric,note:oResolution.note,
                days:oArchiveData.days.map(oDay=>oDay.date),loading:false,data:null};
            archiveRenderSpatialSelection.hourly=oSession;
        }
        if(!oSession.days.length) {
            oGraph.textContent=t(APP,'No historical data have been stored yet.');
            return;
        }
        void archiveLoadSpatialHours(oGraph,oSession,bQuiet);
        return;
    }
    archiveRenderSpatialSelection.hourly=null;
    archiveRenderSpatial(oGraph,archiveSpatialPlots(oArchiveData,oResolution.grouping,sMode,sArchiveMetric),oResolution.note,[],bQuiet);
}


//** -------------------------------------------------------------------
/**
 * Připraví skutečný prostorový graf z jemnějších dodaných měření.
 * Vstupy: aPlots (array) – vybrané toky, časové skupiny a zdrojové segmenty.
 * Výstup: object – kalendářní mřížka X/Y, datové řady a přesný výškový rozsah každé řady.
 */
function archiveSpatialModel(aPlots,aCalendarDays=[]) {
    const aPeriods=aPlots[0]?.rows.map(oRow=>oRow.period)||[];
    const aLanes=[];
    for(const [nPlot,oPlot] of aPlots.entries()) {
        for(const [nPart,oPart] of oPlot.parts.entries()) {
            const nSign=oPlot.parts.length===2&&nPart===1?-1:1;
            const bSeparate=oPart.comparison||['charge','discharge'].includes(oPart.metric);
            const aSources=bSeparate?[...new Set(oPart.rows.flatMap(oRow=>oRow.bars.flat().map(oValue=>oValue.source)))]:[''];
            // AC/DC zůstávají na oddělených řadách; chybějící den nevytváří hodnotu 0.
            for(const sSource of aSources.length?aSources:['']) {
                let nMin=0,nMax=0;
                const aPoints=oPart.rows.map(oRow=>{
                    const aValues=oRow.bars.flat().filter(oValue=>!sSource||oValue.source===sSource).map(oValue=>({...oValue,value:oValue.value*nSign}));
                    let nPositive=0,nNegative=0;
                    for(const oValue of aValues) {
                        if(oValue.value>=0) nPositive+=oValue.value;
                        else nNegative+=oValue.value;
                    }
                    nMax=Math.max(nMax,nPositive);
                    nMin=Math.min(nMin,nNegative);
                    return aValues;
                });
                const sSourceLabel=({egd:'EG.D',vrm:'VRM',linea:'NR',mixed:t(APP,'Difference')})[sSource];
                const sBoundary=['charge','discharge'].includes(oPart.metric)?sSource==='vrm'?' · AC':sSource==='linea'?' · DC':'':'';
                aLanes.push({partial:oPart.rows.map(oRow=>Boolean(oRow.group?.selectedPartial)||oPlot.unit==='CZK/kWh'&&oRow.group?.covered<oRow.group?.seconds),title:oPart.title+(sSourceLabel?' · '+sSourceLabel+sBoundary:''),plotIndex:nPlot,points:aPoints,min:nMin,max:nMin===nMax?1:nMax});
            }
        }
    }
    const oPeriod=archivePeriodParts(aPeriods[0]);
    const nStepMinutes=aPlots[0]?.stepMinutes||15;
    const bTime=Boolean(oPeriod?.time)||aCalendarDays.length>0,bDay=Boolean(oPeriod?.day)||bTime,bMonth=Boolean(oPeriod?.month)||bTime;
    const nColumns=bTime?1440/nStepMinutes:bDay?31:bMonth?12:10;
    const sX=bTime?t(APP,'Time'):bDay?t(APP,'Day of month'):bMonth?t(APP,'Month'):t(APP,'Year in decade');
    const sY=bTime?t(APP,'Date'):bDay?t(APP,'Month'):bMonth?t(APP,'Year'):t(APP,'Decade');
    const aRows=aCalendarDays.map(sDay=>({period:sDay,label:archivePeriodLabel(sDay,true)})),mRows=new Map(aRows.map((oRow,nI)=>[oRow.period,nI])),aCells=[],mSlots=new Map();
    aPeriods.forEach((sPeriod,nIndex)=>{
        const oDate=archivePeriodParts(sPeriod);
        if(!oDate) return;
        const nYear=Number(oDate.year);
        const sRow=bTime?sPeriod.slice(0,10):bDay?sPeriod.slice(0,7):bMonth?oDate.year:String(Math.floor(nYear/10)*10);
        if(!mRows.has(sRow)) {
            mRows.set(sRow,aRows.length);
            aRows.push({period:sRow,label:bMonth||bDay?archivePeriodLabel(sRow,bTime):String(sRow)});
        }
        const nRow=mRows.get(sRow);
        const nColumn=bTime?Math.floor((Number(oDate.time.slice(0,2))*60+Number(oDate.time.slice(3,5)))/nStepMinutes):
            bDay?Number(oDate.day)-1:bMonth?Number(oDate.month)-1:nYear%10;
        if(nColumn<0||nColumn>=nColumns) return;
        const sSlot=nRow+':'+nColumn;
        const aSlot=mSlots.get(sSlot)||[];
        const oCell={row:nRow,column:nColumn,index:nIndex,occurrence:aSlot.length,occurrences:1};
        aSlot.push(oCell);
        mSlots.set(sSlot,aSlot);
        aCells.push(oCell);
    });
    // Dvakrát nastalý místní čas při změně UTC posunu má dva samostatné body.
    for(const aSlot of mSlots.values()) for(const oCell of aSlot) oCell.occurrences=aSlot.length;
    return {periods:aPeriods,lanes:aLanes,rows:aRows,cells:aCells,columns:nColumns,
        xLabel:sX,yLabel:sY,time:bTime,year:!bMonth,stepMinutes:nStepMinutes,
        unit:aPlots[0]?.unit||'kWh',pageSize:Math.max(1,aRows.length)};
}


//** -------------------------------------------------------------------
/**
 * Normalizuje osobní přepínače prostorového grafu. Výchozí režim je nezměněný.
 * Vstupy: oValues (object) – uložené preference.
 * Výstup: object – typ geometrie, vyhlazení a viditelnost obou řezů.
 */
function archiveSpatialPreferences(oValues={}) {
    return {shape:oValues.historySpatialShape==='surface'?'surface':'bars',
        smooth:oValues.historySpatialSmooth==='on',showX:oValues.historySpatialProjectionX==='on',
        showY:oValues.historySpatialProjectionY==='on',showZ:oValues.historySpatialProjectionZ==='on'};
}


//** -------------------------------------------------------------------
/**
 * Formátuje přesný popisek sloupce mřížky X.
 * Vstupy: oModel (object), nColumn (number) – index kalendářní buňky.
 * Výstup: string – čas, den v měsíci, měsíc nebo rok v dekádě.
 */
function archiveSpatialColumnLabel(oModel,nColumn) {
    const nMinute=nColumn*oModel.stepMinutes;
    return oModel.time?String(Math.floor(nMinute/60)).padStart(2,'0')+':'+String(nMinute%60).padStart(2,'0'):
        String(oModel.year?nColumn:nColumn+1);
}


//** -------------------------------------------------------------------
/**
 * Sestaví měřené vzorky jedné stránky. Volitelné vyhlazení mění pouze vykreslovanou výšku izolované špičky.
 * Vstupy: oModel (object), nPage, nLane (number), bSmooth (boolean).
 * Výstup: object – původní hodnoty, vizuální výšky, skutečné souřadnice, mezery a počet vyhlazených bodů.
 */
function archiveSpatialPage(oModel,nPage,nLane,bSmooth=false) {
    const nStart=nPage*oModel.pageSize;
    const aRows=oModel.rows.slice(nStart,nStart+oModel.pageSize),oLane=oModel.lanes[nLane];
    const aSamples=[],mGrid=new Map(),mIndex=new Map();
    if(!oLane) return {rows:aRows,samples:aSamples,grid:mGrid,index:mIndex,changed:0,min:0,max:1};
    for(const oCell of oModel.cells) {
        const nRow=oCell.row-nStart;
        if(nRow<0||nRow>=aRows.length) continue;
        const aParts=(oLane.points[oCell.index]||[]).filter(oPart=>Number.isFinite(oPart.value));
        if(!aParts.length) continue;
        const nRaw=aParts.reduce((nSum,oPart)=>nSum+oPart.value,0);
        const oSample={...oCell,row:nRow,raw:nRaw,value:nRaw,parts:aParts,
            x:oCell.column+(oCell.occurrence+.5)/oCell.occurrences,
            source:aParts.map(oPart=>oPart.source).sort().join(','),partial:Boolean(oLane.partial?.[oCell.index]),smoothed:false};
        aSamples.push(oSample);
        mIndex.set(oSample.index,oSample);
        // Opakovaná hodina má dva přesné body, nikoli zprůměrovaný vrchol společné plochy.
        if(oCell.occurrences===1) mGrid.set(nRow+':'+oCell.column,oSample);
    }
    const fnMedian=aValues=>{
        const aSorted=[...aValues].sort((a,b)=>a-b),nMid=Math.floor(aSorted.length/2);
        return aSorted.length%2?aSorted[nMid]:(aSorted[nMid-1]+aSorted[nMid])/2;
    };
    let nChanged=0;
    if(bSmooth&&aSamples.length) {
        const aSorted=aSamples.map(oSample=>oSample.raw).sort((a,b)=>a-b);
        const nNoise=(aSorted[Math.floor((aSorted.length-1)*.95)]-aSorted[Math.floor((aSorted.length-1)*.05)])*.10;
        for(const oSample of aSamples) {
            if(oSample.occurrences!==1||oSample.parts.length!==1||oSample.partial) continue;
            const aNeighbors=[];
            // Lokální okolí mřížky, jen souvislé, úplné sousední buňky stejného zdroje.
            // Druhý soused na ose X pomůže také u jediného zobrazeného dne.
            for(const [nDy,nDx] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1],[0,-2],[0,2]]) {
                const oOther=mGrid.get((oSample.row+nDy)+':'+(oSample.column+nDx));
                const oBetween=Math.abs(nDx)===2?mGrid.get(oSample.row+':'+(oSample.column+Math.sign(nDx))):null;
                if(Math.abs(nDx)===2&&(!oBetween||oBetween.source!==oSample.source||oBetween.partial)) continue;
                if(oOther&&oOther.source===oSample.source&&!oOther.partial&&oOther.parts.length===1) aNeighbors.push(oOther);
            }
            if(aNeighbors.length<4) continue;
            const aValues=aNeighbors.map(oOther=>oOther.raw),nMedian=fnMedian(aValues);
            const nMad=fnMedian(aValues.map(nValue=>Math.abs(nValue-nMedian)));
            const nThreshold=Math.max(4*1.4826*nMad,Math.abs(nMedian)*.3,nNoise,1e-12);
            const nMin=Math.min(...aValues),nMax=Math.max(...aValues);
            // Souvislou vysokou oblast ani běžný lokální vrchol nevyhlazujeme.
            if(Math.abs(oSample.raw-nMedian)>nThreshold&&
                (oSample.raw>nMax+nThreshold*.25||oSample.raw<nMin-nThreshold*.25)) {
                oSample.value=nMedian;
                oSample.smoothed=true;
                nChanged++;
            }
        }
    }
    let nMin=0,nMax=0;
    for(const oSample of aSamples) {
        nMin=Math.min(nMin,oSample.value);
        nMax=Math.max(nMax,oSample.value);
        // U nezměněných skládaných sloupců zachováme oddělené kladné a záporné součty.
        if(!oSample.smoothed) {
            nMin=Math.min(nMin,oSample.parts.reduce((nSum,oPart)=>nSum+Math.min(0,oPart.value),0));
            nMax=Math.max(nMax,oSample.parts.reduce((nSum,oPart)=>nSum+Math.max(0,oPart.value),0));
        }
    }
    return {rows:aRows,samples:aSamples,grid:mGrid,index:mIndex,changed:nChanged,min:nMin,max:nMin===nMax?1:nMax};
}


//** -------------------------------------------------------------------
/**
 * Vrátí souvislé části zvoleného řezu bez přemostění chybějících měření.
 * Vstupy: oPage (object), sAxis (string) – x nebo y, nFixed (number) – pevná souřadnice,
 * nLength (number) – počet buněk promítané osy.
 * Výstup: array – pole nepřekrývajících se spojitých měřených úseků.
 */
function archiveSpatialSlice(oPage,sAxis,nFixed,nLength) {
    const aRuns=[],mRepeated=new Map();
    for(const oPoint of oPage.samples) if(oPoint.occurrences>1&&(sAxis==='x'?oPoint.row===nFixed:oPoint.column===nFixed)) {
        const nKey=sAxis==='x'?oPoint.column:oPoint.row;
        if(!mRepeated.has(nKey)) mRepeated.set(nKey,[]);
        mRepeated.get(nKey).push(oPoint);
    }
    let aRun=[];
    for(let nI=0;nI<nLength;nI++) {
        const oPoint=oPage.grid.get(sAxis==='x'?nFixed+':'+nI:nI+':'+nFixed);
        if(oPoint) aRun.push(oPoint);
        else {
            if(aRun.length) {aRuns.push(aRun);aRun=[];}
            for(const oRepeated of mRepeated.get(nI)||[]) aRuns.push([oRepeated]);
        }
    }
    if(aRun.length) aRuns.push(aRun);
    return aRuns;
}


//** -------------------------------------------------------------------
/**
 * Odvodí barvu spojité plochy výhradně z její vykreslené výšky.
 * Vstupy: nValue, nMin, nMax (number).
 * Výstup: string – RGB barva ze stejného rozsahu jako legenda, nikoli barva zdroje.
 */
function archiveSpatialColor(nValue,nMin,nMax) {
    // Nula má vždy stejnou barvu; záporné jsou studené, kladné teplé.
    const aStops=nValue<0?[[52,75,190],[25,173,210],[62,192,145]]:[[62,192,145],[247,199,71],[226,78,78]];
    const nPosition=Math.max(0,Math.min(1,nValue<0?1-nValue/(nMin||-1):nValue/(nMax||1)))*2;
    const nIndex=Math.min(1,Math.floor(nPosition)),nRatio=nPosition-nIndex;
    return 'rgb('+aStops[nIndex].map((nColor,nI)=>Math.round(nColor+(aStops[nIndex+1][nI]-nColor)*nRatio)).join(',')+')';
}


//** -------------------------------------------------------------------
/**
 * Spojí pouze skutečné vrcholy: chybí-li jeden roh, zůstane platný trojúhelník.
 * Vstupy: oPage (object), nColumns (number) – kalendářní buňky.
 * Výstup: array – trojice měřených bodů bez doplňování chybějících dat.
 */
function archiveSpatialTriangles(oPage,nColumns) {
    const aTriangles=[];
    for(let nRow=0;nRow<oPage.rows.length-1;nRow++) for(let nColumn=0;nColumn<nColumns-1;nColumn++) {
        const aCorners=[[nRow,nColumn],[nRow,nColumn+1],[nRow+1,nColumn+1],[nRow+1,nColumn]].map(([nY,nX])=>oPage.grid.get(nY+':'+nX));
        const aValid=aCorners.filter(Boolean);
        if(aValid.length===3) aTriangles.push(aValid);
        else if(aValid.length===4) aTriangles.push([aCorners[0],aCorners[1],aCorners[2]],[aCorners[0],aCorners[2],aCorners[3]]);
    }
    return aTriangles;
}


//** -------------------------------------------------------------------
/**
 * Vypočte průnik skutečných stěn s vodorovnou rovinou Z, nikoli doplnění neznámých hodnot.
 * Vstupy: aTriangles (array), nLevel (number).
 * Výstup: array – úsečky vrstevnice v souřadnicích kalendářní mřížky.
 */
function archiveSpatialContour(aTriangles,nLevel) {
    const aSegments=[],mSeen=new Set();
    const fnKey=oPoint=>oPoint.x.toFixed(7)+':'+oPoint.row.toFixed(7);
    const fnAdd=(oA,oB)=>{
        const sKey=[fnKey(oA),fnKey(oB)].sort().join('|');
        if(fnKey(oA)!==fnKey(oB)&&!mSeen.has(sKey)) {mSeen.add(sKey);aSegments.push([oA,oB]);}
    };
    for(const aTriangle of aTriangles) {
        const mHits=new Map();
        for(let nI=0;nI<3;nI++) {
            const oA=aTriangle[nI],oB=aTriangle[(nI+1)%3];
            if(oA.value===nLevel&&oB.value===nLevel) {fnAdd(oA,oB);continue;}
            if((oA.value<=nLevel&&oB.value>=nLevel||oB.value<=nLevel&&oA.value>=nLevel)&&oA.value!==oB.value) {
                const nT=(nLevel-oA.value)/(oB.value-oA.value);
                const oHit={x:oA.x+(oB.x-oA.x)*nT,row:oA.row+(oB.row-oA.row)*nT,value:nLevel};
                mHits.set(fnKey(oHit),oHit);
            }
        }
        const aHits=[...mHits.values()];
        if(aHits.length===2) fnAdd(aHits[0],aHits[1]);
    }
    return aSegments;
}


//** -------------------------------------------------------------------
/**
 * Sestaví barevnou stupnici s přesnou pozicí nuly ve zvoleném rozsahu.
 * Vstupy: nMin, nMax (number).
 * Výstup: object – relativní nula a barevné zastávky pro legendu i export.
 */
function archiveSpatialScale(nMin,nMax) {
    const nSpan=nMax-nMin||1;
    const aValues=[nMin,...(nMin<0?[nMin/2]:[]),0,...(nMax>0?[nMax/2]:[]),nMax];
    const aStops=[...new Set(aValues)].sort((a,b)=>a-b).map(nValue=>({
        offset:Math.max(0,Math.min(100,(nValue-nMin)/nSpan*100)),color:archiveSpatialColor(nValue,nMin,nMax)
    }));
    return {zero:Math.max(0,Math.min(100,-nMin/nSpan*100)),stops:aStops};
}


//** -------------------------------------------------------------------
/**
 * Sestaví podrobnost vzorku včetně původních zdrojů, hodnot a příznaku vizuální úpravy.
 * Vstupy: oModel (object), oLane (object), oSample (object), oPart (object|null) – volitelný segment sloupce.
 * Výstup: string – původní data, případně odlišná výška v grafu.
 */
function archiveSpatialDetail(oModel,oLane,oSample,oPart=null) {
    const aParts=oPart?[oPart]:oSample.parts;
    const sValues=aParts.map(oValue=>{
        const sSource=({egd:'EG.D',vrm:'VRM',linea:'NR',mixed:t(APP,'Total')})[oValue.source]||oValue.source;
        return sSource+' · '+archiveNumber(oValue.value,oModel.unit);
    }).join(' / ');
    return archivePeriodLabel(oModel.periods[oSample.index],false,true)+' · '+oLane.title+' · '+sValues+
        (!oPart&&aParts.length>1?' · '+t(APP,'Total')+': '+archiveNumber(oSample.raw,oModel.unit):'')+
        (oSample.partial?' · '+t(APP,'Partial LINEA value'):'')+
        (oSample.smoothed?' · '+t(APP,'Displayed after smoothing')+': '+archiveNumber(oSample.value,oModel.unit):'');
}


//** -------------------------------------------------------------------
/**
 * Vytvoří samostatný plochý průmět pro menší displeje, se stejnou osou Z jako prostorový graf.
 * Vstupy: oModel, oPage, oOptions (object), sAxis (string), nMin, nMax (number).
 * Výstup: string – malý čitelný graf řezu s mezerami, nebo prázdný řetězec.
 */
function archiveSpatialSliceSvg(oModel,oPage,oOptions,sAxis,nMin,nMax) {
    const bX=sAxis==='x',nFixed=bX?oOptions.row:oOptions.column,nLength=bX?oModel.columns:oPage.rows.length;
    const aRuns=archiveSpatialSlice(oPage,sAxis,nFixed,nLength);
    const nW=360,nH=145,nLeft=54,nRight=9,nBottom=24,nTop=12;
    const fnX=nIndex=>nLeft+(nIndex+.5)/Math.max(1,nLength)*(nW-nLeft-nRight);
    const fnY=nValue=>nTop+(nMax-nValue)/(nMax-nMin||1)*(nH-nTop-nBottom);
    const oScale=archiveEnergyScale(Math.max(Math.abs(nMin),Math.abs(nMax)),oModel.unit);
    const aTicks=[];
    for(let nI=0;nI<3;nI++) {
        const nValue=nMin+(nMax-nMin)*nI/2,nY=fnY(nValue);
        aTicks.push('<line class="lm-energy-axis" x1="'+nLeft+'" x2="'+(nW-nRight)+'" y1="'+nY+'" y2="'+nY+'"/><text x="'+(nLeft-4)+'" y="'+(nY+4)+'" text-anchor="end">'+esc(archiveScaledNumber(nValue,{...oScale,digits:2}))+'</text>');
    }
    const nLabels=Math.min(5,nLength);
    for(let nI=0;nI<nLabels;nI++) {
        const nIndex=Math.round(nI*(nLength-1)/Math.max(1,nLabels-1));
        const sLabel=bX?archiveSpatialColumnLabel(oModel,nIndex):oPage.rows[nIndex]?.label||'';
        aTicks.push('<text x="'+fnX(nIndex)+'" y="'+(nH-5)+'" text-anchor="middle">'+esc(sLabel)+'</text>');
    }
    const sClass='lm-spatial-slice-'+sAxis;
    const sLines=aRuns.map(aRun=>{
        const aCoords=aRun.map(oPoint=>[fnX(bX?oPoint.x-.5:oPoint.row),fnY(oPoint.value)]);
        return '<polyline class="'+sClass+'" points="'+aCoords.map(aPair=>aPair.join(',')).join(' ')+'"/>'+
            aCoords.map(aPair=>'<circle class="'+sClass+'" cx="'+aPair[0]+'" cy="'+aPair[1]+'" r="2"/>').join('');
    }).join('');
    const sLabel=(bX?'X · '+(oPage.rows[nFixed]?.label||''):'Y · '+archiveSpatialColumnLabel(oModel,nFixed))+' · '+oScale.unit;
    return '<div class="lm-spatial-slice-preview"><strong>'+esc(sLabel)+'</strong><svg viewBox="0 0 '+nW+' '+nH+'" aria-label="'+esc(sLabel)+'">'+aTicks.join('')+sLines+'</svg>'+
        (!aRuns.length?'<small>'+esc(t(APP,'No measured values in this section.'))+'</small>':'')+'</div>';
}


//** -------------------------------------------------------------------
/**
 * Promítne trojrozměrné souřadnice na plátno s rotací a sklonem kamery.
 * Vstupy: nX, nY, nZ (number), oCamera (object).
 * Výstup: object – souřadnice x/y a hloubka pro řazení stěn.
 */
function archiveSpatialProject(nX,nY,nZ,oCamera) {
    const nC=Math.cos(oCamera.yaw),nS=Math.sin(oCamera.yaw);
    const nX1=nX*nC-nY*nS,nY1=nX*nS+nY*nC;
    return {x:nX1,y:nY1*Math.sin(oCamera.pitch)-nZ*Math.cos(oCamera.pitch),depth:nY1*Math.cos(oCamera.pitch)+nZ*Math.sin(oCamera.pitch)};
}


//** -------------------------------------------------------------------
/**
 * Vykreslí kalendářní prostorové buňky s otáčením všech tří skutečných os.
 * Vstupy: oModel, oCamera, oOptions (object), nPage, nWidth, nHeight, nLane (number).
 * Výstup: string – sloupce nebo skutečná spojitá plocha, volitelné řezy X/Y a označené mezery.
 */
function archiveSpatialSvg(oModel,oCamera,nPage,nWidth,nHeight,nLane=0,oOptions={}) {
    const oPage=oOptions.pageData||archiveSpatialPage(oModel,nPage,nLane,Boolean(oOptions.smooth));
    const aRows=oPage.rows,oLane=oModel.lanes[nLane],nRows=aRows.length,nColumns=oModel.columns;
    if(!nRows||!oLane) return '';
    const bSurface=oOptions.shape==='surface';
    const bWalls=nWidth>=620&&(oOptions.showX||oOptions.showY);
    const nHalfX=1.5,nHalfY=Math.max(.85,Math.min(2.35,.95+Math.log2(Math.max(1,nRows/12))*.36)),nStep=2*nHalfX/nColumns,nRowStep=2*nHalfY/nRows;
    const nMin=bSurface||oOptions.smooth?oPage.min:oLane.min;
    const nMax=bSurface||oOptions.smooth?oPage.max:oLane.max;
    const nRange=nMax-nMin||1;
    const fnZ=nValue=>1.35*nValue/nRange;
    const nZero=fnZ(0);
    const nWallX=(Math.sin(oCamera.yaw)>0?-1:1)*(nHalfX+.16);
    const nWallY=(Math.cos(oCamera.yaw)>0?-1:1)*(nHalfY+.16);
    const aBounds=[];
    const aXs=[-nHalfX,nHalfX],aYs=[-nHalfY,nHalfY];
    if(bWalls&&oOptions.showY) aXs.push(nWallX);
    if(bWalls&&oOptions.showX) aYs.push(nWallY);
    for(const nX of aXs) for(const nY of aYs) for(const nZ of [fnZ(nMin),fnZ(nMax)]) aBounds.push(archiveSpatialProject(nX,nY,nZ,oCamera));
    const nXMin=Math.min(...aBounds.map(oP=>oP.x)),nXMax=Math.max(...aBounds.map(oP=>oP.x));
    const nYMin=Math.min(...aBounds.map(oP=>oP.y)),nYMax=Math.max(...aBounds.map(oP=>oP.y));
    const nMarginX=nWidth<480?96:146;
    const nScale=Math.min((nWidth-nMarginX)/(nXMax-nXMin||1),(nHeight-74)/(nYMax-nYMin||1))*oCamera.zoom;
    const fnProject=(nX,nY,nZ)=>{
        const oP=archiveSpatialProject(nX,nY,nZ,oCamera);
        return {x:nWidth/2+(oP.x-(nXMax+nXMin)/2)*nScale,y:nHeight/2+(oP.y-(nYMax+nYMin)/2)*nScale,depth:oP.depth};
    };
    const fnPoint=oP=>oP.x.toFixed(2)+','+oP.y.toFixed(2);
    const fnLine=(a,b,sClass='lm-energy-axis')=>'<line class="'+sClass+'" x1="'+a.x+'" y1="'+a.y+'" x2="'+b.x+'" y2="'+b.y+'"/>';
    const fnText=(oP,sText,sAnchor='middle',nDy=0)=>'<text x="'+oP.x+'" y="'+(oP.y+nDy)+'" text-anchor="'+sAnchor+'">'+esc(sText)+'</text>';
    const fnPoly=(aVertices,sClass,sFill='')=>'<polygon class="'+sClass+'" '+(sFill?'fill="'+sFill+'" ':'')+'points="'+aVertices.map(fnPoint).join(' ')+'"/>';
    const fnDepth=aVertices=>aVertices.reduce((nSum,oP)=>nSum+oP.depth,0)/aVertices.length;
    const fnSample=oSample=>fnProject(-nHalfX+oSample.x*nStep,-nHalfY+(oSample.row+.5)*nRowStep,fnZ(oSample.value));
    const fnPolyline=(aPoints,sClass)=>'<polyline class="'+sClass+'" points="'+aPoints.map(fnPoint).join(' ')+'"/>';
    const fnCircle=(oPoint,nRadius,sClass)=>'<circle class="'+sClass+'" cx="'+oPoint.x+'" cy="'+oPoint.y+'" r="'+nRadius+'"/>';
    const aBase=[],aFaces=[],aLabels=[],aWalls=[],aTraces=[],aZTraces=[];
    const nLevel=Math.max(nMin,Math.min(nMax,Number.isFinite(oOptions.level)?oOptions.level:0));
    const aTriangles=bSurface?(oPage.triangles??=archiveSpatialTriangles(oPage,nColumns)):[];
    if(oOptions.showZ) {
        const nZ=fnZ(nLevel);
        aBase.push(fnPoly([fnProject(-nHalfX,-nHalfY,nZ),fnProject(nHalfX,-nHalfY,nZ),fnProject(nHalfX,nHalfY,nZ),fnProject(-nHalfX,nHalfY,nZ)],'lm-spatial-z-plane'));
        for(const [oA,oB] of archiveSpatialContour(aTriangles,nLevel)) aZTraces.push(fnPolyline([fnSample({...oA,value:nLevel}),fnSample({...oB,value:nLevel})],'lm-spatial-slice-z'));
        aLabels.push('<g class="lm-spatial-slice-z">'+fnText({x:12,y:18},t(APP,'Z section')+' · '+archiveNumber(nLevel,oModel.unit),'start')+'</g>');
    }
    // Mřížka nuly a oba časové směry jsou vždy na stejné skutečné úrovni Z.
    for(let nI=0;nI<=nColumns;nI++) {
        const nX=-nHalfX+nI*nStep;
        aBase.push(fnLine(fnProject(nX,-nHalfY,nZero),fnProject(nX,nHalfY,nZero)));
    }
    for(let nI=0;nI<=nRows;nI+=Math.max(1,Math.ceil(nRows/80))) {
        const nY=-nHalfY+nI*nRowStep;
        aBase.push(fnLine(fnProject(-nHalfX,nY,nZero),fnProject(nHalfX,nY,nZero)));
    }

    // Řezy podél obou os používají identickou Z stupnici a zůstávají oddělené při mezerách.
    for(const sAxis of ['x','y']) {
        const bX=sAxis==='x';
        if(!(bX?oOptions.showX:oOptions.showY)) continue;
        const nFixed=bX?oOptions.row:oOptions.column,nLength=bX?nColumns:nRows;
        const aRuns=archiveSpatialSlice(oPage,sAxis,nFixed,nLength);
        const sClass='lm-spatial-slice-'+sAxis;
        const fnWall=(nAlong,nZ)=>bX?fnProject(-nHalfX+nAlong*nStep,nWallY,nZ):fnProject(nWallX,-nHalfY+nAlong*nRowStep,nZ);
        if(bWalls) {
            const aWall=[fnWall(0,fnZ(nMin)),fnWall(nLength,fnZ(nMin)),fnWall(nLength,fnZ(nMax)),fnWall(0,fnZ(nMax))];
            aWalls.push(fnPoly(aWall,'lm-spatial-projection-wall'));
            for(let nI=0;nI<=4;nI++) {
                const nZ=fnZ(nMin+nRange*nI/4);
                aWalls.push(fnLine(fnWall(0,nZ),fnWall(nLength,nZ),'lm-spatial-projection-grid'));
            }
            const nGridEvery=Math.max(1,Math.ceil(nLength/12));
            for(let nI=0;nI<=nLength;nI+=nGridEvery) aWalls.push(fnLine(fnWall(nI,fnZ(nMin)),fnWall(nI,fnZ(nMax)),'lm-spatial-projection-grid'));
            const sLabel=(bX?'X · '+(aRows[nFixed]?.label||''):'Y · '+archiveSpatialColumnLabel(oModel,nFixed));
            aLabels.push('<g class="'+sClass+'">'+fnText(fnWall(nLength/2,fnZ(nMax)),sLabel,'middle',-9)+'</g>');
        }
        for(const aRun of aRuns) {
            if(bWalls) {
                const aWallPoints=aRun.map(oPoint=>fnWall(bX?oPoint.x:oPoint.row+.5,fnZ(oPoint.value)));
                aWalls.push(fnPolyline(aWallPoints,sClass)+aWallPoints.map(oPoint=>fnCircle(oPoint,1.8,sClass)).join(''));
            }
            const aTracePoints=aRun.map(fnSample);
            aTraces.push(fnPolyline(aTracePoints,sClass)+aTracePoints.map(oPoint=>fnCircle(oPoint,2.4,sClass)).join(''));
        }
    }

    const oScale=archiveEnergyScale(Math.max(Math.abs(nMin),Math.abs(nMax)),oModel.unit);
    const nEvery=oModel.time?Math.max(1,Math.ceil((nWidth<480?6:3)*60/oModel.stepMinutes)):
        Math.max(1,Math.ceil(nColumns/(nWidth<480?5:12)));
    const aXTicks=!oModel.time&&nWidth<480?new Set(Array.from({length:Math.min(5,nColumns)},(_,nI)=>
        Math.round(nI*(nColumns-1)/Math.max(1,Math.min(5,nColumns)-1)))):null;
    const nFrontY=Math.cos(oCamera.yaw)>0?nHalfY+.08:-nHalfY-.08;
    for(let nI=0;nI<(oModel.time?nColumns+1:nColumns);nI++) {
        if(aXTicks?!aXTicks.has(nI):nI%nEvery!==0&&nI!==(oModel.time?nColumns:nColumns-1)) continue;
        const nX=-nHalfX+(nI+(oModel.time?0:.5))*nStep;
        aLabels.push(fnText(fnProject(nX,nFrontY,fnZ(nMin)),archiveSpatialColumnLabel(oModel,nI),'middle',13));
    }
    const nRowLabels=Math.min(nRows,nWidth<480?4:Math.max(4,Math.min(20,Math.floor(nHeight*Math.sin(oCamera.pitch)/28))));
    const aRowTicks=new Set(Array.from({length:nRowLabels},(_,nI)=>Math.round(nI*(nRows-1)/Math.max(1,nRowLabels-1))));
    const nRightX=Math.cos(oCamera.yaw)>=0?nHalfX:-nHalfX;
    aRows.forEach((oRow,nI)=>{
        if(!aRowTicks.has(nI)) return;
        const oTick=fnProject(nRightX,-nHalfY+(nI+.5)*nRowStep,fnZ(nMin));
        const nLabelX=nWidth/2+(nXMax-nXMin)/2*nScale+7;
        aLabels.push(fnLine(oTick,{x:nLabelX-3,y:oTick.y}));
        aLabels.push(fnText({x:nLabelX,y:oTick.y},oRow.label,'start',4));
    });
    const nAxisX=Math.max(42,nWidth/2-(nXMax-nXMin)/2*nScale-13);
    const oHeightBase={x:nAxisX,y:nHeight/2+(fnZ(nMax)-fnZ(nMin))*Math.cos(oCamera.pitch)*nScale/2};
    const oHeightTop={x:nAxisX,y:nHeight-oHeightBase.y};
    aLabels.push(fnLine(oHeightBase,oHeightTop,'lm-energy-zero'));
    for(let nI=0;nI<=4;nI++) {
        const nValue=nMin+nRange*nI/4;
        const oTick={x:nAxisX,y:oHeightBase.y+(oHeightTop.y-oHeightBase.y)*nI/4};
        aLabels.push(fnText({...oTick,x:Math.max(45,oTick.x-5)},archiveScaledNumber(nValue,{...oScale,digits:2}),'end',-3));
    }
    aLabels.push(fnText(oHeightTop,'Z · '+oScale.unit,'middle',-15));

    // Titulek vždy uvádí původní měření, i když je geometrie volitelně vyhlazená.
    const fnPointGroup=(oSample,sTitle,sContent)=>'<g class="lm-spatial-point" data-flow-index="'+oLane.plotIndex+'" data-archive-index="'+oSample.index+'" '+
        (nRows*nColumns<=180||oSample.index===oOptions.selected?'tabindex="0" role="button" aria-label="'+esc(sTitle)+'"':'')+'><title>'+esc(sTitle)+'</title>'+sContent+'</g>';
    if(bSurface) {
        const mEdges=new Set(),mSurfacePoints=new Set();
        const fnEdgeKey=(oA,oB)=>Math.min(oA.index,oB.index)+':'+Math.max(oA.index,oB.index);
        for(const aSamples of aTriangles) {
            const aPoints=aSamples.map(fnSample);
            const nValue=aSamples.reduce((nSum,oSample)=>nSum+oSample.value,0)/3;
            aFaces.push({depth:fnDepth(aPoints),html:fnPoly(aPoints,'lm-spatial-mesh',archiveSpatialColor(nValue,nMin,nMax))});
            for(let nI=0;nI<3;nI++) {mEdges.add(fnEdgeKey(aSamples[nI],aSamples[(nI+1)%3]));mSurfacePoints.add(aSamples[nI].index);}
        }
        for(const oSample of oPage.samples) {
            if(oSample.occurrences===1) for(const [nDy,nDx] of [[0,1],[1,0]]) {
                const oOther=oPage.grid.get((oSample.row+nDy)+':'+(oSample.column+nDx));
                // Řídká data nebo jediný den tvoří spojité skutečné úseky, nikoli umělou výplň.
                if(!oOther||mEdges.has(fnEdgeKey(oSample,oOther))) continue;
                const aPoints=[fnSample(oSample),fnSample(oOther)];
                const sColor=archiveSpatialColor((oSample.value+oOther.value)/2,nMin,nMax);
                aFaces.push({depth:fnDepth(aPoints),html:'<polyline class="lm-spatial-mesh-edge" stroke="'+sColor+'" points="'+aPoints.map(fnPoint).join(' ')+'"/>'});
            }
            const oPoint=fnSample(oSample),sTitle=archiveSpatialDetail(oModel,oLane,oSample);
            // Osamocené měřené body mají vlastní malou vodorovnou buňku, ne vymyšlené okolní hodnoty.
            let sTile='';
            if(!mSurfacePoints.has(oSample.index)) {
                const nX=-nHalfX+oSample.x*nStep,nY=-nHalfY+(oSample.row+.5)*nRowStep,nZ=fnZ(oSample.value);
                const nDx=nStep*.34/oSample.occurrences,nDy=nRowStep*.34;
                const aTile=[fnProject(nX-nDx,nY-nDy,nZ),fnProject(nX+nDx,nY-nDy,nZ),fnProject(nX+nDx,nY+nDy,nZ),fnProject(nX-nDx,nY+nDy,nZ)];
                sTile=fnPoly(aTile,'lm-spatial-isolated-tile',archiveSpatialColor(oSample.value,nMin,nMax));
            }
            const bSelected=oSample.index===oOptions.selected;
            const sDot='<circle class="lm-spatial-dot'+(bSelected?' lm-spatial-dot-selected':'')+(oSample.smoothed?' lm-spatial-dot-smoothed':'')+'" cx="'+oPoint.x+'" cy="'+oPoint.y+'" r="'+(bSelected?4:2.4)+'" fill="'+archiveSpatialColor(oSample.value,nMin,nMax)+'"/>';
            aFaces.push({depth:oPoint.depth+.002,html:fnPointGroup(oSample,sTitle,sTile+sDot)});
        }
    } else for(const oSample of oPage.samples) {
        const nCellStep=nStep/oSample.occurrences;
        const nX0=-nHalfX+oSample.column*nStep+(oSample.occurrence+.10)*nCellStep,nX1=nX0+nCellStep*.80;
        const nY0=-nHalfY+(oSample.row+.10)*nRowStep,nY1=nY0+nRowStep*.80;
        let nPositive=0,nNegative=0;
        for(const oPart of oSample.parts) {
            const nValue=oSample.smoothed?oSample.value:oPart.value;
            const nBase=nValue>=0?nPositive:nNegative,nEnd=nBase+nValue;
            if(nValue>=0) nPositive=nEnd;else nNegative=nEnd;
            const aCorners=[[nX0,nY0],[nX1,nY0],[nX1,nY1],[nX0,nY1]];
            const aTop=aCorners.map(([x,y])=>fnProject(x,y,fnZ(nEnd)));
            if(oOptions.showZ&&nLevel>=Math.min(nBase,nEnd)&&nLevel<=Math.max(nBase,nEnd)) {
                const aCut=aCorners.map(([x,y])=>fnProject(x,y,fnZ(nLevel)));
                aZTraces.push(fnPoly(aCut,'lm-spatial-z-cut'));
            }
            const aBottom=aCorners.map(([x,y])=>fnProject(x,y,fnZ(nBase)));
            const sClass='lm-energy-'+oPart.source;
            const sTitle=archiveSpatialDetail(oModel,oLane,oSample,oPart);
            const aSides=[];
            if(nValue!==0) for(let nI=0;nI<4;nI++) {
                const nJ=(nI+1)%4;
                const aVertices=[aBottom[nI],aBottom[nJ],aTop[nJ],aTop[nI]];
                aSides.push({depth:fnDepth(aVertices),html:fnPoly(aVertices,sClass+' lm-spatial-curtain')});
            }
            const sFaces=aSides.sort((a,b)=>a.depth-b.depth).map(oFace=>oFace.html).join('')+
                fnPoly(aTop,sClass+' lm-energy-top lm-spatial-sample'+(oSample.index===oOptions.selected?' lm-spatial-selected':'')+(oSample.smoothed?' lm-spatial-smoothed':''));
            aFaces.push({depth:fnDepth(aTop),html:fnPointGroup(oSample,sTitle,sFaces)});
        }
    }
    return '<svg viewBox="0 0 '+nWidth+' '+nHeight+'" style="width:100%;height:'+nHeight+'px" aria-label="'+esc(t(APP,'3D in time'))+'">'+
        aWalls.join('')+aBase.join('')+aFaces.sort((a,b)=>a.depth-b.depth).map(oFace=>oFace.html).join('')+aTraces.join('')+aZTraces.join('')+aLabels.join('')+'</svg>';
}

//** -------------------------------------------------------------------
/**
 * Aktualizuje ovládací prvky 3D grafu bez ztráty fokusu nebo změny uživatelského období.
 * Vstupy: oState, oPage (object), nMin, nMax, nWidth (number).
 * Výstup: void – přepínače, výběr řezů, legendy a přehled vizuálních úprav.
 */
function archiveSpatialControls(oState,oPage,nMin,nMax,nWidth,oGraph) {
    const oModel=oState.model,oOptions=oState.options;
    const fnGet=sId=>archiveSpatialElement(oGraph,sId);
    for(const sShape of ['bars','surface']) {
        const oButton=fnGet('lm-spatial-shape-'+sShape);
        if(oButton) {
            const bActive=oOptions.shape===sShape;
            oButton.classList.toggle('active',bActive);
            oButton.setAttribute('aria-pressed',String(bActive));
        }
    }
    for(const [sId,bValue] of [['smooth',oOptions.smooth],['projection-x',oOptions.showX],['projection-y',oOptions.showY],['projection-z',oOptions.showZ]]) {
        const oInput=fnGet('lm-spatial-'+sId);
        if(oInput) oInput.checked=bValue;
    }
    for(const [sAxis,bVisible,aLabels,nSelected] of [
        ['x',oOptions.showX,oPage.rows.map(oRow=>oRow.label),oState.row],
        ['y',oOptions.showY,Array.from({length:oModel.columns},(_,nI)=>archiveSpatialColumnLabel(oModel,nI)),oState.column]
    ]) {
        const oLabel=fnGet('lm-spatial-select-'+sAxis),oSelect=fnGet('lm-spatial-'+sAxis),oSlider=fnGet('lm-spatial-range-'+sAxis);
        if(oLabel) oLabel.hidden=!bVisible;
        if(oSelect&&bVisible) {
            const sSignature=JSON.stringify(aLabels);
            if(oSelect.dataset.signature!==sSignature) {
                oSelect.innerHTML=aLabels.map((sLabel,nI)=>'<option value="'+nI+'">'+esc(sLabel)+'</option>').join('');
                oSelect.dataset.signature=sSignature;
            }
            oSelect.value=String(nSelected);
        }
        if(oSlider&&bVisible) {
            oSlider.max=String(Math.max(0,aLabels.length-1));
            oSlider.value=String(nSelected);
            oSlider.setAttribute('aria-valuetext',aLabels[nSelected]||'');
        }
    }
    const oLegend=fnGet('lm-spatial-height-legend'),oScale=archiveSpatialScale(nMin,nMax);
    if(oLegend) {
        oLegend.hidden=oOptions.shape!=='surface'&&!oOptions.showZ;
        const oTrack=fnGet('lm-spatial-height-track'),oSlider=fnGet('lm-spatial-range-z'),oZero=fnGet('lm-spatial-height-zero');
        if(oTrack) oTrack.style.background='linear-gradient(90deg, '+oScale.stops.map(oStop=>oStop.color+' '+oStop.offset+'%').join(',')+')';
        if(oZero) oZero.style.left=oScale.zero+'%';
        for(const [sId,nValue] of [['min',nMin],['max',nMax],['value',oState.level]]) {
            const oText=fnGet('lm-spatial-height-'+sId);
            if(oText) oText.textContent=archiveNumber(nValue,oModel.unit);
        }
        if(oSlider) {
            oSlider.value=String(Math.round((oState.level-nMin)/(nMax-nMin||1)*1000));
            oSlider.disabled=!oOptions.showZ;
            oSlider.setAttribute('aria-valuetext',archiveNumber(oState.level,oModel.unit));
        }
        const oLevel=fnGet('lm-spatial-height-value');
        if(oLevel) {
            oLevel.hidden=!oOptions.showZ&&!Number.isFinite(oState.hoverLevel);
            if(Number.isFinite(oState.hoverLevel)) oLevel.textContent=archiveNumber(oState.hoverLevel,oModel.unit);
        }
    }
    const oSource=fnGet('lm-archive-source-legend');
    if(oSource) oSource.hidden=oOptions.shape==='surface';
    const oStatus=fnGet('lm-spatial-smoothing-status');
    if(oStatus) {
        oStatus.hidden=!oOptions.smooth;
        oStatus.textContent=t(APP,'Smoothed points in selected period')+': '+oPage.changed+' · '+t(APP,'Display only; measured data and totals are unchanged.');
    }
    const oPreview=fnGet('lm-spatial-slice-previews');
    if(oPreview) {
        oPreview.hidden=!(oOptions.showX||oOptions.showY)||nWidth>=620;
        if(!oPreview.hidden) {
            const oPlotOptions={...oOptions,row:oState.row,column:oState.column};
            const sSignature=[oState.pageCache.key,oState.row,oState.column,oOptions.showX,oOptions.showY,oOptions.shape].join(':');
            if(oPreview.dataset.signature!==sSignature) {
                oPreview.innerHTML=(oOptions.showX?archiveSpatialSliceSvg(oModel,oPage,oPlotOptions,'x',nMin,nMax):'')+
                    (oOptions.showY?archiveSpatialSliceSvg(oModel,oPage,oPlotOptions,'y',nMin,nMax):'');
                oPreview.dataset.signature=sSignature;
            }
        }
    }
}


//** -------------------------------------------------------------------
/**
 * Sestaví kompaktní přepínače zobrazení a nezávislé výběry průmětů.
 * Vstupy: žádné; stav doplní archiveSpatialControls.
 * Výstup: string – přístupné ovládací prvky s popisky a českými překlady.
 */
function archiveSpatialToolbar() {
    return '<div class="lm-spatial-display-controls"><div class="lm-spatial-shapes" role="group" aria-label="'+esc(t(APP,'3D display'))+'">'+
        '<button type="button" id="lm-spatial-shape-bars" data-spatial-action="shape-bars" aria-pressed="false">'+esc(t(APP,'Columns'))+'</button>'+
        '<button type="button" id="lm-spatial-shape-surface" data-spatial-action="shape-surface" aria-pressed="false">'+esc(t(APP,'Connected surface'))+'</button></div>'+
        '<label class="lm-spatial-check"><input type="checkbox" id="lm-spatial-smooth"> '+esc(t(APP,'Smooth extreme peaks'))+'</label>'+
        '<div class="lm-spatial-projection-controls">'+
        '<div class="lm-spatial-projection-option"><label class="lm-spatial-check lm-spatial-x-label"><input type="checkbox" id="lm-spatial-projection-x"> '+esc(t(APP,'X section'))+'</label>'+
        '<div id="lm-spatial-select-x" class="lm-spatial-section-select" hidden><input type="range" min="0" max="0" id="lm-spatial-range-x" aria-label="'+esc(t(APP,'Row for X section'))+'"><select id="lm-spatial-x" aria-label="'+esc(t(APP,'Row for X section'))+'"></select></div></div>'+
        '<div class="lm-spatial-projection-option"><label class="lm-spatial-check lm-spatial-y-label"><input type="checkbox" id="lm-spatial-projection-y"> '+esc(t(APP,'Y section'))+'</label>'+
        '<div id="lm-spatial-select-y" class="lm-spatial-section-select" hidden><input type="range" min="0" max="0" id="lm-spatial-range-y" aria-label="'+esc(t(APP,'Column for Y section'))+'"><select id="lm-spatial-y" aria-label="'+esc(t(APP,'Column for Y section'))+'"></select></div></div>'+
        '<label class="lm-spatial-check lm-spatial-z-label"><input type="checkbox" id="lm-spatial-projection-z"> '+esc(t(APP,'Z section'))+'</label></div></div>'+
        '<div id="lm-spatial-height-legend" class="lm-spatial-height-legend" hidden><span>'+esc(t(APP,'Color by displayed height'))+'</span>'+
        '<strong id="lm-spatial-height-min"></strong><div class="lm-spatial-height-scale"><div id="lm-spatial-height-track" class="lm-spatial-height-track"></div>'+
        '<span id="lm-spatial-height-zero" class="lm-spatial-height-zero" aria-label="'+esc(t(APP,'Zero level'))+'">0</span>'+
        '<input type="range" min="0" max="1000" step="1" id="lm-spatial-range-z" aria-label="'+esc(t(APP,'Z section'))+'"></div>'+
        '<strong id="lm-spatial-height-max"></strong><output id="lm-spatial-height-value" class="lm-spatial-z-label" hidden></output></div>'+
        '<p id="lm-spatial-smoothing-status" class="lm-help lm-spatial-smoothing-status" hidden aria-live="polite"></p>';
}


 //** -------------------------------------------------------------------
/**
 * Vyhledá prvek v dokumentu konkrétního grafu, nikoli v jiném okně.
 * Vstupy: oGraph (object), sId (string).
 * Výstup: HTMLElement|null – místní ovládání nebo hlavní původní prvek.
 */
function archiveSpatialElement(oGraph,sId) {
    return oGraph?.querySelector?.('#'+sId)||(oGraph=== $('lm-archive-graph')?$(sId):null);
}


//** -------------------------------------------------------------------
/**
 * Překreslí prostorový graf po změně kamery nebo stránky časové osy.
 * Vstupy: žádné; lokální model a ovládání uložené v archiveRenderSpatial.state.
 * Výstup: void.
 */
function archiveDrawSpatial(oGraph=$('lm-archive-graph'),oState=archiveRenderSpatial.state) {
    const oScene=archiveSpatialElement(oGraph,'lm-archive-spatial-scene');
    if(!oState||!oScene||(!oState.external&&sArchiveKind!=='spatial')) return;
    const nWidth=Math.max(240,oScene.clientWidth||800);
    const nHeight=oState.external?Math.max(320,oGraph.ownerDocument.defaultView.innerHeight-oScene.getBoundingClientRect().top-54):
        Math.max(350,Math.min(940,Math.round(nWidth*.64)));
    const sCacheKey=[oState.lane,oState.options.smooth].join(':');
    if(oState.pageCache?.key!==sCacheKey) oState.pageCache={key:sCacheKey,data:archiveSpatialPage(oState.model,0,oState.lane,oState.options.smooth)};
    const oPage=oState.pageCache.data,oLane=oState.model.lanes[oState.lane];
    if(!Number.isInteger(oState.row)) oState.row=oPage.samples[0]?.row||0;
    if(!Number.isInteger(oState.column)) oState.column=oPage.samples[0]?.column||0;
    oState.row=Math.max(0,Math.min(oPage.rows.length-1,oState.row));
    oState.column=Math.max(0,Math.min(oState.model.columns-1,oState.column));
    if(!oPage.index.has(oState.selected)) oState.selected=null;
    const bPageScale=oState.options.shape==='surface'||oState.options.smooth;
    const nMin=bPageScale?oPage.min:oLane.min,nMax=bPageScale?oPage.max:oLane.max;
    if(!Number.isFinite(oState.level)) oState.level=0;
    oState.level=Math.max(nMin,Math.min(nMax,oState.level));
    oState.min=nMin;oState.max=nMax;
    const bHover=Number.isFinite(oState.hoverLevel);
    const oOptions={...oState.options,showZ:oState.options.showZ||bHover,row:oState.row,column:oState.column,level:bHover?oState.hoverLevel:oState.level,selected:oState.selected,pageData:oPage};
    const sScene=archiveSpatialSvg(oState.model,oState.camera,0,nWidth,nHeight,oState.lane,oOptions);
    if(oScene._lmSpatialHtml!==sScene||!oScene.firstChild) {oScene.innerHTML=sScene;oScene._lmSpatialHtml=sScene;}
    archiveSpatialControls(oState,oPage,nMin,nMax,nWidth,oGraph);
    const oRange=archiveSpatialElement(oGraph,'lm-archive-spatial-page');
    if(oRange) oRange.textContent=archiveRangeLabel(oState.model.rows[0]?.period,oState.model.rows.at(-1)?.period)+' · '+t(APP,'Rows')+': '+oState.model.rows.length;
    const oAxis=archiveSpatialElement(oGraph,'lm-archive-spatial-z');
    if(oAxis) oAxis.textContent='Z · '+oLane.title;
}


//** -------------------------------------------------------------------
/**
 * Zpřístupní rotovatelný graf a zachová jeho kameru při běžné obnově dat.
 * Vstupy: oGraph (object), aPlots (array), sNote (string), oRemote (object|null) – volitelná hodinová stránka.
 * Výstup: void – výběr řady, kalendářní osy a ovládání.
 */
function archiveRenderSpatial(oGraph,aPlots,sNote='',aCalendarDays=[],bQuiet=false) {
    const oModel=archiveSpatialModel(aPlots,aCalendarDays);
    if(!oModel.rows.length||!oModel.lanes.length) {
        oGraph.textContent=t(APP,'No historical data have been stored yet.');
        return;
    }
    const sSignature=JSON.stringify([oModel.rows[0]?.period,oModel.rows.at(-1)?.period,oModel.periods.length,oModel.lanes.map(oLane=>oLane.title)]);
    const oOld=archiveRenderSpatial.state,bSame=oOld?.signature===sSignature;
    const bKeep=bSame||Boolean(bQuiet&&oOld&&oOld.model.xLabel===oModel.xLabel&&oOld.model.yLabel===oModel.yLabel);
    const oCamera=bKeep?oOld.camera:{yaw:-.48,pitch:.72,zoom:1};
    const nFirst=oModel.lanes.findIndex(oLane=>oLane.points.some(aParts=>aParts.length));
    const sLane=bKeep?oOld.model.lanes[oOld.lane]?.title:null;
    const nPrevious=oModel.lanes.findIndex(oLane=>oLane.title===sLane);
    const nLane=nPrevious>=0?nPrevious:Math.max(0,nFirst);
    const oOptions=archiveSpatialPreferences.current??=archiveSpatialPreferences();
    const oState={signature:sSignature,model:oModel,camera:oCamera,lane:nLane,note:sNote,options:oOptions,
        row:bKeep?Math.max(0,oModel.rows.findIndex(oRow=>oRow.period===oOld.model.rows[oOld.row]?.period)):null,
        column:bKeep?oOld.column:null,level:bKeep?oOld.level:null,selected:bKeep&&oOld.selected!==null?oModel.periods.indexOf(oOld.model.periods[oOld.selected]):null};
    archiveRenderSpatial.state=oState;
    const bReuse=bQuiet&&oOld&&oGraph.querySelector?.('#lm-archive-spatial-scene')&&oOld.note===sNote&&
        (nFirst>=0)===oOld.model.lanes.some(oLane=>oLane.points.some(aParts=>aParts.length))&&
        oOld.model.xLabel===oModel.xLabel&&oOld.model.yLabel===oModel.yLabel&&
        JSON.stringify(oOld.model.lanes.map(oLane=>oLane.title))===JSON.stringify(oModel.lanes.map(oLane=>oLane.title));
    if(!bReuse) archiveSpatialMarkup(oGraph,oState);
    else {const oSelect=archiveSpatialElement(oGraph,'lm-archive-spatial-series');if(oSelect)oSelect.value=String(nLane);}
    archiveDrawSpatial(oGraph,oState);
}


//** -------------------------------------------------------------------
/**
 * Sestaví stejnou sadu nástrojů v hlavním i samostatném okně.
 * Vstupy: oGraph (object), oState (object) – data, kamera, volby.
 * Výstup: void – přístupné ovládání bez omezení rozsahu.
 */
function archiveSpatialMarkup(oGraph,oState) {
    const oModel=oState.model,nLane=oState.lane;
    oGraph.innerHTML='<div class="lm-spatial-tools"><strong id="lm-archive-spatial-page"></strong>'+
        '<div class="lm-spatial-camera"><button type="button" data-spatial-action="out" aria-label="'+esc(t(APP,'Zoom out'))+'">−</button><button type="button" data-spatial-action="in" aria-label="'+esc(t(APP,'Zoom in'))+'">+</button><button type="button" data-spatial-action="reset" aria-label="'+esc(t(APP,'Home view'))+'">⌂</button></div>'+
        '<div class="lm-spatial-export-tools">'+
        (!oState.external?'<button type="button" data-spatial-action="external">'+esc(t(APP,'Open in new window'))+' ↗</button>':'')+
        '<button type="button" data-spatial-action="copy">'+esc(t(APP,'Copy image'))+'</button>'+
        '<button type="button" data-spatial-action="png">PNG ↓</button><button type="button" data-spatial-action="svg">SVG ↓</button></div></div>'+
        (oModel.lanes.length>1?'<label class="lm-spatial-series">'+esc(t(APP,'Energy metric'))+' <select id="lm-archive-spatial-series">'+oModel.lanes.map((oLane,nIndex)=>'<option value="'+nIndex+'"'+(nIndex===nLane?' selected':'')+'>'+esc(oLane.title)+'</option>').join('')+'</select></label>':'')+
        '<div class="lm-spatial-axes"><strong>X · '+esc(oModel.xLabel)+'</strong><strong>Y · '+esc(oModel.yLabel)+'</strong><strong id="lm-archive-spatial-z">Z · '+esc(oModel.lanes[nLane].title)+'</strong></div>'+
        (oState.external?'<div id="lm-archive-source-legend" class="lm-archive-colors"><span><i class="egd"></i>EG.D</span><span><i class="vrm"></i>VRM</span><span><i class="linea"></i>NR / LINEA</span><span><i class="mixed"></i>'+esc(t(APP,'Total'))+' / '+esc(t(APP,'Difference'))+'</span></div>':'')+
        archiveSpatialToolbar()+
        (oState.note?'<p class="lm-help">'+esc(oState.note)+'</p>':'')+
        (!oModel.lanes.some(oLane=>oLane.points.some(aParts=>aParts.length))?'<p class="lm-help">'+esc(t(APP,'No measured values in selected period.'))+'</p>':'')+
        '<p id="lm-spatial-export-status" class="lm-help" role="status" hidden></p>'+
        '<div class="lm-archive-spatial-scene" id="lm-archive-spatial-scene" tabindex="0" aria-label="'+esc(t(APP,'3D in time'))+'"></div>'+
        '<div id="lm-spatial-slice-previews" class="lm-spatial-slice-previews" hidden></div>'+
        (oState.external?'<p id="lm-archive-graph-detail" class="lm-help"></p>':'')+
        (oModel.unit==='CZK/kWh'?'<p class="lm-help">'+esc(t(APP,'Stored hourly prices; a quarter-hour view does not imply separate quarter-hour price measurements.'))+'</p>':'')+
        '<p class="lm-help">'+esc(t(APP,'Drag to rotate. Use the buttons to zoom and reset.'))+' '+esc(t(APP,'Select a point or choose the X and Y sections. Missing measurements remain gaps.'))+'</p>';
}


//** -------------------------------------------------------------------
/**
 * Vypíše stav akce do příslušného okna, včetně chyb oprávnění schránky.
 * Vstupy: oGraph (object), sMessage (string).
 * Výstup: void – přístupné potvrzení skutečného výsledku.
 */
function archiveSpatialStatus(oGraph,sMessage) {
    const oStatus=archiveSpatialElement(oGraph,'lm-spatial-export-status');
    if(oStatus) {oStatus.hidden=!sMessage;oStatus.textContent=sMessage;}
}


//** -------------------------------------------------------------------
/**
 * Převezme aktuální barvy motivu a sestaví samostatná výchozí pravidla geometrie.
 * Vstupy: oGraph (object) – graf v hlavním nebo samostatném okně.
 * Výstup: object – konkrétní barvy a CSS nezávislé na dokumentu Nextcloudu.
 */
function archiveSpatialPaint(oGraph) {
    const oStyle=oGraph.ownerDocument.defaultView.getComputedStyle(oGraph);
    const fnColor=(sKey,sDefault)=>{
        const sValue=oStyle.getPropertyValue(sKey).trim();
        return /^(#[0-9a-f]{3,8}|rgba?\([\d.,% /]+\)|hsla?\([\d.,% /]+\))$/i.test(sValue)?sValue:sDefault;
    };
    const sBg=fnColor('--color-main-background','#171717'),sText=fnColor('--color-main-text','#eeeeee');
    const sMuted=fnColor('--color-text-maxcontrast','#aaaaaa'),sBorder=fnColor('--color-border','#3c3c3c');
    const sAccent=fnColor('--color-primary-element','#0086dc'),sHover=fnColor('--color-background-hover','#282828');
    const sCss='svg text{fill:'+sMuted+';font:12px sans-serif}.lm-energy-axis{stroke:'+sBorder+';stroke-width:1}.lm-energy-zero{stroke:'+sText+';stroke-width:1;opacity:.8}'+
        '.lm-energy-egd{fill:#238a57}.lm-energy-vrm{fill:#d97706}.lm-energy-linea{fill:'+sAccent+'}.lm-energy-mixed{fill:#8668ba}'+
        '.lm-spatial-curtain{opacity:.5;stroke:'+sBg+';stroke-width:.45}.lm-spatial-sample{stroke:'+sBg+';stroke-width:.7}.lm-energy-top{fill-opacity:.95}'+
        '.lm-spatial-isolated-tile{stroke:rgba(255,255,255,.35);stroke-width:.7}.lm-spatial-mesh{stroke:rgba(15,23,39,.32);stroke-width:.45;pointer-events:none}.lm-spatial-mesh-edge{fill:none;stroke-width:1.6;stroke-linecap:round;pointer-events:none}.lm-spatial-dot{stroke:rgba(255,255,255,.55);stroke-width:.45}'+
        '.lm-spatial-dot-selected,.lm-spatial-selected,.lm-spatial-point:hover .lm-spatial-dot{stroke:'+sText+';stroke-width:1.8}.lm-spatial-dot-smoothed,.lm-spatial-smoothed{stroke:#f7eb9b;stroke-width:1.25;stroke-dasharray:2 1}'+
        '.lm-spatial-projection-wall{fill:'+sHover+';fill-opacity:.6;stroke:'+sMuted+';stroke-opacity:.5;stroke-width:.75;pointer-events:none}.lm-spatial-projection-grid{stroke:'+sMuted+';stroke-opacity:.3;stroke-width:.55;pointer-events:none}'+
        'polyline.lm-spatial-slice-x,polyline.lm-spatial-slice-y,polyline.lm-spatial-slice-z{fill:none;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}'+
        'circle.lm-spatial-slice-x,circle.lm-spatial-slice-y{stroke:'+sBg+';stroke-width:.45;pointer-events:none}'+
        [['x','#e4b83a'],['y','#37c4d7'],['z','#c995ff']].map(([sAxis,sColor])=>'polyline.lm-spatial-slice-'+sAxis+'{stroke:'+sColor+'}circle.lm-spatial-slice-'+sAxis+',g.lm-spatial-slice-'+sAxis+' text{fill:'+sColor+';font-weight:600}').join('')+
        '.lm-spatial-z-plane{fill:#c995ff;fill-opacity:.10;stroke:#c995ff;stroke-opacity:.65;stroke-dasharray:5 4;pointer-events:none}.lm-spatial-z-cut{fill:#c995ff;fill-opacity:.24;stroke:#c995ff;stroke-width:1.3;pointer-events:none}';
    return {bg:sBg,text:sText,muted:sMuted,border:sBorder,accent:sAccent,hover:sHover,css:sCss};
}


//** -------------------------------------------------------------------
/**
 * Otevře nezávislé samostatné okno se stejným rendererem a kopií aktuálního pohledu.
 * Vstupy: oGraph (object), oState (object) – aktuální model a ovládání.
 * Výstup: void – samostatný plnohodnotný graf, bez kopírování osobních údajů do URL.
 */
function archiveOpenSpatialWindow(oGraph,oState) {
    const oParent=oGraph.ownerDocument.defaultView;
    let oWindow;
    try {
        archiveOpenSpatialWindow.current?.close();
        oWindow=oParent.open('','_blank','popup,width='+Math.max(800,oParent.screen.availWidth-100)+
            ',height='+Math.max(620,oParent.screen.availHeight-100)+',resizable=yes,scrollbars=yes');
        if(!oWindow) throw new Error('popup');
        archiveOpenSpatialWindow.current=oWindow;
        const oDoc=oWindow.document,oPaint=archiveSpatialPaint(oGraph);
        oDoc.title='GridSight · '+t(APP,'3D in time');
        oDoc.documentElement.lang=document.documentElement.lang||'en';
        const oMeta=oDoc.createElement('meta');
        oMeta.name='viewport';oMeta.content='width=device-width, initial-scale=1';
        oDoc.head.append(oMeta);
        // Použije vlastní aplikační CSS z autentizované stránky; záložní pravidla fungují i bez motivu.
        for(const oSheet of document.querySelectorAll('link[rel="stylesheet"]')) if(oSheet.href.includes('hc_gridsight')) {
            const oLink=oDoc.createElement('link');oLink.rel='stylesheet';oLink.href=oSheet.href;oDoc.head.append(oLink);
        }
        const oStyle=oDoc.createElement('style');
        oStyle.textContent=':root{color-scheme:'+((oParent.getComputedStyle(oGraph).colorScheme||'').includes('dark')?'dark':'normal')+
            ';--color-main-background:'+oPaint.bg+';--color-main-text:'+oPaint.text+';--color-text-maxcontrast:'+oPaint.muted+
            ';--color-border:'+oPaint.border+';--color-primary-element:'+oPaint.accent+';--color-primary-element-light:'+oPaint.hover+';--color-background-hover:'+oPaint.hover+'}'+
            '*{box-sizing:border-box}body{margin:0;padding:12px;background:'+oPaint.bg+';color:'+oPaint.text+';font:14px system-ui,sans-serif}'+
            '#linea-monitor.lm-spatial-window{display:block;width:100%;height:auto;min-height:0;max-width:none;overflow:visible;margin:0;padding:0;position:static}'+
            '.lm-spatial-window [hidden]{display:none!important}.lm-spatial-window button,.lm-spatial-window select{font:inherit;color:inherit;min-height:34px;background:'+oPaint.hover+';border:1px solid '+oPaint.border+';padding:6px 10px;border-radius:6px;cursor:pointer}'+
            '.lm-spatial-window button.active{border-color:'+oPaint.accent+';font-weight:700;color:'+oPaint.accent+'}.lm-spatial-window input{accent-color:'+oPaint.accent+'}'+
            '.lm-spatial-window .lm-spatial-tools,.lm-spatial-window .lm-spatial-camera,.lm-spatial-window .lm-spatial-export-tools,.lm-spatial-window .lm-spatial-display-controls,.lm-spatial-window .lm-spatial-shapes,.lm-spatial-window .lm-spatial-projection-controls,.lm-spatial-window .lm-spatial-projection-option,.lm-spatial-window .lm-spatial-section-select,.lm-spatial-window .lm-spatial-axes,.lm-spatial-window .lm-spatial-height-legend{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:5px 0}'+
            '.lm-spatial-window .lm-spatial-camera{margin-left:auto}.lm-spatial-window .lm-spatial-section-select{min-width:0}.lm-spatial-window .lm-spatial-height-scale{position:relative;width:min(240px,48vw);height:32px}.lm-spatial-window .lm-spatial-height-track{position:absolute;inset:9px 0 auto;height:10px;border-radius:4px}.lm-spatial-window .lm-spatial-height-zero{position:absolute;top:17px;font-size:11px;transform:translateX(-50%);color:'+oPaint.text+'}.lm-spatial-window .lm-spatial-height-zero:before{content:"";position:absolute;left:50%;height:13px;width:2px;bottom:100%;background:'+oPaint.text+'}.lm-spatial-window #lm-spatial-range-z{position:absolute;inset:0;width:100%;margin:0;background:transparent;appearance:none;height:27px}.lm-spatial-window #lm-spatial-range-z:disabled{opacity:0}.lm-spatial-window #lm-spatial-range-z::-webkit-slider-thumb{appearance:none;width:12px;height:20px;border:2px solid '+oPaint.text+';background:#c995ff;border-radius:4px}.lm-spatial-window #lm-spatial-range-z::-moz-range-thumb{width:12px;height:20px;border:2px solid '+oPaint.text+';background:#c995ff;border-radius:4px}'+
            '.lm-spatial-window .lm-archive-spatial-scene{touch-action:none;cursor:grab;overflow:hidden}.lm-spatial-window .lm-archive-graph svg{display:block;width:100%;min-height:0}.lm-spatial-window .lm-help{font-size:12px;color:'+oPaint.muted+';margin:4px 0}.lm-spatial-window .lm-spatial-slice-previews{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px}.lm-spatial-window .lm-archive-colors{display:flex;gap:10px;flex-wrap:wrap;font-size:12px}.lm-spatial-window .lm-archive-colors i{display:inline-block;width:10px;height:10px;margin-right:4px}.lm-spatial-window i.egd{background:#238a57}.lm-spatial-window i.vrm{background:#d97706}.lm-spatial-window i.linea{background:'+oPaint.accent+'}.lm-spatial-window i.mixed{background:#8668ba}'+oPaint.css;
        oDoc.head.append(oStyle);
        const oRoot=oDoc.createElement('main');oRoot.id='linea-monitor';oRoot.className='lm-spatial-window';
        const oLocalGraph=oDoc.createElement('div');oLocalGraph.className='lm-archive-graph';
        oRoot.append(oLocalGraph);oDoc.body.replaceChildren(oRoot);
        const oLocal={...oState,camera:{...oState.camera},options:{...oState.options},pageCache:null,external:true};
        archiveSpatialMarkup(oLocalGraph,oLocal);
        initializeArchiveSpatial(oLocalGraph,{},oLocal);
        const fnResize=()=>archiveDrawSpatial(oLocalGraph,oLocal);
        oWindow.addEventListener('resize',fnResize);
        fnResize();
        oWindow.focus();
        archiveSpatialStatus(oGraph,'');
    } catch(oError) {
        if(oWindow&&!oWindow.closed) oWindow.close();
        archiveSpatialStatus(oGraph,t(APP,'New window could not be opened. Check your popup permissions.'));
    }
}


//** -------------------------------------------------------------------
/**
 * Sestaví samostatný SVG snímek včetně období, jednotek, legendy a aktivních řezů.
 * Vstupy: oGraph (object), oState (object).
 * Výstup: object – SVG text, rozměry a název pro export.
 */
function archiveSpatialExportSvg(oGraph,oState) {
    const oPaint=archiveSpatialPaint(oGraph),oScene=archiveSpatialElement(oGraph,'lm-archive-spatial-scene');
    const nW=Math.max(1200,oScene.clientWidth),nH=Math.max(680,oScene.clientHeight),nTop=106;
    const oModel=oState.model,oPage=oState.pageCache.data,oLane=oModel.lanes[oState.lane];
    const nMin=oState.min,nMax=oState.max,oScale=archiveSpatialScale(nMin,nMax);
    const sTitle='GridSight · '+oLane.title;
    const sPeriod=archiveRangeLabel(oModel.rows[0]?.period,oModel.rows.at(-1)?.period);
    const sAxes='X · '+oModel.xLabel+' / Y · '+oModel.yLabel+' / Z · '+oModel.unit+
        (oState.options.showZ?' · '+t(APP,'Z section')+': '+archiveNumber(oState.level,oModel.unit):'')+
        (oState.options.smooth?' · '+t(APP,'Smooth extreme peaks')+' ('+oPage.changed+')':'');
    const sLegend=oState.options.shape==='surface'?'<defs><linearGradient id="height-scale">'+
        oScale.stops.map(oStop=>'<stop offset="'+oStop.offset+'%" stop-color="'+oStop.color+'"/>').join('')+'</linearGradient></defs>'+
        '<text x="20" y="86">'+esc(archiveNumber(nMin,oModel.unit))+'</text><rect x="145" y="76" width="260" height="9" rx="3" fill="url(#height-scale)"/>'+
        '<line x1="'+(145+oScale.zero*2.6)+'" x2="'+(145+oScale.zero*2.6)+'" y1="73" y2="91" stroke="'+oPaint.text+'"/><text x="'+(145+oScale.zero*2.6)+'" y="100" text-anchor="middle">0</text>'+
        '<text x="420" y="86">'+esc(archiveNumber(nMax,oModel.unit))+'</text>':
        [['#238a57','EG.D'],['#d97706','VRM'],[oPaint.accent,'NR / LINEA'],['#8668ba',t(APP,'Total')]].map(([sColor,sLabel],nI)=>
            '<rect x="'+(20+nI*115)+'" y="77" width="10" height="10" fill="'+sColor+'"/><text x="'+(35+nI*115)+'" y="86">'+esc(sLabel)+'</text>').join('');
    const sGraph=archiveSpatialSvg(oModel,oState.camera,0,nW,nH,oState.lane,{...oState.options,row:oState.row,column:oState.column,level:oState.level,selected:oState.selected,pageData:oPage});
    const sSvg='<svg xmlns="http://www.w3.org/2000/svg" width="'+nW+'" height="'+(nH+nTop)+'" viewBox="0 0 '+nW+' '+(nH+nTop)+'"><style>'+oPaint.css+' text{font:12px sans-serif;fill:'+oPaint.muted+'}</style>'+
        '<rect width="100%" height="100%" fill="'+oPaint.bg+'"/><text x="20" y="26" style="font-size:20px;font-weight:700;fill:'+oPaint.text+'">'+esc(sTitle)+'</text>'+
        '<text x="20" y="45">'+esc(sPeriod)+'</text><text x="20" y="63">'+esc(sAxes)+'</text>'+sLegend+
        '<g transform="translate(0 '+nTop+')">'+sGraph.replace(/style="width:100%;height:[^"]+"/,'width="'+nW+'" height="'+nH+'"')+'</g></svg>';
    return {svg:sSvg,width:nW,height:nH+nTop,name:'GridSight-3D-'+(oModel.rows[0]?.period||'history')+'-'+(oModel.rows.at(-1)?.period||'history')};
}


//** -------------------------------------------------------------------
/**
 * Převádí samostatný SVG snímek na PNG s vyšším rozlišením bez síťových zdrojů.
 * Vstupy: oWin (Window), oCapture (object).
 * Výstup: Promise<Blob> – neprůhledný PNG připravený ke stažení nebo vložení.
 */
async function archiveSpatialPng(oWin,oCapture) {
    const sUrl=oWin.URL.createObjectURL(new oWin.Blob([oCapture.svg],{type:'image/svg+xml;charset=utf-8'}));
    try {
        const oImage=new oWin.Image();
        await new Promise((fnResolve,fnReject)=>{oImage.onload=fnResolve;oImage.onerror=fnReject;oImage.src=sUrl;});
        const oCanvas=oWin.document.createElement('canvas'),nScale=Math.min(2,4096/Math.max(oCapture.width,oCapture.height));
        oCanvas.width=Math.round(oCapture.width*nScale);oCanvas.height=Math.round(oCapture.height*nScale);
        const oContext=oCanvas.getContext('2d');
        oContext.drawImage(oImage,0,0,oCanvas.width,oCanvas.height);
        return await new Promise((fnResolve,fnReject)=>oCanvas.toBlob(oBlob=>oBlob?fnResolve(oBlob):fnReject(new Error('PNG')),'image/png'));
    } finally {oWin.URL.revokeObjectURL(sUrl);}
}


//** -------------------------------------------------------------------
/**
 * Exportuje aktuální scénu do PNG, SVG nebo obrázek do systémové schránky.
 * Vstupy: oGraph (object), oState (object), sAction (string).
 * Výstup: Promise<void> – potvrzení až po úspěšném zápisu, případně vysvětlení omezení.
 */
async function archiveSpatialExport(oGraph,oState,sAction) {
    const oWin=oGraph.ownerDocument.defaultView;
    try {
        if(sAction==='copy'&&(!oWin.navigator.clipboard?.write||!oWin.ClipboardItem)) throw new Error('clipboard');
        const oCapture=archiveSpatialExportSvg(oGraph,oState);
        if(sAction==='copy') {
            // Promise uvnitř ClipboardItem zachovává uživatelskou aktivaci i při rasterizaci.
            await oWin.navigator.clipboard.write([new oWin.ClipboardItem({'image/png':archiveSpatialPng(oWin,oCapture)})]);
            archiveSpatialStatus(oGraph,t(APP,'Image copied to clipboard.'));
            return;
        }
        const oBlob=sAction==='svg'?new oWin.Blob([oCapture.svg],{type:'image/svg+xml;charset=utf-8'}):await archiveSpatialPng(oWin,oCapture);
        const sUrl=oWin.URL.createObjectURL(oBlob),oLink=oWin.document.createElement('a');
        oLink.href=sUrl;oLink.download=oCapture.name+'.'+sAction;oWin.document.body.append(oLink);oLink.click();oLink.remove();
        oWin.setTimeout(()=>oWin.URL.revokeObjectURL(sUrl),30000);
        archiveSpatialStatus(oGraph,t(APP,'Image export prepared.'));
    } catch(oError) {
        archiveSpatialStatus(oGraph,sAction==='copy'?t(APP,'Clipboard access failed. Save the PNG image instead.'):t(APP,'Image export failed.'));
    }
}


//** -------------------------------------------------------------------
/**
 * Připojí otáčení myší nebo dotykem, klávesnicí, přiblížení a posun stránky.
 * Vstupy: oGraph (object), oOptions (object) – kontext životního cyklu.
 * Výstup: void – interakce se skutečnou projekcí, nikoli CSS efektem.
 */
function initializeArchiveSpatial(oGraph,oOptions,oExternalState=null) {
    const fnState=()=>oExternalState||archiveRenderSpatial.state;
    const fnActive=()=>Boolean(oExternalState)||sArchiveKind==='spatial';
    const fnGet=sId=>archiveSpatialElement(oGraph,sId);
    const fnSave=()=>{if(!oExternalState) saveArchivePreferences();};
    const oWin=oGraph.ownerDocument?.defaultView||window;
    let oDrag=null,bSuppressClick=false,nFrame=0;
    const fnDraw=()=>{
        if(nFrame) return;
        nFrame=oWin.requestAnimationFrame(()=>{nFrame=0;archiveDrawSpatial(oGraph,fnState());});
    };
    const fnAction=sAction=>{
        if(!fnActive()) return;
        if(sAction==='retry'&&archiveRenderSpatialSelection.hourly) {
            const oSession=archiveRenderSpatialSelection.hourly;
            void archiveLoadSpatialHours(oGraph,oSession);
            return;
        }
        const oState=fnState();
        if(!oState) return;
        if(sAction==='external') {archiveOpenSpatialWindow(oGraph,oState);return;}
        if(['copy','png','svg'].includes(sAction)) {void archiveSpatialExport(oGraph,oState,sAction);return;}
        if(['shape-bars','shape-surface'].includes(sAction)) {
            oState.options.shape=sAction.slice(6);
            fnSave();
            archiveDrawSpatial(oGraph,oState);
            return;
        }
        const oCamera=oState.camera;
        if(sAction==='reset') Object.assign(oCamera,{yaw:-.48,pitch:.72,zoom:1});
        else if(sAction==='in'||sAction==='out') oCamera.zoom=Math.max(.55,Math.min(3,oCamera.zoom*(sAction==='in'?1.18:1/1.18)));
        fnDraw();
    };
    const fnSelect=(oTarget,bKeyboard=false)=>{
        const oState=fnState();
        if(!oState||!oTarget) return;
        const nIndex=Number(oTarget.dataset.archiveIndex),oSample=oState.pageCache?.data.index.get(nIndex);
        if(!oSample) return;
        oState.row=oSample.row;oState.column=oSample.column;oState.level=oSample.value;oState.selected=nIndex;
        const oDetail=fnGet('lm-archive-graph-detail');
        if(oDetail) oDetail.textContent=oTarget.querySelector('title')?.textContent||
            archiveSpatialDetail(oState.model,oState.model.lanes[oState.lane],oSample);
        archiveDrawSpatial(oGraph,oState);
        if(bKeyboard) fnGet('lm-archive-spatial-scene')?.querySelector('[data-archive-index="'+nIndex+'"][tabindex="0"]')?.focus();
    };
    oGraph.addEventListener('click',oEvent=>{
        if(bSuppressClick) {bSuppressClick=false;oEvent.stopImmediatePropagation();return;}
        const sAction=oEvent.target.closest('[data-spatial-action]')?.dataset.spatialAction;
        if(sAction) fnAction(sAction);
        else if(fnActive()) fnSelect(oEvent.target.closest('.lm-spatial-point'));
    },{...oOptions,capture:true});
    oGraph.addEventListener('change',oEvent=>{
        const oState=fnState();
        if(!oState||!fnActive()) return;
        switch(oEvent.target.id) {
            case 'lm-archive-spatial-series':
                oState.lane=Number(oEvent.target.value);oState.selected=null;break;
            case 'lm-spatial-smooth':
                oState.options.smooth=oEvent.target.checked;fnSave();break;
            case 'lm-spatial-projection-x':
                oState.options.showX=oEvent.target.checked;fnSave();break;
            case 'lm-spatial-projection-y':
                oState.options.showY=oEvent.target.checked;fnSave();break;
            case 'lm-spatial-x':
                oState.row=Number(oEvent.target.value);oState.selected=null;break;
            case 'lm-spatial-y':
                oState.column=Number(oEvent.target.value);oState.selected=null;break;
            case 'lm-spatial-projection-z':
                oState.options.showZ=oEvent.target.checked;oState.hoverLevel=null;fnSave();break;
            default:return;
        }
        archiveDrawSpatial(oGraph,oState);
    },oOptions);
    oGraph.addEventListener('input',oEvent=>{
        const oState=fnState();
        if(!oState||!fnActive()) return;
        const nValue=Number(oEvent.target.value);
        if(oEvent.target.id==='lm-spatial-range-x') oState.row=nValue;
        else if(oEvent.target.id==='lm-spatial-range-y') oState.column=nValue;
        else if(oEvent.target.id==='lm-spatial-range-z') oState.level=nValue/1000*(oState.max-oState.min)+oState.min;
        else return;
        oState.selected=null;
        fnDraw();
    },oOptions);
    const fnLevelFromPointer=oEvent=>{
        const oState=fnState(),oTrack=fnGet('lm-spatial-height-track');
        if(!oState||!oTrack) return null;
        const oRect=oTrack.getBoundingClientRect();
        const nRatio=Math.max(0,Math.min(1,(oEvent.clientX-oRect.left)/Math.max(1,oRect.width)));
        const nZero=-oState.min/(oState.max-oState.min||1);
        return Math.abs(nRatio-nZero)<.012?0:oState.min+nRatio*(oState.max-oState.min);
    };
    oGraph.addEventListener('pointermove',oEvent=>{
        if(!fnActive()||oEvent.pointerType!=='mouse'||!oEvent.target.closest('.lm-spatial-height-scale')) return;
        const oState=fnState(),nLevel=fnLevelFromPointer(oEvent);
        if(nLevel===null) return;
        if(oState.options.showZ) oState.level=nLevel;
        else oState.hoverLevel=nLevel;
        fnDraw();
    },oOptions);
    oGraph.addEventListener('pointerout',oEvent=>{
        const oTrack=oEvent.target.closest('.lm-spatial-height-scale'),oState=fnState();
        if(oTrack&&oState&&!oTrack.contains(oEvent.relatedTarget)&&Number.isFinite(oState.hoverLevel)) {oState.hoverLevel=null;fnDraw();}
    },oOptions);
    oGraph.addEventListener('pointerdown',oEvent=>{
        if(fnActive()&&oEvent.target.closest('.lm-spatial-height-scale')) {
            const oState=fnState(),nLevel=fnLevelFromPointer(oEvent);
            if(oState&&nLevel!==null&&!oState.options.showZ) {
                oState.level=nLevel;oState.hoverLevel=null;oState.options.showZ=true;fnSave();fnDraw();
            }
            return;
        }
        const oScene=oEvent.target.closest('.lm-archive-spatial-scene');
        bSuppressClick=false;
        if(!oScene||oEvent.button!==0) return;
        oDrag={scene:oScene,pointerId:oEvent.pointerId,x:oEvent.clientX,y:oEvent.clientY,moved:false};
    },oOptions);
    oGraph.addEventListener('pointermove',oEvent=>{
        if(!oDrag||oDrag.pointerId!==oEvent.pointerId||!fnState()) return;
        const nDx=oEvent.clientX-oDrag.x,nDy=oEvent.clientY-oDrag.y;
        if(!oDrag.moved&&Math.abs(nDx)+Math.abs(nDy)<4) return;
        if(!oDrag.moved) {oDrag.scene.setPointerCapture(oEvent.pointerId);oDrag.moved=true;}
        const oCamera=fnState().camera;
        oCamera.yaw+=nDx*.008;
        oCamera.pitch=Math.max(.18,Math.min(1.42,oCamera.pitch+nDy*.008*(bHistory3dInvert?-1:1)));
        oDrag.x=oEvent.clientX;oDrag.y=oEvent.clientY;
        fnDraw();
    },oOptions);
    const fnRelease=oEvent=>{
        if(oDrag?.pointerId!==oEvent.pointerId) return;
        bSuppressClick=oDrag.moved;
        oDrag=null;
    };
    oGraph.addEventListener('pointerup',fnRelease,oOptions);
    oGraph.addEventListener('pointercancel',fnRelease,oOptions);
    oGraph.addEventListener('wheel',oEvent=>{
        if(!oEvent.target.closest('.lm-archive-spatial-scene')) return;
        oEvent.preventDefault();fnAction(oEvent.deltaY<0?'in':'out');
    },{...oOptions,passive:false});
    oGraph.addEventListener('keydown',oEvent=>{
        if(!oEvent.target.closest('.lm-archive-spatial-scene')) return;
        const oCamera=fnState()?.camera;
        if(!oCamera) return;
        switch(oEvent.key) {
            case 'Enter': case ' ':
                if(oEvent.target.closest('.lm-spatial-point')) {
                    oEvent.preventDefault();oEvent.stopPropagation();fnSelect(oEvent.target.closest('.lm-spatial-point'),true);
                }
                return;
            case 'ArrowLeft': oCamera.yaw-=.12;break;
            case 'ArrowRight': oCamera.yaw+=.12;break;
            case 'ArrowUp': oCamera.pitch=Math.min(1.42,oCamera.pitch+.08);break;
            case 'ArrowDown': oCamera.pitch=Math.max(.18,oCamera.pitch-.08);break;
            case 'Home': fnAction('reset');break;
            case '+': fnAction('in');break;
            case '-': fnAction('out');break;
            default:return;
        }
        oEvent.preventDefault();fnDraw();
    },oOptions);
}


//** -------------------------------------------------------------------
/**
 * Aktualizuje pouze změněné uzly, zachová fokus, scroll a otevřené podrobnosti.
 * Vstupy: oElement (object), sHtml (string) – bezpečná šablona, bQuiet (boolean).
 * Výstup: void – bez odstranění okolní stránky; při ruční změně běžné vykreslení.
 */
function archiveUpdateMarkup(oElement,sHtml,bQuiet=false) {
    if(!oElement) return;
    if(oElement.innerHTML===sHtml) return;
    if(!bQuiet||!oElement.ownerDocument?.createElement) {oElement.innerHTML=sHtml;return;}
    const oTemplate=oElement.ownerDocument.createElement('template');
    oTemplate.innerHTML=sHtml;
    const fnPatch=(oParent,oNew)=>{
        const mRows=new Map(Array.from(oParent.children||[]).filter(oRow=>oRow.hasAttribute('data-period')).map(oRow=>[oRow.getAttribute('data-period'),oRow]));
        let oCurrent=oParent.firstChild;
        for(const oWanted of Array.from(oNew.childNodes)) {
            const sKey=oWanted.nodeType===1?oWanted.getAttribute('data-period'):null;
            if(sKey!==null&&mRows.has(sKey)&&mRows.get(sKey)!==oCurrent) {
                const oRow=mRows.get(sKey);oParent.insertBefore(oRow,oCurrent);oCurrent=oRow;
            }
            if(!oCurrent||oCurrent.nodeType!==oWanted.nodeType||oCurrent.nodeName!==oWanted.nodeName||
                sKey!==null&&oCurrent.getAttribute?.('data-period')!==sKey) {
                const oAdded=oWanted.cloneNode(true);
                if(sKey!==null) oParent.insertBefore(oAdded,oCurrent);
                else if(oCurrent) {const oNext=oCurrent.nextSibling;oCurrent.replaceWith(oAdded);oCurrent=oNext;continue;}
                else oParent.append(oAdded);
                if(sKey!==null) continue;
                oCurrent=null;continue;
            }
            if(oCurrent.nodeType===3||oCurrent.nodeType===8) {
                if(oCurrent.nodeValue!==oWanted.nodeValue) oCurrent.nodeValue=oWanted.nodeValue;
            } else if(oCurrent.nodeType===1&&!oCurrent.isEqualNode(oWanted)) {
                for(const oAttr of Array.from(oCurrent.attributes)) if(!oWanted.hasAttribute(oAttr.name)&&!(oCurrent.tagName==='DETAILS'&&oAttr.name==='open')) oCurrent.removeAttribute(oAttr.name);
                for(const oAttr of Array.from(oWanted.attributes)) if(oCurrent.getAttribute(oAttr.name)!==oAttr.value&&!(oCurrent.tagName==='DETAILS'&&oAttr.name==='open')) oCurrent.setAttribute(oAttr.name,oAttr.value);
                fnPatch(oCurrent,oWanted);
            }
            oCurrent=oCurrent.nextSibling;
        }
        while(oCurrent) {const oNext=oCurrent.nextSibling;oCurrent.remove();oCurrent=oNext;}
    };
    fnPatch(oElement,oTemplate.content);
}


//** -------------------------------------------------------------------
/**
 * Překreslí jediný společný graf ve zvoleném typu a prostorovém režimu.
 * Vstupy: žádné; sdílený model aArchiveDisplayPlots.
 * Výstup: void; vizuální režim nemění zdroj, období ani hodnoty.
 */
function renderArchivePlot(bQuiet=false) {
    if(!oArchiveData||!$('lm-archive-overview').open) return;
    const oGraph=$('lm-archive-graph');
    const bSpot=sArchiveMetric==='spot';
    const oPieButton=document.querySelector('[data-archive-kind="pies"]');
    if(oPieButton) {
        oPieButton.disabled=bSpot;
        oPieButton.title=bSpot?t(APP,'Prices cannot be shown as shares.'):'';
    }
    if(bSpot&&sArchiveKind==='pies') {
        sArchiveKind='lines';
        document.querySelectorAll('[data-archive-kind]').forEach(oButton=>{
            const bActive=oButton.dataset.archiveKind===sArchiveKind;
            oButton.classList.toggle('active',bActive);
            oButton.setAttribute('aria-pressed',String(bActive));
        });
    }
    const bPie=sArchiveKind==='pies',bSpatial=sArchiveKind==='spatial';
    $('lm-archive-dimension-tools').hidden=bSpatial;
    $('lm-archive-source-legend').hidden=bPie||bSpatial&&archiveSpatialPreferences.current?.shape==='surface';
    $('lm-archive-direction-hint').hidden=bPie||!aArchiveDisplayPlots.some(oPlot=>oPlot.parts.length===2);
    if(!bQuiet) $('lm-archive-graph-detail').textContent='';
    if(bPie) {
        const sMode=$('lm-archive-mode').value;
        const aMix=archiveMixes(oArchiveData,sMode,sArchiveMetric,aArchiveFlowPlots);
        const sBalance=archiveBalanceHtml(aArchiveFlowPlots,sMode,sArchiveMetric);
        archiveUpdateMarkup(oGraph,aMix.length||sBalance?'<div class="lm-archive-pie-grid">'+aMix.map(oMix=>archivePieHtml(oMix,sArchiveView==='3d')).join('')+sBalance+'</div>':
            '<p class="lm-help">'+esc(t(APP,'No comparable complete energy flows for pie charts.'))+'</p>',bQuiet);
        return;
    }
    if(bSpatial) {archiveRenderSpatialSelection(oGraph,bQuiet);return;}
    const nWidth=Math.max(320,oGraph.clientWidth||800);
    const fnSvg=sArchiveKind==='lines'?archiveLineSvg:archivePlotSvg;
    if(!aArchiveDisplayPlots.length) {
        oGraph.textContent=t(APP,'These measurement boundaries cannot be compared.');
        return;
    }
    archiveUpdateMarkup(oGraph,(bSpot?'<p class="lm-help">'+esc(t(APP,'Stored hourly prices; a quarter-hour view does not imply separate quarter-hour price measurements.'))+'</p>':'')+aArchiveDisplayPlots.map((oPlot,nIndex)=>
        '<section class="lm-archive-time-plot" data-flow-index="'+nIndex+'"><h5>'+esc(oPlot.title)+(!['pv','house','grid','battery'].includes(oPlot.metric)?' · '+esc(archiveFlowValue(oPlot.parts[0],oPlot.unit)):'')+'</h5><div class="lm-archive-flow-chart">'+
        (oPlot.rows.some(oRow=>oRow.bars.length)?fnSvg(oPlot.rows,oPlot.unit,sArchiveView==='3d',nWidth-6,310):
            '<p class="lm-help">'+esc(t(APP,'No historical data have been stored yet.'))+'</p>')+'</div></section>').join(''),bQuiet);
}


//** -------------------------------------------------------------------
/**
 * Formátuje přesný počet dnů či intervalů a orientační dobu pokrytí.
 * Vstupy: nCount (number), bInterval (boolean), bDuration (boolean) – přidat orientační přepočet.
 * Výstup: string – přesné jednotky a u dlouhé nesouvislé historie přibližný přepočet (365/30 dnů).
 */
function archiveCountText(nCount,bInterval,bDuration=true) {
    // Mezipaměť lokalizovaných formátovačů (tabulka může mít tisíce dnů).
    const mFormatters=archiveCountText.formatters??=new Map();
    const fnUnit=(nValue,sUnit)=>{
        if(!mFormatters.has(sUnit)) mFormatters.set(sUnit,new Intl.NumberFormat(typeof document==='object'?document.documentElement.lang||undefined:undefined,{style:'unit',unit:sUnit,unitDisplay:'long'}));
        return mFormatters.get(sUnit).format(nValue);
    };
    if(bInterval) {
        const nMinutes=nCount*15;
        const sDuration=[Math.floor(nMinutes/60)?fnUnit(Math.floor(nMinutes/60),'hour'):'',nMinutes%60?fnUnit(nMinutes%60,'minute'):''].filter(Boolean).join(' ');
        return String(nCount)+' × 15 min'+(bDuration&&sDuration?' ('+sDuration+')':'');
    }
    const sExact=fnUnit(nCount,'day');
    if(!bDuration||nCount<30) return sExact;
    const nYears=Math.floor(nCount/365),nRest=nCount%365,nMonths=Math.floor(nRest/30),nDays=nRest%30;
    const sDuration=[nYears?fnUnit(nYears,'year'):'',nMonths?fnUnit(nMonths,'month'):'',nDays?fnUnit(nDays,'day'):''].filter(Boolean).join(' ');
    return sExact+' (≈ '+sDuration+')';
}


//** -------------------------------------------------------------------
/**
 * Sestaví přehled skutečné dostupnosti zdrojů oproti použitým dnům.
 * Vstupy: oTotal (object), bInterval, bPair (boolean).
 * Výstup: string – počty uložených a vybraných záznamů v daném období.
 */
function archiveSourceCoverage(oTotal,bInterval,bPair) {
    const aRows=[['EG.D','Egd','egd'],['VRM','Vrm','vrm'],['NR / LINEA','Linea','linea']];
    return '<div class="lm-source-coverage">'+
        '<div class="lm-source-row lm-source-header"><span>'+esc(t(APP,'Source'))+'</span><span>'+esc(t(APP,'Stored in selected period'))+'</span><span>'+esc(t(APP,'Used for selected metric'))+'</span></div>'+
        aRows.map(([sName,sKey,sClass])=>{
            const nUsed=bPair?(sKey==='Egd'?0:oTotal.common):oTotal['auto'+sKey];
            return '<div class="lm-source-row"><strong><i class="lm-source-dot '+sClass+'"></i>'+sName+'</strong><span>'+esc(archiveCountText(oTotal['available'+sKey],bInterval))+'</span><span>'+esc(archiveCountText(nUsed,bInterval))+'</span></div>';
        }).join('')+'</div><p class="lm-help">'+esc(t(APP,'Stored counts can overlap; used counts follow the selected metric and priority. Durations are approximate (365/30 days).'))+'</p>';
}


//** -------------------------------------------------------------------
/**
 * Určí efektivní rozlišení z úplného kalendářního rozsahu odpovědi.
 * Vstupy: oData (object) – data historie včetně chybějících dnů, sPreference (string) – automatika nebo ruční volba.
 * Výstup: string – interval, day, month nebo year; bez vytváření jemnějších dat, než poskytl server.
 */
function archiveResolveGrouping(oData,sPreference) {
    if(oData.interval) return 'interval';
    if(sPreference==='auto'&&oData.spot?.hours?.length) return 'hour';
    if(['day','month','year'].includes(sPreference)) return sPreference;

    // Server vrací i dny bez měření; délka proto nezávisí na zdroji ani veličině.
    const nDays=oData.days.length;
    if(nDays<=93) return 'day';
    if(nDays<=3660) return 'month';
    return 'year';
}


//** -------------------------------------------------------------------
/**
 * Synchronizuje ovladač rozlišení a vrací použité rozlišení grafů a tabulky.
 * Vstupy: oData (object|null) – nová odpověď, nebo null během načítání.
 * Výstup: string – efektivní rozlišení, při čekání případně auto; aktualizuje nabídku bez přepsání preference.
 */
function archiveSyncGrouping(oData) {
    const oSelect=$('lm-archive-group');
    const bInterval=oData?Boolean(oData.interval):['1h','6h','24h'].includes(sArchivePreset);
    const sGrouping=oData?archiveResolveGrouping(oData,sArchiveGroup):(bInterval?'interval':sArchiveGroup);
    const oAuto=[...oSelect.options].find(oOption=>oOption.value==='auto');
    const sLabel=({hour:t(APP,'Hours'),day:t(APP,'Days'),month:t(APP,'Months'),year:t(APP,'Years')})[sGrouping];
    oAuto.textContent=t(APP,'Automatic')+(oData&&!bInterval&&sLabel?' · '+sLabel:'');
    oSelect.disabled=bInterval;
    oSelect.value=bInterval?'interval':sArchiveGroup;

    return sGrouping;
}


//** -------------------------------------------------------------------
/**
 * Vykreslí zdrojové součty, srovnání společných dnů a vybranou vizualizaci.
 * Vstupy: žádné; pracuje s oArchiveData a prvky formuláře.
 * Výstup: void; aktualizuje společný model, tabulku a energetický graf.
 */
function renderArchive(bQuiet=false) {
    if(!oArchiveData) return;
    const sMode=$('lm-archive-mode').value;
    const sGrouping=archiveSyncGrouping(oArchiveData);
    archiveUpdatePeriodUi();
    aArchiveFlowPlots=archiveBuildFlowPlots(oArchiveData,sGrouping,sMode);
    aArchiveDisplayPlots=archiveDisplayPlots(oArchiveData,sGrouping,sMode,sArchiveMetric,aArchiveFlowPlots);
    oArchivePlot=aArchiveDisplayPlots[0]??null;
    const bInterval=Boolean(oArchiveData.interval);
    const sRange=archiveRangeLabel(oArchiveData.timeFrom||oArchiveData.from,oArchiveData.timeTo||oArchiveData.to);
    const sStatus=oArchiveData.timezone+(oArchiveData.siteId?' · VRM '+oArchiveData.siteId:'')+' · '+archiveRangeLabel(oArchiveData.timeFrom||oArchiveData.from,oArchiveData.timeTo||oArchiveData.to,true)+(bInterval?' · '+t(APP,'15-minute measurements')+' · '+t(APP,'VRM provides daily totals only.'):'');
    $('lm-archive-status').textContent=sRange;
    $('lm-archive-status').title=sStatus;
    $('lm-archive-measurement-status').textContent=sStatus;
    const aParts=aArchiveDisplayPlots.flatMap(oPlot=>oPlot.parts.map(oPart=>({...oPart,unit:oPlot.unit})));
    archiveUpdateMarkup($('lm-archive-summary'),archiveStatsHtml(aArchiveFlowPlots,sArchiveMetric),bQuiet);
    const oSelectedMetric=$('lm-archive-selected-metric');
    const bDerived=!['all','grid','battery','pv','house'].includes(sArchiveMetric)&&aParts.length===1;
    oSelectedMetric.hidden=!bDerived;
    oSelectedMetric.textContent=bDerived?aParts[0].title+': '+archiveFlowValue(aParts[0],aParts[0].unit):'';
    archiveUpdateMarkup($('lm-archive-measurement-summary'),archiveMeasurementTable(aArchiveLifetimePlots,aArchiveFlowPlots,bInterval),bQuiet);
    const oCoverage=$('lm-archive-coverage');
    let sCoverage='';
    if(sArchiveMetric==='spot'&&aParts[0]) {
        const oTotal=aParts[0].total;
        const bAllowed=oArchiveData.spot?.allowed!==false;
        oSelectedMetric.textContent=t(APP,'SPOT price')+' · '+t(APP,'Time-weighted average')+': '+archiveNumber(oTotal.auto,'CZK/kWh');
        sCoverage='<p class="lm-help">'+esc(bAllowed?t(APP,'Historical SPOT prices from NR / LINEA; missing periods are not estimated.'):t(APP,'SPOT prices are unavailable in this source mode.'))+'</p>'+
            '<strong>'+esc(t(APP,'Coverage')+': '+archiveNumber(oTotal.seconds?100*oTotal.covered/oTotal.seconds:null,'%'))+'</strong>';
    } else if(aParts.length===1&&aParts[0].total) {
        const oPart=aParts[0],oTotal=oPart.total;
        const nKnown=oPart.comparison?oTotal.common:oTotal.autoCount;
        sCoverage='<div class="lm-archive-summary"><div><small>'+esc(oPart.title)+'</small><strong>'+esc(archiveCountText(nKnown,bInterval))+' / '+esc(archiveCountText(oTotal.days,bInterval))+(oTotal.days?' · '+esc(archiveNumber(nKnown/oTotal.days*100,'%')):'')+'</strong></div><div><small>'+esc(t(APP,'Missing values'))+'</small><strong>'+esc(archiveCountText(Math.max(0,oTotal.days-nKnown),bInterval))+'</strong></div><div><small>'+esc(t(APP,'Conflicting days'))+'</small><strong>'+oTotal.conflicts+'</strong></div></div>'+
            archiveSourceCoverage(oTotal,bInterval,oPart.comparison);
    } else if(aParts.length>1&&aParts[0].total) {
        const aSources=[['EG.D','Egd','egd'],['VRM','Vrm','vrm'],['NR / LINEA','Linea','linea']];
        sCoverage='<div class="lm-archive-scroll"><table class="lm-archive-table lm-archive-table-single"><thead><tr><th>'+esc(t(APP,'Source'))+'</th><th>'+esc(t(APP,'Stored in selected period'))+'</th>'+aParts.map(oPart=>'<th>'+esc(oPart.title)+'</th>').join('')+'</tr></thead><tbody>'+aSources.map(([sName,sKey,sClass])=>'<tr><td><i class="lm-source-dot '+sClass+'"></i>'+sName+'</td><td>'+esc(archiveCountText(aParts[0].total['available'+sKey],bInterval))+'</td>'+aParts.map(oPart=>'<td>'+esc(archiveCountText(oPart.comparison?(sKey==='Egd'?0:oPart.total.common):oPart.total['auto'+sKey],bInterval))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="lm-help">'+esc(t(APP,'Stored counts can overlap; used counts follow the selected metric and priority. Durations are approximate (365/30 days).'))+'</p>';
    } else sCoverage='';
    archiveUpdateMarkup(oCoverage,sCoverage,bQuiet);
    archiveUpdateMarkup($('lm-archive-table'),sArchiveMetric==='spot'&&aParts[0]?archiveSpotTable(aParts[0]):archiveValuesTable(aParts,bInterval),bQuiet);
    renderArchivePlot(bQuiet);
}


//** -------------------------------------------------------------------
/**
 * Vykreslí tabulku z totožných skupin jako energetický graf.
 * Vstupy: aParts (array) – všechny zvolené směry, bInterval (boolean).
 * Výstup: string – skutečné hodnoty, počty použitých měření a zdroje, bez duplicit.
 */
function archiveValuesTable(aParts,bInterval) {
    if(!aParts.length) return '<p class="lm-help">'+esc(t(APP,'No historical data have been stored yet.'))+'</p>';
    const bSingle=aParts.length===1;
    const sHead='<tr><th>'+esc(t(APP,'Period'))+'</th>'+aParts.map(oPlot=>'<th>'+esc(oPlot.title)+'</th>').join('')+'<th>'+esc(t(APP,'Details'))+'</th></tr>';
    const aMax=aParts.map(oPlot=>Math.max(0,...oPlot.rows.map(oRow=>Math.max(0,...oRow.bars.flat().map(oPart=>Math.abs(oPart.value))))));
    const mTimeLabels=new Map();
    for(const oRow of aParts[0].rows) {
        const sLabel=archivePeriodLabel(oRow.period);
        mTimeLabels.set(sLabel,(mTimeLabels.get(sLabel)||0)+1);
    }
    const aRows=aParts[0].rows.map((oRow,nIndex)=>{
        const sPeriod=archivePeriodLabel(oRow.period);
        const sDisplayPeriod=archivePeriodLabel(oRow.period,false,mTimeLabels.get(sPeriod)>1);
        const aCells=aParts.map((oPart,nPart)=>{
            const oGroup=oPart.rows[nIndex].group;
            const oValue={...oPart,total:oGroup};
            const nKnown=oPart.comparison?oGroup.common:oGroup.autoCount;
            const sSources=oPart.comparison?'NR / VRM':'EG.D '+oGroup.autoEgd+' / VRM '+oGroup.autoVrm+' / NR '+oGroup.autoLinea;
            const sCount=archiveCountText(nKnown,bInterval,false)+' / '+archiveCountText(oGroup.days,bInterval,false);
            const sSource=oGroup.autoEgd&&!oGroup.autoVrm&&!oGroup.autoLinea?'egd':oGroup.autoVrm&&!oGroup.autoEgd&&!oGroup.autoLinea?'vrm':'linea';
            const nBar=Number.isFinite(oGroup.auto)&&aMax[nPart]>0?Math.min(100,Math.abs(oGroup.auto)/aMax[nPart]*100):0;
            const sQuality=(oGroup.conflicts?' · '+t(APP,'Conflicting days')+': '+oGroup.conflicts:'')+
                (oGroup.selectedPartial?' · '+t(APP,'Partial LINEA value')+': '+oGroup.selectedPartial:'');
            return '<td><strong>'+esc(archiveFlowValue(oValue,oPart.unit))+'</strong>'+
                (nBar>0&&!oPart.comparison?'<span class="lm-archive-bar '+sSource+'" style="width:'+nBar.toFixed(2)+'%"></span>':'')+
                '<small>'+esc(sCount+' · '+sSources+sQuality)+'</small></td>';
        });
        return '<tr data-period="'+esc(oRow.period)+'"><td title="'+esc(archivePeriodLabel(oRow.period,false,true))+'">'+esc(sDisplayPeriod)+'</td>'+aCells.join('')+'<td>'+archiveDetail(oRow.group.detail)+'</td></tr>';
    });
    return '<table class="lm-archive-table'+(bSingle?' lm-archive-table-single':'')+'"><thead>'+sHead+'</thead><tbody>'+aRows.join('')+'</tbody></table>';
}


//** -------------------------------------------------------------------
/**
 * Zobrazí součty celé historie ve stejném zdrojovém režimu jako vybrané období.
 * Vstupy: oData (object) – odpověď celé historie; respektuje zvolenou prioritu.
 * Výstup: void; zdrojová data zůstávají nedotčena.
 */
function archiveRenderLifetime(oData) {
    const oMode=$('lm-archive-mode');
    const sMode=oMode.value;
    $('lm-archive-lifetime-status').textContent=archiveRangeLabel(oData.from,oData.to)+' · '+(oMode.selectedOptions[0]?.textContent?.trim()||sMode);
    aArchiveLifetimePlots=archiveBuildFlowPlots(oData,'all',sMode);
    archiveUpdateMarkup($('lm-archive-lifetime-summary'),archiveStatsHtml(aArchiveLifetimePlots),true);
    archiveUpdateMarkup($('lm-archive-measurement-summary'),archiveMeasurementTable(aArchiveLifetimePlots,aArchiveFlowPlots,Boolean(oArchiveData?.interval)),true);
}


//** -------------------------------------------------------------------
/**
 * Načte celý archiv v témže zdrojovém režimu; uzavřené sekce zbytečně nenačítá.
 * Vstupy: žádné; sdílená cache platí pět minut pouze pro příslušný zdroj.
 * Výstup: Promise<void> – součet všech dostupných měření bez duplicitního dotazu Vše.
 */
async function archiveLoadLifetime() {
    if((!$('lm-archive-lifetime').open&&!$('lm-archive-measurement-details').open)||!$('lm-archive-overview').open||bDisposed) return;
    const sMode=$('lm-archive-mode').value;
    if(oArchiveLifetime&&sArchiveLifetimeMode===sMode&&Date.now()-nArchiveLifetimeAt<300000) {
        archiveRenderLifetime(oArchiveLifetime);
        return;
    }
    if(oArchiveLifetimeRequest?.mode===sMode) return;
    if(!oArchiveLifetime||sArchiveLifetimeMode!==sMode) $('lm-archive-lifetime-status').textContent=t(APP,'Loading…');
    const oRequest={mode:sMode,promise:api('/api/energy-history?metric=pv&flows=1&range=all&source='+encodeURIComponent(sMode))};
    oArchiveLifetimeRequest=oRequest;
    try {
        const oResponse=await oRequest.promise;
        // Jiný zdroj nebo novější společná odpověď Vše má vždy přednost.
        if(bDisposed||oArchiveLifetimeRequest!==oRequest||$('lm-archive-mode').value!==sMode) return;
        oArchiveLifetime=oResponse.data;
        sArchiveLifetimeMode=sMode;
        nArchiveLifetimeAt=Date.now();
        archiveRenderLifetime(oArchiveLifetime);
    } catch(oError) {
        if(bDisposed||oArchiveLifetimeRequest!==oRequest||$('lm-archive-mode').value!==sMode) return;
        if(oArchiveLifetime&&sArchiveLifetimeMode===sMode) {
            archiveRenderLifetime(oArchiveLifetime);
        } else {
            $('lm-archive-lifetime-status').textContent=t(APP,oError.message);
            $('lm-archive-lifetime-summary').replaceChildren();
            aArchiveLifetimePlots=[];
            $('lm-archive-measurement-summary').innerHTML=archiveMeasurementTable(aArchiveLifetimePlots,aArchiveFlowPlots,Boolean(oArchiveData?.interval));
        }
    } finally {
        if(oArchiveLifetimeRequest===oRequest) oArchiveLifetimeRequest=null;
    }
}

//** -------------------------------------------------------------------
/**
 * Formátuje automatický energetický součet, smíšené AC/DC hodnoty odděluje.
 * Vstupy: oGroup (object), sUnit (string).
 * Výstup: string – známá hodnota nebo dva samostatné součty.
 */
function archiveSelectedText(oGroup,sUnit) {
    return oGroup.mixedBattery?'NR · DC: '+archiveNumber(oGroup.selected.linea,sUnit)+' · VRM · AC: '+archiveNumber(oGroup.selected.vrm,sUnit):
        archiveNumber(oGroup.auto,sUnit);
}


//** -------------------------------------------------------------------
/**
 * Vytvoří buňku s číselnou hodnotou a relativním sloupcem grafu.
 * Vstupy: vValue (number|null), sUnit (string), nMax (number), sSource (string).
 * Výstup: string – bezpečná HTML buňka.
 */
function archiveBarCell(vValue,sUnit,nMax,sSource) {
    const nWidth=vValue===null||!nMax?0:Math.min(100,Math.abs(vValue)/nMax*100);
    const sClass=vValue<0?'negative':sSource==='vrm'?'vrm':sSource==='egd'?'egd':'linea';
    return '<td>'+esc(archiveNumber(vValue,sUnit))+
        (nWidth>0?'<span class="lm-archive-bar '+sClass+'" style="width:'+nWidth.toFixed(2)+'%"></span>':'')+'</td>';
}


//** -------------------------------------------------------------------
/**
 * Načte zvolenou denní veličinu; starší souběžný požadavek ignoruje.
 * Vstupy: bSaveCustom (boolean) – po potvrzení vlastního rozsahu uloží datum; čte vybrané období a veličinu.
 * Výstup: Promise<void> – zobrazí údaje nebo hlášku.
 */
async function loadArchive(bSaveCustom=false,bQuiet=false) {
    if(bQuiet&&loadArchive.pending) return;
    const nRequest=++nArchiveRequest;
    const sMetric=$('lm-archive-metric').value;
    const sMode=$('lm-archive-mode').value;
    const sApiMetric=({all:'pv',grid:'import',battery:'charge'})[sMetric]||sMetric;
    const oParams=new URLSearchParams({metric:sApiMetric,flows:'1',from:sArchivePreset?'':oArchiveCustom?.from||'',to:sArchivePreset?'':oArchiveCustom?.to||'',range:sArchivePreset,anchor:String(nArchiveAnchor||0),source:sMode});
    const sQuery=oParams.toString();
    bQuiet=Boolean(bQuiet&&oArchiveData&&loadArchive.lastQuery===sQuery);
    loadArchive.pending=nRequest;
    const oPrevious=oArchiveData;
    const sLoading=t(APP,'Loading…');
    if(!bQuiet) {
        archiveSyncGrouping(null);
        if(sArchiveLifetimeMode!==sMode) {
            oArchiveLifetime=null;
            aArchiveLifetimePlots=[];
            nArchiveLifetimeAt=0;
            if(oArchiveLifetimeRequest?.mode!==sMode) oArchiveLifetimeRequest=null;
            $('lm-archive-lifetime-status').textContent=sLoading;
            $('lm-archive-lifetime-summary').replaceChildren();
        }
        oArchiveData=null;
        $('lm-archive-load').disabled=true;
        if(!bArchiveDateDraft&&sArchivePreset) {
            $('lm-archive-from').value='';
            $('lm-archive-to').value='';
        }
        $('lm-archive-interval-note').textContent='';
        archiveUpdatePeriodUi();
        oArchivePlot=null;
        aArchiveFlowPlots=[];
        aArchiveDisplayPlots=[];
        ++nHistoryRequest;
        bHistoryLoaded=false;
        aHistoryPoints=[];
        oH3.mesh=null;
        vHistoryZoom=null;
        nHistorySelectedTs=null;
        $('lm-history-zoom-reset').hidden=true;
        $('lm-archive-status').textContent=sLoading;
        $('lm-archive-graph-detail').textContent='';
        for(const sId of ['summary','table','graph','coverage','measurement-summary','measurement-status','selected-metric']) $('lm-archive-'+sId).replaceChildren();
        $('lm-history-range-status').textContent=sLoading;
        $('lm-history-error').hidden=true;
        for(const sId of ['pv-kwh','house-kwh','import-kwh','export-kwh','export-value','batt-charge-kwh','batt-discharge-kwh']) setText('lm-h-'+sId,'—');
        setText('lm-history-meta','—');
        $('lm-history-power-chart').textContent=sLoading;
        if(sHistoryView==='3d') h3Schedule();
    }
    try {
        const oResponse=await api('/api/energy-history?'+sQuery);
        if(nRequest!==nArchiveRequest || bDisposed || $('lm-archive-mode').value!==sMode) return;
        const bUnchanged=bQuiet&&JSON.stringify(oPrevious)===JSON.stringify(oResponse.data);
        oArchiveData=bUnchanged?oPrevious:oResponse.data;
        sArchiveMetric=sMetric;
        loadArchive.lastQuery=sQuery;
        if(!bArchiveDateDraft) {
            if($('lm-archive-from').value!==oArchiveData.from) $('lm-archive-from').value=oArchiveData.from;
            if($('lm-archive-to').value!==oArchiveData.to) $('lm-archive-to').value=oArchiveData.to;
        }
        if(!sArchivePreset) {
            oArchiveCustom={from:oArchiveData.from,to:oArchiveData.to};
            if(bSaveCustom) saveArchivePreferences();
        }
        $('lm-archive-load').disabled=false;
        $('lm-archive-interval-note').textContent=oArchiveData.interval?
            archiveRangeLabel(oArchiveData.timeFrom,oArchiveData.timeTo,true)+' · '+t(APP,'Unchanged dates keep the exact hourly window; changed dates select whole days.'):'';
        // Vše i ruční výběr totožných hranic sdílejí jedinou odpověď a datový snímek.
        const bFull=!oArchiveData.interval&&(sArchivePreset==='all'||
            (oArchiveData.from===oArchiveData.first&&oArchiveData.to===oArchiveData.last));
        if(bFull) {
            oArchiveLifetime=oArchiveData;
            sArchiveLifetimeMode=sMode;
            nArchiveLifetimeAt=Date.now();
            oArchiveLifetimeRequest=null;
            archiveRenderLifetime(oArchiveData);
        }
        if(!bUnchanged) renderArchive(bQuiet);
        else {
            if(sArchiveKind==='spatial'&&archiveSpatialResolution(archiveResolveGrouping(oArchiveData,sArchiveGroup),sMode,sMetric).hourly&&oArchiveData.to>=oArchiveData.today&&archiveRenderSpatialSelection.hourly) {
                archiveRenderSpatialSelection.hourly=null;archiveRenderSpatialSelection($('lm-archive-graph'),true);
            }
            // Obnovíme případnou chybovou poznámku, nikoli celý graf.
            $('lm-archive-status').textContent=archiveRangeLabel(oArchiveData.timeFrom||oArchiveData.from,oArchiveData.timeTo||oArchiveData.to);
        }
        void archiveLoadLifetime();
        if($('lm-archive-mode').value==='linea'&&$('lm-archive-measured').open) void loadHistory(true,bQuiet);
    } catch(oError) {
        if(nRequest===nArchiveRequest&&!bDisposed) {
            if(bQuiet) {
                $('lm-archive-status').textContent=archiveRangeLabel(oPrevious.timeFrom||oPrevious.from,oPrevious.timeTo||oPrevious.to)+' · '+t(APP,'Refresh failed; previous values remain displayed.');
                return;
            }
            oArchiveData=null;
            $('lm-archive-load').disabled=false;
            $('lm-archive-status').textContent=t(APP,oError.message);
            $('lm-history-range-status').textContent=$('lm-archive-status').textContent;
            for(const sId of ['summary','table','graph','coverage','measurement-summary','measurement-status','selected-metric']) $('lm-archive-'+sId).replaceChildren();
        }
    } finally {if(loadArchive.pending===nRequest) loadArchive.pending=null;}
}


//** -------------------------------------------------------------------
/**
 * Uloží pouze osobní nastavení archivního grafu v pořadí uživatelských změn.
 * Vstupy: žádné; čte vybrané hodnoty hlavního grafu.
 * Výstup: void; asynchronně zapíše nastavení Nextcloudu, nikoli obecnou konfiguraci LINEA.
 */
function saveArchivePreferences() {
    if(!bArchivePreferencesReady) return;
    const oSpatial=archiveSpatialPreferences.current??=archiveSpatialPreferences();
    const oValues={
        historySpatialShape:oSpatial.shape,
        historySpatialSmooth:oSpatial.smooth?'on':'off',
        historySpatialProjectionX:oSpatial.showX?'on':'off',
        historySpatialProjectionY:oSpatial.showY?'on':'off',
        historySpatialProjectionZ:oSpatial.showZ?'on':'off',
        historySource:$('lm-archive-mode').value,
        historyEnergyResolution:sArchiveGroup,
        historyOverview:$('lm-archive-overview').open?'open':'closed',
        historyArchiveView:sArchiveView,
        historyArchiveKind:sArchiveKind,
        historyLifetime:$('lm-archive-lifetime').open?'open':'closed',
        historyLifetimeDetails:$('lm-archive-measurement-details').open?'open':'closed',
        historyMeasurementDetails:$('lm-archive-measurement-details').open?'open':'closed',
        historyValues:$('lm-archive-values').open?'open':'closed',
        historyEnergyMetric:$('lm-archive-metric').value,
        historyEnergyRange:sArchivePreset||sHistoryRange,
        historyIntervalAnchor:String(nArchiveAnchor||0)
    };
    if(!sArchivePreset&&/^\d{4}-\d{2}-\d{2}$/.test(oArchiveCustom?.from||'')&&/^\d{4}-\d{2}-\d{2}$/.test(oArchiveCustom?.to||'')&&oArchiveCustom.from<=oArchiveCustom.to) {
        oValues.historyEnergyRange='custom';
        oValues.historyDateFrom=oArchiveCustom.from;
        oValues.historyDateTo=oArchiveCustom.to;
    }
    oArchiveSaveQueue=oArchiveSaveQueue.catch(()=>{}).then(async()=>{
        if(bDisposed) return;
        try {
            await api('/api/settings',{method:'PUT',body:JSON.stringify({namespace:'hc_gridsight_main',values:oValues})});
        } catch(oError) {
            if(!bDisposed) CORE.notifications.error(t(APP,'Settings could not be saved.'),{dedupeKey:'hc_gridsight:history-source'});
        }
    });
}


//** -------------------------------------------------------------------
/**
 * Omezí nabídku veličin pouze ve výhradním režimu EG.D.
 * Vstupy: žádné; výběr veličiny a hlavní výběr zdroje.
 * Výstup: boolean – zda byla dosavadní nepodporovaná veličina přepnuta na výměnu se sítí.
 */
function archiveApplySourceMode() {
    const sMode=$('lm-archive-mode').value;
    const bOnlyEgd=sMode==='only-egd';
    const bNoSpot=['vrm','only-egd','compare','difference'].includes(sMode);
    const aGridMetrics=['all','grid','net'];
    const oMetric=$('lm-archive-metric');
    const sPreviousMetric=oMetric.value;
    const bChanged=bOnlyEgd&&!aGridMetrics.includes(sPreviousMetric)||bNoSpot&&sPreviousMetric==='spot';
    for(const oOption of oMetric.options) oOption.disabled=bOnlyEgd&&!aGridMetrics.includes(oOption.value)||bNoSpot&&oOption.value==='spot';
    oMetric.value=bChanged?(bOnlyEgd?'grid':'pv'):sPreviousMetric;
    return bChanged;
}


//** -------------------------------------------------------------------
/**
 * Zpřístupní původní výkon a telemetrii pouze při výhradním režimu Node-RED.
 * Vstupy: žádné; hlavní výběr zdroje.
 * Výstup: void; při odchodu z NR uzavře graf a zneplatní rozpracovaný požadavek.
 */
function archiveSyncMeasuredVisibility() {
    const oMeasured=$('lm-archive-measured');
    const bOnlyNr=$('lm-archive-mode').value==='linea';
    if(!bOnlyNr&&!oMeasured.hidden) {
        oMeasured.open=false;
        ++nHistoryRequest;
        bHistoryLoaded=false;
        aHistoryPoints=[];
        oH3.mesh=null;
    }
    oMeasured.hidden=!bOnlyNr;
}


//** -------------------------------------------------------------------
/**
 * Obnoví osobní volbu zdrojů a období po přihlášení.
 * Vstupy: oValues (object) – nastavení z Nextcloudu.
 * Výstup: void; nastaví pouze existující volby formuláře.
 */
function applyArchivePreferences(oValues) {
    oArchiveAppearance=archiveAppearanceValues(oValues);
    archiveSpatialPreferences.current=archiveSpatialPreferences(oValues);
    for(const [sId,sKey] of [['mode','historySource'],['metric','historyEnergyMetric']]) {
        const oSelect=$('lm-archive-'+sId);
        let sValue=sKey==='historySource'&&oValues[sKey]==='egd'?'auto':oValues[sKey];
        if(sKey==='historyEnergyMetric') sValue=({import:'grid',export:'grid',charge:'battery',discharge:'battery'})[sValue]||sValue;
        if([...oSelect.options].some(oOption=>oOption.value===sValue)) oSelect.value=sValue;
    }
    nArchiveAnchor=0;
    sArchiveGroup=['day','month','year'].includes(oValues.historyEnergyResolution)?oValues.historyEnergyResolution:'auto';
    archiveApplySourceMode();
    archiveSyncMeasuredVisibility();
    $('lm-archive-overview').open=oValues.historyOverview!=='closed';
    sArchiveView=oValues.historyArchiveView==='3d'?'3d':'2d';
    sArchiveKind=['bars','lines','pies','spatial'].includes(oValues.historyArchiveKind)?oValues.historyArchiveKind:'bars';
    $('lm-archive-lifetime').open=oValues.historyLifetime!=='closed';
    $('lm-archive-measurement-details').open=oValues.historyMeasurementDetails==='open'||oValues.historyLifetimeDetails==='open';
    $('lm-archive-values').open=oValues.historyValues!=='closed';
    document.querySelectorAll('[data-archive-kind]').forEach(oButton=>{
        const bActive=oButton.dataset.archiveKind===sArchiveKind;
        oButton.classList.toggle('active',bActive);
        oButton.setAttribute('aria-pressed',String(bActive));
    });
    document.querySelectorAll('[data-archive-view]').forEach(oButton=>{
        const bActive=oButton.dataset.archiveView===sArchiveView;
        oButton.classList.toggle('active',bActive);
        oButton.setAttribute('aria-pressed',String(bActive));
    });
    if(oValues.historyEnergyRange==='custom'&&oValues.historyDateFrom&&oValues.historyDateTo&&oValues.historyDateFrom<=oValues.historyDateTo) {
        sArchivePreset='';
        oArchiveCustom={from:oValues.historyDateFrom,to:oValues.historyDateTo};
        $('lm-archive-from').value=oArchiveCustom.from;
        $('lm-archive-to').value=oArchiveCustom.to;
        document.querySelectorAll('[data-history-range]').forEach(oItem=>oItem.classList.remove('active'));
        archiveSyncGrouping(null);
        archiveUpdatePeriodUi();
        return;
    }
    const oButton=document.querySelector('[data-history-range="'+(oValues.historyEnergyRange==='custom'?'this-year':oValues.historyEnergyRange||'this-year')+'"]');
    if(oButton) {
        sArchivePreset=oButton.dataset.historyRange;
        sHistoryRange=sArchivePreset;
        if(['1h','6h','24h'].includes(sArchivePreset)) {
            const nSaved=Number(oValues.historyIntervalAnchor);
            nArchiveAnchor=Number.isSafeInteger(nSaved)&&nSaved>0?nSaved:0;
        }
        document.querySelectorAll('[data-history-range]').forEach(oItem=>oItem.classList.toggle('active',oItem===oButton));
    }
    archiveSyncGrouping(null);
    archiveUpdatePeriodUi();
}


//** -------------------------------------------------------------------
/**
 * Otevře nebo zavře panel předvoleb a nastavení; neuložená data zruší.
 * Vstupy: bOpen (boolean), bFocus (boolean) – požadovaný stav a návrat fokusu.
 * Výstup: void.
 */
function archiveSetPeriodPanel(bOpen,bFocus=false) {
    $('lm-period-panel').hidden=!bOpen;
    $('lm-period-toggle').setAttribute('aria-expanded',String(bOpen));
    bArchiveDateDraft=false;
    const oDates=oArchiveData||(!sArchivePreset?oArchiveCustom:null);
    if(oDates) {
        $('lm-archive-from').value=oDates.from;
        $('lm-archive-to').value=oDates.to;
    }
    $('lm-archive-to').setCustomValidity('');
    if(bFocus) {
        if(bOpen) $('lm-period-panel').querySelector('[data-history-range].active')?.focus();
        else $('lm-period-toggle').focus();
    }
}


//** -------------------------------------------------------------------
/**
 * Zobrazí jednotný stav období, zdroje, veličiny a rozlišení.
 * Vstupy: žádné; pouze aktuálně zvolené hodnoty a poslední platná odpověď.
 * Výstup: void; šipky jsou dostupné jen pro použitelný rozsah.
 */
function archiveUpdatePeriodUi() {
    const oButton=document.querySelector('[data-history-range="'+sArchivePreset+'"]');
    $('lm-period-label').textContent=oButton?.textContent?.trim()||t(APP,'Custom period');
    for(const [sTarget,sSelect] of [['source','mode'],['resolution','group'],['metric','metric']]) {
        $('lm-period-'+sTarget).textContent=$('lm-archive-'+sSelect).selectedOptions[0]?.textContent?.trim()||'—';
    }
    const oData=oArchiveData;
    const oPeriod=oData||oArchiveCustom;
    const oDates=$('lm-period-dates');
    oDates.textContent=oPeriod?archiveRangeLabel(oPeriod.timeFrom||oPeriod.from,oPeriod.timeTo||oPeriod.to):'';
    oDates.title=oPeriod?archiveRangeLabel(oPeriod.timeFrom||oPeriod.from,oPeriod.timeTo||oPeriod.to,true):'';
    const bNavigable=Boolean(oData&&sArchivePreset!=='all');
    $('lm-period-prev').disabled=!bNavigable||(oData.interval?oData.fromTs<=86400:oData.from<=oData.first);
    $('lm-period-next').disabled=!bNavigable||(oData.interval?oData.toTsExclusive>=oData.latestIntervalEnd:oData.to>=oData.today);
    document.querySelectorAll('[data-history-range]').forEach(oItem=>{
        const bActive=oItem===oButton;
        oItem.classList.toggle('active',bActive);
        oItem.setAttribute('aria-pressed',String(bActive));
    });
}


//** -------------------------------------------------------------------
/**
 * Posune celý časový výběr o sousední rozsah bez rozpočítávání denních dat na hodiny.
 * Vstupy: nDirection (number) – -1 pro předchozí, 1 pro následující období.
 * Výstup: void; nový rozsah uloží jako osobní nastavení a vyžádá do obou grafů.
 */
function archiveShiftPeriod(nDirection) {
    const oData=oArchiveData;
    if(!oData||sArchivePreset==='all'||![-1,1].includes(nDirection)) return;
    if($('lm-period-'+(nDirection<0?'prev':'next')).disabled) return;
    archiveSetPeriodPanel(false);
    if(oData.interval) {
        const nSpan=({'1h':3600,'6h':21600,'24h':86400})[sArchivePreset];
        if(!nSpan) return;
        const nTarget=nDirection<0?oData.fromTs:oData.toTsExclusive+nSpan;
        nArchiveAnchor=nTarget>=oData.latestIntervalEnd?0:nTarget;
    } else {
        const nDay=86400000;
        const nFrom=Date.parse(oData.from+'T00:00:00Z');
        const nTo=Date.parse(oData.to+'T00:00:00Z');
        const nSpan=nTo-nFrom+nDay;
        const nToday=Date.parse(oData.today+'T00:00:00Z');
        const nTargetTo=Math.min(nTo+nDirection*nSpan,nToday);
        const nTargetFrom=nTargetTo-nSpan+nDay;
        if(!Number.isFinite(nTargetFrom)||nTargetFrom<0) return;
        oArchiveCustom={from:new Date(nTargetFrom).toISOString().slice(0,10),to:new Date(nTargetTo).toISOString().slice(0,10)};
        sArchivePreset='';
        nArchiveAnchor=0;
    }
    saveArchivePreferences();
    void loadArchive();
}


//** -------------------------------------------------------------------
/**
 * Potvrdí vlastní datum podle stejných pravidel jako rychlou denní předvolbu.
 * Vstupy: sFrom, sTo (string) – platné místní kalendářní dny.
 * Výstup: void – bez změny dnů zachová přesný hodinový rozsah, jinak načte celé dny.
 */
function archiveCommitCustom(sFrom,sTo) {
    const oData=oArchiveData;
    const bSame=Boolean(oData&&sFrom===oData.from&&sTo===oData.to);
    archiveSetPeriodPanel(false,true);
    if(bSame&&oData.interval) {
        nArchiveAnchor=oData.toTsExclusive;
        saveArchivePreferences();
        void loadArchive();
        return;
    }
    oArchiveCustom={from:sFrom,to:sTo};
    sArchivePreset='';
    nArchiveAnchor=0;
    if(!bSame) sArchiveGroup='auto';
    void loadArchive(true);
}


//** -------------------------------------------------------------------
/**
 * Zvolí rychlé období a obnoví jeho automatické rozlišení.
 * Vstupy: oButton (object) – tlačítko s předvolbou data-history-range.
 * Výstup: void; obnoví výběr, uloží osobní nastavení a vyžádá nová historická data.
 */
function archiveSelectPreset(oButton) {
    sHistoryRange=oButton.dataset.historyRange||'24h';
    sArchivePreset=sHistoryRange;
    nArchiveAnchor=0;
    oArchiveCustom=null;
    archiveSetPeriodPanel(false,true);
    sArchiveGroup='auto';
    vHistoryZoom=null;
    nHistorySelectedTs=null;
    bHistoryLoaded=false;

    document.querySelectorAll('[data-history-range]').forEach(oItem=>oItem.classList.toggle('active',oItem===oButton));
    saveArchivePreferences();
    void loadArchive();
}


//** -------------------------------------------------------------------
/**
 * Zneplatní náhled po změně souboru nebo vybrané instalace.
 * Vstupy: žádné.
 * Výstup: void – nelze potvrdit nezkontrolovaný soubor.
 */
function resetImportPreview() {
    oImportPreview=null;
    $('lm-import-commit').disabled=true;
    $('lm-import-preview-data').replaceChildren();
}


//** -------------------------------------------------------------------
/**
 * Sestaví upload nebo cestu k souboru v Nextcloudu a otisk předchozího náhledu.
 * Vstupy: bCommit (boolean).
 * Výstup: FormData – požadavek pro serverovou validaci.
 */
function importForm(bCommit) {
    const oForm=new FormData();
    const sPath=$('lm-import-path').value.trim();
    const oFile=$('lm-import-file').files[0];
    if(sPath) oForm.append('path',sPath);
    else if(oFile) oForm.append('file',oFile);
    else throw new Error(t(APP,'Choose a history file.'));
    oForm.append('target',$('lm-import-target').value);
    if(bCommit) oForm.append('expectedId',oImportPreview?.id||'');
    return oForm;
}


//** -------------------------------------------------------------------
/**
 * Zobrazí ověřený náhled s efektivním obdobím, počty a původními toky.
 * Vstupy: oData (object) – odpověď serveru po přezkoumání dokumentu.
 * Výstup: void – čitelný souhrn, nezapisuje data.
 */
function renderImportPreview(oData) {
    const aRows=[
        [t(APP,'Source'),'Victron VRM · HEHF '+oData.formatVersion],
        ['VRM ID',oData.siteId],
        [t(APP,'Period'),archiveRangeLabel(oData.from,oData.to)+' · '+oData.timezone],
        [t(APP,'Daily records'),oData.count],
        [t(APP,'Missing days'),oData.missingDays],
        [t(APP,'New records'),oData.new],
        [t(APP,'LINEA overlap'),oData.lineaOverlap],
        [t(APP,'Identical records'),oData.identical],
        [t(APP,'Conflicting days'),oData.conflicts],
        [t(APP,'Invalid records'),oData.invalid],
        [t(APP,'Missing values'),Object.entries(oData.nulls).map(([sKey,nCount])=>sKey+': '+nCount).join(' · ')],
    ];
    const aFields=['Gc','Gb','Pb','Pc','Bc','Pg','Bg','kwh'];
    $('lm-import-preview-data').innerHTML='<dl class="lm-kv lm-kv-compact">'+
        aRows.map(([sLabel,vValue])=>'<div><dt>'+esc(sLabel)+'</dt><dd>'+esc(vValue)+'</dd></div>').join('')+
        '</dl><div class="lm-archive-scroll"><table class="lm-archive-table"><thead><tr><th>'+esc(t(APP,'Date'))+'</th>'+
        aFields.map(sField=>'<th>'+sField+'</th>').join('')+'</tr></thead><tbody>'+
        oData.sample.map(oDay=>'<tr><td>'+esc(archivePeriodLabel(oDay.date))+'</td>'+aFields.map(sField=>'<td>'+esc(archiveNumber(oDay.values[sField]))+'</td>').join('')+'</tr>').join('')+
        '</tbody></table></div>';
}


//** -------------------------------------------------------------------
/**
 * Přečte přehled importů a umožní výběr jednoho importu k odstranění.
 * Vstupy: žádné.
 * Výstup: Promise<void> – vykreslení evidence nebo informace o chybě.
 */
async function loadImports() {
    try {
        const oResponse=await api('/api/energy-history/imports');
        if(bDisposed) return;
        const aRows=oResponse.data;
        $('lm-import-list').innerHTML=aRows.length?'<table class="lm-archive-table"><thead><tr><th>'+esc(t(APP,'Date'))+'</th><th>'+
            esc(t(APP,'Source'))+'</th><th>'+esc(t(APP,'Period'))+'</th><th>'+esc(t(APP,'Daily records'))+'</th><th></th></tr></thead><tbody>'+
            aRows.map(oImport=>'<tr><td>'+esc(new Date(Number(oImport.imported_at)*1000).toLocaleString())+'<small>'+esc(oImport.file_name)+'</small></td>'+
            '<td>VRM '+esc(oImport.site_id)+'</td><td>'+esc(archiveRangeLabel(oImport.first_day,oImport.last_day))+'</td><td>'+esc(oImport.metadata.count)+
            '</td><td><button type="button" data-import-delete="'+esc(oImport.id)+'">'+esc(t(APP,'Delete'))+'</button></td></tr>').join('')+'</tbody></table>':
            '<p>'+esc(t(APP,'No history imports.'))+'</p>';
    } catch(oError) {
        $('lm-import-list').textContent=t(APP,oError.message);
    }
}


//** -------------------------------------------------------------------
/**
 * Provede validaci nebo potvrzený import, zobrazuje stav bez falešných procent.
 * Vstupy: bCommit (boolean).
 * Výstup: Promise<void> – změny historie po úspěšném potvrzení.
 */
async function runImport(bCommit) {
    if(bImportBusy || (bCommit&&!oImportPreview)) return;
    let oForm;
    try { oForm=importForm(bCommit); } catch(oError) { $('lm-import-status').textContent=oError.message; return; }
    bImportBusy=true;
    for(const sId of ['file','path','target','picker','preview','commit']) $('lm-import-'+sId).disabled=true;
    $('lm-import-progress').hidden=false;
    $('lm-import-status').textContent=t(APP,bCommit?'Saving history…':'Validating history…');
    try {
        const oResponse=await api('/api/energy-history/'+(bCommit?'import':'preview'),{method:'POST',body:oForm});
        if(bDisposed) return;
        renderImportPreview(oResponse.data);
        if(bCommit) {
            oImportPreview=null;
            $('lm-import-status').textContent=t(APP,oResponse.data.alreadyImported?'History already imported.':'History imported.');
            oArchiveData=null;
            await loadImports();
        } else {
            oImportPreview=oResponse.data;
            $('lm-import-status').textContent=t(APP,oImportPreview.alreadyImported?'History already imported.':'History file validated.');
        }
    } catch(oError) {
        resetImportPreview();
        $('lm-import-status').textContent=t(APP,oError.message);
    } finally {
        bImportBusy=false;
        $('lm-import-progress').hidden=true;
        for(const sId of ['file','path','target','picker','preview']) $('lm-import-'+sId).disabled=false;
        $('lm-import-commit').disabled=!oImportPreview||oImportPreview.alreadyImported;
    }
}


//** -------------------------------------------------------------------
/**
 * Odstraní konkrétní import po potvrzení uživatelem.
 * Vstupy: oEvent (Event) – událost kliknutí na položku evidence.
 * Výstup: Promise<void> – obnoví evidenci a zneplatní náhled.
 */
async function deleteArchiveImport(oEvent) {
    const oButton=oEvent.target.closest('[data-import-delete]');
    if(!oButton||bImportBusy||!window.confirm(t(APP,'Delete this import? LINEA and other imports will remain unchanged.'))) return;
    bImportBusy=true;
    oButton.disabled=true;
    try {
        await api('/api/energy-history/imports/'+encodeURIComponent(oButton.dataset.importDelete),{method:'DELETE'});
        resetImportPreview();
        oArchiveData=null;
        await loadImports();
    } catch(oError) {
        $('lm-import-status').textContent=t(APP,oError.message);
    } finally {
        bImportBusy=false;
        oButton.disabled=false;
    }
}


//** -------------------------------------------------------------------
/**
 * Připojí ovládání archivů k životnímu cyklu aplikace.
 * Vstupy: žádné.
 * Výstup: void; obsluha událostí a případný nativní výběr existujícího souboru.
 */
function initializeArchive() {
    const oOptions={signal:oLifetime.signal};
    const oMetric=$('lm-archive-metric');
    archiveApplySourceMode();
    archiveSyncMeasuredVisibility();
    archiveSyncGrouping(null);
    archiveUpdatePeriodUi();
    $('lm-period-toggle').addEventListener('click',()=>archiveSetPeriodPanel($('lm-period-panel').hidden,true),oOptions);
    $('lm-period-close').addEventListener('click',()=>archiveSetPeriodPanel(false,true),oOptions);
    $('lm-period-prev').addEventListener('click',()=>archiveShiftPeriod(-1),oOptions);
    $('lm-period-next').addEventListener('click',()=>archiveShiftPeriod(1),oOptions);
    document.addEventListener('click',oEvent=>{
        if(!$('lm-period-panel').hidden&&!oEvent.target.closest('.lm-history-toolbar')) archiveSetPeriodPanel(false);
    },oOptions);
    document.addEventListener('keydown',oEvent=>{
        if(oEvent.key==='Escape'&&!$('lm-period-panel').hidden) {
            oEvent.preventDefault();
            archiveSetPeriodPanel(false,true);
        }
    },oOptions);
    for(const sId of ['lm-archive-from','lm-archive-to']) {
        $(sId).addEventListener('input',()=>{
            bArchiveDateDraft=true;
            $('lm-archive-to').setCustomValidity('');
        },oOptions);
    }
    $('lm-archive-load').addEventListener('click',()=>{
        const oFrom=$('lm-archive-from'),oTo=$('lm-archive-to');
        oTo.setCustomValidity(oFrom.value>oTo.value?t(APP,'Invalid history period.'):'');
        if(!oFrom.reportValidity()||!oTo.reportValidity()) return;
        archiveCommitCustom(oFrom.value,oTo.value);
    },oOptions);
    $('lm-archive-overview').addEventListener('toggle',()=>{
        if($('lm-archive-overview').open) {
            renderArchivePlot();
            if(oArchiveData) void archiveLoadLifetime();
        }
        saveArchivePreferences();
    },oOptions);
    $('lm-archive-lifetime').addEventListener('toggle',()=>{
        if($('lm-archive-lifetime').open&&oArchiveData) void archiveLoadLifetime();
        saveArchivePreferences();
    },oOptions);
    $('lm-archive-values').addEventListener('toggle',saveArchivePreferences,oOptions);
    $('lm-archive-measurement-details').addEventListener('toggle',()=>{
        if($('lm-archive-measurement-details').open&&oArchiveData) void archiveLoadLifetime();
        saveArchivePreferences();
    },oOptions);
    document.querySelectorAll('[data-archive-kind]').forEach(oButton=>oButton.addEventListener('click',()=>{
        sArchiveKind=oButton.dataset.archiveKind;
        document.querySelectorAll('[data-archive-kind]').forEach(oItem=>{
            const bActive=oItem===oButton;
            oItem.classList.toggle('active',bActive);
            oItem.setAttribute('aria-pressed',String(bActive));
        });
        renderArchivePlot();
        saveArchivePreferences();
    },oOptions));
    document.querySelectorAll('[data-archive-view]').forEach(oButton=>oButton.addEventListener('click',()=>{
        sArchiveView=oButton.dataset.archiveView;
        document.querySelectorAll('[data-archive-view]').forEach(oItem=>{
            const bActive=oItem===oButton;
            oItem.classList.toggle('active',bActive);
            oItem.setAttribute('aria-pressed',String(bActive));
        });
        renderArchivePlot();
        saveArchivePreferences();
    },oOptions));
    // Zobrazení detailu je odvozeno ze stejného řádku, ne z dalšího dotazu.
    const fnPlotDetail=oEvent=>{
        const oTarget=oEvent.target.closest('[data-archive-index]');
        if(!oTarget) return;
        if(oTarget.classList.contains('lm-spatial-point')) {
            $('lm-archive-graph-detail').textContent=oTarget.querySelector('title')?.textContent||'';
            return;
        }
        const oFlow=oTarget.closest('[data-flow-index]');
        const oPlot=oFlow?aArchiveDisplayPlots[Number(oFlow.dataset.flowIndex)]:oArchivePlot;
        const oRow=oPlot?.rows[Number(oTarget.dataset.archiveIndex)];
        if(oRow) $('lm-archive-graph-detail').textContent=(oFlow?oPlot.title+' · ':'')+archivePlotDetail(oRow,oPlot.unit);
    };
    initializeArchiveSpatial($('lm-archive-graph'),oOptions);
    $('lm-archive-graph').addEventListener('click',fnPlotDetail,oOptions);
    $('lm-archive-graph').addEventListener('focusin',fnPlotDetail,oOptions);
    $('lm-archive-graph').addEventListener('keydown',oEvent=>{
        if((oEvent.key==='Enter'||oEvent.key===' ')&&oEvent.target.closest('[data-archive-index]')) {
            oEvent.preventDefault();
            fnPlotDetail(oEvent);
        }
    },oOptions);
    window.addEventListener('resize',()=>{if(activeTab()==='history')renderArchivePlot(true);},oOptions);
    $('lm-archive-metric').addEventListener('change',()=>{saveArchivePreferences();void loadArchive();},oOptions);
    $('lm-archive-mode').addEventListener('change',()=>{
        archiveApplySourceMode();
        archiveSyncMeasuredVisibility();
        saveArchivePreferences();
        bArchiveDateDraft=false;
        void loadArchive();
    },oOptions);
    $('lm-archive-group').addEventListener('change',()=>{sArchiveGroup=$('lm-archive-group').value;saveArchivePreferences();renderArchive();},oOptions);
    $('lm-archive-measured').addEventListener('toggle',()=>{if($('lm-archive-measured').open)void loadHistory(true);},oOptions);
    $('lm-import-file').addEventListener('change',()=>{
        $('lm-import-path').value='';
        resetImportPreview();
    },oOptions);
    $('lm-import-path').addEventListener('input',()=>{
        $('lm-import-file').value='';
        resetImportPreview();
    },oOptions);
    $('lm-import-target').addEventListener('change',resetImportPreview,oOptions);
    $('lm-import-picker').addEventListener('click',()=>{
        if(typeof OC.dialogs?.filepicker!=='function') {
            $('lm-import-path').focus();
            $('lm-import-status').textContent=t(APP,'Enter the path relative to your Nextcloud Files folder.');
            return;
        }
        OC.dialogs.filepicker(t(APP,'Choose Nextcloud file'),sPath=>{
            $('lm-import-path').value=Array.isArray(sPath)?sPath[0]:sPath;
            $('lm-import-file').value='';
            resetImportPreview();
        },false,null,true);
    },oOptions);
    $('lm-import-preview').addEventListener('click',()=>void runImport(false),oOptions);
    $('lm-import-commit').addEventListener('click',()=>void runImport(true),oOptions);
    $('lm-import-list').addEventListener('click',deleteArchiveImport,oOptions);
}


let bSettingsLoading=false,bSettingsReady=false;
let oAboutController=null;
let oSettingsFormController=null;
const oSettingsClient=CORE.settings.create(OC.generateUrl('/apps/'+APP+'/api/settings'),'hc_gridsight_main');
/**
 * Získá kopii HTML šablony pro vykreslení sekce.
 * Vstupy: `sId` (string) – ID HTML prvku nebo šablony.
 * Výstup: `DocumentFragment` – klon požadované HTML šablony.
 */
function cloneTemplate(sId){
 const vTpl=$(sId);if(!(vTpl instanceof HTMLTemplateElement))throw new Error('Missing page template: '+sId);
 const vFragment=vTpl.content.cloneNode(true);const oWrapper=document.createElement('div');oWrapper.append(vFragment);return oWrapper;
}


//** -------------------------------------------------------------------
/**
 * Vykreslí samostatnou stránku O aplikaci prostřednictvím Shared App Core.
 * Vstupy: žádné; využívá hostitele lm-core-about a registraci aplikace v Core.
 * Výstup: void – vytvoří nejvýše jeden řadič About.
 */
function openAbout(){
 const oAboutHost=$('lm-core-about');
 if(oAboutHost&&!oAboutController){
  oAboutController=CORE.about.mount(oAboutHost,{requiredCoreVersion:CORE_MIN_VERSION,heading:t(APP,'About')});
 }
}


//** -------------------------------------------------------------------
/**
 * Nastaví osobní formulář vzhledu z ověřených uložených hodnot.
 * Vstupy: oValues (object) – předvolby ze serveru.
 * Výstup: void – aktualizuje volby jednotek, barvy a přepínač pozadí.
 */
function applyArchiveAppearanceForm(oValues) {
    const oForm=$('lm-history-appearance-form');
    if(!oForm) return;
    const oValuesSafe=archiveAppearanceValues(oValues);
    for(const [sKey,sValue] of Object.entries(oValuesSafe)) {
        const oInput=oForm.elements.namedItem(sKey);
        if(oInput.type==='checkbox') oInput.checked=sValue==='on';
        else oInput.value=sValue;
    }
}


//** -------------------------------------------------------------------
/**
 * Připojí ukládání osobního vzhledu k samostatnému formuláři.
 * Vstupy: žádné; sdílený klient pro nastavení a životní cyklus.
 * Výstup: void – po potvrzeném uložení překreslí již načtenou historii.
 */
function initializeArchiveAppearance() {
    const oForm=$('lm-history-appearance-form'),oStatus=$('lm-history-appearance-status');
    if(!oForm) return;
    applyArchiveAppearanceForm(oArchiveAppearance);
    $('lm-history-appearance-reset').addEventListener('click',()=>{
        const oDefaults=archiveAppearanceValues({});
        for(const [sKey,sValue] of Object.entries(oDefaults)) if(sKey.startsWith('historyColor')) oForm.elements.namedItem(sKey).value=sValue;
    },{signal:oLifetime.signal});
    oForm.addEventListener('submit',async oEvent=>{
        oEvent.preventDefault();
        const oSubmit=oForm.querySelector('button[type="submit"]');
        const oValues={historyCardColors:oForm.elements.namedItem('historyCardColors').checked?'on':'off'};
        for(const sKey of ['historyEnergyUnit','historyColorPv','historyColorHouse','historyColorGrid','historyColorBattery']) oValues[sKey]=oForm.elements.namedItem(sKey).value;
        oSubmit.disabled=true;
        oStatus.textContent=t(APP,'Saving…');
        try {
            const oSaved=await oSettingsClient.save(oValues);
            if(bDisposed) return;
            oArchiveAppearance=archiveAppearanceValues(oSaved);
            applyArchiveAppearanceForm(oSaved);
            if(oArchiveData) renderArchive();
            if(oArchiveLifetime) archiveRenderLifetime(oArchiveLifetime);
            oStatus.textContent=t(APP,'Settings saved');
            CORE.notifications.success(oStatus.textContent,{dedupeKey:'hc_gridsight:history-appearance'});
        } catch(oError) {
            if(!bDisposed) {
                oStatus.textContent=oError.message;
                CORE.notifications.error(oStatus.textContent,{dedupeKey:'hc_gridsight:history-appearance-error'});
            }
        } finally { oSubmit.disabled=false; }
    },{signal:oLifetime.signal});
}


//** -------------------------------------------------------------------
/**
 * Načte nastavení LINEA a vytvoří samostatný formulář.
 * Vstupy: žádné; využívá oSettingsClient.
 * Výstup: Promise<void> – dokončení načtení a vykreslení formuláře.
 */
async function openSettings(){
 if(bSettingsLoading||bSettingsReady)return;
 bSettingsLoading=true;
 let oValues;
 try{oValues=await oSettingsClient.load();}
 catch(oError){bSettingsLoading=false;CORE.notifications.error(oError.message,{dedupeKey:'hc_gridsight:settings-load'});LOGGER.error('Unable to load GridSight settings',oError);return;}
 if(bDisposed)return;
 applyArchiveAppearanceForm(oValues);
 const bCanConfigure=oValues.canConfigure===true;
 $('lm-import-card').hidden=!bCanConfigure;
 if(bCanConfigure)void loadImports();
 const aFields=[];
 aFields.push({id:'history3dInvert',label:t(APP,'Invert vertical movement in 3D'),type:'checkbox',value:oValues.history3dInvert===true});
 if(bCanConfigure)aFields.push({id:'baseUrl',label:t(APP,'LINEA API base URL'),type:'text',value:String(oValues.baseUrl||''),required:true,placeholder:'http://node-red:1880',maxLength:512});
 aFields.push({id:'refreshSeconds',label:t(APP,'LIVE refresh interval'),type:'select',value:String(oValues.refreshSeconds||2),required:true,options:[1,2,5,10,30].map(/**
 * Převede položku kolekce [1,2,5,10,30] na datový záznam.
 * Vstupy: `nValue` (number) – délka intervalu obnovy v sekundách.
 * Výstup: `object` – volba intervalu aktualizace `{value,label}`
 */ nValue=>({value:String(nValue),label:String(nValue)+' s'}))});
 if(bCanConfigure)aFields.push({id:'historyEnabled',label:t(APP,'Store history in the background'),type:'checkbox',value:oValues.historyEnabled!==false});
 for(const [key,label] of HISTORY_SERIES){
  const sName=label.startsWith('Inverter ')?t(APP,'Inverter')+' '+label.slice(-1):t(APP,label);
  aFields.push({id:'chart_'+key,label:sName,type:'checkbox',value:oValues['chart_'+key]!==false});
 }
 const vContent=cloneTemplate('lm-settings-dialog-template');
 const oResult=vContent.querySelector('#lm-test-result');
 oSettingsFormController=CORE.forms.create(aFields);
 const vFirstSeries=oSettingsFormController.element.querySelector('[name="chart_pv"]')?.closest('.hc-shared-app-core-form__field');
 if(vFirstSeries){const oHeading2=document.createElement('h4');oHeading2.textContent=t(APP,'History chart series');const oHint=document.createElement('p');oHint.className='lm-help';oHint.textContent=t(APP,'Choose the curves shown in History. Collection continues for every sensor.');vFirstSeries.before(oHeading2,oHint);}
 vContent.querySelector('#lm-settings-form-host')?.append(oSettingsFormController.element);
 const oActions=document.createElement('div');oActions.className='lm-settings-actions';
 if(bCanConfigure){
  const oTest=document.createElement('button');oTest.type='button';oTest.textContent=t(APP,'Test connection');oActions.append(oTest);
  oTest.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async()=>{
   const oFormValues=oSettingsFormController.values();oResult.textContent=t(APP,'Testing…');
   try{const oResponse=await api('/api/settings/test',{method:'POST',body:JSON.stringify({baseUrl:String(oFormValues.baseUrl||'')})});const oHealth=oResponse.health||{},oInfo=oHealth.api||{},aProblems=[];if(oInfo.name!=='LINEA API')aProblems.push(t(APP,'API name'));if(Number(oInfo.schema)!==EXPECTED_API_SCHEMA)aProblems.push(t(APP,'API schema')+' '+(oInfo.schema??'—'));if(oInfo.readOnly!==true)aProblems.push(t(APP,'read-only flag'));if(aProblems.length){oResult.textContent=t(APP,'API responds, but the contract is not compatible:')+' '+aProblems.join(', ');CORE.notifications.warning(oResult.textContent,{dedupeKey:'hc_gridsight:test-warning'});}else{oResult.textContent=t(APP,'Connection OK')+' · LINEA API '+(oInfo.version||'1.x')+' · read-only';CORE.notifications.success(t(APP,'Connection OK'),{dedupeKey:'hc_gridsight:test-ok'});}}
   catch(oError){oResult.textContent=oError.message;CORE.notifications.error(oError.message,{dedupeKey:'hc_gridsight:test-error'});}
  },{signal:oLifetime.signal});
 }
 const oSave=document.createElement('button');oSave.type='button';oSave.className='primary';oSave.textContent=t(APP,'Save');oActions.append(oSave);
 oSave.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `Promise<void>` – provede vedlejší účinek.
 */ async()=>{
  if(!oSettingsFormController.validate()){oResult.textContent=t(APP,'Request failed');return;}
  const oFormValues=oSettingsFormController.values();const oSaveValues={refreshSeconds:Number(oFormValues.refreshSeconds)||2,history3dInvert:oFormValues.history3dInvert===true};
  if(bCanConfigure){oSaveValues.baseUrl=String(oFormValues.baseUrl||'');oSaveValues.historyEnabled=oFormValues.historyEnabled!==false;}
  for(const [key] of HISTORY_SERIES)oSaveValues['chart_'+key]=oFormValues['chart_'+key]===true;
  try{const oSaved=await oSettingsClient.save(oSaveValues);nRefreshSeconds=Number(oSaved.refreshSeconds||oSaveValues.refreshSeconds)||2;applyHistoryPreferences(oSaved);CORE.notifications.success(t(APP,'Settings saved'),{dedupeKey:'hc_gridsight:settings-saved'});schedule();void loadStatus();bHistoryLoaded=false;}
  catch(oError){oResult.textContent=oError.message;CORE.notifications.error(oError.message,{dedupeKey:'hc_gridsight:settings-save-error'});}
 },{signal:oLifetime.signal});
 oResult?.after(oActions);
 const oHost=$('lm-settings-page-host');if(!oHost)return;
 oHost.replaceChildren(...vContent.childNodes);
 bSettingsReady=true;bSettingsLoading=false;
}
const oToolbarHost=$('lm-core-toolbar');
const oToolbarController=oToolbarHost?CORE.toolbar.create(oToolbarHost,{ariaLabel:t(APP,'LINEA sections'),actions:[
 {id:'refresh',label:t(APP,'Refresh'),icon:'↻',compact:true,onClick:/**
 * Obslouží vlastnost nebo zpětné volání `onClick`.
 * Vstupy: žádné.
 * Výstup: `Promise<mixed>` – vrátí výsledek lokálního callbacku.
 */ async()=>{if(activeTab()==='history')await loadArchive(false,true);else if(['collector','events'].includes(activeTab()))await loadHistory(true);else if(['analysis'].includes(activeTab()))await loadAnalysis(vAnalysisData?.selectedPeriod||'');else{await loadStatus();void loadDailyRevenue(true);}resetSoftRefreshClock();}},
]}):null;
const vNavToggle=$('lm-open-nav'),vNav=$('lm-tabs'),vNavBackdrop=$('lm-nav-backdrop');
/**
 * Upraví zobrazení navigačních záložek.
 * Vstupy: `bOpen` (boolean) – požadovaný stav otevření navigace; `bRestoreFocus` (boolean) – zda po zavření vrátit fokus na ovladač.
 * Výstup: `void` – přepne viditelnost nabídky záložek a podle volby obnoví fokus.
 */
function setTabsOpen(bOpen,bRestoreFocus=false){
 vNav.classList.toggle('is-open',bOpen);
 vNavBackdrop.hidden=!bOpen;
 vNavToggle.setAttribute('aria-expanded',String(bOpen));
 if(bOpen)vNav.querySelector('.lm-tab.active')?.focus();
 else if(bRestoreFocus)vNavToggle.focus();
}
vNavToggle.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>setTabsOpen(!vNav.classList.contains('is-open')),{signal:oLifetime.signal});
$('lm-close-nav').addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>setTabsOpen(false,true),{signal:oLifetime.signal});
vNavBackdrop.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>setTabsOpen(false,true),{signal:oLifetime.signal});
document.addEventListener('keydown',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{if(oEvent.key==='Escape'&&vNav.classList.contains('is-open')){oEvent.preventDefault();setTabsOpen(false,true)}},{signal:oLifetime.signal});
window.matchMedia('(max-width:760px)').addEventListener('change',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>setTabsOpen(false),{signal:oLifetime.signal});
document.querySelectorAll('.lm-tab').forEach(/**
 * Pro každý přepínač záložky zaregistruje ovladač kliknutí.
 * Vstupy: `oBtn` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oBtn=>oBtn.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{setTabsOpen(false,true);archiveSetPeriodPanel(false);document.querySelectorAll('.lm-tab').forEach(/**
 * Projde položky kolekce document.querySelectorAll('.lm-tab') a aktualizuje odpovídající prvky rozhraní.
 * Vstupy: `oElement` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oElement=>oElement.classList.toggle('active',oElement===oBtn));document.querySelectorAll('.lm-tab-panel').forEach(/**
 * Projde položky kolekce document.querySelectorAll('.lm-tab-panel') a aktualizuje odpovídající prvky rozhraní.
 * Vstupy: `oElement` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oElement=>oElement.classList.remove('active'));$('lm-tab-'+oBtn.dataset.tab)?.classList.add('active');if(['collector','events'].includes(oBtn.dataset.tab))void loadHistory();if(['analysis'].includes(oBtn.dataset.tab))void loadAnalysis(vAnalysisData?.selectedPeriod||'');if(oBtn.dataset.tab==='history'){void loadArchive();}if(oBtn.dataset.tab==='settings'){if(bSettingsReady&&!$('lm-import-card').hidden)void loadImports();void openSettings();}if(oBtn.dataset.tab==='about')openAbout();oLayoutController?.refresh?.('manual');}));
initializeHistorySurface();
initializeArchive();
initializeArchiveAppearance();
document.querySelectorAll('[data-history-range]').forEach(oButton=>oButton.addEventListener('click',()=>archiveSelectPreset(oButton),{signal:oLifetime.signal}));
document.querySelectorAll('[data-series]').forEach(/**
 * Projde položky kolekce document.querySelectorAll('[data-series]') a provede popsanou změnu dat nebo stavu.
 * Vstupy: `oBtn` (object) – DOM prvek ovládacího rozhraní.
 * Výstup: void – provedení operace bez návratové hodnoty.
 */ oBtn=>oBtn.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{const sKey=oBtn.dataset.series;if(!oHistoryAllowed[sKey]||oBtn.disabled)return;vHistoryVisible[sKey]=!vHistoryVisible[sKey];oBtn.classList.toggle('active',vHistoryVisible[sKey]);oBtn.setAttribute('aria-pressed',String(vHistoryVisible[sKey]));renderPowerChart(aHistoryPoints);}));
$('lm-history-zoom-reset')?.addEventListener('click',/**
 * Obslouží událost rozhraní.
 * Vstupy: žádné.
 * Výstup: `void` – provede vedlejší účinek.
 */ ()=>{vHistoryZoom=null;$('lm-history-zoom-reset').hidden=true;renderPowerChart(aHistoryPoints);});
oLayoutController?.refresh?.('manual');
/**
 * Obnoví data po návratu na viditelnou stránku.
 * Vstupy: žádné.
 * Výstup: `void` – znovu vyhodnotí data po návratu na viditelnou stránku.
 */
const fnVisibilityChange=()=>{if(document.hidden){updateAutoRefreshUi();return;}softRefresh({fromVisibility:true});};
document.addEventListener('visibilitychange',fnVisibilityChange);
/**
 * Odpojí obslužné události a zastaví časovače aplikace.
 * Vstupy: žádné.
 * Výstup: `void` – uvolní časovače, posluchače a aktivní operace aplikace.
 */
function fnCleanup(){
 if(bDisposed)return;
 bDisposed=true;oLifetime.abort();if(nHistory3dFrame)cancelAnimationFrame(nHistory3dFrame);
 archiveOpenSpatialWindow.current?.close();
 clearTimeout(vTimer);clearInterval(vSoftRefreshTimer);clearInterval(vSoftRefreshTick);
 document.removeEventListener('visibilitychange',fnVisibilityChange);
 oSettingsFormController?.destroy?.();oToolbarController?.destroy?.();oLayoutController?.destroy?.();oAboutController?.destroy?.();CORE.notifications.clear();
}

 // Publish cleanup before the first asynchronous startup request.
 fnCurrentCleanup=fnCleanup;
 try{const oValues=await oSettingsClient.load();if(bDisposed)return fnCleanup;nRefreshSeconds=Number(oValues.refreshSeconds)||2;bAnalysisCanConfigure=oValues.canConfigure===true;applyHistoryPreferences(oValues);applyArchivePreferences(oValues);}catch(_){}
 bArchivePreferencesReady=true;
 if(bDisposed)return fnCleanup;
 await loadStatus();
 void loadDailyRevenue();
 void loadBatteryTotals();
 if(bDisposed)return fnCleanup;
 schedule();
 scheduleSoftRefresh();
 return fnCleanup;
}

/**
 * Inicializuje zdroje, překlady a první zobrazení GridSight.
 * Vstupy: žádné.
 * Výstup: `Promise<void>` – ověří Core, vytvoří rozhraní a zahájí načítání.
 */
async function start(){
 const oRoot=document.getElementById('linea-monitor');
 if(!oRoot||bPageClosed||bStarted)return;
 bStarted=true;
 const oCore=window.HcSharedAppCore;
 if(!oCore){
  showStartupError(oRoot,t(APP,'Application could not be started'),t(APP,'Shared App Core is missing, disabled or temporarily unavailable.'));
  return;
 }
 try{
  oCore.assertCompatible(oRoot.dataset.requiredCoreVersion||'0.18.8');
  if(Number(oCore.apiVersion)!==Number(oRoot.dataset.requiredCoreApiVersion||1))throw new Error('Unsupported Shared App Core API version.');
  const fnCleanup=await mountApplication(oRoot,oCore);
  if(bPageClosed)fnCleanup();else fnCurrentCleanup=fnCleanup;
 }catch(oError){
  fnCurrentCleanup?.();fnCurrentCleanup=null;
  if(bPageClosed)return;
  showStartupError(oRoot,t(APP,'Application could not be started'),oError instanceof Error?oError.message:String(oError));
 }
}

// A persisted page is frozen by the browser and resumes with its controllers intact.
window.addEventListener('pagehide',/**
 * Obslouží událost rozhraní.
 * Vstupy: `oEvent` (object).
 * Výstup: `void` – provede vedlejší účinek.
 */ oEvent=>{
 if(oEvent.persisted)return;
 bPageClosed=true;
 if(typeof fnCurrentCleanup==='function')fnCurrentCleanup();
 fnCurrentCleanup=null;
});

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else void start();
})();
