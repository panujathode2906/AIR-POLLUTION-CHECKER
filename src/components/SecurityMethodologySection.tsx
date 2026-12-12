import { Lock, ShieldCheck } from 'lucide-react';
import type { SecurityStatusInfo } from '../types/airQuality.ts';

interface SecurityMethodologySectionProps {
  securityStatus: SecurityStatusInfo | null;
}

export function SecurityMethodologySection({ securityStatus }: SecurityMethodologySectionProps) {
  const hosts = securityStatus?.allowedUpstreamHosts ?? [
    'air-quality-api.open-meteo.com',
    'api.open-meteo.com',
    'geocoding-api.open-meteo.com',
  ];
  const rateLimit = securityStatus?.rateLimitPerMin ?? 60;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Verified Application Security Safeguards */}
      <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-white p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" />
              <span>Privacy &amp; Application Security Safeguards</span>
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              AirAware routes all external atmospheric queries through a hardened server proxy so user
              browsers never communicate directly with third-party data endpoints.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="text-xs font-semibold text-slate-900">Strict Upstream Allowlist</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Outbound requests use HTTPS only, block redirects, enforce 4.5s timeouts, and only target:
            </p>
            <ul className="mt-2 space-y-1 text-[11px] font-mono text-slate-700">
              {hosts.map((host) => (
                <li key={host} className="truncate">
                  · {host}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="text-xs font-semibold text-slate-900">Input &amp; Rate Protection</div>
            <ul className="mt-1.5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                · Coordinates bounded strictly to latitude <span className="font-mono">[-90, 90]</span>{' '}
                and longitude <span className="font-mono">[-180, 180]</span>.
              </li>
              <li>
                · City search strings sanitized and capped at 60 characters.
              </li>
              <li>
                · Sliding-window API rate limiter enforced at{' '}
                <span className="font-mono tabular-nums">{rateLimit} req/min</span> per IP.
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="text-xs font-semibold text-slate-900">Browser &amp; Header Hygiene</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Enforces Content-Security-Policy, <span className="font-mono">nosniff</span> MIME
              protection, strict referrer rules, and disables unused browser hardware permissions
              (camera, microphone, geolocation).
            </p>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70">
            <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-600" />
              <span>Zero-PII Location Policy</span>
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              City selections and coordinate lookups are processed ephemerally in memory and never
              persisted to databases, cookies, or third-party trackers.
            </p>
          </div>
        </div>
      </div>

      {/* Right: Scientific Methodology & Next Steps */}
      <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900">
          Calculation &amp; Data Provenance
        </h3>

        <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
          <p>
            <strong className="text-slate-900">India NAQI Sub-Index:</strong> Linear piece-wise
            interpolation across official CPCB concentration bands. Carbon monoxide readings from
            upstream models (reported in µg/m³) are converted to mg/m³ before applying the 8-hour
            NAQI scale.
          </p>
          <p>
            <strong className="text-slate-900">Live Feed + Offline Resilience:</strong> When live
            Open-Meteo CAMS atmospheric grids respond, readings reflect current hourly estimates and
            local weather. If external networks are blocked or unavailable, built-in city snapshots
            keep all six Indian cities interactive with explicit source labelling.
          </p>
          <p>
            <strong className="text-slate-900">Dispersion Teaching Model:</strong> The 24-hour
            simulator scales baseline hourly curves using turbulent wind dilution, exponential rain
            washout, and evening biomass burning amplification for educational exploration.
          </p>
        </div>
      </div>
    </div>
  );
}
