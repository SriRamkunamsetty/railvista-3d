"use client";

import * as THREE from "three";

export interface PBRSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const cache = new Map<string, PBRSet | THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic fast hash noise in [0..1] */
function hash2(x: number, y: number, seed = 1337): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Board-formed architectural concrete with formwork seams, aggregate pitting,
 * and subtle vertical rain weathering streaks (for viaduct piers & deck slabs).
 */
export function getConcretePBR(repeatX = 4, repeatY = 2): PBRSet {
  const key = `concrete-${repeatX}-${repeatY}`;
  if (cache.has(key)) return cache.get(key) as PBRSet;

  const S = 512;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  ctxC.fillStyle = "#a8a39b";
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#dadada";
  ctxR.fillRect(0, 0, S, S);

  // Fine mineral grain & aggregate variation
  for (let i = 0; i < 16000; i++) {
    const x = Math.floor(hash2(i, 1, 11) * S);
    const y = Math.floor(hash2(i, 2, 17) * S);
    const v = 135 + Math.floor(hash2(x, y, 23) * 55);
    const warm = Math.floor(hash2(x, y, 31) * 14) - 7;
    ctxC.fillStyle = `rgb(${v + warm}, ${v + warm * 0.6}, ${v - 4})`;
    const sz = hash2(i, 3, 7) > 0.85 ? 3 : 2;
    ctxC.fillRect(x, y, sz, sz);

    const bv = 90 + Math.floor(hash2(x, y, 41) * 90);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, sz, sz);
  }

  // Vertical shuttering / formwork panel seams + rain streaks
  for (let px = 0; px < S; px += 128) {
    ctxC.fillStyle = "rgba(62,58,52,0.38)";
    ctxC.fillRect(px, 0, 2, S);
    ctxB.fillStyle = "rgba(35,35,35,0.65)";
    ctxB.fillRect(px, 0, 2, S);
    // Tie-rod holes
    for (let py = 64; py < S; py += 128) {
      ctxC.fillStyle = "rgba(50,48,44,0.65)";
      ctxC.beginPath();
      ctxC.arc(px + 64, py, 3.2, 0, Math.PI * 2);
      ctxC.fill();
      ctxB.fillStyle = "rgba(18,18,18,0.85)";
      ctxB.beginPath();
      ctxB.arc(px + 64, py, 3.5, 0, Math.PI * 2);
      ctxB.fill();
    }
  }
  for (let py = 0; py < S; py += 128) {
    ctxC.fillStyle = "rgba(60,57,51,0.28)";
    ctxC.fillRect(0, py, S, 2);
  }

  // Subtle vertical rain stains & lower damp darkening
  for (let i = 0; i < 65; i++) {
    const sx = hash2(i, 5, 53) * S;
    const sw = 4 + hash2(i, 6, 59) * 18;
    const sh = 60 + hash2(i, 7, 61) * 320;
    const grad = ctxC.createLinearGradient(sx, 0, sx, sh);
    grad.addColorStop(0, "rgba(72,68,60,0.16)");
    grad.addColorStop(1, "rgba(72,68,60,0)");
    ctxC.fillStyle = grad;
    ctxC.fillRect(sx, 0, sw, sh);

    ctxR.fillStyle = "rgba(165,165,165,0.22)";
    ctxR.fillRect(sx, 0, sw, sh * 0.7);
  }

  const out: PBRSet = {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBmp, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRgh, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Weathered riveted structural bridge steel with subtle oxide patina & matte oil grime.
 */
export function getWeatheredSteelPBR(repeatX = 4, repeatY = 1): PBRSet {
  const key = `steel-${repeatX}-${repeatY}`;
  if (cache.has(key)) return cache.get(key) as PBRSet;

  const S = 512;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  ctxC.fillStyle = "#3f464e";
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#7a7a7a";
  ctxR.fillRect(0, 0, S, S);

  // Brushed directional steel streaks
  for (let i = 0; i < 1800; i++) {
    const x = hash2(i, 1, 71) * S;
    const y = hash2(i, 2, 73) * S;
    const len = 24 + hash2(i, 3, 79) * 120;
    const v = 54 + Math.floor(hash2(i, 4, 83) * 28);
    ctxC.fillStyle = `rgba(${v}, ${v + 5}, ${v + 10}, 0.35)`;
    ctxC.fillRect(x, y, len, 1.5);
    const rv = 85 + Math.floor(hash2(i, 5, 89) * 65);
    ctxR.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    ctxR.fillRect(x, y, len, 2);
  }

  // Subtle warm iron-oxide weathering flecks near seams
  for (let i = 0; i < 650; i++) {
    const x = hash2(i, 8, 97) * S;
    const y = hash2(i, 9, 101) * S;
    const r = 1.5 + hash2(i, 10, 103) * 6;
    ctxC.fillStyle = "rgba(105,66,42,0.16)";
    ctxC.beginPath();
    ctxC.arc(x, y, r, 0, Math.PI * 2);
    ctxC.fill();
    ctxR.fillStyle = "rgba(215,215,215,0.28)";
    ctxR.beginPath();
    ctxR.arc(x, y, r, 0, Math.PI * 2);
    ctxR.fill();
  }

  // Rivet rows & plate seam
  ctxC.fillStyle = "rgba(22,26,30,0.6)";
  ctxC.fillRect(0, 255, S, 2);
  ctxB.fillStyle = "rgba(25,25,25,0.85)";
  ctxB.fillRect(0, 255, S, 2);
  for (let rx = 16; rx < S; rx += 32) {
    for (const ry of [244, 268]) {
      ctxB.fillStyle = "#e6e6e6";
      ctxB.beginPath();
      ctxB.arc(rx, ry, 4, 0, Math.PI * 2);
      ctxB.fill();
      ctxC.fillStyle = "#565f68";
      ctxC.beginPath();
      ctxC.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctxC.fill();
    }
  }

  const out: PBRSet = {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBmp, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRgh, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Fine directional brushed stainless steel / aluminium texture for train hardware.
 */
export function getBrushedMetalPBR(repeatX = 2, repeatY = 2): PBRSet {
  const key = `brushed-${repeatX}-${repeatY}`;
  if (cache.has(key)) return cache.get(key) as PBRSet;
  const S = 256;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  ctxC.fillStyle = "#b8bec4";
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#525252";
  ctxR.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const shade = 168 + Math.floor(hash2(1, y, 211) * 32);
    ctxC.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctxC.fillRect(0, y, S, 1);
    const b = 100 + Math.floor(hash2(2, y, 223) * 56);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(0, y, S, 1);
    const r = 64 + Math.floor(hash2(3, y, 227) * 50);
    ctxR.fillStyle = `rgb(${r},${r},${r})`;
    ctxR.fillRect(0, y, S, 1);
  }

  const out: PBRSet = {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBmp, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRgh, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Crushed granite railway ballast stones with rusty brake-dust mottling.
 */
export function getBallastPBR(repeatX = 32, repeatY = 2): PBRSet {
  const key = `ballast-${repeatX}-${repeatY}`;
  if (cache.has(key)) return cache.get(key) as PBRSet;
  const S = 512;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  ctxC.fillStyle = "#4d4740";
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#202020";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#ececec";
  ctxR.fillRect(0, 0, S, S);

  for (let i = 0; i < 4200; i++) {
    const x = hash2(i, 1, 307) * S;
    const y = hash2(i, 2, 311) * S;
    const rx = 3 + hash2(i, 3, 313) * 6;
    const ry = 2.5 + hash2(i, 4, 317) * 5;
    const rot = hash2(i, 5, 331) * Math.PI;
    const g = 78 + Math.floor(hash2(i, 6, 337) * 86);
    const rust = hash2(i, 7, 347) > 0.72 ? 22 : 0;

    ctxC.save();
    ctxC.translate(x, y);
    ctxC.rotate(rot);
    ctxC.fillStyle = `rgb(${g + rust}, ${g + Math.floor(rust * 0.4)}, ${g - 6})`;
    ctxC.beginPath();
    ctxC.moveTo(-rx, -ry * 0.4);
    ctxC.lineTo(0, -ry);
    ctxC.lineTo(rx, -ry * 0.2);
    ctxC.lineTo(rx * 0.7, ry);
    ctxC.lineTo(-rx * 0.8, ry * 0.8);
    ctxC.closePath();
    ctxC.fill();
    ctxC.restore();

    const bv = 135 + Math.floor(hash2(i, 8, 353) * 115);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.beginPath();
    ctxB.arc(x, y, (rx + ry) * 0.42, 0, Math.PI * 2);
    ctxB.fill();
  }

  const out: PBRSet = {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBmp, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRgh, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Rich natural mountain rock/grass micro-detail texture so terrain doesn't look plastic.
 */
export function getTerrainDetailPBR(repeatX = 18, repeatY = 14): PBRSet {
  const key = `terrain-${repeatX}-${repeatY}`;
  if (cache.has(key)) return cache.get(key) as PBRSet;
  const S = 512;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  ctxC.fillStyle = "#b8baaf";
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#eaeaea";
  ctxR.fillRect(0, 0, S, S);

  for (let i = 0; i < 12000; i++) {
    const x = hash2(i, 1, 401) * S;
    const y = hash2(i, 2, 409) * S;
    const sz = 2 + hash2(i, 3, 419) * 5;
    const v = 135 + Math.floor(hash2(i, 4, 421) * 90);
    ctxC.fillStyle = `rgb(${v},${v + 4},${v - 8})`;
    ctxC.fillRect(x, y, sz, sz);
    const bv = 60 + Math.floor(hash2(i, 5, 431) * 140);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, sz, sz);
  }

  const out: PBRSet = {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBmp, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRgh, repeatX, repeatY, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Woven Indian Railways textile upholstery texture for authentic close-up seat fabrics.
 */
export function getUpholsteryFabricPBR(baseHex = "#1f477a"): PBRSet {
  const key = `fabric-${baseHex}`;
  if (cache.has(key)) return cache.get(key) as PBRSet;
  const S = 256;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  ctxC.fillStyle = `rgb(${br},${bg},${bb})`;
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#e0e0e0";
  ctxR.fillRect(0, 0, S, S);

  // Fine woven twill pattern
  for (let y = 0; y < S; y += 4) {
    for (let x = 0; x < S; x += 4) {
      const parity = ((x + y) / 4) % 2 === 0;
      const delta = parity ? 12 : -10;
      ctxC.fillStyle = `rgb(${Math.min(255, Math.max(0, br + delta))},${Math.min(
        255,
        Math.max(0, bg + delta)
      )},${Math.min(255, Math.max(0, bb + delta))})`;
      ctxC.fillRect(x, y, 3, 2);
      ctxB.fillStyle = parity ? "#c8c8c8" : "#444444";
      ctxB.fillRect(x, y, 3, 2);
      ctxR.fillStyle = parity ? "#e8e8e8" : "#c4c4c4";
      ctxR.fillRect(x, y, 3, 2);
    }
  }

  // Subtle vertical stitching seam
  ctxC.fillStyle = "rgba(255,255,255,0.08)";
  ctxC.fillRect(126, 0, 2, S);

  const out: PBRSet = {
    map: finalizeTex(cCol, 2, 2, true),
    bumpMap: finalizeTex(cBmp, 2, 2, false),
    roughnessMap: finalizeTex(cRgh, 2, 2, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Speckled slate-grey terrazzo/anti-slip vinyl railway coach flooring.
 */
export function getTerrazzoFloorPBR(): PBRSet {
  const key = "terrazzo-floor";
  if (cache.has(key)) return cache.get(key) as PBRSet;
  const S = 512;
  const [cCol, ctxC] = makeCanvas(S, S);
  const [cBmp, ctxB] = makeCanvas(S, S);
  const [cRgh, ctxR] = makeCanvas(S, S);

  ctxC.fillStyle = "#5b6168";
  ctxC.fillRect(0, 0, S, S);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, S, S);
  ctxR.fillStyle = "#9c9c9c";
  ctxR.fillRect(0, 0, S, S);

  for (let i = 0; i < 6500; i++) {
    const x = hash2(i, 1, 601) * S;
    const y = hash2(i, 2, 607) * S;
    const r = 1 + hash2(i, 3, 613) * 2.8;
    const tone = hash2(i, 4, 617);
    if (tone > 0.72) ctxC.fillStyle = "#c8ccd0";
    else if (tone > 0.42) ctxC.fillStyle = "#3c4147";
    else ctxC.fillStyle = "#7a828a";
    ctxC.beginPath();
    ctxC.arc(x, y, r, 0, Math.PI * 2);
    ctxC.fill();

    ctxB.fillStyle = tone > 0.5 ? "#a8a8a8" : "#626262";
    ctxB.fillRect(x, y, 2, 2);
  }

  const out: PBRSet = {
    map: finalizeTex(cCol, 8, 2, true),
    bumpMap: finalizeTex(cBmp, 8, 2, false),
    roughnessMap: finalizeTex(cRgh, 8, 2, false),
  };
  cache.set(key, out);
  return out;
}

/**
 * Animated seamless river ripple bump map so valley water catches sunlight organically.
 */
export function getWaterRippleBumpMap(): THREE.CanvasTexture {
  const key = "water-ripple";
  if (cache.has(key)) return cache.get(key) as THREE.CanvasTexture;
  const S = 512;
  const [c, ctx] = makeCanvas(S, S);
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      const v = (y / S) * Math.PI * 2;
      const w =
        Math.sin(u * 4 + v * 2) * 0.35 +
        Math.sin(u * 9 - v * 5) * 0.25 +
        Math.cos(u * 14 + v * 11) * 0.15 +
        Math.sin(v * 20) * 0.1;
      const val = Math.max(0, Math.min(255, Math.floor(128 + w * 92)));
      const idx = (y * S + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeTex(c, 16, 12, false);
  cache.set(key, tex);
  return tex;
}

/**
 * Organic botanical leaf-cluster cutout texture for natural feathered tree crowns
 * (eliminates low-poly lollipop spheres and smooth geometric cones!).
 */
export function getFoliageCardTexture(): THREE.CanvasTexture {
  const key = "foliage-card";
  if (cache.has(key)) return cache.get(key) as THREE.CanvasTexture;
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);

  // Build organic irregular cluster of dozens of overlapping individual leaves
  for (let i = 0; i < 190; i++) {
    const angle = hash2(i, 1, 701) * Math.PI * 2;
    const dist = Math.pow(hash2(i, 2, 709), 0.65) * 98;
    const cx = S / 2 + Math.cos(angle) * dist;
    const cy = S / 2 + Math.sin(angle) * dist;
    const lr = 10 + hash2(i, 3, 719) * 16;
    const rot = hash2(i, 4, 727) * Math.PI * 2;
    const shade = 0.72 + hash2(i, 5, 733) * 0.42;

    const r = Math.min(255, Math.round(58 * shade));
    const g = Math.min(255, Math.round(92 * shade));
    const b = Math.min(255, Math.round(42 * shade));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lr * 1.15, lr * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}
