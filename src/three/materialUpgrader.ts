"use client";

import * as THREE from "three";
import {
  getBrushedMetalPBR,
  getTerrazzoFloorPBR,
  getUpholsteryFabricPBR,
  getWeatheredSteelPBR,
} from "./pbrTextures";

/**
 * Upgrades loaded Blender GLB meshes to true physically based MeshPhysicalMaterial
 * with automotive clearcoat paint, directional brushed stainless steel, tinted
 * architectural glazing, weathered industrial steel bogies, woven textile seat
 * upholstery, and terrazzo anti-slip flooring.
 */
export function upgradeTrainMaterials(root: THREE.Object3D): void {
  const brushed = getBrushedMetalPBR(3, 2);
  const steel = getWeatheredSteelPBR(2, 1);
  const floorPbr = getTerrazzoFloorPBR();
  const blueFabric = getUpholsteryFabricPBR("#1e4980");
  const navyFabric = getUpholsteryFabricPBR("#122e54");

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const orig = obj.material as THREE.MeshStandardMaterial | undefined;
    if (!orig || !orig.name) return;
    const name = orig.name.toLowerCase();

    // Automotive clearcoat painted body panels (Pearl White, Royal Blue, Saffron, Crimson)
    if (
      name.includes("pearlwhite") ||
      name.includes("royalblue") ||
      name.includes("saffron") ||
      name.includes("wap7_white") ||
      name.includes("crimson") ||
      name.includes("safetyyellow")
    ) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: orig.color.clone(),
        metalness: name.includes("royalblue") || name.includes("crimson") ? 0.34 : 0.16,
        roughness: 0.22,
        clearcoat: 0.92,
        clearcoatRoughness: 0.08,
        reflectivity: 0.9,
        envMapIntensity: 1.45,
        bumpMap: brushed.bumpMap,
        bumpScale: 0.002,
      });
      return;
    }

    // Physically convincing dark tinted railway glazing
    if (name.includes("glass")) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#0c1826"),
        metalness: 0.12,
        roughness: 0.035,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 1.0,
        envMapIntensity: 2.35,
      });
      return;
    }

    // Brushed stainless steel rims, aluminium frames, handrails
    if (
      name.includes("steelrim") ||
      name.includes("aluminium") ||
      name.includes("brushedalu") ||
      name.includes("wap7_steel")
    ) {
      obj.material = new THREE.MeshStandardMaterial({
        color: orig.color.clone(),
        map: brushed.map,
        bumpMap: brushed.bumpMap,
        bumpScale: 0.008,
        roughnessMap: brushed.roughnessMap,
        metalness: 0.92,
        roughness: 0.30,
        envMapIntensity: 1.35,
      });
      return;
    }

    // Industrial bogies, dark steel axles, underframe equipment (brake-dust weathered steel)
    if (
      name.includes("bogie") ||
      name.includes("darksteel") ||
      name.includes("charcoal") ||
      name.includes("pantored")
    ) {
      obj.material = new THREE.MeshStandardMaterial({
        color: orig.color.clone().lerp(new THREE.Color("#3a3c3e"), 0.15),
        bumpMap: steel.bumpMap,
        bumpScale: 0.015,
        roughnessMap: steel.roughnessMap,
        metalness: 0.68,
        roughness: 0.56,
        envMapIntensity: 1.0,
      });
      return;
    }

    // Rubber weather seals & accordion gangway bellows
    if (name.includes("rubber")) {
      obj.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color("#141517"),
        roughness: 0.90,
        metalness: 0.02,
        bumpMap: steel.bumpMap,
        bumpScale: 0.006,
      });
      return;
    }

    // Seat woven textile upholstery (Indian Railways Chair Car fabric!)
    if (name.includes("fabricblue")) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#ffffff"),
        map: blueFabric.map,
        bumpMap: blueFabric.bumpMap,
        bumpScale: 0.014,
        roughnessMap: blueFabric.roughnessMap,
        roughness: 0.92,
        metalness: 0.0,
        sheen: 0.55,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color("#6fa1d8"),
      });
      return;
    }

    if (name.includes("bolsternavy")) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#ffffff"),
        map: navyFabric.map,
        bumpMap: navyFabric.bumpMap,
        bumpScale: 0.015,
        roughnessMap: navyFabric.roughnessMap,
        roughness: 0.94,
        metalness: 0.0,
        sheen: 0.45,
        sheenRoughness: 0.76,
      });
      return;
    }

    // Crisp cotton antimacassar headrest cover
    if (name.includes("antimacassar")) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#f0efe8"),
        bumpMap: blueFabric.bumpMap,
        bumpScale: 0.006,
        roughness: 0.95,
        sheen: 0.35,
      });
      return;
    }

    // Coach terrazzo / anti-slip slate vinyl flooring
    if (name.includes("floorterrazzo") || name.includes("aislestrip")) {
      obj.material = new THREE.MeshStandardMaterial({
        color: name.includes("aislestrip") ? new THREE.Color("#8a9199") : new THREE.Color("#cfd4d8"),
        map: floorPbr.map,
        bumpMap: floorPbr.bumpMap,
        bumpScale: 0.006,
        roughnessMap: floorPbr.roughnessMap,
        roughness: 0.58,
        metalness: 0.06,
      });
    }
  });
}
