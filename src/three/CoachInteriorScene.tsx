"use client";

import React, { useMemo, useState } from "react";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { WindowScenery } from "./WindowScenery";
import { upgradeTrainMaterials } from "./materialUpgrader";
import type { SceneryProfile, Seat3DDTO, TravelClass } from "@/types/railway";

interface CoachInteriorSceneProps {
  coachClass: TravelClass;
  configCode: string;
  seats: Seat3DDTO[];
  selectedSeatIds: string[];
  focusedSeatId: string | null;
  sceneryProfile: SceneryProfile;
  windowMoving: boolean;
  onSelectSeat: (seat: Seat3DDTO) => void;
}

const STATE_HEX = {
  AVAILABLE: "#16A34A",
  SELECTED: "#2563EB",
  HELD: "#D97706",
  PAYMENT_PENDING: "#D97706",
  CONFIRMED: "#DC2626",
  UNAVAILABLE: "#6B7280",
};

function getSeatColor(seat: Seat3DDTO, selected: boolean): string {
  if (selected || seat.heldByMe) return STATE_HEX.SELECTED;
  if (seat.state === "AVAILABLE") return STATE_HEX.AVAILABLE;
  if (seat.state === "HELD" || seat.state === "PAYMENT_PENDING") return STATE_HEX.HELD;
  if (seat.state === "CONFIRMED") return STATE_HEX.CONFIRMED;
  return STATE_HEX.UNAVAILABLE;
}

