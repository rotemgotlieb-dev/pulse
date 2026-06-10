# Pulse Instrument-Grade Upgrade Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Promote Pulse from "dashboard with hidden features" to "instrument" — a dense, ergonomic UX research surface where the previously-hidden interactions (Compare states, related issues, Show me the fix) become first-class, always-visible affordances.

**Architecture:** Five sequential implementation passes, each shipping independently. The earlier passes build the ARIA + state-machine foundations that the later passes depend on. The scrubber becomes the page's primary control. Comparison stops being a global mode and becomes a scoped drag-handle interaction. The connected-issues panel is a ranked list, not a node-link graph (research showed lists outperform graphs below ~20 nodes). All motion respects `prefers-reduced-motion`. All visualizations get text-equivalents. Accent color is capped to three semantic meanings.

**Tech Stack:** Next.js 16 + React 19 + TypeScript 5 + Tailwind v4 (CSS-token-driven) + Vitest + Playwright (screenshot harness). No new runtime dependencies — date-fns is already installed for date math.

**Research:** Spec synthesized from a 5-agent workflow (instrument-grade UIs, comparison patterns, network/graph UI, time-scrubbers as instruments, dashboard-vs-instrument principles) then refuted by two adversarial critics (cognitive-load lens, novice + a11y lens). Amendments from both critics baked into this plan.

---

## Chunk 1: Pass 1 — Scrubber as hero + ARIA foundations

**Why first:** Highest signal per LOC. Even without compare or the rest, a properly weighted scrubber with a Δ-badge and a sparkline transforms the page's posture from "dashboard with a date picker" to "instrument with a primary control." All later passes depend on the ARIA semantics established here.

### Task 1.1: lib/scrubberMetrics.ts — pure helpers + TDD

**Files:**
- Create: `lib/scrubberMetrics.ts`
- Create: `__tests__/scrubberMetrics.test.ts`

**Helpers to implement:**
- `hoursAgoToDate(hours: number, now?: Date): Date` — convert "hours ago" scalar to absolute Date
- `dateToHoursAgo(date: Date, now?: Date): number` — inverse
- `formatRangeLabel(windowHours: number, endHoursAgo: number, now?: Date): string` — "May 12 → Jun 9 · 7-day window"
- `getShipEvents(): { hoursAgo: number; label: string }[]` — mock ship events at known points (24h, 72h, 120h) so the scrubber renders ship markers without needing a new data file
- `getSparklinePoints(issues: Issue[], windowHours: number, currentTime: number): number[]` — N points (one per day) showing issue volume in the window
- `computeWindowHealthDelta(issues: Issue[], currentTime: number, windowHours: number): { value: number; direction: "up" | "down" | "flat" }` — health score change vs the prior equivalent window

- [ ] **Step 1: Write failing tests** in `__tests__/scrubberMetrics.test.ts` covering each helper with 2-3 cases
- [ ] **Step 2: Run tests, verify they fail** with "function not defined"
- [ ] **Step 3: Implement the helpers**
- [ ] **Step 4: Run tests, verify they pass**
- [ ] **Step 5: Commit** `feat(instr-1.1): scrubberMetrics helpers + TDD coverage`

### Task 1.2: DeltaBadge component

**Files:**
- Create: `components/scrubber/DeltaBadge.tsx`

