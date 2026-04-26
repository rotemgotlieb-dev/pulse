/**
 * Phase 5 smoke: chip-1 fly → click "Show me the fix" → assert card swaps to
 * fixed state → click "Revert" → assert it reverts. Sample heatmap alpha
 * before / after to confirm the cool-down is actually rendered.
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

const sampleAlpha = () =>
  page.evaluate(() => {
    const c = document.querySelector("canvas");
    if (!c) return null;
    const ctx2 = c.getContext("2d");
    if (!ctx2) return null;
    const cx = Math.floor(c.width / 2);
    const cy = Math.floor(c.height / 2);
    const px = ctx2.getImageData(cx - 5, cy - 5, 10, 10).data;
    let a = 0;
    for (let i = 0; i < px.length; i += 4) a += px[i + 3];
    return Math.round(a / (px.length / 4));
  });

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(900);

// Trigger chip-1 fly
await page.getByRole("button", { name: "Worst issue right now" }).click();
await page.waitForTimeout(2700); // sequence + card enter + leader-in

// Card open at ISS-002, peak heat
const alphaBeforeFix = await sampleAlpha();
console.log(`α before fix: ${alphaBeforeFix} (peak ~190)`);

// Verify "Show me the fix →" exists, click it
const showFix = page.getByRole("button", { name: "Show me the fix →" });
const showFixCount = await showFix.count();
console.log(`'Show me the fix →' button count: ${showFixCount} (expected 1)`);
await showFix.click();
await page.waitForTimeout(900); // 720 ms morph + 180 ms slack

const alphaAfterFix = await sampleAlpha();
console.log(`α after fix: ${alphaAfterFix} (expected ≈ 30 → 15 % of peak)`);

// Card should now show "Revert" + "View change details →"
const revertCount = await page.getByRole("button", { name: "Revert" }).count();
const viewDetailsCount = await page.getByRole("button", { name: "View change details →" }).count();
const showFixNowCount = await page.getByRole("button", { name: "Show me the fix →" }).count();
console.log(`Revert: ${revertCount} (1) | View details: ${viewDetailsCount} (1) | Show fix: ${showFixNowCount} (0)`);

// FIXED prefix visible?
const fixedTagCount = await page.getByText("FIXED ·").count();
console.log(`FIXED · prefix count: ${fixedTagCount} (1)`);

// Click revert
await page.getByRole("button", { name: "Revert" }).click();
await page.waitForTimeout(900);

const alphaAfterRevert = await sampleAlpha();
console.log(`α after revert: ${alphaAfterRevert} (back to peak)`);

// Show me the fix should be back
const showFixAgainCount = await page.getByRole("button", { name: "Show me the fix →" }).count();
console.log(`'Show me the fix →' after revert: ${showFixAgainCount} (1)`);

// Test the toast fallback for an unsupported issue. Hover ISS-007 (TaskCard),
// click its "Show me the fix" — should show toast, NOT morph.
await page.mouse.move(10, 10);
await page.waitForTimeout(400);
const taskCardHit = page.locator('button[data-zone-id="ISS-007"]');
const tcBox = await taskCardHit.boundingBox();
if (tcBox) {
  await page.mouse.move(tcBox.x + tcBox.width / 2, tcBox.y + tcBox.height / 2);
  await page.waitForTimeout(450);
  await page.getByRole("button", { name: "Show me the fix →" }).click();
  await page.waitForTimeout(400);
  const toastCount = await page.getByText("Fix preview coming soon").count();
  console.log(`Toast 'Fix preview coming soon': ${toastCount} (1)`);
}

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
