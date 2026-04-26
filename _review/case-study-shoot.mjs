/**
 * Case-study still capture — Phase 12 recapture pass.
 *
 * Produces all 17 hero stills at 1600×1000 viewport, deviceScaleFactor 2,
 * for case study video editing. The viewport is wider than the 1440 default
 * to give the canvas card more breathing room and to match common video
 * editor canvas sizes (16:10).
 *
 * Outputs (all under _review/):
 *   case-01-home-task-board.png        Task Board, Friction layer
 *   case-02-home-onboarding.png        Onboarding canvas
 *   case-03-layer-rage.png             Task Board, Rage Clicks
 *   case-04-layer-attention.png        Task Board, Attention
 *   case-05-card-broken.png            ISS-002 card open, broken
 *   case-06-card-fixed.png             ISS-002 card open, fixed (post-morph)
 *   case-07-compare.png                Compare view, default scrubber
 *   case-08-deep-dive-top.png          Deep-dive top
 *   case-09-deep-dive-diagnosis.png    Diagnosis block close-up
 *   case-10-deep-dive-recommendations.png  Recommendation cards
 *   case-11-deep-dive-fix-open.png     Generate Fix expanded with diff
 *   case-12-deep-dive-wcag.png         WCAG + Session Evidence
 *   case-13-components-drawer.png      Components drawer open
 *   case-14-brief-drawer.png           Brief drawer open
 *   case-15-scan-input.png             /scan initial state
 *   case-16-scan-running.png           /scan mid-stage 3
 *   case-17-scan-results.png           /scan results panel
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const VIEW = { width: 1600, height: 1000 };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

const shot = async (name, opts = {}) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, ...opts });
  console.log(`  shot ${name}.png`);
};

const goto = async (path) => {
  await page.goto(URL + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
};

const pageTabs = () => page.locator('nav[aria-label="Pages"]');
const layerToggle = () => page.getByRole("radiogroup", { name: /heatmap layer/i });
const railNav = () => page.locator("aside nav");

/* Park the cursor outside the canvas to keep blooms calm. */
const park = () => page.mouse.move(VIEW.width - 12, 12);

/* ───────── 1. Home — Task Board, Friction (default) ───────── */
await goto("/");
await park();
await shot("case-01-home-task-board");

/* ───────── 2. Home — Onboarding ───────── */
await pageTabs().getByRole("button", { name: "Onboarding", exact: true }).click();
await page.waitForTimeout(500);
await park();
await shot("case-02-home-onboarding");

/* ───────── 3. Task Board, Rage Clicks ───────── */
await pageTabs().getByRole("button", { name: "Task Board", exact: true }).click();
await page.waitForTimeout(400);
await layerToggle().getByRole("radio", { name: "Rage Clicks" }).click();
await page.waitForTimeout(700);
await park();
await shot("case-03-layer-rage");

/* ───────── 4. Task Board, Attention ───────── */
await layerToggle().getByRole("radio", { name: "Attention" }).click();
await page.waitForTimeout(700);
await park();
await shot("case-04-layer-attention");

/* ───────── 5. ISS-002 card open, broken ───────── */
await layerToggle().getByRole("radio", { name: "Friction" }).click();
await page.waitForTimeout(700);

// Pin ISS-002 above its overlapping siblings (ISS-007 sits at 45/49 —
// hit targets overlap with ISS-002's at 50/50, and the later DOM order
// otherwise wins the hover). Reapplied for every step that hovers
// ISS-002 so revert + compare don't fall back to a sibling zone.
const pinIss002 = async () => {
  await page.evaluate(() => {
    const btn = document.querySelector('button[data-zone-id="ISS-002"]');
    if (btn) (btn).style.zIndex = "9999";
  });
};
const unpinIss002 = async () => {
  await page.evaluate(() => {
    const btn = document.querySelector('button[data-zone-id="ISS-002"]');
    if (btn) (btn).style.zIndex = "";
  });
};

