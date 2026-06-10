/**
 * F2 (Chunk 3) insight-forward home stills.
 *
 * Writes:
 *   /tmp/pulse-shots/f2-01-home.png          full home, light, typewriter done
 *   /tmp/pulse-shots/f2-02-strip.png         TodaysPriority close-up
 *   /tmp/pulse-shots/f2-03-tabs-layers.png   severity tabs + layer preview grid
 *   /tmp/pulse-shots/f2-04-scrubber.png      scrubber with FRICTION delta badge
 *   /tmp/pulse-shots/f2-05-weekly.png        WhatChangedPanel (regressions/wins)
 *   /tmp/pulse-shots/f2-06-card-hover.png    friction card hover arrow state
 *   /tmp/pulse-shots/f2-07-dark.png          full home, dark theme
 *
 * Run:  node _review/shoot-f2-insight-home.mjs   (dev server on :3100)
 */

import { chromium } from "playwright";
import { mkdirSync, existsSync } from "node:fs";

const OUT = "/tmp/pulse-shots";
const BASE = process.env.PULSE_BASE ?? "http://localhost:3100";
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1500, height: 1000 },
  deviceScaleFactor: 2,
});
await ctx.addInitScript(() => {
  localStorage.setItem("pulse_tour_seen", "1");
  localStorage.setItem("pulse_kb_pill_dismissed", "1");
});

const page = await ctx.newPage();
await page.goto(BASE, { waitUntil: "networkidle" });
await page.waitForTimeout(3400); // typewriter completes

await page.screenshot({ path: `${OUT}/f2-01-home.png`, fullPage: true });
await page
  .locator("a.todays-priority")
  .screenshot({ path: `${OUT}/f2-02-strip.png` });
await page.screenshot({
  path: `${OUT}/f2-03-tabs-layers.png`,
  clip: { x: 64, y: 240, width: 1436, height: 180 },
});
await page
  .locator('section[aria-label="Time range scrubber"]')
  .screenshot({ path: `${OUT}/f2-04-scrubber.png` });
await page
  .locator('section[aria-label="What changed this week"]')
  .screenshot({ path: `${OUT}/f2-05-weekly.png` });

await page.locator("button.friction-card").first().hover();
await page.waitForTimeout(250);
await page
  .locator("aside.side-panel")
  .screenshot({ path: `${OUT}/f2-06-card-hover.png` });

const dark = await ctx.newPage();
await dark.goto(BASE);
await dark.evaluate(() => localStorage.setItem("pulse_theme", "dark"));
await dark.reload({ waitUntil: "networkidle" });
await dark.waitForTimeout(2000);
await dark.screenshot({ path: `${OUT}/f2-07-dark.png`, fullPage: true });

await browser.close();
console.log(`F2 stills written to ${OUT}`);
