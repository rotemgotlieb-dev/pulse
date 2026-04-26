/**
 * Case-study hero video runner — Phase 12 recapture pass.
 *
 * Records all 7 hero .mov files in sequence at 1600×1000, deviceScaleFactor 2.
 * Each scene runs in its own Playwright context (one .webm per context),
 * then ffmpeg trims pre-roll + transcodes to libx264 .mov for editing.
 *
 * Why one runner instead of 7 scripts: shared browser launch, deterministic
 * ordering, and a single point to tweak viewport/dpr. The scenes themselves
 * are kept as plain async functions for readability — each owns its own
 * narrative arc and timing budget.
 *
 * Outputs (all under _review/):
 *   hero-01-canvas-tour.mov     12 s — home tour: hover, scrub, layer swap
 *   hero-02-ai-fly.mov          8 s  — chip → cursor fly → diagnosis
 *   hero-03-morph.mov           8 s  — card → Apply fix → wireframe morph
 *   hero-04-compare.mov         10 s — card → Compare → drag scrubber → exit
 *   hero-05-deep-dive.mov       14 s — home → Show me fix → scroll narrative
 *   hero-06-scan.mov            12 s — /scan → Scan now → results → view report
 *   hero-07-drawers.mov         10 s — Components → scroll → close → Brief
 */
import { chromium } from "playwright";
import { mkdir, readdir, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const URL = "http://localhost:3344";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const VIEW = { width: 1600, height: 1000 };

const ffmpeg = (src, dst, ssSec) =>
  new Promise((resolve, reject) => {
    const args = ["-y"];
    if (ssSec > 0) args.push("-ss", String(ssSec));
    args.push(
      "-i", src,
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      "-an",
      dst,
    );
    const p = spawn("ffmpeg", args);
    p.stderr.on("data", () => {});
    p.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`)),
    );
  });

async function record(name, trimSec, scene) {
  console.log(`▸ recording ${name}.mov`);
  const tmp = `${OUT}/_video-tmp-${name}`;
  if (existsSync(tmp)) await rm(tmp, { recursive: true, force: true });
  await mkdir(tmp, { recursive: true });

  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 2,
    recordVideo: { dir: tmp, size: VIEW },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });

  await scene(page);

  await ctx.close();
  await browser.close();

  if (errors.length) {
    console.error(`  errors during ${name}:`);
    for (const e of errors) console.error("   -", e);
  }

  const files = (await readdir(tmp)).filter((f) => f.endsWith(".webm"));
  if (!files.length) throw new Error(`${name}: no webm produced`);
  await ffmpeg(`${tmp}/${files[0]}`, `${OUT}/${name}.mov`, trimSec);
  await rm(tmp, { recursive: true, force: true });
  console.log(`  ✓ ${name}.mov`);
}

/* ─────────────────────────────────────────────────────────────────────── */

const pageTabs = (page) => page.locator('nav[aria-label="Pages"]');
const layerToggle = (page) =>
  page.getByRole("radiogroup", { name: /heatmap layer/i });
const railNav = (page) => page.locator("aside nav");

/** Pin a hot-zone above its overlapping siblings so synthetic hovers
 *  don't fall into a neighboring zone (ISS-002 + ISS-007 overlap on
 *  Task Board). */
const pinZone = (page, id) =>
  page.evaluate((zid) => {
    const btn = document.querySelector(`button[data-zone-id="${zid}"]`);
    if (btn) (btn).style.zIndex = "9999";
  }, id);

/* ─────────────────────────────────────────────────────────────────────── */
/* Scenes                                                                  */
/* ─────────────────────────────────────────────────────────────────────── */

async function scene01CanvasTour(page) {
  await page.goto(`${URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  // Park cursor outside canvas
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(800);

  // Hover ISS-002
  await pinZone(page, "ISS-002");
  const zone = page.locator('button[data-zone-id="ISS-002"]').first();
  const box = await zone.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 30,
    });
  }
  await page.waitForTimeout(1500);

  // Drag scrubber across the week (right → left → middle)
  const slider = page.getByRole("slider", { name: /timeline scrubber/i });
  const sBox = await slider.boundingBox();
  if (sBox) {
    const cy = sBox.y + sBox.height / 2;
    // From near right to near left
    await page.mouse.move(sBox.x + sBox.width - 8, cy);
    await page.mouse.down();
    await page.mouse.move(sBox.x + sBox.width * 0.18, cy, { steps: 80 });
    await page.waitForTimeout(300);
    await page.mouse.move(sBox.x + sBox.width * 0.6, cy, { steps: 50 });
    await page.mouse.up();
  }
  await page.waitForTimeout(700);

  // Switch to Rage Clicks
  await layerToggle(page).getByRole("radio", { name: "Rage Clicks" }).click();
  await page.waitForTimeout(1200);

  // Switch back to Friction
  await layerToggle(page).getByRole("radio", { name: "Friction" }).click();
  await page.waitForTimeout(1200);
}

