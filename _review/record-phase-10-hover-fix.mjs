/**
 * phase-10-hover-fix.mov — demonstrates the new hover bridge.
 *
 * Beat plan (~4 s capture):
 *   0.0  page settled, mouse parked above the canvas
 *   0.4  hover ISS-002 zone (KanbanColumn drop zones, center) → card opens
 *   1.2  begin slow mouse move toward the card across cool space —
 *        WITHOUT the bridge the 200 ms close grace fires here and the
 *        card retracts; WITH the bridge the cursor stays inside the
 *        hover-active region for the entire trip
 *   2.5  cursor lands inside the diagnosis card
 *   3.0  click "Compare side-by-side" affordance → compare opens
 *   4.0  end (compare's two canvases visible)
 *
 * The slow move uses Playwright's `page.mouse.move(x, y, { steps: N })`
 * so the cursor traces a straight path over multiple frames rather than
 * teleporting — that's the only way to actually exercise the bridge.
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dropToDesktop } from "./lib/drop-to-desktop.mjs";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-phase-10-hover-fix`;
const FINAL = `${OUT}/phase-10-hover-fix.mov`;

await mkdir(TMP, { recursive: true });

const VW = 1440;
const VH = 900;

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: VW, height: VH },
  deviceScaleFactor: 2,
  recordVideo: { dir: TMP, size: { width: VW, height: VH } },
});
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

// Pre-roll: park the mouse above the canvas
await page.mouse.move(720, 80);
await page.waitForTimeout(500);

// Beat 1 — hover ISS-002 (Task Board KanbanColumn). Position is (50%, 50%).
const zone = page.locator('button[data-zone-id="ISS-002"]').first();
const zoneBox = await zone.boundingBox();
if (!zoneBox) throw new Error("no ISS-002 zone box");
const zoneCx = zoneBox.x + zoneBox.width / 2;
const zoneCy = zoneBox.y + zoneBox.height / 2;
await page.mouse.move(zoneCx, zoneCy, { steps: 12 });
// Hover-open delay (120 ms) + card enter (240 ms) — wait the rest plus a beat
await page.waitForTimeout(700);

// Beat 2 — slow drift toward the card. The card lands to the right of
// ISS-002 (Phase 7c placement). We drift right + slightly down toward
// where the card's body will be.
const cardLocator = page.locator('[role="dialog"]').filter({ hasText: /KanbanColumn/i }).first();
const cardBox = await cardLocator.boundingBox();
if (!cardBox) throw new Error("no card box");
// Aim for the card's center + a touch below so the path crosses cool
// space rather than nicking the card edge.
const targetX = cardBox.x + cardBox.width / 2;
const targetY = cardBox.y + cardBox.height / 2;
// Use many steps so each frame moves only a few pixels — exercises the
// bridge across its full width.
await page.mouse.move(targetX, targetY, { steps: 60 });
await page.waitForTimeout(500);

// Beat 3 — click "Compare side-by-side"
await page.getByRole("button", { name: /compare side-by-side/i }).first().click();
// Compare enter: 240 ms + strip 140 ms delay + 220 ms fade
await page.waitForTimeout(800);

// Hold on the compare view briefly
await page.waitForTimeout(500);

await ctx.close();
await browser.close();

const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;

// Capture is ~5.4 s; trim head so we keep the meat (hover → bridge drift
// → click → compare landing).
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-sseof", "-4.0",
    "-i", src,
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "-an",
    FINAL,
  ]);
  p.stderr.on("data", () => {});
  p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
});

console.log(`wrote ${FINAL}`);

dropToDesktop("phase-10");
