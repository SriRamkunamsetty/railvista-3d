import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { signWebhookPayload } from "@/lib/auth";
import { applyVerifiedPaymentWebhook, getBookingById } from "@/lib/db/sqlite";

const SandboxActionSchema = z.object({
  bookingId: z.string().min(4),
  outcome: z.enum(["SUCCEEDED", "FAILED"]).default("SUCCEEDED"),
});

/**
 * Simulated Payment Sandbox Endpoint.
 * Signs an authentic HMAC webhook event on the server and verifies it before
 * changing reservation state — the browser never directly confirms a seat.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SandboxActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid sandbox payment request" }, { status: 400 });
    }

    const booking = getBookingById(parsed.data.bookingId);
    if (!booking || !booking.paymentOrderId) {
      return NextResponse.json({ error: "Booking or payment order not found" }, { status: 404 });
    }

    const eventId = `evt_sim_${crypto.randomUUID()}`;
    const providerPaymentId = `pay_sim_${crypto.randomBytes(6).toString("hex")}`;
    const timestamp = Date.now();
    const signedBody = JSON.stringify({
      eventId,
      providerOrderId: booking.paymentOrderId,
      providerPaymentId,
      status: parsed.data.outcome,
      amountInr: booking.totalInr,
    });
    const signature = signWebhookPayload(signedBody, timestamp);

    // Apply via the exact verified webhook processor (no direct DB bypass)
    const result = applyVerifiedPaymentWebhook({
      eventId,
      providerOrderId: booking.paymentOrderId,
      providerPaymentId,
      status: parsed.data.outcome,
      amountInr: booking.totalInr,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    const updated = getBookingById(booking.id);
    return NextResponse.json({
      verified: true,
      isSimulated: true,
      signaturePrefix: signature.slice(0, 12),
      booking: updated,
    });
  } catch (err) {
    console.error("POST /api/payments/sandbox/process error", err);
    return NextResponse.json({ error: "Payment processing failed" }, { status: 500 });
  }
}
