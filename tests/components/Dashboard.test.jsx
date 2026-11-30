import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import App from '../../src/App.jsx';
import { AQICard } from '../../src/components/AQICard.jsx';
import { DecisionPanel } from '../../src/components/DecisionPanel.jsx';
import { IndoorAirPanel } from '../../src/components/IndoorAirPanel.jsx';
import { DailyPlanner } from '../../src/components/DailyPlanner.jsx';
import { ImpactPanel } from '../../src/components/ImpactPanel.jsx';
import { ErrorState } from '../../src/components/ErrorState.jsx';
import { LoadingState } from '../../src/components/LoadingState.jsx';
import { ErrorBoundary } from '../../src/components/ErrorBoundary.jsx';
import { clearAirQualityCache } from '../../src/services/airQualityService.js';

const SAMPLE_AQ = {
  isDemo: false,
  timezone: 'Asia/Kolkata',
  updatedAt: '2026-11-30T12:00',
  current: {
    us_aqi: 132,
    european_aqi: 70,
    pm2_5: 48.2,
    pm10: 85.4,
    nitrogen_dioxide: 42.1,
    ozone: 31.0,
    sulphur_dioxide: 14.5,
    carbon_monoxide: 950,
    dust: 12.0,
  },
  units: { pm2_5: 'μg/m³', pm10: 'μg/m³' },
  hourly: [
    { time: '2026-11-30T12:00', us_aqi: 132, european_aqi: 70, pm2_5: 48.2, pm10: 85.4 },
    { time: '2026-11-30T13:00', us_aqi: 149, european_aqi: 76, pm2_5: 55.0, pm10: 92.0 },
  ],
};

const AXE_OPTIONS = {
  rules: {
    // jsdom lacks canvas/layout engine for computed color contrast
    'color-contrast': { enabled: false },
  },
};

