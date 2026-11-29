import React from 'react';
import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';

export function ErrorState({
  title = 'Unable to load air quality data',
  message,
  onRetry,
  onUseDemo,
}) {
  return (
    <div
      className="rounded-2xl border border-red-200 bg-red-50/70 p-6 shadow-sm"
      role="alert"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-red-900">{title}</h3>
            <p className="mt-1 text-sm text-red-800/90">
              {message || 'A network or API error occurred while fetching live measurements.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry Live Data
            </button>
          )}
          {onUseDemo && (
            <button
              type="button"
              onClick={onUseDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition"
            >
              <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Load Demo Snapshot
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
