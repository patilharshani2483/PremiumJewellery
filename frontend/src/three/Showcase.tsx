/** A piece of jewellery on a slowly turning black plinth. It follows the pointer a little, turns with the page as it scrolls, and can be spun by hand. */
import { useMedia } from "../ui/media";
import { MeshReflectorMaterial, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { lightingMap } from "./env";
import { Jewel, prepare, StudioLight, usePiece } from "./Jewel";
import { pose, type Design } from "./jewels";
import { Dust } from "./Scenes";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const PROFILE = [[0, -0.62], [1.62, -0.62], [1.66, -0.58], [1.66, -0.42], [1.62, -0.38], [1.38, -0.34], [1.38, -0.1], [1.42, -0.07], [1.42, -0.02], [1.38, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
const STUDS = 48;
const RIMS = [[1.41, -0.045, 0.016], [1.65, -0.5, 0.02]];
function Plinth({ turn }: { turn: RefObject<number> }) {
  const marks = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < STUDS; i++) { const a = (i / STUDS) * Math.PI * 2; marks.current!.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 1.385, -0.22, Math.sin(a) * 1.385)); }
    marks.current!.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(() => { if (marks.current) marks.current.rotation.y = turn.current; });
  return (
    <group>
      <mesh><latheGeometry args={[PROFILE, 128]} /><meshPhysicalMaterial color="#0b0907" roughness={0.42} metalness={0} specularIntensity={0.55} envMap={lightingMap("night")} envMapIntensity={0.32} /></mesh>
      {RIMS.map(([r, y, w]) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, w, 10, 160]} /><meshStandardMaterial color="#d9a95c" metalness={1} roughness={0.18} /></mesh>)}
      {/* Fine gold studs set into the edge make the turning visible. */}
      <instancedMesh ref={marks} args={[undefined, undefined, STUDS]} frustumCulled={false}><sphereGeometry args={[0.014, 8, 6]} /><meshStandardMaterial color="#d9a95c" metalness={1} roughness={0.2} /></instancedMesh>
    </group>
  );
}

function Piece({ design, lite, turn }: { design: Design; lite: boolean; turn: RefObject<number> }) {
  const piece = usePiece(design);
  const ref = useRef<THREE.Group>(null);
  const t = useRef(calm() ? 1 : 0);
  const s = (pose(design.form) === "lying" ? 1.22 : 1.12) / piece.radius;
  useFrame((_, d) => {
    if (!ref.current) return;
    t.current = Math.min(1, t.current + Math.min(d, 0.05) / 1.2);
    const e = 1 - Math.pow(1 - t.current, 4);
    ref.current.scale.setScalar(s * (0.82 + 0.18 * e));
    ref.current.rotation.y = turn.current - 0.4 - (1 - e) * 1.8;
    ref.current.position.y = (1 - e) * 0.5;
  });
  return <group position={[0, (piece.centre.y - piece.minY) * s + 0.03, 0]}><group ref={ref}>{/* A new detail level needs a new stone material, or the stones vanish. */}<Jewel key={String(lite)} design={design} lite={lite} /></group></group>;
}

