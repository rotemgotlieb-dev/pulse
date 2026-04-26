"use client";

/**
 * CanvasStage — switches the canvas-card content by active page.
 *
 * Phase 6: every page (not just Task Board) renders a real wireframe + the
 * breathing heatmap + the hover diagnosis overlay. The morph-to-fix only
 * runs on ISS-002 (Task Board); other pages' "Show me the fix" CTAs are
 * intercepted earlier by app/page.tsx and surface a "Fix preview coming
 * soon" toast instead.
 */

import type { ComponentType } from "react";
import { useMemo } from "react";
import issuesData from "@/data/issues.json";
import { TaskBoardWireframe } from "@/components/wireframes/TaskBoardWireframe";
import { OnboardingWireframe } from "@/components/wireframes/OnboardingWireframe";
import { SettingsWireframe } from "@/components/wireframes/SettingsWireframe";
import { DashboardWireframe } from "@/components/wireframes/DashboardWireframe";
import { ProjectViewWireframe } from "@/components/wireframes/ProjectViewWireframe";
import { HeatmapLayer, type HotZone, type LayerIntensities } from "./HeatmapLayer";
import type { HeatmapLayerId } from "./LayerToggle";
import { DiagnosisOverlay, type DiagnosisZone } from "@/components/diagnosis/DiagnosisOverlay";
import type { Severity } from "@/lib/utils";

type Issue = {
  id: string;
  page: string;
  title: string;
  severity: Severity;
  affectedUsers: number;
  position: { x: number; y: number };
  peakDayOffset: number;
  diagnosis: string;
  uxPrinciple: string;
  component: string;
  wcagCriteria: string | null;
  layerIntensities: LayerIntensities;
};

type StageProps = {
  activePage: string;
  /** Hours ago: 0 = now, 168 = 7 days ago. */
  currentTime?: number;
  isDragging?: boolean;
  /** Externally-controlled diagnosis card target (also driven by AI fly). */
  openZoneId?: string | null;
  onOpenZoneChange?: (id: string | null) => void;
  onShowFix?: (id: string) => void;
  /** Issue ids whose substrate + heatmap should render in fixed (post-morph) state. */
  fixedIssues?: string[];
  onRevert?: (id: string) => void;
  onViewDetails?: (id: string) => void;
  /** Active heatmap layer — friction (default), rage clicks, dead clicks, attention. */
  layer?: HeatmapLayerId;
};

/* Per-page wireframe component — keyed by issues.json `page` value. */
const WIREFRAMES: Record<string, ComponentType> = {
  Onboarding: OnboardingWireframe,
  Settings: SettingsWireframe,
  Dashboard: DashboardWireframe,
  "Project View": ProjectViewWireframe,
};

export function CanvasStage(props: StageProps) {
  if (props.activePage === "Task Board") {
    return <TaskBoardSubstrate {...props} />;
  }
  const Wireframe = WIREFRAMES[props.activePage];
  if (!Wireframe) {
    return (
      <p
        className="text-center px-6"
        style={{
          fontFamily: "var(--font-mono-display)",
          fontWeight: 500,
          fontSize: 18,
          letterSpacing: "-0.01em",
          color: "var(--slate)",
        }}
      >
        {props.activePage} canvas — heatmap mounts here
      </p>
    );
  }
  return <PageSubstrate {...props} Wireframe={Wireframe} />;
}

/* ─────────────────────────────────────────────────────────────────────── */

function TaskBoardSubstrate({
  currentTime = 0,
  isDragging = false,
  openZoneId = null,
  onOpenZoneChange,
  onShowFix,
  fixedIssues,
  onRevert,
  onViewDetails,
  layer = "friction",
}: StageProps) {
  const taskBoardIssues = useMemo<Issue[]>(
    () => (issuesData as Issue[]).filter((i) => i.page === "Task Board"),
    [],
  );
  const { zones, diagnosisZones } = useMemo(
    () => mapIssues(taskBoardIssues),
    [taskBoardIssues],
  );

  return (
    <div style={{ position: "absolute", inset: 32 }}>
      <div style={{ position: "absolute", inset: 0 }}>
        <TaskBoardWireframe fixedIssues={fixedIssues} />
      </div>
      <HeatmapLayer
        zones={zones}
        currentTime={currentTime}
        isDragging={isDragging}
        fixedIssues={fixedIssues}
        layer={layer}
      />
      <DiagnosisOverlay
        zones={diagnosisZones}
        openZoneId={openZoneId}
        onOpenChange={onOpenZoneChange ?? (() => {})}
        onShowFix={onShowFix ?? (() => {})}
        fixedIssues={fixedIssues}
        onRevert={onRevert}
        onViewDetails={onViewDetails}
        layer={layer}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function PageSubstrate({
  activePage,
  currentTime = 0,
  isDragging = false,
  openZoneId = null,
  onOpenZoneChange,
  onShowFix,
  fixedIssues,
  onRevert,
  onViewDetails,
  layer = "friction",
  Wireframe,
}: StageProps & { Wireframe: ComponentType }) {
  const pageIssues = useMemo<Issue[]>(
    () => (issuesData as Issue[]).filter((i) => i.page === activePage),
    [activePage],
  );
  const { zones, diagnosisZones } = useMemo(() => mapIssues(pageIssues), [pageIssues]);

  return (
    <div style={{ position: "absolute", inset: 32 }}>
      <div style={{ position: "absolute", inset: 0 }}>
        <Wireframe />
      </div>
      <HeatmapLayer
        zones={zones}
        currentTime={currentTime}
        isDragging={isDragging}
        fixedIssues={fixedIssues}
        layer={layer}
      />
      <DiagnosisOverlay
        zones={diagnosisZones}
        openZoneId={openZoneId}
        onOpenChange={onOpenZoneChange ?? (() => {})}
        onShowFix={onShowFix ?? (() => {})}
        fixedIssues={fixedIssues}
        onRevert={onRevert}
        onViewDetails={onViewDetails}
        layer={layer}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function mapIssues(pageIssues: Issue[]): {
  zones: HotZone[];
  diagnosisZones: DiagnosisZone[];
} {
  const zones: HotZone[] = pageIssues.map((i) => ({
    id: i.id,
    severity: i.severity,
    affectedUsers: i.affectedUsers,
    position: i.position,
    peakDayOffset: i.peakDayOffset,
    layerIntensities: i.layerIntensities,
  }));
  const diagnosisZones: DiagnosisZone[] = pageIssues.map((i) => ({
    id: i.id,
    title: i.title,
    severity: i.severity,
    component: i.component,
    diagnosis: i.diagnosis,
    uxPrinciple: i.uxPrinciple,
    wcagCriteria: i.wcagCriteria,
    affectedUsers: i.affectedUsers,
    position: i.position,
    page: i.page,
  }));
  return { zones, diagnosisZones };
}
