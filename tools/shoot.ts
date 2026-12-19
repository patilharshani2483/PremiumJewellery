/**
 * Catalogue photography. Needs `npx vite --port 5199` running in frontend/.
 *   npx tsx tools/shoot.ts stills 0/2     (shard 0 of 2)
 *   npx tsx tools/shoot.ts film 0/2 [slug]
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
await page.goto(`http://localhost:5199/studio.html${mode === "film" ? "?dpr=1&small" : ""}`);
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
  if (mode === "stills" && !only && fs.existsSync(path.join(out, p.slug, "4.webp"))) continue; // resume
  if (++done % 5 === 0) { await page.reload(); await page.waitForFunction("window.ready"); } // frees GPU memory
  const dir = path.join(out, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  const contrast = p.backdrop === "burgundy" ? "ivory" : "burgundy";
  if (mode === "stills") {
    const shots = [["hero", p.backdrop], ["angle", contrast], ["macro", p.backdrop], ["alt", p.backdrop === "blush" ? "pearl" : "blush"]];
    for (const [i, [view, bg]] of shots.entries()) {
      const png = await grab({ design: p.design, view, bg }, "image/png", 6);
      await sharp(png).resize(1000).webp({ quality: 84 }).toFile(path.join(dir, `${i + 1}.webp`));
      if (i < 2) await sharp(png).resize(520).webp({ quality: 80 }).toFile(path.join(dir, `${i + 1}-s.webp`));
    }
  } else {
    const N = 96;
    const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "24", "-c:v", "mjpeg", "-i", "-", "-vf", "scale=640:800", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", path.join(dir, "film.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
    for (let i = 0; i < N; i++) ff.stdin.write(await grab({ design: p.design, view: "hero", bg: "burgundy", turn: (i / N) * Math.PI * 2, shadows: false }, "image/jpeg", 1));
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
  }
  console.log(p.slug);
}
await browser.close();
