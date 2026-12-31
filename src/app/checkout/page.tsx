"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  ShieldCheck,
  Ticket,
  TrainFront,
} from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { computeFareBreakdown, formatInr, formatTimeLeft } from "@/lib/utils";
import type { BookingDTO, SeatHoldDTO } from "@/types/railway";

interface PaxDraft {
  seatId: string;
  seatNumber: string;
  fullName: string;
  age: number;
  gender: "M" | "F" | "O";
  idType: "AADHAAR_MASKED" | "PAN_MASKED" | "PASSPORT";
  idLast4: string;
  mealPreference: "VEG" | "NON_VEG" | "JAIN" | "NONE";
}

function CheckoutInner() {
  const searchParams = useSearchParams();
  const holdId = searchParams.get("holdId") || "";

  const [hold, setHold] = useState<SeatHoldDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");

  const [contactEmail, setContactEmail] = useState("aarav@example.com");
  const [contactPhone, setContactPhone] = useState("+91 98765 43210");
  const [passengers, setPassengers] = useState<PaxDraft[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [pendingBooking, setPendingBooking] = useState<BookingDTO | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDTO | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (!holdId) {
      setError("No active seat hold found. Please select seats in the 3D Explorer.");
      setLoading(false);
      return;
    }
    fetch(`/api/holds/${encodeURIComponent(holdId)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Hold expired");
        return d.hold as SeatHoldDTO;
      })
      .then((h) => {
        setHold(h);
        setPassengers(
          h.seatIds.map((sid, idx) => ({
            seatId: sid,
            seatNumber: h.seatNumbers[idx] || String(idx + 1),
            fullName: idx === 0 ? "Aarav Sharma" : "",
            age: idx === 0 ? 31 : 28,
            gender: idx % 2 === 0 ? "M" : "F",
            idType: "AADHAAR_MASKED",
            idLast4: "4821",
            mealPreference: "VEG",
          }))
        );
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Hold not found"))
      .finally(() => setLoading(false));
  }, [holdId]);

  useEffect(() => {
    if (!hold?.expiresAt) return;
    const update = () => setTimeLeft(formatTimeLeft(hold.expiresAt));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [hold?.expiresAt]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hold) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdId: hold.id,
          contactEmail,
          contactPhone,
          passengers: passengers.map((p) => ({
            seatId: p.seatId,
            fullName: p.fullName,
            age: Number(p.age),
            gender: p.gender,
            idType: p.idType,
            idLast4: p.idLast4,
            mealPreference: p.mealPreference,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create reservation");
        return;
      }
      setPendingBooking(data.booking);
    } catch {
      setError("Network error while preparing payment session.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxPayment = async (outcome: "SUCCEEDED" | "FAILED") => {
    if (!pendingBooking) return;
    setProcessingPayment(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/sandbox/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: pendingBooking.id, outcome }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Payment verification failed");
        return;
      }
      if (outcome === "SUCCEEDED") {
        setConfirmedBooking(data.booking);
      } else {
        setError("Simulated payment failed. Held seats have been safely released.");
        setPendingBooking(null);
      }
    } catch {
      setError("Payment service error. Please retry.");
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-[#5a5a55]">
        Loading your reserved seats…
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Booking Confirmed · Simulated Sandbox
              </p>
              <h1 className="text-2xl font-semibold text-[#141413]">Your journey is confirmed.</h1>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-[#e3e2dc] bg-[#f6f6f3] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3e2dc] pb-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#84847c]">
                  Simulated Reference (Demo PNR)
                </div>
                <div className="mt-0.5 text-xl font-semibold tracking-wide text-[#14365d] tabular-nums">
                  {confirmedBooking.pnr}
                </div>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Webhook Verified
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-sm tabular-nums">
              <div>
                <div className="text-xs text-[#84847c]">Train</div>
                <div className="font-semibold text-[#141413]">
                  {confirmedBooking.trainName} (#{confirmedBooking.trainNumber})
                </div>
              </div>
              <div>
                <div className="text-xs text-[#84847c]">Date &amp; Time</div>
                <div className="font-semibold text-[#141413]">
                  {confirmedBooking.journeyDate} · {confirmedBooking.departureTime}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#84847c]">Route</div>
                <div className="font-semibold text-[#141413]">
                  {confirmedBooking.originCode} → {confirmedBooking.destinationCode}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#84847c]">Total Paid (Simulated)</div>
                <div className="font-semibold text-[#141413]">
                  {formatInr(confirmedBooking.totalInr)}
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-[#e3e2dc] pt-4">
              <div className="text-xs font-medium text-[#84847c] mb-2">Passengers &amp; Assigned Seats</div>
              <div className="space-y-2">
                {confirmedBooking.passengers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2 text-sm border border-[#e3e2dc]"
                  >
                    <span className="font-medium text-[#141413]">
                      {p.fullName} <span className="text-xs text-[#84847c]">({p.age}, {p.gender})</span>
                    </span>
                    <span className="font-semibold text-[#14365d] tabular-nums">
                      {p.coachCode}-{p.seatNumber} · {p.seatCategory}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs text-[#84847c]">
            Note: This is a simulated reservation reference (<code className="font-mono">SIM-</code> prefix) processed through the
            server-side HMAC webhook sandbox. No real railway ticket was issued and no real payment
            card was charged.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-[#14365d] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0e2847]"
            >
              <Ticket className="h-4 w-4" /> View in Passenger Dashboard
            </Link>
            <Link
              href="/trains"
              className="inline-flex items-center gap-2 rounded-xl border border-[#e3e2dc] bg-white px-5 py-2.5 text-sm font-medium text-[#141413] hover:bg-[#f6f6f3]"
            >
              Book another journey
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hold || hold.status !== "ACTIVE") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <TrainFront className="mx-auto h-9 w-9 text-[#84847c]" />
        <h1 className="mt-4 text-xl font-semibold text-[#141413]">Seat Hold Unavailable</h1>
        <p className="mt-2 text-sm text-[#5a5a55]">
          {error || "Your temporary seat hold has expired or been released."}
        </p>
        <Link
          href="/explore/22436"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#14365d] px-5 py-2.5 text-sm font-medium text-white"
        >
          Return to 3D Explorer
        </Link>
      </div>
    );
  }

  const fare = computeFareBreakdown(hold.totalFareInr);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141413]">
            Passenger Details &amp; Checkout
          </h1>
          <p className="text-sm text-[#5a5a55]">
            {hold.trainName} (#{hold.trainNumber}) · Coach {hold.coachCode} · Seats{" "}
            {hold.seatNumbers.join(", ")}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 tabular-nums">
          <Clock className="h-3.5 w-3.5" /> Hold expires in {timeLeft}
        </div>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {!pendingBooking ? (
            <form onSubmit={handleCreateBooking} className="space-y-5">
              {/* Contact */}
              <div className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                <h2 className="text-sm font-semibold text-[#141413]">Contact Information</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#5a5a55]">Email</label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-3 text-sm outline-none focus:border-[#14365d] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#5a5a55]">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-3 text-sm outline-none focus:border-[#14365d] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Passengers */}
              {passengers.map((p, idx) => (
                <div key={p.seatId} className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#141413]">
                      Passenger {idx + 1}
                    </h2>
                    <span className="rounded-md bg-[#f6f6f3] px-2.5 py-0.5 text-xs font-semibold text-[#14365d] tabular-nums">
                      Seat {hold.coachCode}-{p.seatNumber}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs text-[#5a5a55]">Full Name</label>
                      <input
                        required
                        value={p.fullName}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, fullName: e.target.value } : x))
                          )
                        }
                        placeholder="As on government ID"
                        className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-3 text-sm outline-none focus:border-[#14365d] focus:bg-white"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-xs text-[#5a5a55]">Age</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        required
                        value={p.age}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, age: Number(e.target.value) } : x
                            )
                          )
                        }
                        className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-3 text-sm outline-none focus:border-[#14365d] focus:bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs text-[#5a5a55]">Gender</label>
                      <select
                        value={p.gender}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, gender: e.target.value as PaxDraft["gender"] } : x
                            )
                          )
                        }
                        className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-2.5 text-sm outline-none focus:border-[#14365d] focus:bg-white"
                      >
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                        <option value="O">Other</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs text-[#5a5a55]">ID Last 4 Digits</label>
                      <input
                        pattern="\d{4}"
                        maxLength={4}
                        required
                        value={p.idLast4}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, idLast4: e.target.value } : x))
                          )
                        }
                        className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-3 text-sm tabular-nums outline-none focus:border-[#14365d] focus:bg-white"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs text-[#5a5a55]">Meal Preference</label>
                      <select
                        value={p.mealPreference}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, mealPreference: e.target.value as PaxDraft["mealPreference"] }
                                : x
                            )
                          )
                        }
                        className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/60 px-2.5 text-sm outline-none focus:border-[#14365d] focus:bg-white"
                      >
                        <option value="VEG">Vegetarian</option>
                        <option value="NON_VEG">Non-Vegetarian</option>
                        <option value="JAIN">Jain Meal</option>
                        <option value="NONE">No Meal</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#14365d] text-sm font-medium text-white transition hover:bg-[#0e2847] disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                {submitting ? "Creating server payment session…" : "Proceed to Payment Sandbox"}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-[#e3e2dc] bg-white p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                    Sandbox Payment Gateway · No Real Charge
                  </span>
                  <h2 className="mt-2 text-lg font-semibold text-[#141413]">
                    Complete Verified Payment
                  </h2>
                  <p className="mt-1 text-xs text-[#5a5a55]">
                    Order <code className="font-mono">{pendingBooking.paymentOrderId}</code> ·
                    Authoritative server amount{" "}
                    <strong className="tabular-nums">{formatInr(pendingBooking.totalInr)}</strong>
                  </p>
                </div>
                <CreditCard className="h-6 w-6 text-[#14365d]" />
              </div>

              <p className="rounded-xl border border-[#e3e2dc] bg-[#f6f6f3] p-3.5 text-xs leading-relaxed text-[#5a5a55]">
                No card numbers or CVVs are requested or stored. Clicking below dispatches a
                server-signed HMAC webhook event verified independently by{" "}
                <code className="font-mono">POST /api/payments/webhook</code> logic with
                idempotency protection before confirming seats.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={processingPayment}
                  onClick={() => handleSandboxPayment("SUCCEEDED")}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {processingPayment ? "Verifying webhook…" : `Simulate Success (${formatInr(pendingBooking.totalInr)})`}
                </button>
                <button
                  type="button"
                  disabled={processingPayment}
                  onClick={() => handleSandboxPayment("FAILED")}
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-[#e3e2dc] bg-white px-4 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                >
                  Simulate Failure &amp; Release
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-[#e3e2dc] bg-white p-5">
            <h3 className="text-sm font-semibold text-[#141413]">Journey &amp; Fare Summary</h3>
            <div className="mt-3 space-y-2 border-b border-[#e3e2dc] pb-4 text-xs text-[#5a5a55]">
              <div className="flex justify-between">
                <span>Train</span>
                <span className="font-medium text-[#141413]">{hold.trainName}</span>
              </div>
              <div className="flex justify-between">
                <span>Date</span>
                <span className="font-medium text-[#141413] tabular-nums">{hold.journeyDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Coach / Class</span>
                <span className="font-medium text-[#141413]">
                  {hold.coachCode} ({hold.travelClass})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Seats</span>
                <span className="font-medium text-[#141413] tabular-nums">
                  {hold.seatNumbers.join(", ")}
                </span>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-[#5a5a55]">
                <span>Base Fare</span>
                <span>{formatInr(fare.subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[#5a5a55]">
                <span>GST (5%)</span>
                <span>{formatInr(fare.gstInr)}</span>
              </div>
              <div className="flex justify-between text-[#5a5a55]">
                <span>Reservation Service Fee</span>
                <span>{formatInr(fare.serviceFeeInr)}</span>
              </div>
              <div className="flex justify-between border-t border-[#e3e2dc] pt-3 text-base font-semibold text-[#141413]">
                <span>Total Payable</span>
                <span>{formatInr(fare.totalInr)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f6f3]">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-[#5a5a55]">
              Loading checkout…
            </div>
          }
        >
          <CheckoutInner />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
