import * as THREE from "three";
import { Bench, TAU, UP, V, type PartKind, type Piece } from "./bench";
import { cutRadius, type Cut } from "./gems";
import { buildParty, type PARTY_FORMS } from "./party";

export type Metal = "yellow" | "rose" | "white";
export type Stone = "diamond" | "ruby" | "emerald" | "sapphire" | "morganite" | "champagne" | "pearl" | "none";
export type Form =
  | "solitaire" | "halo" | "eternity" | "trilogy" | "flower-ring" | "cat-ring" | "twist-band" | "toi-et-moi"
  | "stud" | "halo-stud" | "flower-stud" | "cat-stud" | "hoop" | "pave-hoop" | "drop" | "pearl-drop" | "jhumka"
  | "tennis-necklace" | "pearl-strand" | "station-necklace" | "link-necklace" | "bridal-necklace"
  | "solitaire-pendant" | "halo-pendant" | "cat-pendant" | "eye-pendant" | "flower-pendant" | "pearl-pendant"
  | "tennis-bracelet" | "chain-bracelet" | "pearl-bracelet" | "cuff" | "flower-bracelet"
  | "bangle" | "pave-bangle" | "twist-bangle" | "kada" | "bangle-set"
  | (typeof PARTY_FORMS)[number];

export interface Design {
  form: Form;
  metal: Metal;
  stone: Stone;
  cut?: Cut;
  accent?: Stone;
}

const H = Math.PI / 2;

function pair(b: Bench, gap: number, fn: (i: number) => void) {
  b.at(V(-gap, 0, 0), [0, 0.34, 0], () => fn(0));
  b.at(V(gap, 0, 0.12), [0, -0.22, 0], () => fn(1));
}

/** Hanging loop: clasp at u=0 (top), lowest point at u=0.5. */
function neckCurve(w = 2.3, h = 2.9) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU;
    const s = Math.sin(a);
    const c = Math.cos(a);
    pts.push(V(w * s * (1 + 0.14 * c) * (c < 0 ? 1 - 0.1 * c * c : 1), h * c, -0.35 * c));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

function pendantChain(b: Bench, top: number) {
  const spread = 1.75;
  const height = 3;
  for (const s of [-1, 1]) {
    const pts = [
      V(0.02 * s, top, 0),
      V(spread * 0.36 * s, top + height * 0.36, -0.06),
      V(spread * 0.72 * s, top + height * 0.74, -0.14),
      V(spread * s, top + height * 1.1, -0.24),
    ];
    b.chain(new THREE.CatmullRomCurve3(pts), 0.085, 0.017, 1.3);
  }
  b.torus(V(0, top - 0.12, 0), 0.14, 0.042, [0, H, 0], 28, [1, 1.45, 1.2]);
}

/** One bangle lying in the XZ plane. */
function bangle(b: Bench, kind: "plain" | "twist" | "pave" | "kada", main: PartKind, y = 0, tilt: [number, number, number] = [0, 0, 0], dx = 0) {
  const r = 1.6;
  const p = (t: number, k = r, h = 0) => V(Math.sin(t * TAU) * k, h, Math.cos(t * TAU) * k);
  const normal = (t: number) => p(t, 1);
  b.at(V(dx, y, 0), tilt, () => {
    if (kind === "plain") {
      b.sweep((t) => p(t), () => [0.075, 0.07], { segs: 180, radial: 18, closed: true, normal });
    } else if (kind === "twist") {
      for (const s of [0, Math.PI])
        b.sweep(
          (t) => p(t, r + 0.062 * Math.cos(t * TAU * 22 + s), 0.062 * Math.sin(t * TAU * 22 + s)),
          () => [0.06, 0.06],
          { segs: 520, radial: 10, closed: true, normal },
        );
    } else if (kind === "pave") {
      b.sweep((t) => p(t), () => [0.115, 0.07], { segs: 180, radial: 18, closed: true, normal, square: 5 });
      const n = 52;
      for (let i = 0; i < n; i++) {
        b.gem(p(i / n, r + 0.075), normal(i / n), 0.092, "round", main);
        for (const s of [-1, 1]) b.ball(p((i + 0.5) / n, r + 0.08, s * 0.07), 0.017, "metal", 6);
      }
    } else {
      b.sweep((t) => p(t), () => [0.24, 0.07], { segs: 200, radial: 22, closed: true, normal, square: 5 });
      for (const s of [-1, 1]) for (let i = 0; i < 110; i++) b.ball(p(i / 110, r + 0.06, s * 0.23), 0.04, "metal", 8);
      const n = 22;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        b.gem(p(i / n, r + 0.085), normal(i / n), 0.115, "marquise", main, UP, 2);
        b.gem(p(u, r + 0.08), normal(u), 0.07, "round", "accent");
        for (const s of [-1, 1]) b.ball(p(u, r + 0.075, s * 0.12), 0.026, "metal", 8);
      }
    }
  });
}

