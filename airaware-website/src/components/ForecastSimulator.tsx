import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CitySnapshot } from '../types/airQuality.ts';
import { runForecastSimulation } from '../utils/forecastModel.ts';
import { getNaqiBand } from '../utils/naqi.ts';

interface ForecastSimulatorProps {
  city: CitySnapshot;
}

export function ForecastSimulator({ city }: ForecastSimulatorProps) {
  const [windKmh, setWindKmh] = useState(city.forecastBaseline.windKmh);
  const [rainMmHr, setRainMmHr] = useState(city.forecastBaseline.rainMmHr);
  const [trafficBurningPct, setTrafficBurningPct] = useState(
    city.forecastBaseline.trafficBurningPct
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    setWindKmh(city.forecastBaseline.windKmh);
    setRainMmHr(city.forecastBaseline.rainMmHr);
    setTrafficBurningPct(city.forecastBaseline.trafficBurningPct);
    setHoverIdx(null);
  }, [city]);

  const baselineSim = useMemo(
    () =>
      runForecastSimulation(city, {
        windKmh: city.forecastBaseline.windKmh,
        rainMmHr: city.forecastBaseline.rainMmHr,
        trafficBurningPct: city.forecastBaseline.trafficBurningPct,
      }),
    [city]
  );

  const sim = useMemo(
    () =>
      runForecastSimulation(city, {
        windKmh,
        rainMmHr,
        trafficBurningPct,
      }),
    [city, windKmh, rainMmHr, trafficBurningPct]
  );

  const isModified =
    windKmh !== city.forecastBaseline.windKmh ||
    rainMmHr !== city.forecastBaseline.rainMmHr ||
    trafficBurningPct !== city.forecastBaseline.trafficBurningPct;

  const handleReset = () => {
    setWindKmh(city.forecastBaseline.windKmh);
    setRainMmHr(city.forecastBaseline.rainMmHr);
    setTrafficBurningPct(city.forecastBaseline.trafficBurningPct);
  };

  const bestBand = getNaqiBand(
    sim.points[sim.bestWindow.startIndex]?.subIndex ?? 50
  );
  const projectedBand = getNaqiBand(
    Math.round(
      sim.points.reduce((acc, p) => acc + p.subIndex, 0) / sim.points.length
    )
  );

  // Chart math
  const allVals = [
    ...sim.points.map((p) => p.pm25),
    ...baselineSim.points.map((p) => p.pm25),
    75,
  ];
  const maxY = Math.max(90, Math.ceil(Math.max(...allVals) / 25) * 25);
  const chartW = 700;
  const chartH = 260;
  const padL = 44;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, sim.points.length - 1)) * plotW;
  const getY = (val: number) =>
    padT + plotH - (Math.min(maxY, Math.max(0, val)) / maxY) * plotH;

  const simPath = sim.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.pm25).toFixed(1)}`)
    .join(' ');
  const basePath = baselineSim.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.pm25).toFixed(1)}`)
    .join(' ');

  const bestX1 = getX(sim.bestWindow.startIndex);
  const bestX2 = getX(sim.bestWindow.endIndex);
  const limitY = getY(60);
  const activeHover = hoverIdx !== null && sim.points[hoverIdx] ? hoverIdx : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Controls & Best Window Callout */}
      <div className="lg:col-span-4 space-y-6 border border-slate-200 rounded-xl bg-white p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900">Dispersion Controls</h3>
          <button
            type="button"
            onClick={handleReset}
            disabled={!isModified}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="space-y-5">
          {/* Wind slider */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label htmlFor="slider-wind" className="text-sm font-medium text-slate-800">
                Wind speed
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {windKmh} <span className="text-xs font-normal text-slate-500">km/h</span>
              </span>
            </div>
            <input
              id="slider-wind"
              type="range"
              min={2}
              max={35}
              step={1}
              value={windKmh}
              onChange={(e) => setWindKmh(Number(e.target.value))}
              className="w-full air-slider"
            />
            <p className="mt-1 text-xs text-slate-500">
              Stronger winds mix and dilute surface smoke; calm air traps particles.
            </p>
          </div>

          {/* Rain slider */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label htmlFor="slider-rain" className="text-sm font-medium text-slate-800">
                Rainfall intensity
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {rainMmHr.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">mm/hr</span>
              </span>
            </div>
            <input
              id="slider-rain"
              type="range"
              min={0}
              max={25}
              step={0.5}
              value={rainMmHr}
              onChange={(e) => setRainMmHr(Number(e.target.value))}
              className="w-full air-slider"
            />
            <p className="mt-1 text-xs text-slate-500">
              Raindrops wash suspended PM2.5 out of the lower boundary layer.
            </p>
          </div>

          {/* Traffic & burning slider */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label htmlFor="slider-traffic" className="text-sm font-medium text-slate-800">
                Traffic &amp; burning load
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {trafficBurningPct}
                <span className="text-xs font-normal text-slate-500">%</span>
              </span>
            </div>
            <input
              id="slider-traffic"
              type="range"
              min={30}
              max={180}
              step={5}
              value={trafficBurningPct}
              onChange={(e) => setTrafficBurningPct(Number(e.target.value))}
              className="w-full air-slider"
            />
            <p className="mt-1 text-xs text-slate-500">
              Scales rush-hour exhaust and evening biomass or waste burning emissions.
            </p>
          </div>
        </div>

        {/* Best 2-hour window callout */}
        <div className={`p-4 rounded-lg border ${bestBand.bgClass} ${bestBand.borderClass}`}>
          <div className="text-xs font-semibold text-slate-700">
            Best 2-hour outdoor window
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-bold text-slate-900">
            {sim.bestWindow.label}
          </div>
          <div className={`mt-1 text-xs font-medium tabular-nums ${bestBand.textClass}`}>
            {bestBand.glyph} Avg {sim.bestWindow.avgPm25} µg/m³ ({sim.bestWindow.category})
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
          Teaching model: illustrates dispersion, wet deposition, and diurnal emission shifts. Not an
          official CPCB or SAFAR forecast bulletin.
        </p>
      </div>

      {/* Right: 24-Hour Curve & Metrics */}
      <div className="lg:col-span-8 border border-slate-200 rounded-xl bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              24-Hour PM2.5 Forecast — {city.name}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-0.5 bg-sky-600" />
                Simulated PM2.5
              </span>
              {isModified && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-0.5 border-t border-dashed border-slate-400" />
                  City baseline
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xs" />
                Best 2h window
              </span>
            </div>
          </div>

          <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${projectedBand.textClass}`}>
            {projectedBand.glyph} 24h Mean: {sim.projectedCategory}
          </span>
        </div>

        <div className="mt-5 relative">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-64 select-none overflow-visible"
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label={`24-hour PM2.5 forecast chart for ${city.name}`}
          >
            {/* Best 2-hour window shaded column */}
            <rect
              x={bestX1}
              y={padT}
              width={Math.max(12, bestX2 - bestX1)}
              height={plotH}
              fill="#10B981"
              opacity="0.12"
            />
            <line
              x1={bestX1}
              y1={padT}
              x2={bestX1}
              y2={padT + plotH}
              stroke="#059669"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.6"
            />
            <line
              x1={bestX2}
              y1={padT}
              x2={bestX2}
              y2={padT + plotH}
              stroke="#059669"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.6"
            />

            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = Math.round(maxY * frac);
              const y = getY(val);
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* India 24h NAAQ limit (60 µg/m³) */}
            {limitY >= padT && limitY <= padT + plotH && (
              <g>
                <line
                  x1={padL}
                  y1={limitY}
                  x2={chartW - padR}
                  y2={limitY}
                  stroke="#D97706"
                  strokeWidth="1.25"
                  strokeDasharray="4 4"
                />
                <text
                  x={chartW - padR}
                  y={limitY - 5}
                  textAnchor="end"
                  className="fill-amber-700 text-[10px] font-mono"
                >
                  NAAQ 24h Safe Limit (60 µg/m³)
                </text>
              </g>
            )}

            {/* Baseline curve when sliders modified */}
            {isModified && (
              <path
                d={basePath}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1.75"
                strokeDasharray="4 4"
              />
            )}

            {/* Simulated curve */}
            <path
              d={simPath}
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* X-axis labels */}
            {sim.points.map((pt, i) => {
              if (i % 4 !== 0 && i !== sim.points.length - 1) return null;
              return (
                <text
                  key={`${pt.label}-${i}`}
                  x={getX(i)}
                  y={chartH - 8}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {pt.label}
                </text>
              );
            })}

            {/* Hover crosshair */}
            {activeHover !== null && (
              <g>
                <line
                  x1={getX(activeHover)}
                  y1={padT}
                  x2={getX(activeHover)}
                  y2={padT + plotH}
                  stroke="#64748B"
                  strokeWidth="1"
                />
                <circle
                  cx={getX(activeHover)}
                  cy={getY(sim.points[activeHover].pm25)}
                  r="4.5"
                  fill="#0284C7"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            )}

            {sim.points.map((_pt, i) => {
              const step = plotW / Math.max(1, sim.points.length - 1);
              return (
                <rect
                  key={`sim-hit-${i}`}
                  x={getX(i) - step / 2}
                  y={padT}
                  width={Math.max(10, step)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(i)}
                  onFocus={() => setHoverIdx(i)}
                />
              );
            })}
          </svg>

          {activeHover !== null && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <span>Hour: {sim.points[activeHover].label} IST</span>
              <span>
                Simulated:{' '}
                <strong className="text-slate-900">{sim.points[activeHover].pm25} µg/m³</strong>{' '}
                (Sub-index {sim.points[activeHover].subIndex} · {sim.points[activeHover].category})
              </span>
              {isModified && (
                <span>Baseline: {baselineSim.points[activeHover].pm25} µg/m³</span>
              )}
            </div>
          )}
        </div>

        {/* Summary metrics strip */}
        <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-slate-500">24-hour mean PM2.5</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900">
              {sim.meanPm25} <span className="text-xs font-normal text-slate-500">µg/m³</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Projected peak hour</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-slate-900">
              {sim.peakPm25} <span className="text-xs font-normal text-slate-500">µg/m³ at {sim.peakHourLabel}</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Best 2-hour window</div>
            <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-emerald-800">
              {sim.bestWindow.label}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
