# Energy history import and source priority (GridSight 1.2.17)

In **Settings → Import and history management**, an administrator chooses an HEHF 1.0.0 JSON file from the computer or Nextcloud Files (or enters the path relative to their Files folder). Confirm the current GridSight installation, validate the file, check its effective date range, new/existing/conflicting days, overlaps and sample, then import. The server validates again and checks the preview hash. Invalid files are rejected atomically; the file limit is 10 MiB and 20,000 days, subject to Nextcloud upload limits.

VRM data is stored separately from LINEA and EG.D; no existing measurements, accounting or persistent battery counters are overwritten. Exact repeated records share storage, different versions are preserved and excluded from automatic VRM selection until the conflicting import is removed. Import deletion leaves shared records belonging to other imports intact. The first import establishes the VRM site and time zone for this single installation; incompatible sites/zones are rejected. No VRM credentials or MQTT are required.

## Source priority

The source selector is inside the period picker in History; the active priority remains visible when closed. Default priority is **Prefer EG.D → VRM → Node-RED**; other metrics and missing complete grid values use the next available source. Alternatively prefer VRM or Node-RED. Explicit exclusive sources are Only EG.D (grid exchange), Only VRM or Only Node-RED. In exclusive EG.D mode only grid import, export and net exchange can be selected; switching from another metric selects grid import. The legacy saved EG.D setting maps to the fallback priority in 1.2.3. Comparison and Difference compare LINEA and VRM on common complete days. The source, metric, grouping and range preset are saved in personal Nextcloud preferences.

Priority is applied per available metric and day (complete data first); a partial LINEA measurement may be shown with an explicit incomplete-data marker if no complete alternative exists. Strict modes never use another source. EG.D supplies grid imports and exports only, including their derived net import. No PV production, household consumption or battery flows are invented from EG.D. Missing values and dates are not zeros; empty leading VRM dates are trimmed. Aggregations show known-day counts and source provenance. Comparisons use aligned, complete days, with no percentage deviation for a zero VRM reference.

1h, 6h and 24h use measured completed 15-minute intervals from EG.D and LINEA only. VRM daily records are never split into shorter intervals. Two days means yesterday and today in local time. Longer ranges support day, month, year and custom dates. Original detailed 2D/3D power charts remain available separately and always show Node-RED measurements.

AC battery flows from VRM and DC measurements from LINEA are not comparable; mixed periods show separate source totals. Battery contribution to household consumption does not necessarily originate from PV. The VRM kwh field is a check total, not household consumption or PV production.

LINEA coverage must reach 99.5% for complete daily or interval values; per-sensor historical coverage is not available. UTC-only daily aggregates that cross a local day boundary are excluded from local comparisons. EG.D uses consecutive complete quarter-hours. Day lengths follow the archive time zone including daylight saving.

The additive Nextcloud migration 009003 creates separate import, immutable day version, membership and lock tables. Imports and removal are serialized transactions. Original flows retain JSON numeric precision, null and original millisecond timestamp. Regression tests use isolated storage and synthetic data; production migration should be verified on a test backup before upgrading a live installation.

## Unified history selection since 1.2.2

The top overview is collapsible. Both energy charts use identical data, dates, source priority and resolution; 3D columns represent the same values as 2D. The lower chart can also change the selected metric. Stored source days are shown separately from days actually used for the selected metric and priority; stored days may overlap. EG.D measures grid exchange, not total PV generation. Non-contiguous days have an approximate duration (365/30 days) alongside the exact count. Short periods count measured quarter-hour intervals. Missing measurements are not zero. The collapsed state, 2D/3D mode and custom dates are personal preferences. The separate LINEA power and telemetry detail uses the same range.

## Automatic resolution from 1.2.4

