# Pulse v2 · Design Process

**Started:** 2026-05-29
**Status:** In progress (Section D + design doc + build remain)
**Purpose:** Chronicle the design journey for the Pulse v2 revamp. Each phase shows the question asked, options explored, decisions made, redlines received, and how the design evolved through review and iteration. This document is the source for the Portfolio Process tab on the case study.

**Audience:** the portfolio visitor evaluating Rotem's design rigor. The case study's Process tab condenses this into a visual walkthrough; this doc is the raw evidence.

---

## How this process worked

The Pulse v2 revamp followed a structured brainstorming → design → spec → plan → build sequence. Every substantive decision was surfaced as a fork with concrete options and a recommendation, then locked through explicit review. Visual mockups were shipped early and iterated; each version's redlines drove the next version. Standing rules emerged from real mistakes and were committed to [pulse/learnings.md](../learnings.md) for future sessions.

Total session time to design lock: 1 day. Mockup iterations across all sections: 9 distinct HTML artifacts in [docs/process-assets/](process-assets/). Standing rules added to learnings.md: 17 (3 today's-session entries × ~5-15 rules each).

---

## Phase 0 · Scope clarification

**The question:** what is this revamp targeting — the case study presentation on the portfolio, or the actual Pulse Next.js product?

**Initial misread.** First proposal treated the revamp as a case-study restructure (spine, demos, prose, hero). The user clarified: the case study has its own chat in the portfolio repo; this chat targets the actual Pulse Next.js product at `/Users/rotemgotlieb/Desktop/Pulse/pulse/`. The animation concepts we discussed apply where they map onto real product features; meta animations (V1→V2 pivot, annotate-and-delegate) stay case-study-only.

**Locked:**
- Scope = product. The case study chat handles the showcase.
- Loops 1 (Signal → component drilldown) and 3 (Generate Fix) map to real product features.
- Loops 2 (V1→V2 morph) and 4 (Annotate-and-delegate) stay case-study artifacts.
- Product scope = full standout polish on existing surfaces + 1-2 missing flows. Not a from-scratch rebuild.
- URL: pulse.rotemgotlieb.com (DNS via existing registrar, Vercel project + custom domain).

**Standing rule emerged:** when a user says "the project," ask which one if there's ambiguity. Two-line clarification saves a half-day of misdirected work.

---

## Phase 1 · UX research + audit

**The question:** what is Pulse today, and where does it fall short of "world-class, user-forward, standout"?

**Method:**
1. Read every page and key component in the Pulse repo.
2. Read [globals.css](../app/globals.css) for the design token system.
3. Started dev server. Captured 18 screenshots via Playwright across:
   - Home page at 1440 / 1680 / 1024 / 390 viewports
   - All 4 heatmap layers (Friction / Rage / Dead / Attention)
   - All 5 wireframe pages (Task Board, Onboarding, Settings, Dashboard, Project View)
   - AI fly diagnosis interaction
   - Components Health drawer + Weekly Brief drawer
   - /scan flow (idle, scanning, results)
   - /issues/[id] deep-dive page (full-page)

**Target users defined:**

| User | Daily JTBD | What they want in 3 seconds |
|---|---|---|
| Product designer on a 4-15 person team | Ship UI that doesn't get rebuilt. Win arguments with PMs about why something is broken. | The worst thing they need to fix today, on a component they own, with evidence to convince the PM. |
| Director / VP of Design (buyer + weekly user) | Measure team UX velocity, defend design as a business unit. | Is the product getting better or worse this week, and is anything on fire. |

**Key audit findings (top critical bugs + missing surfaces):**

1. **Layer toggle doesn't visually change the heatmap.** Friction / Rage / Attention all render identically in captures. The layered-signal differentiator the case study argues — broken.
2. **"Show me the fix for the date picker" chip** toasts "Coming soon" instead of switching to Onboarding + flying to DatePicker. Stub on a marketing-grade affordance.
3. **Apply fix + Compare side-by-side** only work for 4 issues; rest toast "coming soon."
4. **Mobile is broken-desktop-on-mobile.** Left rail eats 16% of viewport width, prompt input clips, page tabs wrap three rows.
5. **No "Today's priority" insight at the top of home.** Page opens with the prompt — invites poking around, doesn't deliver value before effort.
6. **Page tabs carry no severity signal.** Equal weight on all 5 page labels.
7. **Friction zone cards aren't clickable.** They display data but offer no action.
8. **Connect-your-design-system pill is a stub.** Premium real estate, "coming soon" payoff.
9. **No light/dark toggle** despite tokens supporting both.
10. **No keyboard shortcuts.** No `/`, no `J/K`, no `1-4` for layer switch.
11. **Scan input is fake.** Placeholder rotates but typing does nothing.
12. **Em dashes in user-facing copy** (U+2014) — violates the working-principles ban.
13. **Components drawer renders all 32 components in red.** Reads as "everything is broken" rather than triage-worthy.
14. **Weekly Brief drawer date is hardcoded** ("Week of April 19 — 25, 2026") — stale for any current view.

**Output:** detailed audit document presented in-chat, organized per-surface (Home / Scan / Deep-dive / Drawers / Mobile), with critical bugs / missing-for-world-class / polish lists. The audit itself drove every subsequent design decision.

---

## Phase 2 · Foundational forks locked

After the audit, six forks were surfaced as the user's calls to make. Each was presented with concrete options and a recommendation. Locked decisions:

| Fork | Locked | Rationale |
|---|---|---|
| F1 Mobile | Desktop-first + simplified mobile version (less capabilities, deliberately lite) | "Responsive without intent" is broken; deliberate split is honest |
| F2 Today's priority strip | YES (user delegated, locked YES) | The 3-second JTBD lever — highest-impact move |
| F3 Layered-signal lens | YES, 4 categorically distinct visualizations | Differentiator the case study argues must actually deliver |
| F4 Generate Fix interactive loop | YES, build as real interactive morph | Signature interaction — "Pulse ships fixes, not just analytics" |
| F5 Phase sequence | Keep the 6-phase order (Foundation → Insight-forward home → Deep-dive → Scan → Polish → Deploy) | Sequencing groups dependencies cleanly |
| Spine for case-study mapping | B · 4 loops including annotate-and-delegate as Outcome closer | User picked B over recommended A — annotate-and-delegate is the unique signature signal worth the saturation risk |

---

## Phase 3 · Section A · The new home page (4-version iteration)

This phase is the canonical example of mockup-driven iteration. The home page mockup went through four versions, each driven by reviewer redlines.

### v1 · Initial design ([01-section-a-home-v1.html](process-assets/01-section-a-home-v1.html))

**Shipped:** Today's priority strip at top, prompt demoted to secondary, page tabs with severity dots + counts, layer toggle with 4 mini-previews, promoted scrubber above canvas, clickable friction-zone cards with hover arrows, "What changed this week" panel below canvas. Keyboard hint bar bottom-right.

**Redlines received:**
1. **Hover-arrow overlaps title text** on the first friction-zone card. The card's title "Drag targets on Task Board columns are too narrow for reliable interaction" wraps to 2 lines and the absolute-positioned arrow at `right:10px; top:50%` lands on top of the words.
2. **Canvas columns are blank** — labeled headers with empty boxes. Reads as "this part isn't finished" rather than "this is the polish target."
3. **First-visit tutorial overlay should be in the design** — the user noted that for first-time users the page is blank-feeling and needs guided onboarding.

### v2 · First fixes + tour added ([02-section-a-home-v2.html](process-assets/02-section-a-home-v2.html))

**Fixed:**
1. Friction cards reserve `padding-right: 36px` so titles wrap inside their own zone. Arrow at 0.35 opacity idle, animates to 1.0 + slides 2px left on hover.
2. Canvas filled with realistic Kanban content — real task names from the actual mock dataset (Refactor authentication flow, Update onboarding copy, Fix mobile nav overflow, etc.) plus severity dots, due dates, assignee avatars. Heatmap blooms over the high-friction Review column.
3. First-visit tour overlay shown as a thumbnail below the home mockup (separate card with spotlight + tooltip).

**Redline received:** the tour overlay shown as a separate card below the home page reads as cluttered and doesn't communicate the actual product experience. It should *overlay the actual home page* — dim the page, spotlight the element being taught, tooltip floats next to it.

### v3 · Tour as in-context overlay ([03-section-a-home-v3.html](process-assets/03-section-a-home-v3.html))

**Fixed:** Tour overlay moved from a separate card to an overlay on the actual home page mockup. Dim layer, spotlight ring on the priority strip, tooltip below.

**Bug introduced:** spotlight positioned with hardcoded pixel coordinates (`top:48px; left:74px; right:24px; height:62px`) that *guessed* the priority strip's rendered position. Off by ~10px — cropped the priority strip text.

**Redline received:** "the highlighted box has the text under it [tooltip] is not actually on the right area. It's cropping the today's priority. Like, it's half cropped." User requested both a fix AND a learning entry.

### v4 · DOM-anchored tour overlay ([04-section-a-home-v4-FINAL.html](process-assets/04-section-a-home-v4-FINAL.html))

**Fixed:** Spotlight + tooltip moved to be DOM children of the priority strip itself (the target element is `position:relative`). Spotlight uses `position:absolute; inset:-4px` to trace the target's bounds + 4px ring. Tooltip uses `top: calc(100% + 14px); left:-4px` for 14px below alignment. Zero hardcoded coordinates.

**Standing rule logged:** [Session 2026-05-29 entry 2](../learnings.md) — Overlays / spotlights / callouts / popovers must be DOM-anchored to the target element via wrapping or React refs + `getBoundingClientRect()`, never hand-positioned with absolute pixel coordinates. Production implementation uses `data-tour-target` attributes + portal rendering + `ResizeObserver` + `@floating-ui/react` for tooltip auto-placement.

**Approved.** v4 locked as the home design.

### What this iteration cycle taught us

Three iterations to land a clean design. Each version exposed bugs the previous version's prose description hid. **Standing rule:** for any design that includes positioning, hover/state changes, or density-sensitive content, expect 3-4 mockup iterations before approval. Don't write the production code until the final version is approved.

---

## Phase 4 · Section B · Deep-dive · Generate Fix interactive loop

**The question:** what does the signature interaction look like end-to-end?

**Output:** 4-frame storyboard ([05-section-b-generate-fix.html](process-assets/05-section-b-generate-fix.html)) showing the cascade:

| Frame | Time | Visual |
|---|---|---|
| 1 · Idle | T=0 | Fix card with one CTA: "Generate fix with Pulse AI" |
| 2 · Loading | T=200ms → 1400ms | Shimmer bars + status: "Pulse AI is reading 247 KanbanColumn instances..." + pulsing dot |
| 3 · Diff renders | T=1400 → 3600ms | Monospace code diff types in char-by-char with blinking caret. Strikethrough delete in red, addition in green. Inline comments. |
| 4 · Landed | T=3600 → 5200ms | "Live preview" tab activates. Before/after kanban morph (red heat blob → cool teal). Sparkline trends down. Three CTAs: Push to engineering, Verify after deploy, Revert. |

Plus an optional Frame 5: post-push verify state with "Awaiting verification · EXP-247 in dev · last checked 2m ago."

**Locked decisions:**
- Total cascade duration: 5.2s
- "Push to engineering" CTA copy: stays generic; secondary options for "Open in Linear" / "Open in Jira" added in production
- Verify state: auto-poll-and-confirm (not manual "I deployed this" button)

**Approved.** Section B locked.

---

## Phase 5 · Section C · Mobile lite + scan + drawers

**The question:** what mobile experience ships, and what polish does scan and the drawers need?

**Output:** [06-section-c-mobile-scan-drawers.html](process-assets/06-section-c-mobile-scan-drawers.html) — phone mockup at 300×600 + scan/drawer fix blocks.

### Mobile lite philosophy

Mobile becomes a **glance-and-go briefing view**, not an investigation tool. Deliberate omissions:
- ✗ No prompt bar
- ✗ No canvas
- ✗ No layer toggle
- ✗ No page tabs
- ✗ No scrubber

What ships:
- ✓ Today's priority strip (full width)
- ✓ Health score card → tap opens full-screen Brief
- ✓ Top 5 friction zones (vs 3 on desktop right rail)
- ✓ What changed this week (3 items, condensed)
- ✓ Each row → mobile-formatted deep-dive page with Push to engineering

**Locked decision:** priority strip below the Pulse logo (clean header + priority strip = natural reading flow). User implicitly approved my recommendation.

### Scan polish

| Change | Reasoning |
|---|---|
| Real input handling — captured text appears in stage copy ("Analyzing yoursite.com...") | Fake inputs are worse than no input (Standing rule: honest interactivity) |
| "View full report →" routes to the deep-dive of the highest-severity issue from the scan | Promise = "report," delivery must match. Routing to / breaks the contract |
| After scan completes, "What you got" + "How it works" marketing cards collapse | Don't redundantly market post-conversion |

### Drawer fixes

| Change | Reasoning |
|---|---|
| Components drawer: mixed dataset (12 green / 14 yellow / 6 red components) with correctly-trending sparklines | All-red reads as "everything broken." Mixed reads as triage-worthy. |
| Brief drawer: dynamic week date computed from current date | Hardcoded "Week of April 19 — 25, 2026" reads stale at any current view |
| Brief drawer: three share actions (Copy link / Send to Slack / Export PDF) | Premium product affordance; matches the share icon already in the header |
| Em dashes replaced with middle dot (·) | Working-principles ban |

**Approved.** Section C locked.

---

## Phase 6 · Section D · Foundation polish (APPROVED)

**Status:** approved in chat. No visual mockup; it was a checklist confirmation of cross-cutting fixes.

Locked scope:
- Em dash audit across entire codebase (replace U+2014 with comma / period / middle dot)
- Light/dark toggle (left rail bottom, persists to localStorage via `next-themes`)
- Fix layer toggle bug (heatmap re-renders with layer-specific data + categorically distinct palette)
- Fix chip → deep-dive routing (date picker chip switches to Onboarding + flies to DatePicker)
- Kill all "Coming soon" toasts (build the feature OR remove the trigger)
- Universal Apply fix + Compare side-by-side support
- Reduced-motion paths on all animations
- Keyboard shortcuts: `/`, `J/K`, `Esc`, `1-4`, `?` (via `react-hotkeys-hook`)
- First-visit tour overlay (DOM-anchored per Session 2026-05-29 entry 2 rules)
- Severity dots/counts on page tabs
- Friction zone cards become clickable rows
- Today's priority strip pre-computation
- Scrubber promotion above canvas
- Last-session memory (localStorage)
- "What changed this week" panel
- Accessibility pass (keyboard nav, screen reader semantics, focus management)

---

## Phase 7 · Design spec written + patched

**Status:** COMPLETE. Spec at [docs/2026-05-29-pulse-v2-design-spec.md](2026-05-29-pulse-v2-design-spec.md).

**Method:** 4 specialist agents drafted Sections A/B/C/D in parallel via the Workflow tool (Ultracode discipline for substantive deliverables). A 5th synthesis agent consolidated into a single coherent document with unified voice. Total: 5 agents, 672k tokens, ~17 minutes wall clock. Output: 76 KB / 10,880 words initial draft.

**Synthesis surfaced 5 cross-section inconsistencies** that needed user decision before spec review:

| # | Inconsistency | User decision | Rationale |
|---|---|---|---|
| 1 | Free-text prompt on Enter — auto-route vs. honest hint | Inline hint, no auto-route | Auto-routing is fake-LLM behavior — breaks the honest-interactivity standing rule the moment a specific question gets a generic answer |
| 2 | Scrubber delta — Δ-days or Δ-intensity | Both ship | Complementary (Δ-days orients time, Δ-intensity orients friction); no conflict |
| 3 | What-changed row counts | Top 4 per column desktop, 3 total mobile, ranked by absolute delta magnitude, no "see more" | Brief drawer is the canonical "all changes" surface; panel stays summary |
| 4 | Mobile Push-to-engineering — cascade vs. standalone toast | Cascade with lite variant for tier=simple | Single source of truth for behavior across platforms; Director-on-phone deserves the same fix-and-push experience |
| 5 | ConnectDialog vs. ConnectDrawer naming | ConnectDrawer | Multi-step setup wants drawer semantics (stays oriented to home behind); reuses existing Drawer primitive for consistency |

Plus a 6th reconciliation: unify mobile breakpoint at **768px** across all surfaces (Section B agent had thought 720px for deep-dive only, creating a dead zone at 720-767px).

**Battle-tested library stack** chosen to simplify build while raising quality floor:

| Library | Purpose |
|---|---|
| **shadcn/ui** | Source for Dialog / Tabs / RadioGroup / Tooltip / Slider / Sheet / DropdownMenu / Sonner primitives |
| **@floating-ui/react** | Tour overlay tooltip positioning (DOM-anchored per Session 2026-05-29 entry 2) |
| **next-themes** | SSR-safe light/dark theme provider |
| **sonner** | Toast system (replaces homegrown Toast.tsx) |
| **react-hotkeys-hook** | Global keyboard shortcuts with input-focus exclusions |
| **date-fns** | Tree-shakeable date arithmetic for Brief drawer + scrubber Δ-days |
| **shiki** | Syntax-highlighted code diff in Generate Fix cascade |

**Deliberately out of scope:** Zustand/Redux (overkill), SWR/TanStack Query (no backend), React Hook Form (no real forms), analytics, full tour libraries (visual style too opinionated).

**Spec patched:** 6 decisions + library section + cross-reference updates across the document. Final: 86 KB / 12,217 words.

**Spec verified clean:** zero banned words (leverage / ensure / passionate / seamless / intuitive / robust / holistic), zero `ConnectDialog` references (all renamed), breakpoint unified at 768px, all em dashes in user-facing prose replaced.

---

## Phase 8 · Spec review loop (COMPLETE)

**Status:** 1 review iteration completed. Spec ready for user sign-off.

**Method:** Dispatched independent Plan reviewer agent against the full 86 KB spec + supporting context (process doc, learnings, current code, design tokens, issues data). Reviewer was instructed to find implementer-blocking gaps only, not redesign.

**Review surfaced:**

| Tier | Count | Examples |
|---|---|---|
| BLOCKERS | 8 | Cascade state machine type missing `diff-terminal`; `fix.tier` JSON path undefined; `fix-previews.json` missing morph + mobile thumbnail fields; `projectedEvidence` data authoring task missing; PageTabs sort vs last-session memory precedence undefined; `useReducedMotion` migration strategy missing; Apply Fix toast removal callsites unspecified |
| MAJOR | 20 | `parseRecentSpike` chained-spike semantics ambiguous; mobile tier=rich morph variant undefined; theme transition mid-cascade paint glitches; tour ResizeObserver acceptance bounds; mobile tour suppression acceptance; "exactly 1200ms" too strict for CI; ConnectDrawer/Sheet wrapping ambiguity; sonner install order; severity dot pulse reload behavior; placeholder rotation on focus; axe-core scope; J/K rate limiting; mid-cascade/mid-tour reload; Verify-after-deploy CTA action; shiki on mobile lite; parseRecentSpike null handling; ConnectDrawer post-connect markup; empty-state Today's Priority acceptance; tour viewport assumption |
| MINOR | 10 | Cosmetic clarifications, deferred to first-PR review during implementation |
| POSITIVE | 5 | Cross-cutting systems extracted to named modules; library out-of-scope rationale; animation spec single source of truth; cascade master timeline as storyboard; standing-rule compliance structurally embedded |

**6 genuine forks requiring user judgment** were locked through opinionated calls:

| # | Fork | Locked decision | Reasoning |
|---|---|---|---|
| B3 | `issue.fix.tier` vs `issue.fixTier` | Nested object path | Extensibility — future `fix.diffPreviewId`, `fix.estimatedHours` fit cleanly |
| B7 | `useReducedMotion` migration | Keep prop-drilling for existing components; hook for new | Avoids risky cross-cutting refactor in F1 |
| M2 | Mobile + tier=rich variant | Stacked vertical Before-then-After morph | Don't downgrade Director-on-phone; same emotional payoff |
| M3 | Theme transition mid-cascade | Expand `.theme-transitioning` to `*` for 280ms | Avoids visible paint glitches during interaction |
| M15 | "Verify after deploy" CTA action | Toast "Marking as awaiting deploy" → verify state without ticket | Distinct from Push, real visible response, honest |
| M20 | Tour step 4 at 1024px | Raise tour minimum viewport to 1280px | Cleaner than conditional step skip |

**All 28 BLOCKER + MAJOR patches applied** by a single general-purpose agent in one pass (57 tool uses, 532s). Cleanup: 4 resolved Risks entries removed, remaining renumbered 1-16.

**Final spec state:** 98 KB / 14,069 words / 1,066 lines. Verified clean: 0 banned words, 0 ConnectDialog references, 0 `diff-terminal` (replaced with compound check), breakpoint unified at 768px, em dashes only in pre-existing "before" quote examples within audit instructions (intentional).

---

## Phase 8.5 · Standing rule amendment · Preserve working homegrown systems (2026-05-29)

**Trigger:** mid-plan-writing, user clarified: "if there are instances where we reinvented the wheel, it's fine. We don't need to undo anything. We already did, in fact, it's good. We built our own systems. But moving forward, that's something we should think about."

**Interpretation:** the "use battle-tested libraries" guidance applies to NET-NEW work, not retrofits. Working homegrown systems stay.

**What changed:**

| System | Before this amendment | After |
|---|---|---|
| `components/ui/Toast.tsx` | Spec said: delete, migrate all `setToast` callsites to `sonner` | Spec says: keep. New toasts use existing `setToast()` pattern. |
| `components/drawers/Drawer.tsx` | Spec said: refactor to wrap shadcn `Sheet` | Spec says: keep as-is. ConnectDrawer reuses without refactor. |
| Theme inline pre-hydration `<script>` in `app/layout.tsx` | Spec said: replace with `next-themes` `<ThemeProvider>` | Spec says: keep. ThemeToggle wires to existing `data-theme` + localStorage pattern. |

**Libraries dropped from the spec:**
- `sonner` (would have replaced homegrown Toast)
- `next-themes` (would have replaced homegrown theme inline script)

**Libraries preserved** (all for NET-NEW functionality):
- `shadcn/ui` (primitives for new components: Tabs / RadioGroup / Tooltip / Sheet / DropdownMenu)
- `@floating-ui/react` (Tour overlay tooltip positioning, ShareMenu)
- `react-hotkeys-hook` (NEW keyboard shortcuts)
- `date-fns` (NEW week range arithmetic)
- `shiki` (NEW code diff highlighting)

**New standing rule** appended to `learnings.md` (will be added during F1 Task 1.11):

> When a working homegrown system exists, do NOT migrate it to an equivalent library just because the library is "battle-tested." Libraries are for NEW functionality, not retrofits of working code. Migration risk + scope creep outweigh library quality wins for systems that already work.

This rule is the **inverse complement** to the "use battle-tested libraries" rule from Session 2026-05-29 entry 3. Together they form a clean policy: NEW work → prefer libraries when they fit cleanly; EXISTING work → preserve if it works.

---

## Phase 9 · User reviews final spec (current)

Hand the reviewed spec to user for sign-off before transitioning to writing-plans.

---

## Phase 10 · Implementation (in progress)

**Started:** 2026-06-09. Executed per the [implementation plan](2026-05-29-pulse-v2-implementation-plan.md). TDD discipline per task: failing test → implement → passing test → commit. Build verified clean at each task boundary.

### Chunk 1 · F1 Foundation Part A · CLOSED (2026-06-09)

**Tag:** `F1-chunk-1-foundation-part-A` · **5 commits** · **41 tests passing in ~2s** · **build clean (`npm run build` exits 0)**

| Task | Shipped | Detail |
|---|---|---|
| 1.1 Library install | ✅ | 7 shadcn primitives (dialog, tabs, radio-group, tooltip, slider, sheet, dropdown-menu) + 4 npm deps (react-hotkeys-hook, date-fns, shiki, @floating-ui/react). `sonner` and `next-themes` skipped per the homegrown-preservation amendment. |
| 1.2 Vitest + RTL | ✅ | `@vitejs/plugin-react@5` chosen (v6 has a React 19 dispatcher bug — see learning below). |
| 1.3 useReducedMotion | ✅ | Extracted from `app/page.tsx` inline to `lib/useReducedMotion.ts`. Existing prop-drilling consumers unchanged per spec lock B7. |
| 1.4 PAGES constant | ✅ | Extracted to `lib/pages.ts` as the canonical source of truth. |
| 1.5 parseRecentSpike | ✅ | `lib/parseRecentSpike.ts`. 8 tests covering chained-spike second-value semantics per lock M1 (so issues with `+50% → -10%` rank LOW and don't resurface). |
| 1.6 topPriority | ✅ | `lib/topPriority.ts`. 7 tests including the null empty state per lock M19. |
| 1.7 selectors | ✅ | `lib/selectors.ts`. Canonical `Issue` type with optional `fix.tier` + `projectedEvidence`. 7 tests covering `getPageSummary`, `getPagesSortedBySeverity`, `getWeeklyChanges`, `getWeeklyChangesInterleaved`. |
| 1.8 4 utilities | ✅ | `lib/validateScanTarget.ts`, `lib/weekRange.ts` (via date-fns, middle-dot separator), `lib/useDebouncedValue.ts`, `lib/useViewportIsMobile.ts` (768 px default per lock #6). 10 tests across all four. |
| 1.9 issues.json data shape | ✅ | 17 issues: 4 rich (ISS-001/002/010/011) + 13 simple with `projectedEvidence` authored via `_review/add-fix-tier-and-projected.mjs` (sign-flipped, magnitude-halved). |
| 1.10 New data files | ✅ | `data/mock-workspaces.json` (3 Figma-style), `data/fix-previews.json` (4 rich-tier with full schema), `public/fix-previews/` (8 placeholder 88×88 SVG thumbnails). |
| 1.11 Homegrown verify | ✅ | `components/ui/Toast.tsx` + `components/drawers/Drawer.tsx` confirmed intact. Theme inline pre-hydration script: not present (no dark mode existed pre-revamp); Chunk 2 Task 2.7 builds the theme system fresh as net-new work, not a preservation case. |

### Pre-existing latent bugs surfaced during F1.1 build verification (and fixed)

These were never blocking the dev server but failed `next build`'s strict mode. The team had likely never run a production build to completion before. F1.1 unblocked them so the F1+ build verification gate can run cleanly.

1. **`ChipAction` discriminated union TS error in `components/ai/chipMap.ts`** — `FREE_TEXT_FALLBACK` was typed too widely as `ChipAction`, making `.message` access fail the strict TS check. Narrowed via `as const`. (This export is removed entirely in Chunk 2 Task 2.2.)
2. **`useSearchParams()` missing Suspense in `app/page.tsx`** — Next.js 16's strict prerender mode requires a Suspense boundary. Mirrored the pattern `app/scan/page.tsx` already uses: top-level `HomePage` default-exports a `<Suspense fallback>` wrapper around the existing `Home` component.

### Chunks 2-6 · upcoming

Per the implementation plan. Chunk 2 in progress at time of writing this update.

---

## Phase 10 · Engineering learnings appended during build

### React 19 + Vitest 4 + `@vitejs/plugin-react@6` incompatibility (F1.2)

**Symptom:** every test that touches React (`renderHook`, `render`) throws `TypeError: Cannot read properties of null (reading 'useState')` traced through `node_modules/react/cjs/react.development.js:1263:33` (the `resolveDispatcher()` call).

**Root cause:** `@vitejs/plugin-react@6` ships a JSX runtime resolution that ends up creating two `ReactSharedInternals` instances — react-dom-client sets the dispatcher on one, but the component being rendered reads from the other. Result: dispatcher is always `null` when hooks are called.

**Resolution:** downgrade to `@vitejs/plugin-react@5`. The babel-based transform is slower for first compile (~120 s in this project on Apple Silicon) but resolves the dispatcher issue cleanly. Subsequent runs are <2 s.

**Standing rule (added to learnings.md as part of this session):** for any new React 19 project that introduces Vitest, start at `@vitejs/plugin-react@5` until v6 stabilizes its React 19 handling. Verify with a sanity test that calls `useState` inside `renderHook` before building out the suite.

### shadcn init overwrote Pulse signature tokens (F1.1)

**Symptom:** `npx shadcn@latest init` replaced `app/globals.css`'s `--accent: #F07856` (Pulse signature hot orange) with a light gray, replaced `--font-sans: var(--font-geist)` with `var(--font-sans)`, and replaced `lib/utils.ts`'s Pulse helpers (`computeZoneRadius`, `getSeverityColor`, etc.) with a minimal `cn` helper.

**Resolution:** backup-and-merge. Backed up `app/globals.css` before `init`, restored after, then appended a shadcn compatibility layer mapping `--background` / `--primary` / `--muted` / `--border` / `--ring` / etc. onto the existing Pulse palette. Restored `lib/utils.ts` from `git show HEAD:` and upgraded `cn` to use `twMerge` (the one improvement shadcn brought worth keeping).

**Standing rule:** before running `shadcn init` on any existing codebase, snapshot `app/globals.css` AND `lib/utils.ts` (the two files shadcn unconditionally overwrites). After init, diff and selectively merge.

### Two-React-copies failure modes are subtle and common

This is the second time in this build that React module duplication caused silent dispatcher failures (once in shadcn init's lib/utils replacement and once in Vitest's plugin-react@6). Both surfaced as `useState is null` and required identifying that the React resolving for one component is a different module instance than the React that mounts it. The diagnostic pattern: when `useState` throws null, suspect duplicate React modules before suspecting your code.

---

## Phase 10 · Build phase chronicle (live)

---

## Standing rules that emerged

The design phase surfaced 17+ new standing rules, committed to [pulse/learnings.md](../learnings.md):

### Session 2026-05-29 entry 1 (Hover-arrow + blank-mockup)
- **Hover-arrow + text overlap prevention** on clickable list cards: reserve `padding-right: 32-36px` on the card so wrap-able title text never reaches the arrow zone.
- **Realistic mock content in every mockup** — empty boxes labeled only with headers signal "unfinished."
- **First-visit tutorial overlay** confirmed as standard product affordance.

### Session 2026-05-29 entry 2 (DOM-anchored overlays)
- **Overlays must be DOM-anchored to the target element**, never hand-positioned with absolute pixel coordinates.
- Static mockups: wrap target + overlay in a `position:relative` parent. Spotlight uses `inset:-Xpx` for tracing.
- Production React: refs + `getBoundingClientRect()` + `ResizeObserver` + `@floating-ui/react`.

### Session 2026-05-29 entry 3 (15 design-thinking rules)
1. Define the 3-second JTBD before any UI
2. Show the answer first, let the user explore second
3. Every navigable label carries severity signal
4. Layered / multi-mode views must be categorically distinct
5. "Coming soon" toasts are not acceptable for portfolio-grade products
6. Keyboard shortcuts are a power-tool signal
7. Mobile must be a deliberate decision
8. Honest interactivity: never look interactive if you're not
9. First-visit guided tour is a standard product affordance
10. Disconnect routes break user trust
11. Mockup-driven design review catches UI bugs prose misses
12. Realistic mock content in every mockup
13. Expect 3-4 mockup iterations per surface
14. Anti-pattern: hardcoded pixel coordinates for any element that should track another
15. Hover-arrow on clickable list cards: reserve right padding

---

## Process artifacts index

All preserved at [docs/process-assets/](process-assets/):

| File | Phase | What it captured |
|---|---|---|
| `00-spine-comparison.html` | Foundation forks | 3 case-study spine options (A 3-loop / B 4-loop / C iframe) |
| `00-hero-comparison.html` | Foundation forks | 3 hero strategy options (ai-fly / Living Observatory / V1→V2 morph) |
| `00-loop1-resolution.html` | Foundation forks | Loop 1 collision resolution (X widen-hero vs Y narrow-hero) |
| `01-section-a-home-v1.html` | Section A v1 | Initial home design (had 3 bugs) |
| `02-section-a-home-v2.html` | Section A v2 | After first redline (still had tour-placement issue) |
| `03-section-a-home-v3.html` | Section A v3 | Tour moved to overlay (had coordinate bug) |
| `04-section-a-home-v4-FINAL.html` | Section A v4 | DOM-anchored tour overlay — final |
| `05-section-b-generate-fix.html` | Section B | Generate Fix 4-frame storyboard — final |
| `06-section-c-mobile-scan-drawers.html` | Section C | Mobile lite + scan + drawer fixes — final |

The Portfolio Process tab can pick any subset of these to illustrate the journey. The v1 → v2 → v3 → v4 sequence on Section A is the most compelling story (the iteration of a single surface through reviewer redlines into a clean final).

---

## Coming updates

This document will be updated after each remaining phase:
- After Section D approval — append Phase 6 detail
- After design spec doc lands — append Phase 7
- During implementation — append a Phase 8 with per-week progress and revision notes
- At deploy — append final reflections

The Process tab on the portfolio uses the snapshot of this doc at deploy time.

---

*Living document. Updated 2026-05-29 (Section C lock). Next update: after Section D approval.*
