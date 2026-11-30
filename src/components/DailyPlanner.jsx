import React, { useState } from 'react';
import {
  CalendarCheck,
  Sunrise,
  Sun,
  Sunset,
  CheckCircle2,
  Circle,
  ArrowRightLeft,
} from 'lucide-react';

const PERIODS = [
  {
    key: 'morning',
    label: 'Morning',
    icon: Sunrise,
    accent: 'text-amber-600 bg-amber-50 border-amber-200',
  },
  {
    key: 'afternoon',
    label: 'Afternoon',
    icon: Sun,
    accent: 'text-teal-700 bg-teal-50 border-teal-200',
  },
  {
    key: 'evening',
    label: 'Evening',
    icon: Sunset,
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  },
];

export function DailyPlanner({ routine, mode }) {
  const [completed, setCompleted] = useState({});

  const toggleStep = (key) => {
    setCompleted((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!routine) {
    return null;
  }

  return (
    <section
      id="daily-planner"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      aria-labelledby="daily-planner-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="daily-planner-heading" className="text-lg font-bold text-slate-900">
              Sustainable Daily Routine Planner
            </h2>
            <p className="text-xs text-slate-500">
              Low-emission, exposure-aware schedule for morning, afternoon, and evening
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            mode === 'gemini' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
          }`}
        >
          {mode === 'gemini' ? 'AI-Tailored Plan' : 'Demo Mode Plan'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {PERIODS.map((period) => {
          const Icon = period.icon;
          const items = Array.isArray(routine[period.key]) ? routine[period.key] : [];

          return (
            <div
              key={period.key}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${period.accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{period.label}</h3>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No routine items available for this period.
                </p>
              ) : (
                <div className="space-y-3">
                  {items.map((item, idx) => {
                    const itemKey = `${period.key}-${idx}`;
                    const isDone = Boolean(completed[itemKey]);

                    return (
                      <article
                        key={itemKey}
                        className={`rounded-xl border bg-white p-3.5 shadow-xs transition ${
                          isDone ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleStep(itemKey)}
                            className="flex items-start gap-2 text-left group"
                            aria-pressed={isDone}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                            ) : (
                              <Circle className="h-4 w-4 shrink-0 mt-0.5 text-slate-400 group-hover:text-emerald-600" />
                            )}
                            <span
                              className={`text-sm font-semibold ${
                                isDone ? 'line-through text-slate-500' : 'text-slate-900'
                              }`}
                            >
                              {item.activity}
                            </span>
                          </button>
                          {item.period && (
                            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {item.period}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                          <span className="font-semibold text-slate-700">Why: </span>
                          {item.reason}
                        </p>
                        <p className="mt-1 text-xs text-emerald-800 leading-relaxed">
                          <span className="font-semibold">Benefit: </span>
                          {item.benefit}
                        </p>
                        {item.alternative && (
                          <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 border border-slate-100">
                            <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 mt-0.5 text-teal-600" />
                            <span>
                              <strong>Alternative:</strong> {item.alternative}
                            </span>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
