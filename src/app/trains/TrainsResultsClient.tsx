"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, SlidersHorizontal, TrainFront } from "lucide-react";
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

const TRAIN_THUMB: Record<string, string> = {
  "Vande Bharat": "/images/train-vande-bharat.jpg",
  Rajdhani: "/images/train-rajdhani.jpg",
  Shatabdi: "/images/train-shatabdi.jpg",
  Duronto: "/images/train-rajdhani.jpg",
  Humsafar: "/images/train-shatabdi.jpg",
  "Garib Rath": "/images/train-vande-bharat.jpg",
};

const ALL_TYPES = ["Vande Bharat", "Rajdhani", "Shatabdi", "Duronto", "Humsafar", "Garib Rath"];
const ALL_CLASSES = ["1A", "2A", "3A", "SL", "CC", "EC"];

export function TrainsResultsClient({
  initialTrains,
  initialDate,
  initialClass,
}: TrainsResultsClientProps) {
  const [sort, setSort] = useState<"departure" | "duration" | "fare">("departure");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>(
    initialClass ? [initialClass] : []
  );

  const toggleType = (t: string) => {
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const toggleClass = (c: string) => {
    setSelectedClasses((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const filtered = useMemo(() => {
    const list = initialTrains.filter((t) => {
      if (selectedTypes.length > 0 && !selectedTypes.includes(t.trainType)) return false;
      if (
        selectedClasses.length > 0 &&
        !t.classes.some((c) => selectedClasses.includes(c.travelClass))
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sort === "duration") return a.durationMinutes - b.durationMinutes;
      if (sort === "fare") {
        return (
          Math.min(...a.classes.map((c) => c.fareInr)) -
          Math.min(...b.classes.map((c) => c.fareInr))
        );
      }
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [initialTrains, sort, selectedTypes, selectedClasses]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Filters Sidebar (exact match to bottom-left mockup!) */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#edf1f7] pb-3">
              <h2 className="inline-flex items-center gap-2 text-base font-semibold text-[#0d192b]">
                <SlidersHorizontal className="h-4 w-4 text-[#2f7cf6]" /> Filters
              </h2>
              {(selectedTypes.length > 0 || selectedClasses.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTypes([]);
                    setSelectedClasses([]);
                  }}
                  className="text-xs font-medium text-[#2f7cf6] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Train Type Checkboxes */}
            <div className="mt-5">
              <h3 className="text-xs font-semibold text-[#334155]">Train Type</h3>
              <div className="mt-3 space-y-2.5">
                {ALL_TYPES.map((type) => {
                  const checked = selectedTypes.includes(type);
                  return (
                    <label
                      key={type}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#334155]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleType(type)}
                        className="h-4 w-4 rounded border-[#cbd5e1] accent-[#2f7cf6]"
                      />
                      <span className={cn(checked && "font-medium text-[#0d192b]")}>{type}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Travel Class Checkboxes */}
            <div className="mt-6 border-t border-[#edf1f7] pt-5">
              <h3 className="text-xs font-semibold text-[#334155]">Class</h3>
              <div className="mt-3 space-y-2.5">
                {ALL_CLASSES.map((cl) => {
                  const checked = selectedClasses.includes(cl);
                  return (
                    <label
                      key={cl}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#334155]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleClass(cl)}
                        className="h-4 w-4 rounded border-[#cbd5e1] accent-[#2f7cf6]"
                      />
                      <span className={cn(checked && "font-medium text-[#0d192b]")}>
                        {CLASS_LABELS[cl]}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Right Results Column */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-[#0d192b]">
                Available Trains ({filtered.length})
              </h1>
              {initialDate && (
                <p className="text-xs text-[#64748b] tabular-nums">
                  Simulated schedule · Journey date {initialDate}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <span>Sort by:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="h-9 rounded-lg border border-[#d6deea] bg-white px-3 text-xs font-medium text-[#0d192b] outline-none focus:border-[#2f7cf6]"
              >
                <option value="departure">Departure Time</option>
                <option value="duration">Duration</option>
                <option value="fare">Lowest Fare</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-14 text-center">
                <TrainFront className="mx-auto h-9 w-9 text-[#94a3b8]" />
                <h3 className="mt-3 text-base font-semibold text-[#0d192b]">
                  No trains match those filters
                </h3>
                <p className="mt-1 text-sm text-[#64748b]">
                  Clear filters or browse our complete 6-train Indian Railways fleet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTypes([]);
                    setSelectedClasses([]);
                  }}
                  className="mt-4 rounded-full bg-[#2f7cf6] px-5 py-2 text-xs font-semibold text-white"
                >
                  Show all trains
                </button>
              </div>
            ) : (
              filtered.map((train) => {
                const minFare = Math.min(...train.classes.map((c) => c.fareInr));
                const thumb = TRAIN_THUMB[train.trainType] || "/images/train-vande-bharat.jpg";
                return (
                  <article
                    key={train.journeyId}
                    className="flex flex-col gap-4 rounded-2xl border border-[#e2e8f0] bg-white p-3.5 shadow-xs transition hover:border-[#93c5fd] hover:shadow-[0_10px_28px_rgba(13,25,43,0.08)] sm:flex-row sm:items-center sm:p-4"
                  >
                    {/* Left photorealistic thumbnail */}
                    <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-[#dce5f0] sm:h-28 sm:w-44">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumb}
                        alt={train.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Center info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-[#0d192b]">{train.name}</h2>
                        {train.maxSpeedKmph >= 160 && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Fastest
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-[#64748b] tabular-nums">
                        #{train.trainNumber} · {train.trainType}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm tabular-nums">
                        <span className="font-medium text-[#1e293b]">
                          {train.originName} → {train.destinationName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#64748b]">
                          <Clock className="h-3.5 w-3.5" /> {formatDuration(train.durationMinutes)}
                        </span>
                        <span className="text-xs font-medium text-[#334155]">
                          {train.departureTime} → {train.arrivalTime}
                        </span>
                      </div>
                    </div>

                    {/* Right price + classes + View 3D button */}
                    <div className="flex shrink-0 items-center justify-between gap-5 border-t border-[#edf1f7] pt-3 sm:border-t-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <div className="text-xl font-bold text-[#0d192b] tabular-nums">
                          {formatInr(minFare)}
                        </div>
                        <div className="text-[11px] text-[#64748b]">per person</div>
                        <div className="mt-1 flex flex-wrap gap-1 sm:justify-end">
                          {train.classes.slice(0, 3).map((cls) => (
                            <span
                              key={cls.travelClass}
                              className="rounded bg-[#eff4fb] px-1.5 py-0.5 text-[10px] font-semibold text-[#1e3a5f]"
                            >
                              {cls.travelClass}
                            </span>
                          ))}
                        </div>
                      </div>

                      <Link
                        href={`/explore/${train.trainNumber}?date=${train.journeyDate}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(37,99,235,0.38)] transition hover:from-[#1d4ed8] hover:to-[#2563eb]"
                      >
                        View 3D <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
