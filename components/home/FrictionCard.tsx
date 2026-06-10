"use client";

/**
 * FrictionCard — F2 (Task 3.6): the side-panel friction rows stop being
 * static displays and become buttons that fire the AI flight to their
 * zone (the same choreography the prompt chips used before F2 removed
 * them — design-thinking rule: cards that show data must offer action).
 *
 * Layout per the Session 2026-05-29 entry 1 standing rule: 36 px right
 * padding reserves the hover-arrow lane so a 2-line wrapped title can
 * never collide with the arrow. Arrow idles at 0.35 opacity and slides
 * 2 px left to full opacity on hover/focus (gated on reduced motion).
 *
 * Meta row: affected users on the left, the recent-spike trend on the
 * right colored by direction (text-safe tokens on both themes).
 */

import { ArrowRight } from "lucide-react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { getSeverityColor } from "@/lib/utils";
import { parseRecentSpike } from "@/lib/parseRecentSpike";
import type { Issue } from "@/lib/selectors";

type Props = {
  issue: Issue;
  onActivate: (issue: Issue, el: HTMLButtonElement) => void;
};

function formatUsers(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toString();
}

export function FrictionCard({ issue, onActivate }: Props) {
  const reducedMotion = useReducedMotion();
  const spike = issue.evidence?.recentSpike ?? null;
  const spikeDelta = spike ? parseRecentSpike(spike) : null;
  const spikeColor =
    spikeDelta === null
      ? "var(--slate)"
      : spikeDelta > 0
        ? "var(--sev-critical)"
        : "var(--friction-cool-ink)";

  return (
    <button
      type="button"
      onClick={(e) => onActivate(issue, e.currentTarget)}
      className="friction-card"
      aria-label={`Open ${issue.component}: ${issue.title}. ${formatUsers(issue.affectedUsers)} users affected.`}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        width: "100%",
        textAlign: "left",
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-50)",
        borderRadius: "var(--radius-md)",
        padding: "12px 36px 12px 16px",
        cursor: "pointer",
        color: "inherit",
        fontFamily: "inherit",
        transition: reducedMotion
          ? "none"
          : "transform 140ms var(--ease-base), box-shadow 140ms var(--ease-base), border-color 140ms var(--ease-base)",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
      </span>

      <span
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
      </span>

      <span
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 8,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.02em",
          color: "var(--slate)",
        }}
      >
        <span>{formatUsers(issue.affectedUsers)} users affected</span>
        {spike && (
          <span style={{ color: spikeColor, fontWeight: 600 }}>{spike}</span>
        )}
      </span>

      <ArrowRight
        size={14}
        strokeWidth={2}
        aria-hidden
        className="friction-arrow"
      />
      <style jsx>{`
        :global(.friction-card:hover),
        :global(.friction-card:focus-visible) {
          border-color: var(--warm-gray-100) !important;
          box-shadow: var(--shadow-card);
          outline: none;
        }
        :global(.friction-card:focus-visible) {
          outline: 2px solid var(--accent-stroke);
          outline-offset: 2px;
        }
        :global(.friction-arrow) {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          opacity: 0.35;
          color: var(--graphite);
          transition: opacity 160ms var(--ease-base), right 160ms var(--ease-base);
        }
        :global(.friction-card:hover .friction-arrow),
        :global(.friction-card:focus-visible .friction-arrow) {
          opacity: 1;
          right: 10px;
        }
        @media (prefers-reduced-motion: reduce) {
          :global(.friction-arrow) {
            transition: none;
            opacity: 1;
          }
        }
      `}</style>
    </button>
  );
}
