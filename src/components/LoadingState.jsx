import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingState({ title = 'Loading live environmental data...', subtitle }) {
  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center justify-center text-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <p className="text-base font-semibold text-slate-800">{title}</p>
        {subtitle && <p className="text-sm text-slate-500 max-w-md">{subtitle}</p>}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-20 rounded-xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
