<?php

declare(strict_types=1);

use OCA\HcGridSight\AppInfo\Application;
use OCP\Util;

// Historie: 2026-11-23 – predikce FVE a domu mají ikonky ve vlastních kartách; odstraněna duplicita SPOT.
// Historie: 2026-12-16 – stálé názvy CSS/JS, verzi a cache zajišťuje Nextcloud loader.
// Historie: 2026-12-18 – About má vlastní stránku; navigace je výsuvná na všech šířkách.
// Historie: 2026-12-27 – import a dlouhodobá energetická historie se zdroji.
// Historie: 2026-12-28 – ouško navigace a kompaktní výběr historie.
// Historie: 2026-12-28 – sjednocená dlouhodobá historie, součty a grafy.
// Historie: 2026-12-28 – nastavení osobních barev a jednotek historie.
// Historie: 2026-12-28 – čtyři karty, spojená kvalita měření a časový 3D graf.
// Shared App Core 0.18.8: jediný podporovaný statický start.
// Pořadí assetů je závazné: Core CSS, app CSS, Core JS, app JS.
Util::addStyle('hc_shared_app_core', 'workspace');
Util::addStyle(Application::APP_ID, 'style');
Util::addScript('hc_shared_app_core', 'hc_shared_app_core');
Util::addScript(Application::APP_ID, 'app');
?>
<div
    id="linea-monitor"
    data-app-version="<?php p($_['appVersion']); ?>"
    data-required-core-version="<?php p($_['requiredCoreVersion']); ?>"
    data-required-core-api-version="<?php p($_['requiredCoreApiVersion']); ?>"
    data-core-download-url="<?php p($_['coreDownloadUrl']); ?>"
></div>

