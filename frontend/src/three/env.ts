import * as THREE from "three";

export type LightSet = "studio" | "stage" | "fire" | "night";
type Box = [u: number, v: number, w: number, h: number, strength: number, tint?: [number, number, number], soft?: number];

/** A photographer's light set-up drawn straight into an equirectangular HDR buffer: no HDR files to download. */
const SETS: Record<LightSet, { top: number; horizon: number; floor: number; tint: [number, number, number]; boxes: Box[] }> = {
  studio: {
    top: 0.95, horizon: 0.42, floor: 0.5, tint: [1, 0.975, 0.94],
    boxes: [
      [0.24, 0.3, 0.1, 0.17, 9], [0.76, 0.34, 0.07, 0.22, 7, [1, 0.96, 0.9]], [0.5, 0.1, 0.26, 0.07, 8],
      [0.02, 0.36, 0.05, 0.2, 6], [0.4, 0.4, 0.012, 0.2, 10], [0.62, 0.42, 0.012, 0.18, 10], [0.12, 0.62, 0.05, 0.05, 4],
      [0.88, 0.6, 0.06, 0.05, 4], [0.33, 0.52, 0.045, 0.14, -0.36], [0.64, 0.5, 0.03, 0.18, -0.36], [0.14, 0.46, 0.035, 0.16, -0.36],
      [0.9, 0.42, 0.03, 0.14, -0.36], [0.5, 0.36, 0.035, 0.1, -0.34],
    ],
  },
  // what the stones see: pale sky broken by many small lamps and cards, so every facet flashes differently
  fire: {
    top: 0.95, horizon: 0.8, floor: 0.42, tint: [0.98, 0.99, 1],
    boxes: Array.from({ length: 46 }, (_, i): Box => {
      const u = (i * 0.618034) % 1;
      const v = 0.06 + 0.84 * ((i * 0.7548777) % 1);
      const lamp = i % 3 !== 0;
      return [u, v, lamp ? 0.012 + (i % 4) * 0.008 : 0.03, lamp ? 0.02 + (i % 5) * 0.012 : 0.05, lamp ? 2.2 + (i % 6) * 1.1 : -0.55, [1, 1, 1], 0.004];
    }),
  },
  // the same lamps in a darkened room: for stones photographed on black, where half the facets should go quiet
  night: {
    top: 0.5, horizon: 0.34, floor: 0.16, tint: [1, 0.985, 0.96],
    boxes: Array.from({ length: 54 }, (_, i): Box => {
      const u = (i * 0.618034) % 1;
      const v = 0.05 + 0.86 * ((i * 0.7548777) % 1);
      const lamp = i % 3 !== 0;
      return [u, v, lamp ? 0.014 + (i % 4) * 0.009 : 0.035, lamp ? 0.022 + (i % 5) * 0.013 : 0.055, lamp ? 2.4 + (i % 6) * 1.2 : -0.3, [1, 1, 1], 0.004];
    }),
  },
  stage: {
    top: 0.1, horizon: 0.07, floor: 0.05, tint: [1, 0.72, 0.66],
    boxes: [
      [0.25, 0.28, 0.07, 0.17, 15, [1, 0.95, 0.88]], [0.74, 0.32, 0.045, 0.22, 12, [1, 0.9, 0.82]], [0.5, 0.08, 0.2, 0.05, 12],
      [0.03, 0.38, 0.03, 0.2, 9, [1, 0.8, 0.74]], [0.42, 0.42, 0.01, 0.18, 14], [0.6, 0.4, 0.01, 0.2, 14],
      [0.13, 0.62, 0.05, 0.03, 5, [1, 0.6, 0.5]], [0.87, 0.64, 0.06, 0.03, 5, [1, 0.7, 0.5]], [0.5, 0.72, 0.16, 0.02, 2.5, [1, 0.55, 0.5]],
      [0.34, 0.2, 0.02, 0.02, 30], [0.66, 0.18, 0.02, 0.02, 30], [0.92, 0.22, 0.015, 0.02, 30], [0.1, 0.18, 0.015, 0.02, 30],
    ],
  },
};

const cache = new Map<string, THREE.DataTexture>();
export function lightingMap(name: LightSet = "studio") {
  const hit = cache.get(name);
  if (hit) return hit;
  const W = 512;
  const Hh = 256;
  const set = SETS[name];
  const data = new Uint16Array(W * Hh * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const edge = (d: number, r: number, s: number) => 1 - THREE.MathUtils.smoothstep(d, r - s, r + s);
  const least = name === "stage" ? 0.02 : name === "night" ? 0.05 : 0.12;
  const px = new Float32Array(W * Hh * 3);
  for (let y = 0; y < Hh; y++) {
    const v = y / (Hh - 1); // 0 = zenith
    const base = v < 0.5 ? THREE.MathUtils.lerp(set.top, set.horizon, v * 2) : THREE.MathUtils.lerp(set.horizon, set.floor, (v - 0.5) * 2);
    for (let x = 0; x < W; x++) for (let i = 0; i < 3; i++) px[(y * W + x) * 3 + i] = Math.max(least, set.tint[i] * base);
  }
  // each lamp touches only the pixels under it, so only those are visited
  for (const [bu, bv, w, h, s, tint = [1, 1, 1], soft = 0.008] of set.boxes) {
    const x0 = Math.floor((bu - w - soft) * W), x1 = Math.min(x0 + W - 1, Math.ceil((bu + w + soft) * W));
    const y0 = Math.max(0, Math.floor((bv - h - soft) * (Hh - 1))), y1 = Math.min(Hh - 1, Math.ceil((bv + h + soft) * (Hh - 1)));
    for (let y = y0; y <= y1; y++) {
      const ky = edge(Math.abs(y / (Hh - 1) - bv), h, soft);
      if (!ky) continue;
      for (let xx = x0; xx <= x1; xx++) {
        const x = (xx + W) % W;
        let du = Math.abs(x / W - bu);
        du = Math.min(du, 1 - du);
        const k = edge(du, w, soft) * ky * (s > 0 ? 0.75 + 0.25 * Math.cos((du / w) * 1.5) : 1);
        for (let i = 0; i < 3; i++) { const q = (y * W + x) * 3 + i; px[q] = Math.max(least, px[q] + k * s * tint[i]); }
      }
    }
  }
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const i = ((Hh - 1 - y) * W + x) * 4, q = (y * W + x) * 3;
    for (let c = 0; c < 3; c++) data[i + c] = half(px[q + c]);
    data[i + 3] = half(1);
  }
  const tex = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cache.set(name, tex);
  return tex;
}
