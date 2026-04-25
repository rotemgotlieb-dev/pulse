"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { formatNumber, getSeverityBg } from "@/lib/utils";

// Hardcoded colors for universal contrast in both themes
const DOT_COLORS: Record<string, { fill: string; glow: string }> = {
  critical: {
    fill: "#FF4444",
    glow: "0 0 8px rgba(255, 68, 68, 0.6), 0 0 16px rgba(255, 68, 68, 0.3)",
  },
  high: {
    fill: "#FF8C00",
    glow: "0 0 8px rgba(255, 140, 0, 0.5), 0 0 16px rgba(255, 140, 0, 0.25)",
  },
  medium: {
    fill: "#4A90FF",
    glow: "0 0 6px rgba(74, 144, 255, 0.4)",
  },
  low: {
    fill: "#888888",
    glow: "none",
  },
};

interface HotspotIssue {
  id: string;
  title: string;
  severity: string;
  component: string;
  affectedUsers: number;
  position: { x: number; y: number };
}

interface IssueHotspotProps {
  issue: HotspotIssue;
  isVisible: boolean;
  delay: number;
}

export function IssueHotspot({ issue, isVisible, delay }: IssueHotspotProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const colors = DOT_COLORS[issue.severity] || DOT_COLORS.low;
  const borderWidth = issue.severity === "critical" || issue.severity === "high" ? 3 : 2;

  useEffect(() => {
    return () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, []);

  const handleMouseEnter = () => {
    hoverTimer.current = setTimeout(() => setShowTooltip(true), 150);
  };

  const handleMouseLeave = () => {
    setShowTooltip(false);
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  };

  const showBelow = issue.position.y < 25;
  const tooltipAlign =
    issue.position.x > 80 ? "right" : issue.position.x < 20 ? "left" : "center";

  return (
    <div
      className="absolute z-20"
      style={{
        left: `${issue.position.x}%`,
        top: `${issue.position.y}%`,
        transform: "translate(-50%, -50%)",
        opacity: isVisible ? 1 : 0,
        scale: isVisible ? "1" : "0",
        transition: `opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, scale 300ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Pulse ring (critical & high only) */}
      {(issue.severity === "critical" || issue.severity === "high") && (
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            border: `2px solid ${colors.fill}`,
            animation: issue.severity === "critical"
              ? "hotspot-ring-critical 2s ease-out infinite"
              : "hotspot-ring-high 3s ease-out infinite",
          }}
        />
      )}

      {/* Center dot — solid circle with white border */}
      <div
        className={`w-[18px] h-[18px] rounded-full cursor-pointer ${
          issue.severity === "medium" ? "animate-[hotspot-breathe_3s_ease-in-out_infinite]" : ""
        }`}
        style={{
          background: colors.fill,
          border: `${borderWidth}px solid white`,
          boxShadow: colors.glow,
        }}
      />

      {/* Tooltip */}
      {showTooltip && (
        <Link
          href={`/issues/${issue.id}`}
          className={`absolute z-30 ${
            showBelow ? "top-full mt-3" : "bottom-full mb-3"
          }`}
          style={{
            left:
              tooltipAlign === "right"
                ? "auto"
                : "50%",
            right: tooltipAlign === "right" ? "-8px" : "auto",
            transform:
              tooltipAlign === "center"
                ? "translateX(-50%)"
                : tooltipAlign === "left"
                  ? "translateX(-20%)"
                  : "none",
            animation: "hotspot-tooltip-in 200ms ease-out forwards",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="rounded-[var(--radius-md)] px-3 py-2.5 min-w-[220px] max-w-[260px] border"
            style={{
              background: "var(--bg-overlay)",
              borderColor: "var(--border-default)",
              boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider"
                style={{ color: colors.fill, background: getSeverityBg(issue.severity) }}
              >
                {issue.severity}
              </span>
              <span className="text-[10px] font-mono text-text-tertiary">
                {issue.component}
              </span>
            </div>
            <p className="text-[11px] text-text-primary leading-snug line-clamp-2 mb-1.5">
              {issue.title}
            </p>
            <div className="flex items-center gap-1 text-[10px] text-text-tertiary">
              <Users className="w-2.5 h-2.5" />
              {formatNumber(issue.affectedUsers)} affected
            </div>
          </div>
          {/* Arrow */}
          <div
            className={`absolute ${
              showBelow ? "bottom-full" : "top-full"
            } w-0 h-0`}
            style={{
              left:
                tooltipAlign === "center"
                  ? "50%"
                  : tooltipAlign === "right"
                    ? "calc(100% - 20px)"
                    : "20%",
              transform: "translateX(-50%)",
              ...(showBelow
                ? {
                    borderLeft: "5px solid transparent",
                    borderRight: "5px solid transparent",
                    borderBottom: "5px solid var(--border-default)",
                  }
                : {
                    borderLeft: "5px solid transparent",
                    borderRight: "5px solid transparent",
                    borderTop: "5px solid var(--border-default)",
                  }),
            }}
          />
        </Link>
      )}
    </div>
  );
}