<template id="lm-app-shell-template">
    <header class="lm-header hc-shared-app-core-layout__header">
        <div class="lm-title-wrap">
            <div class="lm-brand" aria-hidden="true">⚡</div>
            <div class="lm-title-text">
                <h2>
                    <span class="lm-title-name">GridSight</span>
                    <span class="lm-title-version">v<?php p($_['appVersion']); ?></span>
                    <span id="lm-source-age" class="lm-title-source-age" title="<?php p($l->t('Age of the main LINEA source snapshot.')); ?>">—</span>
                </h2>
                <span id="lm-api-version" hidden>LINEA API —</span>
            </div>
        </div>
        <div class="lm-header-actions">
            <span id="lm-auto-refresh" class="lm-auto-refresh" title="<?php p($l->t('Automatic refresh updates data without reloading the page.')); ?>">⟳ <?php p($l->t('Auto')); ?> 5 min · <span id="lm-auto-refresh-countdown">5:00</span></span>
            <span id="lm-connection" class="lm-status lm-status-wait"><span class="lm-dot"></span><?php p($l->t('Connecting')); ?></span>
            <div id="lm-core-toolbar" class="lm-core-toolbar-host"></div>
        </div>
    </header>
    <div class="lm-nav-handle">
        <button id="lm-open-nav" type="button" aria-controls="lm-tabs" aria-expanded="false" aria-label="<?php p($l->t('Menu')); ?>" title="<?php p($l->t('Menu')); ?>"><span aria-hidden="true">›</span></button>

        <nav id="lm-tabs" class="lm-tabs hc-shared-app-core-layout__toolbar" aria-label="<?php p($l->t('LINEA sections')); ?>">
            <div class="lm-nav-heading"><strong>GridSight <small>v<?php p($_['appVersion']); ?></small></strong><button id="lm-close-nav" type="button" aria-label="<?php p($l->t('Close')); ?>">×</button></div>
            <button type="button" class="lm-tab active" data-tab="live"><?php p($l->t('LIVE')); ?></button>
            <button type="button" class="lm-tab" data-tab="history"><?php p($l->t('HISTORY')); ?></button>
            <button type="button" class="lm-tab" data-tab="ess">ESS</button>
            <button type="button" class="lm-tab" data-tab="collector"><?php p($l->t('Collection')); ?></button>
            <button type="button" class="lm-tab" data-tab="events"><?php p($l->t('Event log')); ?></button>
            <button type="button" class="lm-tab" data-tab="analysis"><?php p($l->t('ANALYTICS')); ?></button>

            <button type="button" class="lm-tab" data-tab="settings"><?php p($l->t('Settings')); ?></button>
            <button type="button" class="lm-tab" data-tab="about"><?php p($l->t('About')); ?></button>
        </nav>
    </div>
    <button id="lm-nav-backdrop" type="button" aria-label="<?php p($l->t('Close')); ?>" tabindex="-1" hidden></button>

    <main class="lm-main hc-shared-app-core-layout__content">
      <section class="lm-view hc-shared-app-core-view">
        <div class="lm-scroll-owner hc-shared-app-core-scroll-area">
        <section id="lm-tab-live" class="lm-tab-panel active">
            <div id="lm-error" class="lm-alert" role="status" aria-live="polite" hidden></div>

            <section class="lm-energy-cockpit">
                <article class="lm-card lm-energy-panel lm-energy-grid">
                    <div class="lm-energy-head">
                        <div><span class="lm-energy-icon">⚡</span><div><h3><?php p($l->t('Grid')); ?></h3><small><?php p($l->t('To / from grid')); ?></small></div></div>
                        <div class="lm-energy-now"><strong><span id="lm-grid-power">—</span> W</strong><small id="lm-grid-badge">—</small></div>
                    </div>
                    <div class="lm-phase-with-temp lm-grid-phases">
                        <div><span>L1</span><strong id="lm-grid-l1">—</strong></div>
                        <div><span>L2</span><strong id="lm-grid-l2">—</strong></div>
                        <div><span>L3</span><strong id="lm-grid-l3">—</strong></div>
                    </div>
                    <div class="lm-energy-footer lm-grid-today">
                        <span class="lm-grid-out"><em><i aria-hidden="true">←</i> <?php p($l->t('To grid')); ?></em><b id="lm-vrm-export">—</b></span>
                        <span class="lm-grid-in"><em><i aria-hidden="true">→</i> <?php p($l->t('From grid')); ?></em><b id="lm-vrm-import">—</b></span>
                        <span class="lm-grid-balance"><?php p($l->t('Balance')); ?> <b id="lm-grid-day-balance">—</b></span>
                    </div>
                    <span id="lm-grid-direction" hidden>W</span><span id="lm-grid-tech-total" hidden>—</span>
                </article>

                <article class="lm-card lm-energy-panel lm-energy-house">
                    <div class="lm-energy-head">
                        <div><span class="lm-energy-icon">🏠</span><div><h3><?php p($l->t('House consumption')); ?></h3><small>L1 · L2 · L3 + <?php p($l->t('temperatures')); ?></small></div></div>
                        <div class="lm-energy-now"><strong><span id="lm-house-power">—</span> W</strong><small><?php p($l->t('instantaneous')); ?></small></div>
                    </div>
                    <div class="lm-phase-with-temp">
                        <div><span>L1</span><strong id="lm-house-l1">—</strong><small id="lm-house-temp-l1">🌡 —</small></div>
                        <div><span>L2</span><strong id="lm-house-l2">—</strong><small id="lm-house-temp-l2">🌡 —</small></div>
                        <div><span>L3</span><strong id="lm-house-l3">—</strong><small id="lm-house-temp-l3">🌡 —</small></div>
                    </div>
                    <div class="lm-energy-footer lm-daily-footer">
                        <span>🌡 Rack <b id="lm-house-rack-temp">—</b></span>
                        <span><?php p($l->t('Consumed today')); ?> <b id="lm-vrm-cons">—</b></span>
                        <span><span class="lm-daily-forecast-icon" aria-hidden="true">🏠</span> <?php p($l->t('Day estimate')); ?> <b id="lm-forecast-cons">—</b></span>
                    </div>
                </article>

                <article class="lm-card lm-energy-panel lm-energy-pv">
                    <div class="lm-energy-head">
                        <div><span class="lm-energy-icon">☀</span><div><h3><?php p($l->t('PV production')); ?></h3><small><?php p($l->t('PV strings')); ?> / MPPT</small></div></div>
                        <div class="lm-energy-now"><strong><span id="lm-pv-power">—</span> W</strong><small><?php p($l->t('instantaneous')); ?></small></div>
                    </div>
                    <div id="lm-pv-strings" class="lm-energy-lines"><div class="lm-empty">—</div></div>
                    <div class="lm-energy-footer lm-daily-footer lm-pv-daily-footer">
                        <span><?php p($l->t('Produced today')); ?> <b id="lm-vrm-pv">—</b></span>
                        <span><span class="lm-daily-forecast-icon" aria-hidden="true">☀</span> <?php p($l->t('Day estimate')); ?> <b id="lm-forecast-pv">—</b></span>
                    </div>
                    <span id="lm-pv-yield" hidden>—</span>
                </article>

                <article class="lm-card lm-energy-panel lm-energy-battery">
                    <div class="lm-energy-head">
                        <div><span class="lm-energy-icon">🔋</span><div><h3><?php p($l->t('Battery')); ?></h3></div></div>
                        <div class="lm-energy-now"><strong><span id="lm-battery-soc">—</span> %</strong><small id="lm-battery-power">—</small></div>
                    </div>
                    <div class="lm-battery-bar"><i id="lm-battery-fill"></i></div>
                    <div class="lm-battery-facts">
                        <div><span><?php p($l->t('Current')); ?></span><b id="lm-batt-current">—</b></div>
                        <div><span><?php p($l->t('Voltage')); ?></span><b id="lm-batt-voltage">—</b></div>
                        <div><span>🌡 Rack</span><b id="lm-batt-rack-temp">—</b></div>
                        <div><span>BatteryLife SOC</span><b id="lm-batt-limit">—</b></div>
                    </div>
                    <div class="lm-battery-energy">
                        <span>↥ <?php p($l->t('Charged total')); ?> <b id="lm-vrm-batt-charge">—</b></span>
                        <span>↧ <?php p($l->t('Discharged total')); ?> <b id="lm-vrm-batt-discharge">—</b></span>
                        <span>↔ <?php p($l->t('Battery balance total')); ?> <b id="lm-battery-energy-balance">—</b></span>
                        <span>◉ <?php p($l->t('Battery efficiency')); ?> <b id="lm-battery-efficiency">—</b></span>
                    </div>
                    <small id="lm-battery-total-period" class="lm-battery-total-period">—</small>
                </article>
            </section>



            <section class="lm-live-secondary-grid">
                <section class="lm-card lm-spot-panel">
                    <div class="lm-card-head"><h3><span class="lm-section-icon">💰</span><?php p($l->t('SPOT, weather and daylight')); ?></h3><span class="lm-pill lm-pill-readonly">READ-ONLY</span></div>
                    <div class="lm-spot-main">
                        <div class="lm-spot-price"><small><?php p($l->t('Current SPOT price')); ?></small><strong id="lm-spot">—</strong></div>
                        <div class="lm-spot-statuses">
                            <span><?php p($l->t('Sale permission')); ?> <b id="lm-spot-export-state" class="lm-spot-permission">—</b></span>
                            <span><?php p($l->t('SPOT threshold')); ?> <b id="lm-spot-threshold">—</b></span>
                        </div>
                    </div>
                    <!-- 1.0.6: jediná souhrnná karta denního prodeje; Kč a kWh patří k témuž období. -->
                    <section class="lm-spot-today-sale" aria-label="<?php p($l->t("Today's SPOT sale")); ?>">
                        <div class="lm-spot-today-sale-line">
                            <strong class="lm-spot-today-sale-label"><?php p($l->t("Today's SPOT sale")); ?></strong>
                            <span class="lm-spot-sale-amount" aria-live="polite">
                                <strong id="lm-spot-sale-value" title="<?php p($l->t('Estimated gross SPOT value of measured exports, not the final invoiced payment.')); ?>">—</strong>
                                <span class="lm-spot-sale-connector"><?php p($l->t('for')); ?></span>
                                <strong id="lm-spot-sale-kwh" title="<?php p($l->t('Measured energy exported to the grid today, from completed five-minute intervals.')); ?>">—</strong>
                            </span>
                        </div>
                    </section>
                    <!-- Oficiální denní meze SPOT převzaté z LINEA, bez přepočtu z grafu. -->
                    <div class="lm-spot-day-extremes" title="<?php p($l->t('Official daily SPOT values from LINEA, not calculated by GridSight.')); ?>">
                        <div class="lm-spot-day-extreme"><strong><?php p($l->t('Today')); ?></strong><span><?php p($l->t('Minimum')); ?> <b id="lm-spot-min-today">—</b></span><span><?php p($l->t('Maximum')); ?> <b id="lm-spot-max-today">—</b></span></div>
                        <div class="lm-spot-day-extreme"><strong><?php p($l->t('Tomorrow')); ?></strong><span><?php p($l->t('Minimum')); ?> <b id="lm-spot-min-tomorrow">—</b></span><span><?php p($l->t('Maximum')); ?> <b id="lm-spot-max-tomorrow">—</b></span></div>
                    </div>
                    <div id="lm-spot-price-chart" class="lm-spot-price-chart"><div class="lm-empty">—</div></div>
                    <div id="lm-forecast-series-note" class="lm-forecast-series-note">—</div>
                    <div class="lm-weather-strip">
                        <div><span>☁</span><small><?php p($l->t('Weather')); ?></small><strong id="lm-weather-today">—</strong></div>
                        <div><span>🌅</span><small><?php p($l->t('Sun')); ?></small><strong id="lm-sun">—</strong></div>
                        <div><span>☀</span><small><?php p($l->t('Day length')); ?></small><strong id="lm-day-length">—</strong></div>
                        <div><span>🌧</span><small><?php p($l->t('Rain probability')); ?></small><strong id="lm-weather-rain">—</strong></div>
                    </div>
                    <span id="lm-weather-trend" hidden>—</span>
                </section>

                <section class="lm-card lm-climate-panel">
                    <div class="lm-card-head"><h3><span class="lm-section-icon">❄</span><?php p($l->t('Climate')); ?> <span class="lm-help-tip" tabindex="0" title="<?php p($l->t('Daikin Onecta: state, temperatures, setpoint, energy, error and firmware.')); ?>">?</span></h3><span id="lm-climate-updated" class="lm-age">—</span></div>
                    <div id="lm-climate" class="lm-climate-grid"><div class="lm-empty">—</div></div>
                    <section class="lm-ups-compact" aria-label="UPS">
                        <div class="lm-ups-title"><strong>🔋 UPS</strong><span id="lm-ups-age" class="lm-age">—</span></div>
                        <div id="lm-ups-summary" class="lm-ups-summary"><div class="lm-empty">—</div></div>
                        <details class="lm-details lm-ups-details"><summary><?php p($l->t('UPS details')); ?> <span>▸</span></summary><div id="lm-ups-details" class="lm-list"><div class="lm-empty">—</div></div></details>
                    </section>
                </section>

                <article class="lm-card lm-shelly-ups-card">
                    <div class="lm-card-head"><h3><span class="lm-section-icon">🔥</span>Shelly / <?php p($l->t('Sensors')); ?> / <?php p($l->t('Devices')); ?> <span class="lm-help-tip" tabindex="0" title="<?php p($l->t('Shelly smoke detectors first, then other Shelly devices and UPS operating data from NUT.')); ?>">?</span></h3><span id="lm-shelly-updated" class="lm-age">—</span></div>
                    <div class="lm-subhead"><strong>🔥 <?php p($l->t('Smoke detectors')); ?></strong></div>
                    <div id="lm-smoke" class="lm-list"><div class="lm-empty">—</div></div>
                    <div class="lm-separator"></div>
                    <div class="lm-subhead"><strong>🔌 <?php p($l->t('Other Shelly devices')); ?></strong></div>
                    <div id="lm-shelly-primary" class="lm-switch-grid lm-shelly-primary"><div class="lm-empty">—</div></div>
                    <details class="lm-details lm-shelly-more"><summary><?php p($l->t('Other Shelly devices')); ?> · <span id="lm-shelly-more-count">0</span></summary><div id="lm-shelly" class="lm-switch-grid"><div class="lm-empty">—</div></div></details>
                </article>
            </section>

        </section>

        <section id="lm-tab-history" class="lm-tab-panel">
            <div class="lm-history-toolbar">
                <h3><?php p($l->t('History')); ?></h3>
                <div class="lm-period-nav" role="group" aria-label="<?php p($l->t('History range')); ?>">
                    <button type="button" id="lm-period-prev" aria-label="<?php p($l->t('Previous period')); ?>" title="<?php p($l->t('Previous period')); ?>" disabled>‹</button>
                    <button type="button" id="lm-period-toggle" aria-expanded="false" aria-controls="lm-period-panel"><span id="lm-period-label"><?php p($l->t('This year')); ?></span><span aria-hidden="true">⌄</span></button>
                    <button type="button" id="lm-period-next" aria-label="<?php p($l->t('Next period')); ?>" title="<?php p($l->t('Next period')); ?>" disabled>›</button>
                </div>
                <div class="lm-period-selection" id="lm-period-selection" aria-live="polite">
                    <span><?php p($l->t('Source priority')); ?>: <strong id="lm-period-source">—</strong></span>
                    <span><?php p($l->t('Resolution')); ?>: <strong id="lm-period-resolution">—</strong></span>
                    <span><?php p($l->t('Energy metric')); ?>: <strong id="lm-period-metric">—</strong></span>
                    <span id="lm-period-dates"></span>
                </div>
                <section id="lm-period-panel" aria-label="<?php p($l->t('History range')); ?>" hidden>
                    <div class="lm-period-panel-head">
                        <h4><?php p($l->t('History range')); ?></h4>
                        <button type="button" id="lm-period-close" aria-label="<?php p($l->t('Close')); ?>">×</button>
                    </div>
                    <div class="lm-period-panel-grid">
                        <div>
                            <h4><?php p($l->t('Preset periods')); ?></h4>
                            <div class="lm-period-presets" role="group" aria-label="<?php p($l->t('Preset periods')); ?>">
                                <button type="button" data-history-range="1h">1 h</button>
                                <button type="button" data-history-range="6h">6 h</button>
                                <button type="button" data-history-range="24h">24 h</button>
                                <button type="button" data-history-range="7d"><?php p($l->t('7 days')); ?></button>
                                <button type="button" data-history-range="30d"><?php p($l->t('30 days')); ?></button>
                                <button type="button" data-history-range="today"><?php p($l->t('Today')); ?></button>
                                <button type="button" data-history-range="yesterday"><?php p($l->t('Yesterday')); ?></button>
                                <button type="button" data-history-range="two-days"><?php p($l->t('Two days')); ?></button>
                                <button type="button" data-history-range="3m"><?php p($l->t('3 months')); ?></button>
                                <button type="button" data-history-range="this-half-year"><?php p($l->t('This half-year')); ?></button>
                                <button type="button" data-history-range="this-year" class="active"><?php p($l->t('This year')); ?></button>
                                <button type="button" data-history-range="6m"><?php p($l->t('6 months')); ?></button>
                                <button type="button" data-history-range="12m"><?php p($l->t('12 months')); ?></button>
                                <button type="button" data-history-range="2y"><?php p($l->t('2 years')); ?></button>
                                <button type="button" data-history-range="all"><?php p($l->t('All')); ?></button>
                            </div>
                        </div>
                        <div class="lm-period-options">
                            <h4><?php p($l->t('Custom period')); ?></h4>
                            <div class="lm-period-date-fields">
                                <label><?php p($l->t('Period from')); ?> <input type="date" id="lm-archive-from" required></label>
                                <label><?php p($l->t('Period to (inclusive)')); ?> <input type="date" id="lm-archive-to" required></label>
                            </div>
                            <p id="lm-archive-interval-note" class="lm-help" aria-live="polite"></p>
                            <button type="button" class="primary" id="lm-archive-load"><?php p($l->t('Show')); ?></button>
                            <h4><?php p($l->t('Settings')); ?></h4>
                            <label><?php p($l->t('Source priority')); ?>
                                <select id="lm-archive-mode">
                                    <optgroup label="<?php p($l->t('Priority with fallback')); ?>">
                                        <option value="auto"><?php p($l->t('Prefer EG.D')); ?> → VRM → NR</option>
                                        <option value="prefer-vrm">VRM → EG.D → NR</option>
                                        <option value="prefer-linea">NR → EG.D → VRM</option>
                                    </optgroup>
                                    <optgroup label="<?php p($l->t('Exclusive sources')); ?>">
                                        <option value="only-egd"><?php p($l->t('Only EG.D (grid exchange)')); ?></option>
                                        <option value="vrm"><?php p($l->t('Only VRM')); ?></option>
                                        <option value="linea"><?php p($l->t('Only Node-RED')); ?></option>
                                    </optgroup>
                                    <optgroup label="<?php p($l->t('Comparison')); ?>">
                                        <option value="compare"><?php p($l->t('Comparison')); ?> NR / VRM</option>
                                        <option value="difference"><?php p($l->t('Difference')); ?> NR − VRM</option>
                                    </optgroup>
                                </select>
                            </label>
                            <label><?php p($l->t('Resolution')); ?>
                                <select id="lm-archive-group">
                                    <option value="interval" disabled hidden><?php p($l->t('15-minute measurements')); ?></option>
                                    <option value="auto" selected><?php p($l->t('Automatic')); ?></option>
                                    <option value="day"><?php p($l->t('Days')); ?></option>
                                    <option value="month"><?php p($l->t('Months')); ?></option>
                                    <option value="year"><?php p($l->t('Years')); ?></option>
                                </select>
                            </label>
                            <label><?php p($l->t('Energy metric')); ?>
                                <select id="lm-archive-metric">
                                    <option value="all"><?php p($l->t('All energy flows')); ?></option>
                                    <option value="pv"><?php p($l->t('PV production')); ?></option>
                                    <option value="house"><?php p($l->t('House consumption')); ?></option>
                                    <option value="grid"><?php p($l->t('Grid')); ?> · <?php p($l->t('Purchase')); ?> / <?php p($l->t('Sale')); ?></option>
                                    <option value="net"><?php p($l->t('Net grid import')); ?></option>
                                    <option value="battery"><?php p($l->t('Battery')); ?> · <?php p($l->t('Battery charge')); ?> / <?php p($l->t('Battery discharge')); ?></option>
                                    <option value="direct"><?php p($l->t('Direct PV consumption')); ?></option>
                                    <option value="batteryHouse"><?php p($l->t('Consumption from battery')); ?></option>
                                    <option value="gridHouse"><?php p($l->t('Direct grid consumption')); ?></option>
                                    <option value="pvShare"><?php p($l->t('Direct PV share')); ?> (%)</option>
                                    <option value="batteryShare"><?php p($l->t('Battery share')); ?> (%)</option>
                                    <option value="spot"><?php p($l->t('SPOT price')); ?></option>
                                    <option value="gridShare"><?php p($l->t('Direct grid share')); ?> (%)</option>
                                </select>
                            </label>
                        </div>
                    </div>
                </section>
            </div>
            <details id="lm-archive-overview" class="lm-card lm-archive-overview" open>
                <summary><?php p($l->t('Long-term energy history')); ?></summary>
                <div class="lm-archive-card">
                    <details id="lm-archive-lifetime" class="lm-archive-section" open>
                        <summary><?php p($l->t('Since monitoring began')); ?></summary>
                        <div id="lm-archive-lifetime-status" class="lm-help" role="status"></div>
                        <div id="lm-archive-lifetime-summary"></div>
                    </details>
                    <section class="lm-archive-section">
                        <h4><?php p($l->t('Energy overview for the selected period')); ?></h4>
                        <div id="lm-archive-status" role="status" class="lm-help"></div>
                        <div id="lm-archive-summary"></div>
                        <div id="lm-archive-selected-metric" class="lm-archive-selected-metric" hidden></div>
                    </section>
                    <details id="lm-archive-measurement-details" class="lm-archive-section lm-archive-measurement-details">
                            <summary><?php p($l->t('Measurement details')); ?></summary>
                            <div id="lm-archive-measurement-status" class="lm-help"></div>
                            <div id="lm-archive-measurement-summary"></div>
                            <div id="lm-archive-coverage"></div>
                    </details>
                    <div class="lm-archive-chart-tools">
                        <h4><?php p($l->t('Energy flow history')); ?></h4>
                        <div class="lm-range-tabs" role="group" aria-label="<?php p($l->t('Chart type')); ?>">
                            <button type="button" data-archive-kind="bars" aria-pressed="true" class="active"><?php p($l->t('Columns')); ?></button>
                            <button type="button" data-archive-kind="lines" aria-pressed="false"><?php p($l->t('Lines')); ?></button>
                            <button type="button" data-archive-kind="pies" aria-pressed="false"><?php p($l->t('Pie charts')); ?></button>
                            <button type="button" data-archive-kind="spatial" aria-pressed="false"><?php p($l->t('3D in time')); ?></button>
                        </div>
                        <div id="lm-archive-dimension-tools" class="lm-range-tabs" role="group">
                            <button type="button" data-archive-view="2d" aria-pressed="true" class="active">2D</button>
                            <button type="button" data-archive-view="3d" aria-pressed="false">3D</button>
                        </div>
                    </div>
                    <p id="lm-archive-direction-hint" class="lm-help" hidden><?php p($l->t('Positive: purchase / charge. Negative: sale / discharge.')); ?></p>
                    <div id="lm-archive-source-legend" class="lm-archive-colors"><span><i class="egd"></i>EG.D</span><span><i class="vrm"></i>VRM</span><span><i class="linea"></i>NR / LINEA</span><span><i class="mixed"></i><?php p($l->t('Total')); ?> / <?php p($l->t('Difference')); ?></span></div>
                    <div id="lm-archive-graph" class="lm-archive-graph" tabindex="0"></div>
                    <p id="lm-archive-graph-detail" class="lm-help" aria-live="polite"></p>
                    <details id="lm-archive-values" class="lm-archive-section" open>
                        <summary><?php p($l->t('Values by period')); ?></summary>
                        <div id="lm-archive-table" class="lm-archive-scroll"></div>
                    </details>
                </div>
            <details id="lm-archive-measured" class="lm-archive-section" hidden>
                <summary><?php p($l->t('Measured LINEA history')); ?> · 2D / 3D</summary>
                <p class="lm-help"><?php p($l->t('This detailed power chart always uses original Node-RED measurements.')); ?> <?php p($l->t('VRM provides daily totals only.')); ?></p>
            <div id="lm-history-error" class="lm-alert" hidden></div>
            <p id="lm-history-range-status" class="lm-help" role="status"></p>
            <div class="lm-range-tabs" role="group"><button type="button" data-history-view="2d" class="active" aria-pressed="true">2D</button><button type="button" data-history-view="3d" aria-pressed="false">3D</button></div>
            <div id="lm-history-2d">
            <section class="lm-card lm-history-overview">
                <div class="lm-card-head"><div><h3>📈 <?php p($l->t('Energy flow history')); ?></h3><small><?php p($l->t('Energy overview for the selected period')); ?></small></div><span id="lm-history-meta" class="lm-age">—</span></div>
                <div class="lm-history-summary lm-history-summary-inline">
                    <article><span>☀ <?php p($l->t('PV production')); ?></span><strong id="lm-h-pv-kwh">—</strong></article>
                    <article><span>🏠 <?php p($l->t('Consumption')); ?></span><strong id="lm-h-house-kwh">—</strong></article>
                    <article><span>⚡ ↓ <?php p($l->t('Purchase')); ?></span><strong id="lm-h-import-kwh">—</strong></article>
                    <article><span>⚡ ↑ <?php p($l->t('Sale')); ?></span><strong id="lm-h-export-kwh">—</strong></article>
                    <article><span>💰 <?php p($l->t('Sale')); ?> · SPOT</span><strong id="lm-h-export-value">—</strong><small>CZK</small></article>
                    <article><span>🔋 ↥ <?php p($l->t('Charged to battery')); ?></span><strong id="lm-h-batt-charge-kwh">—</strong></article>
                    <article><span>🔋 ↧ <?php p($l->t('Discharged from battery')); ?></span><strong id="lm-h-batt-discharge-kwh">—</strong></article>
                </div>
                <div class="lm-history-chart-tools"><div class="lm-chart-legend"><button type="button" data-series="pv" class="pv active"><?php p($l->t('PV')); ?></button><button type="button" data-series="house" class="house active"><?php p($l->t('House')); ?></button><button type="button" data-series="grid" class="grid active"><?php p($l->t('Grid')); ?></button><button type="button" data-series="export" class="export active"><?php p($l->t('Sale power')); ?></button><button type="button" data-series="battery" class="battery active"><?php p($l->t('Battery')); ?></button><button type="button" data-series="soc" class="soc active">🔋 SOC</button><button type="button" data-series="spot" class="spot active">💰 SPOT</button><button type="button" data-series="batteryTemp" class="battery-temp active"><?php p($l->t('Battery temperature')); ?></button><button type="button" data-series="rackTemp" class="rack-temp active"><?php p($l->t('Rack temperature')); ?></button><button type="button" data-series="inverter1Temp" class="inverter-1-temp active"><?php p($l->t('Inverter')); ?> 1</button><button type="button" data-series="inverter2Temp" class="inverter-2-temp active"><?php p($l->t('Inverter')); ?> 2</button><button type="button" data-series="inverter3Temp" class="inverter-3-temp active"><?php p($l->t('Inverter')); ?> 3</button><button type="button" data-series="forecastPv" class="forecast-pv active">☀ <?php p($l->t('PV forecast')); ?></button><button type="button" data-series="forecastHouse" class="forecast-house active">🏠 <?php p($l->t('Consumption forecast')); ?></button></div><button type="button" id="lm-history-zoom-reset" class="lm-zoom-reset" hidden>↺ <?php p($l->t('Reset')); ?></button></div>
                <div id="lm-history-power-chart" class="lm-chart"><div class="lm-empty"><?php p($l->t('No historical data have been stored yet.')); ?></div></div>
            </section>
            </div>
            <section id="lm-history-3d" class="lm-card" hidden>
                <div class="lm-3d-tools">
                    <label><?php p($l->t('Parameter')); ?> <select id="lm-3d-series"></select></label>
                    <label><?php p($l->t('Low values')); ?> <input type="color" id="lm-3d-low" value="#176cbd"></label>
                    <label><?php p($l->t('High values')); ?> <input type="color" id="lm-3d-high" value="#ffbd32"></label>
                    <label><?php p($l->t('Missing data')); ?> <input type="color" id="lm-3d-gap" value="#000000"></label>
                    <label><?php p($l->t('Smoothing')); ?> <input type="range" id="lm-3d-smooth" min="0" max="100" value="0"></label>
                    <button type="button" id="lm-3d-reset" title="<?php p($l->t('Home view')); ?>" aria-label="<?php p($l->t('Home view')); ?>">⌂</button>
                </div>
                <p><?php p($l->t('Drag to rotate; Shift to roll; right drag to move; wheel to zoom.')); ?></p>
                <canvas id="lm-3d-canvas" tabindex="0" aria-label="3D"></canvas><p id="lm-3d-hint" aria-live="polite"></p>
            </section>
            </details>
            </details>
        </section>
        <section id="lm-tab-ess" class="lm-tab-panel">
            <article class="lm-card lm-ess-page">
                <div class="lm-card-head"><div><h3>🔋 ESS</h3><small>LINEA / GridSight · <?php p($l->t('Read-only')); ?></small></div><span id="lm-ess-state" class="lm-pill">—</span></div>
                <p id="lm-ess-reason" class="lm-ess-reason">—</p>
                <div class="lm-ess-overview">
                    <div><span>Grid point</span><strong id="lm-grid-point">—</strong></div>
                    <div><span><?php p($l->t('Prediction')); ?></span><strong id="lm-prediction">—</strong></div>
                </div>
                <div class="lm-ess-page-grid">
                    <section><h4><?php p($l->t('Switches')); ?></h4><dl id="lm-ess-switches" class="lm-kv lm-kv-compact"></dl></section>
                    <section><h4><?php p($l->t('Settings')); ?></h4><dl id="lm-ess-settings" class="lm-kv lm-kv-compact"></dl></section>
                </div>
                <section class="lm-ess-times"><h4><?php p($l->t('Times')); ?></h4>
                    <dl class="lm-kv lm-kv-compact">
                        <div><dt>Delay Charging</dt><dd id="lm-delay-window">—</dd></div>
                        <div><dt><?php p($l->t('Morning peak')); ?></dt><dd id="lm-morning-hours">—</dd></div>
                        <div><dt><?php p($l->t('Evening peak')); ?></dt><dd id="lm-evening-hours">—</dd></div>
                    </dl>
                </section>
            </article>
        </section>

        <section id="lm-tab-collector" class="lm-tab-panel">
            <section class="lm-card lm-collector-card">
                <div class="lm-card-head"><h3>🛠 <?php p($l->t('Technical history collection data')); ?></h3><span id="lm-history-state" class="lm-pill">—</span></div>
                    <dl class="lm-kv">
                        <div><dt>Fast collector</dt><dd id="lm-history-fast-state">—</dd></div>
                        <div><dt><?php p($l->t('Last 5-minute aggregate')); ?> <span class="lm-help-tip" tabindex="0" title="<?php p($l->t('Time of the last successful write of a completed five-minute interval to the Nextcloud database.')); ?>">?</span></dt><dd id="lm-history-last">—</dd></div>
                        <div><dt><?php p($l->t('5-minute blocks in DB')); ?></dt><dd id="lm-history-count">—</dd></div>
                        <div><dt>RAM buffer <span class="lm-help-tip" tabindex="0" title="<?php p($l->t('Number of one-second samples currently held only in memory. Maximum is 3600, approximately the last hour.')); ?>">?</span></dt><dd id="lm-history-buffer">—</dd></div>
                        <div><dt><?php p($l->t('Successful polls / errors')); ?></dt><dd id="lm-history-polls">—</dd></div>
                        <div><dt><?php p($l->t('Chart resolution')); ?></dt><dd id="lm-history-resolution">—</dd></div>
                        <div><dt><?php p($l->t('GridSight database size')); ?></dt><dd id="lm-history-db-size">—</dd></div>
                        <div><dt><?php p($l->t('Database size checked')); ?></dt><dd id="lm-history-db-size-checked">—</dd></div>
                    </dl>
                    <p class="lm-help"><?php p($l->t('Database size is a cached technical value and is refreshed at most once per hour, not with every sample.')); ?></p>
                    <p class="lm-help"><?php p($l->t('The database does not receive a random instantaneous state. Power, SOC and phases are calculated as time-weighted averages; minimum and maximum are preserved and energy is integrated. Outages and stale data are excluded from energy.')); ?></p>
            </section>
        </section>
        <section id="lm-tab-events" class="lm-tab-panel">
            <article class="lm-card lm-history-events-card"><div class="lm-card-head"><div><h3><?php p($l->t('Event log')); ?></h3><small><?php p($l->t('Last 100 state changes, independent of the chart range.')); ?></small></div><span class="lm-help-tip" tabindex="0" title="<?php p($l->t('Changes of important states captured while storing history: UPS, smoke, stale data and selected ESS states.')); ?>">?</span></div><div id="lm-history-events" class="lm-event-list"><div class="lm-empty"><?php p($l->t('No events yet.')); ?></div></div></article>
        </section>
        <section id="lm-tab-analysis" class="lm-tab-panel">
            <nav class="lm-analysis-actions" aria-label="<?php p($l->t('Analysis')); ?>">
              <button type="button" data-analysis-pane="reports"><?php p($l->t('ED.G reports')); ?></button>
              <button type="button" data-analysis-pane="contracts"><?php p($l->t('Contracts and prices')); ?></button>
              <button type="button" data-analysis-pane="hdo"><?php p($l->t('HDO settings')); ?></button>
              <button type="button" data-analysis-pane="results"><?php p($l->t('Analysis')); ?></button>
              <button type="button" data-analysis-pane="sales">Delta Green</button>
            </nav><div data-analysis-view="reports">
            <section class="lm-card lm-analytics-intro"><div class="lm-card-head"><h3>📥 <?php p($l->t('Data for electricity analysis')); ?></h3><span class="lm-pill">ED.G · HDO</span></div><p><?php p($l->t('Import measurements and save contracts, total tariffs and HDO schedules here. Calculations are on the Analysis tab.')); ?></p></section>
            <div id="lm-analysis-data-error" class="lm-alert" hidden></div>
            <section class="lm-card lm-analysis-controls"><div class="lm-card-head"><h3><?php p($l->t('Monthly ED.G reports')); ?></h3></div>
                <div id="lm-analysis-dropzone" class="lm-analysis-dropzone" role="button" tabindex="0" aria-label="<?php p($l->t('Drop ED.G XLSX here or click to choose a file')); ?>" hidden>
                    <strong>⇩ <?php p($l->t('Drop ED.G XLSX here')); ?></strong>
                    <span><?php p($l->t('or click to choose a file')); ?></span>
                </div>
                <input id="lm-analysis-file" type="file" multiple accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
                <p id="lm-analysis-import-state" class="lm-help" role="status"></p>
                <button type="button" id="lm-report-export"><?php p($l->t('Export selected to ZIP')); ?></button><div id="lm-analysis-imports" class="lm-analysis-imports"></div>
            </section>
            <section id="lm-report-details" hidden>
                <h3 id="lm-report-detail-title"></h3>
                <p><?php p($l->t('Daily totals sum the imported ED.G quarter hours for each day. Quarter-hour measurements show the original imported intervals.')); ?></p>
            <details class="lm-card lm-analysis-table-details"><summary><?php p($l->t('ED.G daily totals')); ?></summary><div id="lm-analysis-days" class="lm-analysis-days"></div></details>
            <details class="lm-card lm-analysis-table-details"><summary><?php p($l->t('ED.G quarter-hour measurements')); ?></summary><div class="lm-analysis-actions"><label><?php p($l->t('Day')); ?> <select id="lm-analysis-day"></select></label></div><div id="lm-analysis-intervals" class="lm-analysis-table-wrap"></div></details>
            </section>
            </div><div data-analysis-view="settings" hidden><details open class="lm-card lm-analysis-profile"><summary><?php p($l->t('Connection, price list and HDO periods')); ?></summary>
                <form id="lm-analysis-profile-form" class="lm-analysis-form">
                    <label>EAN <input name="ean" inputmode="numeric" maxlength="18"></label><label><?php p($l->t('Distributor')); ?> <input name="distributor"></label>
                    <label><?php p($l->t('Meter type')); ?> <input name="meterType"></label><label><?php p($l->t('Distribution tariff')); ?> <input name="distributionTariff"></label><label><?php p($l->t('Main breaker')); ?> <input name="mainBreaker"></label>
                    <label><?php p($l->t('Usage')); ?> <input name="usage"></label>
                    <div class="lm-analysis-wide lm-analysis-section-head"><h4><?php p($l->t('Contract history')); ?></h4><button type="button" id="lm-analysis-add-contract"><?php p($l->t('Add contract')); ?></button></div>
                    <p class="lm-analysis-wide lm-help"><?php p($l->t('Supply start and contract duration determine its end. Keep previous contracts as separate rows.')); ?></p>
                    <div class="lm-analysis-wide lm-analysis-row-list" id="lm-analysis-contract-rows"></div>
                    <div class="lm-analysis-wide lm-analysis-section-head"><h4><?php p($l->t('Total price history')); ?></h4><button type="button" id="lm-analysis-add-price"><?php p($l->t('Add price list')); ?></button></div>
                    <p class="lm-analysis-wide lm-help"><?php p($l->t('Enter combined VT/NT without the optional green fee, including supply, distribution, taxes and VAT. The green fee is added once if contracted. Each combined price lasts at most through December; add a row when regulated prices change.')); ?></p>
                    <label class="lm-analysis-wide lm-analysis-unit-label"><?php p($l->t('Price entry unit')); ?>
                        <select id="lm-analysis-price-unit"><option value="MWh">Kč/MWh</option><option value="kWh">Kč/kWh</option></select></label>
                    <div class="lm-analysis-wide lm-analysis-row-list" id="lm-analysis-price-rows"></div>
                    <label class="lm-analysis-wide"><?php p($l->t('HDO periods: from;to;NT windows')); ?>
                        <textarea name="hdoSchedules" rows="4" placeholder="2026-10-01;2027-03-31;00:00-09:00,10:00-12:00"></textarea></label>
                    <div class="lm-analysis-wide lm-analysis-actions"><label><?php p($l->t('Load saved connection profile JSON')); ?> <input id="lm-analysis-profile-file" type="file" accept=".json,application/json"></label><button type="submit" class="primary"><?php p($l->t('Save profile')); ?></button></div>
                </form><p id="lm-analysis-profile-state" class="lm-help" role="status"></p>
                <p id="lm-analysis-stored-profile" class="lm-analysis-stored-profile" role="status"></p>
                <p data-hdo-only id="lm-analysis-shelly-status" class="lm-analysis-stored-profile" role="status"></p>
                <p data-hdo-only class="lm-help"><?php p($l->t('HDO windows use GMT+1 in winter and GMT+2 in summer, with automatic daylight-saving changes. Where no saved HDO schedule applies, GridSight uses the available history of the Shelly input named Noční proud, channel 0. It recognizes NT only after a nearly complete day confirms the 20-hour versus 4-hour pattern. Missing readings remain unknown.')); ?></p>
                <p data-hdo-only id="lm-analysis-stored-hdo" class="lm-help"></p>
            </details>
        </div>
        <div data-analysis-view="results" hidden>
            <section class="lm-card lm-analytics-intro"><div class="lm-card-head"><h3>📊 <?php p($l->t('Electricity analysis')); ?></h3><span class="lm-pill">ED.G · LINEA</span></div><p><?php p($l->t('Distributor measurements are separate from LINEA estimates. Prices include VAT; calculations are estimates, not an invoice.')); ?></p></section>
            <div id="lm-analysis-error" class="lm-alert" hidden></div>
            <section class="lm-card lm-analysis-controls"><div class="lm-analysis-actions"><label><?php p($l->t('Report month')); ?> <select id="lm-analysis-month"></select></label></div></section>
            <div id="lm-analysis-summary" class="lm-analysis-summary"></div>

        </div>
        <section data-analysis-view="sales" class="lm-card" hidden>
            <h3><?php p($l->t('Delta Green · sale statements')); ?></h3>
            <p><?php p($l->t('Actual payment compared with gross SPOT calculation. The difference may include fees and sale terms. VT/NT are not distinguished here.')); ?></p>
            <form id="lm-sale-form" class="lm-analysis-form">
                <input name="id" type="hidden">
                <label><?php p($l->t('Period from')); ?> <input name="from" type="date" required></label>
                <label><?php p($l->t('Period to (inclusive)')); ?> <input name="to" type="date" required></label>
                <label><?php p($l->t('Total payment CZK')); ?> <input name="amountCzk" type="number" step="0.01" required></label>
                <label><?php p($l->t('Production / sale EAN')); ?> <input name="saleEan" maxlength="18"></label>
                <label><?php p($l->t('Document number')); ?> <input name="document" maxlength="80"></label>
                <div><button type="submit"><?php p($l->t('Save statement')); ?></button><button type="reset"><?php p($l->t('New record')); ?></button></div>
            </form><p id="lm-sale-state" role="status"></p><div id="lm-sale-list"></div>
        </section></section>
        <section id="lm-tab-settings" class="lm-tab-panel">
            <article class="lm-card lm-history-appearance">
                <div class="lm-card-head"><h3><?php p($l->t('History appearance')); ?></h3></div>
                <form id="lm-history-appearance-form">
                    <label class="lm-appearance-unit"><?php p($l->t('Energy units')); ?>
                        <select name="historyEnergyUnit">
                            <option value="kwh"><?php p($l->t('Always kWh')); ?></option>
                            <option value="auto"><?php p($l->t('Automatic')); ?> (kWh, MWh, GWh, TWh)</option>
                        </select>
                    </label>
                    <label class="lm-appearance-checkbox"><input type="checkbox" name="historyCardColors" checked> <?php p($l->t('Colored card backgrounds')); ?></label>
                    <div class="lm-appearance-colors">
                        <label><?php p($l->t('Grid')); ?> <input type="color" name="historyColorGrid" value="#df666c"></label>
                        <label><?php p($l->t('Battery')); ?> <input type="color" name="historyColorBattery" value="#78afd3"></label>
                        <label><?php p($l->t('PV production')); ?> <input type="color" name="historyColorPv" value="#e0b56d"></label>
                        <label><?php p($l->t('House consumption')); ?> <input type="color" name="historyColorHouse" value="#91c36b"></label>
                    </div>
                    <div class="lm-appearance-actions">
                        <button id="lm-history-appearance-reset" type="button"><?php p($l->t('Default colors')); ?></button>
                        <button type="submit" class="primary"><?php p($l->t('Save')); ?></button>
                    </div>
                    <p id="lm-history-appearance-status" class="lm-help" role="status" aria-live="polite"></p>
                </form>
            </article>
            <article id="lm-import-card" class="lm-card lm-archive-card" hidden>
                <div class="lm-card-head"><h3><?php p($l->t('Import and history management')); ?></h3></div>
                <p class="lm-help"><?php p($l->t('HEHF 1.0.0 · Victron VRM · JSON. LINEA measurements remain unchanged.')); ?></p>
                <div class="lm-archive-controls">
                    <label><?php p($l->t('Target installation')); ?>
                        <select id="lm-import-target"><option value="default"><?php p($l->t('Current GridSight installation')); ?></option></select>
                    </label>
                    <label><?php p($l->t('Local JSON file')); ?><input type="file" id="lm-import-file" accept=".json,application/json"></label>
                    <label><?php p($l->t('Nextcloud file path')); ?><input id="lm-import-path" type="text" placeholder="/history.json"></label>
                    <button type="button" id="lm-import-picker"><?php p($l->t('Choose Nextcloud file')); ?></button>
                    <button type="button" id="lm-import-preview"><?php p($l->t('Validate and preview')); ?></button>
                    <button type="button" class="primary" id="lm-import-commit" disabled><?php p($l->t('Import history')); ?></button>
                </div>
                <progress id="lm-import-progress" hidden></progress>
                <p id="lm-import-status" role="status"></p>
                <div id="lm-import-preview-data"></div>
                <h4><?php p($l->t('Import history')); ?></h4>
                <div id="lm-import-list" class="lm-archive-scroll"></div>
            </article>
            <article class="lm-card lm-settings-page"><div class="lm-card-head"><h3><?php p($l->t('LINEA connection')); ?></h3></div><div id="lm-settings-page-host"><div class="lm-empty"><?php p($l->t('Loading…')); ?></div></div></article>
        </section>
        <section id="lm-tab-about" class="lm-tab-panel">
            <article class="lm-card lm-about-page" aria-label="<?php p($l->t('About')); ?>">
                <section id="lm-core-about" class="lm-about"></section>
            </article>
        </section>
        </div>
      </section>
    </main>

    <template id="lm-settings-dialog-template">
      <div class="lm-settings-dialog-content">
        <div id="lm-settings-form-host"></div>
        <p class="lm-help"><?php p($l->t('History uses a fast 1-second collector. Second-level values remain in RAM; one aggregate is written to the database every 5 minutes. A Nextcloud background job only supervises whether the collector is running and attempts to restart it after a restart.')); ?></p>
        <p class="lm-help"><?php p($l->t('The browser does not connect to Node-RED directly. Nextcloud reads LINEA API server-side.')); ?></p>
        <p class="lm-help"><strong><?php p($l->t('Supported public API:')); ?></strong> LINEA API 1.x · read-only. <?php p($l->t('The internal data schema number is not shown in the user interface.')); ?></p>
        <div id="lm-test-result" class="lm-test-result" role="status" aria-live="polite"></div>
      </div>
    </template>
</template>
