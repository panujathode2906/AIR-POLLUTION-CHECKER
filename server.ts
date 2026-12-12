import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITY_SNAPSHOTS } from './src/data/cities.ts';
import type { CitySnapshot, CoreCityId, GeocodeResult, HistoryPoint, SecurityStatusInfo } from './src/types/airQuality.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_UPSTREAM_HOSTS = [
  'air-quality-api.open-meteo.com',
  'api.open-meteo.com',
  'geocoding-api.open-meteo.com',
] as const;

const CORE_CITY_MAP = new Map<CoreCityId, CitySnapshot>(
  CITY_SNAPSHOTS.map((city) => [city.id as CoreCityId, city])
);

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const MAX_RATE_BUCKET_ENTRIES = 2_000;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function apiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const key = getClientIp(req);

  if (rateBuckets.size >= MAX_RATE_BUCKET_ENTRIES) {
    for (const [entryKey, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(entryKey);
      }
    }
    if (rateBuckets.size >= MAX_RATE_BUCKET_ENTRIES) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }
  }

  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS };
    rateBuckets.set(key, bucket);
  } else {
    bucket.count += 1;
  }

  const remaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - bucket.count);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

  if (bucket.count > RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: 'Too many requests. Please wait briefly before refreshing air quality data.',
    });
    return;
  }

  next();
}

function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');

  const scriptSrc = IS_PROD ? "script-src 'self'" : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";
  const csp = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  res.setHeader('Content-Security-Policy', csp);
  if (IS_PROD) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

function sanitizeLabel(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^\p{L}\p{N}\s,.-]/gu, '').trim().slice(0, 60);
  return cleaned.length > 0 ? cleaned : fallback;
}

function parseFiniteCoordinate(raw: unknown, min: number, max: number): number | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return Number(num.toFixed(4));
}

async function safeUpstreamFetch(rawUrl: string): Promise<unknown> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Upstream protocol blocked');
  }
  if (!ALLOWED_UPSTREAM_HOSTS.includes(parsed.hostname as (typeof ALLOWED_UPSTREAM_HOSTS)[number])) {
    throw new Error('Upstream host not in allowlist');
  }

  const response = await fetch(parsed.toString(), {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(4500),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'AirAware-Server/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Upstream HTTP ${response.status}`);
  }

  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > 1_500_000) {
    throw new Error('Upstream payload too large');
  }

  return response.json();
}

function degreesToCardinal(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16;
  return dirs[idx];
}

function weatherCodeToText(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Haze / mist';
  if (code >= 51 && code <= 67) return 'Light to moderate rain';
  if (code >= 71 && code <= 77) return 'Snow / wintry mix';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair conditions';
}

function buildSkylineNote(name: string, aqiPm25: number): string {
  if (aqiPm25 <= 30) return `${name} horizon under crisp atmospheric visibility`;
  if (aqiPm25 <= 60) return `${name} urban basin with light surface scatter`;
  if (aqiPm25 <= 90) return `${name} skyline softened by suspended urban haze`;
  return `${name} skyline veiled in dense particulate smog`;
}

function toSafeNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

interface OpenMeteoAirQualityResponse {
  hourly?: {
    time?: string[];
    pm10?: Array<number | null>;
    pm2_5?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    precipitation?: number;
    weather_code?: number;
  };
  hourly?: {
    time?: string[];
    visibility?: Array<number | null>;
  };
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    name?: string;
    admin1?: string;
    country?: string;
    country_code?: string;
    latitude?: number;
    longitude?: number;
  }>;
}

