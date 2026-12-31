# Railway 3D — Experience. Explore. Book.

**India's immersive 3D railway discovery, visualization, and ticket reservation platform.** Explore authentic Indian Railways trains across a cinematic steel arch viaduct, enter metric-accurate 3D coach interiors, inspect your exact seat and window view in first-person perspective, and reserve seats using a transactional, conflict-safe backend.

> **Important Simulation Disclosure**
> All train schedules, fares, seat inventory, PNR references (`SIM-` prefix), and sandbox payment transactions operate in **explicitly labelled demonstration mode**. This application is **not** affiliated with or connected to IRCTC, does **not** issue real railway tickets, and never collects or charges real card details.

---

## Table of Contents

- [Highlights](#highlights)
- [Application Screens & Routes](#application-screens--routes)
- [3D Architecture & Photorealistic Assets](#3d-architecture--photorealistic-assets)
- [Physics & Moving Train Simulation](#physics--moving-train-simulation)
- [Database & Atomic Reservation Engine](#database--atomic-reservation-engine)
- [API Reference](#api-reference)
- [Tech Stack & Package Versions](#tech-stack--package-versions)
- [Local Development Setup](#local-development-setup)
- [Testing & Verification](#testing--verification)
- [Deploy to Vercel](#deploy-to-vercel)
- [Supabase Production Migration](#supabase-production-migration)
- [Project Structure](#project-structure)
- [Security Notes](#security-notes)

---

## Highlights

- **Exact Cinematic UI/UX**: Full-bleed golden-hour **Vande Bharat Express** hero banner with transparent pill navbar, attached tabbed glass search bar (`Train Search` | `3D Explorer` | `Popular Trains`), dark obsidian 3D Explorer studio, left-sidebar filtered train results, and floating frosted Seat Inspector card.
- **Blender 5.3 GLB Fleet + Procedural PBR Materials**: Real metric-scale `.blend` source files and optimized `.glb` exports upgraded in Three.js to `MeshPhysicalMaterial` (automotive clearcoat body paint, reflective dark tinted glazing, brushed stainless steel rims, weathered bogies, woven Chair Car twill fabric, terrazzo vinyl flooring).
- **Engineered Steel Arch Deck-Truss Viaduct**: 360 m concrete-and-steel railway bridge spanning a textured canyon river gorge with board-formed piers, riveted box arches, diagonal X-bracing, crushed granite ballast, rusted-web/brushed-head broad-gauge rails, 25 kV catenary portals, alpha-cutout botanical foliage, drifting clouds, and animated water ripples.
- **4 Real-Time Lighting Moods**: **Golden Hour**, **Daytime**, **Cloudy**, and **Night** (with headlight volumetric cone and warm coach illumination).
- **Continuous Synchronized Physics**: Catmull-Rom track curve with tangential quaternion orientation, inertia-based acceleration/cruise/deceleration, exact rolling-without-slipping wheel spin (`θ = s / 0.476`), subtle rail-joint suspension, 5 drone tracking camera presets, `Pause` / `Resume` / `Restart`, and `prefers-reduced-motion` support.
- **Conflict-Safe Reservations**: Atomic seat holds (`BEGIN IMMEDIATE` locally / `FOR UPDATE` row locks in Supabase PostgreSQL), double-booking prevention, automatic hold expiration, HMAC-signed payment webhook verification with idempotency, and instant seat release on cancellation.

---

## Application Screens & Routes

| Route | Purpose |
| --- | --- |
| `/` | Full-bleed hero with tabbed glass search (`Train Search`, live `3D Explorer`, `Popular Trains`), bottom feature strip, `Watch Demo` onboarding tour, live **Steel Arch Viaduct** simulation showcase, and 6-train fleet grid. |
| `/trains` | Dark header bar, left sticky **Filters** sidebar (Train Type & Class checkboxes), sorting (Departure, Duration, Lowest Fare), and horizontal cards with photorealistic thumbnails, `Fastest` badge, fare `per person`, and **`View 3D →`**. |
| `/explore/[trainNumber]` | Dark studio cockpit with **`Exterior \| Interior \| Features`** pill switcher. Exterior shows right spec card + `Rotate / Zoom / Reset`. Interior shows Coach switcher, floating seat legend (`Available`, `Selected`, `Booked`, `Unavailable`), `2D Chart` fallback, first-person `Seat View`, and floating Seat Inspector (`Seat No. X`, photo preview, window view strip, **`Confirm Seat →`**). |
| `/checkout?holdId=...` | Live 8-minute hold countdown, passenger details form, authoritative server-side fare breakdown (Base + 5% GST + ₹40 fee), HMAC-signed payment sandbox, and confirmed `SIM-` ticket screen. |
| `/dashboard` | Passenger portal with session/profile bookings, cancellation with instant seat release, payment history, saved preferences, and demo sign-in. |
| `/admin` | Role-protected operations console with live inventory KPIs, fleet active/pause controls, 3D GLB asset registry, recent reservations, and audit logs. |

### Initial Seeded Fleet (6 Indian Railways Expresses)

| Train # | Name | Type | Route | Max Speed | Classes |
| --- | --- | --- | --- | --- | --- |
| `22436` | Vande Bharat Express | Vande Bharat | NDLS → BSB | 160 km/h | CC, EC |
| `12952` | Mumbai Rajdhani Express | Rajdhani | NDLS → MMCT | 130 km/h | 1A, 2A, 3A |
| `12002` | New Delhi Shatabdi Express | Shatabdi | NDLS → RKMP | 150 km/h | EC, CC |
| `12213` | Yesvantpur Duronto Express | Duronto | YPR → DEE | 130 km/h | 1A, 2A, 3A, SL |
| `22914` | Humsafar Express | Humsafar | NDLS → BDTS | 130 km/h | 3A |
| `12909` | Bandra Garib Rath Express | Garib Rath | BDTS → NZM | 130 km/h | 3A |

---

## 3D Architecture & Photorealistic Assets

### Blender 5.3 Source Files & Exported GLBs (< 1 MB total)
Detailed specifications live in [`blender/documentation/ASSET_SPECIFICATIONS.md`](blender/documentation/ASSET_SPECIFICATIONS.md):

| Asset | GLB Path | Size | Description |
| --- | --- | --- | --- |
| Vande Bharat DTC | `public/models/trains/vande_bharat_dtc.glb` | 339 KB | Aerodynamic nose power car, wraparound cab windshield, conformal royal-blue/saffron stripes, LED DRLs & headlights, plug doors, HVAC pods, broad-gauge bogies, gangway. |
| Vande Bharat Coach | `public/models/trains/vande_bharat_coach.glb` | 278 KB | Intermediate trailer coach with raised single-arm high-voltage pantograph & ceramic insulators. |
| WAP-7 Locomotive | `public/models/trains/wap7_locomotive.glb` | 223 KB | Co-Co electric locomotive hauling Rajdhani, Shatabdi, Duronto, Humsafar & Garib Rath consists. |
| Chair Car Interior | `public/models/coaches/cc_interior.glb` | 104 KB | Light-tight sealed interior shell (`18.4 × 3.1 × 2.48 m`) with open panoramic windows, overhead luggage racks, ceiling cove lighting, and sliding vestibule doors. |
| Chair Car Seat | `public/models/coaches/cc_seat.glb` | 57 KB | Ergonomic reclining seat with white antimacassar headrest cover, armrests, pedestal, and folding rear tray table. |

### Procedural Canvas PBR Textures (`src/three/pbrTextures.ts`)
Zero external CDN textures — all textures generate offline and are cached as GPU singletons:
- **Board-formed concrete** (`map`, `bumpMap`, `roughnessMap`) with vertical shuttering seams, tie-rod holes, and rain streaks.
- **Weathered riveted structural steel** with plate seams, rivets, and oxide patina.
- **Brushed stainless steel / aluminium** for worn railheads, bogie rims, and interior handrails.
- **Crushed granite ballast** with rusty brake-dust mottling.
- **Woven twill upholstery fabric** & **speckled slate terrazzo flooring** for close-up seat/cabin realism.
- **Animated river ripple bump map** + **alpha-cutout botanical leaf-cluster cards** for feathered natural tree crowns.

### Photorealistic UI Imagery (`public/images/`)
- `hero-vande-bharat.jpg` — Dusk golden-hour Vande Bharat platform hero banner.
- `train-vande-bharat.jpg`, `train-rajdhani.jpg`, `train-shatabdi.jpg` — Train result & fleet thumbnails.
- `seat-preview.jpg` — Navy Executive Chair Car window seat preview inside the Seat Inspector card.

---

## Physics & Moving Train Simulation

Implemented in [`src/three/trainSimulation.ts`](src/three/trainSimulation.ts) and [`src/components/train/HeroTrainPreview.tsx`](src/components/train/HeroTrainPreview.tsx):

- **Single authoritative `useFrame` controller** driving all 4 Vande Bharat coaches without React per-frame re-renders.
- **Track alignment**: `CatmullRomCurve3` flush on `Y = 0` (`Z = 0` broad-gauge centerline) with quaternion tangent orientation and exact `23.6 m` coach pitch.
- **Rolling-without-slipping wheel math**: `wheelAngleRad = totalDistanceM / 0.476` applied to every wheel, inner flange, hub, and axle mesh around its verified GLB axle pivot quaternion (`+90°` X-rotation).
- **Speed profile**: Smooth acceleration (`2.6 m/s²`), stable cruising (`18.0 m/s` ≈ `65 km/h` drone feel), and gentle deceleration (`3.4 m/s²`) near bridge exit.
- **Suspension & joints**: Subtle heave, roll (`< 0.0021 rad`), and pitch rocking over viaduct expansion joints (`26 m` spacing).
- **Zero overhang**: Concrete viaduct deck, steel girders, ballast, rails, and catenary span `360 m` (`[-180 .. +180]`) while looping keeps every coach solidly supported on the track.
- **Tracking cameras**: `Cinematic`, `Steel Arch`, `River Gorge`, `Aerial`, and `Front Nose` smoothly follow the train; manual orbit carries your viewing angle along with the motion.
- **Pause / Resume / Restart**: `Pause` freezes train translation, wheels, suspension, tracking camera, river ripples, drifting clouds, and tree wind sway. `Restart` resets position, speed, wheel angle, and HUD timer back to `0`.

---

## Database & Atomic Reservation Engine

Strict domain rule: **physical seats belong to coaches (`seats`), while availability belongs to a specific journey date (`seat_inventory` with `UNIQUE(journey_id, seat_id)`).**

- **Local Development / Vercel Demo**: Powered by Node 24's built-in `node:sqlite` (`data/railvista.db` locally, automatic `/tmp/railvista.db` fallback when `VERCEL=1`). Seeds automatically on first request with `BEGIN IMMEDIATE` write-lock transactions preventing race conditions.
- **Supabase PostgreSQL Production**: Complete normalized schema in [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) (16+ tables) and Row-Level Security + `FOR UPDATE` row-locking RPCs (`hold_seats_atomic`, `release_expired_holds`) + Realtime broadcast in [`supabase/migrations/002_rls_and_rpcs.sql`](supabase/migrations/002_rls_and_rpcs.sql).
- **Provider Adapter**: [`src/services/railway-provider.ts`](src/services/railway-provider.ts) isolates the `MockRailwayProvider` behind `RailwayProviderAdapter` so an authorized Indian Railways partner API can replace it without touching UI or 3D code.

---

## API Reference

| Method & Endpoint | Description |
| --- | --- |
| `GET /api/stations` | Lists all 19 seeded Indian Railways stations. |
| `GET /api/trains` | Search trains by `from`, `to`, `date`, `travelClass`, `trainType`, `sort`. |
| `GET /api/trains/[trainNumber]` | Train details, route stops, coach list, and per-class availability. |
| `GET /api/inventory?journeyId=&coachId=` | Real-time seat states, coordinates, fares, and hold ownership. |
| `POST /api/holds` | Atomically holds 1–6 seats for 8 minutes (returns `409 Conflict` if already taken). |
| `GET /api/holds/[holdId]` | Returns active hold metadata and expiration timestamp. |
| `GET / POST /api/bookings` | Lists user/session bookings or creates a `PENDING_PAYMENT` booking + payment order. |
| `GET /api/bookings/[id]` | Fetches booking details by ID or `SIM-` PNR. |
| `POST /api/bookings/[id]/cancel` | Cancels booking and atomically releases seats back to `AVAILABLE`. |
| `POST /api/payments/sandbox/process` | Server-side sandbox processor dispatching HMAC-signed webhook verification. |
| `POST /api/payments/webhook` | Authenticated HMAC webhook handler with replay window & event idempotency. |
| `POST /api/auth/login` · `register` · `logout` · `GET /api/auth/me` | Password-hashed (`scrypt`) HMAC cookie authentication. |
| `GET /api/admin/overview` · `PATCH /api/admin/trains/[id]` | Admin-role-protected inventory KPIs, fleet updates, and audit logs. |

---

## Tech Stack & Package Versions

| Layer | Packages |
| --- | --- |
| Framework & UI | `next` `^16.5.3`, `react` `^19.3.1`, `react-dom` `^19.3.1`, `typescript` `^5.8.3`, `tailwindcss` `^4.3.5`, `framer-motion` `^15.1.0`, `lucide-react` `^1.98.0` |
| 3D Engine | `three` `^0.188.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`, **Blender 5.3.1** (GLB export) |
| Validation & Data | `zod` `^4.6.7`, `@supabase/supabase-js` `^2.121.0`, Node 24 built-in `node:sqlite` |
| Testing | `vitest` `^5.1.2`, `@playwright/test` `^1.66.1` |

---

## Local Development Setup

**Prerequisites:** Node.js `22+` / `24+` (recommended for built-in `node:sqlite`).

```bash
git clone https://github.com/SriRamkunamsetty/railvista-3d.git
cd railvista-3d
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

Open **`http://localhost:3000`**. The database initializes and seeds automatically on the first request.

### Seeded Demo Accounts
- **Passenger:** `passenger@railvista.demo` / `demo1234`
- **Admin:** `admin@railvista.demo` / `admin1234`

---

## Testing & Verification

```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run test        # Vitest unit tests (physics + reservation engine)
npm run build       # Next.js 16 Turbopack production build
```

Current automated unit test coverage (`9/9` passing):
- [`tests/unit/reservation.test.ts`](tests/unit/reservation.test.ts): seat layout generation across all 6 classes, route search, concurrent double-booking prevention, HMAC webhook verification & duplicate idempotency, cancellation & seat release, per-date inventory isolation.
- [`tests/unit/trainSimulation.test.ts`](tests/unit/trainSimulation.test.ts): exact wheel rotation `θ = s / R`, pause freeze, smooth acceleration & reset, subtle suspension bounds.

---

## Deploy to Vercel

[`vercel.json`](vercel.json) is preconfigured (`bom1` Mumbai region + immutable caching for `/models/*` GLBs):

1. Visit [vercel.com/new](https://vercel.com/new) and import `SriRamkunamsetty/railvista-3d`.
2. Framework Preset: **Next.js** → click **Deploy**.
3. On Vercel serverless, local SQLite automatically uses `/tmp/railvista.db`. For persistent multi-instance bookings across cold starts, attach Supabase credentials in **Project Settings → Environment Variables**.

Or deploy via CLI:

```bash
npx vercel login
npx vercel --prod
```

---

## Supabase Production Migration

1. Create a Supabase project and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) followed by [`supabase/migrations/002_rls_and_rpcs.sql`](supabase/migrations/002_rls_and_rpcs.sql) in the SQL editor.
2. Copy keys into `.env.local` (or Vercel Environment Variables) using [`.env.example`](.env.example):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `APP_SESSION_SECRET`
   - `PAYMENT_WEBHOOK_SECRET`

---

## Project Structure

```text
railvista-3d/
├── blender/
│   ├── source/           # Original .blend files (Vande Bharat DTC/Coach, WAP-7, CC Interior/Seat)
│   ├── exports/          # Blender preview renders
│   └── documentation/    # ASSET_SPECIFICATIONS.md
├── public/
│   ├── images/           # Photorealistic hero, train cards & seat preview photos
│   ├── models/trains/    # Exported train & locomotive GLBs
│   ├── models/coaches/   # Exported interior & seat GLBs
│   └── logo.jpg          # Custom Railway 3D monogram
├── src/
│   ├── app/              # Next.js App Router pages & REST API routes
│   ├── components/       # Navbar, Footer, HeroExperience, ExplorerWorkspace, OnboardingTour
│   ├── config/           # Fleet definitions, stations, liveries, seat layout generators
│   ├── lib/              # SQLite transactional DB, auth/scrypt/HMAC, Zod validation, utils
│   ├── services/         # RailwayProviderAdapter (mock & future partner interface)
│   ├── three/            # ProceduralNature, pbrTextures, materialUpgrader, trainSimulation, Canvas
│   └── types/            # Domain TypeScript types
├── supabase/migrations/  # PostgreSQL schema, RLS policies & atomic hold RPCs
├── tests/unit/           # Vitest reservation & physics test suites
├── .env.example
├── vercel.json
└── README.md
```

---

## Security Notes

- Never commit `.env.local`, `data/*.db*`, API secrets, or personal access tokens.
- Server-side APIs recompute all fares from authoritative inventory rows — client-submitted prices and payment flags are never trusted.
- Payment webhooks verify HMAC-SHA256 signatures, enforce a 5-minute replay window, and guard against duplicate event processing.
- Rotate any tokens or demo secrets before deploying to production.
