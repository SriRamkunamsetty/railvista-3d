import React from "react";
import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, Ticket } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { HeroExperience } from "@/components/train/HeroExperience";
import { HeroTrainLoader } from "@/components/train/HeroTrainLoader";
import { CLASS_LABELS, formatDuration, formatInr } from "@/lib/utils";
import { searchTrains } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

const TRAIN_THUMB: Record<string, string> = {
  "Vande Bharat": "/images/train-vande-bharat.jpg",
  Rajdhani: "/images/train-rajdhani.jpg",
  Shatabdi: "/images/train-shatabdi.jpg",
  Duronto: "/images/train-rajdhani.jpg",
  Humsafar: "/images/train-shatabdi.jpg",
  "Garib Rath": "/images/train-vande-bharat.jpg",
};

export default function HomePage() {
  const fleet = searchTrains({});

  return (
    <div className="min-h-screen flex flex-col bg-[#f2f5fa]">
      <div className="relative">
        <Navbar variant="hero" />
        <HeroExperience />
      </div>

      <main className="flex-1">
        {/* Live Interactive 3D Moving Steel Arch Viaduct Showcase */}
        <section className="mx-auto max-w-7xl px-4 pb-8 pt-14 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7cf6]">
                Live 3D Railway Simulation
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#0d192b] sm:text-3xl">
                Watch Vande Bharat cross the steel arch viaduct.
              </h2>
            </div>
            <Link
              href="/explore/22436"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563eb] hover:underline"
            >
              Open Full 3D Explorer <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <HeroTrainLoader />
        </section>

        {/* Featured Indian Railways Fleet */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7cf6]">
                Featured 3D Fleet
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#0d192b] sm:text-3xl">
                Explore iconic Indian Railways expresses.
              </h2>
            </div>
            <Link
              href="/trains"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563eb] hover:underline"
            >
              Browse all trains <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {fleet.map((train) => {
              const lowestFare = Math.min(...train.classes.map((c) => c.fareInr));
              const totalAvail = train.classes.reduce((acc, c) => acc + c.availableSeats, 0);
              const thumb = TRAIN_THUMB[train.trainType] || "/images/train-vande-bharat.jpg";
              return (
                <article
                  key={train.trainNumber}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-[#bfdbfe] hover:shadow-[0_14px_34px_rgba(13,25,43,0.08)]"
                >
                  <div className="relative h-44 overflow-hidden bg-[#dbe4f0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={train.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <span className="rounded-full bg-[#0d192b]/85 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm tabular-nums">
                        #{train.trainNumber}
                      </span>
                      {train.maxSpeedKmph >= 160 && (
                        <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Fastest
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-semibold tracking-tight text-[#0d192b]">
                      {train.name}
                    </h3>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#5d6b7d]">
                      <span>{train.originName} → {train.destinationName}</span>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-y border-[#edf1f7] py-3 text-sm tabular-nums">
                      <span className="font-semibold text-[#0d192b]">{train.departureTime}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#64748b]">
                        <Clock className="h-3 w-3" /> {formatDuration(train.durationMinutes)}
                      </span>
                      <span className="font-semibold text-[#0d192b]">{train.arrivalTime}</span>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      {train.classes.map((c) => (
                        <span
                          key={c.travelClass}
                          title={CLASS_LABELS[c.travelClass]}
                          className="rounded-md bg-[#eff4fb] px-2 py-0.5 text-[11px] font-medium text-[#1e3a5f]"
                        >
                          {c.travelClass}
                        </span>
                      ))}
                      <span className="ml-auto text-xs font-medium text-emerald-700 tabular-nums">
                        {totalAvail} left
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between pt-1">
                      <div>
                        <div className="text-lg font-bold text-[#0d192b] tabular-nums">
                          {formatInr(lowestFare)}
                        </div>
                        <div className="text-[11px] text-[#64748b]">per person</div>
                      </div>
                      <Link
                        href={`/explore/${train.trainNumber}?date=${train.journeyDate}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2f7cf6] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1d4ed8]"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        View 3D →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Compact Trust Strip */}
        <section className="border-t border-[#e2e8f0] bg-white py-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 text-sm text-[#334155]">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <span>
                <strong>Atomic Seat Holds &amp; Verified Sandbox Checkout:</strong> Double-booking
                prevented server-side. Demo references use <code className="font-mono">SIM-</code>.
              </span>
            </div>
            <Link
              href="/trains"
              className="rounded-full bg-[#0d192b] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2f7cf6]"
            >
              Search All Routes
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
