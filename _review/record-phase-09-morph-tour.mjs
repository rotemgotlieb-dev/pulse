/**
 * Phase 9 morph tour — 12 s capture: tour the three new in-place morphs.
 *
 *   Onboarding · ISS-001 (contrast)
 *   Settings   · ISS-010 (toggle labels)
 *   Dashboard  · ISS-011 (pin + persistence chip)
 *
 * Each morph runs ~720 ms. Total budget: ~4 s per page (tab + open card +
 * apply fix + rest on the morph) × 3 = 12 s.
 *
 * Beat plan (relative to recording start):
 *   0.0   Onboarding tab clicked, page mounting
 *   0.6   ISS-001 zone hovered → diagnosis card opens
 *   1.4   "Apply fix here" clicked → morph runs (button contrast + error msg)
 *   2.4   rest on the fixed Onboarding state
 *   3.0   Settings tab clicked
 *   3.4   ISS-010 zone hovered → card opens
 *   4.2   apply fix → toggle labels fade in + active-toggle pulse fires once
 *   5.2   rest on the fixed Settings state
 *   6.0   Dashboard tab clicked
 *   6.4   ISS-011 zone hovered → card opens
 *   7.2   apply fix → pins fade in + persistence chip slides up
 *   8.4   rest on the fixed Dashboard state
 *  10.0   final freeze on the third morph
 *  12.0   end
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const FINAL = `${OUT_DIR}/phase-09-morph-tour.mov`;

const STEPS = [
  { tab: "Onboarding", issueId: "ISS-001" },
  { tab: "Settings",   issueId: "ISS-010" },
  { tab: "Dashboard",  issueId: "ISS-011" },
];

const tmp = mkdtempSync(join(tmpdir(), "phase-09-morph-tour-"));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: tmp, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

const pageTabs = page.locator('nav[aria-label="Pages"]');

const t0 = Date.now();
async function waitTo(targetMs) {
  const elapsed = Date.now() - t0;
  if (elapsed < targetMs) await page.waitForTimeout(targetMs - elapsed);
}

/** Pin the target zone above any DOM-order overlapping siblings so the
 *  hover lands on the intended issue. Buttons are transparent so this is
 *  visually invisible. */
async function pinZoneToTop(issueId) {
  await page
    .locator(`button[data-zone-id="${issueId}"]`)
    .first()
    .evaluate((el) => {
      el.style.zIndex = "9999";
    });
}

/** Run one morph beat: hop to tab, hover the zone, click Apply fix here,
 *  then rest on the fixed canvas for `restMs`. */
async function morphBeat(step, beats) {
  await pageTabs.getByRole("button", { name: step.tab, exact: true }).click();
  await page.mouse.move(20, 20);
  await page
    .locator(`button[data-zone-id="${step.issueId}"]`)
    .first()
    .waitFor({ state: "attached", timeout: 4000 });
  await pinZoneToTop(step.issueId);

  await waitTo(beats.tabT);

  // Hover the zone → card opens after 120 ms hover-open + 240 ms enter.
  await page
    .locator(`button[data-zone-id="${step.issueId}"]`)
    .first()
    .hover({ force: true });

  await waitTo(beats.applyT);

  // Click the secondary CTA → morph runs (720 ms) + heatmap cools.
  await page.getByRole("button", { name: /apply fix here/i }).first().click();

  await waitTo(beats.restT);
  // Hold on the fixed canvas state. Park mouse to a safe-corner so the
  // diagnosis card transitions out and the canvas reads cleanly.
  await page.mouse.move(20, 20);
}

await morphBeat(STEPS[0], { tabT: 200,  applyT: 1400, restT: 3000 });
await morphBeat(STEPS[1], { tabT: 3200, applyT: 4200, restT: 6000 });
await morphBeat(STEPS[2], { tabT: 6200, applyT: 7200, restT: 10500 });

// Final freeze
await waitTo(12000);

await ctx.close();
await browser.close();

const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
if (!webm) {
  console.error("no .webm produced");
  process.exit(1);
}
const webmPath = join(tmp, webm);

// Capture is ~12.8 s with the 0.8 s pre-roll. Trim the head to centre on
// the morph tour itself.
execSync(
  `ffmpeg -y -sseof -12.0 -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${FINAL}"`,
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true, force: true });
console.log(`saved ${FINAL}`);

dropToDesktop("phase-09");
