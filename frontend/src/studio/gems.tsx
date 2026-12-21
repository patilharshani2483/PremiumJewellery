/** Loose stones for the "Choose your stone" section, drawn on nothing so they can lie on any ground. Driven by tools/gems.ts; not part of the production bundle. */
import { Canvas } from "@react-three/fiber";
import { MeshRefractionMaterial } from "@react-three/drei";
import { useMemo } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { lightingMap } from "../three/env";
import { gemGeometry, type Cut } from "../three/gems";
import { GEM, StudioLight } from "../three/Jewel";

const q = new URLSearchParams(location.search);
const stone = q.get("stone") ?? "diamond", cut = (q.get("cut") ?? "round") as Cut;
function Stone() {
  const g = useMemo(() => gemGeometry(cut, 3).clone().center(), []);
  const size = useMemo(() => { g.computeBoundingSphere(); return 1 / g.boundingSphere!.radius; }, [g]);
  if (stone === "pearl") return <mesh scale={0.86}><sphereGeometry args={[1, 96, 64]} /><meshPhysicalMaterial color="#d9c3b2" metalness={0.3} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.1} iridescence={0.6} iridescenceIOR={1.7} iridescenceThicknessRange={[180, 420]} sheen={0.5} sheenColor="#ffd9d0" envMapIntensity={0.85} /></mesh>;
  const m = GEM[stone as keyof typeof GEM];
  return <mesh geometry={g} scale={size} rotation={[0.95, 0.35, 0.12]}><MeshRefractionMaterial envMap={lightingMap("night")} bounces={m.bounces} ior={m.ior} fresnel={m.fresnel * 1.6} aberrationStrength={m.aberration} color={new THREE.Color(m.color)} fastChroma toneMapped /></mesh>;
}
createRoot(document.getElementById("root")!).render(
  <div style={{ width: 800, height: 800 }}>
    <Canvas dpr={2} gl={{ alpha: true, preserveDrawingBuffer: true, antialias: true }} camera={{ fov: 24, position: [0, 0, 5.4] }}><StudioLight intensity={1} /><Stone /></Canvas>
  </div>,
);
