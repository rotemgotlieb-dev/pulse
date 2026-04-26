/**
 * phase-10-fly-pace.mov — captures the new slower cursor-fly.
 *
 * Phase 10 retimed (~2.4 s before card opens):
 *   - dot fade-in (240 ms)
 *   - 100 ms hold
 *   - label fades in (120 ms)
 *   - idle (180 ms)
 *   - fly (1100 ms — was 720) → reads deliberate, not frantic
 *   - label fades out (140 ms)
 *   - dot pulses (360 ms — was 280) → weighted landing
 *   - 60 ms breath
 *   - dot dissolves (140 ms)
 *
 * Output: 3 s clip — captures the meat of the flight (chip → land → card
 * begins to open). Trim head so the click is at frame ~0.4 s.
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-phase-10-fly-pace`;
const FINAL = `${OUT}/phase-10-fly-pace.mov`;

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
await page.waitForTimeout(1200);

// Pre-roll so heartbeat is established before the click.
await page.waitForTimeout(600);

const chip = page.getByRole("button", { name: "Worst issue right now" });
await chip.click();
// Move mouse off-screen so the closing frame is clean
await page.mouse.move(200, 50);

// Wait for the full sequence + card enter to finish recording the landing
await page.waitForTimeout(3500);

await ctx.close();
await browser.close();

const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;

// Capture is ~5.3 s; trim to the last 3.4 s so click + slower flight +
// landing pulse + card-open settle.
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-sseof", "-3.4",
    "-i", src,
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "-an",
    FINAL,
  ]);
  p.stderr.on("data", () => {});
  p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
});

console.log(`wrote ${FINAL}`);

dropToDesktop("phase-10");
