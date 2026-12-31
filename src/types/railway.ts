export type UserRole = "passenger" | "admin";

export type TravelClass = "1A" | "2A" | "3A" | "SL" | "CC" | "EC";

export type SeatState =
  | "AVAILABLE"
  | "HELD"
  | "PAYMENT_PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "EXPIRED"
  | "UNAVAILABLE";

export type HoldStatus = "ACTIVE" | "CONVERTED" | "RELEASED" | "EXPIRED";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CANCELLED"
  | "FAILED"
  | "REFUNDED";

export type PaymentStatus =
  | "CREATED"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "REFUNDED";

export type WindowPosition =
  | "WINDOW"
  | "MIDDLE"
  | "AISLE"
  | "SIDE_LOWER"
  | "SIDE_UPPER";

export type SceneryProfile =
  | "gangetic_plains"
  | "western_ghats"
  | "deccan_plateau"
  | "aravalli_hills"
  | "coastal_konkan"
  | "urban_corridor";

export type QualityPreset = "low" | "medium" | "high" | "ultra";

export type CameraMode =
  | "exterior_overview"
  | "coach_focus"
  | "interior_overview"
  | "seat_inspection"
  | "first_person";

export interface TrainLivery {
  primary: string;
  secondary: string;
  accent: string;
  roof: string;
  underframe: string;
  door: string;
  windowTint: string;
  label: string;
}

export interface StationDTO {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  platforms: number;
}

export interface RouteStopDTO {
  stopSequence: number;
  stationCode: string;
  stationName: string;
  city: string;
  arrivalTime: string | null;
  departureTime: string | null;
  haltMinutes: number;
  distanceKm: number;
  platformNumber: number;
}

export interface CoachSummaryDTO {
  id: string;
  coachCode: string;
  positionIndex: number;
  travelClass: TravelClass;
  configCode: string;
  configName: string;
  isPowered: boolean;
  seatCount: number;
  availableCount: number;
  heldCount: number;
  bookedCount: number;
  baseFareInr: number;
  lengthM: number;
  widthM: number;
  heightM: number;
}

export interface Seat3DDTO {
  seatId: string;
  inventoryId: string;
  coachId: string;
  coachCode: string;
  seatNumber: string;
  seatLabel: string;
  seatCategory: string;
  windowPosition: WindowPosition;
  bayNumber: number;
  rowIndex: number;
  colIndex: number;
  objectIdentifier: string;
  pos: [number, number, number];
  rotY: number;
  cam: [number, number, number];
  lookAt: [number, number, number];
  fareInr: number;
  state: SeatState;
  heldByMe: boolean;
  heldUntil: string | null;
  version: number;
}

export interface TrainClassAvailabilityDTO {
  travelClass: TravelClass;
  fareInr: number;
  availableSeats: number;
  totalSeats: number;
  coachCount: number;
}

export interface TrainSearchResultDTO {
  journeyId: string;
  trainId: string;
  trainNumber: string;
  name: string;
  slug: string;
  trainType: string;
  description: string;
  originCode: string;
  originName: string;
  destinationCode: string;
  destinationName: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  distanceKm: number;
  maxSpeedKmph: number;
  sceneryProfile: SceneryProfile;
  livery: TrainLivery;
  exteriorModelUrl: string | null;
  locoModelUrl: string | null;
  classes: TrainClassAvailabilityDTO[];
  isSimulated: boolean;
}

export interface TrainDetailDTO extends TrainSearchResultDTO {
  coachLengthM: number;
  coachWidthM: number;
  coachHeightM: number;
  stops: RouteStopDTO[];
  coaches: CoachSummaryDTO[];
  scenerySegments: Array<{ label: string; profile: SceneryProfile; startKm: number; endKm: number }>;
}

export interface SeatHoldDTO {
  id: string;
  journeyId: string;
  coachId: string;
  coachCode: string;
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  travelClass: TravelClass;
  seatIds: string[];
  seatNumbers: string[];
  totalFareInr: number;
  status: HoldStatus;
  expiresAt: string;
}

export interface PassengerInputDTO {
  seatId: string;
  fullName: string;
  age: number;
  gender: "M" | "F" | "O";
  idType: "AADHAAR_MASKED" | "PAN_MASKED" | "PASSPORT";
  idLast4: string;
  mealPreference: "VEG" | "NON_VEG" | "JAIN" | "NONE";
}

export interface BookingDTO {
  id: string;
  pnr: string;
  journeyId: string;
  trainNumber: string;
  trainName: string;
  originCode: string;
  originName: string;
  destinationCode: string;
  destinationName: string;
  journeyDate: string;
  departureTime: string;
  arrivalTime: string;
  coachCode: string;
  travelClass: TravelClass;
  contactEmail: string;
  contactPhone: string;
  status: BookingStatus;
  subtotalInr: number;
  gstInr: number;
  serviceFeeInr: number;
  totalInr: number;
  paymentStatus: PaymentStatus | null;
  paymentOrderId: string | null;
  isSimulated: boolean;
  cancellationReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  passengers: Array<{
    id: string;
    seatId: string;
    coachCode: string;
    seatNumber: string;
    seatCategory: string;
    fullName: string;
    age: number;
    gender: string;
    mealPreference: string;
    fareInr: number;
  }>;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
}

export interface FareBreakdown {
  subtotalInr: number;
  gstInr: number;
  serviceFeeInr: number;
  totalInr: number;
}
