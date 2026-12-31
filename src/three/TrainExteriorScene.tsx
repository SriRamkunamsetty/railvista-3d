"use client";

import React, { useMemo, useState } from "react";
import { Html, useGLTF } from "@react-three/drei";
import { CinematicSky, InstancedForest } from "./ProceduralNature";
import { upgradeTrainMaterials } from "./materialUpgrader";
import { getBallastPBR, getBrushedMetalPBR, getConcretePBR } from "./pbrTextures";
import type { CoachSummaryDTO, TrainDetailDTO } from "@/types/railway";

interface TrainExteriorSceneProps {
  train: TrainDetailDTO;
  selectedCoachId: string | null;
  onSelectCoach: (coach: CoachSummaryDTO) => void;
}

function ProceduralLhbCoach({
  coach,
  xPos,
  livery,
  isSelected,
  isHovered,
  onHover,
  onSelect,
}: {
  coach: CoachSummaryDTO;
  xPos: number;
  livery: TrainDetailDTO["livery"];
  isSelected: boolean;
  isHovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: () => void;
}) {
  const length = 22.8;
  const width = 3.22;
  const windowXs = useMemo(() => {
    const arr: number[] = [];
    for (let x = -7.2; x <= 7.2; x += 2.05) arr.push(x);
    return arr;
  }, []);

  return (
    <group
      position={[xPos, 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover(coach.id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh position={[0, 2.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 2.74, width]} />
        <meshStandardMaterial
          color={livery.primary}
          roughness={0.28}
          metalness={0.22}
          emissive={isSelected ? "#2563eb" : isHovered ? "#ffffff" : "#000000"}
          emissiveIntensity={isSelected ? 0.16 : isHovered ? 0.08 : 0}
        />
      </mesh>
      <mesh position={[0, 1.56, 0]}>
        <boxGeometry args={[length + 0.02, 0.42, width + 0.03]} />
        <meshStandardMaterial color={livery.secondary} roughness={0.3} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.84, 0]}>
        <boxGeometry args={[length + 0.03, 0.10, width + 0.04]} />
        <meshStandardMaterial color={livery.accent} roughness={0.28} metalness={0.18} />
      </mesh>
      <mesh position={[0, 3.84, 0]} castShadow>
        <boxGeometry args={[length - 0.1, 0.24, width - 0.34]} />
        <meshStandardMaterial color={livery.roof} roughness={0.44} metalness={0.42} />
      </mesh>
      {[-6.2, 6.2].map((hx) => (
        <mesh key={hx} position={[hx, 4.02, 0]} castShadow>
          <boxGeometry args={[3.4, 0.20, 1.65]} />
          <meshStandardMaterial color="#585e66" roughness={0.48} metalness={0.38} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          {windowXs.map((wx) => (
            <mesh key={wx} position={[wx, 2.48, side * (width / 2 + 0.015)]}>
              <boxGeometry args={[1.45, 0.88, 0.03]} />
              <meshStandardMaterial color={livery.windowTint} roughness={0.06} metalness={0.62} />
            </mesh>
          ))}
          {[-9.65, 9.65].map((dx) => (
            <mesh key={dx} position={[dx, 2.15, side * (width / 2 + 0.02)]}>
              <boxGeometry args={[1.15, 2.12, 0.04]} />
              <meshStandardMaterial color={livery.door} roughness={0.32} metalness={0.2} />
            </mesh>
          ))}
        </group>
      ))}
      {[-11.75, 11.75].map((gx) => (
        <mesh key={gx} position={[gx, 2.32, 0]}>
          <boxGeometry args={[0.72, 2.38, 2.02]} />
          <meshStandardMaterial color="#1f2125" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.88, 0]}>
        <boxGeometry args={[length - 1.2, 0.34, 2.24]} />
        <meshStandardMaterial color={livery.underframe} roughness={0.58} metalness={0.55} />
      </mesh>
      {[-7.45, 7.45].map((bx) => (
        <group key={bx} position={[bx, 0, 0]}>
          {[-1.28, 1.28].map((wx) => (
            <group key={wx} position={[wx, 0.476, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.085, 0.085, 1.92, 12]} />
                <meshStandardMaterial color="#2a2d32" metalness={0.8} roughness={0.42} />
              </mesh>
              {[-0.838, 0.838].map((wz) => (
                <mesh key={wz} position={[0, 0, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.476, 0.476, 0.14, 22]} />
                  <meshStandardMaterial color="#8a9096" metalness={0.88} roughness={0.28} />
                </mesh>
              ))}
            </group>
          ))}
          {[-1.08, 1.08].map((fz) => (
            <mesh key={fz} position={[0, 0.64, fz]} castShadow>
              <boxGeometry args={[3.22, 0.24, 0.18]} />
              <meshStandardMaterial color="#1f2226" metalness={0.62} roughness={0.52} />
            </mesh>
          ))}
        </group>
      ))}
      {(isSelected || isHovered) && (
        <mesh position={[0, 4.35, 0]}>
          <boxGeometry args={[length - 0.6, 0.08, 0.18]} />
          <meshStandardMaterial
            color={isSelected ? "#2563eb" : "#14365d"}
            emissive={isSelected ? "#2563eb" : "#14365d"}
            emissiveIntensity={0.6}
          />
        </mesh>
      )}
      <Html position={[0, 5.15, 0]} center distanceFactor={34} zIndexRange={[10, 0]}>
        <button
          type="button"
          onClick={onSelect}
          className={`pointer-events-auto whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium shadow-sm transition-all ${
            isSelected
              ? "border-[#2563eb] bg-[#2563eb] text-white scale-105"
              : isHovered
                ? "border-[#14365d] bg-[#14365d] text-white"
                : "border-[#e3e2dc] bg-white/95 text-[#141413] hover:border-[#14365d]"
          }`}
        >
          <span className="font-semibold">{coach.coachCode}</span>
          <span className="mx-1.5 opacity-50">·</span>
          <span>{coach.travelClass}</span>
          <span className="mx-1.5 opacity-50">·</span>
          <span className={isSelected || isHovered ? "text-emerald-200" : "text-emerald-700"}>
            {coach.availableCount} left
          </span>
        </button>
      </Html>
    </group>
  );
}

function BlenderCarWrapper({
  url,
  position,
  rotationY = 0,
  coach,
  isSelected,
  isHovered,
  onHover,
  onSelect,
}: {
  url: string;
  position: [number, number, number];
  rotationY?: number;
  coach?: CoachSummaryDTO;
  isSelected?: boolean;
  isHovered?: boolean;
  onHover?: (id: string | null) => void;
  onSelect?: () => void;
}) {
  const gltf = useGLTF(url);
  const clone = useMemo(() => {
    const c = gltf.scene.clone(true);
    upgradeTrainMaterials(c);
    return c;
  }, [gltf.scene]);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={
        coach
          ? (e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              onHover?.(coach.id);
            }
          : undefined
      }
      onPointerOut={
        coach
          ? () => {
              document.body.style.cursor = "default";
              onHover?.(null);
            }
          : undefined
      }
      onClick={
        coach
          ? (e) => {
              e.stopPropagation();
              onSelect?.();
            }
          : undefined
      }
    >
      <primitive object={clone} />
      {coach && (
        <>
          {(isSelected || isHovered) && (
            <mesh position={[0, 4.42, 0]}>
              <boxGeometry args={[21.4, 0.08, 0.20]} />
              <meshStandardMaterial
                color={isSelected ? "#2563eb" : "#14365d"}
                emissive={isSelected ? "#2563eb" : "#14365d"}
                emissiveIntensity={0.65}
              />
            </mesh>
          )}
          <Html position={[0, 5.25, 0]} center distanceFactor={34} zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={onSelect}
              className={`pointer-events-auto whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium shadow-sm transition-all ${
                isSelected
                  ? "border-[#2563eb] bg-[#2563eb] text-white scale-105"
                  : isHovered
                    ? "border-[#14365d] bg-[#14365d] text-white"
                    : "border-[#e3e2dc] bg-white/95 text-[#141413] hover:border-[#14365d]"
              }`}
            >
              <span className="font-semibold">{coach.coachCode}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>{coach.travelClass}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span className={isSelected || isHovered ? "text-emerald-200" : "text-emerald-700"}>
                {coach.availableCount} left
              </span>
            </button>
          </Html>
        </>
      )}
    </group>
  );
}

export function StationEnvironment({ length = 220 }: { length?: number }) {
  const concretePbr = useMemo(() => getConcretePBR(18, 2), []);
  const ballastPbr = useMemo(() => getBallastPBR(40, 2), []);
  const brushed = useMemo(() => getBrushedMetalPBR(20, 1), []);
  const sleepers = useMemo(() => {
    const arr: number[] = [];
    for (let x = -length / 2; x <= length / 2; x += 0.9) arr.push(x);
    return arr;
  }, [length]);

  const canopyPillars = useMemo(() => {
    const arr: number[] = [];
    for (let x = -80; x <= 80; x += 16) arr.push(x);
    return arr;
  }, []);

  // Procedural scenic forest belt framing the railway station
  const surroundingTrees = useMemo(() => {
    const list: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      rot: number;
      tint: number;
    }> = [];
    for (let i = 0; i < 160; i++) {
      const x = -115 + ((i * 19) % 230);
      // Place all station trees cleanly behind the far platform edge so camera never clips foliage
      const z = -22 - ((i * 23) % 44);
      list.push({
        x,
        y: -0.25,
        z,
        scale: 0.9 + ((i * 11) % 7) * 0.19,
        rot: i * 1.1,
        tint: ((i * 13) % 10) / 10,
      });
    }
    return list;
  }, []);

  return (
    <group>
      <CinematicSky zenithColor="#3c73ac" horizonColor="#ead7be" />
      <fog attach="fog" args={["#e4d4bf", 82, 240]} />

      {/* Natural grassy countryside ground */}
      <mesh position={[0, -0.26, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[360, 260]} />
        <meshStandardMaterial color="#587444" roughness={0.96} />
      </mesh>
      <mesh position={[0, -0.20, 0]} receiveShadow>
        <boxGeometry args={[length + 40, 0.14, 3.8]} />
        <meshStandardMaterial
          map={ballastPbr.map}
          bumpMap={ballastPbr.bumpMap}
          bumpScale={0.06}
          roughnessMap={ballastPbr.roughnessMap}
          roughness={0.98}
        />
      </mesh>

      {/* Distant sunlit mountain horizon */}
      {[-68, 68].map((hz, hi) => (
        <group key={hi} position={[0, -0.5, hz]}>
          {[-95, -45, 5, 55, 105].map((hx, idx) => (
            <mesh key={idx} position={[hx, 0, 0]} scale={[2.2, 0.72 + (idx % 2) * 0.25, 1.0]}>
              <sphereGeometry args={[22, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#4f6c47" roughness={0.96} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Instanced procedural trees framing both sides of the station */}
      <InstancedForest positions={surroundingTrees} />

      {/* Broad gauge steel rails: rusted manganese web + bright worn silver running head */}
      {[-0.838, 0.838].map((rz) => (
        <group key={rz} position={[0, 0, rz]}>
          <mesh position={[0, -0.055, 0]}>
            <boxGeometry args={[length + 40, 0.09, 0.11]} />
            <meshStandardMaterial color="#5c4234" metalness={0.72} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.006, 0]}>
            <boxGeometry args={[length + 40, 0.022, 0.068]} />
            <meshStandardMaterial
              map={brushed.map}
              color="#d4dae0"
              metalness={0.96}
              roughness={0.18}
            />
          </mesh>
        </group>
      ))}

      {/* Concrete PSC sleepers */}
      {sleepers.map((sx) => (
        <mesh key={sx} position={[sx, -0.11, 0]}>
          <boxGeometry args={[0.24, 0.08, 2.58]} />
          <meshStandardMaterial color="#a8a49c" roughness={0.92} />
        </mesh>
      ))}

      {/* Modern Architectural Indian Railway Platform */}
      <group position={[0, 0, -5.05]}>
        <mesh position={[0, 0.56, 0]} receiveShadow castShadow>
          <boxGeometry args={[length, 1.12, 6.2]} />
          <meshStandardMaterial
            map={concretePbr.map}
            bumpMap={concretePbr.bumpMap}
            bumpScale={0.04}
            roughnessMap={concretePbr.roughnessMap}
            color="#d8d4cc"
            roughness={0.86}
          />
        </mesh>
        <mesh position={[0, 1.125, 2.86]}>
          <boxGeometry args={[length, 0.02, 0.28]} />
          <meshStandardMaterial color="#d4a020" roughness={0.72} />
        </mesh>
        <mesh position={[0, 5.9, -0.6]} castShadow>
          <boxGeometry args={[175, 0.22, 5.6]} />
          <meshStandardMaterial color="#f2f3f4" roughness={0.5} metalness={0.18} />
        </mesh>
        {canopyPillars.map((px) => (
          <group key={px} position={[px, 3.5, -0.8]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.16, 0.2, 4.7, 12]} />
              <meshStandardMaterial color="#2a3542" metalness={0.55} roughness={0.42} />
            </mesh>
            <mesh position={[0, 2.28, 1.6]}>
              <boxGeometry args={[2.2, 0.06, 0.24]} />
              <meshStandardMaterial color="#fff8e8" emissive="#fff3d6" emissiveIntensity={1.2} />
            </mesh>
            {/* Architectural teakwood-slat platform bench */}
            <mesh position={[4.5, -1.9, 1.2]} castShadow>
              <boxGeometry args={[2.4, 0.14, 0.56]} />
              <meshStandardMaterial color="#7c5c43" roughness={0.72} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Overhead 25kV Electrification masts & contact wire */}
      {[-72, -36, 0, 36, 72].map((mx) => (
        <group key={mx} position={[mx, 0, 3.2]}>
          <mesh position={[0, 3.6, 0]} castShadow>
            <boxGeometry args={[0.20, 7.2, 0.20]} />
            <meshStandardMaterial color="#676d74" metalness={0.68} roughness={0.42} />
          </mesh>
          <mesh position={[0, 6.2, -1.7]}>
            <boxGeometry args={[0.10, 0.10, 3.5]} />
            <meshStandardMaterial color="#585d63" metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 5.55, 0]}>
        <boxGeometry args={[length + 20, 0.025, 0.025]} />
        <meshStandardMaterial color="#3b3f44" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function TrainExteriorScene({
  train,
  selectedCoachId,
  onSelectCoach,
}: TrainExteriorSceneProps) {
  const [hoveredCoachId, setHoveredCoachId] = useState<string | null>(null);
  const isVandeBharat = train.trainType === "Vande Bharat";
  const carPitch = 23.6;

  const totalCars = train.coaches.length + (train.locoModelUrl ? 1 : 0);
  const startX = -((totalCars - 1) * carPitch) / 2;

  return (
    <group>
      <StationEnvironment length={Math.max(190, totalCars * 30)} />

      {train.locoModelUrl && (
        <BlenderCarWrapper
          url={train.locoModelUrl}
          position={[startX + (totalCars - 1) * carPitch, 0, 0]}
        />
      )}

      {train.coaches.map((coach, idx) => {
        const xPos = startX + idx * carPitch;
        const isFirst = idx === 0;
        const isLast = idx === train.coaches.length - 1;

        if (isVandeBharat && (isFirst || isLast)) {
          return (
            <BlenderCarWrapper
              key={coach.id}
              url="/models/trains/vande_bharat_dtc.glb"
              position={[xPos, 0, 0]}
              rotationY={isFirst ? Math.PI : 0}
              coach={coach}
              isSelected={selectedCoachId === coach.id}
              isHovered={hoveredCoachId === coach.id}
              onHover={setHoveredCoachId}
              onSelect={() => onSelectCoach(coach)}
            />
          );
        }

        if (isVandeBharat) {
          return (
            <BlenderCarWrapper
              key={coach.id}
              url="/models/trains/vande_bharat_coach.glb"
              position={[xPos, 0, 0]}
              coach={coach}
              isSelected={selectedCoachId === coach.id}
              isHovered={hoveredCoachId === coach.id}
              onHover={setHoveredCoachId}
              onSelect={() => onSelectCoach(coach)}
            />
          );
        }

        return (
          <ProceduralLhbCoach
            key={coach.id}
            coach={coach}
            xPos={xPos}
            livery={train.livery}
            isSelected={selectedCoachId === coach.id}
            isHovered={hoveredCoachId === coach.id}
            onHover={setHoveredCoachId}
            onSelect={() => onSelectCoach(coach)}
          />
        );
      })}
    </group>
  );
}

useGLTF.preload("/models/trains/vande_bharat_dtc.glb");
useGLTF.preload("/models/trains/vande_bharat_coach.glb");
useGLTF.preload("/models/trains/wap7_locomotive.glb");