function BlenderChairCarSeat({
  seat,
  isSelected,
  isFocused,
  onSelect,
}: {
  seat: Seat3DDTO;
  isSelected: boolean;
  isFocused: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const gltf = useGLTF("/models/coaches/cc_seat.glb");
  const clone = useMemo(() => {
    const c = gltf.scene.clone(true);
    upgradeTrainMaterials(c);
    return c;
  }, [gltf.scene]);
  const colorHex = getSeatColor(seat, isSelected);
  const isBooked = seat.state === "CONFIRMED" || seat.state === "UNAVAILABLE";

  return (
    <group
      position={seat.pos}
      rotation={[0, seat.rotY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = isBooked ? "not-allowed" : "pointer";
        setHovered(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
        setHovered(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <primitive object={clone} />

      {/* Subtle architectural semantic indicator bar on headrest top & floor ring */}
      <mesh position={[-0.21, 1.135, 0]}>
        <boxGeometry args={[0.08, 0.032, 0.30]} />
        <meshStandardMaterial
          color={colorHex}
          emissive={colorHex}
          emissiveIntensity={isSelected || isFocused || hovered ? 0.9 : 0.38}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0.0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.25, 0.30, 20]} />
        <meshStandardMaterial
          color={colorHex}
          emissive={colorHex}
          emissiveIntensity={isSelected || isFocused || hovered ? 0.85 : 0.22}
          transparent
          opacity={isSelected || isFocused || hovered ? 0.95 : 0.45}
        />
      </mesh>

      {(hovered || isSelected || isFocused) && (
        <Html position={[-0.1, 1.38, 0]} center>
          <div
            className="pointer-events-none whitespace-nowrap rounded-full border border-white/60 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-md"
            style={{ backgroundColor: colorHex }}
          >
            {seat.seatNumber} ·{" "}
            {seat.windowPosition === "WINDOW"
              ? "Window"
              : seat.windowPosition === "AISLE"
                ? "Aisle"
                : "Middle"}
          </div>
        </Html>
      )}
    </group>
  );
}

function BerthUnit({
  seat,
  isSelected,
  isFocused,
  onSelect,
}: {
  seat: Seat3DDTO;
  isSelected: boolean;
  isFocused: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const colorHex = getSeatColor(seat, isSelected);
  const isSide = seat.windowPosition === "SIDE_LOWER" || seat.windowPosition === "SIDE_UPPER";
  const length = isSide ? 1.82 : 0.68;
  const width = isSide ? 0.64 : 1.72;

  return (
    <group
      position={seat.pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        setHovered(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
        setHovered(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[length, 0.11, width]} />
        <meshStandardMaterial color={isSelected ? "#2e5da8" : "#213f68"} roughness={0.82} />
      </mesh>
      <mesh position={[isSide ? -0.68 : 0, 0.085, isSide ? 0 : -0.62]} castShadow>
        <boxGeometry args={[isSide ? 0.34 : 0.44, 0.065, isSide ? 0.44 : 0.32]} />
        <meshStandardMaterial color="#f2f1eb" roughness={0.86} />
      </mesh>
      {/* Folded blanket accent */}
      <mesh position={[isSide ? 0.56 : 0, 0.078, isSide ? 0 : 0.48]}>
        <boxGeometry args={[isSide ? 0.46 : 0.48, 0.05, isSide ? 0.56 : 0.52]} />
        <meshStandardMaterial color="#586e85" roughness={0.9} />
      </mesh>
      <mesh position={[isSide ? 0 : 0.34, 0.12, isSide ? -0.32 : 0]}>
        <boxGeometry args={[isSide ? length - 0.15 : 0.025, 0.025, isSide ? 0.025 : width - 0.2]} />
        <meshStandardMaterial color="#b9c0c7" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[isSide ? 0 : 0.36, 0.02, isSide ? -0.33 : 0]}>
        <boxGeometry args={[isSide ? length - 0.08 : 0.04, 0.05, isSide ? 0.04 : width - 0.08]} />
        <meshStandardMaterial
          color={colorHex}
          emissive={colorHex}
          emissiveIntensity={isSelected || isFocused || hovered ? 0.9 : 0.42}
        />
      </mesh>
      {(hovered || isSelected || isFocused) && (
        <Html position={[0, 0.34, 0]} center>
          <div
            className="pointer-events-none whitespace-nowrap rounded-full border border-white/60 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-md"
            style={{ backgroundColor: colorHex }}
          >
            {seat.seatNumber} · {seat.seatCategory}
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Architectural realistic interior trim, roller blinds, LED spotlights,
 * reflective window glass, overhead cabin luggage, and digital coach signage.
 */
function RealisticInteriorDetails() {
  const windowXs = useMemo(() => [-8.1, -6.3, -4.5, -2.7, -0.9, 0.9, 2.7, 4.5, 6.3, 8.1], []);
  const bagConfigs = useMemo(
    () => [
      { x: -5.4, z: -1.16, w: 0.56, h: 0.26, d: 0.36, col: "#2c3a4b" },
      { x: -1.9, z: 1.16, w: 0.62, h: 0.24, d: 0.38, col: "#4c4138" },
      { x: 1.8, z: -1.16, w: 0.52, h: 0.28, d: 0.34, col: "#344a42" },
      { x: 4.9, z: 1.16, w: 0.58, h: 0.25, d: 0.36, col: "#262a30" },
    ],
    []
  );

  return (
    <group>
      {/* Light-tight outer roof & cove seal so sky/trees never leak through ceiling joints */}
      <mesh position={[0, 2.52, 0]}>
        <boxGeometry args={[18.8, 0.14, 3.36]} />
        <meshStandardMaterial color="#ebeae5" roughness={0.48} />
      </mesh>
      {[-1.54, 1.54].map((cz, ci) => (
        <mesh key={`cseal-${ci}`} position={[0, 2.36, cz]}>
          <boxGeometry args={[18.8, 0.36, 0.12]} />
          <meshStandardMaterial color="#e6e5df" roughness={0.46} />
        </mesh>
      ))}

      {/* Brushed walnut-accent dado molding trim along both walls + LED floor guide strip */}
      {[-1.50, 1.50].map((wz, wi) => (
        <group key={wi}>
          <mesh position={[0, 0.80, wz]}>
            <boxGeometry args={[18.2, 0.045, 0.035]} />
            <meshStandardMaterial color="#6b513d" roughness={0.42} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.04, wz * 0.98]}>
            <boxGeometry args={[18.2, 0.06, 0.04]} />
            <meshStandardMaterial color="#3c4045" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Subtle glowing recessed aisle guide edge strips */}
      {[-0.14, 0.46].map((az) => (
        <mesh key={az} position={[0, 0.013, az]}>
          <boxGeometry args={[17.8, 0.008, 0.016]} />
          <meshStandardMaterial
            color="#fff1d1"
            emissive="#ffdca2"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* Real double-glazed window tint + partially pulled architectural roller blinds */}
      {[-1.54, 1.54].map((wz, sideIdx) =>
        windowXs.map((wx, wi) => {
          const blindDrop = ((wi + sideIdx * 3) % 4) === 0 ? 0.30 : 0.14;
          return (
            <group key={`win-${sideIdx}-${wi}`} position={[wx, 1.28, wz]}>
              {/* Faint reflective panoramic glass pane */}
              <mesh>
                <planeGeometry args={[1.50, 0.88]} />
                <meshStandardMaterial
                  color="#d9eaf7"
                  transparent
                  opacity={0.11}
                  roughness={0.04}
                  metalness={0.6}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {/* Woven roller blind slightly lowered from top */}
              <mesh position={[0, 0.44 - blindDrop / 2, sideIdx === 0 ? 0.03 : -0.03]}>
                <boxGeometry args={[1.48, blindDrop, 0.018]} />
                <meshStandardMaterial color="#d8d4ca" roughness={0.92} />
              </mesh>
              {/* Weighted aluminium bottom bar of roller blind */}
              <mesh position={[0, 0.44 - blindDrop, sideIdx === 0 ? 0.03 : -0.03]}>
                <boxGeometry args={[1.48, 0.022, 0.028]} />
                <meshStandardMaterial color="#8f959c" metalness={0.82} roughness={0.3} />
              </mesh>
              {/* Under-rack warm reading spotlight above each bay */}
              <mesh position={[0, 0.56, sideIdx === 0 ? 0.42 : -0.42]}>
                <cylinderGeometry args={[0.03, 0.035, 0.02, 10]} />
                <meshStandardMaterial
                  color="#fff5dc"
                  emissive="#ffe7b5"
                  emissiveIntensity={2.2}
                />
              </mesh>
            </group>
          );
        })
      )}

      {/* Subtle realistic passenger cabin luggage on overhead racks */}
      {bagConfigs.map((b, i) => (
        <mesh key={i} position={[b.x, 1.91 + b.h / 2, b.z]} castShadow>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial color={b.col} roughness={0.78} />
        </mesh>
      ))}

      {/* Digital LED route destination display above both end vestibule doorways */}
      {[-9.12, 9.12].map((ex, i) => (
        <group key={i} position={[ex, 2.22, 0]}>
          <mesh>
            <boxGeometry args={[0.06, 0.16, 1.12]} />
            <meshStandardMaterial color="#101418" roughness={0.32} metalness={0.5} />
          </mesh>
          <Html
            position={[i === 0 ? 0.04 : -0.04, 0, 0]}
            rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
            transform
            distanceFactor={6}
          >
            <div className="pointer-events-none select-none rounded bg-[#0c1116] px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-amber-400">
              22436 · NDLS → BSB · 130 KM/H
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

function BlenderInteriorShell() {
  const gltf = useGLTF("/models/coaches/cc_interior.glb");
  const clone = useMemo(() => {
    const c = gltf.scene.clone(true);
    upgradeTrainMaterials(c);
    return c;
  }, [gltf.scene]);
  return <primitive object={clone} />;
}

export function CoachInteriorScene({
  coachClass,
  configCode,
  seats,
  selectedSeatIds,
  focusedSeatId,
  sceneryProfile,
  windowMoving,
  onSelectSeat,
}: CoachInteriorSceneProps) {
  const isChairCar = coachClass === "CC" || coachClass === "EC";

  return (
    <group>
      {/* Upgraded cinematic moving valley scenery visible outside BOTH open window walls */}
      <WindowScenery profile={sceneryProfile} moving={windowMoving} />

      {/* Real Blender CC/EC interior shell */}
      <BlenderInteriorShell />

      {/* Realistic architectural interior detailing */}
      <RealisticInteriorDetails />

      {/* Bay partition walls for berth classes (1A, 2A, 3A, SL) */}
      {!isChairCar && (
        <group>
          {[-7.2, -3.6, 0.0, 3.6, 7.2].map((px) => (
            <mesh key={px} position={[px, 1.15, -0.78]} castShadow receiveShadow>
              <boxGeometry args={[0.06, 2.28, 1.64]} />
              <meshStandardMaterial
                color={coachClass === "1A" ? "#7a6652" : "#d3d1ca"}
                roughness={0.55}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Database-backed interactive seats / berths */}
      {seats.map((seat) => {
        const isSelected = selectedSeatIds.includes(seat.seatId);
        const isFocused = focusedSeatId === seat.seatId;
        if (isChairCar || configCode.startsWith("VB_")) {
          return (
            <BlenderChairCarSeat
              key={seat.seatId}
              seat={seat}
              isSelected={isSelected}
              isFocused={isFocused}
              onSelect={() => onSelectSeat(seat)}
            />
          );
        }
        return (
          <BerthUnit
            key={seat.seatId}
            seat={seat}
            isSelected={isSelected}
            isFocused={isFocused}
            onSelect={() => onSelectSeat(seat)}
          />
        );
      })}
    </group>
  );
}

useGLTF.preload("/models/coaches/cc_interior.glb");
useGLTF.preload("/models/coaches/cc_seat.glb");
