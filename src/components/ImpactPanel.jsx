import React, { useState } from 'react';
import { Globe2, Bus, PowerOff, Flame, Clock, Repeat, Calculator } from 'lucide-react';

const IMPACT_CARDS = [
  {
    title: 'Sustainable Transportation',
    icon: Bus,
    type: 'General Environmental Explanation',
    body: 'Replacing solo motor-vehicle trips with metro, rail, bus, or carpooling reduces per-passenger tailpipe exhaust—specifically nitrogen oxides (NO₂), carbon monoxide, and fine combustion particles along busy street corridors.',
  },
  {
    title: 'Reduced Vehicle Idling',
    icon: PowerOff,
    type: 'General Environmental Explanation',
    body: 'Turning off a parked engine while waiting at school gates, shops, or driveways prevents concentrated exhaust plumes from pooling at breathing height where pedestrians and children walk.',
  },
  {
    title: 'Indoor Smoke Prevention',
    icon: Flame,
    type: 'General Environmental Explanation',
    body: 'Using kitchen exhaust ventilation, covering cooking pans, and avoiding indoor incense, candles, or solid-fuel burning cuts preventable indoor PM2.5 sources directly inside the home.',
  },
  {
    title: 'Smart Outdoor Activity Timing',
    icon: Clock,
    type: 'Exposure Reduction Mechanism',
    body: 'Winter temperature inversions often trap pollution close to the ground in early morning and late evening. Checking hourly AQI trends before exercising helps avoid peak exposure hours.',
  },
  {
    title: 'Consistent Sustainable Habits',
    icon: Repeat,
    type: 'Community Impact',
    body: 'Trip-chaining errands, sharing rides, and choosing low-emission transit compound across neighborhoods—lowering peak-hour traffic congestion and improving shared urban air quality.',
  },
];

export function ImpactPanel() {
  const [commuteDays, setCommuteDays] = useState(3);
  const [roundTripKm, setRoundTripKm] = useState(12);

  // Clearly labeled illustrative calculation:
  // Assumption: replacing solo passenger car trips (~0.17 kg CO2e/km) with public transit/cycling/walking
  // reduces tailpipe CO2e by an illustrative ~0.12 kg/km net difference (varies widely by vehicle & grid).
  const weeklySoloKmAvoided = commuteDays * roundTripKm;
  const illustrativeWeeklyKg = (weeklySoloKmAvoided * 0.12).toFixed(1);

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
      aria-labelledby="impact-panel-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Globe2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="impact-panel-heading" className="text-lg font-bold text-slate-900">
              Environmental Impact &amp; Why Choices Matter
            </h2>
            <p className="text-xs text-slate-500">
              Clear distinction between general environmental mechanisms and illustrative estimates
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {IMPACT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{card.body}</p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-200/70">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {card.type}
                </span>
              </div>
            </article>
          );
        })}

        {/* Transparent Illustrative Estimator */}
        <article className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50/80 to-emerald-50/70 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900">Commute Switch Estimator</h3>
              </div>
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white">
                ILLUSTRATIVE
              </span>
            </div>

            <div className="space-y-3 mt-3">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                  <label htmlFor="commute-days-range">Days switched to transit/walk/cycle</label>
                  <span className="font-bold text-teal-800">{commuteDays} days/wk</span>
                </div>
                <input
                  id="commute-days-range"
                  type="range"
                  min={1}
                  max={7}
                  value={commuteDays}
                  onChange={(e) => setCommuteDays(Number(e.target.value))}
                  className="w-full accent-emerald-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                  <label htmlFor="commute-km-range">Round-trip distance avoided</label>
                  <span className="font-bold text-teal-800">{roundTripKm} km/day</span>
                </div>
                <input
                  id="commute-km-range"
                  type="range"
                  min={2}
                  max={40}
                  step={2}
                  value={roundTripKm}
                  onChange={(e) => setRoundTripKm(Number(e.target.value))}
                  className="w-full accent-emerald-700"
                />
              </div>
            </div>

            <div className="mt-3 rounded-lg bg-white/90 border border-teal-100 p-3 text-center">
              <div className="text-xs text-slate-600">
                Illustrative solo driving avoided: <strong>{weeklySoloKmAvoided} km/week</strong>
              </div>
              <div className="text-base font-extrabold text-emerald-800 mt-0.5">
                ~{illustrativeWeeklyKg} kg CO₂e/week estimated reduction
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-600 leading-snug">
            <strong>Illustrative calculation only</strong> (assumes ~0.12 kg CO₂e/km net difference
            between solo fuel car and shared/active travel; not a measured figure).
          </p>
        </article>
      </div>
    </section>
  );
}
