"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  Gauge,
  Grid3X3,
  Move,
  RotateCcw,
  ShieldCheck,
  TrainFront,
  X,
  ZoomIn,
} from "lucide-react";
import { FallbackSeatChart } from "./FallbackSeatChart";
import { CLASS_LABELS, cn, formatInr } from "@/lib/utils";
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
      <div className="flex h-full w-full items-center justify-center bg-[#0b1320]">
        <div className="text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#3b82f6] border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-white/75">Loading 3D studio environment…</p>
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
  const [tab, setTab] = useState<"exterior" | "interior" | "features">("exterior");
  const [displayMode, setDisplayMode] = useState<"3d" | "2d">("3d");
  const [cameraMode, setCameraMode] = useState<CameraMode>("exterior_overview");
  const [quality] = useState<QualityPreset>("high");
  const [windowMoving, setWindowMoving] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  const defaultCoach =
    train.coaches.find((c) => initialClass && c.travelClass === initialClass) || train.coaches[0];
  const [selectedCoach, setSelectedCoach] = useState<CoachSummaryDTO | null>(defaultCoach || null);
  const [seats, setSeats] = useState<Seat3DDTO[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [focusedSeat, setFocusedSeat] = useState<Seat3DDTO | null>(null);
  const [holding, setHolding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchCoachInventory = useCallback(
    async (coachId: string) => {
      try {
        const res = await fetch(
          `/api/inventory?journeyId=${encodeURIComponent(train.journeyId)}&coachId=${encodeURIComponent(coachId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        setSeats(data.seats || []);
        setSelectedCoach(data.coach || null);
      } catch {
        // Ignore transient network poll error
      }
    },
    [train.journeyId]
  );

  useEffect(() => {
    if (!selectedCoach?.id) return;
    fetchCoachInventory(selectedCoach.id);
    const id = setInterval(() => fetchCoachInventory(selectedCoach.id), 10000);
    return () => clearInterval(id);
  }, [selectedCoach?.id, fetchCoachInventory]);

  const handleEnterCoach = (coach: CoachSummaryDTO) => {
    setErrorMsg(null);
    if (selectedCoach?.id !== coach.id) {
      setSelectedSeatIds([]);
      setFocusedSeat(null);
    }
    setSelectedCoach(coach);
    setTab("interior");
    setCameraMode("interior_overview");
  };

  const handleSeatClick = (seat: Seat3DDTO) => {
    setErrorMsg(null);
    setFocusedSeat(seat);
    if (seat.state === "AVAILABLE" || seat.heldByMe) {
      setSelectedSeatIds((prev) => {
        if (prev.includes(seat.seatId)) return prev;
        if (prev.length >= 6) return prev;
        return [...prev, seat.seatId];
      });
    }
    if (tab === "interior" && displayMode === "3d") {
      setCameraMode("seat_inspection");
    }
  };

  const handleConfirmHold = async () => {
    const targetIds =
      selectedSeatIds.length > 0
        ? selectedSeatIds
        : focusedSeat && (focusedSeat.state === "AVAILABLE" || focusedSeat.heldByMe)
          ? [focusedSeat.seatId]
          : [];
    if (!selectedCoach || targetIds.length === 0) return;

    setHolding(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          journeyId: train.journeyId,
          coachId: selectedCoach.id,
          seatIds: targetIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not lock selected seat.");
        await fetchCoachInventory(selectedCoach.id);
        return;
      }
      router.push(`/checkout?holdId=${encodeURIComponent(data.hold.id)}`);
    } catch {
      setErrorMsg("Network error while locking seat.");
    } finally {
      setHolding(false);
    }
  };

  const activeSeat = focusedSeat || seats.find((s) => s.state === "AVAILABLE") || seats[0] || null;
  const activeSeatCanBook = Boolean(
    activeSeat && (activeSeat.state === "AVAILABLE" || activeSeat.heldByMe)
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0b1320] text-white">
      {/* Dark Obsidian Top Bar (exact match to top-right mockup!) */}
      <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#0b1320] px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-8 w-8 overflow-hidden rounded-full border border-white/25 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="Railway 3D" className="h-full w-full object-cover" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Railway <span className="text-[#5ba3ff]">3D</span>
          </span>
        </Link>

        {/* Center Pill Switcher: Exterior | Interior | Features */}
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          {[
            { id: "exterior", label: "Exterior" },
            { id: "interior", label: "Interior" },
            { id: "features", label: "Features" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as typeof tab);
                if (item.id === "exterior") setCameraMode("exterior_overview");
                if (item.id === "interior") setCameraMode("interior_overview");
              }}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-medium transition",
                tab === item.id
                  ? "bg-[#2f7cf6] text-white shadow-[0_4px_14px_rgba(47,124,246,0.45)]"
                  : "text-white/75 hover:text-white"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Right Close Button */}
        <Link
          href={`/trains?from=${train.originCode}&to=${train.destinationCode}&date=${train.journeyDate}`}
          aria-label="Close 3D Explorer"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" />
        </Link>
      </header>

      {/* Main Viewport */}
      <div className="relative flex-1 overflow-hidden">
        {/* Live 3D Canvas or 2D Seat Chart */}
        {tab === "features" ? (
          <div className="flex h-full items-center justify-center overflow-y-auto bg-gradient-to-b from-[#0b1320] to-[#132238] p-6">
            <div className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "Train Number", value: `#${train.trainNumber}` },
                { label: "Max Operational Speed", value: `${train.maxSpeedKmph} km/h` },
                { label: "Route Distance", value: `${train.distanceKm} km` },
                { label: "Coach Length", value: `${train.coachLengthM} m` },
                { label: "Coach Width / Gauge", value: `${train.coachWidthM} m · 1,676 mm` },
                { label: "Livery", value: train.livery.label },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-2xl border border-white/12 bg-white/6 p-5 backdrop-blur-md"
                >
                  <div className="text-xs font-medium text-white/55">{spec.label}</div>
                  <div className="mt-1.5 text-lg font-semibold text-white">{spec.value}</div>
                </div>
              ))}
              <div className="sm:col-span-2 lg:col-span-3 rounded-2xl border border-white/12 bg-white/6 p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5ba3ff]">
                  About this rolling stock
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{train.description}</p>
              </div>
            </div>
          </div>
        ) : displayMode === "2d" && tab === "interior" ? (
          <div className="h-full overflow-y-auto bg-[#0f1928] p-6 pt-20 lg:pr-[390px]">
            <div className="mx-auto max-w-3xl rounded-2xl border border-white/12 bg-white p-6 text-[#0d192b]">
              <h2 className="text-base font-semibold">
                {selectedCoach?.coachCode} · {selectedCoach?.configName}
              </h2>
              <p className="mb-4 text-xs text-[#64748b]">
                Accessible 2D seat chart synced with live journey inventory.
              </p>
              <FallbackSeatChart
                seats={seats}
                selectedSeatIds={selectedSeatIds}
                onSelectSeat={handleSeatClick}
              />
            </div>
          </div>
        ) : (
          <RailwayCanvas
            train={train}
            view={tab === "exterior" ? "exterior" : "interior"}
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
        )}

        {/* Top-left floating pill: Coach badge & switcher in Interior */}
        {tab === "interior" && (
          <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
            <div className="rounded-full border border-white/20 bg-[#0b1320]/82 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
              Coach {selectedCoach?.coachCode} – {CLASS_LABELS[selectedCoach?.travelClass || "CC"]}
            </div>
            <div className="hidden items-center gap-1 rounded-full border border-white/15 bg-[#0b1320]/72 p-1 backdrop-blur-md sm:flex">
              {train.coaches.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleEnterCoach(c)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition",
                    selectedCoach?.id === c.id
                      ? "bg-[#2f7cf6] text-white"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  {c.coachCode}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Floating Right Info Card — Exterior View (matches top-right mockup!) */}
        {tab === "exterior" && (
          <aside className="absolute right-4 top-4 z-20 w-[290px] rounded-3xl border border-white/15 bg-[#0f1928]/82 p-5 shadow-2xl backdrop-blur-xl sm:right-6 sm:top-6">
            <h2 className="text-xl font-semibold leading-tight text-white">{train.name}</h2>
            <p className="mt-1 text-xs text-white/65">India&apos;s pride, India&apos;s speed</p>

            <div className="mt-5 space-y-3.5 border-y border-white/10 py-4 text-sm">
              <div className="flex items-start gap-3">
                <Gauge className="mt-0.5 h-4 w-4 text-[#5ba3ff]" />
                <div>
                  <div className="text-[11px] text-white/55">Max Speed</div>
                  <div className="font-semibold text-white tabular-nums">
                    {train.maxSpeedKmph} km/h
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <TrainFront className="mt-0.5 h-4 w-4 text-[#5ba3ff]" />
                <div>
                  <div className="text-[11px] text-white/55">Travel Class</div>
                  <div className="font-semibold text-white">
                    {train.classes.map((c) => CLASS_LABELS[c.travelClass]).join(", ")}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-400" />
                <div>
                  <div className="text-[11px] text-white/55">Live Simulated Inventory</div>
                  <div className="font-semibold text-emerald-400 tabular-nums">
                    {train.classes.reduce((a, c) => a + c.availableSeats, 0)} seats available
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => selectedCoach && handleEnterCoach(selectedCoach)}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-sm font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.45)] transition hover:from-[#1d4ed8] hover:to-[#2563eb]"
            >
              Explore Interior <ArrowRight className="h-4 w-4" />
            </button>
          </aside>
        )}

        {/* Floating Right Seat Inspector Card — Interior View (matches bottom-right mockup!) */}
        {tab === "interior" && activeSeat && (
          <aside className="absolute bottom-4 right-4 z-20 w-[calc(100%-2rem)] max-w-[330px] rounded-3xl border border-white/25 bg-white/92 p-4 text-[#0d192b] shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:bottom-6 sm:right-6">
            {errorMsg && (
              <div className="mb-3 flex items-start gap-1.5 rounded-xl bg-red-50 p-2.5 text-xs text-red-700 border border-red-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-12 gap-3">
              {/* Seat photo preview */}
              <div className="col-span-5 overflow-hidden rounded-2xl bg-[#dbe4f0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/seat-preview.jpg"
                  alt={activeSeat.seatLabel}
                  className="h-full w-full object-cover min-h-[120px]"
                />
              </div>

              <div className="col-span-7 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold tracking-tight text-[#0d192b] tabular-nums">
                    Seat No. {activeSeat.seatNumber}
                  </h3>
                  <p className="text-xs font-medium text-[#64748b]">
                    {activeSeat.windowPosition === "WINDOW"
                      ? "Window Side"
                      : activeSeat.windowPosition === "AISLE"
                        ? "Aisle Side"
                        : activeSeat.seatCategory}
                  </p>
                </div>

                <div className="mt-2 space-y-1 text-xs text-[#334155]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Coach</span>
                    <span className="font-semibold">{activeSeat.coachCode}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Class</span>
                    <span className="font-semibold">
                      {selectedCoach?.travelClass}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Fare</span>
                    <span className="font-bold text-[#0d192b] tabular-nums">
                      {formatInr(activeSeat.fareInr)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Window view indicator pill */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#e2e8f0] bg-[#f4f8ff] px-3 py-2 text-xs font-medium text-[#1e3a5f]">
              <span className="inline-flex items-center gap-1.5">
                {activeSeat.windowPosition === "WINDOW" ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Perfect view of the window!
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 text-[#2f7cf6]" />
                    Easy aisle access &amp; legroom
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  setDisplayMode("3d");
                  setCameraMode("first_person");
                  setWindowMoving(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563eb] hover:underline"
              >
                <Eye className="h-3 w-3" /> Preview
              </button>
            </div>

            <button
              type="button"
              disabled={!activeSeatCanBook || holding}
              onClick={handleConfirmHold}
              className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-sm font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.42)] transition hover:from-[#1d4ed8] hover:to-[#2563eb] disabled:opacity-45"
            >
              {holding
                ? "Reserving seat…"
                : selectedSeatIds.length > 1
                  ? `Confirm ${selectedSeatIds.length} Seats →`
                  : "Confirm Seat →"}
            </button>
          </aside>
        )}

        {/* Bottom-Center Pill Controls */}
        {tab === "exterior" && (
          <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#0b1320]/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
            <button
              type="button"
              onClick={() => setCameraMode("exterior_overview")}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 hover:bg-white/10"
            >
              <Move className="h-3.5 w-3.5" /> Rotate
            </button>
            <button
              type="button"
              onClick={() => setCameraMode("coach_focus")}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" /> Zoom
            </button>
            <button
              type="button"
              onClick={() => {
                setCameraMode("exterior_overview");
                setResetSignal((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        )}

        {tab === "interior" && (
          <div className="absolute bottom-5 left-4 z-20 hidden items-center gap-3 rounded-full border border-white/15 bg-[#0b1320]/82 px-4 py-2 text-xs text-white/90 backdrop-blur-md md:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Booked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-500" /> Unavailable
            </span>
            <span className="h-3.5 w-px bg-white/20" />
            <button
              type="button"
              onClick={() => setDisplayMode(displayMode === "3d" ? "2d" : "3d")}
              className="inline-flex items-center gap-1 font-medium text-[#6fb1ff] hover:text-white"
            >
              <Grid3X3 className="h-3.5 w-3.5" /> {displayMode === "3d" ? "2D Chart" : "3D View"}
            </button>
            <button
              type="button"
              onClick={() => setCameraMode("first_person")}
              className="inline-flex items-center gap-1 font-medium text-white/85 hover:text-white"
            >
              <Eye className="h-3.5 w-3.5" /> Seat View
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
