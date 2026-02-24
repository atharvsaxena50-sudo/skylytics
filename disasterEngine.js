/**
 * Disaster-aware weather interpretation and mitigation engine.
 *
 * Integrate this module into your frontend/backend so each place gets
 * location-aware hazards and tailored mitigation steps.
 */

const MITIGATION_LIBRARY = {
  flood: {
    title: 'Flood Risk',
    severity: [
      'Monitor local alerts and river levels every 1-2 hours.',
      'Move valuables and electronics above expected water level.',
      'Avoid driving through waterlogged roads; use alternate routes.',
      'Prepare evacuation bag (documents, medicine, food, water).',
    ],
  },
  cyclone: {
    title: 'Cyclone / Hurricane Risk',
    severity: [
      'Secure loose outdoor objects and reinforce windows/doors.',
      'Keep power banks charged and store potable water for 72 hours.',
      'Stay indoors away from glass during high-wind intervals.',
      'Follow local evacuation advisories immediately in surge-prone areas.',
    ],
  },
  heatwave: {
    title: 'Extreme Heat Risk',
    severity: [
      'Limit outdoor activity in afternoon peak heat windows.',
      'Hydrate frequently and avoid alcohol/caffeine overuse.',
      'Check elderly, children, and outdoor workers at least twice daily.',
      'Use cooling centers when indoor temperature remains unsafe.',
    ],
  },
  coldwave: {
    title: 'Extreme Cold Risk',
    severity: [
      'Layer clothing and protect exposed skin from frostbite.',
      'Insulate pipes and maintain safe indoor heating.',
      'Avoid non-essential travel during ice/snow periods.',
      'Check vulnerable neighbors and ensure emergency heating backup.',
    ],
  },
  thunderstorm: {
    title: 'Severe Thunderstorm Risk',
    severity: [
      'Seek shelter in a building or hard-top vehicle immediately.',
      'Unplug sensitive electronics during lightning activity.',
      'Stay away from trees, metal structures, and open fields.',
      'Monitor warning updates for hail, wind, and tornado escalation.',
    ],
  },
  landslide: {
    title: 'Landslide Risk',
    severity: [
      'Avoid steep slopes and recently saturated hillside roads.',
      'Watch for ground cracks, tilted poles, or sudden water seepage.',
      'Evacuate if authorities issue slope-failure warnings.',
      'Do not return until geotechnical safety clearance is provided.',
    ],
  },
  wildfire: {
    title: 'Wildfire Risk',
    severity: [
      'Create defensible space; remove dry vegetation near structures.',
      'Keep N95 masks and evacuation kit ready.',
      'Close windows/vents if smoke index rises.',
      'Evacuate early if fire front is within local alert radius.',
    ],
  },
  drought: {
    title: 'Drought Risk',
    severity: [
      'Implement water rationing and leak checks immediately.',
      'Prioritize critical irrigation and drought-resistant crop planning.',
      'Store emergency potable water reserves for households.',
      'Coordinate with local authorities for tanker/alternate supply plans.',
    ],
  },
};

const REGIONAL_PROFILES = {
  global: {
    floodLowMm24h: 70,
    floodHighMm24h: 110,
    cycloneWindKph: 118,
    heatwaveHighC: 42,
    heatwaveHumidC: 38,
    humidThreshold: 60,
  },
  tropical: {
    floodLowMm24h: 85,
    floodHighMm24h: 130,
    cycloneWindKph: 110,
    heatwaveHighC: 40,
    heatwaveHumidC: 36,
    humidThreshold: 65,
  },
  temperate: {
    floodLowMm24h: 60,
    floodHighMm24h: 90,
    cycloneWindKph: 120,
    heatwaveHighC: 39,
    heatwaveHumidC: 35,
    humidThreshold: 55,
  },
  arid: {
    floodLowMm24h: 40,
    floodHighMm24h: 70,
    cycloneWindKph: 120,
    heatwaveHighC: 44,
    heatwaveHumidC: 40,
    humidThreshold: 45,
  },
};

