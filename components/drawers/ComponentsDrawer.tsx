"use client";

/**
 * ComponentsDrawer — right-side drawer listing every tracked component
 * with health, instance count, 7-day trend sparkline, and issue count.
 *
 * Reads `data/components.json` (32 entries). Each card mounts a click
 * handler that routes to the component's first issue's deep-dive page —
 * the user can drill from "ToggleSwitch's health is 76" into the
 * actionable diagnosis. Search + sort pills are inert in v1 (we're
 * showing format, not building a CRUD surface).
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import componentsData from "@/data/components.json";
import issuesData from "@/data/issues.json";
import { Drawer } from "./Drawer";

type Component = {
  id: string;
  name: string;
  health: number;
  issueCount: number;
  instanceCount: number;
  category: string;
  pages: string[];
  trend: number[];
  lastUpdated: string;
};

type Issue = {
  id: string;
  component: string;
};

const SORT_PILLS = [
  { label: "Health", active: true },
  { label: "Issues", active: false },
  { label: "Usage", active: false },
];

function colorForHealth(score: number): string {
  if (score >= 80) return "var(--friction-cool)";
  if (score >= 60) return "var(--warning)";
  return "var(--sev-critical)";
}

function formatInstances(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toLocaleString("en-US");
}

export function ComponentsDrawer({
  open,
  onClose,
  reducedMotion = false,
}: {
  open: boolean;
  onClose: () => void;
  reducedMotion?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  // Default sort: Health ascending — the most-broken components float
  // to the top so reviewers see "what's hurting" first.
  const sortedComponents = useMemo(() => {
    const arr = [...(componentsData as Component[])];
    arr.sort((a, b) => a.health - b.health);
    return arr;
  }, []);

  // Phase 12: case-insensitive substring filter on component name.
  // Empty query returns the full sorted list. No regex, no fuzzy match —
  // 32 components, plain `.includes()` is plenty.
  const filteredComponents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedComponents;
    return sortedComponents.filter((c) => c.name.toLowerCase().includes(q));
  }, [sortedComponents, query]);

  // Map a component name → first issue id, so clicking a card jumps
  // straight into a deep-dive. Components without a tracked issue keep
  // the card click disabled.
  const firstIssueByComponent = useMemo(() => {
    const map = new Map<string, string>();
    for (const i of issuesData as Issue[]) {
      if (!map.has(i.component)) map.set(i.component, i.id);
    }
    return map;
  }, []);

  const totalCount = (componentsData as Component[]).length;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Component health"
      subtitle={`${totalCount} components tracked across 5 pages`}
      reducedMotion={reducedMotion}
    >
      {/* Search — Phase 12: real client-side filter on component name. */}
      <div style={{ padding: "16px 24px 12px" }}>
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            width: "100%",
            padding: "9px 14px",
            borderRadius: 10,
            background: "var(--paper)",
            border: "1px solid var(--warm-gray-100)",
          }}
        >
          <Search size={14} strokeWidth={1.6} style={{ color: "var(--slate)" }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components…"
            aria-label="Search components"
            style={{
              flex: 1,
              minWidth: 0,
              border: 0,
              outline: 0,
              background: "transparent",
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              color: "var(--ink)",
            }}
          />
        </label>
      </div>

      {/* Sort row */}
      <div
        style={{
          padding: "0 24px 12px",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
            marginRight: 4,
          }}
        >
          Sort by
        </span>
        {SORT_PILLS.map((p) => (
          <span
            key={p.label}
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "4px 12px",
              borderRadius: 999,
              background: p.active ? "var(--ink)" : "var(--warm-gray-50)",
              color: p.active ? "var(--paper)" : "var(--graphite)",
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 11,
              fontWeight: 500,
              lineHeight: 1,
            }}
          >
            {p.label}
          </span>
        ))}
      </div>

      {/* Component list */}
      <div
        style={{
          padding: "0 24px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {filteredComponents.length === 0 && (
          <div
            style={{
              padding: "32px 8px",
              textAlign: "center",
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              color: "var(--slate)",
            }}
          >
            No components match &ldquo;{query}&rdquo;.
          </div>
        )}
        {filteredComponents.map((c) => {
          const issueId = firstIssueByComponent.get(c.name);
          return (
            <ComponentRow
              key={c.id}
              component={c}
              onClick={() => {
                if (issueId) router.push(`/issues/${issueId}`);
              }}
              clickable={!!issueId}
            />
          );
        })}
      </div>
    </Drawer>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function ComponentRow({
  component,
  onClick,
  clickable,
}: {
  component: Component;
  onClick: () => void;
  clickable: boolean;
}) {
  const ringColor = colorForHealth(component.health);
  return (
    <button
      type="button"
      onClick={clickable ? onClick : undefined}
      disabled={!clickable}
      className="component-row"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        background: "var(--paper)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 12,
        padding: 14,
        textAlign: "left",
        cursor: clickable ? "pointer" : "default",
        transition: "background 120ms var(--ease-base), transform 120ms var(--ease-base)",
        width: "100%",
      }}
    >
      <HealthRing score={component.health} color={ringColor} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 13,
            color: "var(--ink)",
            letterSpacing: "0.02em",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {component.name}
        </div>
        <div
          style={{
            marginTop: 4,
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            color: "var(--slate)",
          }}
        >
          {formatInstances(component.instanceCount)} instances
        </div>
      </div>
      <Sparkline data={component.trend} />
      <IssueCountBadge count={component.issueCount} />

      <style jsx>{`
        :global(.component-row:hover) {
          background: var(--warm-gray-50);
        }
        :global(.component-row:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
        }
        :global(.component-row:disabled) {
          opacity: 0.85;
        }
      `}</style>
    </button>
  );
}

function HealthRing({ score, color }: { score: number; color: string }) {
  const SIZE = 32;
  const STROKE = 3;
  const r = SIZE / 2 - STROKE / 2;
  const c = 2 * Math.PI * r;
  const filled = (score / 100) * c;
  return (
    <div
      aria-hidden
      style={{
        position: "relative",
        width: SIZE,
        height: SIZE,
        flexShrink: 0,
      }}
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ transform: "rotate(-90deg)" }}
      >
        {/* Track */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={r}
          fill="none"
          stroke="var(--warm-gray-100)"
          strokeWidth={STROKE}
        />
        {/* Filled arc */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c - filled}`}
        />
      </svg>
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          fontFamily: "var(--font-mono), monospace",
          fontSize: 10,
          fontWeight: 600,
          color: "var(--ink)",
        }}
      >
        {score}
      </span>
    </div>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const W = 40;
  const H = 16;
  if (data.length < 2) return <div style={{ width: W, height: H }} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = Math.max(1, max - min);
  const stepX = W / (data.length - 1);
  const points = data
    .map((v, i) => `${i * stepX},${H - ((v - min) / range) * H}`)
    .join(" ");
  return (
    <svg
      aria-hidden
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ flexShrink: 0 }}
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--slate)"
        strokeWidth={1.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IssueCountBadge({ count }: { count: number }) {
  return (
    <span
      style={{
        fontFamily: "var(--font-mono), monospace",
        fontSize: 10,
        color: "var(--graphite)",
        background: "var(--warm-gray-50)",
        borderRadius: 999,
        padding: "4px 8px",
        whiteSpace: "nowrap",
        flexShrink: 0,
        letterSpacing: "0.02em",
      }}
    >
      {count} {count === 1 ? "issue" : "issues"}
    </span>
  );
}
