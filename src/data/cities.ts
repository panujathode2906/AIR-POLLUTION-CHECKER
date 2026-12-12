import type { CitySnapshot, HistoryPoint, PollutantId, PollutantMetadata } from '../types/airQuality.ts';

export const POLLUTANT_METADATA: Record<PollutantId, PollutantMetadata> = {
  pm25: {
    id: 'pm25',
    symbol: 'PM2.5',
    name: 'Fine Particulate Matter',
    unit: 'µg/m³',
    averagingPeriod: '24-hour standard',
    naaqLimit: 60,
    summary:
      'Microscopic airborne droplets and soot smaller than 2.5 micrometres — roughly 30× thinner than a human hair.',
    sources: [
      'Diesel and petrol vehicle exhaust, especially idling congestion',
      'Crop residue, wood, and municipal waste burning during calm evenings',
      'Secondary sulfate and nitrate aerosols formed from power plants and industry',
    ],
    healthEffects: [
      'Bypasses nasal hairs and penetrates deep into lung alveoli',
      'Crosses into the bloodstream, triggering vascular inflammation and elevated blood pressure',
      'Worsens asthma attacks, chronic bronchitis, and respiratory infections',
    ],
  },
  pm10: {
    id: 'pm10',
    symbol: 'PM10',
    name: 'Coarse Particulate Matter',
    unit: 'µg/m³',
    averagingPeriod: '24-hour standard',
    naaqLimit: 100,
    summary:
      'Inhalable dust, sea salt, pollen, and mechanical debris up to 10 micrometres in diameter.',
    sources: [
      'Road dust resuspended by heavy vehicles and unpaved shoulders',
      'Construction, demolition, concrete batching, and quarrying sites',
      'Natural soil erosion and coastal sea-spray aerosols',
    ],
    healthEffects: [
      'Settles in the upper airways, throat, and bronchial tubes',
      'Causes coughing, throat irritation, watery eyes, and wheezing during exertion',
      'Aggravates allergic rhinitis and chronic obstructive pulmonary symptoms',
    ],
  },
  no2: {
    id: 'no2',
    symbol: 'NO₂',
    name: 'Nitrogen Dioxide',
    unit: 'µg/m³',
    averagingPeriod: '24-hour standard',
    naaqLimit: 80,
    summary:
      'Reddish-brown reactive gas produced whenever fuel burns at high temperature inside engines or boilers.',
    sources: [
      'Urban road corridors — buses, trucks, two-wheelers, and passenger cars',
      'Diesel backup generator sets and industrial furnaces',
      'Thermal power generation near metropolitan grids',
    ],
    healthEffects: [
      'Inflames the lining of bronchial airways within hours of elevated exposure',
      'Lowers resistance to viral respiratory infections in children and older adults',
      'Acts as a chemical precursor to ground-level ozone and fine nitrate particles',
    ],
  },
  so2: {
    id: 'so2',
    symbol: 'SO₂',
    name: 'Sulfur Dioxide',
    unit: 'µg/m³',
    averagingPeriod: '24-hour standard',
    naaqLimit: 80,
    summary:
      'Pungent colourless gas released from burning sulfur-containing fossil fuels and metal smelting.',
    sources: [
      'Coal-fired power stations and industrial boilers',
      'Refineries, port shipping fuels, and brick kilns',
      'High-sulfur diesel engines and heavy manufacturing clusters',
    ],
    healthEffects: [
      'Rapidly narrows airways (bronchoconstriction), particularly in people with asthma',
      'Causes stinging sensation in the nose, throat, and eyes',
      'Reacts with atmospheric moisture to form acidic sulfate haze',
    ],
  },
  o3: {
    id: 'o3',
    symbol: 'O₃',
    name: 'Ground-Level Ozone',
    unit: 'µg/m³',
    averagingPeriod: '8-hour standard',
    naaqLimit: 100,
    summary:
      'A secondary photochemical oxidant formed when sunlight reacts with vehicle NOₓ and volatile organic vapours.',
    sources: [
      'Not emitted directly — cooks in bright afternoon sunlight from NO₂ and fuel vapours',
      'Solvent evaporation from paints, fuel stations, and industrial coatings',
      'Downwind urban plumes drifting into peri-urban hills and suburbs',
    ],
    healthEffects: [
      'Chemically irritates delicate lung tissue, causing chest tightness and deep-breath pain',
      'Reduces lung function temporarily during afternoon outdoor sports or labour',
      'Heightens airway sensitivity to dust mites, pollen, and particulate pollution',
    ],
  },
  co: {
    id: 'co',
    symbol: 'CO',
    name: 'Carbon Monoxide',
    unit: 'mg/m³',
    averagingPeriod: '8-hour standard',
    naaqLimit: 2.0,
    summary:
      'Odourless, colourless gas formed when carbon fuels burn with insufficient oxygen.',
    sources: [
      'Stop-and-go traffic junctions, cold engine starts, and poorly tuned engines',
      'Open biomass, charcoal, or solid-fuel cooking and winter heating fires',
      'Enclosed parking basements and industrial combustion vents',
    ],
    healthEffects: [
      'Binds to haemoglobin ~200× more strongly than oxygen, reducing oxygen delivery',
      'Causes fatigue, headache, and reduced exercise capacity in healthy adults',
      'Increases chest pain (angina) risk in people with coronary heart disease',
    ],
  },
};

