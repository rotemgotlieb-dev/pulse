"use client";

import { useCallback, useMemo, useState } from "react";
import { Activity, Layers, FileText } from "lucide-react";
import issuesData from "@/data/issues.json";
import { getSeverityColor, type Severity } from "@/lib/utils";
import { CanvasStage } from "@/components/canvas/CanvasStage";
import { Scrubber } from "@/components/scrubber/Scrubber";

type Issue = {
  id: string;
  title: string;
  severity: Severity;
  page: string;
  component: string;
  affectedUsers: number;
  position: { x: number; y: number };
};

const PAGES = [
  "Task Board",
  "Onboarding",
  "Settings",
  "Dashboard",
  "Project View",
  "Team Members",
] as const;
type Page = (typeof PAGES)[number];

const PROMPT_CHIPS = [
  "Worst issue right now",
  "What degraded this week?",
  "Show me the fix for the date picker",
] as const;

function formatUsers(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toString();
}

export default function Home() {
  const [activePage, setActivePage] = useState<Page>("Task Board");
  // Time scrubber state — hours ago. 0 = now, 168 = 7 days ago.
  const [currentTime, setCurrentTime] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const topFriction = useMemo<Issue[]>(() => {
    return (issuesData as Issue[])
      .filter((i) => i.page === activePage)
      .slice(0, 3);
  }, [activePage]);

  const onScrubStart = useCallback(() => setIsScrubbing(true), []);
  const onScrubEnd = useCallback(() => setIsScrubbing(false), []);

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      <LeftRail />

      <main className="flex-1 min-w-0">
        <div
          className="mx-auto px-12 lg:px-16 py-10 xl:py-14"
          style={{ maxWidth: "var(--content-max)" }}
        >
          <PromptBar />

          <PageTabs active={activePage} onChange={setActivePage} />

          <div className="mt-8 side-grid">
            <div>
              <Canvas
                activePage={activePage}
                currentTime={currentTime}
                isDragging={isScrubbing}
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
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function LeftRail() {
  const items = [
    { Icon: Activity,  label: "Observatory", active: true },
    { Icon: Layers,    label: "Components",  active: false },
    { Icon: FileText,  label: "Brief",       active: false },
  ];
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
        className="pt-6 pb-8 leading-none italic"
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: 18,
          letterSpacing: "-0.01em",
          color: "var(--ink)",
        }}
      >
        Pulse
      </div>
      <nav className="flex flex-col gap-2 mt-2">
        {items.map(({ Icon, label, active }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            className="relative grid place-items-center transition-colors"
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: active ? "var(--cream)" : "transparent",
              color: active ? "var(--ink)" : "var(--graphite)",
              transitionDuration: "var(--dur-micro)",
              transitionTimingFunction: "var(--ease-base)",
            }}
            onMouseEnter={(e) => {
              if (!active) e.currentTarget.style.color = "var(--ink)";
            }}
            onMouseLeave={(e) => {
              if (!active) e.currentTarget.style.color = "var(--graphite)";
            }}
          >
            <Icon size={18} strokeWidth={1.6} />
          </button>
        ))}
      </nav>
    </aside>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function PromptBar() {
  return (
    <section>
      <div
        className="pt-2 pb-4"
        style={{ borderBottom: "1px solid var(--warm-gray-50)" }}
      >
        <input
          type="text"
          aria-label="Ask Pulse"
          placeholder="Ask about your users — try ‘what's my worst issue?’"
          className="w-full bg-transparent outline-none border-0"
          style={{
            fontFamily: "var(--font-serif)",
            fontStyle: "italic",
            fontSize: 20,
            lineHeight: 1.4,
            color: "var(--ink)",
            // placeholder is colored via the rule below
          }}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {PROMPT_CHIPS.map((chip) => (
          <PromptChip key={chip} label={chip} />
        ))}
      </div>

      <style jsx>{`
        input::placeholder {
          color: var(--slate);
          font-style: italic;
          opacity: 1;
        }
      `}</style>
    </section>
  );
}

function PromptChip({ label }: { label: string }) {
  return (
    <button
      type="button"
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

function PageTabs({
  active,
  onChange,
}: {
  active: Page;
  onChange: (p: Page) => void;
}) {
  return (
    <nav className="mt-10 flex flex-wrap gap-1.5" aria-label="Pages">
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
  activePage,
  currentTime,
  isDragging,
}: {
  activePage: Page;
  currentTime: number;
  isDragging: boolean;
}) {
  const isSubstrate = activePage === "Task Board";
  return (
    <div
      className={isSubstrate ? "" : "grid place-items-center"}
      style={{
        position: "relative",
        background: "var(--cream)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "var(--shadow-card)",
        aspectRatio: "16 / 10",
        minHeight: 560,
        overflow: "hidden",
      }}
    >
      <CanvasStage
        activePage={activePage}
        currentTime={currentTime}
        isDragging={isDragging}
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
          fontFamily: "var(--font-serif)",
          fontStyle: "italic",
          fontSize: 18,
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
