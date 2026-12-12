import { useState } from 'react';
import type { HealthProfileId, NaqiCategory, PollutantId } from '../types/airQuality.ts';
import { HEALTH_PROFILES, getHealthGuidance } from '../utils/healthAdvice.ts';

interface HealthAdviceSectionProps {
  aqi: number;
  category: NaqiCategory;
  prominentPollutant: PollutantId;
}

const RISK_STYLES: Record<string, { glyph: string; textClass: string; bgClass: string; borderClass: string }> = {
  Low: {
    glyph: '●',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
  },
  Guarded: {
    glyph: '◐',
    textClass: 'text-teal-800',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-200',
  },
  Elevated: {
    glyph: '▲',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
  },
  High: {
    glyph: '◆',
    textClass: 'text-orange-800',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
  },
  Severe: {
    glyph: '✖',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
  },
};

export function HealthAdviceSection({
  aqi,
  category,
  prominentPollutant,
}: HealthAdviceSectionProps) {
  const [profile, setProfile] = useState<HealthProfileId>('healthy');
  const guidance = getHealthGuidance(profile, category, aqi, prominentPollutant);
  const riskStyle = RISK_STYLES[guidance.riskLevel];
  const selectedOption = HEALTH_PROFILES.find((p) => p.id === profile)!;

  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      {/* Profile picker bar */}
      <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <span className="text-sm font-semibold text-slate-900">Choose your exposure profile</span>
          <span className="text-xs text-slate-500">{selectedOption.shortDesc}</span>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Health profile selector">
          {HEALTH_PROFILES.map((item) => {
            const active = item.id === profile;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setProfile(item.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Guidance body */}
      <div className="p-5 sm:p-6 space-y-6">
        <div className={`p-4 rounded-lg border ${riskStyle.bgClass} ${riskStyle.borderClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs font-semibold tracking-wide ${riskStyle.textClass}`}>
              {riskStyle.glyph} {guidance.riskLevel} Risk for {selectedOption.label}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              AQI {aqi} · {category}
            </span>
          </div>
          <p className="mt-1.5 text-base font-semibold text-slate-900">{guidance.headline}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide">
              Outdoor activity
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">{guidance.outdoorActivity}</p>
          </div>

          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide">
              Mask &amp; respirator guidance
            </h4>
            <p className="text-sm font-semibold text-slate-900">{guidance.maskGuidance.recommendation}</p>
            <p className="text-sm text-slate-600 leading-relaxed">{guidance.maskGuidance.detail}</p>
          </div>

          <div className="space-y-1.5 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide">
              Indoor precautions
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">{guidance.indoorPrecautions}</p>
          </div>

          <div className="space-y-1.5 pt-4 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide">
              Symptoms to watch for
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">{guidance.watchFor}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
