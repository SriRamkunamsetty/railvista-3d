"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Compass, Eye, ShieldCheck, TrainFront, X } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "railvista_onboarding_done_v1";

const STEPS = [
  {
    icon: TrainFront,
    tag: "Step 1 of 4",
    title: "Explore Trains Crossing the Viaduct",
    body: "Orbit 360° around the live Vande Bharat Express right on the Discover page, zoom into the aerodynamic nose, or switch camera presets from valley level to aerial view.",
  },
  {
    icon: Compass,
    tag: "Step 2 of 4",
    title: "Search Routes & Pick Any Coach",
    body: "Compare six iconic Indian Railways expresses by timings, duration, class, and live seat count — then click Explore in 3D to inspect the consist at platform scale.",
  },
  {
    icon: Eye,
    tag: "Step 3 of 4",
    title: "Step Inside & Preview Your Window View",
    body: "Enter realistic coach interiors with reclining seats, luggage racks, and moving countryside scenery outside panoramic windows. Check legroom in first-person Passenger View before deciding.",
  },
  {
    icon: ShieldCheck,
    tag: "Step 4 of 4",
    title: "Atomic Hold & Verified Sandbox Checkout",
    body: "Lock up to 6 seats for 8 minutes with conflict-safe server holds, enter passenger details, and complete the simulated HMAC-verified payment sandbox. Your booking appears immediately in My Trips.",
  },
];

export function OnboardingTour({
  forceOpen = false,
  onClose,
}: {
  forceOpen?: boolean;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (forceOpen) {
      setStep(0);
      setOpen(true);
      return;
    }
    try {
      const done = window.localStorage.getItem(STORAGE_KEY);
      if (!done) {
        const timer = setTimeout(() => setOpen(true), 600);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [forceOpen]);

  const dismiss = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    onClose?.();
  };

  if (!open) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/45 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-3xl border border-[#e3e2dc] bg-white p-6 shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Skip onboarding"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#84847c] transition hover:bg-[#f6f6f3] hover:text-[#141413]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14365d] text-white shadow-sm">
          <Icon className="h-6 w-6" />
        </div>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-[#d9621f]">
          {current.tag}
        </p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#141413]">
          {current.title}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[#5a5a55]">{current.body}</p>

        {/* Progress dots */}
        <div className="mt-6 flex items-center gap-1.5">
          {STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Go to step ${i + 1}`}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === step ? "w-6 bg-[#14365d]" : "w-1.5 bg-[#e3e2dc] hover:bg-[#cfcdc4]"
              )}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-medium text-[#84847c] hover:text-[#141413]"
          >
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-full border border-[#e3e2dc] px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#f6f6f3]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? dismiss() : setStep((s) => s + 1))}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#14365d] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#0e2847]"
            >
              {isLast ? "Start Exploring" : "Next"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
