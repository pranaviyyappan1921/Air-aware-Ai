import { FORECAST_TREND_DELTA_THRESHOLD } from './constants.js';

const VERDICT_ORDER = ['go', 'caution', 'limit', 'avoid'];

function clampVerdictIndex(idx) {
  return Math.max(0, Math.min(VERDICT_ORDER.length - 1, idx));
}

function getBaseVerdictIndex(aqi, scale) {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) {
    return 1; // conservative caution when unavailable
  }
  const val = Number(aqi);
  if (scale === 'eu') {
    if (val <= 20) return 0;
    if (val <= 60) return 1;
    if (val <= 80) return 2;
    return 3;
  }
  if (val <= 50) return 0;
  if (val <= 100) return 1;
  if (val <= 150) return 2;
  return 3;
}

export function computeForecastTrend(hourly = [], currentAqi, scale = 'us') {
  if (
    !Array.isArray(hourly) ||
    hourly.length < 2 ||
    currentAqi === null ||
    currentAqi === undefined
  ) {
    return { direction: 'steady', delta: 0 };
  }
  const nextSix = hourly
    .slice(0, 6)
    .map((h) => (scale === 'eu' ? h?.european_aqi : h?.us_aqi))
    .filter((v) => v !== null && v !== undefined && !Number.isNaN(Number(v)));

  if (nextSix.length === 0) {
    return { direction: 'steady', delta: 0 };
  }

  const peak = Math.max(...nextSix);
  const minVal = Math.min(...nextSix);
  const riseDelta = peak - Number(currentAqi);
  const dropDelta = Number(currentAqi) - minVal;

  if (riseDelta >= FORECAST_TREND_DELTA_THRESHOLD) {
    return { direction: 'rising', delta: Math.round(riseDelta) };
  }
  if (dropDelta >= FORECAST_TREND_DELTA_THRESHOLD) {
    return { direction: 'improving', delta: -Math.round(dropDelta) };
  }
  return { direction: 'steady', delta: 0 };
}

function getMaskGuidance(verdict, isOutdoorWorker) {
  if (verdict === 'avoid') {
    return {
      level: 'n95_strict',
      label: 'N95 / FFP2 & Stay Indoors',
    };
  }
  if (verdict === 'limit') {
    return {
      level: 'n95',
      label: isOutdoorWorker ? 'N95 / FFP2 + Frequent Breaks' : 'N95 / FFP2 if Outdoors',
    };
  }
  if (verdict === 'caution') {
    return {
      level: 'optional_surgical',
      label: 'Optional for Sensitive Groups',
    };
  }
  return {
    level: 'none',
    label: 'None Needed',
  };
}

function getHeadline(verdict, trendDirection) {
  const baseMap = {
    go: 'Favorable air quality for normal outdoor activity and commuting.',
    caution: 'Acceptable air quality — pace heavy exertion and avoid busy road corridors.',
    limit: 'Elevated pollution — shorten outdoor exertion and prioritize indoor air protection.',
    avoid: 'High pollution alert — avoid strenuous outdoor activity and keep indoor air sealed.',
  };
  const suffix =
    trendDirection === 'rising'
      ? ' Pollution is projected to rise over the next 6 hours.'
      : trendDirection === 'improving'
        ? ' Conditions are projected to improve over the next 6 hours.'
        : '';
  return `${baseMap[verdict]}${suffix}`;
}

/**
 * Transparent rule engine evaluating AQI x Lifestyle x Exertion x Time-of-Day x 6h Trend.
 */
