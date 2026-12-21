import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { MeshRefractionMaterial } from "@react-three/drei";
import * as THREE from "three";
import { buildPiece, type Design, type Metal, type Stone } from "./jewels";
import { lightingMap } from "./env";

const METAL: Record<Metal, { color: string; roughness: number }> = {
  yellow: { color: "#efb45e", roughness: 0.13 },
  rose: { color: "#eeb195", roughness: 0.14 },
  white: { color: "#e6e6ea", roughness: 0.1 },
};

export const GEM: Record<Exclude<Stone, "none" | "pearl">, { color: string; ior: number; bounces: number; aberration: number; fresnel: number }> = {
  diamond: { color: "#ffffff", ior: 2.4, bounces: 3, aberration: 0.02, fresnel: 0.2 },
  ruby: { color: "#e0123c", ior: 1.9, bounces: 3, aberration: 0.005, fresnel: 0.16 },
  emerald: { color: "#10a468", ior: 1.8, bounces: 3, aberration: 0.005, fresnel: 0.14 },
  sapphire: { color: "#2246c4", ior: 1.9, bounces: 3, aberration: 0.005, fresnel: 0.16 },
  morganite: { color: "#ffbfae", ior: 2.0, bounces: 3, aberration: 0.01, fresnel: 0.16 },
  champagne: { color: "#fff0dc", ior: 1.9, bounces: 3, aberration: 0.015, fresnel: 0.18 },
};

/** Sets scene lighting from the drawn light map. */
export function StudioLight({ set = "studio", intensity = 1 }: { set?: "studio" | "stage"; intensity?: number }) {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    scene.environment = lightingMap(set);
    scene.environmentIntensity = intensity;
    invalidate();
    return () => {
      scene.environment = null;
    };
  }, [scene, set, intensity, invalidate]);
  return null;
}

const cache = new Map<string, ReturnType<typeof buildPiece>>();
/** Builds the geometry of a piece once and keeps the last few. */
export function prepare(design: Design) {
  const key = JSON.stringify(design);
  let p = cache.get(key);
  if (!p) {
    p = buildPiece(JSON.parse(key) as Design);
    cache.set(key, p);
    if (cache.size > 14) {
      const oldest = cache.keys().next().value as string;
      cache.delete(oldest);
    }
  }
  return p;
}
export function usePiece(design: Design) {
  const key = JSON.stringify(design);
  return useMemo(() => prepare(JSON.parse(key) as Design), [key]);
}

/** A piece of jewellery, centred on the origin. */
export function Jewel({ design, lite = false, shadow = false, gems = "night" }: { design: Design; lite?: boolean; shadow?: boolean; gems?: "fire" | "night" | "stage" }) {
  const piece = usePiece(design);
  const env = lightingMap(gems);
  const metal = METAL[design.metal];
  return (
    <group position={piece.centre.clone().negate()}>
      {piece.parts.map(({ kind, geometry }) => {
        if (kind === "metal")
          return (
            <mesh key={kind} geometry={geometry} castShadow={shadow} receiveShadow={shadow}>
              <meshPhysicalMaterial color={metal.color} metalness={1} roughness={metal.roughness} envMapIntensity={1.15} />
            </mesh>
          );
        if (kind === "pearl")
          return (
            <mesh key={kind} geometry={geometry} castShadow={shadow} receiveShadow={shadow}>
              <meshPhysicalMaterial color="#c7b1a3" metalness={0.35} roughness={0.34} clearcoat={0.6} clearcoatRoughness={0.12} iridescence={0.55} iridescenceIOR={1.7} iridescenceThicknessRange={[180, 420]} sheen={0.5} sheenColor="#ffd9d0" envMapIntensity={0.7} />
            </mesh>
          );
        const s = kind === "gem" ? design.stone : design.accent ?? "diamond";
        const g = GEM[s === "none" || s === "pearl" ? "diamond" : s];
        return (
          <mesh key={geometry.uuid} geometry={geometry} castShadow={shadow}>
            <MeshRefractionMaterial envMap={env} bounces={lite ? 2 : g.bounces} ior={g.ior} fresnel={g.fresnel} aberrationStrength={lite ? 0 : g.aberration} color={new THREE.Color(g.color)} fastChroma toneMapped />
          </mesh>
        );
      })}
    </group>
  );
}
