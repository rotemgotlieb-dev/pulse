/**
 * Phase 7a stills — one full-page capture per layer on Task Board, where
 * five zones have varied layer profiles (ISS-002 strong rage, ISS-007 strong
 * dead, ISS-014 strong attention, ISS-008 medium across, ISS-003 strong rage
 * + medium attention).
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const browser = await chromium.launch();
const errors = [];

const SHOTS = [
  ["Friction",    "phase-07a-friction.png"],
  ["Rage Clicks", "phase-07a-rage.png"],
  ["Dead Clicks", "phase-07a-dead.png"],
  ["Attention",   "phase-07a-attention.png"],
];

for (const [layer, fname] of SHOTS) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  if (layer !== "Friction") {
    await page.getByRole("radio", { name: layer }).click();
    // 400ms cross-fade + a beat for heartbeat phase to be roughly equal.
    await page.waitForTimeout(700);
  }
  // Move cursor out so no diagnosis card is open.
  await page.mouse.move(10, 10);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/${fname}` });
  console.log(`shot ${fname}`);
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
