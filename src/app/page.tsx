import React from "react";
import Link from "next/link";
import { ArrowRight, Box, Eye, ShieldCheck, Ticket } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { TrainSearchForm } from "@/components/train/TrainSearchForm";
import { HeroTrainLoader } from "@/components/train/HeroTrainLoader";
import { CLASS_LABELS, formatDuration, formatInr } from "@/lib/utils";
import { searchTrains } from "@/lib/db/sqlite";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const fleet = searchTrains({});

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f6f3]">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-10 pt-7 sm:px-6 lg:px-8 lg:pt-9">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e3e2dc] bg-white px-3 py-1 text-xs font-medium text-[#5a5a55]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Interactive 3D Indian Railways Booking · Simulated Preview
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#141413] sm:text-4xl lg:text-5xl">
              Step aboard before you book your seat.
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#5a5a55] sm:text-base">
              Explore authentic 3D Indian trains on the platform, enter any coach, sit in
              first-person perspective, preview the window scenery, and lock your exact seat or
              berth with atomic reservation inventory.
            </p>
          </div>

          {/* Search bar */}
          <div className="mt-5">
            <TrainSearchForm />
          </div>

          {/* Live 3D Hero Train Preview — Cinematic Viaduct */}
          <div className="mt-5">
            <HeroTrainLoader />
          </div>
        </section>

        {/* How 3D Booking Works */}
        <section className="border-y border-[#e3e2dc] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#84847c]">
                  How it works
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#141413]">
                  Designed around spatial certainty.
                </h2>
              </div>
              <Link
                href="/explore/22436"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14365d] hover:underline"
              >
                Launch Vande Bharat 3D <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  icon: Box,
                  step: "01",
                  title: "Inspect the exterior consist",
                  body: "Orbit the complete train at platform scale. Compare coach classes, live seat counts, and click directly into any coach.",
                },
                {
                  icon: Eye,
                  step: "02",
                  title: "Sit in first-person view",
                  body: "Walk inside metric-accurate Chair Car and Sleeper bays, inspect legroom, and preview the route scenery right outside your window.",
                },
                {
                  icon: ShieldCheck,
                  step: "03",
                  title: "Reserve atomically",
                  body: "Lock seats with an 8-minute database hold preventing double-booking across concurrent sessions, then complete sandbox checkout.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[#e3e2dc] bg-[#f6f6f3]/60 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e3e2dc] bg-white text-[#14365d]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold text-[#84847c] tabular-nums">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#141413]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5a5a55]">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Initial 6-Train Fleet */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#84847c]">
                Featured 3D Fleet
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#141413]">
                Six iconic Indian Railways expresses.
              </h2>
            </div>
            <Link
              href="/trains"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14365d] hover:underline"
            >
              View all schedules <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {fleet.map((train) => {
              const lowestFare = Math.min(...train.classes.map((c) => c.fareInr));
              const totalAvail = train.classes.reduce((acc, c) => acc + c.availableSeats, 0);
              return (
                <article
                  key={train.trainNumber}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#e3e2dc] bg-white transition hover:border-[#cfcdc4] hover:shadow-[0_10px_28px_rgba(20,20,19,0.06)]"
                >
                  {/* Authentic livery colour swatch header */}
                  <div className="relative h-24 overflow-hidden bg-[#efefe9]">
                    <div
                      className="absolute inset-0"
                      style={{ backgroundColor: train.livery.primary }}
                    />
                    <div
                      className="absolute bottom-4 left-0 right-0 h-3"
                      style={{ backgroundColor: train.livery.secondary }}
                    />
                    <div
                      className="absolute bottom-2.5 left-0 right-0 h-1.5"
                      style={{ backgroundColor: train.livery.accent }}
                    />
                    <div className="absolute left-4 top-4 flex items-center gap-2">
                      <span className="rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#141413] shadow-xs tabular-nums">
                        {train.trainNumber}
                      </span>
                      <span className="rounded-md bg-[#141413]/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                        {train.trainType}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-semibold tracking-tight text-[#141413]">
                      {train.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#84847c]">{train.livery.label}</p>

                    <div className="mt-4 flex items-center justify-between border-y border-[#e3e2dc] py-3 text-sm tabular-nums">
                      <div>
                        <div className="font-semibold text-[#141413]">{train.departureTime}</div>
                        <div className="text-xs text-[#84847c]">{train.originCode}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-[11px] font-medium text-[#84847c]">
                          {formatDuration(train.durationMinutes)}
                        </div>
                        <div className="mt-1 h-px w-16 bg-[#cfcdc4]" />
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-[#141413]">{train.arrivalTime}</div>
                        <div className="text-xs text-[#84847c]">{train.destinationCode}</div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {train.classes.map((c) => (
                        <span
                          key={c.travelClass}
                          title={CLASS_LABELS[c.travelClass]}
                          className="rounded-md border border-[#e3e2dc] bg-[#f6f6f3] px-2 py-0.5 text-[11px] font-medium text-[#5a5a55]"
                        >
                          {c.travelClass}
                        </span>
                      ))}
                      <span className="ml-auto text-xs font-medium text-emerald-700 tabular-nums">
                        {totalAvail} seats open
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between pt-1">
                      <div>
                        <div className="text-[11px] text-[#84847c]">From</div>
                        <div className="text-base font-semibold text-[#141413] tabular-nums">
                          {formatInr(lowestFare)}
                        </div>
                      </div>
                      <Link
                        href={`/explore/${train.trainNumber}?date=${train.journeyDate}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#14365d] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#0e2847]"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Explore in 3D
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