function Rig({ design, lite }: { design: Design; lite: boolean }) {
  const { camera, size, gl } = useThree();
  const world = useRef<THREE.Group>(null);
  const turn = useRef(0);
  const drag = useRef({ on: false, x: 0, v: 0 });
  const mouse = useRef({ x: 0, y: 0 });
  const last = useRef(window.scrollY);
  const still = useMemo(calm, []);
  const wide = size.width > 900;
  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { drag.current = { on: true, x: e.clientX, v: 0 }; };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") mouse.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
      if (!drag.current.on) return;
      drag.current.v = (e.clientX - drag.current.x) * 0.011;
      drag.current.x = e.clientX;
      turn.current += drag.current.v;
    };
    const up = () => { drag.current.on = false; };
    el.addEventListener("pointerdown", down);
    for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) window.addEventListener(n, f as EventListener);
    return () => {
      el.removeEventListener("pointerdown", down);
      for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const) window.removeEventListener(n, f as EventListener);
    };
  }, [gl]);
  useFrame((_, d) => {
    const dt = Math.min(d, 0.05);
    const scrolled = window.scrollY - last.current;
    last.current = window.scrollY;
    if (!drag.current.on) {
      drag.current.v *= 0.94;
      turn.current += drag.current.v + (still ? 0 : dt * 0.35 + THREE.MathUtils.clamp(scrolled, -60, 60) * 0.0016);
    }
    const mx = still ? 0 : mouse.current.x;
    const my = still ? 0 : mouse.current.y;
    const ease = 1 - Math.pow(0.02, dt);
    camera.position.x += (mx * 0.7 - camera.position.x) * ease;
    camera.position.y += (1.75 - my * 0.35 - camera.position.y) * ease;
    camera.position.z = wide ? 8.2 : 8.6;
    camera.lookAt(0, 0.62, 0);
    world.current?.position.set(wide ? Math.min(1.75, (size.width / size.height) * 0.92) : 0, wide ? -0.35 : -0.2, 0);
  });
  return (
    <group ref={world}>
      <Plinth turn={turn} />
      <Suspense fallback={null}><Piece key={JSON.stringify(design)} design={design} lite={lite} turn={turn} /></Suspense>
      <Dust count={lite ? 40 : 110} size={0.8} />
      {!lite && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.625, 0]}>
          <circleGeometry args={[5, 64]} />
          <MeshReflectorMaterial resolution={512} mixStrength={2.4} mixBlur={1} blur={[260, 90]} roughness={0.8} metalness={0} color="#0c0a08" mirror={0.5} envMap={lightingMap("night")} envMapIntensity={0.03} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} transparent opacity={0.9} alphaMap={fade()} />
        </mesh>
      )}
    </group>
  );
}

/** Lets the graphics card build its programs in the background. The stage appears when they are done, so the page never freezes. */
function Prepare({ done }: { done: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let live = true;
    const finish = () => { if (live) { live = false; done(); } };
    const late = setTimeout(finish, 5000);
    // The floor reflection draws into a texture, which needs its own versions of the same programs.
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    gl.debug.checkShaderErrors = false;
    const direct = gl.compileAsync(scene, camera);
    gl.setRenderTarget(target);
    const mirrored = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    Promise.all([direct, mirrored]).then(finish, finish);
    return () => { live = false; clearTimeout(late); target.dispose(); };
  }, [gl, scene, camera, done]);
  return null;
}

const pause = () => new Promise((r) => setTimeout(r, 60));
/** Does the heavy preparation in small steps while the page is quiet, so scrolling to the stage does not stutter. */
export async function warm(design: Design) {
  lightingMap("studio"); await pause();
  lightingMap("night"); await pause();
  prepare(design);
}

let fadeTex: THREE.CanvasTexture | null = null;
function fade() {
  if (fadeTex) return fadeTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 30, 128, 128, 128);
  g.addColorStop(0, "#fff");
  g.addColorStop(1, "#000");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return (fadeTex = new THREE.CanvasTexture(c));
}

export default function Showcase({ design, label, fallback }: { design: Design; label: string; fallback: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(true);
  const [ready, setReady] = useState(false);
  const done = useCallback(() => setReady(true), []);
  const phone = useMedia("(max-width: 800px), (pointer: coarse)");
  const [lite, setLite] = useState(phone);
  const [dpr, setDpr] = useState(() => Math.min(devicePixelRatio, phone ? 1.5 : 1.75));
  useEffect(() => {
    lightingMap("studio");
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "60px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`stage-3d ${ready ? "ready" : ""}`} role="img" aria-label={`${label}, turning on a black plinth. Drag to spin it.`}>
      <Guard fallback={fallback}>
        <Canvas resize={{ offsetSize: true }} dpr={dpr} frameloop={on && ready ? "always" : "never"} camera={{ fov: 32, position: [0, 1.75, 8.2] }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} style={{ touchAction: "pan-y" }}>
          <PerformanceMonitor onDecline={() => { setDpr((v) => Math.max(0.9, v - 0.35)); setLite(true); }} flipflops={3} />
          <StudioLight intensity={0.85} />
          <Rig design={design} lite={lite} />
          <Prepare done={done} />
        </Canvas>
      </Guard>
    </div>
  );
}
