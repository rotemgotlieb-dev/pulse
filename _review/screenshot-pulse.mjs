/**
 * Capture a sweep of Pulse UI surfaces for a quick visual sanity check.
 *
 * Writes:
 *   /tmp/pulse-shots/01-home-light.png         home, light theme, default state
 *   /tmp/pulse-shots/02-home-dark.png          home, dark theme via localStorage
 *   /tmp/pulse-shots/03-connect-drawer.png     Connect drawer step 1 open
 *   /tmp/pulse-shots/04-connect-step2.png      Connect drawer step 2 (workspace picker)
 *   /tmp/pulse-shots/05-keyboard-help.png      keyboard help overlay open
 *   /tmp/pulse-shots/06-tour-step1.png         tour overlay first step (Canvas anchor)
 *   /tmp/pulse-shots/07-issues.png             /issues list page (chunk 1 baseline)
 *   /tmp/pulse-shots/08-scan.png               /scan page
 *
 * Run:  node _review/screenshot-pulse.mjs
 */

import { chromium } from "playwright";
import { mkdirSync, existsSync } from "node:fs";

const OUT = "/tmp/pulse-shots";
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });

const VIEWPORT = { width: 1440, height: 900 };

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: VIEWPORT,
  deviceScaleFactor: 2,
  reducedMotion: "reduce", // avoid mid-animation frames in stills
});

async function newPage(url, prep) {
  const page = await ctx.newPage();
  if (prep) {
    await page.goto("http://localhost:3000/");
    await prep(page);
  }
  await page.goto(`http://localhost:3000${url}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  return page;
}

// Tolerant wrapper so one failed capture doesn't drop the rest.
async function safe(label, fn) {
  try {
    await fn();
    console.log(`✓ ${label}`);
  } catch (err) {
    console.log(`✗ ${label} — ${err.message?.split("\n")[0] ?? err}`);
  }
}

// 1. Home light theme — wipe storage so the tour + pill are suppressed for a
//    clean baseline shot. The tour and pill have their own dedicated captures.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.setItem("pulse_tour_seen", "1");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.removeItem("pulse_theme");
    });
  });
  await page.screenshot({ path: `${OUT}/01-home-light.png`, fullPage: false });
  // Full-page capture so the FixPreviewSlot (below the canvas) is visible
  // even if it sits below the 900px viewport fold.
  await page.screenshot({
    path: `${OUT}/01-home-light-full.png`,
    fullPage: true,
  });
  await page.close();
}

// 1z. Open a friction zone via the "Worst issue right now" chip so the
//     ConnectedIssuesPanel renders. The chip fires the AI fly to ISS-002
//     and on completion sets openZoneId — which the panel reads.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.setItem("pulse_tour_seen", "1");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.removeItem("pulse_theme");
    });
  });
  await page.getByRole("button", { name: /worst issue right now/i }).click();
  // Wait for the AI fly animation + the card open.
  await page.waitForTimeout(2200);
  await page.screenshot({
    path: `${OUT}/01d-connected-issues.png`,
    fullPage: true,
  });
  await page.close();
}

// 1b. Scrub the thumb onto a ship-event marker (~96h ago) so the
//     FixPreviewSlot lights up with the Task Board drag-target fix.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.setItem("pulse_tour_seen", "1");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.removeItem("pulse_theme");
    });
  });
  // Focus the scrubber and step left with arrow keys: 4 days = 96h.
  await page.locator('[role="slider"]').first().focus();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(400);
  await page.screenshot({
    path: `${OUT}/01c-fix-slot-active.png`,
    fullPage: true,
  });
  await page.close();
}

// 2. Home dark theme — pre-set pulse_theme so the dark tokens take immediate
//    effect on the next mount (the pre-hydration <script> in app/layout.tsx
//    reads localStorage and stamps data-theme before React paints).
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.setItem("pulse_tour_seen", "1");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.setItem("pulse_theme", "dark");
    });
  });
  await page.screenshot({ path: `${OUT}/02-home-dark.png`, fullPage: false });
  await page.close();
}

// 3. Connect drawer step 1 — click the "Connect a source" pill in the
//    upper right of the canvas. The drawer slides in from the right.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.setItem("pulse_tour_seen", "1");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.removeItem("pulse_theme");
    });
  });
  await page.getByRole("button", { name: /connect/i }).first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/03-connect-drawer.png` });
  // Step 2 — pick first source button inside the drawer specifically. The
  // LeftRail also has a "Scan a URL or Figma file" button that the looser
  // /figma file/ regex matched, so we scope to the drawer dialog by role.
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("button", { name: /figma file/i }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/04-connect-step2.png` });
  await page.close();
}

// 4. Keyboard help overlay — press ? (Shift+/). We wait for the LayerToggle
//    to be visible as a hydration proxy (it lives inside a client component
//    so it only renders post-hydration) before pressing, so the React tree
//    has actually mounted the keyboard hook.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.setItem("pulse_tour_seen", "1");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.removeItem("pulse_theme");
    });
  });
  // Hydration proxy: the layers data-tour anchor only exists after the
  // client tree mounts. Wait for it before pressing.
  await page.locator('[data-tour="layers"]').waitFor();
  await page.waitForTimeout(300);
  // Click the canvas first so focus is on a non-form element.
  await page.locator("body").click({ position: { x: 50, y: 50 } });
  await page.keyboard.press("Shift+Slash");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/05-keyboard-help.png` });
  await page.close();
}

// 5. Tour overlay — capture all 4 steps to verify the spotlight + scrim
//    + cutout slides between anchors correctly.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.removeItem("pulse_tour_seen");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.removeItem("pulse_theme");
    });
  });
  await page.waitForTimeout(1000); // tour mounts + cutout settles
  await page.screenshot({ path: `${OUT}/06-tour-step1.png` });
  for (let i = 2; i <= 4; i++) {
    // Scope to the tour dialog so we don't collide with other buttons on
    // the page (page tabs, layer toggle, etc.).
    const tour = page.getByRole("dialog");
    await tour.getByRole("button", { name: /^(next|got it)$/i }).click();
    await page.waitForTimeout(600); // slide + callout settle
    await page.screenshot({ path: `${OUT}/06-tour-step${i}.png` });
  }
  await page.close();
}

// 5a. Tour step 1 on DARK theme — confirms scrim alpha (62%) reads cleanly
//     against the dark paper.
{
  const page = await newPage("/", async (p) => {
    await p.evaluate(() => {
      localStorage.removeItem("pulse_tour_seen");
      localStorage.setItem("pulse_kb_pill_dismissed", "1");
      localStorage.setItem("pulse_theme", "dark");
    });
  });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/06b-tour-step1-dark.png` });
  await page.close();
}

// 6. /issues list
{
  const page = await newPage("/issues");
  await page.screenshot({ path: `${OUT}/07-issues.png` });
  await page.close();
}

// 7. /scan
{
  const page = await newPage("/scan");
  await page.screenshot({ path: `${OUT}/08-scan.png` });
  await page.close();
}

await browser.close();
console.log("Done. Screenshots in", OUT);
