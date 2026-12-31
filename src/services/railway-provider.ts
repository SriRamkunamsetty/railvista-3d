import {
  cancelBooking,
  getBookingById,
  getCoachSeats,
  getTrainDetail,
  holdSeatsAtomic,
  listStations,
  searchTrains,
} from "@/lib/db/sqlite";
import type {
  BookingDTO,
  CoachSummaryDTO,
  Seat3DDTO,
  SeatHoldDTO,
  StationDTO,
  TrainDetailDTO,
  TrainSearchResultDTO,
  TravelClass,
} from "@/types/railway";

/**
 * Clean provider adapter contract so the simulated local demonstration engine
 * can be replaced with an authorized Indian Railways partner integration without
 * modifying the frontend, 3D viewer, or reservation state machine.
 */
export interface RailwayProviderAdapter {
  readonly name: string;
  readonly isSimulated: boolean;
  getStations(): Promise<StationDTO[]>;
  searchTrains(params: {
    from?: string;
    to?: string;
    date?: string;
    travelClass?: TravelClass;
    trainType?: string;
    sort?: "departure" | "duration" | "fare";
  }): Promise<TrainSearchResultDTO[]>;
  getTrainDetail(trainNumberOrSlug: string, date?: string): Promise<TrainDetailDTO | null>;
  getSeatAvailability(
    journeyId: string,
    coachId: string,
    sessionId: string
  ): Promise<{ coach: CoachSummaryDTO; seats: Seat3DDTO[]; configCode: string; interiorModelUrl: string | null } | null>;
  createHold(params: {
    journeyId: string;
    coachId: string;
    seatIds: string[];
    sessionId: string;
    userId?: string | null;
  }): Promise<{ ok: true; hold: SeatHoldDTO } | { ok: false; error: string; conflictSeatNumbers: string[] }>;
  getBooking(idOrPnr: string): Promise<BookingDTO | null>;
  cancelReservation(bookingId: string, reason: string, actor: string): Promise<{ ok: boolean; booking?: BookingDTO; error?: string }>;
}

class MockRailwayProvider implements RailwayProviderAdapter {
  readonly name = "mock_railway_provider";
  readonly isSimulated = true;

  async getStations() {
    return listStations();
  }

  async searchTrains(params: Parameters<RailwayProviderAdapter["searchTrains"]>[0]) {
    return searchTrains(params);
  }

  async getTrainDetail(trainNumberOrSlug: string, date?: string) {
    return getTrainDetail(trainNumberOrSlug, date);
  }

  async getSeatAvailability(journeyId: string, coachId: string, sessionId: string) {
    return getCoachSeats(journeyId, coachId, sessionId);
  }

  async createHold(params: Parameters<RailwayProviderAdapter["createHold"]>[0]) {
    return holdSeatsAtomic(params);
  }

  async getBooking(idOrPnr: string) {
    return getBookingById(idOrPnr);
  }

  async cancelReservation(bookingId: string, reason: string, actor: string) {
    return cancelBooking(bookingId, reason, actor);
  }
}

export function getRailwayProvider(): RailwayProviderAdapter {
  // Future authorized partner adapter plugs in here when RAILWAY_PROVIDER === "authorized_partner"
  // and valid API credentials are configured in environment variables.
  return new MockRailwayProvider();
}
