import React from "react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { TrainsResultsClient } from "./TrainsResultsClient";
import { searchTrains } from "@/lib/db/sqlite";
import { getTodayIsoOffset } from "@/lib/utils";
import type { TravelClass } from "@/types/railway";

export const dynamic = "force-dynamic";

export default async function TrainsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const from = typeof sp.from === "string" && sp.from ? sp.from : undefined;
  const to = typeof sp.to === "string" && sp.to ? sp.to : undefined;
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : getTodayIsoOffset(1);
  const passengers = typeof sp.passengers === "string" ? Number(sp.passengers) || 1 : 1;
  const travelClass =
    typeof sp.travelClass === "string" && ["1A", "2A", "3A", "SL", "CC", "EC"].includes(sp.travelClass)
      ? (sp.travelClass as TravelClass)
      : undefined;

  const trains = searchTrains({ from, to, date, travelClass });

  return (
    <div className="min-h-screen flex flex-col bg-[#eef2f8]">
      <Navbar variant="dark" />
      <main className="flex-1">
        <TrainsResultsClient
          initialTrains={trains}
          initialFrom={from}
          initialTo={to}
          initialDate={date}
          initialPassengers={passengers}
          initialClass={travelClass}
        />
      </main>
      <Footer />
    </div>
  );
}
