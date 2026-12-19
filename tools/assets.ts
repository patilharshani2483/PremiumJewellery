/**
 * Site artwork. Needs `npm run dev` running.
 *   npx tsx tools/assets.ts cuts 0/2 | film <stone|ring|jhumka|crest> <outdir> | silk
 */
import { chromium } from "playwright-core";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpeg from "ffmpeg-static";
import { PRODUCTS } from "../backend/src/seed/catalogue.ts";

const [mode, a = "0/1", out = "."] = process.argv.slice(2);
const pub = path.resolve("frontend/public");
const size = mode === "film" ? [1920, 1080] : [1000, 1000];
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
page.on("pageerror", (e) => { console.error(e.message); process.exit(1); });
const open = async () => { await page.goto(`http://localhost:5173/assets.html?w=${size[0]}&h=${size[1]}`); await page.waitForFunction("window.ready"); await page.waitForTimeout(600); };
await open();
const buf = (d: string) => Buffer.from(d.split(",")[1], "base64");

if (mode === "cuts") {
  const [k, n] = a.split("/").map(Number);
  let i = 0;
  for (const p of PRODUCTS.filter((_, j) => j % n === k)) {
    if (++i % 6 === 0) await open();
    await page.evaluate((d) => (window as any).load({ kind: "cut", design: d }), p.design as any);
    const png = buf(await page.evaluate(() => (window as any).still()));
    await sharp(png).trim({ threshold: 2 }).resize({ width: 760, height: 760, fit: "inside" }).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(pub, "products", p.slug, "cut.webp"));
  }
}
if (mode === "film") {
  await page.evaluate((s) => (window as any).load({ kind: "film", scene: s }), a);
  const N = 104;
  const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "24", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", "12", "-preset", "fast", "-pix_fmt", "yuv420p", path.join(out, `${a}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < N; i++) if (!ff.stdin.write(buf(await page.evaluate((k) => (window as any).frame(k), i / (N - 1))))) await new Promise((r) => ff.stdin.once("drain", r));
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
}
if (mode === "silk") {
  const dir = path.join(pub, "art");
  fs.mkdirSync(dir, { recursive: true });
  const S: [string, string, string, string, number, number][] = [
    ["silk-wine", "#1d0207", "#6d1229", "#d9657c", 1.3, 1], ["silk-blush", "#d9a596", "#f5dcd2", "#fff8f3", 4.1, 1], ["silk-pearl", "#d8cbb8", "#f6f0e6", "#ffffff", 8.6, 0.9],
    ["silk-gold", "#b98f4e", "#ecd6a6", "#fffaf0", 12.2, 1], ["silk-green", "#021511", "#0b4236", "#62a78f", 17.5, 1],
  ];
  for (const [name, ...v] of S) {
    const png = buf(await page.evaluate(([d, m, l, s, z]) => (window as any).silk(d, m, l, 2000, 1250, s, z), v as any) as string);
    await sharp(png).webp({ quality: 74 }).toFile(path.join(dir, `${name}.webp`));
    await sharp(png).resize(900).webp({ quality: 70 }).toFile(path.join(dir, `${name}-s.webp`));
  }
}
await browser.close();
