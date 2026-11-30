import { describe, it, expect } from 'vitest';
import { evaluateAirDecisions, computeForecastTrend } from '../../src/utils/decisionEngine.js';

describe('decisionEngine', () => {
  const midday = new Date('2026-11-30T13:00:00');
  const peakEvening = new Date('2026-11-30T20:00:00');

  it('returns "go" and ventilateNow=true when US AQI is Good', () => {
    const aq = { current: { us_aqi: 32 }, hourly: [{ us_aqi: 32 }, { us_aqi: 35 }] };
    const res = evaluateAirDecisions(
      aq,
      { lifestyle: 'general', activityHabit: 'moderate' },
      'us',
      midday
    );
    expect(res.outdoorVerdict).toBe('go');
    expect(res.ventilateNow).toBe(true);
    expect(res.maskLevel).toBe('none');
    expect(res.rules.some((r) => r.id === 'base-aqi')).toBe(true);
  });

  it('applies sensitive-group buffer for parent_caregiver', () => {
    const aq = { current: { us_aqi: 45 }, hourly: [] };
    const res = evaluateAirDecisions(aq, { lifestyle: 'parent_caregiver' }, 'us', midday);
    expect(res.outdoorVerdict).toBe('caution');
    expect(res.isSensitive).toBe(true);
    expect(res.rules.some((r) => r.id === 'sensitive-group')).toBe(true);
  });

  it('applies exertion multiplier and peak smog window rules', () => {
    const aq = { current: { us_aqi: 80 }, hourly: [] };
    const res = evaluateAirDecisions(
      aq,
      { lifestyle: 'general', activityHabit: 'vigorous' },
      'us',
      peakEvening
    );
    expect(res.outdoorVerdict).toBe('avoid');
    expect(res.ventilateNow).toBe(false);
    expect(res.rules.some((r) => r.id === 'exertion')).toBe(true);
    expect(res.rules.some((r) => r.id === 'time-of-day')).toBe(true);
  });

  it('keeps outdoor_worker at practical "limit" with N95 guidance during severe AQI', () => {
    const aq = { current: { us_aqi: 220 }, hourly: [] };
    const res = evaluateAirDecisions(aq, { lifestyle: 'outdoor_worker' }, 'us', peakEvening);
    expect(res.outdoorVerdict).toBe('limit');
    expect(res.maskLevel).toBe('n95');
    expect(res.maskLabel).toContain('N95');
    expect(res.rules.some((r) => r.id === 'outdoor-worker')).toBe(true);
  });

  it('supports European AQI scale and detects 6-hour rising/improving forecast trends', () => {
    expect(
      computeForecastTrend([{ us_aqi: 60 }, { us_aqi: 80 }, { us_aqi: 95 }], 60, 'us')
    ).toEqual({ direction: 'rising', delta: 35 });

    expect(
      computeForecastTrend(
        [{ european_aqi: 70 }, { european_aqi: 50 }, { european_aqi: 40 }],
        70,
        'eu'
      )
    ).toEqual({ direction: 'improving', delta: -30 });

    const res = evaluateAirDecisions(
      { current: { european_aqi: 75 }, hourly: [{ european_aqi: 75 }, { european_aqi: 95 }] },
      { lifestyle: 'general' },
      'eu',
      midday
    );
    expect(res.outdoorVerdict).toBe('limit');
    expect(res.trend.direction).toBe('rising');
  });

  it('handles missing air quality gracefully with conservative caution', () => {
    const res = evaluateAirDecisions(null, {}, 'us', midday);
    expect(res.outdoorVerdict).toBe('caution');
  });
});
