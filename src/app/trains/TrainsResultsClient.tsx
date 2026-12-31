"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, SlidersHorizontal, TrainFront } from "lucide-react";
import { TrainSearchForm } from "@/components/train/TrainSearchForm";
import { CLASS_LABELS, cn, formatDuration, formatInr } from "@/lib/utils";
import type { TrainSearchResultDTO } from "@/types/railway";

interface TrainsResultsClientProps {
  initialTrains: TrainSearchResultDTO[];
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialPassengers?: number;
  initialClass?: string;
}

export function TrainsResultsClient({
  initialTrains,
  initialFrom,
  initialTo,
  initialDate,
  initialPassengers,
  initialClass,
}: TrainsResultsClientProps) {
  const [sort, setSort] = useState<"departure" | "duration" | "fare">("departure");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedClass, setSelectedClass] = useState<string>(initialClass || "ALL");

  const trainTypes = useMemo(() => {
    const s = new Set(initialTrains.map((t) => t.trainType));
    return ["ALL", ...Array.from(s)];
  }, [initialTrains]);

  const filtered = useMemo(() => {
    const list = initialTrains.filter((t) => {
      if (selectedType !== "ALL" && t.trainType !== selectedType) return false;
      if (selectedClass !== "ALL" && !t.classes.some((c) => c.travelClass === selectedClass)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sort === "duration") return a.durationMinutes - b.durationMinutes;
      if (sort === "fare") {
        return Math.min(...a.classes.map((c) => c.fareInr)) - Math.min(...b.classes.map((c) => c.fareInr));
      }
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [initialTrains, sort, selectedType, selectedClass]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <TrainSearchForm
        compact
        initialFrom={initialFrom || ""}
        initialTo={initialTo || ""}
        initialDate={initialDate}
        initialPassengers={initialPassengers || 1}
        initialClass={initialClass || ""}
      />

      {/* Filter & Sort toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e2dc] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#84847c]">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Train Type:
          </span>
          {trainTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition",
                selectedType === type
                  ? "border-[#14365d] bg-[#14365d] text-white"
                  : "border-[#e3e2dc] bg-white text-[#5a5a55] hover:border-[#cfcdc4]"
              )}
            >
              {type === "ALL" ? "All Fleet" : type}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="h-9 rounded-lg border border-[#e3e2dc] bg-white px-2.5 text-xs font-medium text-[#141413] outline-none"
          >
            <option value="ALL">All Classes</option>
            {["EC", "CC", "1A", "2A", "3A", "SL"].map((cl) => (
              <option key={cl} value={cl}>
                {CLASS_LABELS[cl]} ({cl})
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-9 rounded-lg border border-[#e3e2dc] bg-white px-2.5 text-xs font-medium text-[#141413] outline-none"
          >
            <option value="departure">Sort: Departure</option>
            <option value="duration">Sort: Duration</option>
            <option value="fare">Sort: Lowest Fare</option>
          </select>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-[#84847c]">
        <span>
          Showing <strong className="text-[#141413]">{filtered.length}</strong> simulated Indian
          Railways services
        </span>
        {initialDate && <span className="tabular-nums">Journey Date: {initialDate}</span>}
      </div>

      {/* Results list */}
      <div className="mt-4 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#e3e2dc] bg-white p-12 text-center">
            <TrainFront className="mx-auto h-8 w-8 text-[#84847c]" />
            <h3 className="mt-3 text-base font-semibold text-[#141413]">
              No matching trains found
            </h3>
            <p className="mt-1 text-sm text-[#5a5a55]">
              Try clearing the station filter or exploring our full 6-train demonstration fleet.
            </p>
            <Link
              href="/trains"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#14365d] px-4 py-2 text-sm font-medium text-white"
            >
              Show all trains
            </Link>
          </div>
        ) : (
          filtered.map((train) => (
            <div
              key={train.journeyId}
              className="rounded-2xl border border-[#e3e2dc] bg-white p-5 transition hover:border-[#cfcdc4] hover:shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: train.livery.secondary }}
                    />
                    <span className="text-xs font-semibold text-[#84847c] tabular-nums">
                      #{train.trainNumber}
                    </span>
                    <span className="rounded-md bg-[#f6f6f3] px-2 py-0.5 text-[11px] font-medium text-[#5a5a55]">
                      {train.trainType}
                    </span>
                    <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                      Simulated
                    </span>
                  </div>

                  <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#141413]">
                    {train.name}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-5 text-sm tabular-nums">
                    <div>
                      <div className="text-lg font-semibold text-[#141413]">
                        {train.departureTime}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[#5a5a55]">
                        <MapPin className="h-3 w-3" /> {train.originName} ({train.originCode})
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <span className="flex items-center gap-1 text-xs font-medium text-[#84847c]">
                        <Clock className="h-3 w-3" /> {formatDuration(train.durationMinutes)}
                      </span>
                      <div className="my-1 h-px w-20 bg-[#cfcdc4]" />
                      <span className="text-[11px] text-[#84847c]">{train.distanceKm} km</span>
                    </div>

                    <div>
                      <div className="text-lg font-semibold text-[#141413]">
                        {train.arrivalTime}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[#5a5a55]">
                        <MapPin className="h-3 w-3" /> {train.destinationName} (
                        {train.destinationCode})
                      </div>
                    </div>
                  </div>
                </div>

                {/* Class cards + Explore CTA */}
                <div className="flex flex-col gap-3 lg:items-end">
                  <div className="flex flex-wrap gap-2">
                    {train.classes.map((cls) => (
                      <Link
                        key={cls.travelClass}
                        href={`/explore/${train.trainNumber}?date=${train.journeyDate}&class=${cls.travelClass}`}
                        className="rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 py-2 text-left transition hover:border-[#14365d] hover:bg-white"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-[#141413]">
                            {cls.travelClass}
                          </span>
                          <span className="text-xs font-semibold text-[#141413] tabular-nums">
                            {formatInr(cls.fareInr)}
                          </span>
                        </div>
                        <div
                          className={cn(
                            "mt-0.5 text-[11px] font-medium tabular-nums",
                            cls.availableSeats > 0 ? "text-emerald-700" : "text-red-600"
                          )}
                        >
                          {cls.availableSeats > 0 ? `AVL ${cls.availableSeats}` : "FULL"}
                        </div>
                      </Link>
                    ))}
                  </div>

                  <Link
                    href={`/explore/${train.trainNumber}?date=${train.journeyDate}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14365d] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0e2847]"
                  >
                    Explore in 3D &amp; Select Seat <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
