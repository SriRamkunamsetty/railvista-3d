import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/db/sqlite";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }
  const overview = getAdminOverview();
  return NextResponse.json({ ...overview, isSimulated: true });
}
