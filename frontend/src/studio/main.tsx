/** Photo studio: renders catalogue photography from the same 3D models shoppers can spin. Not part of the production bundle. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree } from "@react-three/fiber";
import { AccumulativeShadows, RandomizedLight } from "@react-three/drei";
import * as THREE from "three";
import { Jewel, StudioLight, usePiece } from "../three/Jewel";
import { pose, type Design } from "../three/jewels";

export interface Shot { design: Design; view: "hero" | "angle" | "macro" | "alt"; bg: string; turn?: number; shadows?: boolean }
const BG: Record<string, [string, string, string]> = {
  onyx: ["#2b2621", "#0d0b0a", "#000000"],
  smoke: ["#4a4138", "#191512", "#000000"],
  black: ["#000000", "#000000", "#000000"], // turning films that are laid over the page as light
  none: ["", "", "#000000"], // cut out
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
    if (bg === "none") { scene.background = null; return; }
    if (bg === "black") { scene.background = new THREE.Color("#000"); return; }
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

/** How much of the frame a piece may fill. Every product is measured and fitted to this, so a stud and a bangle carry the same weight on a page. */
const FILL = { w: 0.8, h: 0.68 };
const points = new Map<string, THREE.Vector3[]>();
/** A sample of the piece's surface, in its own space. */
function sample(key: string, group: THREE.Group) {
  const known = points.get(key);
  if (known) return known;
  const out: THREE.Vector3[] = [];
  group.updateWorldMatrix(true, true);
  const inv = group.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  group.traverse((o) => {
    const mesh = o as THREE.InstancedMesh;
    if (!mesh.isMesh) return;
    const pos = mesh.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 900));
    for (let k = 0; k < (mesh.isInstancedMesh ? mesh.count : 1); k++) {
      m.multiplyMatrices(inv, mesh.matrixWorld);
      if (mesh.isInstancedMesh) { const im = new THREE.Matrix4(); mesh.getMatrixAt(k, im); m.multiply(im); }
      for (let i = 0; i < pos.count; i += mesh.isInstancedMesh ? step * 12 : step) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m));
    }
  });
  if (out.length) points.set(key, out);
  return out;
}
/** Zooms and shifts the lens until the piece sits centred at the size FILL allows. The main view allows for a full turn, so its film matches the still. */
function fit(camera: THREE.PerspectiveCamera, pts: THREE.Vector3[], s: number, rot: [number, number, number], turning: boolean) {
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  const b = new THREE.Box2();
  const v = new THREE.Vector3();
  for (let k = 0; k < (turning ? 16 : 1); k++) {
    const q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1] + (k / 16) * Math.PI * 2, rot[2])).scale(new THREE.Vector3(s, s, s));
    for (const p of pts) { v.copy(p).applyMatrix4(q).project(camera); b.expandByPoint(new THREE.Vector2(v.x, v.y)); }
  }
  const size = b.getSize(new THREE.Vector2());
  const mid = b.getCenter(new THREE.Vector2());
  const z = Math.min((FILL.w * 2) / size.x, (FILL.h * 2) / size.y);
  camera.projectionMatrix.premultiply(new THREE.Matrix4().set(z, 0, 0, -mid.x * z, 0, z, 0, -mid.y * z, 0, 0, 1, 0, 0, 0, 0, 1));
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function Scene({ shot }: { shot: Shot }) {
  const piece = usePiece(shot.design);
  const p = pose(shot.design.form);
  const cam = CAM[p][shot.view];
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const s = (/stud|drop|jhumka|hoop/.test(shot.design.form) ? 1.16 : 1.3) / piece.radius;
  const macro = shot.view === "macro";
  const isPair = macro && /stud|hoop|drop|jhumka|chandbali/.test(shot.design.form);
  const isNeck = macro && /necklace|strand|collar|choker|(grand|fringe|mala)-set/.test(shot.design.form);
  const look = isNeck ? -0.95 : isPair ? 0 : (cam.look ?? 0) * 1.3;
  const slide = isPair ? 0.85 * s : 0;
  const floor = (piece.minY - piece.centre.y) * s;
  const body = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    camera.position.set(0, cam.y + look * 0.3, isPair ? 4.3 : cam.dist);
    camera.lookAt(0, look, 0);
    camera.updateProjectionMatrix();
    if (!macro && body.current) fit(camera, sample(JSON.stringify(shot.design), body.current), s, cam.rot, shot.view === "hero");
  }, [camera, cam, look, shot.design, shot.view, s, macro, isPair]);
  const tint = BG[shot.bg][2];
  return (
    <>
      <Backdrop bg={shot.bg} />
      <StudioLight intensity={0.85} />
      <group ref={body} position={[slide, 0, 0]} scale={s} rotation={[cam.rot[0], cam.rot[1] + (shot.turn ?? 0), cam.rot[2]]}>
        <Jewel design={shot.design} shadow />
      </group>
      {shot.shadows !== false && (
        <group position={p === "face" ? [0, 0, -0.55] : [0, floor - 0.01, 0]} rotation={p === "face" ? [Math.PI / 2, 0, 0] : [0, 0, 0]}>
          <AccumulativeShadows key={JSON.stringify(shot)} frames={48} scale={14} color={tint} opacity={0.9} alphaTest={0.82} resolution={1024}>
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
