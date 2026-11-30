import { describe, it, expect } from 'vitest';
import {
  extractCityQuery,
  extractCityFromMessage,
  classifyCasualMessage,
} from '../../src/utils/locationIntent.js';

describe('locationIntent', () => {
  it('extracts city names from natural-language air quality requests', () => {
    expect(extractCityFromMessage('Can you fetch details for Nagercoil?')).toBe('Nagercoil');
    expect(extractCityFromMessage('What is the AQI in Chennai?')).toBe('Chennai');
    expect(extractCityFromMessage('Check air quality in Coimbatore.')).toBe('Coimbatore');
    expect(extractCityFromMessage('Is the air quality good in Mumbai?')).toBe('Mumbai');
    expect(extractCityFromMessage('Give me pollution details for Bengaluru.')).toBe('Bengaluru');
    expect(extractCityFromMessage('What is the air quality in Delhi today?')).toBe('Delhi');
    expect(extractCityFromMessage('What about Chennai?')).toBe('Chennai');
    expect(extractCityFromMessage('How about Mumbai?')).toBe('Mumbai');
  });

  it('preserves optional region hints after comma', () => {
    const parsed = extractCityQuery('Fetch details for Nagercoil, Tamil Nadu');
    expect(parsed).toEqual({ city: 'Nagercoil', regionHint: 'Tamil Nadu' });
  });

  it('rejects general non-city phrases and follow-up questions', () => {
    const nonCities = [
      'What is PM2.5?',
      'What is the difference between PM2.5 and PM10?',
      'How can I reduce indoor pollution?',
      'Is it safe to jog during severe pollution?',
      'What should my family do during severe winter smog?',
      'What about outdoor activities?',
      'Is it okay to go cycling?',
      'Check the air quality in my city.',
    ];
    for (const msg of nonCities) {
      expect(extractCityQuery(msg)).toBeNull();
    }
  });

  it('classifies casual greetings, smalltalk, thanks, and acknowledgements', () => {
    expect(classifyCasualMessage('Hi!')).toBe('greeting');
    expect(classifyCasualMessage('Good morning')).toBe('greeting');
    expect(classifyCasualMessage('How are you?')).toBe('smalltalk');
    expect(classifyCasualMessage('Thanks!')).toBe('thanks');
    expect(classifyCasualMessage('Okay')).toBe('ack');
    expect(classifyCasualMessage('What is PM2.5?')).toBeNull();
  });
});
