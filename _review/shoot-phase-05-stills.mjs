/**
 * Phase 5 stills:
 *   phase-05-broken.png — chip-1 fly settled, card open at ISS-002, BROKEN state
 *   phase-05-fixed.png  — same card after clicking "Show me the fix", FIXED state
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
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  return { ctx, page };
}

// Broken — chip-1 fly + card resting open
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Worst issue right now" }).click();
  await page.waitForTimeout(2700); // sequence + card enter + leader-in
  await page.mouse.move(10, 10);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/phase-05-broken.png` });
  console.log("shot phase-05-broken.png");
  await ctx.close();
}

// Fixed — same path + click Show me the fix + 720 ms morph
{
  const { ctx, page } = await newPage();
  await page.getByRole("button", { name: "Worst issue right now" }).click();
  await page.waitForTimeout(2700);
  await page.getByRole("button", { name: "Show me the fix →" }).click();
  // 720 ms morph + 240 ms card swap settle + buffer
  await page.waitForTimeout(1100);
  await page.mouse.move(10, 10);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/phase-05-fixed.png` });
  console.log("shot phase-05-fixed.png");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
