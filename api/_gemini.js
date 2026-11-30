import { GoogleGenAI } from '@google/genai';
import { GEMINI_TIMEOUT_MS } from '../src/utils/constants.js';

export function getGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return {
    ai: new GoogleGenAI({ apiKey }),
    model: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  };
}

export async function generateWithTimeout(client, params) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const responsePromise = client.ai.models.generateContent({
      model: client.model,
      ...params,
      config: {
        ...params.config,
        abortSignal: controller.signal,
        thinkingConfig: { thinkingBudget: 0 },
      },
    });
    const timeoutPromise = new Promise((_, reject) => {
      controller.signal.addEventListener(
        'abort',
        () => reject(new Error('Gemini request timed out')),
        { once: true }
      );
    });
    return await Promise.race([responsePromise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }
}

export function sanitizeAirContext(raw = {}) {
  const aq = raw.airQuality?.current || raw.current || raw || {};
  return {
    location: String(raw.locationLabel || raw.location || 'Unknown location').slice(0, 120),
    aqiScale: raw.aqiScale === 'eu' ? 'European AQI' : 'US AQI',
    aqi:
      raw.aqiScale === 'eu' ? (aq.european_aqi ?? raw.aqi ?? null) : (aq.us_aqi ?? raw.aqi ?? null),
    category: String(raw.category || 'Unknown').slice(0, 60),
    pm2_5: aq.pm2_5 ?? null,
    pm10: aq.pm10 ?? null,
    nitrogen_dioxide: aq.nitrogen_dioxide ?? null,
    ozone: aq.ozone ?? null,
    sulphur_dioxide: aq.sulphur_dioxide ?? null,
    carbon_monoxide: aq.carbon_monoxide ?? null,
    dust: aq.dust ?? null,
    updatedAt: raw.updatedAt || raw.airQuality?.updatedAt || null,
    isDemoData: Boolean(raw.isDemoData || raw.airQuality?.isDemo),
  };
}
