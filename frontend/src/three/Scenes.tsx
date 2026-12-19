import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, MeshReflectorMaterial, MeshRefractionMaterial, OrbitControls, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { gemGeometry } from "./gems";
import { lightingMap } from "./env";
import { Jewel, StudioLight, usePiece } from "./Jewel";
import { pose, type Design } from "./jewels";

const small = () => window.matchMedia("(max-width: 800px)").matches;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Renders children only while on screen and the tab is visible; falls back if WebGL is missing or lost. */
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
function useOnScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "80px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return [ref, on] as const;
}

export function Dust({ count, spread = [9, 6, 5] }: { count: number; spread?: [number, number, number] }) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p.set([(Math.random() - 0.5) * spread[0], (Math.random() - 0.35) * spread[1], (Math.random() - 0.6) * spread[2]], i * 3);
      s[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(p, 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(s, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, dpr: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: `attribute float seed; uniform float t, dpr; varying float a;
        void main(){ vec3 p = position; p.y = mod(p.y + t*(.05+seed*.09) + 2.5, 6.) - 2.5; p.x += sin(t*.3+seed*40.)*.18;
        vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = dpr*(6.+seed*16.)/-m.z;
        a = pow(.5+.5*sin(t*(.7+seed*1.8)+seed*60.), 5.) + .12; }`,
      fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord-.5); float g = smoothstep(.5,.0,d); gl_FragColor = vec4(vec3(1.,.79,.46)*1.5, g*g*a); }`,
    });
    return { geometry, material };
  }, [count]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame((_, d) => { material.uniforms.t.value += Math.min(d, 0.05); });
  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

/** Loose stones and pearls drifting around the pedestal. */
export function Drift({ n }: { n: number }) {
  const gems = useRef<THREE.InstancedMesh>(null);
  const pearls = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(() => Array.from({ length: n * 2 }, (_, i) => {
    const a = i * 2.4;
    const r = 1.9 + ((i * 0.618) % 1) * 2.2;
    return { x: Math.cos(a) * r, y: -0.4 + ((i * 0.755) % 1) * 2.9, z: -Math.abs(Math.sin(a) * r) - 0.3, s: 0.035 + ((i * 0.37) % 1) * 0.06, k: i };
  }), [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const t = useRef(0);
  useFrame((_, d) => {
    t.current += Math.min(d, 0.05);
    seeds.forEach((s, i) => {
      o.position.set(s.x + Math.sin(t.current * 0.2 + s.k) * 0.16, s.y + Math.sin(t.current * 0.35 + s.k * 2) * 0.22, s.z);
      o.rotation.set(t.current * 0.3 + s.k, t.current * 0.4 + s.k * 2, s.k);
      o.scale.setScalar(s.s);
      o.updateMatrix();
      (i % 2 ? pearls : gems).current?.setMatrixAt(i >> 1, o.matrix);
    });
    if (gems.current) gems.current.instanceMatrix.needsUpdate = true;
    if (pearls.current) pearls.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={gems} args={[gemGeometry("round"), undefined, n]} frustumCulled={false}><meshPhysicalMaterial color="#f7e6da" roughness={0.02} metalness={0.95} envMap={lightingMap("fire")} envMapIntensity={0.9} flatShading /></instancedMesh>
      <instancedMesh ref={pearls} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[1, 24, 18]} /><meshPhysicalMaterial color="#cdb3a5" roughness={0.36} metalness={0.3} clearcoat={0.5} envMap={lightingMap("stage")} envMapIntensity={0.9} /></instancedMesh>
    </>
  );
}

function Pedestal() {
  const prof = useMemo(() => [[0, 0], [1.3, 0], [1.34, -0.03], [1.34, -0.1], [1.27, -0.13], [1.27, -0.34], [1.5, -0.4], [1.54, -0.44], [1.54, -0.56], [1.5, -0.6], [0, -0.6]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  return (
    <group>
      <mesh rotation={[0, 0, 0]}><latheGeometry args={[[...prof].reverse(), 96]} /><meshPhysicalMaterial color="#5d051b" roughness={0.7} metalness={0} specularIntensity={0.2} envMap={lightingMap("stage")} envMapIntensity={0.35} /></mesh>
      {[[1.335, -0.065, 0.018], [1.275, -0.235, 0.012], [1.54, -0.5, 0.018]].map(([r, y, w]) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, w, 10, 120]} /><meshStandardMaterial color="#edb65f" metalness={1} roughness={0.16} /></mesh>
      ))}
    </group>
  );
}

function Standing({ design, lite, spin }: { design: Design; lite: boolean; spin: React.RefObject<number> }) {
  const piece = usePiece(design);
  const ref = useRef<THREE.Group>(null);
  const grow = useRef(0);
  const s = (pose(design.form) === "ring" ? 1.06 : 1.16) / piece.radius;
  useEffect(() => { grow.current = calm() ? 1 : 0; }, [design]);
  useFrame((_, d) => {
    if (!ref.current) return;
    grow.current = Math.min(1, grow.current + d / 1.3);
    const e = 1 - Math.pow(1 - grow.current, 4);
    ref.current.scale.setScalar(s * (0.6 + 0.4 * e));
    ref.current.rotation.y = spin.current - 0.5 + (1 - e) * -2.4;
  });
  return <group position={[0, (piece.centre.y - piece.minY) * s + 0.02, 0]}><group ref={ref}><Jewel design={design} lite={lite} /></group></group>;
}

function HeroRig({ design, lite, children }: { design: Design; lite: boolean; children?: ReactNode }) {
  const world = useRef<THREE.Group>(null);
  const turn = useRef(0);
  const drag = useRef({ on: false, x: 0, v: 0 });
  const t = useRef(calm() ? 10 : 0);
  const { camera, size, gl } = useThree();
  const wide = size.width > 900;
  const still = useMemo(calm, []);
  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { drag.current = { on: true, x: e.clientX, v: 0 }; };
    const move = (e: PointerEvent) => {
      if (!drag.current.on) return;
      drag.current.v = (e.clientX - drag.current.x) * 0.011;
      drag.current.x = e.clientX;
      turn.current += drag.current.v;
    };
    const up = () => { drag.current.on = false; };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [gl]);
  useFrame((s, d) => {
    const dt = Math.min(d, 0.05);
    t.current += dt;
    if (!drag.current.on) {
      drag.current.v *= 0.94;
      turn.current += drag.current.v + (still ? 0 : dt * 0.32);
    }
    const e = 1 - Math.pow(1 - Math.min(1, t.current / 3.2), 4);
    const scroll = Math.min(1, window.scrollY / Math.max(1, size.height));
    const px = still ? 0 : s.pointer.x;
    const py = still ? 0 : s.pointer.y;
    const dist = (wide ? 8.3 : 8.7) + (1 - e) * 4.5 - scroll * 1.6;
    camera.position.x += (px * 0.55 - camera.position.x) * 0.05;
    camera.position.y += (1.75 + (1 - e) * 2.2 - py * 0.3 + scroll * 1.5 - camera.position.y) * (t.current < 0.1 ? 1 : 0.07);
    camera.position.z = dist;
    camera.lookAt(0, wide ? 0.5 : 0.62, 0);
    world.current?.position.set(wide ? 1.3 : 0, wide ? -0.42 : -0.15, 0);
  });
  return (
    <group ref={world}>
      <Pedestal />
      <Standing design={design} lite={lite} spin={turn} />
      <Drift n={lite ? 8 : 15} />
      <Dust count={lite ? 90 : 240} />
      {children}
    </group>
  );
}

export function HeroStage({ design, fallback, onReady }: { design: Design; fallback: ReactNode; onReady?: () => void }) {
  const [ref, on] = useOnScreen();
  const [lite, setLite] = useState(small);
  const [dpr, setDpr] = useState(() => Math.min(devicePixelRatio, small() ? 1.5 : 1.75));
  return (
    <div ref={ref} className="stage" role="img" aria-label="A turning piece of Rajani Jewels jewellery on a lacquered pedestal. Drag to rotate it.">
      <Guard fallback={fallback}>
        <Canvas resize={{ offsetSize: true }} dpr={dpr} frameloop={on ? "always" : "never"} camera={{ fov: 32, position: [0, 4, 12] }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} style={{ touchAction: "pan-y" }} onCreated={({ gl }) => { gl.toneMappingExposure = 1.12; onReady?.(); }}>
          <PerformanceMonitor onDecline={() => { setDpr((v) => Math.max(0.9, v - 0.35)); setLite(true); }} flipflops={3} />
          <StudioLight set="stage" intensity={1.3} />
          <Suspense fallback={null}>
            <HeroRig design={design} lite={lite}>
              {!lite && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.61, 0]}>
                  <circleGeometry args={[4.6, 64]} />
                  <MeshReflectorMaterial resolution={512} mixStrength={2.2} mixBlur={1} blur={[220, 80]} roughness={0.85} metalness={0} envMap={lightingMap("stage")} envMapIntensity={0.02} color="#480414" mirror={0.5} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} transparent opacity={0.85} alphaMap={fade()} />
                </mesh>
              )}
            </HeroRig>
          </Suspense>
        </Canvas>
      </Guard>
    </div>
  );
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

function Viewed({ design, spin, lite }: { design: Design; spin: boolean; lite: boolean }) {
  const piece = usePiece(design);
  const ref = useRef<THREE.Group>(null);
  const p = pose(design.form);
  const s = 1.35 / piece.radius;
  useFrame((_, d) => { if (spin && ref.current) ref.current.rotation.y += Math.min(d, 0.05) * 0.4; });
  return (
    <>
      <group ref={ref} scale={s} rotation={[0, p === "face" ? -0.2 : -0.6, 0]}><Jewel design={design} lite={lite} /></group>
      <ContactShadows position={[0, (piece.minY - piece.centre.y) * s - (p === "face" ? 0.25 : 0.005), 0]} opacity={0.5} scale={7} blur={2.4} far={2.6} resolution={512} color="#4a2a1a" />
    </>
  );
}
/** Drag-to-turn viewer for any piece that has a 3D model. */
export function Viewer({ design, zoom = false, fallback, label }: { design: Design; zoom?: boolean; fallback: ReactNode; label: string }) {
  const [ref, on] = useOnScreen();
  const [spin, setSpin] = useState(() => !calm());
  const lite = useMemo(small, []);
  const p = pose(design.form);
  return (
    <div ref={ref} className="viewer" role="img" aria-label={`${label}, interactive 3D model. Drag to turn it.`}>
      <Guard fallback={fallback}>
        <Canvas resize={{ offsetSize: true }} dpr={[1, lite ? 1.6 : 2]} frameloop={on ? "always" : "never"} camera={{ fov: 30, position: [0, p === "face" ? 0.5 : p === "lying" ? 3.2 : 2.7, 6.6] }} gl={{ antialias: true, alpha: true }} onCreated={({ gl }) => { gl.toneMappingExposure = 1.05; }}>
          <StudioLight />
          <Viewed design={design} spin={spin} lite={lite} />
          <OrbitControls enablePan={false} enableZoom={zoom} minDistance={3.2} maxDistance={8} minPolarAngle={0.35} maxPolarAngle={p === "face" ? 2.2 : 1.62} enableDamping onStart={() => setSpin(false)} />
        </Canvas>
      </Guard>
    </div>
  );
}

/** One large brilliant, turning slowly. */
function Brilliant({ lite }: { lite: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const gem = useMemo(() => {
    const g = gemGeometry("round").clone();
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); // the refraction material expects an index
    return g;
  }, []);
  useFrame((s, d) => {
    if (!ref.current) return;
    if (!calm()) ref.current.rotation.y += Math.min(d, 0.05) * 0.35;
    ref.current.parent!.rotation.x += (0.5 - s.pointer.y * 0.25 - ref.current.parent!.rotation.x) * 0.05;
    ref.current.parent!.rotation.z += (0.1 - s.pointer.x * 0.2 - ref.current.parent!.rotation.z) * 0.05;
  });
  return <group rotation={[0.5, 0, 0.1]}><mesh ref={ref} geometry={gem} scale={1.5}><MeshRefractionMaterial envMap={lightingMap("stage")} bounces={lite ? 2 : 3} ior={2.4} fresnel={0.6} aberrationStrength={lite ? 0 : 0.04} color={new THREE.Color("#ffffff")} fastChroma toneMapped /></mesh></group>;
}
export function GemStage({ fallback }: { fallback: ReactNode }) {
  const [ref, on] = useOnScreen();
  const lite = useMemo(small, []);
  return (
    <div ref={ref} className="viewer" aria-hidden>
      <Guard fallback={fallback}><Canvas resize={{ offsetSize: true }} dpr={[1, 1.6]} frameloop={on ? "always" : "never"} camera={{ fov: 30, position: [0, 0.5, 6.4] }} gl={{ antialias: true, alpha: true }}><Brilliant lite={lite} /></Canvas></Guard>
    </div>
  );
}
