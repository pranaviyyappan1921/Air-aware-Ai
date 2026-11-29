const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

export const PRESET_CITIES = [
  {
    id: 'preset-delhi',
    name: 'New Delhi',
    admin1: 'Delhi',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'preset-bengaluru',
    name: 'Bengaluru',
    admin1: 'Karnataka',
    country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'preset-london',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
  },
  {
    id: 'preset-beijing',
    name: 'Beijing',
    admin1: 'Beijing',
    country: 'China',
    latitude: 39.9042,
    longitude: 116.4074,
    timezone: 'Asia/Shanghai',
  },
  {
    id: 'preset-la',
    name: 'Los Angeles',
    admin1: 'California',
    country: 'United States',
    latitude: 34.0522,
    longitude: -118.2437,
    timezone: 'America/Los_Angeles',
  },
];

/**
 * Search cities using Open-Meteo Geocoding API.
 */
export async function searchLocations(query, signal) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) {
    return [];
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: '6',
    language: 'en',
    format: 'json',
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(`${GEOCODING_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Geocoding API returned status ${response.status}.`);
    }

    const data = await response.json();
    const results = data?.results || [];

    return results.map((item) => ({
      id: item.id,
      name: item.name,
      admin1: item.admin1 || '',
      country: item.country || '',
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone || '',
    }));
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Location search timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Best-effort reverse geocode for Browser Geolocation coordinates.
 * Falls back cleanly to formatted coordinates if unavailable.
 */
export async function reverseGeocode(latitude, longitude) {
  const fallback = {
    id: 'gps-current',
    name: 'Current Location',
    admin1: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    country: 'GPS',
    latitude,
    longitude,
    isGps: true,
    reverseGeocodeFallback: true,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    if (!response.ok) return fallback;
    const data = await response.json();
    const addr = data?.address || {};
    const city =
      addr.city || addr.town || addr.village || addr.suburb || addr.county || 'Current Location';
    return {
      id: 'gps-current',
      name: city,
      admin1: addr.state || '',
      country: addr.country || 'GPS',
      latitude,
      longitude,
      isGps: true,
      reverseGeocodeFallback: city === 'Current Location',
    };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function formatLocationLabel(location) {
  if (!location) return 'Select a location';
  return [location.name, location.admin1, location.country].filter(Boolean).join(', ');
}
