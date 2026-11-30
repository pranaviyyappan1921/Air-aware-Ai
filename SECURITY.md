# Security Policy

## Supported Versions

Only the latest commit on `main` receives security updates.

## Reporting a Vulnerability

Please report vulnerabilities privately via [GitHub Security Advisories](https://github.com/pranaviyyappan1921/Air-aware-Ai/security/advisories/new) rather than opening a public issue. Include reproduction steps and the affected route or file.

## Security Architecture

| Control                       | Implementation                                                                                                                        | Location                                            |
| :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------- |
| Server-side secrets           | `GEMINI_API_KEY` is read strictly on the server via `process.env`; never prefixed with `VITE_` or returned to clients.                | `api/_gemini.js`                                    |
| Input & schema validation     | All `/api/advisor` and `/api/chat` requests are validated with Zod schemas and body size guards (`16 KB` max).                        | `api/_security.js`, `api/chat.js`, `api/advisor.js` |
| Prompt-injection hardening    | User text has control chars and angle brackets stripped and is wrapped inside `<user_question>` delimiters treated as untrusted data. | `api/_security.js`, `api/chat.js`                   |
| Rate limiting                 | Sliding-window per-IP rate limiting on serverless endpoints returning HTTP `429` with `Retry-After`.                                  | `api/_security.js`                                  |
| Outbound timeouts & allowlist | All upstream Open-Meteo and Gemini calls enforce strict `AbortController` / timeout limits and host allowlists.                       | `src/services/*.js`, `api/_gemini.js`               |
| HTTP Security Headers         | Strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, HSTS, COOP, and `Referrer-Policy`.                            | `vercel.json`                                       |
| Error isolation               | Generic client error responses with no stack traces or upstream secrets leaked.                                                       | `api/_security.js`                                  |
