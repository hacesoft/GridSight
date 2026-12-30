# Changelog

## 1.2.17 – 2026-12-30

- Added the dedicated English changelog required by CP21. All changelog variants are included unchanged in the public source and both runtime archives, with validation of the current version and nonempty release notes. Application functionality and database are unchanged.

## 1.2.16 – 2026-12-30

- Fixed release packaging for Publisher 0.3.44: the public source candidate uses the `-full-source.zip` suffix; the RAW-SOURCE input is not regenerated during the build. Verified public source completeness and runtime archive parity. No feature, settings or database migration changes.

## 1.2.15 – 2026-12-29

- Five-minute history refresh retains the last valid values, scroll, expanded details, camera and sections. Unchanged data are not redrawn; failed refreshes retain the previous snapshot.
- 3D in time displays the full selected period without paging. Actual hourly measurements are fetched in bounded batches, never synthesized from daily VRM.
- Connected surfaces use three available corners and isolated measured cells; missing readings remain missing.
- Signed color scale with an explicit zero, live Z section, sliding X and Y sections.
- Separate interactive window with PNG, SVG and clipboard export. No database migration.

## 1.2.14 – 2026-12-28

- Switch between original columns and a connected color-coded surface in 3D in time. Real calendar points connect only where neighbouring observations exist; gaps and repeated local times are not interpolated.
- Optional local smoothing of isolated extreme peaks affects rendering only; point details retain original and displayed values. Surface colors encode rendered Z height.
- Independent X and Y projections, select a row/column by clicking a point or using selectors, readable separate lines on mobile. Per-user preferences, no migration.

## 1.2.13 – 2026-12-28

- Corrected the calendar-based 3D time chart: monthly grouping shows X = days 1–31 and Y = individual calendar months; daily grouping shows X = hours 00:00–24:00 and Y = dates. Yearly grouping shows individual months.
- Hourly values use actual non-overlapping NR and EG.D measurements fetched in pages of up to seven days. Missing values remain empty; VRM daily totals are never divided into imaginary hours. Daily-only metrics and modes retain their measured daily chart with an explicit explanation. SPOT retains actual prices and time-weighted averages. No migration.

## 1.2.12 – 2026-12-28

- House and PV breakdown pies now include the same available total as their cards; measured energy without a known breakdown has a separate gray sector, with no inferred physical flows.
- The rotatable 3D time chart uses two calendar axes: time of day × date, day of month × month, month × year, or year × decade. Select a metric separately; Z is its measured value. Gaps, repeated local times and separate AC/DC measurements are preserved.
- SPOT price history in CZK/kWh uses stored NR/LINEA prices, including zero and negative prices. Short calendar periods show hours; longer periods use time-weighted averages and do not estimate missing prices. No migration.

## 1.2.11 – 2026-12-28

- Lifetime summary, All, custom date ranges and charts use the same source mode. All resolves actual first/last dates of allowed sources; identical full ranges reuse one response.
- Pie charts use the same measured totals as energy cards, including zero and explicitly marked partial records. Detailed VRM routing and AC/DC battery figures remain separate.
- Replaced the misleading consumption/export share with a balance check: PV + purchase versus house + sale. The difference is not a measured loss; incomplete coverage is shown. No database migration.

## 1.2.10 – 2026-12-28

- Four energy cards in grid (purchase and sale), battery (charge and discharge), PV and house order. New red, blue, warm yellow and green defaults, while preserving custom colors.
- One expandable measurement quality overview for both time ranges.
- Dedicated rotatable 3D time chart using the same time groups, sources, totals and directions. The original NR power surface remains available in NR-only mode. No migration.

## 1.2.9 – 2026-12-28

- History summary cards have solar, house, electricity pylon and battery icons, colored backgrounds and personal color preferences.
- Energy defaults to kWh; optional automatic scaling to MWh, GWh or TWh affects display only, not the stored values, calculations or database schema.

## 1.2.8 – 2026-12-28

- Compact day.month.year date ranges, with time and UTC offset changes preserved.
- Collapsed history shows the selected metric or flow group; expand for measurement coverage, sources and additional totals. Independent persisted lifetime and period detail states.
- Responsive mobile summaries, no database changes.

