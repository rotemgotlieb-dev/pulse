/**
 * Phase 8b flow — 8 s capture: arrive at deep-dive, scroll down, expand
 * Generate Fix panel under rec #1, scroll past WCAG, scroll past Session
 * Evidence, click a related issue (which routes to /issues/ISS-007).
 *
 * Beat plan (relative to recording start):
 *   0.0   deep-dive at top (page just rendered, mount stagger settling)
 *   1.0   scroll down to recommendations
 *   1.8   click "View implementation →" on rec #1 → diff expands inline
 *   2.6   pause on the open diff (the proof shot of the fix)
 *   3.4   scroll past WCAG block
 *   4.6   scroll past Session evidence
 *   5.6   pause briefly on related-issue cards
 *   6.4   click TaskCard related card → routes to /issues/ISS-007
 *   7.0   ISS-007 deep-dive begins to render
 *   7.5   ISS-007 mount stagger settled — final freeze frame
 *   8.0   end
 *
 * The .mov is the second hero capture. Whole flow is recorded; ffmpeg
 * trims the head so the click → diff-expand → settle window centres.
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/issues/ISS-002";
const OUT_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const FINAL = `${OUT_DIR}/phase-08b-flow.mov`;

const tmp = mkdtempSync(join(tmpdir(), "phase-08b-"));
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: tmp, size: { width: 1440, height: 900 } },
});
const page = await ctx.newPage();

await page.goto(URL, { waitUntil: "networkidle" });
// Mount stagger ~1.16 s — sit through it; don't trim it out, the staggered
// arrival is part of the visual story.
await page.waitForTimeout(1300);

const t0 = Date.now();
async function waitTo(targetMs) {
  const elapsed = Date.now() - t0;
  if (elapsed < targetMs) await page.waitForTimeout(targetMs - elapsed);
}

/** Smoothly scroll the window to the given y over `ms`. Window.scrollTo's
 *  built-in `behavior: "smooth"` is ~600 ms and not driveable; manual
 *  rAF gives us deterministic timing for the .mov. */
async function smoothScrollTo(targetY, ms) {
  await page.evaluate(
    ([target, dur]) =>
      new Promise((resolve) => {
        const start = window.scrollY;
        const delta = target - start;
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        const tick = (now) => {
          const t = Math.min(1, (now - t0) / dur);
          window.scrollTo(0, start + delta * ease(t));
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      }),
    [targetY, ms],
  );
}

// 0.0 – 1.0  arrive (mount stagger already settled)
await waitTo(1000);

// 1.0 – 1.8  scroll to recommendations (~y 850 lands rec #1 in centre)
await smoothScrollTo(820, 700);
await waitTo(1800);

// 1.8 – 2.6  click "View implementation →" on rec #1 → diff expands
await page.locator(".rec-view-impl").first().click();
// Panel scroll-into-view (340 ms after expand) may shift the page; let it
// settle.
await waitTo(2700);

// 2.6 – 3.4  rest on the open diff (proof shot)
await waitTo(3400);

// 3.4 – 4.6  scroll past WCAG to centre Session Evidence
await smoothScrollTo(1900, 1100);
await waitTo(4700);

// 4.6 – 5.6  centre Related Issues
await smoothScrollTo(2300, 900);
await waitTo(5700);

// 5.6 – 6.4  brief rest on related cards
await waitTo(6400);

// 6.4  click first related card → routes to /issues/ISS-007
await page.locator(".related-card").first().click();

// 6.4 – 8.0  ISS-007 deep-dive renders + mount stagger; final freeze
await waitTo(8000);

await ctx.close();
await browser.close();

const webm = readdirSync(tmp).find((f) => f.endsWith(".webm"));
if (!webm) {
  console.error("no .webm produced");
  process.exit(1);
}
const webmPath = join(tmp, webm);

// Trim 8.4 s tail. The 1.3 s pre-recording wait + 8.0 s flow gives a
// ~9.3 s capture; -sseof -8.4 keeps the click + flow + ISS-007 settle.
execSync(
  `ffmpeg -y -sseof -8.4 -i "${webmPath}" -c:v libx264 -pix_fmt yuv420p -movflags +faststart "${FINAL}"`,
  { stdio: "inherit" },
);
rmSync(tmp, { recursive: true, force: true });
console.log(`saved ${FINAL}`);

dropToDesktop("phase-08b");
