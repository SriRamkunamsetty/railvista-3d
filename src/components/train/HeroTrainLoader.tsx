"use client";

import dynamic from "next/dynamic";
import React from "react";

const HeroTrainPreview = dynamic(
  () => import("./HeroTrainPreview").then((m) => m.HeroTrainPreview),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[430px] w-full items-center justify-center rounded-3xl border border-[#d6d4cc] bg-[#2a3f54] sm:h-[520px]">
        <div className="text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-white border-t-transparent" />
          <p className="mt-3 text-xs font-medium text-white/90">
            Building mountain viaduct &amp; loading Vande Bharat 3D…
          </p>
        </div>
      </div>
    ),
  }
);

export function HeroTrainLoader() {
  return <HeroTrainPreview />;
}
