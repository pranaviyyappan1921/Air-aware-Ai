/**
 * Lightweight intent & city-name detection for conversational queries.
 * Handles direct city queries ("Fetch details for Nagercoil", "AQI in Chennai")
 * and conversational city switches ("What about Chennai?", "How about Mumbai?").
 */

const NON_CITY_PHRASES = new Set([
  'indoor',
  'indoors',
  'outdoor',
  'outdoors',
  'outdoor activity',
  'outdoor activities',
  'home',
  'my home',
  'house',
  'my house',
  'room',
  'kitchen',
  'bedroom',
  'school',
  'office',
  'work',
  'city',
  'my city',
  'this city',
  'area',
  'my area',
  'this area',
  'location',
  'my location',
  'current location',
  'neighborhood',
  'winter',
  'summer',
  'smog',
  'winter smog',
  'severe smog',
  'severe winter smog',
  'pollution',
  'air pollution',
  'severe pollution',
  'high pollution',
  'air quality',
  'today',
  'tonight',
  'tomorrow',
  'now',
  'morning',
  'afternoon',
  'evening',
  'night',
  'family',
  'my family',
  'kids',
  'children',
  'traffic',
  'heavy traffic',
  'car',
  'cars',
  'bus',
  'commute',
  'commuting',
  'cycling',
  'biking',
  'jogging',
  'running',
  'walking',
  'exercise',
  'exercising',
  'workout',
  'workouts',
  'sports',
  'mask',
  'masks',
  'purifier',
  'filtration',
  'ventilation',
  'cooking',
  'dust',
  'demo mode',
  'pm2.5',
  'pm10',
  'aqi',
  'us aqi',
  'european aqi',
  'general',
  'sensitive groups',
  'a pollution episode',
  'pollution episode',
  'episode',
  'that',
  'this',
  'the',
  'an',
  'it',
  'you',
  'me',
]);

const TRAILING_NOISE_RE =
  /\b(today|tonight|tomorrow|right now|now|currently|please|pls|details|detail|info|information|report|status|data|aqi|air quality|pollution|weather)\b/gi;

const LEADING_NOISE_RE =
  /^(the|a|an|city of|town of|details for|details of|air quality for|air quality in|aqi for|aqi in)\s+/i;

function cleanCandidate(raw) {
  if (!raw) return { city: '', regionHint: '' };
  const [citySegment, ...rest] = raw.split(',');
  const regionHint = rest
    .join(' ')
    .replace(/[?!.;:()[\]"']+/g, ' ')
    .replace(TRAILING_NOISE_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let city = (citySegment || '')
    .replace(/[?!.;:()[\]"']+/g, ' ')
    .replace(TRAILING_NOISE_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (let i = 0; i < 2; i += 1) {
    city = city.replace(LEADING_NOISE_RE, '').trim();
  }

  return { city, regionHint };
}

function isValidCityCandidate(candidate) {
  if (!candidate || candidate.length < 2 || candidate.length > 45) return false;
  const lower = candidate.toLowerCase();
  if (NON_CITY_PHRASES.has(lower)) return false;
  if (/^(what|how|why|when|where|which|who|is|are|can|should|could|would|do|does)\b/i.test(lower)) {
    return false;
  }
  if (
    /^(my|our|your|this|that|these|those|some|any|severe|high|low|good|bad|poor|outdoor|indoor)\b/i.test(
      lower
    )
  ) {
    return false;
  }
  if (!/[a-zA-Z]{2,}/.test(candidate)) return false;
  return true;
}

/**
 * Extracts a city name (and optional region hint) from natural-language queries.
 * Returns { city, regionHint } or null if no city is detected.
 */
export function extractCityQuery(message) {
  const text = String(message || '').trim();
  if (!text) return null;

  const patterns = [
    /(?:details|info|information|aqi|air quality|pollution|conditions|status|check|fetch|get|show|tell me|report|forecast)\s+(?:about|for|in|at|of|on)\s+([a-zA-Z][a-zA-Z0-9\s.,-]{1,45}?)(?=\s+(?:today|tonight|right now|now|currently|please|aqi|air quality|pollution|details)|[?!.;]|$)/i,
    // Conversational city switches: "What about Chennai?", "How about Mumbai?", "Switch to Pune"
    /^(?:what about|how about|and what about|switch to|check)\s+([a-zA-Z][a-zA-Z0-9\s.,-]{1,40}?)(?=\s+(?:today|tonight|right now|now|currently|please|aqi|air quality|pollution)|[?!.;]|$)/i,
    /\b(?:in|for|at|around|near)\s+([a-zA-Z][a-zA-Z0-9\s.,-]{1,40}?)(?=\s+(?:today|tonight|right now|now|currently|please|aqi|air quality|pollution|details)|[?!.;]|$)/i,
    /^(?:check|fetch|get|show)?\s*([a-zA-Z][a-zA-Z0-9\s.-]{1,35}?)\s+(?:aqi|air quality|pollution(?:\s+details)?)\b/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      const { city, regionHint } = cleanCandidate(match[1]);
      if (isValidCityCandidate(city)) {
        return { city, regionHint };
      }
    }
  }

  return null;
}

export function extractCityFromMessage(message) {
  return extractCityQuery(message)?.city || null;
}

/**
 * Detect lightweight casual/social messages that do not require Open-Meteo
 * or Gemini credit expenditure.
 */
export function classifyCasualMessage(message) {
  const cleaned = String(message || '')
    .trim()
    .toLowerCase()
    .replace(/[!?.,'"]+/g, '')
    .replace(/\s+/g, ' ');

  if (!cleaned) return null;

  if (/^(hi|hello|hey|hii|helo|hiya|good morning|good afternoon|good evening)$/.test(cleaned)) {
    return 'greeting';
  }
  if (/^(how are you|how are u|hows it going|how r u|whats up)$/.test(cleaned)) {
    return 'smalltalk';
  }
  if (
    /^(thanks|thank you|thank u|thx|ty|appreciate it|thanks a lot|thank you so much)$/.test(cleaned)
  ) {
    return 'thanks';
  }
  if (/^(ok|okay|k|kk|got it|understood|sounds good|alright|cool|great|nice|fine)$/.test(cleaned)) {
    return 'ack';
  }
  return null;
}
