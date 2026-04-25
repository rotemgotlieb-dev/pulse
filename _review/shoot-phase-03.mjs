/**
 * Phase 3 stills:
 *   phase-03-1440.png — scrubber at rightmost (today/now), default state
 *   phase-03-mid.png  — scrubber at ~3 days ago, driven via keyboard so the
 *                       drag-only floating caption is NOT in the static frame
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const browser = await chromium.launch();
const errors = [];

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  return { ctx, page };
}

// 1) Default — today/now
{
  const { ctx, page } = await newPage();
  await page.screenshot({ path: `${OUT}/phase-03-1440.png`, fullPage: false });
  console.log("shot phase-03-1440.png (now)");
  await ctx.close();
}

// 2) Mid — ~3 days ago
{
  const { ctx, page } = await newPage();
  // Focus the slider handle, then shift+ArrowLeft × 3 = -3 days = 72 h ago
  const handle = page.locator('[role="slider"]');
  await handle.focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  // Let the heatmap intensity settle (lerp ~120 ms)
  await page.waitForTimeout(350);
  // Blur the handle so its focus halo is not in the still
  await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
  await page.waitForTimeout(200);
  const v = await handle.getAttribute("aria-valuenow");
  console.log(`scrubber aria-valuenow = ${v} (expected 72)`);
  await page.screenshot({ path: `${OUT}/phase-03-mid.png`, fullPage: false });
  console.log("shot phase-03-mid.png (~3 days ago)");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
