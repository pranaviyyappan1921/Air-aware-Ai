const AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REQUEST_TIMEOUT_MS = 15000;
const AQ_CACHE_TTL_MS = 3 * 60 * 1000;

const aqResponseCache = new Map();

const CURRENT_VARS = [
  'european_aqi',
  'us_aqi',
  'pm10',
  'pm2_5',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'dust',
].join(',');

const HOURLY_VARS = ['pm2_5', 'pm10', 'us_aqi', 'european_aqi'].join(',');

function makeAbortError() {
  const err = new Error('Request aborted');
  err.name = 'AbortError';
  return err;
}

export function clearAirQualityCache() {
  aqResponseCache.clear();
}

async function performSingleFetch(url, signal) {
  if (signal?.aborted) {
    throw makeAbortError();
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onCallerAbort = () => controller.abort();
  if (signal) {
    signal.addEventListener('abort', onCallerAbort, { once: true });
  }

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Air Quality API returned status ${response.status}.`);
    }

    const data = await response.json();
    if (!data || !data.current) {
      throw new Error('Air Quality API returned an empty or unexpected payload.');
    }

    const hourlyTimes = data.hourly?.time || [];
    const hourly = hourlyTimes.slice(0, 24).map((time, idx) => ({
      time,
      us_aqi: data.hourly?.us_aqi?.[idx] ?? null,
      european_aqi: data.hourly?.european_aqi?.[idx] ?? null,
      pm2_5: data.hourly?.pm2_5?.[idx] ?? null,
      pm10: data.hourly?.pm10?.[idx] ?? null,
    }));

    return {
      isDemo: false,
      timezone: data.timezone || 'UTC',
      updatedAt: data.current.time || new Date().toISOString(),
      current: {
        us_aqi: data.current.us_aqi ?? null,
        european_aqi: data.current.european_aqi ?? null,
        pm2_5: data.current.pm2_5 ?? null,
        pm10: data.current.pm10 ?? null,
        carbon_monoxide: data.current.carbon_monoxide ?? null,
        nitrogen_dioxide: data.current.nitrogen_dioxide ?? null,
        sulphur_dioxide: data.current.sulphur_dioxide ?? null,
        ozone: data.current.ozone ?? null,
        dust: data.current.dust ?? null,
      },
      units: data.current_units || {},
      hourly,
    };
  } catch (err) {
    if (signal?.aborted) {
      throw makeAbortError();
    }
    if (timedOut || err?.name === 'AbortError') {
      throw new Error('Air quality request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onCallerAbort);
    }
  }
}

/**
 * Fetch live air quality data from Open-Meteo Air Quality API.
 * Includes short-lived caching, StrictMode-safe abort propagation, and 1 silent retry.
 */
export async function fetchAirQuality(latitude, longitude, signal) {
  if (
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined
  ) {
    throw new Error('Valid latitude and longitude are required to fetch air quality data.');
  }

  const cacheKey = `${Number(latitude).toFixed(3)},${Number(longitude).toFixed(3)}`;
  const cached = aqResponseCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < AQ_CACHE_TTL_MS) {
    return cached.data;
  }

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: CURRENT_VARS,
    hourly: HOURLY_VARS,
    timezone: 'auto',
    forecast_days: '1',
  });
  const url = `${AIR_QUALITY_ENDPOINT}?${params.toString()}`;

  try {
    const result = await performSingleFetch(url, signal);
    aqResponseCache.set(cacheKey, { data: result, fetchedAt: Date.now() });
    return result;
  } catch (firstErr) {
    if (firstErr?.name === 'AbortError' || signal?.aborted) {
      throw firstErr;
    }
    // One quiet retry for transient Open-Meteo timeouts or 5xx hiccups
    const retryResult = await performSingleFetch(url, signal);
    aqResponseCache.set(cacheKey, { data: retryResult, fetchedAt: Date.now() });
    return retryResult;
  }
}
