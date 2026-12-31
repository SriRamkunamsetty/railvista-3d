import type { SceneryProfile, TrainLivery, TravelClass } from "@/types/railway";

export interface StationSeed {
  code: string;
  name: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  platforms: number;
}

export interface TrainStopSeed {
  code: string;
  arrival: string | null;
  departure: string | null;
  halt: number;
  distanceKm: number;
  platform: number;
}

export interface CoachPlanSeed {
  code: string;
  travelClass: TravelClass;
  configCode: string;
  isPowered?: boolean;
}

export interface TrainSeed {
  trainNumber: string;
  name: string;
  slug: string;
  trainType: string;
  description: string;
  originCode: string;
  destinationCode: string;
  distanceKm: number;
  durationMinutes: number;
  departureTime: string;
  arrivalTime: string;
  maxSpeedKmph: number;
  coachLengthM: number;
  coachWidthM: number;
  coachHeightM: number;
  sceneryProfile: SceneryProfile;
  scenerySegments: Array<{ label: string; profile: SceneryProfile; startKm: number; endKm: number }>;
  exteriorModelUrl: string | null;
  locoModelUrl: string | null;
  livery: TrainLivery;
  stops: TrainStopSeed[];
  coaches: CoachPlanSeed[];
}

export const STATIONS_SEED: StationSeed[] = [
  { code: "NDLS", name: "New Delhi", city: "New Delhi", state: "Delhi", latitude: 28.6429, longitude: 77.2191, platforms: 16 },
  { code: "BSB", name: "Varanasi Junction", city: "Varanasi", state: "Uttar Pradesh", latitude: 25.3268, longitude: 82.9866, platforms: 9 },
  { code: "CNB", name: "Kanpur Central", city: "Kanpur", state: "Uttar Pradesh", latitude: 26.4539, longitude: 80.3511, platforms: 10 },
  { code: "PRYJ", name: "Prayagraj Junction", city: "Prayagraj", state: "Uttar Pradesh", latitude: 25.4461, longitude: 81.8276, platforms: 10 },
  { code: "MMCT", name: "Mumbai Central", city: "Mumbai", state: "Maharashtra", latitude: 18.9696, longitude: 72.8194, platforms: 9 },
  { code: "BDTS", name: "Bandra Terminus", city: "Mumbai", state: "Maharashtra", latitude: 19.0628, longitude: 72.8407, platforms: 7 },
  { code: "KOTA", name: "Kota Junction", city: "Kota", state: "Rajasthan", latitude: 25.2233, longitude: 75.8819, platforms: 5 },
  { code: "BRC", name: "Vadodara Junction", city: "Vadodara", state: "Gujarat", latitude: 22.3106, longitude: 73.1806, platforms: 7 },
  { code: "ST", name: "Surat", city: "Surat", state: "Gujarat", latitude: 21.2049, longitude: 72.8408, platforms: 4 },
  { code: "RKMP", name: "Rani Kamalapati", city: "Bhopal", state: "Madhya Pradesh", latitude: 23.2208, longitude: 77.4393, platforms: 5 },
  { code: "AGC", name: "Agra Cantt", city: "Agra", state: "Uttar Pradesh", latitude: 27.1578, longitude: 77.9896, platforms: 6 },
  { code: "GWL", name: "Gwalior Junction", city: "Gwalior", state: "Madhya Pradesh", latitude: 26.2156, longitude: 78.1822, platforms: 4 },
  { code: "VGLJ", name: "Virangana Lakshmibai Jhansi", city: "Jhansi", state: "Uttar Pradesh", latitude: 25.4446, longitude: 78.5562, platforms: 8 },
  { code: "YPR", name: "Yesvantpur Junction", city: "Bengaluru", state: "Karnataka", latitude: 13.0238, longitude: 77.5504, platforms: 6 },
  { code: "SC", name: "Secunderabad Junction", city: "Hyderabad", state: "Telangana", latitude: 17.4337, longitude: 78.5015, platforms: 10 },
  { code: "NGP", name: "Nagpur Junction", city: "Nagpur", state: "Maharashtra", latitude: 21.1528, longitude: 79.0882, platforms: 8 },
  { code: "BPL", name: "Bhopal Junction", city: "Bhopal", state: "Madhya Pradesh", latitude: 23.2676, longitude: 77.4126, platforms: 6 },
  { code: "DEE", name: "Delhi Sarai Rohilla", city: "New Delhi", state: "Delhi", latitude: 28.6626, longitude: 77.1846, platforms: 7 },
  { code: "NZM", name: "Hazrat Nizamuddin", city: "New Delhi", state: "Delhi", latitude: 28.5877, longitude: 77.2512, platforms: 9 },
];

