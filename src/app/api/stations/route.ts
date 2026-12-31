import { NextResponse } from "next/server";
import { getRailwayProvider } from "@/services/railway-provider";

export async function GET() {
  const provider = getRailwayProvider();
  const stations = await provider.getStations();
  return NextResponse.json({
    stations,
    provider: provider.name,
    isSimulated: provider.isSimulated,
  });
}
