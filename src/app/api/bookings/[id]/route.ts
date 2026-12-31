import { NextRequest, NextResponse } from "next/server";
import { getBookingById } from "@/lib/db/sqlite";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const booking = getBookingById(id);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  return NextResponse.json({ booking, isSimulated: booking.isSimulated });
}
