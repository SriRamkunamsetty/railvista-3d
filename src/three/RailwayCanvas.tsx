"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { TrainExteriorScene } from "./TrainExteriorScene";
import { CoachInteriorScene } from "./CoachInteriorScene";
import { FallbackSeatChart } from "@/components/booking/FallbackSeatChart";
import type {
  CameraMode,
  CoachSummaryDTO,
  QualityPreset,
  Seat3DDTO,
  TrainDetailDTO,
} from "@/types/railway";

interface RailwayCanvasProps {
  train: TrainDetailDTO;
  view: "exterior" | "interior";
  cameraMode: CameraMode;
  quality: QualityPreset;
  selectedCoach: CoachSummaryDTO | null;
  seats: Seat3DDTO[];
  selectedSeatIds: string[];
  focusedSeat: Seat3DDTO | null;
  windowMoving: boolean;
  resetSignal: number;
  onSelectCoach: (coach: CoachSummaryDTO) => void;
  onSelectSeat: (seat: Seat3DDTO) => void;
}

const QUALITY_CONFIG: Record<
  QualityPreset,
  { dpr: [number, number]; shadows: boolean; antialias: boolean; shadowSize: number }
> = {
  low: { dpr: [0.75, 1], shadows: false, antialias: false, shadowSize: 512 },
  medium: { dpr: [1, 1.25], shadows: true, antialias: true, shadowSize: 1024 },
  high: { dpr: [1, 1.75], shadows: true, antialias: true, shadowSize: 2048 },
  ultra: { dpr: [1.5, 2], shadows: true, antialias: true, shadowSize: 2048 },
};

