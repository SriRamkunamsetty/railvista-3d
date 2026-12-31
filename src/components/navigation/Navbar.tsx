"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HelpCircle, Shield, Ticket, User } from "lucide-react";
import { OnboardingTour } from "./OnboardingTour";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/railway";

export function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d?.user || null))
      .catch(() => null);
  }, [pathname]);

  const navLinks = [
    { href: "/", label: "Discover" },
    { href: "/trains", label: "Trains" },
    { href: "/explore/22436", label: "3D Explorer" },
    { href: "/dashboard", label: "My Trips" },
  ];

  return (
    <>
      <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <header className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full border border-[#e3e2dc]/95 bg-white/88 px-2.5 shadow-[0_8px_28px_rgba(20,24,28,0.08)] backdrop-blur-md">
          {/* Left: Generated Brand Logo + Wordmark */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 pl-1.5 pr-2 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="RailVista 3D"
              className="h-9 w-9 rounded-full border border-[#e3e2dc] object-cover transition-transform group-hover:scale-105"
            />
            <div className="flex flex-col leading-none">
              <span className="text-[14px] font-semibold tracking-tight text-[#141413]">
                RailVista <span className="text-[#14365d]">3D</span>
              </span>
              <span className="text-[9px] font-medium tracking-widest text-[#84847c] uppercase">
                Simulated
              </span>
            </div>
          </Link>

          {/* Center: Floating Pill Navigation Items */}
          <nav className="hidden items-center gap-1 rounded-full bg-[#f3f2ed] p-1 md:flex">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href.split("/").slice(0, 2).join("/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-xs font-medium transition-all",
                    active
                      ? "bg-[#14365d] text-white shadow-xs"
                      : "text-[#5a5a55] hover:bg-white hover:text-[#141413]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Onboarding Guide + Admin + Sign in pill */}
          <div className="flex shrink-0 items-center gap-1.5 pr-0.5">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#5a5a55] transition hover:bg-[#f3f2ed] hover:text-[#141413]"
              title="Open onboarding guide"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Guide</span>
            </button>

            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#5a5a55] transition hover:bg-[#f3f2ed] hover:text-[#141413] sm:inline-flex"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#14365d]"
            >
              {user ? (
                <>
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[96px] truncate">{user.fullName.split(" ")[0]}</span>
                </>
              ) : (
                <>
                  <Ticket className="h-3.5 w-3.5" />
                  <span>Sign in</span>
                </>
              )}
            </Link>
          </div>
        </header>
      </div>

      <OnboardingTour forceOpen={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  );
}