async function scene02AIFly(page) {
  await page.goto(`${URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(500);

  // Click the date-picker chip
  const chip = page.getByRole("button", {
    name: /show me the fix for the date picker/i,
  });
  await chip.scrollIntoViewIfNeeded();
  await chip.click();
  // AI fly choreography ≈ 2.4 s + card enter; let it land + linger
  await page.waitForTimeout(4500);
}

async function scene03Morph(page) {
  await page.goto(`${URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(400);

  await pinZone(page, "ISS-002");
  const zone = page.locator('button[data-zone-id="ISS-002"]').first();
  const box = await zone.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 24,
    });
  }
  await page.waitForTimeout(800);

  const apply = page.getByRole("button", { name: /apply fix here/i }).first();
  await apply.click();
  // Morph 720 ms + heatmap cool 720 ms + card swap 240 ms
  await page.waitForTimeout(1800);
  // Linger on the projected-evidence card for emphasis
  await page.waitForTimeout(2400);
}

async function scene04Compare(page) {
  await page.goto(`${URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(400);

  await pinZone(page, "ISS-002");
  const zone = page.locator('button[data-zone-id="ISS-002"]').first();
  const box = await zone.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 18,
    });
  }
  await page.waitForTimeout(700);

  const compare = page
    .getByRole("button", { name: /compare side-by-side/i })
    .first();
  await compare.click();
  // Compare enter 240 ms
  await page.waitForTimeout(900);

  // Drag the compare scrubber right → left → near middle
  const slider = page.getByRole("slider", { name: /timeline scrubber/i }).first();
  const sBox = await slider.boundingBox();
  if (sBox) {
    const cy = sBox.y + sBox.height / 2;
    await page.mouse.move(sBox.x + sBox.width - 24, cy);
    await page.mouse.down();
    await page.mouse.move(sBox.x + sBox.width * 0.2, cy, { steps: 80 });
    await page.waitForTimeout(220);
    await page.mouse.move(sBox.x + sBox.width * 0.55, cy, { steps: 40 });
    await page.mouse.up();
  }
  await page.waitForTimeout(900);

  // Exit compare via Esc
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
}

async function scene05DeepDive(page) {
  await page.goto(`${URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(400);

  await pinZone(page, "ISS-002");
  const zone = page.locator('button[data-zone-id="ISS-002"]').first();
  const box = await zone.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 20,
    });
  }
  await page.waitForTimeout(700);

  // Scope to the diagnosis card's CTA — the prompt-bar chip "Show me the
  // fix for the date picker" also matches a loose /show me the fix/ regex,
  // and being a render order earlier wins .first().
  const showFix = page
    .getByRole("button", { name: /^show me the fix →$/i })
    .first();
  await showFix.click();
  // Wait for the deep-dive route to actually load — Show-me-the-fix
  // routes via Next.js useRouter, so we wait on the URL change rather
  // than just `networkidle` (which fires before the new page settles).
  await page.waitForURL(/\/issues\/ISS-002/);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(900);

  // Scroll past hero metrics + diagnosis. Use instant so the locator
  // wait below isn't racing the smooth-scroll easing curve.
  await page.evaluate(() =>
    window.scrollTo({ top: 980, behavior: "instant" }),
  );
  await page.waitForTimeout(1300);

  // Click View implementation on first recommendation. Locator's click
  // already scrolls into view if needed.
  const viewImpl = page
    .getByRole("button", { name: /view implementation/i })
    .first();
  await viewImpl.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await viewImpl.click();
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollBy({ top: 360, behavior: "instant" }));
  await page.waitForTimeout(1500);

  // Scroll further to WCAG + Sessions
  await page.evaluate(() =>
    window.scrollTo({ top: 2400, behavior: "instant" }),
  );
  await page.waitForTimeout(2200);
  // Linger
  await page.waitForTimeout(1200);
}

