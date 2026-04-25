import { chromium } from "playwright";

const URL = "http://localhost:3344/";
const OUT = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";

const PREFIX = process.env.SHOT_PREFIX || "phase-02";
const widths = [
  { w: 1440, h: 900,  file: `${PREFIX}-1440.png` },
  { w: 1680, h: 1000, file: `${PREFIX}-1680.png` },
];

const browser = await chromium.launch();
const errors = [];

for (const { w, h, file } of widths) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror@${w}: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console@${w}: ${msg.text()}`);
  });
  await page.goto(URL, { waitUntil: "networkidle" });
  // give fonts a tick to settle
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
  await ctx.close();
  console.log(`shot ${file} @ ${w}x${h}`);
}

await browser.close();

if (errors.length) {
  console.error("ERRORS:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("clean — no console or page errors");
