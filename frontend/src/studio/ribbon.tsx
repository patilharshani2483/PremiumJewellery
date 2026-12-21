/** The satin ribbon of the gift film. Four bands hold the box and meet in a bow; the bow is drawn by hand, and once it is pulled loose the cloth is simulated, so it falls the way cloth falls. */
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { lightingMap } from "../three/env";

type V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (t: number, a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** When the bow starts to slip, when the knot lets go, and when the lid is free to move. */
export const PULL = [0.85, 2.15] as const, LOOSE = 2.3, LID_FREE = 3.15;
const HALF = 1.05, TOP = 1.735, BASE_TOP = 0.97, OFF = 0.045, ROUND = 0.14;
const WIDE = 0.4, ROWS = 11, GAP = 0.04, SUB = 36;

interface Point { p: V; w: V; g: number }
interface Strip { len: number; width: number; out: V; thick: number; hold: (u: number, t: number) => Point[]; tail: V; anchored: boolean }

/** One band from the foot of the box, up its side, over the edge and in to the middle of the lid. */
function band(dir: V, reach: number): Point[] {
  const w = v(-dir.z, 0, dir.x), r = HALF + OFF, pts: Point[] = [];
  const add = (a: number, y: number) => pts.push({ p: dir.clone().multiplyScalar(a).setY(y), w, g: 1 });
  for (let y = 0.02; y < TOP - ROUND; y += 0.05) add(r, y);
  for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI / 2; add(r - ROUND + Math.cos(a) * ROUND, TOP + 0.012 - ROUND + Math.sin(a) * ROUND); }
  for (let a = r - ROUND - 0.05; a > reach; a -= 0.05) add(a, TOP + 0.012 + 0.05 * smooth(a, 0.3, 0));
  return pts;
}
const KNOT = v(0, TOP + 0.15, 0.02);
const LOOP = 2.6;
/** Half of the bow: a loop that shrinks as its tail is drawn out through the knot. */
function half(side: number): Strip {
  const start = band(v(side, 0, 0), 0.06);
  const tail = v(side * 0.5, -0.12, 0.86).normalize();
  const d = v(side, 0.44, 0.2).normalize();
  const w0 = v(0, 0.8, 0.6), w = w0.sub(d.clone().multiplyScalar(w0.dot(d))).normalize(), n = d.clone().cross(w);
  return {
    len: 2.75 + LOOP + (side < 0 ? 1.78 : 1.62), width: WIDE, out: v(side, 0, 0.12).normalize(), thick: side < 0 ? 0.02 : 0.032, tail, anchored: true,
    hold(u, t) {
      const pts = start.slice(), size = (LOOP * (1 - u)) / 2.5;
      const sway = Math.sin(t * 2.6 + side) * 0.035 * smooth(t, 0, 0.7) + 0.1 * smooth(t, 0.35, 0.85) * (1 - u);
      pts.push({ p: KNOT.clone().add(v(side * 0.04, -0.07, 0)), w: v(0, 0.3, 1).normalize(), g: 0.5 });
      if (size > 0.02) for (let k = 0; k <= 48; k++) {
        const q = k / 48, along = Math.sin(Math.PI * q), across = Math.sin(2 * Math.PI * q);
        const p = KNOT.clone().addScaledVector(d, size * along).addScaledVector(n, -side * size * 0.3 * across);
        p.y += sway * along - 0.16 * size * along * along;
        p.z += sway * 0.6 * along;
        pts.push({ p, w, g: 0.36 + 0.74 * Math.pow(along, 0.8) });
      }
      pts.push({ p: KNOT.clone().addScaledVector(tail, 0.1).add(v(0, -0.03, 0)), w: v(0.86, 0, -side * 0.5).normalize(), g: 0.5 }, { p: KNOT.clone().addScaledVector(tail, 0.22).add(v(0, -0.06, 0)), w: v(0.86, 0, -side * 0.5).normalize(), g: 0.7 });
      return pts;
    },
  };
}
const plain = (z: number): Strip => ({ len: 2.66, width: WIDE, out: v(0.1 * z, 0, z).normalize(), thick: 0.014, tail: v(0, 0, -z), anchored: true, hold: () => band(v(0, 0, z), 0) });
const knot: Strip = {
  len: 0.95, width: 0.3, out: v(0.25, 0, 1).normalize(), thick: 0.04, tail: v(0, -1, 0), anchored: false,
  hold(_, t) {
    const s = 1 + 0.35 * smooth(t, PULL[1] - 0.35, LOOSE), pts: Point[] = [];
    for (let k = 0; k <= 40; k++) { const a = -Math.PI * 0.6 + (k / 40) * Math.PI * 2.15; pts.push({ p: KNOT.clone().add(v(0, Math.sin(a) * 0.155 * s + 0.005, Math.cos(a) * 0.135 * s)), w: v(1, 0, 0), g: 0.72 + 0.12 * Math.cos(a) }); }
    return pts;
  },
};

