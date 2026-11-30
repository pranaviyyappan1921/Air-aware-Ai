import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchAirQuality, clearAirQualityCache } from '../../src/services/airQualityService.js';
import {
  searchLocations,
  reverseGeocode,
  formatLocationLabel,
} from '../../src/services/geocodingService.js';
import { sendChatMessage, generateRecommendations } from '../../src/services/aiService.js';

describe('services layer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAirQualityCache();
  });

  describe('airQualityService', () => {
    it('throws when coordinates are missing', async () => {
      await expect(fetchAirQuality(null, 77.2)).rejects.toThrow(/required/i);
    });

    it('parses Open-Meteo air quality data and hourly forecast cleanly', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          timezone: 'Asia/Kolkata',
          current: {
            time: '2026-11-30T12:00',
            us_aqi: 82,
            european_aqi: 44,
            pm2_5: 27.1,
            pm10: 41.0,
          },
          current_units: { pm2_5: 'μg/m³' },
          hourly: {
            time: ['2026-11-30T12:00', '2026-11-30T13:00'],
            us_aqi: [82, 85],
            european_aqi: [44, 46],
            pm2_5: [27.1, 28.0],
            pm10: [41.0, 42.5],
          },
        }),
      });

      const res = await fetchAirQuality(13.08, 80.27);
      expect(res.isDemo).toBe(false);
      expect(res.current.us_aqi).toBe(82);
      expect(res.hourly).toHaveLength(2);
    });

    it('throws on HTTP error after retry or malformed payload, and propagates caller AbortError', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 503 });
      await expect(fetchAirQuality(13.08, 80.27)).rejects.toThrow(/503/);

      vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({}) });
      await expect(fetchAirQuality(13.08, 80.27)).rejects.toThrow(/empty/i);

      // Silent retry succeeds after transient 502
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce({ ok: false, status: 502 })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            timezone: 'UTC',
            current: { time: '2026-11-30T12:00', us_aqi: 44 },
            hourly: { time: [] },
          }),
        });
      const recovered = await fetchAirQuality(14.0, 80.0);
      expect(recovered.current.us_aqi).toBe(44);

      // Caller abort propagates AbortError (never mislabeled as timeout)
      const ac = new AbortController();
      ac.abort();
      await expect(fetchAirQuality(15.0, 80.0, ac.signal)).rejects.toMatchObject({
        name: 'AbortError',
      });
    });
  });

  describe('geocodingService', () => {
    it('returns empty list for short queries without calling fetch', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      expect(await searchLocations('a')).toEqual([]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('maps Open-Meteo geocoding results and formats labels', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            {
              id: 1,
              name: 'Nagercoil',
              admin1: 'Tamil Nadu',
              country: 'India',
              latitude: 8.17,
              longitude: 77.43,
              timezone: 'Asia/Kolkata',
            },
          ],
        }),
      });

      const items = await searchLocations('Nagercoil');
      expect(items).toHaveLength(1);
      expect(formatLocationLabel(items[0])).toBe('Nagercoil, Tamil Nadu, India');
    });

    it('falls back cleanly when reverseGeocode fails', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));
      const res = await reverseGeocode(8.17, 77.43);
      expect(res.isGps).toBe(true);
      expect(res.reverseGeocodeFallback).toBe(true);
      expect(res.latitude).toBe(8.17);

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          address: { town: 'Nagercoil', state: 'Tamil Nadu', country: 'India' },
        }),
      });
      const okGeo = await reverseGeocode(8.17, 77.43);
      expect(okGeo.name).toBe('Nagercoil');
      expect(okGeo.reverseGeocodeFallback).toBe(false);

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 500 });
      await expect(searchLocations('Chennai')).rejects.toThrow(/500/);
      expect(formatLocationLabel(null)).toBe('Select a location');
    });
  });

  describe('aiService', () => {
    it('handles greetings without calling Open-Meteo or /api/chat', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const res = await sendChatMessage({
        message: 'Hi!',
        history: [],
        context: { location: 'Chennai' },
      });
      expect(res.lightweight).toBe(true);
      expect(res.reply).toContain('AirAware AI');
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('resolves city queries, updates conversational context, and caches repeat lookups', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const s = String(url);
        if (s.includes('geocoding-api.open-meteo.com')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                {
                  id: 10,
                  name: 'Coimbatore',
                  admin1: 'Tamil Nadu',
                  country: 'India',
                  latitude: 11.01,
                  longitude: 76.95,
                },
              ],
            }),
          };
        }
        if (s.includes('air-quality-api.open-meteo.com')) {
          return {
            ok: true,
            json: async () => ({
              timezone: 'Asia/Kolkata',
              current: { time: '2026-11-30T12:00', us_aqi: 64, pm2_5: 18.5, pm10: 32.0 },
              hourly: { time: [] },
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({ mode: 'demo', reply: 'Coimbatore US AQI is 64.' }),
        };
      });

      const first = await sendChatMessage({
        message: 'Check air quality in Coimbatore',
        history: [],
        context: { location: 'Chennai, India', aqiScale: 'us', aqi: 120 },
      });

      expect(first.resolvedLocation).toBe('Coimbatore, Tamil Nadu, India');
      expect(first.updatedContext.location).toBe('Coimbatore, Tamil Nadu, India');

      const callsAfterFirst = fetchMock.mock.calls.length;

      // Second query for Coimbatore should reuse the 5-min Open-Meteo cache
      await sendChatMessage({
        message: 'What about Coimbatore?',
        history: [],
        context: { location: 'Chennai, India', aqiScale: 'us', aqi: 120 },
      });

      const openMeteoCallsInSecond = fetchMock.mock.calls
        .slice(callsAfterFirst)
        .filter(([u]) => String(u).includes('open-meteo.com'));
      expect(openMeteoCallsInSecond).toHaveLength(0);
    });

    it('handles unknown cities, geocoding errors, and air quality failures cleanly without substituting another city', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ results: [] }),
      });

      const notFound = await sendChatMessage({
        message: 'Fetch details for Atlantis',
        history: [],
        context: { location: 'Chennai, India', aqiScale: 'us', aqi: 80 },
      });
      expect(notFound.resolvedLocation).toBeNull();
      expect(notFound.reply).not.toContain('Chennai');

      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Geo timeout'));
      const geoErr = await sendChatMessage({
        message: 'Fetch details for Madurai',
        history: [],
        context: { location: 'Chennai, India', aqiScale: 'us', aqi: 80 },
      });
      expect(geoErr.reply).toContain('Madurai');

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [
              {
                id: 2,
                name: 'Salem',
                admin1: 'Tamil Nadu',
                country: 'India',
                latitude: 11.66,
                longitude: 78.14,
              },
            ],
          }),
        })
        .mockResolvedValue({ ok: false, status: 502 });

      const aqErr = await sendChatMessage({
        message: 'Check air quality in Salem',
        history: [],
        context: { location: 'Chennai, India', aqiScale: 'us', aqi: 80 },
      });
      expect(aqErr.resolvedLocation).toBe('Salem, Tamil Nadu, India');
      expect(aqErr.reply).toContain('502');
    });

    it('deduplicates and caches identical advisor requests', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: async () => ({
          mode: 'demo',
          todaysRecommendations: ['Stay safe'],
          outdoorPrecautions: [],
          indoorPrecautions: [],
          sustainableChoices: [],
          whatToAvoid: [],
          explanation: 'Test',
          dailyRoutine: { morning: [], afternoon: [], evening: [] },
        }),
      });

      const params = {
        airQuality: { updatedAt: '2026-11-30T12:00', current: { us_aqi: 55 } },
        locationLabel: 'Madurai, India',
        profile: {
          lifestyle: 'student',
          activityHabit: 'moderate',
          transport: 'public_transit',
          aqiScale: 'us',
        },
        category: 'Moderate',
      };

      await generateRecommendations(params);
      await generateRecommendations(params);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('falls back to Demo Mode when /api/chat or /api/advisor is unreachable and picks regionHint matches', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));

      const chatOffline = await sendChatMessage({
        message: 'What is the AQI in Chennai?',
        history: [{ role: 'user', content: 'Hi' }],
        context: {
          location: 'Chennai, Tamil Nadu, India',
          aqiScale: 'us',
          aqi: 85,
          category: 'Moderate',
          isDemoData: false,
        },
      });
      expect(chatOffline.mode).toBe('demo');
      expect(chatOffline.reply).toContain('Chennai');

      const advisorOffline = await generateRecommendations({
        airQuality: { updatedAt: '2026-11-30T14:00', current: { us_aqi: 95 } },
        locationLabel: 'Chennai, India',
        profile: {
          lifestyle: 'general',
          activityHabit: 'moderate',
          transport: 'public_transit',
          aqiScale: 'us',
        },
        category: 'Moderate',
      });
      expect(advisorOffline.mode).toBe('demo');
      expect(advisorOffline.notice).toContain('Demo Mode');

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        const s = String(url);
        if (s.includes('geocoding-api.open-meteo.com')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                {
                  id: 1,
                  name: 'Springfield',
                  admin1: 'Illinois',
                  country: 'US',
                  latitude: 39.8,
                  longitude: -89.6,
                },
                {
                  id: 2,
                  name: 'Springfield',
                  admin1: 'Missouri',
                  country: 'US',
                  latitude: 37.2,
                  longitude: -93.2,
                },
              ],
            }),
          };
        }
        if (s.includes('air-quality-api.open-meteo.com')) {
          return {
            ok: true,
            json: async () => ({
              timezone: 'America/Chicago',
              current: { time: '2026-11-30T08:00', european_aqi: 25, us_aqi: 40, pm2_5: 9 },
              hourly: { time: [] },
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({ mode: 'demo', reply: 'Springfield MO looks good.' }),
        };
      });

      const hintRes = await sendChatMessage({
        message: 'Fetch details for Springfield, Missouri',
        history: [],
        context: { location: 'Chennai, India', aqiScale: 'eu', aqi: 40 },
      });
      expect(hintRes.resolvedLocation).toBe('Springfield, Missouri, US');
    });
  });
});
