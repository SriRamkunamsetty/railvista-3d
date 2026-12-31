"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  getBallastPBR,
  getBrushedMetalPBR,
  getConcretePBR,
  getFoliageCardTexture,
  getTerrainDetailPBR,
  getWaterRippleBumpMap,
  getWeatheredSteelPBR,
} from "./pbrTextures";

export type LightingMood = "golden_hour" | "daytime" | "cloudy" | "night";

export const LIGHTING_MOODS: Record<
  LightingMood,
  {
    label: string;
    zenith: string;
    horizon: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    ambient: number;
    hemiSky: string;
    hemiGround: string;
    fog: string;
    riverColor: string;
  }
> = {
  golden_hour: {
    label: "Golden Hour",
    zenith: "#356194",
    horizon: "#e8c8a2",
    sunColor: "#ffdca8",
    sunIntensity: 2.8,
    sunPos: [92, 42, -64],
    ambient: 0.42,
    hemiSky: "#f2d6b6",
    hemiGround: "#3c4632",
    fog: "#dec4a6",
    riverColor: "#23536b",
  },
  daytime: {
    label: "Daytime",
    zenith: "#306db3",
    horizon: "#cfe0ef",
    sunColor: "#fff8eb",
    sunIntensity: 2.9,
    sunPos: [65, 95, -45],
    ambient: 0.55,
    hemiSky: "#d7e8fa",
    hemiGround: "#4f5944",
    fog: "#c8d9e6",
    riverColor: "#246484",
  },
  cloudy: {
    label: "Cloudy",
    zenith: "#6f7d8b",
    horizon: "#c5ccd2",
    sunColor: "#e6ecf2",
    sunIntensity: 1.35,
    sunPos: [40, 82, 30],
    ambient: 0.72,
    hemiSky: "#c9d2da",
    hemiGround: "#4b5246",
    fog: "#bec6cc",
    riverColor: "#395566",
  },
  night: {
    label: "Night",
    zenith: "#0a1220",
    horizon: "#1c2c40",
    sunColor: "#a8c4e8",
    sunIntensity: 0.85,
    sunPos: [-55, 65, -48],
    ambient: 0.22,
    hemiSky: "#2a4160",
    hemiGround: "#12161c",
    fog: "#162232",
    riverColor: "#0e2230",
  },
};

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function CinematicSky({
  zenithColor = "#356194",
  horizonColor = "#e8c8a2",
  sunColor = "#ffdca8",
  sunDirection = [0.68, 0.22, -0.70] as [number, number, number],
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: new THREE.Color(zenithColor) },
          uHorizon: { value: new THREE.Color(horizonColor) },
          uSunColor: { value: new THREE.Color(sunColor) },
          uSunDir: { value: new THREE.Vector3(...sunDirection).normalize() },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uHorizon;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float horizonBand = pow(1.0 - max(dir.y, 0.0), 3.4);
            vec3 sky = mix(uZenith, uHorizon, horizonBand);
            float sunDot = max(dot(dir, uSunDir), 0.0);
            float halo = pow(sunDot, 16.0) * 0.36;
            float disc = smoothstep(0.997, 0.9994, sunDot) * 1.45;
            sky += uSunColor * (halo + disc);
            if (dir.y < 0.0) {
              sky = mix(uHorizon, uHorizon * 0.55, clamp(-dir.y * 3.5, 0.0, 1.0));
            }
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      }),
    [zenithColor, horizonColor, sunColor, sunDirection]
  );

  return (
    <mesh material={material}>
      <sphereGeometry args={[360, 32, 20]} />
    </mesh>
  );
}

/**
 * Photorealistic instanced botanical foliage trees using alpha-cutout multi-leaf cards
 * (crossed planes + textured bark trunks) instead of toy geometric cones or spheres!
 */