function buildSnapshotHistory(
  basePm25: number,
  basePm10: number,
  baseNo2: number,
  factors: number[]
): HistoryPoint[] {
  // Past 24 hours ending at 08:00 IST (reversed diurnal lookback sampled every 2 hours = 12 clean points, or all 24 hours)
  return factors.map((factor, idx) => {
    const hour24 = (9 + idx) % 24;
    return {
      label: `${hour24.toString().padStart(2, '0')}:00`,
      pm25: Math.max(5, Math.round(basePm25 * factor)),
      pm10: Math.max(10, Math.round(basePm10 * (0.85 + (factor - 0.8) * 0.75))),
      no2: Math.max(5, Math.round(baseNo2 * (0.82 + (factor - 0.8) * 0.9))),
    };
  });
}

const LONAVLA_FACTORS = [
  1.0, 0.94, 0.92, 0.96, 1.05, 1.08, 1.02, 0.95, 0.9, 0.88, 0.94, 1.06,
  1.14, 1.18, 1.15, 1.08, 0.98, 0.88, 0.82, 0.78, 0.76, 0.8, 0.88, 0.95,
];

const BENGALURU_FACTORS = [
  1.0, 1.12, 1.08, 0.96, 0.85, 0.78, 0.75, 0.82, 0.95, 1.14, 1.24, 1.28,
  1.22, 1.15, 1.06, 0.98, 0.92, 0.86, 0.8, 0.77, 0.79, 0.84, 0.92, 1.02,
];

const CHENNAI_FACTORS = [
  1.0, 1.06, 1.0, 0.9, 0.82, 0.76, 0.74, 0.78, 0.88, 1.04, 1.18, 1.22,
  1.18, 1.12, 1.04, 0.96, 0.88, 0.82, 0.78, 0.76, 0.8, 0.86, 0.92, 0.98,
];

const MUMBAI_FACTORS = [
  1.0, 1.08, 1.04, 0.92, 0.82, 0.76, 0.78, 0.88, 1.04, 1.18, 1.28, 1.32,
  1.26, 1.2, 1.12, 1.04, 0.96, 0.9, 0.85, 0.82, 0.84, 0.9, 0.96, 1.02,
];

const PUNE_FACTORS = [
  1.0, 1.08, 1.02, 0.88, 0.78, 0.72, 0.74, 0.86, 1.06, 1.24, 1.34, 1.36,
  1.28, 1.2, 1.1, 1.02, 0.94, 0.86, 0.82, 0.8, 0.84, 0.92, 0.98, 1.04,
];

const DELHI_FACTORS = [
  1.0, 1.04, 0.98, 0.86, 0.76, 0.68, 0.65, 0.72, 0.88, 1.08, 1.24, 1.32,
  1.34, 1.28, 1.22, 1.16, 1.1, 1.04, 0.98, 0.94, 0.96, 1.0, 1.04, 1.06,
];