Quick range buttons restore automatic resolution. The 1/6/24-hour periods retain actual completed 15-minute intervals. Date ranges up to 93 days (including 30 days and three months) show one bar and row per calendar day, including gaps; 94 to 3660 days default to months, and longer ranges to years. Automatic resolution also applies to custom dates. For daily data, users can manually select days, months or years; the manual preference for the active period is restored when reopening the app. A new quick range restores automatic resolution. The previous implicit monthly setting is not carried into the new preference. Both energy charts share the same grouping, time boundaries, sources and values.

## Unified source priority for all energy charts from 1.2.5

The default 2D/3D energy overview shows all six main flows (PV, household consumption, import, export, battery charge and discharge). Each metric has its own kWh scale, identical boundaries and grouping as the upper history, total, coverage counts and colors of the sources actually used. A single metric can also be selected. Battery AC/DC totals stay separate. Exclusive EG.D shows only import and export (net import is also available individually); comparison includes only comparable metrics. The optional API parameter `flows=1` returns the six flows in one response; the legacy contract is unchanged without it.

The original detailed LINEA power, SOC, temperature, SPOT and forecast chart is available only in the Only Node-RED mode. Other modes display actual energy measurements from the selected sources, never invented power or temperatures from VRM. Short periods retain measured quarter-hour data and do not distribute VRM daily totals across them.

## Compact controls from 1.2.6

The left-edge handle below the logo opens and closes navigation. In History, open the center period button for presets or enter custom start/end dates and select Show. Source priority, resolution and metric are in the same panel and take effect immediately. The active settings and exact dates remain visible below the header. Arrows step through equally long adjacent calendar periods (the latest window is bounded by today) or precise hourly windows. They are disabled for All. The hourly anchor is saved as a personal preference; select a preset again to return to the rolling current range. No measurements are changed.

## Unified long-term history from 1.2.7

- The lifetime overview covers all monitoring dates permitted by the active source mode. From 1.2.11 both summaries use the same source preference; the period filter limits only the selected-period summary.
- Grid combines purchase and sale; Battery combines charge and discharge. Positive values mean purchase/charge and negative values mean sale/discharge. VRM AC and NR DC energy are not added together.
- Column and line charts share energy values and time buckets; 3D is a visual depth effect. Lines are not instantaneous power and preserve gaps.
- From 1.2.11 the main pies use the same available measured totals as the cards and state coverage per flow. Consumption and export are outputs in the balance check rather than a pie. Original VRM flow data enable household-energy and PV-destination compositions. AC and DC battery compositions are separate. A zero denominator has no percentage; comparison differences are not pie shares.
- The lifetime overview and period table each remember their collapsed state; the chart type is also a personal preference. Detailed Node-RED telemetry remains available in NR-only mode within the same card.

## Compact date ranges and measurement details from 1.2.8

- Date labels use day.month.year, e.g. 10–15.12.2026 or 28.11. – 15.12.2026. Interval times remain visible; changes of UTC offset, including daylight-saving transitions, show both offsets. Stored ISO dates, API values and query boundaries are unchanged.
- The collapsed selected-period summary shows only the chosen metric, both grid/battery directions, or all major flows when requested. Measurement details reveal the other totals, coverage, available/used sources, missing values and conflicts.
- Lifetime and selected-period measurement details are independently collapsible and persisted in personal Nextcloud preferences; the period values table remains independently collapsible.

## History appearance from 1.2.9

Settings → History appearance allows each user to enable or disable tinted card backgrounds, change the PV, house, grid and battery colors separately, and reset the palette. **Always kWh** is the default energy unit preference. **Automatic** scales values to MWh, GWh or TWh as appropriate (e.g. 25,887.42 kWh → 25.88742 MWh). Each chart axis uses a single unit; tables, cards and details are individually formatted. Preferences are stored per Nextcloud user; source values and calculations remain unchanged.

## Four energy cards and 3D in time from 1.2.10

