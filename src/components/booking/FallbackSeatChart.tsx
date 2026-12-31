"use client";

import React from "react";
import { cn, formatInr } from "@/lib/utils";
import type { Seat3DDTO } from "@/types/railway";

interface FallbackSeatChartProps {
  seats: Seat3DDTO[];
  selectedSeatIds: string[];
  onSelectSeat: (seat: Seat3DDTO) => void;
}

export function FallbackSeatChart({
  seats,
  selectedSeatIds,
  onSelectSeat,
}: FallbackSeatChartProps) {
  if (seats.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#cfcdc4] p-6 text-center text-sm text-[#5a5a55]">
        Select a coach to load its seat map.
      </div>
    );
  }

  // Group seats by bay / row for a clean structured chart
  const byRow = new Map<number, Seat3DDTO[]>();
  for (const s of seats) {
    const list = byRow.get(s.bayNumber) || [];
    list.push(s);
    byRow.set(s.bayNumber, list);
  }

  return (
    <div className="space-y-3 overflow-x-auto pb-1">
      {Array.from(byRow.entries()).map(([bay, rowSeats]) => (
        <div
          key={bay}
          className="flex items-center gap-2 rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 p-2.5"
        >
          <span className="w-14 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
            Bay {bay}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {rowSeats.map((seat) => {
              const isSelected = selectedSeatIds.includes(seat.seatId) || seat.heldByMe;
              const isAvailable = seat.state === "AVAILABLE" || seat.heldByMe;
              const isHeld = seat.state === "HELD" || seat.state === "PAYMENT_PENDING";
              const isBooked = seat.state === "CONFIRMED";
              return (
                <button
                  key={seat.seatId}
                  type="button"
                  onClick={() => onSelectSeat(seat)}
                  title={`${seat.seatLabel} · ${formatInr(seat.fareInr)} · ${seat.state}`}
                  className={cn(
                    "flex h-10 min-w-[3.25rem] flex-col items-center justify-center rounded-lg border px-2 text-xs font-semibold tabular-nums transition-all",
                    isSelected
                      ? "border-[#2563eb] bg-[#2563eb] text-white shadow-sm"
                      : isAvailable
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-500 hover:bg-emerald-100"
                        : isHeld
                          ? "border-amber-300 bg-amber-50 text-amber-800"
                          : isBooked
                            ? "border-red-200 bg-red-50 text-red-700 opacity-85"
                            : "border-neutral-200 bg-neutral-100 text-neutral-500"
                  )}
                >
                  <span>{seat.seatNumber}</span>
                  <span className="text-[9px] font-normal opacity-80">
                    {seat.windowPosition === "WINDOW"
                      ? "WIN"
                      : seat.windowPosition === "AISLE"
                        ? "AIS"
                        : seat.windowPosition === "SIDE_LOWER"
                          ? "SL"
                          : seat.windowPosition === "SIDE_UPPER"
                            ? "SU"
                            : "MID"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