export function evaluateAirDecisions(airQuality, profile = {}, scale = 'us', now = new Date()) {
  const current = airQuality?.current || {};
  const rawAqi = scale === 'eu' ? current.european_aqi : current.us_aqi;
  const scaleLabel = scale === 'eu' ? 'European AQI' : 'US AQI';
  const rules = [];

  let verdictIdx = getBaseVerdictIndex(rawAqi, scale);
  rules.push({
    id: 'base-aqi',
    title: 'Base AQI Band',
    detail: `Initial outdoor guidance set to "${VERDICT_ORDER[verdictIdx].toUpperCase()}" from ambient reading.`,
    evidence:
      rawAqi !== null && rawAqi !== undefined
        ? `${scaleLabel}: ${Math.round(rawAqi)}`
        : `${scaleLabel}: Unavailable (caution applied)`,
  });

  const isSensitive = profile.lifestyle === 'parent_caregiver';
  if (isSensitive && verdictIdx < 3) {
    verdictIdx = clampVerdictIndex(verdictIdx + 1);
    rules.push({
      id: 'sensitive-group',
      title: 'Family / Sensitive Group Buffer',
      detail: 'Children and sensitive household members warrant a one-step stricter threshold.',
      evidence: 'Profile: Parent / Caregiver',
    });
  }

  if (profile.activityHabit === 'vigorous' && verdictIdx >= 1 && verdictIdx < 3) {
    verdictIdx = clampVerdictIndex(verdictIdx + 1);
    rules.push({
      id: 'exertion',
      title: 'Vigorous Exertion Multiplier',
      detail: 'Heavy breathing increases particle intake; scaling outdoor intensity down.',
      evidence: 'Activity habit: Vigorous running / sports',
    });
  }

  const isOutdoorWorker = profile.lifestyle === 'outdoor_worker';
  if (isOutdoorWorker && verdictIdx >= 2) {
    verdictIdx = 2; // Keep practical as "limit" with N95 & breaks rather than unrealistic "avoid"
    rules.push({
      id: 'outdoor-worker',
      title: 'Outdoor Worker Protection',
      detail: 'Applies structured rest breaks and N95/FFP2 protection when work cannot be paused.',
      evidence: 'Profile: Outdoor Worker',
    });
  }

  const hour = now.getHours();
  const isWinterPeakHour = (hour >= 6 && hour <= 9) || (hour >= 18 && hour <= 22);
  if (isWinterPeakHour && verdictIdx >= 1 && verdictIdx < 3 && !isOutdoorWorker) {
    verdictIdx = clampVerdictIndex(verdictIdx + 1);
    rules.push({
      id: 'time-of-day',
      title: 'Peak Smog Window',
      detail: 'Morning/evening cooler air often traps surface emissions near street level.',
      evidence: `Local check hour: ${String(hour).padStart(2, '0')}:00`,
    });
  }

  const trend = computeForecastTrend(airQuality?.hourly, rawAqi, scale);
  if (trend.direction === 'rising') {
    rules.push({
      id: 'forecast-trend',
      title: '6-Hour Rising Trend',
      detail: 'Upcoming hourly forecast shows increasing AQI; complete essential errands earlier.',
      evidence: `Projected +${trend.delta} ${scaleLabel} in next 6h`,
    });
  } else if (trend.direction === 'improving') {
    rules.push({
      id: 'forecast-trend',
      title: '6-Hour Improving Trend',
      detail: 'Upcoming hourly forecast shows dispersion; cleaner outdoor window expected soon.',
      evidence: `Projected ${trend.delta} ${scaleLabel} in next 6h`,
    });
  }

  const outdoorVerdict = VERDICT_ORDER[verdictIdx];
  const mask = getMaskGuidance(outdoorVerdict, isOutdoorWorker);
  const ventilateNow = verdictIdx <= 1;

  rules.push({
    id: 'ventilation-now',
    title: 'Window Ventilation Check',
    detail: ventilateNow
      ? 'Outdoor air is within acceptable bounds for brief 15–20 min cross-ventilation.'
      : 'Keep exterior windows sealed during elevated outdoor pollution; use exhaust/HEPA indoors.',
    evidence: ventilateNow ? 'Ventilate: Yes' : 'Ventilate: Keep Sealed',
  });

  return {
    outdoorVerdict,
    maskLevel: mask.level,
    maskLabel: mask.label,
    ventilateNow,
    trend,
    isSensitive,
    headline: getHeadline(outdoorVerdict, trend.direction),
    rules,
  };
}
