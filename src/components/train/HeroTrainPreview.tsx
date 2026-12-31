"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import * as THREE from "three";
import {
  LIGHTING_MOODS,
  ValleyCanyonEnvironment,
  type LightingMood,
} from "@/three/ProceduralNature";
import { upgradeTrainMaterials } from "@/three/materialUpgrader";
import {
  TRAIN_PHYSICS,
  buildViaductTrackCurve,
  collectWheelNodes,
  createInitialSimState,
  resetSimState,
  sampleCoachSuspension,
  stepTrainPhysics,
  type TrainSimState,
} from "@/three/trainSimulation";
import { cn } from "@/lib/utils";

type HeroCameraPreset = "hero" | "side_bridge" | "low_valley" | "aerial" | "nose";

/**
 * Relative camera offsets tracked smoothly against the moving train center / nose
 * so every camera preset feels like a genuine cinematic drone shot following the train.
 */
const CAMERA_PRESETS: Record<
  HeroCameraPreset,
  {
    label: string;
    anchor: "consist_center" | "head_nose" | "bridge_side";
    offset: [number, number, number];
    targetOffset: [number, number, number];
  }
> = {
  hero: {
    label: "Cinematic",
    anchor: "consist_center",
    offset: [48, 8.2, 26],
    targetOffset: [8, -0.5, 0],
  },
  side_bridge: {
    label: "Steel Arch",
    anchor: "consist_center",
    offset: [2, -3.5, 52],
    targetOffset: [0, -3.8, 0],
  },
  low_valley: {
    label: "River Gorge",
    anchor: "consist_center",
    offset: [36, -11.8, 30],
    targetOffset: [4, -1.5, 0],
  },
  aerial: {
    label: "Aerial",
    anchor: "consist_center",
    offset: [38, 32, 38],
    targetOffset: [0, -2.0, 0],
  },
  nose: {
    label: "Front Nose",
    anchor: "head_nose",
    offset: [24, 3.0, 6.2],
    targetOffset: [-6, 1.9, 0],
  },
};

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const UP_VEC = new THREE.Vector3(0, 1, 0);
const FORWARD_X = new THREE.Vector3(1, 0, 0);

interface CoachRigHandle {
  groupRef: React.RefObject<THREE.Group | null>;
  scene: THREE.Group;
  wheels: Array<{ obj: THREE.Object3D; baseQuat: THREE.Quaternion }>;
  rotated180: boolean;
  offsetFromHead: number;
}

