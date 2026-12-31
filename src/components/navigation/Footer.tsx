import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0b1626] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 overflow-hidden rounded-full border border-white/25 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.jpg" alt="Railway 3D" className="h-full w-full object-cover" />
              </div>
              <div className="leading-tight">
                <span className="text-base font-semibold tracking-tight text-white">
                  Railway <span className="text-[#5ba3ff]">3D</span>
                </span>
                <div className="text-[10px] text-white/60">Experience. Explore. Book.</div>
              </div>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/65">
              Immersive 3D Indian railway visualization and booking platform powered by Blender GLB
              rolling stock, Three.js steel-arch viaduct simulation, and atomic seat inventory.
            </p>
            <p className="mt-3 inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-200">
              Simulated Demo Mode: Schedules, fares, seat inventory, PNRs &amp; payments are simulated.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/50">
              Explore
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              <li><Link href="/trains" className="hover:text-white">Search Trains</Link></li>
              <li><Link href="/explore/22436" className="hover:text-white">Vande Bharat 3D</Link></li>
              <li><Link href="/explore/12952" className="hover:text-white">Rajdhani Express 3D</Link></li>
              <li><Link href="/explore/12002" className="hover:text-white">Shatabdi Express 3D</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white/50">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              <li><Link href="/dashboard" className="hover:text-white">My Bookings</Link></li>
              <li><Link href="/admin" className="hover:text-white">Operations Dashboard</Link></li>
              <li><span className="text-white/45">Vercel Deployment Ready</span></li>
              <li><span className="text-white/45">Supabase Ready Schema</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center">
          <span>© 2026 Railway 3D. Original Blender assets &amp; procedural 3D simulation.</span>
          <span>Broad Gauge 1,676 mm · Metric 3D Scale</span>
        </div>
      </div>
    </footer>
  );
}
