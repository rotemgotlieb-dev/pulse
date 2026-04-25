"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Search, ChevronDown, ChevronUp, X } from "lucide-react";
import { PageTransition } from "@/components/layout/PageTransition";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageXRay, type WireframePage } from "@/components/wireframes";
import { getScoreColor, getSeverityColor, getSeverityBg } from "@/lib/utils";
import componentsData from "@/data/components.json";
import issuesData from "@/data/issues.json";

const wireframePages: Record<string, WireframePage> = {
  "Task Board": "Task Board",
  "Onboarding": "Onboarding",
  "Settings": "Settings",
  "Dashboard": "Dashboard",
  "Project View": "Project View",
  "Team Members": "Team Members",
};

type SortOption =
  | "worst"
  | "best"
  | "most-issues"
  | "most-instances"
  | "alphabetical";

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "worst", label: "Worst health first" },
  { value: "best", label: "Best health first" },
  { value: "most-issues", label: "Most issues" },
  { value: "most-instances", label: "Most instances" },
  { value: "alphabetical", label: "Alphabetical" },
];

function MiniHealthRing({ score, size = 48 }: { score: number; size?: number }) {
  const color = getScoreColor(score);
  const r = (size - 8) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="4"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[12px] font-semibold font-mono"
        style={{ color }}
      >
        {score}
      </span>
    </div>
  );
}

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 60;
  const h = 20;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} className="flex-shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function ComponentsHealthPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("worst");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const sorted = useMemo(() => {
    let items = [...componentsData];

    if (search) {
      items = items.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    switch (sort) {
      case "worst":
        items.sort((a, b) => a.health - b.health);
        break;
      case "best":
        items.sort((a, b) => b.health - a.health);
        break;
      case "most-issues":
        items.sort((a, b) => b.issueCount - a.issueCount);
        break;
      case "most-instances":
        items.sort((a, b) => b.instanceCount - a.instanceCount);
        break;
      case "alphabetical":
        items.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    return items;
  }, [search, sort]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-[220px]" />
        <Skeleton className="h-4 w-[340px]" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[140px]" variant="card" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-[24px] font-semibold text-text-primary">
            Component Health
          </h1>
          <p className="text-[14px] text-text-secondary mt-1">
            Health status of all UI components across Streamline
          </p>
        </div>

        {/* Search + Sort */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search components..."
              className="w-full bg-bg-card border border-border-subtle rounded-[var(--radius-md)] pl-9 pr-3 py-2 text-[13px] text-text-primary placeholder:text-text-tertiary"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] px-3 py-2 text-[13px] text-text-secondary cursor-pointer"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {sorted.map((comp) => {
            const color = getScoreColor(comp.health);
            const isExpanded = expandedId === comp.id;
            const compIssues = issuesData.filter(
              (i) => i.component === comp.name
            );

            return (
              <div key={comp.id} className="col-span-1">
                <button
                  onClick={() =>
                    setExpandedId(isExpanded ? null : comp.id)
                  }
                  className="w-full text-left bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-4 hover:border-border-default hover:bg-bg-hover transition-all cursor-pointer"
                  style={{
                    transitionDuration: "var(--duration-micro)",
                    boxShadow: isExpanded
                      ? `inset 0 0 0 1px var(--border-default)`
                      : undefined,
                  }}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-mono font-medium text-text-primary truncate">
                        {comp.name}
                      </p>
                      <p className="text-[11px] text-text-tertiary capitalize mt-0.5">
                        {comp.category}
                      </p>
                    </div>
                    <MiniHealthRing score={comp.health} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {comp.issueCount > 0 && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-medium"
                          style={{
                            color:
                              comp.health < 60
                                ? "var(--critical)"
                                : comp.health < 80
                                  ? "var(--warning)"
                                  : "var(--accent)",
                            background:
                              comp.health < 60
                                ? "var(--critical-dim)"
                                : comp.health < 80
                                  ? "var(--warning-dim)"
                                  : "var(--accent-dim)",
                          }}
                        >
                          {comp.issueCount} issue{comp.issueCount !== 1 ? "s" : ""}
                        </span>
                      )}
                      <span className="text-[11px] text-text-tertiary">
                        {comp.instanceCount} instances
                      </span>
                    </div>
                    <MiniSparkline data={comp.trend} color={color} />
                  </div>
                </button>

                {/* Expanded detail panel */}
                {isExpanded && (
                  <div className="mt-2 bg-bg-card border border-border-default rounded-[var(--radius-lg)] p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <MiniHealthRing score={comp.health} size={40} />
                        <div>
                          <p className="text-[14px] font-mono font-semibold text-text-primary">
                            {comp.name}
                          </p>
                          <p className="text-[12px] text-text-secondary">
                            Health score: {comp.health}/100
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(null);
                        }}
                        className="text-text-tertiary hover:text-text-primary cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Issues */}
                    {compIssues.length > 0 && (
                      <div>
                        <p className="text-[12px] text-text-tertiary uppercase tracking-wider mb-2">
                          Issues affecting this component
                        </p>
                        <div className="space-y-1.5">
                          {compIssues.map((issue) => (
                            <Link
                              key={issue.id}
                              href={`/issues/${issue.id}`}
                              className="flex items-center gap-2 px-3 py-2 rounded-[var(--radius-sm)] hover:bg-bg-hover transition-colors group"
                              style={{ transitionDuration: "var(--duration-micro)" }}
                            >
                              <span
                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider"
                                style={{
                                  color: getSeverityColor(issue.severity),
                                  background: getSeverityBg(issue.severity),
                                }}
                              >
                                {issue.severity}
                              </span>
                              <span className="text-[12px] text-text-primary truncate group-hover:text-accent transition-colors flex-1">
                                {issue.title}
                              </span>
                              <span
                                className="text-[11px] font-mono"
                                style={{
                                  color:
                                    issue.trend > 0
                                      ? "var(--critical)"
                                      : "var(--accent)",
                                }}
                              >
                                {issue.trend > 0 ? "+" : ""}
                                {issue.trend}%
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pages + Mini wireframe */}
                    <div>
                      <p className="text-[12px] text-text-tertiary uppercase tracking-wider mb-2">
                        Pages where this component appears
                      </p>
                      <div className="flex items-start gap-3">
                        <div className="flex flex-wrap gap-1.5 flex-1">
                          {comp.pages.map((pageName) => (
                            <Link
                              key={pageName}
                              href={`/issues?page=${encodeURIComponent(pageName)}`}
                              className="px-2.5 py-1 bg-bg-hover rounded-[var(--radius-sm)] text-[12px] text-text-secondary hover:text-accent hover:bg-accent-dim transition-colors"
                              style={{ transitionDuration: "var(--duration-micro)" }}
                            >
                              {pageName}
                            </Link>
                          ))}
                        </div>
                        {/* Mini wireframe snippet */}
                        {comp.pages[0] && wireframePages[comp.pages[0]] && (
                          <div className="w-[80px] h-[45px] rounded-[var(--radius-sm)] overflow-hidden border border-border-subtle flex-shrink-0 opacity-60">
                            <PageXRay
                              page={wireframePages[comp.pages[0]]}
                              issues={[]}
                              showControls={false}
                              compact
                              className="h-full"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}
