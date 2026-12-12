import type {
  NaqiBandInfo,
  NaqiCategory,
  NaqiResult,
  PollutantId,
  PollutantSubIndex,
} from '../types/airQuality';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

/**
 * Official India Central Pollution Control Board (CPCB)
 * National Air Quality Index (NAQI) concentration breakpoints.
 */
export const CPCB_BREAKPOINTS: Record<PollutantId, Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 250, cHigh: 380, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 430, cHigh: 510, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 180, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 280, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 400, cHigh: 520, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 380, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 800, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1600, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 168, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 208, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 748, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.0, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.0, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.0, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.0, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.0, cHigh: 50.0, iLow: 401, iHigh: 500 },
  ],
};

export const NAQI_BANDS: NaqiBandInfo[] = [
  {
    category: 'Good',
    min: 0,
    max: 50,
    glyph: '●',
    summary: 'Minimal health impact across all population groups.',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    barColor: '#059669',
    accentHex: '#059669',
  },
  {
    category: 'Satisfactory',
    min: 51,
    max: 100,
    glyph: '◐',
    summary: 'Minor breathing discomfort possible for unusually sensitive people.',
    textClass: 'text-teal-800',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-200',
    barColor: '#0D9488',
    accentHex: '#0D9488',
  },
  {
    category: 'Moderate',
    min: 101,
    max: 200,
    glyph: '▲',
    summary: 'Breathing discomfort for people with asthma, lung, or heart conditions.',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    barColor: '#D97706',
    accentHex: '#D97706',
  },
  {
    category: 'Poor',
    min: 201,
    max: 300,
    glyph: '◆',
    summary: 'Breathing discomfort to most people on prolonged outdoor exposure.',
    textClass: 'text-orange-800',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    barColor: '#EA580C',
    accentHex: '#EA580C',
  },
  {
    category: 'Very Poor',
    min: 301,
    max: 400,
    glyph: '✖',
    summary: 'Respiratory illness likely on prolonged exposure; pronounced effect on heart & lungs.',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    barColor: '#E11D48',
    accentHex: '#E11D48',
  },
  {
    category: 'Severe',
    min: 401,
    max: 500,
    glyph: '■',
    summary: 'Affects healthy individuals and seriously impacts those with existing disease.',
    textClass: 'text-red-900',
    bgClass: 'bg-red-100',
    borderClass: 'border-red-300',
    barColor: '#991B1B',
    accentHex: '#991B1B',
  },
];

export const NAAQ_LIMITS: Record<PollutantId, number> = {
  pm25: 60,
  pm10: 100,
  no2: 80,
  so2: 80,
  o3: 100,
  co: 2.0,
};

export function getNaqiBand(aqi: number): NaqiBandInfo {
  const clamped = Math.max(0, Math.round(aqi));
  const match = NAQI_BANDS.find((band) => clamped >= band.min && clamped <= band.max);
  return match ?? NAQI_BANDS[NAQI_BANDS.length - 1];
}

export function getCategoryForAqi(aqi: number): NaqiCategory {
  return getNaqiBand(aqi).category;
}

export function calculatePollutantSubIndex(pollutant: PollutantId, concentration: number): number {
  const c = Math.max(0, concentration);
  const bps = CPCB_BREAKPOINTS[pollutant];

  for (const bp of bps) {
    if (c <= bp.cHigh) {
      const span = bp.cHigh - bp.cLow;
      const ratio = span > 0 ? (c - bp.cLow) / span : 0;
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }

  // Extrapolate cleanly above the top breakpoint and cap at 500 per NAQI reporting convention
  const last = bps[bps.length - 1];
  const slope = (last.iHigh - last.iLow) / (last.cHigh - last.cLow);
  return Math.min(500, Math.round(last.iHigh + (c - last.cHigh) * slope));
}

export function computeCityNaqi(concentrations: Record<PollutantId, number>): NaqiResult {
  const order: PollutantId[] = ['pm25', 'pm10', 'no2', 'so2', 'o3', 'co'];

  const rawSubs = order.map((id) => {
    const concentration = concentrations[id];
    const subIndex = calculatePollutantSubIndex(id, concentration);
    const limit = NAAQ_LIMITS[id];
    return {
      id,
      concentration,
      subIndex,
      category: getCategoryForAqi(subIndex),
      pctOfLimit: Math.round((concentration / limit) * 100),
    };
  });

  let maxSub = rawSubs[0];
  for (const item of rawSubs) {
    if (item.subIndex > maxSub.subIndex) {
      maxSub = item;
    }
  }

  const subIndices: PollutantSubIndex[] = rawSubs.map((item) => ({
    ...item,
    isProminent: item.id === maxSub.id,
  }));

  return {
    aqi: maxSub.subIndex,
    category: getCategoryForAqi(maxSub.subIndex),
    prominentPollutant: maxSub.id,
    subIndices,
  };
}
