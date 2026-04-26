/**
 * Phase 10 still captures.
 *
 * Outputs:
 *   - phase-10-task-board.png    full Task Board with real content
 *   - phase-10-onboarding.png    full Onboarding form with real content
 *   - phase-10-connect.png       close-up of Connect pill
 *   - phase-10-scrubber.png      close-up of new scrubber + caption row
 *   - phase-10-components.png    Components drawer open
 *   - phase-10-brief.png         Weekly Brief drawer open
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

/* 1. Task Board (default tab — no nav needed) */
await page.screenshot({ path: `${OUT}/phase-10-task-board.png`, fullPage: false });
console.log("  shot phase-10-task-board.png");

/* 2. Connect pill close-up — crop the pill area */
{
  const pill = page.locator(".connect-pill").first();
  const box = await pill.boundingBox();
  if (box) {
    const PAD = 16;
    await page.screenshot({
      path: `${OUT}/phase-10-connect.png`,
      clip: {
        x: Math.max(0, box.x - PAD),
        y: Math.max(0, box.y - PAD),
        width: box.width + PAD * 2,
        height: box.height + PAD * 2,
      },
    });
    console.log("  shot phase-10-connect.png");
  }
}

/* 3. Scrubber close-up — find the scrubber root (parent-of-slider's
 * grandparent is the .mt-4 outer wrapper), then crop the full strip
 * width plus the caption header above it. */
{
  const slider = page.getByRole("slider", { name: /timeline scrubber/i });
  await slider.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  // The scrubber root spans the full strip — walk up from the handle to
  // the .mt-4 wrapper so we can capture the entire strip + caption.
  const rootBox = await slider.evaluate((handle) => {
    let el = handle.parentElement;
    while (el && !el.className.includes("mt-4")) el = el.parentElement;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  if (rootBox) {
    const x = Math.max(0, rootBox.x - 4);
    const y = Math.max(0, rootBox.y - 4);
    const width = Math.min(VIEW.width - x, rootBox.width + 8);
    const height = Math.min(VIEW.height - y, rootBox.height + 8);
    await page.screenshot({
      path: `${OUT}/phase-10-scrubber.png`,
      clip: { x, y, width, height },
    });
    console.log("  shot phase-10-scrubber.png");
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
}

/* 4. Onboarding tab */
await pageTabs.getByRole("button", { name: "Onboarding", exact: true }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/phase-10-onboarding.png`, fullPage: false });
console.log("  shot phase-10-onboarding.png");

/* 5. Components drawer — click the Layers icon in the LeftRail */
{
  const railNav = page.locator("aside nav");
  await railNav.getByRole("button", { name: "Components", exact: true }).click();
  // Drawer slide-in: 320 ms
  await page.waitForTimeout(520);
  await page.screenshot({ path: `${OUT}/phase-10-components.png`, fullPage: false });
  console.log("  shot phase-10-components.png");
  // Close it
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
}

/* 6. Weekly Brief drawer */
{
  const railNav = page.locator("aside nav");
  await railNav.getByRole("button", { name: "Brief", exact: true }).click();
  await page.waitForTimeout(520);
  await page.screenshot({ path: `${OUT}/phase-10-brief.png`, fullPage: false });
  console.log("  shot phase-10-brief.png");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
}

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");

dropToDesktop("phase-10");
