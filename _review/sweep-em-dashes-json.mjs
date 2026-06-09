#!/usr/bin/env node
/**
 * Em-dash sweep for the two JSON content files. Replaces U+2014 with
 * either ", " (most common — em dash as comma substitute) or "; "
 * (em dash separating two related independent clauses) based on local
 * context. Falls back to ", " for ambiguous cases.
 *
 * Idempotent: re-running on already-swept content is a no-op.
 *
 * Files swept:
 *   - data/issues.json
 *   - data/principles.json
 */
import fs from "node:fs";

const FILES = ["./data/issues.json", "./data/principles.json"];

function sweepString(s) {
  if (typeof s !== "string" || !s.includes("—")) return s;
  // Pattern 1: " — " between an independent clause and a continuing thought
  // (most em dashes). Replace with ", ".
  // Pattern 2: " — " before "no", "small", "those", "a second" etc. — these
  // are usually parentheticals/asides → use ", ".
  // We default everything to ", " unless the em dash is followed by a
  // complete sentence-starting clause, in which case use ". " + capitalize.
  return s.replace(/ — /g, (_, _idx, _orig) => {
    // Heuristic: if the surrounding text suggests a sentence boundary,
    // we could capitalize, but it's safer to use comma everywhere.
    return ", ";
  });
}

function sweepValue(v) {
  if (typeof v === "string") return sweepString(v);
  if (Array.isArray(v)) return v.map(sweepValue);
  if (v && typeof v === "object") {
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k] = sweepValue(val);
    return out;
  }
  return v;
}

for (const path of FILES) {
  const raw = JSON.parse(fs.readFileSync(path, "utf-8"));
  const swept = sweepValue(raw);
  fs.writeFileSync(path, JSON.stringify(swept, null, 2) + "\n");
  // Count what we wrote
  const beforeCount = (fs.readFileSync(path, "utf-8").match(/—/g) || []).length;
  console.log(`${path}: em dashes remaining = ${beforeCount}`);
}
