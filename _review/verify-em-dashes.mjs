#!/usr/bin/env node
/**
 * Em-dash audit per spec § Em-dash sweep + working-principles.md.
 * Walks git-tracked source files, flags U+2014 in user-facing strings.
 *
 * Handles:
 *   - // single-line comments
 *   - /* ... *​/ multi-line C-style comments (CSS/TS/JS) tracked across lines
 *   - {/* ... *​/} JSX comments
 *   - Skips: docs/, learnings.md, CLAUDE_pulse.md, __tests__/, _review/,
 *     node_modules, .next, portfolio-assets, phase-*, _pre_rebuild_backup
 *
 * Exits 1 with file:line report if any user-facing em dash remains.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const SKIP_PATH = /(?:^|\/)(?:node_modules|\.next|_review|_pre_rebuild_backup|\.git|portfolio-assets|phase-\d|docs|__tests__|\.cursor)\//;
const SKIP_FILE = /(?:^|\/)(?:learnings\.md|CLAUDE_pulse\.md|README\.md)$/;
const ALLOW = /\.(tsx?|jsx?|json|css|html)$/;

const files = execSync("git ls-files", { encoding: "utf8" })
  .split("\n")
  .filter(
    (p) => p && !SKIP_PATH.test(p) && !SKIP_FILE.test(p) && ALLOW.test(p),
  );

let total = 0;
const report = [];

for (const path of files) {
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch {
    continue;
  }
  const lines = raw.split("\n");
  let inBlockComment = false; // tracks /* ... */ across lines
  lines.forEach((line, i) => {
    // Tracker: update inBlockComment for this line's transitions
    let working = line;
    let displayLine = line;
    // Strip line-internal // and /* */ for em-dash detection
    let stripped = "";
    let idx = 0;
    while (idx < working.length) {
      if (inBlockComment) {
        const close = working.indexOf("*/", idx);
        if (close === -1) {
          inBlockComment = true;
          idx = working.length;
        } else {
          inBlockComment = false;
          idx = close + 2;
        }
      } else {
        const openBlock = working.indexOf("/*", idx);
        const openLine = working.indexOf("//", idx);
        const next =
          openBlock === -1
            ? openLine
            : openLine === -1
              ? openBlock
              : Math.min(openBlock, openLine);
        if (next === -1) {
          stripped += working.slice(idx);
          break;
        }
        stripped += working.slice(idx, next);
        if (next === openLine && (openBlock === -1 || openLine < openBlock)) {
          // rest of line is a // comment
          break;
        } else {
          // block comment open
          inBlockComment = true;
          idx = next + 2;
        }
      }
    }
    if (!stripped.includes("—")) return;
    total++;
    report.push({ path, line: i + 1, content: displayLine.trim() });
  });
}

if (total === 0) {
  console.log("✓ Em-dash audit passed: 0 U+2014 in user-facing strings.");
  process.exit(0);
}

console.log(`✗ Em-dash audit found ${total} occurrence(s):\n`);
for (const r of report) {
  console.log(`  ${r.path}:${r.line}`);
  console.log(`    ${r.content}\n`);
}
process.exit(1);
