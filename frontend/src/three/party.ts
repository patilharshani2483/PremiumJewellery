import * as THREE from "three";
import { Bench, TAU, UP, V, type PartKind } from "./bench";
import { cutRadius, type Cut } from "./gems";
import type { Design } from "./jewels";

/** Party wear: collars that go all the way round the neck, sets with their earrings, and the big festive shapes. */
export const PARTY_FORMS = ["kundan-collar", "grand-set", "fringe-set", "mala-set", "pearl-choker", "chandbali", "cocktail", "kundan-bangle"] as const;

const front = V(0, 0, 1);
const H = Math.PI / 2;

/** Kundan setting: a flat stone sunk in a gold wall, with granules round it. Stone faces +Y, long axis +Z. */
function bezel(b: Bench, size: number, cut: Cut, kind: PartKind, beads = 0) {
  b.gem(V(0, size * 0.1, 0), UP, size, cut, kind, front, 3);
  b.outline(cut, size, 0, size * 0.14, size * 0.3, size * 0.08);
  b.outline(cut, size * 0.45, -size * 0.24, size * 0.5, size * 0.07);
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * TAU;
    const r = cutRadius(cut, a) * size + size * 0.32;
    b.ball(V(Math.cos(a) * r, 0, Math.sin(a) * r), size * 0.13, "metal", 8);
  }
}

/** A line round the neck, lowest in front. Angle 0 is the front. */
function neck(W: number, D: number, drop: number, bow = 1.4) {
  const at = (a: number) => V(W * Math.sin(a), -drop * ((1 + Math.cos(a)) / 2) ** bow, D * Math.cos(a));
  const out = (a: number, tilt = 0.32) => V(Math.sin(a) / W, 0, Math.cos(a) / D).normalize().setY(tilt).normalize();
  /** Draw at angle `a`, `k` below the line, facing out: local +Y looks at the viewer, +Z points up. */
  const on = (b: Bench, a: number, k: number, fn: () => void, lift = 0) => {
    const o = out(a);
    const up = UP.clone().addScaledVector(o, -o.y).normalize();
    b.within(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(o, up), o, up).setPosition(at(a).addScaledVector(up, -k).addScaledVector(o, lift)), fn);
  };
  const line = (from: number, to: number) => new THREE.CatmullRomCurve3(Array.from({ length: 72 }, (_, i) => at(from + ((to - from) * i) / 71)));
  /** Spread n places over the front arc, evenly by length. The callback also gets 0 in the middle to 1 at the ends. */
  const along = (n: number, reach: number, fn: (a: number, off: number, i: number) => void) => {
    const c = line(-reach, reach);
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1);
      const t = c.getUtoTmapping(u, 0);
      fn(-reach + 2 * reach * t, Math.abs(u - 0.5) * 2, i);
    }
  };
  return { at, on, line, along };
}
type Neck = ReturnType<typeof neck>;
const backChain = (b: Bench, n: Neck, reach: number) => b.chain(n.line(reach, TAU - reach), 0.085, 0.022, 1.35);
const pearlLine = (b: Bench, curve: THREE.Curve<THREE.Vector3>, r: number) => {
  const n = Math.floor(curve.getLength() / (r * 2.02));
  for (let i = 0; i <= n; i++) b.ball(curve.getPointAt(i / n), r, "pearl", 18);
};

/** A pair of matching earrings, laid under the necklace of a set. */
function earrings(b: Bench, y: number, make: () => void) {
  for (const s of [-1, 1]) b.at(V(s * 1.02, y, 0.4), [0, s * 0.16, 0], () => b.facing(V(), make));
}
const tear = (b: Bench, main: PartKind, accent: PartKind, size = 0.2) => {
  bezel(b, size * 0.7, "round", accent, 10);
  b.within(new THREE.Matrix4().makeTranslation(0, 0, -size * 2.5), () => {
    bezel(b, size * 1.15, "pear", main, 16);
    for (const [x, z] of [[-0.7, -1.7], [0, -2.05], [0.7, -1.7]]) b.ball(V(x * size, 0, z * size), size * 0.3, "pearl", 16);
  });
};