Both summaries use the same order: grid (purchase/sale), battery (charge/discharge), PV and house. Unavailable values are dashes; AC/DC remain separate. One expandable quality table shows lifetime and selected-period coverage. New default palette: red, blue, yellow and green. Prior default colors are replaced automatically while different custom colors are preserved.

The **3D in time** chart uses a rotatable calendar grid with finer measured cells within the same selected dates (see below). Drag to rotate and use the zoom or reset controls. The original NR-only measured power surface remains available.


## Consistent period, totals and energy balance from 1.2.11

All resolves the actual first and last days of the allowed sources. Custom dates are synchronized from the server. Identical dates and source mode return identical measured data, regardless of the period selector. Hourly presets show precise times; confirming unchanged dates keeps the exact hourly window, while changed dates select whole days.

The lifetime and selected summaries use the same priority. Main pies show the same available totals as the cards and report coverage per flow. Incomplete coverage does not represent a complete energy balance. Detailed VRM routing shares use only matching measured VRM records. AC and DC battery data remain separate.

Inputs = PV production + grid purchases; outputs = house consumption + grid export. Their difference can reflect battery energy change, losses, metering boundaries or missing records. It is not a measured loss or an inferred battery flow.


## Matching breakdown totals, calendar 3D and historical SPOT in 1.2.12

House and PV breakdowns match the corresponding selected totals. A gray sector identifies measured energy without a known physical breakdown; VRM routing is never extrapolated to other sources.

From 1.2.13, monthly grouping in 3D in time uses X = days 1–31 and Y = calendar month/year; daily grouping uses X = hours 00:00–24:00 and Y = date; yearly grouping uses X = months and Y = year. Z is the selected measurement. Short rolling ranges retain measured quarter hours. Hourly pages use actual non-overlapping NR and EG.D records (API range=hours, at most seven local days). VRM provides daily totals, which are never divided into imaginary hours; daily-only modes or metrics use the measured daily grid with an explanation. Cards and tables keep their selected grouping. Missing values remain empty, repeated local times have separate cells, and direction and AC/DC selection stay outside the grid.

Select SPOT price (CZK/kWh) in Energy metric to view stored NR/LINEA prices. Stored hourly prices take priority, with non-overlapping legacy price blocks as fallback. Automatic calendar periods up to seven days show hourly prices; longer views yield time-weighted averages for the selected resolution. A quarter-hour view uses the stored hourly price, not four independently recorded prices. Missing prices remain gaps, zero and negative prices are valid, and the average is weighted by covered seconds. Charts support bars, lines and calendar 3D, not price-share pies. SPOT is unavailable in exclusive VRM/EG.D modes. The metric=spot API returns an additional spot structure with periods/hours and covered/expected seconds without altering the energy flows.


## Connected surface, smoothing and 3D sections from 1.2.14

- Switch between Columns and Connected surface in 3D in time. A surface connects four actual neighbouring vertices; sparsely measured adjacent points use line segments. Missing or repeated hours are not filled. Colors represent Z height; source is preserved in point details.
- Smooth extreme peaks is off by default. A robust local median of complete neighbouring measurements from the same source replaces only isolated outliers in display geometry. Totals, tables, database and other charts stay unchanged. The number of changed points and the original/displayed values are visible.
- X section projects the selected row (fixed Y); Y section projects the selected column (fixed X), using identical Z scales. Click a point or use selectors. Narrow screens show separate readable curves beneath the chart. Shape, smoothing and section visibility are per-user preferences.

## Entire period, detached window and sections 1.2.15

The 3D graph displays the full selected range. Hourly values are requested in bounded batches, without synthesizing VRM data. X/Y sliders select a calendar row or column. Zero is green, negative values blue and positive values yellow to red. Hover over the scale for a temporary horizontal Z section; enable the checkbox or click the scale to keep it. The separate window is an independent copy of the current view. PNG and SVG include the chart, period, legend and active sections. Clipboard access requires browser support and permission. Automatic refresh preserves the displayed valid data and view even if a request fails.
