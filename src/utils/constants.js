/**
 * Centralized configuration constants for AirAware AI.
 */

export const UPSTREAM_TIMEOUT_MS = 10000;
export const GEOCODE_TIMEOUT_MS = 10000;
export const REVERSE_GEOCODE_TIMEOUT_MS = 5000;
export const GEMINI_TIMEOUT_MS = 20000;

export const CITY_CACHE_TTL_MS = 5 * 60 * 1000;
export const ADVISOR_CACHE_TTL_MS = 5 * 60 * 1000;
export const MAX_CITY_CACHE_ENTRIES = 20;

export const MAX_JSON_BODY_BYTES = 16384;
export const MAX_CHAT_MESSAGE_LENGTH = 1500;
export const MAX_CHAT_HISTORY_ITEMS = 10;
export const MAX_CHAT_HISTORY_CHAR_LEN = 600;

export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_MAX_REQUESTS = 30;

export const GEOLOCATION_PRIMARY_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 18000,
  maximumAge: 60000,
};

export const GEOLOCATION_RETRY_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 20000,
  maximumAge: 300000,
};

export const FORECAST_TREND_DELTA_THRESHOLD = 15;
