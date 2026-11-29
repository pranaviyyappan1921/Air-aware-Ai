import { getGeminiClient, sanitizeAirContext } from './_gemini.js';
import { buildFallbackChatReply } from '../src/utils/fallbackAI.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }
  if (message.length > 1500) {
    return res.status(400).json({ error: 'Message exceeds maximum length of 1500 characters.' });
  }

  const rawContext = body.context && typeof body.context === 'object' ? body.context : {};
  // Cap history at 10 recent turns for predictable token usage
  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];

  const client = getGeminiClient();
  if (!client) {
    return res.status(200).json(buildFallbackChatReply(message, rawContext));
  }

  const ctx = sanitizeAirContext(rawContext);

  const systemInstruction = `You are AirAware AI, a calm, warm, knowledgeable environmental assistant specializing in urban air quality, winter smog, indoor air protection, and sustainable living.

Active Environmental Context (from ${ctx.isDemoData ? 'Demo Snapshot' : 'Open-Meteo'}):
- Location: ${ctx.location}
- Scale: ${ctx.aqiScale} | Current AQI: ${ctx.aqi ?? 'Unavailable'} (${ctx.category})
- PM2.5: ${ctx.pm2_5 ?? 'Unavailable'} µg/m³ | PM10: ${ctx.pm10 ?? 'Unavailable'} µg/m³ | NO₂: ${ctx.nitrogen_dioxide ?? 'Unavailable'} µg/m³ | O₃: ${ctx.ozone ?? 'Unavailable'} µg/m³
- User Lifestyle: ${String(rawContext.lifestyle || 'general')}

Conversational Guidelines:
- Respond naturally like a thoughtful, modern conversational AI (ChatGPT/Claude style)—friendly, clear, and varied, never robotic or report-like.
- Adapt length and format to the question: use short natural prose for brief/casual questions, and clean Markdown bullets or short headings only when genuinely helpful for multi-part advice.
- Do NOT stamp repetitive footers like "Data source:" or "AI mode:" or "Today's recommendations:" on every response; mention Open-Meteo naturally only when presenting fetched city readings.
- Understand follow-up questions using conversation history and the active Location (${ctx.location}) without forcing the user to repeat the city name.
- Never invent or extrapolate missing measurements; if a value is Unavailable, say so plainly.
- Avoid unsupported medical claims or diagnosing conditions; encourage following local official health advisories when air quality is poor.`;

  const conversationContents = [
    ...history
      .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
      .map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content.slice(0, 600) }],
      })),
    { role: 'user', parts: [{ text: message }] },
  ];

  try {
    const response = await client.ai.models.generateContent({
      model: client.model,
      contents: conversationContents,
      config: {
        systemInstruction,
        temperature: 0.65,
        maxOutputTokens: message.length > 140 ? 600 : 400,
      },
    });

    const reply = (response?.text || '').trim();
    if (!reply) {
      throw new Error('Empty response from Gemini');
    }

    return res.status(200).json({
      mode: 'gemini',
      provider: client.model,
      reply,
    });
  } catch (err) {
    console.error('Gemini chat error, falling back to Demo Mode:', err?.message || 'Unknown error');
    return res.status(200).json(buildFallbackChatReply(message, rawContext));
  }
}
