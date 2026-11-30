import React from 'react';
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  Footprints,
  Home,
  Leaf,
  Ban,
  Info,
  RefreshCw,
} from 'lucide-react';

const LIFESTYLE_OPTIONS = [
  { value: 'general', label: 'General Resident' },
  { value: 'student', label: 'Student' },
  { value: 'office_worker', label: 'Office Worker' },
  { value: 'outdoor_worker', label: 'Outdoor Worker' },
  { value: 'parent_caregiver', label: 'Parent / Caregiver' },
];

const ACTIVITY_OPTIONS = [
  { value: 'light', label: 'Light Outdoor Activity' },
  { value: 'moderate', label: 'Moderate Walks / Commute' },
  { value: 'vigorous', label: 'Vigorous Running / Sports' },
];

const TRANSPORT_OPTIONS = [
  { value: 'public_transit', label: 'Public Transit (Metro / Bus)' },
  { value: 'walk_cycle', label: 'Walking / Cycling' },
  { value: 'car', label: 'Car / Ride-share' },
  { value: 'mixed', label: 'Mixed Commute' },
];

export function AIRecommendations({
  profile,
  onChangeProfile,
  advice,
  loading,
  error,
  onGenerate,
}) {
  return (
    <section
      id="ai-advisor"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      aria-labelledby="ai-advisor-heading"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="ai-advisor-heading" className="text-lg font-bold text-slate-900">
                Personalized AI Pollution Advisor
              </h2>
              {advice && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    advice.mode === 'gemini'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  {advice.mode === 'gemini' ? 'Google Gemini AI' : 'Demo Mode (Rule-Based)'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tailored exposure protection and low-emission guidance for your lifestyle
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 transition"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Generating Advice...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Update AI Guidance</span>
            </>
          )}
        </button>
      </div>

      {/* Personalization Controls */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200/80">
        <div>
          <label
            htmlFor="lifestyle-select"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Lifestyle Category
          </label>
          <select
            id="lifestyle-select"
            value={profile.lifestyle}
            onChange={(e) => onChangeProfile({ ...profile, lifestyle: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {LIFESTYLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="activity-select"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Outdoor Activity Habit
          </label>
          <select
            id="activity-select"
            value={profile.activityHabit}
            onChange={(e) => onChangeProfile({ ...profile, activityHabit: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {ACTIVITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="transport-select"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Primary Transportation
          </label>
          <select
            id="transport-select"
            value={profile.transport}
            onChange={(e) => onChangeProfile({ ...profile, transport: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            {TRANSPORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode Notice */}
      {advice?.notice && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
          <span>{advice.notice}</span>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Advice Body */}
      {loading && !advice ? (
        <div className="mt-6 flex items-center justify-center py-10 text-sm text-slate-500 gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          <span>Analyzing local air quality and lifestyle context...</span>
        </div>
      ) : advice ? (
        <div className="mt-5 space-y-5">
          {/* Today's Top Recommendations */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Today&apos;s Priority Recommendations
            </h3>
            <ul className="mt-2.5 space-y-2">
              {advice.todaysRecommendations?.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-800">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4 Structured Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AdviceListCard
              title="Outdoor Precautions"
              icon={Footprints}
              accentClass="text-teal-700 bg-teal-50 border-teal-200"
              items={advice.outdoorPrecautions}
            />
            <AdviceListCard
              title="Indoor Precautions"
              icon={Home}
              accentClass="text-emerald-700 bg-emerald-50 border-emerald-200"
              items={advice.indoorPrecautions}
            />
            <AdviceListCard
              title="Sustainable Choices"
              icon={Leaf}
              accentClass="text-green-700 bg-green-50 border-green-200"
              items={advice.sustainableChoices}
            />
            <AdviceListCard
              title="What to Avoid Today"
              icon={Ban}
              accentClass="text-orange-700 bg-orange-50 border-orange-200"
              items={advice.whatToAvoid}
            />
          </div>

          {/* Explanation */}
          {advice.explanation && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Why These Actions Fit Current Conditions
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">{advice.explanation}</p>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

function AdviceListCard({ title, icon: Icon, accentClass, items = [] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2 mb-3">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-lg border ${accentClass}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      </div>
      <ul className="space-y-2">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