await pinIss002();
{
  const zone = page.locator('button[data-zone-id="ISS-002"]').first();
  const box = await zone.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 12,
    });
    // hover open delay 120 ms + card enter 240 ms
    await page.waitForTimeout(500);
  }
}
await shot("case-05-card-broken");

/* ───────── 6. ISS-002 card open, fixed ───────── */
{
  const applyBtn = page.getByRole("button", { name: /apply fix here/i }).first();
  await applyBtn.click();
  // Morph 720 ms + card swap 240 ms
  await page.waitForTimeout(1200);
}
await shot("case-06-card-fixed");

/* ───────── 7. Compare view ───────── */
{
  // Revert from fixed → broken so the broken-side Compare CTA is exposed
  const revert = page.getByRole("button", { name: /^revert$/i }).first();
  if (await revert.count()) {
    await revert.click();
    await page.waitForTimeout(900);
  }
  // Re-pin and re-hover; the revert click may have moved the cursor.
  await pinIss002();
  const zone = page.locator('button[data-zone-id="ISS-002"]').first();
  const box = await zone.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 8,
    });
    await page.waitForTimeout(500);
  }
  const compareBtn = page.getByRole("button", { name: /compare side-by-side/i }).first();
  await compareBtn.click();
  // Compare enter: 240 ms + strip + card 220 ms
  await page.waitForTimeout(900);
}
await shot("case-07-compare");
await unpinIss002();

/* ───────── 8–12. Deep-dive ───────── */
await goto("/issues/ISS-002");
await park();
await shot("case-08-deep-dive-top");

/* Diagnosis block — scroll a bit so the heading + reasoning bullets sit
 * mid-frame. */
await page.evaluate(() => window.scrollTo({ top: 380, behavior: "instant" }));
await page.waitForTimeout(300);
await shot("case-09-deep-dive-diagnosis");

/* Recommendations — scroll further. */
await page.evaluate(() => window.scrollTo({ top: 980, behavior: "instant" }));
await page.waitForTimeout(300);
await shot("case-10-deep-dive-recommendations");

/* Generate Fix panel expanded — click "View implementation" on first rec. */
{
  const viewImpl = page.getByRole("button", { name: /view implementation/i }).first();
  if (await viewImpl.count()) {
    await viewImpl.click();
    await page.waitForTimeout(550);
    // Scroll a touch further so the diff is centered.
    await page.evaluate(() => window.scrollBy({ top: 220, behavior: "instant" }));
    await page.waitForTimeout(220);
  }
}
await shot("case-11-deep-dive-fix-open");

/* WCAG + Session Evidence — scroll past recommendations. */
{
  // First close the implementation panel so the layout is back to the
  // standard reading flow.
  const closeImpl = page.getByRole("button", { name: /hide implementation/i }).first();
  if (await closeImpl.count()) {
    await closeImpl.click();
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => window.scrollTo({ top: 2400, behavior: "instant" }));
  await page.waitForTimeout(300);
}
await shot("case-12-deep-dive-wcag");

/* ───────── 13–14. Drawers over Task Board ───────── */
await goto("/");
await park();
await railNav().getByRole("button", { name: "Components", exact: true }).click();
await page.waitForTimeout(440);
await shot("case-13-components-drawer");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

await railNav().getByRole("button", { name: "Brief", exact: true }).click();
await page.waitForTimeout(440);
await shot("case-14-brief-drawer");
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

/* ───────── 15–17. Scan ───────── */
await goto("/scan");
await park();
await shot("case-15-scan-input");

{
  const scanBtn = page.getByRole("button", { name: /scan now/i });
  await scanBtn.click();
  // Stage 3 starts at 2.4 s; sample mid-stage at 3.0 s.
  await page.waitForTimeout(3000);
}
await shot("case-16-scan-running");

/* Wait until results render (full sequence ≈ 4.8 s + 320 ms enter). */
await page.waitForTimeout(2500);
await shot("case-17-scan-results");

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
