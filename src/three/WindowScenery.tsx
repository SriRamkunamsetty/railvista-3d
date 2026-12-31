"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CinematicSky, InstancedForest } from "./ProceduralNature";
import type { SceneryProfile } from "@/types/railway";

interface WindowSceneryProps {
  profile: SceneryProfile;
  moving: boolean;
  speedKmph?: number;
}

const PALETTES: Record<
  SceneryProfile,
  { zenith: string; horizon: string; ground: string; hill: string; water?: boolean; fog: string }
> = {
  gangetic_plains: {
    zenith: "#3e74b0",
    horizon: "#ebd8bc",
    ground: "#5c7d41",
    hill: "#516e40",
    fog: "#e3d3bc",
  },
  aravalli_hills: {
    zenith: "#4374a8",
    horizon: "#ebd4b5",
    ground: "#98825d",
    hill: "#7a664b",
    fog: "#dfccb2",
  },
  deccan_plateau: {
    zenith: "#3f6fa1",
    horizon: "#e5d5c1",
    ground: "#876e53",
    hill: "#6b5d4e",
    fog: "#dbcebd",
  },
  western_ghats: {
    zenith: "#386898",
    horizon: "#d8e0dc",
    ground: "#3c5f37",
    hill: "#2f4e32",
    fog: "#ccd8d4",
  },
  coastal_konkan: {
    zenith: "#326ea8",
    horizon: "#d8e6ec",
    ground: "#4f7443",
    hill: "#426646",
    water: true,
    fog: "#cfe0e6",
  },
  urban_corridor: {
    zenith: "#4571a0",
    horizon: "#dde2e8",
    ground: "#787c7e",
    hill: "#676f78",
    fog: "#d4dce4",
  },
};

export function WindowScenery({ profile, moving, speedKmph = 128 }: WindowSceneryProps) {
  const scrollRef = useRef<THREE.Group>(null);
  const pal = PALETTES[profile] || PALETTES.gangetic_plains;
  const loopLen = 96;

  const { trees, masts, blocks } = useMemo(() => {
    const tList: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      rot: number;
      tint: number;
    }> = [];
    const mList: Array<{ x: number; z: number }> = [];
    const bList: Array<{ x: number; z: number; w: number; h: number; d: number }> = [];

    for (let i = 0; i < 64; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = -48 + (i / 64) * loopLen + ((i * 19) % 11) * 0.14;
      tList.push({
        x,
        y: -1.65,
        z: side * (6.2 + ((i * 23) % 18) * 1.15),
        scale: 0.72 + ((i * 13) % 6) * 0.18,
        rot: i * 0.87,
        tint: ((i * 7) % 10) / 10,
      });
    }
    for (let i = 0; i < 6; i++) {
      const x = -40 + i * 16;
      mList.push({ x, z: 3.1 });
      mList.push({ x, z: -3.1 });
    }
    if (profile === "urban_corridor") {
      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        bList.push({
          x: -44 + i * 6.8,
          z: side * (16 + (i % 3) * 6),
          w: 4.5 + (i % 3) * 1.6,
          h: 6 + (i % 5) * 4.2,
          d: 4.5,
        });
      }
    }
    return { trees: tList, masts: mList, blocks: bList };
  }, [profile]);

  useFrame((_, delta) => {
    if (!moving || !scrollRef.current) return;
    const speedMps = (speedKmph * 1000) / 3600;
    scrollRef.current.position.x -= speedMps * Math.min(delta, 0.05);
    if (scrollRef.current.position.x < -loopLen) {
      scrollRef.current.position.x += loopLen;
    }
  });

  return (
    <group>
      <CinematicSky zenithColor={pal.zenith} horizonColor={pal.horizon} />
      <fog attach="fog" args={[pal.fog, 32, 130]} />

      {/* Ground expanse outside windows */}
      <mesh position={[0, -1.65, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[280, 180]} />
        <meshStandardMaterial color={pal.ground} roughness={0.95} />
      </mesh>

      {/* Valley river glint along left corridor */}
      <mesh position={[0, -1.62, -16]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[280, 10]} />
        <meshStandardMaterial
          color={pal.water ? "#2e6d91" : "#3a738f"}
          roughness={0.14}
          metalness={0.62}
        />
      </mesh>

      {/* Distant layered lush hills on both sides */}
      {[-38, 38].map((hz, hi) => (
        <group key={hi} position={[0, -1.7, hz]}>
          {[-56, -24, 6, 36, 66].map((hx, idx) => (
            <mesh key={idx} position={[hx, 0, 0]} scale={[2.1, 0.65 + (idx % 3) * 0.22, 1.0]}>
              <sphereGeometry args={[15, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={pal.hill} roughness={0.96} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Endless scrolling corridor: instanced realistic trees, catenary masts, skyline */}
      <group ref={scrollRef}>
        {[0, loopLen].map((tileOffset) => (
          <group key={tileOffset} position={[tileOffset, 0, 0]}>
            <InstancedForest positions={trees} />

            {/* Steel overhead electrification masts + bridge railing */}
            {masts.map((m, i) => (
              <group key={`m-${i}`} position={[m.x, 0.6, m.z]}>
                <mesh>
                  <boxGeometry args={[0.16, 6.4, 0.16]} />
                  <meshStandardMaterial color="#5c636b" metalness={0.7} roughness={0.42} />
                </mesh>
                <mesh position={[0, 2.35, m.z > 0 ? -0.9 : 0.9]}>
                  <boxGeometry args={[0.08, 0.08, 1.9]} />
                  <meshStandardMaterial color="#4e555c" metalness={0.72} roughness={0.4} />
                </mesh>
              </group>
            ))}

            {blocks.map((b, i) => (
              <mesh key={`b-${i}`} position={[b.x, b.h / 2 - 1.65, b.z]}>
                <boxGeometry args={[b.w, b.h, b.d]} />
                <meshStandardMaterial color={i % 2 === 0 ? "#c5c9ce" : "#a3a9b0"} roughness={0.82} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
