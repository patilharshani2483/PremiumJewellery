import * as THREE from "three";

export type Cut = "round" | "oval" | "pear" | "marquise" | "cushion" | "emerald" | "heart";

type P2 = [number, number];

/** Closed outline of each cut, roughly unit size, in the XZ plane (Z is "up" the stone when worn). */
function outlinePoints(cut: Cut): P2[] {
  const pts: P2[] = [];
  const N = 144;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    switch (cut) {
      case "oval":
        pts.push([c * 0.86, s * 1.16]);
        break;
      case "cushion": {
        const k = Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(s), 3.4), -1 / 3.4);
        pts.push([c * k * 0.92, s * k * 0.92]);
        break;
      }
      case "marquise":
        pts.push([Math.sign(c) * 0.66 * (1 - Math.pow(Math.abs(s), 2.1)), s * 1.45]);
        break;
      case "pear": {
        const z = s > 0 ? s * 1.42 : s * 0.86;
        const w = s > 0 ? 0.86 * Math.sqrt(1 - s * s) * (1 - 0.42 * s) : 0.86 * Math.abs(c);
        pts.push([Math.sign(c) * w, z - 0.16]);
        break;
      }
      case "heart": {
        const x = Math.pow(s, 3);
        const z = 0.0625 * (13 * c - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        pts.push([x * 1.02, z * 1.02 + 0.12]);
        break;
      }
      default:
        pts.push([c, s]);
    }
  }
  return pts;
}

function polarRadius(pts: P2[], angle: number) {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  let best = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[(i + 1) % pts.length];
    const ex = bx - ax;
    const ez = bz - az;
    // t*d = a + u*e
    const det = ex * dz - ez * dx;
    if (Math.abs(det) < 1e-10) continue;
    const t = (ex * az - ez * ax) / det;
    const u = (dx * az - dz * ax) / det;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t);
  }
  return best || 1;
}

const radiusCache = new Map<string, number>();
export function cutRadius(cut: Cut, angle: number) {
  if (cut === "round") return 1;
  if (cut === "emerald") {
    const c = Math.abs(Math.cos(angle));
    const s = Math.abs(Math.sin(angle));
    return Math.min(0.78 / Math.max(c, 1e-6), 1.1 / Math.max(s, 1e-6), 1.52 / (c + s));
  }
  const key = cut + angle.toFixed(4);
  let r = radiusCache.get(key);
  if (r === undefined) {
    r = polarRadius(outlinePoints(cut), angle);
    radiusCache.set(key, r);
  }
  return r;
}

class FacetBuilder {
  pos: number[] = [];
  centre = new THREE.Vector3(0, -0.12, 0);
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.lengthSq() < 1e-12) return;
    const mid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3).sub(this.centre);
    const [p, q, r] = n.dot(mid) >= 0 ? [a, b, c] : [a, c, b];
    this.pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  }
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** 57-facet brilliant: table up (+Y), girdle at y=0, culet down. `detail` smooths the girdle of centre stones. */
function brilliant(cut: Cut, detail: number) {
  const b = new FacetBuilder();
  const crown = 0.33;
  const pav = 0.84;
  const tableR = 0.56;
  const starR = 0.775;
  const g = 0.022;
  const at = (angle: number, f: number, y: number) => {
    const r = cutRadius(cut, angle) * f;
    return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
  };
  const A = Math.PI / 4;
  const top = new THREE.Vector3(0, crown, 0);
  const culet = new THREE.Vector3(0, -pav, 0);
  for (let i = 0; i < 8; i++) {
    const a0 = i * A;
    const am = a0 + A / 2;
    const a1 = a0 + A;
    const tPrev = at(a0 - A / 2, tableR, crown);
    const t = at(am, tableR, crown);
    const m0 = at(a0, starR, crown * 0.6);
    const m1 = at(a1, starR, crown * 0.6);
    b.tri(top, tPrev, t);
    b.tri(tPrev, t, m0);
    b.quad(t, m0, at(am, 1, g), m1);
    const p0 = at(a0, 0.24, -pav * 0.79);
    const p1 = at(a1, 0.24, -pav * 0.79);
    b.quad(culet, p0, at(am, 1, -g), p1);
    const halves: [THREE.Vector3, THREE.Vector3, number, number][] = [
      [m0, p0, a0, am],
      [m1, p1, am, a1],
    ];
    for (const [m, p, from, to] of halves) {
      for (let k = 0; k < detail; k++) {
        const u = from + ((to - from) * k) / detail;
        const v = from + ((to - from) * (k + 1)) / detail;
        b.tri(m, at(u, 1, g), at(v, 1, g));
        b.tri(p, at(u, 1, -g), at(v, 1, -g));
        b.quad(at(u, 1, g), at(v, 1, g), at(v, 1, -g), at(u, 1, -g));
      }
    }
  }
  return b.build();
}

function stepCut() {
  const b = new FacetBuilder();
  const c = 0.3;
  const corners: P2[] = [
    [0.78, 0.74], [0.42, 1.1], [-0.42, 1.1], [-0.78, 0.74],
    [-0.78, -0.74], [-0.42, -1.1], [0.42, -1.1], [0.78, -0.74],
  ];
  const ring = (inset: number, y: number) =>
    corners.map(([x, z]) => new THREE.Vector3(
      Math.max(0, Math.abs(x) - inset) * Math.sign(x), y, Math.max(0, Math.abs(z) - inset) * Math.sign(z),
    ));
  const rings = [
    ring(0.3, c), ring(0.19, c * 0.72), ring(0.09, c * 0.38), ring(0, 0.025),
    ring(0, -0.025), ring(0.2, -0.3), ring(0.42, -0.55), ring(0.66, -0.74), ring(0.78, -0.8),
  ];
  const top = new THREE.Vector3(0, c, 0);
  const last = rings.length - 1;
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    b.tri(top, rings[0][i], rings[0][j]);
    for (let k = 0; k < last; k++) b.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]);
    b.tri(new THREE.Vector3(0, -0.8, 0), rings[last][i], rings[last][j]);
  }
  return b.build();
}

const gemCache = new Map<string, THREE.BufferGeometry>();
export function gemGeometry(cut: Cut, detail = 1): THREE.BufferGeometry {
  const key = `${cut}-${detail}`;
  let g = gemCache.get(key);
  if (!g) {
    g = cut === "emerald" ? stepCut() : brilliant(cut, detail);
    gemCache.set(key, g);
  }
  return g;
}
