/**
 * Phase 8b stills:
 *   - phase-08b-deep-dive-full.png      : full deep-dive at 1440x900,
 *                                          scrolled to top
 *   - phase-08b-deep-dive-bottom.png    : same page, scrolled to bottom
 *                                          (WCAG + Sessions + Related)
 *   - phase-08b-generate-fix-open.png   : Generate Fix panel expanded
 *                                          beneath rec #1 (showing the diff)
 *   - phase-08b-tooltip.png             : principle tooltip open over the
 *                                          via-Fitts's-Law pill
 */
import { chromium } from "playwright";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/issues/ISS-002";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const browser = await chromium.launch();
const errors = [];

async function newPage(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return { ctx, page: p };
}

async function settle(page) {
  await page.goto(URL, { waitUntil: "networkidle" });
  // 8a mount stagger ends ~1.16 s. Pad for fonts + IO viewport reveal.
  await page.waitForTimeout(1300);
}

/* ── 1. Full deep-dive (top) ─────────────────────────────────────────────── */
{
  const { ctx, page } = await newPage();
  await settle(page);
  await page.screenshot({ path: `${OUT}/phase-08b-deep-dive-full.png` });
  console.log("shot phase-08b-deep-dive-full.png");
  await ctx.close();
}

/* ── 2. Full deep-dive (scrolled to bottom — WCAG / Sessions / Related) ──── */
{
  const { ctx, page } = await newPage();
  await settle(page);
  // Scroll all the way down so the bottom three sections (WCAG, Sessions,
  // Related, plus Footer) take centre frame.
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  // IntersectionObserver-driven entrance for Sessions + Related needs a beat
  // to settle (220 ms transitions, plus 60 ms × 5 stagger on sessions).
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/phase-08b-deep-dive-bottom.png` });
  console.log("shot phase-08b-deep-dive-bottom.png");
  await ctx.close();
}

/* ── 3. Generate Fix panel expanded under rec #1 ─────────────────────────── */
{
  // Tall viewport so rec #1 + its expanded panel fit without page scroll.
  const { ctx, page } = await newPage({ width: 1440, height: 1700 });
  await settle(page);
  // Click "View implementation →" on rec #1 (the first .rec-view-impl).
  await page.locator(".rec-view-impl").first().click();
  // Expand transition (320 ms) + content slide (280 ms) + scroll-into-view
  // smooth (~340 ms). Settle at ~800 ms after click.
  await page.waitForTimeout(900);
  // Crop from rec #1's top to the panel's "Verify in dev" affordance bottom.
  const card = page.locator(".rec-card").first();
  const cardBox = await card.boundingBox();
  if (!cardBox) throw new Error("could not measure rec card");
  const PAD = 32;
  await page.screenshot({
    path: `${OUT}/phase-08b-generate-fix-open.png`,
    clip: {
      x: Math.max(0, cardBox.x - PAD),
      y: Math.max(0, cardBox.y - PAD),
      width: cardBox.width + PAD * 2,
      // The expanded card's overall height varies — measure the card's
      // current bounding box (which now includes the expanded panel).
      height: (await card.boundingBox()).height + PAD * 2,
    },
  });
  console.log("shot phase-08b-generate-fix-open.png");
  await ctx.close();
}

/* ── 4. Principle tooltip open over the via-pill ─────────────────────────── */
{
  const { ctx, page } = await newPage({ width: 1440, height: 1400 });
  await settle(page);
  // The .principle-help button is inside the diagnosis block — click it.
  await page.locator(".principle-help").first().click();
  // Tooltip enter (180 ms) + 50 ms cushion.
  await page.waitForTimeout(280);
  // Crop a region around the via-pill + popover.
  const help = page.locator(".principle-help").first();
  const hBox = await help.boundingBox();
  if (!hBox) throw new Error("could not measure principle help");
  // Popover sits at top: 100% + 10px of the help button, 320 px wide.
  const PAD = 24;
  await page.screenshot({
    path: `${OUT}/phase-08b-tooltip.png`,
    clip: {
      x: Math.max(0, hBox.x - 220),  // include the via-pill to the left
      y: Math.max(0, hBox.y - 24),
      width: 420,
      height: 240,
    },
  });
  console.log("shot phase-08b-tooltip.png");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");

dropToDesktop("phase-08b");