function jhumka(b: Bench, main: PartKind) {
  b.facing(V(0, 1.2, 0), () => {
    b.flower(0.46, 8, main, "accent");
    b.wire(V(0, -0.2, 0), V(0, -0.7, 0), 0.028);
  });
  b.torus(V(0, 0.66, 0), 0.07, 0.022);
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    prof.push(new THREE.Vector2(0.06 + 0.68 * Math.pow(Math.sin(t * H), 0.9), 0.56 - 0.72 * Math.pow(t, 1.7)));
  }
  for (const [x, y] of [[0.77, -0.2], [0.72, -0.24], [0.6, -0.1], [0.4, 0.2], [0.02, 0.4]]) prof.push(new THREE.Vector2(x, y));
  b.add("metal", new THREE.LatheGeometry(prof.reverse(), 64));
  for (const [r, y, g, n] of [[0.2, 0.53, 0.03, 18], [0.5, 0.31, 0.03, 40], [0.755, -0.12, 0.034, 60]])
    for (let i = 0; i < n; i++) b.ball(V(Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r), g, "metal", 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const d = V(Math.cos(a), 0, Math.sin(a));
    b.gem(d.clone().multiplyScalar(0.69).setY(0.1), d.clone().setY(0.62), 0.085, "round", main);
    b.gem(d.clone().multiplyScalar(0.39).setY(0.445), d.clone().setY(1.2), 0.05, "round", "accent");
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    const x = Math.cos(a) * 0.7;
    const z = Math.sin(a) * 0.7;
    b.wire(V(x, -0.2, z), V(x, -0.32, z), 0.012);
    b.ball(V(x, -0.4, z), 0.088, "pearl", 18);
  }
  b.wire(V(0, 0.4, 0), V(0, -0.3, 0), 0.015);
  b.ball(V(0, -0.42, 0), 0.15, "pearl", 24);
}

