import { NextRequest, NextResponse } from "next/server";
import { SearchQuerySchema } from "@/lib/validation";
import { getRailwayProvider } from "@/services/railway-provider";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = SearchQuerySchema.safeParse({
    from: sp.get("from") || undefined,
    to: sp.get("to") || undefined,
    date: sp.get("date") || undefined,
    passengers: sp.get("passengers") || 1,
    travelClass: sp.get("travelClass") || undefined,
    trainType: sp.get("trainType") || undefined,
    sort: sp.get("sort") || "departure",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search parameters", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const provider = getRailwayProvider();
  const trains = await provider.searchTrains(parsed.data);
  return NextResponse.json({
    trains,
    total: trains.length,
    provider: provider.name,
    isSimulated: provider.isSimulated,
  });
}
