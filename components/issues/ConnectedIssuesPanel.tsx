"use client";

/**
 * ConnectedIssuesPanel — ranked list of up to 5 issues connected to the
 * currently-selected zone. Replaces the previous-spec radial network
 * after the cognitive-load critique showed lists outperform node-link
 * graphs below ~20 nodes (Ghoniem et al., 2004).
 *
 * Rendered when an `openZoneId` is set. Sits below the FrictionPanel.
 *
 * Each row (32 px row height, 44×44 hit target via overflowing padding):
 *  - SeverityShape (shape + color, WCAG 1.4.1 compliant)
 *  - Issue title with dotted underline on the title (signifies the row
 *    is a navigable link, the way text links signify in body copy)
 *  - Relationship label in mono 11px ("shares Button", "same page", ...)
 *  - Subtle hover-lift (translateY -1px) + accent-tinted bg
 *
 * Click navigates to /issues/<id>. /issues is not yet built (Chunk 5
 * will ship it), so click will 404 for now — that's expected during
 * portfolio progression, and the affordance establishes the navigation
 * model.
 *
 * Accessibility:
 *  - Section wrapped with role="region" + aria-labelledby
 *  - List uses <ul role="list"> for explicit list semantics
 *  - Each row is a <button> for keyboard activation
 *  - prefers-reduced-motion gates the hover-lift animation
 */

import { useRouter } from "next/navigation";
import { useReducedMotion } from "@/lib/useReducedMotion";
import {
  getRelatedIssues,
  type RelatedIssue,
} from "@/lib/relatedIssues";
import { SeverityShape } from "./SeverityShape";
import type { Issue } from "@/lib/selectors";

type Props = {
  /** Currently-selected zone id. Null = panel is hidden. */
  selectedIssueId: string | null;
  /** Full issue dataset, scope-filtered by the caller if desired. */
  issues: Issue[];
  /** Optional override for the navigation target (defaults to /issues/<id>). */
  onIssueClick?: (id: string) => void;
};

export function ConnectedIssuesPanel({
  selectedIssueId,
  issues,
  onIssueClick,
}: Props) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  if (!selectedIssueId) return null;

  const related = getRelatedIssues(selectedIssueId, issues);
  const selectedIssue = issues.find((i) => i.id === selectedIssueId);
  if (!selectedIssue) return null;

  const handleClick = (id: string) => {
    if (onIssueClick) {
      onIssueClick(id);
      return;
    }
    router.push(`/issues/${id}`);
  };

  const headingId = `connected-${selectedIssueId}`;

  return (
    <section
      role="region"
      aria-labelledby={headingId}
      style={{
        marginTop: 16,
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: "var(--radius-md, 14px)",
        padding: "14px 16px 12px",
        fontFamily: "var(--font-geist), sans-serif",
      }}
    >
      <header style={{ marginBottom: 10 }}>
        <div
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 10,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
            marginBottom: 4,
          }}
        >
          Connected to
        </div>
        <h3
          id={headingId}
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 600,
            color: "var(--ink)",
            letterSpacing: "-0.005em",
            lineHeight: 1.35,
          }}
        >
          {selectedIssue.title}
        </h3>
      </header>

      {related.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: "var(--slate)",
            fontFamily: "var(--font-geist), sans-serif",
            fontStyle: "italic",
          }}
        >
          No connected issues on this page.
        </p>
      ) : (
        <ul
          role="list"
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          {related.map((rel) => (
            <ConnectedRow
              key={rel.issue.id}
              rel={rel}
              reducedMotion={reducedMotion}
              onClick={() => handleClick(rel.issue.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ConnectedRow({
  rel,
  reducedMotion,
  onClick,
}: {
  rel: RelatedIssue;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-label={`${rel.issue.title}. ${rel.relationship}.`}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          minHeight: 44,
          padding: "6px 8px",
          background: "transparent",
          border: 0,
          borderRadius: 8,
          color: "var(--ink)",
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          textAlign: "left",
          cursor: "pointer",
          transition: reducedMotion
            ? "none"
            : "background 140ms var(--ease-base, ease), transform 140ms var(--ease-base, ease)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "var(--paper)";
          if (!reducedMotion) {
            e.currentTarget.style.transform = "translateY(-1px)";
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.transform = "translateY(0)";
        }}
        onFocus={(e) => {
          e.currentTarget.style.background = "var(--paper)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.background = "transparent";
        }}
      >
        <SeverityShape severity={rel.issue.severity} size={12} />
        <span
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <span
            style={{
              fontWeight: 500,
              borderBottom: "1px dotted var(--warm-gray-100)",
              paddingBottom: 1,
              lineHeight: 1.3,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {rel.issue.title}
          </span>
          <span
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: 10,
              letterSpacing: "0.04em",
              color: "var(--slate)",
              lineHeight: 1.2,
            }}
          >
            {rel.relationship}
          </span>
        </span>
      </button>
    </li>
  );
}
