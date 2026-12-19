import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CREST } from "./crest";
import { cutRadius, gemGeometry, type Cut } from "./gems";

export type PartKind = "metal" | "gem" | "accent" | "pearl";
export interface Part {
  kind: PartKind;
  geometry: THREE.BufferGeometry;
}
export interface Piece {
  parts: Part[];
  radius: number;
  centre: THREE.Vector3;
  minY: number;
}

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
export const TAU = Math.PI * 2;

type Path = (t: number) => THREE.Vector3;
type Rot = [number, number, number];


/** A jeweller's bench: accumulates metal, stones and pearls, then fuses each into one geometry. */
export class Bench {
  private seed = 7;
  private jitter() {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed / 2147483647 - 0.5) * 0.2;
  }
  private bins: Record<PartKind, THREE.BufferGeometry[]> = { metal: [], gem: [], accent: [], pearl: [] };
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];

  within(m: THREE.Matrix4, fn: () => void) {
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    fn();
    this.stack.pop();
  }
  at(p: THREE.Vector3, r: Rot, fn: () => void) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r));
    this.within(new THREE.Matrix4().compose(p, q, V(1, 1, 1)), fn);
  }
  /** Turn a +Y-facing setting toward the viewer (+Z), long axis up. */
  facing(p: THREE.Vector3, fn: () => void) {
    this.within(new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)).setPosition(p), fn);
  }
  add(kind: PartKind, geo: THREE.BufferGeometry, m?: THREE.Matrix4) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    if (m) g.applyMatrix4(m);
    g.applyMatrix4(this.stack[this.stack.length - 1]);
    this.bins[kind].push(g);
  }

  /** Sweep a (super)elliptical section along a path. Section = [half-width, half-height along normal]. */
  sweep(
    path: Path,
    section: (t: number) => [number, number],
    opts: { segs?: number; radial?: number; closed?: boolean; normal?: Path; square?: number } = {},
  ) {
    const { segs = 96, radial = 14, closed = false, normal, square = 2 } = opts;
    const pos: number[] = [];
    const idx: number[] = [];
    const rows = closed ? segs : segs + 1;
    const e = 1e-3;
    let prevN: THREE.Vector3 | null = null;
    for (let i = 0; i < rows; i++) {
      const t = i / segs;
      const p = path(t);
      const a = path(closed ? (t - e + 1) % 1 : Math.max(0, t - e));
      const b = path(closed ? (t + e) % 1 : Math.min(1, t + e));
      const tan = b.sub(a).normalize();
      const n: THREE.Vector3 = (normal ? normal(t) : prevN ?? (Math.abs(tan.y) < 0.9 ? UP : V(1, 0, 0))).clone();
      n.addScaledVector(tan, -n.dot(tan)).normalize();
      prevN = n;
      const side = new THREE.Vector3().crossVectors(tan, n);
      const [w, h] = section(t);
      for (let j = 0; j < radial; j++) {
        const th = (j / radial) * TAU;
        const c = Math.cos(th);
        const s = Math.sin(th);
        const k = square === 2 ? 1 : Math.pow(Math.pow(Math.abs(c), square) + Math.pow(Math.abs(s), square), -1 / square);
        const v = p.clone().addScaledVector(side, c * w * k).addScaledVector(n, s * h * k);
        pos.push(v.x, v.y, v.z);
      }
    }
    for (let i = 0; i < segs; i++) {
      const i2 = closed ? (i + 1) % segs : i + 1;
      for (let j = 0; j < radial; j++) {
        const j2 = (j + 1) % radial;
        idx.push(i * radial + j, i * radial + j2, i2 * radial + j, i * radial + j2, i2 * radial + j2, i2 * radial + j);
      }
    }
    if (!closed) {
      for (const row of [0, segs]) {
        const c = path(row / segs);
        const ci = pos.length / 3;
        pos.push(c.x, c.y, c.z);
        for (let j = 0; j < radial; j++) {
          const q = row * radial + j;
          const r = row * radial + ((j + 1) % radial);
          if (row) idx.push(ci, q, r);
          else idx.push(ci, r, q);
        }
      }
    }
    // the first side triangle must face away from the path
    const A = V(pos[0], pos[1], pos[2]);
    const B = V(...(pos.slice(3, 6) as Rot));
    const C = V(...(pos.slice(radial * 3, radial * 3 + 3) as Rot));
    if (B.sub(A).cross(C.sub(A)).dot(A.clone().sub(path(0))) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add("metal", g);
  }

  wire(a: THREE.Vector3, b: THREE.Vector3, r: number) {
    this.sweep((t) => a.clone().lerp(b, t), () => [r, r], { segs: 2, radial: 10 });
  }
  ball(p: THREE.Vector3, r: number, kind: PartKind = "metal", w = 14) {
    this.add(kind, new THREE.SphereGeometry(r, w, Math.ceil(w * 0.7)), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
  }
  torus(p: THREE.Vector3, R: number, r: number, rot: Rot = [0, 0, 0], seg = 40, scale: Rot = [1, 1, 1]) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
    this.add("metal", new THREE.TorusGeometry(R, r, 10, seg), new THREE.Matrix4().compose(p, q, V(...scale)));
  }

  /** Stone with its table facing `dir`; `up` is the long axis of the cut. */
  gem(p: THREE.Vector3, dir: THREE.Vector3, size: number, cut: Cut = "round", kind: PartKind = "gem", up = UP, detail = 1) {
    const y = dir.clone().normalize();
    // hand-set melee never sits perfectly level: that is what makes pavé scintillate
    if (detail === 1) y.add(V(this.jitter(), this.jitter(), this.jitter())).normalize();
    const z = up.clone().addScaledVector(y, -up.dot(y));
    if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z);
    if (z.lengthSq() < 1e-6) z.set(1, 0, 0);
    z.normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    this.add(kind, gemGeometry(cut, detail), new THREE.Matrix4().makeBasis(x, y, z).scale(V(size, size, size)).setPosition(p));
  }

  /** Centre stone in a claw basket: table +Y, long axis +Z. */
  setStone(size: number, cut: Cut, kind: PartKind = "gem", claws = cut === "round" ? 6 : 4, depth = 0.95) {
    this.gem(V(), UP, size, cut, kind, V(0, 0, 1), 3);
    const r = size * 0.05;
    const H = Math.PI / 2;
    const angles =
      cut === "pear" ? [H, -0.35, Math.PI + 0.35, -H - 0.5, -H + 0.5]
      : cut === "marquise" ? [H, -H, 0.35, Math.PI - 0.35, -0.35, Math.PI + 0.35]
      : cut === "heart" ? [-H, 0.62, Math.PI - 0.62, -0.35, Math.PI + 0.35]
      : Array.from({ length: claws }, (_, i) => ((i + 0.5) / claws) * TAU);
    for (const a of angles) {
      const R = cutRadius(cut, a) * size;
      const on = (f: number, y: number) => V(Math.cos(a) * R * f, size * y, Math.sin(a) * R * f);
      const tip = on(0.9, 0.15);
      const curve = new THREE.CatmullRomCurve3([on(0.34, -depth), on(0.74, -0.5), on(1.03, -0.06), tip]);
      this.sweep((t) => curve.getPoint(t), () => [r, r], { segs: 14, radial: 8 });
      this.ball(tip, r * 1.25, "metal", 10);
    }
    this.outline(cut, size * 0.72, -0.46 * size, r * 0.95, r * 0.95);
    this.outline(cut, size * 0.42, (-depth + 0.04) * size, r * 0.95, r * 0.95);
  }

  /** Wire following the outline of a cut. */
  outline(cut: Cut, size: number, y: number, w: number, h: number, offset = 0, square = 2) {
    this.sweep(
      (t) => {
        const a = t * TAU;
        const R = cutRadius(cut, a) * size + offset;
        return V(Math.cos(a) * R, y, Math.sin(a) * R);
      },
      () => [w, h],
      { segs: 108, radial: 10, closed: true, normal: () => UP, square },
    );
  }

  /** Halo of melee around a cut outline (table +Y). */
  halo(size: number, cut: Cut, gemR: number, kind: PartKind = "accent") {
    const pts: THREE.Vector3[] = [];
    const M = 240;
    for (let i = 0; i < M; i++) {
      const a = (i / M) * TAU;
      const R = cutRadius(cut, a) * size + gemR * 1.25;
      pts.push(V(Math.cos(a) * R, 0, Math.sin(a) * R));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const n = Math.max(8, Math.round(curve.getLength() / (gemR * 2.16)));
    this.outline(cut, size, -gemR * 0.5, gemR * 1.16, gemR * 0.62, gemR * 1.25, 4);
    for (let i = 0; i < n; i++) {
      this.gem(curve.getPointAt(i / n).setY(gemR * 0.12), UP, gemR * 0.93, "round", kind);
      const q = curve.getPointAt((i + 0.5) / n);
      const out = q.clone().setY(0).normalize();
      for (const s of [-1, 1]) this.ball(q.clone().addScaledVector(out, s * gemR * 0.72).setY(gemR * 0.18), gemR * 0.17, "metal", 6);
    }
  }

  chain(curve: THREE.Curve<THREE.Vector3>, link: number, wire: number, stretch = 1.45) {
    const n = Math.round(curve.getLength() / (link * 1.28 * stretch));
    const geo = new THREE.TorusGeometry(link * 0.62, wire, 7, 16);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), curve.getTangentAt(u));
      const roll = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? 0.55 : -0.95);
      this.add("metal", geo, new THREE.Matrix4().compose(curve.getPointAt(u), q.multiply(roll), V(stretch, 1, 1)));
    }
  }

  flower(size: number, petals: number, petalKind: PartKind, centreKind: PartKind) {
    this.ball(V(0, -size * 0.14, 0), size * 0.3);
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * TAU + Math.PI / 2;
      const d = V(Math.cos(a), 0, Math.sin(a));
      const s = V(Math.cos(a + Math.PI / petals), 0, Math.sin(a + Math.PI / petals));
      this.gem(d.clone().multiplyScalar(size * 0.66), UP.clone().addScaledVector(d, -0.28), size * (petals > 6 ? 0.28 : 0.33), "marquise", petalKind, d, 2);
      this.ball(d.clone().multiplyScalar(size * 1.12).setY(size * 0.12), size * 0.05, "metal", 10);
      this.ball(s.clone().multiplyScalar(size * 0.62).setY(size * 0.06), size * 0.055, "metal", 10);
      this.sweep((t) => d.clone().multiplyScalar(size * (0.2 + t * 0.85)).setY(-size * 0.2), () => [size * 0.14, size * 0.05], { segs: 6, radial: 8 });
    }
    this.torus(V(0, size * 0.04, 0), size * 0.235, size * 0.045, [Math.PI / 2, 0, 0], 32);
    this.gem(V(0, size * 0.1, 0), UP, size * 0.23, "round", centreKind, V(0, 0, 1), 2);
  }

  /** The crest, lying in XZ facing +Y with ears toward +Z. */
  crest(size: number, wire: number, eye: PartKind, pave: PartKind | null) {
    const P = CREST.map(([x, y]) => V(x * size, 0, y * size));
    const curve = roundedPolygon(P, size * 0.055);
    const path: Path = (t) => curve.getPointAt(t % 1);
    if (pave) {
      this.sweep(path, () => [wire * 1.55, wire * 1.05], { segs: 240, radial: 12, closed: true, normal: () => UP, square: 4 });
      const r = wire * 1.16;
      const n = Math.round(curve.getLength() / (r * 2.16));
      for (let i = 0; i < n; i++) this.gem(curve.getPointAt(i / n).setY(wire), UP, r, "round", pave);
    } else {
      this.sweep(path, () => [wire * 1.25, wire], { segs: 240, radial: 12, closed: true, normal: () => UP });
    }
    const c = V(0, 0, -size * 0.14);
    this.wire(P[0], V(0, 0, size * 0.38), wire * 0.55);
    this.wire(P[4], V(0, 0, -size * 0.66), wire * 0.55);
    this.within(new THREE.Matrix4().makeTranslation(c), () => {
      this.gem(V(0, wire * 0.4, 0), UP, size * 0.35, "marquise", eye, V(0, 0, 1), 3);
      this.outline("marquise", size * 0.365, 0, wire * 0.55, wire * 0.8);
    });
  }

  /** Ring shank standing in the XY plane. */
  shank(R: number, w: number, h: number, taper = 0.35, square = 2.6) {
    this.sweep(
      (t) => V(Math.sin(t * TAU) * R, Math.cos(t * TAU) * R, 0),
      (t) => {
        const k = Math.pow(Math.max(0, Math.cos(t * TAU)), 2) * taper;
        return [w * (1 - k), h * (1 + k * 0.25)];
      },
      { segs: 160, radial: 20, closed: true, normal: (t) => V(Math.sin(t * TAU), Math.cos(t * TAU), 0), square },
    );
  }

  /** Pavé along an arc of a ring standing in XY. */
  pave(R: number, gemR: number, from: number, to: number, kind: PartKind) {
    const n = Math.floor(((to - from) * R) / (gemR * 2.12));
    const step = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const a = from + step * (i + 0.5);
      const d = V(Math.sin(a), Math.cos(a), 0);
      this.gem(d.clone().multiplyScalar(R), d, gemR * 0.95, "round", kind, V(0, 0, 1));
      const q = V(Math.sin(a + step / 2), Math.cos(a + step / 2), 0).multiplyScalar(R + gemR * 0.08);
      for (const s of [-1, 1]) this.ball(q.clone().setZ(s * gemR * 0.74), gemR * 0.18, "metal", 6);
    }
  }

  /** A line of individually box-set stones. */
  riviere(curve: THREE.Curve<THREE.Vector3>, r: number, out: (p: THREE.Vector3) => THREE.Vector3, size: (u: number) => number, kind: PartKind) {
    const len = curve.getLength();
    let d = 0;
    while (d < len - r) {
      const u = d / len;
      const s = r * size(u);
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const o = out(p).normalize();
      o.addScaledVector(t, -o.dot(t)).normalize();
      const side = new THREE.Vector3().crossVectors(o, t).normalize();
      const on = (x: number, y: number, z: number) =>
        p.clone().addScaledVector(t, x * s).addScaledVector(side, y * s).addScaledVector(o, z * s);
      this.gem(on(0, 0, 0.2), o, s * 0.95, "round", kind, t);
      this.sweep((k) => on(Math.cos(k * TAU) * 0.98, Math.sin(k * TAU) * 0.98, 0.02), () => [s * 0.07, s * 0.16], {
        segs: 24, radial: 6, closed: true, normal: () => o,
      });
      for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) this.ball(on(i * 0.67, j * 0.67, 0.32), s * 0.13, "metal", 7);
      d += s * 2.1;
    }
  }

  finish(): Piece {
    const parts: Part[] = [];
    const box = new THREE.Box3();
    for (const kind of Object.keys(this.bins) as PartKind[]) {
      if (!this.bins[kind].length) continue;
      const geometry = mergeGeometries(this.bins[kind], false)!;
      // the refraction material expects an indexed geometry and unpacks it itself
      if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      box.union(geometry.boundingBox!);
      parts.push({ kind, geometry });
    }
    const size = box.getSize(V());
    return { parts, centre: box.getCenter(V()), radius: Math.max(size.x, size.y, size.z * 0.8) / 2, minY: box.min.y };
  }
}

function roundedPolygon(pts: THREE.Vector3[], r: number) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const n = pts.length;
  const corners = pts.map((p, i) => {
    const toward = (q: THREE.Vector3) => q.clone().sub(p).normalize().multiplyScalar(r).add(p);
    return [toward(pts[(i + n - 1) % n]), p, toward(pts[(i + 1) % n])] as const;
  });
  corners.forEach(([a, p, b], i) => {
    path.add(new THREE.QuadraticBezierCurve3(a, p, b));
    path.add(new THREE.LineCurve3(b, corners[(i + 1) % n][0]));
  });
  return path;
}
