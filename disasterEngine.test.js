const assert = require('assert');
const { buildRiskReport, scoreHazards } = require('./disasterEngine');

const miami = buildRiskReport({
  place: 'Miami',
  observation: { tempC: 33, humidity: 78 },
  forecast: {
    rainMm24h: 120,
    maxWindKph: 130,
    maxTempC: 36,
    minTempC: 28,
    lightningProbability: 75,
    rainMm7d: 210,
    dryDays: 0,
    vegetationDrynessIndex: 20,
  },
  locationMeta: { isCoastal: true, terrainSlopeDeg: 8, climateZone: 'tropical' },
});

assert.ok(miami.detectedHazards.find((h) => h.type === 'flood'));
assert.ok(miami.detectedHazards.find((h) => h.type === 'cyclone'));
assert.ok(miami.detectedHazards.every((h) => ['low', 'medium', 'high'].includes(h.confidenceBand)));

const noHazards = scoreHazards(
  { tempC: 22, humidity: 50 },
  { rainMm24h: 1, maxWindKph: 10, rainMm7d: 8, dryDays: 0 },
  { isCoastal: false, terrainSlopeDeg: 5, climateZone: 'temperate' },
);

assert.equal(noHazards.length, 0);
console.log('disasterEngine tests passed');
