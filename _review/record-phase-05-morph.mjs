/**
 * phase-05-morph.mov — 4 s capture starting from a settled-open card,
 * through the click-to-fix → wireframe morph → heatmap cool → card swap
 * → 1 s hold on the fixed state.
 *
 * Total visible window after `-sseof` trim ≈ 4.0 s:
 *   ~1.4 s pre-click (broken card visible, viewer absorbs the friction)
 *   ~0.7 s morph (wireframe + heatmap + card cross-fade in parallel)
 *   ~1.5 s hold on fixed rest state
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-morph`;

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
await page.waitForTimeout(1000);

// Open the card via the AI fly so the recording's first visible state is
// the broken card already settled — viewer doesn't see the chip click.
await page.getByRole("button", { name: "Worst issue right now" }).click();
await page.waitForTimeout(2700); // sequence + card enter + leader-in
await page.mouse.move(10, 10);

// Pre-click hold — let the broken card breathe
await page.waitForTimeout(1400);

// The hero click
await page.getByRole("button", { name: "Show me the fix →" }).click();

// Morph + card swap (~720 + 240 ms parallel)
await page.waitForTimeout(900);

// Hold on fixed state
await page.waitForTimeout(1500);

await ctx.close();
await browser.close();

const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;
const dst = `${OUT}/phase-05-morph.mov`;

// Trim window: 1.4 + 0.9 + 1.5 ≈ 3.8 s. Trim to last 4.0 s for breathing room.
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-sseof", "-4.0",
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
