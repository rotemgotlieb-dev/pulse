# Pulse v2 Design Specification

| Field | Value |
| :--- | :--- |
| Date | 2026-05-29 |
| Status | Locked, ready for plan |
| Source | design-process.md, learnings.md (Session 2026-05-29 entries 1, 2, 3) |
| Authors | Section agents A, B, C, D (synthesized) |
| Target build | Phases F1 through F6 (Foundation through Deploy) |
| Repository root | `/Users/rotemgotlieb/Desktop/Pulse/pulse/` |

## Executive Summary

Pulse v2 turns a competent demo into a portfolio-grade product. The current build opens with a prompt bar and expects the user to ask for value. The locked v2 build delivers value on first paint: a pre-computed Today's Priority strip sits at the top of the home page, page tabs and friction cards carry severity signal, and the heatmap canvas reads as four categorically distinct lenses rather than four recolored radial blooms. The deep-dive page ships the signature interaction of the product: a five-state Generate Fix cascade that types a diff, renders a live before/after morph, fires a verification poll, and closes the loop with an in-flight pill in the page header. The /scan flow stops fabricating its own inputs and routes to a real deep-dive report. Mobile gets a deliberate lite surface (priority strip, health card, top five friction cards, what-changed list) rather than a broken desktop layout. Foundation polish strips every Coming Soon toast from the product, sweeps every U+2014 em dash from user-facing prose, wires light and dark themes, and binds keyboard shortcuts behind a four-second hint pill.

The build ships in six sequenced phases. F1 is the foundation pass: em-dash audit, layer-toggle bug fix, chip routing fixes, light/dark tokens, keyboard shortcuts, last-session memory, and the universal Apply Fix and Compare flows. F2 is the insight-forward home page: Today's Priority strip, severity-bearing page tabs, layer-toggle preview cards, scrubber promotion, clickable friction cards, what-changed panel, and the four-step first-visit tour. F3 is the deep-dive Generate Fix cascade. F4 is the /scan polish. F5 is the mobile lite shell plus components and brief drawer fixes. F6 is deploy and case-study capture. F1 and F5 share the most foundation overlap and can be parallelized; F2 must land after F1 to inherit the foundation systems; F3 can be built independently against the deep-dive route; F4 has no cross-section dependencies.

After v2 ships, a first-time user sees a pre-computed answer in the first second, learns the four key affordances via a DOM-anchored tour in the next 12 seconds, and explores the canvas with severity-sorted tabs, four distinct lenses, and clickable friction zones. A returning user lands on their last page, layer, scrubber position, and theme. A reviewer on mobile gets a three-second briefing rather than a clipped desktop. Every interactive affordance produces a real (mocked) response. The product reads as a tool that ships fixes, not a tool that catalogs problems.

## Target Users and Jobs-To-Be-Done

