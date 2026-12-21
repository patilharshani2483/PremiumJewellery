/**
 * One film look for every lifestyle photo, as if lit by lamps: white and grey fall to warm charcoal, gold and skin glow,
 * coloured walls, cloth and leaves go quiet, and only stones and faces keep their own colour.
 * Reads the original files, so running it twice never grades twice.
 *   node tools/grade.mjs <folder of originals> [name...]
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const [from, ...only] = process.argv.slice(2);
const out = path.resolve("frontend/public/photos");
/** exposure, contrast, and how much of the colours that are neither gold nor skin survives */
const PER = {
  "aa-ear": [1.45, 1.4, 0.3], "bands": [1.1, 1.5, 0.6], "bangles-yellow": [1, 1.35, 0.1, 0.42], "book-rings": [1.05, 1.7, 0.3], "bride": [1.35, 1.1, 0.1, 0.78], "chain-black": [1.25, 1.1, 0.7],
  "dark-portrait": [1.25, 1.5, 0.3], "flower-studs": [1.7, 1.15, 0.4], "halo-dark": [1.8, 1.1, 0.6], "hands": [1.35, 1.6, 0.5], "layered-chains": [1.25, 1.25, 0.8, 0.72], "layers": [1.3, 1.6, 0.15],
  "magazine": [1.35, 1.45, 0.4], "medallion": [1.15, 1.8, 0.15], "neck-diamond": [1.35, 1.4, 0.3], "pearl-box": [0.95, 1.7, 0.2], "pendant-linen": [1.3, 1.65, 0.3], "pink-ring": [1, 1.7, 0.95],
  "red-lip": [1.15, 1.5, 0.35], "ring-box": [1.15, 1.4, 0.25], "rings-tray": [1.4, 1.6, 0.4], "rose-bracelet": [1.4, 1.8, 0.35], "sapphire-drops": [1.15, 1.4, 0.85], "saree": [1.2, 1.15, 0.1, 0.8],
  "shadow-hoops": [1.6, 1.25, 0.15], "stones": [1.1, 1.7, 0.75], "temple-gold": [1.3, 1.1, 0.1, 0.85], "tray": [1.05, 1.8, 0.3],
};
/** Photos on a plain ground, where every stone and lip keeps its colour: there is no loud wall or cloth to quiet. */
const PLAIN = new Set(["chain-black", "dark-portrait", "halo-dark", "layered-chains", "pink-ring", "stones", "temple-gold", "pendant-linen", "neck-diamond", "layers"]);
/** A face keeps its own colours even when the wall behind it does not: centre x, y and radius x, y, as parts of the photo. */
const FACE = { "bride": [0.48, 0.245, 0.1, 0.085], "saree": [0.515, 0.235, 0.045, 0.042], "red-lip": [0.35, 0.1, 0.12, 0.08] };
/** What white, grey and black become: from black through warm charcoal to champagne. */
const LAMP = [[0, 6, 6, 6], [0.12, 21, 19, 16], [0.3, 56, 49, 41], [0.5, 108, 97, 84], [0.72, 176, 160, 138], [1, 246, 236, 218]];
const lamp = (l, k) => { let i = 1; while (i < LAMP.length - 1 && LAMP[i][0] < l) i++; const [a, b] = [LAMP[i - 1], LAMP[i]], t = Math.min(1, (l - a[0]) / (b[0] - a[0])); return (a[k + 1] + (b[k + 1] - a[k + 1]) * t) / 255; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function grade(file, name) {
  const [gain, contrast, keep, gold = 0.8] = PER[name] ?? [0.8, 1.7, 0.4];
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, face = FACE[name], rest = PLAIN.has(name) ? 0.75 : 0.06;
  for (let i = 0; i < data.length; i += 3) {
    let r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
    let hue = 0;
    if (c) hue = mx === r ? ((g - b) / c + 6) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
    hue *= 60;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, sat = mx ? c / mx : 0;
    const x = (i / 3) % w / w - 0.5, y = Math.floor(i / 3 / w) / h - 0.5;
    const edge = 1 - 0.32 * smooth(0.3, 0.8, Math.hypot(x, y) * 1.15);
    // a filmic curve: deep shadows, and highlights that stop before white
    const e = Math.pow(l, contrast) * gain * 1.22 * edge, lit = (e * (1 + e * 0.1)) / (1 + e * 0.35);
    const warm = smooth(2, 14, hue) * (1 - smooth(48, 64, hue));
    const near = face ? 1 - smooth(0.7, 1, Math.hypot((x + 0.5 - face[0]) / face[2], (y + 0.5 - face[1]) / face[3])) : 0;
    const other = Math.max(hue > 185 && hue < 260 ? keep : rest, near * 0.85);
    const own = Math.min(1, (gold * warm + other * (1 - warm)) * smooth(0.1, 0.36, sat)); // how much of its own colour a point keeps
    const k = l > 0.001 ? lit / l : 0, rich = 1.2;
    const colour = [r, g, b].map((v) => Math.max(0, (l + (v - l) * rich) * k));
    for (let j = 0; j < 3; j++) data[i + j] = Math.min(255, Math.max(0, (lamp(lit, j) * (1 - own) + colour[j] * [1.04, 0.98, 0.9][j] * own) * 255 + [3, 2, 1][j]));
  }
  const img = sharp(data, { raw: { width: w, height: h, channels: 3 } });
  await img.clone().webp({ quality: 80 }).toFile(path.join(out, `${name}.webp`));
  await img.clone().resize({ width: 800, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(out, `${name}-s.webp`));
}
for (const f of fs.readdirSync(from).filter((f) => f.endsWith(".webp") && !f.endsWith("-s.webp"))) {
  const name = f.slice(0, -5);
  if (!only.length || only.includes(name)) await grade(path.join(from, f), name);
}
