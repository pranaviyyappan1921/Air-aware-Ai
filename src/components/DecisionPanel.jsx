import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Ban,
  Wind,
  TrendingUp,
  TrendingDown,
  Minus,
  Shield,
  Scale,
} from 'lucide-react';
import { evaluateAirDecisions } from '../utils/decisionEngine.js';

const VERDICT_STYLES = {
  go: {
    label: 'Go Outdoors',
    badgeClass: 'bg-emerald-700 text-white',
    boxClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    icon: CheckCircle2,
  },
  caution: {
    label: 'Use Caution',
    badgeClass: 'bg-amber-600 text-white',
    boxClass: 'bg-amber-50 border-amber-200 text-amber-950',
    icon: AlertTriangle,
  },
  limit: {
    label: 'Limit Exposure',
    badgeClass: 'bg-orange-600 text-white',
    boxClass: 'bg-orange-50 border-orange-200 text-orange-950',
    icon: ShieldAlert,
  },
  avoid: {
    label: 'Avoid Outdoor Exertion',
    badgeClass: 'bg-red-700 text-white',
    boxClass: 'bg-red-50 border-red-200 text-red-950',
    icon: Ban,
  },
};

export function DecisionPanel({ airQuality, profile, aqiScale }) {
  const decision = evaluateAirDecisions(airQuality, profile, aqiScale);
  const style = VERDICT_STYLES[decision.outdoorVerdict] || VERDICT_STYLES.caution;
  const VerdictIcon = style.icon;

  const TrendIcon =
    decision.trend.direction === 'rising'
      ? TrendingUp
      : decision.trend.direction === 'improving'
        ? TrendingDown
        : Minus;

  const trendText =
    decision.trend.direction === 'rising'
      ? `Rising (+${decision.trend.delta})`
      : decision.trend.direction === 'improving'
        ? `Improving (${decision.trend.delta})`
        : 'Steady';

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      aria-labelledby="decision-engine-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Scale className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="decision-engine-heading" className="text-base font-bold text-slate-900">
              Why This Recommendation (Decision Engine)
            </h2>
            <p className="text-xs text-slate-500">
              Transparent rule evaluation combining live AQI, profile sensitivity, time, and 6-hour
              trend
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style.badgeClass}`}
        >
          <VerdictIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{style.label}</span>
        </span>
      </div>

      <div className={`rounded-xl border p-3.5 mb-4 ${style.boxClass}`}>
        <p className="text-sm font-medium">{decision.headline}</p>
      </div>

      {/* Quick Action Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Shield className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Mask Guidance</span>
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900">{decision.maskLabel}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Wind className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Window Ventilation</span>
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900">
            {decision.ventilateNow ? 'Safe for Brief Airing' : 'Keep Windows Closed'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <TrendIcon className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
            <span>6-Hour Forecast Trend</span>
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900">{trendText}</p>
        </div>
      </div>

      {/* Fired Rules */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Active Decision Factors ({decision.rules.length})
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {decision.rules.map((rule) => (
            <li
              key={rule.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 flex flex-col justify-between gap-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">{rule.title}</span>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
                  {rule.evidence}
                </span>
              </div>
              <p className="text-xs text-slate-600">{rule.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