class Cloth {
  n: number; x: Float32Array; prev: Float32Array; free: Float32Array; links: number[][] = []; pair = new Int32Array(0); span = new Float32Array(0);
  geo = new THREE.BufferGeometry(); length: number;
  constructor(private s: Strip) {
    this.length = s.len;
    this.n = Math.round(s.len / GAP) + 1;
    const count = this.n * ROWS, uv = new Float32Array(count * 2), index: number[] = [];
    this.x = new Float32Array(count * 3); this.prev = new Float32Array(count * 3); this.free = new Float32Array(count);
    const at = (i: number, j: number) => i * ROWS + j, dw = s.width / (ROWS - 1);
    for (let i = 0; i < this.n; i++) for (let j = 0; j < ROWS; j++) {
      uv.set([i / (this.n - 1), j / (ROWS - 1)], at(i, j) * 2);
      const link = (a: number, b: number, rest: number, soft: number) => this.links.push([at(i, j), at(a, b), rest, soft]);
      if (i + 1 < this.n) link(i + 1, j, GAP, 0);
      if (j + 1 < ROWS) link(i, j + 1, dw, 0);
      if (i + 1 < this.n && j + 1 < ROWS) { link(i + 1, j + 1, Math.hypot(GAP, dw), 4e-5); this.links.push([at(i + 1, j), at(i, j + 1), Math.hypot(GAP, dw), 4e-5]); index.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
      if (i + 3 < this.n) link(i + 3, j, GAP * 3, 6e-4);
      if (j + 4 < ROWS) link(i, j + 4, dw * 4, 1e-4);
    }
    this.pair = Int32Array.from(this.links.flatMap(([a, b]) => [a, b]));
    this.span = Float32Array.from(this.links.flatMap(([, , rest, soft]) => [rest, soft]));
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.x, 3));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(index);
    this.place(0, 0, true);
    this.prev.set(this.x);
  }
  /** Puts the part that is still tied exactly where the hand-drawn bow wants it. */
  place(u: number, t: number, all = false) {
    const pts = this.s.hold(u, t), c = new THREE.Vector3(), w = new THREE.Vector3(), nn = new THREE.Vector3(), tan = new THREE.Vector3();
    let k = 0, done = 0, seg = pts[1].p.distanceTo(pts[0].p);
    for (let i = 0; i < this.n; i++) {
      const s = i * GAP;
      while (k < pts.length - 2 && done + seg < s) { done += seg; k++; seg = pts[k + 1].p.distanceTo(pts[k].p); }
      const past = s - done - seg, tied = past <= 0;
      if (!tied && !all) { for (let j = 0; j < ROWS; j++) this.free[i * ROWS + j] = 1; continue; }
      const f = Math.min(1, (s - done) / (seg || 1)), a = pts[k], b = pts[k + 1];
      c.lerpVectors(a.p, b.p, f); w.lerpVectors(a.w, b.w, f).normalize();
      tan.subVectors(b.p, a.p).normalize(); nn.crossVectors(tan, w).normalize();
      const g = a.g + (b.g - a.g) * f;
      if (!tied) { c.addScaledVector(this.s.tail, past); c.y = Math.max(c.y, TOP + 0.05); }
      for (let j = 0; j < ROWS; j++) {
        const q = j / (ROWS - 1) - 0.5, id = i * ROWS + j, fold = Math.cos(q * Math.PI * 6) * 0.05 * Math.max(0, 1 - g) * (tied ? 1 : 0);
        this.x[id * 3] = c.x + w.x * q * this.s.width * g + nn.x * fold;
        this.x[id * 3 + 1] = c.y + w.y * q * this.s.width * g + nn.y * fold;
        this.x[id * 3 + 2] = c.z + w.z * q * this.s.width * g + nn.z * fold;
        this.free[id] = tied ? 0 : 1;
      }
    }
  }
  step(t: number, dt: number) {
    const { x, prev, free, s } = this, loose = t >= LOOSE, count = this.n * ROWS;
    const before = x.slice();
    if (loose) for (let id = 0; id < count; id++) free[id] = s.anchored && id < ROWS * 2 ? 0 : 1;
    const since = t - LOOSE, drag = Math.exp(-(loose ? 1.5 : 3) * dt);
    for (let id = 0; id < count; id++) {
      if (!free[id]) continue;
      const i = id * 3, high = x[i + 1] > TOP - 0.2;
      // A light draw from unseen hands: first on the tails, then on whatever still lies on the lid.
      const pull = loose ? (high ? 7 * smooth(since, 0, 0.25) : 1.2 * (1 - smooth(since, 0.5, 1.1))) : t > PULL[0] ? 2.5 : 0;
      const dir = loose ? s.out : s.tail;
      const ax = dir.x * pull, az = dir.z * pull, ay = -8.5 + (loose && high ? 9 * (1 - smooth(since, 0.05, 0.3)) : 0);
      const floor = x[i + 1] < s.thick + 0.012 ? Math.exp(-9 * dt) : 1;
      const a = [ax, ay, az];
      for (let k = 0; k < 3; k++) { const vel = (x[i + k] - prev[i + k]) * drag * (k === 1 ? 1 : floor); x[i + k] += vel + a[k] * dt * dt; }
    }
    prev.set(before);
    if (!loose) this.place(smooth(t, PULL[0], PULL[1]), t);
    const top = t < LID_FREE ? TOP : BASE_TOP, r = 0.12;
    for (let pass = 0; pass < 3; pass++) {
      const { pair, span } = this;
      for (let q = 0; q < pair.length; q += 2) {
        const a = pair[q], b = pair[q + 1], rest = span[q], soft = span[q + 1];
        const wa = free[a], wb = free[b], sum = wa + wb;
        if (!sum) continue;
        const A = a * 3, B = b * 3, dx = x[B] - x[A], dy = x[B + 1] - x[A + 1], dz = x[B + 2] - x[A + 2], l = Math.hypot(dx, dy, dz) || 1e-6;
        const k = (l - rest) / l / (sum + soft / (dt * dt) * 0.02);
        x[A] += dx * k * wa; x[A + 1] += dy * k * wa; x[A + 2] += dz * k * wa;
        x[B] -= dx * k * wb; x[B + 1] -= dy * k * wb; x[B + 2] -= dz * k * wb;
      }
      for (let id = 0; id < count; id++) {
        if (!free[id]) continue;
        const i = id * 3;
        // the box, as a solid with rounded edges
        const h = HALF + 0.015 - r, qx = Math.abs(x[i]) - h, qy = Math.abs(x[i + 1] - top / 2) - (top / 2 - r), qz = Math.abs(x[i + 2]) - h;
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0), o = Math.hypot(ox, oy, oz);
        const dist = o + Math.min(Math.max(qx, qy, qz), 0) - r, push = s.thick - dist;
        if (push > 0) {
          if (o > 1e-5) { x[i] += (Math.sign(x[i]) * ox / o) * push; x[i + 1] += (Math.sign(x[i + 1] - top / 2) * oy / o) * push; x[i + 2] += (Math.sign(x[i + 2]) * oz / o) * push; }
          else if (qy >= qx && qy >= qz) x[i + 1] += push; else if (qx >= qz) x[i] += Math.sign(x[i]) * push; else x[i + 2] += Math.sign(x[i + 2]) * push;
        }
        if (x[i + 1] < s.thick) x[i + 1] = s.thick;
      }
    }
  }
  finish() { this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere(); }
}

