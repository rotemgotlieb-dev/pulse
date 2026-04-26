/**
 * Phase 8a mount — 4 s capture: home canvas → click "Show me the fix" →
 * deep-dive page renders with staggered top-down mount.
 *
 * Beat plan (relative to recording start):
 *   0.0   home canvas, ISS-002 diagnosis card open
 *   0.6   click "Show me the fix →"
 *   0.7   route transition; deep-dive begins to render
 *   0.7+  staggered mount: header → metrics → diagnosis → recs cascade
 *   3.5   recs settled; rest on the full deep-dive
 *   4.0   end
 *
 * The recording is captured on the full Next.js client navigation — it's
 * a soft route swap, not a hard reload, so the entire transition reads as
 * one continuous motion.
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const FINAL = `${OUT_DIR}/phase-08a-mount.mov`;

const tmp = mkdtempSync(join(tmpdir(), "phase-08a-"));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: tmp, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(900);

// Open the ISS-002 diagnosis card before the recording window starts so the
// .mov begins with the card already on screen — the click-to-navigate beat
// is what we want centered, not the hover-to-open lead-in.
await page.locator('[data-zone-id="ISS-002"]').first().hover();
// hover-open (120) + outer enter (240) + sparkline (~600) ≈ 1000 ms
await page.waitForTimeout(1100);

const t0 = Date.now();
async function waitTo(targetMs) {
  const elapsed = Date.now() - t0;
  if (elapsed < targetMs) await page.waitForTimeout(targetMs - elapsed);
}

// 0.0 – 0.6  dwell on diagnosis card (Show me the fix CTA visible)
await waitTo(600);

// 0.6 click Show me the fix → routes to /issues/ISS-002
await page.locator(".cta-show-fix").click();

// 0.6 – 4.5  observe the staggered mount on the deep-dive page
//   header   180 ms, delay 0
//   metrics  220 ms, delay ~180
//   diagnosis 280 ms, delay ~320
//   rec 1    200 ms, delay ~600
//   rec 2    200 ms, delay ~680
//   rec 3    200 ms, delay ~760
// Total stagger ≈ 1.0 s after navigation — at 4.5 s real time we're
// comfortably past settle.
await waitTo(4500);

await ctx.close();
await browser.close();

const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
if (!webm) {
  console.error("no .webm produced");
  process.exit(1);
}
const webmPath = join(tmp, webm);

// The page.goto + page.waitForTimeout(900) on initial load + 1100 ms hover
// dwell sit BEFORE the recording's t0 alignment, so trim the head heavily.
// Capture 4.0 s starting at the click-to-navigate beat. -sseof -4.0 grabs
// the tail; this is the click → mount → settle window.
execSync(
  `ffmpeg -y -sseof -4.0 -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${FINAL}"`,
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true, force: true });
console.log(`saved ${FINAL}`);

dropToDesktop("phase-08a");
