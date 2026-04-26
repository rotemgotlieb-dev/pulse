/**
 * Phase 11 still captures.
 *
 * Outputs:
 *   - phase-11-task-board-positions.png   Task Board with re-anchored zones
 *   - phase-11-onboarding-positions.png   Onboarding with re-anchored zones
 *   - phase-11-layer-empty.png            Task Board on Attention layer; some
 *                                         dots/blooms hidden where intensity=0
 */
import { chromium } from "playwright";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const VIEW = { width: 1440, height: 900 };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

const pageTabs = page.locator('nav[aria-label="Pages"]');

/* 1. Task Board — default tab. */
await page.screenshot({ path: `${OUT}/phase-11-task-board-positions.png`, fullPage: false });
console.log("  shot phase-11-task-board-positions.png");

/* 2. Onboarding tab. */
await pageTabs.getByRole("button", { name: "Onboarding", exact: true }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/phase-11-onboarding-positions.png`, fullPage: false });
console.log("  shot phase-11-onboarding-positions.png");

/* 3. Onboarding on Rage Clicks layer — ISS-012 (ProgressStepper) has
 *    rageClicks=0, so its indicator dot + bloom are fully hidden, while
 *    ISS-001 (rage 0.85) and ISS-005 (rage 0.6) remain visible. This is
 *    the "intensity → hide" contract in action. */
{
  const rage = page
    .getByRole("radiogroup", { name: /heatmap layer/i })
    .getByRole("radio", { name: "Rage Clicks" });
  await rage.click();
  // 400 ms LAYER_BLEND_MS + 200 ms dot fade.
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/phase-11-layer-empty.png`, fullPage: false });
  console.log("  shot phase-11-layer-empty.png");
}

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");

dropToDesktop("phase-11");