/** Weave, selvedge and, on a tail, the swallow cut at its end. */
function satin(length: number, cut: boolean) {
  const W = 2048, H = 256, make = (draw: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = W; c.height = H; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.anisotropy = 16; return t; };
  const end = (0.2 / length) * W;
  const notch = (x: CanvasRenderingContext2D) => { if (!cut) return; x.globalCompositeOperation = "destination-out"; x.beginPath(); x.moveTo(W + 1, 0); x.lineTo(W - end, H / 2); x.lineTo(W + 1, H); x.fill(); };
  const map = make((x) => {
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "90,55,15" : "255,244,214"},${Math.random() * 0.07})`; x.fillRect(Math.random() * W, Math.random() * H, 200 + Math.random() * 700, 1); }
    for (const y of [0, H - 13]) { x.fillStyle = "rgba(120,74,22,.42)"; x.fillRect(0, y, W, 13); x.fillStyle = "rgba(255,236,190,.55)"; x.fillRect(0, y ? y - 3 : 13, W, 3); }
    notch(x);
  });
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function useRibbon() {
  return useMemo(() => {
    const strips = [plain(-1), plain(1), half(-1), half(1), knot], build = () => strips.map((s) => new Cloth(s));
    let cloths = build(), now = -1.6;
    const geos = cloths.map(() => new THREE.BufferGeometry());
    const share = () => cloths.forEach((c, i) => geos[i].copy(c.geo));
    /** Plays the cloth forward to a moment. It starts early so the tails have settled when the film begins. */
    const to = (t: number) => {
      if (t < now - 1e-4) { cloths = build(); now = -1.6; }
      const dt = 1 / 30 / SUB;
      while (now < t - 1e-6) { now += dt; for (const c of cloths) c.step(now, dt); }
      cloths.forEach((c) => c.finish());
      share();
    };
    share();
    return { geos, to, maps: strips.map((s) => satin(s.len, s === strips[2] || s === strips[3])) };
  }, []);
}
export function Ribbon({ r, clock, lit = true }: { r: ReturnType<typeof useRibbon>; clock: { t: number }; lit?: boolean }) {
  useFrame(() => { if (lit) r.to(clock.t); }, -1);
  return <>{r.geos.map((g, i) => (
    <mesh key={i} geometry={g} castShadow={lit} receiveShadow={lit} frustumCulled={false}>
      <meshPhysicalMaterial map={r.maps[i]} alphaTest={0.5} color="#7f5c2a" side={THREE.DoubleSide} metalness={0.55} roughness={0.36} anisotropy={0.75} anisotropyRotation={Math.PI / 2} sheen={0.35} sheenColor="#ffd78c" sheenRoughness={0.35} envMap={lightingMap("stage")} envMapIntensity={0.62} />
    </mesh>
  ))}</>;
}
