import React, { useState } from 'react';
import {
  Clock,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Info,
  Table2,
  BarChart3,
} from 'lucide-react';
import { getAQIInfo, formatTimestamp } from '../utils/airQualityUtils';

export function AQICard({ airQuality, aqiScale, locationName }) {
  const [showTable, setShowTable] = useState(false);
  const current = airQuality?.current;
  const rawValue = aqiScale === 'eu' ? current?.european_aqi : current?.us_aqi;
  const info = getAQIInfo(rawValue, aqiScale);

  const percentage =
    info.value !== null
      ? Math.min(100, Math.max(4, Math.round((info.value / info.maxGauge) * 100)))
      : 0;

  // Semi-circle arc math
  const radius = 74;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const hourlyBars = (airQuality?.hourly || []).slice(0, 12);
  const maxBarVal = Math.max(
    ...hourlyBars.map((h) => (aqiScale === 'eu' ? h.european_aqi : h.us_aqi) || 0),
    aqiScale === 'eu' ? 60 : 150
  );

  const StatusIcon =
    info.severityLevel <= 1 ? CheckCircle2 : info.severityLevel <= 3 ? AlertTriangle : ShieldAlert;

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      aria-labelledby="aqi-overview-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="aqi-overview-heading" className="text-base font-bold text-slate-900">
              Air Quality Overview
            </h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
              {info.scaleLabel}
            </span>
            {airQuality?.isDemo && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 border border-amber-300">
                DEMO DATA
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Updated: {formatTimestamp(airQuality?.updatedAt, airQuality?.timezone)}</span>
          </p>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Info className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          <span>
            Source: {airQuality?.isDemo ? 'Simulated Demo Snapshot' : 'Open-Meteo Air Quality'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Visual Semi-Circular Gauge */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-slate-50 to-white border border-slate-100 p-5">
          <div className="relative w-52 h-32 flex items-end justify-center">
            <svg
              viewBox="0 0 180 100"
              className="w-full h-full overflow-visible"
              role="img"
              aria-label={`${info.scaleLabel} gauge showing ${info.value ?? 'unavailable'} (${info.label})`}
            >
              <path
                d="M 16 90 A 74 74 0 0 1 164 90"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 16 90 A 74 74 0 0 1 164 90"
                fill="none"
                stroke={info.ringColor}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute bottom-1 text-center">
              <div className="text-4xl font-extrabold tracking-tight text-slate-900">
                {info.value !== null ? info.value : 'N/A'}
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {info.scaleLabel}
              </div>
            </div>
          </div>

          <div
            className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold shadow-sm ${info.badgeClass}`}
          >
            <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{info.label}</span>
          </div>

          {/* Both scales shown transparently when available */}
          <div className="mt-4 w-full grid grid-cols-2 gap-2 text-center border-t border-slate-100 pt-3">
            <div className="rounded-lg bg-slate-50 px-2 py-1.5">
              <div className="text-[10px] uppercase font-semibold text-slate-400">US AQI</div>
              <div className="text-sm font-bold text-slate-800">
                {current?.us_aqi !== null && current?.us_aqi !== undefined
                  ? Math.round(current.us_aqi)
                  : 'N/A'}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-1.5">
              <div className="text-[10px] uppercase font-semibold text-slate-400">European AQI</div>
              <div className="text-sm font-bold text-slate-800">
                {current?.european_aqi !== null && current?.european_aqi !== undefined
                  ? Math.round(current.european_aqi)
                  : 'N/A'}
              </div>
            </div>
          </div>
        </div>

        {/* Status Summary & 12-Hour Forecast Trend */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className={`rounded-xl border p-4 ${info.bgClass}`}>
            <div className="flex items-start gap-2.5">
              <StatusIcon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold">
                  Current Status in {locationName}: {info.label}
                </h3>
                <p className="mt-1 text-sm leading-relaxed opacity-95">{info.advisory}</p>
              </div>
            </div>
          </div>

          {/* Hourly Forecast Mini Bar Chart + Accessible Table Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Next 12-Hour {info.scaleLabel} Forecast
              </h3>
              {hourlyBars.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowTable((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  {showTable ? (
                    <>
                      <BarChart3 className="h-3 w-3" aria-hidden="true" />
                      <span>Chart View</span>
                    </>
                  ) : (
                    <>
                      <Table2 className="h-3 w-3" aria-hidden="true" />
                      <span>Data Table</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {hourlyBars.length > 0 ? (
              showTable ? (
                <div className="overflow-x-auto max-h-40 custom-scrollbar">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-3 font-semibold">Hour</th>
                        <th className="py-1.5 pr-3 font-semibold">{info.scaleLabel}</th>
                        <th className="py-1.5 pr-3 font-semibold">PM2.5</th>
                        <th className="py-1.5 font-semibold">Category</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hourlyBars.map((bar, idx) => {
                        const val = aqiScale === 'eu' ? bar.european_aqi : bar.us_aqi;
                        const barInfo = getAQIInfo(val, aqiScale);
                        const hourLabel = bar.time?.slice(11, 16) || `+${idx}h`;
                        return (
                          <tr
                            key={`${bar.time}-${idx}`}
                            className="border-b border-slate-100 last:border-b-0"
                          >
                            <td className="py-1 pr-3 font-mono text-slate-700">{hourLabel}</td>
                            <td className="py-1 pr-3 font-bold text-slate-900">
                              {val !== null && val !== undefined ? Math.round(val) : 'N/A'}
                            </td>
                            <td className="py-1 pr-3 text-slate-700">
                              {bar.pm2_5 !== null && bar.pm2_5 !== undefined
                                ? `${bar.pm2_5} µg/m³`
                                : 'N/A'}
                            </td>
                            <td className="py-1 text-slate-700">{barInfo.shortLabel}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-1.5 items-end h-24 pt-2">
                  {hourlyBars.map((bar, idx) => {
                    const val = aqiScale === 'eu' ? bar.european_aqi : bar.us_aqi;
                    const barInfo = getAQIInfo(val, aqiScale);
                    const heightPct =
                      val !== null && val !== undefined
                        ? Math.max(12, Math.round((val / maxBarVal) * 100))
                        : 8;
                    const hourLabel = bar.time?.slice(11, 13) || `+${idx}h`;
                    return (
                      <div
                        key={`${bar.time}-${idx}`}
                        className="flex flex-col items-center justify-end h-full group"
                        title={`${hourLabel}:00 — ${info.scaleLabel}: ${val ?? 'N/A'} (${barInfo.label})`}
                      >
                        <span className="text-[10px] font-semibold text-slate-600 mb-1 opacity-80 group-hover:opacity-100">
                          {val !== null && val !== undefined ? Math.round(val) : '–'}
                        </span>
                        <div
                          className="w-full rounded-t-md transition-all duration-300"
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: barInfo.ringColor,
                          }}
                        />
                        <span className="text-[10px] text-slate-500 mt-1">{hourLabel}</span>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                Hourly forecast data is currently unavailable.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
