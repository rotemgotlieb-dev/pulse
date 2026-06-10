# Pulse — Session Log

This file is the running session log required by the **Living Observatory** contract in `~/Desktop/Pulse/CLAUDE_pulse.md` (see "THE LEARNINGS.MD CONTRACT" section).

**Read at session start.** Append at session end using the template below.

The point of this file is to prevent re-debugging the same bug, re-trying a dead-end approach, or re-discovering a constraint that was already paid for in a prior session. Past attempts and lessons compound here so the next session starts ahead, not from zero.

---

## Session entry template

```markdown
## Session YYYY-MM-DD — [one-line description]

### What was attempted
- [changes made this session]

### What worked
- [things that succeeded]

### What broke
- [things that failed and why]

### Lessons for next session
- [specific takeaways]

### Files modified
- [list of files touched]
```

---

## Session 2026-04-24 — Foundation pass: Living Observatory shell

### What was attempted
- Wiped legacy `app/` routes (brief, components, components-health, issues, page.tsx) and the entire `components/` directory.
- Removed `recharts`. Added the new `motion` package; left `framer-motion` installed per spec.
- Rewrote `app/globals.css` with the full token system from `CLAUDE_pulse.md`: paper/cream/warm-gray surfaces, ink/graphite/slate text, friction LUT, severity scale, accent (`#F07856`), 4px-base spacing, 8/14/20px radii, warm shadows, Apple SF ease, and a `paper-rise` mount keyframe.
- Rewrote `app/layout.tsx` with three Google Fonts via `next/font`: Geist (`--font-geist`), Instrument Serif normal+italic (`--font-serif`), JetBrains Mono (`--font-mono`). Document title set to "Pulse — Living UX Observatory".
- Built `app/page.tsx` as a single client component with: 64px left rail (Pulse wordmark + 3 inert Lucide icons), top prompt bar with italic-serif placeholder + 3 hover-lift chips, 6 page tabs with React state (Task Board default), 16:10 cream canvas card with serif-italic "{ActivePage} canvas — heatmap mounts here", scrubber strip placeholder, and a right-side Friction Zones panel that pulls the first 3 issues for the active page from `data/issues.json`.
- Verified dev server with `next dev` (Turbopack) on port 3344. Captured screenshots at 1440×900 and 1680×1000 via Playwright into `pulse/_review/`.

### What worked
- Tailwind v4's `@theme inline` block accepted every Living Observatory token cleanly; surfacing them as `--color-*` made them addressable from JSX inline style without bespoke utility classes.
- `next/font/google` for Instrument Serif accepted `style: ["normal", "italic"]` so the italic placeholder + headings work without a second font import.
- Pulling real issues for the side panel from `data/issues.json` worked first try — 3 real Task Board issues (KanbanColumn, DatePicker, TaskCard) appear on initial load.
- Playwright screenshots confirmed zero console / page errors at both viewport widths.

### What broke
- `pnpm` wasn't installed on this machine; the project's existing lockfile is `package-lock.json`. Used `npm` instead — same outcome. Future sessions should not assume pnpm.
- First pass used Tailwind's `xl:` prefix (1280px) for the side-panel breakpoint, but the spec says "only when viewport > 1400px". Fixed by adding `.side-grid` / `.side-panel` rules to `globals.css` with a precise `@media (min-width: 1400px)` block. Lesson: when a spec gives a numeric breakpoint, don't reach for the nearest Tailwind preset — write the media query.
- ~~Not a git repo at `/Users/rotemgotlieb/Desktop/Pulse` — could not confirm the `rebuild/observatory` branch.~~ **Correction (next session):** the git repo lives one level deeper, at `~/Desktop/Pulse/pulse/`. The branch `rebuild/observatory` is correct and contains commit `2d2e992` ("Snapshot before Observatory rebuild") as the parent of the foundation-pass changes. Future sessions: `cd pulse/` before any `git` command.
- `lib/utils.ts` still references the previous palette's tokens (`--critical`, `--warning`, old `--accent` as electric teal). Left it intact for now since the foundation only needs `cn` and `formatNumber`. The `getSeverityColor` / `getSeverityBg` / `getScoreColor` helpers will silently render the wrong colors if used — they need rewriting to the `--sev-*` and friction tokens before any data wiring uses them.

### Lessons for next session
- **Token-first wins.** Defining every token in `:root` and bridging through `@theme inline` made every component trivially restyle-able with `style={{ background: "var(--cream)" }}`. Avoid one-off Tailwind colors — always reach for the token.
- **Inline `style` is fine here.** Foundation-pass components use inline `style` heavily for tokens. That's intentional: it makes the Living Observatory contract enforceable at a glance and avoids bespoke utility names. When patterns repeat (chip, card, mono-caption), extract to small components, not utility classes.
- **Devtools indicator.** Next.js 16's bottom-left "N" devtools indicator shows up in screenshots. If it bothers reviewers, hide via `next.config.ts` `devIndicators: false` — but it's a no-op in production builds.
- **Rebuild `lib/utils.ts` severity helpers** before wiring real severity coloring on cards or hot zones.

### Files modified
- pulse/package.json (recharts removed, motion added)
- pulse/app/globals.css (full rewrite — Living Observatory tokens)
- pulse/app/layout.tsx (full rewrite — three Google fonts, new metadata)
- pulse/app/page.tsx (new — foundation shell)
- pulse/app/{brief,components,components-health,issues}/ (deleted)
- pulse/components/ (deleted entirely)
- pulse/_review/foundation-01-1440.png (new screenshot)
- pulse/_review/foundation-01-1680.png (new screenshot)
- pulse/_review/shoot.mjs (Playwright shot script — keep for next session)
- pulse/learnings.md (this entry)

---

## Session 2026-04-24b — Phase 2: Task Board substrate + heatmap + heartbeat

### What was attempted
- Committed foundation pass as `ca4507b` ("Foundation pass: shell, tokens, side panel") on `rebuild/observatory`.
- Rewrote `lib/utils.ts` severity helpers to use `--sev-*` tokens; added `severityIntensity()` (critical=1.0 → low=0.4) and `Severity` type. Refactored Friction Zones panel to consume `getSeverityColor()` instead of a local map.
- Built `components/wireframes/TaskBoardWireframe.tsx`: procedural SVG kanban at viewBox 1000×625 (16:10) — toolbar with 5 pill buttons + search, 4 columns at 220px wide / 24px gap, 3–5 cards per column with varying heights, headers with label-bar + count chip, occasional rounded "tag" pill. All paint via CSS variables; "lorem" text bars at 35 % slate.
- Built `components/canvas/HeatmapLayer.tsx`: hand-rolled OKLab ⇄ sRGB helper (Björn Ottosson coefficients), 256-entry LUT interpolated through the four `--friction-*` anchors, per-frame radial gradients composited with `mix-blend-mode: multiply`. ResizeObserver + `devicePixelRatio` for crisp redraw on resize. Heartbeat = rAF sine loop, 2.4 s cycle, scale 1.00–1.03 + opacity 0.92–1.00, per-zone phase offset hashed from `issue.id`. Honors `prefers-reduced-motion` by rendering once at the cycle midpoint.
- Built `components/canvas/CanvasStage.tsx`: switches by active page — Task Board returns wireframe + heatmap; other pages still render the italic-serif placeholder so foundation isn't regressed.
- Wired `CanvasStage` into `app/page.tsx`'s `Canvas` card (`position: relative`, `overflow: hidden`).
- Captured `_review/phase-02-1440.png`, `_review/phase-02-1680.png`, and a 4 s `_review/phase-02-heartbeat.mov` (Playwright video → ffmpeg trim to libx264). Measured live rAF frequency via Playwright: 120 fps in headless on this machine — well above the 60 fps target.

### What worked
- **Hand-rolled OKLab beat installing culori.** ~80 lines of pure math, zero deps added; the LUT-once-then-CanvasGradient-with-many-stops technique gives effectively-OKLab interpolation without per-pixel imageData. Gradient stops are sampled in OKLab and CanvasGradient interpolates linearly between them — with 12 stops per zone the segments are short enough that the visible result matches OKLab.
- **Default `source-over` instead of `lighter`.** The spec said "additively" but `lighter` (additive RGB) pushes overlapping zones toward white, which inverts the thermal metaphor — overlapping heat sources should look hotter (deeper red), not paler. Source-over with alpha-tapered radials reads as thermally correct, and on the multiply layer over the wireframe the warm-gray columns are visible through cool-zone edges. Verified visually at 1440 and 1680.
- **issues.json positions mapped cleanly.** All 5 Task Board zones land on plausible UI elements without any wireframe redesign:
  - (50, 50) → KanbanColumn drop zone, dead between col 2 and col 3 ✓
  - (62, 35) → DatePicker overlay area, mid-col-2 upper region ✓
  - (62, 65) → TaskCard mid-col-2 lower region ✓
  - (90, 15) → FilterDropdown in toolbar's right cluster ✓
  - (42, 80) → PriorityLabel in col-1 lower card ✓
- **Hashing `issue.id` for phase offsets** is enough — 5 zones, 5 different phases, no synchronized "all-five-pulse-together" moment.
- **120 fps rAF in headless Chromium** confirms the per-frame work (5 zones × 13-stop radial gradients) is well under budget.

### What broke
- **Spec said "4 hot zones for Task Board"; data has 5.** The contract elsewhere says "every hot zone corresponds to at least one issue object; do not invent visual hot zones with no data" — the data-driven rule wins, so I rendered all 5. If the design intent is to cap the canvas at 4 (e.g., to avoid visual noise), the right place to enforce that is `data/issues.json`, not the renderer.
- **Turbopack panic on rebuild.** While iterating, the `.next/` build cache hit a "Failed to restore task data (corrupted database or bug)" panic, producing 500s on chunk requests. Fix: `rm -rf .next && npm run dev`. Suspected trigger: a Playwright run hit the dev server during a recompile. Lesson: don't reshoot screenshots while editing source on the same dev server in the same heartbeat — let compile settle.
- **Initial Edit on `shoot.mjs` failed** because I hadn't `Read` it in this session. The file persists across sessions but Edit's read-before-write check resets per session — an obvious-in-hindsight constraint.
- **Playwright video records at 25 fps**, regardless of the page's actual rAF rate. The `.mov` artifact therefore looks slightly less smooth than the live page. The heartbeat is still legible because the 2.4 s cycle is much longer than the frame interval, but if a future session needs to capture a faster animation, switch to a screen-record approach (e.g., `screencapture -V` on macOS) or stitch frame-by-frame screenshots.

### Lessons for next session
- **OKLab interpolation is worth it.** I didn't run a side-by-side sRGB comparison, but at the warm→hot transition (amber → coral) sRGB-interpolated gradients usually go through a muddy gray midtone. The captured screenshots show clean coral pulses with no muddy band — visual evidence the OKLab path is doing its job. If a later session wants the comparison, swap `oklabToRGB` for a plain RGB lerp inside `buildLUT` and reshoot.
- **Composite-mode choice was load-bearing.** Worth re-reading the prompt's intent vs. the literal word: "additively" → think thermally, not arithmetically. When in doubt, the metaphor wins.
- **The wireframe is a substrate, not a product.** Resisting the urge to add labels, real text, or accents made the heatmap pop on first paint. If the wireframe ever feels "more designed" than the heatmap, it's wrong.
- **Wireframe layout is currently authored to match the issues.json positions**, not the other way around. If `position` values change, columns / cards may need a tweak. Document this in the wireframe header so future-you doesn't accidentally redesign columns and silently un-stick the hot zones.
- **`_review/record.mjs` and `_review/perf.mjs` are reusable.** Keep them; future phases will need both.

