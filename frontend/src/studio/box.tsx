/** The unboxing film: a black velvet box opens on its hinge, a piece of jewellery rises out, turns once and goes back in, so the film loops without a cut. Driven by tools/box.ts; not part of the production bundle. */
import { useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { lightingMap } from "../three/env";
import { Glow } from "../three/Glow";
import { Jewel, StudioLight, usePiece } from "../three/Jewel";
import { pose, type Design } from "../three/jewels";
import { Dust } from "../three/Scenes";
import { LID_FREE, Ribbon, useRibbon } from "./ribbon";

const q = new URLSearchParams(location.search);
const PIECES: Record<string, Design> = {
  ring: { form: "halo", metal: "yellow", stone: "diamond", cut: "round", accent: "diamond" },
  studs: { form: "halo-stud", metal: "white", stone: "sapphire", cut: "oval", accent: "diamond" },
  jhumka: { form: "jhumka", metal: "yellow", stone: "ruby", cut: "round", accent: "diamond" },
};
/** piece=none leaves the box empty: tools/box.ts lays filmed jewellery into it afterwards. */
const EMPTY = q.get("piece") === "none";
const PIECE = PIECES[q.get("piece") ?? "ring"] ?? PIECES.studs;
/** How far the box sits from the middle of the frame, as a share of its width and height. */
const SHIFT = [Number(q.get("sx") ?? 0), Number(q.get("sy") ?? 0)];
const NEAR = Number(q.get("near") ?? 1);
/** The gift film: the same box tied with a ribbon. It plays once and does not loop. */
const GIFT = q.get("film") === "unwrap";
export const LOOP = GIFT ? 100 : 12;
const clock = { t: 0 };
const W = 1.05, BASE = 0.95, LID = 0.62, WALL = 0.11;
const ease = (t: number, a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
const opened = (t: number) => GIFT ? ease(t, LID_FREE, 4.75) : ease(t, 0.6, 2.7) - ease(t, 10, 11.7);
const risen = (t: number) => GIFT ? ease(t, 3.85, 5.7) : ease(t, 1.8, 4.3) - ease(t, 8.5, 10.6);

function outline(w: number, r: number, path: THREE.Shape | THREE.Path = new THREE.Shape()) {
  path.moveTo(-w + r, -w); path.lineTo(w - r, -w); path.quadraticCurveTo(w, -w, w, -w + r); path.lineTo(w, w - r); path.quadraticCurveTo(w, w, w - r, w);
  path.lineTo(-w + r, w); path.quadraticCurveTo(-w, w, -w, w - r); path.lineTo(-w, -w + r); path.quadraticCurveTo(-w, -w, -w + r, -w);
  return path;
}
/** An upright solid with softened edges, standing on y = 0. */
function block(shape: THREE.Shape, h: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 8, curveSegments: 18 });
  return g.rotateX(-Math.PI / 2).translate(0, bevel, 0);
}
function parts() {
  const walls = (h: number) => { const s = outline(W - 0.03, 0.26) as THREE.Shape; s.holes.push(outline(W - WALL, 0.18, new THREE.Path())); return block(s, h, 0.03); };
  const plate = (w: number, h: number, bevel: number) => block(outline(w - bevel, 0.2) as THREE.Shape, h, bevel);
  const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline(W + 0.004, 0.28).getSpacedPoints(120).slice(0, -1).map((p) => new THREE.Vector3(p.x, 0, p.y)), true), 240, 0.018, 8, true);
  const half = new THREE.Shape(), w = W - WALL - 0.02, d = w - 0.045;
  half.moveTo(-w + 0.14, 0); half.lineTo(w - 0.14, 0); half.quadraticCurveTo(w, 0, w, 0.14); half.lineTo(w, d - 0.14); half.quadraticCurveTo(w, d, w - 0.14, d); half.lineTo(-w + 0.14, d); half.quadraticCurveTo(-w, d, -w, d - 0.14); half.lineTo(-w, 0.14); half.quadraticCurveTo(-w, 0, -w + 0.14, 0);
  const pad = new THREE.ExtrudeGeometry(half, { depth: 0.1, bevelSize: 0.1, bevelOffset: -0.1, bevelThickness: 0.17, bevelSegments: 14, curveSegments: 14 }).rotateX(-Math.PI / 2);
  return { base: walls(BASE), floor: plate(W - 0.02, 0.14, 0.04), lid: walls(LID), top: plate(W, 0.24, 0.12), lining: plate(W - WALL - 0.01, 0.12, 0.05), rim, pad };
}


