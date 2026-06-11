"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Plug } from "lucide-react";
import { useSearchParams } from "next/navigation";
import issuesData from "@/data/issues.json";
import { cubicBezierEase } from "@/lib/utils";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { PAGES, type Page } from "@/lib/pages";
import { CanvasStage } from "@/components/canvas/CanvasStage";
import { LayerToggle, type HeatmapLayerId } from "@/components/canvas/LayerToggle";
import { PageTabs } from "@/components/home/PageTabs";
import { getPagesSortedBySeverity, getWeeklyChanges } from "@/lib/selectors";
import { HeroScrubber } from "@/components/scrubber/HeroScrubber";
import { FixPreviewSlot } from "@/components/scrubber/FixPreviewSlot";
import { ConnectedIssuesPanel } from "@/components/issues/ConnectedIssuesPanel";
import {
  compareEndpoints,
  findActiveShipEvent,
  formatCompareAnnouncement,
  formatCompareLabel,
  getShipEvents,
  peakDayToHoursAgo,
} from "@/lib/scrubberMetrics";
import { useCompareState } from "@/lib/useCompareState";
import {
  COMPARE_WINDOW_HOURS,
  computeCompareDiff,
  countCompareDirections,
} from "@/lib/compareDiff";
import { ComparePanel } from "@/components/compare/ComparePanel";
import { AIChase } from "@/components/ai/AIChase";
import { Toast } from "@/components/ui/Toast";
import { CompareView } from "@/components/compare/CompareView";
import { ComponentsDrawer } from "@/components/drawers/ComponentsDrawer";
import { WeeklyBriefDrawer } from "@/components/drawers/WeeklyBriefDrawer";
import { ConnectDrawer } from "@/components/drawers/ConnectDrawer";
import { LeftRail } from "@/components/layout/LeftRail";
import { TodaysPriority } from "@/components/home/TodaysPriority";
import { PromptBar } from "@/components/home/PromptBar";
import { getTodaysPriority } from "@/lib/topPriority";
import {
  BackToPortfolioChip,
  isFromPortfolio,
} from "@/components/home/BackToPortfolioChip";
import { FrictionCard } from "@/components/home/FrictionCard";
import { WhatChangedPanel } from "@/components/home/WhatChangedPanel";
import {
  useKeyboardShortcuts,
  type LayerNumber,
} from "@/lib/useKeyboardShortcuts";
import { KeyboardHelpOverlay } from "@/components/keyboard/KeyboardHelpOverlay";
import { KeyboardHintPill } from "@/components/keyboard/KeyboardHintPill";
import { TourOverlay } from "@/components/tour/TourOverlay";
import { useLastSessionMemory } from "@/lib/useLastSessionMemory";

// Issue type imported from @/lib/selectors (canonical version with optional
// fix.tier + projectedEvidence). Severity type also exported there.
import type { Issue } from "@/lib/selectors";

// PAGES + Page type extracted to lib/pages.ts in F1.4.

// PROMPT_CHIPS removed in F2 (Task 3.2): chip jobs moved to always-visible
// surfaces — worst issue → TodaysPriority strip, what degraded →
// WhatChangedPanel, show-me-the-fix → clickable friction cards.

// Same easing the AI fly uses — keeps the scrubber jump and the dot motion
// "in the same hand."
const SCRUB_EASE = cubicBezierEase(0.32, 0.72, 0, 1);
const SCRUB_DURATION_MS = 400;
const CANVAS_INSET = 32; // matches CanvasStage's TaskBoardSubstrate inset
// Pass 3 — COMPARE_WINDOW_HOURS (a band centered on each playhead, sized
// to the heatmap's visible-bloom envelope) is owned by lib/compareDiff.

export default function HomePage() {
  return (
    <Suspense
      fallback={<div className="min-h-screen bg-paper text-ink" aria-hidden />}
    >
      <Home />
    </Suspense>
  );
}