## 1.2.7 – 2026-12-28

- Unified long-term history: collapsible lifetime totals, selected-period totals, graph and collapsible value table. Section state and chart type are personal preferences.
- Paired grid and battery directions, 2D/3D columns, lines and pie charts from common complete records; AC/DC kept separate.
- Lifetime totals use EG.D → VRM → NR independently of filters; selected period respects source priority. No schema or measurement changes.

## 1.2.6 – 2026-12-28

- Left-edge navigation handle below the header; fixed GridSight title line height.
- Compact history period picker with previous/next arrows, presets, custom dates, source priority, metric and resolution; current selections remain visible.
- Navigation steps through adjacent calendar periods of equal length or precise hourly windows of completed quarter-hours, preserving personal settings and source data. No database migration.

## 1.2.5 – 2026-12-27

- Default 2D/3D energy overview shows six main metrics, each with its own total and source coverage, using the same boundaries and grouping as the upper history.
- A single API response supplies all main flows; source selection is per day, interval and metric. Exclusive EG.D shows grid exchange only.
- Detailed LINEA power, SOC, temperatures, forecasts and SPOT are available only in the Only Node-RED mode. Diagnostic or stale responses cannot replace another range's chart summary. Daily VRM totals are never converted to an invented power trace.
- No database schema or measurement changes.

## 1.2.4 – 2026-12-27

- Automatic resolution follows the actual period: 15-minute intervals for 1/6/24 hours, daily through 93 days, monthly thereafter, yearly beyond approximately 10 years.
- Choosing a quick range restores automatic resolution; manual resolution remains available and is saved for the active period. The former monthly default no longer overrides automatic grouping.
- Both 2D/3D energy charts and the table use the same grouping. No energy-data or database-schema changes.

## 1.2.3 – 2026-12-27

- EG.D priority applies only to grid import, export and net exchange; other metrics and missing complete measurements fall back to VRM and then NR.
- The previous saved EG.D preference maps to priority with fallback. Explicit exclusive EG.D is a separate grid-exchange-only choice; unsupported metrics are disabled.
- Both energy charts share the same source selection; unrelated EG.D quantities cannot be interpreted as PV or battery data. No database migration or measurement changes.

## 1.2.2 – 2026-12-27

- Collapsible long-term history, persisted overview state, 2D/3D view and custom dates.
- Both energy charts share the same source-priority, time range, metric and aggregation model; missing measurements remain missing.
- Separate measured LINEA 2D/3D view uses identical time bounds, fills gaps with non-overlapping stored resolutions and does not extend the selected axis for forecasts.
- Stale requests and inconsistent calendar periods corrected. No history schema or write changes.
- Separate stored source coverage and actually selected days, with explicit units and approximate durations.

## 1.2.1 – 2026-12-27

- Fix the VRM import and deletion row lock using a parameter-bound update compatible with Nextcloud DBAL and MariaDB, including zero changed-row counts.
- No database schema or existing data changes; extend lock and rollback regression tests.

## 1.2.0 – 2026-12-27

- Import Victron VRM daily energy flows (HEHF 1.0.0) from a local file or Nextcloud Files with validation before commit.
- Trim empty leading history, preserve zeros, unknown values and internal missing days, respect local calendar time.
- Separate transactional import registry, deduplication and conflict versions; deleting an import leaves LINEA and other imports intact.
- Long-term energy history with saved EG.D → VRM → Node-RED source priority, alternative priorities, strict source modes, comparison and difference. Daily, monthly and yearly summaries, measured EG.D/LINEA quarter-hours and a new Two days range.
- Keep VRM AC battery flows separate from LINEA DC totals and retain existing 2D/3D charts and accounting.

## 1.1.1 – 2026-12-22

- Compact dashboard widget with consistent spacing, wrapping and theme-aware button contrast.

## 1.1.0 – 2026-12-21

- Redesigned dashboard widget with grid, house, battery and PV cards, daily energy totals, SOC, temperature and PV forecast.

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