const Velvet = ({ color = "#15110d", sheen = "#8a7050" }: { color?: string; sheen?: string }) => <meshPhysicalMaterial color={color} roughness={0.95} sheen={1} sheenColor={sheen} sheenRoughness={0.42} specularIntensity={0.2} envMap={lightingMap("stage")} envMapIntensity={0.2} />;
const Gold = () => <meshStandardMaterial color="#d9a860" metalness={1} roughness={0.24} envMap={lightingMap("stage")} envMapIntensity={1.15} />;

/** `lit` is false for the copy below the floor, which is what the polished floor reflects. */
function Box({ g, lit = true }: { g: ReturnType<typeof parts>; lit?: boolean }) {
  const hinge = useRef<THREE.Group>(null), lamp = useRef<THREE.PointLight>(null), word = useRef<THREE.MeshStandardMaterial>(null);
  const logo = useTexture("/logo.webp");
  logo.anisotropy = 16;
  useFrame(() => {
    const { t } = clock, o = opened(t);
    hinge.current!.rotation.x = -1.84 * o;
    if (word.current) word.current.opacity = 1 - 0.9 * risen(t); // the name steps back for the piece
    if (lamp.current) lamp.current.intensity = (GIFT ? 4.2 : 2.1) * o;
  });
  const s = lit ? { castShadow: true, receiveShadow: true } : {};
  return (
    <group>
      <mesh geometry={g.base} {...s}><Velvet /></mesh>
      <mesh geometry={g.floor} {...s}><Velvet /></mesh>
      <mesh geometry={g.rim} position={[0, BASE, 0]}><Gold /></mesh>
      {[0, 1].map((k) => <mesh key={k} geometry={g.pad} position={[0, 0.6, k ? 0.028 : -0.028]} rotation={[0, k ? Math.PI : 0, 0]} receiveShadow={lit}><Velvet color="#a08a6a" sheen="#e2cda6" /></mesh>)}
      <mesh position={[0, 0.4, 0]}><boxGeometry args={[(W - WALL) * 1.96, 0.4, (W - WALL) * 1.96]} /><Velvet color="#0d0a08" /></mesh>
      <mesh position={[0, 0.79, W + 0.015]}><boxGeometry args={[0.24, 0.16, 0.03]} /><Gold /></mesh>
      {lit && <pointLight ref={lamp} position={[0, 1.15, 0.1]} color="#ffd9a3" distance={5} decay={1.8} intensity={0} />}
      <group ref={hinge} position={[0, BASE + 0.02, -W]}>
        <group position={[0, 0, W]}>
          <mesh geometry={g.lid} {...s}><Velvet /></mesh>
          <mesh geometry={g.top} position={[0, LID - 0.1, 0]} {...s}><Velvet /></mesh>
          <mesh geometry={g.rim} position={[0, 0.015, 0]}><Gold /></mesh>
          <mesh geometry={g.lining} position={[0, LID - 0.19, 0]}><Velvet color="#1c1610" sheen="#b5976b" /></mesh>
          <mesh position={[0, LID - 0.196, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.18, 0.38]} /><meshStandardMaterial ref={word} map={logo} transparent color="#ffe9c4" emissive="#a97e42" emissiveMap={logo} emissiveIntensity={0.35} roughness={0.5} metalness={0.3} polygonOffset polygonOffsetFactor={-2} /></mesh>
          <mesh position={[0, 0.07, W + 0.02]}><boxGeometry args={[0.18, 0.13, 0.03]} /><Gold /></mesh>
        </group>
      </group>
      {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, BASE + 0.01, -W - 0.01]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.3, 16]} /><Gold /></mesh>)}
    </group>
  );
}

