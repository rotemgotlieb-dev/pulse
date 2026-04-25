/**
 * phase-03-scrub.mov — 8-second slow drag of the scrubber from rightmost
 * (today/now) to leftmost (7 days ago), then a brief tail to capture the
 * release-snap and intensity ease-back.
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-scrub`;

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
await page.waitForTimeout(800); // settle fonts + heatmap

// Find the strip wrapper and the handle.
const handle = page.locator('[role="slider"]');
const strip = handle.locator("xpath=ancestor::div[contains(@style,'border-radius') and contains(@style,'72px')][1]");
// Fallback: just compute from the handle's parent's parent (the inner pointer-track div)
const handleBox = await handle.boundingBox();
if (!handleBox) throw new Error("handle bbox missing");
const handleY = handleBox.y + handleBox.height / 2;
const startX = handleBox.x + handleBox.width / 2;

// The track has 28px padding inside the 72px strip. The strip spans the
// canvas card width. Read the strip's left+width directly from the slider's
// pointer-handler ancestor.
const trackInfo = await page.evaluate(() => {
  const h = document.querySelector('[role="slider"]');
  if (!h) return null;
  const inner = h.parentElement;
  const r = inner && inner.getBoundingClientRect();
  if (!r) return null;
  return { left: r.left, right: r.right };
});
if (!trackInfo) throw new Error("track info missing");

const PADDING = 28;
const endX = trackInfo.left + PADDING + 1;

// Move to handle, press, then linearly drag to leftmost over 8 seconds.
await page.mouse.move(startX, handleY);
await page.mouse.down();

const totalMs = 8000;
const steps = 240; // ~30 mouse events / sec; smoother than 25-fps capture
const stepMs = totalMs / steps;
for (let i = 1; i <= steps; i++) {
  const t = i / steps;
  const x = startX + (endX - startX) * t;
  await page.mouse.move(x, handleY);
  await page.waitForTimeout(stepMs);
}

await page.mouse.up();

// Tail — capture the release-snap caption fade and intensity settle.
await page.waitForTimeout(700);

await ctx.close();
await browser.close();

// Find the .webm Playwright produced and convert to .mov.
const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;
const dst = `${OUT}/phase-03-scrub.mov`;

// Trim to roughly the drag window (last 8.7 s: 8 s drag + ~0.7 s tail).
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-sseof", "-8.7",
    "-i", src,
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "-an",
    dst,
  ]);
  p.stderr.on("data", () => {});
  p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
});

console.log(`wrote ${dst}`);
