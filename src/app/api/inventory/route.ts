import { NextRequest, NextResponse } from "next/server";
import { getOrCreateClientSessionId } from "@/lib/auth";
import { getRailwayProvider } from "@/services/railway-provider";

export async function GET(req: NextRequest) {
  const journeyId = req.nextUrl.searchParams.get("journeyId");
  const coachId = req.nextUrl.searchParams.get("coachId");
  if (!journeyId || !coachId) {
    return NextResponse.json(
      { error: "journeyId and coachId are required" },
      { status: 400 }
    );
  }

  const sessionId = await getOrCreateClientSessionId(true);
  const provider = getRailwayProvider();
  const data = await provider.getSeatAvailability(journeyId, coachId, sessionId);
  if (!data) {
    return NextResponse.json({ error: "Coach inventory not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...data,
    isSimulated: provider.isSimulated,
    updatedAt: new Date().toISOString(),
  });
}
