/** Renders the site's film, transparent cut-outs and silk backdrops. Driven by tools/assets.ts; not part of the production bundle. */
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MeshRefractionMaterial } from "@react-three/drei";
import * as THREE from "three";
import { Jewel, StudioLight, usePiece } from "../three/Jewel";
import { lightingMap } from "../three/env";
import { gemGeometry } from "../three/gems";
import { pose, type Design } from "../three/jewels";
import { Drift, Dust } from "../three/Scenes";

const q = new URLSearchParams(location.search);
type Job = { kind: "cut"; design: Design } | { kind: "film"; scene: "stone" | "ring" | "jhumka" | "crest" };
const clock = { t: 0 };

function Cut({ design }: { design: Design }) {
  const piece = usePiece(design);
  const p = pose(design.form);
  const camera = useThree((s) => s.camera);
  const s = 1.36 / piece.radius;
  useEffect(() => {
    camera.position.set(0, p === "face" ? 0.25 : p === "lying" ? 3 : 2.6, 6.2);
    camera.lookAt(0, 0, 0);
  }, [camera, p]);
  return <><StudioLight set="studio" intensity={1.05} /><group scale={s} rotation={p === "face" ? [0, -0.16, 0] : p === "lying" ? [0.1, -0.35, 0.04] : [0, -0.55, 0]}><Jewel design={design} /></group></>;
}

const SCENES: Record<string, { design?: Design; scale?: number; y?: number; from: [number, number, number]; to: [number, number, number]; lookA: number; lookB: number; spin: [number, number] }> = {
  stone: { from: [1.2, 2.4, 5.4], to: [-0.6, 1.8, 3.9], lookA: 0, lookB: 0.02, spin: [0, 0.9] },
  ring: { design: { form: "solitaire", metal: "yellow", stone: "diamond", cut: "round" }, scale: 1.5, from: [-1.5, 2.1, 2.9], to: [0.7, 1.5, 3.9], lookA: 1.05, lookB: 0.45, spin: [-0.9, 0.1] },
  jhumka: { design: { form: "jhumka", metal: "yellow", stone: "ruby", cut: "round", accent: "diamond" }, scale: 1.6, from: [1.1, 0.5, 6.2], to: [-0.7, -0.2, 4.9], lookA: 0.15, lookB: -0.1, spin: [0.35, -0.3] },
  crest: { design: { form: "cat-ring", metal: "yellow", stone: "ruby", cut: "marquise", accent: "diamond" }, scale: 1.5, from: [0.9, 1.6, 3.0], to: [0, 1.9, 5.2], lookA: 0.9, lookB: 0.25, spin: [0.6, -0.1] },
};
function Film({ scene }: { scene: string }) {
  const c = SCENES[scene];
  const ref = useRef<THREE.Group>(null);
  const gem = useMemo(() => gemGeometry("round", 2), []);
  useFrame(({ camera }) => {
    const k = clock.t;
    const e = k * k * (3 - 2 * k) * 0.6 + k * 0.4;
    const m = THREE.MathUtils.lerp;
    camera.position.set(m(c.from[0], c.to[0], e), m(c.from[1], c.to[1], e), m(c.from[2], c.to[2], e));
    camera.lookAt(0, m(c.lookA, c.lookB, e), 0);
    if (ref.current) { ref.current.rotation.y = m(c.spin[0], c.spin[1], e); if (scene === "jhumka") ref.current.rotation.z = Math.sin(k * 7) * 0.035 * (1 - k * 0.5); }
  });
  return (
    <>
      <StudioLight set="stage" intensity={1.35} />
      <Backdrop />
      <group ref={ref}>
        {c.design ? <Piece design={c.design} size={c.scale!} /> : <mesh geometry={gem} rotation={[0.42, 0, 0.12]} scale={1.25}><MeshRefractionMaterial envMap={lightingMap("stage")} bounces={4} ior={2.4} fresnel={0.5} aberrationStrength={0.05} color="#ffffff" toneMapped /></mesh>}
      </group>
      <group position={[0, 0, -1.4]}><Drift n={scene === "jhumka" ? 26 : 16} /></group>
      <Dust count={340} spread={[12, 6, 6]} />
    </>
  );
}
function Piece({ design, size }: { design: Design; size: number }) {
  const piece = usePiece(design);
  return <group scale={size / piece.radius}><Jewel design={design} /></group>;
}
function Backdrop() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const c = document.createElement("canvas"); c.width = 960; c.height = 540;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(560, 240, 20, 480, 290, 640);
    g.addColorStop(0, "#861f3a"); g.addColorStop(0.42, "#48091a"); g.addColorStop(1, "#140104");
    x.fillStyle = g; x.fillRect(0, 0, 960, 540);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    scene.background = t;
    return () => { scene.background = null; };
  }, [scene]);
  return null;
}