const star = { vertexShader: "varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec2 u; uniform float a; void main(){ float r=length(u); float c=.0016/(abs(u.x)+.004)*.0016/(abs(u.y)+.004)*90.; float g=(c+.012/(r*r*40.+.05))*smoothstep(.5,.1,r); gl_FragColor=vec4(vec3(1.,.93,.8)*g*3.,g*a); }" };
const halo = { vertexShader: "varying vec2 u; void main(){ u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec2 u; uniform float a; void main(){ float d=max(0.,1.-length(u)*2.); gl_FragColor=vec4(vec3(1.,.6,.26)*1.2,d*d*d*a); }" };


function Piece() {
  const piece = usePiece(PIECE);
  const face = pose(PIECE.form) === "face";
  const lift = useRef<THREE.Group>(null), turn = useRef<THREE.Group>(null), stars = useRef<THREE.Group>(null), glow = useRef<THREE.Mesh>(null);
  const uni = useMemo(() => ({ halo: { a: { value: 0 } }, stars: [0, 1, 2].map(() => ({ a: { value: 0 } })) }), []);
  const s = (face ? 0.52 : 0.56) / piece.radius;
  useFrame(() => {
    const { t } = clock, r = risen(t);
    const y = (face ? 0.62 + r * 1.2 : 0.84 + r * 1.02) + Math.sin((t - 4) * 1.1) * 0.02 * r;
    lift.current!.position.y = y;
    lift.current!.scale.setScalar(s * (0.86 + (face ? 0.3 : 0.4) * r));
    const k = Math.min(1, Math.max(0, (t - 1.8) / 8.8)); // one full turn between leaving the cushion and returning to it
    turn.current!.rotation.y = GIFT ? 0.22 - 1.1 * (1 - r) : Math.PI * 2 * (k - 0.6 * Math.sin(k * Math.PI * 2) / (Math.PI * 2)) - 0.12;
    uni.halo.a.value = (0.07 * opened(t) + 0.1 * r) * (GIFT ? 2.4 : 1);
    glow.current!.position.y = 1.1 + r * 0.75;
    stars.current!.position.y = y + (face ? 0 : 0.55) * (0.86 + 0.4 * r);
    uni.stars.forEach((u, i) => { u.a.value = 0.8 * Math.pow(Math.max(0, Math.sin(t * (1.5 + i * 0.45) + i * 2.1)), 16) * r; });
  });
  return (
    <>
      <mesh ref={glow} position={[0, 1.1, -0.75]}><planeGeometry args={[4.6, 4.6]} /><shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={uni.halo} {...halo} /></mesh>
      <group ref={lift}><group ref={turn}>{!EMPTY && <Jewel design={PIECE} shadow />}</group></group>
      <group ref={stars}>{[[0.02, 0, 0.8], [-0.17, -0.07, 0.42], [0.19, -0.02, 0.36]].map(([x, y, k], i) => <mesh key={i} position={[x, y, 0.36]} scale={k}><planeGeometry /><shaderMaterial transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} uniforms={uni.stars[i]} {...star} /></mesh>)}</group>
    </>
  );
}

