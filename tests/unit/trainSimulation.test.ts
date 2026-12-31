import { describe, expect, it } from "vitest";
import {
  TRAIN_PHYSICS,
  createInitialSimState,
  resetSimState,
  sampleCoachSuspension,
  stepTrainPhysics,
} from "@/three/trainSimulation";

describe("Vande Bharat Train Physics & Animation Controller", () => {
  it("synchronizes wheel rotation strictly to distance travelled (theta = s / R)", () => {
    const state = createInitialSimState();
    for (let i = 0; i < 120; i++) {
      stepTrainPhysics(state, 1 / 60);
    }
    expect(state.totalDistanceM).toBeGreaterThan(10);
    expect(state.wheelAngleRad).toBeCloseTo(
      state.totalDistanceM / TRAIN_PHYSICS.WHEEL_RADIUS_M,
      6
    );
  });

  it("freezes position, speed, wheel rotation, and time when paused", () => {
    const state = createInitialSimState();
    stepTrainPhysics(state, 0.05);
    state.paused = true;

    const snap = { ...state };
    const deltaMoved = stepTrainPhysics(state, 0.05);
    expect(deltaMoved).toBe(0);
    expect(state.headX).toBe(snap.headX);
    expect(state.wheelAngleRad).toBe(snap.wheelAngleRad);
    expect(state.simTime).toBe(snap.simTime);
    expect(state.speedMps).toBe(snap.speedMps);
  });

  it("smoothly accelerates from rest to cruise speed and resets cleanly on restart", () => {
    const state = createInitialSimState();
    resetSimState(state);
    expect(state.speedMps).toBe(0);
    expect(state.headX).toBe(TRAIN_PHYSICS.INITIAL_HEAD_X);
    expect(state.wheelAngleRad).toBe(0);

    for (let i = 0; i < 60; i++) {
      stepTrainPhysics(state, 0.05);
    }
    expect(state.speedMps).toBeGreaterThan(5);
    expect(state.speedMps).toBeLessThanOrEqual(TRAIN_PHYSICS.CRUISE_SPEED_MPS + 0.01);
  });

  it("clamps suspension displacement to subtle realistic bounds", () => {
    const s = sampleCoachSuspension(0, TRAIN_PHYSICS.CRUISE_SPEED_MPS, 1.2, 0);
    expect(Math.abs(s.heaveY)).toBeLessThan(0.05);
    expect(Math.abs(s.rollRad)).toBeLessThan(0.01);
    expect(Math.abs(s.pitchRad)).toBeLessThan(0.01);
  });
});
