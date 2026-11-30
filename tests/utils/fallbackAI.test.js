import { describe, it, expect } from 'vitest';
import {
  buildFallbackAdvisor,
  buildFallbackChatReply,
  buildCasualChatReply,
} from '../../src/utils/fallbackAI.js';

describe('fallbackAI', () => {
  const severeAq = {
    current: {
      us_aqi: 225,
      european_aqi: 110,
      pm2_5: 175.4,
      pm10: 210.2,
      nitrogen_dioxide: 68.1,
    },
  };

  it('generates structured advisor recommendations and daily routine in Demo Mode', () => {
    const result = buildFallbackAdvisor({
      airQuality: severeAq,
      locationLabel: 'New Delhi, India',
      profile: {
        lifestyle: 'parent_caregiver',
        activityHabit: 'moderate',
        transport: 'car',
        aqiScale: 'us',
      },
    });

    expect(result.mode).toBe('demo');
    expect(result.todaysRecommendations.length).toBeGreaterThanOrEqual(3);
    expect(result.outdoorPrecautions.length).toBeGreaterThanOrEqual(2);
    expect(result.indoorPrecautions.length).toBeGreaterThanOrEqual(3);
    expect(result.sustainableChoices.length).toBeGreaterThanOrEqual(2);
    expect(result.whatToAvoid.length).toBeGreaterThanOrEqual(2);
    expect(result.explanation).toContain('New Delhi');
    expect(result.dailyRoutine.morning).toHaveLength(2);
    expect(result.dailyRoutine.afternoon).toHaveLength(2);
    expect(result.dailyRoutine.evening).toHaveLength(2);
  });

  it('generates natural casual replies for greetings, smalltalk, thanks, and acks', () => {
    expect(buildCasualChatReply('greeting')).toContain("I'm AirAware AI");
    expect(buildCasualChatReply('smalltalk')).toContain('doing well');
    expect(buildCasualChatReply('thanks')).toContain('welcome');
    expect(buildCasualChatReply('ack', { location: 'Nagercoil' })).toContain('Nagercoil');
  });

  it('handles city lookup, concept explanations, outdoor, indoor, commute, and smog queries naturally', () => {
    const ctx = {
      location: 'Nagercoil, Tamil Nadu, India',
      aqiScale: 'us',
      aqi: 74,
      category: 'Moderate',
      pm2_5: 29.5,
      pm10: 38.2,
      isCityLookup: true,
    };

    const cityRes = buildFallbackChatReply('Fetch details for Nagercoil', ctx);
    expect(cityRes.mode).toBe('demo');
    expect(cityRes.reply).toContain('Nagercoil');
    expect(cityRes.reply).toContain('74');
    expect(cityRes.reply).toContain('Open-Meteo');

    expect(
      buildFallbackChatReply('What is PM2.5?', { ...ctx, isCityLookup: false }).reply
    ).toContain('2.5 micrometers');
    expect(
      buildFallbackChatReply('Difference between PM2.5 and PM10?', { ...ctx, isCityLookup: false })
        .reply
    ).toContain('PM10');
    expect(buildFallbackChatReply('What is AQI?', { ...ctx, isCityLookup: false }).reply).toContain(
      'Air Quality Index'
    );
    expect(
      buildFallbackChatReply('Is it safe to jog?', {
        ...ctx,
        isCityLookup: false,
        aqi: 210,
        category: 'Very Unhealthy',
      }).reply
    ).toContain('skip outdoor');
    expect(
      buildFallbackChatReply('How can I improve indoor air?', { ...ctx, isCityLookup: false }).reply
    ).toContain('ventilation');
    expect(
      buildFallbackChatReply('Sustainable commute options?', { ...ctx, isCityLookup: false }).reply
    ).toContain('Public transit');
    expect(
      buildFallbackChatReply('What to do in winter smog?', { ...ctx, isCityLookup: false }).reply
    ).toContain('winter smog');
    expect(
      buildFallbackChatReply('What is PM10?', { ...ctx, isCityLookup: false }).reply
    ).toContain('coarse particles');
    expect(
      buildFallbackChatReply('General tip please', { ...ctx, isCityLookup: false }).reply
    ).toContain('Nagercoil');
    expect(
      buildFallbackChatReply('General tip please', { location: 'City', aqi: null }).reply
    ).toContain('help you check live air quality');
    expect(
      buildFallbackChatReply('Fetch details for City', {
        location: 'City',
        aqi: null,
        isCityLookup: true,
      }).reply
    ).toContain("aren't available");

    const goodAdvisor = buildFallbackAdvisor({
      airQuality: { current: { us_aqi: 25, pm2_5: 6 } },
      locationLabel: 'Shimla',
      profile: {
        lifestyle: 'student',
        activityHabit: 'light',
        transport: 'walk_cycle',
        aqiScale: 'us',
      },
    });
    expect(goodAdvisor.todaysRecommendations.length).toBeGreaterThanOrEqual(3);

    const elevatedAdvisor = buildFallbackAdvisor({
      airQuality: { current: { us_aqi: 125, pm2_5: 45, pm10: 78 } },
      locationLabel: 'Pune',
      profile: {
        lifestyle: 'outdoor_worker',
        activityHabit: 'vigorous',
        transport: 'mixed',
        aqiScale: 'us',
      },
    });
    expect(elevatedAdvisor.todaysRecommendations.length).toBeGreaterThanOrEqual(3);

    // Additional chat branches: Good AQI, cycling, severe commute, and unknown casual
    expect(
      buildFallbackChatReply('Is cycling fine?', {
        location: 'Shimla',
        aqiScale: 'us',
        aqi: 30,
        category: 'Good',
      }).reply
    ).toContain('great option');
    expect(
      buildFallbackChatReply('Is cycling fine?', {
        location: 'Pune',
        aqiScale: 'us',
        aqi: 125,
        category: 'Unhealthy for Sensitive Groups',
      }).reply
    ).toContain('moderate');
    expect(
      buildFallbackChatReply('How should I commute?', {
        location: 'Delhi',
        aqiScale: 'us',
        aqi: 240,
        category: 'Very Unhealthy',
      }).reply
    ).toContain('enclosed transit');
    expect(
      buildFallbackChatReply('What is PM10?', { location: 'City', aqi: null }).reply
    ).toContain('coarse particles');
    expect(
      buildFallbackChatReply('Is jogging safe?', { location: 'City', aqi: null }).reply
    ).toContain("don't have a live AQI reading");
    expect(
      buildFallbackChatReply('How to improve indoor air?', {
        location: 'Shimla',
        aqiScale: 'us',
        aqi: 30,
        category: 'Good',
      }).reply
    ).toContain('15–20 minutes');
    expect(buildCasualChatReply('ack')).toContain('city');
    expect(buildCasualChatReply('other')).toBeNull();

    const preventReply = buildFallbackChatReply(
      'what are the prevent measures should i take to decrease',
      {
        location: 'Nagercoil, Tamil Nadu, India',
        aqiScale: 'us',
        aqi: 112,
        category: 'Unhealthy for Sensitive Groups',
      },
      []
    );
    expect(preventReply.reply).toContain('preventive measures');

    const followUpReduce = buildFallbackChatReply(
      'how to reduce',
      {
        location: 'Nagercoil, Tamil Nadu, India',
        aqiScale: 'us',
        aqi: 112,
        category: 'Unhealthy for Sensitive Groups',
      },
      [{ role: 'assistant', content: preventReply.reply }]
    );
    expect(followUpReduce.reply).toContain('actively reduce emissions');
    expect(followUpReduce.reply).not.toBe(preventReply.reply);
  });
});
