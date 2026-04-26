/**
 * Phase 7b stills:
 *  - phase-07b-card-broken.png    : tight crop of the new card on ISS-002,
 *                                    broken state, all rows visible
 *  - phase-07b-card-fixed.png     : same card after morph, projected evidence
 *  - phase-07b-overview.png       : full 1440 page with card open in context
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

async function openIss002(page) {
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  // Move scrubber to "today" so the heatmap shows the peak — ISS-002 has
  // peakDayOffset=6 which puts peak at noon today, so the default landing
  // is already correct, but explicitly hover the zone to open the card.
  const zone = await page.locator('[data-zone-id="ISS-002"]').first();
  await zone.hover();
  // Wait for hover-open delay (120 ms) + outer enter (240 ms) +
  // sparkline draw (400 ms) + fill fade (200 ms after stroke) = ~1000 ms.
  await page.waitForTimeout(1100);
}

/* ── 1. Card-only crops ─────────────────────────────────────────────────── */
async function tightCardCrop(page, outName) {
  // Use the dialog role from DiagnosisCard.
  const card = await page.getByRole("dialog").first();
  await card.waitFor({ state: "visible" });
  const box = await card.boundingBox();
  if (!box) throw new Error("card not measurable");
  // Pad the crop a bit so the shadow isn't clipped.
  const PAD = 24;
  await page.screenshot({
    path: `${OUT}/${outName}`,
    clip: {
      x: Math.max(0, box.x - PAD),
      y: Math.max(0, box.y - PAD),
      width: box.width + PAD * 2,
      height: box.height + PAD * 2,
    },
  });
  console.log(`shot ${outName}`);
}

/* ── 2. Broken-state ── */
{
  const { ctx, page } = await newPage();
  await openIss002(page);
  await tightCardCrop(page, "phase-07b-card-broken.png");
  await ctx.close();
}

/* ── 3. Fixed-state (after Show me the fix) ── */
{
  const { ctx, page } = await newPage();
  await openIss002(page);
  // The card is now open; click the "Show me the fix" CTA.
  await page.locator(".cta-show-fix").click();
  // Morph runs ~720 ms; AnimatePresence cross-fade is 240 ms total. Plus
  // sparkline redraw (~600 ms). 1200 ms covers all of it.
  await page.waitForTimeout(1300);
  await tightCardCrop(page, "phase-07b-card-fixed.png");
  await ctx.close();
}

/* ── 4. Full-page overview with card open in context ── */
{
  const { ctx, page } = await newPage();
  await openIss002(page);
  await page.screenshot({ path: `${OUT}/phase-07b-overview.png` });
  console.log("shot phase-07b-overview.png");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");

// Bundle the new captures and drop the zip on the user's desktop so they
// don't have to navigate into the repo's _review/ folder. Convention is
// documented in learnings.md (Session 2026-04-26d).
dropToDesktop("phase-07b");
