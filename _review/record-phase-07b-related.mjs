/**
 * Phase 7b — 5 s recording of clicking a related-issue chip on the
 * KanbanColumn card and watching the card transition to TaskCard (ISS-007).
 *
 * Beat plan (relative to recording start):
 *   0.0  ISS-002 card open (hovered ahead of recording start)
 *   1.0  Click ISS-007 chip → current card closes, scrubber jumps to ISS-007
 *        peak (peakDayOffset = 6, same as ISS-002 so this is mostly a
 *        zone-to-zone slide), new card opens with leader line draw
 *   2.5  Resting on ISS-007 card (TaskCard)
 *   3.5  Click ISS-002 chip on the now-open ISS-007 card → reverse handoff
 *   5.0  Stop
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const FINAL = `${OUT_DIR}/phase-07b-related.mov`;

const tmp = mkdtempSync(join(tmpdir(), "phase-07b-"));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: tmp, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

// Open ISS-002 card before recording window starts.
await page.locator('[data-zone-id="ISS-002"]').first().hover();
// Wait for hover-open (120 ms) + outer enter (240 ms) + sparkline (~600 ms).
await page.waitForTimeout(1100);

const t0 = Date.now();
async function waitTo(targetMs) {
  const elapsed = Date.now() - t0;
  if (elapsed < targetMs) await page.waitForTimeout(targetMs - elapsed);
}

// 0.0 – 1.0 dwell on ISS-002 card with sparkline drawn-in
await waitTo(1000);

// Click ISS-007 chip — the related chips render inside the card.
// They contain text like "ISS-007 · TaskCard"; locate by ID prefix.
const chip007 = page.locator('button.related-chip', { hasText: "ISS-007" }).first();
await chip007.click();

// 1.0 – 3.5 watch the handoff: close (200 ms grace + 180 ms exit), open new
// (240 ms enter + 400 ms sparkline draw) ≈ 1 s. Then settle.
await waitTo(3500);

// Click ISS-002 chip on the now-open ISS-007 card to demonstrate reverse.
const chip002 = page.locator('button.related-chip', { hasText: "ISS-002" }).first();
await chip002.click();

// 3.5 – 5.0 watch reverse handoff
await waitTo(5000);

await ctx.close();
await browser.close();

const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
if (!webm) {
  console.error("no .webm produced");
  process.exit(1);
}
const webmPath = join(tmp, webm);
execSync(
  `ffmpeg -y -sseof -5.4 -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${FINAL}"`,
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true, force: true });
console.log(`saved ${FINAL}`);

// Bundle every phase-07b artifact (this mov + the stills, if previously
// shot in the same session) and drop the zip on the user's desktop.
// Convention documented in learnings.md (Session 2026-04-26d).
dropToDesktop("phase-07b");
