/**
 * Debug — print bounding boxes of canvas card + key wireframe rows so the
 * percentage coords can be sanity-checked against viewport pixels.
 */
import { chromium } from "playwright";
const URL = "http://localhost:3344/";
const VIEW = { width: 1440, height: 900 };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(800);

// Optionally jump to Onboarding via env flag.
if (process.env.PAGE === "onboarding") {
  const tabs = page.locator('nav[aria-label="Pages"]');
  await tabs.getByRole("button", { name: "Onboarding", exact: true }).click();
  await page.waitForTimeout(500);
}

const data = await page.evaluate(() => {
  const out = {};
  // The CanvasStage outer wrapper sits inside a card with overflow visible;
  // the heatmap container is `position: absolute; inset: 32` on a div that
  // itself sits inside the canvas-card wrapper. Walk the DOM to find both.
  const canvas = document.querySelector("canvas");
  if (canvas) {
    const heatHost = canvas.parentElement?.parentElement; // div > div > canvas → host = div above heatmap-host
    if (heatHost) {
      const r = heatHost.getBoundingClientRect();
      out.heatmapHost = { x: r.left, y: r.top, w: r.width, h: r.height };
    }
  }
  // For Onboarding — capture progress dots, inputs, continue button
  const stepLabels = Array.from(document.querySelectorAll("span")).filter((s) =>
    ["Account", "Workspace", "Team", "Confirm"].includes(s.textContent?.trim() || ""),
  );
  out.steps = stepLabels.map((el) => {
    const r = el.getBoundingClientRect();
    return { label: el.textContent, x: r.left + r.width / 2, y: r.top, w: r.width };
  });
  const acmeInput = Array.from(document.querySelectorAll("span")).find(
    (s) => s.textContent?.trim() === "Acme Inc.",
  );
  if (acmeInput) {
    const r = acmeInput.parentElement.getBoundingClientRect();
    out.workspaceInput = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  const continueBtn = Array.from(document.querySelectorAll("div")).find(
    (s) => s.textContent?.trim() === "Continue →" && s.style?.fontWeight,
  );
  if (continueBtn) {
    const r = continueBtn.parentElement.getBoundingClientRect();
    out.continueBtn = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  // Filter row pills
  const filterEls = Array.from(document.querySelectorAll("span")).filter(
    (s) => ["All", "My tasks", "Mentions", "Recent"].includes(s.textContent || "")
  );
  out.filters = filterEls.map((el) => {
    const r = el.getBoundingClientRect();
    return { label: el.textContent, x: r.left, y: r.top, w: r.width, h: r.height };
  });
  // Specific cards by title
  const cardTitles = [
    "Refactor authentication flow",
    "Fix mobile nav overflow",
    "Update onboarding copy",
  ];
  out.cards = [];
  cardTitles.forEach((t) => {
    const titleEl = Array.from(document.querySelectorAll("div")).find(
      (d) => d.textContent?.trim() === t,
    );
    if (titleEl) {
      // walk up to the card wrapper (nearest div with relative position)
      let card = titleEl.parentElement;
      while (card && getComputedStyle(card).position !== "relative") card = card.parentElement;
      if (card) {
        const r = card.getBoundingClientRect();
        out.cards.push({ title: t, x: r.left, y: r.top, w: r.width, h: r.height });
      }
    }
  });
  // "Due Apr 28" pill location
  const dueLabels = Array.from(document.querySelectorAll("span")).filter((s) =>
    s.textContent?.startsWith("Due "),
  );
  out.dues = dueLabels.map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  // Column headers
  const colEls = Array.from(document.querySelectorAll("span")).filter((s) =>
    ["BACKLOG", "IN PROGRESS", "REVIEW", "DONE"].includes(s.textContent || ""),
  );
  out.columns = colEls.map((el) => {
    const r = el.getBoundingClientRect();
    return { label: el.textContent, x: r.left, y: r.top };
  });
  // Indicator dots
  const dots = Array.from(document.querySelectorAll("[data-zone-indicator-id]"));
  out.indicators = dots.map((el) => {
    const r = el.getBoundingClientRect();
    return {
      id: el.getAttribute("data-zone-indicator-id"),
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
    };
  });
  return out;
});

console.log(JSON.stringify(data, null, 2));

if (data.heatmapHost && data.indicators) {
  const h = data.heatmapHost;
  console.log("\nIndicator coords as canvas-relative percentages:");
  for (const ind of data.indicators) {
    const xPct = ((ind.cx - h.x) / h.w) * 100;
    const yPct = ((ind.cy - h.y) / h.h) * 100;
    console.log(`  ${ind.id}: x=${xPct.toFixed(1)}% y=${yPct.toFixed(1)}%`);
  }
  console.log("\nFilter pill coords:");
  for (const f of data.filters) {
    const xPct = ((f.x + f.w / 2 - h.x) / h.w) * 100;
    const yPct = ((f.y + f.h / 2 - h.y) / h.h) * 100;
    console.log(`  ${f.label.padEnd(10)} center: x=${xPct.toFixed(1)}% y=${yPct.toFixed(1)}%`);
  }
  console.log("\nColumn header coords:");
  for (const c of data.columns) {
    const xPct = ((c.x - h.x) / h.w) * 100;
    const yPct = ((c.y - h.y) / h.h) * 100;
    console.log(`  ${c.label.padEnd(11)} top: x=${xPct.toFixed(1)}% y=${yPct.toFixed(1)}%`);
  }
  if (data.steps?.length) {
    console.log("\nProgress step coords:");
    for (const s of data.steps) {
      const xPct = ((s.x - h.x) / h.w) * 100;
      const yPct = ((s.y - h.y) / h.h) * 100;
      console.log(`  ${s.label.padEnd(11)} x=${xPct.toFixed(1)}% y=${yPct.toFixed(1)}%`);
    }
  }
  if (data.cards?.length) {
    console.log("\nCard rect coords:");
    for (const c of data.cards) {
      const xPct = ((c.x - h.x) / h.w) * 100;
      const yPct = ((c.y - h.y) / h.h) * 100;
      const wPct = (c.w / h.w) * 100;
      const hPct = (c.h / h.h) * 100;
      console.log(`  "${c.title}" x=${xPct.toFixed(1)}% y=${yPct.toFixed(1)}% w=${wPct.toFixed(1)}% h=${hPct.toFixed(1)}%`);
    }
  }
  if (data.dues?.length) {
    console.log("\nDue date pill centers:");
    for (const d of data.dues) {
      const xPct = ((d.x - h.x) / h.w) * 100;
      const yPct = ((d.y - h.y) / h.h) * 100;
      console.log(`  "${d.text}" x=${xPct.toFixed(1)}% y=${yPct.toFixed(1)}%`);
    }
  }
  if (data.workspaceInput) {
    const w = data.workspaceInput;
    console.log(`\nWorkspace input center: x=${(((w.x - h.x) / h.w) * 100).toFixed(1)}% y=${(((w.y - h.y) / h.h) * 100).toFixed(1)}%`);
  }
  if (data.continueBtn) {
    const c = data.continueBtn;
    console.log(`Continue button center:  x=${(((c.x - h.x) / h.w) * 100).toFixed(1)}% y=${(((c.y - h.y) / h.h) * 100).toFixed(1)}%`);
  }
}

await ctx.close();
await browser.close();
