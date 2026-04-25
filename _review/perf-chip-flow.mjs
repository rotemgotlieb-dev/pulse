/**
 * Sample rAF frequency during the AI chip-flow window. Click chip 1, then
 * measure for 1.6 s — covers the fly phase (640–1360 ms) plus mark/dissolve
 * tails. Anything ≥ 60 fps in headless meets the ship criterion.
 */
import { chromium } from "playwright";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await ctx.newPage();
await page.goto("http://localhost:3344/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);

await page.getByRole("button", { name: "Worst issue right now" }).click();

const result = await page.evaluate(async () => {
  return await new Promise((resolve) => {
    const stamps = [];
    const start = performance.now();
    function tick(t) {
      stamps.push(t);
      if (t - start < 1600) requestAnimationFrame(tick);
      else {
        const dur = (stamps[stamps.length - 1] - stamps[0]) / 1000;
        const fps = (stamps.length - 1) / dur;
        resolve({ frames: stamps.length, durSec: +dur.toFixed(3), fps: +fps.toFixed(2) });
      }
    }
    requestAnimationFrame(tick);
  });
});
console.log(JSON.stringify(result));
await ctx.close();
await browser.close();
