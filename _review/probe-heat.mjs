/**
 * Sample alpha at the central hot-zone pixel in three states:
 *   A) default              (currentTime = 0, no card)
 *   B) currentTime = 12 h   (manually keyboard-scrubbed, no card)
 *   C) chip-1 rest           (after fly, card open at ISS-002)
 *
 * State B is the apples-to-apples baseline for state C — both should land
 * on the same currentTime. If C's central alpha matches B's, the perceived
 * "dimming" is just the card occluding the heat (z-order effect), not a
 * heatmap state bug.
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1, // sample in raw CSS pixels for clarity
});
const page = await ctx.newPage();

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(900);

// Helper: sample the heatmap canvas at (50 %, 50 %), avg over 5x5 around center
const sampleCenter = async () => {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return null;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return null;
    const cx = Math.floor(canvas.width / 2);
    const cy = Math.floor(canvas.height / 2);
    const sample = 5;
    const px = ctx2d.getImageData(cx - sample, cy - sample, sample * 2, sample * 2).data;
    let r = 0, g = 0, b = 0, a = 0;
    const n = px.length / 4;
    for (let i = 0; i < px.length; i += 4) {
      r += px[i];
      g += px[i + 1];
      b += px[i + 2];
      a += px[i + 3];
    }
    return {
      r: Math.round(r / n),
      g: Math.round(g / n),
      b: Math.round(b / n),
      a: Math.round(a / n),
      canvasW: canvas.width,
      canvasH: canvas.height,
    };
  });
};

// State A — default, currentTime = 0
const a = await sampleCenter();
console.log("A default (cT=0):", JSON.stringify(a));

// State B — keyboard-scrub to cT = 12 h. Slider focus + ArrowLeft × 12.
await page.locator('[role="slider"]').focus();
for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowLeft");
await page.waitForTimeout(300); // let intensity ease settle
// Blur slider so its focus halo doesn't bleed pixels.
await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
await page.waitForTimeout(150);
const b = await sampleCenter();
console.log("B manual cT=12:", JSON.stringify(b));

// Reset to default before chip click — keyboard ArrowRight × 12 back to cT = 0
await page.locator('[role="slider"]').focus();
for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
await page.waitForTimeout(300);
await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
await page.waitForTimeout(150);

// State C — click chip 1, wait for full sequence + card open, sample center
await page.getByRole("button", { name: "Worst issue right now" }).click();
await page.waitForTimeout(2400); // 1780ms fly + 240ms card enter + ~380ms slack
const c = await sampleCenter();
console.log("C chip-1 rest (cT=12):", JSON.stringify(c));

// Difference report
if (a && b && c) {
  console.log("---");
  console.log(`B vs C alpha delta: ${b.a - c.a} (negative = C weaker than B)`);
  console.log(`B vs A alpha delta: ${b.a - a.a} (positive = peak hotter than default)`);
}

await ctx.close();
await browser.close();
