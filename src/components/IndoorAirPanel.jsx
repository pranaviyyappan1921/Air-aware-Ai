import React, { useState } from 'react';
import {
  Home,
  Flame,
  Wind,
  Filter,
  Sparkles,
  AlertTriangle,
  CheckSquare,
  Square,
} from 'lucide-react';
import { getAQIInfo } from '../utils/airQualityUtils';

const INITIAL_CHECKLIST = [
  { id: 'hood', label: 'Run kitchen exhaust or cover pots while cooking', done: false },
  { id: 'mop', label: 'Use a damp mop or cloth instead of dry sweeping', done: false },
  { id: 'smoke', label: 'Keep home free of incense, candles, and tobacco smoke', done: false },
  { id: 'windows', label: 'Time window ventilation to cleaner outdoor hours', done: false },
  { id: 'filter', label: 'Check or run clean-air filtration in main living area', done: false },
];

export function IndoorAirPanel({ airQuality, aqiScale }) {
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);

  const rawValue =
    aqiScale === 'eu' ? airQuality?.current?.european_aqi : airQuality?.current?.us_aqi;
  const info = getAQIInfo(rawValue, aqiScale);
  const isOutdoorPolluted = info.severityLevel >= 3;

  const toggleItem = (id) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const completedCount = checklist.filter((c) => c.done).length;

  const cards = [
    {
      title: 'Ventilation Timing',
      icon: Wind,
      badge: isOutdoorPolluted ? 'Seal Peak Smog Out' : 'Cross-Ventilation Window',
      badgeClass: isOutdoorPolluted
        ? 'bg-orange-100 text-orange-800'
        : 'bg-emerald-100 text-emerald-800',
      points: isOutdoorPolluted
        ? [
            `Outdoor ${info.scaleLabel} is currently ${info.value ?? 'elevated'} (${info.label}). Keep exterior windows and doors closed during heavy smog hours.`,
            'Wait for a cleaner midday window before briefly airing out rooms.',
            'Use bathroom and kitchen exhaust fans while cooking or showering, then switch off.',
          ]
        : [
            `Outdoor ${info.scaleLabel} is currently ${info.value ?? 'favorable'} (${info.label}). Opening opposite windows for 15–20 minutes can help refresh stale indoor air.`,
            'Close windows again before evening traffic or winter cooling traps pollutants near street level.',
          ],
    },
    {
      title: 'Cooking & Kitchen Smoke',
      icon: Flame,
      badge: 'Source Control',
      badgeClass: 'bg-teal-100 text-teal-800',
      points: [
        'Always turn on an externally vented range hood before heating oil or high-heat cooking.',
        'Use pan lids and moderate heat to reduce grease aerosols and fine particle spikes.',
        'Avoid burning unnecessary fuels, charcoal, or open flames indoors.',
      ],
    },
    {
      title: 'Dust & Cleaning Habits',
      icon: Sparkles,
      badge: 'Low-Resuspension',
      badgeClass: 'bg-emerald-100 text-emerald-800',
      points: [
        'Damp-mop hard floors and wipe shelves with a wet microfiber cloth instead of dry sweeping.',
        'Avoid shaking out rugs or using feather dusters indoors, which resuspends settled PM10.',
        'Place welcome mats at entryways and leave outdoor shoes near the door.',
      ],
    },
    {
      title: 'Practical Air Filtration',
      icon: Filter,
      badge: 'Particle Reduction',
      badgeClass: 'bg-slate-100 text-slate-700',
      points: [
        'A portable purifier with a true HEPA filter sized for your room can help reduce fine airborne particles when windows stay closed.',
        'Keep doors to the purified room shut and inspect pre-filters regularly for dust buildup.',
        'Avoid ozone-generating "ionizer" devices, which can create irritating byproducts indoors.',
      ],
    },
    {
      title: 'Household Pollution Sources',
      icon: AlertTriangle,
      badge: 'Prevention',
      badgeClass: 'bg-amber-100 text-amber-900',
      points: [
        'Skip scented candles, incense sticks, and mosquito coils during high-smog days.',
        'Choose fragrance-free or low-VOC liquid cleaners rather than aerosol sprays.',
        'Maintain a strictly smoke-free indoor environment at all times.',
      ],
    },
  ];

  return (
    <section
      id="indoor-protection"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      aria-labelledby="indoor-protection-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
            <Home className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="indoor-protection-heading" className="text-lg font-bold text-slate-900">
              Indoor Air Protection
            </h2>
            <p className="text-xs text-slate-500">
              Practical home habits dynamically adapted to current outdoor air conditions
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold border ${
            isOutdoorPolluted
              ? 'bg-orange-50 text-orange-900 border-orange-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {isOutdoorPolluted
            ? 'Mode: High Outdoor Pollution Shield'
            : 'Mode: Balanced Fresh-Air Routine'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${card.badgeClass}`}
                  >
                    {card.badge}
                  </span>
                </div>
                <ul className="space-y-2">
                  {card.points.map((pt, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-relaxed"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}

        {/* Interactive Home Checklist */}
        <article className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-emerald-950">Home Clean-Air Checklist</h3>
              <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                {completedCount}/{checklist.length}
              </span>
            </div>
            <div className="space-y-2">
              {checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className="w-full flex items-start gap-2.5 rounded-lg bg-white/90 px-3 py-2 text-left text-xs sm:text-sm border border-emerald-100 hover:border-emerald-300 transition"
                >
                  {item.done ? (
                    <CheckSquare
                      className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
                  )}
                  <span className={item.done ? 'line-through text-slate-400' : 'text-slate-800'}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[11px] text-emerald-900/80">
            Track today&apos;s indoor source-control habits for your household.
          </p>
        </article>
      </div>
    </section>
  );
}
