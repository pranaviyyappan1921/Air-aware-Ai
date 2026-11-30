import { describe, it, expect } from 'vitest';
import {
  getAQIInfo,
  getPollutantStatus,
  formatMeasurement,
  formatTimestamp,
  createDemoAirQualityData,
  POLLUTANT_META,
} from '../../src/utils/airQualityUtils.js';

describe('airQualityUtils', () => {
  describe('getAQIInfo (US AQI boundaries)', () => {
    it.each([
      [0, 'Good'],
      [50, 'Good'],
      [51, 'Moderate'],
      [100, 'Moderate'],
      [101, 'Unhealthy for Sensitive Groups'],
      [150, 'Unhealthy for Sensitive Groups'],
      [151, 'Unhealthy'],
      [200, 'Unhealthy'],
      [201, 'Very Unhealthy'],
      [300, 'Very Unhealthy'],
      [301, 'Hazardous'],
    ])('classifies US AQI %i as %s', (value, expectedLabel) => {
      const res = getAQIInfo(value, 'us');
      expect(res.label).toBe(expectedLabel);
      expect(res.scaleLabel).toBe('US AQI');
    });

    it('returns Unavailable for null, undefined, or NaN', () => {
      expect(getAQIInfo(null, 'us').label).toBe('Unavailable');
      expect(getAQIInfo(undefined, 'eu').label).toBe('Unavailable');
      expect(getAQIInfo(Number.NaN, 'us').label).toBe('Unavailable');
    });
  });

  describe('getAQIInfo (European AQI boundaries)', () => {
    it.each([
      [0, 'Good'],
      [20, 'Good'],
      [21, 'Fair'],
      [40, 'Fair'],
      [41, 'Moderate'],
      [60, 'Moderate'],
      [61, 'Poor'],
      [80, 'Poor'],
      [81, 'Very Poor'],
      [100, 'Very Poor'],
      [101, 'Extremely Poor'],
    ])('classifies European AQI %i as %s', (value, expectedLabel) => {
      const res = getAQIInfo(value, 'eu');
      expect(res.label).toBe(expectedLabel);
      expect(res.scaleLabel).toBe('European AQI');
    });
  });

  describe('getPollutantStatus & formatters', () => {
    it('classifies low, moderate, elevated, and unavailable pollutant readings', () => {
      const pm25 = POLLUTANT_META.find((p) => p.key === 'pm2_5');
      expect(getPollutantStatus(pm25, null).label).toBe('Unavailable');
      expect(getPollutantStatus(pm25, 10).label).toBe('Low');
      expect(getPollutantStatus(pm25, 35).label).toBe('Moderate');
      expect(getPollutantStatus(pm25, 120).label).toBe('Elevated');
    });

    it('formats measurements without fabricating missing values', () => {
      expect(formatMeasurement(null, 'µg/m³')).toBe('N/A');
      expect(formatMeasurement(undefined, 'µg/m³')).toBe('N/A');
      expect(formatMeasurement(31.42, 'µg/m³')).toBe('31.4 µg/m³');
      expect(formatMeasurement(145.6, 'µg/m³')).toBe('146 µg/m³');
      expect(formatMeasurement(12.3)).toBe('12.3');
    });

    it('formats ISO timestamps and handles invalid strings safely', () => {
      expect(formatTimestamp('')).toBe('Timestamp unavailable');
      expect(formatTimestamp('not-a-date')).toBe('not-a-date');
      expect(formatTimestamp('2026-11-29T10:30:00Z', 'UTC')).toContain('UTC');
    });

    it('creates clearly labeled demo air quality snapshots', () => {
      const demo = createDemoAirQualityData('Delhi');
      expect(demo.isDemo).toBe(true);
      expect(demo.locationName).toBe('Delhi');
      expect(demo.hourly).toHaveLength(12);
      expect(demo.current.us_aqi).toBeTypeOf('number');
    });
  });
});