/** Satin: a warped height field lit across its folds. */
function silk(dark: string, mid: string, light: string, w: number, h: number, seed: number, scale = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const gl = c.getContext("webgl", { preserveDrawingBuffer: true })!;
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)!); return o; };
  const p = gl.createProgram()!;
  gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float s,z;uniform vec3 A,B,C;
    float h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float f(vec2 p){return n(p)*.62+n(p*2.03+7.)*.28+n(p*4.1+3.)*.1;}
    float H(vec2 p){p=mat2(.82,.57,-.57,.82)*p;vec2 a=vec2(p.x*.34,p.y);float w=f(a*1.1+s)*1.5+f(vec2(p.x*.18,p.y*.5)+s*2.)*1.6;float d=p.y*1.5+w*2.1+p.x*.22;return sin(d*2.3)*.42+sin(d*4.9+w*3.+1.)*.13+n(vec2(p.x*.5,p.y*1.6)+w+s)*.28;}
    void main(){vec2 u=gl_FragCoord.xy/r.y*2.*z;float e=.006;float a=H(u);vec3 N=normalize(vec3(a-H(u+vec2(e,0)),a-H(u+vec2(0,e)),e*1.35));
    vec3 L=normalize(vec3(-.45,.75,.62));float d=clamp(dot(N,L),0.,1.);vec3 V=vec3(0,0,1);vec3 T=normalize(cross(N,vec3(.6,.8,0.)));float k=dot(T,normalize(L+V));float sp=pow(sqrt(max(0.,1.-k*k)),26.)*d;
    vec3 col=mix(A,B,smoothstep(.0,.95,d));col=mix(col,C,sp*.5);col*=.82+.25*a;col+=(h(gl_FragCoord.xy*.37)-.5)*.012;gl_FragColor=vec4(col,1);}`));
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(p, "a"), 2, gl.FLOAT, false, 0, 0);
  const rgb = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255) as [number, number, number];
  gl.viewport(0, 0, w, h);
  gl.uniform2f(gl.getUniformLocation(p, "r"), w, h); gl.uniform1f(gl.getUniformLocation(p, "s"), seed); gl.uniform1f(gl.getUniformLocation(p, "z"), scale);
  gl.uniform3f(gl.getUniformLocation(p, "A"), ...rgb(dark)); gl.uniform3f(gl.getUniformLocation(p, "B"), ...rgb(mid)); gl.uniform3f(gl.getUniformLocation(p, "C"), ...rgb(light));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return c.toDataURL("image/png");
}

function Studio() {
  const [job, setJob] = useState<Job | null>(null);
  const root = useRef<any>(null);
  useEffect(() => {
    let now = 0;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const snap = (type: string) => root.current.gl.domElement.toDataURL(type, 0.96);
    Object.assign(window, {
      silk, ready: true,
      load: async (j: Job) => { setJob(j); await wait(700); for (let i = 0; i < 40; i++) root.current.advance((now += 1 / 24)); },
      frame: (k: number) => { clock.t = k; root.current.advance((now += 1 / 24)); return snap("image/jpeg"); },
      still: () => { root.current.advance((now += 1 / 24)); return snap("image/png"); },
    });
  }, []);
  return (
    <div style={{ width: Number(q.get("w")), height: Number(q.get("h")) }}>
      <Canvas frameloop="never" dpr={1} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }} camera={{ fov: 30, position: [0, 0, 6] }} onCreated={(s) => { s.gl.toneMappingExposure = 1.08; root.current = s; }}>
        {job?.kind === "cut" && <Cut key={JSON.stringify(job.design)} design={job.design} />}
        {job?.kind === "film" && <Film key={job.scene} scene={job.scene} />}
      </Canvas>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Studio />);