export const COACH_CONFIGS_SEED: Record<
  string,
  {
    code: string;
    name: string;
    travelClass: TravelClass;
    seatCount: number;
    baseFareInr: number;
    interiorModelUrl: string | null;
    lengthM: number;
    widthM: number;
    heightM: number;
    layoutDescription: string;
  }
> = {
  VB_CC: {
    code: "VB_CC",
    name: "AC Chair Car (3+2)",
    travelClass: "CC",
    seatCount: 40,
    baseFareInr: 1750,
    interiorModelUrl: "/models/coaches/cc_interior.glb",
    lengthM: 18.4,
    widthM: 3.1,
    heightM: 2.48,
    layoutDescription: "3+2 ergonomic reclining seating with panoramic double-glazed windows.",
  },
  VB_EC: {
    code: "VB_EC",
    name: "Executive Chair Car (2+2)",
    travelClass: "EC",
    seatCount: 28,
    baseFareInr: 3320,
    interiorModelUrl: "/models/coaches/cc_interior.glb",
    lengthM: 18.4,
    widthM: 3.1,
    heightM: 2.48,
    layoutDescription: "2+2 wide-pitch rotating executive seating with extra legroom.",
  },
  LHB_1A: {
    code: "LHB_1A",
    name: "AC First Class (Cabins & Coupes)",
    travelClass: "1A",
    seatCount: 16,
    baseFareInr: 4860,
    interiorModelUrl: null,
    lengthM: 18.4,
    widthM: 3.1,
    heightM: 2.48,
    layoutDescription: "Private lockable 2-berth coupes and 4-berth cabins with plush carpeting.",
  },
  LHB_2A: {
    code: "LHB_2A",
    name: "AC 2 Tier (4+2 Bays)",
    travelClass: "2A",
    seatCount: 24,
    baseFareInr: 2890,
    interiorModelUrl: null,
    lengthM: 18.4,
    widthM: 3.1,
    heightM: 2.48,
    layoutDescription: "Four-berth main bays with two side berths and privacy curtains.",
  },
  LHB_3A: {
    code: "LHB_3A",
    name: "AC 3 Tier (6+2 Bays)",
    travelClass: "3A",
    seatCount: 32,
    baseFareInr: 1980,
    interiorModelUrl: null,
    lengthM: 18.4,
    widthM: 3.1,
    heightM: 2.48,
    layoutDescription: "Six-berth air-conditioned bays with lower, middle, upper, and side berths.",
  },
  LHB_SL: {
    code: "LHB_SL",
    name: "Sleeper Class (6+2 Bays)",
    travelClass: "SL",
    seatCount: 32,
    baseFareInr: 820,
    interiorModelUrl: null,
    lengthM: 18.4,
    widthM: 3.1,
    heightM: 2.48,
    layoutDescription: "Non-AC open-window sleeper bays with three-tier berths.",
  },
};

