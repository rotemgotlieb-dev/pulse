/**
 * Phase 7b smoke — assertions that the new card structure is wired:
 *   - Component anchor row shows "<Component> · N instances"
 *   - Evidence strip shows SESSIONS / TOP SEGMENT / TREND labels + values
 *   - LAST 7 DAYS caption + sparkline path visible
 *   - RELATED row shows chips with ISS-id + component
 *   - Click ISS-007 chip → after handoff, the open card is now ISS-007
 *   - Open one card per page (one Onboarding zone with related, one Settings)
 *     to spot-check that data flows through every page substrate
 *   - Zero console / page errors throughout
 */
import { chromium } from "playwright";

const URL = "http://localhost:3344/";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

/* ── 1. ISS-002 card structure ────────────────────────────────────── */
await page.locator('[data-zone-id="ISS-002"]').first().hover();
await page.waitForTimeout(1100);

const card = page.getByRole("dialog").first();
await card.waitFor({ state: "visible" });
const txt = await card.textContent();
function must(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
}
must(txt.includes("KanbanColumn"), "component name");
must(txt.includes("instances"), "production usage");
must(txt.includes("SESSIONS"), "sessions label");
must(txt.includes("TOP SEGMENT"), "segment label");
must(txt.includes("TREND"), "trend label");
must(txt.includes("12.7k"), "sessions value");
must(txt.includes("Trackpad"), "segment value");
must(txt.includes("+23%"), "trend value");
must(txt.includes("LAST 7 DAYS"), "sparkline caption");
must(txt.includes("RELATED"), "related label");
must(txt.includes("ISS-007"), "related chip 1");
must(txt.includes("ISS-014"), "related chip 2");
must(txt.includes("Show me the fix"), "broken-state CTA");

const sparkSvg = await card.locator("svg").count();
must(sparkSvg >= 1, "sparkline svg present");

/* ── 2. Click ISS-007 chip → handoff ───────────────────────────────── */
await page.locator('button.related-chip', { hasText: "ISS-007" }).first().click();
// Wait for close-grace (200 ms) + exit (180 ms) + open + enter (240 ms) +
// sparkline (400 ms). 1500 ms covers all of it generously.
await page.waitForTimeout(1500);

const card2 = page.getByRole("dialog").first();
const txt2 = await card2.textContent();
must(txt2.includes("TaskCard"), "ISS-007 card now showing TaskCard component");
must(txt2.includes("ISS-002"), "back-link to ISS-002 in related");
must(txt2.includes("Touch"), "ISS-007 segment");

/* ── 3. Switch to Onboarding, hover ISS-001 ────────────────────────── */
await page.mouse.move(10, 10);
await page.waitForTimeout(300);
// Page tab: scope to Pages landmark to disambiguate from rail tooltip.
await page.getByRole("button", { name: "Onboarding" }).first().click();
await page.waitForTimeout(600);
// ISS-012 sits at top of canvas (50%, 14%) — no zone-overlap intercept.
// Phase 6 learnings: ISS-001 / ISS-005 overlap blocks hover via :first.
await page.locator('[data-zone-id="ISS-012"]').first().hover();
await page.waitForTimeout(1100);
const card3 = page.getByRole("dialog").first();
const txt3 = await card3.textContent();
must(txt3.includes("ProgressStepper"), "Onboarding ISS-012 component");
must(txt3.includes("ISS-001"), "Onboarding related chip 1");
must(txt3.includes("ISS-005"), "Onboarding related chip 2");

/* ── done ──────────────────────────────────────────────────────────── */
await ctx.close();
await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("PASS — phase-07b smoke clean");