**Spec:**
- Pill, 13px JetBrains Mono numerals, 11px GS eyebrow above ("HEALTH")
- Direction icon: `▲` (up, teal), `▼` (down, coral), `−` (flat, slate)
- Tabular numerals
- `aria-label="Health score change in current window: +4.2"`
- No animation in Pass 1 (defer to Pass 2's pass)

- [ ] **Step 1: Create the component** with props `{ value: number; direction: "up" | "down" | "flat" }`
- [ ] **Step 2: Inline style with Pulse tokens** (use `--accent` for up, `--critical` for down, `--slate` for flat)

### Task 1.3: SparklineTrack component (with hidden text equivalent)

**Files:**
- Create: `components/scrubber/SparklineTrack.tsx`

**Spec:**
- SVG sparkline, 32px tall, the full scrubber-content width
- Area fill (volume) at 30% accent opacity + line at 100%
- Hidden `<table>` with day-by-day values, linked via `aria-describedby` on the SVG, so screen readers get a textual summary (WCAG 1.1.1)
- No interactivity; clicks pass through to the underlying scrubber track
- Respects `prefers-reduced-motion` (no path tween on data change — instant swap)

- [ ] **Step 1: Render the SVG path from the points array**
- [ ] **Step 2: Add the hidden `<table>` accessible name region**
- [ ] **Step 3: Wire `aria-describedby`**

### Task 1.4: ScrubberDateInputs component (keyboard / AT alternative)

**Files:**
- Create: `components/scrubber/ScrubberDateInputs.tsx`

**Spec:**
- Two native `<input type="date">` controls labeled "Start" and "End"
- Bidirectionally synced with the slider state via callback props
- Hidden behind a "Set range manually" disclosure button (so they don't crowd the primary UI but ARE available to AT)
- Satisfies WCAG 2.5.7 (drag alternative)

- [ ] **Step 1: Render the disclosure button + collapsed panel**
- [ ] **Step 2: Wire bidirectional sync with parent (props: `value`, `onChange`)**
- [ ] **Step 3: Verify keyboard tab order moves through Start → End → done**

### Task 1.5: HeroScrubber component — main instrument

**Files:**
- Create: `components/scrubber/HeroScrubber.tsx`
- Reference: `components/scrubber/Scrubber.tsx` (existing implementation we're superseding)

**Spec:**
- Container: 96px tall (32px header + 32px sparkline + 24px track + 8px padding), full content width, `--cream` background, `--radius-md`, 1px `--warm-gray-100` border
- Header strip (32px): left "May 12 → Jun 9 · 7-day window" 14px GS Medium; right DeltaBadge
- Eyebrow ABOVE container: 11px JBM uppercase, `--slate`, "TIME RANGE · DRAG OR ←/→ TO SCRUB"
- SparklineTrack between header and track (32px)
- Track (24px row, 6px track height): muted `--warm-gray-100` bar with ship-event markers as 8px diamonds rotated 45°
- Thumb: 20px circle, `--accent` fill, 2px `--cream` ring, `--shadow-card`
- ARIA: `role="slider"`, `aria-valuemin={0}`, `aria-valuemax={168}` (hours), `aria-valuenow={hoursAgo}`, `aria-valuetext` returns a date string ("June 9, 2026, 2:00 PM"), `aria-label="Time scrubber"`
- Keyboard:
  - `←` / `→`: 24-hour step
  - `Page Up` / `Page Down`: 168-hour (1 week) step
  - `Home`: jump to now (0 hours ago)
  - `End`: jump to 168 hours ago
  - NO Alt/Cmd modifiers (would collide with VoiceOver / system shortcuts)
- Single 600ms entrance pulse on focus (NOT ambient). No breathing glow at rest.
- `prefers-reduced-motion`: thumb scrub is instant (no easing); pulse is suppressed
- "Set range manually" disclosure → ScrubberDateInputs
- Visible inline "Press ? for keys" hint at the right edge of the track (links to existing KeyboardHelpOverlay)

- [ ] **Step 1: Component skeleton** with all sub-components nested
- [ ] **Step 2: Wire props** `{ value, onChange, onDragStart, onDragEnd }`
- [ ] **Step 3: ARIA semantics + valuetext formatter**
- [ ] **Step 4: Keyboard handlers** (←/→/PageUp/PageDown/Home/End)
- [ ] **Step 5: Pointer drag handler** (reuse from existing Scrubber if straightforward)
- [ ] **Step 6: Visible "Set range manually" disclosure**
- [ ] **Step 7: Entrance pulse animation** with `prefers-reduced-motion` gate

### Task 1.6: Wire HeroScrubber into app/page.tsx

**Files:**
- Modify: `app/page.tsx` (replace existing `<Scrubber>` import + usage)

- [ ] **Step 1: Import HeroScrubber + computed metrics (delta, sparkline points, ship events)**
- [ ] **Step 2: Replace the existing `<div data-tour="scrubber"><Scrubber ... /></div>` usage with `<div data-tour="scrubber"><HeroScrubber ... /></div>`**
- [ ] **Step 3: Move the scrubber ABOVE the canvas** (instrument-grade pattern: primary control sits at top of work area, not below it)
- [ ] **Step 4: Update the tour step body** to mention "?" for keys

### Task 1.7: Pass 1 close-out

- [ ] **Step 1: `npx vitest run` — all tests pass**
- [ ] **Step 2: `npx tsc --noEmit` — clean**
- [ ] **Step 3: Run screenshot script — capture new home, dark home, focus state**
- [ ] **Step 4: `node _review/verify-em-dashes.mjs` — 0 hits**
- [ ] **Step 5: Manual a11y check via Playwright + axe-core on the scrubber**
- [ ] **Step 6: Commit `feat(instr-1): scrubber-as-hero + ARIA + sparkline + delta badge + date inputs`**

---

## Chunk 2: Pass 2 — Fix-preview slot

**Why second:** Completes the scrub → ship → outcome loop with Pass 1's foundations. Independent of compare/connected work.

### Task 2.1: FixPreviewSlot component

**Files:**
- Create: `components/scrubber/FixPreviewSlot.tsx`
- Modify: `app/page.tsx` (mount under HeroScrubber)

**Spec:**
- Slot directly under the canvas, full canvas width, 72px tall
- `--cream` background, 10px radius, 1px `--warm-gray-100`
- Left-border accent 2px when a recent fix intersects the current scrub window
- Content (left to right): `◐ Fix shipped Jun 6 · Checkout CTA rage −34%`, then 2-line diff snippet (mono 12px), then right-aligned "Open diff →" link
- `aria-live="polite"` on the slot container so screen readers announce when a new fix appears
- Slides up 8px + fades in 220ms when scrub passes a ship marker (respects reduced-motion)
- Empty state: faded "No recent fixes in this window" at 50% opacity

- [ ] **Step 1: Component skeleton with props** `{ activeFix: Fix | null }`
- [ ] **Step 2: Style + aria-live wiring**
- [ ] **Step 3: Animation gated on prefers-reduced-motion**
- [ ] **Step 4: Wire into app/page.tsx + add mock fix data to scrubberMetrics**
- [ ] **Step 5: Commit `feat(instr-2): fix-preview slot under canvas`**

---

## Chunk 3: Pass 3 — Compare-states as scoped drag-handle interaction

**Why third:** Headline feature, but only viable AFTER ARIA foundations from Pass 1.

### Task 3.1: Compare drag-handle on scrubber thumb

**Files:**
- Modify: `components/scrubber/HeroScrubber.tsx` (add `+` handle on hover/focus)

**Spec:**
- On thumb hover OR focus, reveal a small "+" handle to the right of the thumb (16px circle, ghost accent border)
- User can click/drag the "+" to instantiate a second thumb at a different point on the track
- Both thumbs become independent draggable sliders (two sibling `role="slider"` elements per WAI-ARIA APG dual-thumb pattern)
- Each thumb's `aria-label` distinguishes them ("Compare-from time" / "Compare-to time")
- Esc: cancels compare mode and restores prior state (does NOT silently commit timestamps)
- Visible "Exit compare" button appears in the scrubber header strip when compare mode is on
- `aria-live` announcer reads "Compare mode on. Comparing May 30 to June 9. 14 friction zones changed." on toggle

### Task 3.2: ComparePanel (side panel becomes unified diff list)

**Files:**
- Create: `components/compare/ComparePanel.tsx`
- Modify: `app/page.tsx` (swap FrictionPanel for ComparePanel when compare mode is on)

**Spec:**
- ComparePanel replaces the existing right-side FrictionPanel when compare mode is on
- Renders a unified diff list: each row shows `<zone> · 12 → 27 rage clicks · +125%` with severity shape (square/triangle/circle) + color
- Click a row pulses BOTH timestamps on the canvas (uses the existing zone-pulse motion)
- Canvas stays whole at full size — does NOT split
- Empty state: "No changes between these two windows"

### Task 3.3: Compare state machine

**Files:**
- Modify: `app/page.tsx` (add `compareSecondTime` state, compareMode derived flag)
- Maybe: `lib/useCompareState.ts` (extract if logic exceeds ~50 LOC)

- [ ] All steps + commit per pass

---

## Chunk 4: Pass 4 — Connected-issues ranked list

**Files:**
- Create: `components/issues/ConnectedIssuesPanel.tsx`
- Modify: `data/issues.json` (add `relatedTo` arrays if not already present; check existing data)
- Modify: existing FrictionPanel or app/page.tsx (mount the panel below the FrictionPanel when a zone is selected)

**Spec:**
- Renders when an `openZoneId` is set
- Header: "Connected to: <selected issue title>"
- Up to 5 rows, each 32px
- Each row: severity-shape icon + zone title + relationship label ("shares component" / "same user segment" / "same fix tier")
- Hover lift + dotted underline on title
- Click navigates to issue deep-dive (`/issues/<id>` — will 404 until Chunk 5 ships /issues, that's OK)
- 24×24 min hit target (WCAG 2.5.8)

---

## Chunk 5: Pass 5 — Tour shrink + affordance treatments + accent audit + framing tagline

### Task 5.1: Shrink tour to 3 steps

**Files:**
- Modify: `components/tour/TourOverlay.tsx`

**New STEPS array:**
1. **Scrubber** (target: scrubber, placement: bottom): "This is the instrument. Drag to scrub, press ? for keys."
2. **Compare** (target: compare-handle, placement: bottom): "Drag the + to compare two states. The side panel shows what changed."
3. **Layers** (target: layers, placement: left): "Friction, rage clicks, dead clicks, attention. Press 1 to 4 to flip."

### Task 5.2: Accent token audit

- Cap `--accent` to 3 meanings: playhead, active thumb, currently-selected node
- Remove from: tab borders, fix-slot left border (use `--info` instead), the word "instrument" in topbar (plain text), cross-highlighting (use `--warm-gray-50`)

### Task 5.3: Framing tagline

**Files:**
- Modify: `app/page.tsx` (add topbar tagline above the prompt)
- Maybe: `app/layout.tsx` (update `<title>` metadata)

- Top-of-page tagline: "Pulse · a UX instrument" — plain text, no special color, no subtitle

### Task 5.4: Affordance treatments

- Compare drag-handle: dashed accent underline at rest, becomes solid on hover (signals "interactive")
- Related-issue rows: dotted underline on title; hover lifts the row 1px
- "Show me the fix" CTA on diagnosis card: small `→` that nudges 4px right on hover
- DO NOT add ambient/idle animations beyond the existing 600ms entrance pulse on the scrubber thumb

### Task 5.5: Close-out
- Final type-check, test, screenshot, commit, tag `instrument-upgrade-shipped`

---

## Standing constraints (re-stated for executing agents)

- No em dashes in user-facing strings (use commas)
- Banned words: leverage, ensure, passionate, seamless, intuitive, robust, holistic
- Preserve homegrown systems (Drawer, Toast, theme inline script, prop-drilled useReducedMotion)
- Honest interactivity (no fake spinners, no Coming Soon)
- All motion gated on `prefers-reduced-motion`
- All custom-role controls (`role="slider"` etc.) need proper aria-* support
- Every visualization needs a text equivalent (`aria-describedby`-linked `<table>` or visible alt list)
- Min hit target 24×24 CSS px
- TDD for every lib/ helper
- Don't decorate. Don't add features the user didn't ask for. Ship one pass at a time.
