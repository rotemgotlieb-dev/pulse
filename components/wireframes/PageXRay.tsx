"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { WireframeBase } from "./WireframeBase";
import { TaskBoardWireframe } from "./TaskBoardWireframe";
import { OnboardingWireframe } from "./OnboardingWireframe";
import { SettingsWireframe } from "./SettingsWireframe";
import { DashboardWireframe } from "./DashboardWireframe";
import { ProjectViewWireframe } from "./ProjectViewWireframe";
import { TeamMembersWireframe } from "./TeamMembersWireframe";
import { IssueHotspot } from "./IssueHotspot";
import { ScanLine } from "./ScanLine";
import { HeatmapOverlay } from "./HeatmapOverlay";

export type WireframePage = "Task Board" | "Onboarding" | "Settings" | "Dashboard" | "Project View" | "Team Members";
export type ViewMode = "heatmap" | "hotspots" | "clean";

interface Issue {
  id: string;
  title: string;
  severity: string;
  component: string;
  affectedUsers: number;
  position: { x: number; y: number };
}

interface PageXRayProps {
  page: WireframePage;
  issues: Issue[];
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  showControls?: boolean;
  className?: string;
  compact?: boolean;
}

const pageLabels: Record<WireframePage, string> = {
  "Task Board": "Task Board",
  "Onboarding": "Onboarding",
  "Settings": "Settings",
  "Dashboard": "Dashboard",
  "Project View": "Project View",
  "Team Members": "Team Members",
};

const wireframes: Record<WireframePage, React.FC> = {
  "Task Board": TaskBoardWireframe,
  "Onboarding": OnboardingWireframe,
  "Settings": SettingsWireframe,
  "Dashboard": DashboardWireframe,
  "Project View": ProjectViewWireframe,
  "Team Members": TeamMembersWireframe,
};

type ScanPhase = "scanning" | "revealing" | "complete";

export function PageXRay({
  page,
  issues,
  viewMode = "heatmap",
  onViewModeChange,
  showControls = true,
  className = "",
  compact = false,
}: PageXRayProps) {
  const [scanPhase, setScanPhase] = useState<ScanPhase>("scanning");
  const [hotspotsVisible, setHotspotsVisible] = useState(false);
  const [showBadge, setShowBadge] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const Wireframe = wireframes[page];

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const handleScanComplete = useCallback(() => {
    setScanPhase("revealing");

    // Heatmap fades in via CSS transition (800ms)
    // After 800ms, show badge
    const t1 = setTimeout(() => {
      setShowBadge(true);
      setScanPhase("complete");
    }, 800);

    const t2 = setTimeout(() => {
      setShowBadge(false);
    }, 3300);

    timersRef.current = [t1, t2];
  }, []);

  // Determine what's visible based on phase + viewMode
  const isHeatmapVisible =
    (scanPhase === "revealing" || scanPhase === "complete") &&
    viewMode === "heatmap";

  const areHotspotsActive =
    scanPhase === "complete" && viewMode === "hotspots";

  // When switching to hotspots mode, stagger them in
  useEffect(() => {
    if (areHotspotsActive) {
      const t = setTimeout(() => setHotspotsVisible(true), 50);
      return () => clearTimeout(t);
    } else {
      setHotspotsVisible(false);
    }
  }, [areHotspotsActive]);

  const issueCount = issues.length;

  return (
    <div className={`relative ${className}`}>
      <WireframeBase pageLabel={pageLabels[page]} className={compact ? "h-full" : ""}>
        <div className="relative w-full wireframe-content" style={{ aspectRatio: compact ? undefined : "16/9" }}>
          <Wireframe />

          {/* Canvas heatmap overlay */}
          <HeatmapOverlay
            issues={issues}
            visible={isHeatmapVisible}
          />

          {/* Hotspot overlays — only in hotspots mode after scan completes */}
          {viewMode === "hotspots" && scanPhase === "complete" &&
            issues.map((issue, i) => (
              <IssueHotspot
                key={issue.id}
                issue={issue}
                isVisible={hotspotsVisible}
                delay={i * 100}
              />
            ))}

          {/* Scan line animation */}
          <ScanLine onComplete={handleScanComplete} />

          {/* Scan complete badge */}
          {showBadge && issueCount > 0 && (
            <div
              className="absolute top-3 left-3 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-sm)]"
              style={{
                background: "var(--accent)",
                animation: "scan-badge-in 2.5s ease-out forwards",
              }}
            >
              <Check className="w-3 h-3 text-white" strokeWidth={3} />
              <span className="text-[11px] font-semibold text-white">
                {issueCount} issue{issueCount !== 1 ? "s" : ""} detected
              </span>
            </div>
          )}
        </div>
      </WireframeBase>

      {/* View mode toggles */}
      {showControls && onViewModeChange && scanPhase === "complete" && (
        <div className="absolute top-3 right-16 z-20 flex items-center bg-bg-card/80 rounded-[var(--radius-sm)] border border-border-subtle p-0.5 gap-0.5 backdrop-blur-sm">
          {(["heatmap", "hotspots", "clean"] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onViewModeChange(mode)}
              className={`px-2 py-1 rounded-[var(--radius-sm)] text-[10px] font-medium transition-all cursor-pointer capitalize ${
                viewMode === mode
                  ? "bg-accent-dim text-accent"
                  : "text-text-tertiary hover:text-text-secondary"
              }`}
              style={{ transitionDuration: "var(--duration-micro)" }}
            >
              {mode}
            </button>
          ))}
        </div>
      )}

      {/* Legend */}
      {showControls && viewMode !== "clean" && scanPhase === "complete" && (
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-3 text-[9px] text-text-tertiary">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "#FF4444" }} />
            Critical
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "#FF8C00" }} />
            High
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "#4A90FF" }} />
            Medium
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "#888888" }} />
            Low
          </span>
        </div>
      )}
    </div>
  );
}
