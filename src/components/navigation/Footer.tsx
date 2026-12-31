import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#e3e2dc] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.jpg"
                alt="RailVista 3D"
                className="h-8 w-8 rounded-full border border-[#e3e2dc] object-cover"
              />
              <span className="text-sm font-semibold tracking-tight text-[#141413]">
                RailVista 3D
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5a5a55]">
              Next-generation architectural 3D Indian railway visualization and reservation
              platform. Built with Blender GLB trains, procedural Three.js valley environments,
              Next.js App Router, and atomic reservation inventory.
            </p>
            <p className="mt-3 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800">
              Demonstration Mode: Schedules, fares, seat inventory, PNRs &amp; payments are simulated.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#84847c]">
              Explore
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5a5a55]">
              <li><Link href="/trains" className="hover:text-[#141413]">Search Trains</Link></li>
              <li><Link href="/explore/22436" className="hover:text-[#141413]">Vande Bharat 3D</Link></li>
              <li><Link href="/explore/12952" className="hover:text-[#141413]">Rajdhani Express 3D</Link></li>
              <li><Link href="/explore/12002" className="hover:text-[#141413]">Shatabdi Express 3D</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#84847c]">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5a5a55]">
              <li><Link href="/dashboard" className="hover:text-[#141413]">Passenger Dashboard</Link></li>
              <li><Link href="/admin" className="hover:text-[#141413]">Operations Console</Link></li>
              <li><span className="text-[#84847c]">Vercel Deployment Ready</span></li>
              <li><span className="text-[#84847c]">Supabase Ready Schema</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#e3e2dc] pt-6 text-xs text-[#84847c] sm:flex-row sm:items-center">
          <span>© 2026 RailVista 3D. Original Blender assets &amp; procedural 3D environment.</span>
          <span>Broad Gauge 1,676 mm · Metric 3D Scale</span>
        </div>
      </div>
    </footer>
  );
}
