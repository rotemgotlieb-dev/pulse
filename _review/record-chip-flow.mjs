/**
 * phase-04-chip-flow.mov — the hero recording.
 *
 * Framing (per the capture-notes brief):
 *   ~1.5 s idle on default canvas (heartbeat breathes)
 *   click chip 1 ("Worst issue right now")
 *   full sequence plays through to card resting open (~2.0 s)
 *   ~1.0 s hold on the open card
 * Total visible: ≈ 4.5 s. Trim with -sseof to drop the page-load tail.
 */
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { spawn } from "node:child_process";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const TMP = `${OUT}/_video-tmp-chip-flow-b`;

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
await page.waitForTimeout(1200); // let fonts + first heartbeat frame settle

// ── Idle hero opener ───────────────────────────────────────────────────
await page.waitForTimeout(1500);

// ── Trigger the sequence ───────────────────────────────────────────────
const chip = page.getByRole("button", { name: "Worst issue right now" });
await chip.click();
// Move mouse out of the chip area so it doesn't show a hover state on top
// of the chip after the AI sequence finishes — keeps the closing frame clean.
await page.mouse.move(200, 50);

// AI sequence 1.78 s + card enter 240 ms + leader-in delay 240 ms +
// leader draw 280 ms + buffer = ≈ 2.65 s
await page.waitForTimeout(2700);

// ── Hold on the open card with leader visible ──────────────────────────
await page.waitForTimeout(1000);

await ctx.close();
await browser.close();

const files = (await readdir(TMP)).filter((f) => f.endsWith(".webm"));
if (files.length === 0) {
  console.error("no webm produced");
  process.exit(1);
}
const src = `${TMP}/${files[0]}`;
const dst = `${OUT}/phase-04b-chip-flow.mov`;

// Trim to the visible window: 1.5 s idle + ≈ 2.7 s sequence + 1 s hold ≈ 5.2 s.
await new Promise((resolve, reject) => {
  const p = spawn("ffmpeg", [
    "-y",
    "-sseof", "-5.4",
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
