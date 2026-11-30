import React, { useState, useRef, useEffect } from 'react';
import { Search, MapPin, Navigation, RefreshCw, Loader2, X, AlertCircle } from 'lucide-react';
import { searchLocations, PRESET_CITIES, formatLocationLabel } from '../services/geocodingService';

export function Header({
  location,
  onSelectLocation,
  onUseCurrentLocation,
  gpsLoading,
  gpsError,
  gpsNotice,
  onRefresh,
  aqLoading,
  aqiScale,
  onChangeScale,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const executeSearch = async (text) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setHasSearched(false);
      setSearchError('');
      return;
    }

    setSearching(true);
    setSearchError('');
    setDropdownOpen(true);
    try {
      const items = await searchLocations(trimmed);
      setResults(items);
      setHasSearched(true);
    } catch (err) {
      setSearchError(err.message || 'Failed to search locations.');
      setResults([]);
      setHasSearched(true);
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleSelect = (item, restoreFocus = false) => {
    onSelectLocation(item);
    setDropdownOpen(false);
    setQuery('');
    setResults([]);
    setHasSearched(false);
    if (restoreFocus) {
      searchInputRef.current?.focus();
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 px-4 py-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Active Location Display */}
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                  {formatLocationLabel(location)}
                </h1>
                {location?.isGps && (
                  <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800 border border-teal-200">
                    GPS
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {location
                  ? `Coordinates: ${location.latitude.toFixed(3)}°, ${location.longitude.toFixed(3)}°`
                  : 'Search for a city or use your current location'}
              </p>
            </div>
          </div>

          {/* Search & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full xl:w-auto">
            <div ref={containerRef} className="relative flex-1 sm:w-80">
              <form onSubmit={handleSubmit} className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  role="combobox"
                  aria-expanded={dropdownOpen}
                  aria-controls="city-search-listbox"
                  aria-autocomplete="list"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (!e.target.value.trim()) {
                      setResults([]);
                      setHasSearched(false);
                      setSearchError('');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setDropdownOpen(false);
                    }
                  }}
                  onFocus={() => {
                    if (results.length > 0 || hasSearched || searchError) setDropdownOpen(true);
                  }}
                  placeholder="Search city (e.g., Delhi, London, Tokyo)..."
                  aria-label="Search for a city"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-20 text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setResults([]);
                      setHasSearched(false);
                      setDropdownOpen(false);
                    }}
                    aria-label="Clear search"
                    className="absolute right-16 p-1 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={searching || query.trim().length < 2}
                  className="absolute right-1.5 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 transition"
                >
                  {searching ? '...' : 'Go'}
                </button>
              </form>

              {dropdownOpen && (
                <div
                  id="city-search-listbox"
                  className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-lg z-50 max-h-72 overflow-y-auto custom-scrollbar"
                  role="listbox"
                  aria-label="City search results"
                >
                  {searching && (
                    <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                      Searching cities...
                    </div>
                  )}

                  {!searching && searchError && (
                    <div className="flex items-center gap-2 px-4 py-3 text-sm text-red-700 bg-red-50">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{searchError}</span>
                    </div>
                  )}

                  {!searching && !searchError && hasSearched && results.length === 0 && (
                    <div className="px-4 py-3 text-sm text-slate-500">
                      No matching cities found for &ldquo;{query}&rdquo;. Try another spelling.
                    </div>
                  )}

                  {!searching &&
                    results.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleSelect(item, true)}
                        className="w-full text-left px-4 py-2.5 hover:bg-emerald-50 focus:bg-emerald-50 focus:outline-none border-b border-slate-100 last:border-b-0 transition"
                      >
                        <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                          <span>{[item.admin1, item.country].filter(Boolean).join(', ')}</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                          </span>
                        </div>
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onUseCurrentLocation}
                disabled={gpsLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60 transition"
              >
                {gpsLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                ) : (
                  <Navigation className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                )}
                <span>Use My Location</span>
              </button>

              <button
                type="button"
                onClick={onRefresh}
                disabled={aqLoading}
                aria-label="Refresh air quality data"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60 transition"
              >
                <RefreshCw
                  className={`h-4 w-4 text-slate-600 ${aqLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>

              {/* AQI Scale Toggle */}
              <div
                className="inline-flex rounded-xl border border-slate-300 bg-slate-100 p-0.5"
                role="group"
                aria-label="Select AQI Standard"
              >
                <button
                  type="button"
                  onClick={() => onChangeScale('us')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    aqiScale === 'us'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  US AQI
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScale('eu')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    aqiScale === 'eu'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  EU AQI
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Cities & GPS Error Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 mr-1">Quick cities:</span>
            {PRESET_CITIES.map((city) => {
              const selected =
                location &&
                Math.abs(location.latitude - city.latitude) < 0.01 &&
                Math.abs(location.longitude - city.longitude) < 0.01;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelect(city)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    selected
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>

          {gpsNotice && !gpsError && (
            <p className="text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-2.5 py-1">
              {gpsNotice}
            </p>
          )}

          {gpsError && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
              <span>{gpsError}</span>
              <button
                type="button"
                onClick={onUseCurrentLocation}
                disabled={gpsLoading}
                className="font-semibold underline hover:text-amber-950 disabled:opacity-50"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => searchInputRef.current?.focus()}
                className="font-semibold underline hover:text-amber-950"
              >
                Search City
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
