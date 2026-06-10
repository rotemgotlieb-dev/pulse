"use client";

/**
 * TourOverlay — 4-step first-visit walk-through that introduces Pulse's
 * core surfaces.
 *
 * Design language (researched, Raycast-adjacent):
 *  - Warm-ink scrim that dims the rest of the UI (light: 42% alpha,
 *    dark: 62% alpha, set via the --tour-scrim CSS var).
 *  - SVG <mask> punches a rounded-rectangle hole at the active anchor,
 *    with 10px padding + 12px radius. The cutout slides between steps
 *    (animating x/y/width/height/rx in one SVG instead of fade-A then
 *    fade-B) so the eye tracks the spotlight as a single moving frame.
 *  - 1px accent ring sits on top of the cutout with a soft glow
 *    drop-shadow so the highlighted area feels alive even when still.
 *  - Callout positioned next to the cutout via @floating-ui/react
 *    (autoUpdate keeps it pinned across viewport reflows).
 *  - Progress arc replaces the text "1 of 4" pager — same information,
 *    quieter visual.
 *  - Homegrown focus trap (no library): captures focus on open, cycles
 *    Tab/Shift+Tab inside the callout, restores focus on close.
 *  - aria-live="polite" announcer reads "Step N of total, <title>" on
 *    each transition for screen reader users.
 *
 * Gating:
 *  - Only triggers when viewport width >= 1280 px.
 *  - Skipped if localStorage.pulse_tour_seen === "1".
 *  - Writes pulse_tour_seen on finish, on skip, on any anchor miss.
 *  - Reduced-motion: cutout snaps between steps instead of sliding;
 *    callout fades only (no translateY); ring drop-shadow disabled.
 */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
} from "@floating-ui/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

const SEEN_KEY = "pulse_tour_seen";
const MIN_VIEWPORT = 1280;
const SPOTLIGHT_PADDING = 10;
const SPOTLIGHT_RADIUS = 12;

type Step = {
  /** data-tour key on the target element. */
  target: string;
  title: string;
  body: string;
  placement: "right" | "bottom" | "left" | "top";
};

/**
 * Pass 5 of the instrument upgrade shrinks the tour from 4 → 3 steps.
 * The Connected-issues panel and Fix-preview slot now self-advertise
 * (they appear when relevant + carry their own affordances), so they
 * don't need dedicated tour steps. Pass 3 swapped the interim prompt
 * step for the compare handle, restoring the plan's original trio:
 * scrubber, compare, layers. The prompt self-advertises (it is a
 * labeled input with example chips).
 */
const STEPS: Step[] = [
  {
    target: "scrubber",
    title: "The instrument",
    body: "Drag the scrubber to scrub time. The heatmap re-pulses on the same canvas so changes stay anchored. Pass markers light up the fix slot below.",
    placement: "bottom",
  },
  {
    target: "compare-handle",
    title: "Compare two moments",
    body: "Drag the + off the playhead to drop a second one. The side panel lists what appeared, what resolved, and what still fires. Esc backs out.",
    placement: "bottom",
  },
  {
    target: "layers",
    title: "Switch what you are listening for",
    body: "Friction, rage clicks, dead clicks, attention. Same anchors, different signal. Press 1 to 4 to flip layers.",
    placement: "left",
  },
];

type Props = {
  /** Force the tour to skip even on first visit. Useful for QA / Storybook. */
  disabled?: boolean;
};

type ViewportSize = { w: number; h: number };

