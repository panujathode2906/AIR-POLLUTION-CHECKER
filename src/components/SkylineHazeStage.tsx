import type { CityId, NaqiBandInfo } from '../types/airQuality.ts';

interface SkylineHazeStageProps {
  cityId: CityId;
  cityName: string;
  aqi: number;
  band: NaqiBandInfo;
  visibilityKm: number;
}

function getSkyPalette(aqi: number) {
  if (aqi <= 50) {
    return {
      top: '#E0F2FE',
      mid: '#F0F9FF',
      horizon: '#F8FAFC',
      sun: '#FDE68A',
      farHill: '#94A3B8',
      midCity: '#475569',
      nearCity: '#1E293B',
      hazeColor: '#F8FAFC',
    };
  }
  if (aqi <= 100) {
    return {
      top: '#E2E8F0',
      mid: '#F1F5F9',
      horizon: '#F8FAFC',
      sun: '#FCD34D',
      farHill: '#94A3B8',
      midCity: '#475569',
      nearCity: '#1E293B',
      hazeColor: '#E2E8F0',
    };
  }
  if (aqi <= 200) {
    return {
      top: '#E7E5E4',
      mid: '#F5F5F4',
      horizon: '#FEF3C7',
      sun: '#FBBF24',
      farHill: '#A8A29E',
      midCity: '#57534E',
      nearCity: '#292524',
      hazeColor: '#E7DFCE',
    };
  }
  if (aqi <= 300) {
    return {
      top: '#D6D3D1',
      mid: '#E7E5E4',
      horizon: '#FED7AA',
      sun: '#F97316',
      farHill: '#A8A29E',
      midCity: '#57534E',
      nearCity: '#292524',
      hazeColor: '#DFCBB8',
    };
  }
  return {
    top: '#CBD5E1',
    mid: '#D6D3D1',
    horizon: '#FECACA',
    sun: '#EF4444',
    farHill: '#9CA3AF',
    midCity: '#4B5563',
    nearCity: '#1F2937',
    hazeColor: '#CBB8B2',
  };
}

