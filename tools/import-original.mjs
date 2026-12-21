/**
 * Brings the photographs and films of the original Rajani Jewels site into this project.
 *   node tools/import-original.mjs <original>/frontend [photos] [films] [turning] [light]
 * Originals are copied byte for byte. Beside them go light copies: a 4:5 card per photograph (never cropped; the space around it
 * is the photograph's own edge, softened) and, per film, a small silent version with a poster for pages that show many at once.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";

const [from, ...only] = process.argv.slice(2);
const todo = (k) => !only.length || only.includes(k);
const pub = path.resolve("frontend/public");
const ff = (...a) => execFileSync(ffmpeg, ["-y", "-loglevel", "error", ...a]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rj-"));

if (todo("photos")) {
  fs.copyFileSync(path.join(from, "src/data/products.js"), path.join(tmp, "p.mjs"));
  const { default: raw } = await import(pathToFileURL(path.join(tmp, "p.mjs")).href);
  const out = path.join(pub, "catalogue");
  fs.mkdirSync(out, { recursive: true });
  const [W, H] = [720, 900];
  let n = 0;
  for (const [src] of raw.flatMap((p) => p.images)) {
    const name = path.basename(src), file = path.join(from, "public", src);
    fs.copyFileSync(file, path.join(out, name));
    const flat = await sharp(file).flatten({ background: "#fff" }).png().toBuffer();
    const back = await sharp(flat).resize(W, H, { fit: "cover" }).blur(38).toBuffer();
    const whole = await sharp(flat).resize(W, H, { fit: "inside" }).toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = whole.info, tall = w < W - 2, wide = h < H - 2;
    // The seam between photograph and surround fades over a few pixels.
    const fade = Buffer.from(`<svg width="${w}" height="${h}"><defs><linearGradient id="g" x2="${tall ? 1 : 0}" y2="${wide ? 1 : 0}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".05" stop-color="#fff"/><stop offset=".95" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="${tall || wide ? "url(#g)" : "#fff"}"/></svg>`);
    const soft = await sharp(whole.data).ensureAlpha().composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
    await sharp(back).composite([{ input: soft, gravity: "centre" }]).webp({ quality: 84 }).toFile(path.join(out, name.replace(/\.\w+$/, "-card.webp")));
    n++;
  }
  console.log(`${n} photographs`);
}

if (todo("films") || todo("turning")) {
  const out = path.join(pub, "films");
  fs.mkdirSync(out, { recursive: true });
  if (todo("films")) for (const f of fs.readdirSync(path.join(from, "public/gallery")).filter((x) => x.endsWith(".mp4"))) {
    const src = path.join(from, "public/gallery", f), base = path.join(out, f.replace(".mp4", ""));
    fs.copyFileSync(src, `${base}.mp4`);
    ff("-i", src, "-an", "-vf", "scale='min(480,iw)':-2", "-c:v", "libx264", "-crf", "27", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${base}-s.mp4`);
    ff("-ss", "0.4", "-i", src, "-frames:v", "1", "-quality", "84", `${base}.webp`);
  }
  // The turning pieces on the homepage: cut close, black made truly black so they can stand on any dark ground, a little quicker.
  const spins = path.join(pub, "turning");
  fs.mkdirSync(spins, { recursive: true });
  for (const [id, top, start] of [["04", 0, 0], ["07", 0, 2.4], ["09", 0.32, 0], ["10", 0, 0], ["12", 0, 0], ["15", 0, 0], ["21", 0, 4.4], ["23", 0.27, 0]]) {
    const src = path.join(from, "public/gallery", `video-${id}.mp4`), dir = path.join(tmp, id);
    fs.mkdirSync(dir);
    ff("-i", src, "-vf", "fps=2", "-t", "12", path.join(dir, "%d.png"));
    let box = [1e9, 1e9, 0, 0], iw = 0, ih = 0;
    for (const p of fs.readdirSync(dir)) {
      const { data, info } = await sharp(path.join(dir, p)).greyscale().raw().toBuffer({ resolveWithObject: true });
      [iw, ih] = [info.width, info.height];
      const bottom = id === "23" ? ih * 0.73 : ih;
      for (let y = Math.ceil(ih * top); y < bottom; y++) for (let x = 0; x < iw; x++) if (data[y * iw + x] > 74) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    }
    const pad = 8, x = Math.max(0, box[0] - pad), y = Math.max(Math.ceil(ih * top), box[1] - pad), w = Math.min(iw - x, box[2] - x + pad) & ~1, h = Math.min(ih - y, box[3] - y + pad) & ~1, s = Math.max(w, h);
    const o = path.join(spins, id);
    ff("-ss", String(start), "-i", src, "-an", "-t", "15", "-vf", `crop=${w}:${h}:${x}:${y},colorlevels=rimin=0.09:gimin=0.09:bimin=0.09,pad=${s}:${s}:(ow-iw)/2:oh-ih:black,scale=600:600:flags=lanczos,setpts=PTS/1.8`, "-r", "30", "-c:v", "libx264", "-crf", "28", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${o}.mp4`);
    ff("-i", `${o}.mp4`, "-frames:v", "1", "-quality", "88", `${o}.webp`);
    console.log("turning", id, w, h);
  }
}
if (todo("light")) {
  // The homepage opening: the same films with their own reflection kept, larger, on true black. Crop is x, y, width and height as shares of the frame.
  const out = path.join(pub, "light");
  fs.mkdirSync(out, { recursive: true });
  for (const [id, start, [x, y, w, h]] of [["21", 4.4, [0, 0, 1, 1]], ["10", 0, [0, 0, 1, 1]], ["23", 0, [0, 0.29, 1, 0.43]], ["09", 0, [0, 0.34, 1, 0.66]], ["07", 2.4, [0, 0, 1, 1]], ["15", 0, [0.16, 0.2, 0.64, 0.74]]]) {
    const src = path.join(from, "public/gallery", `video-${id}.mp4`), o = path.join(out, id);
    ff("-ss", String(start), "-i", src, "-an", "-t", "16", "-vf", `crop=iw*${w}:ih*${h}:iw*${x}:ih*${y},colorlevels=rimin=0.08:gimin=0.08:bimin=0.08,pad='max(iw,ih)':'max(iw,ih)':(ow-iw)/2:(oh-ih)/2:black,scale=840:840:flags=lanczos,unsharp=5:5:0.55:3:3:0,setpts=PTS/1.5`, "-r", "30", "-c:v", "libx264", "-crf", "25", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${o}.mp4`);
    ff("-i", `${o}.mp4`, "-frames:v", "1", "-quality", "86", `${o}.webp`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
