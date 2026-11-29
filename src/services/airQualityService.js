const AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';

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

/**
 * Fetch live air quality data from Open-Meteo Air Quality API.
 * Never fabricates missing pollutant fields.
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

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: CURRENT_VARS,
    hourly: HOURLY_VARS,
    timezone: 'auto',
    forecast_days: '1',
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(`${AIR_QUALITY_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
    });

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
    if (err.name === 'AbortError') {
      throw new Error('Air quality request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
