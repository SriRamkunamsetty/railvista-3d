import { describe, expect, it, beforeAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  applyVerifiedPaymentWebhook,
  cancelBooking,
  createBookingPendingPayment,
  getCoachSeats,
  getTrainDetail,
  holdSeatsAtomic,
  searchTrains,
} from "@/lib/db/sqlite";
import { signWebhookPayload, verifyWebhookSignature } from "@/lib/auth";
import { generateCoachSeats } from "@/config/fleet";

describe("RailVista 3D Reservation Engine", () => {
  beforeAll(() => {
    const tmpDb = path.join(os.tmpdir(), `railvista-test-${Date.now()}.db`);
    process.env.LOCAL_DB_PATH = tmpDb;
    if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
  });

  it("generates accurate 3D seat layouts per coach configuration", () => {
    expect(generateCoachSeats("VB_CC")).toHaveLength(40);
    expect(generateCoachSeats("VB_EC")).toHaveLength(28);
    expect(generateCoachSeats("LHB_1A")).toHaveLength(16);
    expect(generateCoachSeats("LHB_2A")).toHaveLength(24);
    expect(generateCoachSeats("LHB_3A")).toHaveLength(32);
    expect(generateCoachSeats("LHB_SL")).toHaveLength(32);
  });

  it("searches seeded Indian Railways trains by route", () => {
    const results = searchTrains({ from: "NDLS", to: "BSB" });
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results.some((t) => t.trainNumber === "22436")).toBe(true);
  });

  it("prevents concurrent double-booking of the same seat", () => {
    const train = getTrainDetail("22436")!;
    const coach = train.coaches[0];
    const inv = getCoachSeats(train.journeyId, coach.id, "session-a")!;
    const openSeat = inv.seats.find((s) => s.state === "AVAILABLE")!;

    const first = holdSeatsAtomic({
      journeyId: train.journeyId,
      coachId: coach.id,
      seatIds: [openSeat.seatId],
      sessionId: "session-a",
    });
    expect(first.ok).toBe(true);

    // Second passenger attempts to lock the exact same seat
    const second = holdSeatsAtomic({
      journeyId: train.journeyId,
      coachId: coach.id,
      seatIds: [openSeat.seatId],
      sessionId: "session-b",
    });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.conflictSeatNumbers).toContain(openSeat.seatNumber);
    }
  });

  it("completes hold -> booking -> HMAC webhook confirmation -> idempotency -> cancellation", () => {
    const train = getTrainDetail("12952")!;
    const coach = train.coaches[0];
    const inv = getCoachSeats(train.journeyId, coach.id, "session-flow")!;
    const openSeat = inv.seats.find((s) => s.state === "AVAILABLE")!;

    const holdRes = holdSeatsAtomic({
      journeyId: train.journeyId,
      coachId: coach.id,
      seatIds: [openSeat.seatId],
      sessionId: "session-flow",
    });
    expect(holdRes.ok).toBe(true);
    if (!holdRes.ok) return;

    const bookRes = createBookingPendingPayment({
      holdId: holdRes.hold.id,
      sessionId: "session-flow",
      contactEmail: "test@example.com",
      contactPhone: "+91 9876543210",
      passengers: [
        {
          seatId: openSeat.seatId,
          fullName: "Test Passenger",
          age: 30,
          gender: "M",
          idType: "AADHAAR_MASKED",
          idLast4: "1234",
          mealPreference: "VEG",
        },
      ],
    });
    expect(bookRes.ok).toBe(true);
    if (!bookRes.ok) return;
    expect(bookRes.booking.status).toBe("PENDING_PAYMENT");

    // Verify HMAC signature check
    const payload = JSON.stringify({
      eventId: "evt_unit_1",
      providerOrderId: bookRes.providerOrderId,
      providerPaymentId: "pay_unit_1",
      status: "SUCCEEDED",
      amountInr: bookRes.booking.totalInr,
    });
    const ts = Date.now();
    const sig = signWebhookPayload(payload, ts);
    expect(verifyWebhookSignature(payload, ts, sig)).toBe(true);
    expect(verifyWebhookSignature(payload, ts, "bad_sig")).toBe(false);

    const wh1 = applyVerifiedPaymentWebhook({
      eventId: "evt_unit_1",
      providerOrderId: bookRes.providerOrderId,
      providerPaymentId: "pay_unit_1",
      status: "SUCCEEDED",
      amountInr: bookRes.booking.totalInr,
    });
    expect(wh1.ok).toBe(true);
    expect(wh1.status).toBe("CONFIRMED");

    // Duplicate webhook must be ignored safely
    const whDup = applyVerifiedPaymentWebhook({
      eventId: "evt_unit_1",
      providerOrderId: bookRes.providerOrderId,
      providerPaymentId: "pay_unit_1",
      status: "SUCCEEDED",
      amountInr: bookRes.booking.totalInr,
    });
    expect(whDup.duplicate).toBe(true);

    // Cancel and verify seat returns to AVAILABLE
    const cancelRes = cancelBooking(bookRes.booking.id, "Unit test cancellation", "tester");
    expect(cancelRes.ok).toBe(true);
    const afterInv = getCoachSeats(train.journeyId, coach.id, "session-other")!;
    const released = afterInv.seats.find((s) => s.seatId === openSeat.seatId)!;
    expect(released.state).toBe("AVAILABLE");
  });

  it("maintains independent seat inventory across different travel dates", () => {
    const day1 = getTrainDetail("22436", "2027-01-10")!;
    const day2 = getTrainDetail("22436", "2027-01-11")!;
    const c = day1.coaches[0];
    const d1Seats = getCoachSeats(day1.journeyId, c.id, "u1")!.seats;
    const d2Seats = getCoachSeats(day2.journeyId, c.id, "u2")!.seats;
    const sharedOpen = d1Seats.find(
      (s) => s.state === "AVAILABLE" && d2Seats.find((x) => x.seatId === s.seatId)?.state === "AVAILABLE"
    )!;
    expect(sharedOpen).toBeDefined();

    const h1 = holdSeatsAtomic({
      journeyId: day1.journeyId,
      coachId: c.id,
      seatIds: [sharedOpen.seatId],
      sessionId: "u1",
    });
    expect(h1.ok).toBe(true);

    const s1After = getCoachSeats(day1.journeyId, c.id, "u2")!.seats.find((s) => s.seatId === sharedOpen.seatId)!;
    const s2After = getCoachSeats(day2.journeyId, c.id, "u2")!.seats.find((s) => s.seatId === sharedOpen.seatId)!;
    expect(s1After.state).toBe("HELD");
    expect(s2After.state).toBe("AVAILABLE");
  });
});
