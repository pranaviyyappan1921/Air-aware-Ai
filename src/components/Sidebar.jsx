import React, { useState } from 'react';
import {
  Wind,
  LayoutDashboard,
  Activity,
  Sparkles,
  Home,
  CalendarCheck,
  MessageSquare,
  Leaf,
  Menu,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'air-quality', label: 'Air Quality', icon: Activity },
  { id: 'ai-advisor', label: 'AI Advisor', icon: Sparkles },
  { id: 'indoor-protection', label: 'Indoor Protection', icon: Home },
  { id: 'daily-planner', label: 'Daily Planner', icon: CalendarCheck },
  { id: 'ai-assistant', label: 'AI Assistant', icon: MessageSquare },
];

export function Sidebar({ activeSection, onNavigate, aiMode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 z-30"
        aria-label="Primary Sidebar Navigation"
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
            <Wind className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">AirAware AI</span>
            <span className="block text-[11px] font-medium text-emerald-400">
              Breathe Smarter. Live Healthier.
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5 overflow-y-auto" aria-label="Dashboard Sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-400 ${
                  isActive
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="rounded-xl bg-slate-800/80 p-3 border border-slate-700/80">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Engine Status</span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {aiMode === 'gemini'
                ? 'Live Google Gemini connected'
                : 'Demo Mode (Rule-Based Guidance)'}
            </p>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Built for Hack2Skill PromptWars Challenge 6 • Urban Air Quality Assistant
          </p>
        </div>
      </aside>

      {/* Mobile Top Bar & Slide-down Menu */}
      <div className="lg:hidden sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <Wind className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-sm font-bold leading-tight">AirAware AI</span>
              <span className="block text-[10px] text-emerald-400">
                Breathe Smarter. Live Healthier.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav
            className="border-t border-slate-800 bg-slate-900 px-3 py-3 grid grid-cols-2 gap-1.5"
            aria-label="Mobile Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </>
  );
}
