/**
 * Pass 3 (instr-3) compare-mode stills.
 *
 * Writes:
 *   /tmp/pulse-shots/instr3-01-rest.png          scrubber at rest with the "+" spawn handle
 *   /tmp/pulse-shots/instr3-02-compare.png       full page, two playheads + What-changed panel
 *   /tmp/pulse-shots/instr3-03-scrubber.png      scrubber close-up in compare mode
 *   /tmp/pulse-shots/instr3-04-panel.png         What-changed diff panel close-up
 *   /tmp/pulse-shots/instr3-05-row-open.png      diff row clicked -> diagnosis card on canvas
 *   /tmp/pulse-shots/instr3-06-dark.png          compare mode, dark theme
 *
 * Run:  node _review/shoot-instr-3-compare.mjs   (dev server on :3000)
 */

import { chromium } from "playwright";
import { mkdirSync, existsSync } from "node:fs";

const OUT = "/tmp/pulse-shots";
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1500, height: 1000 },
  deviceScaleFactor: 2,
  reducedMotion: "reduce", // avoid mid-animation frames in stills
});
await ctx.addInitScript(() => {
  localStorage.setItem("pulse_tour_seen", "1");
  localStorage.setItem("pulse_kb_pill_dismissed", "1");
});

async function enterCompare(page) {
  await page.locator('button[aria-label="Compare two points in time"]').click();
  await page.waitForTimeout(300);
  const ghost = page.locator('[role="slider"][aria-label="Compare-from time"]');
  // 48h spawn -> 96h: a separation where the diff shows appeared + resolved.
  await ghost.press("ArrowLeft");
  await ghost.press("ArrowLeft");
  await page.waitForTimeout(300);
}

const page = await ctx.newPage();
await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await page.waitForTimeout(700);

const scrubber = page.locator('section[aria-label="Time range scrubber"]');
await scrubber.screenshot({ path: `${OUT}/instr3-01-rest.png` });

await enterCompare(page);
await page.screenshot({ path: `${OUT}/instr3-02-compare.png` });
await scrubber.screenshot({ path: `${OUT}/instr3-03-scrubber.png` });
await page
  .locator('aside[role="region"]')
  .screenshot({ path: `${OUT}/instr3-04-panel.png` });

await page.locator('aside[role="region"] ul button').first().click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/instr3-05-row-open.png` });

// Dark theme pass
const dark = await ctx.newPage();
await dark.goto("http://localhost:3000/");
await dark.evaluate(() => localStorage.setItem("pulse_theme", "dark"));
await dark.reload({ waitUntil: "networkidle" });
await dark.waitForTimeout(700);
await enterCompare(dark);
await dark.screenshot({ path: `${OUT}/instr3-06-dark.png` });

await browser.close();
console.log(`instr-3 stills written to ${OUT}`);
