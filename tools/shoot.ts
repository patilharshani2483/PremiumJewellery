/**
 * Catalogue photography. Needs `npm run dev` running.
 *   npx tsx tools/shoot.ts stills 0/2     (shard 0 of 2)
 *   npx tsx tools/shoot.ts film 0/2 [slug]
 *   npx tsx tools/shoot.ts cut 0/1 [slug]    transparent picture, cropped to the piece
 *   npx tsx tools/shoot.ts spin 0/1 [slug]   one slow turn on pure black, cropped; the page lays it over itself with `lighten`
 */
import { chromium } from "playwright-core";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import ffmpeg from "ffmpeg-static";
import { PRODUCTS } from "../backend/src/seed/catalogue.ts";

const [mode = "stills", shard = "0/1", only] = process.argv.slice(2);
const [k, n] = shard.split("/").map(Number);
const out = path.resolve("frontend/public/products");
const list = PRODUCTS.filter((p, i) => (only ? only.split(",").includes(p.slug) : true) && i % n === k);

const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1000, height: 1250 } });
page.on("pageerror", (e) => { console.error(e.message); process.exit(1); });
await page.goto(`${process.env.STUDIO ?? "http://localhost:5173"}/studio.html${mode === "film" || mode === "spin" ? "?dpr=1&small" : ""}`);
await page.waitForFunction("window.ready", null, { timeout: 20000 });
const grab = async (shot: object, type: string, frames: number) => {
  const d = await page.evaluate(async ([s, t, f]) => {
    await (window as any).shoot(s, f);
    return document.querySelector("canvas")!.toDataURL(t as string, 0.95);
  }, [shot, type, frames] as const);
  return Buffer.from(d.split(",")[1], "base64");
};

let done = 0;
for (const p of list) {
  if (process.env.SINCE && fs.existsSync(path.join(out, p.slug, mode === "stills" ? "4.webp" : "film.mp4")) && fs.statSync(path.join(out, p.slug, mode === "stills" ? "4.webp" : "film.mp4")).mtimeMs > Number(process.env.SINCE)) continue; // resume a run that began at SINCE
  if (++done % 5 === 0) { await page.reload(); await page.waitForFunction("window.ready"); } // frees GPU memory
  const dir = path.join(out, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  if (mode === "stills") {
    const shots = [["hero", "onyx"], ["angle", "smoke"], ["macro", "onyx"], ["alt", "smoke"]];
    for (const [i, [view, bg]] of shots.entries()) {
      const png = await grab({ design: p.design, view, bg }, "image/png", 6);
      await sharp(png).resize(1000).webp({ quality: 84 }).toFile(path.join(dir, `${i + 1}.webp`));
      if (i < 2) await sharp(png).resize(520).webp({ quality: 80 }).toFile(path.join(dir, `${i + 1}-s.webp`));
    }
  } else if (mode === "cut") {
    const png = await grab({ design: p.design, view: "hero", bg: "none", shadows: false }, "image/png", 6);
    await sharp(png).trim({ threshold: 4 }).resize(p.design.form === "kundan-collar" ? 1500 : 760, p.design.form === "kundan-collar" ? 1500 : 760, { fit: "inside" }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(dir, "cut.webp"));
  } else if (mode === "spin") {
    const N = 150; // five seconds a turn at 30 frames
    const pics: Buffer[] = [];
    let box = { l: 1e4, t: 1e4, r: 0, b: 0 };
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const jpg = await grab({ design: p.design, view: "hero", bg: "black", turn: t - 0.72 * Math.sin(t), shadows: false }, "image/jpeg", 1); // lingers on its face, passes its back quickly
      pics.push(jpg);
      if (i % 6 === 0) {
        const { info } = await sharp(jpg).trim({ background: "#000", threshold: 24 }).toBuffer({ resolveWithObject: true });
        const [l, y] = [-(info.trimOffsetLeft ?? 0), -(info.trimOffsetTop ?? 0)];
        box = { l: Math.min(box.l, l), t: Math.min(box.t, y), r: Math.max(box.r, l + info.width), b: Math.max(box.b, y + info.height) };
      }
    }
    const pad = 6;
    const w = box.r - box.l + pad * 2, h = box.b - box.t + pad * 2;
    const k = Math.min(1, 720 / Math.max(w, h));
    const even = (v: number) => Math.round((v * k) / 2) * 2;
    const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-vf", `crop=${w}:${h}:${Math.max(0, box.l - pad)}:${Math.max(0, box.t - pad)},scale=${even(w)}:${even(h)}`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", path.join(dir, "spin.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
    for (const j of pics) ff.stdin.write(j);
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
  } else {
    const N = 96;
    const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "24", "-c:v", "mjpeg", "-i", "-", "-vf", "scale=640:800", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", path.join(dir, "film.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
    for (let i = 0; i < N; i++) ff.stdin.write(await grab({ design: p.design, view: "hero", bg: "onyx", turn: (i / N) * Math.PI * 2, shadows: false }, "image/jpeg", 1));
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
  }
  console.log(p.slug);
}
await browser.close();
