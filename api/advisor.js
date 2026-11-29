import { getGeminiClient, sanitizeAirContext } from './_gemini.js';
import { buildFallbackAdvisor } from '../src/utils/fallbackAI.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const profile = body.profile && typeof body.profile === 'object' ? body.profile : {};
  const airQuality = body.airQuality && typeof body.airQuality === 'object' ? body.airQuality : null;
  const locationLabel = String(body.locationLabel || 'Selected Location').slice(0, 120);

  const client = getGeminiClient();
  if (!client) {
    return res.status(200).json(buildFallbackAdvisor({ airQuality, locationLabel, profile }));
  }

  const ctx = sanitizeAirContext({
    airQuality,
    locationLabel,
    aqiScale: profile.aqiScale,
    category: body.category,
    updatedAt: airQuality?.updatedAt,
  });

  const systemInstruction = `You are AirAware AI, an urban air quality and sustainable living advisor for Hack2Skill's Urban Air Quality Assistant challenge.
Rules you MUST follow:
1. Only cite air quality numbers explicitly provided in the JSON context. Never invent or guess missing measurements. If a measurement is null, treat it as unavailable.
2. Clearly distinguish the AQI scale provided (US AQI vs European AQI).
3. Never make unsupported medical claims, prescribe treatments, or imply AQI readings diagnose health conditions. Encourage following local official health advisories when pollution is elevated.
4. Keep advice practical, clear, family-friendly, and focused on winter smog navigation, indoor air protection, and low-emission sustainable choices.
5. Never invent exact numeric CO2/emissions reduction statistics; use qualitative or clearly illustrative explanations.
6. Return valid JSON ONLY matching the exact schema requested.`;

  const prompt = `Generate personalized air quality recommendations and a 3-part daily routine for this user.

User Profile:
- Lifestyle category: ${String(profile.lifestyle || 'general')}
- Outdoor activity habit: ${String(profile.activityHabit || 'moderate')}
- Primary transport preference: ${String(profile.transport || 'public_transit')}
- Household note: ${String(profile.household || 'general_household')}

Live Environmental Context:
${JSON.stringify(ctx, null, 2)}

Return a single JSON object with these exact keys:
{
  "todaysRecommendations": ["3 to 5 concise actionable strings"],
  "outdoorPrecautions": ["3 to 4 strings covering exercise, walking/running, commuting, timing"],
  "indoorPrecautions": ["3 to 5 strings covering ventilation, dust, cooking, cleaning, filtration, smoke prevention"],
  "sustainableChoices": ["3 to 4 strings covering public transit, walking/cycling, carpooling, reducing trips"],
  "whatToAvoid": ["3 to 4 context-specific precaution strings"],
  "explanation": "1 concise paragraph explaining why these recommendations fit the current readings and lifestyle.",
  "dailyRoutine": {
    "morning": [{"activity": "...", "period": "...", "reason": "...", "benefit": "...", "alternative": "..."}],
    "afternoon": [{"activity": "...", "period": "...", "reason": "...", "benefit": "...", "alternative": "..."}],
    "evening": [{"activity": "...", "period": "...", "reason": "...", "benefit": "...", "alternative": "..."}]
  }
}
Provide 2 items each in morning, afternoon, and evening.`;

  try {
    const response = await client.ai.models.generateContent({
      model: client.model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const text = response?.text || '';
    const parsed = JSON.parse(text);

    return res.status(200).json({
      mode: 'gemini',
      provider: client.model,
      notice: null,
      todaysRecommendations: Array.isArray(parsed.todaysRecommendations) ? parsed.todaysRecommendations : [],
      outdoorPrecautions: Array.isArray(parsed.outdoorPrecautions) ? parsed.outdoorPrecautions : [],
      indoorPrecautions: Array.isArray(parsed.indoorPrecautions) ? parsed.indoorPrecautions : [],
      sustainableChoices: Array.isArray(parsed.sustainableChoices) ? parsed.sustainableChoices : [],
      whatToAvoid: Array.isArray(parsed.whatToAvoid) ? parsed.whatToAvoid : [],
      explanation: typeof parsed.explanation === 'string' ? parsed.explanation : '',
      dailyRoutine: parsed.dailyRoutine || null,
    });
  } catch (err) {
    console.error('Gemini advisor error, falling back to Demo Mode:', err?.message || 'Unknown error');
    const fallback = buildFallbackAdvisor({ airQuality, locationLabel, profile });
    fallback.notice =
      'Demo Mode: Gemini API could not be reached right now, so rule-based guidance is displayed.';
    return res.status(200).json(fallback);
  }
}
