import React from 'react';
import { Gauge } from 'lucide-react';
import {
  POLLUTANT_META,
  getPollutantStatus,
  formatMeasurement,
} from '../utils/airQualityUtils';

export function PollutantCards({ airQuality }) {
  const current = airQuality?.current || {};
  const units = airQuality?.units || {};

  return (
    <section id="air-quality" aria-labelledby="pollutant-metrics-heading" className="scroll-mt-20">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Gauge className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="pollutant-metrics-heading" className="text-lg font-bold text-slate-900">
              Live Pollutant Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Measured ambient concentrations; unavailable sensors display N/A
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {POLLUTANT_META.map((meta) => {
          const val = current[meta.key];
          const unit = units[meta.key] || 'μg/m³';
          const status = getPollutantStatus(meta, val);

          return (
            <article
              key={meta.key}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{meta.name}</h3>
                    <p className="text-xs text-slate-500">{meta.fullName}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="mt-3 text-2xl font-extrabold text-slate-900">
                  {formatMeasurement(val, val !== null && val !== undefined ? unit : '')}
                </div>

                <div
                  className="mt-2.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={status.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${meta.name} relative level`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${status.barColor}`}
                    style={{ width: `${status.pct}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-600 leading-relaxed">{meta.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
