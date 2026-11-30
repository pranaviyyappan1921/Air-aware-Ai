import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { AQICard } from '../components/AQICard';
import { HealthAdvisory } from '../components/HealthAdvisory';
import { PollutantCards } from '../components/PollutantCards';
import { AIRecommendations } from '../components/AIRecommendations';
import { IndoorAirPanel } from '../components/IndoorAirPanel';
import { DailyPlanner } from '../components/DailyPlanner';
import { ImpactPanel } from '../components/ImpactPanel';
import { ChatAssistant } from '../components/ChatAssistant';
import { DecisionPanel } from '../components/DecisionPanel';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { fetchAirQuality, clearAirQualityCache } from '../services/airQualityService';
import { PRESET_CITIES, reverseGeocode, formatLocationLabel } from '../services/geocodingService';
import { generateRecommendations } from '../services/aiService';
import { getAQIInfo, createDemoAirQualityData } from '../utils/airQualityUtils';

export function Dashboard() {
  const [location, setLocation] = useState(PRESET_CITIES[0]);
  const [aqiScale, setAqiScale] = useState('us');
  const [activeSection, setActiveSection] = useState('overview');

  const [airQuality, setAirQuality] = useState(null);
  const [aqLoading, setAqLoading] = useState(true);
  const [aqError, setAqError] = useState('');

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [gpsNotice, setGpsNotice] = useState('');

  const [profile, setProfile] = useState({
    lifestyle: 'general',
    activityHabit: 'moderate',
    transport: 'public_transit',
    aqiScale: 'us',
  });

  const [advice, setAdvice] = useState(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState('');

  const aqAbortRef = useRef(null);
  const aqRequestIdRef = useRef(0);

  const loadAirQuality = useCallback(async (targetLocation, forceRefresh = false) => {
    if (!targetLocation) return;
    if (aqAbortRef.current) aqAbortRef.current.abort();

    const requestId = ++aqRequestIdRef.current;
    const controller = new AbortController();
    aqAbortRef.current = controller;

    setAqLoading(true);
    setAqError('');

    try {
      if (forceRefresh) {
        clearAirQualityCache();
      }
      const data = await fetchAirQuality(
        targetLocation.latitude,
        targetLocation.longitude,
        controller.signal
      );
      if (requestId !== aqRequestIdRef.current) return;
      setAirQuality(data);
      setAqError('');
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) return;
      if (requestId !== aqRequestIdRef.current) return;
      setAqError(err.message || 'Unable to fetch air quality data.');
    } finally {
      if (requestId === aqRequestIdRef.current) {
        setAqLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadAirQuality(location);
    return () => {
      if (aqAbortRef.current) aqAbortRef.current.abort();
    };
  }, [location, loadAirQuality]);

  const runAdvisor = useCallback(async (currentAq, currentLoc, currentProfile, currentScale) => {
    if (!currentAq) return;
    setAdviceLoading(true);
    setAdviceError('');
    try {
      const rawVal =
        currentScale === 'eu' ? currentAq.current?.european_aqi : currentAq.current?.us_aqi;
      const info = getAQIInfo(rawVal, currentScale);
      const result = await generateRecommendations({
        airQuality: currentAq,
        locationLabel: formatLocationLabel(currentLoc),
        profile: { ...currentProfile, aqiScale: currentScale },
        category: info.label,
      });
      setAdvice(result);
    } catch (err) {
      setAdviceError(err.message || 'Failed to generate AI recommendations.');
    } finally {
      setAdviceLoading(false);
    }
  }, []);

  // Automatically refresh recommendations when airQuality or scale changes
  useEffect(() => {
    if (airQuality) {
      runAdvisor(airQuality, location, profile, aqiScale);
    }
  }, [airQuality, location, aqiScale, profile, runAdvisor]);

  const getPositionPromise = (options) =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });

  const handleUseCurrentLocation = async () => {
    if (gpsLoading) return;
    setGpsError('');
    setGpsNotice('');

    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by your browser. Search a city manually.');
      return;
    }

    setGpsLoading(true);
    try {
      let position;
      try {
        // Attempt 1: fast network/Wi-Fi triangulation with 18s timeout and 60s cache window
        position = await getPositionPromise({
          enableHighAccuracy: false,
          timeout: 18000,
          maximumAge: 60000,
        });
      } catch (firstErr) {
        // Do not retry if the user explicitly denied permission
        if (firstErr?.code === 1) throw firstErr;

        // Single retry on timeout (3) or unavailable (2) allowing up to 5-min cached position
        if (firstErr?.code === 2 || firstErr?.code === 3) {
          setGpsNotice('Location lookup is taking longer than usual — retrying...');
          position = await getPositionPromise({
            enableHighAccuracy: false,
            timeout: 20000,
            maximumAge: 300000,
          });
        } else {
          throw firstErr;
        }
      }

      const { latitude, longitude } = position.coords;
      const resolved = await reverseGeocode(latitude, longitude);
      if (resolved.reverseGeocodeFallback) {
        setGpsNotice(
          'Coordinates acquired; city name lookup was unavailable so raw coordinates are shown.'
        );
      } else {
        setGpsNotice('');
      }
      setLocation(resolved);
    } catch (err) {
      setGpsNotice('');
      if (err?.code === 1) {
        setGpsError(
          'Location permission denied by your browser. Click the site-info/lock icon next to the address bar to allow Location, or search any city manually.'
        );
      } else if (err?.code === 2) {
        setGpsError('Location unavailable on this device. Retry or search for your city manually.');
      } else if (err?.code === 3) {
        setGpsError(
          'Location request timed out after retrying. Check device location services, retry, or search manually.'
        );
      } else {
        setGpsError('Unable to determine your current location. Please search your city manually.');
      }
    } finally {
      setGpsLoading(false);
    }
  };

  const handleUseDemoData = () => {
    setAqError('');
    setAirQuality(createDemoAirQualityData(formatLocationLabel(location)));
  };

  const handleNavigate = (sectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const locationLabel = formatLocationLabel(location);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        aiMode={advice?.mode || 'demo'}
      />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Header
          location={location}
          onSelectLocation={(loc) => {
            setGpsError('');
            setGpsNotice('');
            setLocation(loc);
          }}
          onUseCurrentLocation={handleUseCurrentLocation}
          gpsLoading={gpsLoading}
          gpsError={gpsError}
          gpsNotice={gpsNotice}
          onRefresh={() => loadAirQuality(location, true)}
          aqLoading={aqLoading}
          aqiScale={aqiScale}
          onChangeScale={(scale) => {
            setAqiScale(scale);
            setProfile((prev) => ({ ...prev, aqiScale: scale }));
          }}
        />

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8" tabIndex={-1}>
          <div className="sr-only" role="status" aria-live="polite">
            {airQuality
              ? `Loaded air quality for ${locationLabel}.`
              : aqLoading
                ? `Loading air quality for ${location.name}.`
                : ''}
          </div>
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Overview & AQI Hero */}
            <div id="overview" className="scroll-mt-20 space-y-6">
              {aqLoading && !airQuality ? (
                <LoadingState
                  title={`Fetching live air quality for ${location.name}...`}
                  subtitle="Querying Open-Meteo Air Quality sensors and hourly forecasts."
                />
              ) : aqError && !airQuality ? (
                <ErrorState
                  message={aqError}
                  onRetry={() => loadAirQuality(location)}
                  onUseDemo={handleUseDemoData}
                />
              ) : airQuality ? (
                <>
                  {aqError && (
                    <ErrorState
                      title="Could not refresh live air quality"
                      message={`${aqError} Showing previously loaded measurements below.`}
                      onRetry={() => loadAirQuality(location)}
                    />
                  )}
                  <AQICard
                    airQuality={airQuality}
                    aqiScale={aqiScale}
                    locationName={location.name}
                  />
                  <DecisionPanel airQuality={airQuality} profile={profile} aqiScale={aqiScale} />
                  <HealthAdvisory airQuality={airQuality} aqiScale={aqiScale} />
                </>
              ) : null}
            </div>

            {/* Pollutant Metrics */}
            {airQuality && <PollutantCards airQuality={airQuality} />}

            {/* Personalized AI Pollution Advisor */}
            <AIRecommendations
              profile={profile}
              onChangeProfile={setProfile}
              advice={advice}
              loading={adviceLoading}
              error={adviceError}
              onGenerate={() => runAdvisor(airQuality, location, profile, aqiScale)}
            />

            {/* Indoor Air Protection */}
            <IndoorAirPanel airQuality={airQuality} aqiScale={aqiScale} />

            {/* Sustainable Daily Routine Planner */}
            <DailyPlanner routine={advice?.dailyRoutine} mode={advice?.mode || 'demo'} />

            {/* Environmental Impact Panel */}
            <ImpactPanel />

            {/* Interactive AI Chat Assistant */}
            <ChatAssistant
              airQuality={airQuality}
              location={location}
              aqiScale={aqiScale}
              profile={profile}
            />

            {/* Footer */}
            <footer className="border-t border-slate-200 pt-6 pb-8 text-center text-xs text-slate-500">
              <p className="font-medium text-slate-700">
                AirAware AI — Breathe Smarter. Live Healthier.
              </p>
              <p className="mt-1">
                Live air quality &amp; geocoding powered by Open-Meteo • AI guidance powered by
                Google Gemini with transparent Demo Mode fallback • Informational guidance only.
              </p>
              <p className="mt-1 text-slate-400">Selected location: {locationLabel}</p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
