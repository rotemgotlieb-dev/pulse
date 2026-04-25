/**
 * Inspect the LeaderLine SVG after a chip-1 fly + 2.7 s settle. Reports
 * the path's d attribute, computed strokeDasharray + strokeDashoffset,
 * actual stroke style, and bounding box. If the line isn't visible, this
 * tells us whether it's missing-from-DOM, drawn-but-invisible, or
 * present-but-occluded.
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
await page.waitForTimeout(2700);

const info = await page.evaluate(() => {
  const svgs = document.querySelectorAll("svg");
  for (const svg of Array.from(svgs)) {
    const path = svg.querySelector("path");
    if (!path) continue;
    const d = path.getAttribute("d") || "";
    if (!d.startsWith("M ") || !d.includes(" Q ")) continue;
    const cs = getComputedStyle(path);
    const bb = path.getBoundingClientRect();
    return {
      d,
      stroke: cs.stroke,
      strokeOpacity: cs.strokeOpacity,
      strokeWidth: cs.strokeWidth,
      strokeDasharray: cs.strokeDasharray,
      strokeDashoffset: cs.strokeDashoffset,
      transition: cs.transition,
      bbox: { x: bb.x, y: bb.y, w: bb.width, h: bb.height },
      svgPos: (() => {
        const r = svg.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      })(),
    };
  }
  return null;
});

console.log(JSON.stringify(info, null, 2));

await ctx.close();
await browser.close();
