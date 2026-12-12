import type {
  CitySnapshot,
  ForecastPoint,
  ForecastSimulationResult,
} from '../types/airQuality.ts';
import { calculatePollutantSubIndex, getCategoryForAqi } from './naqi.ts';

export interface ForecastInputs {
  windKmh: number;
  rainMmHr: number;
  trafficBurningPct: number;
}

function formatHourLabel(baseHour: number, offsetHours: number): string {
  const hour24 = (baseHour + offsetHours) % 24;
  return `${hour24.toString().padStart(2, '0')}:00`;
}

/**
 * Simple educational dispersion + wet-washout + emissions teaching model.
 * - Wind increases turbulent mixing & advection (inverse relation with gentle floor).
 * - Rain scrubs suspended particulates exponentially with rainfall rate.
 * - Traffic & burning scales diurnal source strength relative to the city's baseline.
 */
export function runForecastSimulation(
  city: CitySnapshot,
  inputs: ForecastInputs
): ForecastSimulationResult {
  const basePm25 = city.concentrations.pm25;
  const baseWind = Math.max(2, city.forecastBaseline.windKmh);
  const baseTraffic = Math.max(20, city.forecastBaseline.trafficBurningPct);
  const startHour = city.forecastBaseline.startHour24 ?? 8;

  // Wind dispersion ratio: calm wind (<5 km/h) traps pollutants; brisk wind (>18 km/h) dilutes
  const effectiveWind = Math.max(2, inputs.windKmh);
  const windFactor = Math.pow((baseWind + 4) / (effectiveWind + 4), 0.72);

  // Wet deposition (washout): rain scrubs PM2.5 efficiently up to ~55% reduction in heavy rain
  const rainDiff = Math.max(0, inputs.rainMmHr) - city.forecastBaseline.rainMmHr;
  const rainFactor = Math.max(0.38, Math.min(1.15, Math.exp(-0.075 * rainDiff)));

  // Source strength ratio from traffic & evening biomass/trash burning
  const emissionFactor = 0.28 + 0.72 * (inputs.trafficBurningPct / baseTraffic);

  const points: ForecastPoint[] = city.forecastBaseline.hourlyFactors.map((diurnalFactor, idx) => {
    const hour24 = (startHour + idx) % 24;
    const isEveningWindow = hour24 >= 18 || hour24 <= 1;
    const burningAmplifier = isEveningWindow
      ? 1 + ((inputs.trafficBurningPct - baseTraffic) / 100) * 0.18
      : 1;

    const rawPm25 =
      basePm25 * diurnalFactor * windFactor * rainFactor * emissionFactor * burningAmplifier;
    const pm25 = Math.max(6, Math.round(rawPm25));
    const subIndex = calculatePollutantSubIndex('pm25', pm25);

    return {
      hourOffset: idx,
      label: formatHourLabel(startHour, idx),
      pm25,
      subIndex,
      category: getCategoryForAqi(subIndex),
    };
  });

  const totalPm25 = points.reduce((acc, p) => acc + p.pm25, 0);
  const meanPm25 = Math.round(totalPm25 / points.length);

  let peakPoint = points[0];
  for (const pt of points) {
    if (pt.pm25 > peakPoint.pm25) {
      peakPoint = pt;
    }
  }

  // Find the lowest-PM2.5 consecutive 2-hour window (3 hourly points spanning 2 hours)
  let bestStart = 0;
  let bestAvg = Infinity;
  for (let i = 0; i < points.length - 2; i++) {
    const windowAvg = (points[i].pm25 + points[i + 1].pm25 + points[i + 2].pm25) / 3;
    if (windowAvg < bestAvg) {
      bestAvg = windowAvg;
      bestStart = i;
    }
  }

  const bestAvgRounded = Math.round(bestAvg);
  const bestSubIndex = calculatePollutantSubIndex('pm25', bestAvgRounded);

  return {
    points,
    meanPm25,
    peakPm25: peakPoint.pm25,
    peakHourLabel: peakPoint.label,
    projectedCategory: getCategoryForAqi(calculatePollutantSubIndex('pm25', meanPm25)),
    bestWindow: {
      startIndex: bestStart,
      endIndex: bestStart + 2,
      label: `${points[bestStart].label} – ${points[bestStart + 2].label}`,
      avgPm25: bestAvgRounded,
      category: getCategoryForAqi(bestSubIndex),
    },
  };
}
