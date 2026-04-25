"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { getScoreColor, getSeverityColor, getSeverityBg } from "@/lib/utils";
import healthData from "@/data/ux-health-scores.json";
import issuesData from "@/data/issues.json";
import componentsData from "@/data/components.json";

interface CommandBarProps {
  onPageSelect?: (page: string) => void;
}

export function CommandBar({ onPageSelect }: CommandBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery("");
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        setQuery("");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const pages = Object.entries(healthData.pages).map(([name, trend]) => ({
    name,
    score: trend[trend.length - 1].score,
  }));

  const recentIssues = [...issuesData]
    .filter((i) => i.status === "open")
    .slice(0, 5);

  const worstComponents = [...componentsData]
    .sort((a, b) => a.health - b.health)
    .slice(0, 4);

  const q = query.toLowerCase();
  const filteredPages = q ? pages.filter((p) => p.name.toLowerCase().includes(q)) : pages;
  const filteredIssues = q
    ? recentIssues.filter((i) => i.title.toLowerCase().includes(q) || i.component.toLowerCase().includes(q))
    : recentIssues;
  const filteredComponents = q
    ? worstComponents.filter((c) => c.name.toLowerCase().includes(q))
    : worstComponents;

  return (
    <div ref={containerRef} className="relative">
      {/* Search bar */}
      <div
        className={`bg-bg-card border rounded-[var(--radius-md)] flex items-center h-[44px] px-4 cursor-text transition-all ${
          isOpen ? "border-accent" : "border-border-subtle hover:border-border-default"
        }`}
        style={{ transitionDuration: "var(--duration-micro)" }}
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => inputRef.current?.focus(), 50);
        }}
      >
        <Search className="w-4 h-4 text-text-tertiary flex-shrink-0 mr-3" />
        {isOpen ? (
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page, component, or issue..."
            className="flex-1 bg-transparent text-[13px] text-text-primary placeholder:text-text-tertiary outline-none"
            autoFocus
          />
        ) : (
          <span className="flex-1 text-[13px] text-text-tertiary">
            Jump to page, component, or issue...
          </span>
        )}
        {isOpen ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              setQuery("");
            }}
            className="text-text-tertiary hover:text-text-secondary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <span className="text-[11px] font-mono text-text-tertiary bg-bg-hover px-1.5 py-0.5 rounded-[var(--radius-sm)] border border-border-subtle">
            &Cmd;K
          </span>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute top-full left-0 right-0 mt-2 bg-bg-card/95 border border-border-default rounded-[var(--radius-lg)] overflow-hidden z-50 shadow-lg backdrop-blur-lg"
          style={{
            animation: "command-bar-expand 300ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
            maxHeight: "360px",
            overflowY: "auto",
          }}
        >
          {/* Pages */}
          {filteredPages.length > 0 && (
            <div className="p-3">
              <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider mb-2 px-2">
                Pages
              </p>
              {filteredPages.map((page) => (
                <button
                  key={page.name}
                  onClick={() => {
                    onPageSelect?.(page.name);
                    setIsOpen(false);
                    setQuery("");
                  }}
                  className="w-full flex items-center gap-3 px-2 py-2 rounded-[var(--radius-sm)] hover:bg-bg-hover transition-colors text-left cursor-pointer"
                  style={{ transitionDuration: "var(--duration-micro)" }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: getScoreColor(page.score) }}
                  />
                  <span className="text-[13px] text-text-primary flex-1">
                    {page.name}
                  </span>
                  <span
                    className="text-[12px] font-mono font-medium"
                    style={{ color: getScoreColor(page.score) }}
                  >
                    {page.score}
                  </span>
                </button>
              ))}
            </div>
          )}

          {filteredPages.length > 0 && filteredIssues.length > 0 && (
            <hr className="border-border-subtle mx-3" />
          )}

          {/* Recent Issues */}
          {filteredIssues.length > 0 && (
            <div className="p-3">
              <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider mb-2 px-2">
                Recent Issues
              </p>
              {filteredIssues.map((issue) => (
                <Link
                  key={issue.id}
                  href={`/issues/${issue.id}`}
                  onClick={() => {
                    setIsOpen(false);
                    setQuery("");
                  }}
                  className="flex items-center gap-2 px-2 py-2 rounded-[var(--radius-sm)] hover:bg-bg-hover transition-colors"
                  style={{ transitionDuration: "var(--duration-micro)" }}
                >
                  <span
                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider flex-shrink-0"
                    style={{
                      color: getSeverityColor(issue.severity),
                      background: getSeverityBg(issue.severity),
                    }}
                  >
                    {issue.severity}
                  </span>
                  <span className="text-[12px] text-text-primary truncate flex-1">
                    {issue.title}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {filteredIssues.length > 0 && filteredComponents.length > 0 && (
            <hr className="border-border-subtle mx-3" />
          )}

          {/* Components */}
          {filteredComponents.length > 0 && (
            <div className="p-3">
              <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider mb-2 px-2">
                Components
              </p>
              {filteredComponents.map((comp) => (
                <Link
                  key={comp.id}
                  href="/components-health"
                  onClick={() => {
                    setIsOpen(false);
                    setQuery("");
                  }}
                  className="flex items-center gap-3 px-2 py-2 rounded-[var(--radius-sm)] hover:bg-bg-hover transition-colors"
                  style={{ transitionDuration: "var(--duration-micro)" }}
                >
                  <span className="text-[12px] font-mono text-text-primary flex-1">
                    {comp.name}
                  </span>
                  <span
                    className="text-[11px] font-mono font-medium"
                    style={{ color: getScoreColor(comp.health) }}
                  >
                    {comp.health}
                  </span>
                  <span className="text-[10px] text-text-tertiary">
                    {comp.issueCount} issues
                  </span>
                </Link>
              ))}
            </div>
          )}

          {filteredPages.length === 0 && filteredIssues.length === 0 && filteredComponents.length === 0 && (
            <div className="p-6 text-center">
              <p className="text-[13px] text-text-tertiary">No results found</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