function normalizeNumber(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

function confidenceBand(confidence) {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.65) return 'medium';
  return 'low';
}

function getRegionalThresholds(location = {}) {
  const zone = (location.climateZone || 'global').toLowerCase();
  return REGIONAL_PROFILES[zone] || REGIONAL_PROFILES.global;
}

function scoreHazards(observation = {}, forecast = {}, location = {}) {
  const hazards = [];
  const thresholds = getRegionalThresholds(location);

  const rain24h = normalizeNumber(forecast.rainMm24h);
  const rain7d = normalizeNumber(forecast.rainMm7d);
  const windKph = normalizeNumber(forecast.maxWindKph);
  const tempC = normalizeNumber(forecast.maxTempC, normalizeNumber(observation.tempC));
  const minTempC = normalizeNumber(forecast.minTempC, normalizeNumber(observation.tempC));
  const humidity = normalizeNumber(observation.humidity);
  const lightning = normalizeNumber(forecast.lightningProbability);
  const dryDays = normalizeNumber(forecast.dryDays);
  const vegetationDryness = normalizeNumber(forecast.vegetationDrynessIndex);
  const terrainSlope = normalizeNumber(location.terrainSlopeDeg);
  const coastal = Boolean(location.isCoastal);

  if (rain24h > thresholds.floodHighMm24h) hazards.push({ type: 'flood', confidence: 0.85 });
  else if (rain24h > thresholds.floodLowMm24h) hazards.push({ type: 'flood', confidence: 0.65 });

  if (windKph > thresholds.cycloneWindKph && coastal) hazards.push({ type: 'cyclone', confidence: 0.8 });

  if (tempC >= thresholds.heatwaveHighC || (tempC >= thresholds.heatwaveHumidC && humidity >= thresholds.humidThreshold)) {
    hazards.push({ type: 'heatwave', confidence: 0.75 });
  }

  if (minTempC <= -5) hazards.push({ type: 'coldwave', confidence: 0.75 });

  if (lightning >= 65 || windKph >= 75) {
    hazards.push({ type: 'thunderstorm', confidence: 0.7 });
  }

  if (rain24h > 80 && terrainSlope >= 25) {
    hazards.push({ type: 'landslide', confidence: 0.7 });
  }

  if (tempC >= 35 && vegetationDryness >= 70 && windKph >= 35) {
    hazards.push({ type: 'wildfire', confidence: 0.72 });
  }

  if (dryDays >= 20 && rain7d <= 5) {
    hazards.push({ type: 'drought', confidence: 0.68 });
  }

  return hazards
    .sort((a, b) => b.confidence - a.confidence)
    .map((hazard) => ({ ...hazard, band: confidenceBand(hazard.confidence) }));
}

function mitigationForHazards(hazards = []) {
  return hazards.map((hazard) => ({
    type: hazard.type,
    confidence: hazard.confidence,
    confidenceBand: hazard.band || confidenceBand(hazard.confidence),
    title: MITIGATION_LIBRARY[hazard.type]?.title ?? hazard.type,
    actions: MITIGATION_LIBRARY[hazard.type]?.severity ?? [
      'Monitor local emergency agency alerts for this hazard.',
      'Prepare a household emergency plan and supply kit.',
    ],
  }));
}

/**
 * Main helper to produce place-specific prediction output.
 */
function buildRiskReport({ place, observation, forecast, locationMeta }) {
  const hazards = scoreHazards(observation, forecast, locationMeta);

  return {
    place,
    detectedHazards: mitigationForHazards(hazards),
    summary: hazards.length
      ? `Detected ${hazards.length} potential hazard(s) for ${place}.`
      : `No high-confidence disaster signal detected for ${place}.`,
  };
}

module.exports = {
  MITIGATION_LIBRARY,
  REGIONAL_PROFILES,
  scoreHazards,
  mitigationForHazards,
  buildRiskReport,
  confidenceBand,
};
