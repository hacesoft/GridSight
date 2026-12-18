[🇨🇿 Česky](../cz/04_SPOT.md) | [🇬🇧 **English**](04_SPOT.md)

# Daily export and SPOT

Positive `energy.grid.powerW` means grid import; negative power means export. The collector integrates each valid power sample over its duration. For exports, it multiplies that energy by `spot.currentPrice` at the time of the sample, then adds the amounts. It does not apply the latest price to a whole day's exported energy. Negative SPOT prices are retained.

Energy and the monetary sum are stored after a five-minute interval completes. The chart price is stored separately by UTC hour in `hc_gridsight_spot_hour`. The account in `hc_gridsight_daily` follows the `Europe/Prague` local calendar day, resets each day and is calculated from stored intervals so a repeated write cannot double count. The SPOT card shows the gross measured export value, not a final invoiced amount.

When a price is missing, exported energy is still recorded but is not assigned a zero price. The complete daily amount then shows “—”. Total imported energy is also stored. The live endpoint still returns `purchaseCzk: null`; the separate [monthly electricity analysis](05_ELECTRICITY_ANALYSIS.md) uses EG.D imports and entered prices and HDO schedules. The unverified Shelly “night tariff” polarity is not assumed.

The hourly SPOT chart shows `ess.settings.spotThresholdPrice` as a labeled horizontal line. Prices at or above it are green, prices below are red; the zero axis remains distinct. Adjacent hours are joined by a vertical step. When the price crosses the threshold, the connector changes color at the threshold. A missing hour is left as a gap.

Since version 1.0.6, the LIVE SPOT card separates the **permission to export** from one compact **today's SPOT sale** panel. A single line displays **estimated gross SPOT revenue in CZK for today's energy exported in kWh** (for example, “8.66 CZK for 1.66 kWh”), based on existing daily history, never on the current price alone. If any exported energy lacks a matching stored SPOT price, energy remains visible but the complete revenue is `—`. The displayed gross amount is not the final Delta Green settlement.

The read-only `/apps/hc_gridsight/api/history/daily` endpoint returns the day, time zone, imported and exported kWh, complete `saleCzk` or `null`, the priced portion `pricedSaleCzk`, unpriced export and measurement coverage.

## Official daily SPOT minimum and maximum (since 1.0.4)

The LIVE widget displays today's and tomorrow's official minimum and maximum prices.
GridSight stores **two values per calendar day** in `hc_gridsight_spot_day` (`min_price_x1000000`, `max_price_x1000000`),
with a `YYYY-MM-DD` Europe/Prague day key and an update timestamp. Tomorrow's values may be stored today.
The required direct LINEA API fields are `spot.today.minPrice`, `spot.today.maxPrice`,
`spot.tomorrow.minPrice`, `spot.tomorrow.maxPrice` along with the associated `available` flags and `date`.
These fields must be published by LINEA from its existing official market values. Older LINEA flows may not expose them.
If the fields are missing, GridSight displays a dash and stores nothing. It **never** calculates extrema or averages from `prices[]`.
The hourly `hc_gridsight_spot_hour` history is preserved unchanged.
