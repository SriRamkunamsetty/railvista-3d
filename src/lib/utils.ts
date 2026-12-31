import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { GST_RATE, SERVICE_FEE_INR } from "@/config/fleet";
import type { FareBreakdown } from "@/types/railway";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function formatTimeLeft(expiresAtIso: string): string {
  const diff = Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function computeFareBreakdown(subtotalInr: number): FareBreakdown {
  const sub = Math.round(subtotalInr);
  const gst = Math.round(sub * GST_RATE);
  const serviceFee = SERVICE_FEE_INR;
  return {
    subtotalInr: sub,
    gstInr: gst,
    serviceFeeInr: serviceFee,
    totalInr: sub + gst + serviceFee,
  };
}

export function getTodayIsoOffset(daysOffset = 1): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function generateDemoPnr(trainNumber: string): string {
  // Explicitly simulated 10-digit demonstration reference prefixed with SIM-
  const rand = Math.floor(100000 + Math.random() * 899999);
  return `SIM-${trainNumber.slice(-3)}${rand}`;
}

export const CLASS_LABELS: Record<string, string> = {
  "1A": "AC First Class",
  "2A": "AC 2 Tier",
  "3A": "AC 3 Tier",
  SL: "Sleeper",
  CC: "AC Chair Car",
  EC: "Executive Chair",
};

export const SEAT_STATE_META: Record<
  string,
  { label: string; color: string; badgeClass: string; desc: string }
> = {
  AVAILABLE: {
    label: "Available",
    color: "#16A34A",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    desc: "Ready to reserve",
  },
  SELECTED: {
    label: "Selected",
    color: "#2563EB",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    desc: "In your selection",
  },
  HELD: {
    label: "Held",
    color: "#D97706",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    desc: "Temporarily locked",
  },
  PAYMENT_PENDING: {
    label: "Pending",
    color: "#D97706",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    desc: "Awaiting payment",
  },
  CONFIRMED: {
    label: "Booked",
    color: "#DC2626",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    desc: "Reserved by passenger",
  },
  UNAVAILABLE: {
    label: "Unavailable",
    color: "#6B7280",
    badgeClass: "bg-neutral-100 text-neutral-600 border-neutral-200",
    desc: "Blocked for maintenance",
  },
};
