import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const VIEW = { width: 1440, height: 900 };

/** Each capture target: which page to navigate to, which issue id to morph,
 *  and the file prefix. */
const CAPS = [
  { tab: "Onboarding", issueId: "ISS-001", prefix: "phase-09-onboarding" },
  { tab: "Settings",   issueId: "ISS-010", prefix: "phase-09-settings" },
  { tab: "Dashboard",  issueId: "ISS-011", prefix: "phase-09-dashboard" },
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  const t = m.text();
  if (m.type() === "error") errors.push(`console: ${t}`);
  if (t.startsWith("[debug]")) console.log("  >", t);
});

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(600);

/** Raise the target zone's z-index above any overlapping siblings for the
 *  entire iteration. We do NOT reset it — the buttons are transparent so
 *  visuals are unchanged, and resetting mid-test causes the mouse trajectory
 *  to pass through whichever zone DOM-order would otherwise put on top
 *  (e.g. on Onboarding ISS-005 sits above ISS-001 at coord (50%, 85%);
 *  the click trajectory toward "Apply fix here" crossed ISS-005's hit area
 *  and switched the open zone mid-click). */
async function pinZoneToTop(issueId) {
  await page.locator(`button[data-zone-id="${issueId}"]`).first().evaluate((el) => {
    (el).style.zIndex = "9999";
  });
}

async function openZone(issueId) {
  const zone = page.locator(`button[data-zone-id="${issueId}"]`).first();
  await zone.hover({ force: true });
  // Hover-open delay 120 ms + card enter animation 240 ms.
  await page.waitForTimeout(420);
}

const pageTabs = page.locator('nav[aria-label="Pages"]');

for (const { tab, issueId, prefix } of CAPS) {
  await pageTabs.getByRole("button", { name: tab, exact: true }).click();
  // Park mouse first; the canvas's zones unmount + remount across the page
  // change, and a stale hover inside the canvas region can flash a card on
  // an unrelated zone the moment new zones mount.
  await page.mouse.move(20, 20);
  // Wait for the target zone to mount on the new page. Avoids the race
  // where pinZoneToTop fires before CanvasStage has rendered.
  try {
    await page.locator(`button[data-zone-id="${issueId}"]`).first().waitFor({
      state: "attached",
      timeout: 8000,
    });
  } catch (e) {
    await page.screenshot({ path: `${OUT}/debug-${prefix}-no-zone.png`, fullPage: false });
    const ids = await page.locator("button[data-zone-id]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-zone-id")),
    );
    console.error(`failed waiting for ${issueId}; visible zones: ${JSON.stringify(ids)}`);
    throw e;
  }
  await page.waitForTimeout(200);

  await pinZoneToTop(issueId);
  await openZone(issueId);

  await page.screenshot({ path: `${OUT}/${prefix}-broken.png`, fullPage: false });
  console.log(`  shot ${prefix}-broken.png`);

  // Click "Apply fix here" inside the now-open card.
  await page.getByRole("button", { name: /apply fix here/i }).first().click();
  // Morph runs 720 ms; cool transition similar.
  await page.waitForTimeout(900);

  // Card may close if pointer drifted off after the click; reopen.
  await openZone(issueId);

  await page.screenshot({ path: `${OUT}/${prefix}-fixed.png`, fullPage: false });
  console.log(`  shot ${prefix}-fixed.png`);

  // Revert so we re-enter compare from broken state — the projection arrows
  // on the compare evidence strip read clearer that way.
  await page.getByRole("button", { name: /^revert$/i }).first().click();
  await page.waitForTimeout(900);

  await openZone(issueId);

  await page.getByRole("button", { name: /compare side-by-side/i }).first().click();
  // CompareView mounts: 240 ms enter + 140 ms strip delay + 220 ms strip fade.
  await page.waitForTimeout(800);

  await page.screenshot({ path: `${OUT}/${prefix}-compare.png`, fullPage: false });
  console.log(`  shot ${prefix}-compare.png`);

  // Close compare via the explicit Back-to-canvas button (Escape proved
  // unreliable when focus has drifted off the dialog).
  await page.getByRole("button", { name: /back to canvas/i }).first().click();
  // Wait for the compare modal to fully unmount before the next page nav.
  // Compare's exit is 200 ms + React unmount; allow a generous buffer.
  await page.locator('[role="dialog"][aria-modal="true"]').waitFor({
    state: "detached",
    timeout: 4000,
  });
  await page.waitForTimeout(300);
  await page.mouse.move(20, 20);
  await page.waitForTimeout(150);
}

await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
