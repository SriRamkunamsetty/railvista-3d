"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Grid3X3,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  TrainFront,
  View,
} from "lucide-react";
import { FallbackSeatChart } from "./FallbackSeatChart";
import {
  CLASS_LABELS,
  SEAT_STATE_META,
  cn,
  computeFareBreakdown,
  formatDuration,
  formatInr,
} from "@/lib/utils";
import type {
  CameraMode,
  CoachSummaryDTO,
  QualityPreset,
  Seat3DDTO,
  TrainDetailDTO,
} from "@/types/railway";

const RailwayCanvas = dynamic(
  () => import("@/three/RailwayCanvas").then((m) => m.RailwayCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#e5e9ee]">
        <div className="text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#14365d] border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-[#5a5a55]">Loading 3D railway environment…</p>
        </div>
      </div>
    ),
  }
);

interface ExplorerWorkspaceProps {
  initialTrain: TrainDetailDTO;
  initialClass?: string;
}

export function ExplorerWorkspace({ initialTrain, initialClass }: ExplorerWorkspaceProps) {
  const router = useRouter();
  const [train] = useState<TrainDetailDTO>(initialTrain);
  const [view, setView] = useState<"exterior" | "interior">("exterior");
  const [displayMode, setDisplayMode] = useState<"3d" | "2d">("3d");
  const [cameraMode, setCameraMode] = useState<CameraMode>("exterior_overview");
  const [quality, setQuality] = useState<QualityPreset>("high");
  const [windowMoving, setWindowMoving] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  const defaultCoach =
    train.coaches.find((c) => initialClass && c.travelClass === initialClass) || train.coaches[0];
  const [selectedCoach, setSelectedCoach] = useState<CoachSummaryDTO | null>(defaultCoach || null);
  const [seats, setSeats] = useState<Seat3DDTO[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [focusedSeat, setFocusedSeat] = useState<Seat3DDTO | null>(null);
  const [holding, setHolding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");

  const fetchCoachInventory = useCallback(
    async (coachId: string, silent = false) => {
      if (!silent) setLoadingSeats(true);
      try {
        const res = await fetch(
          `/api/inventory?journeyId=${encodeURIComponent(train.journeyId)}&coachId=${encodeURIComponent(coachId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error("Failed to load coach inventory");
        const data = await res.json();
        setSeats(data.seats || []);
        setSelectedCoach(data.coach || null);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      } catch (err) {
        if (!silent) setErrorMsg(err instanceof Error ? err.message : "Could not load seats");
      } finally {
        if (!silent) setLoadingSeats(false);
      }
    },
    [train.journeyId]
  );

  // Load initial coach seats + live 10s sync polling
  useEffect(() => {
    if (!selectedCoach?.id) return;
    fetchCoachInventory(selectedCoach.id);
    const id = setInterval(() => {
      fetchCoachInventory(selectedCoach.id, true);
    }, 10000);
    return () => clearInterval(id);
  }, [selectedCoach?.id, fetchCoachInventory]);

  const handleEnterCoach = (coach: CoachSummaryDTO) => {
    setErrorMsg(null);
    if (selectedCoach?.id !== coach.id) {
      setSelectedSeatIds([]);
      setFocusedSeat(null);
    }
    setSelectedCoach(coach);
    setView("interior");
    setCameraMode("interior_overview");
  };

  const handleSeatClick = (seat: Seat3DDTO) => {
    setErrorMsg(null);
    setFocusedSeat(seat);
    if (view === "interior" && displayMode === "3d") {
      setCameraMode("seat_inspection");
    }
  };

  const handleToggleSelectSeat = (seat: Seat3DDTO) => {
    setErrorMsg(null);
    const canSelect = seat.state === "AVAILABLE" || seat.heldByMe;
    if (!canSelect) {
      setErrorMsg(`Seat ${seat.seatNumber} is currently ${seat.state.toLowerCase()}.`);
      return;
    }
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.seatId)) return prev.filter((id) => id !== seat.seatId);
      if (prev.length >= 6) {
        setErrorMsg("Maximum 6 seats can be held in a single reservation.");
        return prev;
      }
      return [...prev, seat.seatId];
    });
  };

  const handleHoldAndCheckout = async () => {
    if (!selectedCoach || selectedSeatIds.length === 0) return;
    setHolding(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          journeyId: train.journeyId,
          coachId: selectedCoach.id,
          seatIds: selectedSeatIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not lock selected seats.");
        await fetchCoachInventory(selectedCoach.id, true);
        return;
      }
      router.push(`/checkout?holdId=${encodeURIComponent(data.hold.id)}`);
    } catch {
      setErrorMsg("Network error while reserving seats. Please retry.");
    } finally {
      setHolding(false);
    }
  };

  const selectedSeats = seats.filter((s) => selectedSeatIds.includes(s.seatId));
  const subtotal = selectedSeats.reduce((sum, s) => sum + s.fareInr, 0);
  const fare = computeFareBreakdown(subtotal);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f6f6f3]">
      {/* Minimal Top Bar */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#e3e2dc] bg-white px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/trains?from=${train.originCode}&to=${train.destinationCode}&date=${train.journeyDate}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e3e2dc] text-[#5a5a55] hover:bg-[#f6f6f3] hover:text-[#141413]"
            aria-label="Back to search results"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-[#141413]">{train.name}</span>
              <span className="hidden rounded bg-[#f6f6f3] px-1.5 py-0.5 text-[11px] font-medium text-[#5a5a55] tabular-nums sm:inline">
                #{train.trainNumber}
              </span>
              <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                Simulated
              </span>
            </div>
            <p className="truncate text-[11px] text-[#84847c] tabular-nums">
              {train.originCode} → {train.destinationCode} · {train.journeyDate} ·{" "}
              {train.departureTime} – {train.arrivalTime} ({formatDuration(train.durationMinutes)})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => selectedCoach && fetchCoachInventory(selectedCoach.id)}
            className="hidden items-center gap-1.5 rounded-lg border border-[#e3e2dc] bg-[#f6f6f3] px-2.5 py-1.5 text-[11px] font-medium text-[#5a5a55] hover:text-[#141413] sm:inline-flex"
            title="Refresh live seat availability"
          >
            <RefreshCw className={cn("h-3 w-3", loadingSeats && "animate-spin")} />
            {lastSyncedAt ? `Synced ${lastSyncedAt}` : "Sync"}
          </button>

          <button
            type="button"
            onClick={() => setDisplayMode(displayMode === "3d" ? "2d" : "3d")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3e2dc] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] hover:bg-[#f6f6f3]"
          >
            {displayMode === "3d" ? (
              <>
                <Grid3X3 className="h-3.5 w-3.5" /> 2D Chart
              </>
            ) : (
              <>
                <View className="h-3.5 w-3.5" /> 3D View
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="relative flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left: Immersive 3D / 2D Canvas */}
        <div className="relative min-h-[380px] flex-1 overflow-hidden bg-[#e5e9ee]">
          {/* Top-left Coach Switcher Pill Strip */}
          <div className="absolute left-3 right-3 top-3 z-20 flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                setView("exterior");
                setCameraMode("exterior_overview");
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-xs backdrop-blur-md transition",
                view === "exterior"
                  ? "border-[#14365d] bg-[#14365d] text-white"
                  : "border-[#e3e2dc] bg-white/92 text-[#141413] hover:bg-white"
              )}
            >
              <TrainFront className="h-3.5 w-3.5" /> Exterior
            </button>
            {train.coaches.map((c) => {
              const active = view === "interior" && selectedCoach?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleEnterCoach(c)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium shadow-xs backdrop-blur-md transition tabular-nums",
                    active
                      ? "border-[#2563eb] bg-[#2563eb] text-white"
                      : "border-[#e3e2dc] bg-white/92 text-[#141413] hover:border-[#14365d] hover:bg-white"
                  )}
                >
                  <span className="font-semibold">{c.coachCode}</span>{" "}
                  <span className="opacity-70">{c.travelClass}</span>
                </button>
              );
            })}
          </div>

          {/* 3D Viewport or 2D Seat Chart */}
          {displayMode === "3d" ? (
            <RailwayCanvas
              train={train}
              view={view}
              cameraMode={cameraMode}
              quality={quality}
              selectedCoach={selectedCoach}
              seats={seats}
              selectedSeatIds={selectedSeatIds}
              focusedSeat={focusedSeat}
              windowMoving={windowMoving}
              resetSignal={resetSignal}
              onSelectCoach={handleEnterCoach}
              onSelectSeat={handleSeatClick}
            />
          ) : (
            <div className="h-full overflow-y-auto bg-[#f6f6f3] p-6 pt-16">
              <div className="mx-auto max-w-3xl rounded-2xl border border-[#e3e2dc] bg-white p-6 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#141413]">
                      {selectedCoach?.coachCode} · {selectedCoach?.configName}
                    </h2>
                    <p className="text-xs text-[#84847c]">
                      Accessible 2D layout synced to the same live journey inventory.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 tabular-nums">
                    {selectedCoach?.availableCount || 0} available
                  </span>
                </div>
                <FallbackSeatChart
                  seats={seats}
                  selectedSeatIds={selectedSeatIds}
                  onSelectSeat={handleSeatClick}
                />
              </div>
            </div>
          )}

          {/* Bottom-left Camera & Environment Controls */}
          {displayMode === "3d" && (
            <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#e3e2dc] bg-white/92 p-1.5 shadow-sm backdrop-blur-md">
              {view === "exterior" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setCameraMode("exterior_overview")}
                    className={cn(
                      "rounded-xl px-3 py-1.5 text-xs font-medium transition",
                      cameraMode === "exterior_overview"
                        ? "bg-[#14365d] text-white"
                        : "text-[#5a5a55] hover:bg-[#f6f6f3]"
                    )}
                  >
                    Full Consist
                  </button>
                  <button
                    type="button"
                    onClick={() => selectedCoach && setCameraMode("coach_focus")}
                    className={cn(
                      "rounded-xl px-3 py-1.5 text-xs font-medium transition",
                      cameraMode === "coach_focus"
                        ? "bg-[#14365d] text-white"
                        : "text-[#5a5a55] hover:bg-[#f6f6f3]"
                    )}
                  >
                    Focus Coach
                  </button>
                  {selectedCoach && (
                    <button
                      type="button"
                      onClick={() => handleEnterCoach(selectedCoach)}
                      className="rounded-xl bg-[#2563eb] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      Enter {selectedCoach.coachCode} →
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setCameraMode("interior_overview")}
                    className={cn(
                      "rounded-xl px-2.5 py-1.5 text-xs font-medium transition",
                      cameraMode === "interior_overview"
                        ? "bg-[#14365d] text-white"
                        : "text-[#5a5a55] hover:bg-[#f6f6f3]"
                    )}
                  >
                    Aisle View
                  </button>
                  <button
                    type="button"
                    disabled={!focusedSeat}
                    onClick={() => setCameraMode("seat_inspection")}
                    className={cn(
                      "rounded-xl px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-40",
                      cameraMode === "seat_inspection"
                        ? "bg-[#14365d] text-white"
                        : "text-[#5a5a55] hover:bg-[#f6f6f3]"
                    )}
                  >
                    Inspect Seat
                  </button>
                  <button
                    type="button"
                    disabled={!focusedSeat}
                    onClick={() => setCameraMode("first_person")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-40",
                      cameraMode === "first_person"
                        ? "bg-[#14365d] text-white"
                        : "text-[#5a5a55] hover:bg-[#f6f6f3]"
                    )}
                  >
                    <Eye className="h-3.5 w-3.5" /> Passenger View
                  </button>
                  <button
                    type="button"
                    onClick={() => setWindowMoving((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#e3e2dc] bg-[#f6f6f3] px-2.5 py-1.5 text-xs font-medium text-[#141413]"
                    title="Toggle moving route scenery outside windows"
                  >
                    {windowMoving ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {windowMoving ? "Pause View" : "Cruising View"}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setResetSignal((n) => n + 1)}
                className="rounded-xl p-1.5 text-[#5a5a55] hover:bg-[#f6f6f3] hover:text-[#141413]"
                title="Reset camera"
                aria-label="Reset camera"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div className="hidden items-center gap-1 border-l border-[#e3e2dc] pl-1.5 sm:flex">
                <Layers className="h-3 w-3 text-[#84847c]" />
                <select
                  aria-label="3D graphics quality"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as QualityPreset)}
                  className="bg-transparent text-[11px] font-medium text-[#5a5a55] outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="ultra">Ultra</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Right: Floating Seat Inspector & Booking Summary Sidebar */}
        <aside className="flex w-full shrink-0 flex-col border-t border-[#e3e2dc] bg-white lg:w-[360px] lg:border-l lg:border-t-0">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Coach Info */}
            {selectedCoach && (
              <div className="rounded-2xl border border-[#e3e2dc] bg-[#f6f6f3]/70 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#84847c]">
                      {CLASS_LABELS[selectedCoach.travelClass]}
                    </span>
                    <h2 className="text-base font-semibold text-[#141413]">
                      Coach {selectedCoach.coachCode}
                    </h2>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-semibold text-emerald-700">
                      {selectedCoach.availableCount} / {selectedCoach.seatCount}
                    </div>
                    <div className="text-[11px] text-[#84847c]">open seats</div>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-[#5a5a55]">{selectedCoach.configName}</p>
              </div>
            )}

            {/* Legend */}
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-[#5a5a55]">
              {(["AVAILABLE", "SELECTED", "HELD", "CONFIRMED", "UNAVAILABLE"] as const).map((st) => (
                <span key={st} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SEAT_STATE_META[st].color }}
                  />
                  {SEAT_STATE_META[st].label}
                </span>
              ))}
            </div>

            {/* Active Seat Inspector Card */}
            {focusedSeat ? (
              <div className="rounded-2xl border border-[#14365d]/20 bg-[#f6f6f3]/40 p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#84847c]">
                      Selected Inspector
                    </p>
                    <h3 className="text-lg font-semibold text-[#141413]">
                      {focusedSeat.seatLabel}
                    </h3>
                    <p className="text-xs text-[#5a5a55]">
                      Coach {focusedSeat.coachCode} · {focusedSeat.seatCategory} ·{" "}
                      {focusedSeat.windowPosition.replace("_", " ")}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                      (selectedSeatIds.includes(focusedSeat.seatId) || focusedSeat.heldByMe)
                        ? SEAT_STATE_META.SELECTED.badgeClass
                        : SEAT_STATE_META[focusedSeat.state]?.badgeClass
                    )}
                  >
                    {selectedSeatIds.includes(focusedSeat.seatId)
                      ? "Selected"
                      : focusedSeat.heldByMe
                        ? "Held by you"
                        : SEAT_STATE_META[focusedSeat.state]?.label || focusedSeat.state}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-[#e3e2dc] pt-3">
                  <span className="text-xs text-[#84847c]">Current fare (excl. GST)</span>
                  <span className="text-base font-semibold text-[#141413] tabular-nums">
                    {formatInr(focusedSeat.fareInr)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setView("interior");
                      setDisplayMode("3d");
                      setCameraMode("first_person");
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e3e2dc] bg-white px-3 py-2 text-xs font-medium text-[#141413] hover:border-[#14365d]"
                  >
                    <Eye className="h-3.5 w-3.5" /> Window View
                  </button>
                  <button
                    type="button"
                    disabled={!(focusedSeat.state === "AVAILABLE" || focusedSeat.heldByMe)}
                    onClick={() => handleToggleSelectSeat(focusedSeat)}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-45",
                      selectedSeatIds.includes(focusedSeat.seatId)
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-[#14365d] text-white hover:bg-[#0e2847]"
                    )}
                  >
                    {selectedSeatIds.includes(focusedSeat.seatId) ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Selected
                      </>
                    ) : (
                      "Select Seat"
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#cfcdc4] p-5 text-center">
                <p className="text-sm font-medium text-[#141413]">
                  {view === "exterior"
                    ? "Click a coach on the platform"
                    : "Click any seat inside the coach"}
                </p>
                <p className="mt-1 text-xs text-[#84847c]">
                  {view === "exterior"
                    ? "Enter its 3D interior to inspect seating, legroom, and route window views."
                    : "Preview the passenger window perspective and add up to 6 seats to your booking."}
                </p>
              </div>
            )}

            {/* Quick Selected Seats Pills */}
            {selectedSeats.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#84847c]">
                  Your Selection ({selectedSeats.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSeats.map((s) => (
                    <button
                      key={s.seatId}
                      type="button"
                      onClick={() => handleToggleSelectSeat(s)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 tabular-nums"
                    >
                      {s.coachCode}-{s.seatNumber} · {formatInr(s.fareInr)} ×
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Route Stops Summary */}
            <div className="border-t border-[#e3e2dc] pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#84847c]">
                Route Schedule · {train.distanceKm} km
              </div>
              <div className="mt-2.5 space-y-2">
                {train.stops.map((st) => (
                  <div key={st.stationCode} className="flex items-center justify-between text-xs tabular-nums">
                    <div>
                      <span className="font-semibold text-[#141413]">{st.stationCode}</span>{" "}
                      <span className="text-[#5a5a55]">{st.stationName}</span>
                    </div>
                    <span className="text-[#84847c]">
                      {st.departureTime || st.arrivalTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Summary & Atomic Hold Button */}
          <div className="border-t border-[#e3e2dc] bg-[#f6f6f3]/80 p-4">
            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-[#5a5a55]">
                <span>Base fare ({selectedSeats.length} seat{selectedSeats.length === 1 ? "" : "s"})</span>
                <span>{formatInr(fare.subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[#5a5a55]">
                <span>GST (5%) &amp; service fee</span>
                <span>{selectedSeats.length > 0 ? formatInr(fare.gstInr + fare.serviceFeeInr) : "—"}</span>
              </div>
              <div className="flex justify-between border-t border-[#e3e2dc] pt-2 text-sm font-semibold text-[#141413]">
                <span>Total payable</span>
                <span>{selectedSeats.length > 0 ? formatInr(fare.totalInr) : formatInr(0)}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={selectedSeats.length === 0 || holding}
              onClick={handleHoldAndCheckout}
              className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#14365d] px-4 text-sm font-medium text-white transition hover:bg-[#0e2847] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {holding ? (
                "Locking seats atomically…"
              ) : (
                <>
                  Hold {selectedSeats.length || ""} Seat{selectedSeats.length === 1 ? "" : "s"} &amp; Continue{" "}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
