/**
 * Phase 8a stills:
 *   - phase-08a-deep-dive-full.png    : full deep-dive at 1440x900,
 *                                       scrolled to top
 *   - phase-08a-diagnosis.png         : tight crop of the AI diagnosis block
 *                                       (reasoning bullets included)
 *   - phase-08a-recommendations.png   : tight crop of the three rec cards
 *
 * Hero stills come from ISS-002 — the thorough-authored issue. Crops are
 * computed from the rendered DOM via boundingBox() with PAD = 32 so the
 * card chrome breathes.
 */
import { chromium } from "playwright";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/issues/ISS-002";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const browser = await chromium.launch();
const errors = [];

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  return { ctx, page: p };
}

async function settle(page) {
  await page.goto(URL, { waitUntil: "networkidle" });
  // Mount stagger ends ~ 0.6 + 3*0.08 + 0.32 ≈ 1.16 s. Pad for fonts.
  await page.waitForTimeout(1300);
}

async function tightCropOf(page, selector, file, pad = 32) {
  const el = page.locator(selector).first();
  const box = await el.boundingBox();
  if (!box) throw new Error(`could not measure ${selector}`);
  const clip = {
    x: Math.max(0, box.x - pad),
    y: Math.max(0, box.y - pad),
    width: box.width + pad * 2,
    height: box.height + pad * 2,
  };
  await page.screenshot({ path: `${OUT}/${file}`, clip });
  console.log(`shot ${file}`);
}

/* ── 1. Full deep-dive ───────────────────────────────────────────────────── */
{
  const { ctx, page } = await newPage();
  await settle(page);
  await page.screenshot({ path: `${OUT}/phase-08a-deep-dive-full.png` });
  console.log("shot phase-08a-deep-dive-full.png");
  await ctx.close();
}

/* ── 2. AI Diagnosis block crop ──────────────────────────────────────────── */
{
  const { ctx, page } = await newPage();
  // Tight crops want a taller viewport so the diagnosis block fits without
  // scrolling — measurements at viewport-clip-bottom return cut-off boxes.
  await page.setViewportSize({ width: 1440, height: 1600 });
  await settle(page);
  // The AI diagnosis container is the only block with the AI DIAGNOSIS label.
  // Resolve from the label up to the surrounding card (cream box, radius 20).
  const label = page.getByText("AI DIAGNOSIS", { exact: true }).first();
  const card = label.locator(
    "xpath=ancestor::*[contains(@style,'border-radius: 20px') or contains(@style,'border-radius:20px')][1]",
  );
  const box = await card.boundingBox();
  if (!box) throw new Error("could not measure diagnosis card");
  const PAD = 32;
  await page.screenshot({
    path: `${OUT}/phase-08a-diagnosis.png`,
    clip: {
      x: Math.max(0, box.x - PAD),
      y: Math.max(0, box.y - PAD),
      width: box.width + PAD * 2,
      height: box.height + PAD * 2,
    },
  });
  console.log("shot phase-08a-diagnosis.png");
  await ctx.close();
}

/* ── 3. Recommendation cards crop ────────────────────────────────────────── */
{
  const { ctx, page } = await newPage();
  // Tall viewport so ALL three rec cards render within the screenshot
  // surface — Playwright's clip is capped by viewport, not by document
  // height. 2600 is comfortably below the recs section's bottom edge.
  await page.setViewportSize({ width: 1440, height: 2600 });
  await settle(page);
  const heading = page.getByText("Recommended fixes", { exact: true }).first();
  const headBox = await heading.boundingBox();
  const cards = page.locator(".rec-card");
  const lastBox = await cards.last().boundingBox();
  if (!headBox || !lastBox) throw new Error("could not measure recs section");
  const PAD = 32;
  await page.screenshot({
    path: `${OUT}/phase-08a-recommendations.png`,
    clip: {
      x: Math.max(0, headBox.x - PAD),
      y: Math.max(0, headBox.y - PAD),
      width: Math.max(headBox.width, lastBox.width) + PAD * 2,
      height: lastBox.y + lastBox.height - headBox.y + PAD * 2,
    },
  });
  console.log("shot phase-08a-recommendations.png");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");

dropToDesktop("phase-08a");
