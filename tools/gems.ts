/** The loose stones on the homepage. Needs `npm run dev` running.  npx tsx tools/gems.ts */
import { chromium } from "playwright-core";
import sharp from "sharp";
import fs from "node:fs";

const STONES = { diamond: "round", ruby: "oval", emerald: "emerald", sapphire: "cushion", morganite: "pear", pearl: "round" };
const out = "frontend/public/gems";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on("pageerror", (e) => console.error(e.message));
for (const [stone, cut] of Object.entries(STONES)) {
  await page.goto(`http://localhost:5173/gems.html?stone=${stone}&cut=${cut}`);
  await page.waitForSelector("canvas");
  await page.waitForTimeout(2500);
  const png = await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"));
  await sharp(Buffer.from(png.split(",")[1], "base64")).trim().resize(560, 560, { fit: "contain", background: "#0000" }).webp({ quality: 86, alphaQuality: 90 }).toFile(`${out}/${stone}.webp`);
}
await browser.close();
