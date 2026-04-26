/**
 * Phase 6 stills:
 *   phase-06-wordmark.png    — left rail close-up (Pulse wordmark + tooltip on hover)
 *   phase-06-promptbar.png   — new prompt bar close-up
 *   phase-06-task-board.png  — Task Board substrate
 *   phase-06-onboarding.png  — Onboarding wireframe
 *   phase-06-settings.png    — Settings wireframe
 *   phase-06-dashboard.png   — Dashboard wireframe
 *   phase-06-project-view.png — Project View wireframe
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

// 1. Wordmark close-up — left rail, hover the Dashboard icon to show tooltip
{
  const { ctx, page } = await newPage();
  // Hover the first rail icon so the tooltip is visible in the close-up.
  await page.getByRole("button", { name: "Dashboard" }).first().hover();
  await page.waitForTimeout(300);
  await page.screenshot({
    path: `${OUT}/phase-06-wordmark.png`,
    clip: { x: 0, y: 0, width: 220, height: 260 },
  });
  console.log("shot phase-06-wordmark.png");
  await ctx.close();
}

// 2. Prompt bar close-up — type a sample query so the send button is visible
{
  const { ctx, page } = await newPage();
  const input = page.getByLabel("Ask Pulse");
  await input.fill("why is my drag-drop so flaky?");
  await page.waitForTimeout(220);
  // Move mouse out of frame
  await page.mouse.move(10, 10);
  await page.waitForTimeout(120);
  // Bounding box of the prompt bar wrapper. Find the form's parent container.
  const bb = await page.evaluate(() => {
    const lbl = document.querySelector("label[for=ask-pulse-input]");
    if (!lbl) return null;
    const container = lbl.parentElement?.parentElement;
    if (!container) return null;
    const r = container.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  const clip = bb
    ? {
        x: Math.max(0, Math.floor(bb.x - 12)),
        y: Math.max(0, Math.floor(bb.y - 12)),
        width: Math.min(1440, Math.ceil(bb.width + 24)),
        height: Math.min(900, Math.ceil(bb.height + 24)),
      }
    : { x: 80, y: 30, width: 920, height: 240 };
  await page.screenshot({ path: `${OUT}/phase-06-promptbar.png`, clip });
  console.log("shot phase-06-promptbar.png");
  await ctx.close();
}

// 3-7. Each page tab — full-page shots
const PAGES = [
  ["Task Board", "phase-06-task-board.png"],
  ["Onboarding", "phase-06-onboarding.png"],
  ["Settings", "phase-06-settings.png"],
  ["Dashboard", "phase-06-dashboard.png"],
  ["Project View", "phase-06-project-view.png"],
];

for (const [pageName, fname] of PAGES) {
  const { ctx, page } = await newPage();
  await page.getByLabel("Pages").getByRole("button", { name: pageName, exact: true }).click();
  // Heatmap settle + heartbeat midpoint
  await page.waitForTimeout(900);
  // Move cursor out of canvas so no diagnosis card is open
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