export function SkylineHazeStage({
  cityId,
  cityName,
  aqi,
  band,
  visibilityKm,
}: SkylineHazeStageProps) {
  const palette = getSkyPalette(aqi);
  // Haze opacity increases smoothly with AQI (0.08 at AQI 15 -> 0.84 at AQI 400+)
  const hazeOpacity = Math.min(0.86, Math.max(0.06, (aqi - 20) / 420));
  const farBlurPx = Math.min(5, Math.max(0, (aqi - 50) / 70));
  const nearBlurPx = Math.min(2.5, Math.max(0, (aqi - 120) / 140));

  return (
    <div
      className="relative w-full h-full min-h-[260px] lg:min-h-[340px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      aria-label={`Atmospheric visibility visualization for ${cityName} at AQI ${aqi} (${band.category})`}
    >
      {/* Dynamic sky gradient */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: `linear-gradient(180deg, ${palette.top} 0%, ${palette.mid} 55%, ${palette.horizon} 100%)`,
        }}
      />

      {/* Atmospheric skyline SVG */}
      <svg
        viewBox="0 0 800 340"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hazeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.hazeColor} stopOpacity={hazeOpacity * 0.45} />
            <stop offset="58%" stopColor={palette.hazeColor} stopOpacity={hazeOpacity * 0.82} />
            <stop offset="100%" stopColor={palette.hazeColor} stopOpacity={Math.min(0.95, hazeOpacity * 1.05)} />
          </linearGradient>
        </defs>

        {/* Sun disc (dimmed by particulate scatter) */}
        <circle
          cx="645"
          cy="86"
          r={aqi > 200 ? 34 : 28}
          fill={palette.sun}
          opacity={Math.max(0.28, 0.9 - hazeOpacity * 0.65)}
        />

        {/* Far ridge / mountains (blurs first as haze builds) */}
        <g style={{ filter: `blur(${farBlurPx.toFixed(1)}px)` }} opacity={Math.max(0.25, 0.85 - hazeOpacity * 0.55)}>
          {cityId === 'lonavla' || cityId === 'pune' ? (
            <path
              d="M0 250 L95 165 L185 205 L310 140 L440 198 L585 152 L710 195 L800 168 L800 340 L0 340 Z"
              fill={palette.farHill}
            />
          ) : (
            <path
              d="M0 260 Q160 225 320 248 T640 236 L800 252 L800 340 L0 340 Z"
              fill={palette.farHill}
            />
          )}
        </g>

        {/* Mid-ground skyline silhouette */}
        <g style={{ filter: `blur(${nearBlurPx.toFixed(1)}px)` }} opacity={Math.max(0.35, 0.95 - hazeOpacity * 0.5)}>
          {cityId === 'mumbai' && (
            <>
              {/* Sea Link pylon & cables */}
              <line x1="250" y1="145" x2="250" y2="295" stroke={palette.midCity} strokeWidth="5" />
              <line x1="250" y1="150" x2="150" y2="280" stroke={palette.midCity} strokeWidth="1.5" opacity="0.7" />
              <line x1="250" y1="150" x2="185" y2="280" stroke={palette.midCity} strokeWidth="1.5" opacity="0.7" />
              <line x1="250" y1="150" x2="320" y2="280" stroke={palette.midCity} strokeWidth="1.5" opacity="0.7" />
              <line x1="250" y1="150" x2="360" y2="280" stroke={palette.midCity} strokeWidth="1.5" opacity="0.7" />
              {/* High-rise cluster */}
              <rect x="430" y="135" width="38" height="165" fill={palette.midCity} />
              <rect x="478" y="105" width="46" height="195" fill={palette.midCity} />
              <rect x="536" y="152" width="36" height="148" fill={palette.midCity} />
              <rect x="585" y="122" width="42" height="178" fill={palette.midCity} />
              <rect x="640" y="168" width="52" height="132" fill={palette.midCity} />
            </>
          )}

          {cityId === 'delhi' && (
            <>
              {/* India Gate silhouette */}
              <path
                d="M355 295 L355 180 L445 180 L445 295 L418 295 L418 225 Q400 202 382 225 L382 295 Z"
                fill={palette.midCity}
              />
              <rect x="345" y="172" width="110" height="10" fill={palette.midCity} />
              {/* Flanking blocks */}
              <rect x="75" y="195" width="75" height="105" fill={palette.midCity} />
              <rect x="165" y="175" width="55" height="125" fill={palette.midCity} />
              <rect x="535" y="185" width="65" height="115" fill={palette.midCity} />
              <rect x="615" y="162" width="50" height="138" fill={palette.midCity} />
              <rect x="680" y="202" width="70" height="98" fill={palette.midCity} />
            </>
          )}

          {cityId === 'bengaluru' && (
            <>
              {/* Vidhana Soudha inspired dome & wings */}
              <rect x="285" y="205" width="230" height="95" fill={palette.midCity} />
              <path d="M368 205 Q400 152 432 205 Z" fill={palette.midCity} />
              <rect x="396" y="150" width="8" height="18" fill={palette.midCity} />
              {/* Tech towers */}
              <rect x="95" y="160" width="48" height="140" fill={palette.midCity} />
              <rect x="155" y="185" width="42" height="115" fill={palette.midCity} />
              <rect x="560" y="148" width="52" height="152" fill={palette.midCity} />
              <rect x="628" y="178" width="46" height="122" fill={palette.midCity} />
            </>
          )}

          {cityId === 'chennai' && (
            <>
              {/* Marina lighthouse & coastal skyline */}
              <rect x="580" y="128" width="22" height="172" fill={palette.midCity} />
              <polygon points="576,128 606,128 591,110" fill={palette.midCity} />
              <rect x="115" y="192" width="56" height="108" fill={palette.midCity} />
              <rect x="184" y="172" width="44" height="128" fill={palette.midCity} />
              <rect x="242" y="205" width="62" height="95" fill={palette.midCity} />
              <rect x="380" y="185" width="74" height="115" fill={palette.midCity} />
              <rect x="470" y="198" width="54" height="102" fill={palette.midCity} />
            </>
          )}

          {cityId === 'lonavla' && (
            <>
              {/* Sahyadri viaduct arches */}
              <rect x="120" y="228" width="560" height="14" fill={palette.midCity} />
              <rect x="150" y="242" width="18" height="65" fill={palette.midCity} />
              <rect x="275" y="242" width="18" height="65" fill={palette.midCity} />
              <rect x="400" y="242" width="18" height="65" fill={palette.midCity} />
              <rect x="525" y="242" width="18" height="65" fill={palette.midCity} />
              <rect x="640" y="242" width="18" height="65" fill={palette.midCity} />
            </>
          )}

          {(cityId === 'pune' || cityId === 'custom') && (
            <>
              <rect x="85" y="202" width="44" height="98" fill={palette.midCity} />
              <rect x="142" y="178" width="52" height="122" fill={palette.midCity} />
              <rect x="210" y="212" width="46" height="88" fill={palette.midCity} />
              <rect x="315" y="168" width="62" height="132" fill={palette.midCity} />
              <rect x="392" y="192" width="48" height="108" fill={palette.midCity} />
              <rect x="475" y="156" width="54" height="144" fill={palette.midCity} />
              <rect x="545" y="188" width="58" height="112" fill={palette.midCity} />
              <rect x="620" y="208" width="64" height="92" fill={palette.midCity} />
            </>
          )}
        </g>

        {/* Foreground architectural base */}
        <path
          d="M0 288 L75 288 L75 268 L130 268 L130 292 L220 292 L220 260 L270 260 L270 288 L385 288 L385 272 L455 272 L455 292 L575 292 L575 266 L645 266 L645 288 L800 288 L800 340 L0 340 Z"
          fill={palette.nearCity}
          opacity={Math.max(0.5, 0.96 - hazeOpacity * 0.35)}
        />

        {/* Haze veil that progressively obscures the skyline */}
        <rect x="0" y="0" width="800" height="340" fill="url(#hazeGrad)" />
      </svg>

      {/* Bottom measured contrast scrim for legibility */}
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent pointer-events-none" />

      {/* Quiet bottom telemetry label */}
      <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-4 text-xs text-white">
        <span className="font-medium truncate">{cityName} atmospheric visibility</span>
        <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-slate-100">
          Vis {visibilityKm.toFixed(1)} km · Haze {Math.round(hazeOpacity * 100)}%
        </span>
      </div>
    </div>
  );
}
