"use client";

import * as THREE from "three";

/**
 * Physical constants matching the real Vande Bharat Express (Train 18)
 * and our exported Blender GLB assets (metric units, 1 unit = 1.0 m).
 */
export const TRAIN_PHYSICS = {
  WHEEL_RADIUS_M: 0.476, // 952 mm wheel diameter in Blender GLB
  COACH_PITCH_M: 23.6, // Exact center-to-center spacing matching gangways
  CAR_COUNT: 4, // Front DTC + 2 Intermediate Coaches + Rear DTC
  RAIL_JOINT_SPACING_M: 26.0, // Subtle joint micro-impulse matching viaduct expansion joints
  TRACK_START_X: -140,
  TRACK_END_X: 165,
  // Lead nose starts visibly framed over the steel arch spans immediately
  INITIAL_HEAD_X: 28.0,
  LOOP_ENTER_X: -48.0,
  LOOP_EXIT_X: 112.0,
  // Realistic cinematic cruising speed (m/s) — ~65 km/h visual drone feel
  CRUISE_SPEED_MPS: 18.0,
  ACCEL_MPS2: 2.6,
  DECEL_MPS2: 3.4,
  SLOW_ZONE_START_X: 84.0,
} as const;

export interface TrainSimState {
  /** World distance travelled by head coach along track (meters) */
  headX: number;
  /** Cumulative distance travelled for zero-slip wheel rotation & rail joints */
  totalDistanceM: number;
  /** Instantaneous forward velocity (m/s) */
  speedMps: number;
  /** Elapsed simulation clock (seconds) — freezes completely on Pause */
  simTime: number;
  /** Physical wheel angle in radians: totalDistance / WHEEL_RADIUS */
  wheelAngleRad: number;
  /** Whether the train is currently running or paused */
  paused: boolean;
  /** Current track direction (+1 forward along +X) */
  phase: "accelerating" | "cruising" | "decelerating" | "stopped";
}

export function createInitialSimState(): TrainSimState {
  return {
    headX: TRAIN_PHYSICS.INITIAL_HEAD_X,
    totalDistanceM: 0,
    speedMps: 6.5, // Gentle rolling start so the train feels alive immediately
    simTime: 0,
    wheelAngleRad: 0,
    paused: false,
    phase: "accelerating",
  };
}

export function resetSimState(state: TrainSimState): void {
  state.headX = TRAIN_PHYSICS.INITIAL_HEAD_X;
  state.totalDistanceM = 0;
  state.speedMps = 0;
  state.simTime = 0;
  state.wheelAngleRad = 0;
  state.phase = "accelerating";
}

/**
 * Smooth Catmull-Rom track path running flush along the stationary viaduct rails
 * (Y = 0.0 is railhead top, Indian Broad Gauge centerline Z = 0.0).
 * Using a real curve lets every coach orient via tangent quaternion cleanly.
 */
export function buildViaductTrackCurve(): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  for (let x = TRAIN_PHYSICS.TRACK_START_X; x <= TRAIN_PHYSICS.TRACK_END_X; x += 25) {
    pts.push(new THREE.Vector3(x, 0, 0));
  }
  return new THREE.CatmullRomCurve3(pts, false, "centripetal");
}

/**
 * Single authoritative delta-time physics step synchronizing position, speed,
 * wheel rotation, suspension clock, and smooth loop entry/exit.
 */
