/** Photo studio: renders catalogue photography from the same 3D models shoppers can spin. Not part of the production bundle. */
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { AccumulativeShadows, RandomizedLight } from "@react-three/drei";
import * as THREE from "three";
import { Jewel, StudioLight, usePiece } from "../three/Jewel";
import { pose, type Design } from "../three/jewels";

export interface Shot { design: Design; view: "hero" | "angle" | "macro" | "alt"; bg: string; turn?: number; shadows?: boolean }
const BG: Record<string, [string, string, string]> = {
  ivory: ["#fbf7f0", "#efe5d6", "#b9a083"],
  pearl: ["#fdfcfa", "#ebe7e2", "#a79f97"],
  blush: ["#f8e6df", "#e9c6bb", "#a86f64"],
  champagne: ["#f3e5c8", "#dcc092", "#8a6635"],
  burgundy: ["#7a1f34", "#3a0813", "#120003"],
};

const CAM: Record<string, Record<Shot["view"], { rot: [number, number, number]; dist: number; y: number; look?: number }>> = {
  ring: {
    hero: { rot: [0, -0.5, 0], dist: 6.6, y: 3.1 }, angle: { rot: [0, 0.75, 0], dist: 6.4, y: 3.2 },
    macro: { rot: [0, -0.4, 0], dist: 3.5, y: 2.3, look: 0.75 }, alt: { rot: [0, 0.04, 0], dist: 6.6, y: 0.9 },
  },
  face: {
    hero: { rot: [0, -0.16, 0], dist: 6.7, y: 0.25 }, angle: { rot: [0, 0.5, 0], dist: 6.5, y: 0.5 },
    macro: { rot: [0, -0.28, 0], dist: 3.7, y: 0.5, look: -0.2 }, alt: { rot: [0, 0.06, 0], dist: 6.7, y: -0.6 },
  },
  lying: {
    hero: { rot: [0.1, -0.35, 0.04], dist: 6.6, y: 3.0 }, angle: { rot: [0, 0.8, 0], dist: 6.5, y: 4.6 },
    macro: { rot: [0, -0.2, 0], dist: 3.7, y: 1.7, look: -0.1 }, alt: { rot: [0, 0.2, 0], dist: 6.6, y: 1.3 },
  },
};

function Backdrop({ bg }: { bg: string }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = 500; c.height = 625;
    const x = c.getContext("2d")!;
    const [a, b] = BG[bg];
    const g = x.createRadialGradient(230, 250, 30, 250, 330, 480);
    g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.fillRect(0, 0, 500, 625);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    scene.background = t;
  }, [scene, bg]);
  return null;
}

function Scene({ shot }: { shot: Shot }) {
  const piece = usePiece(shot.design);
  const p = pose(shot.design.form);
  const cam = CAM[p][shot.view];
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const s = 1.32 / piece.radius;
  const macro = shot.view === "macro";
  const isPair = macro && /stud|hoop|drop|jhumka/.test(shot.design.form);
  const isNeck = macro && /necklace|strand/.test(shot.design.form);
  const look = isNeck ? -0.95 : isPair ? 0 : (cam.look ?? 0) * 1.3;
  const slide = isPair ? 0.85 * s : 0;
  const floor = (piece.minY - piece.centre.y) * s;
  useEffect(() => {
    camera.position.set(0, cam.y + look * 0.3, isPair ? 4.3 : cam.dist);
    camera.lookAt(0, look, 0);
    camera.updateProjectionMatrix();
  }, [camera, cam, look]);
  const tint = BG[shot.bg][2];
  return (
    <>
      <Backdrop bg={shot.bg} />
      <StudioLight set={shot.bg === "burgundy" ? "stage" : "studio"} intensity={shot.bg === "burgundy" ? 1.25 : 1} />
      <group position={[slide, 0, 0]} scale={s} rotation={[cam.rot[0], cam.rot[1] + (shot.turn ?? 0), cam.rot[2]]}>
        <Jewel design={shot.design} shadow />
      </group>
      {shot.shadows !== false && (
        <group position={p === "face" ? [0, 0, -0.55] : [0, floor - 0.01, 0]} rotation={p === "face" ? [Math.PI / 2, 0, 0] : [0, 0, 0]}>
          <AccumulativeShadows key={JSON.stringify(shot)} frames={48} scale={14} color={tint} opacity={shot.bg === "burgundy" ? 0.9 : 0.72} alphaTest={0.82} resolution={1024}>
            <RandomizedLight amount={8} radius={3.4} intensity={Math.PI} ambient={0.55} position={p === "face" ? [-2.2, 5, 2.6] : [-3, 6, 2.4]} bias={0.001} size={6} />
          </AccumulativeShadows>
        </group>
      )}
    </>
  );
}

function Studio() {
  const [shot, setShot] = useState<Shot | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    (window as any).shoot = (s: Shot, frames = 8) =>
      new Promise<void>((res) => {
        setShot(s); setN((v) => v + 1);
        let i = 0;
        const tick = () => (++i > frames ? res() : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      });
    (window as any).ready = true;
  }, []);
  const gl = useMemo(() => ({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" as const }), []);
  void n;
  return (
    <Canvas shadows dpr={Number(new URLSearchParams(location.search).get("dpr") ?? 2)} gl={gl} camera={{ fov: 30, position: [0, 0, 6] }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}>
      {shot && <Scene shot={shot} />}
    </Canvas>
  );
}
createRoot(document.getElementById("root")!).render(<Studio />);
