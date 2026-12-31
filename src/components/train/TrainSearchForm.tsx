"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Calendar, Search, Users } from "lucide-react";
import { getTodayIsoOffset } from "@/lib/utils";
import type { StationDTO } from "@/types/railway";

interface TrainSearchFormProps {
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialPassengers?: number;
  initialClass?: string;
  compact?: boolean;
}

export function TrainSearchForm({
  initialFrom = "NDLS",
  initialTo = "BSB",
  initialDate,
  initialPassengers = 1,
  initialClass = "",
  compact = false,
}: TrainSearchFormProps) {
  const router = useRouter();
  const [stations, setStations] = useState<StationDTO[]>([]);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate || getTodayIsoOffset(1));
  const [passengers, setPassengers] = useState(initialPassengers);
  const [travelClass, setTravelClass] = useState(initialClass);

  useEffect(() => {
    fetch("/api/stations")
      .then((r) => r.json())
      .then((d) => setStations(d.stations || []))
      .catch(() => null);
  }, []);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    if (date) qs.set("date", date);
    qs.set("passengers", String(passengers));
    if (travelClass) qs.set("travelClass", travelClass);
    router.push(`/trains?${qs.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        compact
          ? "grid grid-cols-1 gap-3 rounded-2xl border border-[#e3e2dc] bg-white p-3 shadow-sm md:grid-cols-12"
          : "grid grid-cols-1 gap-3 rounded-2xl border border-[#e3e2dc] bg-white p-4 shadow-[0_12px_36px_rgba(20,20,19,0.06)] md:grid-cols-12"
      }
    >
      {/* Origin */}
      <div className="relative md:col-span-3">
        <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
          From
        </label>
        <select
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-11 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm font-medium text-[#141413] outline-none transition focus:border-[#14365d] focus:bg-white"
        >
          <option value="">All Stations</option>
          {stations.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
      </div>

      {/* Swap button */}
      <div className="hidden items-end justify-center pb-1.5 md:col-span-1 md:flex">
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap stations"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e3e2dc] bg-[#f6f6f3] text-[#5a5a55] transition hover:border-[#14365d] hover:text-[#14365d]"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Destination */}
      <div className="md:col-span-3">
        <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
          To
        </label>
        <select
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-11 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm font-medium text-[#141413] outline-none transition focus:border-[#14365d] focus:bg-white"
        >
          <option value="">All Destinations</option>
          {stations.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
      </div>

      {/* Date */}
      <div className="md:col-span-2">
        <label className="mb-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
          <Calendar className="h-3 w-3" /> Date
        </label>
        <input
          type="date"
          value={date}
          min={getTodayIsoOffset(0)}
          onChange={(e) => setDate(e.target.value)}
          className="h-11 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm font-medium text-[#141413] tabular-nums outline-none transition focus:border-[#14365d] focus:bg-white"
        />
      </div>

      {/* Guests & Class */}
      <div className="grid grid-cols-2 gap-2 md:col-span-2">
        <div>
          <label className="mb-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
            <Users className="h-3 w-3" /> Pax
          </label>
          <select
            value={passengers}
            onChange={(e) => setPassengers(Number(e.target.value))}
            className="h-11 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-2.5 text-sm font-medium text-[#141413] outline-none focus:border-[#14365d] focus:bg-white"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
            Class
          </label>
          <select
            value={travelClass}
            onChange={(e) => setTravelClass(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-2 text-sm font-medium text-[#141413] outline-none focus:border-[#14365d] focus:bg-white"
          >
            <option value="">Any</option>
            <option value="EC">EC</option>
            <option value="CC">CC</option>
            <option value="1A">1A</option>
            <option value="2A">2A</option>
            <option value="3A">3A</option>
            <option value="SL">SL</option>
          </select>
        </div>
      </div>

      {/* Submit */}
      <div className="flex items-end md:col-span-1">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#14365d] px-4 text-sm font-medium text-white transition hover:bg-[#0e2847] active:scale-[0.98]"
        >
          <Search className="h-4 w-4" />
          <span className="md:hidden">Search Trains</span>
        </button>
      </div>
    </form>
  );
}