describe('UI components & WCAG accessibility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAirQualityCache();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('renders Dashboard end-to-end, passes axe, and supports city search + scale toggle + chat', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('air-quality-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({
            timezone: 'Asia/Kolkata',
            current: { time: '2026-11-30T12:00', ...SAMPLE_AQ.current },
            current_units: SAMPLE_AQ.units,
            hourly: {
              time: SAMPLE_AQ.hourly.map((h) => h.time),
              us_aqi: SAMPLE_AQ.hourly.map((h) => h.us_aqi),
              european_aqi: SAMPLE_AQ.hourly.map((h) => h.european_aqi),
              pm2_5: SAMPLE_AQ.hourly.map((h) => h.pm2_5),
              pm10: SAMPLE_AQ.hourly.map((h) => h.pm10),
            },
          }),
        };
      }
      if (s.includes('geocoding-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                id: 99,
                name: 'Nagercoil',
                admin1: 'Tamil Nadu',
                country: 'India',
                latitude: 8.17,
                longitude: 77.43,
              },
            ],
          }),
        };
      }
      if (s.startsWith('/api/advisor')) {
        return {
          ok: true,
          json: async () => ({
            mode: 'demo',
            notice: 'Demo Mode active',
            todaysRecommendations: ['Keep outdoor runs short'],
            outdoorPrecautions: ['Use quiet side streets'],
            indoorPrecautions: ['Use kitchen exhaust'],
            sustainableChoices: ['Take metro or bus'],
            whatToAvoid: ['Avoid heavy roadside jogging'],
            explanation: 'Tailored guidance.',
            dailyRoutine: {
              morning: [
                {
                  activity: 'Indoor stretch',
                  period: '07:00',
                  reason: 'Peak haze',
                  benefit: 'Lower intake',
                  alternative: 'Yoga',
                },
              ],
              afternoon: [],
              evening: [],
            },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({ mode: 'demo', reply: 'Sure! Nagercoil looks moderate.' }),
      };
    });

    const { container } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Why This Recommendation/i)).toBeInTheDocument();
    });

    // Switch scale to EU AQI and back to US AQI
    await user.click(screen.getByRole('button', { name: 'EU AQI' }));
    expect(screen.getAllByText('European AQI').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'US AQI' }));

    // Search for Nagercoil and select it
    const searchInput = screen.getByRole('combobox', { name: /search for a city/i });
    await user.type(searchInput, 'Nagercoil');
    await user.click(screen.getByRole('button', { name: 'Go' }));

    const option = await screen.findByRole('option', { name: /Nagercoil/i });
    await user.click(option);
    expect(searchInput).toHaveFocus();

    // Send a casual greeting in chat
    const chatInput = screen.getByLabelText(/message airaware ai/i);
    await user.type(chatInput, 'Hi!{Enter}');
    expect(
      await screen.findByText(/What would you like to explore today/i, {}, { timeout: 8000 })
    ).toBeInTheDocument();

    const results = await axe(container, AXE_OPTIONS);
    expect(results).toHaveNoViolations();
  }, 25000);

  it('toggles hourly forecast chart to accessible data table in AQICard', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AQICard airQuality={SAMPLE_AQ} aqiScale="us" locationName="Chennai" />
    );

    await user.click(screen.getByRole('button', { name: /data table/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(await axe(container, AXE_OPTIONS)).toHaveNoViolations();
  });

  it('renders DecisionPanel, IndoorAirPanel, DailyPlanner, ImpactPanel, LoadingState, and ErrorState cleanly', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onUseDemo = vi.fn();

    const { container } = render(
      <div>
        <DecisionPanel
          airQuality={SAMPLE_AQ}
          profile={{ lifestyle: 'parent_caregiver', activityHabit: 'moderate' }}
          aqiScale="us"
        />
        <IndoorAirPanel airQuality={SAMPLE_AQ} aqiScale="us" />
        <DailyPlanner
          mode="demo"
          routine={{
            morning: [
              {
                activity: 'Take metro',
                period: '08:30',
                reason: 'Peak traffic',
                benefit: 'Lower exhaust',
                alternative: 'Carpool',
              },
            ],
            afternoon: [],
            evening: [],
          }}
        />
        <ImpactPanel />
        <LoadingState title="Loading test" />
        <ErrorState message="API failed" onRetry={onRetry} onUseDemo={onUseDemo} />
      </div>
    );

    // Toggle indoor checklist item
    await user.click(screen.getByRole('button', { name: /run kitchen exhaust/i }));
    expect(screen.getByText('1/5')).toBeInTheDocument();

    // Toggle daily planner item
    await user.click(screen.getByRole('button', { name: /take metro/i }));
    expect(screen.getByRole('button', { name: /take metro/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // Adjust ImpactPanel sliders
    const daysSlider = screen.getByLabelText(/days switched/i);
    const kmSlider = screen.getByLabelText(/round-trip distance/i);
    daysSlider.dispatchEvent(new Event('input', { bubbles: true }));
    expect(kmSlider).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry live data/i }));
    await user.click(screen.getByRole('button', { name: /load demo snapshot/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onUseDemo).toHaveBeenCalledTimes(1);

    expect(await axe(container, AXE_OPTIONS)).toHaveNoViolations();
  });

  it('supports geolocation, retry/demo fallback on API error, sidebar mobile menu, and AI profile changes', async () => {
    const user = userEvent.setup();
    let failAq = true;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('air-quality-api.open-meteo.com')) {
        if (failAq) {
          return { ok: false, status: 500 };
        }
        return {
          ok: true,
          json: async () => ({
            timezone: 'Asia/Kolkata',
            current: { time: '2026-11-30T12:00', ...SAMPLE_AQ.current },
            current_units: SAMPLE_AQ.units,
            hourly: { time: [], us_aqi: [], european_aqi: [], pm2_5: [], pm10: [] },
          }),
        };
      }
      if (s.includes('nominatim.openstreetmap.org')) {
        return {
          ok: true,
          json: async () => ({
            address: { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
          }),
        };
      }
      if (s.startsWith('/api/chat')) {
        return {
          ok: true,
          json: async () => ({ mode: 'demo', reply: 'Keep windows closed during smog peaks.' }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          mode: 'demo',
          todaysRecommendations: ['Stay safe'],
          outdoorPrecautions: [],
          indoorPrecautions: [],
          sustainableChoices: [],
          whatToAvoid: [],
          explanation: 'Mocked',
          dailyRoutine: { morning: [], afternoon: [], evening: [] },
        }),
      };
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success) => {
          success({ coords: { latitude: 13.08, longitude: 80.27 } });
        }),
      },
    });

    render(<App />);

    const demoBtn = await screen.findByRole('button', { name: /load demo snapshot/i });
    await user.click(demoBtn);
    expect(await screen.findByText('DEMO DATA')).toBeInTheDocument();

    failAq = false;
    await user.click(screen.getByRole('button', { name: /use my location/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Chennai/i);
    });

    await user.selectOptions(screen.getByLabelText(/lifestyle category/i), 'student');
    await user.selectOptions(screen.getByLabelText(/outdoor activity habit/i), 'vigorous');
    await user.selectOptions(screen.getByLabelText(/primary transportation/i), 'car');
    await user.click(screen.getByRole('button', { name: /update ai guidance/i }));

    await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
    const navButtons = screen.getAllByRole('button', { name: /daily planner/i });
    await user.click(navButtons[0]);

    await user.click(screen.getByRole('button', { name: /how can i reduce indoor pollution/i }));
    await user.click(screen.getByRole('button', { name: /new chat/i }));
    expect(screen.getByText(/conversation cleared/i)).toBeInTheDocument();
  }, 25000);

  it('handles geolocation permission denied and timeout errors gracefully', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        timezone: 'UTC',
        current: { time: '2026-11-30T12:00', ...SAMPLE_AQ.current },
        hourly: { time: [] },
      }),
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((_s, err) => err({ code: 1 })),
      },
    });

    render(<App />);
    await user.click(screen.getByRole('button', { name: /use my location/i }));
    expect(await screen.findByText(/permission denied/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /search city/i }));
    expect(screen.getByRole('combobox', { name: /search for a city/i })).toHaveFocus();

    navigator.geolocation.getCurrentPosition = vi.fn((_s, err) => err({ code: 3 }));
    await user.click(screen.getByRole('button', { name: /use my location/i }));
    expect(await screen.findByText(/timed out after retrying/i)).toBeInTheDocument();

    navigator.geolocation.getCurrentPosition = vi.fn((_s, err) => err({ code: 2 }));
    await user.click(screen.getByRole('button', { name: /use my location/i }));
    expect(await screen.findByText(/unavailable on this device/i)).toBeInTheDocument();
  }, 15000);

  it('renders Markdown headings, lists, inline code, and Shift+Enter in ChatAssistant', async () => {
    const user = userEvent.setup();
    const { ChatAssistant } = await import('../../src/components/ChatAssistant.jsx');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        mode: 'gemini',
        reply: '### Summary\nUse `N95` indoors.\n\n1. Close windows\n2. Run HEPA\n\n- Stay *calm*',
      }),
    });

    render(
      <ChatAssistant
        airQuality={SAMPLE_AQ}
        location={{
          name: 'Chennai',
          admin1: 'Tamil Nadu',
          country: 'India',
          latitude: 13.08,
          longitude: 80.27,
        }}
        aqiScale="us"
        profile={{ lifestyle: 'general' }}
      />
    );

    const input = screen.getByLabelText(/message airaware ai/i);
    await user.type(input, 'Line 1{Shift>}{Enter}{/Shift}Line 2');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText('Summary', {}, { timeout: 6000 })).toBeInTheDocument();
    expect(await screen.findByText('N95', {}, { timeout: 6000 })).toBeInTheDocument();
    expect(await screen.findByText(/Stay/i, {}, { timeout: 6000 })).toBeInTheDocument();
  });

  it('renders unavailable pollutants and empty hourly forecast cleanly in demo mode', async () => {
    const { PollutantCards } = await import('../../src/components/PollutantCards.jsx');
    const emptyAq = {
      isDemo: true,
      timezone: 'UTC',
      updatedAt: '2026-11-30T12:00',
      current: { us_aqi: null, european_aqi: null, pm2_5: null, pm10: null },
      units: {},
      hourly: [],
    };
    render(
      <div>
        <AQICard airQuality={emptyAq} aqiScale="eu" locationName="Test City" />
        <PollutantCards airQuality={emptyAq} />
      </div>
    );
    expect(screen.getByText('DEMO DATA')).toBeInTheDocument();
    expect(screen.getByText(/hourly forecast data is currently unavailable/i)).toBeInTheDocument();
    expect(screen.getAllByText('N/A').length).toBeGreaterThan(3);
  });

  it('catches child render errors in ErrorBoundary', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom() {
      throw new Error('Crash');
    }
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
  });
});
