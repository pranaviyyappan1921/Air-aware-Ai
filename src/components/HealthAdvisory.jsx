import React from 'react';
import { ShieldCheck, Users, Wind, AlertCircle } from 'lucide-react';
import { getAQIInfo } from '../utils/airQualityUtils';

export function HealthAdvisory({ airQuality, aqiScale }) {
  const rawValue =
    aqiScale === 'eu' ? airQuality?.current?.european_aqi : airQuality?.current?.us_aqi;
  const info = getAQIInfo(rawValue, aqiScale);

  const isHigh = info.severityLevel >= 3;

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      aria-labelledby="health-advisory-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="health-advisory-heading" className="text-base font-bold text-slate-900">
              Health &amp; Exposure Advisory
            </h2>
            <p className="text-xs text-slate-500">
              Practical environmental precautions based on {info.scaleLabel}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
          Informational Only • Not Medical Advice
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
            <Users className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Families &amp; Sensitive Groups</span>
          </div>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
            {isHigh
              ? 'Children, older adults, and people with respiratory or cardiovascular sensitivities should limit prolonged outdoor exertion and stay in cleaner indoor spaces.'
              : 'Conditions are generally manageable for families, though anyone experiencing discomfort should pause strenuous outdoor activity.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
            <Wind className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>Outdoor Exercise &amp; Commute</span>
          </div>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
            {info.severityLevel >= 4
              ? 'Avoid vigorous outdoor running or sports. Move workouts indoors and prefer enclosed public transit over walking along congested roads.'
              : info.severityLevel === 3
                ? 'Reduce intensity and duration of outdoor workouts. Choose park paths or quiet side streets away from vehicle exhaust.'
                : 'Normal outdoor walks, jogging, and cycling are appropriate. Prefer green corridors away from heavy traffic.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
            <AlertCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>Official Guidance Notice</span>
          </div>
          <p className="mt-2 text-sm text-slate-700 leading-relaxed">
            Air quality readings indicate ambient outdoor conditions and cannot diagnose health
            conditions. Always follow local public health advisories during smog alerts.
          </p>
        </div>
      </div>
    </section>
  );
}