function getCurrentIstDateHourPrefix(): { isoHour: string; hour24: number; displayTime: string } {
  const now = new Date();
  const istString = now.toLocaleString('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  // en-CA yields "YYYY-MM-DD, HH:MM"
  const [datePart, timePart] = istString.split(',').map((s) => s.trim());
  const [hh, mm] = (timePart || '08:30').split(':');
  const hour24 = Number(hh) % 24;
  return {
    isoHour: `${datePart}T${hour24.toString().padStart(2, '0')}:00`,
    hour24,
    displayTime: `${hour24.toString().padStart(2, '0')}:${mm || '00'} IST`,
  };
}

async function fetchLiveLocationData(
  lat: number,
  lon: number,
  name: string,
  state: string,
  baseTemplate: CitySnapshot
): Promise<CitySnapshot> {
  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', String(lat));
  aqUrl.searchParams.set('longitude', String(lon));
  aqUrl.searchParams.set(
    'hourly',
    'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set('past_days', '1');
  aqUrl.searchParams.set('forecast_days', '2');
  aqUrl.searchParams.set('timezone', 'Asia/Kolkata');

  const wxUrl = new URL('https://api.open-meteo.com/v1/forecast');
  wxUrl.searchParams.set('latitude', String(lat));
  wxUrl.searchParams.set('longitude', String(lon));
  wxUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code'
  );
  wxUrl.searchParams.set('hourly', 'visibility');
  wxUrl.searchParams.set('forecast_days', '1');
  wxUrl.searchParams.set('timezone', 'Asia/Kolkata');

  const [aqRaw, wxRaw] = await Promise.all([
    safeUpstreamFetch(aqUrl.toString()) as Promise<OpenMeteoAirQualityResponse>,
    safeUpstreamFetch(wxUrl.toString()) as Promise<OpenMeteoWeatherResponse>,
  ]);

  const times = aqRaw.hourly?.time;
  if (!Array.isArray(times) || times.length < 24) {
    throw new Error('Incomplete hourly air quality series');
  }

  const istNow = getCurrentIstDateHourPrefix();
  let currentIdx = times.findIndex((t) => t === istNow.isoHour);
  if (currentIdx < 0) {
    currentIdx = Math.min(24, Math.floor(times.length / 2));
  }

  const pm25Arr = aqRaw.hourly?.pm2_5 || [];
  const pm10Arr = aqRaw.hourly?.pm10 || [];
  const no2Arr = aqRaw.hourly?.nitrogen_dioxide || [];
  const so2Arr = aqRaw.hourly?.sulphur_dioxide || [];
  const o3Arr = aqRaw.hourly?.ozone || [];
  const coArr = aqRaw.hourly?.carbon_monoxide || [];

  const pm25 = Math.max(2, Math.round(toSafeNumber(pm25Arr[currentIdx], baseTemplate.concentrations.pm25)));
  const pm10 = Math.max(4, Math.round(toSafeNumber(pm10Arr[currentIdx], baseTemplate.concentrations.pm10)));
  const no2 = Math.max(1, Math.round(toSafeNumber(no2Arr[currentIdx], baseTemplate.concentrations.no2)));
  const so2 = Math.max(1, Math.round(toSafeNumber(so2Arr[currentIdx], baseTemplate.concentrations.so2)));
  const o3 = Math.max(2, Math.round(toSafeNumber(o3Arr[currentIdx], baseTemplate.concentrations.o3)));
  // Open-Meteo CO is in µg/m³; India NAQI uses mg/m³
  const coUg = toSafeNumber(coArr[currentIdx], baseTemplate.concentrations.co * 1000);
  const co = Number(Math.max(0.05, coUg / 1000).toFixed(2));

  // Build 24h forecast factors relative to current pm25
  const hourlyFactors: number[] = [];
  for (let offset = 0; offset < 24; offset++) {
    const idx = Math.min(times.length - 1, currentIdx + offset);
    const val = toSafeNumber(pm25Arr[idx], pm25);
    const ratio = Number(Math.max(0.35, Math.min(2.2, val / Math.max(5, pm25))).toFixed(2));
    hourlyFactors.push(ratio);
  }

  // Build past 24h history ending at currentIdx
  const history24h: HistoryPoint[] = [];
  const histStart = Math.max(0, currentIdx - 23);
  for (let idx = histStart; idx <= currentIdx; idx++) {
    const timeLabel = (times[idx] || '').slice(11, 16) || '00:00';
    history24h.push({
      label: timeLabel,
      pm25: Math.max(2, Math.round(toSafeNumber(pm25Arr[idx], pm25))),
      pm10: Math.max(4, Math.round(toSafeNumber(pm10Arr[idx], pm10))),
      no2: Math.max(1, Math.round(toSafeNumber(no2Arr[idx], no2))),
    });
  }

  const wxCur = wxRaw.current || {};
  const windKmh = Math.max(1, Math.round(toSafeNumber(wxCur.wind_speed_10m, baseTemplate.weather.windKmh)));
  const rainMmHr = Number(Math.max(0, toSafeNumber(wxCur.precipitation, 0)).toFixed(1));
  const visMeters = wxRaw.hourly?.visibility?.[0];
  const visibilityKm = Number(
    Math.max(0.4, Math.min(25, toSafeNumber(visMeters, baseTemplate.weather.visibilityKm * 1000) / 1000)).toFixed(1)
  );

  return {
    ...baseTemplate,
    name,
    state,
    lat,
    lon,
    dataSource: 'live',
    upstreamProvider: 'Open-Meteo CAMS Atmospheric Model',
    stationNote: `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E · Live CAMS Grid`,
    snapshotTime: `${istNow.displayTime} · Live Feed`,
    skylineSummary:
      baseTemplate.id === 'custom' ? buildSkylineNote(name, pm25) : baseTemplate.skylineSummary,
    weather: {
      tempC: Math.round(toSafeNumber(wxCur.temperature_2m, baseTemplate.weather.tempC)),
      humidityPct: Math.round(toSafeNumber(wxCur.relative_humidity_2m, baseTemplate.weather.humidityPct)),
      windKmh,
      windDirection: degreesToCardinal(toSafeNumber(wxCur.wind_direction_10m, 270)),
      visibilityKm,
      condition: weatherCodeToText(toSafeNumber(wxCur.weather_code, 1)),
    },
    concentrations: { pm25, pm10, no2, so2, o3, co },
    forecastBaseline: {
      windKmh,
      rainMmHr,
      trafficBurningPct: baseTemplate.forecastBaseline.trafficBurningPct,
      startHour24: istNow.hour24,
      hourlyFactors,
    },
    history24h: history24h.length >= 6 ? history24h : baseTemplate.history24h,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '16kb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/security-status', (_req: Request, res: Response) => {
    const status: SecurityStatusInfo = {
      cspEnabled: true,
      rateLimitPerMin: RATE_LIMIT_MAX_REQUESTS,
      allowedUpstreamHosts: [...ALLOWED_UPSTREAM_HOSTS],
      piiStored: false,
      coordinateBoundsValidated: true,
      tlsUpstreamOnly: true,
    };
    res.json(status);
  });

  app.get('/api/geocode', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 60 || !/^[a-zA-Z0-9\s,.-]+$/.test(rawQuery)) {
      res.status(400).json({
        error: 'Enter 2 to 60 standard characters for a city or town name.',
      });
      return;
    }

    try {
      const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
      url.searchParams.set('name', rawQuery);
      url.searchParams.set('count', '8');
      url.searchParams.set('language', 'en');
      url.searchParams.set('format', 'json');

      const data = (await safeUpstreamFetch(url.toString())) as OpenMeteoGeocodeResponse;
      const items = Array.isArray(data.results) ? data.results : [];

      const sorted = [...items].sort((a, b) => {
        const aIn = a.country_code === 'IN' ? 0 : 1;
        const bIn = b.country_code === 'IN' ? 0 : 1;
        return aIn - bIn;
      });

      const results: GeocodeResult[] = sorted
        .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
        .slice(0, 6)
        .map((item) => ({
          name: sanitizeLabel(item.name, 'Location'),
          state: sanitizeLabel(item.admin1, sanitizeLabel(item.country, 'India')),
          country: sanitizeLabel(item.country, 'India'),
          lat: Number(Number(item.latitude).toFixed(4)),
          lon: Number(Number(item.longitude).toFixed(4)),
        }));

      res.json({ results });
    } catch {
      res.status(503).json({
        error: 'Location search is temporarily unavailable offline. Choose one of the six built-in Indian cities.',
      });
    }
  });

  app.get('/api/air-quality', async (req: Request, res: Response) => {
    const cityParam = typeof req.query.cityId === 'string' ? req.query.cityId.trim().toLowerCase() : '';

    if (cityParam && CORE_CITY_MAP.has(cityParam as CoreCityId)) {
      const snapshot = CORE_CITY_MAP.get(cityParam as CoreCityId)!;
      try {
        const live = await fetchLiveLocationData(
          snapshot.lat,
          snapshot.lon,
          snapshot.name,
          snapshot.state,
          snapshot
        );
        res.json({ city: live });
      } catch {
        res.json({ city: snapshot });
      }
      return;
    }

    const lat = parseFiniteCoordinate(req.query.lat, -90, 90);
    const lon = parseFiniteCoordinate(req.query.lon, -180, 180);

    if (lat === null || lon === null) {
      res.status(400).json({
        error: 'Provide a valid built-in cityId or bounded latitude/longitude coordinates.',
      });
      return;
    }

    const name = sanitizeLabel(req.query.name, 'Selected Location');
    const state = sanitizeLabel(req.query.state, 'India');
    const template: CitySnapshot = {
      ...CITY_SNAPSHOTS[1],
      id: 'custom',
      name,
      state,
      lat,
      lon,
      skylineSummary: buildSkylineNote(name, 45),
    };

    try {
      const live = await fetchLiveLocationData(lat, lon, name, state, template);
      res.json({ city: live });
    } catch {
      res.status(503).json({
        error: 'Live atmospheric feed is unreachable for custom coordinates in this environment. Built-in snapshots remain available.',
      });
    }
  });

  app.get('/api/download-zip', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(__dirname, 'airaware-website.zip'),
      path.resolve(__dirname, 'public', 'airaware-website.zip'),
      path.resolve(__dirname, 'dist', 'airaware-website.zip'),
    ];
    const zipPath = candidates.find(
      (candidate) => candidate.startsWith(__dirname + path.sep) && fs.existsSync(candidate)
    );
    if (!zipPath) {
      res.status(404).json({ error: 'Website archive not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="airaware-website.zip"');
    res.sendFile(zipPath);
  });

  // Catch-all for unknown /api/* routes so they never fall through to HTML
  app.all('/api/{*splat}', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { maxAge: '1d' }));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use((_err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ error: 'Internal server error.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AirAware server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AirAware server:', err);
  process.exit(1);
});
