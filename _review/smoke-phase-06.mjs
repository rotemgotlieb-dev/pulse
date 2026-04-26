import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
await page.goto("http://localhost:3344/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);

// 1) page tabs are 5 not 6 (no Team Members)
const tabCount = await page.getByLabel("Pages").getByRole("button").count();
console.log(`page tabs: ${tabCount} (expected 5)`);

// 2) all 5 wireframes have hit-targets when active
for (const name of ["Task Board", "Onboarding", "Settings", "Dashboard", "Project View"]) {
  await page.getByLabel("Pages").getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(700);
  const targets = await page.locator("[data-zone-id]").count();
  console.log(`${name}: ${targets} hit-targets`);
}

// 3) hover the ProgressStepper zone on Onboarding (top of canvas, no overlap)
//    → diagnosis card opens
await page.getByLabel("Pages").getByRole("button", { name: "Onboarding", exact: true }).click();
await page.waitForTimeout(500);
await page.locator('[data-zone-id="ISS-012"]').hover();
await page.waitForTimeout(400);
const dialogs = await page.getByRole("dialog").count();
console.log(`onboarding dialog after hover: ${dialogs} (expected 1)`);
await page.mouse.move(10, 10);
await page.waitForTimeout(300);

// 4) chip-1 still flies on Task Board
await page.getByLabel("Pages").getByRole("button", { name: "Task Board", exact: true }).click();
await page.waitForTimeout(500);
await page.getByRole("button", { name: "Worst issue right now" }).click();
await page.waitForTimeout(2700); // new sequence is ~2 s + card enter + leader-in
const taskDialogs = await page.getByRole("dialog").count();
console.log(`task board dialog after chip-1 fly: ${taskDialogs} (expected 1)`);

// 5) sidebar tooltip appears on hover
await page.mouse.move(10, 10);
await page.waitForTimeout(200);
await page.getByRole("button", { name: "Components" }).hover();
await page.waitForTimeout(280);
const tooltip = await page.locator("[role=tooltip]").filter({ hasText: "Components" }).first();
const visible = await tooltip.isVisible();
console.log(`components tooltip visible: ${visible}`);

await ctx.close();
await browser.close();
if (errors.length) { console.error("ERRORS:"); for (const e of errors) console.error(" -", e); process.exit(1); }
console.log("clean");
