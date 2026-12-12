import type { HealthProfileId, NaqiCategory, PollutantId } from '../types/airQuality';
import { POLLUTANT_METADATA } from '../data/cities';

export interface HealthProfileOption {
  id: HealthProfileId;
  label: string;
  shortDesc: string;
}

export interface HealthGuidance {
  riskLevel: 'Low' | 'Guarded' | 'Elevated' | 'High' | 'Severe';
  headline: string;
  outdoorActivity: string;
  maskGuidance: {
    recommendation: string;
    detail: string;
  };
  indoorPrecautions: string;
  watchFor: string;
}

export const HEALTH_PROFILES: HealthProfileOption[] = [
  {
    id: 'healthy',
    label: 'Healthy adult',
    shortDesc: 'No chronic cardiac or respiratory conditions',
  },
  {
    id: 'child',
    label: 'Child',
    shortDesc: 'Developing lungs, faster breathing rate per kg',
  },
  {
    id: 'older',
    label: 'Older adult',
    shortDesc: '65+ years, higher cardiovascular sensitivity',
  },
  {
    id: 'sensitive',
    label: 'Asthma, heart, or lung condition',
    shortDesc: 'Asthma, COPD, coronary disease, or arrhythmias',
  },
  {
    id: 'active',
    label: 'Runner or outdoor worker',
    shortDesc: 'Sustained deep breathing or long shift outdoors',
  },
];

function getSeverityTier(category: NaqiCategory): number {
  switch (category) {
    case 'Good':
      return 0;
    case 'Satisfactory':
      return 1;
    case 'Moderate':
      return 2;
    case 'Poor':
      return 3;
    case 'Very Poor':
      return 4;
    case 'Severe':
      return 5;
  }
}

export function getHealthGuidance(
  profile: HealthProfileId,
  category: NaqiCategory,
  aqi: number,
  prominentPollutant: PollutantId
): HealthGuidance {
  const tier = getSeverityTier(category);
  const pollutantName = POLLUTANT_METADATA[prominentPollutant].symbol;

  // Adjust effective sensitivity tier up for vulnerable or high-intake groups
  const sensitivityBoost =
    profile === 'sensitive' ? 1 : profile === 'child' || profile === 'older' || profile === 'active' ? 0.5 : 0;
  const effective = Math.min(5, tier + sensitivityBoost);

  if (tier === 0) {
    return {
      riskLevel: 'Low',
      headline: `Air is clean (AQI ${aqi}). Ideal conditions for outdoor time.`,
      outdoorActivity:
        profile === 'active'
          ? 'Full training intensity or outdoor shifts are safe with normal hydration.'
          : 'Enjoy parks, walks, and open-window ventilation freely.',
      maskGuidance: {
        recommendation: 'No mask required',
        detail: 'Particulate and gas levels sit well below national safe thresholds.',
      },
      indoorPrecautions: 'Open windows during mid-morning and afternoon for natural cross-ventilation.',
      watchFor: `Routine awareness only; ${pollutantName} remains in the Good band.`,
    };
  }

  if (effective < 2) {
    return {
      riskLevel: 'Guarded',
      headline: `Generally acceptable air (AQI ${aqi}), with ${pollutantName} as the main driver.`,
      outdoorActivity:
        profile === 'sensitive'
          ? 'Keep exertion moderate and avoid lingering right beside busy traffic junctions.'
          : 'Normal outdoor activity is fine; prefer green routes away from construction dust.',
      maskGuidance: {
        recommendation: profile === 'sensitive' ? 'Optional N95 near traffic' : 'No mask required for routine trips',
        detail:
          profile === 'sensitive'
            ? 'Carry a well-fitting N95/FFP2 mask when commuting through dense intersections.'
            : 'Surgical or cloth masks do not block fine PM2.5; reserve N95s for dusty corridors.',
      },
      indoorPrecautions: 'Ventilate rooms during mid-afternoon when dispersion is strongest.',
      watchFor:
        profile === 'sensitive'
          ? 'Keep quick-relief inhalers accessible if you feel mild chest tightness.'
          : 'Unusually sensitive individuals may notice minor throat dryness.',
    };
  }

  if (effective < 3) {
    return {
      riskLevel: 'Elevated',
      headline: `Noticeable pollution load (AQI ${aqi}, driven by ${pollutantName}).`,
      outdoorActivity:
        profile === 'active'
          ? 'Shift intense runs or heavy outdoor labour to the cleanest 2-hour window and shorten duration by 25%.'
          : profile === 'child' || profile === 'older'
            ? 'Keep outdoor play or walks gentle and brief; avoid rush-hour roadsides.'
            : profile === 'sensitive'
              ? 'Reduce prolonged outdoor exertion; stay indoors during peak morning and evening haze.'
              : 'Normal errands are okay, but trim long vigorous outdoor workouts.',
      maskGuidance: {
        recommendation:
          profile === 'healthy' ? 'N95 recommended on high-traffic commutes' : 'Wear a snug N95 / KN95 outdoors',
        detail:
          'Choose a certified N95/FFP2 respirator pinched firmly over the nose bridge. Simple cloth or surgical masks let fine particles slip around edges.',
      },
      indoorPrecautions:
        'Keep road-facing windows closed during peak traffic; wet-mop floors instead of dry sweeping.',
      watchFor: `Elevated ${pollutantName} can trigger coughing, eye irritation, or wheezing after 30–60 minutes outdoors.`,
    };
  }

  if (effective < 4) {
    return {
      riskLevel: 'High',
      headline: `Unhealthy air quality (AQI ${aqi}). Sensitive groups should limit exposure.`,
      outdoorActivity:
        profile === 'healthy'
          ? 'Move vigorous exercise indoors and restrict outdoor stays to essential errands.'
          : profile === 'active'
            ? 'Move workouts indoors. Outdoor workers should rotate into filtered rest zones and take frequent breaks.'
            : 'Stay indoors as much as possible. Postpone school outdoor sports and morning walks.',
      maskGuidance: {
        recommendation: 'Certified N95 / FFP2 mask required outdoors',
        detail:
          'Verify a tight facial seal with no gaps around cheeks or beard line. Replace masks once breathing resistance rises or straps loosen.',
      },
      indoorPrecautions:
        'Seal window gaps, run a HEPA air purifier on medium-high, and avoid incense, mosquito coils, or frying without an exhaust hood.',
      watchFor: `Shortness of breath, persistent cough, unusual fatigue, or palpitations triggered by ${pollutantName}.`,
    };
  }

  return {
    riskLevel: 'Severe',
    headline: `Hazardous pollution episode (AQI ${aqi}). Minimize all outdoor breathing load.`,
    outdoorActivity:
      profile === 'active'
        ? 'Cancel outdoor training immediately. Outdoor workers require strict shift caps, N95/P100 respirators, and indoor recovery breaks.'
        : 'Remain indoors with minimal physical exertion. Cancel outdoor school, elder, and recreational activities.',
    maskGuidance: {
      recommendation: 'Tightly sealed N95 / FFP2 or N99 mandatory for any step outside',
      detail:
        'Even short trips outside carry significant particulate inhalation. Note that children under 2 should not wear tight respirators; keep infants indoors in filtered air.',
    },
    indoorPrecautions:
      'Keep all exterior doors and windows shut; run HEPA purification continuously in bedrooms and living spaces.',
    watchFor:
      'Seek medical care promptly for wheezing, chest pain, dizziness, or oxygen drop in older adults or cardiac/lung patients.',
  };
}
