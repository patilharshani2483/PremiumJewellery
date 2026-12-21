/**
 * The unboxing films. Needs `npm run dev` running.
 * The unwrap films are drawn with an empty box; real pieces, filmed on a turntable (public/turning), are then laid into the lid and keep turning in a loop.
 *   npx tsx tools/box.ts hero | hero-m | gift | unwrap | unwrap-m [--stills outdir]
 */
import { chromium } from "playwright-core";
import sharp from "sharp";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import ffmpeg from "ffmpeg-static";

/* size, how far the box sits off centre, how close the camera stands */
const CUTS: Record<string, { w: number; h: number; q: string; dpr: number; crf: number }> = {
  "hero": { w: 1920, h: 1080, q: "piece=ring&sx=0.2&sy=0.03&near=1.06", dpr: 1.5, crf: 21 },
  "hero-m": { w: 864, h: 1080, q: "piece=ring&sx=0&sy=0.02&near=0.92", dpr: 1.5, crf: 23 },
  "gift": { w: 720, h: 720, q: "piece=jhumka&sx=0&sy=0.04&near=1.12", dpr: 1.5, crf: 24 },
};
const ONCE: typeof CUTS = {
  "unwrap": { w: 1920, h: 1080, q: "film=unwrap&piece=none&sx=0.2&sy=0.03&near=1.02", dpr: 1.5, crf: 22 },
  "unwrap-m": { w: 864, h: 1080, q: "film=unwrap&piece=none&sx=0&sy=0.02&near=0.86", dpr: 1.5, crf: 24 },
};
/** Where the open lid stands in each cut, and how large a piece is shown there */
const LIDS: Record<string, { x: number; y: number; size: number }> = { "unwrap": { x: 1342, y: 400, size: 372 }, "unwrap-m": { x: 430, y: 418, size: 336 } };
const PIECES = ["10", "21", "23", "15", "07"];
/** Lays the turning pieces into the empty box: the first one rises as the lid opens, and the loop carries on from exactly there. */
function lay(clean: string, last: string, out: string) {
  const { x, y, size } = LIDS[name], RISE = 4, END = 8, STAY = 4.6, MIX = 0.6;
  const run = (args: string[]) => execFileSync(ffmpeg as unknown as string, ["-y", "-loglevel", "error", ...args]);
  const clip = (n: string) => path.resolve("frontend/public/turning", `${n}.mp4`);
  const encode = ["-c:v", "libx264", "-crf", String(c.crf), "-preset", "slow", "-aq-mode", "3", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
  const spot = `x=${x - size / 2}:y=${y - size / 2}`;
  const black = (d: number) => `color=black:s=${c.w}x${c.h}:r=30:d=${d},format=gbrp`;
  run(["-i", clean, "-i", clip(PIECES[0]), "-filter_complex",
    `[1]scale=${size}:-1,format=gbrp,fade=in:st=0:d=0.7,setpts=PTS+${RISE}/TB[p];${black(END)}[k];[k][p]overlay=x=${x - size / 2}:y='${y - size / 2}+${Math.round(size * 0.55)}*pow(1-min(1,max(0,(t-${RISE})/1.6)),3)':enable='gte(t,${RISE})':format=gbrp[l];[0]format=gbrp[b];[b][l]blend=all_mode=lighten,noise=alls=3:allf=t,format=yuv420p`,
    "-t", String(END), ...encode, path.join(out, `${name}.mp4`)]);
  // In the loop: the rest of the first piece, the others in turn, then the first again up to the moment the loop began.
  const parts = [[PIECES[0], END - RISE, STAY], ...PIECES.slice(1).map((n) => [n, 0, STAY + MIX]), [PIECES[0], 0, END - RISE + MIX]] as [string, number, number][];
  let graph = "", at = 0, prev = "s0";
  parts.forEach(([, from, d], i) => { graph += `[${i + 1}]trim=${from}:${from + d},setpts=PTS-STARTPTS,scale=${size}:-1,fps=30,format=gbrp,settb=1/30[s${i}];`; });
  parts.slice(1).forEach(([, , d], i) => { at += (i ? parts[i][2] : parts[0][2]) - MIX; graph += `[${prev}][s${i + 1}]xfade=transition=fade:duration=${MIX}:offset=${at.toFixed(3)}[x${i}];`; prev = `x${i}`; void d; });
  const total = at + parts.at(-1)![2];
  run(["-loop", "1", "-framerate", "30", "-t", String(total), "-i", last, ...parts.flatMap(([n]) => ["-i", clip(n)]), "-filter_complex", `${graph}${black(total)}[k];[k][${prev}]overlay=${spot}:format=gbrp[l];[0]format=gbrp[b];[b][l]blend=all_mode=lighten,format=yuv420p`, "-t", total.toFixed(3), ...encode, path.join(out, `${name}-loop.mp4`)]);
  run(["-i", path.join(out, `${name}-loop.mp4`), "-frames:v", "1", "-quality", "86", path.join(out, `${name}-open.webp`)]);
  console.log(name, "loop", total.toFixed(1), "s");
}

const [name, flag, dir = "."] = process.argv.slice(2);
const once = name in ONCE;
const c = CUTS[name] ?? ONCE[name];
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: c.w, height: c.h } });
page.on("pageerror", (e) => { console.error(e.message); process.exit(1); });
page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 300)));
await page.goto(`${process.env.STUDIO ?? "http://localhost:5173"}/box.html?w=${c.w}&h=${c.h}&dpr=${c.dpr}&${c.q}`);
await page.waitForFunction("window.ready", null, { timeout: 30000 });
await page.evaluate("window.warm()");
const grab = async (t: number) => Buffer.from(((await page.evaluate((x) => (window as any).frame(x), t)) as string).split(",")[1], "base64");
if (flag === "--stills") {
  for (const t of once ? [0, 0.8, 1.5, 2, 2.4, 2.7, 3, 3.4, 4, 4.6, 5.2, 6] : [0, 1.8, 3, 5.5, 9.6]) await sharp(await grab(t)).resize(c.w).jpeg({ quality: 88 }).toFile(path.join(dir, `${name}-${t}.jpg`));
} else if (once) {
  const FPS = 30, SECONDS = 8, out = path.resolve("frontend/public/film"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "box-"));
  await sharp(await grab(0)).resize(c.w).webp({ quality: 82 }).toFile(path.join(out, `${name}.webp`));
  const clean = path.join(tmp, "clean.mp4"), last = path.join(tmp, "last.png");
  const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", `scale=${c.w}:${c.h}:flags=lanczos,format=yuv444p`, "-c:v", "libx264", "-crf", "10", "-preset", "veryfast", clean], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < FPS * SECONDS; i++) if (!ff.stdin.write(await grab(i / FPS))) await new Promise((r) => ff.stdin.once("drain", r));
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  await sharp(await grab(SECONDS - 1 / FPS)).resize(c.w, c.h).png().toFile(last);
  lay(clean, last, out);
} else {
  const FPS = 30, LOOP = 12, MIX = 15, out = path.resolve("frontend/public/film");
  // The last half second is drawn twice and blended over the start, so even the drifting dust has no visible seam.
  const ff = spawn(ffmpeg as unknown as string, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-filter_complex",
    `[0]scale=${c.w}:${c.h}:flags=lanczos,split[p][q];[p]trim=start_frame=${FPS * LOOP},setpts=PTS-STARTPTS[a];[q]trim=end_frame=${FPS * LOOP},setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=${MIX / FPS}:offset=0,noise=alls=3:allf=t,format=yuv420p`,
    "-c:v", "libx264", "-crf", String(c.crf), "-preset", "slow", "-aq-mode", "3", "-movflags", "+faststart", path.join(out, `${name}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < FPS * LOOP + MIX; i++) if (!ff.stdin.write(await grab(i / FPS))) await new Promise((r) => ff.stdin.once("drain", r));
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  await sharp(await grab(6)).resize(c.w).webp({ quality: 82 }).toFile(path.join(out, `${name}.webp`));
}
await browser.close();