### Files modified
- pulse/lib/utils.ts (severity helpers rewritten to `--sev-*`, `severityIntensity` added)
- pulse/app/page.tsx (Canvas card switched to relative positioning, CanvasStage wired in, Friction panel uses shared `getSeverityColor`)
- pulse/components/wireframes/TaskBoardWireframe.tsx (new — procedural SVG)
- pulse/components/canvas/HeatmapLayer.tsx (new — OKLab LUT, rAF heartbeat, reduced-motion)
- pulse/components/canvas/CanvasStage.tsx (new — page-by-page substrate switch)
- pulse/_review/shoot.mjs (filename prefix env var; default `phase-02`)
- pulse/_review/record.mjs (new — Playwright video → mov via ffmpeg)
- pulse/_review/perf.mjs (new — rAF fps probe)
- pulse/_review/phase-02-1440.png (new)
- pulse/_review/phase-02-1680.png (new)
- pulse/_review/phase-02-heartbeat.mov (new)
- pulse/learnings.md (this entry; also corrected prior session's git note)

---

## Session 2026-04-25 — Phase 3: Time scrubber + heatmap morph

### What was attempted
- Committed Phase 2 as `a946588` ("Phase 2: Task Board wireframe + heatmap + heartbeat") on `rebuild/observatory`.
- Built `components/scrubber/Scrubber.tsx`: 72 px strip with `--warm-gray-50` fill, 1 px `--warm-gray-100` border, 20 px radius. 7 day ticks evenly spaced inside 28 px padding, mono 10 px slate labels derived from `new Date()` (today minus 0..6 days). 28 px circular handle on the line, `--cream` fill + 1 px `--warm-gray-100` border + `--shadow-card`, focus ring at `rgba(--accent, .35)`. Floating mono caption only while dragging — `WD DD — HH:MM` derived from `Date.now() - hoursAgo*3.6e6`.
- Pointer events (not mouse-only): `pointerdown/move/up/cancel` with `setPointerCapture`. Click-or-press on the strip jumps the handle there; release snaps to the nearest hour (168 positions). Keyboard: `role="slider"`, `aria-valuemin/max/now`, `aria-valuetext` = formatted timestamp, ←/↓ → +1 h, →/↑ → −1 h, Shift × 24, Home/End → ends.
- Wired `currentTime` (hours-ago, 0..168) + `isDragging` state into `app/page.tsx` and threaded through `Canvas` → `CanvasStage` → `HeatmapLayer`. Replaced `ScrubberPlaceholder` with `<Scrubber />`.
- Modified `components/canvas/HeatmapLayer.tsx`: added `peakDayFromId(id) % 7` (reuses `hashId`), `peakHoursAgo = (6 - peakDay)*24 + 12` (centered at noon of the peak day), gaussian `exp(-(currentHours - peakHours)² / (2·18²))`, intensity = clamp(`severityIntensity * gaussian`, 0.15, 1.0). Per-zone `displayed[]` lerp toward `target` with τ ≈ 40 ms (≈120 ms to settle, 1 − exp(−dt/τ) per frame); during `isDragging=true` the lerp is bypassed and the displayed value snaps to target. The heartbeat composes on top: `scale = 1.015 + 0.015·sin(...)` and `opacity = 0.96 + 0.04·sin(...)` keep running independent of drag state.
- Made the `prefers-reduced-motion` branch still respond to scrubber moves: a lightweight rAF tick that re-renders only when `currentTimeRef` actually changes (no continuous heartbeat).
- Captured `_review/phase-03-1440.png`, `_review/phase-03-mid.png`, and an 8.7 s `_review/phase-03-scrub.mov` (Playwright video → ffmpeg `-sseof -8.7` to drop the page-load tail).

### What worked
- **Refs-mirroring props for the rAF loop.** The useEffect deps stayed `[zones, minRadius, maxRadius]` as before; `currentTime` and `isDragging` are written to refs at top-of-render, and the loop reads `currentTimeRef.current` each tick. This avoids tearing down the canvas + LUT every time the slider moves (which would also reset the heartbeat phase clock).
- **Critically-damped intensity lerp.** Frame-time-aware `1 − exp(−dt/τ)` rather than a fixed per-frame fraction — same perceptual settle (~120 ms) at 30, 60, or 120 fps, so the snap-back-to-rest after release looks the same on any display.
- **Single shared `xCalc`** for both handle and floating caption keeps them locked together visually as the value updates — no risk of half-frame drift between handle position and caption position.
- **Click-on-track jumps the handle.** Both the handle and bare track use the same wrapper for pointer events (handle is a focus-only `div role="slider"`, not a button), so a click anywhere on the strip drags from that point. Saves a hidden interaction lesson.
- **Playwright keyboard for the mid-shot.** Focused the slider then `Shift+ArrowLeft × 3` and verified `aria-valuenow=72` before snapping. Beats parsing visual layout to compute pixel coordinates, and incidentally exercises the keyboard accessibility path so the screenshot test doubles as an a11y smoke check.
- **`-sseof -8.7` ffmpeg trim.** Playwright video records from context-create, not from page-event, so the raw `.webm` is full of page-load. `-sseof` slices from end without needing to track timestamps.

### What broke / what to know
- **The "today" default looks sparse.** Per spec the curve is `severityIntensity · gauss(σ=18 h)` clamped to `[0.15, 1.0]`. With σ=18 h, a zone is bright only within ~24 h of its peak. Peak days are `hash(id) % 7` — for the 5 Task Board zones, this happens to land mostly outside today, so the **default landing state shows mostly the 0.15 floor** with one or two faint blooms. Mid-shot (3 days ago) blooms two zones strongly — so the morph is clearly visible — but the user lands on the sparsest frame. Two fixes for next session if a stronger first impression is wanted:
  1. **Lift the floor proportional to severity** — e.g., `intensity = baseSev · (0.4 + 0.6 · gauss)`, clamped. Critical zones stay readable at all times; low zones still fade.
  2. **Move peak days into `issues.json`** as a `peakDayOffset` field. Designers hand-place which zones bloom on which day instead of letting the hash decide. The hash approach was fine for "does the morph work", but for narrative control this should be data-driven.
  Either is one small change.
- **Spec says "8 sec slow drag" — first capture was 18.7 s.** I forgot Playwright video starts at `newContext()`, not at `page.goto()`. Fixed with `-sseof`. Lesson: any Playwright-recorded `.mov` with a meaningful start time needs either ffmpeg trim or an explicit screen-record approach.
- **`.mjs` does not understand TypeScript syntax.** First version of `record-scrub.mjs` had a `as HTMLElement | null` assertion in a `page.evaluate(() => ...)` callback. The arrow body is a string the bundler doesn't see — Node parses it as plain JS and chokes on `as`. Lesson: keep `page.evaluate` bodies in pure JS even when the surrounding script is "TypeScript-ish".
- **Variation evaluation (per the spec's note).** Not static — comparing `phase-03-1440.png` (now) and `phase-03-mid.png` (3 days ago) shows two zones that were nearly invisible blooming into clear coral/orange peaks at the mid position. The σ=18 h curve is sharp enough. The "sparse today" issue is not about the curve, it's about peak distribution (see above).

### Lessons for next session
- **Refs for props the rAF reads.** Whenever a continuously-animating effect needs to read prop values without restarting, mirror those props into refs. The pattern is small but load-bearing.
- **Frame-time-aware easing > fixed-step.** `1 − exp(−dt/τ)` reads identically on any display refresh rate; fixed-fraction lerps look snappy at 60 fps and sluggish at 30.
- **Defaults are first impressions.** Even when an interaction works correctly, the *initial* state needs to hint at what the interaction will do. The current heatmap shows "scrub to discover" only after the user actually scrubs — a small floor lift would tell that story up front. Worth flagging at design review even if not changed yet.
- **Trim raw Playwright video.** Default behavior produces a long tail. Either record only the interaction window (start/stop context around it) or trim with `-sseof`.

### Files modified
- pulse/components/scrubber/Scrubber.tsx (new)
- pulse/components/canvas/HeatmapLayer.tsx (currentTime + isDragging props, gaussian targets, critically-damped lerp, reduced-motion branch responds to scrubs)
- pulse/components/canvas/CanvasStage.tsx (props pass-through to HeatmapLayer)
- pulse/app/page.tsx (lifted `currentTime` + `isScrubbing` state, replaced `ScrubberPlaceholder` with `<Scrubber />`)
- pulse/_review/shoot-phase-03.mjs (new — captures both stills, blurs handle before mid shot)
- pulse/_review/record-scrub.mjs (new — slow 8 s drag, ffmpeg `-sseof -8.7`)
- pulse/_review/phase-03-1440.png (new — today/now)
- pulse/_review/phase-03-mid.png (new — ~3 days ago)
- pulse/_review/phase-03-scrub.mov (new — drag-to-start, 8.68 s)
- pulse/learnings.md (this entry)

---

## Session 2026-04-25b — Chat-side context drift caught

### What happened
Chat-side Claude wrote a Phase 3 do-over spec without checking current repo state. Phase 3 was already shipped at commit `379efe4` with materially different choices (`peakDayOffset` + gaussian vs hand-authored `intensityByDay`, 72px vs 80px scrubber, 0.15 alpha floor vs no floor).

### What worked
Claude Code paused and surfaced the conflict before overwriting shipped work. User confirmed Phase 3 stays canon and Phase 4 continues.

### Lesson for future sessions
When chat-side spec contradicts committed state, STOP and ask. Do not silently overwrite shipped work. Treat `git log` as ground truth, treat chat specs as proposals.

### Files modified
- pulse/learnings.md (this entry only)

---

## Session 2026-04-25c — Phase 4: AI cursor-fly + diagnosis card

### What was attempted
- **Chore (data-side default-landing fix).** Per principle "data drives visuals", added a `peakDayOffset: 0..6` field to every issue in `data/issues.json`. Tuned Task Board offsets for default-landing visibility: ISS-002 = 6 (today, KanbanColumn), ISS-007 = 6 (today, TaskCard), ISS-008 = 5, ISS-014 = 3, ISS-003 = 4. Removed `peakDayFromId(id)` from `HeatmapLayer.tsx`; `peakHoursAgo` now reads `(6 - z.peakDayOffset) * 24 + 12` from the zone data. Added `peakDayOffset` to the `HotZone` type. `CanvasStage.tsx` forwards the field. **Verified visually**: pre-fly canvas shot shows two strong primary blooms (KanbanColumn + TaskCard) with proper red-center / amber-edge falloff, plus three secondary tails for ambient texture. Confirmed by user before continuing.
- Hardcoded chip target ids in `components/ai/chipMap.ts` per resolution 2 of the spec sign-off — `ISS-002` for "Worst issue right now" (highest-severity Task Board issue with the most affected users) and `ISS-003` for "What degraded this week?" (largest positive `trend` value). Removed the runtime sort/filter so cinematography is reproducible if mock data shifts.
- Added `cubicBezierEase(p1x, p1y, p2x, p2y)` to `lib/utils.ts` — Newton's-method bezier inverter, returns a `(t) → eased` function. Same helper drives both the AI fly and the scrubber-jump animation, so the two motions feel like the same hand. Added `computeZoneRadius(...)` so the heatmap renderer and the diagnosis hit-targets share one radius formula.
- Built `components/diagnosis/DiagnosisCard.tsx` — 320 px popover with severity dot + component label + optional WCAG chip + 2-line title + 4-line diagnosis + UX-principle pill ("via Fitts's Law" etc) + accent CTA. Enter: opacity 0→1 + scale 0.96→1 + translateY 4→0 over 240 ms. Exit: opacity → 0 + translateY 0→2 over 180 ms (no scale on exit).
- Built `components/diagnosis/LeaderLine.tsx` — single SVG quadratic from card edge to zone center. 1 px `--slate` at 40 % opacity. Stroke-dashoffset draw-in 280 ms, draw-out 200 ms. Accent dot (4 px, hairline `--cream` border) at the zone end, fades in 200 ms with 120 ms delay so the path arrives before the marker lands.
- Built `components/diagnosis/DiagnosisOverlay.tsx` — orchestrator. Renders one transparent hit-target `<button>` per zone sized to its outer radius (`computeZoneRadius`); enforces 120 ms hover-open and 200 ms close-grace; tracks container size + card height via `ResizeObserver` + `useLayoutEffect`; computes card placement (right → left → below fallback). `openZoneId` is **fully controlled by the parent** so the AI fly can open a zone after its choreography completes — hover/focus inside the overlay just calls `onOpenChange`.
- Built `components/ai/AIChase.tsx` — fixed-position dot + italic-serif "Pulse is looking…" pill, position driven by a single rAF loop that mutates `style.left/top/transform/opacity`. Phases (ms): 0–180 fade-in, 180–640 idle (covers scrubber settle + 240 ms hold), 640–1360 fly along upward-arcing quadratic bezier with the contract's `cubic-bezier(0.32, 0.72, 0, 1)` ease, 1360–1640 mark (1.0→1.4→1.0 triangular pulse) with label fade-out, 1640–1780 dissolve (1.0→0.6 + opacity→0). `onComplete` fires at the dissolve end so the parent opens the diagnosis card with its native 240 ms enter.
- Built `components/ui/Toast.tsx` — bottom-right ink pill, mono 12 px, slide-in from below 240 ms, 4 s auto-dismiss with a matching slide-out. Stateless: parent owns the message string.
- Wired `app/page.tsx`: lifted `openZoneId`, `aiFly`, `toast` state. `useReducedMotion()` mirrors the media query. `getZoneScreenRect(issueId)` translates the issue's percentage position into a viewport `DOMRect` for the AI fly target. `animateScrubberTo(target)` runs a 400 ms rAF that eases `currentTime` and toggles `isScrubbing` so the heatmap snaps to the eased value rather than double-easing on top. Chip-click handler routes via `CHIP_MAP`: toast → set toast; fly → close any open card, animate scrubber to the issue's peak day, capture chip rect + zone rect, mount AIChase. Free-text form `onSubmit` shows the same "Coming soon" toast. The "Show me the fix →" CTA navigates to `/issues/[id]` (404 expected — Phase 5 territory).
- Captured `_review/phase-04-default.png`, `phase-04-hover.png`, `phase-04-flying.png`, and `phase-04-chip-flow.mov` (4.68 s, trimmed with `-sseof -4.7`). Smoke test passed: 5 hit-targets present, hover opens card, chip-1 click drives the full sequence to a resting card, chip-3 click shows toast, zero console / page errors.

### What worked
- **Card placement falls back gracefully.** For the central KanbanColumn zone (50 %, 50 %, 140 px radius) on the 1440 viewport, RIGHT placement clips the canvas right edge and LEFT placement still fits — so the card lands LEFT with the leader curving rightward to the zone. No special-case code; the priority chain (right → left → below) just resolves correctly.
- **Refs-mirroring for the rAF loop, again.** `currentTimeRef` lets `animateScrubberTo` capture a clean start value without restarting the heatmap's render loop. Same trick from Phase 3 — paying off.
- **Single shared bezier ease.** Importing `cubicBezierEase(0.32, 0.72, 0, 1)` from `lib/utils.ts` for both the scrubber jump and the AI fly removed any timing-character drift between the two motions. The fly sequence and the scrubber position truly look like one composed gesture.
- **Hit-target radius matched the painted radius exactly.** `computeZoneRadius` lives in `lib/utils.ts` and is called from both the heatmap renderer and the diagnosis overlay, so hovering the visible bloom always hits — never a "the cursor is on it but nothing happens" moment.
- **`-sseof` for trimming.** Same trick from Phase 3. Playwright video records from `newContext()`, not from a marker; `-sseof -4.7` slices the last 4.7 s without needing wall-clock bookkeeping.

### What broke / what to know
- **Dissolve-scale typo in the spec.** The Phase 4 spec listed both "mark = 1.0→1.4→1.0 over 280 ms" (step 5) and "dissolve = 1.4→0.6" (step 7), which contradicted on the dissolve's starting scale. **Resolved (per sign-off):** mark settles back to scale 1.0 over 280 ms, then dissolve runs 1.0→0.6 over 140 ms. Implemented this way in `AIChase.tsx`.
- **Turbopack panic, again.** First two clean restarts during this session hit the "Cannot find middleware-manifest.json / SST persist failed" cascade because curl raced the first compile and an orphan `next-server` process from an earlier session was holding port 3344. Fixed by `pkill -9 -f next-server` + `pkill -9 -f "next dev"` BEFORE `rm -rf .next`, then waiting for `✓ Ready` *and* a 4 s settle before the first curl. Did **not** need to fall back to `--webpack`. Future-session checklist: always `lsof -ti:3344` and `pkill -9 -f next` before starting dev; never restart with the orphan running.
- **Playwright pageRecord API quirk.** Trying to query a div by an inline-style fragment containing slashes (`aspect-ratio: 16 / 10`) failed with `el.getAttribute("style").includes(...)` because React's serialization isn't byte-for-byte stable. Fixed by reading `el.style.aspectRatio` directly. Lesson: when matching React-rendered inline styles in the browser, hit `el.style.<prop>` not the raw `style` attribute.
- **TypeScript inside `page.evaluate(() => ...)`** — same lesson as Phase 3. The arrow-body is shipped as a string; Node parses it as plain JS. Keep `page.evaluate` callbacks ES-only.
- **Smoke test was load-bearing.** Catching "card after hover: 1" and "toast count after chip-3: 1" before recording the .mov saved a take. Should standardize: smoke check before any artifact capture.

### Default-landing chore — approach + verification
Picked option **#2 from Phase 3 learnings** (data-side: hand-set `peakDayOffset` per issue) over option #1 (raise the floor). Reason: the principle in the Phase 4 spec is "data drives visuals; if both fixes work, prefer the one that keeps the rendering math pure." The renderer math is now untouched — a zone's intensity at any time still equals `clamp(severityIntensity · gauss(σ=18 h), 0.15, 1.0)`. Designers (or future me) can hand-tune the storybook by editing 5 numbers in JSON, no code change. Verified: pre-fly canvas-only screenshot shows a clear primary KanbanColumn + TaskCard pair plus three secondary tails. User confirmed before continuing.

### Fly-animation frame rate
Sampled rAF callback frequency in headless Chromium during the AI fly window (1.6 s starting at chip click): **118.75 fps** over 191 frames. Comfortably above the 60 fps criterion. Same envelope as the Phase 2 heartbeat sample (120 fps) — the AI fly's per-frame cost (one bezier eval + four style writes) is well within budget.

### Leader-line geometry surprises
- **No edge-case clip at canvas corners** at 1440 viewport. The path's control point sits 90 px above the higher endpoint (`midY = min(fromY, toY) - 90`), and the SVG `overflow: visible` means even paths that would technically extend above the container draw fine.
- **Card placement chain handled the central zone correctly** — even though RIGHT failed (would clip), LEFT fit. The "below" fallback never fired in tested scenarios but is reachable on narrow viewports.
- **Untested in this session**: leader behavior when the card is in BELOW placement (origin would be at top-center of the card pointing UP to a zone above). Geometry is fine on paper — the `Math.min(from.y, to.y) - 24` control point still arcs upward — but a screenshot at narrow viewport would be worth eyeballing in a follow-up.
- **`useId` for the SVG mask id** — currently used as a `data-mask-id` on the dot circle but no `<mask>` actually consumes it. Reserved for a future glow effect. Harmless but should either get used or get removed.

### Lessons for next session
- **Pin demo cinematography in data, not in code.** The hardcoded chip ids + hand-set peak days mean the case-study video reproduces exactly even if I add new issues to the dataset. Keep this rule for any later "click this to see X" interaction.
- **Hover delays + close-grace are non-negotiable.** Without the 200 ms close-grace, the card vanishes the moment the cursor leaves the hit-target, including when the user is moving toward the card. Tested with no grace first; it felt broken. With 200 ms it feels alive.
- **Source-of-truth a single helper for any geometry shared across layers.** `computeZoneRadius` is the small win; if Phase 5+ adds another layer (annotations? selection rings?) those should call the same helper, not eyeball-match.

### Files modified
- pulse/data/issues.json (added `peakDayOffset` to all 18 issues)
- pulse/lib/utils.ts (added `computeZoneRadius`, `cubicBezierEase`)
- pulse/components/canvas/HeatmapLayer.tsx (read `peakDayOffset` from zone, removed `peakDayFromId`)
- pulse/components/canvas/CanvasStage.tsx (forward `peakDayOffset`, mount `DiagnosisOverlay`)
- pulse/components/ai/chipMap.ts (new — hardcoded chip → action map)
- pulse/components/ai/AIChase.tsx (new — cursor-fly choreography)
- pulse/components/diagnosis/DiagnosisCard.tsx (new — popover)
- pulse/components/diagnosis/LeaderLine.tsx (new — SVG leader line)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (new — hit-targets + placement + open-state)
- pulse/components/ui/Toast.tsx (new — bottom-right ink pill)
- pulse/app/page.tsx (lifted state, AI fly orchestration, scrubber animator, chip handlers, prompt-form submit)
- pulse/_review/shoot-canvas-only.mjs (new — clip-to-canvas Playwright shoot)
- pulse/_review/shoot-phase-04-stills.mjs (new — default + hover + flying)
- pulse/_review/record-chip-flow.mjs (new — hero .mov)
- pulse/_review/perf-chip-flow.mjs (new — fps probe during fly window)
- pulse/_review/smoke-phase-04.mjs (new — assertion script)
- pulse/_review/phase-04-default.png (new)
- pulse/_review/phase-04-default-pre-fly.png (new — chore-verification still)
- pulse/_review/phase-04-hover.png (new)
- pulse/_review/phase-04-flying.png (new)
- pulse/_review/phase-04-chip-flow.mov (new — 4.68 s hero)
- pulse/learnings.md (this entry)

### Phase 4 pre-commit fixes (b-pass)

#### Leader line — was effectively missing
The first `phase-04-chip-flow.mov` shipped without the leader line visibly drawing. Two compounding bugs:

1. **Animation race.** `useLayoutEffect` measured the path length, but the `dashoffset` was reading `length` already on the same render that set `length` to its real value, so the CSS transition had no delta to interpolate (offset stayed at 0 the whole time). Fixed by introducing a `drawn` state that flips one rAF after `length` becomes non-zero — the dashoffset goes `length → 0` over the next paint and the transition fires. Same pattern, same trick that made the heatmap intensity ease in Phase 3 work: defer state changes by one frame to give CSS a discrete before/after.
2. **Placement bug — leader endpoint inside the zone.** The hot-zone DOM probe revealed `d="M 416 242 Q 414.8 245 416 248"` — a 6 px-tall path. For ISS-002 (centered at 50 %, 50 %, max radius), RIGHT placement needed `416 + 140 + 24 + 320 = 900 px` against an 832 px container — overflowed by 68 px and was rejected. LEFT was symmetric. BELOW fell through, but `Math.min(container.h - cardHeight, zoneCenter.y + zoneRadius + gap)` clamped the card upward to fit, putting the card's TOP edge AT the zone center, collapsing the leader to nothing. Fix: relaxed RIGHT/LEFT checks to allow up to `OVERFLOW_BUFFER = 72 px` of overhang (right inset 32 + grid gap 40 = 72), removed the `bTop` clamp on BELOW, and removed `overflow: hidden` from the canvas card in `app/page.tsx` so the card can paint into that 72 px corridor between the canvas card and the side panel. The heatmap canvas + wireframe SVG are inset 32 px so they never reach the rounded corner anyway — `overflow: hidden` was load-bearing only for the (now-correctly-placed) diagnosis card.

#### Geometry per spec
`LeaderLine.tsx` control point now sits at the midpoint of `(from, to)` offset perpendicularly by 20 % of the connecting distance, biased upward in screen space (`if (perpY > 0) flip`). For an almost-vertical pair the perpendicular vector is nearly horizontal, so the curve bows sideways instead — geometrically appropriate, the spec's "upward" only really applies to non-vertical connections.

#### Sequencing per spec
- **In:** card enters first (240 ms). Leader line starts drawing at `+240 ms` delay, completes 280 ms later. Total in: ~520 ms.
- **Out:** leader retracts immediately on close (200 ms, no delay). Card's exit transition has a `200 ms` delay so it fades AFTER the leader is gone. Implemented as `transition: opacity 180ms var(--ease-base) 200ms` in `DiagnosisCard.tsx` exit branch.
- Dot at zone end fades in toward the end of the path draw (`DRAW_IN_DELAY + DRAW_IN_MS - 100 = 420 ms`), fades out fast (120 ms) on close.

#### Heat-dimming question — finding
**Not (a), not (b), not (c). It's z-order occlusion.** Sampled the heatmap canvas alpha at the central pixel in three states:

| state | currentTime | card | central α |
|---|---|---|---|
| A — default load | 0 h | none | 144 |
| B — manual scrub to 12 h | 12 h | none | **192** (peak) |
| C — chip-1 fly resting state | 12 h | open | **191** |

C matches B within 1 unit (sampling noise). The heatmap state is correctly preserved across the AI fly: peak is 192 vs default 144 — exactly as `clamp(1.0 · gauss(0), 0.15, 1.0) = 1.0` predicts vs `gauss(-12)·1.0 = 0.80 · alpha-scale = 144`. No intentional dim, no state bug, no heartbeat trough. The original "weaker heat" perception came from the BEFORE-fix screenshot where the card was placed BELOW (clamped) and physically covered most of the central bloom. Now that the card sits to the RIGHT of the zone in the right-gap corridor, the bloom is fully visible and reads as the peak it actually is.

So no fix needed for the heat math. The fix was in placement — and it incidentally resolved the perception too.

#### Files modified (b-pass)
- pulse/components/diagnosis/LeaderLine.tsx (new geometry: perpendicular bias 20 % of distance biased upward; `drawn`-via-rAF animation pattern; sequenced in-delay + out-no-delay timing)
- pulse/components/diagnosis/DiagnosisCard.tsx (200 ms transition delay on exit so leader retracts first)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (RIGHT/LEFT placement allow `OVERFLOW_BUFFER = 72 px` overhang; BELOW no longer clamps `bTop`)
- pulse/app/page.tsx (removed `overflow: hidden` from canvas card; comment explains why it's safe — heatmap canvas + wireframe SVG are inset 32 px so they never approach the rounded corner)
- pulse/_review/probe-heat.mjs (new — central-pixel α sampler, ran during investigation)
- pulse/_review/probe-leader.mjs (new — leader-path DOM inspector, ran during investigation)
- pulse/_review/shoot-phase-04b-rest.mjs (new — full 1440 viewport at resting state)
- pulse/_review/record-chip-flow.mjs (extended waitForTimeout to 2700 ms to cover leader draw; output renamed to `phase-04b-chip-flow.mov`; trim window 5.4 s)
- pulse/_review/phase-04b-rest.png (new — full-page rest with leader visible in right gap)
- pulse/_review/phase-04b-chip-flow.mov (new — 5.4 s hero with leader)
- pulse/learnings.md (this addendum)

---

## Session 2026-04-25d — Phase 5: Morph-to-fix (ISS-002 only)

### What was attempted
- **Wireframe morph.** Rewrote `TaskBoardWireframe.tsx` to accept a `fixedIssues: string[]` prop. Default ("broken") column gap shrunk to **8 px** so the friction reads visually; fixed gap stays at **24 px** (the Fitts's-Law-compliant target). Used `motion.g` for column groups (animating `x` translates the group + all children); `motion.rect` for the three drop-zone overlays in the gaps and a per-column dashed inset border, all with opacity transitions. Single `MORPH_TRANSITION = { duration: 0.72, ease: [0.32, 0.72, 0, 1] }` shared across every animatable element. Reduced motion → `{ duration: 0 }` for instant snap.
- **Heatmap cooling.** Added `fixedIssues?: string[]` prop to `HeatmapLayer`. Mirrored into `fixedIssuesRef`; the rAF loop maintains a per-zone `fixFactor[]` that lerps toward `1.0` (normal) or `FIX_COOL_FACTOR = 0.15` (cooled) with a slower time constant `FIX_TAU_S = 0.24` so 3 τ ≈ 720 ms — same feel as the wireframe morph. Final render multiplies the existing displayed intensity by the per-zone fix factor. The reduced-motion branch was extended with a "snap on prop change" tick that watches both `currentTimeRef` and `fixedIssuesRef` (joined-string compare) and re-renders only when one changes.
- **Diagnosis card variant.** Added `isFixed`, `onRevert`, `onViewDetails` props to `DiagnosisCard`. Wrapped the card body in `<AnimatePresence mode="wait" initial={false}>` keyed by `isFixed` so broken/fixed swap with a 120 ms exit + 120 ms enter cross-fade (totals the spec's 240 ms). Severity dot mutes to `--graphite`, `FIXED ·` mono prefix in `--friction-cool` precedes the title, the diagnosis paragraph swaps to a fix-summary blurb (`FIXED_DIAGNOSIS_TEXT_BY_ID["ISS-002"]`), the lone "Show me the fix →" CTA is replaced by a `[Revert]` outline button + `View change details →` accent link.
- **Stub for unsupported issues.** `app/page.tsx` `onShowFix` checks against a hardcoded `FIX_SUPPORTED = new Set(["ISS-002"])`. Other issues fall through to a `setToast("Fix preview coming soon")` rather than triggering the morph, so the four other Task Board zones still show "Show me the fix →" but produce a graceful toast instead of a half-built morph.
- **Wired through.** `CanvasStage` forwards `fixedIssues` to `TaskBoardWireframe` and `HeatmapLayer`, plus the new card callbacks (`onRevert`, `onViewDetails`) to `DiagnosisOverlay` → `DiagnosisCard`. Page-level `fixedIssues` state lives in `app/page.tsx`; toggled by `onShowFix` (add) and `onRevert` (remove); `onViewDetails` still pushes to `/issues/[id]` (404 expected — Phase 6 territory).
- Captured `_review/phase-05-broken.png`, `phase-05-fixed.png`, and `phase-05-morph.mov` (4.0 s, trimmed `-sseof -4.0`). Smoke script `_review/smoke-phase-05.mjs` asserts central-pixel α drops from 188 → 32 (≈ 17 % of peak — matches `FIX_COOL_FACTOR = 0.15` within sampling noise) and snaps back to 176 on revert; verifies card swaps state + `FIXED ·` prefix appears + toast fires for unsupported issues. Zero console / page errors throughout.

### What worked
- **`motion.g` for SVG groups.** One animated `x` prop on each column group translates the entire column (background + header + cards) without touching individual child coords. Drop-zone overlays use `motion.rect` with both `x` and `width` animatable — the whole gap morphs in one motion-controlled property graph rather than ad-hoc rAF arithmetic.
- **Single shared transition object.** `MORPH_TRANSITION` is referenced by every animated element in the wireframe — column groups, drop-zone rects, dashed inset borders. Means the morph reads as one unified gesture, not five independently-easing things.
- **Refs pattern, again, for `fixedIssuesRef`.** Same trick as `currentTimeRef`/`isDraggingRef`: mirror the prop into a ref so the rAF loop reads the latest without restarting. The render loop dependencies stay `[zones, minRadius, maxRadius]` — the heartbeat clock keeps ticking through fix toggles.
- **`AnimatePresence` mode="wait" + `initial={false}`** for the card content swap. Keyed remount with a clean cross-fade, no double-mount enter animation when the card first opens. Total swap time hits the spec's 240 ms exactly: 120 ms exit + 120 ms enter.
- **Per-pixel α probe drove correctness, not eyeballing.** The smoke test sampled `getImageData` at the central zone before and after fix; 188 → 32 vs the predicted ~28 (peak 190 × 0.15) is within sampling noise. Same probe doctrine that resolved the Phase 4b "heat dimming" perception question.
- **Stub-via-toast pattern for unsupported fixes.** The other four Task Board issues still show their "Show me the fix" CTA — clicking surfaces a polite "Fix preview coming soon" toast. Better than hiding the CTA (would feel inconsistent across cards) or showing a half-built morph for non-ISS-002 issues. Same toast component reused from Phase 4 free-text input.

### What broke / what to know
- **Initial gap of 24 → 8 visually moves the wireframe leftward at default load.** ISS-002's heat zone is at (50 %, 50 %) of the heatmap container, which is now centered between columns 2 and 3 of the *fixed* layout but lands ON column 3 in the *broken* layout (since the columns are pulled left by the gap shrink). Decision: kept the heat at 50 % regardless because the heatmap reads zones as friction-locations-on-screen, not "in the gap of the wireframe". The visual story when scrubbing through fix is "look — the heat that was over your column drops shifts to the now-wider drop zone and cools". That tells the Fitts's-Law story more clearly than re-positioning the heat.
- **Card position recomputes on toggle, leader line briefly re-arcs.** Switching between broken / fixed states doesn't change the zone position, but the card's measured height *can* shift slightly (different button row heights — Revert + View details vs single Show fix). The placement chain reruns and the leader line geometry updates. With the 100 ms left/top transition on the card wrapper this is a soft slide, not a jump — but worth noting for the case-study video frame-by-frame.
- **`motion.g` with `initial={{x, y}}` + `animate={{x, y}}` set to the same value on first render** triggers no animation on mount (correct). When `fixedIssues` first contains ISS-002 on a *fresh* page load (e.g. via URL state in some future phase), the wireframe mounts in fixed state without a morph. That's the right behavior: a state restored from URL shouldn't replay an animation.
- **No fps probe ran for the morph itself** — the morph is CSS/SVG-attribute interpolated by motion (GPU-friendly), not rAF-painted, so adding it to the existing `perf-chip-flow.mjs` would mostly measure motion's own scheduler. Trusted from the Phase 4 chip-flow result (118 fps headless) plus visual smoothness of the captured `.mov`. If a regression is suspected later, instrument with `performance.measure` around motion's tween updates.

### Lessons for next session
- **Match the timing of every animatable thing in a coordinated visual to one ease + duration.** The wireframe morph, heatmap cool, and card swap all run in the same 720 ms window with the same ease (the card swap is faster — 240 ms total — but lands within the morph window). The composed result reads as one gesture. Splitting the animation into "wireframe slow, heatmap fast, card faster" would feel uncoordinated.
- **Stubs > half-implementations for cinematography.** Building only ISS-002's morph and gracefully toasting the others kept the demo tight. If a later phase wants to ship a second morph (DatePicker, e.g.), follow the same shape: hardcoded `FIX_SUPPORTED` set, dedicated `FIXED_DIAGNOSIS_TEXT_BY_ID` entry, dedicated wireframe transformation logic.
- **Probe-the-pixel before claiming "the heatmap cooled."** Eyeballing colour intensity is unreliable on a multi-blend canvas with a heartbeat. `getImageData` + a Playwright assertion gives a number you can defend.

### Files modified
- pulse/components/wireframes/TaskBoardWireframe.tsx (motion-driven gap morph + drop-zone overlays + dashed inset borders; `fixedIssues` prop; reduced-motion branch)
- pulse/components/canvas/HeatmapLayer.tsx (`fixedIssues` prop; per-zone `fixFactor` lerp at τ ≈ 240 ms; reduced-motion branch responds to fix-state changes too)
- pulse/components/canvas/CanvasStage.tsx (forwards `fixedIssues`, `onRevert`, `onViewDetails`)
- pulse/components/diagnosis/DiagnosisCard.tsx (`isFixed`, `onRevert`, `onViewDetails` props; AnimatePresence cross-fade keyed by isFixed; FIXED prefix + fix-summary diagnosis + Revert/View-details CTAs)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (passes `isFixed` + new callbacks to card)
- pulse/app/page.tsx (lifted `fixedIssues` state; toggle via `onShowFix` (with `FIX_SUPPORTED` guard → toast for unsupported); `onRevert`; `onViewDetails` routes to `/issues/[id]`)
- pulse/_review/smoke-phase-05.mjs (new — assertion script with α probe before/after/revert)
- pulse/_review/shoot-phase-05-stills.mjs (new — broken + fixed full-page captures)
- pulse/_review/record-phase-05-morph.mjs (new — 4 s hero recording)
- pulse/_review/phase-05-broken.png (new)
- pulse/_review/phase-05-fixed.png (new)
- pulse/_review/phase-05-morph.mov (new — 4.0 s)
- pulse/learnings.md (this entry)

---

## Session 2026-04-26 — Phase 6: Polish pass — typography, prompt bar, cursor-fly, four new wireframes

### What was attempted
- Committed Phase 5 first as `e675367` ("Phase 5: morph-to-fix with heatmap cooling (ISS-002, KanbanColumn)") so Phase 6 had a clean parent. Pre-flight had said "Confirm Phase 5 commit is parent" but Phase 5 was sitting uncommitted in the working tree from the prior session.
- **Typography flip.** Removed `Instrument_Serif` from `app/layout.tsx`; added `Geist_Mono` (weights 400/500/600) under `--font-mono-display`. Removed `--font-serif` from `globals.css` (token block + `@theme inline`). Replaced every `var(--font-serif)` site: Pulse wordmark in left rail (Geist Mono 600, normal case, `letter-spacing: -0.02em`); Friction zones panel title (Geist Mono 500, 16 px); CanvasStage placeholder text (Geist Mono 500, 18 px); diagnosis card "via" pill prefix (now plain Geist Sans, removed italic-serif); AIChase "Pulse is looking…" pill (Geist Sans). The prompt bar input switched in step 2 below.
- **Prompt bar redesign.** Wrapped input + chips in a `--cream` container with `--warm-gray-100` hairline border, 14 px radius, 16 px padding. Above the input, a small label "ASK PULSE" in Geist Mono 11 px uppercase `--slate`. Input itself Geist Sans 18 px `--ink`, placeholder `--slate` at 60 % opacity. Right side of input row: a 28 px circular accent send button (Lucide `ArrowRight`) that fades + scales in only when the input has content (controlled local state in PromptBar). 4 px hairline `--warm-gray-50` divider between input row and chips.
- **Cursor-fly polish.** Rewrote `AIChase.tsx` with discrete beats. New timeline: 0–240 dot fade-in with **scale 0.6 → 1.0** + opacity 0 → 1; 240–340 hold (label still hidden); 340–460 label fade-in; 460–640 idle (covers scrubber settle); 640–1360 fly along upward bezier with the contract's ease, **label trails dot via spring** (stiffness 180, damping 22 — Framer-Motion-equivalent integrated per-frame); 1360–1500 label fades out (label gone); 1500–1780 dot pulses 1.0 → 1.4 → 1.0; 1780–1840 60 ms breath; 1840–1980 dot dissolves. Total 1.98 s pre-card-open (was 1.78 s) — 200 ms longer but the three landing beats are now felt distinctly. Dot fade-in starts from chip CENTER, computed programmatically from `fromRect.left + fromRect.width / 2`.
- **Remove Team Members.** Removed "Team Members" from the `PAGES` tuple in `app/page.tsx` (5 tabs now). Dropped ISS-017 from `data/issues.json`. Stripped "Team Members" from every `pages` array in `data/components.json` (13 entries) via Node + a tight regex re-collapse to keep arrays single-line so the diff is `+/-14` lines, not whole-file rewrite.
- **Sidebar hover tooltips.** Each rail icon wrapped in a positioned div with state-tracked hover. Tooltip is `--ink` bg + `--paper` text, Geist Mono 11 px, positioned 6 px right of the icon, 200 ms opacity fade-in. Labels: "Dashboard" / "Components" / "Brief" (renamed from "Observatory" — first item label changed at the user's request even though Activity icon stays the active-state icon for the live canvas).
- **Four new wireframes + shared primitives.** Built `components/wireframes/wireframePrimitives.tsx` with `WireframeBar`, `WireframeCard` (children-accepting), `WireframeButton` (primary | secondary), `WireframeInput`, `WireframeToggle`. Chose HTML/CSS over SVG — page-substrate wireframes are layout-heavy (centered max-widths, two-column layouts, four-up grids) and flex/grid expresses that more directly than SVG transforms. Built `OnboardingWireframe` (centered ≤ 480 px content with 4 progress dots + title + 2 inputs + toggle row + Back/Continue), `SettingsWireframe` (180 px nav rail with one accent-bordered active item + form-row right panel), `DashboardWireframe` (4-up metric cards with sparklines + chart panel with ghost polyline + activity feed), `ProjectViewWireframe` (4 column header bars + 5 gantt rows at varying offsets, two with low-opacity accent fills). Refactored `CanvasStage` into a generic `PageSubstrate` that wraps any `Wireframe` component with the heatmap + diagnosis overlay; Task Board kept its own substrate because it owns the `fixedIssues` morph prop.
- Captured `_review/phase-06-{wordmark,promptbar,task-board,onboarding,settings,dashboard,project-view}.png` and `phase-06-cursor-fly.mov` (4.0 s). Smoke script asserted: 5 page tabs, 5/3/3/4/2 hit-targets per page, hover opens diagnosis card on Onboarding, chip-1 still flies and lands the card on Task Board, Components tooltip visible on hover. Zero console / page errors throughout.

### What worked
- **`--font-mono-display` as a separate variable from `--font-mono`.** Geist Mono (display) for headlines + JetBrains Mono (monospace) for captions/IDs is a clearer contract than overloading one mono token. Designers can tune the display face without touching captions.
- **Single `OVERFLOW_BUFFER` corridor still works.** The diagnosis card's right-gap-overflow placement from Phase 4b survived the typography swap and the four new wireframes — every page's central zone still finds a clean RIGHT or LEFT placement on 1440. Verified by hovering the central zone on Onboarding and Settings (placement: right) and the corner zones on Dashboard (placement: left).
- **Spring-integrate the trailing label per frame.** Framer Motion's spring is great for component props, but `AIChase` is a single-rAF loop that drives `style.left/top` directly. The 4-line per-frame integration (`a = k·(target − x) − c·v`; `v += a·dt`; `x += v·dt`) gives the same trailing feel without dragging in a motion-component layer. Captured at headless 60 fps (Playwright video frame rate, not the live rAF) the label is visibly behind the dot during fly and snaps to it within ~80 ms after fly ends — exactly the "soft trail" the spec called for.
- **HTML/CSS wireframes compose cleanly.** Onboarding's centered max-width form, Settings's nav-rail-plus-panel, Dashboard's grid + flex hybrid — none of these would have been pleasant to express in SVG. The blueprint vocabulary still reads as one substrate because the primitives keep paint to `--cream` / `--warm-gray-100` / 35 %-slate text bars.
- **Generic `PageSubstrate` wrapping any wireframe.** The four new pages share one component plus a `WIREFRAMES` lookup keyed by the issues.json `page` field. Adding a hypothetical "Components page" wireframe would mean: build the wireframe component, add one entry to `WIREFRAMES`, done.
- **Re-collapse JSON arrays after editing.** `JSON.stringify(data, null, 2)` exploded every `pages` and `trend` array onto multiple lines. A simple regex pass over the stringified output collapsed string/number-only arrays back to single lines, keeping the components.json diff to `+14 / −14` Team-Members removals instead of a whole-file rewrite. Saving this for any future bulk JSON edit.
- **Smoke script disambiguated by parent label.** `getByRole("button", { name: "Dashboard" })` matches both the rail tooltip target (aria-label) and the page tab text now that the rail label changed from "Observatory" to "Dashboard". Scoping with `page.getByLabel("Pages").getByRole(...)` resolved it cleanly. General lesson: with overloaded text labels, scope to the parent landmark first.

### What broke / what to know
- **Pre-existing TypeScript errors are still pre-existing.** `tsc --noEmit` reports 4 errors — `chipMap.ts` `ChipAction` discriminated union not narrowed in `app/page.tsx:183`, and three `R` type sites in `TaskBoardWireframe.tsx` where `h` is omitted on `TextBar` defaults. Verified by `git stash + tsc + git stash pop` that these existed at the Phase 5 commit and are not regressions. Worth fixing in a future cleanup pass.
- **Onboarding zone overlap blocks Playwright hover-by-`first()`.** ISS-001 (50 %, 85 %, 11.2k users → biggest radius) and ISS-005 (50 %, 68 %, 8.9k users) overlap in DOM stacking. `[data-zone-id]:first-of-type` resolves to ISS-001 but ISS-005 is rendered later so it intercepts the hover. Fix in the smoke script: hover by explicit `data-zone-id="ISS-012"` (top of canvas, no overlap). The actual user experience is fine — the "later sibling = on top" is what makes ISS-005 hoverable in its visible region. If a future phase wants to make every zone independently hoverable inside an overlap, the overlay would need a closest-center or pointer-events-fragmenting strategy. Not needed for Phase 6.
- **Dot fade-in scale change matters more than expected.** The Phase 4 dot just popped at scale 1; flipping to 0.6 → 1.0 over 240 ms is the difference between "an arrow appeared" and "an attention focused." The spec called this out and the user was right. The hold-100ms-then-show-label beat is also load-bearing — without it, the label appears mid-dot-fade and reads as part of the dot's entrance, not as a separate element.
- **Three-beat ending ("label gone, dot pulses, dot dissolves") added 200 ms to total cursor-fly time.** Was 1.78 s, now 1.98 s. The pulse is now alone (no concurrent label fade) and the 60 ms breath before dissolve is felt. Cost: card opens 200 ms later. Worth it — the new ending reads as a deliberate landing, not a simultaneous collapse.
- **Wordmark sizing.** First pass used Geist Mono 600 at 18 px (matching the old Instrument Serif italic 18 px). Felt slightly heavy in mono. Tuned to 17 px with `letter-spacing: -0.02em` per the spec; reads confidently without shouting. Documented here so the next session doesn't drift it.
- **The Pulse-is-looking label trail is invisible if the chip and zone are close together** (e.g., chip-3 → ISS-014). Spring damping settles within ~80 ms, so over short flights the label is essentially co-located with the dot. Acceptable — the trail is a long-flight beat, and short flights have other cues (the dot pulse on landing). Documenting in case a future phase introduces same-row chip-to-zone shortcuts.

### Lessons for next session
- **One mono variable per role, not one mono variable.** Splitting `--font-mono-display` from `--font-mono` made the typography flip a one-line tweak per use site instead of an "is this caption mono or display mono?" question every time. Keep this pattern when adding any new font role.
- **Per-frame spring math beats motion components for low-level rAF code.** When you're already inside a `requestAnimationFrame` loop driving `style.left/top` directly, integrating a spring per-frame is 4 lines and zero new mounting cost. Reserve `motion.div` springs for component-level animations (the wireframe morph) where the layout machinery is already involved.
- **Discrete beats > parallel choreography for "AI is doing something" cinematography.** Phase 4 had label fade + pulse + dissolve all overlapping; Phase 6 separates them into label-out → pulse → breath → dissolve. The separation reads as deliberate sequencing rather than a busy collapse — and it actually makes the entire interaction feel _slower_ even though it's only 200 ms longer, because the eye gets discrete beats to land on.
- **HTML wireframes are fine substrates.** TaskBoardWireframe set the SVG precedent in Phase 2; the four Phase 6 wireframes use HTML primitives. The blueprint reads coherent across both because the paint vocabulary (`--cream` cards, `--warm-gray-100` borders, slate text bars at 35 %) is identical. Substrate ≠ rendering technology — substrate = paint vocabulary.
- **Bulk-edit JSON without exploding the formatting.** Any time `JSON.stringify(data, null, 2)` is the right tool but the file uses inline arrays, follow up with a regex pass that re-collapses arrays of primitives. Saved several hundred lines of pointless diff in components.json.
- **Smoke before mov.** The smoke script caught the Onboarding zone-overlap hover problem before the .mov was recorded. Saved a re-take. Standardize: any session that ships choreography should run a smoke script before recording.

### Files modified
- pulse/app/layout.tsx (Geist_Mono replaces Instrument_Serif; `--font-mono-display` token)
- pulse/app/globals.css (removed `--font-serif`, added `--font-mono-display` to `@theme inline`)
- pulse/app/page.tsx (typography swaps at wordmark + friction panel + tab cleanup; PromptBar rewrite; PAGES list 5 entries; LeftRail tooltip-on-hover; ArrowRight icon import)
- pulse/components/canvas/CanvasStage.tsx (generic `PageSubstrate` wraps any `Wireframe`; `WIREFRAMES` lookup; placeholder fallback uses Geist Mono)
- pulse/components/diagnosis/DiagnosisCard.tsx ("via" pill prefix → plain Geist Sans, removed italic-serif)
- pulse/components/ai/AIChase.tsx (rewrite — discrete beats, scale 0.6→1.0 fade-in, spring-trailing label, 60 ms breath before dissolve)
- pulse/components/wireframes/wireframePrimitives.tsx (new — `WireframeBar` / `Card` / `Button` / `Input` / `Toggle`)
- pulse/components/wireframes/OnboardingWireframe.tsx (new)
- pulse/components/wireframes/SettingsWireframe.tsx (new)
- pulse/components/wireframes/DashboardWireframe.tsx (new)
- pulse/components/wireframes/ProjectViewWireframe.tsx (new)
- pulse/data/issues.json (removed ISS-017 Team Members entry)
- pulse/data/components.json (stripped "Team Members" from 13 `pages` arrays; preserved single-line array formatting)
- pulse/_review/shoot-phase-06-stills.mjs (new — 7 stills script)
- pulse/_review/record-phase-06-cursor-fly.mjs (new — 4 s mov)
- pulse/_review/smoke-phase-06.mjs (new — page-tab count, hit-target counts, hover-card, chip-1 fly, sidebar tooltip)
- pulse/_review/phase-06-wordmark.png (new)
- pulse/_review/phase-06-promptbar.png (new)
- pulse/_review/phase-06-task-board.png (new)
- pulse/_review/phase-06-onboarding.png (new)
- pulse/_review/phase-06-settings.png (new)
- pulse/_review/phase-06-dashboard.png (new)
- pulse/_review/phase-06-project-view.png (new)
- pulse/_review/phase-06-cursor-fly.mov (new — 4.0 s)
- pulse/learnings.md (this entry)

---

## Session 2026-04-26 — contract change

**2026-04-26 — contract change**
- Observation: the previous session-entry template (What was attempted / What worked / What broke / Lessons / Files modified) is descriptive — it logs a session as a story rather than as guidance the next session can act on. By the end of Phase 5 the file was 350+ lines and a future session reading it had to re-derive the takeaways from prose paragraphs.
- Action: switched the contract to Observation / Action / Confidence triplets. Each entry now states a concrete rule for the next session up front, with a confidence rating so high-confidence learnings can be acted on directly while low-confidence ones get re-verified before use. Past entries keep their old format (do not rewrite history); new entries from this session forward use the new format.
- Confidence: High

**2026-04-26 — contract change**
- Observation: confidence ratings need explicit semantics or they decay into "everything is High." Without a definition, the writer drifts toward over-confidence and the rating loses signal.
- Action: pinned the rating semantics in CLAUDE_pulse.md — High = directly verified this session; Medium = strong inference from one data point; Low = speculation. The rating reflects how the lesson was earned, not how strongly the writer feels about it.
- Confidence: Medium

### Files modified
- ~/Desktop/Pulse/CLAUDE_pulse.md (rewrote THE LEARNINGS.MD CONTRACT section — new template, added confidence-rating semantics, kept session-start rule)
- pulse/learnings.md (this entry — first use of the new format)

---

## Session 2026-04-26b — Phase 7a: Heatmap layer system (Friction / Rage / Dead / Attention)

**2026-04-26 — Hit-targets at heatmap edge silently extended past the canvas card**
- Observation: ISS-013 (NotificationBadge, 92 %, 5 %) on Dashboard had a 106 px hit-target whose top edge sat ~22 px above the canvas-card top — invisible on the cream substrate, but `pointer-events: auto`. Phase 6 layout had no interactive elements directly above the canvas card, so this was a latent bug. Phase 7a added the LayerToggle row directly above the canvas at `mt-10`, and the ISS-013 hit-target physically intercepted clicks on the Friction radio button. Playwright caught it: "ISS-013 from <div class='mt-6 side-grid'> subtree intercepts pointer events" with the radio button as the click target.
- Action: split the DiagnosisOverlay into two layers — a `position: absolute, inset: 0, overflow: hidden` clip-wrapper around the hit-target buttons, and the diagnosis card + leader line as siblings *outside* that clip so they remain free to render into the right-gap corridor (the Phase 4b 72 px overflow corridor still works). The visible heatmap canvas was already clipped to its element bounds, so this only constrains the hit-test geometry — no visual change. Future-proof: any new interactive surface above the canvas will not be intercepted by edge zones.
- Confidence: High

**2026-04-26 — Per-layer 4-stop palettes inside HeatmapLayer beat new CSS tokens**
- Observation: the spec called the heatmap palettes "Rage / Dead / Attention" with 4 OKLab-interpolated stops each. Friction already reads its anchors from `--friction-*` tokens at runtime. Tempting to add 12 more tokens (`--rage-*`, `--dead-*`, `--attention-*`) for symmetry. But those tokens have no other consumer — the layer-pill dot indicator uses the *summary* color (`--sev-critical`, `--sev-medium`, `--sev-info`), not the palette mid-stops. Adding tokens nobody reads is just noise.
- Action: kept Friction reading from CSS tokens (the LUT may need theming when the dark palette ships) and put Rage / Dead / Attention anchors as `const` arrays inside `HeatmapLayer.tsx`. One file, one source of truth, and the palette dot mapping in `LayerToggle.tsx` continues to use existing semantic tokens (`--friction-hot`, `--sev-critical`, `--sev-medium`, `--sev-info`).
- Confidence: High

**2026-04-26 — Cross-fade by capturing prev-layer + wall-clock timestamp, not per-frame interpolation**
- Observation: when the user clicks a new layer mid-fade, the naive approach (per-frame lerp of a single blend factor) snaps to the new layer's prev (which is the not-yet-finished old layer). Two-state ref pattern handles this cleanly: `prevLayerRef` captures whatever was current at the moment of the change, and `layerChangeMsRef` stores the timestamp. The rAF loop reads `(now - changeStartMs) / 400` and clamps. When the change happens mid-fade, capturing `prevLayerRef = layerRef.current` (which is itself the eased state) keeps the visual continuous — no snap.
- Action: built `layerBlend(now)` and `sampleLut(heat, blend)` helpers inside the rAF effect. `sampleLut` interpolates two precomputed LUTs RGB-wise per gradient stop. Per-zone `layerMult(z, blend)` does the same for the multiplier. Both fall back to a fast path when `blend ≥ 1` (no transition active). Reduced-motion branch sets `layerChangeMsRef = null` immediately so there's no fade pass — a single render snaps the new layer in.
- Confidence: High

**2026-04-26 — Attention palette reads faint when composited via `multiply` over cream**
- Observation: the four palettes are visually distinct (coral / red / amber / blue) but the Attention layer reads noticeably more subdued than the click layers. Three compounding causes: (1) Attention's mid-anchor `#9CC4EE` is much lighter than Dead's `#F8C969` or Rage's `#F7857F`, so a moderate-intensity radial samples a paler color; (2) `mix-blend-mode: multiply` darkens cream most when multiplied with warm reds/ambers — cool blues just shift the cream toward gray-blue without much value drop; (3) on Task Board, the highest Attention multiplier on a today-peaking zone is ISS-002 at 0.25 (the spec deliberately set this low because KanbanColumn's pain is rage-clicks, not attention dwell). The result is technically faithful to the data — just borderline-readable on a casual glance.
- Action: shipped as-is for review. Two ways to brighten if reviewer wants: (a) shift Attention anchors so the mid-stop is darker (e.g., `#6B9DDB` instead of `#9CC4EE`) — keeps the cool reading but multiplies harder; (b) hand-up the Task Board attention multipliers for ISS-002 / ISS-007 (currently 0.25 / 0.30) — but that breaks the data narrative. (a) is one-line; (b) is data-side. **Flagged in the report — recommend (a) before iterating.**
- Confidence: Medium

**2026-04-26 — Layer-multiplier of 0 cleanly hides a zone (verified by α probe)**
- Observation: a zone with `layerIntensities[currentLayer] = 0` should not paint. ISS-018 (Dashboard EmptyState) has `rageClicks: 0`, `deadClicks: 0`, `attention: 0.2`. Center pixel α at (50 %, 60 %) on Dashboard: Friction = 49, Rage = 11, Dead = 3, Attention = 22. The α=11 / α=3 readings on Rage/Dead are *not* ISS-018 leaking — they're ISS-011's bloom edge (ISS-011 sits at 50 %, 55 %, 5 % away, with rageClicks=0.5 / deadClicks=0.15). Verified by the relative drop: ISS-018's contribution ≈ 27 (49 – 22 attention floor) → 0 on rage/dead. Bail-out at `intensity < ZONE_VISIBLE_EPSILON = 0.01` in `drawZone` skips the whole `createRadialGradient` call when the layer multiplier zeros out, so the zone really does not paint at all.
- Action: smoke-test now uses *relative* drops (`R < F * 0.4`) instead of absolute thresholds. Saved a chase next time two zones overlap and a future smoke probes through both.
- Confidence: High

**2026-04-26 — Smoke-before-shoot caught the layout intercept; would have lost a take otherwise**
- Observation: same lesson the Phase 6 entry already saved — running `smoke-phase-07a.mjs` before recording the toggle-mov caught the ISS-013-vs-Friction click intercept. If I'd recorded first, the .mov would show a stuck cursor failing to click "Friction" mid-sequence, and I'd have spent five minutes wondering whether the mov rig broke before realizing the page itself broke.
- Action: keeping the doctrine. Every choreography phase ships with a smoke script that exercises every interactive surface, and the smoke runs before any artifact capture. New addition: the smoke now probes heatmap canvas pixels directly (`getImageData` α at zone center) — same trick from Phase 4b, scaled to a multi-state grid.
- Confidence: High

### Files modified
- pulse/data/issues.json (added `layerIntensities` to all 17 active issues)
- pulse/components/canvas/LayerToggle.tsx (new — radio-group with VIEW label + 4 colored-dot pills)
- pulse/components/canvas/HeatmapLayer.tsx (added `layer` prop; 4 precomputed LUTs; per-layer multiplier; 400 ms cross-fade via prev-layer ref + wall-clock blend; `LayerIntensities` type export)
- pulse/components/canvas/CanvasStage.tsx (threads `layer` to HeatmapLayer + DiagnosisOverlay; maps `layerIntensities` into `HotZone[]`)
- pulse/components/diagnosis/DiagnosisCard.tsx (added `layer` prop; `LAYER_PREFIX_BY_LAYER` map; cross-fade key now `${isFixed}|${layer}`)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (threads `layer` to card; new clip-wrapper around hit-targets so edge zones can no longer intercept clicks above the canvas card)
- pulse/app/page.tsx (lifted `layer` state; placed `<LayerToggle>` right-aligned in same flex row as page tabs; threaded layer through `Canvas` → `CanvasStage`)
- pulse/_review/smoke-phase-07a.mjs (new — radio count, default state, layer-prefix copy assertion, per-layer α probe with relative-drop check)
- pulse/_review/shoot-phase-07a-stills.mjs (new — 4 layer stills on Task Board)
- pulse/_review/record-phase-07a-toggle.mjs (new — 5 s cross-fade tour)
- pulse/_review/phase-07a-friction.png / rage.png / dead.png / attention.png (new)
- pulse/_review/phase-07a-toggle.mov (new — 5.32 s)
- pulse/learnings.md (this entry)

**2026-04-26 — Attention palette tightened (mid + deep stops deepened)**
- Observation: the initial Attention palette (`#E0EFFB → #9CC4EE → #4F7BD9 → #1A2E6B`) read too pale on cream paper — multiplied-darkness was barely-there at the moderate intensities Task Board produces today (highest current attention multiplier for a today-peaking zone is ISS-007 at 0.30). The mid stop `#9CC4EE` was the bottleneck: most blooms sample mid-LUT at low-to-moderate intensities and that's where the multiply-darkness needs to land.
- Action: tightened to `#E0EFFB → #6B9DDB → #4F7BD9 → #14224F`. Mid `#9CC4EE → #6B9DDB` makes the moderate-intensity middle of the gradient noticeably darker against cream; deep `#1A2E6B → #14224F` gives the (rarer) high-intensity centers a stronger landing. Light end `#E0EFFB` and the third stop `#4F7BD9` unchanged — keeps the cool reading and avoids forcing dark-mid → bright-3rd → dark-deep oscillation in the LUT.
- Confidence: High

#### Files modified (palette pass)
- pulse/components/canvas/HeatmapLayer.tsx (`ATTENTION_ANCHORS` mid + deep deepened)
- pulse/_review/phase-07a-attention.png (re-shot)
- pulse/_review/phase-07a-toggle.mov (re-shot — 5 s tour through all four layers with the new attention palette)

---

## Session 2026-04-26c — Phase 7b: Diagnosis card depth (evidence + sparkline + related-issue handoff)

**2026-04-26 — Card grew from 6 to 8 rows; 8 px row gaps + 1 hairline kept it scannable, not crowded**
- Observation: the spec called for adding component anchor (with production usage), evidence strip (3 stats), 32 px sparkline + caption, and related-issue chips on top of the existing title / diagnosis / via-pill / CTA rows. Naive 16 px row gaps would have stretched the card past 480 px tall on issues with related chips, fighting the canvas-card height. 8 px gaps + a single hairline divider between the evidence strip and the sparkline kept the metrics-vs-trend separation legible while keeping ISS-002's broken-state card under ~440 px (verified via crop dimensions: 320 × ~430 inner).
- Action: every row uses `marginTop: 8` (only the diagnosis paragraph uses 8 px because rows 2 & 3 read as a tight title+lede pair). The hairline (`var(--warm-gray-50)` at 1 px) lives between row 4 (evidence) and row 5 (sparkline) as the spec explicitly called for — the only divider in the card. Diagnosis paragraph clamps to **3 lines** when related chips are present (which is the common case — 16 of 17 issues have at least one), **4 lines** otherwise. The clamp drop from 4 → 3 saves ~22 px and stops the longest-text card from overflowing the 440 px target.
- Confidence: High (visually verified at full crop in `phase-07b-card-broken.png`)

**2026-04-26 — Pure-SVG sparkline at 32 px reads — but barely; the dot at the end is what makes it land**
- Observation: 32 px is small for a sparkline, especially a smoothed 7-point curve. The first pass without a dot at the last point felt like an abstract decoration — no clear "you are here" anchor. Added a 3 px filled `--accent` dot at the last point with a 320 ms-delayed fade-in (after stroke + fill complete). With the dot, the curve unmistakably *ends* at today, which is what makes the upward (or downward, in fixed state) gesture readable. The 8 % `--accent` fill below the line is mostly atmosphere — without it the chart is a polyline floating in space; with it the curve has a base it's growing from. 32 px is the floor — anything smaller and the smoothed curve loses too many shape cues. If a future phase wants a busier card, prefer to drop other rows before shrinking the sparkline.
- Action: shipped `Sparkline.tsx` as a pure-SVG component (no charting library) with Catmull-Rom-to-cubic-bezier smoothing, `getTotalLength()` + `strokeDashoffset` draw-in over 400 ms, fill cross-fade at 280 ms delay, dot fade at 320 ms delay. Same one-rAF-deferred-state pattern from the leader line so the CSS transition has a discrete before/after delta. `prefers-reduced-motion` collapses to a static render.
- Confidence: High

**2026-04-26 — 3-column evidence grid wants weighted columns; equal thirds truncate the projection cells**
- Observation: first pass used `gridTemplateColumns: "1fr 1fr 1fr"` — symmetric, simple, wrong. The TREND column carries the longest text in the row (especially in fixed state, where the projection is e.g. `+23% → −84%` = ~13 chars vs SESSIONS' 5-char `12.7k`). Equal thirds clipped the segment text *and* the trend projection's trailing `%`. Tightening the data (drop "this week" suffix, drop bullet from segment) helped but didn't fully solve it.
- Action: `gridTemplateColumns: "minmax(0, 0.85fr) minmax(0, 1fr) minmax(0, 1.15fr)"` weighted by typical content length: SESSIONS short, SEGMENT medium, TREND longest. Combined with `fontSize: 11.5` + `letterSpacing: -0.005em` on the values, every variant including the fixed-state projection (`12.7k → 2.4k` / `71% → 22%` / `+23% → −84%`) renders without ellipsis at 320 px card width. The `minmax(0, ...)` is load-bearing — without it CSS grid lets columns expand past the container if content is wider, breaking the card border.
- Confidence: High

**2026-04-26 — Related-issue handoff: keep the related set same-page, defer setOpenZoneId by one rAF**
- Observation: spec called for clicking a related-issue chip to "close current, open new at the new zone with same animation system." Two friction points: (1) some existing `relatedIssueIds` pointed across pages (e.g., ISS-006 Dashboard → ISS-015 Project View), which would require switching the active page substrate AND opening a card — too much choreography for one click; (2) calling `setOpenZoneId(null)` then `setOpenZoneId(newId)` synchronously gets batched by React into a no-op (state goes from id-A → id-B with no null in between, so the leader line never retracts and the card never restages). Behavior looked instant-but-broken — the card content swapped without the leader line moving.
- Action: (1) re-authored the four cross-page `relatedIssueIds` to point at same-page issues that share component/theme; ISS-006 → ISS-011 (both Dashboard, both about persistence), ISS-009 → ISS-015 (both Project View, both navigation), ISS-013 → ISS-011 + ISS-018 (all Dashboard), ISS-015 → ISS-009 (both Project View). Also added a defensive filter in `CanvasStage.mapIssues` that only emits same-page related ids — if data drifts, the chip simply won't appear. (2) wrapped the new-id `setOpenZoneId(id)` in `requestAnimationFrame` so React commits the null first; the leader line retracts (200 ms grace + 180 ms exit), then the new card mounts with its 240 ms enter and the sparkline draws fresh. End-to-end handoff: ~620 ms, reads as a deliberate transition. **No cursor-fly intermediate** — the spec offered that as a stretch goal; shipped the simpler zone-to-zone slide for V1.
- Confidence: High (smoke + .mov capture both show the leader-line retract + redraw behavior)

**2026-04-26 — Tightening evidence labels at the data layer beat shrinking the visual at the component layer**
- Observation: first-pass evidence values like `"+23% this week"` and `"Mobile · 64%"` truncated badly. Two fix paths: (a) shrink the value font further (10 px or 11 px) until everything fits; (b) shorten the data so 12 px values fit naturally. (a) makes the most-important row in the new card the *least* readable. (b) keeps the typographic hierarchy intact and just costs a one-time data pass.
- Action: short-form spec — `recentSpike` as just the percentage (`+23%`, `Steady`, `−2%`); `topSegment` as `<Audience> <pct%>` with no bullet (`Trackpad 71%`, `Power user 58%`). Same data-driven philosophy as the Phase 4 chore that hand-set `peakDayOffset` per issue: when the visual is fighting the content, prefer to shape the content over compressing the visual.
- Confidence: High

**2026-04-26 — Crops are the only honest test for card density — full-page screenshots hide row collisions**
- Observation: `phase-07b-overview.png` at 1440 × 900 looked clean in every iteration, even when the evidence row was clipping `Trackpad · 7…` and the trend was clipping `+23% this …`. At full-page resolution the card is small and the eye reads it as a generic rectangle of text. Only the tight crop (`phase-07b-card-broken.png`, ~720 px wide rendered at 2× DPR) made the truncation immediately obvious.
- Action: every card-design iteration must include a tight `boundingBox()` crop screenshot, captured by reading the `[role="dialog"]` element's box and clipping with `PAD = 24`. Standardized in `shoot-phase-07b-stills.mjs`. Without the crop, density-vs-clipping bugs hide at full-page resolution.
- Confidence: High

### Files modified
- pulse/data/issues.json (added `evidence` + `trendData` to all 17 issues; rewrote 4 cross-page `relatedIssueIds` to be same-page)
- pulse/data/components.json (no change — `instanceCount` already exists; reused for productionUsageCount)
- pulse/components/diagnosis/Sparkline.tsx (new — pure-SVG smoothed 7-point sparkline with stroke draw-in + fill fade + last-point dot; reduced-motion branch)
- pulse/components/diagnosis/DiagnosisCard.tsx (full restructure — 8 rows: component anchor, title, diagnosis with layer prefix, evidence strip with weighted grid, hairline, sparkline + caption, via-principle pill, related-issue chips, CTA; `FIXED_EVIDENCE_BY_ID` for ISS-002 projection; `FIXED_TREND_TAIL` curve diving in last 2 points; `EvidenceStat` sub-component)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (threads `onRelatedClick` + `reducedMotion` to card; `CARD_HEIGHT_EST` raised from 230 → 360 to match new card height)
- pulse/components/canvas/CanvasStage.tsx (mapIssues now indexes components.json by name to attach `productionUsageCount`; resolves `relatedIssues` to `{id, component}[]` filtered to same-page; threads `onRelatedClick` + `reducedMotion` through both substrate variants)
- pulse/app/page.tsx (`onRelatedClick` callback: animateScrubberTo + `setOpenZoneId(null)` + rAF-deferred `setOpenZoneId(id)` so the leader line retracts and redraws around the swap; threaded through Canvas + CanvasStage)
- pulse/_review/shoot-phase-07b-stills.mjs (new — 3 captures: tight broken-state crop, tight fixed-state crop, full overview)
- pulse/_review/record-phase-07b-related.mjs (new — 5 s mov of ISS-002 → ISS-007 → ISS-002 handoff; `-sseof -5.4` trim)
- pulse/_review/smoke-phase-07b.mjs (new — card structure assertions, related-chip handoff, cross-page spot check on Onboarding ISS-012)
- pulse/_review/phase-07b-card-broken.png (new — tight card crop, broken state on ISS-002)
- pulse/_review/phase-07b-card-fixed.png (new — same card after morph, projected evidence visible)
- pulse/_review/phase-07b-overview.png (new — full 1440 page with card open, card-in-context)
- pulse/_review/phase-07b-related.mov (new — 5.4 s, related-chip handoff in both directions)
- pulse/learnings.md (this entry)

---

## Session 2026-04-26d — Capture-drop convention (~/Desktop/Pulse-Reviews)

**2026-04-26 — Capture artifacts now auto-drop to `~/Desktop/Pulse-Reviews/<phase>-review.zip`**
- Observation: every phase ended with the user struggling to find captured stills + movies because they live in `pulse/_review/`, three folders deep from the desktop. Even with the file explorer open, scrolling to the right `_review/phase-XX-*` files is friction the user paid every single review cycle. The repo copies are still useful (commit history of the demo), but the "fresh-from-this-run" handoff should land somewhere obvious.
- Action: created a one-time desktop drop folder `~/Desktop/Pulse-Reviews/` and a shared helper `_review/lib/drop-to-desktop.mjs` exporting `dropToDesktop(prefix)`. Every capture script (shoot-*, record-*) ends with `dropToDesktop("phase-XX")` which globs `_review/phase-XX-*.{png,mov,jpg,webm}`, zips them flat with `-j`, and writes `~/Desktop/Pulse-Reviews/phase-XX-review.zip`. The script's final stdout line is the absolute path so the user can copy-paste it. Idempotent: re-running a script overwrites the existing zip (no stale union of old + new).
- **For all future phases:** every shoot-phase-*.mjs and record-phase-*.mjs MUST end with `dropToDesktop("phase-XX")`. The Phase 7b scripts (`shoot-phase-07b-stills.mjs`, `record-phase-07b-related.mjs`) are the canonical templates — copy from them when starting a new phase.
- Confidence: High (verified by running `shoot-phase-07b-stills.mjs` end-to-end; zip contains all 4 artifacts at `/Users/rotemgotlieb/Desktop/Pulse-Reviews/phase-07b-review.zip`)

### Files modified
- pulse/_review/lib/drop-to-desktop.mjs (new — `dropToDesktop(prefix)` helper)
- pulse/_review/shoot-phase-07b-stills.mjs (calls `dropToDesktop("phase-07b")` at end)
- pulse/_review/record-phase-07b-related.mjs (calls `dropToDesktop("phase-07b")` at end)
- ~/Desktop/Pulse-Reviews/ (new directory; outside the repo)
- ~/Desktop/Pulse-Reviews/phase-07b-review.zip (new — Phase 7b artifacts retroactively bundled)
- pulse/learnings.md (this entry)

---

## Session 2026-04-26e — Phase 7c: Side-by-side compare (broken vs fixed)

### What was attempted
- Added a second tier of "see the fix" affordance: a `⇄ Compare side-by-side` button on the diagnosis card, sitting above the primary `Show me the fix →` CTA. Surfaces on every issue card. For ISS-002 (the only morph-supported issue) it opens a fullscreen Compare overlay; for any other issue it surfaces a `setToast("Side-by-side compare available for KanbanColumn — coming soon for this issue.")`. Threaded `onCompare?: (id: string) => void` through `DiagnosisCard → DiagnosisOverlay → CanvasStage → app/page.tsx`.
- Built `components/compare/CompareView.tsx` — a `position: fixed; inset: 0` paper-bleed overlay with role="dialog" aria-modal="true". Top bar (64 px sticky) carries a back chevron + "Back to canvas", a centered title (`{issue.title}` Geist 600 16 px) with mono `KANBANCOLUMN · ISS-002` subtitle, and an inert Camera placeholder on the right. Body: two `--cream` cards in a 1:1 grid with 32 px column-gap, each labeled `BEFORE` (slate) / `AFTER` (--friction-cool). Each card hosts the same wireframe + heatmap stack as `TaskBoardSubstrate`: `<TaskBoardWireframe fixedIssues={...}/>` plus `<HeatmapLayer zones layer fixedIssues currentTime isDragging/>` — but no DiagnosisOverlay (no hover hit-targets in compare). LEFT renders broken (`fixedIssues=[]`); RIGHT renders fixed (`fixedIssues=["ISS-002"]`) so both the morph-to-fix substrate transform and the `FIX_COOL_FACTOR=0.15` heatmap cooling apply on the right.
- Below the canvases: a single shared `<Scrubber>` driving the parent's `currentTime`. Drag → both heatmaps re-render simultaneously; same-component-instance behavior, no second timeline. Below the scrubber: an evidence comparison strip, three columns (SESSIONS / TOP SEGMENT / TREND) with `before → after` triplets (Geist 500 18 px values, mono 11 px labels, mono `→` arrow in `--friction-cool`). Pulled from a hardcoded `COMPARE_EVIDENCE_BY_ID["ISS-002"]` table — same numbers as `DiagnosisCard`'s `FIXED_EVIDENCE_BY_ID` but rendered larger and as paired rows.
- Layer is locked at the value the home view had when compare opened. CompareView doesn't render a LayerToggle; the prop just travels in. Hot zones inside compare are not interactive (no hover overlay) — the user's attention sticks on the compare itself.
- Choreography: parent fades home `<main>` to opacity 0 over 180 ms (`pointer-events: none`, `aria-hidden`). Compare overlay enters with opacity 0→1 + translateY 12→0 over 240 ms. Scrubber + evidence strip fade in 140 ms after the canvases land (220 ms opacity ease) so the canvases register as the figure first. Esc / Back triggers a 200 ms compare fade-out, then unmounts; home main fades back in over 180 ms. `prefers-reduced-motion` snaps both directions.
- A11y: Esc closes; the back button is the first tab stop inside compare; the Camera placeholder is `disabled` (still tab-reachable for parity but inert). Compare view is `role="dialog" aria-modal="true" aria-labelledby={titleId}`.
- Captures via Playwright + ffmpeg, dropped through the `dropToDesktop("phase-07c")` helper:
  - `phase-07c-compare-rest.png` (default scrubber = today)
  - `phase-07c-compare-mid-week.png` (Shift+ArrowLeft × 3 → 3 days back)
  - `phase-07c-entry.mov` (6.4 s — card open → click Compare → enter → drag scrubber → Esc → home returns with card still open)
- Reviewer notes addressed (per spec):
  - **Layer-locked inside compare felt right.** Locking forces the user to commit to a lens before entering compare, which keeps the compare reading as a deliberate *moment* rather than a configurable workspace. If we'd shipped a layer toggle inside compare it would have invited tinkering and pulled focus from the side-by-side itself. Confidence: High.
  - **Evidence strip below the scrubber does not compete with it.** The scrubber strip is `--warm-gray-50` chrome with mono 10 px ticks; the evidence strip is unboxed Geist text on bare `--paper`. Different surface, different typeface — they read as different objects. Confidence: Medium (verified at 1440; not stress-tested at 1280 where the side-stacking layout might force a reflow under both elements).
  - **Compare entry choreography reads as deliberate.** Frame-by-frame extraction at 10 fps shows: 0.7 s home-with-card → 0.8 s compare canvases landed but scrubber/evidence still fading in → 0.9 s scrubber fully visible → 1.0 s+ ready to drive. The 140 ms gap between canvases-landed and scrubber-visible is the moment that reads as deliberate; without it the whole UI would arrive in one block and look snappier-than-intentional. Confidence: High.

### What worked
- **Reusing `TaskBoardWireframe` + `HeatmapLayer` directly inside CompareView.** Both already accept `fixedIssues` as a prop and apply the morph + cooling internally — passing `[]` to LEFT and `[issueId]` to RIGHT was the entire diff. No special "compare mode" prop was needed on either component. Two `<HeatmapLayer>` instances run their own rAF loops independently; per-zone phase-offset hashing in `phaseFromId` already prevents the two heartbeats from strobing in unison even at identical layer + zone configurations. Confidence: High.
- **`fixedIssuesRef.current` initializing the per-instance `fixFactor` to 0.15 means the AFTER side mounts already-cooled.** No "broken→cooled" animation runs when compare opens — the right canvas just is cool from the first frame. This was the right behavior: if compare animated AFTER from hot to cool on entry, the user's eye would track that motion instead of the side-by-side comparison. Confidence: High.
- **Re-pinning `openZoneId` to the compared issue on Compare close.** First pass had a subtle bug: the diagnosis card's hover-close timer fires on `pointerLeave` of the zone hit-target with a 200 ms grace. When the user hovers ISS-002, then moves to click `.cta-compare`, the cursor leaves the zone → timer starts → 200 ms later (compare already open, home `<main>` `pointer-events: none`), the timer fires `onOpenChange(null)`. The card was thus closed under the hood while compare was visible, and home returned with no card. The first capture caught this — frames 50–60 showed home + zone but no card. Fix in `onCompareClose`: snapshot `compareIssueId` and `setOpenZoneId(id)` before clearing. Now the home returns with the card pinned to the same zone, leader line and all. Confidence: High.
- **Scrubber state owned by `app/page.tsx`, threaded into CompareView as a prop.** Drag inside compare mutates the same `currentTime` the home heatmap reads — closing returns the user to the time they had set (the mid-week capture proves it). No state duplication. Confidence: High.

### What broke
- **Pre-existing TS errors in `TaskBoardWireframe.tsx` (3) and `app/page.tsx` (1, in chipMap union narrowing) appear under `tsc --noEmit` but are not introduced by Phase 7c.** Verified by `git stash` + re-running tsc on the parent commit `461a035` — the same four errors. Phase 7c adds zero TS errors. We've been carrying these for a while; they don't block runtime. Will batch-fix in a future polish pass.
- **First entry-recording trim used `-sseof -5.4` (Phase 7b template) but the Phase 7c sequence needs a longer dwell on the returned card.** Bumped to `-sseof -6.4` and added a 5.5–6.0 s dwell after Esc. Now the .mov ends on a clear "card is back, scrubber is at mid-week, leader line is drawn" beat instead of cutting on the exit cross-fade. Lesson for future hero captures: budget at least a 0.6 s post-exit dwell so the return state is the final freeze frame.
- **Ran `node _review/record-phase-07c-entry.mjs` from the wrong cwd once (`/Users/rotemgotlieb/Desktop/Pulse` instead of `/Users/rotemgotlieb/Desktop/Pulse/pulse`).** The lib/drop-to-desktop.mjs import resolves relative to the script file, not cwd, but the script still failed with MODULE_NOT_FOUND on the *outer* path because the script path was relative. Always `cd pulse/` before invoking review scripts (this is the same lesson as session 1 — it keeps coming back).

### Lessons for next session
- **Compare view is the case-study hero shot.** It demonstrates the full Pulse loop in a single frame: heatmap as diagnosis (BEFORE), wireframe morph as projected fix (AFTER), shared time as the connective tissue, evidence strip as the receipt. When future phases pull from this for video edits, lean on the mid-week capture rather than the rest capture — the mid-week shows the heatmaps DIFFER, which is the proof the comparison is doing real work.
- **`pointer-events: none` on a fading-out parent breaks any hover lifecycle inside it.** The diagnosis card's 200 ms close grace is normally invisible because the cursor returns to the card before the timer fires; once the parent's pointer-events are off, the timer fires unobstructed. For any future overlay-style screen takeover, audit hover-close timers in the underlying tree and either cancel them on takeover entry or restore them on takeover exit. Phase 7c chose the latter (restore `openZoneId` on close) because it's a one-line fix at the boundary; canceling would have required threading a "freeze close timers" signal into DiagnosisOverlay.
- **Re-using a second `<Scrubber>` instance vs. sharing one via props.** Phase 7c uses a single Scrubber instance lifted into CompareView with the parent's `currentTime` threaded through. This was simpler than maintaining a "compare scrubber" alongside the home scrubber and keeping them in sync. Future "two views, one timeline" features should follow the same pattern: lift state once at the parent, render the timeline component once where it's needed, never duplicate.

### Files modified
- pulse/components/compare/CompareView.tsx (new)
- pulse/components/diagnosis/DiagnosisCard.tsx (Compare affordance row + `onCompare` prop + `.cta-compare` styles)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (thread `onCompare`)
- pulse/components/canvas/CanvasStage.tsx (thread `onCompare`)
- pulse/app/page.tsx (compareIssueId state + onCompare/onCompareClose; home main fades + ignores pointer events while compare is open; restore openZoneId on close)
- pulse/_review/shoot-phase-07c-stills.mjs (new — rest + mid-week stills)
- pulse/_review/record-phase-07c-entry.mjs (new — 6.4 s entry/exit movie)
- pulse/_review/smoke-phase-07c.mjs (new — quick smoke for the compare path)
- pulse/_review/phase-07c-compare-rest.png (new)
- pulse/_review/phase-07c-compare-mid-week.png (new)
- pulse/_review/phase-07c-entry.mov (new)
- ~/Desktop/Pulse-Reviews/phase-07c-review.zip (new — bundled capture)
- pulse/learnings.md (this entry)

---

## Session 2026-04-26f — Phase 8a: Issue deep-dive (shell + diagnosis + recommendations)

### What was attempted
- New route at `/issues/[id]` — server component reads issues.json + components.json, finds the matching record, joins `instanceCount` from the components dataset, and hands a single `DeepIssue` object to a client `DeepDiveClient`. Unknown ids render a small inline "Issue not found" with a back-to-canvas link rather than the default Next 404 chrome.
- Page layout, top-down: breadcrumb → issue header → hero metrics strip → AI diagnosis block → recommendation cards. Outer shell mirrors the home canvas (left rail duplicated to keep "DO NOT touch the home canvas" honest, paper background, 1280 px content max, 48–64 px side padding). No prompt bar — the deep-dive is a destination, not a query surface.
- Authored issues.json fields per issue: `deepDiagnosis` (string with `\n\n` paragraph separators), `reasoning` (3 bullets, each `{icon, text}` referencing a Lucide icon name), `recommendations` (array of `{title, difficulty, body, impact, effort, wcag?}`), and `heroMetrics` (`{affectedLabel, affectedSubtitle, sessions, sessionsSubtitle, sessionsTrend, confidence, confidenceSubtitle, impactValue, impactSubtitle}`). ISS-002 thorough — 5-paragraph diagnosis, 3 reasoning bullets citing Fitts's Law / 71% trackpad segment / 2.1-above-baseline click count, 3 recommendations spanning QUICK WIN → SIGNIFICANT CHANGE. Other 16 issues stubbed via a deterministic helper (`stub(issue)` in `_review/author-phase-08a-data.mjs`) that pulls from existing `evidence`, `confidence`, `recommendation`, and `affectedUsers` to manufacture stub `reasoning` + `recommendations` + `heroMetrics`.
- Hero metrics strip: single --cream card with `--shadow-float`, 20 px radius, 32 px vertical / 48 px horizontal padding, `grid-template-columns: repeat(4, minmax(0, 1fr))` with vertical hairlines (`border-left: 1px solid --warm-gray-50`) on columns 2–4. Sessions arrow color is data-driven from `sessionsTrend`: `up` → `--sev-critical`, `down` → `--friction-cool`, `flat` → `--slate`.
- AI diagnosis block: --cream bg, 20 px radius, hairline `--warm-gray-100` border, no shadow (the metrics strip carries weight; this card is more grounded). 40 px padding. Top label row: mono uppercase "AI DIAGNOSIS" + Sparkles icon at 14 px in --accent. Body splits `deepDiagnosis` on `/\n{2,}/` and renders each paragraph at Geist 16 px, line-height 1.6, max-width 680 px. Reasoning sits below in a hairline-bracketed band (`border-top` + `border-bottom` `--warm-gray-50`, 24 px vertical padding) with mono "REASONING" label + 3 icon bullets resolved through an `ICON_MAP` (`MousePointerClick`, `Users`, `Ruler`, `BarChart3`, `TrendingUp` — falls back to `BarChart3`). Below: enlarged via-principle pill (Geist 13 px "via" + mono 12 px principle) + a `?` HelpCircle button as the tooltip target hook (inert in 8a; the popover content lands in 8b).
- Recommendation cards: section heading "Recommended fixes" Geist 600 18 px + mono caption "RANKED BY PROJECTED IMPACT" beneath. Three `.rec-card` elements stacked with 16 px gap, --cream bg, 14 px radius, hairline border, 28 px padding. Top row: 24 px ink-filled number badge + Geist 600 17 px title + outlined difficulty pill on the right. Body Geist 14 px --graphite at line-height 1.6, indented to align with the title column (paddingLeft 38 = badge + gap). Bottom row: meta pills (impact / effort / wcag) on the left, "View implementation →" inert affordance on the right in --accent (deepens to --accent-ink on `.rec-card:hover`).
- Mount choreography on motion/react: header `delay 0, dur 0.36`; metrics `delay 0.18, dur 0.40`; diagnosis `delay 0.32, dur 0.42`; recs `delay 0.6 + i*0.08, dur 0.32` (cascading 80 ms). All transitions use the Pulse `--ease-base` cubic-bezier (0.32, 0.72, 0, 1). The severity dot ticks +5° on mount as the signature micro-touch (`initial: rotate -5, scale 0.92` → `animate: rotate 0` then resting transform `rotate(5deg)`). Reduced-motion path uses `initial={false}` on every `motion.section`/`motion.div`, snapping to the final state without the transition.
- Wired navigation: home canvas's "Show me the fix →" CTA — formerly the morph trigger via `setFixedIssues` — now `router.push('/issues/${id}')` for all issues. The morph-state visualization, `setFixedIssues`, and `onRevert` remain in the codebase (still passed to Canvas) so Phase 8b's Generate Fix panel can re-attach the trigger from the deep-dive page without any state-layer surgery. "View change details →" (only visible in fixed state, currently unreachable from the home canvas) was already wired to `/issues/[id]` and now resolves instead of 404ing.
- Captures dropped to `~/Desktop/Pulse-Reviews/phase-08a-review.zip`:
  - `phase-08a-deep-dive-full.png` (1440×900, scrolled to top — breadcrumb through diagnosis-paragraph-2)
  - `phase-08a-diagnosis.png` (tight crop on the AI diagnosis card via xpath ancestor-walk from "AI DIAGNOSIS" label, viewport bumped to 1440×1600 so the card fits in clip)
  - `phase-08a-recommendations.png` (tight crop spanning heading + all 3 cards, viewport bumped to 1440×2600 so the full section is in-clip — first attempt at 1800 only captured card #1 because Playwright clips by viewport, not document)
  - `phase-08a-mount.mov` (4.0 s — home canvas with ISS-002 card open → click "Show me the fix →" → soft route nav → staggered top-down mount → settle)

### What worked
- **Splitting the page into server (param resolution + JSON join) and client (`DeepDiveClient` for motion + interaction) kept the data-flow simple.** Server lookup also catches the `[id]` mismatch case before any client code runs, so the not-found state is a clean inline render rather than a useEffect-after-hydration check. Confidence: High.
- **Authoring stub data via a `stub(issue)` helper that reads existing fields was much faster than hand-authoring 16 records.** The stubs read coherently because they reuse the same `diagnosis`, `evidence`, and `confidence` already authored — the deep-dive page renders for any issue id with no broken-data states, and the only visible gap is depth (1 paragraph + 1–2 short recs). Future-phase authoring can replace stubs in place. Confidence: High.
- **Mounting `DeepIssue` data on the server and passing as a single prop avoids prop-drilling.** Subcomponents (`Header`, `HeroMetricsStrip`, `DiagnosisBlock`, `Recommendations`) take the slice they need; the entire page is one data graph. Adding Phase 8b's Generate Fix panel will plug into the same prop pattern. Confidence: High.
- **`paddingLeft: 38` on the rec-card body and bottom row aligns body + meta pills with the title column above.** 38 = badge width (24) + gap (14). Without this inset the body wraps under the badge and the pills float left, breaking the implied vertical column. Confidence: High.

### What broke
- **First recommendations crop captured only card #1 because Playwright clips screenshots by viewport, not document height.** The viewport was 1440×1800, the recs section ended around y=2200, and the clip silently clamped at the viewport bottom. Bumping the viewport to 1440×2600 fixed it in one shot. Lesson: any tight crop where the target's bottom edge sits below 1.5× the default viewport height needs an explicit viewport bump in the script, not just a clip computation. Confidence: High.
- **The script tried to land at `/tmp/pulse-author-deep.mjs` for the one-shot data injection, but the harness denies running scripts in `/tmp` whose contents it can't verify.** Moved into `_review/author-phase-08a-data.mjs` and re-ran. The repo-resident path is the right convention regardless — the script is a meaningful artifact of the phase, not throwaway. Future one-shot data scripts should land in `_review/` from the start.
- **Authored ISS-002's deep diagnosis at ~360 words across 5 paragraphs.** At 16 px Geist with 1.6 line-height and a 680 px max-width, the block reads dense. The capture (`phase-08a-diagnosis.png`) shows it doesn't feel oppressive — the hairline-bracketed REASONING block beneath provides a visual breath — but if the user comes back wanting it tighter, the lift would be: cut the trend paragraph (the metrics strip already says +23%; the reasoning bullets re-state it) and merge the affected-segment paragraph into the behavior paragraph. Confidence: Medium (longest issue; not yet stress-tested at 1280 width).

### Lessons for next session
- **Phase 8b's Generate Fix panel needs a home on this layout.** The current page ends at the recommendations section with 96 px of trailing breathing room. The Generate Fix panel can land at marginTop 48 below recommendations without re-flowing existing rows. The panel will likely re-trigger `setFixedIssues` from this page (state still exists in `app/page.tsx` — accessible via a callback or a new route param). Worth deciding early in 8b whether the morph plays on the deep-dive page itself (showing wireframe before/after inline) or routes back to the home canvas with the morph already applied.
- **The "View implementation →" affordance on each rec card is a hook that 8b will wire.** Currently a span with `cursor: default`. When wired in 8b, change to a button + add focus/keyboard handling — the hover-color-deepen behavior is already in place and should keep working unchanged.
- **The principle tooltip slot (HelpCircle next to the via-pill) is also 8b territory.** It's an inert button right now; turning it into a focused popover means deciding the trigger model (click vs hover, like the rest of the diagnosis card's interaction language) and the content source (a small `principles.json` dataset, or inlined in the `DeepIssue` type). The latter scales worse but keeps each issue self-contained.

### Files modified
- pulse/data/issues.json (added `deepDiagnosis`, `reasoning`, `recommendations`, `heroMetrics` to all 17 issues; ISS-002 thorough, others stubbed)
- pulse/app/issues/[id]/page.tsx (new — server component, JSON join, not-found state)
- pulse/app/issues/[id]/DeepDiveClient.tsx (new — full deep-dive layout: LeftRail dup, breadcrumb, header, hero metrics, diagnosis block, recommendations, mount staggers, severity dot tilt)
- pulse/app/page.tsx (`onShowFix` rewired from `setFixedIssues` → `router.push('/issues/${id}')`; `setFixedIssues` and `FIX_SUPPORTED` retained for `onCompare` + `onRevert`)
- pulse/_review/author-phase-08a-data.mjs (new — one-shot mutator that injected `deepDiagnosis` + `reasoning` + `recommendations` + `heroMetrics` per issue; ISS-002 thorough block hardcoded, others through `stub(issue)`)
- pulse/_review/shoot-phase-08a-stills.mjs (new — 3 captures: full deep-dive, diagnosis crop, recs crop; viewport-bump strategy for the recs crop)
- pulse/_review/record-phase-08a-mount.mjs (new — 4.0 s mount mov, home canvas → click → soft route nav → staggered settle)
- pulse/_review/phase-08a-deep-dive-full.png (new)
- pulse/_review/phase-08a-diagnosis.png (new)
- pulse/_review/phase-08a-recommendations.png (new)
- pulse/_review/phase-08a-mount.mov (new)
- ~/Desktop/Pulse-Reviews/phase-08a-review.zip (new — bundled capture)
- pulse/learnings.md (this entry)

---

## Session 2026-04-26g — Phase 8b: Issue deep-dive (Generate Fix panel + WCAG + Sessions + Related + tooltip)

**2026-04-26 — Pure-HTML/CSS diff renderer beat reaching for a syntax-highlight library**
- Observation: the spec called for "pure HTML/CSS, no syntax highlighter library" on the Generate Fix diff. Tempting to reach for `prism` or `highlight.js` for the +, −, context coloring, but those libraries impose tokenizers, language detection, and bundle weight that's wildly disproportionate to what the diff actually needs — three line-types with three colors. Built `DiffLineRow` as a `display: grid` with a 24 px marker column + 1fr text column, white-space: pre, marginInline + paddingInline negative trick to extend the row tint to the container edges. Add lines get an 8 % `--friction-cool` tint + `--ink` text; remove lines get an 8 % `--sev-critical` tint + `--graphite` strikethrough; context lines stay transparent with `--graphite` text. The whole diff component is ~50 lines, no dependencies, and matches the visual language of the rest of the deep-dive (warm-toned, hairline-bordered) without inheriting any "code editor" aesthetic that would clash with the editorial tone of the page.
- Action: shipped `DiffLineRow` + `DiffMetaPill` inline in `sections.tsx`. Three line-type variants in a single switch on `line.type`. Copy-to-clipboard formats with `+`/`-`/space prefix per line so the pasted output is a valid unified-diff fragment readable by `git apply --check` (untested for actual application — the spec explicitly authored placeholder line numbers and elided context, so the diff is illustrative, not applicable).
- Confidence: High

**2026-04-26 — Session evidence cards' bottom strip wraps unless flexed onto two lines**
- Observation: first pass made the bottom strip a single horizontal line: `USER #2841 · 0:42 · TRACKPAD` at mono 10 px. At 180 px card width minus 20 px padding, that's ~160 px of usable space — and the string measures ~150 px at 10 px mono with the four words and three middle-dots. *Just* fits in theory, but `flex` with `gap: 6` plus inter-word spacing pushed it over; the `USER` token wrapped to a new line on its own and the strip rendered as a two-line block with weird spacing — the worst of both options.
- Action: deliberately split into two lines: top = `userId` (e.g. `USER #2841`) in `--graphite`, bottom = `${duration} · ${device}` in `--slate`. Bumped padding to 5 × 10 px and tightened lineHeight to 1.25 so the strip holds two lines without growing taller than the previous single-line attempt. Both lines use `whiteSpace: nowrap` + (top line only) ellipsis so a too-long userId trims rather than wraps. The hierarchy reads better in two lines anyway — the user id is the identity; the duration + device is meta. Lesson for future tight-density labels: when content + format is right at the edge of fitting, split *deliberately* before letting flex wrap *accidentally*.
- Confidence: High (verified at 2× DPR; bottom strip captured in `phase-08b-deep-dive-bottom.png`)

**2026-04-26 — Principle tooltip on `--ink` reads cleanly against the `--cream` block, even at 320 px wide**
- Observation: spec called for `--ink` background + `--paper` text on the popover. Concern was that a fully-dark block dropped on top of a cream-toned page would feel like a foreign element — every other surface in Pulse is `--cream` / `--paper` / `--warm-gray-*`. But the dark popover actually *helps* the read: it signals "definitional context, not page content" without needing a label or border treatment. The contrast also makes the body copy land — at 12 px Geist with 80 % opacity the text reads cleanly against the dark background, and the title at 13 px / 100 % opacity has clear hierarchy. The shadow `0 8px 28px rgba(40,30,20,0.18)` is warm enough to feel native to the page palette even though the popover itself is the inverse.
- Action: kept the spec's color treatment unchanged. Added a small × close affordance in the top-right at 60 % opacity (so it doesn't compete with the title) — this gives the user a third way to dismiss alongside Esc and outside-click. The "Learn more →" link uses `--paper` at 85 % opacity to read as a discoverable but secondary action; `e.preventDefault()` keeps the placeholder `#` from jumping to top.
- Confidence: High (visual + functional — Esc, outside-click, × all close cleanly)

**2026-04-26 — height: auto on motion.div animates correctly, but the inner content needs its own y-translate for the "slides up" feel**
- Observation: the spec described the panel as "expand: height auto-grows, opacity 0→1, content slides up 8px → 0." motion-react's height: "auto" works (it measures the target height and animates to it), but a single motion.div doing both height *and* y-translate gets visually weird — the height grow is the page reflow (slow), and the content y-translate inside the same div would compete with the height transition. The slide-up happens *during* the grow rather than *after*, and the eye reads the two motions as fighting.
- Action: nested two motion.divs. Outer: `height: 0 → auto` + `opacity: 0 → 1` over 320 ms (the structural reveal). Inner: `y: 8 → 0` + `opacity: 0 → 1` over 280 ms with a 40 ms delay (the content materialization). The 40 ms delay lets the outer reflow start before the inner content registers, so the eye sees "panel opens, then content arrives" rather than "everything happens at once." Reduced-motion path snaps both to final state. Lesson: when motion has structural + content components, separate the wrappers — don't try to do it all in one transition.
- Confidence: High

**2026-04-26 — `whileInView` viewport entry-stagger reads as deliberate even when scroll happens fast in the .mov**
- Observation: WCAG, Sessions, Related all use `whileInView` with `viewport={{ once: true, margin: "-80px" }}` so they fade in on scroll-into-view rather than on initial mount. Concern was that the .mov capture script's smooth-scroll (~700–1100 ms per leg) would scroll past these sections so fast that the entrance transitions wouldn't read — they'd fire and finish before the section was on-screen, making the .mov feel mechanical.
- Action: tested on the captured 8 s .mov — the entrance transitions DO register because: (a) `margin: "-80px"` is a 80 px inset on each side of the viewport, so the IO fires when the section is 80 px past the top edge, giving the transition ~150–250 ms to play before the user's eye lands on the now-centred section; (b) the scroll itself isn't instantaneous — 700 ms easing means the section's centre passes through the viewport with the transition still running. Reading order: section enters bottom of viewport with whileInView triggering → smooth-scroll continues → section centres with transition finishing → eye lands on settled state. End result: every section feels like it "lit up" as the user reached it. Lesson worth keeping for any future scroll-driven section reveals.
- Confidence: High

**2026-04-26 — Smooth-scroll-into-view on panel expand needs to clamp `overflow > 0`, not always scroll**
- Observation: first instinct was to always scroll the page so the panel's bottom sits ~24 px above the viewport bottom, on every expansion. But for rec #1 in a top-of-page state, the panel is already entirely visible on expansion — scrolling at all would shove the rec card up out of frame, which is *worse* than not scrolling. The correct condition: scroll only when `panel.bottom > viewport.bottom - 24` (the panel actually overflows below the fold).
- Action: in `GenerateFixPanel`, after a 340 ms post-expand setTimeout (so motion has finished and bounding boxes are stable), measure `el.getBoundingClientRect().bottom`, compute `overflow = bottom - (innerHeight - 24)`, and `window.scrollBy({ top: overflow, behavior: "smooth" })` only if `overflow > 0`. Rec #2 and #3 panels (lower on page) trigger the scroll; rec #1 doesn't. The 24 px slack matches the "Verify in dev →" affordance's bottom-edge-to-viewport breathing room.
- Confidence: High

**2026-04-26 — Stub `implementations` for non-ISS-002 issues let the panel always open, just with a degraded body**
- Observation: spec said "Other issues' 'View implementation →' can show a single-line 'Diff preview coming soon' state inside the panel (same panel structure, empty state). Don't ship them as inert text — the panel always opens, just with degraded content for non-ISS-002 issues." The temptation was to render an inert affordance on non-ISS-002 issues to skip the panel, but that breaks the consistency promise. Authored `stubImplementations(issue)` in the data mutator that emits one `implementation` per recommendation with a single context-line `// Diff preview coming soon`. The panel renders identically (header + diff container + Verify-in-dev affordance) but the diff body shows the italicized "Diff preview coming soon" placeholder. Breakdown row hides because `diff.length <= 1` (the stub only has one line, so no point showing "0 files changed").
- Action: every issue id reaches the deep-dive page and every "View implementation →" expands into a working panel. ISS-002 gets the rich diff; others get the placeholder. Future authoring just replaces the stub diff in `implementations[i].diff`. Lesson: when degrading by data quality (not by feature flag), keep the *component shape* identical so the degradation is invisible at the layout level.
- Confidence: High

### Files modified
- pulse/data/issues.json (added `implementations` to all 17 issues; `wcagVerification` + `sessionEvidence` to ISS-002 only)
- pulse/data/principles.json (new — 16 UX principles with `body` + `learnMore` for the tooltip popover)
- pulse/app/issues/[id]/page.tsx (server resolves `relatedIssues` server-side from `relatedIssueIds`; reads `principles.json`; threads `principle` + `relatedIssues` into the client)
- pulse/app/issues/[id]/DeepDiveClient.tsx (extended `DeepIssue` type with 8b fields; `DiagnosisBlock` accepts principle tooltip props; help button is now interactive + anchored; `Recommendations` manages single-open `expandedIndex`; `RecommendationCard` accepts `implementation` + `expanded` + `onToggle` and renders `<GenerateFixPanel>` inline below the bottom-row pills via `AnimatePresence`; rendered `<WCAGVerification>` / `<SessionEvidence>` / `<RelatedIssues>` / `<PageFooter>` after recommendations; type re-exports `RelatedIssueDeepRef` + `PrincipleEntry` for the page server component)
- pulse/app/issues/[id]/sections.tsx (new — `GenerateFixPanel`, `DiffLineRow`, `DiffMetaPill`, `WCAGVerification`, `CompareCell`, `SessionEvidence`, `SessionThumb`, `RelatedIssues`, `RelatedCard`, `PrincipleTooltip`, `PageFooter` — every 8b component lives here)
- pulse/_review/author-phase-08b-data.mjs (new — one-shot mutator: ISS-002 implementations + WCAG + sessions; stub implementations for the other 16; writes principles.json)
- pulse/_review/shoot-phase-08b-stills.mjs (new — 4 stills with viewport bumps for tall captures)
- pulse/_review/record-phase-08b-flow.mjs (new — 8.4 s flow .mov: arrive → scroll → expand diff → scroll past WCAG → scroll past Sessions → click related card → ISS-007 lands)
- pulse/_review/phase-08b-deep-dive-full.png (new)
- pulse/_review/phase-08b-deep-dive-bottom.png (new)
- pulse/_review/phase-08b-generate-fix-open.png (new)
- pulse/_review/phase-08b-tooltip.png (new)
- pulse/_review/phase-08b-flow.mov (new — 8.4 s, 1440×900 @ libx264)
- ~/Desktop/Pulse-Reviews/phase-08b-review.zip (new — bundled capture)
- pulse/learnings.md (this entry)

---

## Phase 9 — Port morph + compare to three new issues across three new pages (2026-04-26)

### What shipped
- Three new in-place morphs on the home canvas, each representing a different KIND of visual transformation:
  - **ISS-001 · Onboarding · SubmitButton — CONTRAST FIX**: a low-contrast disabled-looking pill (warm-gray-50 bg, slate label at 50%) cross-fades to a high-contrast solid (--ink bg, --paper label, semibold weight); a `--sev-critical` 12px inline error message ("Email and password required to continue.") fades in below the form.
  - **ISS-010 · Settings · ToggleSwitch — LABEL FIX**: every toggle on the page surfaces inner ON/OFF text (mono 8 px uppercase, --paper for ON / --graphite for OFF) — and active toggles fire a single 2 px --accent outline-ring pulse on enter (one cycle, not continuous).
  - **ISS-011 · Dashboard · WidgetGrid — AFFORDANCE FIX**: each metric card surfaces a 12 px Lucide Pin icon top-right (in --slate); a persistence chip ("Layout preferences saved · Auto-restoring on next visit" with a Check icon in --friction-cool) slides up 8 px → 0 with the fade below the metrics row.
- All three morphs run on the shared MORPH_TRANSITION (720 ms / cubic-bezier(0.32, 0.72, 0, 1)) and the heatmap cools the affected zone to FIX_COOL_FACTOR = 0.15 — same vocabulary as ISS-002.
- `OnboardingWireframe`, `SettingsWireframe`, `DashboardWireframe`, `ProjectViewWireframe` all now accept a uniform `{ fixedIssues?: string[] }` prop interface; CanvasStage + CompareView pass it through. ProjectView pass-through is no-op for now (no morphs), preserving the universal interface.
- `CompareView` generalized: it now reads `issue.page` to pick the wireframe component, pulls `evidence` (broken) + `projectedEvidence` (fixed) per-issue from `issues.json`, and splits "X → Y" projection strings into BEFORE/AFTER columns automatically.
- New secondary CTA on every broken DiagnosisCard: `▸ Apply fix here` (Geist 12 px medium, --graphite, hover --ink), under the existing primary `Show me the fix →`. The primary keeps Phase 8a's deep-dive routing intact; the secondary triggers the in-place morph. Both behaviors coexist — that was the deliberate choice flagged in the brief.
- `FIX_SUPPORTED` set in `app/page.tsx` now contains 4 ids: `ISS-001`, `ISS-002`, `ISS-010`, `ISS-011`. Issues outside the set still surface the secondary affordance but click→toast ("Inline fix preview available for SubmitButton, KanbanColumn, ToggleSwitch, and WidgetGrid — coming soon for this issue."). Same pattern as Compare's coming-soon toast (which got the same vocabulary refresh).

### Brief vs. data — issue-id transcription drift
- The brief named ISS-008 (ToggleSwitch) and ISS-009 (WidgetGrid). In `data/issues.json` those ids are FilterDropdown (Task Board) and Modal (Project View); the actual issues described — Settings ToggleSwitch and Dashboard WidgetGrid — are ISS-010 and ISS-011. Flagged this at the top of the response and proceeded against the descriptions, not the numbers.
- Lesson reinforced: when a brief specifies *both* the id and the human descriptor, the descriptor (component + page + issue) is the authoritative anchor. IDs are easy to drift across phases as the data file evolves; component/page references rarely lie.
- Confidence: High

### The "id from the open card came back wrong" debugging arc
- Initial Playwright capture run reported `onApplyFix("ISS-005")` even though the broken-state screenshot clearly showed the ISS-001 card open. Symptom looked like state corruption (FIX_SUPPORTED.has returning false for an id that was definitely in the set).
- Root cause: Onboarding's hot-zones `ISS-001` (50%, 85%, large radius) and `ISS-005` (50%, 68%, large radius) overlap heavily at coordinate (50%, 85%), and ISS-005 is rendered later in DOM order, putting it on top. My initial open-zone helper raised the target zone's z-index to 9999 just for the hover, then reset it. The reset happened BEFORE the click on "Apply fix here" — and when the synthetic mouse moved from the zone to the card's button, its trajectory crossed the now-restored ISS-005 hit-target. ISS-005's pointerEnter fired → `requestOpen("ISS-005")` → card data swapped to ISS-005 mid-flight → the click landed on a button whose `data.id` was now ISS-005 → toast fired (correctly! — ISS-005 has no morph).
- Fix: pin the target zone's z-index ABOVE its overlapping siblings for the *entire iteration*, not just for the hover. Buttons are transparent so this is visually invisible. Also: don't use `getByRole({name: "Dashboard"})` without scoping — "Dashboard" is also the LeftRail aria-label, so `.first()` matched the wrong button. Scoped to `nav[aria-label="Pages"]`.
- Lesson: when a Playwright test runs across overlapping click targets in a heatmap UI, the trajectory of the synthetic mouse between hover and click matters. Pinning z-index for the hover phase only is *not enough* — pin it for the whole "open card → click button inside card" sequence. Also: aria-label collisions between sidebar nav and page nav are easy to miss when both use `getByRole`.
- Confidence: High

### Three morph patterns, three distinct visual moves
- I deliberately chose morphs that exercise different rendering layers, not just three flavors of the same trick:
  - **Onboarding** is a *replace-an-element* morph — the button cross-fades between two stacked layers (broken pill / fixed solid) of identical footprint. Cross-fade approach beats animating CSS variables here because the label needs to swap weight + color + opacity in one composite step, and the bg/border transition crisply with the label.
  - **Settings** is a *micro-content addition* — the toggles structurally don't change, but inner ON/OFF text fades in and an outline-ring pulses once on active toggles. The pulse uses Framer Motion `animate` keyframes with `times: [0, 0.5, 1]` so it runs ONE cycle and rests, not a continuous attention-grab. Active toggles only — the OFF toggle gets the label but no pulse, since the pulse is a "this-just-fixed" celebration cue, not an ongoing state indicator.
  - **Dashboard** is a *chrome + UI affordance* morph — pin icons fade into existing cards (no layout shift) and a persistence chip slides up + fades in below the metrics row. The chip's slot height is reserved unconditionally (26 px) so toggling fixed ↔ broken doesn't reflow the chart row underneath. This is the pattern most likely to generalize to other "affordance/chrome" fixes (pinned cards, save indicators, persistence affordances).
- The three morphs read as visually distinct from each other in the side-by-side compare PNGs and the morph-tour video. None of the three feels like a copy of another. Settings's pulse is the most "delightful" of the three — confirming once that the fix took effect — without becoming the dominant character of the morph (the labeled toggle is the actual fix; the pulse is the announcement).
- Confidence: High

### "Apply fix here" vs. "Show me the fix →" — does the secondary affordance fight the primary?
- After Phase 8a routed Show-me-the-fix to the deep-dive, we explicitly *kept* that behavior in Phase 9. The new Apply-fix-here is a smaller, lower-weight CTA *below* the primary, in --graphite vs the primary's --accent. Visual hierarchy reads cleanly: Show me the fix wins the primary slot; Apply fix here is the "I just want to see what the fix looks like, don't take me away" affordance.
- They don't compete because they're answering *different questions*: the primary is "tell me about this fix" (deep-dive page with reasoning, recommendations, diff, WCAG verification); the secondary is "show me the fix here, on this canvas, right now" (in-place morph). Two separate verbs.
- Confidence: High — but worth re-examining once we see the deep-dive page in context across more issues. If the deep-dive becomes the dominant fix-flow in a portfolio narrative, the secondary affordance might feel like a side door that only the most visually-curious user takes. For now, BOTH paths are surfacing the same projected-evidence values (DiagnosisCard's FIXED_EVIDENCE_BY_ID and the issue's `projectedEvidence` are kept in sync), so users see the same numbers regardless of path.

### Wireframe components needed structural rework, not just variant rendering
- `OnboardingWireframe`'s Continue button was previously rendered with the shared `WireframeButton` primitive. To support the broken/fixed cross-fade I had to replace that with a custom `ContinueButton` component that stacks two motion-animated layers in absolutely-positioned overlay. The shared primitive doesn't compose with motion's animate semantics cleanly when both bg + label color + label weight change together.
- `SettingsWireframe`'s `WireframeToggle` primitive similarly didn't compose. I inlined a `LabeledToggle` with the same shape but extra slots for inner text + outline-ring pulse. The shared primitive stayed intact for non-fix usage (Onboarding's toggle row), but Settings now uses its own toggle.
- `DashboardWireframe` was the easiest — `MetricCard` got a single Pin icon child added with motion's opacity transition; no structural rework. `PersistenceChip` is new but slots cleanly between the metrics grid and the chart row with a fixed-height reservation.
- Lesson: shared wireframe primitives are a useful starting point but should NOT be the bottleneck for animated state-change visualizations. When a primitive needs to support a fix-state morph, the cost of forking it locally is small (the primitive isn't structural code, it's design vocabulary), and forking keeps the morph code readable.
- Confidence: High

### Stale-closure scare with `FIX_SUPPORTED` (false alarm — but worth flagging the pattern)
- During the debugging arc above, I briefly thought `FIX_SUPPORTED = new Set(...)` was being captured stale by `useCallback` with `[]` deps. The Set is recreated on every render, but only the first-render instance is closed over. In this case it was a false alarm — both old and new Sets contained the same ids — but in general, `new Foo()` inside a component body that's referenced by a `useCallback([])` is a footgun. The closure has the FIRST render's instance forever, which is fine for value semantics but not for identity-sensitive comparisons.
- Pattern to prefer for static lookups: hoist the Set outside the component (`const FIX_SUPPORTED = new Set([...]);` at module scope). It's static data, not state.
- Confidence: High — and ought to be applied here before Phase 10 lands.

### Files modified
- pulse/data/issues.json (added `projectedEvidence` to ISS-001/010/011; bumped ISS-011's `peakDayOffset` from 2 → 6 so its hot zone reads at default scrubber position)
- pulse/components/wireframes/OnboardingWireframe.tsx (accepts `fixedIssues`; new `ContinueButton` cross-fade component; `--sev-critical` inline error message fades in on fix)
- pulse/components/wireframes/SettingsWireframe.tsx (accepts `fixedIssues`; new `LabeledToggle` with inner ON/OFF text + single-cycle outline-ring pulse on active toggles; `FormRow` threads `transition` + `isFixed` to its toggle)
- pulse/components/wireframes/DashboardWireframe.tsx (accepts `fixedIssues`; `MetricCard` gains a Lucide Pin icon top-right that fades in on fix; new `PersistenceChip` with Lucide Check icon slides up + fades in below the metrics grid; reserved-height slot prevents reflow)
- pulse/components/wireframes/ProjectViewWireframe.tsx (accepts `fixedIssues` as a no-op pass-through for uniform interface)
- pulse/components/canvas/CanvasStage.tsx (typed `WIREFRAMES` as `ComponentType<WireframeProps>`; passes `fixedIssues` to all wireframes; threads `onApplyFix` through both TaskBoardSubstrate and PageSubstrate to DiagnosisOverlay)
- pulse/components/diagnosis/DiagnosisOverlay.tsx (accepts + threads `onApplyFix` through to DiagnosisCard)
- pulse/components/diagnosis/DiagnosisCard.tsx (extended `FIXED_DIAGNOSIS_TEXT_BY_ID` + `FIXED_EVIDENCE_BY_ID` for ISS-001/010/011; new `onApplyFix` prop; new `▸ Apply fix here` secondary CTA below the primary with hover/focus styles; ChevronRight icon imported from lucide-react)
- pulse/components/compare/CompareView.tsx (generalized — looks up wireframe by `issue.page` from a `WIREFRAME_BY_PAGE` map; reads `evidence` + `projectedEvidence` from the issue itself; splits "X → Y" projection strings into BEFORE/AFTER columns automatically; `CompareSide` accepts a `Wireframe` component prop instead of hardcoding TaskBoardWireframe)
- pulse/app/page.tsx (`FIX_SUPPORTED` extended to ISS-001/002/010/011; new `onApplyFix` callback that toggles `fixedIssues` for supported ids and falls back to a coming-soon toast for others; refreshed Compare's coming-soon toast vocabulary; threaded `onApplyFix` through `Canvas` → `CanvasStage`)
- pulse/_review/phase-09-shoot.mjs (new — captures 9 PNGs across 3 pages: broken/fixed/compare for each. Pins target zone's z-index for the iteration to defeat overlapping hit-targets; scopes page-tab selector to `nav[aria-label="Pages"]` to avoid LeftRail aria-label collision)
- pulse/_review/record-phase-09-morph-tour.mjs (new — 12 s morph-tour .mov: navigates Onboarding → Settings → Dashboard, applying each fix and resting on the morph)
- pulse/_review/phase-09-onboarding-broken.png (new)
- pulse/_review/phase-09-onboarding-fixed.png (new)
- pulse/_review/phase-09-onboarding-compare.png (new)
- pulse/_review/phase-09-settings-broken.png (new)
- pulse/_review/phase-09-settings-fixed.png (new)
- pulse/_review/phase-09-settings-compare.png (new)
- pulse/_review/phase-09-dashboard-broken.png (new)
- pulse/_review/phase-09-dashboard-fixed.png (new)
- pulse/_review/phase-09-dashboard-compare.png (new)
- pulse/_review/phase-09-morph-tour.mov (new — 12 s, 1440×900 @ libx264)
- ~/Desktop/Pulse-Reviews/phase-09-review.zip (new — bundled capture)
- pulse/learnings.md (this entry)

---

## Phase 10 — Polish + Connect affordance + Brief drawer + Components drawer + content (2026-04-26)

### What shipped (7-item polish phase)

**Item 1 · Hover bridge fix** — diagnosis card no longer "runs away" when the cursor crosses cool space toward it.
- Picked the invisible-bridge-div approach over the velocity-vector approach. Cleaner: zero state, no math, the bridge mounts when card is open, unmounts when closed.
- Bridge is a rectangle from `zoneCenterPx` to `placement.leaderFrom` (the leader-line attachment point on the card edge), padded by 24 px on every side. Same `pointerenter` / `pointerleave` handlers as the card itself, so the close grace timer is cancelled the moment the cursor lands inside the bridge.
- The bridge is rendered behind the card (sibling, but earlier in DOM order). The card's own handlers still win when the cursor lands on the card; the bridge only does work in the gap.
- Worked first try.

**Item 2 · Cursor-fly speed** — `FLY_DURATION_MS` 720 → 1100 ms; `PULSE_MS` 280 → 360 ms; everything else preserved.
- The existing `cubic-bezier(0.32, 0.72, 0, 1)` ease was already strongly decelerating in the last ~30 % of the curve, so no easing change was needed — extending the duration was enough to make the deceleration *visible*. At 720 ms the dot was visibly "snappy"; at 1100 ms it lands deliberately.
- Total sequence is now ~2.4 s (was ~2.0 s). On second viewing the new pacing reads as "the AI is taking a moment to think" rather than "the AI is showing off."

**Item 3 · Scrubber enhancement** — caption header above the strip, active-tick emphasis, always-visible floating pill at 60 % opacity.
- Caption row pattern: a flex row with "SHOWING DATA THROUGH" mono-uppercase label + bold weekday-month-day on the left, italic "drag to explore the week" hint right-aligned. The whole row sits 8 px above the strip with `marginBottom`.
- Active day-tick: detected by `Math.round(6 * xRatio)` where `xRatio = 1 - value/168`. The active tick gets `width: 2`, `--ink` paint, semibold label color, plus a 1 px hairline climbing 10 px from the top of the tick to the bottom of the handle. Reads as a quiet alignment guide rather than a chart axis.
- Floating pill: previous version was conditional on `dragging`; now always renders, with `opacity: dragging ? 1 : 0.6` + `transition: opacity var(--dur-micro)`. The 60 % rest-state reads as "this is your selection" without competing with the day-tick label below it.

**Item 4 · Connect-your-design-system pill** — moved to its own right-aligned row above the page tabs.
- Tried fitting it on the page-tabs row first per the brief's primary suggestion, but at 1440 px the trio (page tabs + Connect + layer toggle) wrapped — and the wrap dragged the layer toggle down beneath the page tabs, breaking the established row rhythm. Took the brief's documented fallback ("if it doesn't fit, move it ABOVE the page tabs as its own row, right-aligned").
- The own-row position has the side benefit of giving the "this is a tool meant to connect to real systems" signal more visual weight — exactly the goal stated in the brief. The fallback turned out to be the better placement.
- Visual: `--ink` bg, `--paper` text, `--accent` hairline border (the colored hairline earns its weight given the bg/text pair already feels heavy), `Plug` Lucide icon at 14 px, hover bg flips to `--accent`.

**Item 5 · Task Board + Onboarding real-content upgrade** — pushed both wireframes from "blueprint abstraction" toward "stylized real."
- Task Board went from all-SVG (Phase 5–9) to HTML-first with embedded SVG only for the dropzone overlays. HTML lets real text render with proper font metrics across breakpoints; the SVG morph approach was clean for the gap animation but boxed us out of real typography.
- Real content: BACKLOG / IN PROGRESS / REVIEW / DONE columns with hand-authored counts (7, 4, 3, 12); 9 task titles ("Refactor authentication flow", "Update onboarding copy", "Fix mobile nav overflow", "Design system audit Q3", etc.); assignee avatar dots with single-letter initials in 4 tones; due-date pills ("Due Apr 28" / "Due Tomorrow" / "Due Today"); priority stripe on the left edge of high/medium-priority cards; a top toolbar with "+ New task" + search input; filter pills row above the columns ("All", "My tasks", "Mentions", "Recent"); right-aligned SORT · DUE / VIEW · KANBAN affordances.
- Onboarding got real form labels ("Workspace name", "Team size") with placeholder copy ("Acme Inc.", "1–10"); dropdown chevron on Team size; 3 labeled toggles ("Sync with Figma", "Connect Slack notifications", "Enable AI suggestions"); progress dots gained step labels ("Account", "Workspace", "Team", "Confirm") with the active one rendered in `--ink`; real heading ("Tell us about your workspace") + subtitle.
- ISS-001 morph still works: broken state shows the disabled-looking "Continue →" pill, fixed state swaps to the high-contrast `--ink`/`--paper` solid + the `--sev-critical` "Workspace name and team size are required." inline error.
- Both wireframes read as a real kanban / a real onboarding form on first glance — that was the brittle test, and it passed. The cards on Task Board are dense enough that the heatmap zones land plausibly on real components rather than on abstract rectangles.

**Item 6 · Components drawer** — right-side drawer, 480 px wide, 32 component cards sorted by health-ascending.
- Built a shared `Drawer` chrome component since both this and the Brief drawer use the same outer skeleton (slide-in from right, sticky header with eyebrow/title/subtitle/close, scrollable body, Esc + backdrop-click closes). Two-stage mount/unmount: render the panel at `translateX(100%)`, rAF-defer to `0` so the open animation is visible; on close, animate to `100%` then unmount after 240 ms.
- Each component card has a 32 px health ring (SVG arc rotated `-90deg` so it draws clockwise from top), the component name in mono, instance count, a 40×16 px sparkline of the 7-day trend, and an issue-count badge. Color-coded ring by score: `>= 80` cool, `>= 60` warm, `< 60` critical.
- Click a card → routes to the component's first issue's deep-dive page. The drawer auto-closes via `onClose` before the route push, so returning via the back button lands on the canvas with the drawer closed (clean handoff).

**Item 7 · Weekly Brief drawer** — the executive surface. Hardcoded for v1.
- Structure: HEALTH (78 + ↓ 4 from last week + "NEEDS ATTENTION" warning pill) → WHAT IMPROVED (2 down-arrow bullets in `--friction-cool`) → WHAT DEGRADED (2 up-arrow bullets in `--sev-critical`) → TOP PRIORITY NEXT SPRINT (a focused recommendation card surfacing ISS-002 with "Open issue →" that closes the drawer + routes to the deep-dive) → COMPONENT SPOTLIGHT (a small card with a 32 px health ring, ToggleSwitch + 1.2k instances + Health 76 ↑ from 62) → ACCESSIBILITY SCORECARD (3 inline mini-stats with semantic icons) → FOOTER (italic small-print "based on 47,231 sessions this week").
- Voice: written like a thoughtful weekly-briefing genre. Not dashboard prose. Sentences carry context + cause + effect ("Settings page friction dropped 14% **after the toggle label fix shipped Tuesday**") rather than just metrics.
- Open from the FileText icon in the LeftRail; both drawer-bound rail icons (Layers + FileText) carry a small `--accent` indicator dot top-right while their drawer is open.

### Drawer mutual exclusion + interaction with compare
- Single-state model: `openDrawer: "components" | "brief" | null` lives in the Home component. Opening one drawer closes the other automatically (state replacement). Clicking the same icon while its drawer is open closes it.
- The drawers sit at `z-index: 60`; CompareView sits at `z-index: 50`. Opening a drawer over a compare view would visually layer correctly, but in practice the user can't trigger that — the rail is occluded by the compare modal's `pointer-events: auto` overlay. The two surfaces stay mutually invisible to each other.
- No animation interference observed across hot-reload: opening Components, closing it, then opening Brief inside the 320 ms window simply animates Brief in without skipping a frame.

### Whether the wireframe content reads as real or stage-set
- Task Board passes. The combination of "BACKLOG · 7" mono headers + "Refactor authentication flow" Geist body + small avatar dots + due-date pills reads as a generic-but-credible kanban product on first glance. The thing that sells it is the *mix*: not every card has a priority stripe, not every card has the FE tag, due dates vary between absolute ("Apr 28") and relative ("Tomorrow"). Uniform content reads as fake; varied content reads as real.
- Onboarding passes harder. Real labels + 3-step progress + the specific "Acme Inc." / "1–10" placeholders + the 3 toggles addressing tools the audience uses (Figma, Slack, AI) all combine to read as a SaaS workspace setup screen. The choice to keep `Workspace` as the active step (not `Account`) makes the form feel mid-flow, which is correct for a friction surface.
- The choice not to upgrade Settings / Dashboard / Project View was deliberate and remains correct. Reviewers will spend ≥ 80 % of time on Task Board + Onboarding; pouring real-content effort into the surfaces that get less hover time would have diluted the polish budget.
- Confidence: High.

### Whether 1100 ms feels slow or right
- Right. The previous 720 ms was specifically too fast for a dot that visually represents an AI thinking-and-searching beat. At 1100 ms the dot has time to *travel* — the deceleration is visible, the landing is anticipated, and the pulse-then-dissolve sequence reads as a single landing rather than a flick.
- Watching the .mov side-by-side with Phase 6's, the new pacing also feels more proportional to the diagnosis card's enter (240 ms) — the card now arrives "after the journey" rather than "in the middle of the flick."
- Confidence: High. Could be slowed even further (1300–1400 ms) without breaking; but more would push from "deliberate" toward "sluggish." 1100 is a good landing.

### Connect pill placement: a note on the brief's fallbacks
- The brief gave a primary placement (in the page-tabs row) and a fallback (own row above). Implemented primary first, screenshotted, found the wrap, switched to the fallback. The fallback turned out to be the *better* primary because the row dedicated to "connect to real systems" is itself a quieter signal that this tool integrates with external systems — exactly the goal.
- Lesson: when a brief specifies fallback placements, the fallback is often where you actually want to land; the primary is where the brief author pictured it before seeing the layout. Worth screenshotting the primary first before assuming the fallback is needed, but be quick to take the fallback when the primary is cramped.
- Confidence: High.

### Drawer animation interference (or lack of)
- No interference. The shared `Drawer` chrome serializes mount → animate-in via rAF deferred state, which means even if the user toggles drawers rapidly, each open animation starts cleanly from `translateX(100%)`. The close animation runs to completion (240 ms) before unmount because `onClose` flips parent state to `null`, and the `Drawer` keeps `mounted=true` for the 240 ms while it animates out.
- One subtle gotcha: when switching directly from one drawer to the other (Components → click Brief icon), the parent state immediately becomes `"brief"`. From the Components drawer's perspective, `open` flips false → its exit animation starts. From the Brief drawer's perspective, `open` flips true → its enter animation starts. Both run in parallel (different DOM trees, different transforms), which reads as a cross-fade-with-position rather than a serialized "first close, then open." That looks intentional and is actually nicer than waiting for one to finish.
- Confidence: High.

### Files modified

- pulse/components/diagnosis/DiagnosisOverlay.tsx (new `BRIDGE_PAD` constant; added invisible bridge `<div>` between zone-center and `placement.leaderFrom` that participates in the same `onCardEnter` / `onCardLeave` timing as the card)
- pulse/components/ai/AIChase.tsx (`FLY_DURATION_MS` 720 → 1100; `PULSE_MS` 280 → 360; choreography header rewritten with new ms timeline and "deliberate not frantic" rationale)
- pulse/components/scrubber/Scrubber.tsx (full rewrite: caption header row above the strip with "SHOWING DATA THROUGH · {weekday, month day}" + italic right-aligned hint; active-tick emphasis with hairline-up-to-handle + 2 px stroke + `--ink` label; floating caption pill always visible at 60 % opacity, 100 % during drag)
- pulse/components/wireframes/TaskBoardWireframe.tsx (full rewrite — HTML-first kanban with real columns / cards / toolbar / filters; ISS-002 morph preserved via `motion.div` animating gap + dropzone overlays)
- pulse/components/wireframes/OnboardingWireframe.tsx (full rewrite — real form: step labels under progress dots, heading + subtitle, labeled inputs with placeholders, dropdown chevron on Team size, 3 labeled toggles; ISS-001 morph preserved with real "Continue →" copy + new error text "Workspace name and team size are required.")
- pulse/components/drawers/Drawer.tsx (new — shared right-side drawer chrome: 480 px wide, slide-in 320 ms, slide-out 240 ms, sticky header with eyebrow/title/subtitle/close button + optional headerAction, scrollable body, Esc + backdrop-click closes)
- pulse/components/drawers/ComponentsDrawer.tsx (new — reads `data/components.json`, sorts ascending by health, renders 32 cards with health rings + sparklines + issue badges; click routes to first issue's deep-dive)
- pulse/components/drawers/WeeklyBriefDrawer.tsx (new — 6-section executive briefing: Health / Improved / Degraded / Top Priority / Component Spotlight / Accessibility Scorecard / Footer; hardcoded copy in voice of a designer's weekly note)
- pulse/app/page.tsx (added `Plug` icon import; added `openDrawer` state + drawer mount; restructured top: Connect pill on its own right-aligned row above the page-tabs row; LeftRail rebuilt to take `openDrawer` + `onOpenDrawer` props with per-icon click handlers + indicator dots on active drawer's icon; new `ConnectPill` component definition)
- pulse/_review/phase-10-shoot.mjs (new — captures 6 stills: task-board, onboarding, connect close-up, scrubber close-up via root-element walk, components drawer, brief drawer)
- pulse/_review/record-phase-10-fly-pace.mjs (new — 3.4 s .mov of new slower cursor-fly)
- pulse/_review/record-phase-10-hover-fix.mjs (new — 4 s .mov demonstrating the hover bridge: hover ISS-002, slow drift via `page.mouse.move(..., { steps: 60 })` to exercise the bridge, click Compare side-by-side)
- pulse/_review/phase-10-task-board.png (new)
- pulse/_review/phase-10-onboarding.png (new)
- pulse/_review/phase-10-connect.png (new)
- pulse/_review/phase-10-scrubber.png (new)
- pulse/_review/phase-10-components.png (new)
- pulse/_review/phase-10-brief.png (new)
- pulse/_review/phase-10-fly-pace.mov (new)
- pulse/_review/phase-10-hover-fix.mov (new)
- ~/Desktop/Pulse-Reviews/phase-10-review.zip (new — bundled capture)
- pulse/learnings.md (this entry)

---

## Phase 11 — Heatmap polish: indicator dots, layer-aware hide, position re-author (2026-04-26)

### What shipped

**Item 1 · Indicator-dot stability** — every hot zone now renders a static 6 px dot (--ink fill, 1.5 px --paper outline) anchored to `issue.position {x, y}` as an absolute % inside the heatmap container.
- New component: `components/canvas/ZoneIndicators.tsx`. Mounted as a sibling between HeatmapLayer (mix-blend-mode: multiply canvas) and DiagnosisOverlay (hit targets + leader line + card). One `<span>` per zone; no rAF loop, no time-modulation, no heartbeat coupling.
- The dot is purely a CSS-anchored marker: `left: ${x}%; top: ${y}%; transform: translate(-50%, -50%)`. The bloom in HeatmapLayer modulates its own `scale` (1.00–1.03) and `opacity` (0.92–1.00) on a 2.4 s sine; the dot ignores all of that. Ground truth for the visual anchor is the issue data, not the painted bloom.
- Stability test: `record-phase-11-stability.mjs` parks the cursor on ISS-002 for 5+ seconds while the bloom heartbeat runs; the dot is pixel-fixed in the resulting `.mov`. If the dot were heartbeat-bound it would drift in the same 2.4 s rhythm.

**Item 2 · Per-layer dot hide** — dot opacity = `clamp(layerIntensities[currentLayer], 0, 1)` with a `MIN_VISIBLE_INTENSITY = 0.05` threshold below which opacity snaps to 0.
- A 200 ms `opacity` CSS transition (half the heatmap's `LAYER_BLEND_MS = 400 ms` palette cross-fade) means the dot fades a touch ahead of the bloom, never lingering after the heat is gone. No per-frame JS needed — pure CSS does the cross-fade.
- Test capture: Onboarding on Rage Clicks layer (ISS-012 has rageClicks=0). The progress-stepper dot is hidden; ISS-005 (rage 0.6) and ISS-001 (rage 0.85) remain visible. Switching back to Friction restores all three. Confirmed in `phase-11-layer-empty.png`.
- The brief's example said "Task Board on Attention layer for issues with attention=0," but Task Board's lowest attention is 0.25 — no zone there hits the 0.05 threshold. Switched the demo capture to Onboarding+RageClicks where the contract actually fires. Constraint stayed honored: didn't modify `layerIntensities` data to make the test pass; chose a page+layer combo where the existing data demonstrates it.

**Item 3 · Position re-author for Task Board + Onboarding** — every zone on the two upgraded wireframes now lands on a real UI element a designer would intuitively read as friction-prone. Used a Playwright debug script (`phase-11-debug.mjs`) to read live `getBoundingClientRect()` for cards, filter pills, due-date pills, progress steps, inputs, and the Continue button — then translated those rects to canvas-relative percentages.

Final positions (canvas-relative %):
- ISS-001 SubmitButton: (50, 85) → **(70, 87)** — directly on Continue button center
- ISS-002 KanbanColumn: (50, 50) → **(50, 50)** [unchanged] — gutter between IN PROGRESS and REVIEW
- ISS-003 DatePicker:    (62, 35) → **(9, 36)** — "Due Apr 28" pill on Refactor card
- ISS-005 OnboardingForm: (50, 68) → **(50, 39)** — Workspace name input
- ISS-007 TaskCard:      (62, 65) → **(45, 49)** — bottom-right of "Fix mobile nav overflow" card
- ISS-008 FilterDropdown: (90, 15) → **(11, 11)** — filter pills row near "All / My tasks"
- ISS-012 ProgressStepper: (50, 14) → **(51, 5)** — between dot 2 (Workspace) and dot 3 (Team)
- ISS-014 PriorityLabel: (42, 80) → **(3, 27)** — priority stripe of "Refactor authentication flow"

**Item 4 · Wand2 icon** — replaced `ChevronRight` with Lucide `Wand2` (12 px, strokeWidth 1.6, --graphite, 6 px right-margin) on the secondary "Apply fix here" CTA. The wand reads less like a navigational arrow and more like "this triggers a transformation," which is the actual semantics.

### The position-coordinate reality vs. the mental-model gap
- My initial position re-authoring was wrong by 5–15 percentage points on most zones. I'd estimated wireframe layout dimensions in my head (toolbar ~32 px, filter row ~24 px, card ~80 px tall) and divided by an assumed canvas height of 656 px. The real substrate height was 496 px (smaller than I thought) and the wireframe content didn't fill it the way I assumed.
- For example, I'd put ISS-008 at y=14% expecting the filter row to be there. The live measurement said the filter row sat at y=11.4% — close-ish. But ISS-003 I'd put at y=24% expecting the bottom of the first BACKLOG card; the live measurement showed "Due Apr 28" pill center at y=36.3%. That's a 12-percentage-point miss.
- Lesson: when authoring percentage-based positions inside a complex flex layout, *measure don't estimate*. The Playwright debug script I wrote (`phase-11-debug.mjs`) reads `getBoundingClientRect()` from live DOM nodes and prints canvas-relative percentages for every meaningful UI element. That's the source-of-truth reference. Future phase position-authoring should start there.
- Confidence: High. The debug script is reusable (works for any wireframe via element selectors) and lives in `_review/` for future phases.

### Indicator-bloom binding fix during layer cross-fade
- No flicker observed. The dot's CSS opacity transition (200 ms ease) and the heatmap canvas's palette + per-zone-multiplier cross-fade (400 ms) run on independent compositor layers. The dot fading out doesn't reflow or repaint the heatmap canvas; the heatmap canvas painting a new palette doesn't repaint the dot. They cooperate visually because they share the same input (`layerIntensities[layer]`) but render with independent timing.
- Picking 200 ms for the dot vs. 400 ms for the bloom was deliberate: the dot is a fast confirmation signal ("there's an issue here on this layer"), and finishing its fade ahead of the bloom prevents a jarring "no heat but a dot is still saying issue" half-second mid-transition.
- Confidence: High.

### Re-author overlap risk: ISS-014 + ISS-003 on the same card
- The brief specified both zones land on the *same* "Refactor authentication flow" card (ISS-014 on the priority stripe, ISS-003 on the "Due Apr 28" pill). Their final positions (3, 27) and (9, 36) sit ~9% apart with bloom radii 7.6% and 11.1%. The blooms overlap heavily — the card visually reads as one warm region rather than two distinct hot spots.
- This is a *narrative* feature, not a bug: a card with two friction issues on it is realistically what a kanban product looks like, and the merged bloom communicates "this card has multiple problems." The two indicator dots stay distinct (only ~9% apart) so a designer reviewing the heatmap can still read which UI elements are involved.
- The other pairs are well-separated (>15% apart), so no other unintended overlap.
- Confidence: High — but flagging that future phases adding more zones to Task Board should target empty card areas rather than stacking on already-zoned cards.

### Wand2 at 12 px stroke renders cleanly
- At strokeWidth=1.6 the wand reads as crisp linework rather than as a fat icon. strokeWidth=2 (the default for the prior ChevronRight) was visibly heavier; 1.6 matches the Lucide library's "secondary affordance" weight conventions and harmonizes with the 12 px font-size of the "Apply fix here" label next to it.
- The 6 px right-margin pulls the icon tightly into the label group; with the 2 px margin I'd kept on ChevronRight the icon felt detached. The new spacing reads as a single CTA unit.
- Confidence: High.

### Files modified
- pulse/components/canvas/ZoneIndicators.tsx (new — per-zone indicator-dot layer; static `issue.position` anchor; per-layer opacity with 200 ms CSS cross-fade and 0.05 hide threshold)
- pulse/components/canvas/CanvasStage.tsx (mounts `<ZoneIndicators>` between HeatmapLayer and DiagnosisOverlay in both substrates; `mapIssues` returns `indicatorZones` alongside `zones` and `diagnosisZones`)
- pulse/components/diagnosis/DiagnosisCard.tsx (replaced `ChevronRight` import + render with `Wand2`; strokeWidth 1.6, marginRight 6 px on the "Apply fix here" CTA)
- pulse/data/issues.json (re-authored 7 of 8 Task Board + Onboarding positions; ISS-002 unchanged)
- pulse/_review/phase-11-debug.mjs (new — Playwright reflector for live canvas-relative percentages of cards, filter pills, due-date pills, progress steps, inputs, Continue button, and rendered indicator dots)
- pulse/_review/phase-11-shoot.mjs (new — 3 stills: Task Board with re-anchored zones, Onboarding with re-anchored zones, Onboarding+RageClicks demonstrating per-layer hide)
- pulse/_review/record-phase-11-stability.mjs (new — 5+ s ISS-002 hover-hold .mov)
- pulse/_review/phase-11-task-board-positions.png (new)
- pulse/_review/phase-11-onboarding-positions.png (new)
- pulse/_review/phase-11-layer-empty.png (new)
- pulse/_review/phase-11-stability.mov (new)
- ~/Desktop/Pulse-Reviews/phase-11-review.zip (new — bundled capture)
- pulse/learnings.md (this entry)

---

## Phase 12 — Strategic argument layer + comprehensive recapture (2026-04-26)

### What shipped — Part A: the /scan surface

A new route at `/scan` that argues the static-analyzer go-to-market path: paste a URL or Figma file, watch a 4-stage 4.8 s "scan," land on a results summary that hands off to the home canvas. Nothing scans anything — the surface is a designed argument layer for the case study video.

Layout top-to-bottom: page header (mono eyebrow + 32 px headline + 16 px subtitle), tabbed input (URL / Figma file) with rotating placeholder every 4 s while idle, primary "Scan now →" CTA in `--ink`, 4-stage cross-fade region (each stage: eyebrow + title + 4 px progress bar + ticking counter line), results panel sliding up after the last stage (severity card row: 3 critical / 6 medium / 3 informational + "View full report →" routing back to `/`), three "What you got" cards (component-level diagnosis / WCAG / executive briefing), three "How it works" steps with hairline-divider grid layout, italic footer.

Implementation: stage state is a single `stageIdx: number | null` that drives an `AnimatePresence` cross-fade with `mode="wait"`. Per-stage progress bars are `motion.div` with `scaleX 0 → 1` over `STAGE_MS = 1200` and a counter line that ticks through the stage's array on a simple `setInterval`. The 4-stage sequence + 320 ms results enter totals ~5.1 s — comfortably inside the "60 seconds of analytical work" claim while staying short enough to be re-watchable in a case study video.

LeftRail extracted from `app/page.tsx` to `components/layout/LeftRail.tsx`, gained a fourth `ScanLine` icon between Components and Brief, and now serves home + /scan + /issues/[id]. Drawer items on /scan route to `/?drawer=components` (or `brief`); the home page reads the param via `useSearchParams` and seeds initial drawer state.

### Whether the scan stages read as 60 s of analytical work
- **Right.** The 4-stage stagger reads as deliberate-but-fast: each stage is just long enough (1.2 s) that the eye registers the title-and-counter pattern, but the whole sequence is short enough (~5 s wall-clock) that the user doesn't lose interest. The "60 seconds" claim is a marketing line, not a literal duration; the demo is *standing in for* the claim, not enacting it. Compressing it to ~5 s makes the case study video editable into a 30 s segment without long stretches of static progress bar.
- The counter line is what sells the analytical depth. "47 components detected... 89... 124..." reads as something is being counted; "Token compliance check... 87% match... 91%... 94%" reads as cross-referencing; "Contrast ratios checked... Focus order verified..." reads as sequential audit steps. Vary the counter pattern by stage (number-counting / percentage-climbing / phrase-checklisting) so the user doesn't read it as one repeating template.
- Confidence: High. Could compress to 3 stages × 1.2 s = 3.6 s without breaking, but the 4-stage sequence reinforces the "complete pipeline" narrative (analyze → cross-reference → audit → diagnose) which is the actual product positioning. Worth the extra second.

### Part B polish notes
- **Scrubber pill (B1).** Pill content is `DAY DD` only (no time-of-day) — the time was ornamental and bled past the right edge at xRatio=1.0. The transform-anchor flip (`-50%` → `-100%` when xRatio ≥ 0.85) is a single ternary inside the existing `transform: translate(...)` line, with a 200 ms CSS transition for the swap. The transition smooths the anchor change as the user drags toward the edge — without the transition, the pill jumps 50% leftward in one frame, which reads as a layout glitch.
- **Edge-bloom cap (B2).** Added `EDGE_BLEED = 32` constant + `cappedRadius = min(baseRadius * scale, distToEdge + EDGE_BLEED)` per zone in the heatmap render loop. ISS-001's bloom (radius 140 px, position y=87 %) used to paint a hard semicircle on the canvas card's bottom edge; now it organically fades just past the edge before the canvas clips. The 32 px bleed is calibrated to feel "blurred edge" rather than "truncated"; tighter (16 px) reads as harshly clipped, looser (64 px) wastes paint pixels offscreen.
- **Layer toggle (B3).** Bumped inter-pill `gap-1.5 → gap-2` (6 px → 8 px). Tested at 1440 px viewport: still fits cleanly in the page-tabs row, just gives the four pills a bit more breathing room. Did not move the toggle to its own row — the page-tabs row currently has 4 page tabs + "VIEW" + 4 layer pills + spacing, and even at the tighter gap it wraps clean.
- **Components drawer search (B4).** Plain `useState` query + `useMemo`-derived filter on lowercase substring match. Empty-state copy ("No components match 'X'.") for zero-result queries. The input field replaced an inert `<span>` placeholder; behavior is identical when query is empty (full sorted list).
- **Brief Share toast (B5).** Single string swap: "Brief sharing coming soon..." → "Brief copied to clipboard — paste into Slack, email, or your weekly review doc." The clipboard framing matches the case study positioning (the brief is *output*, not a service). No actual clipboard write — the toast is the entire interaction.
- **Deep-dive relative time (B6).** New `formatRelative(iso)` helper anchored to a `TODAY_REF_ISO = "2026-04-26"` constant. Returns "today / yesterday / N days ago / 1 week ago / N weeks ago / 1 month ago / N months ago / N years ago" depending on the delta. Anchored to a constant rather than `Date.now()` so the deep-dive header reads consistently across recordings — without it, a screenshot taken next week would read different relative times than today's screenshot. Removed the unused `formatDate(iso)` helper.

### Part C — comprehensive recapture observations

Captured **17 stills + 7 hero videos** at 1600×1000 viewport, deviceScaleFactor 2, into `~/Desktop/Pulse-Reviews/case-study-assets.zip` (14 MB).

**Recapture notes:**

- **Layout shift at 1600 vs 1440** — the canvas card and page-tabs row gained ~10 % horizontal real estate. The friction-zones panel on the right got a touch wider (top friction cards now show fuller text without truncation), the page-tabs row has more empty space between Project View and the layer toggle. No layout breakage; the design carries to the wider viewport cleanly. The Compare view was the one risky case: at 1440 the BEFORE/AFTER columns sit edge-to-edge, at 1600 they have noticeable horizontal breathing room — reads as more polished, not awkward.
- **ISS-002 vs ISS-007 hover collision** — re-emerged in the recapture. ISS-002 at (50, 50) and ISS-007 at (45, 49) have hit-targets (radius × 2) that overlap, and ISS-007 wins on later DOM order. Solved by `pinZone(page, "ISS-002")` setting `z-index: 9999` on the target hit-target before each hover. The same Phase 9 pattern, re-applied. The case-study-shoot script and the record-case-study runner both inline this helper; if a future phase introduces a third overlapping zone we should hoist this into a shared Playwright helper module.
- **Locator collision: "Show me the fix"** — `getByRole('button', { name: /show me the fix/i })` matched the prompt-bar chip *and* the diagnosis card CTA; `.first()` picked the chip and clicked nothing useful. Fix: anchored regex `/^show me the fix →$/i` so only the diagnosis card's exact-text button matches. Lesson for future Playwright capture scripts: prompt chips share substrings with primary CTAs by design; always anchor or scope.
- **The 532-second hero-06 mystery** — first record-case-study attempt for hero-06 left a 35 MB partially-finalized webm in `_video-tmp-hero-06-scan/`. ffmpeg happily transcoded the entire webm (532 s of mostly-empty frames) into the .mov. The fix was unrelated to the script logic — `rm -rf _video-tmp-*` and a clean re-run produced a correct 12.16 s mov. The script does `if (existsSync(tmp)) await rm(tmp, …)` at scene start, but if a prior run is killed mid-write the next launch may race the rm against an in-flight Playwright recording handle. **Lesson:** always inspect `ffprobe duration` after re-running a recording that previously crashed — file size alone (8.6 MB compresses fine to 532 s of low-motion content) doesn't expose the bug, but duration does.
- **Visible bugs to flag:** none in the final recaptures. The cards, blooms, indicator dots, drawers, scan stages, and deep-dive sections all render correctly on the 7 final hero videos and 17 stills. The scrubber pill at xRatio=1.0 is properly left-anchored across all home/compare captures; ISS-012 dot is properly hidden on the layer-empty equivalent (Onboarding+RageClicks); the Wand2 icon renders on the Apply-fix-here CTA in case-05 and case-08+ deep-dive contexts where the diagnosis card is open.
- Confidence: High on visual integrity. The case study editor will need to chop hero-04-compare's outro (the Esc-to-close transition is instantaneous and reads abruptly on its own; pairs better with a hard cut in the editor than a soft fade) and may want to start hero-05-deep-dive 1 s into the file to skip the pre-roll cursor positioning.

### The webm → mov pipeline at scale
- 7 hero recordings with one Playwright context each, ffmpeg -ss trim 0.6 s + libx264 + faststart. Total wall time on Apple Silicon: ~2 min for all 7. Bottleneck is ffmpeg encoding (3-5 s per video), not Playwright.
- The runner takes optional scene names as positional args (`node record-case-study.mjs hero-05-deep-dive`) so retries don't need to re-record the whole batch. Saved real time during this phase when `View implementation` locator + the hero-06 webm corruption needed individual retries.
- Confidence: High. Same pipeline will scale to 10–15 heroes if the case study expands.

### Files modified

**Part A:**
- pulse/components/layout/LeftRail.tsx (new — extracted shared rail with `activeRoute` + `ScanLine` icon + drawer hand-off via `?drawer=` URL param)
- pulse/app/scan/page.tsx (new — full Scan surface: header, tabbed input with rotating placeholder, 4-stage progress + results panel, "What you got" + "How it works" rows, footer)
- pulse/app/page.tsx (mounted shared `<LeftRail activeRoute="dashboard" />`; `useSearchParams` reads `?drawer=` for /scan hand-off; deleted inline LeftRail definition)
- pulse/app/issues/[id]/DeepDiveClient.tsx (mounted shared `<LeftRail activeRoute="dashboard" />`; deleted inline LeftRail definition; pruned `Activity / Layers / FileText` imports)

**Part B:**
- pulse/components/scrubber/Scrubber.tsx (`formatCaption()` → `DAY DD` only; pill `transform` flips anchor `-50% → -100%` for xRatio ≥ 0.85 with 200 ms transition)
- pulse/components/canvas/HeatmapLayer.tsx (added `EDGE_BLEED = 32`; per-zone `cappedRadius = min(baseRadius * scale, distToEdge + EDGE_BLEED)` in render loop)
- pulse/components/canvas/LayerToggle.tsx (radiogroup `gap-1.5 → gap-2`)
- pulse/components/drawers/ComponentsDrawer.tsx (new `query` state + `useMemo` filter; `<input>` replaces inert placeholder span; empty-state copy)
- pulse/components/drawers/WeeklyBriefDrawer.tsx (Share toast copy refresh)
- pulse/app/issues/[id]/DeepDiveClient.tsx (new `formatRelative()` + `TODAY_REF_ISO`; replaced `formatDate` calls in the meta row; deleted unused `formatDate` helper)

**Part C:**
- pulse/_review/case-study-shoot.mjs (new — captures all 17 case-* stills @ 1600×1000, dpr 2; inline z-index pin for ISS-002 vs. ISS-007 collision)
- pulse/_review/record-case-study.mjs (new — runner for all 7 heroes; per-scene Playwright context + ffmpeg trim; CLI accepts scene names for selective retry)
- pulse/_review/case-01-home-task-board.png … case-17-scan-results.png (new, 17 files)
- pulse/_review/hero-01-canvas-tour.mov … hero-07-drawers.mov (new, 7 files)
- ~/Desktop/Pulse-Reviews/case-study-assets.zip (new — 24 files, 14 MB)
- pulse/_review/phase-12-smoke.mjs + 5 phase-12-*.png (committed as part of Parts A+B; 5 verification stills)
- pulse/learnings.md (this entry)

---

## Session 2026-05-29 — Design-review feedback: hover-arrow + text overlap pattern, blank-state mockup signal

### What was attempted
- Mid-design-review feedback round on the home page mockup proposed for the upcoming revamp. Rotem reviewed a CSS mockup of the new home (Today's priority strip + secondary prompt + page tabs with severity + 4 distinct layer previews + clickable friction-zone cards + scrubber promotion + what-changed-this-week panel).
- Three direct redlines surfaced: (1) hover-arrow overlaps the title text on the first friction-zone card, (2) the canvas columns read as blank/abstract because they were just labeled headers with empty boxes, (3) a first-visit guided tour overlay is wanted for the actual product.

### What worked
- Visual mockup format (Visual Companion side-by-side) let Rotem catch a specific UI bug (the hover-arrow overlap) that would have shipped silently if we had only discussed the design in prose. The lesson here is that mockups expose bugs that text descriptions hide; ship them when the design includes hover/state-change behavior.
- The "Today's priority" insight strip and the layered-lens-with-distinct-previews moves passed review on first show.
- Friction zone cards as clickable rows + hover arrow + trend delta read as the right pattern; the issue was only the overlap.

### What broke / what to remember
- **Hover-arrow on list cards must not overlap title text at any text length.** When a card's title can wrap to 2-3 lines and the title fills 100% of the card's width, an absolute-positioned right-side hover arrow at `top:50%` lands directly on the text. The user sees a chevron sitting on top of words. Looks broken even when "working."
- **Mockup blank-state signal.** Empty boxes labeled only with a header read as "this section is unfinished" — Rotem said the canvas "looks blank at first glance." For mockups intended to communicate a real product feel, fill in realistic mock content (real-looking task names, real metric values, real component names from the dataset) so the eye reads "this is the polish target" rather than "this is a placeholder."

### Lessons for next session

**STANDING UI RULE — hover-arrow + text overlap prevention on clickable list cards:**

When a card has both (a) wrap-able title text and (b) an absolute-positioned right-side hover arrow / chevron / icon, always reserve dedicated right-side space. The four working patterns, ranked:

1. **Reserve right padding on the card itself** (recommended default). Add `padding-right: 32px` (or the arrow's width + 12-16px breathing room) to the CARD container. Title and meta text natively wrap before reaching the arrow zone. Works at every title length and every viewport. Simplest, most predictable. Apply to all friction-zone-style cards, every list-card with right-action affordance.

2. **Position arrow in the gutter / outside the card.** Set the arrow `position:absolute; right:-12px;` and give the card `margin-right:24px`. Arrow lives outside the card edge in the gutter between cards or columns. Works when the layout has horizontal breathing room to spend; doesn't if cards are flush.

3. **Slide-in arrow with content shift on hover.** Arrow lives outside the card normally; on hover, both arrow slides in AND title text shifts left by the arrow's width via `padding-right` transition. Smoother feel but requires a CSS transition on padding/transform. Only worth it when interactivity is itself a design feature; for boring lists, option 1 is cleaner.

4. **Bottom-right corner placement.** Put the arrow at `bottom:8px; right:8px;` instead of mid-right. Title can use full width because the arrow lives below it. Works when card has a footer row (timestamps, meta); awkward when card has no natural bottom anchor.

**ANTI-PATTERN:** absolute-positioned arrow at `top:50%` over a `padding:10px` card with no right reservation. Looks fine when the title fits one short line; breaks the moment the title wraps to 2+ lines or the card narrows. This is exactly what shipped in the v1 mockup. Don't repeat.

**STANDING DESIGN-MOCKUP RULE — fill the wireframe:**

When a mockup is presented for design approval, do not show empty boxes labeled only with section headers. Even rough wireframe content (real task names, real metric numbers, real component names sourced from the project's actual mock dataset) is mandatory. The reviewer reads "empty box" as "this part isn't finished" — they cannot evaluate composition, density, hierarchy, or polish from a blank rectangle. Mock content cost is minimal; review-quality cost of blank mocks is huge. Apply at every mockup iteration.

**FIRST-VISIT TUTORIAL OVERLAY — confirmed product feature:**

The product needs a first-login guided tour overlay that introduces the crucial components (Today's priority strip, prompt, page tabs with severity, layer toggle, scrubber, friction zones, what-changed panel). 3-4 steps, dismissible per step, persisted to localStorage so it never re-shows after dismiss. Standard product-tour pattern (think Linear, Stripe Dashboard, Figma onboarding). Bake into the design spec.

### Files modified
- `pulse/learnings.md` (this entry)

## Session 2026-05-29 (entry 2) — Tour-overlay alignment: spotlight must be DOM-anchored to the target, never hardcoded coords

### What was attempted
- Built a first-visit tour mockup with a spotlight (orange ring + dim everywhere else via 9999px box-shadow) and tooltip floating below.
- v3 used hardcoded pixel positions: `tour-spotlight { top:48px; left:74px; right:24px; height:62px; }`. These were the result of mentally adding up the `.pulse-main` padding + `.priority` strip's expected top position.

### What broke
- The hand-computed coordinates drifted ~10 pixels from the actual rendered position of the priority strip. The spotlight cropped the strip's text on one side. The bug was invisible during code-writing and immediately visible to the reviewer on the screen.
- Root cause: the spotlight was positioned **relative to a non-anchor ancestor** (`.pulse-main`), with its rectangle hand-typed as if no other CSS could affect it. Padding changes, content reflow, font metrics, browser zoom, even a single sibling margin adjustment in some unrelated component would have shifted the priority strip without shifting the spotlight, breaking the alignment silently.

### Lessons for next session

**STANDING UI RULE — overlays, spotlights, callouts, and popovers must be DOM-anchored to the target element, never hand-positioned with absolute pixel coordinates.**

When the spec says "this overlay attaches to that element," the implementation must respect that relationship through DOM structure (mockups) or refs + measurement (production), not through a pixel guess.

1. **Static mockups (HTML/CSS only).** Wrap the target and the overlay in a single shared `position:relative` parent, OR make the overlay a direct child of the target itself if the target is `position:relative`. Use `position:absolute; inset:-Xpx;` to trace the target's outer bounds (negative inset extends the spotlight ring beyond the target). Tooltip below: `position:absolute; top: calc(100% + Ypx); left: 0;`. Tooltip above: `bottom: calc(100% + Ypx);`. The overlay now follows the target through every layout change, zero math required.

2. **React / Next.js production.** Use a `useRef()` on the target, pass the ref to the overlay component, read `targetRef.current.getBoundingClientRect()` on mount and on every resize. Wrap in `ResizeObserver` to update when the target's box changes (font load, content change, CSS variable change, etc.). For complex anchoring (auto-placement, viewport collision, arrow positioning), reach for `@floating-ui/react` — it's a hardened library that handles edge cases hand-rolled code misses.

3. **The contract is "anchored," not "near."** "Looks lined up at 1440 wide" is not anchored. Anchored means: when the target moves for any reason (viewport resize, breakpoint shift, dark-mode font swap, A/B test changes content length, browser zoom 90→110%), the overlay tracks it without code changes. If any of those scenarios breaks alignment, the implementation is wrong, not the spec.

4. **Why this matters for Pulse specifically.** The first-visit tour will spotlight 4 different targets in sequence (Today's priority → page tabs → layer toggle → friction zones). Each target lives at a different position. Each has different intrinsic size depending on content. The site supports light/dark, responsive breakpoints, and varying issue counts that affect the priority strip's wrap behavior. Hardcoded coordinates would break on at least 6 documented dimensions. Ref-based anchoring is the only correct pattern.

5. **Production implementation note for the Pulse tour:** the four target elements get `data-tour-target="priority" | "tabs" | "layers" | "friction"` attributes. The TourOverlay component queries `document.querySelector('[data-tour-target="X"]')` per step, reads its bounding rect, positions the spotlight + tooltip. ResizeObserver wired on each target updates the rect on layout shift. On step change, the spotlight CSS transitions from old rect to new rect (the dim shadow stays continuous; only the cutout moves). 300ms cubic-bezier(0.32, 0.72, 0, 1) per the existing motion system.

**ANTI-PATTERN — what v3 did wrong (do not repeat):**
- Spotlight + tooltip placed as siblings of the target, in the same parent, with hand-typed `top: 48px; left: 74px; right: 24px; height: 62px;`. The author looked at the rendered position in their head, did the math by counting padding + margins, and froze the result in CSS. Any change anywhere on the page invalidates the coordinates. The bug is silent until reviewed.

**ANCILLARY RULE — review-quality for mockups with overlays:** any mockup that includes an overlay attaching to a specific element should be visually verified by re-rendering and checking that the overlay perfectly traces the target. If a reviewer can see the misalignment without a ruler, the implementation is wrong. Hand-computed coords are the single biggest source of "looks close, isn't right" bugs on overlay-heavy interfaces.

### Files modified
- `pulse/learnings.md` (this entry)

## Session 2026-05-29 (entry 3) — Design-thinking standing rules for product revamps

Consolidated principles surfaced during the Pulse home-page design phase. Apply on every product surface design from now on.

### Lessons for next session — design-thinking standing rules

**1 · Define the 3-second JTBD before any UI.** For an intelligence / analytics / monitoring product, the user has one question on landing: "what should I do right now?" The default home view must answer that question, opinionatedly, in 3 seconds, before the user touches anything. Don't open with a prompt or a search bar — those tools answer "what *might* I want to know," which is a different (and slower) interaction. Pulse's "Today's priority" strip is the canonical example: a pre-computed, evidence-cited, one-issue answer at the top of the page, on first paint, before any user action.

**2 · Show the answer first, let the user explore second.** Visual hierarchy: insight strip (the answer) → free-text prompt (open exploration) → tabs / filters (constrained exploration) → drilldown (deep work). When this order inverts (prompt first, insights buried), the product becomes a tool for *poking around* instead of a tool for *being told*. The former requires effort; the latter delivers value before effort. Choose delivered-value as the default.

**3 · Every navigable label carries severity signal.** When the product's job is to surface what's broken, every list, tab, drawer item, and search result must carry an at-a-glance severity indicator (color dot, count badge, trend arrow). Generic labels like "Task Board / Onboarding / Settings" become "Task Board (3 critical) / Onboarding (3 high) / Settings (2 medium)" via dots + counts. The eye finds the fire in 200ms instead of reading every label.

**4 · Layered / multi-mode views must be visually categorically distinct.** If a toggle promises "different lens reveals different signal" (Friction / Rage Clicks / Dead Clicks / Attention), each lens must render *categorically* different visuals — not just different palettes on the same blob. Friction = thermal bloom. Rage = sharp point-spikes with red rings. Dead = grayscale voids with hatching. Attention = horizontal gaze trail. If they all look the same, the toggle is fake and trust collapses.

**5 · "Coming soon" toasts on stub features are not acceptable for a portfolio product.** Every interactive affordance must either (a) produce a real (or convincingly mocked) response, or (b) not exist. Toasts saying "feature coming soon" are worse than removing the affordance entirely — they invite interaction and reward it with a wall. Audit every button, link, and form field; either wire it or kill it.

**6 · Keyboard shortcuts are a power-tool signal.** For analytics / monitoring / observability products targeting professionals, keyboard shortcuts (e.g. `/` to focus prompt, `J/K` for next/prev, `1-4` for layer switch, `Esc` to dismiss, `?` for help overlay) are table stakes. They cost ~half a day to implement and lift the perceived product caliber by a full tier. An ambient hint bar (bottom-right pill showing key shortcuts) teaches them without overwhelming on first visit.

**7 · Mobile must be a deliberate decision, not a side effect.** "Responsive" without intent is broken-desktop-on-mobile. The choices are: (a) gate to desktop with a polished landing page (acceptable for analyst-grade tools where the JTBD genuinely requires a large canvas), or (b) build a separate mobile-first lite view focused on a single high-value action (glance at today's priority + tap to deep-dive). Neither is wrong. Both ship. *Accidental responsive* is wrong.

**8 · Honest interactivity: never look interactive if you're not.** Input fields that don't capture text but have realistic placeholders rotating through plausible values are worse than no input. They train the user to expect interactivity and then break the contract. If the input is a marketing prop, render it as a labeled illustration, not an input. If it's real, capture the text and use it downstream (echo it in stage copy, in result content, anywhere).

**9 · First-visit guided tour is a standard product affordance.** Reference: Linear, Stripe Dashboard, Figma, Notion. Pattern: dim the page, spotlight the element being taught, tooltip floats next to it with title + body + dot row + Skip / Next. 3-5 steps max. Dismissible per step. Persisted to localStorage so it never re-shows after dismiss or completion. Anchored to real DOM elements (see Session 2026-05-29 entry 2 for the DOM-anchoring rule).

**10 · Disconnect routes break user trust.** A button labeled "View full report →" must route to *a report*, not to the same page the user is already on. A CTA "Show me the fix" must show the fix (or open the diagnosis card containing the fix), not toast "coming soon." Every label is a contract with the user. Verify the route's destination matches the label's promise; mismatches feel "broken" even when technically working.

**11 · Mockup-driven design review catches UI bugs prose misses.** Text-only design discussions (even detailed ones) hide bugs that visual mockups expose instantly — overlap with text, alignment drift, density problems, contrast issues. Ship mockups (HTML/CSS in a Visual Companion or in Figma) for any design that includes positioning, layout, hover/state changes, or density-sensitive content. Iterate the mockup until it lines up; only then write the implementation spec.

**12 · Realistic mock content in every mockup.** Empty boxes labeled with section headers read as "this part isn't finished." Mockups must use real-looking task names, real-looking dates, real-looking metrics — sourced from the project's actual mock dataset when possible. The cost of mock content is minimal; the cost of "is this a placeholder?" review confusion is enormous.

**13 · Mockup iteration cycle: expect 3-4 versions per surface.** The first version of a complex visual mockup will have at least one alignment or interaction bug invisible during construction and immediately visible to the reviewer. Plan for iteration: v1 captures the structure, v2 fixes the most obvious problems, v3 fixes the subtler ones, v4 lands clean. Don't write the production code until v4 (or whatever number lands clean) is approved.

**14 · Anti-pattern: hardcoded pixel coordinates for any element that should track another element.** Spotlights, tooltips, callouts, popovers, follow-cursor labels — anything that visually "attaches" to another element — must be DOM-anchored or ref-anchored, never hand-positioned. See Session 2026-05-29 entry 2 for the full rule.

**15 · Hover-arrow on clickable list cards: reserve right padding.** The card must reserve `padding-right: 32-36px` so wrapping title text never reaches the arrow zone. See Session 2026-05-29 entry 1 for the full rule + 4 patterns.

### Files modified
- `pulse/learnings.md` (this entry)

## Session 2026-06-09 — Standing rule amendment: preserve working homegrown systems

### Trigger
Mid-build directive from Rotem (2026-06-09 build session): "if there are
instances where we reinvented the wheel, it's fine. We don't need to undo
anything. We already did, in fact, it's good. We built our own systems. But
moving forward, that's something we should think about."

### Standing rule

**When a working homegrown system exists, do NOT migrate it to an
equivalent library just because the library is 'battle-tested.' Libraries
are for NEW functionality, not retrofits of working code. Migration risk +
scope creep outweigh library quality wins for systems that already work.**

### What this overrides

Earlier Session 2026-05-29 entries 3 standing rule #5 said "Coming soon
toasts are not acceptable for portfolio-grade products" — that still
applies. And entry 3's general guidance "use battle-tested libraries for
NEW work" still applies. This amendment **resolves the implicit tension**
when an existing system AND a library both could fulfill a need:
prefer the existing system if it works.

### Concrete applications (Pulse v2 spec amendment, 2026-05-29)

The spec dropped 2 library installs after this rule was established:

| System | Original spec | Amended spec |
|---|---|---|
| `components/ui/Toast.tsx` | Replace with `sonner` | Keep; new toasts use existing `setToast(message)` |
| `components/drawers/Drawer.tsx` | Refactor to wrap shadcn `Sheet` | Keep as-is; ConnectDrawer reuses without refactor |
| Theme inline pre-hydration `<script>` | Replace with `next-themes` `<ThemeProvider>` | Keep; ThemeToggle wires to existing `data-theme` + localStorage pattern |
| Inline `useReducedMotion` (existing consumers) | Migrate all consumers to a lib hook | Existing consumers keep prop-drilling per spec lock B7; only new components consume from `lib/useReducedMotion.ts` |

### Net library install count

After this amendment, F1 installs 4 npm deps + 7 shadcn primitives (not
the original 5 + 8). Verified clean in F1.1 build.

### Future-proof reframing

The complement of this rule: when a homegrown system has a real defect that
the library would fix (missing accessibility semantics, broken keyboard
nav, no reduced-motion path, etc.), the calculus flips. Migration becomes
worth the cost when the existing system is genuinely incomplete, not just
"old."

### Files modified

- `pulse/learnings.md` (this entry)

## Session 2026-06-09 — F1 build execution: React 19 + Vitest + shadcn snapshot rules

### What I did
Executed F1 Foundation Part A (Chunks 1.1-1.11): library install, Vitest harness, 9 lib/ helpers with TDD coverage (41 tests), 3 data-file changes (issues.json fix.tier + projectedEvidence, mock-workspaces.json, fix-previews.json + 8 SVG thumbnails), homegrown system preservation verification. Total: 5 commits, 41 passing tests, build clean.

### What worked
- **Test-first per lib/ file caught design bugs early.** `parseRecentSpike`'s chained-spike second-value semantics (per spec lock M1) only made sense once the test cases were written. The tests forced the implementation to handle `+50% → -10%` correctly (returns `-10`, not `+50`), which is what makes Today's Priority not resurface fixed issues.
- **The TodoWrite list as a runtime checklist.** Each F1 task ticked off in turn. Lost minimal context on the multi-hour sprint because the next task was always visible in the list.
- **Tag-per-chunk discipline.** `pre-F1-foundation` (before any code), `F1-chunk-1-foundation-part-A` (after) gives clean rollback points. `git diff pre-F1-foundation HEAD` shows exactly what F1 changed.

### What broke / what to remember

**STANDING RULE: shadcn init unconditionally overwrites `app/globals.css` and `lib/utils.ts` (and possibly `components/ui/`).** Before running `npx shadcn@latest init` on any existing codebase:
1. `cp app/globals.css app/globals.css.pre-shadcn` (or commit-then-restore via git)
2. `git show HEAD:lib/utils.ts > /tmp/utils.ts.original`
3. Run init.
4. Diff each file. Restore the project-specific tokens / helpers. Merge shadcn's additions (CSS variables for `--background`, `--primary`, `--border`, etc., and the `twMerge` upgrade to `cn`) into the restored versions.
5. In `app/globals.css`, append a "shadcn compatibility layer" `@theme inline` block that maps shadcn's expected tokens onto the project's existing palette. shadcn primitives then render in the project's identity, not shadcn defaults.

**STANDING RULE: React 19 + Vitest 4 starts with `@vitejs/plugin-react@5`, not v6.** Plugin v6 has a known React 19 JSX runtime resolution issue that creates duplicate `ReactSharedInternals` modules. Symptom: `TypeError: Cannot read properties of null (reading 'useState')` traced through `resolveDispatcher()`. Plugin v5 is babel-based and slower on first compile (~120 s on Apple Silicon for this project) but resolves cleanly. Subsequent runs are <2 s. Verify the harness with a `renderHook(() => useState(...))` smoke test before building out the suite. Revisit v6 only after the React 19 upgrade guide explicitly clears it.

**STANDING RULE: when `useState` throws null, suspect duplicate React modules first.** Both failures in this session (shadcn replacing lib/utils.ts and plugin-react@6 JSX runtime) surfaced identically. Pattern: the React resolving for one component is a different module instance than the React that mounted the component tree. Before debugging your code, run `npm ls react` and verify the count is exactly 1.

**STANDING RULE: production build is the canary, dev server is not.** Two pre-existing TS strict and SSR-prerender bugs (`ChipAction.message` narrowing in `chipMap.ts`, `useSearchParams` without Suspense in `app/page.tsx`) had survived months of dev-server work because Next's dev mode is more permissive than `next build`. Add `npm run build` as a gate to any branch that touches strict TS or `useSearchParams`/`usePathname`. The 30-second build run catches errors that the dev server defers indefinitely.

### Lessons for next session

When adding a new dependency to any existing codebase, the audit sequence is:
1. Snapshot files the installer is known to touch.
2. Install.
3. Diff. Selectively restore project-specific code; merge installer additions.
4. Run the full build (`npm run build`) before running tests.
5. Run the full test suite.
6. Commit only after both pass.

This sequence caught all four issues from F1.1 (shadcn globals overwrite, lib/utils overwrite, ChipAction narrowing, Suspense wrapper) before they propagated into F2+.

### Files modified
- `pulse/learnings.md` (this entry)
- (F1 commits: see git log between `pre-F1-foundation` and `F1-chunk-1-foundation-part-A`)

---

## Session 2026-06-09 (cont.) — Chunk 2 F1 Foundation Part B closeout

Continued the Pulse v2 sprint through Chunk 2 (Foundation Part B). Same operating principles as Part A: no rush, quality is the only deadline, TDD discipline on lib/* + hooks, no em dashes in user-facing strings, preserve homegrown systems (Drawer, Toast, theme inline script, prop-drilled useReducedMotion).

### What shipped (Tasks 2.1 → 2.13)

- **2.1 Em-dash sweep**: 49 hits → 0 across JSON files, app/, components/. Script `_review/verify-em-dashes.mjs` walks `git ls-files` and tracks multi-line `/* */` block comments so internal documentation hits don't count against the user-facing budget.
- **2.2 Chip routing fixes**: date-picker chip routes to ISS-003 with `switchToPage: "Onboarding"` so the canvas page-tab swaps before the AI fly fires.
- **2.3 FREE_TEXT_FALLBACK removed**: free-text Enter now shows an inline hint below the prompt with paper-rise animation, auto-dismiss after 4s. No toast, no auto-routing (honest-interactivity, spec lock #1).
- **2.4 Universal Apply Fix / Compare**: `FIX_SUPPORTED` Set removed entirely. `onApplyFix` and `onCompare` now read `issue.fix.tier` from `data/issues.json` ("rich" | "simple" | "none"). Both tiers fire the existing morph; tier-none is a no-op without a toast.
- **2.5 Coming Soon toast purge**: the ConnectPill, Apply Fix, and Compare toast paths are gone. The universal affordance shape (toast prop on Drawer share, etc.) remains.
- **2.6 Layer toggle bug**: verified the existing infrastructure already produces visually distinct heatmaps via per-layer OKLab palettes (FRICTION/RAGE/DEAD/ATTENTION anchors) + per-zone `layerIntensities` in data. The categorical-primitive refactor (rage = sharp dots, dead = voids, attention = gaze trail) deferred to a future iteration — current state is correct, not minimal.
- **2.7 ThemeToggle + dark mode tokens + pre-hydration script**: homegrown light/dark flip in `components/layout/ThemeToggle.tsx`. The `[data-theme="dark"]` block in `app/globals.css` re-evaluates the shadcn compat layer against inverted surfaces. Friction + severity palettes intentionally do NOT re-theme (semantic). Inline pre-hydration `<script>` in `app/layout.tsx` reads `pulse_theme` from localStorage and stamps `data-theme` before React hydrates — no flash on reload. `.theme-transitioning *` class on `<html>` for 280ms slides the universal cascade across `background-color`, `color`, `border-color`, `fill`, `stroke`.
- **2.8 useKeyboardShortcuts hook**: single homegrown wrapper around react-hotkeys-hook (6 TDD tests pass). Owns Pulse's global shortcut surface: `/`, `j`, `k`, `esc`, `1-4`, `?`. `/` and `?` use `useKey: true` because react-hotkeys-hook matches against the mapped `e.code` by default, and `Slash` would never equal `/`. `/` also opts into `enableOnFormTags: ["INPUT", "TEXTAREA"]` so it works while the prompt is focused.
- **2.9 KeyboardHelpOverlay**: shadcn Dialog primitive (radix-ui under the hood) gives focus trap + Esc handling for free. Styled with Pulse tokens, kbd chips rendered in JetBrains Mono, grouped Navigate / Heatmap layers / Help.
- **2.10 KeyboardHintPill**: bottom-right pill fades after 4s or first keypress, writes `pulse_kb_pill_dismissed` so returning visitors never see it twice. Click opens the help overlay.
- **2.11 useLastSessionMemory**: localStorage snapshot under `pulse_session` covering layer, dateRangeKey, selectedIssueId, openDrawer. Writes debounce 200ms; J/K/layer-cycle spam collapses to one write. Read synchronously in useState initializer so first paint matches stored state. 6 TDD tests pass: reads cleanly, tolerates corrupt JSON, merges patches immediately in-memory, debounces writes by 200ms, collapses bursts.
- **2.12 ConnectDrawer**: two-step "Connect a workspace" flow built on the homegrown Drawer primitive. Step 1 source picker (Figma / Codebase / Production), step 2 workspace picker (3 mock workspaces from `data/mock-workspaces.json`), on confirm writes `pulse_connected_workspace` to localStorage and fires `onConnected(id)`. Honest interactivity: no fake loading spinner, no toast about "coming soon".
- **2.13 TourOverlay**: 4 first-visit steps DOM-anchored via @floating-ui/react. Anchors via `data-tour="canvas|scrubber|prompt|layers"`. `autoUpdate` keeps the callout pinned across viewport reflows. Gated to viewport >= 1280px and `pulse_tour_seen !== "1"`. Renders into `document.body` via a portal so it sits above drawer/dialog z-index. Highlight ring around the anchor (accent border + warm shadow). Skip + Got it both finish.

### Wiring into the home page (app/page.tsx)

- `useKeyboardShortcuts` hooked. Escape cascade: `helpOpen → connectOpen → compareOpen → openDrawer → openZoneId`. Each Esc press unwinds exactly one layer of state, then no-ops.
- `useLastSessionMemory` wired: `layer` + `openZoneId` + `openDrawer` persisted on every change. On mount, `layer` and `openDrawer` are restored from snapshot; `openZoneId` is NOT restored (peakDay scrubber jumps could surprise a returning visitor — same-room-same-lights, not frozen-frame).
- ConnectPill onClick now opens ConnectDrawer instead of firing "Coming soon" toast.
- PromptBar accepts `inputRef` (so `/` can focus it from anywhere) and `inlineHint` (shown under the chips with paper-rise animation).

### What broke / what to remember

**STANDING RULE: react-hotkeys-hook matches against `e.code` by default, not `e.key`.** Symptom: a hotkey bound to `/` never fires in jsdom tests (or on punctuation keys generally) because the synthesized KeyboardEvent only has `key="/"` set, while the matcher receives `code="Slash"` from real browsers, runs `L(code)` → `"slash"`, and compares against `["/"]`. Two-part fix:
1. In the production hook, pass `useKey: true` for punctuation-based bindings (`/`, `?`, `:`, etc.) so the matcher reads `e.key` directly.
2. In tests, set both `key` and `code` on the synthesized KeyboardEvent. Map of common codes: `/ → Slash`, `j → KeyJ`, `1 → Digit1`, `Escape → Escape`.

**STANDING RULE: when adding a portal-rendered overlay (Tour, Help, etc.), always anchor to `document.body` via `createPortal`.** A portal sibling of the home main element inherits its `opacity: 0; pointer-events: none` during compare-view fade and the overlay disappears with the canvas. Portal-to-body bypasses that subtree opacity entirely. Lessons learned with the existing Toast (which already lives in a portal) carried directly to KeyboardHelpOverlay (Dialog primitive ports to body) and TourOverlay.

**STANDING RULE: keyboard shortcuts that compose with text inputs MUST opt into `enableOnFormTags`.** Default react-hotkeys-hook behavior is to suppress firing while a form element has focus. `/` is the canonical case — users press `/` while the prompt is focused expecting to "go to" the prompt; the hook would otherwise eat it silently. Pair this with `preventDefault: true` so the browser doesn't also insert the slash character.

**STANDING RULE: theme inline scripts must run before React hydrates.** The pre-hydration `<script>` in `app/layout.tsx` lives inside `<head>` so the browser parses + executes it before the `<body>` paints. If you move it into the React tree, you get a flash of the wrong theme on reload. Companion rule: the dark token block in `globals.css` lives BELOW the shadcn compat layer so the `[data-theme="dark"]` selector wins specificity ties against `:root` declarations of the same vars.

**STANDING RULE: when restoring a UI state surface from localStorage, gate against deep-link signals first.** The Pulse home page accepts `?drawer=components|brief` from the LeftRail's cross-route hand-off (Components on /scan routes to `/?drawer=components`). If the session snapshot restores `openDrawer: "brief"` over that, the explicit cross-route signal loses. The fix: in the restore effect, skip drawer restore when `initialDrawerParam` exists. General principle: explicit user signals (URL params, query strings, hash) beat implicit persistence.

### Files modified (Chunk 2 commits)

Tasks 2.1-2.5: `f6c6f87 feat(2.1-2.5): em-dash sweep + chip routing + Coming Soon kill + universal Apply Fix/Compare`

Task 2.7: `5dbf002 feat(2.7): ThemeToggle + dark mode tokens + pre-hydration script`

Tasks 2.8-2.11: `9cd7229 feat(2.8-2.11): keyboard surface + last-session memory`

Tasks 2.12-2.13: `19004cc feat(2.12-2.13): ConnectDrawer + TourOverlay + home page wiring`

### Lessons for Chunk 3 (F2 Insight-forward home)

- Build incrementally on the same TDD discipline. Each lib/hook gets a failing test → implement → pass → commit cycle.
- The new keyboard surface is in place — when Chunk 3 adds new screens or surfaces, hook them into the `onEscape` cascade in order of recency (most-recently-opened closes first).
- The session memory hook is ready for additional fields (e.g. selected fix-cascade step, brief-drawer scroll position). Add patches conservatively — the snapshot should describe "where I was" not "what I was doing".
- The tour overlay only fires once per visitor. When Chunk 3+ moves anchors around, update the `STEPS` array's `target` strings rather than reseeding the storage key — returning visitors should not be re-tourised after a refactor.

## Session 2026-06-10 — Pass 3: compare-as-instrument (instr-3) + adversarial review findings

Shipped the last pass of the instrument upgrade: compare-states as a scoped drag-handle interaction. A "+" handle rides the scrubber playhead; click or drag it to drop a second playhead. Both become sibling `role="slider"` elements (WAI-ARIA APG multi-thumb), a tinted band marks the compared span, and the side panel swaps to a unified What-changed diff list (appeared / resolved / still present). Esc cancels and restores the pre-compare position; "Exit compare" commits. Canvas follows the last-moved playhead; stays whole (no split, per the cognitive-load critique).

### The big one: a convention inversion that shipped in Pass 1

`peakDayOffset` counts FORWARD through the track (0 = oldest day, 6 = today) — the authoritative mapping lives in HeatmapLayer (`peakHoursAgo = (6 - offset) * 24 + 12`). Three lib helpers re-derived the mapping locally and got it BACKWARDS: the new compareDiff classifier, and the already-shipped `getSparklinePoints` (sparkline rendered mirrored: recent spikes drew on the "6 days ago" side) and `computeWindowHealthDelta`. The tests passed because the synthetic fixtures encoded the same wrong assumption as the implementation.

**STANDING RULE: when a data field's meaning is a CONVENTION (axis direction, origin, units), there must be exactly one exported mapping function, and every consumer must go through it.** Now `peakDayToHoursAgo()` in lib/scrubberMetrics.ts, with a regression test that cross-checks the HeatmapLayer formula for every track day, plus an axis-direction guard ("an issue peaking today lands in the LAST sparkline point"). Test fixtures that only mirror the implementation's assumption are worthless against convention bugs; assert against the AUTHORITATIVE consumer (the canvas) instead.

### Adversarial review caught a second semantic bug: window SHAPE

First draft classified "present in window" as a one-sided lookback `[playhead, playhead + 72h)`. The canvas renders a SYMMETRIC gaussian (σ = 18h) around each peak. Result: a zone peaking 36h ago read as "new this window" while visibly blazing at the OLDER playhead — the exact inverse of the truth. Fixed to a band CENTERED on the playhead (±30h, where a typical zone's bloom stays above the 0.15 render floor).

**STANDING RULE: a text readout that claims to describe a visualization must share the visualization's exact semantics — same axis, same origin, same envelope.** "Present" in the diff now means "visibly firing on the canvas at that moment." The regression test encodes the reviewer's repro (peak 36h ago, playheads at 0h and 48h → must read "resolved").

### Pointer-capture lifecycle rules (from confirmed review findings)

1. **Esc (or any mode teardown) must also kill in-flight drags.** Esc mid-drag cancelled compare but left the captured pointer dragging; the next pointermove resurrected the mode with the restore snapshot already destroyed. Pair: `move()` on the state hook is a no-op when the mode is off (functional-updater guard), and the keydown handler calls `endDrag()` before `onCancelCompare()`.
2. **`pointercancel` must never commit an action.** It was routed through the same handler as `pointerup`, so an aborted touch gesture (scroll takeover) "clicked" the + handle and spawned compare. Branch on `e.type === "pointercancel"`: tear down, don't commit.
3. **Capture on the element that survives the gesture.** The + handle unmounts when compare spawns; capture goes to the track element (this one was designed right the first time — kept as a rule).
4. Click-vs-drag slop scales by pointer type: 4px mouse, 10px touch.

### Focus + ARIA rules for mode-switching controls

- **When the focused control unmounts on mode exit, move focus explicitly** (compare thumb + Exit button both unmount; focus now returns to the main thumb; spawn focuses the new thumb so arrows steer it immediately).
- **Crossable dual thumbs need POSITIONAL labels**: whichever thumb is older announces "Compare-from time". Fixed identity labels lie to screen readers the moment thumbs cross.
- **aria-valuenow must increase in the APG direction** (Right/Up = more). Internal model is hours-AGO; report hours-INTO-track instead. ArrowUp/Down mirror Left/Right; PageUp/Down do 3-day jumps (a 168h "jump" on a 168h track is just Home/End in disguise).
- aria-valuetext dates use the same UTC formatting as the visible labels (one calendar, every channel).

### Contrast tokens

`--accent` #F07856 is 2.74:1 on cream — fails 3:1 non-text contrast as the SOLE identifier of a control (ghost-thumb ring, + ring, focus outlines). Added `--accent-stroke`: accent-ink rust in light mode, raw accent in dark mode (where it passes). 10px direction-label text dropped from friction-palette colors (teal = 1.8:1 on cream) to graphite; the colored GLYPH stays as redundant decoration.

### Don't route a feature's only readout through a container that hides

`.side-panel` is `display:none` below 1400px (FrictionPanel accepts that; it duplicates the canvas). ComparePanel is the compare feature's ONLY readout and its WCAG 1.1.1 text equivalent — it now stacks under the canvas below 1400px (`.compare-stack`), the same pattern ConnectedIssuesPanel established. The tour runs from 1280px and promises the panel, so 1280-1399 had every affordance and zero output.

### Process notes

- Review shape: 3 parallel reviewers (spec compliance, code quality, a11y/interaction) → 2 adversarial refuters per serious finding. 7 serious findings confirmed, 0 refuted as false positives, ~17 minors. The two semantic bugs (window shape, Esc zombie) would not have been caught by tests-pass/build-clean verification.
- Blessed deviations from the plan text (recorded here so future reviews don't re-flag): always-visible + handle (the plan's own goal statement beats Task 3.1's hover-reveal), presence-based diff rows instead of fabricated "12 → 27 rage clicks" metrics (honest interactivity), row click opens the diagnosis card WITHOUT moving playheads, panel summary strip + "Compare mode off" exit announcement, Esc=cancel-restore vs Exit=commit split.
- Capture script: `_review/shoot-instr-3-compare.mjs` (6 stills incl. dark theme + row-open state).
- `_review/hero-04-compare.mov` had been clobbered by a failed April 26 re-record (36-byte QuickTime stub); restored from git.

### Files

Commit `feat(instr-3)`: lib/compareDiff.ts, lib/useCompareState.ts, lib/scrubberMetrics.ts, components/scrubber/HeroScrubber.tsx, components/compare/ComparePanel.tsx, components/canvas/HeatmapLayer.tsx, components/tour/TourOverlay.tsx, components/keyboard/KeyboardHelpOverlay.tsx, app/page.tsx, app/globals.css, vitest.setup.ts + 5 test files (133 tests total).