export function stepTrainPhysics(state: TrainSimState, rawDelta: number): number {
  if (state.paused) return 0;

  // Clamp delta to protect against tab-switching spikes
  const dt = Math.min(Math.max(rawDelta, 0), 0.05);
  state.simTime += dt;

  // Target speed profile: smooth acceleration -> steady cruise -> gentle deceleration near exit
  let targetSpeed: number = TRAIN_PHYSICS.CRUISE_SPEED_MPS;
  if (state.headX > TRAIN_PHYSICS.SLOW_ZONE_START_X) {
    const remaining = Math.max(0, TRAIN_PHYSICS.LOOP_EXIT_X - state.headX);
    const span = TRAIN_PHYSICS.LOOP_EXIT_X - TRAIN_PHYSICS.SLOW_ZONE_START_X;
    targetSpeed = Math.max(4.0, TRAIN_PHYSICS.CRUISE_SPEED_MPS * (remaining / span));
    state.phase = "decelerating";
  } else if (state.speedMps < TRAIN_PHYSICS.CRUISE_SPEED_MPS - 0.35) {
    state.phase = "accelerating";
  } else {
    state.phase = "cruising";
  }

  // Smooth velocity integration with realistic heavy-rail inertia
  const accelRate =
    targetSpeed > state.speedMps ? TRAIN_PHYSICS.ACCEL_MPS2 : TRAIN_PHYSICS.DECEL_MPS2;
  const speedDiff = targetSpeed - state.speedMps;
  const maxStep = accelRate * dt;
  state.speedMps += THREE.MathUtils.clamp(speedDiff, -maxStep, maxStep);

  const distDelta = state.speedMps * dt;
  state.headX += distDelta;
  state.totalDistanceM += distDelta;

  // Exact rolling-without-slipping physics: theta = s / R
  state.wheelAngleRad = state.totalDistanceM / TRAIN_PHYSICS.WHEEL_RADIUS_M;

  // Seamless continuous loop when the rear coach clears the bridge deck
  if (state.headX > TRAIN_PHYSICS.LOOP_EXIT_X) {
    state.headX = TRAIN_PHYSICS.LOOP_ENTER_X;
    state.speedMps = 7.5;
    state.phase = "accelerating";
  }

  return distDelta;
}

/**
 * Computes realistic subtle primary/secondary suspension & rail-joint response
 * for a single coach without exaggerated shaking.
 */
export function sampleCoachSuspension(
  coachCenterX: number,
  speedMps: number,
  simTime: number,
  coachIndex: number
): { heaveY: number; pitchRad: number; rollRad: number } {
  const speedFactor = THREE.MathUtils.clamp(speedMps / TRAIN_PHYSICS.CRUISE_SPEED_MPS, 0, 1.15);
  if (speedFactor < 0.01) {
    return { heaveY: 0, pitchRad: 0, rollRad: 0 };
  }

  // Subtle joint pulse when bogie crosses each viaduct expansion joint
  const spacing = TRAIN_PHYSICS.RAIL_JOINT_SPACING_M;
  const frontBogieMod = Math.abs((((coachCenterX + 6.8) % spacing) + spacing) % spacing);
  const rearBogieMod = Math.abs((((coachCenterX - 6.8) % spacing) + spacing) % spacing);
  const frontBump = Math.exp(-frontBogieMod * frontBogieMod * 2.2);
  const rearBump = Math.exp(-rearBogieMod * rearBogieMod * 2.2);

  // Subtle breathing + rail-joint compression
  const heaveY =
    (Math.sin(simTime * 2.3 + coachIndex * 1.15) * 0.0085 -
      (frontBump + rearBump) * 0.011) *
    speedFactor;

  // Micro pitch rocking between front & rear bogies over expansion joints
  const pitchRad = (rearBump - frontBump) * 0.00095 * speedFactor;

  // Very gentle lateral roll oscillation
  const rollRad = Math.sin(simTime * 1.18 + coachIndex * 0.85) * 0.0021 * speedFactor;

  return { heaveY, pitchRad, rollRad };
}

/**
 * Collects all rotatable wheelset nodes (wheel, flange, hub, axle) inside a loaded
 * Blender coach GLB and ensures each rotates cleanly around its own local Z axle.
 */
export function collectWheelNodes(root: THREE.Object3D): THREE.Object3D[] {
  const wheels: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if (!obj.name) return;
    if (/(Wheel|Flange|Hub|Axle)_\d/i.test(obj.name) && !/AxleBox/i.test(obj.name)) {
      wheels.push(obj);
    }
  });
  return wheels;
}
