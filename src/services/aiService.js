import {
  buildFallbackAdvisor,
  buildFallbackChatReply,
  buildCasualChatReply,
} from '../utils/fallbackAI.js';
import { extractCityQuery, classifyCasualMessage } from '../utils/locationIntent.js';
import { searchLocations, formatLocationLabel } from './geocodingService.js';
import { fetchAirQuality } from './airQualityService.js';
import { getAQIInfo } from '../utils/airQualityUtils.js';

const CACHE_TTL_MS = 5 * 60 * 1000;
const cityAirCache = new Map();
const advisorCache = new Map();
const advisorInFlight = new Map();

function getCachedCity(key) {
  const entry = cityAirCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) {
    cityAirCache.delete(key);
    return null;
  }
  return entry;
}

function setCachedCity(key, value) {
  if (cityAirCache.size >= 20) {
    const oldestKey = cityAirCache.keys().next().value;
    cityAirCache.delete(oldestKey);
  }
  cityAirCache.set(key, { ...value, fetchedAt: Date.now() });
}

function pickBestLocationMatch(results, regionHint) {
  if (!results || results.length === 0) return null;
  if (!regionHint) return results[0];
  const hint = regionHint.toLowerCase();
  return (
    results.find(
      (r) =>
        (r.admin1 && r.admin1.toLowerCase().includes(hint)) ||
        (r.country && r.country.toLowerCase().includes(hint))
    ) || results[0]
  );
}

/**
 * Request personalized AI recommendations from /api/advisor,
 * caching identical context requests for 5 minutes to conserve Gemini credits.
 */
export async function generateRecommendations({ airQuality, locationLabel, profile, category }) {
  const cacheKey = JSON.stringify({
    locationLabel,
    updatedAt: airQuality?.updatedAt || '',
    isDemo: Boolean(airQuality?.isDemo),
    scale: profile?.aqiScale || 'us',
    lifestyle: profile?.lifestyle || 'general',
    activityHabit: profile?.activityHabit || 'moderate',
    transport: profile?.transport || 'public_transit',
  });

  const cached = advisorCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  if (advisorInFlight.has(cacheKey)) {
    return advisorInFlight.get(cacheKey);
  }

  const requestPromise = (async () => {
    try {
      const response = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ airQuality, locationLabel, profile, category }),
      });

      if (!response.ok) {
        throw new Error(`Advisor endpoint returned ${response.status}`);
      }

      const data = await response.json();
      advisorCache.set(cacheKey, { data, fetchedAt: Date.now() });
      return data;
    } catch {
      const fallback = buildFallbackAdvisor({ airQuality, locationLabel, profile });
      fallback.notice =
        'Demo Mode: Serverless AI endpoint unreachable in this environment; showing rule-based guidance.';
      return fallback;
    } finally {
      advisorInFlight.delete(cacheKey);
    }
  })();

  advisorInFlight.set(cacheKey, requestPromise);
  return requestPromise;
}

/**
 * Send a conversational chat message.
 * - Handles greetings/thanks/acknowledgements without calling Open-Meteo or wasting Gemini credits.
 * - Detects city queries & city switches (e.g., "Fetch details for Nagercoil", "What about Chennai?"),
 *   caches Open-Meteo results for 5 minutes, and returns updatedContext so follow-up questions
 *   stay anchored to the requested city.
 */
