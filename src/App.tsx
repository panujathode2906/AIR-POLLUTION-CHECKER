import { Download, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ForecastSimulator } from './components/ForecastSimulator.tsx';
import { HealthAdviceSection } from './components/HealthAdviceSection.tsx';
import { MonitorSection } from './components/MonitorSection.tsx';
import { PollutantBreakdown } from './components/PollutantBreakdown.tsx';
import { SecurityMethodologySection } from './components/SecurityMethodologySection.tsx';
import { SkylineHazeStage } from './components/SkylineHazeStage.tsx';
import { CITY_SNAPSHOTS, POLLUTANT_METADATA } from './data/cities.ts';
import type {
  CitySnapshot,
  CoreCityId,
  GeocodeResult,
  SecurityStatusInfo,
} from './types/airQuality.ts';
import { computeCityNaqi, getNaqiBand } from './utils/naqi.ts';

export default function App() {
  const [activeCity, setActiveCity] = useState<CitySnapshot>(CITY_SNAPSHOTS[0]);
  const [selectedCoreId, setSelectedCoreId] = useState<CoreCityId>('lonavla');
  const [loadingCity, setLoadingCity] = useState<boolean>(false);
  const [feedNotice, setFeedNotice] = useState<string | null>(null);

  // Location picker state
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searching, setSearching] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Verified server security status
  const [securityStatus, setSecurityStatus] = useState<SecurityStatusInfo | null>(null);
  const [downloadingZip, setDownloadingZip] = useState<boolean>(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      let res = await fetch('/api/download-zip');
      if (!res.ok) {
        res = await fetch('/airaware-website.zip');
      }
      if (!res.ok) {
        throw new Error('Archive unavailable');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'airaware-website.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFeedNotice('Downloaded airaware-website.zip.');
    } catch {
      setFeedNotice('Could not download airaware-website.zip. Please try again.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const loadCoreCity = useCallback(async (cityId: CoreCityId) => {
    const fallback = CITY_SNAPSHOTS.find((c) => c.id === cityId) ?? CITY_SNAPSHOTS[0];
    setSelectedCoreId(cityId);
    setActiveCity(fallback);
    setLoadingCity(true);
    setFeedNotice(null);

    try {
      const res = await fetch(`/api/air-quality?cityId=${encodeURIComponent(cityId)}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { city?: CitySnapshot };
      if (data.city) {
        setActiveCity(data.city);
        if (data.city.dataSource === 'snapshot') {
          setFeedNotice('Using curated sample snapshot while live sensor network is unreachable.');
        }
      }
    } catch {
      setActiveCity(fallback);
      setFeedNotice('Using curated sample snapshot while live sensor network is unreachable.');
    } finally {
      setLoadingCity(false);
    }
  }, []);

  const loadCustomLocation = useCallback(async (loc: GeocodeResult) => {
    setLoadingCity(true);
    setFeedNotice(null);
    setSearchError(null);

    try {
      const params = new URLSearchParams({
        lat: String(loc.lat),
        lon: String(loc.lon),
        name: loc.name,
        state: loc.state,
      });
      const res = await fetch(`/api/air-quality?${params.toString()}`);
      const data = (await res.json()) as { city?: CitySnapshot; error?: string };
      if (!res.ok || !data.city) {
        setFeedNotice(
          data.error || 'Could not load live atmospheric readings for that location.'
        );
        return;
      }
      setActiveCity(data.city);
      setSearchOpen(false);
    } catch {
      setFeedNotice('Network unavailable for custom location lookup. Built-in city snapshots remain ready.');
    } finally {
      setLoadingCity(false);
    }
  }, []);

  const handleGeocodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchError('Enter at least 2 characters for a city or town.');
      return;
    }

    setSearching(true);
    setSearchError(null);
    setSearchResults([]);

    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: GeocodeResult[]; error?: string };
      if (!res.ok) {
        setSearchError(data.error || 'Search could not be completed.');
        return;
      }
      const list = data.results || [];
      setSearchResults(list);
      if (list.length === 0) {
        setSearchError('No matching locations found. Try another Indian city name.');
      }
    } catch {
      setSearchError('Location search requires live network access.');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    loadCoreCity('lonavla');

    fetch('/api/security-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SecurityStatusInfo | null) => {
        if (data) setSecurityStatus(data);
      })
      .catch(() => {
        // Non-blocking fallback handled in SecurityMethodologySection
      });
  }, [loadCoreCity]);

  const handleOpenLocationPicker = () => {
    setSearchOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => searchInputRef.current?.focus(), 180);
  };

  const naqi = useMemo(
    () => computeCityNaqi(activeCity.concentrations),
    [activeCity.concentrations]
  );
  const band = useMemo(() => getNaqiBand(naqi.aqi), [naqi.aqi]);
  const prominentMeta = POLLUTANT_METADATA[naqi.prominentPollutant];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-zone contract */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#understand"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AirAware
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Primary navigation"
          >
            <a
              href="#understand"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Understand
            </a>
            <a
              href="#monitor"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Monitor
            </a>
            <a
              href="#health"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Health Advice
            </a>
            <a
              href="#predict"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Predict
            </a>
            <a
              href="#security"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Security
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenLocationPicker}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Check Location
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
        {/* SECTION 1: UNDERSTAND */}
        <section id="understand" className="space-y-8">
          {/* Workspace City & Location Picker Bar */}
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Six Indian Cities Switcher */}
              <div
                className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg self-start"
                role="group"
                aria-label="Select Indian city"
              >
                {CITY_SNAPSHOTS.map((city) => {
                  const isActive = activeCity.id === city.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => loadCoreCity(city.id as CoreCityId)}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {city.name}
                    </button>
                  );
                })}
              </div>

              {/* Search Toggle & Refresh */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((prev) => !prev);
                    setTimeout(() => searchInputRef.current?.focus(), 100);
                  }}
                  aria-expanded={searchOpen}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <span>{searchOpen ? 'Close picker' : 'Search any city'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (activeCity.id === 'custom') {
                      loadCustomLocation({
                        name: activeCity.name,
                        state: activeCity.state,
                        country: 'India',
                        lat: activeCity.lat,
                        lon: activeCity.lon,
                      });
                    } else {
                      loadCoreCity(selectedCoreId);
                    }
                  }}
                  disabled={loadingCity}
                  aria-label="Refresh city reading"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingCity ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={downloadingZip}
                  aria-label="Download AirAware website ZIP archive"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingZip ? 'Preparing...' : 'Download ZIP'}</span>
                </button>
              </div>
            </div>

            {/* Expandable Custom Location Search Panel */}
            {searchOpen && (
              <div className="border border-slate-200 rounded-xl bg-white p-4 sm:p-5 space-y-3">
                <form onSubmit={handleGeocodeSearch} className="flex flex-col sm:flex-row gap-2.5">
                  <label htmlFor="city-search-input" className="sr-only">
                    Search city or town name
                  </label>
                  <input
                    id="city-search-input"
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search any city or town (e.g., Nashik, Jaipur, Kochi, Ahmedabad)"
                    maxLength={60}
                    className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-sky-600"
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="px-4 py-2 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {searching ? 'Searching...' : 'Find location'}
                  </button>
                </form>

                {searchError && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {searchError}
                  </p>
                )}

                {searchResults.length > 0 && (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                    {searchResults.map((loc) => (
                      <button
                        key={`${loc.name}-${loc.lat}-${loc.lon}`}
                        type="button"
                        onClick={() => loadCustomLocation(loc)}
                        className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div>
                          <span className="text-sm font-medium text-slate-900">{loc.name}</span>
                          <span className="ml-2 text-xs text-slate-500">
                            {loc.state}, {loc.country}
                          </span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                          {loc.lat.toFixed(2)}°, {loc.lon.toFixed(2)}°
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {feedNotice && (
              <p className="text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-lg px-3.5 py-2">
                {feedNotice}
              </p>
            )}
          </div>

          {/* 2-Column Hero Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Hero Telemetry Summary */}
            <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{activeCity.stationNote}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeCity.dataSource === 'live' ? 'Live station model' : 'Sample snapshot'}
                  </span>
                </div>

                <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                  {activeCity.name}, {activeCity.state}
                </h1>
                <p className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                  {activeCity.snapshotTime}
                </p>

                {/* Primary AQI Figure */}
                <div className="mt-7 flex items-end gap-5">
                  <div>
                    <div className="text-xs font-medium text-slate-500">India NAQI</div>
                    <div className="font-mono tabular-nums text-6xl font-bold tracking-tight text-slate-900 leading-none mt-1">
                      {naqi.aqi}
                    </div>
                  </div>

                  <div className="pb-1">
                    <div className={`text-base font-semibold ${band.textClass}`}>
                      {band.glyph} {band.category}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">
                      Main pollutant:{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {prominentMeta.symbol}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-sm text-slate-600 leading-relaxed">{band.summary}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
                {activeCity.skylineSummary}
              </div>
            </div>

            {/* Right Hero Skyline Haze Stage */}
            <div className="lg:col-span-7 flex">
              <SkylineHazeStage
                cityId={activeCity.id}
                cityName={activeCity.name}
                aqi={naqi.aqi}
                band={band}
                visibilityKm={activeCity.weather.visibilityKm}
              />
            </div>
          </div>

          {/* 4-Column Weather Strip below Hero Split */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-slate-200 rounded-xl bg-white px-5 py-4">
              <div className="text-xs text-slate-500">Temperature</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {activeCity.weather.tempC}
                <span className="ml-1 text-xs font-normal text-slate-500">°C</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl bg-white px-5 py-4">
              <div className="text-xs text-slate-500">Relative humidity</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {activeCity.weather.humidityPct}
                <span className="ml-1 text-xs font-normal text-slate-500">%</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl bg-white px-5 py-4">
              <div className="text-xs text-slate-500">Surface wind</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {activeCity.weather.windKmh}
                <span className="ml-1 text-xs font-normal text-slate-500">
                  km/h {activeCity.weather.windDirection}
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl bg-white px-5 py-4">
              <div className="text-xs text-slate-500">Sky &amp; visibility</div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {activeCity.weather.visibilityKm.toFixed(1)}
                <span className="ml-1 text-xs font-normal text-slate-500">km</span>
              </div>
              <div className="text-xs text-slate-500 truncate mt-0.5">
                {activeCity.weather.condition}
              </div>
            </div>
          </div>

          {/* Six Pollutants Breakdown */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  What is in the air
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Open any of the six measured pollutants to inspect its sources and health impact.
                </p>
              </div>
              <span className="text-xs text-slate-500">Click any row to expand</span>
            </div>

            <PollutantBreakdown subIndices={naqi.subIndices} />
          </div>
        </section>

        {/* SECTION 2: MONITOR */}
        <section id="monitor" className="space-y-6 pt-4 border-t border-slate-200">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Monitor: How India’s NAQI is scored
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Compare every pollutant’s sub-index across the six official CPCB bands and trace the
              past 24 hours of concentration changes.
            </p>
          </div>

          <MonitorSection
            cityName={activeCity.name}
            naqi={naqi}
            history24h={activeCity.history24h}
          />
        </section>

        {/* SECTION 3: HEALTH ADVICE */}
        <section id="health" className="space-y-6 pt-4 border-t border-slate-200">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Health advice &amp; mask guidance
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Guidance tightens automatically for children, older adults, cardiac or lung conditions,
              and people exerting themselves outdoors.
            </p>
          </div>

          <HealthAdviceSection
            aqi={naqi.aqi}
            category={naqi.category}
            prominentPollutant={naqi.prominentPollutant}
          />
        </section>

        {/* SECTION 4: PREDICT */}
        <section id="predict" className="space-y-6 pt-4 border-t border-slate-200">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Predict: 24-hour PM2.5 dispersion model
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Adjust wind speed, rainfall, and traffic or burning load to see how conditions shift
              hourly PM2.5 and reveal the cleanest two-hour window to step outside.
            </p>
          </div>

          <ForecastSimulator city={activeCity} />
        </section>

        {/* SECTION 5: SECURITY & METHODOLOGY */}
        <section id="security" className="space-y-6 pt-4 border-t border-slate-200">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Security safeguards &amp; data methodology
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Built with server-side request filtering, strict coordinate validation, browser security
              headers, and transparent CPCB NAQI equations.
            </p>
          </div>

          <SecurityMethodologySection securityStatus={securityStatus} />
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>AirAware · India NAQI Explorer &amp; 24-Hour Dispersion Teaching Model</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>Educational atmospheric model — verify official advisories via CPCB / SAFAR.</span>
            <a
              href="/api/download-zip"
              download="airaware-website.zip"
              className="font-medium text-sky-700 hover:text-sky-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Download website ZIP
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
