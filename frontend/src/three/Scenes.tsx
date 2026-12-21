import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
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

export function Dust({ count, spread = [9, 6, 5], size = 1 }: { count: number; spread?: [number, number, number]; size?: number }) {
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
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, size: { value: size }, dpr: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: `attribute float seed; uniform float t, dpr, size; varying float a;
        void main(){ vec3 p = position; p.y = mod(p.y + t*(.05+seed*.09) + 2.5, 6.) - 2.5; p.x += sin(t*.3+seed*40.)*.18;
        vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = size*dpr*(6.+seed*16.)/-m.z;
        a = pow(.5+.5*sin(t*(.7+seed*1.8)+seed*60.), 5.) + .12; }`,
      fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord-.5); float g = smoothstep(.5,.0,d); gl_FragColor = vec4(vec3(1.,.79,.46)*1.5, g*g*a); }`,
    });
    return { geometry, material };
  }, [count, size]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame((_, d) => { material.uniforms.t.value += Math.min(d, 0.05); });
  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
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
      <ContactShadows position={[0, (piece.minY - piece.centre.y) * s - (p === "face" ? 0.25 : 0.005), 0]} opacity={0.75} scale={7} blur={2.4} far={2.6} resolution={512} color="#000000" />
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
        <Canvas resize={{ offsetSize: true }} dpr={[1, lite ? 1.6 : 2]} frameloop={on ? "always" : "never"} camera={{ fov: 30, position: [0, p === "face" ? 0.5 : p === "lying" ? 3.2 : 2.7, 6.6] }} gl={{ antialias: true, alpha: true }} onCreated={({ gl }) => { gl.toneMappingExposure = 1; }}>
          <StudioLight intensity={0.85} />
          <Viewed design={design} spin={spin} lite={lite} />
          <OrbitControls enablePan={false} enableZoom={zoom} minDistance={3.2} maxDistance={8} minPolarAngle={0.35} maxPolarAngle={p === "face" ? 2.2 : 1.62} enableDamping onStart={() => setSpin(false)} />
        </Canvas>
      </Guard>
    </div>
  );
}
