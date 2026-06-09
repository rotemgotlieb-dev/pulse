"use client";

/**
 * TourOverlay — 4-step first-visit walk-through that introduces Pulse's
 * core surfaces. DOM-anchored via @floating-ui/react: each step targets a
 * real element via data-tour="<key>" and positions a floating callout
 * next to it. ResizeObserver re-measures the target so the callout
 * tracks the element when the viewport reflows.
 *
 * Gating:
 *   - Only triggers when viewport width >= 1280 px (spec lock M9)
 *   - Skipped if localStorage.pulse_tour_seen === "1"
 *   - Writes pulse_tour_seen on finish, on dismiss, on any anchor miss
 *
 * The callout is rendered into document.body via a portal so it sits
 * above the drawer / dialog z-index stack. Backdrop is transparent —
 * the canvas behind stays interactive between steps so users can play.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  shift,
} from "@floating-ui/react";

const SEEN_KEY = "pulse_tour_seen";
const MIN_VIEWPORT = 1280;

type Step = {
  /** data-tour key on the target element. */
  target: string;
  title: string;
  body: string;
  placement: "right" | "bottom" | "left" | "top";
};

const STEPS: Step[] = [
  {
    target: "canvas",
    title: "This is your product",
    body: "The canvas mirrors your real UI. Friction shows up as warm zones, where the hotter the spot, the more users felt it.",
    placement: "right",
  },
  {
    target: "scrubber",
    title: "Pull a window of time",
    body: "Drag the scrubber to ask 'what happened in the last week?'. The heatmap re-pulses against the same canvas so changes stay anchored in place.",
    placement: "top",
  },
  {
    target: "prompt",
    title: "Ask Pulse anything",
    body: "Try a chip or your own question. Pulse flies you to the relevant zone and explains what it sees, with no separate query screen.",
    placement: "left",
  },
  {
    target: "layers",
    title: "Switch what you're listening for",
    body: "Friction, rage clicks, dead clicks, attention. Same anchors, different signal. Press 1-4 to flip between layers.",
    placement: "left",
  },
];

type Props = {
  /** Force the tour to skip even on first visit. Useful for QA / Storybook. */
  disabled?: boolean;
};

export function TourOverlay({ disabled = false }: Props) {
  const [stepIndex, setStepIndex] = useState<number>(-1); // -1 = not started

  // Decide whether to start on mount.
  useEffect(() => {
    if (disabled) return;
    if (typeof window === "undefined") return;
    if (window.innerWidth < MIN_VIEWPORT) return;
    try {
      if (localStorage.getItem(SEEN_KEY) === "1") return;
    } catch {
      // localStorage blocked — better to skip than crash.
      return;
    }
    setStepIndex(0);
  }, [disabled]);

  const finish = () => {
    setStepIndex(-1);
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // ignore
    }
  };

  const next = () => {
    if (stepIndex < 0) return;
    if (stepIndex >= STEPS.length - 1) {
      finish();
      return;
    }
    setStepIndex(stepIndex + 1);
  };

  const skip = () => finish();

  if (stepIndex < 0) return null;
  if (typeof document === "undefined") return null;

  const step = STEPS[stepIndex];
  return createPortal(
    <TourStep
      key={step.target}
      step={step}
      stepNumber={stepIndex + 1}
      total={STEPS.length}
      onNext={next}
      onSkip={skip}
      onMissingAnchor={finish}
    />,
    document.body,
  );
}

function TourStep({
  step,
  stepNumber,
  total,
  onNext,
  onSkip,
  onMissingAnchor,
}: {
  step: Step;
  stepNumber: number;
  total: number;
  onNext: () => void;
  onSkip: () => void;
  onMissingAnchor: () => void;
}) {
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const anchor = useMemo(() => {
    if (typeof document === "undefined") return null;
    return document.querySelector<HTMLElement>(
      `[data-tour="${CSS.escape(step.target)}"]`,
    );
  }, [step.target]);

  useLayoutEffect(() => {
    if (!anchor) {
      // Target missing — bail rather than pin a callout to nothing.
      onMissingAnchor();
      return;
    }
    const floating = floatingRef.current;
    if (!floating) return;

    const reposition = async () => {
      const result = await computePosition(anchor, floating, {
        placement: step.placement,
        middleware: [
          offset(14),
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

  if (!anchor) return null;

  return (
    <>
      {/* Anchor highlight ring */}
      {anchorRect && (
        <div
          aria-hidden
          style={{
            position: "fixed",
            top: anchorRect.top - 6,
            left: anchorRect.left - 6,
            width: anchorRect.width + 12,
            height: anchorRect.height + 12,
            borderRadius: 12,
            border: "2px solid var(--accent)",
            boxShadow:
              "0 0 0 6px rgba(240, 120, 86, 0.12), 0 12px 32px -8px rgba(240, 120, 86, 0.28)",
            pointerEvents: "none",
            zIndex: 80,
            transition: "all 200ms var(--ease-base)",
          }}
        />
      )}
      <div
        ref={floatingRef}
        role="dialog"
        aria-label={`Tour step ${stepNumber} of ${total}: ${step.title}`}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          transform:
            coords !== null
              ? `translate(${coords.x}px, ${coords.y}px)`
              : "translate(-9999px, -9999px)",
          width: 320,
          background: "var(--cream)",
          color: "var(--ink)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: "var(--radius-md)",
          boxShadow: "var(--shadow-float)",
          padding: "18px 20px 16px",
          zIndex: 90,
          fontFamily: "var(--font-geist), sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 6,
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              letterSpacing: "0.10em",
              textTransform: "uppercase",
              color: "var(--slate)",
            }}
          >
            Step {stepNumber} of {total}
          </span>
          <button
            type="button"
            onClick={onSkip}
            style={{
              background: "transparent",
              border: 0,
              color: "var(--graphite)",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              cursor: "pointer",
              padding: 0,
            }}
          >
            Skip tour
          </button>
        </div>
        <h3
          style={{
            margin: "4px 0 6px",
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--ink)",
          }}
        >
          {step.title}
        </h3>
        <p
          style={{
            margin: 0,
            fontSize: 13,
            lineHeight: 1.5,
            color: "var(--graphite)",
          }}
        >
          {step.body}
        </p>
        <div
          style={{
            marginTop: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            aria-hidden
            style={{
              display: "flex",
              gap: 4,
            }}
          >
            {Array.from({ length: total }).map((_, i) => (
              <span
                key={i}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background:
                    i + 1 === stepNumber
                      ? "var(--accent)"
                      : "var(--warm-gray-100)",
                  transition: "background 200ms var(--ease-base)",
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onNext}
            style={{
              background: "var(--ink)",
              color: "var(--paper)",
              border: 0,
              borderRadius: 999,
              padding: "8px 16px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "var(--font-geist), sans-serif",
            }}
          >
            {stepNumber === total ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </>
  );
}