async function scene06Scan(page) {
  await page.goto(`${URL}/scan`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(700);

  const scan = page.getByRole("button", { name: /scan now/i });
  await scan.click();
  // Full sequence: 4 × 1200 ms stages + 320 ms results enter = 5.12 s
  await page.waitForTimeout(5400);

  // Linger on results, then click View full report (don't actually wait
  // for the home page to fully render — the case study editor will cut
  // before the next surface).
  await page.waitForTimeout(2400);
  const view = page.getByRole("button", { name: /view full report/i });
  if (await view.count()) {
    await view.click();
    await page.waitForTimeout(1500);
  }
}

async function scene07Drawers(page) {
  await page.goto(`${URL}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  await page.mouse.move(VIEW.width - 12, 12);
  await page.waitForTimeout(400);

  // Open Components
  await railNav(page).getByRole("button", { name: "Components", exact: true }).click();
  await page.waitForTimeout(540);

  // Scroll the drawer body
  await page.evaluate(() => {
    const drawer = document.querySelector('[role="dialog"]');
    if (drawer) {
      const scrollable = drawer.querySelector('[data-drawer-body]') || drawer;
      scrollable.scrollTo({ top: 280, behavior: "smooth" });
    }
  });
  await page.waitForTimeout(1500);

  // Close
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  // Open Brief
  await railNav(page).getByRole("button", { name: "Brief", exact: true }).click();
  await page.waitForTimeout(540);

  // Scroll the brief
  await page.evaluate(() => {
    const drawer = document.querySelector('[role="dialog"]');
    if (drawer) {
      const scrollable = drawer.querySelector('[data-drawer-body]') || drawer;
      scrollable.scrollTo({ top: 320, behavior: "smooth" });
    }
  });
  await page.waitForTimeout(1500);

  // Close
  await page.keyboard.press("Escape");
  await page.waitForTimeout(700);
}

/* ─────────────────────────────────────────────────────────────────────── */
/* Run                                                                     */
/* ─────────────────────────────────────────────────────────────────────── */

const SCENES = [
  { name: "hero-01-canvas-tour", trim: 0.6, scene: scene01CanvasTour },
  { name: "hero-02-ai-fly",      trim: 0.6, scene: scene02AIFly },
  { name: "hero-03-morph",       trim: 0.6, scene: scene03Morph },
  { name: "hero-04-compare",     trim: 0.6, scene: scene04Compare },
  { name: "hero-05-deep-dive",   trim: 0.6, scene: scene05DeepDive },
  { name: "hero-06-scan",        trim: 0.6, scene: scene06Scan },
  { name: "hero-07-drawers",     trim: 0.6, scene: scene07Drawers },
];

const wantedNames = process.argv.slice(2);
const toRun = wantedNames.length
  ? SCENES.filter((s) => wantedNames.includes(s.name))
  : SCENES;

for (const s of toRun) {
  await record(s.name, s.trim, s.scene);
}

console.log(`\ncomplete — ${toRun.length} hero(s) recorded`);
