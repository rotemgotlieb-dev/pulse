import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text()); });

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(700);

// Open ISS-002 card
await page.locator('[data-zone-id="ISS-002"]').first().hover();
await page.waitForTimeout(900);

// Click Compare
const compareBtn = page.locator(".cta-compare").first();
const visible = await compareBtn.isVisible();
console.log("compare button visible:", visible);
await compareBtn.click();
await page.waitForTimeout(1200);

// Compare overlay should be visible — heading present
const dialog = await page.getByRole("dialog", { name: /Drag targets/ }).first();
console.log("compare dialog present:", await dialog.count());

// Check there are two BEFORE/AFTER labels
const before = await page.locator("text=BEFORE").count();
const after = await page.locator("text=AFTER").count();
console.log("BEFORE labels:", before, " AFTER labels:", after);

await page.screenshot({ path: "/tmp/smoke-07c.png" });

// Press Esc to close
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
const stillThere = await page.getByText("Back to canvas").count();
console.log("after-esc back-button count:", stillThere);

await ctx.close();
await browser.close();
if (errs.length) {
  console.error("ERRORS:");
  for (const e of errs) console.error(" -", e);
  process.exit(1);
}
console.log("smoke OK");