function TrainSimulationRig({
  simRef,
  preset,
  resetSignal,
  night,
  onHudUpdate,
}: {
  simRef: React.MutableRefObject<TrainSimState>;
  preset: HeroCameraPreset;
  resetSignal: number;
  night: boolean;
  onHudUpdate: (kmph: number) => void;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const dtc = useGLTF("/models/trains/vande_bharat_dtc.glb");
  const coach = useGLTF("/models/trains/vande_bharat_coach.glb");

  const trackCurve = useMemo(() => buildViaductTrackCurve(), []);
  const trackLength = useMemo(() => trackCurve.getLength(), [trackCurve]);

  const g0 = useRef<THREE.Group | null>(null);
  const g1 = useRef<THREE.Group | null>(null);
  const g2 = useRef<THREE.Group | null>(null);
  const g3 = useRef<THREE.Group | null>(null);
  const beamRef = useRef<THREE.Group | null>(null);

  // Scratch vectors to prevent GC allocations inside 60 FPS useFrame
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTan = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpSpinQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpGoalCam = useMemo(() => new THREE.Vector3(), []);
  const tmpGoalTarget = useMemo(() => new THREE.Vector3(), []);
  const userOrbiting = useRef(false);
  const prevPreset = useRef<HeroCameraPreset>(preset);
  const prevReset = useRef(resetSignal);
  const lastHudTime = useRef(0);
  const lastAnchorX = useRef(simRef.current.headX - TRAIN_PHYSICS.COACH_PITCH_M * 1.5);

  const coaches = useMemo<CoachRigHandle[]>(() => {
    const specs: Array<{ src: THREE.Group; offset: number; rotated180: boolean; ref: React.RefObject<THREE.Group | null> }> = [
      { src: dtc.scene, offset: 0, rotated180: false, ref: g0 },
      { src: coach.scene, offset: -TRAIN_PHYSICS.COACH_PITCH_M, rotated180: false, ref: g1 },
      { src: coach.scene, offset: -TRAIN_PHYSICS.COACH_PITCH_M * 2, rotated180: false, ref: g2 },
      { src: dtc.scene, offset: -TRAIN_PHYSICS.COACH_PITCH_M * 3, rotated180: true, ref: g3 },
    ];
    return specs.map((sp) => {
      const cloned = sp.src.clone(true);
      upgradeTrainMaterials(cloned);
      const wheelNodes = collectWheelNodes(cloned).map((obj) => ({
        obj,
        baseQuat: obj.quaternion.clone(),
      }));
      return {
        groupRef: sp.ref,
        scene: cloned,
        wheels: wheelNodes,
        rotated180: sp.rotated180,
        offsetFromHead: sp.offset,
      };
    });
  }, [dtc.scene, coach.scene]);

  // Snap camera & reset HUD timer immediately on preset switch or restart
  useEffect(() => {
    if (prevPreset.current !== preset || prevReset.current !== resetSignal) {
      userOrbiting.current = false;
      if (prevReset.current !== resetSignal) {
        lastHudTime.current = -1;
        lastAnchorX.current = simRef.current.headX - TRAIN_PHYSICS.COACH_PITCH_M * 1.5;
      }
      prevPreset.current = preset;
      prevReset.current = resetSignal;
    }
  }, [preset, resetSignal, simRef]);

  // Helper converting world X along straight viaduct into normalized curve u in [0..1]
  const sampleTrackAtX = (worldX: number) => {
    const clampedX = THREE.MathUtils.clamp(
      worldX,
      TRAIN_PHYSICS.TRACK_START_X,
      TRAIN_PHYSICS.TRACK_END_X
    );
    const u = (clampedX - TRAIN_PHYSICS.TRACK_START_X) / trackLength;
    trackCurve.getPointAt(THREE.MathUtils.clamp(u, 0, 1), tmpPos);
    trackCurve.getTangentAt(THREE.MathUtils.clamp(u, 0, 1), tmpTan);
    tmpPos.x = worldX; // Keep exact spacing off-curve during loop entry/exit
  };

  useFrame((_, rawDelta) => {
    const state = simRef.current;

    // 1. Single authoritative physics step (delta-time based, freezes when paused)
    stepTrainPhysics(state, rawDelta);

    // 2. Position each coach along the track spline + synchronized wheel rotation + suspension
    for (let i = 0; i < coaches.length; i++) {
      const rig = coaches[i];
      const grp = rig.groupRef.current;
      if (!grp) continue;

      const cx = state.headX + rig.offsetFromHead;
      sampleTrackAtX(cx);

      // Align coach to track tangent via quaternion (ready for curved routes)
      tmpQuat.setFromUnitVectors(FORWARD_X, tmpTan.normalize());
      if (rig.rotated180) {
        tmpSpinQ.setFromAxisAngle(UP_VEC, Math.PI);
        tmpQuat.multiply(tmpSpinQ);
      }

      // Realistic subtle suspension & expansion-joint response
      const susp = sampleCoachSuspension(cx, state.speedMps, state.simTime, i);
      grp.position.set(tmpPos.x, tmpPos.y + susp.heaveY, tmpPos.z);
      grp.quaternion.copy(tmpQuat);
      grp.rotation.x += susp.rollRad;
      grp.rotation.z += rig.rotated180 ? -susp.pitchRad : susp.pitchRad;

      // Exact rolling-without-slipping wheel spin around each wheel's axle shaft
      const spinSign = rig.rotated180 ? 1 : -1;
      tmpSpinQ.setFromAxisAngle(Y_AXIS, spinSign * state.wheelAngleRad);
      for (let w = 0; w < rig.wheels.length; w++) {
        const wh = rig.wheels[w];
        wh.obj.quaternion.copy(wh.baseQuat).multiply(tmpSpinQ);
      }
    }

    // 3. Synchronize front headlight volumetric beam with lead DTC nose
    if (beamRef.current) {
      beamRef.current.position.set(state.headX + 23.6, 1.55, 0);
    }

    // 4. Smooth drone tracking camera following the moving train
    const cfg = CAMERA_PRESETS[preset];
    const anchorX =
      cfg.anchor === "head_nose"
        ? state.headX + 12.0
        : state.headX - TRAIN_PHYSICS.COACH_PITCH_M * 1.5;

    const deltaAnchorX = anchorX - lastAnchorX.current;
    lastAnchorX.current = anchorX;

    if (controlsRef.current) {
      if (!userOrbiting.current) {
        tmpGoalTarget.set(
          anchorX + cfg.targetOffset[0],
          cfg.targetOffset[1],
          cfg.targetOffset[2]
        );
        tmpGoalCam.set(anchorX + cfg.offset[0], cfg.offset[1], cfg.offset[2]);

        const dtCam = Math.min(rawDelta, 0.05);
        const lerpK = state.paused ? 1 - Math.exp(-5.0 * dtCam) : 1 - Math.exp(-3.4 * dtCam);
        camera.position.lerp(tmpGoalCam, lerpK);
        controlsRef.current.target.lerp(tmpGoalTarget, lerpK);
      } else if (!state.paused && Math.abs(deltaAnchorX) < 40) {
        // Carry the user's custom orbit angle along smoothly with the moving train!
        camera.position.x += deltaAnchorX;
        controlsRef.current.target.x += deltaAnchorX;
      }
      controlsRef.current.update();
    }

    // 5. Throttled HUD speed readout update (max ~4 Hz, zero render thrashing)
    if (state.simTime < lastHudTime.current || state.simTime - lastHudTime.current > 0.2 || state.paused) {
      lastHudTime.current = state.simTime;
      onHudUpdate(Math.round(state.speedMps * 3.6));
    }
  });

  return (
    <>
      <group>
        {coaches.map((rig, idx) => (
          <group key={idx} ref={rig.groupRef}>
            <primitive object={rig.scene} />
          </group>
        ))}

        {/* Smooth volumetric headlight beam rigidly coupled to the moving nose */}
        <group ref={beamRef} position={[TRAIN_PHYSICS.INITIAL_HEAD_X + 23.6, 1.55, 0]}>
          <mesh rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[night ? 3.2 : 2.0, night ? 34 : 22, 32, 1, true]} />
            <meshBasicMaterial
              color="#fff3cf"
              transparent
              opacity={night ? 0.14 : 0.04}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {night && (
            <pointLight position={[-11, 0.1, 0]} intensity={18} distance={46} color="#fff2cc" />
          )}
        </group>
      </group>

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.06}
        enableZoom
        enablePan
        minDistance={9}
        maxDistance={135}
        maxPolarAngle={Math.PI * 0.65}
        onStart={() => {
          userOrbiting.current = true;
        }}
      />
    </>
  );
}