function CameraRig({
  view,
  cameraMode,
  train,
  selectedCoach,
  focusedSeat,
  resetSignal,
}: {
  view: "exterior" | "interior";
  cameraMode: CameraMode;
  train: TrainDetailDTO;
  selectedCoach: CoachSummaryDTO | null;
  focusedSeat: Seat3DDTO | null;
  resetSignal: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const goalPos = useRef(new THREE.Vector3(38, 12, 34));
  const goalTarget = useRef(new THREE.Vector3(0, 2.0, 0));
  const transitioning = useRef(true);

  const coachX = useMemo(() => {
    if (!selectedCoach) return 0;
    const totalCars = train.coaches.length + (train.locoModelUrl ? 1 : 0);
    const startX = -((totalCars - 1) * 23.6) / 2;
    const idx = train.coaches.findIndex((c) => c.id === selectedCoach.id);
    return idx >= 0 ? startX + idx * 23.6 : 0;
  }, [selectedCoach, train]);

  useEffect(() => {
    transitioning.current = true;
    if (view === "exterior") {
      if (cameraMode === "coach_focus" && selectedCoach) {
        goalPos.current.set(coachX + 14, 5.4, 15.5);
        goalTarget.current.set(coachX, 2.2, 0);
      } else {
        // Sweeping architectural 3/4 view framing the aerodynamic nose left of the spec card
        const totalCars = train.coaches.length + (train.locoModelUrl ? 1 : 0);
        const frontX = ((totalCars - 1) * 23.6) / 2;
        goalPos.current.set(frontX + 26, 8.5, 34);
        goalTarget.current.set(frontX * 0.45 + 6, 2.0, 0);
      }
      return;
    }

    // Interior camera presets
    if (cameraMode === "first_person" && focusedSeat) {
      const sideSign = focusedSeat.pos[2] >= 0 ? 1 : -1;
      const eyeX = focusedSeat.pos[0] + Math.cos(focusedSeat.rotY) * 0.08;
      const eyeY = Math.min(1.62, focusedSeat.pos[1] + 1.18);
      const eyeZ = focusedSeat.pos[2];
      goalPos.current.set(eyeX, eyeY, eyeZ);
      // Look naturally toward the adjacent panoramic window & forward
      goalTarget.current.set(
        focusedSeat.pos[0] + Math.cos(focusedSeat.rotY) * 2.2,
        eyeY - 0.05,
        sideSign * 1.55
      );
      return;
    }

    if (cameraMode === "seat_inspection" && focusedSeat) {
      goalPos.current.set(focusedSeat.cam[0], focusedSeat.cam[1], focusedSeat.cam[2]);
      goalTarget.current.set(focusedSeat.lookAt[0], focusedSeat.lookAt[1], focusedSeat.lookAt[2]);
      return;
    }

    // Interior overview looking down the coach aisle
    goalPos.current.set(-8.1, 1.72, 0.14);
    goalTarget.current.set(2.8, 1.02, 0.0);
  }, [view, cameraMode, coachX, focusedSeat, selectedCoach, train, resetSignal]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (transitioning.current) {
      const step = 1 - Math.exp(-5.2 * Math.min(delta, 0.05));
      camera.position.lerp(goalPos.current, step);
      controls.target.lerp(goalTarget.current, step);
      if (
        camera.position.distanceTo(goalPos.current) < 0.05 &&
        controls.target.distanceTo(goalTarget.current) < 0.05
      ) {
        transitioning.current = false;
      }
    }

    // Interior wall/ceiling collision clamp so camera never clips outside the coach shell
    if (view === "interior") {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.55, 8.55);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.65, 2.22);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -1.36, 1.36);
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      onStart={() => {
        transitioning.current = false;
      }}
      minDistance={view === "interior" ? 0.35 : 8}
      maxDistance={view === "interior" ? 11.5 : 155}
      maxPolarAngle={view === "interior" ? Math.PI * 0.68 : Math.PI * 0.56}
      minPolarAngle={view === "interior" ? Math.PI * 0.20 : 0.08}
    />
  );
}

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function checkWebglSupported(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function RailwayCanvas({
  train,
  view,
  cameraMode,
  quality,
  selectedCoach,
  seats,
  selectedSeatIds,
  focusedSeat,
  windowMoving,
  resetSignal,
  onSelectCoach,
  onSelectSeat,
}: RailwayCanvasProps) {
  const [webglOk, setWebglOk] = useState(true);
  const q = QUALITY_CONFIG[quality];

  useEffect(() => {
    setWebglOk(checkWebglSupported());
  }, []);

  const fallback = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#f6f6f3] p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-[#e3e2dc] bg-white p-6 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-[#84847c]">
          Interactive 2D Fallback
        </p>
        <h3 className="mt-1 text-lg font-semibold text-[#141413]">
          {selectedCoach ? `${selectedCoach.coachCode} · ${selectedCoach.configName}` : train.name}
        </h3>
        <p className="mt-1 text-sm text-[#5a5a55]">
          WebGL is unavailable on this browser. You can still inspect and reserve exact seats below.
        </p>
        <div className="mt-4">
          <FallbackSeatChart
            seats={seats}
            selectedSeatIds={selectedSeatIds}
            onSelectSeat={onSelectSeat}
          />
        </div>
      </div>
    </div>
  );

  if (!webglOk) return fallback;

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <div className="relative h-full w-full">
        <Canvas
          key={view === "exterior" ? "scene-exterior" : `scene-interior-${selectedCoach?.id || "default"}`}
          shadows={q.shadows}
          dpr={q.dpr}
          camera={{ fov: view === "interior" ? 56 : 38, near: 0.1, far: 400, position: [42, 11, 32] }}
          gl={{
            antialias: q.antialias,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
            powerPreference: "high-performance",
          }}
        >
          {/* Balanced natural daylight lighting */}
          <ambientLight intensity={view === "interior" ? 0.85 : 0.65} color="#f8f9fb" />
          <hemisphereLight args={["#e8f1fb", "#8f8b80", view === "interior" ? 0.7 : 0.85]} />
          <directionalLight
            position={[28, 36, 24]}
            intensity={view === "interior" ? 1.15 : 2.1}
            color="#fff7ea"
            castShadow={q.shadows}
            shadow-mapSize={[q.shadowSize, q.shadowSize]}
            shadow-camera-left={-65}
            shadow-camera-right={65}
            shadow-camera-top={30}
            shadow-camera-bottom={-30}
            shadow-bias={-0.0005}
          />
          {view === "interior" && (
            <>
              <pointLight position={[-4.5, 2.25, 0]} intensity={1.8} distance={10} color="#fff6e6" />
              <pointLight position={[0, 2.25, 0]} intensity={1.8} distance={10} color="#fff6e6" />
              <pointLight position={[4.5, 2.25, 0]} intensity={1.8} distance={10} color="#fff6e6" />
            </>
          )}

          {/* Zero-network procedural studio environment reflections */}
          <Environment resolution={256} frames={1}>
            <Lightformer
              form="ring"
              intensity={1.5}
              color="#eef4fb"
              scale={18}
              position={[0, 12, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.2}
              color="#fff6e8"
              scale={[24, 6, 1]}
              position={[16, 6, 16]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={0.7}
              color="#dbe5f0"
              scale={[24, 6, 1]}
              position={[-16, 5, -16]}
              target={[0, 0, 0]}
            />
          </Environment>

          <CameraRig
            view={view}
            cameraMode={cameraMode}
            train={train}
            selectedCoach={selectedCoach}
            focusedSeat={focusedSeat}
            resetSignal={resetSignal}
          />

          <Suspense
            fallback={null}
          >
            {view === "exterior" ? (
              <TrainExteriorScene
                train={train}
                selectedCoachId={selectedCoach?.id || null}
                onSelectCoach={onSelectCoach}
              />
            ) : (
              <CoachInteriorScene
                coachClass={selectedCoach?.travelClass || "CC"}
                configCode={selectedCoach?.configCode || "VB_CC"}
                seats={seats}
                selectedSeatIds={selectedSeatIds}
                focusedSeatId={focusedSeat?.seatId || null}
                sceneryProfile={train.sceneryProfile}
                windowMoving={windowMoving}
                onSelectSeat={onSelectSeat}
              />
            )}
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
