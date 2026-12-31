"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Box,
  Calendar,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Users,
  Zap,
} from "lucide-react";
import { HeroTrainLoader } from "./HeroTrainLoader";
import { OnboardingTour } from "@/components/navigation/OnboardingTour";
import { cn, getTodayIsoOffset } from "@/lib/utils";
import type { StationDTO } from "@/types/railway";

export function HeroExperience() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"search" | "3d" | "popular">("search");
  const [tourOpen, setTourOpen] = useState(false);

  const [stations, setStations] = useState<StationDTO[]>([]);
  const [from, setFrom] = useState("NDLS");
  const [to, setTo] = useState("BSB");
  const [date, setDate] = useState(getTodayIsoOffset(1));
  const [passengers, setPassengers] = useState(1);

  useEffect(() => {
    fetch("/api/stations")
      .then((r) => r.json())
      .then((d) => setStations(d.stations || []))
      .catch(() => null);
  }, []);

  const fromStation = stations.find((s) => s.code === from);
  const toStation = stations.find((s) => s.code === to);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    if (date) qs.set("date", date);
    qs.set("passengers", String(passengers));
    router.push(`/trains?${qs.toString()}`);
  };

  return (
    <section className="relative min-h-[640px] w-full overflow-hidden bg-[#0a1423] text-white sm:min-h-[690px]">
      {/* Full-bleed photorealistic Vande Bharat sunset background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-vande-bharat.jpg"
        alt="Vande Bharat Express at golden hour Indian Railways platform"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Directional cinematic dark vignette preserving crisp white typography */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#07111e]/92 via-[#091526]/62 to-[#091526]/18" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07111e]/95 via-transparent to-[#07111e]/45" />

      <div className="relative z-10 mx-auto flex min-h-[640px] max-w-7xl flex-col justify-between px-4 pb-8 pt-28 sm:min-h-[690px] sm:px-6 lg:px-8 lg:pt-32">
        {/* Hero headline */}
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[58px]">
            India&apos;s First
            <br />
            Immersive <span className="text-[#5ba3ff]">3D</span>
            <br />
            Train Booking Experience
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/85 sm:text-[17px]">
            Explore trains, experience your seat, and book with confidence.
          </p>
        </div>

        {/* Tabbed Glass Search Card (matches exact mockup geometry) */}
        <div className="mt-8 w-full">
          {/* Flush Top Tabs */}
          <div className="inline-flex overflow-hidden rounded-t-2xl border-x border-t border-white/25 bg-[#0f1f36]/68 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setActiveTab("search")}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold transition",
                activeTab === "search"
                  ? "bg-white/95 text-[#14365d]"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <TrainFront className="h-4 w-4 text-[#2f7cf6]" />
              Train Search
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("3d")}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-3 text-sm font-medium transition",
                activeTab === "3d"
                  ? "bg-white/95 text-[#14365d] font-semibold"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <Box className="h-4 w-4" />
              3D Explorer
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("popular")}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-3 text-sm font-medium transition",
                activeTab === "popular"
                  ? "bg-white/95 text-[#14365d] font-semibold"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <Sparkles className="h-4 w-4" />
              Popular Trains
            </button>
          </div>

          {/* Search Tab Content */}
          {activeTab === "search" && (
            <form
              onSubmit={handleSearch}
              className="grid grid-cols-1 gap-3 rounded-b-2xl rounded-tr-2xl border border-white/35 bg-white/88 p-3.5 text-[#141413] shadow-[0_24px_60px_rgba(4,12,24,0.45)] backdrop-blur-xl md:grid-cols-12 md:items-center md:p-4"
            >
              {/* From */}
              <div className="md:col-span-3">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#5f6b7a]">
                  <MapPin className="h-3.5 w-3.5 text-[#14365d]" /> From
                </label>
                <select
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-[15px] font-semibold text-[#0d192b] outline-none"
                >
                  <option value="">All Stations</option>
                  {stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
                <div className="text-[11px] font-medium text-[#6f7b8a]">
                  {fromStation ? `${fromStation.city} · ${fromStation.code}` : "Select origin"}
                </div>
              </div>

              {/* Swap */}
              <div className="hidden justify-center md:col-span-1 md:flex">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap stations"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d5dce6] bg-white text-[#14365d] shadow-xs transition hover:border-[#2f7cf6] hover:text-[#2f7cf6]"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
              </div>

              {/* To */}
              <div className="md:col-span-3">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#5f6b7a]">
                  <MapPin className="h-3.5 w-3.5 text-[#14365d]" /> To
                </label>
                <select
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-[15px] font-semibold text-[#0d192b] outline-none"
                >
                  <option value="">All Destinations</option>
                  {stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
                <div className="text-[11px] font-medium text-[#6f7b8a]">
                  {toStation ? `${toStation.city} · ${toStation.code}` : "Select destination"}
                </div>
              </div>

              {/* Date */}
              <div className="border-t border-[#d8dee6] pt-2.5 md:col-span-2 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#5f6b7a]">
                  <Calendar className="h-3.5 w-3.5 text-[#14365d]" /> Journey Date
                </label>
                <input
                  type="date"
                  value={date}
                  min={getTodayIsoOffset(0)}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[#0d192b] tabular-nums outline-none"
                />
              </div>

              {/* Passengers */}
              <div className="border-t border-[#d8dee6] pt-2.5 md:col-span-1 md:border-l md:border-t-0 md:pl-3 md:pt-0">
                <label className="flex items-center gap-1 text-[11px] font-medium text-[#5f6b7a]">
                  <Users className="h-3.5 w-3.5 text-[#14365d]" /> Pax
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[#0d192b] outline-none"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "Person" : "People"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Electric Blue CTA */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#3b82f6] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(37,99,235,0.45)] transition hover:from-[#1d4ed8] hover:to-[#2563eb] active:scale-[0.98]"
                >
                  Search Trains <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}

          {/* Live 3D Viaduct Canvas inside hero tab */}
          {activeTab === "3d" && (
            <div className="overflow-hidden rounded-b-2xl rounded-tr-2xl border border-white/25 bg-[#0c1624] p-2 shadow-2xl">
              <HeroTrainLoader />
            </div>
          )}

          {/* Quick Popular Trains Picker */}
          {activeTab === "popular" && (
            <div className="grid grid-cols-1 gap-3 rounded-b-2xl rounded-tr-2xl border border-white/30 bg-white/90 p-4 text-[#0d192b] backdrop-blur-xl sm:grid-cols-3">
              {[
                { num: "22436", name: "Vande Bharat Express", route: "NDLS → BSB · 8h 00m" },
                { num: "12952", name: "Mumbai Rajdhani", route: "NDLS → MMCT · 15h 40m" },
                { num: "12002", name: "Bhopal Shatabdi", route: "NDLS → RKMP · 8h 40m" },
              ].map((t) => (
                <button
                  key={t.num}
                  type="button"
                  onClick={() => router.push(`/explore/${t.num}`)}
                  className="flex items-center justify-between rounded-xl border border-[#e0e6ee] bg-white p-3.5 text-left transition hover:border-[#2f7cf6] hover:shadow-sm"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#0d192b]">{t.name}</div>
                    <div className="text-xs text-[#607082]">
                      #{t.num} · {t.route}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#2f7cf6]" />
                </button>
              ))}
            </div>
          )}

          {/* Bottom Feature Strip + Watch Demo Pill */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:items-center sm:gap-10">
              {[
                { icon: Box, title: "3D Train Explorer", desc: "Explore in Detail" },
                { icon: TrainFront, title: "Interactive Seat Selection", desc: "Choose Your Seat" },
                { icon: ShieldCheck, title: "Secure Booking", desc: "Safe & Reliable" },
                { icon: Zap, title: "Fast & Easy", desc: "Book in Minutes" },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#6fb1ff]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-xs font-semibold text-white">{f.title}</div>
                      <div className="text-[11px] text-white/65">{f.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#0d192b]/75 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-white hover:bg-white/15"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              Watch Demo
            </button>
          </div>
        </div>
      </div>

      <OnboardingTour forceOpen={tourOpen} onClose={() => setTourOpen(false)} />
    </section>
  );
}
