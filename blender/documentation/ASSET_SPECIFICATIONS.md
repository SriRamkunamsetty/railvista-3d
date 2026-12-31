# RailVista 3D — Blender Asset Specifications & Production Guide

All primary 3D assets were modeled in **Blender 5.3.1** using **Metric scene units (1 Blender Unit = 1.0 meter)** and exported as binary glTF 2.0 (`.glb`) with Y-up conversion (`export_yup=True`), applied transforms (`export_apply=True`), and PBR `Principled BSDF` materials.

## Coordinate Convention

| Axis | In Blender (Source `.blend`) | In Three.js (Exported `.glb`) |
| --- | --- | --- |
| Length (Front/Rear) | `+X` = Forward, `-X` = Rear | `+X` = Forward, `-X` = Rear |
| Vertical | `+Z` = Up (`Z = 0` is rail top / floor top) | `+Y` = Up (`Y = 0` is rail top / floor top) |
| Width (Left/Right) | `±Y` (Indian Broad Gauge `1.676 m` → `±0.838 m`) | `±Z` (Indian Broad Gauge `1.676 m` → `±0.838 m`) |

## Exported GLB Assets

### 1. `public/models/trains/vande_bharat_dtc.glb`
- **Source:** `blender/source/vande_bharat_dtc.blend`
- **Role:** Vande Bharat Express Driving Trailer Coach (aerodynamic nose power car).
- **Dimensions:** `24.36 m` length × `3.28 m` width × `4.24 m` height (over HVAC pods).
- **Bogies:** 2× 2-axle broad-gauge bogies centered at `X = -7.55 m` and `X = +6.25 m`, wheel radius `0.476 m` (`952 mm` diameter), wheelbase `2.56 m`, flange spacing `1.676 m`.
- **Key Object Hierarchy:** `VB_DTC_BodyShell`, `VB_CabWindshield`, `VB_NoseMask`, `VB_BlueStripe_Lower`, `VB_SaffronStripe_Mid`, `VB_WindowBand_L/R`, `VB_Door_L/R_0/1`, `VB_HL_LED_L/R`, `VB_DRL_L/R`, `VB_HVAC_Pod_0/1`, `VB_Gangway_Bellow`, `VB_Bogie_Rear_*`, `VB_Bogie_Front_*`.
- **Materials:** `VB_PearlWhite` (metallic 0.06, roughness 0.18, coat 0.72), `VB_RoyalBlue`, `VB_SaffronAccent`, `VB_CabGlass`, `VB_CharcoalSkirt`, `VB_RoofGrey`, `VB_SteelRim`, `VB_BogieCast`, `VB_Rubber`, `VB_HeadlightLED`, `VB_DRL_LED`.

### 2. `public/models/trains/vande_bharat_coach.glb`
- **Source:** `blender/source/vande_bharat_coach.blend`
- **Role:** Vande Bharat Express intermediate Trailer Coach with roof-mounted high-voltage single-arm pantograph.
- **Dimensions:** `23.96 m` length (incl. twin accordion gangways) × `3.28 m` width × `5.41 m` height (to pantograph carbon strip).
- **Bogies:** Centered at `X = ±7.45 m`.
- **Key Objects:** `VB_Coach_Body`, `VB_C_WinBand_L/R`, `VB_C_Door_L/R_0/1`, `Panto_BaseFrame`, `Panto_Ins_*`, `Panto_LowerArm`, `Panto_UpperArm`, `Panto_PanHead`, `VB_C_Gangway_0/1`.

### 3. `public/models/trains/wap7_locomotive.glb`
- **Source:** `blender/source/wap7_locomotive.blend`
- **Role:** Indian Railways WAP-7 6,000+ HP electric locomotive hauling Rajdhani, Shatabdi, Duronto, Humsafar, and Garib Rath consists.
- **Dimensions:** `20.92 m` length × `3.21 m` width × `5.55 m` height (raised pantograph).
- **Bogies:** Co-Co 3-axle Flexicoil bogies centered at `X = ±5.85 m`, wheel radius `0.546 m` (`1,092 mm`).
- **Materials:** `WAP7_White`, `WAP7_CrimsonRed`, `WAP7_Charcoal`, `WAP7_SafetyYellow`, `WAP7_Steel`, `WAP7_Glass`, `WAP7_Headlight`, `WAP7_PantoRed`, `WAP7_CeramicInsulator`.

### 4. `public/models/coaches/cc_interior.glb`
- **Source:** `blender/source/cc_interior.blend`
- **Role:** Modular Chair Car (CC) / Executive Chair Car (EC) interior shell with **open panoramic window cutouts** so real-time Three.js route scenery moves outside.
- **Dimensions:** `18.40 m` length × `3.10 m` width × `2.48 m` height (floor top at `Y = 0.0`).
- **Features:** Terrazzo floor + darker aisle runner, dado wall panels, aluminium window sills, structural window pillars on `1.80 m` pitch, overhead luggage racks with brushed aluminium grab rails, curved acoustic ceiling, twin warm LED cove light strips, end bulkheads with sliding vestibule door frames.

### 5. `public/models/coaches/cc_seat.glb`
- **Source:** `blender/source/cc_seat.blend`
- **Role:** Reusable ergonomic reclining Indian Chair Car seat cloned and positioned dynamically from database-backed coach layouts (`seat_position` metadata).
- **Dimensions:** `0.54 m` wide × `0.64 m` deep × `1.12 m` high (base plate rests at `Y = 0.0`, faces `+X`).
- **Features:** Aluminium pedestal & footplate, contoured seat cushion + bolsters, reclined lumbar backrest, white antimacassar headrest cover, padded armrests, rear folding tray table + latch + magazine pocket.

## Fleet Livery & LOD Strategy

- **Fleet reuse:** Vande Bharat uses dedicated aerodynamic GLBs (`vande_bharat_dtc.glb` + `vande_bharat_coach.glb`). Loco-hauled trains (Rajdhani, Shatabdi, Duronto, Humsafar, Garib Rath) pair `wap7_locomotive.glb` with parametrically liveried LHB coach exteriors in Three.js matching each train's real-world livery and coach class composition.
- **Seat binding:** Three.js clones `cc_seat.glb` (for CC/EC) or procedural PBR berth bays (for 1A/2A/3A/SL) dynamically from DB `coach_configurations` and `seats` rows — zero hardcoded seat IDs in React components.
- **Quality & Mobile Optimization:** Low/Medium/High/Ultra presets control pixel ratio, shadow map size, exterior environment detail, antialiasing, and scenery draw distance. Non-WebGL clients automatically receive an accessible 2D coach seat chart fallback.
- **Dependencies:** All `.glb` files are self-contained with embedded materials and require zero external texture fetches.
