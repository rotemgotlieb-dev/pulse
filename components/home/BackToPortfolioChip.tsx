"use client";

/**
 * BackToPortfolioChip — when Pulse is opened from the portfolio case
 * study (the portfolio link appends `?from=portfolio`), surface a small
 * "← Back to portfolio" chip so the visitor has a one-click way home.
 * Absent on a direct/organic visit, so it never implies a relationship
 * that isn't there (honest-interactivity rule).
 *
 * Presentational: the param read lives in the page (which already owns
 * useSearchParams). `isFromPortfolio` is the pure predicate, unit-tested
 * and reused by any page that wants the chip.
 *
 * Style: a quiet outlined pill that warms to the accent on hover/focus;
 * the arrow nudges 2px left on hover (reduced-motion gated). External
 * link, so it leaves Pulse cleanly.
 */

import { useReducedMotion } from "@/lib/useReducedMotion";

/** Default destination — the portfolio root. Same registrar as
 *  pulse.rotemgotlieb.com; override via the `href` prop if the case
 *  study lives at a deeper path. */
const PORTFOLIO_URL = "https://rotemgotlieb.com";

/** True when the visitor arrived via the portfolio's `?from=portfolio`
 *  link. Tolerates a null bag (SSR / no params). */
export function isFromPortfolio(
  params: URLSearchParams | null | undefined,
): boolean {
  return params?.get("from") === "portfolio";
}

type Props = {
  show: boolean;
  href?: string;
};

export function BackToPortfolioChip({ show, href = PORTFOLIO_URL }: Props) {
  const reducedMotion = useReducedMotion();
  if (!show) return null;

  return (
    <a
      href={href}
      className="back-to-portfolio"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        padding: "5px 12px 5px 10px",
        borderRadius: 999,
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        color: "var(--graphite)",
        fontFamily: "var(--font-mono), monospace",
        fontSize: 11,
        letterSpacing: "0.02em",
        textDecoration: "none",
        lineHeight: 1,
        transition: reducedMotion
          ? "none"
          : "color 140ms var(--ease-base), border-color 140ms var(--ease-base)",
      }}
    >
      <span aria-hidden className="back-arrow" style={{ fontSize: 13 }}>
        ←
      </span>
      Back to portfolio
      <style jsx>{`
        :global(.back-to-portfolio:hover),
        :global(.back-to-portfolio:focus-visible) {
          color: var(--accent-stroke);
          border-color: var(--accent-stroke);
          outline: none;
        }
        :global(.back-to-portfolio:focus-visible) {
          outline: 2px solid var(--accent-stroke);
          outline-offset: 2px;
        }
        :global(.back-to-portfolio .back-arrow) {
          transition: transform 140ms var(--ease-base);
        }
        :global(.back-to-portfolio:hover .back-arrow) {
          transform: translateX(-2px);
        }
        @media (prefers-reduced-motion: reduce) {
          :global(.back-to-portfolio .back-arrow) {
            transition: none;
          }
        }
      `}</style>
    </a>
  );
}
