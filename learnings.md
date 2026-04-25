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
