/**
 * Phase 7c entry — 6 s capture of the full compare entry/exit sequence:
 *   card open → click Compare → compare enters → drag scrubber → exit → home
 *
 * Beat plan (relative to recording start):
 *   0.0   ISS-002 card open (hovered before recording; sparkline drawn)
 *   1.0   click Compare side-by-side
 *   1.0–1.4  home main fades (180 ms) + compare enters (240 ms translateY 12→0)
 *   1.4   compare overlay landed; scrubber/evidence fades in
 *   2.0   begin scrubber drag towards mid-week
 *   3.5   scrubber settled at ~3 days ago — heatmaps differ across time
 *   4.2   press Escape → exit
 *   4.4   compare fades out (200 ms); home main fades back in (180 ms)
 *   5.0–6.0 dwell on returned card so the card-still-open detail reads
 *
 * The .mov is the cinematic hero. Capture deliberately. Record the full
 * page (not the canvas crop) so the affordance click + return-home both
 * read in context.
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const FINAL = `${OUT_DIR}/phase-07c-entry.mov`;

const tmp = mkdtempSync(join(tmpdir(), "phase-07c-"));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: tmp, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(900);

// Open the ISS-002 card before the recording window — the .mov starts with
// the card already on screen so 1.0 s of "click happens" is preserved.
await page.locator('[data-zone-id="ISS-002"]').first().hover();
// hover-open (120) + outer enter (240) + sparkline (~600) ≈ 1000 ms
await page.waitForTimeout(1100);

const t0 = Date.now();
async function waitTo(targetMs) {
  const elapsed = Date.now() - t0;
  if (elapsed < targetMs) await page.waitForTimeout(targetMs - elapsed);
}

// 0.0 – 1.0  dwell on diagnosis card (Compare affordance visible)
await waitTo(1000);

// Click Compare side-by-side
await page.locator(".cta-compare").click();

// 1.0 – 2.0  compare enters; scrubber/evidence fade lands by ~1.6 s
await waitTo(2000);

// 2.0 – 3.5  drag the shared scrubber to ~3 days ago
const handle = page.locator('[role="slider"][aria-label*="scrubber"]').first();
await handle.focus();
await page.keyboard.press("End"); // value = 0 (today)
// Three Shift+ArrowLeft → 3 days back. Spaced presses so the heatmap morph
// is visibly continuous on the recording rather than snapping.
await page.keyboard.down("Shift");
await page.keyboard.press("ArrowLeft");
await waitTo(2400);
await page.keyboard.press("ArrowLeft");
await waitTo(2800);
await page.keyboard.press("ArrowLeft");
await page.keyboard.up("Shift");

// 3.5 – 4.2  rest at mid-week — both heatmaps settled, side-by-side reads
await waitTo(4200);

// 4.2 – 5.5  exit
await page.keyboard.press("Escape");

// 5.5 – 6.0  dwell briefly on the returned home (card still open at zone)
await waitTo(6000);

await ctx.close();
await browser.close();

const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
if (!webm) {
  console.error("no .webm produced");
  process.exit(1);
}
const webmPath = join(tmp, webm);
// Trim the last 6.4 s — the page.waitForTimeout(900) on goto leaves head
// stretch we want trimmed. -sseof picks the tail; the ffmpeg run also re-
// encodes to libx264/yuv420p for QuickTime-friendly playback.
execSync(
  `ffmpeg -y -sseof -6.4 -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${FINAL}"`,
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true, force: true });
console.log(`saved ${FINAL}`);

dropToDesktop("phase-07c");
