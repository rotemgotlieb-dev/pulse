# Pulse

UX-instrument product (Next 16 / React 19 / TS 5 / Tailwind v4). Portfolio
flagship for founding-designer applications — every surface is judged as
design evidence. Personas: product designer (needs today's worst issue +
evidence to win PM arguments) and design director (better or worse this
week?). Mock data tells ONE coherent story; honest interactivity is a hard
rule (nothing fake, no Coming Soon).

## Commands
- Dev: `npm run dev -- -p 3100` (port 3000 may be held by Ghost; verify scripts use :3100)
- Gates before "done": `npx vitest run` · `npx tsc --noEmit` · `npm run build` · `node _review/verify-em-dashes.mjs` · live Playwright check (webapp-testing skill)
- ESLint local install is broken (`cli.execute` error) — tsc + vitest are the gates; don't chase it.
- Captures: scripts in `_review/shoot-*.mjs`, stills to `/tmp/pulse-shots`.

## Hard rules (one-liners)
- No em dashes (U+2014) in user-facing strings; banned words: leverage, ensure, passionate, seamless, intuitive, robust, holistic.
- Every animation gated on prefers-reduced-motion; entrance-only, never ambient.
- TDD for every lib/ helper. Min hit target 24px. Severity = shape + color.
- Preserve working homegrown systems (Toast, Drawer, theme script, radiogroups); libraries for net-new only.
- Time math goes through `peakDayToHoursAgo()` / exported constants in lib/scrubberMetrics — never re-derive conventions locally.

## Trigger index (read on demand, not at session start)
| Before... | Read |
|---|---|
| Planning, committing, claiming done, authoring mock data | .claude/rules/process.md |
| Touching tests, hooks, pointer/keyboard code, storage, hydration | .claude/rules/react-pitfalls.md |
| Any UI/visual/copy/motion/a11y work | .claude/rules/design.md |
| Scrubber, compare mode, heatmap, time model, delta badges | .claude/rules/instrument.md |
| Pre-commit / pre-review ONLY | .claude/immune.md |
| Hunting a historical detail | docs/archive/learnings-full-2026-06-10.md (cold storage) |

## Token economy (standing)
- Thorough reasoning, terse output. No preamble/restatement/closing fluff.
- Don't re-read unchanged files; no open-ended grep/glob; tail all command output.
- Screenshots element-scoped, ≤5 per verify cycle.
- Research → background workflow; builds/fixes → manual. Lookup subagents → haiku.
- Minimal thinking on mechanical tasks. Suggest /clear at task boundaries.
- On compaction: keep file paths, active plan, error trace; drop raw output + dead paths.
- Memory: this file stays ≤150 lines and STABLE mid-session; lessons append ≤10 lines
  to the matching rules/ file; failures one line to immune.md; no session narratives.