export const CITY_SNAPSHOTS: CitySnapshot[] = [
  {
    id: 'lonavla',
    name: 'Lonavla',
    state: 'Maharashtra',
    lat: 18.7557,
    lon: 73.4091,
    stationNote: 'Western Ghats Ridge · Sample Snapshot',
    snapshotTime: '08:30 IST · Cool Ghat Breeze',
    dataSource: 'snapshot',
    skylineSummary: 'Sahyadri escarpment, expressway viaduct, and forested ridge',
    weather: {
      tempC: 21,
      humidityPct: 68,
      windKmh: 16,
      windDirection: 'WSW',
      visibilityKm: 12.5,
      condition: 'Clear ridge breeze',
    },
    concentrations: {
      pm25: 19,
      pm10: 38,
      no2: 18,
      so2: 7,
      o3: 42,
      co: 0.45,
    },
    forecastBaseline: {
      windKmh: 16,
      rainMmHr: 0,
      trafficBurningPct: 65,
      startHour24: 8,
      hourlyFactors: LONAVLA_FACTORS,
    },
    history24h: buildSnapshotHistory(19, 38, 18, LONAVLA_FACTORS),
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    lat: 12.9716,
    lon: 77.5946,
    stationNote: 'Deccan Plateau · Sample Snapshot',
    snapshotTime: '08:30 IST · Light Morning Mist',
    dataSource: 'snapshot',
    skylineSummary: 'Vidhana Soudha dome, rain-tree canopy, and tech towers',
    weather: {
      tempC: 22,
      humidityPct: 64,
      windKmh: 12,
      windDirection: 'ESE',
      visibilityKm: 8.2,
      condition: 'Partly cloudy',
    },
    concentrations: {
      pm25: 44,
      pm10: 76,
      no2: 46,
      so2: 11,
      o3: 54,
      co: 0.95,
    },
    forecastBaseline: {
      windKmh: 12,
      rainMmHr: 0,
      trafficBurningPct: 100,
      startHour24: 8,
      hourlyFactors: BENGALURU_FACTORS,
    },
    history24h: buildSnapshotHistory(44, 76, 46, BENGALURU_FACTORS),
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    lat: 13.0827,
    lon: 80.2707,
    stationNote: 'Coromandel Coast · Sample Snapshot',
    snapshotTime: '08:30 IST · Onshore Sea Breeze',
    dataSource: 'snapshot',
    skylineSummary: 'Marina lighthouse, coastal promenade, and urban harbourline',
    weather: {
      tempC: 28,
      humidityPct: 76,
      windKmh: 15,
      windDirection: 'NE',
      visibilityKm: 7.5,
      condition: 'Humid coastal air',
    },
    concentrations: {
      pm25: 51,
      pm10: 84,
      no2: 39,
      so2: 18,
      o3: 61,
      co: 0.88,
    },
    forecastBaseline: {
      windKmh: 15,
      rainMmHr: 0.5,
      trafficBurningPct: 95,
      startHour24: 8,
      hourlyFactors: CHENNAI_FACTORS,
    },
    history24h: buildSnapshotHistory(51, 84, 39, CHENNAI_FACTORS),
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    lat: 19.076,
    lon: 72.8777,
    stationNote: 'Konkan Coast · Sample Snapshot',
    snapshotTime: '08:30 IST · Coastal Inversion',
    dataSource: 'snapshot',
    skylineSummary: 'Bandra-Worli Sea Link cables and Worli-Lower Parel high-rises',
    weather: {
      tempC: 26,
      humidityPct: 71,
      windKmh: 9,
      windDirection: 'NW',
      visibilityKm: 4.8,
      condition: 'Hazy sunshine',
    },
    concentrations: {
      pm25: 72,
      pm10: 156,
      no2: 64,
      so2: 22,
      o3: 74,
      co: 1.35,
    },
    forecastBaseline: {
      windKmh: 9,
      rainMmHr: 0,
      trafficBurningPct: 115,
      startHour24: 8,
      hourlyFactors: MUMBAI_FACTORS,
    },
    history24h: buildSnapshotHistory(72, 156, 64, MUMBAI_FACTORS),
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    lat: 18.5204,
    lon: 73.8567,
    stationNote: 'Mula-Mutha Basin · Sample Snapshot',
    snapshotTime: '08:30 IST · Calm Basin Inversion',
    dataSource: 'snapshot',
    skylineSummary: 'Parvati hill ridge, historic bastions, and basin skyline',
    weather: {
      tempC: 20,
      humidityPct: 59,
      windKmh: 7,
      windDirection: 'E',
      visibilityKm: 4.1,
      condition: 'Still morning haze',
    },
    concentrations: {
      pm25: 81,
      pm10: 142,
      no2: 72,
      so2: 19,
      o3: 68,
      co: 1.48,
    },
    forecastBaseline: {
      windKmh: 7,
      rainMmHr: 0,
      trafficBurningPct: 110,
      startHour24: 8,
      hourlyFactors: PUNE_FACTORS,
    },
    history24h: buildSnapshotHistory(81, 142, 72, PUNE_FACTORS),
  },
  {
    id: 'delhi',
    name: 'Delhi',
    state: 'NCR',
    lat: 28.6139,
    lon: 77.209,
    stationNote: 'Indo-Gangetic Plain · Sample Snapshot',
    snapshotTime: '08:30 IST · Shallow Boundary Layer',
    dataSource: 'snapshot',
    skylineSummary: 'India Gate arch, Yamuna horizon, and dense winter smog layer',
    weather: {
      tempC: 13,
      humidityPct: 79,
      windKmh: 4,
      windDirection: 'WNW',
      visibilityKm: 1.4,
      condition: 'Dense winter smog',
    },
    concentrations: {
      pm25: 184,
      pm10: 292,
      no2: 96,
      so2: 26,
      o3: 48,
      co: 2.35,
    },
    forecastBaseline: {
      windKmh: 4,
      rainMmHr: 0,
      trafficBurningPct: 140,
      startHour24: 8,
      hourlyFactors: DELHI_FACTORS,
    },
    history24h: buildSnapshotHistory(184, 292, 96, DELHI_FACTORS),
  },
];
