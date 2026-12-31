import { NextRequest, NextResponse } from "next/server";
import { getRailwayProvider } from "@/services/railway-provider";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const date = req.nextUrl.searchParams.get("date") || undefined;
  const provider = getRailwayProvider();
  const train = await provider.getTrainDetail(trainNumber, date);
  if (!train) {
    return NextResponse.json({ error: "Train not found" }, { status: 404 });
  }
  return NextResponse.json({ train, isSimulated: provider.isSimulated });
}