export function InstancedForest({
  positions,
  windActive = true,
}: {
  positions: Array<{ x: number; y: number; z: number; scale: number; rot: number; tint: number }>;
  windActive?: boolean;
}) {
  const leafTex = useMemo(() => getFoliageCardTexture(), []);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const cardARef = useRef<THREE.InstancedMesh>(null);
  const cardBRef = useRef<THREE.InstancedMesh>(null);
  const cardCRef = useRef<THREE.InstancedMesh>(null);
  const foliageGroupRef = useRef<THREE.Group>(null);
  const windClock = useRef(0);

  useFrame((_, delta) => {
    if (!windActive || !foliageGroupRef.current) return;
    windClock.current += Math.min(delta, 0.05);
    // Very subtle natural valley breeze across tree crowns
    foliageGroupRef.current.rotation.z = Math.sin(windClock.current * 0.65) * 0.0045;
  });

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    positions.forEach((p, i) => {
      if (trunkRef.current) {
        dummy.position.set(p.x, p.y + 1.4 * p.scale, p.z);
        dummy.rotation.set(0, p.rot, (p.tint - 0.5) * 0.08);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);
      }

      color.setHSL(0.24 + p.tint * 0.07, 0.34, 0.56 + p.tint * 0.24);
      const crownY = p.y + 3.4 * p.scale;
      const crownS = 4.6 * p.scale;

      if (cardARef.current) {
        dummy.position.set(p.x, crownY, p.z);
        dummy.rotation.set(0.08, p.rot, 0);
        dummy.scale.set(crownS, crownS * 1.05, crownS);
        dummy.updateMatrix();
        cardARef.current.setMatrixAt(i, dummy.matrix);
        cardARef.current.setColorAt(i, color);
      }
      if (cardBRef.current) {
        dummy.position.set(p.x, crownY + 0.15 * p.scale, p.z);
        dummy.rotation.set(-0.08, p.rot + Math.PI / 3, 0.05);
        dummy.scale.set(crownS * 0.96, crownS * 1.02, crownS);
        dummy.updateMatrix();
        cardBRef.current.setMatrixAt(i, dummy.matrix);
        cardBRef.current.setColorAt(i, color);
      }
      if (cardCRef.current) {
        dummy.position.set(p.x, crownY - 0.1 * p.scale, p.z);
        dummy.rotation.set(0.06, p.rot + (2 * Math.PI) / 3, -0.05);
        dummy.scale.set(crownS * 0.98, crownS * 0.98, crownS);
        dummy.updateMatrix();
        cardCRef.current.setMatrixAt(i, dummy.matrix);
        cardCRef.current.setColorAt(i, color);
      }
    });

    for (const ref of [trunkRef, cardARef, cardBRef, cardCRef]) {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
      }
    }
  }, [positions]);

  if (positions.length === 0) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, positions.length]} castShadow>
        <cylinderGeometry args={[0.13, 0.24, 3.0, 6]} />
        <meshStandardMaterial color="#463527" roughness={0.96} />
      </instancedMesh>
      <group ref={foliageGroupRef}>
        {[cardARef, cardBRef, cardCRef].map((ref, idx) => (
          <instancedMesh key={idx} ref={ref} args={[undefined, undefined, positions.length]} castShadow receiveShadow>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={leafTex}
              alphaTest={0.42}
              side={THREE.DoubleSide}
              roughness={0.86}
              metalness={0.02}
            />
          </instancedMesh>
        ))}
      </group>
    </group>
  );
}

export function getCanyonHeight(x: number, z: number): number {
  const absZ = Math.abs(z);
  // Dramatic deep Himalayan/Ghat river gorge
  const canyonWall = Math.pow(Math.max(0, (absZ - 16) / 38), 1.52) * 28;
  const riverZ = Math.sin(x * 0.017) * 9;
  const distToRiver = Math.abs(z - riverZ);
  const riverCarve = Math.exp(-(distToRiver * distToRiver) / 180) * 5.8;
  const ridge1 = Math.sin(x * 0.024 + 0.5) * Math.cos(z * 0.028) * 8.0;
  const ridge2 = Math.sin(x * 0.056 - z * 0.044) * 3.6;
  const ridge3 = Math.cos(x * 0.13 + z * 0.11) * 1.3;
  const abutmentRise = Math.pow(Math.max(0, (Math.abs(x) - 86) / 56), 1.35) * 17.5;
  const h = -16.8 + canyonWall - riverCarve + ridge1 + ridge2 + ridge3 + abutmentRise;
  if (Math.abs(x) < 96 && absZ < 8.0) {
    return Math.min(h, -13.5);
  }
  return h;
}

