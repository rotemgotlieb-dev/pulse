/**
 * phase-04b-rest.png — full 1440 viewport at the resting state after a
 * chip-1 fly. Captures the card sitting in the right grid gap with the
 * leader line connecting back to the central hot zone.
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review/phase-04b-rest.png";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

await page.getByRole("button", { name: "Worst issue right now" }).click();
// 1780 ms fly + 240 ms card enter + 240 ms leader-in delay + 280 ms leader draw + buffer
await page.waitForTimeout(2700);
// Park cursor away from chips/card
await page.mouse.move(10, 10);
await page.waitForTimeout(150);

await page.screenshot({ path: OUT });
console.log(`shot ${OUT}`);

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
