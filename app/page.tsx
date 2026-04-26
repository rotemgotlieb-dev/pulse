"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Activity, Layers, FileText, ArrowRight, Plug } from "lucide-react";
import issuesData from "@/data/issues.json";
import { cubicBezierEase, getSeverityColor, type Severity } from "@/lib/utils";
import { CanvasStage } from "@/components/canvas/CanvasStage";
import { LayerToggle, type HeatmapLayerId } from "@/components/canvas/LayerToggle";
import { Scrubber } from "@/components/scrubber/Scrubber";
import { AIChase } from "@/components/ai/AIChase";
import { Toast } from "@/components/ui/Toast";
import { CompareView } from "@/components/compare/CompareView";
import { ComponentsDrawer } from "@/components/drawers/ComponentsDrawer";
import { WeeklyBriefDrawer } from "@/components/drawers/WeeklyBriefDrawer";
import { CHIP_MAP, FREE_TEXT_FALLBACK } from "@/components/ai/chipMap";

type Issue = {
  id: string;
  title: string;
  severity: Severity;
  page: string;
  component: string;
  affectedUsers: number;
  position: { x: number; y: number };
  peakDayOffset: number;
};

const PAGES = [
  "Task Board",
  "Onboarding",
  "Settings",
  "Dashboard",
  "Project View",
] as const;
type Page = (typeof PAGES)[number];

const PROMPT_CHIPS = [
  "Worst issue right now",
  "What degraded this week?",
  "Show me the fix for the date picker",
] as const;

// Same easing the AI fly uses — keeps the scrubber jump and the dot motion
// "in the same hand."
const SCRUB_EASE = cubicBezierEase(0.32, 0.72, 0, 1);
const SCRUB_DURATION_MS = 400;
const CANVAS_INSET = 32; // matches CanvasStage's TaskBoardSubstrate inset

function formatUsers(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toString();
}

