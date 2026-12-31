"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Shield, TrainFront } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { cn, formatInr } from "@/lib/utils";

interface AdminOverviewData {
  kpis: {
    trainCount: number;
    stationCount: number;
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    simulatedRevenueInr: number;
    totalInventorySeats: number;
    availableSeats: number;
    heldSeats: number;
    bookedSeats: number;
  };
  trains: Array<{
    id: string;
    train_number: string;
    name: string;
    train_type: string;
    max_speed_kmph: number;
    is_active: number;
    exterior_model_url: string | null;
    loco_model_url: string | null;
  }>;
  recentBookings: Array<{
    id: string;
    pnr: string;
    trainNumber: string;
    status: string;
    totalInr: number;
    journeyDate: string;
    contactEmail: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorEmail: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
}

export default function AdminPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("admin@railvista.demo");
  const [password, setPassword] = useState("admin1234");
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setForbidden(false);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 403) {
        setForbidden(true);
        setData(null);
        return;
      }
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Sign in failed");
      return;
    }
    await loadOverview();
  };

  const toggleTrainActive = async (id: string, currentActive: number) => {
    await fetch(`/api/admin/trains/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !currentActive }),
    });
    await loadOverview();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f6f3]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e2dc] pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14365d]">
              <Shield className="h-3.5 w-3.5" /> Operations &amp; Asset Console
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
              RailVista Fleet Administration
            </h1>
            <p className="text-sm text-[#5a5a55]">
              Monitor journey seat inventory, fleet GLB assets, bookings, and audit logs.
            </p>
          </div>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
            Simulated Inventory Mode
          </span>
        </div>

        {loading && <div className="py-16 text-center text-sm text-[#5a5a55]">Loading console…</div>}

        {!loading && forbidden && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#e3e2dc] bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[#141413]">Admin Sign-In Required</h2>
            <p className="mt-1 text-xs text-[#5a5a55]">
              Role-based access enforced server-side. Demo credentials:{" "}
              <code className="rounded bg-[#f6f6f3] px-1 font-mono">admin@railvista.demo</code> /{" "}
              <code className="rounded bg-[#f6f6f3] px-1 font-mono">admin1234</code>
            </p>
            <form onSubmit={handleAdminSignIn} className="mt-4 space-y-3">
              {error && (
                <div className="flex items-center gap-1.5 text-xs text-red-700">
                  <AlertCircle className="h-3.5 w-3.5" /> {error}
                </div>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm outline-none focus:border-[#14365d]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#e3e2dc] bg-[#f6f6f3]/70 px-3 text-sm outline-none focus:border-[#14365d]"
              />
              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-[#14365d] text-sm font-medium text-white hover:bg-[#0e2847]"
              >
                Authenticate as Admin
              </button>
            </form>
          </div>
        )}

        {data && (
          <div className="mt-8 space-y-8">
            {/* KPIs */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: "Active Trains", value: data.kpis.trainCount, sub: `${data.kpis.stationCount} stations` },
                { label: "Available Seat Slots", value: data.kpis.availableSeats, sub: `${data.kpis.heldSeats} held live` },
                { label: "Confirmed Bookings", value: data.kpis.confirmedBookings, sub: `${data.kpis.totalBookings} total` },
                { label: "Simulated Revenue", value: formatInr(data.kpis.simulatedRevenueInr), sub: "Sandbox webhooks" },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                  <div className="text-xs font-medium text-[#84847c]">{k.label}</div>
                  <div className="mt-1.5 text-2xl font-semibold text-[#141413] tabular-nums">
                    {k.value}
                  </div>
                  <div className="mt-1 text-xs text-[#5a5a55]">{k.sub}</div>
                </div>
              ))}
            </div>

            {/* Fleet Management & Asset Mapping */}
            <div className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#141413]">
                <TrainFront className="h-4 w-4 text-[#14365d]" /> Fleet &amp; 3D Asset Registry
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#e3e2dc] text-xs uppercase tracking-wider text-[#84847c]">
                    <tr>
                      <th className="py-2.5 pr-4">Train</th>
                      <th className="py-2.5 pr-4">Type</th>
                      <th className="py-2.5 pr-4">Max Speed</th>
                      <th className="py-2.5 pr-4">3D GLB Asset</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3e2dc] tabular-nums">
                    {data.trains.map((t) => (
                      <tr key={t.id}>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-[#141413]">{t.name}</div>
                          <div className="text-xs text-[#84847c]">#{t.train_number}</div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#5a5a55]">{t.train_type}</td>
                        <td className="py-3 pr-4 text-xs text-[#5a5a55]">{t.max_speed_kmph} km/h</td>
                        <td className="py-3 pr-4 font-mono text-[11px] text-[#5a5a55]">
                          {t.exterior_model_url || t.loco_model_url || "Procedural LHB"}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                              t.is_active
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-neutral-200 bg-neutral-100 text-neutral-600"
                            )}
                          >
                            {t.is_active ? "Active" : "Paused"}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleTrainActive(t.id, t.is_active)}
                            className="rounded-lg border border-[#e3e2dc] bg-[#f6f6f3] px-3 py-1 text-xs font-medium text-[#141413] hover:bg-[#efefe9]"
                          >
                            {t.is_active ? "Pause" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bookings + Audit Logs */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                <h2 className="text-sm font-semibold text-[#141413]">Recent Reservations</h2>
                <div className="mt-3 divide-y divide-[#e3e2dc]">
                  {data.recentBookings.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#84847c]">No bookings yet.</p>
                  ) : (
                    data.recentBookings.map((b) => (
                      <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <div className="font-mono font-semibold text-[#14365d]">{b.pnr}</div>
                          <div className="text-[#84847c]">
                            #{b.trainNumber} · {b.journeyDate} · {b.contactEmail}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-semibold text-[#141413]">{formatInr(b.totalInr)}</div>
                          <div className="text-[11px] text-[#5a5a55]">{b.status}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#e3e2dc] bg-white p-5">
                <h2 className="text-sm font-semibold text-[#141413]">Audit Logs</h2>
                <div className="mt-3 divide-y divide-[#e3e2dc]">
                  {data.auditLogs.map((l) => (
                    <div key={l.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#141413]">{l.action}</span>
                        <span className="text-[11px] text-[#84847c] tabular-nums">
                          {new Date(l.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[#5a5a55]">
                        {l.actorEmail} · {l.entityType} ({l.entityId})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
