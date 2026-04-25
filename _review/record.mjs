import { chromium } from "playwright";
import { mkdir, rename, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp`;

await mkdir(TMP, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  recordVideo: { dir: TMP, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
// settle fonts/heatmap
await page.waitForTimeout(800);
// 4 seconds of heartbeat
await page.waitForTimeout(4000);
await ctx.close();
await browser.close();

// playwright writes a webm with a generated name; find it and convert to mov
const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;
const dst = `${OUT}/phase-02-heartbeat.mov`;

await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-i", src,
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "-an",
    dst,
  ]);
  p.stderr.on("data", () => {}); // mute
  p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
});

console.log(`wrote ${dst}`);
