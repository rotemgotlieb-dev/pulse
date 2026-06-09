#!/usr/bin/env node
/**
 * Idempotent script that adds:
 *   1. `fix: { tier: "rich" | "simple" }` to every issue
 *   2. `projectedEvidence` to every tier-simple issue
 *
 * Per spec locks B3 + B5.
 *
 * Rich tier: ISS-001, ISS-002, ISS-010, ISS-011 (the four issues with
 * built morph data per spec § Honesty Caveats).
 */
import fs from "node:fs";

const PATH = "./data/issues.json";
const RICH = new Set(["ISS-001", "ISS-002", "ISS-010", "ISS-011"]);

const raw = JSON.parse(fs.readFileSync(PATH, "utf-8"));

let fixAdded = 0;
let projectedAdded = 0;

function projectSpike(original) {
  // "+12%" → "+12% → -6%"  (mirror sign, halve magnitude)
  const m = original.match(/([+\-−])(\d+(?:\.\d+)?)%/);
  if (!m) return original;
  const sign = m[1] === "+" ? "+" : "-";
  const mag = parseFloat(m[2]);
  const projectedSign = sign === "+" ? "-" : "+";
  const projectedMag = Math.round(mag / 2);
  return `${sign}${mag}% → ${projectedSign}${projectedMag}%`;
}

function projectSessions(sessionsStr) {
  if (typeof sessionsStr !== "string") return sessionsStr;
  const n = parseInt(sessionsStr.replace(/[^\d]/g, ""), 10);
  if (Number.isNaN(n)) return sessionsStr;
  return Math.round(n / 2).toLocaleString();
}

const updated = raw.map((issue) => {
  let next = issue;

  // (1) fix.tier
  if (!next.fix) {
    fixAdded += 1;
    next = {
      ...next,
      fix: { tier: RICH.has(next.id) ? "rich" : "simple" },
    };
  }

  // (2) projectedEvidence on tier-simple issues only
  if (next.fix?.tier === "simple" && !next.projectedEvidence) {
    projectedAdded += 1;
    next = {
      ...next,
      projectedEvidence: {
        recentSpike: projectSpike(next.evidence?.recentSpike ?? ""),
        affectedSessions: projectSessions(next.evidence?.affectedSessions ?? "0"),
        topSegment: next.evidence?.topSegment ?? "all",
      },
    };
  }

  return next;
});

fs.writeFileSync(PATH, JSON.stringify(updated, null, 2) + "\n");

console.log(`Updated ${updated.length} issues.`);
console.log(`  fix.tier added: ${fixAdded}`);
console.log(`  projectedEvidence added: ${projectedAdded}`);
console.log(`  rich: ${updated.filter((i) => i.fix?.tier === "rich").length}`);
console.log(`  simple: ${updated.filter((i) => i.fix?.tier === "simple").length}`);
