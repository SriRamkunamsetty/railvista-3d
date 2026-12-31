import React from "react";
import { notFound } from "next/navigation";
import { ExplorerWorkspace } from "@/components/booking/ExplorerWorkspace";
import { getTrainDetail } from "@/lib/db/sqlite";
import { getTodayIsoOffset } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ExploreTrainPage({
  params,
  searchParams,
}: {
  params: Promise<{ trainNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { trainNumber } = await params;
  const sp = await searchParams;
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : getTodayIsoOffset(1);
  const initialClass = typeof sp.class === "string" ? sp.class : undefined;

  const train = getTrainDetail(trainNumber, date);
  if (!train) notFound();

  return <ExplorerWorkspace initialTrain={train} initialClass={initialClass} />;
}
