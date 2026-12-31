import { NextRequest, NextResponse } from "next/server";
import { getOrCreateClientSessionId, getSessionUser } from "@/lib/auth";
import {
  createBookingPendingPayment,
  listBookingsForUserOrSession,
} from "@/lib/db/sqlite";
import { CreateBookingSchema } from "@/lib/validation";

export async function GET() {
  const sessionId = await getOrCreateClientSessionId(false);
  const user = await getSessionUser();
  const bookings = listBookingsForUserOrSession(user?.id || null, sessionId);
  return NextResponse.json({ bookings, isSimulated: true });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check passenger details", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const sessionId = await getOrCreateClientSessionId(true);
    const user = await getSessionUser();
    const result = createBookingPendingPayment({
      holdId: parsed.data.holdId,
      sessionId,
      userId: user?.id || null,
      contactEmail: parsed.data.contactEmail,
      contactPhone: parsed.data.contactPhone,
      passengers: parsed.data.passengers,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    return NextResponse.json(
      {
        booking: result.booking,
        paymentSession: {
          provider: "sandbox",
          providerOrderId: result.providerOrderId,
          amountInr: result.booking.totalInr,
          currency: "INR",
          isSimulated: true,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/bookings error", err);
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }
}
