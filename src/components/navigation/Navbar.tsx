"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Shield, User } from "lucide-react";
import { OnboardingTour } from "./OnboardingTour";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/railway";

interface NavbarProps {
  variant?: "hero" | "dark";
}

export function Navbar({ variant = "dark" }: NavbarProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d?.user || null))
      .catch(() => null);
  }, [pathname]);

  const isHero = variant === "hero";

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/trains", label: "Trains", hasDropdown: true },
    { href: "/explore/22436", label: "Explore 3D" },
    { href: "/dashboard", label: "My Bookings" },
    { href: "/admin", label: "Dashboard" },
  ];

  return (
    <>
      <header
        className={cn(
          "z-40 w-full transition-colors",
          isHero
            ? "absolute left-0 right-0 top-0 bg-gradient-to-b from-[#07111e]/75 via-[#07111e]/30 to-transparent"
            : "sticky top-0 border-b border-white/10 bg-[#0d192b]/95 backdrop-blur-md"
        )}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Railway 3D Brand Mark */}
          <Link href="/" className="flex shrink-0 items-center gap-3 group">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.jpg"
                alt="Railway 3D"
                className="h-full w-full object-cover transition-transform group-hover:scale-105"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[19px] font-semibold tracking-tight text-white">
                Railway <span className="text-[#5ba3ff]">3D</span>
              </span>
              <span className="text-[10px] font-medium tracking-wide text-white/70">
                Experience. Explore. Book.
              </span>
            </div>
          </Link>

          {/* Center: Clean Pill Navigation */}
          <nav className="hidden items-center gap-1.5 md:flex">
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
                    "inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-medium transition-all",
                    active
                      ? "bg-[#2f7cf6] text-white shadow-[0_6px_18px_rgba(47,124,246,0.42)]"
                      : "text-white/85 hover:bg-white/12 hover:text-white"
                  )}
                >
                  <span>{item.label}</span>
                  {item.hasDropdown && <ChevronDown className="h-3.5 w-3.5 opacity-80" />}
                </Link>
              );
            })}
          </nav>

          {/* Right: Admin icon + User Avatar Pill */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/admin"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white sm:inline-flex md:hidden"
              title="Admin Console"
            >
              <Shield className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              title={user ? user.fullName : "Sign in / Passenger Profile"}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-[#1a2e4a] text-white shadow-md transition hover:border-[#5ba3ff] hover:scale-105"
            >
              <User className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </header>

      <OnboardingTour forceOpen={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  );
}