export const FLEET_SEED: TrainSeed[] = [
  {
    trainNumber: "22436",
    name: "Vande Bharat Express",
    slug: "vande-bharat-express",
    trainType: "Vande Bharat",
    description:
      "India's flagship semi-high-speed self-propelled EMU featuring aerodynamic driving trailer cars, continuous tinted glazing, flush plug doors, and rotating executive seating.",
    originCode: "NDLS",
    destinationCode: "BSB",
    distanceKm: 759,
    durationMinutes: 480,
    departureTime: "06:00",
    arrivalTime: "14:00",
    maxSpeedKmph: 160,
    coachLengthM: 23.0,
    coachWidthM: 3.24,
    coachHeightM: 4.02,
    sceneryProfile: "gangetic_plains",
    scenerySegments: [
      { label: "Delhi Urban Corridor", profile: "urban_corridor", startKm: 0, endKm: 60 },
      { label: "Upper Gangetic Plains", profile: "gangetic_plains", startKm: 60, endKm: 440 },
      { label: "Yamuna & Ganga River Belt", profile: "coastal_konkan", startKm: 440, endKm: 680 },
      { label: "Varanasi Approach", profile: "urban_corridor", startKm: 680, endKm: 759 },
    ],
    exteriorModelUrl: "/models/trains/vande_bharat_dtc.glb",
    locoModelUrl: null,
    livery: {
      primary: "#EBEEF1",
      secondary: "#134185",
      accent: "#E86A17",
      roof: "#6E747C",
      underframe: "#1F2329",
      door: "#134185",
      windowTint: "#101B29",
      label: "Pearl White · Royal Blue · Saffron",
    },
    stops: [
      { code: "NDLS", arrival: null, departure: "06:00", halt: 0, distanceKm: 0, platform: 16 },
      { code: "CNB", arrival: "10:08", departure: "10:10", halt: 2, distanceKm: 441, platform: 3 },
      { code: "PRYJ", arrival: "12:08", departure: "12:10", halt: 2, distanceKm: 635, platform: 4 },
      { code: "BSB", arrival: "14:00", departure: null, halt: 0, distanceKm: 759, platform: 1 },
    ],
    coaches: [
      { code: "C1", travelClass: "CC", configCode: "VB_CC", isPowered: true },
      { code: "C2", travelClass: "CC", configCode: "VB_CC" },
      { code: "C3", travelClass: "CC", configCode: "VB_CC" },
      { code: "E1", travelClass: "EC", configCode: "VB_EC" },
      { code: "E2", travelClass: "EC", configCode: "VB_EC" },
      { code: "C4", travelClass: "CC", configCode: "VB_CC", isPowered: true },
    ],
  },
  {
    trainNumber: "12952",
    name: "Mumbai Rajdhani Express",
    slug: "rajdhani-express",
    trainType: "Rajdhani",
    description:
      "Premier overnight LHB express hauled by a WAP-7 locomotive linking the national capital and Mumbai Central in signature crimson-and-silver livery.",
    originCode: "NDLS",
    destinationCode: "MMCT",
    distanceKm: 1384,
    durationMinutes: 940,
    departureTime: "16:55",
    arrivalTime: "08:35",
    maxSpeedKmph: 130,
    coachLengthM: 23.54,
    coachWidthM: 3.24,
    coachHeightM: 4.04,
    sceneryProfile: "aravalli_hills",
    scenerySegments: [
      { label: "Aravalli & Chambal Corridor", profile: "aravalli_hills", startKm: 0, endKm: 520 },
      { label: "Gujarat Plains", profile: "gangetic_plains", startKm: 520, endKm: 1120 },
      { label: "Western Coast Approach", profile: "coastal_konkan", startKm: 1120, endKm: 1384 },
    ],
    exteriorModelUrl: null,
    locoModelUrl: "/models/trains/wap7_locomotive.glb",
    livery: {
      primary: "#9E1F24",
      secondary: "#D9DDE2",
      accent: "#E5C158",
      roof: "#686D73",
      underframe: "#1F2227",
      door: "#861A1E",
      windowTint: "#0D151F",
      label: "LHB Crimson · Brushed Silver",
    },
    stops: [
      { code: "NDLS", arrival: null, departure: "16:55", halt: 0, distanceKm: 0, platform: 3 },
      { code: "KOTA", arrival: "21:30", departure: "21:40", halt: 10, distanceKm: 465, platform: 2 },
      { code: "BRC", arrival: "03:40", departure: "03:50", halt: 10, distanceKm: 993, platform: 1 },
      { code: "ST", arrival: "05:13", departure: "05:18", halt: 5, distanceKm: 1122, platform: 1 },
      { code: "MMCT", arrival: "08:35", departure: null, halt: 0, distanceKm: 1384, platform: 2 },
    ],
    coaches: [
      { code: "H1", travelClass: "1A", configCode: "LHB_1A" },
      { code: "A1", travelClass: "2A", configCode: "LHB_2A" },
      { code: "A2", travelClass: "2A", configCode: "LHB_2A" },
      { code: "B1", travelClass: "3A", configCode: "LHB_3A" },
      { code: "B2", travelClass: "3A", configCode: "LHB_3A" },
    ],
  },
  {
    trainNumber: "12002",
    name: "New Delhi Shatabdi Express",
    slug: "shatabdi-express",
    trainType: "Shatabdi",
    description:
      "Fastest daytime intercity express on the Agra–Gwalior–Jhansi–Bhopal corridor featuring crisp LHB blue-and-silver coaches with Executive and Chair Car cabins.",
    originCode: "NDLS",
    destinationCode: "RKMP",
    distanceKm: 707,
    durationMinutes: 520,
    departureTime: "06:00",
    arrivalTime: "14:40",
    maxSpeedKmph: 150,
    coachLengthM: 23.54,
    coachWidthM: 3.24,
    coachHeightM: 4.04,
    sceneryProfile: "gangetic_plains",
    scenerySegments: [
      { label: "Yamuna Expressway Plains", profile: "gangetic_plains", startKm: 0, endKm: 250 },
      { label: "Bundelkhand Hills", profile: "aravalli_hills", startKm: 250, endKm: 540 },
      { label: "Vindhya Plateau", profile: "deccan_plateau", startKm: 540, endKm: 707 },
    ],
    exteriorModelUrl: null,
    locoModelUrl: "/models/trains/wap7_locomotive.glb",
    livery: {
      primary: "#205493",
      secondary: "#D8E0E8",
      accent: "#3A86C8",
      roof: "#6E747A",
      underframe: "#1F2329",
      door: "#184276",
      windowTint: "#0D1621",
      label: "Executive Blue · Silver",
    },
    stops: [
      { code: "NDLS", arrival: null, departure: "06:00", halt: 0, distanceKm: 0, platform: 1 },
      { code: "AGC", arrival: "07:50", departure: "07:55", halt: 5, distanceKm: 195, platform: 1 },
      { code: "GWL", arrival: "09:23", departure: "09:28", halt: 5, distanceKm: 313, platform: 1 },
      { code: "VGLJ", arrival: "10:45", departure: "10:53", halt: 8, distanceKm: 410, platform: 2 },
      { code: "RKMP", arrival: "14:40", departure: null, halt: 0, distanceKm: 707, platform: 2 },
    ],
    coaches: [
      { code: "E1", travelClass: "EC", configCode: "VB_EC" },
      { code: "C1", travelClass: "CC", configCode: "VB_CC" },
      { code: "C2", travelClass: "CC", configCode: "VB_CC" },
      { code: "C3", travelClass: "CC", configCode: "VB_CC" },
    ],
  },
  {
    trainNumber: "12213",
    name: "Yesvantpur Duronto Express",
    slug: "duronto-express",
    trainType: "Duronto",
    description:
      "Long-distance point-to-point express crossing the Deccan Plateau with vibrant emerald-and-amber Duronto vinyls and mixed sleeper + AC classes.",
    originCode: "YPR",
    destinationCode: "DEE",
    distanceKm: 2365,
    durationMinutes: 1965,
    departureTime: "23:40",
    arrivalTime: "08:25",
    maxSpeedKmph: 130,
    coachLengthM: 23.54,
    coachWidthM: 3.24,
    coachHeightM: 4.04,
    sceneryProfile: "deccan_plateau",
    scenerySegments: [
      { label: "Deccan Plateau", profile: "deccan_plateau", startKm: 0, endKm: 1100 },
      { label: "Satpura & Vindhya Range", profile: "aravalli_hills", startKm: 1100, endKm: 1800 },
      { label: "North Indian Plains", profile: "gangetic_plains", startKm: 1800, endKm: 2365 },
    ],
    exteriorModelUrl: null,
    locoModelUrl: "/models/trains/wap7_locomotive.glb",
    livery: {
      primary: "#1F6F5B",
      secondary: "#E7B53E",
      accent: "#C94B2B",
      roof: "#666C70",
      underframe: "#1F2227",
      door: "#185A4A",
      windowTint: "#0D151A",
      label: "Duronto Green · Ochre Gold",
    },
    stops: [
      { code: "YPR", arrival: null, departure: "23:40", halt: 0, distanceKm: 0, platform: 4 },
      { code: "SC", arrival: "09:40", departure: "09:50", halt: 10, distanceKm: 635, platform: 1 },
      { code: "NGP", arrival: "17:45", departure: "17:55", halt: 10, distanceKm: 1218, platform: 3 },
      { code: "BPL", arrival: "23:30", departure: "23:35", halt: 5, distanceKm: 1612, platform: 2 },
      { code: "DEE", arrival: "08:25", departure: null, halt: 0, distanceKm: 2365, platform: 2 },
    ],
    coaches: [
      { code: "H1", travelClass: "1A", configCode: "LHB_1A" },
      { code: "A1", travelClass: "2A", configCode: "LHB_2A" },
      { code: "B1", travelClass: "3A", configCode: "LHB_3A" },
      { code: "S1", travelClass: "SL", configCode: "LHB_SL" },
    ],
  },
  {
    trainNumber: "22914",
    name: "Humsafar Express",
    slug: "humsafar-express",
    trainType: "Humsafar",
    description:
      "Modern all-AC 3-tier LHB express featuring distinctive teal-and-sky geometric vinyl exterior, LED berth indicators, and enhanced cabin soundproofing.",
    originCode: "NDLS",
    destinationCode: "BDTS",
    distanceKm: 1373,
    durationMinutes: 1015,
    departureTime: "20:05",
    arrivalTime: "13:00",
    maxSpeedKmph: 130,
    coachLengthM: 23.54,
    coachWidthM: 3.24,
    coachHeightM: 4.04,
    sceneryProfile: "western_ghats",
    scenerySegments: [
      { label: "Rajasthan Corridor", profile: "aravalli_hills", startKm: 0, endKm: 520 },
      { label: "Western Plains", profile: "gangetic_plains", startKm: 520, endKm: 1120 },
      { label: "Sahyadri & Coast", profile: "western_ghats", startKm: 1120, endKm: 1373 },
    ],
    exteriorModelUrl: null,
    locoModelUrl: "/models/trains/wap7_locomotive.glb",
    livery: {
      primary: "#0E5A6F",
      secondary: "#5CA8C4",
      accent: "#E3B84F",
      roof: "#666C74",
      underframe: "#1B2026",
      door: "#0B4657",
      windowTint: "#0D171F",
      label: "Humsafar Teal · Sky Wave",
    },
    stops: [
      { code: "NDLS", arrival: null, departure: "20:05", halt: 0, distanceKm: 0, platform: 6 },
      { code: "KOTA", arrival: "01:15", departure: "01:25", halt: 10, distanceKm: 465, platform: 3 },
      { code: "BRC", arrival: "07:20", departure: "07:30", halt: 10, distanceKm: 993, platform: 2 },
      { code: "ST", arrival: "09:10", departure: "09:15", halt: 5, distanceKm: 1122, platform: 3 },
      { code: "BDTS", arrival: "13:00", departure: null, halt: 0, distanceKm: 1373, platform: 4 },
    ],
    coaches: [
      { code: "B1", travelClass: "3A", configCode: "LHB_3A" },
      { code: "B2", travelClass: "3A", configCode: "LHB_3A" },
      { code: "B3", travelClass: "3A", configCode: "LHB_3A" },
      { code: "B4", travelClass: "3A", configCode: "LHB_3A" },
    ],
  },
  {
    trainNumber: "12909",
    name: "Bandra Garib Rath Express",
    slug: "garib-rath-express",
    trainType: "Garib Rath",
    description:
      "Value-focused air-conditioned 3-tier express in unmistakable emerald-green and signal-yellow livery delivering fast overnight connectivity between Mumbai and Delhi.",
    originCode: "BDTS",
    destinationCode: "NZM",
    distanceKm: 1366,
    durationMinutes: 970,
    departureTime: "17:30",
    arrivalTime: "09:40",
    maxSpeedKmph: 130,
    coachLengthM: 22.8,
    coachWidthM: 3.24,
    coachHeightM: 4.02,
    sceneryProfile: "coastal_konkan",
    scenerySegments: [
      { label: "Konkan Coastline", profile: "coastal_konkan", startKm: 0, endKm: 260 },
      { label: "Gujarat Corridor", profile: "gangetic_plains", startKm: 260, endKm: 910 },
      { label: "Aravalli Ridge", profile: "aravalli_hills", startKm: 910, endKm: 1366 },
    ],
    exteriorModelUrl: null,
    locoModelUrl: "/models/trains/wap7_locomotive.glb",
    livery: {
      primary: "#1C7A46",
      secondary: "#E7C53A",
      accent: "#F3F4F2",
      roof: "#666C70",
      underframe: "#1F2326",
      door: "#155D35",
      windowTint: "#0C1414",
      label: "Emerald Green · Signal Yellow",
    },
    stops: [
      { code: "BDTS", arrival: null, departure: "17:30", halt: 0, distanceKm: 0, platform: 1 },
      { code: "ST", arrival: "20:50", departure: "20:55", halt: 5, distanceKm: 252, platform: 2 },
      { code: "BRC", arrival: "22:30", departure: "22:38", halt: 8, distanceKm: 381, platform: 3 },
      { code: "KOTA", arrival: "04:45", departure: "04:55", halt: 10, distanceKm: 910, platform: 1 },
      { code: "NZM", arrival: "09:40", departure: null, halt: 0, distanceKm: 1366, platform: 4 },
    ],
    coaches: [
      { code: "G1", travelClass: "3A", configCode: "LHB_3A" },
      { code: "G2", travelClass: "3A", configCode: "LHB_3A" },
      { code: "G3", travelClass: "3A", configCode: "LHB_3A" },
      { code: "G4", travelClass: "3A", configCode: "LHB_3A" },
    ],
  },
];