export function buildParty(b: Bench, design: Design): boolean {
  const cut = design.cut ?? "round";
  const main: PartKind = "gem";
  const acc: PartKind = "accent";
  switch (design.form) {
    case "kundan-collar": {
      const n = neck(1.62, 1.4, 0.75);
      const reach = 1.95;
      backChain(b, n, reach);
      pearlLine(b, n.line(-reach, reach), 0.062);
      n.along(21, 1.85, (a, off) => {
        const s = 0.19 - off * 0.05;
        n.on(b, a, s + 0.1, () => bezel(b, s, cut, main));
        n.on(b, a, s * 2 + 0.2, () => bezel(b, 0.055, "round", acc));
        n.on(b, a, s * 2 + 0.42 - off * 0.05, () => bezel(b, 0.13 - off * 0.035, "pear", off < 0.02 ? acc : main, 10));
        n.on(b, a, s * 2 + 0.66 - off * 0.12, () => b.ball(V(), 0.062, "pearl", 16));
      });
      break;
    }
    case "grand-set": {
      const n = neck(1.6, 1.36, 1.0);
      const reach = 2.0;
      backChain(b, n, reach);
      n.along(35, reach, (a) => n.on(b, a, 0.06, () => bezel(b, 0.082, "round", acc)));
      n.along(19, 1.75, (a, off) => {
        const s = 0.15 - off * 0.045;
        n.on(b, a, 0.17 + s * 1.3, () => bezel(b, s, "pear", main, 12), 0.02);
      });
      n.along(18, 1.62, (a, off) => n.on(b, a, 0.56 - off * 0.16, () => bezel(b, 0.06, "round", acc), 0.02));
      n.along(15, 1.4, (a, off) => {
        const s = 0.19 - off * 0.07;
        const k = 0.66 - off * 0.2 + s * 1.25;
        n.on(b, a, k, () => { bezel(b, s, cut, main, 14); }, 0.04);
        n.on(b, a, k + s * 1.4 + 0.1, () => b.ball(V(), 0.075 - off * 0.02, "pearl", 18), 0.04);
      });
      n.on(b, 0, 1.42, () => { bezel(b, 0.26, "pear", main, 18); for (const [x, z] of [[-0.2, -0.36], [0, -0.44], [0.2, -0.36]]) b.ball(V(x, 0, z), 0.08, "pearl", 18); }, 0.06);
      earrings(b, -2.55, () => tear(b, main, acc, 0.24));
      break;
    }
    case "fringe-set": {
      const n = neck(1.55, 1.34, 0.85);
      b.riviere(n.line(0, TAU), 0.07, (p) => V(p.x, 0.5, p.z), () => 1, acc);
      n.along(27, 1.75, (a, off, i) => {
        const long = i % 2 === 1;
        const s = (long ? 0.2 : 0.14) * (1 - off * 0.42);
        n.on(b, a, 0.14 + s * (long ? 1.35 : 1.05), () => { b.setStone(s, long ? "pear" : cut, main, 4, 0.45); if (long) b.halo(s, "pear", 0.03); }, 0.02);
        if (long) n.on(b, a, 0.2 + s * 2.75, () => { b.setStone(s * 0.42, "round", acc, 4, 0.5); }, 0.02);
      });
      n.on(b, 0, 0.98, () => { b.setStone(0.27, "pear", main, 4, 0.5); b.halo(0.27, "pear", 0.042); }, 0.05);
      earrings(b, -1.85, () => {
        b.setStone(0.15, "round", acc);
        for (let i = 0; i < 3; i++) b.gem(V(0, 0, -0.24 - i * 0.12), UP, 0.055, "round", acc);
        b.within(new THREE.Matrix4().makeTranslation(0, 0, -0.84), () => { b.setStone(0.23, "pear", main, 4, 0.5); b.halo(0.23, "pear", 0.04); });
      });
      break;
    }
    case "mala-set": {
      const long = neck(1.62, 1.3, 2.05, 1.15);
      const short = neck(1.5, 1.24, 1.5, 1.2);
      pearlLine(b, long.line(0.08, TAU - 0.08), 0.068);
      pearlLine(b, short.line(0, TAU), 0.058);
      long.along(9, 1.45, (a, off) => long.on(b, a, 0, () => bezel(b, 0.15 - off * 0.03, "round", acc, 14), 0.06));
      long.on(b, 0, 0.52, () => {
        // a chased gold plate: ripples keep it from reading as one flat mirror
        b.add("metal", new THREE.LatheGeometry([new THREE.Vector2(0.86, -0.2), ...Array.from({ length: 60 }, (_, i) => { const r = 0.88 * (1 - i / 59); return new THREE.Vector2(r + 0.0001, -0.17 + 0.12 * (1 - (r / 0.88) ** 2) + 0.016 * Math.cos(r * 62)); })], 96));
        bezel(b, 0.3, cut, main, 0);
        b.halo(0.36, cut, 0.04);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU + Math.PI / 10;
          b.within(new THREE.Matrix4().makeRotationY(-a + H).setPosition(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62), () => bezel(b, 0.13, "pear", main, 0));
        }
        for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; b.ball(V(Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86), 0.04, "metal", 8); }
        for (let i = -3; i <= 3; i++) { const a = -H + i * 0.24; b.wire(V(Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86), V(Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98), 0.012); b.ball(V(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05), 0.075, "pearl", 18); }
      }, 0.1);
      break;
    }
    case "pearl-choker": {
      const lines = [0, 0.2, 0.4, 0.6].map((k) => ({ k, n: neck(1.5 + k * 0.1, 1.3 + k * 0.1, 0.34) }));
      for (const { k, n } of lines) {
        const c = n.line(0, TAU);
        const m = Math.floor(c.getLength() / 0.182);
        for (let i = 0; i < m; i++) b.ball(c.getPointAt(i / m).add(V(0, -k, 0)), 0.09, "pearl", 20);
      }
      const n = neck(1.6, 1.4, 0.34);
      for (const a of [-2.7, -0.8, 0.8, 2.7]) for (let i = 0; i < 4; i++) n.on(b, a, 0.05 + i * 0.185, () => bezel(b, 0.075, "round", acc), 0.03);
      n.on(b, 0, 0.32, () => {
        b.setStone(0.36, cut, main, 4, 0.5);
        b.halo(0.36, cut, 0.055);
        for (let i = 0; i < 14; i++) {
          const a = ((i + 0.5) / 14) * TAU;
          const R = cutRadius(cut, a) * 0.36 + 0.26;
          b.gem(V(Math.cos(a) * R, 0.02, Math.sin(a) * R), UP, 0.1, "marquise", acc, V(Math.cos(a), 0, Math.sin(a)), 2);
          b.ball(V(Math.cos(a) * (R + 0.14), 0, Math.sin(a) * (R + 0.14)), 0.026, "metal", 8);
        }
      }, 0.16);
      for (const [x, k, s] of [[-0.22, 1.12, 0.1], [0, 1.24, 0.14], [0.22, 1.12, 0.1]]) n.on(b, x, k, () => { b.setStone(s, "pear", main, 4, 0.5); b.halo(s, "pear", 0.026); }, 0.14);
      break;
    }
    case "chandbali":
      for (const s of [-1, 1]) b.at(V(s * 1.12, 0, 0), [0, -s * 0.18, 0], () => b.facing(V(), () => {
        b.within(new THREE.Matrix4().makeTranslation(0, 0, 1.28), () => { bezel(b, 0.24, "round", acc, 16); b.wire(V(0, -0.1, 0), V(0, -0.7, 0), 0.026); });
        b.wire(V(0, 0, 0.96), V(0, 0, 0.78), 0.028);
        const wide = (t: number) => 0.05 + 0.2 * Math.sin(t * Math.PI) ** 1.4;
        const ang = (t: number) => H + 0.3 + t * (TAU - 0.6);
        const ring = (t: number, k = 0) => V(Math.cos(ang(t)) * (0.72 + k), 0, Math.sin(ang(t)) * (0.72 + k) - wide(t) * 0.25);
        b.sweep((t) => ring(t), (t) => [wide(t), 0.05], { segs: 120, radial: 18, normal: () => UP, square: 4 });
        for (let i = 0; i < 17; i++) {
          const t = 0.1 + (i / 16) * 0.8;
          b.within(new THREE.Matrix4().makeTranslation(ring(t).setY(0.075)), () => b.within(new THREE.Matrix4().makeRotationY(-ang(t) + H), () => bezel(b, wide(t) * 0.52, i % 2 ? "round" : cut, i % 2 ? acc : main)));
        }
        for (let i = 0; i < 40; i++) { const t = 0.02 + (i / 39) * 0.96; b.ball(ring(t, wide(t) + 0.02), 0.036, "metal", 8); }
        for (let i = 0; i < 17; i++) { const t = 0.16 + (i / 16) * 0.68; b.ball(ring(t, wide(t) + 0.125), 0.075, "pearl", 18); }
        b.within(new THREE.Matrix4().makeTranslation(0, 0, 0.1), () => { bezel(b, 0.2, "pear", main, 14); b.wire(V(0, 0, 0.3), V(0, 0, 0.62), 0.018); });
        for (const x of [-0.15, 0, 0.15]) b.ball(V(x, 0, x ? -0.22 : -0.28), 0.06, "pearl", 16);
      }));
      break;
    case "cocktail":
      b.shank(1, 0.13, 0.08, 0.1);
      b.at(V(0, 1.42, 0.05), [0.72, 0, 0], () => {
        b.ball(V(0, -0.3, 0), 0.34);
        b.setStone(0.52, cut, main, 4, 0.7);
        b.halo(0.52, cut, 0.065);
        for (let i = 0; i < 16; i++) {
          const a = ((i + 0.5) / 16) * TAU;
          const d = V(Math.cos(a), 0, Math.sin(a));
          const R = cutRadius(cut, a) * 0.52 + 0.3;
          b.gem(d.clone().multiplyScalar(R).setY(-0.1), UP.clone().addScaledVector(d, 0.55), 0.13, i % 2 ? "marquise" : "pear", i % 2 ? acc : main, d, 2);
          b.ball(d.clone().multiplyScalar(R + 0.2).setY(-0.18), 0.036, "metal", 8);
          b.sweep((t) => d.clone().multiplyScalar(0.3 + t * (R - 0.16)).setY(-0.22), () => [0.05, 0.04], { segs: 4, radial: 8 });
        }
      });
      break;
    case "kundan-bangle": {
      const one = (y: number, tilt: [number, number, number], swap: boolean) => b.at(V(0, y, 0), tilt, () => {
        const r = 1.6;
        const p = (t: number, k = r, h = 0) => V(Math.sin(t * TAU) * k, h, Math.cos(t * TAU) * k);
        b.sweep((t) => p(t), () => [0.21, 0.055], { segs: 200, radial: 20, closed: true, normal: (t) => p(t, 1), square: 5 });
        for (const s of [-1, 1]) for (let i = 0; i < 84; i++) b.ball(p(i / 84, r + 0.03, s * 0.225), 0.052, i % 3 ? "metal" : "pearl", 10);
        for (let i = 0; i < 30; i++) {
          const o = p(i / 30, 1);
          const main2 = i % 2 === Number(swap);
          b.within(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(o, UP), o, UP).setPosition(p(i / 30, r + 0.07)), () => bezel(b, main2 ? 0.125 : 0.085, main2 ? cut : "round", main2 ? main : acc));
        }
      });
      one(-0.3, [0, 0, 0], false);
      one(0.3, [0.05, 0.1, 0.05], true);
      break;
    }
    default:
      return false;
  }
  return true;
}