export default function Home() {
  const [activePage, setActivePage] = useState<Page>("Task Board");
  // Time scrubber state — hours ago. 0 = now, 168 = 7 days ago.
  const [currentTime, setCurrentTime] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [openZoneId, setOpenZoneId] = useState<string | null>(null);
  const [aiFly, setAiFly] = useState<{
    issueId: string;
    fromRect: DOMRect;
    toRect: DOMRect;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // Issue ids whose substrate + heatmap should render in the fixed
  // (post-morph) state. Phase 9 ships morphs for ISS-001/002/010/011.
  const [fixedIssues, setFixedIssues] = useState<string[]>([]);
  const FIX_SUPPORTED = new Set(["ISS-001", "ISS-002", "ISS-010", "ISS-011"]);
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
  const [openDrawer, setOpenDrawer] = useState<"components" | "brief" | null>(null);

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

  const onChipSelect = useCallback(
    (label: string, el: HTMLButtonElement) => {
      const action = CHIP_MAP[label];
      if (!action) return;
      if (action.kind === "toast") {
        setToast(action.message);
        return;
      }
      // fly action
      if (aiFly) return; // guard against re-entry
      const issue = (issuesData as Issue[]).find((i) => i.id === action.issueId);
      if (!issue) return;
      // Close any currently-open card so the AI sequence reads as a fresh
      // arrival rather than a swap.
      setOpenZoneId(null);
      // Scrubber jumps to the issue's peak day; runs in parallel with the
      // AI dot's fade-in + idle phases.
      const peakHoursAgo = (6 - issue.peakDayOffset) * 24 + 12;
      animateScrubberTo(peakHoursAgo);
      const fromRect = el.getBoundingClientRect();
      const toRect = getZoneScreenRect(action.issueId);
      if (!toRect) return;
      setAiFly({ issueId: action.issueId, fromRect, toRect });
    },
    [aiFly, animateScrubberTo, getZoneScreenRect],
  );

  const onFlyComplete = useCallback(() => {
    setAiFly((prev) => {
      if (prev) setOpenZoneId(prev.issueId);
      return null;
    });
  }, []);

  const onPromptSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setToast(FREE_TEXT_FALLBACK.message);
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

  /** Phase 9 — secondary "Apply fix here" CTA. Triggers the in-place morph
   *  on the home canvas. For issues without a built morph, surfaces a
   *  coming-soon toast (the affordance still renders on every broken card
   *  so the pattern reads as universal). */
  const onApplyFix = useCallback((id: string) => {
    if (!FIX_SUPPORTED.has(id)) {
      setToast(
        "Inline fix preview available for SubmitButton, KanbanColumn, ToggleSwitch, and WidgetGrid — coming soon for this issue.",
      );
      return;
    }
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

  /** Phase 7c — Compare side-by-side. Only ISS-002 ships fix data, so other
   *  issues fall back to a coming-soon toast (the affordance still surfaces
   *  on every card so the pattern reads as universal). */
  const onCompare = useCallback((id: string) => {
    if (!FIX_SUPPORTED.has(id)) {
      setToast(
        "Side-by-side compare available for KanbanColumn, SubmitButton, ToggleSwitch, and WidgetGrid — coming soon for this issue.",
      );
      return;
    }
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
      const peakHoursAgo = (6 - issue.peakDayOffset) * 24 + 12;
      animateScrubberTo(peakHoursAgo);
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

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      <LeftRail openDrawer={openDrawer} onOpenDrawer={setOpenDrawer} />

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
          <PromptBar
            onChipSelect={onChipSelect}
            onSubmit={onPromptSubmit}
          />

          {/* Connect-your-design-system row — sits above the page tabs as
              its own right-aligned row. Tried squeezing it onto the tabs
              row alongside the layer toggle but at 1440 px the trio
              wraps and the layer toggle ends up beneath the tabs, which
              breaks the established Phase 7 visual rhythm. Its own row
              also gives the "this is a tool meant to connect to real
              systems" signal more visual weight. */}
          <div className="mt-10 flex justify-end">
            <ConnectPill
              onClick={() =>
                setToast(
                  "Pulse will sync with your Figma library and production codebase. Coming soon.",
                )
              }
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <PageTabs active={activePage} onChange={setActivePage} />
            <LayerToggle value={layer} onChange={setLayer} />
          </div>

          <div className="mt-6 side-grid">
            <div>
              <Canvas
                canvasRef={canvasRef}
                activePage={activePage}
                currentTime={currentTime}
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
              <Scrubber
                value={currentTime}
                onChange={setCurrentTime}
                onDragStart={onScrubStart}
                onDragEnd={onScrubEnd}
              />
            </div>

            <FrictionPanel activePage={activePage} issues={topFriction} />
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

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/* ─────────────────────────────────────────────────────────────────────── */

function LeftRail({
  openDrawer,
  onOpenDrawer,
}: {
  openDrawer: "components" | "brief" | null;
  onOpenDrawer: (id: "components" | "brief" | null) => void;
}) {
  // The home canvas is "Dashboard" (Activity icon). Layers + FileText
  // toggle drawers; the icon glows with a small accent indicator dot
  // top-right while its drawer is open.
  const items: Array<{
    Icon: typeof Activity;
    label: string;
    active: boolean;
    drawerId: "components" | "brief" | null;
  }> = [
    { Icon: Activity, label: "Dashboard",  active: true,  drawerId: null },
    { Icon: Layers,   label: "Components", active: false, drawerId: "components" },
    { Icon: FileText, label: "Brief",      active: false, drawerId: "brief" },
  ];
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <aside
      className="shrink-0 border-r flex flex-col items-center"
      style={{
        width: "var(--rail-width)",
        borderColor: "var(--warm-gray-50)",
        background: "var(--paper)",
      }}
    >
      <div
        className="pt-6 pb-8 leading-none"
        style={{
          fontFamily: "var(--font-mono-display)",
          fontSize: 17,
          fontWeight: 600,
          letterSpacing: "-0.02em",
          color: "var(--ink)",
        }}
      >
        Pulse
      </div>
      <nav className="flex flex-col gap-2 mt-2">
        {items.map(({ Icon, label, active, drawerId }) => {
          const drawerOpen = drawerId !== null && openDrawer === drawerId;
          // Click target: drawer-bound items toggle their drawer; the
          // active "Dashboard" item is presentational (we're already on
          // the canvas) but kept clickable to close any open drawer.
          const onClick = () => {
            if (drawerId) {
              onOpenDrawer(openDrawer === drawerId ? null : drawerId);
            } else {
              onOpenDrawer(null);
            }
          };
          return (
            <div
              key={label}
              style={{ position: "relative" }}
              onMouseEnter={() => setHovered(label)}
              onMouseLeave={() => setHovered((h) => (h === label ? null : h))}
              onFocus={() => setHovered(label)}
              onBlur={() => setHovered((h) => (h === label ? null : h))}
            >
              <button
                type="button"
                aria-label={label}
                aria-pressed={drawerOpen}
                onClick={onClick}
                className="relative grid place-items-center transition-colors"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background:
                    active || drawerOpen ? "var(--cream)" : "transparent",
                  color:
                    active || drawerOpen ? "var(--ink)" : "var(--graphite)",
                  transitionDuration: "var(--dur-micro)",
                  transitionTimingFunction: "var(--ease-base)",
                  cursor: "pointer",
                  border: 0,
                }}
                onMouseEnter={(e) => {
                  if (!(active || drawerOpen)) e.currentTarget.style.color = "var(--ink)";
                }}
                onMouseLeave={(e) => {
                  if (!(active || drawerOpen)) e.currentTarget.style.color = "var(--graphite)";
                }}
              >
                <Icon size={18} strokeWidth={1.6} />
                {drawerOpen && (
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      top: 6,
                      right: 6,
                      width: 4,
                      height: 4,
                      borderRadius: 999,
                      background: "var(--accent)",
                    }}
                  />
                )}
              </button>
              <span
                role="tooltip"
                aria-hidden={hovered !== label}
                style={{
                  position: "absolute",
                  left: "calc(100% + 6px)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "var(--ink)",
                  color: "var(--paper)",
                  fontFamily: "var(--font-mono-display)",
                  fontSize: 11,
                  letterSpacing: "0.02em",
                  padding: "4px 8px",
                  borderRadius: 6,
                  whiteSpace: "nowrap",
                  boxShadow: "var(--shadow-card)",
                  opacity: hovered === label ? 1 : 0,
                  transition: "opacity 200ms var(--ease-base)",
                  pointerEvents: "none",
                  zIndex: 60,
                }}
              >
                {label}
              </span>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function PromptBar({
  onChipSelect,
  onSubmit,
}: {
  onChipSelect: (label: string, el: HTMLButtonElement) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  const [value, setValue] = useState("");
  const hasContent = value.trim().length > 0;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    onSubmit(e);
    setValue("");
  };

  return (
    <section>
      <div
        style={{
          background: "var(--cream)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 14,
          padding: 16,
        }}
      >
        <form onSubmit={handleSubmit}>
          <label
            htmlFor="ask-pulse-input"
            style={{
              display: "block",
              fontFamily: "var(--font-mono-display)",
              fontSize: 11,
              letterSpacing: "0.10em",
              textTransform: "uppercase",
              color: "var(--slate)",
              marginBottom: 6,
            }}
          >
            Ask Pulse
          </label>
          <div className="flex items-center gap-3">
            <input
              id="ask-pulse-input"
              type="text"
              name="q"
              aria-label="Ask Pulse"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Ask about your users — try “what's my worst issue?”"
              className="prompt-input w-full bg-transparent outline-none border-0"
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 18,
                lineHeight: 1.4,
                color: "var(--ink)",
              }}
            />
            <button
              type="submit"
              aria-label="Submit prompt"
              className="prompt-send"
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                border: 0,
                background: "var(--accent)",
                color: "var(--cream)",
                display: "grid",
                placeItems: "center",
                opacity: hasContent ? 1 : 0,
                transform: hasContent ? "scale(1)" : "scale(0.8)",
                pointerEvents: hasContent ? "auto" : "none",
                transition:
                  "opacity 160ms var(--ease-base), transform 160ms var(--ease-base)",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <ArrowRight size={14} strokeWidth={2.4} />
            </button>
          </div>
        </form>

        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px solid var(--warm-gray-50)",
          }}
          className="flex flex-wrap gap-2"
        >
          {PROMPT_CHIPS.map((chip) => (
            <PromptChip
              key={chip}
              label={chip}
              onSelect={(el) => onChipSelect(chip, el)}
            />
          ))}
        </div>
      </div>

      <style jsx>{`
        :global(.prompt-input::placeholder) {
          color: var(--slate);
          opacity: 0.6;
        }
      `}</style>
    </section>
  );
}

function PromptChip({
  label,
  onSelect,
}: {
  label: string;
  onSelect: (el: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => onSelect(e.currentTarget)}
      className="rounded-full"
      style={{
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        color: "var(--graphite)",
        fontFamily: "var(--font-geist), sans-serif",
        fontSize: 13,
        lineHeight: 1,
        padding: "8px 14px",
        boxShadow: "0 1px 2px rgba(40,30,20,0.03)",
        transitionProperty: "transform, box-shadow, color",
        transitionDuration: "var(--dur-micro)",
        transitionTimingFunction: "var(--ease-base)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = "var(--shadow-card)";
        e.currentTarget.style.color = "var(--ink)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 1px 2px rgba(40,30,20,0.03)";
        e.currentTarget.style.color = "var(--graphite)";
      }}
    >
      {label}
    </button>
  );
}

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

/* ─────────────────────────────────────────────────────────────────────── */

function PageTabs({
  active,
  onChange,
}: {
  active: Page;
  onChange: (p: Page) => void;
}) {
  return (
    <nav className="flex flex-wrap gap-1.5" aria-label="Pages">
      {PAGES.map((page) => {
        const isActive = page === active;
        return (
          <button
            key={page}
            type="button"
            onClick={() => onChange(page)}
            className="rounded-full"
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 14,
              fontWeight: 500,
              lineHeight: 1,
              padding: "9px 14px",
              background: isActive ? "var(--ink)" : "transparent",
              color: isActive ? "var(--paper)" : "var(--graphite)",
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.background = "var(--cream)";
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.background = "transparent";
            }}
          >
            {page}
          </button>
        );
      })}
    </nav>
  );
}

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
}: {
  activePage: Page;
  issues: Issue[];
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
        Top 3 — {activePage} — Last 7 days
      </p>

      <ul className="mt-5 flex flex-col gap-3">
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
          <FrictionCard key={issue.id} issue={issue} />
        ))}
      </ul>
    </aside>
  );
}

function FrictionCard({ issue }: { issue: Issue }) {
  return (
    <li
      style={{
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-50)",
        borderRadius: "var(--radius-md)",
        padding: 16,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: getSeverityColor(issue.severity),
            display: "inline-block",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 12,
            color: "var(--graphite)",
          }}
        >
          {issue.component}
        </span>
      </div>

      <p
        className="mt-2"
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 14,
          lineHeight: 1.4,
          color: "var(--ink)",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {issue.title}
      </p>

      <p
        className="mt-3"
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          color: "var(--slate)",
          letterSpacing: "0.02em",
        }}
      >
        {formatUsers(issue.affectedUsers)} users affected
      </p>
    </li>
  );
}
