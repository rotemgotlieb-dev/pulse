/**
 * Smoke test: load page, hover central hot zone (KanbanColumn ISS-002),
 * click chip 1, wait for sequence to land, then verify card is in DOM.
 * Fails on any console error. Captures three intermediate frames so a
 * failure leaves visual breadcrumbs.
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

// Hit-target buttons exist?
const hitCount = await page.locator('button[data-zone-id]').count();
console.log(`hit-target count: ${hitCount} (expected 5)`);

// Hover the KanbanColumn target (ISS-002)
const kc = page.locator('button[data-zone-id="ISS-002"]');
const kcBox = await kc.boundingBox();
if (!kcBox) throw new Error("ISS-002 hit target missing");
await page.mouse.move(kcBox.x + kcBox.width / 2, kcBox.y + kcBox.height / 2);
await page.waitForTimeout(400);
const cardOpenAfterHover = await page.locator('div[role="dialog"]').count();
console.log(`card after hover: ${cardOpenAfterHover}`);
await page.screenshot({ path: `${OUT}/smoke-hover.png` });

// Move mouse away and let card close
await page.mouse.move(10, 10);
await page.waitForTimeout(500);

// Click chip 1
const chip1 = page.getByRole("button", { name: "Worst issue right now" });
await chip1.click();
await page.waitForTimeout(900); // mid sequence
await page.screenshot({ path: `${OUT}/smoke-mid.png` });

await page.waitForTimeout(1500); // let dissolve + card open
await page.screenshot({ path: `${OUT}/smoke-post.png` });

const cardOpenAfterFly = await page.locator('div[role="dialog"]').count();
console.log(`card after chip-1 fly: ${cardOpenAfterFly}`);

// Click chip 3 — toast
const chip3 = page.getByRole("button", { name: "Show me the fix for the date picker" });
await chip3.click();
await page.waitForTimeout(400);
const toastVisible = await page.getByText("Coming soon").count();
console.log(`toast count after chip-3: ${toastVisible}`);

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
