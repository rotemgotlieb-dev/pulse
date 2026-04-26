/**
 * drop-to-desktop — shared helper for capture scripts.
 *
 * Every shoot-* / record-* script ends with a call to dropToDesktop("phase-XX")
 * which zips every `_review/phase-XX-*` artifact and copies the zip to
 * ~/Desktop/Pulse-Reviews/phase-XX-review.zip. The user can grab artifacts
 * from the desktop drop folder without navigating into the project tree.
 *
 * Convention: scripts MUST name their output files with the `phase-XX-`
 * prefix (e.g. phase-07b-card-broken.png). The prefix is the only argument
 * this helper takes — globbing any matching file in `_review/`.
 *
 * The repo copies in `_review/` are still kept (per existing pattern) — the
 * desktop drop is purely a convenience handoff.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const REVIEW_DIR = "/Users/rotemgotlieb/Desktop/Pulse/pulse/_review";
const DROP_DIR = join(homedir(), "Desktop", "Pulse-Reviews");

/**
 * Zip every `_review/<prefix>-*` (png + mov) and copy to the desktop drop
 * folder as `<prefix>-review.zip`. Overwrites any existing zip with the
 * same name so re-runs are idempotent. Logs the resulting path.
 *
 * @param {string} prefix e.g. "phase-07b"
 */
export function dropToDesktop(prefix) {
  if (!existsSync(DROP_DIR)) mkdirSync(DROP_DIR, { recursive: true });

  const files = readdirSync(REVIEW_DIR)
    .filter((f) => f.startsWith(`${prefix}-`))
    .filter((f) => /\.(png|mov|jpg|webm)$/i.test(f));

  if (files.length === 0) {
    console.warn(`[drop] no ${prefix}-* artifacts in ${REVIEW_DIR} — nothing to zip`);
    return null;
  }

  const zipPath = join(DROP_DIR, `${prefix}-review.zip`);
  if (existsSync(zipPath)) rmSync(zipPath);

  const fileArgs = files.map((f) => `"${join(REVIEW_DIR, f)}"`).join(" ");
  // -j strips paths so the zip is flat, -q is quiet.
  execSync(`zip -j -q "${zipPath}" ${fileArgs}`, { stdio: "inherit" });

  console.log("");
  console.log(`▸ ${files.length} artifact(s) dropped to:`);
  console.log(`  ${zipPath}`);
  console.log("");
  return zipPath;
}
