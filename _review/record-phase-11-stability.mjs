/**
 * phase-11-stability.mov — proves the indicator dot under each hot zone is
 * statically anchored to issue.position {x, y}, not heartbeat-driven.
 *
 * Beat plan (~6 s capture):
 *   0.0  page settled, cursor parked above the canvas
 *   0.5  cursor moved to ISS-002 hot zone (KanbanColumn, 50%/50%)
 *   1.0  cursor frozen — held stationary
 *   6.0  end (5+ seconds of hover with cursor still)
 *
 * The video shows the bloom heartbeat-modulating (scale 1.00–1.03, alpha
 * 0.92–1.00 over 2.4 s loop) while the indicator dot remains pixel-fixed.
 * If the dot were bound to the bloom centroid it would visibly drift in
 * the same 2.4 s rhythm; it does not.
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-phase-11-stability`;
const FINAL = `${OUT}/phase-11-stability.mov`;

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

// Pre-roll
await page.mouse.move(720, 80);
await page.waitForTimeout(400);

// Move to ISS-002 zone center
const zone = page.locator('button[data-zone-id="ISS-002"]').first();
const zoneBox = await zone.boundingBox();
if (!zoneBox) throw new Error("no ISS-002 zone box");
const zoneCx = zoneBox.x + zoneBox.width / 2;
const zoneCy = zoneBox.y + zoneBox.height / 2;
await page.mouse.move(zoneCx, zoneCy, { steps: 16 });

// Hold cursor still for 5+ seconds — this is the stability proof.
await page.waitForTimeout(5300);

await ctx.close();
await browser.close();

const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;

// Trim the leading pre-roll; keep the meat (hover landing + 5 s hold).
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-ss", "1.4",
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

dropToDesktop("phase-11");