/**
 * Helper to place a structural steel truss beam between two 3D points cleanly.
 */
function SteelStrut({
  from,
  to,
  thickness = 0.28,
  material,
}: {
  from: [number, number, number];
  to: [number, number, number];
  thickness?: number;
  material: THREE.Material;
}) {
  const { mid, len, quat } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const m = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.normalize()
    );
    return { mid: m, len: length, quat: q };
  }, [from, to]);

  return (
    <mesh position={mid} quaternion={quat} material={material} castShadow receiveShadow>
      <boxGeometry args={[thickness, len, thickness]} />
    </mesh>
  );
}

/**
 * Monumental Indian Railways Steel Arch & Deck-Truss Viaduct Bridge
 * (board-formed concrete piers + riveted dark steel box girders + diagonal X-bracing
 * + crushed granite ballast + worn railhead steel running rails!).
 */
function SteelArchViaductBridge() {
  const concretePbr = useMemo(() => getConcretePBR(2, 4), []);
  const deckConcretePbr = useMemo(() => getConcretePBR(16, 1), []);
  const steelPbr = useMemo(() => getWeatheredSteelPBR(6, 1), []);
  const ballastPbr = useMemo(() => getBallastPBR(42, 2), []);
  const brushed = useMemo(() => getBrushedMetalPBR(24, 1), []);

  const darkSteelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: steelPbr.map,
        bumpMap: steelPbr.bumpMap,
        bumpScale: 0.042,
        roughnessMap: steelPbr.roughnessMap,
        color: "#7f8b96",
        metalness: 0.72,
        roughness: 0.36,
        envMapIntensity: 1.9,
      }),
    [steelPbr]
  );

  const concretePierMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: concretePbr.map,
        bumpMap: concretePbr.bumpMap,
        bumpScale: 0.045,
        roughnessMap: concretePbr.roughnessMap,
        color: "#c2bbb0",
        roughness: 0.88,
        metalness: 0.04,
      }),
    [concretePbr]
  );

  // Build sweeping steel parabolic arch spans (Chenab/Konkan inspired)
  const archSpanCenters = [-54, 0, 54];
  const mainPiers = [-81, -27, 27, 81];

  const archData = useMemo(() => {
    const halfSpan = 26.2;
    const segments = 12;
    const crownY = -3.4; // Comfortably beneath steel deck truss at Y = -2.65
    const baseY = -17.0;
    const zSides = [-2.55, 2.55];

    const struts: Array<{ from: [number, number, number]; to: [number, number, number]; t: number }> = [];
    for (const cx of archSpanCenters) {
      for (const z of zSides) {
        const pts: Array<[number, number, number]> = [];
        for (let i = 0; i <= segments; i++) {
          const u = (i / segments) * 2 - 1; // -1..1
          const x = cx + u * halfSpan;
          const y = crownY - (crownY - baseY) * (u * u);
          pts.push([x, y, z]);
        }
        // Main curved arch rib chords (top + lower parallel chord for authentic box truss!)
        for (let i = 0; i < segments; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          struts.push({ from: p0, to: p1, t: 0.56 });
          struts.push({
            from: [p0[0], p0[1] - 1.35, z],
            to: [p1[0], p1[1] - 1.35, z],
            t: 0.48,
          });
          // Diagonal web lacing inside arch rib
          struts.push({ from: p0, to: [p1[0], p1[1] - 1.35, z], t: 0.24 });
          // Vertical spandrel column rising from arch rib straight up to deck bottom girder
          if (i > 0 && p0[1] < -3.6) {
            struts.push({ from: p0, to: [p0[0], -2.65, z], t: 0.34 });
            // Diagonal X-brace between spandrel columns
            if (i % 2 === 1 && p1[1] < -3.6) {
              struts.push({ from: p0, to: [p1[0], -2.65, z], t: 0.20 });
            }
          }
        }
      }
      // Transverse lateral bracing connecting left & right arch ribs
      for (let i = 2; i <= segments - 2; i += 2) {
        const u = (i / segments) * 2 - 1;
        const x = cx + u * halfSpan;
        const y = crownY - (crownY - baseY) * (u * u);
        struts.push({ from: [x, y, -2.55], to: [x, y, 2.55], t: 0.28 });
        if (y < -4.2) {
          struts.push({ from: [x, y - 0.6, -2.55], to: [x, -2.75, 2.55], t: 0.16 });
        }
      }
    }
    return struts;
  }, []);

  const sleepers = useMemo(() => {
    const arr: number[] = [];
    for (let x = -175; x <= 175; x += 0.78) arr.push(x);
    return arr;
  }, []);

  const portals = useMemo(() => {
    const arr: number[] = [];
    for (let x = -162; x <= 162; x += 27) arr.push(x);
    return arr;
  }, []);

  return (
    <group>
      {/* Heavy weathered concrete deck trough slab extending deep into both embankments */}
      <mesh position={[0, -0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[360, 0.88, 6.4]} />
        <meshStandardMaterial
          map={deckConcretePbr.map}
          bumpMap={deckConcretePbr.bumpMap}
          bumpScale={0.04}
          roughnessMap={deckConcretePbr.roughnessMap}
          color="#b9b3a8"
          roughness={0.86}
        />
      </mesh>

      {/* Twin continuous riveted steel deck I-girders beneath the slab */}
      {[-2.55, 2.55].map((gz) => (
        <group key={gz}>
          <mesh position={[0, -1.92, gz]} material={darkSteelMat} castShadow receiveShadow>
            <boxGeometry args={[360, 1.56, 0.56]} />
          </mesh>
          {/* Lower wide steel flange plate */}
          <mesh position={[0, -2.68, gz]} material={darkSteelMat}>
            <boxGeometry args={[360, 0.24, 0.96]} />
          </mesh>
        </group>
      ))}

      {/* Board-formed reinforced concrete main piers descending deep into river */}
      {mainPiers.map((px) => (
        <group key={px} position={[px, -10.8, 0]}>
          <mesh material={concretePierMat} castShadow receiveShadow>
            <boxGeometry args={[4.2, 18.8, 6.8]} />
          </mesh>
          {/* Pier cap cornice */}
          <mesh position={[0, 8.9, 0]} material={concretePierMat} castShadow>
            <boxGeometry args={[5.2, 1.1, 7.6]} />
          </mesh>
          {/* Submerged weathered foundation plinth */}
          <mesh position={[0, -7.8, 0]}>
            <boxGeometry args={[6.2, 3.8, 8.4]} />
            <meshStandardMaterial
              map={concretePbr.map}
              bumpMap={concretePbr.bumpMap}
              bumpScale={0.06}
              color="#757168"
              roughness={0.94}
            />
          </mesh>
        </group>
      ))}

      {/* Engineered steel arch ribs + spandrel columns + diagonal cross-bracing */}
      {archData.map((s, idx) => (
        <SteelStrut key={idx} from={s.from} to={s.to} thickness={s.t} material={darkSteelMat} />
      ))}

      {/* Crushed granite ballast track bed */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[360, 0.16, 4.0]} />
        <meshStandardMaterial
          map={ballastPbr.map}
          bumpMap={ballastPbr.bumpMap}
          bumpScale={0.065}
          roughnessMap={ballastPbr.roughnessMap}
          roughness={0.96}
        />
      </mesh>

      {/* Side steel inspection walkway & industrial safety handrail */}
      {[-3.12, 3.12].map((pz) => (
        <group key={pz}>
          <mesh position={[0, -0.12, pz]} material={darkSteelMat}>
            <boxGeometry args={[360, 0.24, 0.42]} />
          </mesh>
          <mesh position={[0, 0.92, pz]} material={darkSteelMat}>
            <boxGeometry args={[360, 0.06, 0.06]} />
          </mesh>
          <mesh position={[0, 0.46, pz]} material={darkSteelMat}>
            <boxGeometry args={[360, 0.04, 0.04]} />
          </mesh>
          {sleepers.filter((_, i) => i % 5 === 0).map((rx) => (
            <mesh key={rx} position={[rx, 0.46, pz]} material={darkSteelMat}>
              <boxGeometry args={[0.06, 0.96, 0.06]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Concrete PSC sleepers */}
      {sleepers.map((sx) => (
        <mesh key={sx} position={[sx, -0.10, 0]} receiveShadow>
          <boxGeometry args={[0.24, 0.08, 2.58]} />
          <meshStandardMaterial color="#8d8880" roughness={0.92} />
        </mesh>
      ))}

      {/* Dual broad-gauge rails: rusted steel web + bright worn running head */}
      {[-0.838, 0.838].map((rz) => (
        <group key={rz} position={[0, 0, rz]}>
          <mesh position={[0, -0.055, 0]}>
            <boxGeometry args={[360, 0.09, 0.11]} />
            <meshStandardMaterial color="#5c4234" metalness={0.72} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.006, 0]}>
            <boxGeometry args={[360, 0.022, 0.068]} />
            <meshStandardMaterial
              map={brushed.map}
              roughness={0.18}
              metalness={0.96}
              color="#d4dae0"
            />
          </mesh>
        </group>
      ))}

      {/* Overhead 25kV electrification steel portals + ceramic insulators + catenary wires */}
      {portals.map((mx) => (
        <group key={mx} position={[mx, 0, 0]}>
          {[-2.92, 2.92].map((mz) => (
            <mesh key={mz} position={[0, 3.7, mz]} material={darkSteelMat} castShadow>
              <boxGeometry args={[0.20, 7.8, 0.20]} />
            </mesh>
          ))}
          <mesh position={[0, 6.65, 0]} material={darkSteelMat} castShadow>
            <boxGeometry args={[0.18, 0.22, 6.1]} />
          </mesh>
          {/* Dropper & ceramic insulator */}
          <mesh position={[0, 6.08, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.36, 10]} />
            <meshStandardMaterial color="#7d4a34" roughness={0.28} metalness={0.1} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 5.42, 0]}>
        <boxGeometry args={[360, 0.024, 0.024]} />
        <meshStandardMaterial color="#2c3035" metalness={0.86} roughness={0.32} />
      </mesh>
      <mesh position={[0, 6.26, 0]}>
        <boxGeometry args={[360, 0.022, 0.022]} />
        <meshStandardMaterial color="#383c42" metalness={0.84} roughness={0.36} />
      </mesh>
    </group>
  );
}

export function ValleyCanyonEnvironment({
  moving = true,
  mood = "golden_hour",
}: {
  moving?: boolean;
  mood?: LightingMood;
}) {
  const m = LIGHTING_MOODS[mood];
  const terrainPbr = useMemo(() => getTerrainDetailPBR(22, 16), []);
  const waterBump = useMemo(() => getWaterRippleBumpMap(), []);
  const cloudsRef = useRef<THREE.Group>(null);
  const envClock = useRef(0);

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(360, 280, 128, 96);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getCanyonHeight(x, z);
      pos.setY(i, y);

      if (y < -17.2) {
        c.set("#7d6e58"); // Wet rocky riverbed
      } else if (y < -12.0) {
        c.set("#4c6139"); // Damp river moss/grass
      } else if (y < -1.5) {
        c.set("#3d5232"); // Dense forest hillside
      } else if (y < 9.0) {
        c.set("#6b6658"); // Exposed weathered granite & scrub
      } else if (y < 19.0) {
        c.set("#73706a"); // Mountain rock cliff
      } else {
        c.set("#8f949a"); // High alpine misty ridge
      }
      const jitter = Math.sin(x * 0.37 + z * 0.43) * 0.04;
      c.offsetHSL(0, jitter * 0.4, jitter);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Keep trees cleanly on the valley canyon walls — NEVER blocking the hero bridge sightlines!
  const treePositions = useMemo(() => {
    const rng = mulberry32(42077);
    const list: Array<{ x: number; y: number; z: number; scale: number; rot: number; tint: number }> = [];
    for (let i = 0; i < 420; i++) {
      const x = (rng() - 0.5) * 280;
      const z = (rng() - 0.5) * 210;
      // Wide unobstructed view corridor around bridge & river foreground
      if (Math.abs(z) < 28 && Math.abs(x) < 115) continue;
      if (z > 0 && z < 44 && Math.abs(x) < 65) continue;
      const y = getCanyonHeight(x, z);
      if (y < -16.0 || y > 13.5) continue;
      list.push({
        x,
        y,
        z,
        scale: 0.78 + rng() * 1.05,
        rot: rng() * Math.PI * 2,
        tint: rng(),
      });
    }
    return list;
  }, []);

  const clouds = useMemo(() => {
    const rng = mulberry32(8831);
    return Array.from({ length: 14 }, (_, i) => ({
      x: (rng() - 0.5) * 280,
      y: 38 + rng() * 26,
      z: -100 + (i % 2 === 0 ? -rng() * 60 : rng() * 70),
      scale: 9 + rng() * 16,
    }));
  }, []);

  useFrame((_, delta) => {
    if (!moving) return;
    const d = Math.min(delta, 0.05);
    envClock.current += d;
    waterBump.offset.x += d * 0.095;
    waterBump.offset.y += d * 0.018;
    if (cloudsRef.current) {
      cloudsRef.current.position.x = ((envClock.current * 0.85) % 240) - 120;
    }
  });

  const sunLen = Math.hypot(...m.sunPos);
  const sunDir: [number, number, number] = [m.sunPos[0] / sunLen, m.sunPos[1] / sunLen, m.sunPos[2] / sunLen];

  return (
    <group>
      <CinematicSky
        zenithColor={m.zenith}
        horizonColor={m.horizon}
        sunColor={m.sunColor}
        sunDirection={sunDir}
      />
      <fog attach="fog" args={[m.fog, 72, 290]} />

      {/* Textured rocky & forested canyon terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={terrainPbr.map}
          bumpMap={terrainPbr.bumpMap}
          bumpScale={0.28}
          roughnessMap={terrainPbr.roughnessMap}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      {/* Photorealistic alpha-leaf forest belt on flanking slopes */}
      <InstancedForest positions={treePositions} windActive={moving} />

      {/* Animated sparkling river with deep wave normal bump map & sky reflections */}
      <mesh position={[0, -16.8, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[360, 280]} />
        <meshPhysicalMaterial
          color={mood === "golden_hour" ? "#1b4d63" : m.riverColor}
          bumpMap={waterBump}
          bumpScale={0.28}
          roughness={0.06}
          metalness={0.32}
          reflectivity={1.0}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
          envMapIntensity={2.6}
        />
      </mesh>

      {/* Soft distant atmospheric cloud banks */}
      {mood !== "night" && (
        <group ref={cloudsRef}>
          {clouds.map((cl, i) => (
            <group key={i} position={[cl.x, cl.y, cl.z]} scale={[cl.scale * 2.2, cl.scale * 0.34, cl.scale]}>
              <mesh>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial
                  color={mood === "cloudy" ? "#cbd2d9" : "#f6eee2"}
                  roughness={1}
                  transparent
                  opacity={mood === "cloudy" ? 0.72 : 0.42}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Monumental Weathered Steel Arch Deck-Truss Viaduct */}
      <SteelArchViaductBridge />
    </group>
  );
}