function Stage() {
  return (
    <>
      <color attach="background" args={["#0b0a09"]} />
      <mesh position={[0, 2.2, -5]}><planeGeometry args={[40, 20]} /><shaderMaterial depthWrite={false} vertexShader={halo.vertexShader} fragmentShader="varying vec2 u; void main(){ float d=length(u*vec2(2.5,1.5)); gl_FragColor=vec4(mix(vec3(.0033,.003,.0027),vec3(.13,.1,.07),(1.-smoothstep(0.,.5,d))*smoothstep(-.125,.02,u.y)),1.); }" /></mesh>
      <spotLight position={[-3, 6.6, 4.4]} angle={0.36} penumbra={1} intensity={95} color="#fff0da" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-radius={9} />
      <spotLight position={[3.6, 5, 2]} angle={0.4} penumbra={1} intensity={26} color="#ffdcae" />
      <spotLight position={[0, 5.4, -4]} angle={0.5} penumbra={1} intensity={60} color="#ffcf93" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow><circleGeometry args={[14, 64]} /><shaderMaterial transparent vertexShader={halo.vertexShader} fragmentShader={`varying vec2 u; void main(){ float d=length(u)*2.; gl_FragColor=vec4(mix(vec3(.04,.032,.024),vec3(.0033,.003,.0027),smoothstep(0.06,.42,d)),.93*(1.-${GIFT ? "smoothstep(.24,.7,d)" : "0."})); }`} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}><planeGeometry args={[5.2, 5.2]} /><shaderMaterial transparent depthWrite={false} vertexShader={halo.vertexShader} fragmentShader="varying vec2 u; void main(){ vec2 q=abs(u)-.17; float d=length(max(q,0.)); gl_FragColor=vec4(0.,0.,0.,.9*pow(1.-smoothstep(0.,.3,d),2.2)); }" /></mesh>
    </>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useFrame(() => {
    const push = 0.5 - 0.5 * Math.cos((clock.t / LOOP) * Math.PI * 2);
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(Math.sin((clock.t / LOOP) * Math.PI * 2) * 0.16, 3.1 - 0.75 * push, (9.9 - 1.1 * push) / NEAR);
    c.lookAt(0, 1.02 + 0.3 * push, 0);
    if (GIFT) { // first the bow, close and from above; then back and down as the lid lifts
      const k = ease(clock.t, 1.7, 5.2);
      c.position.set(-0.85 + 0.85 * k + 0.08 * Math.sin(clock.t * 0.6), 4.5 - 1.75 * k, (8.2 + 1.1 * k) / NEAR);
      c.lookAt(0, 1.05 + 0.2 * k, 0);
    }
    c.setViewOffset(size.width, size.height, -SHIFT[0] * size.width, -SHIFT[1] * size.height, size.width, size.height);
  });
  return null;
}

function Film() {
  const root = useRef<any>(null);
  const g = useMemo(parts, []);
  const ribbon = GIFT ? useRibbon() : null; // fixed for the life of the page
  useEffect(() => {
    let now = 0;
    const step = () => root.current.advance((now += 1 / 30));
    Object.assign(window, {
      warm: async () => { while (!root.current) await new Promise((r) => setTimeout(r, 50)); for (let i = 0; i < 40; i++) { clock.t = GIFT ? 0 : 5; step(); await new Promise((r) => setTimeout(r, 40)); } },
      frame: (t: number, type = "image/jpeg") => { clock.t = t % LOOP; step(); return root.current.gl.domElement.toDataURL(type, 0.97); },
      ready: true,
    });
  }, []);
  return (
    <div style={{ width: Number(q.get("w")), height: Number(q.get("h")) }}>
      <Canvas frameloop="never" shadows dpr={Number(q.get("dpr") ?? 1.5)} gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }} camera={{ fov: 30, position: [0, 3, 9.6] }} onCreated={(s) => { s.gl.toneMappingExposure = 1.02; root.current = s; }}>
        <StudioLight set="stage" intensity={1} />
        <Suspense fallback={null}>
          <Rig /><Stage /><Box g={g} /><group scale={[1, -1, 1]} position={[0, -0.012, 0]}><Box g={g} lit={false} /></group><Piece />
          {ribbon && <><Ribbon r={ribbon} clock={clock} /><group scale={[1, -1, 1]} position={[0, -0.012, 0]}><Ribbon r={ribbon} clock={clock} lit={false} /></group></>}
          <Dust count={150} spread={[10, 6, 6]} size={0.7} />
          <Glow strength={0.14} radius={0.7} threshold={2.4} />
        </Suspense>
      </Canvas>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Film />);
