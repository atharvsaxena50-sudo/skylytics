# Skylytics: What to do next (practical rollout)

You asked “so now what?” — this is the concrete rollout path.

## 1) Wire this engine into your app flow

Use `buildRiskReport` for **every searched place** (local + international):

```js
const { buildRiskReport } = require('./disasterEngine');

const report = buildRiskReport({
  place: 'Tokyo, Japan',
  observation: { tempC: 31, humidity: 72 },
  forecast: {
    rainMm24h: 140,
    maxWindKph: 45,
    minTempC: 24,
    lightningProbability: 70,
    rainMm7d: 180,
    dryDays: 0,
    vegetationDrynessIndex: 25,
  },
  locationMeta: {
    isCoastal: true,
    terrainSlopeDeg: 10,
    climateZone: 'tropical', // global | tropical | temperate | arid
  },
});
```

## 2) Fix the “same disaster for all places” UI bug

In UI rendering, loop through all hazards:

- Use `report.detectedHazards.map(...)`
- Do **not** only render `detectedHazards[0]`
- Show `confidenceBand` (`low`/`medium`/`high`) next to each hazard

## 3) Data contract (must-have)

For each place, make sure you pass these fields:

- `forecast.rainMm24h`, `forecast.maxWindKph`, `forecast.maxTempC`, `forecast.minTempC`
- `forecast.lightningProbability`, `forecast.rainMm7d`, `forecast.dryDays`, `forecast.vegetationDrynessIndex`
- `observation.tempC`, `observation.humidity`
- `locationMeta.isCoastal`, `locationMeta.terrainSlopeDeg`, `locationMeta.climateZone`

If these are missing, your output will become generic again.

## 4) Precision improvement plan (next sprint)

- Add region-specific threshold tuning per country/state using historical data.
- Blend at least two forecast providers for robustness.
- Add a “source + last updated” block in the UI for trust.
- Add server-side logging of model inputs/outputs for calibration.

## 5) Safety statement to show in UI

Always display:

> “This is an automated risk estimate, not an official emergency warning. Follow local disaster authority alerts.”
