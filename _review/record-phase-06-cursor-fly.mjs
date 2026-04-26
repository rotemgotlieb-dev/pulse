/**
 * phase-06-cursor-fly.mov — refined beat timing.
 *
 * Phase 6 timeline (≈ 1.98 s before card opens):
 *   - dot fade-in (240 ms, scale 0.6 → 1.0)
 *   - 100 ms hold
 *   - label fades in (120 ms)
 *   - idle (180 ms)
 *   - fly (720 ms, label springs after dot)
 *   - label fades out (140 ms)
 *   - dot pulses (280 ms, label gone)
 *   - 60 ms breath
 *   - dot dissolves (140 ms)
 *
 * Then card enter (240 ms) + leader-in (240 ms delay + 280 ms draw).
 * Total visible from click ≈ 2.74 s. Add a small pre-roll + post-roll for
 * a ~4 s capture.
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-phase-06-cursor-fly`;

await mkdir(TMP, { recursive: true });

const VW = 1440;
const VH = 900;

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: VW, height: VH },
  deviceScaleFactor: 2,
  recordVideo: { dir: TMP, size: { width: VW, height: VH } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(1200); // fonts + first heartbeat frame settle

// Brief pre-roll so the heartbeat is established before the chip click
await page.waitForTimeout(700);

const chip = page.getByRole("button", { name: "Worst issue right now" });
await chip.click();
// Move mouse out of the chip so the closing frame is clean
await page.mouse.move(200, 50);

// Full sequence + card enter + leader draw + small hold
await page.waitForTimeout(3000);

await ctx.close();
await browser.close();

const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;
const dst = `${OUT}/phase-06-cursor-fly.mov`;

// Trim to the last 4 s — the cursor-fly + landing.
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-sseof", "-4.0",
    "-i", src,
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "-an",
    dst,
  ]);
  p.stderr.on("data", () => {});
  p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
});

console.log(`wrote ${dst}`);
