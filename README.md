# AirAware AI

**Breathe Smarter. Live Healthier.**

> Built for **Hack2Skill PromptWars Challenge 6 – Urban Air Quality Assistant**

AirAware AI is a functional, full-stack urban air quality and sustainable living web application that combines real-time environmental telemetry with Generative AI guidance to help families and communities navigate severe winter smog, protect indoor air quality, and adopt low-emission daily routines.

---

## Problem Statement

Urban families and commuters often see raw air quality numbers without practical, lifestyle-specific guidance on how to adapt daily routines, when to ventilate homes, how to reduce indoor pollution sources, or how everyday commuting choices affect local air quality.

## Solution

AirAware AI pairs **live Open-Meteo air quality & geocoding data** with **Google Gemini AI** (via secure Vercel-compatible serverless functions and an honest rule-based Demo Mode fallback) inside a clean environmental dashboard.

---

## Features

- **Live Air Quality Dashboard**: Visual semi-circular AQI gauge, 12-hour forecast chart, updated timestamps, and clear **US AQI** / **European AQI** scale switching (never mixing scales).
- **Pollutant Breakdown**: Live cards for PM2.5, PM10, NO₂, O₃, SO₂, CO, and Mineral Dust with clear severity indicators and `N/A` handling for missing sensors.
- **Global Location Search & GPS**: Search any city via Open-Meteo Geocoding API, switch between quick-select cities, or use optional Browser Geolocation.
- **Explainable Decision Engine ("Why This Recommendation")**: Combines live AQI, profile sensitivity (`parent_caregiver`, `outdoor_worker`, `student`, etc.), exertion level, winter smog peak hours, and 6-hour forecast trend into a clear verdict (`Go`, `Caution`, `Limit`, `Avoid`), mask guidance, ventilation check, and fired rules with live evidence.
- **Personalized AI Pollution Advisor**: Tailors Today's Recommendations, Outdoor Precautions, Indoor Precautions, Sustainable Choices, What to Avoid, and Condition Explanations to user lifestyle, activity habit, and transport preference.
- **Indoor Air Protection Module**: Actionable guidance for cooking smoke, dust control, outdoor-aware ventilation timing, filtration, household pollution, plus an interactive clean-air checklist.
- **Sustainable Daily Routine Planner**: Morning, Afternoon, and Evening routine cards with practical alternatives and completion toggles.
- **Environmental Impact Panel**: Explains how transport, zero-idling, indoor smoke prevention, and timing choices reduce exposure and emissions, plus an explicitly labeled **Illustrative Commute Switch Estimator**.
- **Interactive AI Chat Assistant**: Context-aware Q&A that receives your live location, AQI, pollutants, and lifestyle, with suggested questions and clear Gemini vs. Demo Mode badges.

---

## Technology Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, Lucide Icons
- **Serverless AI Backend**: Vercel Node.js Serverless Functions (`api/advisor.js`, `api/chat.js`) + integrated Vite local dev middleware
- **AI SDK**: `@google/genai` (`gemini-2.5-flash` by default)
- **APIs Used**:
  - [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
  - [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
  - Browser Geolocation API & OpenStreetMap Nominatim (best-effort reverse geocoding)
  - Google Gemini API (server-side only)

---

## Architecture

```text
api/
  _gemini.js          # Server-side Gemini client & context sanitizer
  advisor.js          # POST /api/advisor (structured recommendations + routine)
  chat.js             # POST /api/chat (context-aware AI chat)
src/
  components/         # Modular UI cards, header, sidebar, planner, chat
  pages/Dashboard.jsx # Main application orchestrator
  services/           # Open-Meteo air quality, geocoding, and AI API clients
  utils/              # AQI scale definitions (US & EU) and rule-based Demo fallback
  App.jsx
  main.jsx
  index.css
```

---

## Local Setup & Installation

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure environment variables** (optional for Demo Mode, required for live Gemini AI):

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your server-side key:

   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```

3. **Run locally**:

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite (typically `http://localhost:5173`). Both the React frontend and `/api/*` serverless routes run automatically in dev mode.

4. **Quality, Testing & Production Build**:

   ```bash
   npm run check
   ```

   Runs `eslint . --max-warnings 0`, `prettier --check .`, `vitest run --coverage` (67 unit, API security, and React/axe accessibility tests), and `vite build`.

5. **Production build check**:
   ```bash
   npm run build
   ```

---

## Environment Variables

| Variable         | Required                                      | Description                                                                                                             |
| :--------------- | :-------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY` | Optional (falls back to Demo Mode if omitted) | Google Gemini API key used strictly on the server inside `api/advisor.js` and `api/chat.js`. Never prefix with `VITE_`. |
| `GEMINI_MODEL`   | Optional                                      | Gemini model ID (defaults to `gemini-2.5-flash`).                                                                       |

---

## Demo Mode Explanation

If `GEMINI_API_KEY` is not set or the Gemini API is temporarily unreachable, AirAware AI automatically switches to **Demo Mode (Rule-Based Guidance)**. Demo Mode is always clearly labeled in the UI and uses deterministic environmental logic driven by your live Open-Meteo AQI readings without claiming to be generated by Gemini. If the Open-Meteo Air Quality API fails due to offline/network issues, an explicit **"Load Demo Snapshot"** option is offered in the error banner and clearly marked `DEMO DATA`.

---

## Deployment Instructions (Vercel)

1. Push this repository to a public GitHub repository (ensure `.env` is never committed; it is excluded by `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/).
3. Framework preset: **Vite** (configured in `vercel.json` with `npm run build` and `dist` output).
4. Add `GEMINI_API_KEY` in **Vercel Project Settings → Environment Variables**.
5. Deploy. Vercel automatically serves `dist/` and deploys `api/advisor.js` and `api/chat.js` as serverless endpoints.

---

## Limitations

- Air quality readings are sourced from Open-Meteo atmospheric models/stations and reflect ambient outdoor conditions rather than indoor sensor telemetry.
- AirAware AI provides informational environmental guidance only and does not offer medical diagnoses or clinical advice. Always follow local official public health advisories during pollution episodes.
