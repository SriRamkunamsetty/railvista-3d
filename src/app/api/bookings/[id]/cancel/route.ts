import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { cancelBooking } from "@/lib/db/sqlite";
import { CancelBookingSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const parsed = CancelBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cancellation request" }, { status: 400 });
  }

  const user = await getSessionUser();
  const res = cancelBooking(id, parsed.data.reason, user?.email || "passenger_session");
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 409 });
  }
  return NextResponse.json({ booking: res.booking });
}
