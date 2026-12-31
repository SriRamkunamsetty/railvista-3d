"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  LogOut,
  Ticket,
  Trash2,
  User,
} from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { cn, formatInr } from "@/lib/utils";
import type { BookingDTO, SessionUser } from "@/types/railway";

export default function PassengerDashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("passenger@railvista.demo");
  const [password, setPassword] = useState("demo1234");
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<"trips" | "payments" | "profile">("trips");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [meRes, bRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/bookings", { cache: "no-store" }),
      ]);
      const meData = await meRes.json();
      const bData = await bRes.json();
      setUser(meData.user || null);
      setBookings(bData.bookings || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Sign in failed");
      return;
    }
    await loadData();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await loadData();
  };

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by passenger via dashboard" }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f6f3]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e3e2dc] pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#84847c]">
              Passenger Portal
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
              {user ? `Welcome, ${user.fullName}` : "Your Journeys & Account"}
            </h1>
            <p className="text-sm text-[#5a5a55]">
              Manage bookings, cancellations, payment history, and saved preferences.
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e3e2dc] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#efefe9]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          )}
        </div>

        {/* Optional Demo Login Card when signed out */}
        {!loading && !user && (
          <div className="mt-6 rounded-2xl border border-[#e3e2dc] bg-white p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-center">
              <div>
                <h2 className="text-base font-semibold text-[#141413]">
                  Sign in to sync reservations
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5a5a55]">
                  Guest session bookings made in this browser appear below automatically. Sign in to
                  link trips to your profile. Demo passenger account:{" "}
                  <code className="rounded bg-[#f6f6f3] px-1.5 py-0.5 font-mono">
                    passenger@railvista.demo
                  </code>{" "}
                  / <code className="rounded bg-[#f6f6f3] px-1.5 py-0.5 font-mono">demo1234</code>.
                </p>
              </div>
              <form onSubmit={handleLogin} className="space-y-3">
                {authError && (
                  <div className="flex items-center gap-1.5 text-xs text-red-700">
                    <AlertCircle className="h-3.5 w-3.5" /> {authError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm outline-none focus:border-[#14365d]"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm outline-none focus:border-[#14365d]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#14365d] px-5 text-xs font-medium text-white hover:bg-[#0e2847]"
                >
                  Sign in to account
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-6 flex gap-2 border-b border-[#e3e2dc] pb-3">
          {[
            { id: "trips", label: `Bookings (${bookings.length})` },
            { id: "payments", label: "Payment History" },
            { id: "profile", label: "Profile & Alerts" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={cn(
                "rounded-lg px-3.5 py-2 text-xs font-medium transition",
                tab === t.id
                  ? "bg-[#14365d] text-white"
                  : "text-[#5a5a55] hover:bg-white hover:text-[#141413]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="mt-6">
          {tab === "trips" && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-[#e3e2dc] bg-white p-12 text-center">
                  <Ticket className="mx-auto h-8 w-8 text-[#84847c]" />
                  <h3 className="mt-3 text-base font-semibold text-[#141413]">
                    No reservations yet
                  </h3>
                  <p className="mt-1 text-sm text-[#5a5a55]">
                    Explore a train in 3D, pick your seat, and complete a simulated sandbox booking.
                  </p>
                  <Link
                    href="/explore/22436"
                    className="mt-4 inline-flex items-center rounded-xl bg-[#14365d] px-4 py-2 text-sm font-medium text-white"
                  >
                    Explore Vande Bharat 3D
                  </Link>
                </div>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-[#e3e2dc] bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e3e2dc] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-[#14365d]">
                            {b.pnr}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              b.status === "CONFIRMED"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : b.status === "CANCELLED"
                                  ? "border-red-200 bg-red-50 text-red-700"
                                  : "border-amber-200 bg-amber-50 text-amber-700"
                            )}
                          >
                            {b.status}
                          </span>
                        </div>
                        <h3 className="mt-1 text-lg font-semibold text-[#141413]">
                          {b.trainName} (#{b.trainNumber})
                        </h3>
                        <p className="text-xs text-[#5a5a55] tabular-nums">
                          {b.originCode} → {b.destinationCode} · {b.journeyDate} · {b.departureTime}{" "}
                          – {b.arrivalTime}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="text-lg font-semibold text-[#141413]">
                          {formatInr(b.totalInr)}
                        </div>
                        <div className="text-[11px] text-[#84847c]">
                          Coach {b.coachCode} ({b.travelClass})
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        {b.passengers.map((p) => (
                          <span
                            key={p.id}
                            className="rounded-lg border border-[#e3e2dc] bg-[#f6f6f3] px-2.5 py-1 text-xs text-[#141413]"
                          >
                            {p.fullName} · <strong>{p.coachCode}-{p.seatNumber}</strong>
                          </span>
                        ))}
                      </div>
                      {b.status === "CONFIRMED" && (
                        <button
                          type="button"
                          disabled={cancellingId === b.id}
                          onClick={() => handleCancel(b.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {cancellingId === b.id ? "Cancelling…" : "Cancel & Release Seats"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "payments" && (
            <div className="overflow-x-auto rounded-2xl border border-[#e3e2dc] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#e3e2dc] bg-[#f6f6f3] text-xs uppercase tracking-wider text-[#84847c]">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e2dc] tabular-nums">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-xs font-medium">{b.pnr}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5a5a55]">
                        {b.paymentOrderId || "—"}
                      </td>
                      <td className="px-4 py-3 font-medium">{formatInr(b.totalInr)}</td>
                      <td className="px-4 py-3 text-xs">{b.paymentStatus || "PENDING"}</td>
                    </tr>
                  ))}
                  {bookings.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-xs text-[#84847c]">
                        No payment transactions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "profile" && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141413]">
                  <User className="h-4 w-4 text-[#14365d]" /> Account Profile
                </div>
                <div className="mt-4 space-y-2 text-sm text-[#5a5a55]">
                  <div>Name: <strong className="text-[#141413]">{user?.fullName || "Guest Session"}</strong></div>
                  <div>Email: <strong className="text-[#141413]">{user?.email || "Not signed in"}</strong></div>
                  <div>Phone: <strong className="text-[#141413]">{user?.phone || "—"}</strong></div>
                </div>
              </div>
              <div className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141413]">
                  <Bell className="h-4 w-4 text-[#14365d]" /> Notification Preferences
                </div>
                <ul className="mt-4 space-y-2 text-xs text-[#5a5a55]">
                  <li>• Seat hold expiration reminders (enabled)</li>
                  <li>• Simulated confirmation email summaries (enabled)</li>
                  <li>• Schedule &amp; platform updates (disabled in demo mode)</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