function Home() {
  // F2: tabs render severity-desc; the worst page is the default active
  // tab (last-session memory may override on mount, lock B6 precedence).
  const [activePage, setActivePage] = useState<Page>(
    () => getPagesSortedBySeverity(issuesData as Issue[])[0].name,
  );
  // Time scrubber state — hours ago. 0 = now, 168 = 7 days ago.
  const [currentTime, setCurrentTime] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);
  // Pass 3 — while compare mode is on, the canvas follows whichever
  // playhead the user moved last (direct-manipulation feedback).
  const [lastMovedThumb, setLastMovedThumb] = useState<"main" | "compare">(
    "main",
  );
  const [openZoneId, setOpenZoneId] = useState<string | null>(null);
  const [aiFly, setAiFly] = useState<{
    issueId: string;
    fromRect: DOMRect;
    toRect: DOMRect;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [inlinePromptHint, setInlinePromptHint] = useState<string | null>(null);
  // Issue ids whose substrate + heatmap should render in the fixed
  // (post-morph) state. Phase 9 ships morphs for ISS-001/002/010/011.
  const [fixedIssues, setFixedIssues] = useState<string[]>([]);
  // FIX_SUPPORTED removed in Chunk 2 Task 2.3+2.4: onApplyFix + onCompare
  // now read issue.fix.tier from data/issues.json (universal — works for
  // any issue with tier 'rich' or 'simple').
  // Active heatmap layer — friction is the Phase 1-6 default. Layer state
  // is global across pages: switching pages preserves the chosen lens.
  const [layer, setLayer] = useState<HeatmapLayerId>("friction");
  // Phase 7c — side-by-side compare. When non-null, the CompareView overlay
  // mounts above the home canvas and the home main fades out + becomes
  // pointer-event-disabled. Layer is locked at the value captured here so
  // the user cannot switch lenses mid-comparison.
  const [compareIssueId, setCompareIssueId] = useState<string | null>(null);
  // Phase 10 — left-rail drawers. Only one drawer can be open at a time.
  // Opening one closes the other; clicking the active rail icon toggles
  // it shut.
  // Phase 12: read `?drawer=components|brief` so /scan can hand off to a
  // specific drawer when a user clicks Components or Brief from the rail
  // while on the Scan surface.
  const searchParams = useSearchParams();
  const initialDrawerParam = searchParams.get("drawer");
  // Back-to-portfolio chip shows only when opened from the case study.
  const fromPortfolio = isFromPortfolio(searchParams);
  const [openDrawer, setOpenDrawer] = useState<"components" | "brief" | null>(
    initialDrawerParam === "components" || initialDrawerParam === "brief"
      ? initialDrawerParam
      : null,
  );

  // Chunk 2: connect-drawer state (replaces "Coming soon" toast on ConnectPill).
  const [connectOpen, setConnectOpen] = useState(false);
  // Chunk 2: keyboard help overlay state. Opens on `?`, KeyboardHintPill click.
  const [helpOpen, setHelpOpen] = useState(false);

  const promptInputRef = useRef<HTMLInputElement | null>(null);
  const { snapshot, update: updateSession } = useLastSessionMemory();

  const canvasRef = useRef<HTMLDivElement>(null);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;
  const scrubAnimRef = useRef<number | null>(null);

  const router = useRouter();

  const reducedMotion = useReducedMotion();

  const topFriction = useMemo<Issue[]>(() => {
    return (issuesData as Issue[])
      .filter((i) => i.page === activePage)
      .slice(0, 3);
  }, [activePage]);

  // F2: the single highest-priority open issue, computed once (static
  // dataset). Null renders the quiet empty state.
  const todaysPriority = useMemo(
    () => getTodaysPriority(issuesData as Issue[]),
    [],
  );

  // F2: per-page severity summaries, sorted once on first paint (lock B6:
  // the visual order never re-sorts at runtime).
  const pageSummaries = useMemo(
    () => getPagesSortedBySeverity(issuesData as Issue[]),
    [],
  );

  // F2: weekly regressions/wins for the WhatChangedPanel (top 4 per
  // column rendered; the Brief drawer remains the canonical full list).
  const weeklyChanges = useMemo(
    () => getWeeklyChanges(issuesData as Issue[]),
    [],
  );

  const onScrubStart = useCallback(() => {
    // Manual user drag should cancel any in-flight scrubber animation.
    if (scrubAnimRef.current) {
      cancelAnimationFrame(scrubAnimRef.current);
      scrubAnimRef.current = null;
    }
    setIsScrubbing(true);
  }, []);
  const onScrubEnd = useCallback(() => setIsScrubbing(false), []);

  /** Translate a Task Board issue's percentage-based position into a screen
   *  rect so the AI fly target lines up with the painted heat zone. */
  const getZoneScreenRect = useCallback((issueId: string): DOMRect | null => {
    const issue = (issuesData as Issue[]).find((i) => i.id === issueId);
    const card = canvasRef.current;
    if (!issue || !card) return null;
    const cr = card.getBoundingClientRect();
    const heatW = cr.width - 2 * CANVAS_INSET;
    const heatH = cr.height - 2 * CANVAS_INSET;
    const cx = cr.left + CANVAS_INSET + (issue.position.x / 100) * heatW;
    const cy = cr.top + CANVAS_INSET + (issue.position.y / 100) * heatH;
    return new DOMRect(cx - 4, cy - 4, 8, 8);
  }, []);

  /** Animate currentTime → target over 400 ms with the contract's ease.
   *  Sets isScrubbing so the heatmap snaps to the eased value rather than
   *  double-easing on top of the rAF tick. */
  const animateScrubberTo = useCallback(
    (target: number) => {
      if (scrubAnimRef.current) cancelAnimationFrame(scrubAnimRef.current);
      setLastMovedThumb("main");
      if (reducedMotion) {
        setCurrentTime(target);
        return;
      }
      const startVal = currentTimeRef.current;
      const startMs = performance.now();
      setIsScrubbing(true);
      const tick = (now: number) => {
        const t = Math.min(1, (now - startMs) / SCRUB_DURATION_MS);
        const eased = SCRUB_EASE(t);
        setCurrentTime(startVal + (target - startVal) * eased);
        if (t < 1) {
          scrubAnimRef.current = requestAnimationFrame(tick);
        } else {
          setIsScrubbing(false);
          scrubAnimRef.current = null;
        }
      };
      scrubAnimRef.current = requestAnimationFrame(tick);
    },
    [reducedMotion],
  );

  useEffect(() => () => {
    if (scrubAnimRef.current) cancelAnimationFrame(scrubAnimRef.current);
  }, []);

  // ─── Pass 3: compare mode ────────────────────────────────────────────────
  // Two playheads on the scrubber; the side panel becomes a unified diff.
  // cancelRestore receives animateScrubberTo so Esc rewinds the main thumb
  // with the same 400ms ease every other scrubber jump uses.
  const compare = useCompareState({
    currentTime,
    setCurrentTime: animateScrubberTo,
  });
  // aria-live messages for compare mode. Set on enter/exit transitions
  // only, never per drag frame (a polite region that updates 60 times a
  // second is worse than none).
  const [compareAnnouncement, setCompareAnnouncement] = useState("");

  const onMainThumbChange = useCallback((h: number) => {
    setLastMovedThumb("main");
    setCurrentTime(h);
  }, []);

  const onCompareThumbChange = useCallback(
    (h: number) => {
      setLastMovedThumb("compare");
      compare.move(h);
    },
    [compare.move],
  );

  const onExitCompare = useCallback(() => {
    setLastMovedThumb("main");
    compare.exitKeep();
  }, [compare.exitKeep]);

  const onCancelCompare = useCallback(() => {
    setLastMovedThumb("main");
    compare.cancelRestore();
  }, [compare.cancelRestore]);

  // Page-scoped diff between the two playhead windows. Recomputes during
  // drags; the dataset is small (17 issues) so per-frame cost is trivial.
  const compareRows = useMemo(() => {
    if (compare.compareTime === null) return [];
    const { olderHoursAgo, newerHoursAgo } = compareEndpoints(
      currentTime,
      compare.compareTime,
    );
    return computeCompareDiff(
      (issuesData as Issue[]).filter((i) => i.page === activePage),
      newerHoursAgo,
      olderHoursAgo,
      COMPARE_WINDOW_HOURS,
    );
  }, [compare.compareTime, currentTime, activePage]);

  const compareLabel =
    compare.compareTime !== null
      ? (() => {
          const ep = compareEndpoints(currentTime, compare.compareTime);
          return formatCompareLabel(ep.olderHoursAgo, ep.newerHoursAgo);
        })()
      : "";

  // Announce compare entry/exit through the polite live region. The ref
  // guard limits announcements to actual mode transitions.
  const prevComparingRef = useRef(false);
  useEffect(() => {
    if (compare.isComparing && !prevComparingRef.current) {
      const counts = countCompareDirections(compareRows);
      const changed = counts.appeared + counts.resolved;
      const ep = compareEndpoints(currentTime, compare.compareTime ?? 0);
      setCompareAnnouncement(
        formatCompareAnnouncement(ep.olderHoursAgo, ep.newerHoursAgo, changed),
      );
    } else if (!compare.isComparing && prevComparingRef.current) {
      setCompareAnnouncement("Compare mode off.");
    }
    prevComparingRef.current = compare.isComparing;
  }, [compare.isComparing, compare.compareTime, compareRows, currentTime]);

  // What the canvas + fix slot render. While compare mode is on, the last
  // thumb the user touched drives the heatmap.
  const canvasTime =
    compare.isComparing &&
    lastMovedThumb === "compare" &&
    compare.compareTime !== null
      ? compare.compareTime
      : currentTime;

  /** Friction-card activation (F2 Task 3.6) — fires the AI flight from
   *  the clicked card to the issue's zone, scrubbing to its peak. Same
   *  choreography the prompt chips used before F2 removed them; the
   *  cards are page-scoped so no page switch is needed. */
  const onFrictionActivate = useCallback(
    (issue: Issue, el: HTMLButtonElement) => {
      if (aiFly) return; // guard against re-entry
      // Close any currently-open card so the AI sequence reads as a fresh
      // arrival rather than a swap.
      setOpenZoneId(null);
      animateScrubberTo(peakDayToHoursAgo(issue.peakDayOffset));
      const fromRect = el.getBoundingClientRect();
      const toRect = getZoneScreenRect(issue.id);
      if (!toRect) return;
      setAiFly({ issueId: issue.id, fromRect, toRect });
    },
    [aiFly, animateScrubberTo, getZoneScreenRect],
  );

  const onFlyComplete = useCallback(() => {
    setAiFly((prev) => {
      if (prev) setOpenZoneId(prev.issueId);
      return null;
    });
    // The flight was triggered by an activation (friction card); move
    // focus into the diagnosis dialog once it mounts so keyboard and
    // screen-reader users land on the result instead of staying on the
    // card with no feedback.
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>('[role="dialog"][data-diagnosis-card]')
        ?.focus();
    });
  }, []);

  /** Free-text prompt Enter handler. Per spec lock #1 honest-interactivity:
   *  no auto-routing, no toast. Shows an inline hint below the input that
   *  auto-fades after 4 seconds. */
  const promptHintTimerRef = useRef<number | null>(null);
  const onPromptSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.querySelector<HTMLInputElement>("input[name='q']");
    const value = input?.value.trim() ?? "";
    if (value.length < 3) return;
    setInlinePromptHint(
      "Pulse answers via the priority strip, friction zones, and what-changed panel. Click any of them to drill in.",
    );
    // Reset the 4s timer on re-submit so a stale timeout can't hide a
    // freshly shown hint early.
    if (promptHintTimerRef.current)
      window.clearTimeout(promptHintTimerRef.current);
    promptHintTimerRef.current = window.setTimeout(
      () => setInlinePromptHint(null),
      4000,
    );
  }, []);

  /** "Show me the fix" CTA. Phase 8a — routes to the deep-dive page where
   *  recommendations + reasoning live. The in-card morph (which previously
   *  fired on this CTA for ISS-002) will return in Phase 8b as a Generate
   *  Fix panel anchored on the deep-dive page. The fixedIssues state + revert
   *  flow remain wired so Compare-view and any future re-entry path keep
   *  working without further changes. */
  const onShowFix = useCallback(
    (id: string) => {
      router.push(`/issues/${id}`);
    },
    [router],
  );

  /** "Apply fix here" CTA. Universal handler per F1 spec § Universal Apply
   *  Fix: reads issue.fix.tier (rich or simple both trigger the in-place
   *  morph via the shared fixedIssues mechanic; tier-simple issues
   *  additionally cross-fade the card to projectedEvidence inside
   *  DiagnosisCard). Previous Coming Soon toast removed per spec lock B8.
   */
  const onApplyFix = useCallback((id: string) => {
    const issue = (issuesData as Issue[]).find((i) => i.id === id);
    if (!issue?.fix?.tier || issue.fix.tier === "none") return;
    setFixedIssues((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const onRevert = useCallback((id: string) => {
    setFixedIssues((prev) => prev.filter((x) => x !== id));
  }, []);

  const onViewDetails = useCallback(
    (id: string) => {
      router.push(`/issues/${id}`);
    },
    [router],
  );

  /** "Compare side-by-side" CTA. Universal handler per F1 spec § Universal
   *  Compare: rich-tier opens existing CompareView with built morph data;
   *  simple-tier opens CompareView with identical substrates and the RIGHT
   *  pane cooled via fixedIssues + projectedEvidence (handled inside
   *  CompareView). Previous Coming Soon toast removed per spec lock B8.
   */
  const onCompare = useCallback((id: string) => {
    const issue = (issuesData as Issue[]).find((i) => i.id === id);
    if (!issue?.fix?.tier || issue.fix.tier === "none") return;
    setCompareIssueId(id);
  }, []);

  /** Closing compare returns the user to the canvas with the diagnosis card
   *  still open at the same zone. The card's hover-close timer can fire
   *  during compare (the cursor leaves the zone to click Compare; while
   *  pointer-events on the home main are disabled the close timer is not
   *  intercepted by the cursor re-entering the card), so we re-pin the open
   *  zone to the compared issue here. */
  const onCompareClose = useCallback(() => {
    setCompareIssueId((id) => {
      if (id) setOpenZoneId(id);
      return null;
    });
  }, []);

  /** Phase 7b: clicking a related-issue chip closes the current card and
   *  opens the related issue's card at its hot zone. If the peak day differs
   *  the scrubber animates to the new peak so the heatmap reflects the
   *  matching narrative — same handoff feel as the AI fly, just without the
   *  cursor flight. Cross-page jumps are filtered upstream in CanvasStage,
   *  so the related issue is guaranteed to be on the active page. */
  const onRelatedClick = useCallback(
    (id: string) => {
      const issue = (issuesData as Issue[]).find((i) => i.id === id);
      if (!issue) return;
      // Close immediately, then open the new one. The card's leader line
      // retracts on close and redraws to the new zone — the existing
      // 100 ms left/top transition on the wrapper smooths the slide.
      setOpenZoneId(null);
      animateScrubberTo(peakDayToHoursAgo(issue.peakDayOffset));
      // Defer the open by one frame so the close-then-open doesn't collapse
      // into a no-op when React batches state updates.
      requestAnimationFrame(() => setOpenZoneId(id));
    },
    [animateScrubberTo],
  );

  // Compare mounted? Home main fades out + ignores pointer events. We keep
  // the home tree mounted so closing returns the user to the same scrubber
  // position with the diagnosis card still open at its zone.
  const compareOpen = compareIssueId !== null;

  // ─── Chunk 2 keyboard surface ────────────────────────────────────────────
  // Sorted issues for J/K cursor; same order as the FrictionPanel.
  const allIssuesForActivePage = useMemo<Issue[]>(() => {
    return (issuesData as Issue[]).filter((i) => i.page === activePage);
  }, [activePage]);

  const stepIssue = useCallback(
    (dir: 1 | -1) => {
      if (allIssuesForActivePage.length === 0) return;
      const currentIndex = openZoneId
        ? allIssuesForActivePage.findIndex((i) => i.id === openZoneId)
        : -1;
      const nextIndex =
        currentIndex < 0
          ? 0
          : (currentIndex + dir + allIssuesForActivePage.length) %
            allIssuesForActivePage.length;
      const nextId = allIssuesForActivePage[nextIndex].id;
      setOpenZoneId(nextId);
    },
    [allIssuesForActivePage, openZoneId],
  );

  const LAYERS_BY_NUMBER: Record<LayerNumber, HeatmapLayerId> = useMemo(
    () => ({
      1: "friction",
      2: "rageClicks",
      3: "deadClicks",
      4: "attention",
    }),
    [],
  );

  useKeyboardShortcuts({
    onFocusPrompt: () => promptInputRef.current?.focus(),
    onNextIssue: () => stepIssue(1),
    onPrevIssue: () => stepIssue(-1),
    onEscape: () => {
      if (helpOpen) setHelpOpen(false);
      else if (connectOpen) setConnectOpen(false);
      else if (compareOpen) onCompareClose();
      else if (openDrawer) setOpenDrawer(null);
      else if (openZoneId) setOpenZoneId(null);
      // Pass 3: time-compare unwinds LAST — a diagnosis card opened from
      // the diff list is more recent than the compare mode that spawned
      // it, so the card closes first. (Esc with focus on a scrubber thumb
      // is handled inside HeroScrubber and stops propagation.)
      else if (compare.isComparing) onCancelCompare();
    },
    onSelectLayer: (n) => setLayer(LAYERS_BY_NUMBER[n]),
    onShowHelp: () => setHelpOpen(true),
  });

  // ─── Persist last-session memory whenever a tracked surface changes ──
  useEffect(() => {
    updateSession({
      layer,
      activePage,
      selectedIssueId: openZoneId,
      openDrawer,
    });
  }, [layer, activePage, openZoneId, openDrawer, updateSession]);

  // ─── Restore layer + drawer once on mount (only if not already set by
  //     deep-link / search-param). Issue id isn't restored because peakDay
  //     scrubber jumps could surprise a returning user. ──────────────────
  const didRestoreRef = useRef(false);
  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;
    if (snapshot.layer && snapshot.layer !== layer) {
      setLayer(snapshot.layer);
    }
    // activePage: explicit last-session memory beats the severity default
    // (lock B6 precedence). Validate against the canonical PAGES list.
    if (
      snapshot.activePage &&
      (PAGES as readonly string[]).includes(snapshot.activePage)
    ) {
      setActivePage(snapshot.activePage as Page);
    }
    // openDrawer was set from search params, only restore if no search-param hint.
    if (!initialDrawerParam && snapshot.openDrawer) {
      setOpenDrawer(snapshot.openDrawer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      <LeftRail
        activeRoute="dashboard"
        openDrawer={openDrawer}
        onOpenDrawer={setOpenDrawer}
      />

      <main
        className="flex-1 min-w-0"
        style={{
          opacity: compareOpen ? 0 : 1,
          pointerEvents: compareOpen ? "none" : "auto",
          transition: reducedMotion
            ? "none"
            : "opacity 180ms var(--ease-base)",
        }}
        aria-hidden={compareOpen}
      >
        <div
          className="mx-auto px-12 lg:px-16 py-10 xl:py-14"
          style={{ maxWidth: "var(--content-max)" }}
        >
          {/* Back-to-portfolio chip: only when arrived via the case
              study's ?from=portfolio link. */}
          {fromPortfolio && (
            <div style={{ marginBottom: 12 }}>
              <BackToPortfolioChip show />
            </div>
          )}

          {/* Pass 5: Framing tagline. Reframes Pulse as an instrument, not
              a dashboard. Plain text — no accent color (per the Pass 5
              accent audit, the word does the work, not the color). */}
          <h1
            style={{
              margin: 0,
              fontFamily: "var(--font-mono-display, var(--font-mono))",
              fontSize: 13,
              fontWeight: 500,
              letterSpacing: "-0.01em",
              color: "var(--graphite)",
              marginBottom: 14,
            }}
          >
            Pulse <span style={{ color: "var(--slate)" }}>·</span>{" "}
            <span style={{ color: "var(--ink)" }}>a UX instrument</span>
          </h1>
          {/* F2: the answer-first row. First paint = the worst thing to
              fix today, before any exploration affordance. */}
          <TodaysPriority issue={todaysPriority} />

          <div data-tour="prompt">
            <PromptBar
              onSubmit={onPromptSubmit}
              inputRef={promptInputRef}
              inlineHint={inlinePromptHint}
            />
          </div>

          {/* Connect-your-design-system row — sits above the page tabs as
              its own right-aligned row. Tried squeezing it onto the tabs
              row alongside the layer toggle but at 1440 px the trio
              wraps and the layer toggle ends up beneath the tabs, which
              breaks the established Phase 7 visual rhythm. Its own row
              also gives the "this is a tool meant to connect to real
              systems" signal more visual weight. */}
          <div className="mt-10 flex justify-end">
            <ConnectPill onClick={() => setConnectOpen(true)} />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <PageTabs
              summaries={pageSummaries}
              active={activePage}
              onChange={setActivePage}
            />
            <div data-tour="layers">
              <LayerToggle value={layer} onChange={setLayer} />
            </div>
          </div>

          {/* HeroScrubber promoted ABOVE the canvas — instrument-grade
              pattern places the primary control at the top of the work
              area. Pass 1 of the instrument-upgrade plan. */}
          <div className="mt-6" data-tour="scrubber">
            <HeroScrubber
              value={currentTime}
              onChange={onMainThumbChange}
              onDragStart={onScrubStart}
              onDragEnd={onScrubEnd}
              issues={issuesData as Issue[]}
              onShowKeys={() => setHelpOpen(true)}
              compareValue={compare.compareTime}
              onCompareChange={onCompareThumbChange}
              onEnterCompare={compare.enter}
              onExitCompare={onExitCompare}
              onCancelCompare={onCancelCompare}
            />
          </div>

          <div className="mt-6 side-grid">
            <div
              data-tour="canvas"
              id="page-canvas"
              role="tabpanel"
              aria-label={`${activePage} canvas`}
            >
              <Canvas
                canvasRef={canvasRef}
                activePage={activePage}
                currentTime={canvasTime}
                isDragging={isScrubbing}
                openZoneId={openZoneId}
                onOpenZoneChange={setOpenZoneId}
                onShowFix={onShowFix}
                onApplyFix={onApplyFix}
                fixedIssues={fixedIssues}
                onRevert={onRevert}
                onViewDetails={onViewDetails}
                onCompare={onCompare}
                onRelatedClick={onRelatedClick}
                layer={layer}
                reducedMotion={reducedMotion}
              />
            </div>

            <div>
              {/* Pass 3: while compare mode is on, the side column answers
                  "what changed" instead of "what's worst". Clicking a diff
                  row opens that issue's diagnosis card in place — the
                  playheads stay put so the comparison being read doesn't
                  mutate under the click. */}
              {compare.isComparing ? (
                <ComparePanel
                  rows={compareRows}
                  label={compareLabel}
                  activePage={activePage}
                  onRowClick={(id) => setOpenZoneId(id)}
                />
              ) : (
                <FrictionPanel
                  activePage={activePage}
                  issues={topFriction}
                  onActivate={onFrictionActivate}
                />
              )}
              {/* Pass 4: ConnectedIssuesPanel mounts under the friction list
                  when a zone is selected. Ranked list of up to 5 related
                  issues with severity shape + color encoding (WCAG 1.4.1)
                  and a dotted underline on each title (signals "navigable
                  text link"). */}
              <ConnectedIssuesPanel
                selectedIssueId={openZoneId}
                issues={issuesData as Issue[]}
              />
            </div>
          </div>

          {/* Pass 2: Fix-preview slot — completes the scrub → ship →
              outcome loop. Lights up when the scrubber thumb passes
              over a ship-event marker; reads the diff snippet from
              data/fix-previews.json deterministically. */}
          <FixPreviewSlot
            activeEvent={findActiveShipEvent(canvasTime)}
            fallbackEvent={getShipEvents().at(-1) ?? null}
            onOpenDiff={(id) => router.push(`/issues/${id}`)}
          />

          {/* F2: weekly delta summary — the Director persona's
              "better or worse this week" answered on the page. */}
          <WhatChangedPanel
            regressions={weeklyChanges.regressions}
            wins={weeklyChanges.wins}
          />

          {/* Pass 3: polite announcer for compare mode transitions. Updated
              on enter/exit only, never per drag frame. */}
          <div aria-live="polite" className="sr-only">
            {compareAnnouncement}
          </div>
        </div>
      </main>

      {aiFly && (
        <AIChase
          fromRect={aiFly.fromRect}
          toRect={aiFly.toRect}
          reducedMotion={reducedMotion}
          onComplete={onFlyComplete}
        />
      )}

      {compareIssueId && (
        <CompareView
          issueId={compareIssueId}
          layer={layer}
          currentTime={currentTime}
          onCurrentTimeChange={setCurrentTime}
          onScrubStart={onScrubStart}
          onScrubEnd={onScrubEnd}
          isDragging={isScrubbing}
          onClose={onCompareClose}
          reducedMotion={reducedMotion}
        />
      )}

      <ComponentsDrawer
        open={openDrawer === "components"}
        onClose={() => setOpenDrawer(null)}
        reducedMotion={reducedMotion}
      />

      <WeeklyBriefDrawer
        open={openDrawer === "brief"}
        onClose={() => setOpenDrawer(null)}
        onShareToast={(msg) => setToast(msg)}
        reducedMotion={reducedMotion}
      />

      <ConnectDrawer
        open={connectOpen}
        onClose={() => setConnectOpen(false)}
        reducedMotion={reducedMotion}
        onConnected={(id) =>
          setToast(`Connected to ${id.replace(/-/g, " ")}.`)
        }
      />

      <KeyboardHelpOverlay open={helpOpen} onOpenChange={setHelpOpen} />

      <KeyboardHintPill onClick={() => setHelpOpen(true)} />

      <TourOverlay />

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

// useReducedMotion extracted to lib/useReducedMotion.ts in F1.3 — imported at top of file.

/* PromptBar + PromptChip moved to components/home/PromptBar.tsx in F2
   (Task 3.2); chips removed entirely. */

/* ─────────────────────────────────────────────────────────────────────── */

function ConnectPill({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="connect-pill"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 16px",
        borderRadius: 999,
        background: "var(--ink)",
        color: "var(--paper)",
        border: "1px solid var(--accent)",
        fontFamily: "var(--font-geist), sans-serif",
        fontSize: 13,
        fontWeight: 500,
        lineHeight: 1,
        cursor: "pointer",
        transition: "background 160ms var(--ease-base), border-color 160ms var(--ease-base)",
      }}
    >
      <Plug size={14} strokeWidth={1.8} aria-hidden />
      Connect your design system
      <style jsx>{`
        :global(.connect-pill:hover) {
          background: var(--accent) !important;
          border-color: var(--ink) !important;
        }
        :global(.connect-pill:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
        }
      `}</style>
    </button>
  );
}

/* PageTabs moved to components/home/PageTabs.tsx in F2 (Task 3.3). */

/* ─────────────────────────────────────────────────────────────────────── */

function Canvas({
  canvasRef,
  activePage,
  currentTime,
  isDragging,
  openZoneId,
  onOpenZoneChange,
  onShowFix,
  onApplyFix,
  fixedIssues,
  onRevert,
  onViewDetails,
  onCompare,
  onRelatedClick,
  layer,
  reducedMotion,
}: {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  activePage: Page;
  currentTime: number;
  isDragging: boolean;
  openZoneId: string | null;
  onOpenZoneChange: (id: string | null) => void;
  onShowFix: (id: string) => void;
  onApplyFix: (id: string) => void;
  fixedIssues: string[];
  onRevert: (id: string) => void;
  onViewDetails: (id: string) => void;
  onCompare: (id: string) => void;
  onRelatedClick: (id: string) => void;
  layer: HeatmapLayerId;
  reducedMotion: boolean;
}) {
  const isSubstrate = activePage === "Task Board";
  return (
    <div
      ref={canvasRef}
      className={isSubstrate ? "" : "grid place-items-center"}
      style={{
        position: "relative",
        background: "var(--cream)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-card)",
        aspectRatio: "16 / 10",
        minHeight: 560,
        // overflow:visible (the default) so the diagnosis card may extend
        // into the right grid gap when a centered zone leaves no room for
        // RIGHT/LEFT placement inside the heatmap container. The canvas's
        // own children (heatmap canvas, wireframe SVG) are inset 32 px so
        // they never reach the rounded corner anyway.
      }}
    >
      <CanvasStage
        activePage={activePage}
        currentTime={currentTime}
        isDragging={isDragging}
        openZoneId={openZoneId}
        onOpenZoneChange={onOpenZoneChange}
        onShowFix={onShowFix}
        onApplyFix={onApplyFix}
        fixedIssues={fixedIssues}
        onRevert={onRevert}
        onViewDetails={onViewDetails}
        onCompare={onCompare}
        onRelatedClick={onRelatedClick}
        layer={layer}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function FrictionPanel({
  activePage,
  issues,
  onActivate,
}: {
  activePage: Page;
  issues: Issue[];
  onActivate: (issue: Issue, el: HTMLButtonElement) => void;
}) {
  return (
    <aside className="side-panel">
      <h2
        style={{
          fontFamily: "var(--font-mono-display)",
          fontWeight: 500,
          fontSize: 16,
          letterSpacing: "-0.01em",
          color: "var(--ink)",
        }}
      >
        Friction zones
      </h2>
      <p
        className="mt-1"
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        Top 3 · {activePage} · Last 7 days
      </p>

      <ul className="mt-5 flex flex-col gap-3" data-tour="friction-zones">
        {issues.length === 0 && (
          <li
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              color: "var(--slate)",
            }}
          >
            No friction signals on this page.
          </li>
        )}
        {issues.map((issue) => (
          <li key={issue.id}>
            <FrictionCard issue={issue} onActivate={onActivate} />
          </li>
        ))}
      </ul>
    </aside>
  );
}

// FrictionCard moved to components/home/FrictionCard.tsx in F2 (Task 3.6)