function useViewportSize(): ViewportSize {
  const [size, setSize] = useState<ViewportSize>(() =>
    typeof window === "undefined"
      ? { w: 1440, h: 900 }
      : { w: window.innerWidth, h: window.innerHeight },
  );
  useEffect(() => {
    const onResize = () =>
      setSize({ w: window.innerWidth, h: window.innerHeight });
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return size;
}

export function TourOverlay({ disabled = false }: Props) {
  const [stepIndex, setStepIndex] = useState<number>(-1); // -1 = not started
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Decide whether to start on mount.
  useEffect(() => {
    if (disabled) return;
    if (typeof window === "undefined") return;
    if (window.innerWidth < MIN_VIEWPORT) return;
    try {
      if (localStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      return;
    }
    previousFocusRef.current =
      (document.activeElement as HTMLElement | null) ?? null;
    setStepIndex(0);
  }, [disabled]);

  const finish = useCallback(() => {
    setStepIndex(-1);
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // ignore
    }
    // Restore focus to whatever element had it before the tour mounted.
    const prev = previousFocusRef.current;
    if (prev && document.body.contains(prev)) {
      window.setTimeout(() => prev.focus(), 0);
    }
  }, []);

  const next = useCallback(() => {
    if (stepIndex < 0) return;
    if (stepIndex >= STEPS.length - 1) {
      finish();
      return;
    }
    setStepIndex(stepIndex + 1);
  }, [stepIndex, finish]);

  const prev = useCallback(() => {
    if (stepIndex <= 0) return;
    setStepIndex(stepIndex - 1);
  }, [stepIndex]);

  if (stepIndex < 0) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <TourStep
      key={STEPS[stepIndex].target}
      step={STEPS[stepIndex]}
      stepIndex={stepIndex}
      total={STEPS.length}
      onNext={next}
      onPrev={prev}
      onSkip={finish}
      onMissingAnchor={finish}
    />,
    document.body,
  );
}

function TourStep({
  step,
  stepIndex,
  total,
  onNext,
  onPrev,
  onSkip,
  onMissingAnchor,
}: {
  step: Step;
  stepIndex: number;
  total: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onMissingAnchor: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const viewport = useViewportSize();
  const maskId = useId();
  const titleId = useId();
  const bodyId = useId();

  const floatingRef = useRef<HTMLDivElement | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const anchor = useMemo(() => {
    if (typeof document === "undefined") return null;
    return document.querySelector<HTMLElement>(
      `[data-tour="${CSS.escape(step.target)}"]`,
    );
  }, [step.target]);

  // Position the floating callout next to the spotlight + measure the
  // anchor's rect so the SVG cutout can render against it.
  useLayoutEffect(() => {
    if (!anchor) {
      onMissingAnchor();
      return;
    }
    const floating = floatingRef.current;
    if (!floating) return;

    const reposition = async () => {
      const result = await computePosition(anchor, floating, {
        placement: step.placement,
        middleware: [
          offset(14 + SPOTLIGHT_PADDING),
          flip({ padding: 16 }),
          shift({ padding: 16 }),
        ],
      });
      setCoords({ x: result.x, y: result.y });
      setAnchorRect(anchor.getBoundingClientRect());
    };

    void reposition();
    const cleanup = autoUpdate(anchor, floating, reposition);
    return cleanup;
  }, [anchor, step.placement, onMissingAnchor]);

  // Focus the Next button when the callout settles so keyboard users can
  // hit Enter to advance. The 280 ms wait matches the cutout slide
  // duration, so focus moves only after the spotlight reaches its target.
  useEffect(() => {
    const delay = reducedMotion ? 60 : 280;
    const id = window.setTimeout(() => {
      nextButtonRef.current?.focus();
    }, delay);
    return () => window.clearTimeout(id);
  }, [stepIndex, reducedMotion]);

  // Esc to skip; ←/→ for prev/next (only when focus is inside the callout).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onSkip();
        return;
      }
      const focusInside = floatingRef.current?.contains(
        document.activeElement,
      );
      if (!focusInside) return;
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        onNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        onPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext, onPrev, onSkip]);

  // Homegrown focus trap: when Tab tries to leave the callout, wrap.
  useEffect(() => {
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const container = floatingRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(
        "button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", trap);
    return () => window.removeEventListener("keydown", trap);
  }, []);

  if (!anchor) return null;

  const padding = SPOTLIGHT_PADDING;
  const x = anchorRect ? anchorRect.left - padding : -9999;
  const y = anchorRect ? anchorRect.top - padding : -9999;
  const rw = anchorRect ? anchorRect.width + padding * 2 : 0;
  const rh = anchorRect ? anchorRect.height + padding * 2 : 0;
  const slideTransition = reducedMotion
    ? "none"
    : "x 280ms cubic-bezier(0.22, 1, 0.36, 1), y 280ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1), height 280ms cubic-bezier(0.22, 1, 0.36, 1), rx 280ms cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <>
      {/* SVG mask + scrim + accent ring. pointer-events on the SVG itself
          are none so the cutout area receives clicks naturally; the scrim
          background catches outside clicks via the sibling skip button. */}
      <svg
        aria-hidden
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 80,
          pointerEvents: "none",
          opacity: 1,
          animation: reducedMotion
            ? "none"
            : "tour-fade-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both",
        }}
      >
        <defs>
          <mask id={maskId}>
            <rect width={viewport.w} height={viewport.h} fill="white" />
            <rect
              x={x}
              y={y}
              width={rw}
              height={rh}
              rx={SPOTLIGHT_RADIUS}
              fill="black"
              style={{ transition: slideTransition }}
            />
          </mask>
        </defs>
        <rect
          width={viewport.w}
          height={viewport.h}
          fill="var(--tour-scrim)"
          mask={`url(#${maskId})`}
        />
        {/* 1 px accent ring on top of the cutout. drop-shadow gives it the
            soft warm halo so the spotlight feels alive. */}
        <rect
          x={x}
          y={y}
          width={rw}
          height={rh}
          rx={SPOTLIGHT_RADIUS}
          fill="none"
          stroke="rgba(240, 120, 86, 0.55)"
          strokeWidth={1}
          style={{
            transition: slideTransition,
            filter: reducedMotion
              ? "none"
              : "drop-shadow(0 0 18px rgba(240, 120, 86, 0.28))",
          }}
        />
      </svg>

      {/* Invisible scrim-click catcher: lets the user click anywhere in
          the dimmed area to skip the tour. Stays out of the cutout. */}
      <button
        type="button"
        aria-label="Skip tour"
        onClick={onSkip}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 79,
          background: "transparent",
          border: 0,
          padding: 0,
          cursor: "pointer",
        }}
      />

      {/* Visually-hidden live region announces the step for screen readers. */}
      <div
        aria-live="polite"
        aria-atomic="true"
        style={{
          position: "fixed",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
        }}
      >
        {`Step ${stepIndex + 1} of ${total}, ${step.title}`}
      </div>

      {/* Callout */}
      <div
        ref={floatingRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          transform:
            coords !== null
              ? `translate(${coords.x}px, ${coords.y}px)`
              : "translate(-9999px, -9999px)",
          width: 340,
          background: "var(--paper)",
          color: "var(--ink)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-float)",
          padding: "20px 22px",
          zIndex: 90,
          fontFamily: "var(--font-geist), sans-serif",
          animation: reducedMotion
            ? "tour-fade-in 80ms cubic-bezier(0.22, 1, 0.36, 1) both"
            : "tour-callout-in 220ms cubic-bezier(0.22, 1, 0.36, 1) 60ms both",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
            gap: 12,
          }}
        >
          <ProgressArc current={stepIndex + 1} total={total} />
          <button
            type="button"
            onClick={onSkip}
            style={{
              background: "transparent",
              border: 0,
              color: "var(--slate)",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              cursor: "pointer",
              padding: "4px 6px",
              borderRadius: 6,
              letterSpacing: "0.04em",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = "var(--graphite)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = "var(--slate)";
            }}
          >
            Skip tour
          </button>
        </div>
        <h3
          id={titleId}
          style={{
            margin: "2px 0 6px",
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--ink)",
          }}
        >
          {step.title}
        </h3>
        <p
          id={bodyId}
          style={{
            margin: 0,
            fontSize: 13,
            lineHeight: 1.55,
            color: "var(--graphite)",
          }}
        >
          {renderBody(step.body)}
        </p>
        <div
          style={{
            marginTop: 16,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <button
            type="button"
            onClick={onPrev}
            disabled={stepIndex === 0}
            style={{
              background: "transparent",
              border: 0,
              color:
                stepIndex === 0 ? "var(--warm-gray-100)" : "var(--graphite)",
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              cursor: stepIndex === 0 ? "default" : "pointer",
              padding: "6px 10px",
              borderRadius: 6,
            }}
          >
            Back
          </button>
          <button
            ref={nextButtonRef}
            type="button"
            onClick={onNext}
            style={{
              background: "var(--accent)",
              color: "var(--cream)",
              border: 0,
              borderRadius: 999,
              padding: "9px 18px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "var(--font-geist), sans-serif",
              boxShadow: "0 1px 0 rgba(184, 68, 42, 0.30)",
            }}
          >
            {stepIndex === total - 1 ? "Got it" : "Next"}
          </button>
        </div>
      </div>

      <style jsx global>{`
        @keyframes tour-fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes tour-callout-in {
          from {
            opacity: 0;
            transform: translate(var(--cx, 0), calc(var(--cy, 0) + 6px));
          }
          to {
            opacity: 1;
          }
        }
      `}</style>
    </>
  );
}

