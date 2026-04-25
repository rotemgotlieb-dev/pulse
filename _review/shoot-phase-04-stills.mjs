/**
 * Phase 4 stills at 1440 viewport:
 *   phase-04-default.png — initial calm state, no interaction
 *   phase-04-hover.png   — hovering KanbanColumn (ISS-002), card + leader visible
 *   phase-04-flying.png  — mid-bezier of the chip-1 fly sequence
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

// Default
{
  const { ctx, page } = await newPage();
  await page.screenshot({ path: `${OUT}/phase-04-default.png` });
  console.log("shot phase-04-default.png");
  await ctx.close();
}

// Hover — KanbanColumn (ISS-002, central)
{
  const { ctx, page } = await newPage();
  const target = page.locator('button[data-zone-id="ISS-002"]');
  const box = await target.boundingBox();
  if (!box) throw new Error("ISS-002 hit-target missing");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  // 120 ms open delay + DiagnosisCard's 240 ms enter; let leader line draw too
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${OUT}/phase-04-hover.png` });
  console.log("shot phase-04-hover.png");
  await ctx.close();
}

// Mid-flight of the chip-1 fly. The fly phase runs from t≈640 ms to t≈1360 ms
// after the click. Sample at ~1000 ms — roughly half-bezier, with the dot well
// clear of the chip and the heatmap already morphed.
{
  const { ctx, page } = await newPage();
  const chip = page.getByRole("button", { name: "Worst issue right now" });
  // Click without awaiting completion — we want to screenshot mid-sequence
  await chip.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/phase-04-flying.png` });
  console.log("shot phase-04-flying.png");
  await ctx.close();
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
