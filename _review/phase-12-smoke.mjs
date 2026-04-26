/**
 * Phase 12 smoke test — verify the new /scan surface renders end-to-end and
 * the polish items haven't broken existing routes. Outputs three quick PNGs:
 *
 *   - phase-12-scan-input.png       initial /scan render
 *   - phase-12-scan-running.png     mid-stage progress
 *   - phase-12-scan-results.png     results panel + cards
 *   - phase-12-deep-dive-meta.png   deep-dive header with new relative time
 *   - phase-12-components-drawer.png drawer with search filtered to "toggle"
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344";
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

await page.goto(`${URL}/scan`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/phase-12-scan-input.png`, fullPage: true });

const scanBtn = page.getByRole("button", { name: /scan now/i });
await scanBtn.click();
await page.waitForTimeout(2700); // mid stage 3
await page.screenshot({ path: `${OUT}/phase-12-scan-running.png`, fullPage: true });

await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/phase-12-scan-results.png`, fullPage: true });

/* Deep dive */
await page.goto(`${URL}/issues/ISS-002`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.screenshot({
  path: `${OUT}/phase-12-deep-dive-meta.png`,
  clip: { x: 0, y: 0, width: 1440, height: 540 },
});

/* Components drawer with search */
await page.goto(`${URL}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
const railNav = page.locator("aside nav");
await railNav.getByRole("button", { name: "Components", exact: true }).click();
await page.waitForTimeout(420);
const searchInput = page.getByLabel("Search components");
await searchInput.fill("toggle");
await page.waitForTimeout(280);
await page.screenshot({ path: `${OUT}/phase-12-components-drawer.png`, fullPage: false });

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
