# AirAware

**AirAware** is an interactive air quality web application built around India's National Air Quality Index (NAQI). It pairs live atmospheric data (with curated offline snapshots for six Indian cities) with an educational 24-hour PM2.5 dispersion forecast and tailored health guidance.

---

## Features

- **Understand**
  - City selector for **Lonavla, Pune, Mumbai, Bengaluru, Chennai, and Delhi**, plus a **Search any city** location picker.
  - Hero summary displaying the headline India NAQI score, severity category, dominant pollutant, and live weather conditions.
  - Dynamic city skyline visualization that progressively fades behind an atmospheric haze layer as air quality worsens.
  - Expandable six-pollutant breakdown (**PM2.5, PM10, NO₂, SO₂, O₃, CO**) detailing emission sources, national standards, and health effects.

- **Monitor**
  - Calculates sub-indices using official **CPCB NAQI** breakpoints (0–500 across Good, Satisfactory, Moderate, Poor, Very Poor, and Severe) and highlights the governing pollutant.
  - Interactive 24-hour pollutant history chart comparing `PM2.5`, `PM10`, and `NO₂` against India's 24-hour NAAQ safe limits.

- **Health Advice**
  - Personalized outdoor activity, indoor precautions, symptom watch, and mask/respirator guidance across five profiles:
    - Healthy adult
    - Child
    - Older adult
    - Asthma, heart, or lung condition
    - Runner or outdoor worker

- **Predict**
  - Interactive 24-hour PM2.5 teaching simulator with sliders for **wind speed**, **rainfall intensity**, and **traffic / biomass burning**.
  - Dynamically identifies the **best two-hour outdoor window** and compares simulated conditions against the city baseline.
  - *Note: This simulator is an educational dispersion model, not an official CPCB or SAFAR bulletin.*

---

## Security & Privacy Safeguards

All external atmospheric and geocoding lookups pass through the Express backend (`server.ts`):

- **Upstream Allowlist & SSRF Protection**: Outbound requests use HTTPS only, disable redirects, enforce a 4.5s timeout, and restrict hosts to `air-quality-api.open-meteo.com`, `api.open-meteo.com`, and `geocoding-api.open-meteo.com`.
- **Input & Coordinate Validation**: City search queries are pattern-validated and capped at 60 characters; coordinates are strictly bounded to latitude `[-90, 90]` and longitude `[-180, 180]`.
- **Rate Limiting & Payload Caps**: Sliding-window per-IP rate limiting (`60 req/min` on `/api/*`), `16 KB` JSON body limit, and sanitized error responses.
- **Browser Security Headers**: Enforces `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, and `Permissions-Policy` (disabling camera, microphone, and geolocation).
- **Zero-PII Design**: Searches and coordinates are processed ephemerally in memory and never persisted to databases or third-party trackers.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, Lucide React
- **Backend**: Node.js, Express (`server.ts`)
- **Data Sources**: Open-Meteo Air Quality (CAMS), Weather, and Geocoding APIs with built-in sample snapshot fallback

---

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node 22)
- npm

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Optional: copy environment template
cp .env.example .env

# 3. Start the Express + Vite development server on port 3000
npm run dev