export function HeroTrainPreview() {
  const [preset, setPreset] = useState<HeroCameraPreset>("hero");
  const [mood, setMood] = useState<LightingMood>("golden_hour");
  const [paused, setPaused] = useState(false);
  const [speedKmph, setSpeedKmph] = useState(23);
  const [resetSignal, setResetSignal] = useState(0);
  const simRef = useRef<TrainSimState>(createInitialSimState());
  const m = LIGHTING_MOODS[mood];

  // Respect prefers-reduced-motion accessibility setting cleanly
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      simRef.current.paused = true;
      setPaused(true);
    }
  }, []);

  // Keep simulation ref synced when user toggles Pause/Resume
  useEffect(() => {
    simRef.current.paused = paused;
  }, [paused]);

  const handleRestart = () => {
    resetSimState(simRef.current);
    simRef.current.paused = false;
    setPaused(false);
    setSpeedKmph(0);
    setResetSignal((n) => n + 1);
  };

  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-3xl border border-[#d6d4cc] bg-[#1e2c3a] shadow-[0_24px_64px_rgba(20,30,40,0.18)] sm:h-[540px]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [42, 8.2, 26], fov: 35, near: 0.2, far: 460 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: mood === "night" ? 1.15 : 1.04,
        }}
      >
        <ambientLight intensity={m.ambient} color={m.sunColor} />
        <hemisphereLight args={[m.hemiSky, m.hemiGround, mood === "night" ? 0.45 : 0.92]} />
        <directionalLight
          position={m.sunPos}
          intensity={m.sunIntensity}
          color={m.sunColor}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-110}
          shadow-camera-right={110}
          shadow-camera-top={52}
          shadow-camera-bottom={-40}
          shadow-bias={-0.0004}
        />

        <Environment resolution={256} frames={1}>
          <Lightformer
            form="ring"
            intensity={mood === "night" ? 0.6 : 1.9}
            color={m.sunColor}
            scale={24}
            position={[24, 16, -24]}
          />
          <Lightformer
            form="rect"
            intensity={mood === "night" ? 0.35 : 1.2}
            color={m.hemiSky}
            scale={[40, 12, 1]}
            position={[0, 10, 26]}
            target={[0, 0, 0]}
          />
        </Environment>

        <Suspense fallback={null}>
          <ValleyCanyonEnvironment moving={!paused} mood={mood} />
          <TrainSimulationRig
            simRef={simRef}
            preset={preset}
            resetSignal={resetSignal}
            night={mood === "night"}
            onHudUpdate={setSpeedKmph}
          />
        </Suspense>
      </Canvas>

      {/* Top bar: status badge with live km/h + lighting condition switcher + explore CTA */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0f1720]/75 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md tabular-nums">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              paused ? "bg-amber-400" : "bg-emerald-400 animate-pulse"
            )}
          />
          Vande Bharat 22436 · {paused ? "Paused" : `${speedKmph} km/h`}
        </span>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden items-center gap-0.5 rounded-full border border-white/20 bg-[#0f1720]/75 p-1 backdrop-blur-md sm:flex">
            {(Object.keys(LIGHTING_MOODS) as LightingMood[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setMood(key)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[10px] font-medium transition",
                  mood === key
                    ? "bg-white text-[#141413]"
                    : "text-white/75 hover:bg-white/15 hover:text-white"
                )}
              >
                {LIGHTING_MOODS[key].label}
              </button>
            ))}
          </div>

          <Link
            href="/explore/22436"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#141413] shadow-md transition hover:bg-[#f6f6f3]"
          >
            Board &amp; Explore 3D <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Bottom floating camera & playback controls */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/20 bg-[#0f1720]/76 p-1 backdrop-blur-md">
          {(Object.keys(CAMERA_PRESETS) as HeroCameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-medium transition",
                preset === key
                  ? "bg-white text-[#141413] shadow-xs"
                  : "text-white/80 hover:bg-white/15 hover:text-white"
              )}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/20 bg-[#0f1720]/76 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-white transition hover:bg-white/15"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            title="Restart train from beginning of bridge"
            aria-label="Restart train simulation"
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>
      </div>
    </div>
  );
}

useGLTF.preload("/models/trains/vande_bharat_dtc.glb");
useGLTF.preload("/models/trains/vande_bharat_coach.glb");
