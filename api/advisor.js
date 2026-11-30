import { getGeminiClient, sanitizeAirContext, generateWithTimeout } from './_gemini.js';
import { validatePostRequest, advisorRequestSchema, sanitizeUserText } from './_security.js';
import { buildFallbackAdvisor } from '../src/utils/fallbackAI.js';
import { evaluateAirDecisions } from '../src/utils/decisionEngine.js';

export default async function handler(req, res) {
  if (!validatePostRequest(req, res)) return;

  const parsed = advisorRequestSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid advisor request payload.' });
  }

  const profile = parsed.data.profile || {};
  const airQuality = parsed.data.airQuality || null;
  const locationLabel = sanitizeUserText(parsed.data.locationLabel || 'Selected Location', 120);

  const client = getGeminiClient();
  if (!client) {
    return res.status(200).json(buildFallbackAdvisor({ airQuality, locationLabel, profile }));
  }

  const scale = profile.aqiScale === 'eu' ? 'eu' : 'us';
  const decisions = evaluateAirDecisions(airQuality, profile, scale);
  const ctx = sanitizeAirContext({
    airQuality,
    locationLabel,
    aqiScale: scale,
    category: parsed.data.category,
    updatedAt: airQuality?.updatedAt,
  });

  const systemInstruction = `You are AirAware AI, an urban air quality and sustainable living advisor.
Rules you MUST follow:
1. Only cite air quality numbers explicitly provided in the JSON context. Never invent missing measurements.
2. Clearly distinguish the AQI scale provided (US AQI vs European AQI).
3. Never make unsupported medical claims or imply AQI readings diagnose health conditions; encourage following local official advisories when pollution is elevated.
4. Keep advice practical, clear, family-friendly, and aligned with the Decision Engine verdict (${decisions.outdoorVerdict}, mask: ${decisions.maskLabel}, ventilateNow: ${decisions.ventilateNow}).
5. Return valid JSON ONLY matching the requested schema.`;

  const prompt = `Generate personalized recommendations and a 3-part daily routine.

User Profile:
- Lifestyle: ${sanitizeUserText(profile.lifestyle || 'general', 40)}
- Activity habit: ${sanitizeUserText(profile.activityHabit || 'moderate', 40)}
- Transport: ${sanitizeUserText(profile.transport || 'public_transit', 40)}

Decision Engine Grounding:
${JSON.stringify({ verdict: decisions.outdoorVerdict, mask: decisions.maskLabel, trend: decisions.trend, rules: decisions.rules }, null, 2)}

Live Environmental Context:
${JSON.stringify(ctx, null, 2)}

Return a single JSON object with keys: todaysRecommendations, outdoorPrecautions, indoorPrecautions, sustainableChoices, whatToAvoid, explanation, dailyRoutine ({ morning, afternoon, evening } each with 2 items of { activity, period, reason, benefit, alternative }).`;

  try {
    const response = await generateWithTimeout(client, {
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.4,
        maxOutputTokens: 1200,
      },
    });

    const parsedJson = JSON.parse(response?.text || '{}');
    return res.status(200).json({
      mode: 'gemini',
      provider: client.model,
      notice: null,
      todaysRecommendations: Array.isArray(parsedJson.todaysRecommendations)
        ? parsedJson.todaysRecommendations
        : [],
      outdoorPrecautions: Array.isArray(parsedJson.outdoorPrecautions)
        ? parsedJson.outdoorPrecautions
        : [],
      indoorPrecautions: Array.isArray(parsedJson.indoorPrecautions)
        ? parsedJson.indoorPrecautions
        : [],
      sustainableChoices: Array.isArray(parsedJson.sustainableChoices)
        ? parsedJson.sustainableChoices
        : [],
      whatToAvoid: Array.isArray(parsedJson.whatToAvoid) ? parsedJson.whatToAvoid : [],
      explanation: typeof parsedJson.explanation === 'string' ? parsedJson.explanation : '',
      dailyRoutine: parsedJson.dailyRoutine || null,
    });
  } catch (err) {
    console.error(
      'Gemini advisor error, falling back to Demo Mode:',
      err?.message || 'Unknown error'
    );
    const fallback = buildFallbackAdvisor({ airQuality, locationLabel, profile });
    fallback.notice =
      'Demo Mode: Gemini API could not be reached right now, so rule-based guidance is displayed.';
    return res.status(200).json(fallback);
  }
}
