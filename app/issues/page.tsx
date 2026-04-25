"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Users,
  X,
  ChevronUp,
  ChevronDown,
  Search,
  CheckCircle,
  LayoutList,
  LayoutGrid,
  MousePointer,
  Undo2,
} from "lucide-react";
import { PageTransition } from "@/components/layout/PageTransition";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatNumber, getSeverityColor, getSeverityBg } from "@/lib/utils";
import issuesData from "@/data/issues.json";

const severities = ["All", "Critical", "High", "Medium", "Low"];
const statuses = ["All", "Open", "Resolved", "Monitoring"];
const pageNames = [
  "All",
  "Dashboard",
  "Task Board",
  "Settings",
  "Onboarding",
  "Project View",
  "Team Members",
];

type SortKey = "severity" | "affectedUsers" | "trend";
type SortDir = "asc" | "desc";

const severityOrder: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export default function IssuesPage() {
  return (
    <Suspense>
      <IssuesPageContent />
    </Suspense>
  );
}

function IssuesPageContent() {
  const searchParams = useSearchParams();
  const initialPage = searchParams.get("page") || "All";

  const [isLoading, setIsLoading] = useState(true);
  const [severity, setSeverity] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(initialPage);
  const [componentSearch, setComponentSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("severity");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [viewMode, setViewMode] = useState<"table" | "card">("table");

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const activeFilters = useMemo(() => {
    const filters: { key: string; label: string; onRemove: () => void }[] = [];
    if (severity !== "All")
      filters.push({ key: "severity", label: severity, onRemove: () => setSeverity("All") });
    if (status !== "All")
      filters.push({ key: "status", label: status, onRemove: () => setStatus("All") });
    if (page !== "All")
      filters.push({ key: "page", label: page, onRemove: () => setPage("All") });
    if (componentSearch)
      filters.push({
        key: "component",
        label: componentSearch,
        onRemove: () => setComponentSearch(""),
      });
    return filters;
  }, [severity, status, page, componentSearch]);

  const filtered = useMemo(() => {
    let items = [...issuesData];

    if (severity !== "All") items = items.filter((i) => i.severity === severity.toLowerCase());
    if (status !== "All") items = items.filter((i) => i.status === status.toLowerCase());
    if (page !== "All") items = items.filter((i) => i.page === page);
    if (componentSearch)
      items = items.filter((i) =>
        i.component.toLowerCase().includes(componentSearch.toLowerCase())
      );

    items.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "severity":
          cmp = (severityOrder[a.severity] ?? 4) - (severityOrder[b.severity] ?? 4);
          break;
        case "affectedUsers":
          cmp = a.affectedUsers - b.affectedUsers;
          break;
        case "trend":
          cmp = a.trend - b.trend;
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return items;
  }, [severity, status, page, componentSearch, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "severity" ? "asc" : "desc");
    }
  }

  function SortIcon({ column }: { column: SortKey }) {
    if (sortKey !== column) return null;
    return sortDir === "asc" ? (
      <ChevronUp className="w-3 h-3 inline ml-0.5" />
    ) : (
      <ChevronDown className="w-3 h-3 inline ml-0.5" />
    );
  }

  function clearAllFilters() {
    setSeverity("All");
    setStatus("All");
    setPage("All");
    setComponentSearch("");
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-[200px]" />
        <Skeleton className="h-4 w-[300px]" />
        <Skeleton className="h-12 w-full" variant="card" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" variant="card" />
        ))}
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[24px] font-semibold text-text-primary">UX Issues</h1>
            <p className="text-[14px] text-text-secondary mt-1">
              {issuesData.length} issues detected across Streamline
            </p>
          </div>
          <div className="flex items-center bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-0.5 gap-0.5">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-[var(--radius-sm)] transition-all cursor-pointer ${viewMode === "table" ? "bg-accent-dim text-accent" : "text-text-tertiary hover:text-text-secondary"}`}
              style={{ transitionDuration: "var(--duration-micro)" }}
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("card")}
              className={`p-1.5 rounded-[var(--radius-sm)] transition-all cursor-pointer ${viewMode === "card" ? "bg-accent-dim text-accent" : "text-text-tertiary hover:text-text-secondary"}`}
              style={{ transitionDuration: "var(--duration-micro)" }}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            {/* Severity */}
            <div className="flex items-center gap-1">
              <span className="text-[12px] text-text-tertiary mr-1">Severity</span>
              <div className="flex bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-0.5 gap-0.5">
                {severities.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSeverity(s)}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium transition-all cursor-pointer ${
                      severity === s
                        ? "bg-accent-dim text-accent"
                        : "text-text-secondary hover:text-text-primary hover:bg-bg-hover"
                    }`}
                    style={{ transitionDuration: "var(--duration-micro)" }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-1">
              <span className="text-[12px] text-text-tertiary mr-1">Status</span>
              <div className="flex bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-0.5 gap-0.5">
                {statuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatus(s)}
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium transition-all cursor-pointer ${
                      status === s
                        ? "bg-accent-dim text-accent"
                        : "text-text-secondary hover:text-text-primary hover:bg-bg-hover"
                    }`}
                    style={{ transitionDuration: "var(--duration-micro)" }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Page */}
            <div className="flex items-center gap-1">
              <span className="text-[12px] text-text-tertiary mr-1">Page</span>
              <select
                value={page}
                onChange={(e) => setPage(e.target.value)}
                className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] px-2.5 py-1.5 text-[12px] font-medium text-text-secondary cursor-pointer appearance-auto"
              >
                {pageNames.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Component search */}
            <div className="flex items-center gap-1">
              <span className="text-[12px] text-text-tertiary mr-1">Component</span>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-text-tertiary" />
                <input
                  type="text"
                  value={componentSearch}
                  onChange={(e) => setComponentSearch(e.target.value)}
                  placeholder="Search..."
                  className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] pl-6 pr-2.5 py-1.5 text-[12px] font-medium text-text-primary placeholder:text-text-tertiary w-[140px]"
                />
              </div>
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilters.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  onClick={f.onRemove}
                  className="flex items-center gap-1 px-2.5 py-1 bg-accent-dim text-accent rounded-[var(--radius-sm)] text-[12px] font-medium cursor-pointer hover:bg-accent-mid transition-colors"
                  style={{ transitionDuration: "var(--duration-micro)" }}
                >
                  {f.label}
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Issues View */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <CheckCircle className="w-12 h-12 mb-4" style={{ color: "var(--accent)", opacity: 0.3 }} strokeWidth={1.2} />
            <p className="text-[16px] font-medium text-text-secondary mb-1">
              No issues match your filters
            </p>
            <p className="text-[14px] text-text-tertiary mb-4">
              Try adjusting your filters or clearing them
            </p>
            <button
              onClick={clearAllFilters}
              className="text-[14px] text-accent hover:underline cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        ) : viewMode === "card" ? (
          /* Card View */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filtered.map((issue) => {
              const sevColor = getSeverityColor(issue.severity);
              const sevBg = getSeverityBg(issue.severity);
              return (
                <Link
                  key={issue.id}
                  href={`/issues/${issue.id}`}
                  className="block bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-4 hover:border-border-default hover:bg-bg-hover transition-all group relative"
                  style={{ transitionDuration: "var(--duration-micro)", borderLeft: `3px solid ${sevColor}` }}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold uppercase tracking-wider" style={{ color: sevColor, background: sevBg }}>
                        {issue.severity}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[10px] font-medium capitalize" style={{
                        color: issue.status === "open" ? "var(--warning)" : issue.status === "resolved" ? "var(--accent)" : "var(--info)",
                        background: issue.status === "open" ? "var(--warning-dim)" : issue.status === "resolved" ? "var(--accent-dim)" : "var(--info-dim)",
                      }}>
                        {issue.status}
                      </span>
                    </div>
                    <span className="text-[12px] font-mono font-medium flex items-center gap-0.5" style={{ color: issue.trend > 0 ? "var(--critical)" : issue.trend < 0 ? "var(--accent)" : "var(--text-tertiary)" }}>
                      {issue.trend > 0 ? <TrendingUp className="w-3 h-3" /> : issue.trend < 0 ? <TrendingDown className="w-3 h-3" /> : null}
                      {issue.trend > 0 ? "+" : ""}{issue.trend}%
                    </span>
                  </div>
                  <h4 className="text-[14px] font-medium text-text-primary mb-2 leading-snug group-hover:text-accent transition-colors line-clamp-2">
                    {issue.title}
                  </h4>
                  <div className="flex items-center gap-3 text-[12px] text-text-tertiary">
                    <span className="text-text-secondary font-mono">{issue.component}</span>
                    <span>&middot;</span>
                    <span>{issue.page}</span>
                    <span>&middot;</span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {formatNumber(issue.affectedUsers)}
                    </span>
                  </div>
                  {/* Dominant frustration signal badge */}
                  {(() => {
                    const sig = issue.frustrationSignals;
                    const dom = sig ? (
                      sig.rageClicks !== undefined ? { icon: MousePointer, count: sig.rageClicks, color: "var(--critical)" } :
                      sig.deadClicks !== undefined ? { icon: MousePointer, count: sig.deadClicks, color: "var(--warning)" } :
                      sig.uTurns !== undefined ? { icon: Undo2, count: sig.uTurns, color: "var(--info)" } :
                      null
                    ) : null;
                    if (!dom) return null;
                    const DomIcon = dom.icon;
                    return (
                      <span className="absolute top-3 right-3 flex items-center gap-1 text-[10px] font-mono" style={{ color: dom.color }}>
                        <DomIcon className="w-3 h-3" />
                        {formatNumber(dom.count)}
                      </span>
                    );
                  })()}
                </Link>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] overflow-hidden">
            <div className="grid grid-cols-[80px_1fr_100px_120px_90px_70px_80px_80px_90px] gap-2 px-4 py-3 border-b border-border-subtle text-[11px] text-text-tertiary uppercase tracking-wider font-medium">
              <button onClick={() => handleSort("severity")} className="text-left cursor-pointer hover:text-text-secondary">
                Severity <SortIcon column="severity" />
              </button>
              <span>Title</span>
              <span>Page</span>
              <span>Component</span>
              <button onClick={() => handleSort("affectedUsers")} className="text-left cursor-pointer hover:text-text-secondary">
                Users <SortIcon column="affectedUsers" />
              </button>
              <button onClick={() => handleSort("trend")} className="text-left cursor-pointer hover:text-text-secondary">
                Trend <SortIcon column="trend" />
              </button>
              <span>Signals</span>
              <span>Status</span>
              <span>Last Seen</span>
            </div>

            {filtered.map((issue) => {
              const sevColor = getSeverityColor(issue.severity);
              const sevBg = getSeverityBg(issue.severity);
              const signals = issue.frustrationSignals;
              const dominantSignal = signals ? (
                signals.rageClicks !== undefined ? { icon: MousePointer, count: signals.rageClicks, label: "rage", color: "var(--critical)" } :
                signals.deadClicks !== undefined ? { icon: MousePointer, count: signals.deadClicks, label: "dead", color: "var(--warning)" } :
                signals.uTurns !== undefined ? { icon: Undo2, count: signals.uTurns, label: "u-turn", color: "var(--info)" } :
                null
              ) : null;
              return (
                <Link
                  key={issue.id}
                  href={`/issues/${issue.id}`}
                  className="grid grid-cols-[80px_1fr_100px_120px_90px_70px_80px_80px_90px] gap-2 px-4 py-3 items-center border-b border-border-subtle hover:bg-bg-hover transition-colors group"
                  style={{ borderLeft: `4px solid ${sevColor}`, transitionDuration: "var(--duration-micro)" }}
                >
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold uppercase tracking-wider w-fit" style={{ color: sevColor, background: sevBg }}>
                    {issue.severity}
                  </span>
                  <span className="text-[13px] font-medium text-text-primary truncate group-hover:text-accent transition-colors">{issue.title}</span>
                  <span className="text-[12px] text-text-secondary truncate">{issue.page}</span>
                  <span className="text-[12px] font-mono text-text-secondary truncate">{issue.component}</span>
                  <span className="text-[12px] font-mono text-text-primary flex items-center gap-1">
                    <Users className="w-3 h-3 text-text-tertiary" />
                    {formatNumber(issue.affectedUsers)}
                  </span>
                  <span className="text-[12px] font-mono font-medium flex items-center gap-0.5">
                    {issue.trend > 0 ? <TrendingUp className="w-3 h-3" style={{ color: "var(--critical)" }} /> : issue.trend < 0 ? <TrendingDown className="w-3 h-3" style={{ color: "var(--accent)" }} /> : null}
                    <span style={{ color: issue.trend > 0 ? "var(--critical)" : issue.trend < 0 ? "var(--accent)" : "var(--text-tertiary)" }}>
                      {issue.trend > 0 ? "+" : ""}{issue.trend}%
                    </span>
                  </span>
                  {dominantSignal ? (
                    <span className="flex items-center gap-1 text-[11px] font-mono" style={{ color: dominantSignal.color }}>
                      <dominantSignal.icon className="w-3 h-3" />
                      {formatNumber(dominantSignal.count)}
                    </span>
                  ) : (
                    <span className="text-[11px] text-text-tertiary">—</span>
                  )}
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-medium capitalize w-fit" style={{
                    color: issue.status === "open" ? "var(--warning)" : issue.status === "resolved" ? "var(--accent)" : "var(--info)",
                    background: issue.status === "open" ? "var(--warning-dim)" : issue.status === "resolved" ? "var(--accent-dim)" : "var(--info-dim)",
                  }}>
                    {issue.status}
                  </span>
                  <span className="text-[12px] text-text-tertiary">{formatDate(issue.lastDetected)}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
