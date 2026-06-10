# Pulse working process

### TDD discipline
- TDD every `lib/` helper and hook: write failing test, verify it fails ("function not defined"), implement, pass, commit. One cycle per plan task.
- When a data field's meaning is a convention (axis direction, origin, units), export exactly one mapping function (e.g. `peakDayToHoursAgo` in `lib/scrubberMetrics.ts`) and route every consumer through it.
- Assert convention tests against the authoritative consumer (the HeatmapLayer canvas formula), not synthetic fixtures; fixtures that mirror the implementation's assumption pass on inverted axes.
- Encode reviewer repros as regression tests (e.g. peak 36h ago, playheads 0h/48h must read "resolved").

### Verification gates (before claiming done)
- `npx vitest run` all green; `npx tsc --noEmit` clean; `npm run build` clean. Production build is the canary; dev server hides strict-TS and SSR-prerender bugs indefinitely.
- `node _review/verify-em-dashes.mjs` must report 0 hits.
- Live Playwright check: a smoke script exercising every interactive surface runs BEFORE any artifact recording; axe-core on new interactive controls.
- Capture light AND dark stills and review them visually. Drive screenshot state via keyboard (assert `aria-valuenow`) so captures double as a11y smoke.
- Probe canvas pixels (`getImageData` alpha at zone center) instead of eyeballing heatmap changes.
- Pre-existing tsc errors: prove non-regression via `git stash` + tsc on the parent commit before dismissing.
- Tests-pass/build-clean does not catch semantic bugs; that is what adversarial review is for.

### Commits
- Style: `feat(N.x): summary` keyed to plan task numbers; group contiguous tasks per commit (`feat(2.1-2.5)`, `feat(instr-3)`); fixes as `fix(N.x)`.
- Commit only after build + tests pass. Tag rollback points around chunks (`pre-F1-foundation`, `instrument-upgrade-shipped`).

### Plan execution
- Plans live in `docs/superpowers/plans/` (date-prefixed). Ship one pass at a time; don't decorate; don't add unasked features.
- Every pass ends with a close-out task: vitest, tsc --noEmit, screenshot script (incl. dark + key states), em-dash check, Playwright + axe a11y check, commit.
- Capture/smoke/one-shot-data scripts are committed artifacts in `_review/`, never `/tmp` (the harness denies unverifiable /tmp scripts). Stills write to `/tmp/pulse-shots/`.
- Run `_review/` scripts from the repo root `pulse/`; relative paths break from the parent directory.
- `git log` is ground truth; chat specs are proposals. If a spec contradicts committed state, stop and ask; never silently overwrite shipped work.
- Record blessed deviations from plan text in learnings.md so future reviews don't re-flag them.

### Adversarial review
- Shape: 3 parallel reviewers (spec compliance, code quality, a11y/interaction), then 2 adversarial refuters per serious finding; fix only confirmed findings.
- Run it on any pass shipping semantic or interaction logic; it caught the window-shape and Esc-zombie-drag bugs that tests+build gates missed (7 confirmed, 0 false positives).
- A text readout describing a visualization must share its exact semantics: same axis, same origin, same envelope ("present" = visibly firing on canvas at that moment).

### Mock-data authoring
- Narrative coherence is mandatory: an issue with a ship-event marker must peak just before its fix and trend negative since (e.g. ISS-001 -34%); the Wins column lists exactly the shipped fixes.
- Never let a "fix shipped" marker contradict the issue's live copy ("failing 9.8k users today"); re-point ship events to issues whose data tells that story.
- `recentSpike` is authored content, not computed. Chained form `+23% → -51%`: second value is the post-fix projection; `parseRecentSpike` returns it so fixed issues rank low.
- Keep render math pure; hand-author narrative controls (`peakDayOffset`, ship-event `issueId`/`impact`) in JSON, data drives visuals.
- When the visual fights the content, shorten the content (short-form `recentSpike`, `topSegment`), don't compress the visual.
- When authoring percentage positions, measure live DOM via a Playwright `getBoundingClientRect` debug script; never estimate.
