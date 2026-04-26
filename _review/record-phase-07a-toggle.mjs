/**
 * Phase 7a — 5 s recording of switching through all four heatmap layers
 * in sequence, on Task Board.
 *
 * Beat plan (timestamps relative to recording start):
 *   0.0  Default friction layer visible
 *   1.0  Click "Rage Clicks" → 400ms cross-fade to red palette
 *   2.0  Click "Dead Clicks" → cross-fade to amber palette
 *   3.0  Click "Attention"   → cross-fade to blue palette
 *   4.0  Click "Friction"    → cross-fade back to coral palette
 *   5.0  Stop
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL = "http://localhost:3344/";
const OUT_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const FINAL = `${OUT_DIR}/phase-07a-toggle.mov`;

const tmp = mkdtempSync(join(tmpdir(), "phase-07a-"));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: tmp, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

// Recording starts at context create; we want the visible window to begin
// near "now" so the .mov shows the layer dance. We'll trim with -sseof at
// the end and discard the page-load tail.
const t0 = Date.now();
async function waitTo(targetMs) {
  const elapsed = Date.now() - t0;
  if (elapsed < targetMs) await page.waitForTimeout(targetMs - elapsed);
}

// 0.0 – 1.0 friction (already active)
await waitTo(1000);
await page.getByRole("radio", { name: "Rage Clicks" }).click();

// 1.0 – 2.0 rage clicks
await waitTo(2000);
await page.getByRole("radio", { name: "Dead Clicks" }).click();

// 2.0 – 3.0 dead clicks
await waitTo(3000);
await page.getByRole("radio", { name: "Attention" }).click();

// 3.0 – 4.0 attention
await waitTo(4000);
await page.getByRole("radio", { name: "Friction" }).click();

// 4.0 – 5.0 back to friction
await waitTo(5000);

await ctx.close();
await browser.close();

const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
if (!webm) {
  console.error("no .webm produced");
  process.exit(1);
}
const webmPath = join(tmp, webm);
// Trim the last 5.4 s — covers the layer dance plus a tiny tail beat.
execSync(
  `ffmpeg -y -sseof -5.4 -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${FINAL}"`,
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true, force: true });
console.log(`saved ${FINAL}`);
