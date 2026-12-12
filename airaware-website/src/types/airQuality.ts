export type CoreCityId = 'lonavla' | 'pune' | 'mumbai' | 'bengaluru' | 'chennai' | 'delhi';
export type CityId = CoreCityId | 'custom';

export type PollutantId = 'pm25' | 'pm10' | 'no2' | 'so2' | 'o3' | 'co';

export type NaqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type HealthProfileId = 'healthy' | 'child' | 'older' | 'sensitive' | 'active';

export type DataSourceMode = 'live' | 'snapshot';

export interface CityWeather {
  tempC: number;
  humidityPct: number;
  windKmh: number;
  windDirection: string;
  visibilityKm: number;
  condition: string;
}

export interface ForecastBaseline {
  windKmh: number;
  rainMmHr: number;
  trafficBurningPct: number;
  startHour24?: number;
  /** Diurnal hourly multipliers around the city's baseline PM2.5 (24 entries, hour 0 = current hour). */
  hourlyFactors: number[];
}

export interface HistoryPoint {
  label: string;
  pm25: number;
  pm10: number;
  no2: number;
}

export interface CitySnapshot {
  id: CityId;
  name: string;
  state: string;
  lat: number;
  lon: number;
  stationNote: string;
  snapshotTime: string;
  dataSource: DataSourceMode;
  upstreamProvider?: string;
  weather: CityWeather;
  concentrations: Record<PollutantId, number>;
  forecastBaseline: ForecastBaseline;
  history24h: HistoryPoint[];
  skylineSummary: string;
}

export interface PollutantMetadata {
  id: PollutantId;
  symbol: string;
  name: string;
  unit: string;
  averagingPeriod: string;
  naaqLimit: number;
  summary: string;
  sources: string[];
  healthEffects: string[];
}

export interface PollutantSubIndex {
  id: PollutantId;
  concentration: number;
  subIndex: number;
  category: NaqiCategory;
  pctOfLimit: number;
  isProminent: boolean;
}

export interface NaqiResult {
  aqi: number;
  category: NaqiCategory;
  prominentPollutant: PollutantId;
  subIndices: PollutantSubIndex[];
}

export interface NaqiBandInfo {
  category: NaqiCategory;
  min: number;
  max: number;
  glyph: string;
  summary: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  barColor: string;
  accentHex: string;
}

export interface ForecastPoint {
  hourOffset: number;
  label: string;
  pm25: number;
  subIndex: number;
  category: NaqiCategory;
}

export interface ForecastSimulationResult {
  points: ForecastPoint[];
  meanPm25: number;
  peakPm25: number;
  peakHourLabel: string;
  projectedCategory: NaqiCategory;
  bestWindow: {
    startIndex: number;
    endIndex: number;
    label: string;
    avgPm25: number;
    category: NaqiCategory;
  };
}

export interface GeocodeResult {
  name: string;
  state: string;
  country: string;
  lat: number;
  lon: number;
}

export interface SecurityStatusInfo {
  cspEnabled: boolean;
  rateLimitPerMin: number;
  allowedUpstreamHosts: string[];
  piiStored: boolean;
  coordinateBoundsValidated: boolean;
  tlsUpstreamOnly: boolean;
}
