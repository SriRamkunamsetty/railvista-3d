import { NextRequest, NextResponse } from "next/server";
import { getOrCreateClientSessionId, getSessionUser } from "@/lib/auth";
import { HoldSeatsSchema } from "@/lib/validation";
import { getRailwayProvider } from "@/services/railway-provider";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = HoldSeatsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid seat hold request", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const sessionId = await getOrCreateClientSessionId(true);
    const user = await getSessionUser();
    const provider = getRailwayProvider();

    const result = await provider.createHold({
      journeyId: parsed.data.journeyId,
      coachId: parsed.data.coachId,
      seatIds: parsed.data.seatIds,
      sessionId,
      userId: user?.id || null,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, conflictSeatNumbers: result.conflictSeatNumbers },
        { status: 409 }
      );
    }

    return NextResponse.json({ hold: result.hold }, { status: 201 });
  } catch (err) {
    console.error("POST /api/holds error", err);
    return NextResponse.json({ error: "Failed to create seat hold" }, { status: 500 });
  }
}