export function buildPiece(design: Design): Piece {
  const b = new Bench();
  const cut = design.cut ?? "round";
  const main: PartKind = design.stone === "pearl" ? "pearl" : "gem";
  const acc: PartKind = "accent";
  const R = 1;
  const flat = (p: THREE.Vector3, fn: () => void) => b.facing(p, fn);
  const back = (y: number) => b.wire(V(0, -0.15, 0), V(0, y, 0), 0.028);

  if (buildParty(b, design)) return b.finish();
  switch (design.form) {
    /* ───── Rings (stand in XY, stone at the top) ───── */
    case "solitaire":
      b.shank(R, 0.105, 0.075);
      b.at(V(0, R + 0.44, 0), [0, 0, 0], () => b.setStone(0.43, cut));
      break;
    case "halo":
      b.shank(R, 0.1, 0.07, 0.1);
      b.pave(R + 0.062, 0.066, 0.42, 1.45, acc);
      b.pave(R + 0.062, 0.066, TAU - 1.45, TAU - 0.42, acc);
      b.at(V(0, R + 0.42, 0), [0, 0, 0], () => {
        b.setStone(0.38, cut);
        b.halo(0.38, cut, 0.07);
      });
      break;
    case "eternity":
      b.shank(R, 0.135, 0.07, 0, 5);
      b.pave(R + 0.08, 0.118, 0, TAU, main);
      break;
    case "trilogy":
      b.shank(R, 0.1, 0.072);
      b.at(V(0, R + 0.36, 0), [0, 0, 0], () => b.setStone(0.36, cut));
      for (const s of [-1, 1])
        b.at(V(0.52 * s, R + 0.14, 0), [0, 0, -0.42 * s], () => b.setStone(0.23, cut === "emerald" ? "emerald" : "round", acc, 4));
      break;
    case "flower-ring":
      b.shank(R, 0.085, 0.065);
      b.at(V(0, R + 0.5, 0.06), [0.95, 0, 0], () => b.flower(0.62, 6, main, acc));
      break;
    case "cat-ring":
      b.shank(R, 0.1, 0.07);
      b.wire(V(0, R, 0), V(0, R + 0.2, 0.05), 0.07);
      b.within(new THREE.Matrix4().makeTranslation(0, R + 0.58, 0.04).multiply(new THREE.Matrix4().makeRotationX(-0.28)), () => b.facing(V(), () => b.crest(0.6, 0.05, main, acc)));
      break;
    case "toi-et-moi": {
      const n = (t: number) => V(Math.sin(t * TAU), Math.cos(t * TAU), 0);
      b.sweep((t) => n(t).multiplyScalar(R).setZ(0.2 * Math.cos(t * Math.PI)), () => [0.075, 0.065], { segs: 160, radial: 16, normal: n });
      b.at(V(0.33, R + 0.27, 0.12), [0.3, 2.3, -0.3], () => b.setStone(0.31, "pear"));
      b.at(V(-0.3, R + 0.3, -0.06), [0.16, 0.5, 0.26], () => b.setStone(0.31, cut, acc));
      break;
    }
    case "twist-band":
      for (const s of [0, Math.PI]) {
        const n = (t: number) => V(Math.sin(t * TAU), Math.cos(t * TAU), 0);
        const path = (t: number) => n(t).multiplyScalar(R + 0.045 * Math.sin(t * TAU * 6 + s)).setZ(Math.cos(t * TAU * 6 + s) * 0.1);
        b.sweep(path, () => [0.07, 0.06], { segs: 220, radial: 14, closed: true, normal: n });
        if (!s && design.stone !== "none")
          for (let i = 0; i < 78; i++) b.gem(path(i / 78).addScaledVector(n(i / 78), 0.056), n(i / 78), 0.042, "round", acc);
      }
      break;

    /* ───── Earrings (pair, facing +Z) ───── */
    case "stud":
    case "halo-stud":
      pair(b, 0.78, () => flat(V(), () => {
        b.setStone(0.46, cut, main);
        if (design.form === "halo-stud") b.halo(0.46, cut, 0.075);
        back(-1.05);
      }));
      break;
    case "flower-stud":
      pair(b, 0.84, () => flat(V(), () => { b.flower(0.66, 8, main, acc); back(-0.9); }));
      break;
    case "cat-stud":
      pair(b, 0.82, () => flat(V(), () => { b.crest(0.64, 0.052, main, acc); b.wire(V(0, 0, 0.3), V(0, -0.8, 0.3), 0.03); }));
      break;
    case "hoop":
    case "pave-hoop":
      pair(b, 1.12, (i) => b.at(V(), [0, i ? -0.55 : 0.75, 0], () => {
        const a0 = 0.16;
        const ang = (t: number) => a0 + t * (TAU - a0 * 2);
        const normal = (t: number) => V(Math.sin(ang(t)), Math.cos(ang(t)), 0);
        if (design.form === "hoop") {
          const swell = (t: number) => 0.35 + 0.65 * Math.pow(Math.sin(ang(t) / 2), 1.2);
          for (let s = 0; s < 3; s++)
            b.sweep(
              (t) => {
                const ph = ang(t) * 9 + (s * TAU) / 3;
                return normal(t).multiplyScalar(0.92 + 0.082 * swell(t) * Math.cos(ph)).setZ(0.082 * swell(t) * Math.sin(ph));
              },
              (t) => [0.082 * swell(t), 0.082 * swell(t)],
              { segs: 260, radial: 12, normal },
            );
        } else {
          b.sweep((t) => normal(t).multiplyScalar(0.92), () => [0.105, 0.06], { segs: 140, radial: 16, normal, square: 5 });
          b.pave(0.98, 0.088, 0.35, Math.PI * 1.06, main);
          for (let k = 0; k < 13; k++) {
            const a = Math.PI * 1.12 + (k / 13) * (TAU - 0.35 - Math.PI * 1.12);
            const d = V(Math.sin(a), Math.cos(a), 0);
            b.gem(d.clone().multiplyScalar(0.865), d.clone().negate(), 0.083, "round", main, V(0, 0, 1));
          }
        }
        b.wire(V(-0.16, 0.92, 0), V(0.16, 0.92, 0), 0.022);
      }));
      break;
    case "drop": {
      const shape: Cut = cut === "round" ? "pear" : cut;
      pair(b, 0.85, () => {
        flat(V(0, 1.15, 0), () => { b.setStone(0.24, "round", acc); back(-0.75); });
        b.torus(V(0, 0.82, 0), 0.06, 0.018);
        for (let i = 0; i < 4; i++)
          flat(V(0, 0.68 - i * 0.19, 0), () => { b.gem(V(0, 0.02, 0), UP, 0.082, "round", acc); b.torus(V(), 0.09, 0.02, [H, 0, 0], 22); });
        flat(V(0, -0.58, 0), () => { b.setStone(0.42, shape, main); b.halo(0.42, shape, 0.058); });
      });
      break;
    }
    case "pearl-drop":
      pair(b, 0.85, () => {
        flat(V(0, 0.95, 0), () => { b.flower(0.42, 5, acc, acc); back(-0.7); });
        b.wire(V(0, 0.9, -0.08), V(0, -0.02, 0), 0.024);
        b.ball(V(0, -0.02, 0), 0.09);
        b.ball(V(0, -0.5, 0), 0.47, "pearl", 48);
      });
      break;
    case "jhumka":
      pair(b, 0.98, () => jhumka(b, main));
      break;

    /* ───── Necklaces ───── */
    case "tennis-necklace":
      b.riviere(neckCurve(), 0.105, () => V(0, 0.12, 1), (u) => 0.72 + 0.75 * Math.pow(Math.sin(u * Math.PI), 4), main);
      break;
    case "pearl-strand": {
      const c = neckCurve(2.15, 2.6);
      const len = c.getLength();
      for (let d = 0.12; d < len - 0.12; ) {
        const s = 0.13 + 0.06 * Math.pow(Math.sin((d / len) * Math.PI), 3);
        b.ball(c.getPointAt(d / len), s, "pearl", 26);
        d += s * 2.04;
      }
      flat(c.getPointAt(0), () => b.flower(0.24, 6, acc, acc));
      break;
    }
    case "station-necklace": {
      const c = neckCurve();
      b.chain(c, 0.07, 0.014, 1.3);
      for (let i = 0; i < 9; i++) {
        const u = 0.5 + (i - 4) * 0.083;
        const p = c.getPointAt(u);
        const t = c.getTangentAt(u);
        const k = i === 4 ? 1.35 : 1 - Math.abs(i - 4) * 0.06;
        if (main === "pearl") {
          b.ball(p, 0.17 * k, "pearl", 28);
          for (const s of [-1, 1]) b.ball(p.clone().addScaledVector(t, 0.18 * k * s), 0.035);
        } else {
          const z = V(0, 0, 1);
          const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(z, t).normalize(), z, t).setPosition(p.clone().add(V(0, 0, 0.05)));
          b.within(m, () => { b.gem(V(0, 0.02, 0), UP, 0.17 * k, cut, main, z, 2); b.outline(cut, 0.18 * k, 0, 0.02, 0.035); });
        }
      }
      break;
    }
    case "link-necklace": {
      const c = neckCurve(2.15, 2.7);
      b.chain(c, 0.19, 0.05, 1.5);
      const p = c.getPointAt(0.5);
      flat(p.clone().add(V(0, -0.66, 0.1)), () => {
        b.torus(V(), 0.47, 0.045, [H, 0, 0], 64);
        b.add("metal", new THREE.CylinderGeometry(0.46, 0.46, 0.05, 64));
        b.within(new THREE.Matrix4().makeTranslation(0, 0.04, 0), () => b.crest(0.28, 0.026, main, null));
      });
      b.torus(p.clone().add(V(0, -0.13, 0.08)), 0.1, 0.03);
      break;
    }
    case "bridal-necklace": {
      const c = neckCurve(2.15, 2.35);
      b.riviere(c, 0.085, () => V(0, 0.1, 1), () => 1, acc);
      for (let i = 0; i < 19; i++) {
        const k = (i - 9) / 9;
        const p = c.getPointAt(0.5 + k * 0.3);
        const t = c.getTangentAt(0.5 + k * 0.3);
        const down = V(-t.y, t.x, 0).normalize();
        if (down.dot(p) < 0) down.negate();
        const s = 0.2 - Math.abs(k) * 0.085;
        const q = p.clone().addScaledVector(down, 0.14 + s * 1.5);
        const up = down.clone().negate();
        const z = V(0, 0, 1);
        b.within(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(z, up), z, up).setPosition(q), () => {
          b.setStone(s, "pear", main, 4, 0.6);
          b.halo(s, "pear", 0.034);
        });
        b.ball(q.clone().addScaledVector(down, s * 1.35 + 0.12), 0.07 - Math.abs(k) * 0.02, "pearl", 18);
        b.wire(p, q.clone().addScaledVector(up, s * 1.25), 0.016);
      }
      break;
    }

    /* ───── Pendants ───── */
    case "solitaire-pendant":
      pendantChain(b, 0.98);
      flat(V(), () => b.setStone(0.52, cut, main));
      b.wire(V(0, 0.45, 0), V(0, 0.74, 0), 0.035);
      break;
    case "halo-pendant": {
      const top = cutRadius(cut, H) * 0.5 + 0.2;
      pendantChain(b, top + 0.4);
      flat(V(), () => { b.setStone(0.5, cut, main); b.halo(0.5, cut, 0.075); });
      b.ball(V(0, top + 0.02, 0), 0.06);
      break;
    }
    case "cat-pendant":
      pendantChain(b, 0.72);
      flat(V(), () => b.crest(0.86, 0.055, main, acc));
      break;
    case "eye-pendant":
      pendantChain(b, 1.06);
      flat(V(), () => {
        b.halo(0.5, "marquise", 0.062);
        b.outline("marquise", 0.5, 0, 0.02, 0.05);
        b.setStone(0.25, cut, main);
        for (const s of [-1, 1]) b.wire(V(0, -0.05, s * 0.27), V(0, -0.05, s * 0.7), 0.026);
      });
      break;
    case "flower-pendant":
      pendantChain(b, 1.04);
      flat(V(), () => b.flower(0.72, 6, main, acc));
      break;
    case "pearl-pendant":
      pendantChain(b, 1.06);
      flat(V(0, 0.55, 0), () => b.setStone(0.2, "round", acc));
      b.ball(V(0, 0.2, 0), 0.1);
      b.ball(V(0, -0.35, 0), 0.54, "pearl", 56);
      break;

    /* ───── Bracelets and bangles (lie in XZ) ───── */
    case "tennis-bracelet":
    case "pearl-bracelet":
    case "flower-bracelet":
    case "chain-bracelet": {
      const c = new THREE.CatmullRomCurve3(
        Array.from({ length: 48 }, (_, i) => V(Math.sin((i / 48) * TAU) * 1.62, 0, Math.cos((i / 48) * TAU) * 1.3)), true,
      );
      const outward = (p: THREE.Vector3) => b.within.bind(b, new THREE.Matrix4().makeTranslation(p).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(p.x, p.z * 1.2))));
      if (design.form === "tennis-bracelet") b.riviere(c, 0.13, (p) => V(p.x, 0, p.z * 1.2), () => 1, main);
      else if (design.form === "pearl-bracelet") {
        for (let i = 1; i < 29; i++) b.ball(c.getPointAt(i / 29), 0.152, "pearl", 28);
        outward(c.getPointAt(0))(() => flat(V(0, 0, 0.08), () => b.flower(0.3, 6, acc, acc)));
      } else if (design.form === "chain-bracelet") {
        b.chain(c, 0.2, 0.052, 1.45);
        b.torus(V(0, -0.16, 1.36), 0.1, 0.025, [0, H, 0]);
        flat(V(0, -0.5, 1.36), () => b.crest(0.32, 0.03, main, null));
      } else {
        b.chain(c, 0.085, 0.018, 1.3);
        for (let i = 0; i < 7; i++) outward(c.getPointAt(((i - 3) * 0.085 + 1) % 1))(() => flat(V(0, 0, 0.05), () => b.flower(i % 2 ? 0.19 : 0.26, 6, main, acc)));
      }
      break;
    }
    case "cuff": {
      const ang = (t: number) => 0.5 + t * (TAU - 1);
      const p = (t: number) => V(Math.sin(ang(t)) * 1.6, 0, Math.cos(ang(t)) * 1.34);
      b.sweep(p, () => [0.085, 0.07], { segs: 180, radial: 18, normal: (t) => V(Math.sin(ang(t)), 0, Math.cos(ang(t))) });
      for (const t of [0, 1]) {
        if (main === "pearl") b.ball(p(t), 0.26, "pearl", 40);
        else b.at(p(t), [1.2, 0, t ? 0.4 : -0.4], () => { b.setStone(0.25, cut, main, 4, 0.5); b.halo(0.25, cut, 0.045); });
      }
      break;
    }
    case "bangle": bangle(b, "plain", main); break;
    case "pave-bangle": bangle(b, "pave", main); break;
    case "twist-bangle": bangle(b, "twist", main); break;
    case "kada": bangle(b, "kada", main); break;
    case "bangle-set":
      bangle(b, "twist", main, -0.36);
      bangle(b, "pave", main, -0.14, [0.01, 0, 0.012], 0.03);
      bangle(b, "plain", main, 0.07, [0, 0, 0.02], -0.03);
      bangle(b, "twist", main, 0.3, [0.05, 0, 0.05], 0.04);
      break;
  }
  return b.finish();
}

const RINGS = new Set<Form>(["solitaire", "halo", "eternity", "trilogy", "flower-ring", "cat-ring", "toi-et-moi", "twist-band", "cocktail"]);
/** How a piece wants to be displayed. */
export function pose(form: Form): "ring" | "face" | "lying" {
  if (RINGS.has(form)) return "ring";
  return /bracelet|bangle|kada|cuff/.test(form) ? "lying" : "face";
}
