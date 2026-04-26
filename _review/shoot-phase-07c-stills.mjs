/**
 * Phase 7c stills:
 *  - phase-07c-compare-rest.png    : compare view at default scrubber
 *                                     position (today, ISS-002 at peak)
 *  - phase-07c-compare-mid-week.png : same view with scrubber dragged to
 *                                     ~3 days ago — heatmaps differ across
 *                                     time (BEFORE peaks today, so mid-week
 *                                     should be a clear cool-down on both
 *                                     sides, with AFTER even cooler).
 */
import { chromium } from "playwright";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const browser = await chromium.launch();
const errors = [];

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return { ctx, page: p };
}

/** Open the compare view for ISS-002 from a fresh load. */
async function openCompare(page) {
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.locator('[data-zone-id="ISS-002"]').first().hover();
  // hover-open (120) + outer enter (240) + sparkline (~600) ≈ 1000 ms
  await page.waitForTimeout(1100);
  await page.locator(".cta-compare").click();
  // overlay enter (240) + scrubber fade (220, starts at 140) ≈ 600 ms
  // plus heatmap settle from current-time gaussian (~120 ms after eased lerp).
  await page.waitForTimeout(900);
}

/* ── 1. Rest (default scrubber position = today) ─────────────────────────── */
{
  const { ctx, page } = await newPage();
  await openCompare(page);
  await page.screenshot({ path: `${OUT}/phase-07c-compare-rest.png` });
  console.log("shot phase-07c-compare-rest.png");
  await ctx.close();
}

/* ── 2. Mid-week (drag scrubber to ~3 days ago) ──────────────────────────── */
{
  const { ctx, page } = await newPage();
  await openCompare(page);

  // Drag the scrubber handle to roughly the middle of the track. The handle
  // is role=slider; we target its bounding box and use mouse drag.
  const handle = page.locator('[role="slider"][aria-label*="scrubber"]').first();
  const box = await handle.boundingBox();
  if (!box) throw new Error("scrubber handle not measurable");
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  // The track is the parent strip — locate it for the target X.
  const strip = page.locator('[role="slider"][aria-label*="scrubber"]').first();
  // Use keyboard since it's deterministic across pixel-snap quirks: focus
  // the handle, jump End (now), then move 72 hours back (3 days).
  await handle.focus();
  await page.keyboard.press("End"); // value = 0 (today)
  // 24*3 = 72 ArrowLefts moves 72 hours earlier. Shift+ArrowLeft moves 1 day.
  await page.keyboard.down("Shift");
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.up("Shift");
  // Heatmap intensity ease ~120ms; give it a beat to settle.
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${OUT}/phase-07c-compare-mid-week.png` });
  console.log("shot phase-07c-compare-mid-week.png");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");

dropToDesktop("phase-07c");
