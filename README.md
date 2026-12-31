# RailVista 3D — Immersive Indian Railway Booking Platform

Next-generation 3D Indian railway discovery, coach exploration, and ticket reservation platform built with **Blender 5.3 GLB assets**, **Three.js / React Three Fiber**, **Next.js 16 App Router**, **TypeScript (strict)**, **Tailwind CSS v4**, and a **transactional reservation backend** with production-ready **Supabase PostgreSQL** migrations.

> **Important Simulation Notice**
> Schedules, fares, seat inventory, PNR references (`SIM-` prefix), and sandbox payment transactions run in **explicitly labelled demonstration mode**. This platform is **not** connected to IRCTC and does **not** issue real railway tickets or charge payment cards.

## Features Implemented

- **Original Blender 5.3 GLB Fleet & Interior Assets** (`public/models/` & `blender/source/`):
  - `vande_bharat_dtc.glb` — Aerodynamic Vande Bharat Express Driving Trailer Coach (wraparound cab windshield, royal-blue/saffron conformal stripes, LED headlights & DRLs, broad-gauge bogies, plug doors, HVAC pods, accordion gangway).
  - `vande_bharat_coach.glb` — Intermediate Vande Bharat trailer coach with roof-mounted single-arm high-voltage pantograph & ceramic insulators.
  - `wap7_locomotive.glb` — WAP-7 Co-Co electric locomotive hauling Rajdhani, Shatabdi, Duronto, Humsafar & Garib Rath consists.
  - `cc_interior.glb` — Modular Chair Car interior shell with **open panoramic windows** revealing live route-appropriate scenery outside.
  - `cc_seat.glb` — Ergonomic reclining Indian Chair Car seat with white antimacassar headrest cover, armrests, and folding tray table.
- **Full 6-Train Indian Railways Fleet**: Vande Bharat (22436), Mumbai Rajdhani (12952), Shatabdi (12002), Duronto (12213), Humsafar (22914), Garib Rath (12909) with authentic liveries, routes, stops, and coach compositions (1A, 2A, 3A, SL, CC, EC).
- **Interactive 3D Railway Experience**:
  - Station platform exterior with broad-gauge steel rails, concrete sleepers, tactile safety edge, canopy, overhead catenary masts.
  - 5 camera modes: *Full Consist*, *Coach Focus*, *Interior Aisle*, *Inspect Seat*, *Passenger First-Person Window View* (with interior wall/ceiling collision clamps).
  - Moving route-appropriate scenery outside open panoramic windows (toggleable Station Stop / Cruising Preview).
  - Quality presets (*Low / Medium / High / Ultra*) + automatic WebGL fallback to accessible 2D seat chart.
- **Atomic Reservation Engine & Payment Sandbox**:
  - Strict separation of physical seats (`seats`) from per-journey availability (`seat_inventory` with `UNIQUE(journey_id, seat_id)`).
  - Atomic multi-seat holds with `BEGIN IMMEDIATE` write locks preventing concurrent double-booking + automatic hold expiry sweep.
  - Server-side authoritative fare calculation + HMAC-signed payment webhook verification + idempotency guard against duplicate webhook delivery.
- **Dashboards**: Passenger dashboard (trips, cancellations, payment history, profile) and role-protected Admin console (inventory KPIs, fleet & GLB asset management, bookings, audit logs).

## Selected Stack & Versions

- `next` `^16.5.3` · `react` `^19.3.1` · `typescript` `^5.8.3`
- `tailwindcss` `^4.3.5` · `framer-motion` `^15.1.0` · `lucide-react` `^1.98.0`
- `three` `^0.188.0` · `@react-three/fiber` `^9.8.2` · `@react-three/drei` `^10.7.9`
- `zod` `^4.6.7` · `@supabase/supabase-js` `^2.121.0`
- `vitest` `^5.1.2` · `@playwright/test` `^1.66.1`

## Getting Started

```bash
npm install --legacy-peer-deps
npm run dev
```

Visit `http://localhost:3000`. The local persistent SQLite database (`data/railvista.db`, powered by Node 24's built-in `node:sqlite`) initializes and seeds automatically on first request.

### Demo Accounts (Seeded Locally)
- **Passenger:** `passenger@railvista.demo` / `demo1234`
- **Admin:** `admin@railvista.demo` / `admin1234`

### Verification Commands

```bash
npm run typecheck
npm run test
npm run build
```

## Supabase Production Setup

1. Create a Supabase project and execute `supabase/migrations/001_initial_schema.sql` followed by `supabase/migrations/002_rls_and_rpcs.sql`.
2. Copy `.env.example` to `.env.local` and populate `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_SESSION_SECRET`, and `PAYMENT_WEBHOOK_SECRET`.
3. To integrate an authorized Indian Railways booking partner, implement `RailwayProviderAdapter` in `src/services/railway-provider.ts`.

## Deploy to Vercel

The project ships with [`vercel.json`](vercel.json) (long-lived immutable caching for `/models/*` GLBs, `bom1` Mumbai region) and automatic `/tmp/railvista.db` fallback when `VERCEL=1`:

1. Push this folder to a GitHub/GitLab/Bitbucket repository, **or** install the Vercel CLI:
   ```bash
   npx vercel login
   npx vercel --prod
   ```
2. Import the repository at [vercel.com/new](https://vercel.com/new) (Framework Preset: **Next.js**).
3. For persistent multi-instance bookings across serverless cold starts, add your Supabase environment variables from [.env.example](.env.example) (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_SESSION_SECRET`, `PAYMENT_WEBHOOK_SECRET`).

## Documentation

- [Blender Asset Specifications](blender/documentation/ASSET_SPECIFICATIONS.md)
- [Environment Configuration](.env.example)