/**
 * ProgressArc — a 28 px SVG arc that fills clockwise as the user advances.
 * Replaces the "Step 1 of 4" text pager with a quieter, more iconic
 * indicator. The arc background is warm-gray-100; the foreground is the
 * Pulse accent.
 */
function ProgressArc({ current, total }: { current: number; total: number }) {
  const size = 28;
  const stroke = 2.2;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, current / total));
  const offsetVal = c * (1 - pct);
  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        color: "var(--slate)",
        letterSpacing: "0.04em",
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--warm-gray-100)"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--accent)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offsetVal}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 280ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <span>{`${current} / ${total}`}</span>
    </span>
  );
}

/**
 * Renders a step body, replacing inline keys like `1 to 4` with styled
 * keycap chips for the heatmap-layers step. Simple regex pass; the only
 * pattern the design needs is single-digit number ranges or letters.
 */
function renderBody(body: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\b[1-9]\b|to)/g;
  let lastIndex = 0;
  // Only replace digits inside "Press 1 to 4" style instructions; we look
  // for a "Press " prefix in the body before activating the keycap pass so
  // we don't accidentally chip-ify counts elsewhere.
  if (!/Press\s+\d/.test(body)) {
    return [body];
  }
  let m: RegExpExecArray | null;
  while ((m = regex.exec(body)) !== null) {
    if (m.index > lastIndex) {
      parts.push(body.slice(lastIndex, m.index));
    }
    if (m[0] === "to") {
      parts.push("to");
    } else {
      parts.push(
        <kbd
          key={`${m.index}-${m[0]}`}
          style={{
            display: "inline-block",
            padding: "1px 6px",
            margin: "0 1px",
            background: "var(--cream)",
            border: "1px solid var(--warm-gray-100)",
            borderRadius: 4,
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            color: "var(--ink)",
            lineHeight: 1.4,
          }}
        >
          {m[0]}
        </kbd>,
      );
    }
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < body.length) {
    parts.push(body.slice(lastIndex));
  }
  return parts;
}
