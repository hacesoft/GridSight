/**
 * HaCeSOFT GridSight – widget nástěnky, legenda maďarské notace.
 * Historie: 2026-11-22 – kontrola typů a komentářů.
 * Historie: 2026-12-21 – čtyři energetické karty a denní bilance.
 * s – řetězec, n – číslo, o – objekt, v – smíšená hodnota,
 * b – logická hodnota, a – pole, m – mapa, fn – funkce.
 */
(() => {
'use strict';
const APP='hc_gridsight';

// -----------------------------------------------------------------------------
/**
 * Escapuje lokalizovaný text pro HTML.
 * Vstupy: sText (string) – text. Výstup: string – bezpečný HTML text.
 */
function esc(sText) {
    return String(sText).replace(/[&<>"']/g, sChar => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[sChar]));
}

// -----------------------------------------------------------------------------
/**
 * Ověří číselné měření bez záměny chybějící hodnoty za nulu.
 * Vstupy: vValue (mixed). Výstup: boolean – platnost čísla.
 */
function valid(vValue) {
    return (typeof vValue === 'number' || (typeof vValue === 'string' && vValue.trim() !== '')) && Number.isFinite(Number(vValue));
}

// -----------------------------------------------------------------------------
/**
 * Formátuje měření v jazyce prohlížeče.
 * Vstupy: vValue (mixed), sUnit (string), nDigits (number).
 * Výstup: string – měření s jednotkou nebo pomlčka.
 */
function format(vValue, sUnit, nDigits = 0) {
    return valid(vValue) ? Number(vValue).toLocaleString(undefined, {minimumFractionDigits:nDigits, maximumFractionDigits:nDigits}) + ' ' + sUnit : '—';
}

// -----------------------------------------------------------------------------
/**
 * Inicializuje samostatnou instanci widgetu a periodické čtení LINEA API.
 * Vstupy: oEl (HTMLElement) – kořen widgetu. Výstup: void.
 */
function mount(oEl) {
    const fnLabel = sKey => esc(t(APP, sKey));
    const sUrl = esc(OC.generateUrl('/apps/' + APP + '/'));
    oEl.innerHTML = `<div class="lm-widget"><div class="lm-widget-status" data-field="status" role="status">${fnLabel('Connecting')}</div>
      <div class="lm-widget-grid">
        <div class="lmw-card lmw-grid"><span>⇄ ${fnLabel('Grid')} (GRID)</span><strong data-field="grid">—</strong><div class="lmw-details"><span>${fnLabel('Grid import today')}</span><b data-field="import">—</b><span>${fnLabel('Grid export today')}</span><b data-field="export">—</b></div></div>
        <div class="lmw-card lmw-house"><span>⌂ ${fnLabel('House')}</span><strong data-field="house">—</strong><div class="lmw-details"><span>${fnLabel('Consumption today')}</span><b data-field="consumption">—</b></div></div>
        <div class="lmw-card lmw-battery"><span>▰ ${fnLabel('Battery')}</span><strong data-field="battery">—</strong><div class="lmw-details"><div class="lmw-pair"><span>SOC</span><b data-field="soc">—</b></div><div class="lmw-track" aria-hidden="true"><i data-field="bar"></i></div><span>${fnLabel('Battery temperature')}</span><b data-field="temp">—</b></div></div>
        <div class="lmw-card lmw-pv"><span>☀ ${fnLabel('PV')}</span><strong data-field="pv">—</strong><div class="lmw-details"><span>${fnLabel('Production forecast today')}</span><b data-field="forecast">—</b><span>${fnLabel('Actual production today')}</span><b data-field="yield">—</b></div></div>
      </div><a class="button primary" href="${sUrl}">${fnLabel('Open GridSight')}</a></div>`;
    let nDelay = 10000;

    // -------------------------------------------------------------------------
    /**
     * Zapíše text pouze do aktuální instance widgetu.
     * Vstupy: sField (string), sText (string). Výstup: void.
     */
    function set(sField, sText) {
        oEl.querySelector(`[data-field="${sField}"]`).textContent = sText;
    }

    // -------------------------------------------------------------------------
    /**
     * Načte a zobrazí platná měření; při výpadku označí poslední snímek.
     * Vstupy: žádné. Výstup: Promise<void> – naplánuje další čtení po dokončení.
     */
    async function load() {
        try {
            const oResponse = await fetch(OC.generateUrl('/apps/' + APP + '/api/linea/status'), {cache:'no-store', headers:{requesttoken:OC.requestToken}, signal:AbortSignal.timeout(20000)});
            const oJson = await oResponse.json();
            const oStatus = oJson.data;
            if (!oResponse.ok || !oJson.ok || oStatus?.api?.name !== 'LINEA API' || Number.parseInt(String(oStatus.api.version).split('.')[0],10) !== 1 || oStatus.api.readOnly !== true) throw new Error('LINEA');
            const oEnergy = oStatus.energy?.available === true ? oStatus.energy : {};
            const oToday = oStatus.vrm?.available === true ? (oStatus.vrm.data?.today || {}) : {};
            const oForecast = oStatus.forecast?.available === true ? (oStatus.forecast.data || oStatus.forecast) : {};
            set('grid', format(oEnergy.grid?.powerW,'W'));
            set('house', format(oEnergy.house?.powerW,'W'));
            set('battery', format(oEnergy.battery?.powerW,'W'));
            set('pv', format(oEnergy.pv?.powerW,'W'));
            set('import', format(oToday.gridImportKWh,'kWh',2));
            set('export', format(oToday.gridExportKWh,'kWh',2));
            set('consumption', format(oToday.consumptionKWh,'kWh',2));
            set('yield', format(oToday.pvYieldKWh,'kWh',2));
            set('forecast', format(oForecast.solarYieldForecastKWh,'kWh',2));
            const vSoc = oEnergy.battery?.socPct;
            const bSoc = valid(vSoc) && Number(vSoc) >= 0 && Number(vSoc) <= 100;
            set('soc', format(bSoc ? vSoc : null,'%'));
            oEl.querySelector('[data-field="bar"]').style.width = (bSoc ? Number(vSoc) : 0) + '%';
            set('temp', format(oStatus.hcTemperatures?.batteryTempC,'°C',1));
            set('status', t(APP,oStatus.system?.stale ? 'Stale data' : 'LINEA online'));
            nDelay = 10000;
        } catch (oError) {
            set('status', t(APP,'LINEA offline'));
            nDelay = Math.min(60000,nDelay * 2);
        } finally {
            if (oEl.isConnected) setTimeout(load,nDelay);
        }
    }
    load();
}
OCA.Dashboard.register(APP,mount);
})();
