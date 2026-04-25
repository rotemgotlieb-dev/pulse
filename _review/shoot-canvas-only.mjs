/**
 * Captures just the canvas card (the 16:10 cream surface that holds the
 * wireframe + heatmap) at the requested viewport, ignoring the side panel
 * and prompt bar. Output path is the first CLI arg.
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = process.argv[2];
if (!OUT) {
  console.error("usage: node shoot-canvas-only.mjs <out-path.png>");
  process.exit(1);
}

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
await page.waitForTimeout(800); // settle fonts + first heartbeat frame

// Locate the canvas card by its unique style fragment.
const box = await page.evaluate(() => {
  const all = document.querySelectorAll("div");
  for (const el of all) {
    if ((el).style && (el).style.aspectRatio === "16 / 10") {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }
  }
  return null;
});
if (!box) {
  console.error("canvas card not found");
  process.exit(1);
}

await page.screenshot({
  path: OUT,
  clip: { x: box.x, y: box.y, width: box.width, height: box.height },
});
console.log(`shot ${OUT} (${Math.round(box.width)}x${Math.round(box.height)})`);

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