The primary designer persona owns a component library and a product surface. Their job is to discover and resolve UX friction before it reaches escalation. They visit Pulse daily for ten minutes, ideally during morning triage. They need to see what is on fire right now (Today's Priority strip), understand why (deep-dive diagnosis), generate a fix they can hand to engineering (Generate Fix cascade), and verify the fix landed (in-flight pill plus verify state). They use keyboard shortcuts because they live in design tools and code editors. They expect categorical clarity in any layered view because they have lived through dashboards that recolored the same chart four ways.

The secondary Director persona owns a portfolio of products. Their job is to glance at health and route attention. They visit Pulse on mobile during commutes and in standups. They need three signals in three seconds: is anything on fire, what is the team's health score, and what changed this week. They never run a scan, never generate a fix, never open a drawer. The mobile lite shell is theirs; the desktop investigation tools are not.

## Scope, Non-Scope, and Case-Study Caveats

In scope for v2: the four surfaces (home, deep-dive, /scan, mobile lite home plus mobile-formatted deep-dive), the two drawers (Components and Weekly Brief), foundation polish (theme, shortcuts, em-dash audit, Coming Soon kill, layer fix, last-session memory, tour overlay), and the cascade interaction. All mocked endpoints (`/api/share/slack`, `/api/share/pdf`) ship as Next.js route handlers with synthetic latency.

Out of scope and deferred: real backend integration, real Figma OAuth, real Slack delivery, real PDF generation, multi-tenant theming, the tablet 481-to-1023 px window (locked as either-mobile-or-desktop with no in-between), per-page tour replay, and any disconnected URL routing beyond what is specified.

Case-study-only honesty caveats that the product itself does not disclose but the supporting writeup must: the Generate Fix cascade carries pre-authored diffs and morphs only for ISS-002 (full variant) and the other rich-tier issues (ISS-001, ISS-010, ISS-011); other issues run the lite cascade ending at the typed diff. The verify state's confirmation arrives on a 60-second mock poll, not a real CI hook. The share endpoints return synthetic success regardless of payload. The ConnectDrawer stores selection to localStorage rather than authenticating Figma. The "Switch to desktop view" mobile action copies a link rather than forcing a UA switch.

## Battle-Tested Libraries

Pulse v2 builds on proven open-source primitives for NET-NEW functionality, while preserving working homegrown systems that already exist. All chosen libraries are Tailwind v4 compatible, TypeScript-first, and used in production at companies the portfolio audience recognizes (Vercel, Linear, Stripe).

**Standing rule (2026-05-29 amendment):** When a working homegrown system exists (current examples: `components/ui/Toast.tsx`, `components/drawers/Drawer.tsx`, the inline theme pre-hydration script in `app/layout.tsx`, the inline `useReducedMotion` hook in `app/page.tsx`), do NOT migrate it to an equivalent library just because the library is "battle-tested." Libraries are for NEW functionality, not retrofits of working code. Migration risk + scope creep outweigh library quality wins for systems that already work.

Future toasts use the existing `setToast(message)` pattern via the homegrown Toast. Future drawers (including ConnectDrawer) use the existing Drawer primitive. The theme toggle wires to the existing `document.documentElement.dataset.theme` + localStorage pattern (the inline pre-hydration script already prevents flash-of-wrong-theme).

| Library | Purpose | Used in |
| --- | --- | --- |
| **shadcn/ui** | Source for Dialog, Tabs, RadioGroup, Tooltip, Slider, Sheet, DropdownMenu primitives. Copy-paste components into the codebase via `npx shadcn@latest add ...`. Owned by us, customizable, no runtime dependency. | Page tabs (NEW Tabs refactor), Layer toggle (NEW RadioGroup 4-card grid), Keyboard help overlay (Tooltip + DropdownMenu), Mobile nav sheet (Sheet), any new modal-style flows |
| **@floating-ui/react** | Tooltip + popover positioning with auto-placement, viewport collision, virtual element anchoring. The right primitive for the DOM-anchored tour overlay per Session 2026-05-29 entry 2. | NEW Tour overlay tooltip positioning, NEW ShareMenu popover, any custom anchored callout |
| **react-hotkeys-hook** | Global keyboard shortcut bindings with input-focus exclusions (no J/K while typing). | NEW keyboard shortcuts: `/` focus prompt, `J`/`K` next/prev friction zone, `Esc` close drawer/card, `1-4` switch layers, `?` open shortcut help overlay |
| **date-fns** | Tree-shakeable date arithmetic and formatting. Lightweight (only the functions we import). | NEW Weekly Brief date range ("Week of May 19 · 25, 2026"), scrubber Δ-days computation, "Last seen" timestamps |
| **shiki** | Syntax-highlighted code rendering. The same highlighter Vercel uses for their docs. Real TypeScript / CSS highlighting in the cascade diff block. | NEW GenerateFixCascade diff block (Frame 3 of the cascade) |

**Preserved homegrown systems (no migration):**

| System | Path | Why preserved |
| --- | --- | --- |
| Toast component | `components/ui/Toast.tsx` | Working; new toasts use existing `setToast(message)` pattern |
| Drawer primitive | `components/drawers/Drawer.tsx` | Working; ConnectDrawer + existing drawers reuse without refactor |
| Theme inline script | `app/layout.tsx` pre-hydration `<script>` | Working; prevents FOUC; ThemeToggle wires to existing pattern |
| `useReducedMotion` (existing consumers) | inline in `app/page.tsx:430` | Prop-drilled in existing consumers per spec lock B7 (`AIChase`, `CompareView`, drawers). New components consume from `lib/useReducedMotion.ts`. |

### Deliberately Out of Scope

- **No state management library** (Zustand, Redux, Jotai). React useState + the `useLocalStorageState` pattern is sufficient for this app's state surface. Adding a state manager creates ceremony without benefit at this scale.
- **No data-fetching library** (SWR, TanStack Query). Pulse uses JSON files, not a backend. Direct imports.
- **No form library** (React Hook Form, Formik). The Connect flow is the only real form; its scope is small enough for native React.
- **No analytics, telemetry, or monitoring** library. Out of portfolio scope.
- **No full tour library** (intro.js, react-joyride, Shepherd). Their visual styles are too opinionated; the bespoke tour built on `@floating-ui/react` matches the Pulse aesthetic precisely.

### Package Installation Order

When implementing F1 (Foundation phase), install in this order to avoid resolution conflicts:

1. `npx shadcn@latest init` (initializes `components.json`, generates `lib/utils.ts` cn helper if not present, configures Tailwind)
2. `npx shadcn@latest add dialog tabs radio-group tooltip slider sheet dropdown-menu` (pulls 7 primitives into `components/ui/`). NOTE: `sonner` is intentionally NOT added — homegrown `components/ui/Toast.tsx` stays per the preserve-homegrown-systems standing rule.
3. `npm i react-hotkeys-hook date-fns shiki @floating-ui/react` (4 packages; `next-themes` intentionally not installed — the existing theme inline script in `app/layout.tsx` stays)

Verify each lands clean with `npm run build` before proceeding to F2.

## Per-Surface Design Specification

### Surface A: Home page (`app/page.tsx` desktop branch)

The home page is the answer-first surface. Top-of-fold order on first paint, top to bottom: Today's Priority strip, single-line prompt bar, page tabs row with Connect pill right-aligned, layer toggle as a four-card preview grid, scrubber with date-context strip above the canvas, canvas with friction panel as side-grid, what-changed panel, and an ambient keyboard hint pill pinned bottom-right. The page wraps its inner content in a `.paper-rise` class that triggers the 280 ms mount fade defined in `globals.css` (skipped under reduced motion).

#### Today's Priority strip

The first content row. Layout: linear gradient background from `rgba(--accent-rgb, 0.12)` to `0.04` at 135 degrees, 1 px border at `rgba(--accent-rgb, 0.25)`, 12 px radius, 14 by 18 px padding, flex row. Content: mono 10 px uppercase chip "TODAY'S PRIORITY" colored `--accent-ink` on `rgba(--accent, 0.15)` background; 14 px message starting with an 8 px `--sev-critical` dot; bold component-issue summary; plain trend prose; right-side "Open issue →" pill in 12 px semibold with 1 px `rgba(--accent, 0.4)` border. Attribute `data-tour-target="priority"` on the wrapping element. Click routes via `useRouter().push` to `/issues/{topPriorityId}` where the id is computed by `getTodaysPriority(issues)` from `lib/selectors.ts`.

Selection logic: filter issues to `status === 'open'` and `severity in ['critical', 'high']`, sort by `severityWeight * 1000 + Math.max(0, parseRecentSpike(evidence.recentSpike))`, return the first. Severity weights: critical=4, high=3, medium=2, low=1. When no critical or high open issues exist, render an empty state: "No critical issues open. Nice work."

First-paint typewriter animation (described in animation specs section). Subsequent renders within the same tab session skip the typewriter (gated by `sessionStorage.pulse_priority_typed`). Reduced motion path renders the full text statically.

#### Prompt bar (single line)

Replaces the current card-style PromptBar. Single row matching the locked mockup `.prompt-row`: 10 by 14 px padding, 1 px `--warm-gray-50` border, 10 px radius, `--cream` background. Layout: small mono "ASK PULSE" label (9 px uppercase `--slate`); flex-1 input with 13 px `--graphite` placeholder; `<kbd>/</kbd>` hint pill on the right (10 px mono on `--warm-gray-50` background, 4 px radius, `--graphite` color). Submit arrow appears with a 160 ms scale animation when `value.length > 0`. Chips are removed entirely. Chip behavior is migrated: the worst-issue chip is replaced by the priority strip; the what-degraded chip is replaced by the what-changed panel; the date-picker fix chip is rewired to fly to ISS-003 (see foundation pass).

On Enter with free text, the prompt does NOT auto-route. The input clears, focus stays in the input, and a small inline hint renders below the input for 4000 ms then auto-fades (opacity 1 to 0 over 300 ms): "Pulse answers via the priority strip, friction zones, and what-changed panel. Click any of them to drill in." No toast. No `AIChase`. No "Pulse is reading" preface. This protects the honest-interactivity standing rule (Session 2026-05-29 entry 3 rule 8): the prompt never lies about LLM intelligence it does not ship. Submissions with `text.length < 3` no-op silently with no hint.

When the inline hint is showing, it does NOT dismiss the keyboard hint pill (the two have separate lifecycles). The inline prompt hint runs on its own 4-second timer; the keyboard hint pill runs on its own first-keypress-or-4-second gate.

#### Page tabs row

Each tab renders three elements: 6 px severity dot, label, 10 px mono count badge at `opacity 0.7`. The severity dot color comes from the highest-severity open issue on the page via `getPageSummary` from `lib/selectors.ts`. The count is the number of issues on the page. Padding 6 by 10 px. Active tab keeps its `--ink` background and `--paper` text. Inactive tabs use transparent background with `--ink` text.

Tabs render in severity-descending order on first paint via `getPagesSortedBySeverity`. Critical pages come before high before medium before low before zero-issue pages (which render with `--warm-gray-100` dots). When all pages have zero issues, fall back to declared `PAGES` order. The sort is computed once on first paint with `useMemo([])` and does not re-sort at runtime. Default active page is the first sorted tab unless last-session memory restores a different page.

Precedence rule for active state on hydration: if `pulse_session.activePage` is set, it wins over the severity-default for the active tab. The tab visual order remains severity-desc on first paint; only `activePage` is restored from last session, NOT tab order. The `PAGES` constant moves to `lib/pages.ts` as the canonical source. `getPagesSortedBySeverity` reads from this constant.

Attribute `data-tour-target="page-tabs"` on the surrounding nav. The severity dot pulse on first paint (scale 1.0 to 1.4 to 1.0, opacity stays at 1.0, 80 ms stagger per tab) is gated by `sessionStorage.pulse_tabs_pulsed`. `sessionStorage` is the correct choice here (not `localStorage`): the pulse is a per-session attention beat that should not re-introduce itself within the same tab on every reload, but a new tab is a new session and the pulse plays again.

Built on shadcn `Tabs` primitive with a custom severity-dot + count-badge slot in the trigger render. Active styles and dot pulse remain bespoke; shadcn provides the accessible tab semantics and keyboard navigation.

#### Connect pill

Stays right-aligned alongside the page tabs row. Click no longer toasts. Click opens `ConnectDrawer` (see Cross-Cutting Systems).

#### Layer toggle as four-card preview grid

Replaces the pill radiogroup. CSS grid `grid-template-columns: repeat(4, 1fr); gap: 6px`. Each cell: 8 px padding, `--cream` background, 1 px `--warm-gray-50` border, 8 px radius. Active cell border becomes `--ink` plus inset `box-shadow: 0 0 0 1px var(--ink)`. Content stack: 11 px semibold name with leading 6 px dot, then a 36 px tall preview tile. The four preview tiles render categorically distinct visuals matching the canvas primitives they preview:

| Layer | Preview tile composition |
| :--- | :--- |
| Friction | Radial thermal bloom on `--paper`, `--friction-hot` plus `--friction-warm` at 50% transparency |
| Rage | Two sharp 4 px solid dots with 3-5 px red ring box-shadows over `--paper` |
| Dead | Grayscale circles using `--warm-gray-100`, filled with subtle 45-degree hatching |
| Attention | Horizontal linear gradient with `--sev-info` at 25 to 50 to 25 percent over `--paper` |

Radio semantics preserved. Container is `role="radiogroup" aria-label="Heatmap layer"`. Arrow keys cycle through cells. Attribute `data-tour-target="layer-toggle"` on the container. Wraps shadcn `RadioGroup` in a custom `LayerToggle` component that renders the four preview tiles inside the radio items; shadcn provides the accessible radio semantics, our component provides the preview visuals.

The canvas itself renders categorically distinct primitives per layer (see Foundation pass in Cross-Cutting). The 400 ms OKLab palette and per-zone intensity cross-fade on layer switch remains unchanged (existing `LAYER_BLEND_MS`).

#### Scrubber promotion above canvas

Scrubber mounts above the Canvas in the same column. A date-context strip renders above the scrubber: left side mono 11 px label `7 DAYS AGO · {date}`, center `Δ {days back}` while `isScrubbing` is true otherwise empty, right side `NOW · {today}`. Dates formatted via `Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })`. The strip is 24 px above the scrubber, full-width flex with 32 px horizontal padding to align with the scrubber's internal padding.

The scrubber pill itself adds a delta badge to the right. Delta is the percent change in heatmap intensity between the current scrub position and the start of the window. Positive deltas (worse than start) render in `--sev-critical`. Negative deltas render in `--friction-cool`. Sign-flip color crossfades over 240 ms via CSS color transition. Existing seven-tick keyboard accessibility preserved (`role="slider"` with `aria-valuemin/max/now/valuetext` and a new `aria-live="polite"` on the delta badge debounced 400 ms).

The Δ-days indicator (in the date-context strip above the scrubber) and the Δ-intensity badge (inside the scrubber pill) are complementary, not redundant. Δ-days answers "how far back in time am I looking?" formatted as "Δ 3 days back". Δ-intensity answers "how much worse or better was friction at that point?" formatted as ↑23% or ↓14%. Both ship.

#### Canvas

Unchanged structure. `overflow: visible` preserved (load-bearing for the diagnosis card spillover and for the scrubber's floating caption per the Phase 4b lock). Canvas card border, padding, and shadow tokens unchanged.

#### Friction zone cards (clickable)

Each card becomes a `<button>` wrapping the content. Padding `10px 36px 10px 12px` (reserves 36 px right padding for the hover arrow). Content: severity dot plus component name (mono 10 px); 11 px title clamped to 2 lines in `--ink`; mono 9 px meta row with users-affected on the left and trend badge on the right colored `--sev-critical` for upward trend or `--friction-cool` for downward trend.

Hover arrow as a positioned span at `right: 12px; top: 50%; translateY(-50%)`. Idle state: opacity 0.35. Hover or focus-visible state: opacity 1.0, translateX -2px, transition 160 ms `--ease-base`. Click handler fires `AIChase` from card rect to zone rect using the same path as the chip-to-issue flight. Keyboard: Enter or Space activates the same flow. Attribute `data-tour-target="friction-zones"` on the surrounding `<ul>`.

#### What-changed panel

Mounts below the canvas and friction-panel row. Dashed `--warm-gray-100` 1 px border, 10 px radius, `--cream` background, 14 px padding, `grid-template-columns: 1fr 1fr`, 14 px gap. Each column header: mono 9 px uppercase, `--slate`. Left column "↑ REGRESSIONS THIS WEEK", right "↓ WINS THIS WEEK". Each column renders top 4 rows ranked by absolute delta magnitude (graceful degradation to fewer when fewer items qualify). No "see more" link. The Weekly Brief drawer is the canonical surface for the full change list. Each row: 11 px text with a leading mono bold arrow (`--sev-critical` for up, `--friction-cool` for down), then bold component name and colon, then prose line, then signed delta percentage right-aligned.

Selector: from `getWeeklyChanges(issues)` in `lib/selectors.ts`. Filter to `Math.abs(parseRecentSpike(evidence.recentSpike)) >= 5`. Sort by abs delta descending. Split positive deltas to left column (Regressions), negative to right (Wins). Take top 4 per column for desktop. The selector returns more than 4 per column so the mobile consumer can take 3 total without re-querying. Click row routes to `/issues/{id}`. Each row renders as a `<button>` for keyboard focus, with label starting "Regressed" or "Improved" for screen reader clarity.

For richer authored prose (when present in `data/weekly-brief.json` for the current week), the selector prefers that source over the derived line.

#### Keyboard hint pill

Bottom-right ambient pill. Style matches `.hint-bar`: `position: fixed; right: 14px; bottom: 14px; background: rgba(--ink, 0.9); color: --paper; padding: 6px 10px; border-radius: 999px; font-family: --font-mono; font-size: 10px; display: flex; gap: 8px; z-index: 40`. Content: `<kbd>/</kbd> prompt · <kbd>J K</kbd> issues · <kbd>1-4</kbd> layers · <kbd>?</kbd> help`. Each `<kbd>` styled `background: rgba(255,255,255,0.18); padding: 1px 5px; border-radius: 3px`.

Fade-out behavior: 4000 ms timeout, or first keypress or pointerdown (whichever first), opacity 1 to 0 over 300 ms then unmounts. Writes `sessionStorage.pulse_hint_dismissed`. Z-index 40 sits below toasts at 50.

The `/` shortcut press counts as a keypress and dismisses the pill (intended: once the user knows the shortcut, the pill has served its purpose). Other shortcuts (J/K, 1-4, ?, Esc) also dismiss it. The inline prompt hint shows independently and fades on its own 4-second timer.

#### First-visit tour overlay

Four sequenced steps spotlighting Today's Priority, page tabs, layer toggle, friction zones. See Cross-Cutting Systems for the `Tour` component contract.

### Surface B: Deep-dive page (`app/issues/[id]/`)

The deep-dive page is the moment Pulse argues "I ship fixes, not just analytics." The signature interaction is the Generate Fix cascade.

#### Page-level layout

Header gains an In Flight pill in its metadata row when any cascade on the page is in verify state. Pill content: amber `--sev-medium` 6 px dot, "IN FLIGHT" mono caption, ticket id (e.g. "EXP-247"). Mount animation: opacity 0 to 1, translateY -2 to 0, scale 0.96 to 1 over 200 ms.

#### Diagnosis body (collapsible)

First paragraph renders eagerly. Remaining paragraphs hidden behind a "Read full analysis →" button that animates `height: 0` to `auto` over 320 ms `--ease-base` with inner paragraphs staggered 80 ms apart. Button label crossfades 140 ms between "Read full analysis →" and "Hide analysis ↑". Local `useState<boolean>` keyed by `issue.id` so the state resets on navigation. Component name `DiagnosisCollapsible` in `components/diagnosis/`.

All U+2014 em dashes in `deepDiagnosis` and `reasoning[].text` fields are replaced per-sentence with commas (asides), periods plus sentence break (separate thoughts), or middle dots (date ranges). See em-dash audit in Foundation pass.

#### Recommendation card trigger

Each recommendation card renders a pill-style CTA "Generate fix with Pulse AI →" with an 8 px `--accent` dot prefix. Background `--ink`, text `--paper`, radius 999, padding 8 by 14. Hover lifts +1 px. Once cascade enters non-idle state, the button is replaced inline by cascade chrome. No manual collapse affordance exists until cascade reaches `landed` or `verify` (then a Revert tertiary CTA performs the collapse).

#### GenerateFixCascade component

Six-state machine: `idle | loading | diff | preview | landed | verify`. Variant prop `'full' | 'lite'`. Full variant runs the complete timeline; lite variant stops at the `diff` state as a terminal state (the compound check `state === 'diff' && variant === 'lite'` identifies this terminal lite case) with Copy diff button and inert Verify in dev link.

Variant assignment: full variant for `fix.tier === 'rich'` issues (ISS-001, ISS-002, ISS-010, ISS-011). Lite variant for `fix.tier === 'simple'` issues. The `fix` field is a new nested object added to every issue in `data/issues.json` at the foundation data pass; the canonical path is `issue.fix.tier` (NOT `issue.fixTier`). The TypeScript `Issue` interface lives in `app/issues/[id]/sections.tsx` (existing source of truth); the F1 type pass adds an optional `fix?: { tier: 'rich' | 'simple' | 'none' }` field to that interface.

Component signature:

```typescript
type CascadeState = 'idle' | 'loading' | 'diff' | 'preview' | 'landed' | 'verify';

interface GenerateFixCascadeProps {
  fixId: string;
  implementation: DeepIssueImplementation;
  variant?: 'full' | 'lite';
  reducedMotion: boolean;
  onStateChange?: (state: CascadeState) => void;
  onPush?: (ticketId: string) => void;
  onRevert?: () => void;
}
```

State-to-visible-chrome mapping (single source of truth for what each state shows on screen):

| State | Visible chrome |
| :--- | :--- |
| idle | Recommendation pill with "Generate fix with Pulse AI" CTA |
| loading | Shimmer bars + pulsing orange dot + status line |
| diff | Typed monospace diff with blinking caret; CTA row hidden |
| preview | Diff/Preview tab bar + animated before/after morph + sparkline drop |
| landed | Diff + preview + 3-CTA row (Push to engineering, Verify after deploy, Revert) |
| verify | Collapsed cascade body + amber pulsing pill ("Awaiting verification · EXP-{id} in dev · last checked {ago}"); transitions to green confirmation pill on VERIFIED action |

The `verify` state covers both the pre-confirmation amber state and the post-confirmation green state. The discriminator inside the reducer is `verifyConfirmed: boolean` on `CascadeReducerState`: when false the pill renders amber pulsing copy, when true the pill renders the green confirmation copy. Both share the same state value `verify` so the surrounding chrome stays collapsed throughout.

Internal state owned by `useReducer`:

```typescript
interface CascadeReducerState {
  state: CascadeState;
  typedChars: number;
  pushedTicketId: string | null;
  verifyConfirmed: boolean;
  pollCount: number;
}
```

Actions: `START`, `DIFF_READY`, `TYPE_TICK`, `TYPE_COMPLETE`, `PREVIEW_READY`, `PUSH`, `POLL`, `VERIFIED`, `REVERT`. State transitions are driven by rAF timers in a `useEffect` keyed on `state`. No localStorage persistence (refresh resets to idle).

Mid-cascade reload OR mid-cascade back-navigation resets the cascade to `idle`. Cascade state is component-local React state, not persisted across navigation.

Full variant master timeline:

| Beat | T (ms) | Event |
| :--- | ---: | :--- |
| CTA click | 0 | Dispatch START |
| CTA fade out | 0-200 | Opacity 1 to 0 |
| Loading enter | 200 | Shimmer bars (78%, 62%, 88% widths) plus status line "Pulse AI is reading 247 KanbanColumn component instances..." plus pulsing orange dot |
| Diff ready | 1400 | Dispatch DIFF_READY, shimmer fades 200 ms, diff container fades in 240 ms |
| Type-in | 1400-3600 | Chunks reveal every 50 ms, caret blinks at last typed position |
| Preview enter | 3600-4000 | Tab bar fades in 200 ms, "Live preview" tab activates with 1 px underline slide |
| Morph | 4000-4600 | Kanban-mini before/after, red blob shrinks while teal dot fades in |
| Sparkline draw | 4600-5000 | Stroke-dashoffset animation 400 ms, "↓ −84%" label fades in |
| CTAs stagger | 5000-5200 | Push (0 ms), Verify after deploy (+80 ms), Revert (+160 ms) |
| Landed | 5200+ | Idle until user action |

Lite variant runs beats 0-3600 then halts at the `diff` state (compound check: `state === 'diff' && variant === 'lite'`). Copy diff button (icon button) and inert "Verify in dev →" link appear. No tab bar, no morph, no push CTAs. Revert collapses cascade back to idle (height auto to 0 over 240 ms).

TypeInDiff sub-component renders the diff line-by-line. Each line bucket is rendered through `shiki`'s `codeToHast` API with the `github-light` theme (light mode) and `vesper` theme (dark mode). Shiki provides token-level syntax highlighting for TypeScript / CSS / JSX; our CSS provides the diff chrome on top: context (no chrome), add (`--friction-cool` left border, green tint background, `+` marker), remove (`--sev-critical` left border, red tint background, `−` marker, strikethrough). Optional inline comment spans render in `--slate`. Caret renders as a 6 by 13 px `--paper` rectangle with `animation: blink 1s steps(2) infinite`. Reduced motion path snaps to fully revealed diff. Shiki is dynamically imported inside `GenerateFixCascade` (`await import('shiki')`) to keep the ~90 KB gzip cost off home and /scan.

Tab state inside the cascade (Diff versus Live preview): local `useState<'diff' | 'preview'>` initialized to 'diff'. Auto-switches to 'preview' when cascade reaches `landed`. User can click to switch back to 'diff'; diff stays fully typed (not re-animated).

Push handler: increments a session counter from `previews[fixId].ticketIdSeed` (starting at 247), formats as `EXP-{id}`. Toast emits "Sent to engineering. Ticket EXP-247 created · KanbanColumn drag-target fix." Cascade body collapses height auto to 0 over 320 ms. Verify row renders with amber `--sev-medium` pulsing dot and copy "Awaiting verification · EXP-247 in dev · last checked 2m ago." Background `rgba(245,179,74,0.12)`, border `rgba(245,179,74,0.4)`, padding 8 by 12, radius 8.

VerifyPoller: `useEffect` with `setInterval(30_000)` when `state === 'verify'`. First poll returns pending. Second poll (60 s after push) returns verified. On verified, amber dot crossfades to `--friction-cool`, background tint shifts to `rgba(111,207,191,0.10)`, copy crossfades to "Verified · friction −84% confirmed in production. EXP-247 closed." Second toast emits "Pulse re-scanned. Fix verified in production." Dot stops pulsing.

"Verify after deploy" CTA behavior (when clicked from the `landed` state): emits the toast `Marking as awaiting deploy. Pulse will re-scan in 30 s...` via the homegrown `setToast()` pattern, then dispatches a `VERIFY_REQUESTED` action that transitions the cascade to the `verify` state WITHOUT creating a ticket (no `EXP-{id}` interpolation, no "Sent to engineering" copy, no `pushToastSuffix` interpolation). The verify state then operates identically to the post-Push verify path (30 s poll, second poll confirms). This action is distinct from the Push CTA but produces a real visible response so the affordance is not inert.

Esc while cascade is past idle reverts to idle (parity with global Esc dismissal pattern).

#### Mobile layout (viewport ≤ 768 px)

Page padding drops to `px-5`. Hero metrics shifts to `repeat(2, minmax(0, 1fr))` two-by-two grid with bottom borders on the top row. Cards stack vertically with `border-top`-only dividers. Diff block in cascade uses `overflowX: 'auto'` with a right-edge fade mask `linear-gradient(to right, transparent, var(--ink) 90%)` 24 px wide to signal scroll. Touch targets ≥ 44 by 44 px on all CTAs. Diff scrollbar remains visible (not hidden) so swipe affordance is discoverable.

On mobile (viewport ≤ 768 px), tier=rich issues run the morph as a single-column stacked Before-then-After (NOT side-by-side, NOT a fallback to lite). All five cascade beats are preserved. The Before substrate renders at full mobile width; the After substrate fades in below it over the same 600 ms morph window. The sparkline drop reuses the same SVG path animation. Only tier=simple issues fall back to the lite variant on mobile.

### Surface C: Scan flow (`app/scan/page.tsx`)

The scan flow stops lying about its inputs.

#### Real input

Replace the `<span aria-hidden>` rotating placeholder with a real `<input type="text" />`. Controlled by `inputValue` state in `ScanContent`. Same mono 13 px styling and `--slate` placeholder color. Placeholder rotates ONLY when `inputValue.length === 0 && !isFocused`. Rotation pauses on focus even before the user types, so the input stops looking fake-alive the moment it earns attention. Rotation resumes on blur if the input is still empty.

Validation via `validateScanTarget(value, tab)` in `lib/validateScanTarget.ts`:

```typescript
type ScanTab = 'url' | 'figma';
type ValidationResult = { ok: boolean; cleaned: string; display: string; error?: string };

function validateScanTarget(value: string, tab: ScanTab): ValidationResult;
```

URL rules: regex `^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/.*)?$`. Cleaned is the full URL with `https://` prepended if missing. Display is the host. Figma rules: must contain `figma.com/file/` or `figma.com/design/`. Cleaned is the full URL. Display is the URL-decoded last path segment.

Invalid input: red 1 px border, 11 px mono helper text below "Enter a valid {URL|Figma file URL}". Scan button disabled (opacity 0.5, `cursor: default`, `aria-disabled="true"`).

Enter key on focused input invokes scan when validation passes and not running. Form wraps input plus button with `onSubmit={(e) => { e.preventDefault(); if (canScan) onScan(); }}`.

#### Stage copy interpolation

During scan, each stage's title interpolates the user's `display` string: "Analyzing yoursite.com...", "Reading yoursite.com...", "Cross-referencing yoursite.com with design system...", "Generating diagnoses for yoursite.com...". Existing 4-stage `AnimatePresence` cross-fade unchanged. Container gets `aria-live="polite"` so screen readers announce stage changes.

#### View full report routing

After scan completes, compute `topIssueId` from `issuesData` via `getTopIssue(issues)` in `lib/topPriority.ts`. Comparator: severity rank (critical=0, high=1, medium=2, low=3) ascending, then `affectedUsers` descending, then `id` ascending (stable tiebreaker). Store in state. `onViewReport` routes to `/issues/{topIssueId}`. ResultsPanel renders the top issue title above the CTA: "Most critical: {topIssue.title}".

#### Post-scan marketing collapse

`WhatYouGetCards` and `HowItWorks` wrap in `<AnimatePresence>` keyed on `!showResults`. When results show, they animate out: opacity 1 to 0 over 200 ms and height auto to 0 via motion's layout prop over 240 ms. A "Scan another →" link fades in below the results (opacity 0 to 1, translateY 4 to 0, delay 280 ms, duration 200 ms). Click resets `inputValue`, `topIssueId`, `showResults`, `stageIdx`. The marketing cards animate back in on reset.

#### Em-dash sweep

Subtitle "Pulse identifies friction zones, accessibility issues, and design system drift — no instrumentation required." becomes "Pulse identifies friction zones, accessibility issues, and design system drift. No instrumentation required." Full sweep of `app/scan/page.tsx` for U+2014. Acceptance criterion: `grep -n $'\xe2\x80\x94' app/scan/page.tsx` returns zero.

### Surface D: Mobile lite + drawers

The mobile lite home is a glance-and-go briefing for the Director persona.

#### Mobile detection

`useViewportIsMobile(breakpoint = 768): boolean` in `lib/useViewportIsMobile.ts`. SSR-safe: initial server render returns `false`, hydration update via `window.matchMedia('(max-width: 768px)')` with a `change` listener. At viewport ≤ 768 px, `app/page.tsx` early-returns `<MobileHome />` instead of the desktop tree. Single repaint on mobile devices after hydration.

768 px is the single mobile breakpoint for every surface in the product. The hook is the only source of truth. Home, deep-dive, /scan, and all drawers consult this hook and switch to mobile rendering at the same width.

#### MobileHome composition

Vertical scroll, 14 px horizontal padding. Top to bottom:

1. **Mobile header.** 56 px tall, sticky top, `--paper` background, z-index 5. Left: Pulse wordmark mono-display 13 px / 600 / -0.02em. Right: 24 by 24 hamburger button.

2. **Mobile Today's Priority strip.** Full-width card with the same gradient and border as desktop. Eyebrow mono 9 px uppercase `--accent-ink`. Message 12 px / 500 / 1.4 with leading 7 by 7 px `--sev-critical` dot. CTA "Open issue →" 11 px / 600 right-aligned `--accent-ink`. Whole card tappable, routes to `/issues/{topPriorityId}`.

3. **Mobile health ring card.** `--cream` background, 1 px `--warm-gray-50` border, 12 px padding, flex row. Left: 48 px conic-gradient ring (color via threshold: `--friction-cool` >= 80, `--friction-warm` 65-79, `--friction-hot` < 65). Center: 14 px / 600 score number. Middle column: mono 9 px uppercase "Team health · week of {Month D}", 13 px / 600 delta line, mono 10 px trend with best and worst component. Right: chevron. Tap opens `MobileBriefSheet`.

4. **Mobile top friction list.** Section label mono 9 px uppercase. Five cards. Each card: `--cream` background, 1 px `--warm-gray-50` border, padding `10px 32px 10px 12px`, severity dot plus component name (mono 10 px `--graphite`), title 11 px / 500 / 1.4 / `--ink` clamped 2 lines, meta row with users affected on left and trend on right. Arrow chevron at `right: 12px`. Tap routes to `/issues/{id}`. Data: `getTopN(issues, 5)`.

5. **Mobile what-changed list.** Single card with three rows. Each row: 11 px / 1.4 `--graphite` with mono arrow at row start. Source: `lib/selectors.ts` `getWeeklyChanges`. Mobile takes the top 3 rows total (regressions and wins interleaved by abs delta magnitude). No "see more" link. The Weekly Brief sheet is the canonical surface for the full list.

#### Mobile nav sheet

Hamburger target. Slide-down sheet anchored to viewport top, full-width, `--cream` background, bottom-rounded `--radius-md`, `0 12px 32px rgba(40,30,20,0.18)` shadow. Backdrop `rgba(40,30,20,0.18)` fades 200 ms. Sheet animates `translateY(-100%)` to 0 over 280 ms `--ease-base`. Three rows in 16 px padding, 12 px gap:

1. Components health → opens `MobileComponentsSheet`.
2. Weekly Brief → opens `MobileBriefSheet`.
3. Switch to desktop view → `navigator.clipboard.writeText(window.location.href)`, fires toast "Link copied. Open on desktop for full canvas."

Esc closes. Backdrop click closes. Swipe-up with 80 px threshold closes. `role="dialog" aria-modal="true"`.

#### Mobile drawer-as-sheet

`ComponentsDrawer` and `WeeklyBriefDrawer` accept a `presentation?: 'drawer' | 'sheet'` prop. Default `'drawer'`. Mobile passes `'sheet'`. Sheet variant uses `MobileSheet` chrome: full viewport, `--paper` background, slides up from bottom (`translateY(100%)` to 0 over 320 ms), no backdrop, sticky header with back chevron and title, scrolling body. Esc closes.

#### Mobile deep-dive

At viewport ≤ 768 px the deep-dive page renders the mobile layout. 768 px is the unified mobile breakpoint across the entire product: home, deep-dive, /scan, and all drawers switch to mobile rendering at the same width. There is no intermediate zone where one surface is mobile and another is desktop. The previous spec's 720 px breakpoint for the Section B metric grid is retired; the metric grid collapses to 2x2 at the same 768 px boundary as the rest of the surfaces.

Mobile deep-dive layout: 56 px sticky header with back chevron and breadcrumb "Issues / {component}". Severity dot plus title 18 px / 600. Metric grid two-by-two with 12 px gap. Diagnosis card vertically stacked. Recommendations full-width. GenerateFixCascade renders inline (no side-by-side compare). Bottom of page: stacked full-width CTAs "Push to engineering" (primary, `--ink` background, `--paper` text) and "Open in Linear" (secondary). Push routes through the same `GenerateFixCascade` machinery as desktop, rendered with `variant='lite'` for `tier='simple'` issues. The lite variant:

- Collapses the diff block to a single-line summary string: `Generated: padding-inline: 10px;` (one line, mono 11 px, horizontally scrollable if longer than viewport).
- Replaces the live preview morph with static before/after thumbnails side-by-side (88 px square each, labeled "Before" and "After" in 9 px mono uppercase). No animated red-blob-to-teal-dot transition.
- Push handler and Verify state remain fully functional (same `EXP-{id}` ticket flow, same VerifyPoller, same in-flight pill in the mobile header).

Single cascade component, two render variants. The component branches on `variant` and `useViewportIsMobile`; no parallel mobile-only Push handler exists. Single source of truth for behavior across platforms.

On the mobile lite variant the single-line diff summary renders as plain `<code class='font-mono text-[11px]'>` WITHOUT shiki highlighting. The shiki dynamic import is skipped entirely on mobile. Bundle savings: approximately 90 KB gzip on the Director-on-phone path. The visual tradeoff is acceptable (a single-line monospace summary reads fine without syntax highlighting).

#### Components drawer fixes

`colorForHealth` bug: replace `var(--warning)` (undefined) with explicit thresholds:

```typescript
function colorForHealth(score: number): string {
  if (score >= 85) return 'var(--friction-cool)';
  if (score >= 65) return 'var(--friction-warm)';
  return 'var(--friction-hot)';
}
```

Same fix applies to `SmallHealthRing` in `WeeklyBriefDrawer.tsx`.

Rebalance `data/components.json` to roughly 19% red / 44% yellow / 37% green. Concrete targets on 32 components: 6 red, 14 yellow, 12 green. Red anchors: TaskCard (52), DatePicker (38), SubmitButton (41), KanbanColumn (48), OnboardingForm (44), PriorityLabel (59). Lift remaining components into yellow (65-84) or green (85+). Update `trend` arrays accordingly: green trends flat or improving, yellow trends mild fluctuation, red trends degrading.

Sparkline accepts a `color` prop and uses the component's ring color rather than the global `--slate`.

Functional sort tabs: convert to `sortKey: 'health' | 'issues' | 'usage'` and `sortDir: 'asc' | 'desc'` React state. Default `'health'` and `'asc'`. Pills become `<button>` elements with `onClick` that set sortKey. Clicking active pill flips sortDir. Active pill style unchanged. Inactive pills `--warm-gray-50` background, `--graphite` text. Chevron suffix on active pill (`↑` asc, `↓` desc). Container `role="tablist"`, each pill `role="tab"` with `aria-selected`, arrow-key navigation.

Debounced search: `useDebouncedValue(query, 100)` hook in `lib/useDebouncedValue.ts`. `filteredComponents` reads the debounced value. Empty-state message uses raw `query` for immediate feedback.

#### Weekly Brief drawer fixes

Dynamic date title: `getMostRecentMondaySunday(now: Date)` in `lib/weekRange.ts` returns `{ monday: Date; sunday: Date; weekId: string }` where weekId is ISO Monday. `formatWeekRange(monday, sunday)` returns "Week of {Month} {D} · {D2}, {YYYY}" with middle dot `·` (U+00B7), cross-month handled. Example on 2026-06-09: "Week of June 1 · 7, 2026".

ShareMenu replaces the single share icon. Trigger button opens a popover anchored via `@floating-ui/react` `useFloating({ placement: 'bottom-end', middleware: [offset(8), flip(), shift({ padding: 8 })] })`. Popover: `--cream` background, 1 px `--warm-gray-100` border, `--radius-sm`, 8 px padding, `--shadow-float`. Three rows:

1. Copy link → `navigator.clipboard.writeText(`${window.location.origin}?brief=${weekId}`)`, toast "Brief link copied to clipboard."
2. Send to Slack → `POST /api/share/slack` with `{ weekId, summary }`, on success toast "Brief sent to your team channel.", on error toast "Slack delivery failed. Link copied as backup."
3. Export PDF → `POST /api/share/pdf` with `{ weekId }`, on 200 triggers download via blob URL, toast "PDF exported to Downloads."

Mock API routes return synthetic success after 600-800 ms delay. ShareMenu uses `role="menu"`, each row `role="menuitem"`, arrow-key navigation, Esc closes, focus returns to trigger on close.

Em-dash sweep: footer "Generated by Pulse — based on 47,231 sessions this week" becomes "Generated by Pulse · based on 47,231 sessions this week". Inline body em dashes become commas or middle dots per local reading.

## Cross-Cutting Systems

### Layer-toggle categorical rendering (foundation pass)

Per Session 2026-05-29 entry 3 rule 4, layered views must be categorically distinct, not just recolored. Refactor `HeatmapLayer.tsx` `drawZone` into a dispatcher `renderPrimitive(layer, ctx, zone, intensity, blend)` with four primitive functions:

| Primitive | Implementation |
| :--- | :--- |
| `drawFrictionBloom` | Existing thermal radial gradient (no change) |
| `drawRagePointSpikes` | N solid red 3-6 px dots with 1 px outer ring, count proportional to `layerIntensities.rageClicks`, jittered within zone radius |
| `drawDeadVoid` | Radial sampling dedicated DEAD palette (`#2A2A2A` to `#525258` to `#8F8F9E` to `#DDD9CE`) plus 4-line diagonal hatching at 30 degrees, `ctx.strokeStyle = rgba(60, 60, 70, 0.25)` |
| `drawAttentionGaze` | Ellipse with `radiusX = baseRadius * 1.6`, `radiusY = baseRadius * 0.45`, ATTENTION_ANCHORS palette stroked left-to-right via horizontal canvas `linearGradient` |

Cross-fade during layer switch: render both primitives at opacity `blend` and `1 - blend` respectively. Existing `LAYER_BLEND_MS = 400` and reduced-motion snap-to-new-primitive path preserved.

Verification: Playwright `getImageData` sampling at 4 representative zone centers across all 4 layers. Sampled RGB profile must differ by > 40 units on at least 2 channels between any two layers.

### Chip routing fixes (foundation pass)

`components/ai/chipMap.ts`:

```typescript
"Show me the fix for the date picker": { kind: "fly", issueId: "ISS-003" }
```

Optional future-proofing: extend with `switchToPage?: Page` so a future chip targeting a different page can set `activePage` before scheduling the fly (no-op for ISS-003 which is already on Task Board).

`FREE_TEXT_FALLBACK` is removed entirely. Free-text Enter does not route through `chipMap`. Instead, `app/page.tsx` owns an `inlinePromptHint` state that renders the static guidance line below the input for 4000 ms then auto-fades. See Surface A → Prompt bar for the hint copy.

Result: zero `kind: "toast"` entries remain in chipMap.ts.

### Coming Soon kill (foundation pass)

`grep -rn 'Coming soon\|coming soon' app/ components/ data/` (case-insensitive) returns zero matches in string literals, ARIA labels, or message fields. Acceptable matches: code comments documenting historical behavior. Every affordance produces a real response:

| Affordance | Old behavior | New behavior |
| :--- | :--- | :--- |
| Date-picker fix chip | Toast | Fly to ISS-003 |
| Free-text prompt | Toast | Inline hint below input, 4 s auto-fade, no routing |
| Apply fix here (tier=simple) | Toast | Heatmap cools via `fixedIssues`, card cross-fades to projected evidence, `View change details →` link to `/issues/[id]#fix` |
| Apply Fix on tier=simple issue | `setToast("Inline fix preview available for SubmitButton...")` at `app/page.tsx:233` | Removed. Universal fallback (zone cools + projected evidence crossfade + 320 ms scale pulse on evidence strip) replaces it. NO toast. |
| Compare side-by-side (tier=simple) | Toast | CompareView opens with identical substrate, RIGHT heatmap cooled, evidence strip shows `evidence` vs `projectedEvidence` |
| Compare on tier=simple issue | `setToast("Side-by-side compare available for KanbanColumn...")` at `app/page.tsx:257` | Removed. CompareView opens with identical substrates, RIGHT heatmap cooled via `fixedIssues`, evidence vs `projectedEvidence` strip. NO toast. |
| Connect your design system | Toast | Opens ConnectDrawer |
| Diff preview (deep-dive sections.tsx) | Inline placeholder | Real synthesized diff per recommendation |
| Save view (CompareView) | Inert button | Button removed entirely |

### Universal Apply Fix and Compare (foundation pass)

Add a new nested `fix` object on every issue in `data/issues.json` with the path `issue.fix.tier: 'rich' | 'simple' | 'none'` (NOT `issue.fixTier`). Tier rich for ISS-001, ISS-002, ISS-010, ISS-011. Tier simple for all other issues with `implementations` array entries (all 17 issues have these, so no issue is tier none in current data). The TypeScript `Issue` interface in `app/issues/[id]/sections.tsx` gains a `fix?: { tier: 'rich' | 'simple' | 'none' }` field.

`FIX_SUPPORTED` Set in `app/page.tsx` replaced with `fix.tier` reads. Tier rich runs the existing morph. Tier simple triggers a fallback render: heatmap zone cools via existing `fixedIssues` ref (works for any id), card content cross-fades to `FIXED ·` prefix with `Projected · {issue.projectedEvidence.recentSpike}` line and `View change details →` link. A 320 ms scale pulse on the diagnosis card's evidence strip signals completion (distinguishes simple from rich without claiming morph parity).

Tier simple Compare: LEFT and RIGHT substrates identical. RIGHT heatmap cooled via `fixedIssues`. Evidence strip shows `evidence` (left) and `projectedEvidence` (right).

### Theme toggle and dark mode

`ThemeToggle` component mounted in `LeftRail` footer. Reads `localStorage.pulse_theme` (default 'light') on mount via a small `useEffect`. Toggle flips `document.documentElement.dataset.theme` and writes back to localStorage. Sun icon when dark, Moon icon when light. Hover tooltip via existing rail tooltip pattern.

`app/layout.tsx` keeps the existing inline pre-hydration `<script>` block that reads `localStorage.pulse_theme` and applies `data-theme` to `<html>` before React hydrates — this prevents flash-of-wrong-theme without requiring `next-themes`. The script is small (~120 chars), well-understood, and works correctly; preserving it per the homegrown-systems standing rule.

`globals.css` adds the `[data-theme="dark"]` block:

| Token | Light | Dark |
| :--- | :--- | :--- |
| `--paper` | `#FFFDF8` | `#0E0E12` |
| `--cream` | `#FBF8F1` | `#18181F` |
| `--warm-gray-50` | `#EAE7DE` | `#1F1F26` |
| `--warm-gray-100` | `#D9D5C8` | `#2D2D36` |
| `--ink` | `#1A1A20` | `#F0EFEB` |
| `--graphite` | `#4F4F58` | `#B6B6BF` |
| `--slate` | `#7A7A85` | `#7A7A85` |
| `--shadow-card` | existing | `0 1px 2px rgba(0,0,0,0.5), 0 8px 24px rgba(0,0,0,0.4)` |
| `--shadow-float` | existing | `0 4px 12px rgba(0,0,0,0.5), 0 16px 48px rgba(0,0,0,0.6)` |

Friction, severity, and accent tokens are unchanged across themes (heat is heat). Heatmap canvas reads tokens at draw time and picks up changes without code modification.

Theme transition: `globals.css` adds transitions gated by a `.theme-transitioning` class temporarily applied to `<html>` on toggle (removed after 320 ms via `setTimeout`) so cold mounts don't transition. During the 280 ms theme flip window, transitions apply universally via the `*` selector so every painted element flips in unison (this handles theme toggle during cascade, tour, and drawer animations cleanly). The `will-change` repaint cost is acceptable for the 280 ms span. After 280 ms the class is removed and only opt-in surface classes transition.

```css
.theme-transitioning * {
  transition: background-color 280ms var(--ease-base),
              color 280ms var(--ease-base),
              border-color 280ms var(--ease-base);
}
```

### Keyboard shortcuts

`useKeyboardShortcuts` hook wraps `react-hotkeys-hook`'s `useHotkeys` with our cascade-Esc priority logic and per-shortcut options. The library handles input-focus exclusion automatically (no `J`/`K` while typing). The `/` binding passes `{ enableOnFormTags: ['input', 'textarea'] }` so it focuses the prompt from anywhere including inside other inputs (preventDefault + element.focus).

| Key | Action |
| :--- | :--- |
| `/` | Focus prompt input |
| `J` | Next friction zone card (cycles by index, wraps) |
| `K` | Previous friction zone card |
| `1` `2` `3` `4` | Set layer to friction / rageClicks / deadClicks / attention |
| `?` | Open KeyboardHelpOverlay |
| `Esc` | Priority cascade: help → tour → drawer → compare → diagnosis card → no-op |

First keypress dispatches `pulse:hint-dismissed` custom event so the hint pill fades. J/K cycle uses the same selector-sorted friction list as the FrictionPanel renders.

While an `AIChase` animation is in flight, subsequent J/K presses are ignored silently (existing guard at `app/page.tsx:182`: `if (aiFly) return;`). The user receives no visible feedback for ignored presses (acceptable: keyboard mash is not a supported interaction).

`KeyboardHelpOverlay` is `role="dialog" aria-modal="true"` with focus trap, two-column grid of key chip plus description, closes via Esc, click outside, or X button.

### First-visit tour overlay

`<Tour />` component renders four DOM-anchored sequenced steps. Active flag initialized from `!localStorage.getItem('pulse_tour_seen')` after mount with an 800 ms delay so page chrome and restored session settle before query selectors run.

Tour minimum viewport is 1280 px. Below 1280 px the tour does NOT mount (`localStorage.pulse_tour_seen` remains unset; a future visit at ≥ 1280 px shows it). This aligns with the side-grid breakpoint at 1400 px below which the FrictionPanel collapses; at viewports under 1280 px Step 4's target may not be visible. The tour mount conditional is: `!isMobile && viewport >= 1280 && !pulseTourSeen`.

Mechanism: each step has a `targetSelector` (`[data-tour-target="priority|page-tabs|layer-toggle|friction-zones"]`). Component queries the DOM, observes the target with `ResizeObserver`, and uses `getBoundingClientRect()` to compute the spotlight rect. Spotlight is an SVG mask cutout rendered via `createPortal` to `document.body`. Tooltip positioned via `@floating-ui/react` `useFloating({ placement, middleware: [offset(14), flip(), shift({ padding: 16 })] })` for viewport collision handling. No hardcoded pixel coordinates anywhere.

Four steps:

| Step | Target | Title | Body |
| :--- | :--- | :--- | :--- |
| 1 | priority | Your daily answer | Pulse pre-computes the highest-priority issue you should fix right now. |
| 2 | page-tabs | Pages, ranked by severity | Severity dots and issue counts show which page is on fire at a glance. |
| 3 | layer-toggle | Four lenses on the same canvas | Switch between friction, rage clicks, dead clicks, and attention. Each renders categorically different visuals. |
| 4 | friction-zones | Click any zone to investigate | Pulse will fly to it and open the diagnosis. |

Tooltip content: title (Geist 16 medium), body (Geist 14 regular `--graphite`), dot row (4 dots, active = accent, others = warm-gray-100), Skip button (left, `--slate` text), Next button (right, `--accent` solid pill). On final Next or any Skip, write `localStorage.pulse_tour_seen = 'true'` and unmount.

Focus management: save previously focused element on mount. Trap focus inside tooltip (Tab cycles Skip and Next). Restore on unmount. Page underneath gets `aria-hidden="true"` while tour is active.

Step transition: SVG cutout interpolates from old rect to new rect over 300 ms `cubic-bezier(0.32, 0.72, 0, 1)`. Scrim stays continuous. Tooltip exits 140 ms then re-mounts at new placement with 200 ms enter (100 ms delay). Reduced motion: instant snap.

Mid-tour reload restarts the tour at step 1 (`pulse_tour_seen` is only written on Skip or Finish). This is intentional: partial-tour state is lossy and the four steps complete in under 30 seconds.

### Last-session memory

`usePersistedSession({ activePage, layer, currentTime, openDrawer })` writes a debounced (200 ms) JSON blob to `localStorage.pulse_session` whenever any input changes. `useRestoredSession()` reads the blob once on mount inside `useEffect` and calls setters if values are valid. SSR-safe: initial render uses defaults; restore runs after hydration.

Storage shape:

```typescript
interface PulseSession {
  activePage: Page;
  layer: HeatmapLayerId;
  currentTime: number; // 0-168 hours ago
  openDrawer: 'components' | 'brief' | null;
  updatedAt: number;
}
```

Race-condition handling: `hasHydratedRef` blocks writes until after the initial restore. All writes inside `try/catch` (private-browsing localStorage throws on iOS Safari).

Restore sequence in `app/page.tsx` `useEffect`:

1. Read `pulse_session`, call `setActivePage`, `setLayer`, `setCurrentTime`, `setOpenDrawer` once.
2. Theme already applied by pre-hydration script.
3. Read `pulse_tour_seen`; if absent, `setTimeout(setTourActive(true), 800)`.

### Severity propagation

`lib/selectors.ts` centralizes selectors used by TodaysPriorityStrip, PageTabs, WhatChangedPanel, keyboard J/K cycle, and the mobile lite surfaces:

```typescript
export function getTodaysPriority(issues: Issue[]): Issue | null;
export function getTopIssue(issues: Issue[]): Issue | null;
export function getTopN(issues: Issue[], n: number): Issue[];
export function getPageSummary(
  issues: Issue[],
  page: Page
): { highestSeverity: Severity; count: number; dotColor: string };
export function getPagesSortedBySeverity(issues: Issue[]): Page[];
export function getWeeklyChanges(issues: Issue[]): {
  regressions: ChangeRow[];
  wins: ChangeRow[];
};
export function parseRecentSpike(spike: string): number | null;
```

`parseRecentSpike` semantics: for chained spikes such as `+23% → −84%`, the parser returns the SECOND (projected) value when present. This means issues with a landed fix (which produces a negative second value) rank LOW for priority computation. For single-value spikes such as `+12%`, returns that value. For `Steady`, returns 0. For malformed input, returns null. The Today's Priority formula `severityWeight * 1000 + Math.max(0, parseRecentSpike(evidence.recentSpike))` therefore demotes fixed issues automatically because the projected negative second value clamps to 0.

Null handling in filters: the What-Changed selector filters via `const v = parseRecentSpike(evidence.recentSpike); return v !== null && Math.abs(v) >= 5;`. `Steady` (which returns 0) is also excluded by the `>= 5` filter. Issues with null spike strings (malformed input) are excluded from What-Changed entirely.

Severity comparator stable: severity rank ascending, then `affectedUsers` descending, then `id` ascending.

### Today's priority computation

`getTodaysPriority(issues)`:

1. Filter `status === 'open' && severity in ['critical', 'high']`.
2. Sort by `severityWeight * 1000 + Math.max(0, parseRecentSpike(evidence.recentSpike))`.
3. Return first or `null` (empty state).

Severity weights: critical=4, high=3, medium=2, low=1.

Deterministic across reloads. Memoized via `useMemo([issuesData])`.

### ConnectDrawer

Two-step mocked drawer. F1 refactors `components/drawers/Drawer.tsx` to a thin wrapper over the shadcn `Sheet` primitive. Existing `ComponentsDrawer` and `WeeklyBriefDrawer` continue importing from `Drawer.tsx`; their behavior is unchanged. The new `ConnectDrawer` also imports from `Drawer.tsx`. Single primitive (shadcn Sheet), single wrapper (`Drawer.tsx`), three consumers. Step 1: workspace picker (3 mocked Figma files from `data/mock-workspaces.json`). Step 2: confirmation "Connected · 247 components synced" plus close. On confirm, store `localStorage.pulse_connected_workspace = 'acme-design-system'`. Rail Connect pill copy becomes `Connected · {workspaceName}` and becomes inert. Tabs within the drawer (workspace picker, confirmation) use shadcn `Tabs`.

Mock workspace data shape:

```typescript
interface MockWorkspace {
  id: string;
  name: string;
  type: 'figma' | 'github';
  thumbnailColor: string;
  componentCount: number;
}
```

Three entries: Acme Design System, Mobile App Library, Marketing UI.

Animation: drawer slides in via the Drawer primitive's standard 280 ms slide-from-right (or 320 ms slide-up on mobile per the sheet variant). Step transitions cross-fade 240 ms via AnimatePresence keyed by `stepIdx`.

Multi-step setup flows (pick source → authenticate → map → confirm) read better as drawer semantics than dialog semantics: the user stays oriented to home behind the panel, can dismiss without committing, and the visual chrome matches the existing Components and Brief drawers. Consistency with the existing drawer surfaces beats inventing a third modal style.

After connect, the Connect pill renders as `<button aria-disabled='true' tabIndex={0} aria-label='Connected to {workspace}. Inert.'>`. The button is focusable so the screen-reader audit can reach it, but it is a no-op on click and Enter. Tooltip on hover or focus: "Connected to {workspace}. Clear in DevTools to reconnect." The pill itself does not visibly change disabled-style; only the badge text changes to `Connected · {name}`.

## Animation Specifications

Single reference table for the build phase. All durations in milliseconds. Easing token `--ease-base` is `cubic-bezier(0.32, 0.72, 0, 1)`.

| Animation | Duration | Easing | Reduced motion path |
| :--- | ---: | :--- | :--- |
| Page mount paper-rise | 280 | `--ease-base` | Skip class |
| Today's Priority typewriter (first paint per tab) | 1500 cap | linear (per char) | Render full text immediately |
| Today's Priority cursor blink | 1000 | steps(2) | No cursor |
| Page-tab severity dot pulse (first paint) | 800 | `--ease-base` | No pulse |
| Tab stagger fade-in | 200 + 30/tab | `--ease-base` | Instant full opacity |
| Layer-toggle morph (canvas) | 400 | linear (wall-clock interp) | Snap to new primitive |
| Layer-toggle preview border swap | 200 | `--ease-base` | Instant |
| Scrubber delta badge color | 240 | `--ease-base` | Instant |
| Scrubber Δ-days label fade | 200 | `--ease-base` | Instant |
| Friction-card hover arrow | 160 | `--ease-base` | Always opaque, no translateX |
| AI fly (existing) | existing | existing | Snap to landing |
| Diagnosis collapse expand | 320 | `--ease-base` | Snap |
| In-flight pill mount | 200 | `--ease-base` | Snap |
| In-flight pill unmount | 140 | `--ease-base` | Snap |
| Cascade CTA fade-out | 200 | `--ease-base` | Skipped (snap to landed) |
| Cascade loading shimmer pulse | 1400 loop | linear | Snap to landed |
| Cascade type-in (per chunk, ~50 ms) | 2200 total | linear | Full diff rendered |
| Cascade caret blink | 1000 | steps(2) | No caret |
| Cascade morph (red blob shrink, teal dot fade) | 600 | `--ease-base` | Snap to AFTER |
| Cascade sparkline draw | 400 | `--ease-base` | Snap to drawn |
| Cascade post-fix CTAs stagger | 200 + 80/CTA | `--ease-base` | Instant |
| Cascade collapse-to-verify | 320 | `--ease-base` | Snap |
| Cascade verify confirmation crossfade | 600 | `--ease-base` | Instant |
| Tour overlay enter | 280 | `--ease-base` | Snap |
| Tour overlay exit | 240 | `--ease-base` | Snap |
| Tour step transition | 300 | `--ease-base` | Snap |
| Theme palette transition | 280 | `--ease-base` | Skip class entirely |
| Theme icon rotate plus crossfade | 240 | `--ease-base` | Instant icon swap |
| Keyboard hint pill fade-out | 300 | `--ease-base` | Instant unmount |
| Connect drawer enter | 280 | `--ease-base` | Drawer slide-in (shadcn Sheet primitive) |
| Connect step crossfade | 240 | `--ease-base` | Instant |
| What-changed panel row stagger | 360 + 40/row | `--ease-base` | Render statically |
| Mobile nav sheet open | 280 | `--ease-base` | Snap |
| Mobile nav sheet close | 200 | `--ease-base` | Snap |
| Mobile drawer-as-sheet open | 320 | `--ease-base` | Snap |
| Mobile mount stagger (priority, health, friction, what-changed) | 360 total | `--ease-base` | Render statically |
| /scan post-scan marketing collapse | 240 | `--ease-base` | Instant |
| /scan stage cross-fade (existing) | 240 | `--ease-base` | Instant |
| Components drawer sort tab swap | 200 | `--ease-base` | Instant |
| Components drawer search filter swap | 0 (instant) | linear | n/a |
| ShareMenu popover open | 160 | `--ease-base` | Instant |
| ShareMenu popover close | 120 | `--ease-base` | Instant |

All animations gated through `useReducedMotion()` hook (promoted to `lib/hooks/useReducedMotion.ts` for reuse).

Migration plan for `useReducedMotion`: existing components (`AIChase`, `CompareView`, `WeeklyBriefDrawer`, `ComponentsDrawer`) keep their current `reducedMotion` prop-drilling pattern. F1 does NOT refactor those signatures. New components built in F1 and later phases call `useReducedMotion()` directly from `lib/hooks/useReducedMotion.ts`. The hook re-exports the existing inline implementation from `app/page.tsx` (currently lines 430-440). This avoids a risky cross-cutting refactor while letting new surfaces consume the hook cleanly.

## Accessibility Requirements

### Semantics

| Element | Required ARIA |
| :--- | :--- |
| Today's Priority strip | `<section aria-label="Today's priority">` plus a real `<button>` CTA |
| Priority typewriter | `aria-live="off"` on typing element, hidden full text in `<span class="sr-only">` for one-time announcement |
| Page tabs | `<nav aria-label="Pages">` with `<button>` children, each `aria-label="{page}, {count} issues, highest severity {severity}"` |
| Layer toggle | `role="radiogroup" aria-label="Heatmap layer"`, cells `role="radio" aria-checked`, preview tiles `aria-hidden="true"` |
| Scrubber | `role="slider"` with `aria-valuemin/max/now/valuetext`, delta badge `aria-live="polite"` debounced 400 ms |
| Friction-zone card | `<button type="button" aria-label="Open {component}: {title}, {users} affected, trend {direction}{pct}">`, arrow `aria-hidden="true"` |
| What-changed row | `<button>` with label starting "Regressed" or "Improved" |
| Connect pill | `<button>` opening ConnectDrawer |
| ConnectDrawer | `role="dialog" aria-modal="true" aria-labelledby` |
| Tour tooltip | `role="dialog" aria-modal="true" aria-labelledby aria-describedby`, focus trap inside, "Step N of 4" announcement |
| KeyboardHintPill | `role="status" aria-live="off"`, `<kbd>` elements for key chips |
| KeyboardHelpOverlay | `role="dialog" aria-modal="true"` with focus trap |
| ThemeToggle | `<button aria-label="Switch to {opposite} mode" aria-pressed={isDark}>` |
| Cascade body | `role="region" aria-label="Generated fix" aria-busy` during loading and diff |
| Cascade loading status | `role="status" aria-live="polite"` |
| Cascade tab bar | `role="tablist"` with `role="tab"` children, arrow-key navigation |
| In-flight pill | `role="status" aria-label="Fix in flight, ticket EXP-247, awaiting verification"` |
| Diagnosis Read full analysis | `<button aria-expanded aria-controls>` |
| Mobile hamburger | `aria-label="Open menu" aria-expanded aria-controls` |
| Mobile nav sheet | `role="dialog" aria-modal="true" aria-labelledby` |
| Mobile drawer-as-sheet | `role="dialog" aria-modal="true" aria-label={title}`, background `inert` while open |
| Components drawer search | `aria-label="Search components" aria-controls` pointing to list |
| Components drawer sort tabs | `role="tablist"` with `role="tab" aria-selected`, arrow-key navigation |
| Components drawer sparklines | `aria-hidden="true"`, trend appended to row button label as "trending {up\|down\|flat}" |
| ShareMenu trigger | `aria-label="Share weekly brief" aria-haspopup="menu" aria-expanded` |
| ShareMenu popover | `role="menu"` with `role="menuitem"` rows, arrow-key navigation |
| /scan input | `<input aria-invalid={!validation.ok} aria-describedby` pointing to helper text when invalid |
| /scan stage copy | `aria-live="polite"` so stage changes are announced |
| /scan View full report button | `aria-label="View full report: {topIssueTitle}"` |
| Toast | `role="status" aria-live="polite"` (verify existing component) |

### Reduced motion

All animations honor `prefers-reduced-motion: reduce` per the animation specs table. Specifically: heatmap heartbeat stops (already implemented), heatmap intensity lerp snaps, layer cross-fade snaps to new primitive, AI fly snaps to landing, scrubber animate-to snaps, today's priority types instantly, friction-card arrow stays opaque without translateX, page-tab dots do not pulse, tour transitions snap, theme palette transition skipped via class gate, cascade snaps from idle to landed (rich variant) or from idle to the terminal `diff` state (lite variant, where `state === 'diff' && variant === 'lite'` is the lite halt), what-changed stagger is static.

The verify state's 60-second poll still fires under reduced motion. The poll is a feature, not motion.

### Focus management

Visible focus rings on every focusable element: `outline: 2px solid var(--accent); outline-offset: 2px` applied to `:focus-visible` default selector in `globals.css`.

Esc priority cascade implemented in single handler within `useKeyboardShortcuts`:

1. If `helpOpen` → `setHelpOpen(false)`, stop.
2. Else if `tourActive` → `onTourSkip` (writes localStorage), stop.
3. Else if `openDrawer !== null` → `setOpenDrawer(null)`, stop.
4. Else if `compareIssueId` → `onCompareClose`, stop.
5. Else if `openZoneId` → `setOpenZoneId(null)`, stop.
6. Else if cascade in past-idle state → `dispatch(REVERT)`, stop.
7. Else: no-op.

### Color contrast

All severity dots, ring colors, and CTA buttons meet WCAG AA at rendered size. Verify `--friction-warm` (`#F5B34A`) on `--cream` (`#FFFDF8`) hits 3:1 minimum for non-text graphical use at the 5+ px dot size. Body text relies on `--ink` on `--paper` (12:1) and `--graphite` on `--cream` (verified). The priority strip's `--accent-ink` on `rgba(--accent, 0.15)` measures 4.9:1.

Color-blindness verification via Chrome DevTools Rendering > Emulate vision deficiencies > Deuteranopia on the home page and page-tabs row. Severity ordering must remain perceptible via lightness contrast. Every severity-only signal is paired with a count or text label.

### Touch targets

Every tappable element on mobile is at least 44 by 44 px hit area. Friction cards naturally exceed; hamburger, back chevrons, and small icons gain invisible padding to reach 44 px.

## Data Shape Changes

### `data/issues.json`

Add per-issue nested `fix` object with `fix.tier: 'rich' | 'simple' | 'none'` (path: `issue.fix.tier`, NOT `issue.fixTier`):

- tier `'rich'`: ISS-001, ISS-002, ISS-010, ISS-011 (existing morph support).
- tier `'simple'`: all other issues with `implementations` arrays (currently all 13 remaining issues).
- tier `'none'`: reserved for future issues without fix data.

The TypeScript `Issue` interface in `app/issues/[id]/sections.tsx` gains a `fix?: { tier: 'rich' | 'simple' | 'none' }` field.

Replace placeholder `implementations[i].diff` entries like `// Diff preview coming soon` with real synthesized 5-7 line unified-diff bodies per recommendation. Diff format unchanged (`{ type: 'context' | 'add' | 'remove', text: string }`). Optional inline comments encoded in `data/fix-previews.json` (new file) for the rich tier.

Em-dash sweep on `deepDiagnosis`, `diagnosis`, `recommendation`, `reasoning[].text`, and any `evidence.recentSpike` chained projection strings. Per-sentence replacement: aside clauses get commas, separate thoughts get periods, date ranges get middle dots, fallback strings (`?? "—"`) get en dash `–` (U+2013).

Add `projectedEvidence: { affectedSessions: string, topSegment: string, recentSpike: string }` to every tier-simple issue (13 issues). Author manually per issue; derive `recentSpike` as the negative-magnitude counterpart of the original `evidence.recentSpike` (for example, `+23%` becomes `+23% → −51%`). This is authored content, NOT computed at runtime. This data unlocks the universal Compare side-by-side acceptance test.

Verify at build: at least 6 issues have absolute `recentSpike` ≥ 5% so What-Changed has visible items (current data has 14, sufficient).

### `data/fix-previews.json` (new file)

Keyed by `issueId`. Required for tier-rich issues. Shape:

```typescript
interface FixPreview {
  loadingStatusText: string;
  typedDiffChunks: Array<{
    lineIndex: number;
    lineType: 'context' | 'add' | 'remove' | 'comment';
    text: string;
    comment?: string;
  }>;
  impactDelta: string;
  sparklinePoints: string;
  ticketIdPrefix: string;
  ticketIdSeed: number;
  morph: {
    beforeSubstrate: 'inline-svg' | 'canvas-state-ref';
    afterSubstrate: 'inline-svg' | 'canvas-state-ref';
  };
  mobileThumbnails: {
    before: string;
    after: string;
  };
  pushToastSuffix: string;
}
```

Field notes:

- `morph.beforeSubstrate` / `morph.afterSubstrate` reference either inline SVG markup OR a key into the existing `CanvasStage.fixedIssues` state-driven render. For the four rich-tier issues (ISS-001, ISS-002, ISS-010, ISS-011), `canvas-state-ref` is preferred since `CanvasStage` already handles them; the morph reuses `fixedIssues` so most of the morph data is implicit in the existing canvas state and no new SVG markup needs to be authored for those issues.
- `mobileThumbnails.before` / `mobileThumbnails.after` are paths to 88 by 88 px PNG or SVG assets stored under `public/fix-previews/`. These power the mobile lite variant's static thumbnails.
- `pushToastSuffix` is the trailing fragment the push toast template interpolates, for example `"KanbanColumn drag-target fix."` The toast template is `"Sent to engineering. Ticket EXP-{id} created · {pushToastSuffix}"`.
- For the four rich-tier issues the new authoring surface is small: `mobileThumbnails` (for the mobile lite path) and `pushToastSuffix` (toast text). The morph itself reuses `CanvasStage` state.

### `data/components.json`

Rebalance distribution to roughly 19/44/37 percent red/yellow/green: 6 red, 14 yellow, 12 green on 32 components. Update `trend[]` arrays so red trends degrade, green trends flat or improve, yellow trends fluctuate mildly. Schema unchanged.

### `data/mock-workspaces.json` (new file)

Three mocked workspaces for ConnectDrawer. Schema documented in Cross-Cutting Systems.

### `data/principles.json`

Em-dash sweep on `body` fields.

### `data/weekly-brief.json`

Read-only consumer for WhatChangedPanel's authored prose when present for the current week. No schema change.

### Storage keys

| Key | Storage | Owner | Purpose |
| :--- | :--- | :--- | :--- |
| `pulse_theme` | localStorage | ThemeToggle | Persisted light/dark choice |
| `pulse_session` | localStorage | usePersistedSession | activePage, layer, currentTime, openDrawer, updatedAt |
| `pulse_tour_seen` | localStorage | Tour | First-visit gate |
| `pulse_connected_workspace` | localStorage | ConnectDrawer | Connected workspace id |
| `pulse_priority_typed` | sessionStorage | TodaysPriorityStrip | Typewriter gate per tab |
| `pulse_tabs_pulsed` | sessionStorage | PageTabs | Dot-pulse gate per tab |
| `pulse_hint_dismissed` | sessionStorage | KeyboardHintPill | Hint pill dismiss gate per tab |

All localStorage and sessionStorage writes wrapped in `try/catch`.

### New API routes

| Route | Method | Behavior |
| :--- | :--- | :--- |
| `/api/share/slack` | POST | Accepts `{ weekId, summary }`, sleeps 600 ms, returns `{ ok: true, channel: '#design-weekly' }` |
| `/api/share/pdf` | POST | Accepts `{ weekId }`, sleeps 800 ms, returns placeholder PDF blob with `Content-Disposition: attachment` |

## Implementation Phases

### Phase F1: Foundation

Non-UI mechanism layer. No dependencies on other phases. Outputs unlock every downstream phase.

| Task | Files |
| :--- | :--- |
| Battle-tested library install (NEW work only): `npx shadcn@latest init` then `npx shadcn@latest add dialog tabs radio-group tooltip slider sheet dropdown-menu`, then `npm i react-hotkeys-hook date-fns shiki @floating-ui/react`. Run `npm run build` after each step. Homegrown Toast and theme inline script preserved per the homegrown-systems rule; `sonner` and `next-themes` NOT installed. See Battle-Tested Libraries section. | `package.json`, `components.json`, `components/ui/*` (generated), `lib/utils.ts` (generated) |
| Em-dash audit script + execution | `_review/audit-em-dashes.mjs`, all string-bearing files |
| `lib/selectors.ts`, `lib/topPriority.ts`, `lib/validateScanTarget.ts`, `lib/weekRange.ts`, `lib/useDebouncedValue.ts`, `lib/useViewportIsMobile.ts`, `lib/hooks/useReducedMotion.ts`, `lib/useKeyboardShortcuts.ts`, `lib/useLastSessionMemory.ts` | new |
| Layer-toggle categorical primitives | `components/canvas/HeatmapLayer.tsx` |
| Chip routing fix + free-text rewire | `components/ai/chipMap.ts`, `app/page.tsx` |
| Universal Apply Fix and Compare | `app/page.tsx`, `components/diagnosis/DiagnosisCard.tsx`, `components/compare/CompareView.tsx`, `data/issues.json` (fix.tier authoring) |
| Author `projectedEvidence` on 13 tier-simple issues | `data/issues.json` |
| Extract `PAGES` constant to `lib/pages.ts` | `lib/pages.ts` (new), `app/page.tsx`, `lib/selectors.ts` |
| Refactor Drawer.tsx to shadcn Sheet wrapper; verify ComponentsDrawer + WeeklyBriefDrawer + ConnectDrawer all render correctly | `components/drawers/Drawer.tsx`, three consumer files |
| ConnectDrawer plus mock workspaces | `components/connect/ConnectDrawer.tsx`, `data/mock-workspaces.json` |
| Theme toggle plus dark tokens (homegrown inline script preserved; no `next-themes`) | `components/layout/ThemeToggle.tsx`, `components/layout/LeftRail.tsx`, `app/globals.css` |
| Keyboard shortcuts plus help overlay plus hint pill (wraps `react-hotkeys-hook`) | `lib/useKeyboardShortcuts.ts`, `components/ui/KeyboardHelpOverlay.tsx`, `components/ui/KeyboardHintPill.tsx` |
| Tour overlay component (build, mount gated by `!pulse_tour_seen`) | `components/tour/Tour.tsx`, `@floating-ui/react` dep |
| Last-session memory hooks | `lib/useLastSessionMemory.ts`, `app/page.tsx` |
| Coming Soon kill verification grep | (verification step) |

### Phase F2: Insight-forward home

Surface A. Depends on F1. Wires the foundation systems into the home page layout.

| Task | Files |
| :--- | :--- |
| Page top-of-fold reorder | `app/page.tsx` |
| Single-line PromptBar refactor | `app/page.tsx` |
| TodaysPriorityStrip | `components/insights/TodaysPriorityStrip.tsx` |
| PageTabs with severity dots, counts, sort, pulse | `app/page.tsx` |
| LayerToggle four-card preview grid | `components/canvas/LayerToggle.tsx` |
| Scrubber promotion + date-context strip | `components/scrubber/Scrubber.tsx`, `app/page.tsx` |
| Friction-zone cards as clickable buttons | `app/page.tsx` |
| WhatChangedPanel | `components/insights/WhatChangedPanel.tsx` |
| Wire tour data-tour-target attributes | `app/page.tsx`, `components/insights/*`, `components/canvas/LayerToggle.tsx` |
| Connect pill routes to ConnectDrawer | `app/page.tsx` |
| Page mount paper-rise application | `app/page.tsx` |

### Phase F3: Deep-dive Generate Fix cascade

Surface B. Independent of F2; can be built in parallel.

| Task | Files |
| :--- | :--- |
| Recommendation card trigger pill | `app/issues/[id]/sections.tsx`, `app/issues/[id]/DeepDiveClient.tsx` |
| GenerateFixCascade state machine + reducer | `components/ai/GenerateFixCascade.tsx` |
| TypeInDiff sub-component | within `GenerateFixCascade.tsx` |
| Before/after morph + sparkline | within `GenerateFixCascade.tsx` |
| Push handler + toast + cascade collapse | `app/issues/[id]/DeepDiveClient.tsx` |
| VerifyPoller hook | within `GenerateFixCascade.tsx` |
| InFlightPill in `<Header />` | `app/issues/[id]/DeepDiveClient.tsx` |
| DiagnosisCollapsible | `components/diagnosis/DiagnosisCollapsible.tsx` |
| Em-dash sweep on deepDiagnosis + reasoning | `data/issues.json` (coordinated with F1) |
| Mobile layout at ≤ 768 px | `app/issues/[id]/DeepDiveClient.tsx`, `app/issues/[id]/sections.tsx` |
| fix-previews.json authoring for ISS-002 | `data/fix-previews.json` |

### Phase F4: /scan polish

Surface C scan flow. Independent.

| Task | Files |
| :--- | :--- |
| Real input plus validation | `app/scan/page.tsx`, `lib/validateScanTarget.ts` |
| Disabled scan button plus Enter key | `app/scan/page.tsx` |
| Stage copy interpolation | `app/scan/page.tsx` |
| View full report routing | `app/scan/page.tsx` |
| Post-scan marketing collapse plus Scan another reset | `app/scan/page.tsx` |
| Em-dash sweep | `app/scan/page.tsx` |

### Phase F5: Mobile lite plus drawer fixes

Surface D. Components drawer and Weekly Brief drawer fixes can run in parallel with F2. Mobile shell depends on F1 selectors.

| Task | Files |
| :--- | :--- |
| Components drawer bug fix + data rebalance + sort + debounced search | `components/drawers/ComponentsDrawer.tsx`, `data/components.json`, `lib/useDebouncedValue.ts` |
| Weekly Brief dynamic date | `components/drawers/WeeklyBriefDrawer.tsx`, `lib/weekRange.ts` |
| ShareMenu + mock API routes | `components/drawers/ShareMenu.tsx`, `app/api/share/slack/route.ts`, `app/api/share/pdf/route.ts` |
| Em-dash sweep for drawer files | `components/drawers/*` |
| useViewportIsMobile hook | `lib/useViewportIsMobile.ts` (F1) |
| MobileHome + composition | `components/layout/MobileHome.tsx` |
| MobileNavSheet | `components/layout/MobileNavSheet.tsx` |
| MobileSheet chrome + drawer presentation prop | `components/drawers/MobileSheet.tsx`, `components/drawers/ComponentsDrawer.tsx`, `components/drawers/WeeklyBriefDrawer.tsx` |
| Mobile deep-dive layout fork | `app/issues/[id]/DeepDiveClient.tsx` |
| Tour suppression on mobile | `app/page.tsx` (wrap Tour in `!isMobile`) |

### Phase F6: Deploy plus case-study capture

| Task | Files |
| :--- | :--- |
| Playwright smoke tests | `_review/smoke-section-d.mjs`, others |
| Layer-distinctness verification | `_review/verify-layer-distinct.mjs` |
| Em-dash verification (filtered grep) | `_review/verify-em-dashes.mjs` |
| Reduced-motion verification | `_review/verify-reduced-motion.mjs` |
| axe-core accessibility audit | `_review/verify-a11y.mjs` |
| Case-study still capture for cascade beats | `_review/captures/section-b-*.png` |
| Production deploy via Vercel CLI | n/a |

## Acceptance Criteria

Organized per phase. Items are testable assertions.

### F1 Foundation

- `grep -rn $'\xe2\x80\x94' app/ components/ data/` returns only matches inside code comments.
- Each of 4 layers produces categorically distinct visuals. Playwright `getImageData` sampling at 4 zone centers across all 4 layers shows RGB profile differing by > 40 units on at least 2 channels between any two layers.
- Clicking "Show me the fix for the date picker" chip fires `AIChase` to ISS-003 on Task Board with no toast.
- `grep -rn 'Coming soon\|coming soon' app/ components/ data/` returns zero matches in string literals or ARIA labels.
- Apply fix here on any tier=simple issue cools the heatmap zone (center pixel α drops from > 120 to < 40) and renders the projected evidence card; Revert restores original state.
- Compare side-by-side on any tier=simple issue opens CompareView with identical substrates, RIGHT heatmap cooled, evidence vs projected evidence strip.
- ConnectDrawer opens on Connect pill click. Picking a workspace and confirming closes the drawer and updates the pill to "Connected · {workspaceName}". Refresh persists.
- ThemeToggle flips `<html>` `dataset.theme`. Pre-hydration script prevents flash on dark-mode reload. Page background transitions smoothly over 280 ms. Heatmap palette unchanged across themes.
- Keyboard shortcuts: `/` focuses prompt from anywhere except form fields. `J/K` cycle friction zones. `1-4` switch layers. `?` opens KeyboardHelpOverlay. `Esc` follows priority cascade.
- Press J twice within 200 ms while AIChase is active; the second press has no visible effect; no console error.
- KeyboardHintPill renders bottom-right on home mount, fades after 4000 ms or first keypress, does not re-appear within tab session.
- Last-session memory: change `activePage` to Onboarding, layer to rageClicks, scrub to 72 hours ago. Reload. All three restored.
- `npm run build` passes cleanly after all library installs (shadcn components, react-hotkeys-hook, date-fns, shiki, @floating-ui/react). Zero TypeScript errors, zero Tailwind v4 token resolution errors.
- `components/ui/Toast.tsx` remains in the tree (homegrown system preserved). All NEW toast emissions added in F1+ use the existing `setToast(message)` pattern, NOT a separate library.
- shadcn primitives present in `components/ui/`: dialog, tabs, radio-group, tooltip, slider, sheet, dropdown-menu. Each imported via `@/components/ui/{name}` in at least one consumer.

### F2 Insight-forward home

- Today's Priority strip is visually topmost in main area on first paint at 1440 viewport. Click routes to `/issues/{computed-priority-id}`.
- When `getTodaysPriority(issues)` returns null (no critical or high open issues), Today's Priority strip renders the empty-state copy `No critical issues open. Nice work.` NO typewriter animation runs. `sessionStorage.pulse_priority_typed` is NOT set (so a subsequent reload with a new high-severity issue still typewriters). Click target on the strip is removed (no href, no handler).
- Prompt bar is a single line (height ≤ 60 px). Zero chip buttons. `/` kbd hint pill visible on the right.
- Each page tab renders severity dot + label + count badge. Dot color matches max-severity issue. Default-active tab is highest-severity. Tabs ordered severity-desc on first paint.
- Reload within the same browser tab does NOT re-trigger the severity dot pulse (sessionStorage `pulse_tabs_pulsed` persists across reload within the tab). A new tab triggers it. This is intentional: once seen in a session, the pulse is not re-introduced.
- Layer toggle renders 4 card-shaped previews with categorically distinct tiles per the four-layer table.
- Scrubber mounts above canvas. Date-context strip shows `7 DAYS AGO · {date}` left, `Δ {days back}` center while scrubbing, `NOW · {date}` right. Delta badge inside scrubber pill colored `--sev-critical` for positive delta, `--friction-cool` for negative.
- Friction-zone cards are buttons. Click or Enter fires `AIChase` to the issue. Hover arrow translates -2px and reaches opacity 1.0 over 160 ms. Longest title (ISS-002) does not overlap the arrow due to 36 px right padding.
- WhatChangedPanel renders below canvas row with two columns labeled REGRESSIONS and WINS, 2-4 rows each, rows deep-link to `/issues/{id}`.
- First-visit tour: with `pulse_tour_seen` cleared, loading home renders 4 sequential spotlight + tooltip steps. Spotlight precisely traces each target ± 2 px at viewports 1280, 1440, 1680, re-anchors on resize. Skip or Finish writes `pulse_tour_seen`; reload does not re-mount tour.
- During heatmap heartbeat (periodic ~16 ms layout updates), tour spotlight position does not visibly jitter. Verified via Playwright frame-by-frame comparison: spotlight pixel position is stable to ± 1 px across 100 consecutive frames while the tour is active. Achieved via a 50 ms debounced ResizeObserver callback.
- Open tour to step 3; reload the page; tour reappears at step 1.
- Page mount paper-rise applies to home main wrapper.
- Zero `setToast(...)` calls remain on the home page that emit Coming Soon copy.

### F3 Deep-dive cascade

- Idle: recommendation card shows pill "Generate fix with Pulse AI →" with 8 px `--accent` dot prefix, `--ink` background, `--paper` text.
- Loading state lasts 1150 to 1300 ms after the 200 ms CTA fade-out (test against the `dispatch(DIFF_READY)` action timestamp, NOT a visual paint event). Shimmer bars at 78/62/88% widths plus status line plus pulsing orange dot.
- Diff type-in completes within 2100 to 2400 ms (chunks reveal at ~50 ms intervals) with blinking caret. Assert via action dispatch timestamps, not paint events.
- Preview tab activation occurs within 240 to 380 ms after the `PREVIEW_READY` action dispatches. Tab bar renders with Diff and Live preview tabs; Live preview active by default.
- Sample size for these timing assertions: 3 cascade runs, all must pass the bounded range.
- Live preview panel: 2-column layout with ↑ Before and ↓ After labels, kanban-mini with red heat blob → cool teal dot morph over 600 ms.
- Sparkline draws in over 400 ms via stroke-dashoffset, "↓ −84%" label fades in.
- Three post-fix CTAs render at T=5000-5200 ms staggered 80 ms.
- Push emits toast "Sent to engineering. Ticket EXP-247 created · KanbanColumn drag-target fix." within 100 ms. Cascade collapses 320 ms. Verify row renders with pulsing amber dot.
- At 60 s after push, verify row crossfades amber → `--friction-cool`, copy crossfades to "Verified · friction −84% confirmed in production. EXP-247 closed." Second toast emits.
- `<Header />` shows "IN FLIGHT · EXP-247" pill while any cascade is in verify state.
- Revert collapses cascade to idle, restores CTA, removes In-flight pill.
- Fix #2 and #3 (lite variant): same CTA, runs `idle → loading → diff` only (3600 ms total) and halts there; lite variant cascade runs `idle → loading → diff` (terminal); rich variant continues to `preview → landed`. Copy diff button plus inert Verify in dev link. No tab bar, no morph, no push CTAs.
- Diagnosis body shows only first paragraph by default. Read full analysis reveals rest via height auto animation 320 ms.
- Zero U+2014 em dashes in any `deepDiagnosis` text rendered on the deep-dive page.
- At viewport ≤ 768 px: hero metrics renders 2x2 grid, page padding `px-5`, cascade diff scrolls horizontally with visible right-edge fade mask. Touch targets ≥ 44 px.
- `prefers-reduced-motion: reduce` snaps cascade idle → landed (rich) or idle → diff (lite, where `state === 'diff' && variant === 'lite'` is the terminal halt) without intermediate animation. Verify state still fires at 60 s.
- Esc while cascade is past idle reverts to idle.

### F4 /scan polish

- Input field accepts typed text. Placeholder rotation pauses on input. Invalid URL shows red border, helper text, disabled Scan button.
- Focus the empty scan input; placeholder rotation stops immediately. Blur the input without typing; rotation resumes after 500 ms.
- Enter key invokes scan when validation passes. Scan button disabled when input empty or invalid.
- Each stage title interpolates the user's display string ("Analyzing yoursite.com...").
- "View full report" routes to `/issues/{topIssueId}` deterministically (currently ISS-002).
- Post-scan: WhatYouGetCards + HowItWorks animate out within 240 ms. "Scan another →" link appears. Click resets state; marketing animates back.
- `grep -n $'\xe2\x80\x94' app/scan/page.tsx` returns zero matches.

### F5 Mobile and drawers

- At viewports 360, 390, 768 px: `app/page.tsx` renders MobileHome. No horizontal scroll, no clipped content. At viewport 769+: desktop layout unchanged.
- At viewports ≤ 768 px with `localStorage.pulse_tour_seen` unset, the tour does NOT mount. `localStorage.pulse_tour_seen` remains unset so a future desktop visit at ≥ 1280 px shows it. Tour mount conditional: `!isMobile && viewport >= 1280 && !pulseTourSeen`.
- Mobile priority strip renders top-severity issue. Tap routes to `/issues/{id}`.
- Mobile health ring tap opens MobileBriefSheet covering full viewport.
- Mobile top friction renders exactly 5 cards. Tap routes to deep-dive.
- Mobile what-changed renders exactly 3 rows.
- Hamburger tap opens MobileNavSheet with 3 rows. Each row fires its specified action.
- Mobile sheets cover full viewport, slide up from bottom, close via back chevron / Esc / backdrop.
- Mobile deep-dive renders with 2x2 metric grid, vertical stacking, stacked full-width Push + Open in Linear at bottom. Both route through cascade machinery.
- Components drawer: 6 ± 2 components render red, 14 ± 2 yellow, 12 ± 2 green per locked distribution. Sparkline color matches ring color. Red trends degrade, green trends improve, yellow fluctuate.
- Components drawer search filters with 100 ms debounce. Sort tabs functional (Health asc default, Issues desc, Usage desc). Active tab shows direction chevron.
- Components drawer row click routes to deep-dive. Row button disabled when no tracked issue exists.
- Weekly Brief title computes current Monday-Sunday range. On 2026-06-09 reads "Week of June 1 · 7, 2026" with middle dot.
- "Open issue →" closes drawer and routes to `/issues/ISS-002`.
- ShareMenu opens on click. Three actions fire mock POSTs with toast confirmations.
- Zero em dashes remain in drawer files.

### F6 Deploy

- `@axe-core/playwright` v4.x runs against: home (light + dark + with tour active), deep-dive (idle + cascade landed + cascade verify), /scan (idle + scanning + results), mobile home, ComponentsDrawer open, WeeklyBriefDrawer open, ConnectDrawer open. Each surface reports 0 violations of impact `serious` or `critical`. The color-contrast rule runs separately with documented exceptions for non-text graphical use ≥ 5 px area (heatmap zones, sparklines). Harness file: `_review/verify-axe.mjs` matching the existing `_review/verify-*.mjs` pattern.
- Tab order is logical end-to-end.
- All reduced-motion paths verified manually.
- Production deploy succeeds via `vercel --prod` (or equivalent).
- Case-study captures exist for cascade beats T=0, 800, 2500, 4000, 5200, 5520.
- Mobile cascade bundle does not include the shiki chunk (verify via the `next build` chunk report).

## Honesty Caveats

The product itself does not disclose these. The supporting case-study writeup must.

1. **Generate Fix cascade is mocked.** Pre-authored diff chunks live in `data/fix-previews.json` for all four rich-tier issues (ISS-001, ISS-002, ISS-010, ISS-011) that run the full variant (typed diff + live preview morph + sparkline drop). Tier-simple issues run the lite cascade ending at the typed diff (single-line summary on mobile, full diff on desktop) with static before/after thumbnails replacing the morph. No LLM call. The cascade's master timeline is deterministic.
2. **VerifyPoller is mocked.** `setInterval(30_000)` with first-poll-pending and second-poll-verified. No real CI integration. The 60-second wall clock means a portfolio reviewer must wait to see the verify-confirmation cinematic.
3. **Share endpoints are mocked.** `/api/share/slack` and `/api/share/pdf` are Next.js route handlers returning synthetic success after 600-800 ms. No real Slack delivery. PDF returns a placeholder blob.
4. **ConnectDrawer is mocked.** Picking a workspace stores selection to `localStorage.pulse_connected_workspace`. No real Figma OAuth.
5. **Switch to desktop view (mobile nav) copies a link.** Not a real UA switch. User must paste into a desktop browser.
6. **Today's Priority is deterministic per dataset.** It does not reflect real-time analytics. The same data produces the same priority on every reload.
7. **`recentSpike` is authored.** Not derived from real telemetry. The `+23% → −84%` projected formats are content, not computed.
8. **Apply Fix (tier=simple) cools the heatmap zone via `fixedIssues` and crossfades to projected evidence.** The 320 ms scale pulse on the evidence strip signals completion. This is honest fallback (real visible response) but does not run a morph.
9. **Tour copy is hardcoded.** Not generated, not localized.
10. **All toast confirmations are mock-endpoint-backed.** Push to engineering, Connect, Apply Fix, and Share toasts are emitted via the homegrown `setToast()` after a synthetic latency. The underlying network calls hit Next.js route handlers that return synthetic success; no real API, queue, ticket system, or Slack workspace exists behind them. Acceptable for a portfolio prototype. The case-study writeup discloses this; the product UI does not.

## Risks and Open Questions

1. **Type-in chunk interval versus total.** Section B specs ~50 ms per chunk over 2200 ms (≈44 chunks). For shorter diffs, the cascade may complete before 2200 ms. Open question: is the 50 ms locked or the 2200 ms window locked? Recommend: total window locked at 2200 ms, per-chunk interval derived.

2. **VerifyPoller real wall clock.** 60 s wait means reviewers who do not wait miss the payoff. Open question: ship a `?fastVerify=true` query param that compresses the poll to 5 s for case-study recording? Recommend: yes, document the param but do not link it from UI.

3. **Tier-simple Apply Fix visual delta.** Open question: is the 320 ms scale pulse on the evidence strip enough to distinguish completion from rich-tier morph? Recommend: ship the pulse, evaluate at review.

4. **PageTabs tie-breaker beyond severity.** Recommend: highest severity wins, then issue count descending, then alphabetical page order.

5. **Dark mode color verification.** Each layer preview tile must remain visually distinct in dark mode. Rage's red dots and Attention's blue gradient may need brightness bumps. Verify in F1 implementation.

6. **`useViewportIsMobile` SSR repaint.** Mobile devices repaint once after hydration. Document in hook JSDoc. Alternative server-side UA sniff rejected for simplicity.

7. **Share-to-Slack mock disclosure.** Should the toast say "Brief sent to your team channel (mock)" or just "Brief sent to your team channel"? Locked design has clean toast; case-study discloses elsewhere.

8. **Tour replay path.** Once dismissed forever, QA must clear `pulse_tour_seen` via DevTools. No in-product replay button. Accepted.

9. **@floating-ui/react bundle cost.** Adds approximately 15 KB gzip. Reused for Tour and ShareMenu. Acceptable. Lazy-load Tour via dynamic import gated on `!tourCompleted` so returning users pay zero cost.

10. **Components data rebalance vs heatmap narrative.** TaskBoard issues map to KanbanColumn, TaskCard, DatePicker (all kept red anchors). Narrative preserved. Verify in F5.

11. **Em-dash in code comments.** Per Section D rationale, code comments retain em dashes since they are not user-facing prose. Audit script must distinguish. Verified.

12. **shadcn version pinning.** shadcn is a copy-paste primitive system, not a versioned package. The components dropped into `components/ui/` at F1 are frozen at that point's CLI output. Future shadcn CLI runs will overwrite local customizations. Mitigation: pin `components.json` to the F1 timestamp and avoid re-running `shadcn add` for components already present.

13. **Tailwind v4 compatibility.** All chosen libraries (shadcn, @floating-ui/react) currently support Tailwind v4. Verify at F1 install time that no library emits Tailwind v3-only class names (for example, `space-x-*` legacy variants). Run `npm run build` immediately after each install per the installation order.

14. **shiki bundle cost.** shiki ships its own WASM-backed highlighter. Adds approximately 90 KB gzip (including the two themes we use). Lazy-load via dynamic import inside `GenerateFixCascade` so /scan and home pay zero cost. Mobile lite variant skips shiki entirely.

15. **date-fns tree-shake verification.** Import via `import { format } from 'date-fns/format'` style, not `from 'date-fns'`, to keep the bundle minimal. Verify in build output.

16. **react-hotkeys-hook input-focus override.** The library skips bindings when an `<input>` is focused. Our `/` shortcut must focus the prompt from inside other inputs too. Implementation: pass `{ enableOnFormTags: ['input', 'textarea'] }` for the `/` binding only.