export interface GeneratedSeatSpec {
  seatNumber: string;
  seatLabel: string;
  seatCategory: string;
  windowPosition: "WINDOW" | "MIDDLE" | "AISLE" | "SIDE_LOWER" | "SIDE_UPPER";
  bayNumber: number;
  rowIndex: number;
  colIndex: number;
  objectIdentifier: string;
  posX: number;
  posY: number;
  posZ: number;
  rotY: number;
  camX: number;
  camY: number;
  camZ: number;
  fareMultiplier: number;
}

/**
 * Generates realistic physical 3D seat/berth coordinates matching Blender's
 * 18.4 m x 3.10 m x 2.48 m interior shell (floor at Y = 0, aisle along Z).
 * Seats face +X (or ±X for bays). Window openings sit at Z = ±1.55 m.
 */
export function generateCoachSeats(configCode: string): GeneratedSeatSpec[] {
  const seats: GeneratedSeatSpec[] = [];

  if (configCode === "VB_CC") {
    // 3+2 AC Chair Car: 8 rows x 5 seats = 40 seats (2 left + 3 right)
    const rows = 8;
    const zCols: Array<{ z: number; letter: string; wp: GeneratedSeatSpec["windowPosition"]; mult: number }> = [
      { z: -1.16, letter: "A", wp: "WINDOW", mult: 1.05 },
      { z: -0.60, letter: "B", wp: "AISLE", mult: 1.0 },
      { z: 0.28, letter: "C", wp: "AISLE", mult: 1.0 },
      { z: 0.78, letter: "D", wp: "MIDDLE", mult: 0.96 },
      { z: 1.24, letter: "E", wp: "WINDOW", mult: 1.05 },
    ];
    for (let r = 0; r < rows; r++) {
      const x = -6.3 + r * 1.80;
      const facing = r < 4 ? 0 : Math.PI; // Middle facing row like real Vande Bharat
      const dirX = Math.cos(facing);
      zCols.forEach((c, ci) => {
        const seatNo = `${r * 5 + ci + 1}`;
        seats.push({
          seatNumber: seatNo,
          seatLabel: `Seat ${seatNo}${c.letter}`,
          seatCategory: c.wp === "WINDOW" ? "Window Chair" : c.wp === "AISLE" ? "Aisle Chair" : "Middle Chair",
          windowPosition: c.wp,
          bayNumber: r + 1,
          rowIndex: r,
          colIndex: ci,
          objectIdentifier: `CC_R${r + 1}_${c.letter}`,
          posX: Number(x.toFixed(3)),
          posY: 0,
          posZ: c.z,
          rotY: facing,
          camX: Number((x + dirX * 1.05).toFixed(3)),
          camY: 1.22,
          camZ: Number((c.z * 0.65).toFixed(3)),
          fareMultiplier: c.mult,
        });
      });
    }
    return seats;
  }

  if (configCode === "VB_EC") {
    // 2+2 Executive Chair Car: 7 rows x 4 seats = 28 wide-pitch seats
    const rows = 7;
    const zCols: Array<{ z: number; letter: string; wp: GeneratedSeatSpec["windowPosition"]; mult: number }> = [
      { z: -1.12, letter: "A", wp: "WINDOW", mult: 1.08 },
      { z: -0.52, letter: "B", wp: "AISLE", mult: 1.0 },
      { z: 0.52, letter: "C", wp: "AISLE", mult: 1.0 },
      { z: 1.12, letter: "D", wp: "WINDOW", mult: 1.08 },
    ];
    for (let r = 0; r < rows; r++) {
      const x = -6.0 + r * 2.0;
      const facing = 0;
      zCols.forEach((c, ci) => {
        const seatNo = `${r * 4 + ci + 1}`;
        seats.push({
          seatNumber: seatNo,
          seatLabel: `Exec ${seatNo}${c.letter}`,
          seatCategory: c.wp === "WINDOW" ? "Executive Window" : "Executive Aisle",
          windowPosition: c.wp,
          bayNumber: r + 1,
          rowIndex: r,
          colIndex: ci,
          objectIdentifier: `EC_R${r + 1}_${c.letter}`,
          posX: Number(x.toFixed(3)),
          posY: 0,
          posZ: c.z,
          rotY: facing,
          camX: Number((x + 1.15).toFixed(3)),
          camY: 1.25,
          camZ: Number((c.z * 0.58).toFixed(3)),
          fareMultiplier: c.mult,
        });
      });
    }
    return seats;
  }

  // Sleeper / AC Berth configurations (1A, 2A, 3A, SL)
  const is1A = configCode === "LHB_1A";
  const is2A = configCode === "LHB_2A";
  const bays = 4;
  const baySpacing = 3.6;
  const startX = -5.4;

  let counter = 1;
  for (let b = 0; b < bays; b++) {
    const bx = startX + b * baySpacing;
    const tiers = is1A || is2A
      ? [
          { y: 0.48, code: "LB", label: "Lower Berth", mult: 1.08 },
          { y: 1.32, code: "UB", label: "Upper Berth", mult: 0.96 },
        ]
      : [
          { y: 0.46, code: "LB", label: "Lower Berth", mult: 1.08 },
          { y: 1.06, code: "MB", label: "Middle Berth", mult: 0.95 },
          { y: 1.64, code: "UB", label: "Upper Berth", mult: 0.94 },
        ];

    // Main compartment berths on left wall (facing across bay along X)
    for (const sideIdx of [0, 1]) {
      const px = bx + (sideIdx === 0 ? -0.95 : 0.95);
      const rotY = sideIdx === 0 ? 0 : Math.PI;
      tiers.forEach((t, ti) => {
        const sn = `${counter++}`;
        seats.push({
          seatNumber: sn,
          seatLabel: `Berth ${sn} · ${t.label}`,
          seatCategory: t.label,
          windowPosition: ti === 0 ? "WINDOW" : "MIDDLE",
          bayNumber: b + 1,
          rowIndex: b * 2 + sideIdx,
          colIndex: ti,
          objectIdentifier: `${configCode}_B${b + 1}_S${sideIdx}_${t.code}`,
          posX: Number(px.toFixed(3)),
          posY: t.y,
          posZ: -0.78,
          rotY,
          camX: Number(bx.toFixed(3)),
          camY: Number(Math.min(1.65, t.y + 0.55).toFixed(3)),
          camZ: 0.52,
          fareMultiplier: t.mult,
        });
      });
    }

    // Side berths across the corridor (for 2A, 3A, SL)
    if (!is1A) {
      const sideTiers = [
        { y: 0.48, code: "SL", label: "Side Lower", wp: "SIDE_LOWER" as const, mult: 1.05 },
        { y: 1.48, code: "SU", label: "Side Upper", wp: "SIDE_UPPER" as const, mult: 0.92 },
      ];
      sideTiers.forEach((st, si) => {
        const sn = `${counter++}`;
        seats.push({
          seatNumber: sn,
          seatLabel: `Berth ${sn} · ${st.label}`,
          seatCategory: st.label,
          windowPosition: st.wp,
          bayNumber: b + 1,
          rowIndex: b * 2,
          colIndex: 3 + si,
          objectIdentifier: `${configCode}_B${b + 1}_${st.code}`,
          posX: Number(bx.toFixed(3)),
          posY: st.y,
          posZ: 1.12,
          rotY: -Math.PI / 2,
          camX: Number(bx.toFixed(3)),
          camY: Number(Math.min(1.62, st.y + 0.52).toFixed(3)),
          camZ: 0.05,
          fareMultiplier: st.mult,
        });
      });
    }
  }

  return seats;
}

export const HOLD_DURATION_SECONDS = 480; // 8-minute atomic hold window
export const GST_RATE = 0.05; // 5% AC railway passenger GST
export const SERVICE_FEE_INR = 40;
