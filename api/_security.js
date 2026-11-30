import { z } from 'zod';
import {
  MAX_JSON_BODY_BYTES,
  MAX_CHAT_MESSAGE_LENGTH,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
} from '../src/utils/constants.js';

const ipBuckets = new Map();

/**
 * Strip control characters and angle brackets to isolate untrusted text
 * inside <user_question> delimiters.
 */
export function sanitizeUserText(value, maxLen = MAX_CHAT_MESSAGE_LENGTH) {
  return (
    String(value || '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, maxLen)
  );
}

export function applySecurityHeaders(res) {
  if (typeof res?.setHeader === 'function') {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }
}

export function getClientIp(req) {
  const fwd = req?.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req?.socket?.remoteAddress || 'local';
}

export function checkRateLimit(req, res, limit = RATE_LIMIT_MAX_REQUESTS) {
  const ip = getClientIp(req);
  const now = Date.now();
  const bucket = ipBuckets.get(ip);

  if (!bucket || now - bucket.windowStart > RATE_LIMIT_WINDOW_MS) {
    ipBuckets.set(ip, { windowStart: now, count: 1 });
    return true;
  }

  if (bucket.count >= limit) {
    const retrySec = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - bucket.windowStart)) / 1000)
    );
    if (typeof res?.setHeader === 'function') {
      res.setHeader('Retry-After', String(retrySec));
    }
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return false;
  }

  bucket.count += 1;
  return true;
}

export function resetRateLimits() {
  ipBuckets.clear();
}

export function validatePostRequest(req, res) {
  applySecurityHeaders(res);

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return false;
  }

  const contentType = String(req?.headers?.['content-type'] || '');
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    res.status(415).json({ error: 'Unsupported Media Type. Expected application/json.' });
    return false;
  }

  let parsedBody = req.body ?? {};
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
      req.body = parsedBody;
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return false;
    }
  }

  const serialized = JSON.stringify(parsedBody);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_JSON_BODY_BYTES) {
    res.status(413).json({ error: 'Request payload exceeds maximum allowed size.' });
    return false;
  }

  return checkRateLimit(req, res);
}

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(MAX_CHAT_MESSAGE_LENGTH),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1200),
      })
    )
    .max(12)
    .optional(),
  context: z.record(z.string(), z.unknown()).optional(),
});

export const advisorRequestSchema = z.object({
  locationLabel: z.string().max(150).optional(),
  category: z.string().max(80).optional(),
  profile: z
    .object({
      lifestyle: z.string().max(40).optional(),
      activityHabit: z.string().max(40).optional(),
      transport: z.string().max(40).optional(),
      aqiScale: z.enum(['us', 'eu']).optional(),
      household: z.string().max(80).optional(),
    })
    .optional(),
  airQuality: z.record(z.string(), z.unknown()).nullable().optional(),
});