export async function sendChatMessage({ message, history, context }) {
  const activeContext = { ...(context || {}) };

  // 1. Lightweight fast-path for greetings, smalltalk, thanks, and brief acknowledgements
  const casualType = classifyCasualMessage(message);
  if (casualType) {
    return {
      mode: activeContext.lastMode || null,
      lightweight: true,
      reply: buildCasualChatReply(casualType, activeContext),
      resolvedLocation: null,
      updatedContext: null,
    };
  }

  let effectiveContext = { ...activeContext, isCityLookup: false };
  let resolvedLocationLabel = null;
  let updatedContext = null;

  // 2. City extraction & Open-Meteo resolution (with 5-min cache)
  const cityQuery = extractCityQuery(message);
  if (cityQuery) {
    const currentLocationLower = String(effectiveContext.location || '').toLowerCase();
    const queriedCityLower = cityQuery.city.toLowerCase();
    const matchesActiveContext =
      currentLocationLower.startsWith(queriedCityLower) &&
      effectiveContext.aqi !== null &&
      effectiveContext.aqi !== undefined &&
      !effectiveContext.isDemoData;

    if (matchesActiveContext) {
      effectiveContext.isCityLookup = true;
      effectiveContext.dataSource = 'Open-Meteo Air Quality API';
      resolvedLocationLabel = effectiveContext.location;
    } else {
      const cacheKey = `${queriedCityLower}|${(cityQuery.regionHint || '').toLowerCase()}`;
      const cached = getCachedCity(cacheKey);

      let bestMatch = cached?.bestMatch || null;
      let aqData = cached?.aqData || null;

      if (!bestMatch || !aqData) {
        let geoResults = [];
        try {
          geoResults = await searchLocations(cityQuery.city);
        } catch (err) {
          return {
            mode: 'demo',
            provider: 'rule-based-fallback',
            resolvedLocation: null,
            updatedContext: null,
            reply: `I tried looking up **${cityQuery.city}**, but the location search didn't go through (${err.message}). Please try again in a moment.`,
          };
        }

        bestMatch = pickBestLocationMatch(geoResults, cityQuery.regionHint);
        if (!bestMatch) {
          return {
            mode: 'demo',
            provider: 'rule-based-fallback',
            resolvedLocation: null,
            updatedContext: null,
            reply: `I couldn't find a city matching **"${cityQuery.city}"**. Could you double-check the spelling or add the state or country (for example, *"Nagercoil, Tamil Nadu"*)?`,
          };
        }

        try {
          aqData = await fetchAirQuality(bestMatch.latitude, bestMatch.longitude);
          setCachedCity(cacheKey, { bestMatch, aqData });
        } catch (err) {
          const targetLabel = formatLocationLabel(bestMatch);
          return {
            mode: 'demo',
            provider: 'rule-based-fallback',
            resolvedLocation: targetLabel,
            updatedContext: null,
            reply: `I found **${targetLabel}**, but Open-Meteo's air quality service didn't return live readings right now (${err.message}). Please try again shortly.`,
          };
        }
      }

      const targetLabel = formatLocationLabel(bestMatch);
      const scaleKey = effectiveContext.aqiScale === 'eu' ? 'eu' : 'us';
      const rawAqi = scaleKey === 'eu' ? aqData.current?.european_aqi : aqData.current?.us_aqi;
      const info = getAQIInfo(rawAqi, scaleKey);

      effectiveContext = {
        ...effectiveContext,
        location: targetLabel,
        aqi: rawAqi ?? null,
        category: info.label,
        pm2_5: aqData.current?.pm2_5 ?? null,
        pm10: aqData.current?.pm10 ?? null,
        nitrogen_dioxide: aqData.current?.nitrogen_dioxide ?? null,
        ozone: aqData.current?.ozone ?? null,
        sulphur_dioxide: aqData.current?.sulphur_dioxide ?? null,
        carbon_monoxide: aqData.current?.carbon_monoxide ?? null,
        dust: aqData.current?.dust ?? null,
        updatedAt: aqData.updatedAt,
        isDemoData: false,
        isCityLookup: true,
        dataSource: 'Open-Meteo Air Quality API',
      };
      resolvedLocationLabel = targetLabel;
      updatedContext = { ...effectiveContext, isCityLookup: false };
    }
  }

  // 3. Keep history lean (last 10 messages, capped per entry)
  const trimmedHistory = Array.isArray(history)
    ? history.slice(-10).map((h) => ({
        role: h.role,
        content: String(h.content || '').slice(0, 600),
      }))
    : [];

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        history: trimmedHistory,
        context: effectiveContext,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Chat endpoint returned ${response.status}`);
    }

    const data = await response.json();
    if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
      throw new Error('Invalid chat payload');
    }
    return {
      ...data,
      resolvedLocation: resolvedLocationLabel,
      updatedContext,
    };
  } catch {
    const fallback = buildFallbackChatReply(message, effectiveContext, trimmedHistory);
    return {
      ...fallback,
      resolvedLocation: resolvedLocationLabel,
      updatedContext,
    };
  }
}
