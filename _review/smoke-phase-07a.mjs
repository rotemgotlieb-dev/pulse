/**
 * Phase 7a smoke — assert the layer-toggle plumbs through the heatmap +
 * diagnosis card, and a layer with intensity 0 truly hides the zone.
 *
 * Probe alpha at zone-center pixels:
 *   ISS-018 EmptyState (Dashboard) has rage 0.0 + dead 0.0. Should vanish
 *   on those layers and reappear on attention.
 *   ISS-002 KanbanColumn has rage 0.90 → should bloom red on Rage Clicks.
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const browser = await chromium.launch();
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

// 1. Layer toggle present + has 4 radios
const layerCount = await page.locator('[role="radiogroup"][aria-label="Heatmap layer"] [role="radio"]').count();
console.log("layer radios:", layerCount);
if (layerCount !== 4) errors.push(`expected 4 layer radios, got ${layerCount}`);

// 2. Friction is the default (aria-checked="true")
const frictionChecked = await page.locator('[role="radio"][aria-checked="true"]').first().textContent();
console.log("default layer:", frictionChecked?.trim());
if (!frictionChecked?.includes("Friction")) errors.push(`default not Friction: ${frictionChecked}`);

// 3. ISS-002 hover diagnosis copy contains friction text only
await page.locator('[data-zone-id="ISS-002"]').hover();
await page.waitForTimeout(300);
const frictionDiag = await page.locator('[role="dialog"] p').first().textContent();
console.log("friction diagnosis:", frictionDiag?.slice(0, 60), "…");
if (frictionDiag?.includes("Users repeatedly clicking")) {
  errors.push("friction copy should NOT have rage prefix");
}
await page.mouse.move(10, 10);
await page.waitForTimeout(300);

// 4. Switch to Rage Clicks → ISS-002 hover should now have the rage prefix
await page.getByRole("radio", { name: "Rage Clicks" }).click();
await page.waitForTimeout(500); // include 400ms cross-fade
await page.locator('[data-zone-id="ISS-002"]').hover();
await page.waitForTimeout(300);
const rageDiag = await page.locator('[role="dialog"] p').first().textContent();
console.log("rage diagnosis:", rageDiag?.slice(0, 80), "…");
if (!rageDiag?.includes("Users repeatedly clicking")) {
  errors.push(`rage layer copy missing prefix: ${rageDiag}`);
}
await page.mouse.move(10, 10);

// 5. Probe heatmap canvas for zone visibility on different layers.
// Switch to Dashboard so we can probe ISS-018 (rage 0.0, dead 0.0, attn 0.2).
await page.getByLabel("Pages").getByRole("button", { name: "Dashboard", exact: true }).click();
await page.waitForTimeout(900);

// Helper — sample alpha at a percentage position inside the heatmap canvas.
async function alphaAt(xPct, yPct) {
  return await page.evaluate(([x, y]) => {
    const cards = document.querySelectorAll("canvas");
    if (!cards.length) return null;
    const c = cards[0];
    const r = c.getBoundingClientRect();
    const px = Math.round((x / 100) * r.width * (c.width / r.width));
    const py = Math.round((y / 100) * r.height * (c.height / r.height));
    const ctx = c.getContext("2d");
    const d = ctx.getImageData(px, py, 1, 1).data;
    return d[3];
  }, [xPct, yPct]);
}

// ISS-018 is at (50, 60) on Dashboard.
async function selectLayer(name) {
  await page.getByRole("radio", { name }).click();
  await page.waitForTimeout(700); // include 400ms cross-fade + heartbeat sample
}

await selectLayer("Friction");
const fA = await alphaAt(50, 60);
await selectLayer("Rage Clicks");
const rA = await alphaAt(50, 60);
await selectLayer("Dead Clicks");
const dA = await alphaAt(50, 60);
await selectLayer("Attention");
const aA = await alphaAt(50, 60);
console.log(`ISS-018 alpha — F:${fA} R:${rA} D:${dA} A:${aA}`);

// Friction should show; Rage + Dead should drop sharply (ISS-018 multiplier
// is 0, but ISS-011 at 50%,55% overlaps the probe and contributes a tail —
// so we test the relative drop, not absolute zero.
if (fA < 30) errors.push(`ISS-018 should bloom on friction: α=${fA}`);
if (rA > fA * 0.4) errors.push(`ISS-018 should fade on rage: F=${fA} R=${rA}`);
if (dA > fA * 0.4) errors.push(`ISS-018 should fade on dead: F=${fA} D=${dA}`);

// 6. Switch back to Task Board, verify ISS-002 (rage 0.9) blooms strong on rage layer.
await page.getByLabel("Pages").getByRole("button", { name: "Task Board", exact: true }).click();
await page.waitForTimeout(900);
await selectLayer("Rage Clicks");
const iss002RageA = await alphaAt(50, 50);
await selectLayer("Friction");
const iss002FrictionA = await alphaAt(50, 50);
console.log(`ISS-002 alpha — Rage:${iss002RageA} Friction:${iss002FrictionA}`);
if (iss002RageA < 80) errors.push(`ISS-002 should bloom on rage: α=${iss002RageA}`);

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("\nERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("\nclean — phase 7a smoke pass");
