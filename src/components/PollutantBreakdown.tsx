import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { POLLUTANT_METADATA } from '../data/cities.ts';
import type { PollutantId, PollutantSubIndex } from '../types/airQuality.ts';
import { getNaqiBand } from '../utils/naqi.ts';

interface PollutantBreakdownProps {
  subIndices: PollutantSubIndex[];
}

export function PollutantBreakdown({ subIndices }: PollutantBreakdownProps) {
  const [expandedId, setExpandedId] = useState<PollutantId | null>('pm25');

  const toggle = (id: PollutantId) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
      {subIndices.map((item) => {
        const meta = POLLUTANT_METADATA[item.id];
        const band = getNaqiBand(item.subIndex);
        const isOpen = expandedId === item.id;
        // Cap bar visual width at 100% while displaying actual % of NAAQ limit numerically
        const barWidthPct = Math.min(100, Math.max(4, Math.round((item.subIndex / 400) * 100)));

        return (
          <div key={item.id} className="transition-colors hover:bg-slate-50/70">
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="w-full text-left px-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-600 cursor-pointer"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="font-mono text-base font-semibold text-slate-900">
                      {meta.symbol}
                    </span>
                    <span className="text-sm font-medium text-slate-700">{meta.name}</span>
                    {item.isProminent && (
                      <span className="text-xs font-medium text-sky-700">
                        · Main AQI driver
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      Limit {meta.naaqLimit} {meta.unit} ({meta.averagingPeriod})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {item.pctOfLimit}% of limit
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                  <div className="text-left sm:text-right">
                    <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                      {item.id === 'co' ? item.concentration.toFixed(2) : item.concentration}
                      <span className="ml-1 text-xs font-normal text-slate-500">{meta.unit}</span>
                    </div>
                    <div className={`text-xs font-medium tabular-nums ${band.textClass}`}>
                      {band.glyph} Sub-index {item.subIndex} ({band.category})
                    </div>
                  </div>
                  <span className="text-slate-400 shrink-0" aria-hidden="true">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </div>
              </div>

              {/* Proportional bar */}
              <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${barWidthPct}%`,
                    backgroundColor: band.barColor,
                  }}
                />
              </div>
            </button>

            {isOpen && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-100 bg-slate-50/50">
                <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
                  {meta.summary}
                </p>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 tracking-wide">
                      Where it comes from
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                      {meta.sources.map((src) => (
                        <li key={src} className="flex items-start gap-2">
                          <span className="text-slate-400 select-none" aria-hidden="true">
                            –
                          </span>
                          <span>{src}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 tracking-wide">
                      What it does to you
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                      {meta.healthEffects.map((eff) => (
                        <li key={eff} className="flex items-start gap-2">
                          <span className="text-slate-400 select-none" aria-hidden="true">
                            –
                          </span>
                          <span>{eff}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
