import { useState } from 'react';
import { POLLUTANT_METADATA } from '../data/cities.ts';
import type { HistoryPoint, NaqiResult } from '../types/airQuality.ts';
import { NAQI_BANDS, NAAQ_LIMITS, getNaqiBand } from '../utils/naqi.ts';

interface MonitorSectionProps {
  cityName: string;
  naqi: NaqiResult;
  history24h: HistoryPoint[];
}

type HistoryMetric = 'pm25' | 'pm10' | 'no2';

const METRIC_INFO: Record<HistoryMetric, { label: string; unit: string; color: string; limit: number }> = {
  pm25: { label: 'PM2.5', unit: 'µg/m³', color: '#0284C7', limit: NAAQ_LIMITS.pm25 },
  pm10: { label: 'PM10', unit: 'µg/m³', color: '#475569', limit: NAAQ_LIMITS.pm10 },
  no2: { label: 'NO₂', unit: 'µg/m³', color: '#D97706', limit: NAAQ_LIMITS.no2 },
};

export function MonitorSection({ cityName, naqi, history24h }: MonitorSectionProps) {
  const [metric, setMetric] = useState<HistoryMetric>('pm25');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const sortedSubs = [...naqi.subIndices].sort((a, b) => b.subIndex - a.subIndex);
  const currentBand = getNaqiBand(naqi.aqi);
  const markerPct = Math.min(99, Math.max(1, (naqi.aqi / 500) * 100));

  // History chart coordinates
  const info = METRIC_INFO[metric];
  const values = history24h.map((pt) => pt[metric]);
  const maxVal = Math.max(info.limit * 1.2, ...values, 20);
  const chartW = 680;
  const chartH = 200;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const getX = (idx: number) =>
    history24h.length <= 1 ? padL : padL + (idx / (history24h.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (Math.min(maxVal, val) / maxVal) * plotH;

  const linePath = history24h
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt[metric]).toFixed(1)}`)
    .join(' ');

  const areaPath =
    history24h.length > 0
      ? `${linePath} L ${getX(history24h.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const limitY = getY(info.limit);
  const activeHoverIdx = hoverIdx !== null && history24h[hoverIdx] ? hoverIdx : null;

  return (
    <div className="space-y-8">
      {/* CPCB National Bands + Sub-Index Rule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              India National Air Quality Index Bands
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Scale 0 – 500 · CPCB Max-Operator
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Each pollutant is converted into a 0–500 sub-index using India’s National Ambient Air Quality
            Standards. The highest sub-index ({POLLUTANT_METADATA[naqi.prominentPollutant].symbol} ={' '}
            <span className="font-mono tabular-nums font-medium text-slate-900">{naqi.aqi}</span>) sets
            the headline AQI for {cityName}.
          </p>

          {/* Continuous marker bar */}
          <div className="mt-6">
            <div className="relative h-3 w-full rounded-full overflow-hidden flex">
              {NAQI_BANDS.map((b) => {
                const span = b.max - b.min + (b.min === 0 ? 0 : 1);
                const widthPct = (span / 500) * 100;
                return (
                  <div
                    key={b.category}
                    style={{ width: `${widthPct}%`, backgroundColor: b.barColor }}
                    title={`${b.category}: ${b.min}–${b.max}`}
                  />
                );
              })}
            </div>
            <div className="relative h-6 mt-1">
              <div
                className="absolute -translate-x-1/2 flex flex-col items-center transition-all duration-300"
                style={{ left: `${markerPct}%` }}
              >
                <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                  ▲ {naqi.aqi} ({currentBand.category})
                </span>
              </div>
            </div>
          </div>

          {/* 6-band reference table */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {NAQI_BANDS.map((b) => {
              const isCurrent = b.category === currentBand.category;
              return (
                <div
                  key={b.category}
                  className={`p-3 rounded-lg border transition-colors ${
                    isCurrent ? `${b.bgClass} ${b.borderClass}` : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${isCurrent ? b.textClass : 'text-slate-800'}`}>
                      {b.glyph} {b.category}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {b.min}–{b.max}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-snug">{b.summary}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sub-index ranking */}
        <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">Sub-Index Ranking</h3>
            <span className="text-xs text-slate-500">Highest sets AQI</span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 font-medium">Pollutant</th>
                  <th className="py-2 font-medium text-right">Reading</th>
                  <th className="py-2 font-medium text-right">Sub-Index</th>
                  <th className="py-2 font-medium text-right">Band</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedSubs.map((sub) => {
                  const meta = POLLUTANT_METADATA[sub.id];
                  const band = getNaqiBand(sub.subIndex);
                  return (
                    <tr key={sub.id} className={sub.isProminent ? 'bg-sky-50/50' : ''}>
                      <td className="py-2.5 pr-2">
                        <span className="font-mono font-semibold text-slate-900">{meta.symbol}</span>
                        {sub.isProminent && (
                          <span className="ml-1.5 text-xs font-medium text-sky-700">Primary</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700">
                        {sub.id === 'co' ? sub.concentration.toFixed(2) : sub.concentration}{' '}
                        <span className="text-xs text-slate-400">{meta.unit}</span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {sub.subIndex}
                      </td>
                      <td className={`py-2.5 pl-2 text-right text-xs font-medium ${band.textClass}`}>
                        {band.glyph} {band.category}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 24-Hour Pollutant History */}
      <div className="border border-slate-200 rounded-xl bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              24-Hour Pollutant History — {cityName}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Diurnal concentration trajectory against India’s 24-hour NAAQ benchmark ({info.limit} {info.unit})
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {(['pm25', 'pm10', 'no2'] as HistoryMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  metric === m
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {METRIC_INFO[m].label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 relative">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-52 select-none overflow-visible"
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label={`24-hour ${info.label} concentration history for ${cityName}`}
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = Math.round(maxVal * frac);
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

            {/* NAAQ safe limit line */}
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
                  NAAQ 24h Limit ({info.limit} {info.unit})
                </text>
              </g>
            )}

            {/* Area fill */}
            {areaPath && <path d={areaPath} fill={info.color} opacity="0.08" />}

            {/* Main curve */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={info.color}
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* X-axis timestamps every 4 hours */}
            {history24h.map((pt, i) => {
              if (i % 4 !== 0 && i !== history24h.length - 1) return null;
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

            {/* Hover crosshair & invisible hit targets */}
            {activeHoverIdx !== null && (
              <g>
                <line
                  x1={getX(activeHoverIdx)}
                  y1={padT}
                  x2={getX(activeHoverIdx)}
                  y2={padT + plotH}
                  stroke="#94A3B8"
                  strokeWidth="1"
                />
                <circle
                  cx={getX(activeHoverIdx)}
                  cy={getY(history24h[activeHoverIdx][metric])}
                  r="4.5"
                  fill={info.color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            )}

            {history24h.map((pt, i) => {
              const step = plotW / Math.max(1, history24h.length - 1);
              return (
                <rect
                  key={`hit-${i}`}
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

          {activeHoverIdx !== null && (
            <div className="mt-2 flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <span>Time: {history24h[activeHoverIdx].label} IST</span>
              <span>
                {info.label}:{' '}
                <strong className="text-slate-900">
                  {history24h[activeHoverIdx][metric]} {info.unit}
                </strong>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
