import { NextRequest, NextResponse } from "next/server";
import { getOrCreateClientSessionId } from "@/lib/auth";
import { getHoldById } from "@/lib/db/sqlite";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ holdId: string }> }
) {
  const { holdId } = await context.params;
  const sessionId = await getOrCreateClientSessionId(false);
  const hold = getHoldById(holdId, sessionId);
  if (!hold) {
    return NextResponse.json({ error: "Hold not found or expired" }, { status: 404 });
  }
  return NextResponse.json({ hold });
}
