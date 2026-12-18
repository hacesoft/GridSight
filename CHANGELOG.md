# Changelog

## 1.0.11 – 2026-12-18

- Replaced horizontal navigation with a left slide-out menu on all screen sizes.
- About is the last menu item and has its own page, independent of Settings.

## 1.0.10 – 2026-12-18

- The About section now has its own clearly separated card on the Settings page.
- It remains rendered by HaCeSOFT Shared App Core and is independent of LINEA settings loading.
- No changes to LINEA API, energy data, database migrations, or the collector.

## 1.0.9 – 2026-12-16

- Unified resilient LINEA API client for LIVE and the history collector: bounded timeouts, limited transient retries, API contract validation.
- LIVE preserves visibly marked old readings during outages and automatically restores the configured polling interval after recovery.
- The collector rejects stale or unavailable energy samples and avoids repetitive outage logs.
- Stable runtime CSS/JS filenames in accordance with the HaCeSOFT standard.

## 1.0.8 – 2026-11-23
- Removed the duplicate PV and consumption forecasts from the LIVE SPOT card.
- Added matching sun and house icons beside the existing daily forecast figures in the PV production and house consumption cards.
- No changes to data sources, energy calculations, history, LINEA API, migrations or database.


## 1.0.7 – 2026-11-23
- Display cumulative **charged / discharged / balance** since the first GridSight history record instead of Node-RED restart counters.
- Daily, hourly, 15-minute and 5-minute rollups are counted only once; the history start date is visible.
- No database migration or LINEA API changes; 12 locales and additional regression tests.

## 1.0.6 – 2026-11-22
- Combined today’s exported energy and gross SPOT revenue in **one compact SPOT sale panel** as **CZK for kWh**.
- Export permission and SPOT threshold are unchanged. Values use the same history API as 1.0.5.
- Preserved incomplete-pricing handling, light/dark mode and all 12 locales. No collector, LINEA API or database changes.

## 1.0.5 – 2026-11-22
- Separated the grid sale permission from today's SPOT export energy and gross revenue in the LIVE SPOT card.
- Shows the existing `exportKWh` and `saleCzk` history data separately; missing SPOT pricing hides only revenue, not measured exported energy.
- Improved light/dark layout and wording to distinguish gross estimated SPOT value from final settlement.
- No changes to database schema, collector, pricing algorithms or LINEA API.

## 1.0.4 – 2026-11-22
- Displays official daily SPOT minimum/maximum for today and tomorrow, when published by LINEA API.
- Separate per-day database records with no computation from hourly series.
- Additive migration preserving history, all 12 locales and documented code.
- Requires LINEA API to expose the official `minPrice/maxPrice` fields.


## 1.0.3 — 2026-11-22

- Linked to the independent [LINEA project](https://github.com/hacesoft/Linea) as GridSight’s live data source in the Nextcloud App Store description.
- Added the LINEA/Node-RED read-only API relationship to Czech and English guides without changing the API or data field reference.
- No monitoring behavior changes; versioned assets refresh after upgrading.

## 1.0.2 — 2026-11-22

- Aligned English and Czech README structure with the Hacesoft FamilyTree documentation layout.
- Display the existing GridSight screenshot directly from GitHub in the README and overview guides.
- Use the same GitHub screenshot for the App Store image and its small thumbnail.
- Updated versioned assets for reliable cache refresh after upgrading; monitoring and API behavior remain unchanged.

## 1.0.1 — 2026-11-21

- Documented internal Hungarian-style variable prefixes and added Czech input/output contracts for functions and callbacks.

- Temporary Node-RED / LINEA API outages show a friendly informational notice without cURL diagnostics and automatically recover when the connection returns.
- Transport outages are distinguished from incompatible API contracts and actual application errors.
- Light and dark UI surfaces, labels, forms and chart texts now follow the current Nextcloud theme.
- Versioned 1.0.1 assets to avoid stale browser caches.
- Expanded multilingual feature descriptions, Czech/English guides and UI translations.
- Documented the 18-step installer; added an optional Hungarian UI translation.


## 1.0.0 — 2026-10-20

First public GridSight release for Nextcloud 35.

### Features
- Live photovoltaic production, home consumption and grid-flow overview.
- Measurement history, interactive charts and energy totals.
- Electricity price and billing analysis.

### Compatibility
- Nextcloud 35, PHP 8.3+.
- Requires HC Shared App Core 0.18.8 or newer.
