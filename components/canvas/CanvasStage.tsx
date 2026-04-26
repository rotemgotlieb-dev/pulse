"use client";

/**
 * CanvasStage — switches the canvas-card content by active page.
 *
 * Phase 2: Task Board renders the procedural wireframe + breathing heatmap.
 * Phase 4: adds the DiagnosisOverlay (hover hit-targets + popover card +
 * leader line). Other pages still show the italic-serif placeholder so the
 * substrate work doesn't regress them.
 */

import { useMemo } from "react";
import issuesData from "@/data/issues.json";
import { TaskBoardWireframe } from "@/components/wireframes/TaskBoardWireframe";
import { HeatmapLayer, type HotZone } from "./HeatmapLayer";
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
};

export function CanvasStage({
  activePage,
  currentTime = 0,
  isDragging = false,
  openZoneId = null,
  onOpenZoneChange,
  onShowFix,
  fixedIssues,
  onRevert,
  onViewDetails,
}: StageProps) {
  if (activePage === "Task Board") {
    return (
      <TaskBoardSubstrate
        currentTime={currentTime}
        isDragging={isDragging}
        openZoneId={openZoneId}
        onOpenZoneChange={onOpenZoneChange ?? (() => {})}
        onShowFix={onShowFix ?? (() => {})}
        fixedIssues={fixedIssues}
        onRevert={onRevert}
        onViewDetails={onViewDetails}
      />
    );
  }

  return (
    <p
      className="text-center px-6"
      style={{
        fontFamily: "var(--font-serif)",
        fontStyle: "italic",
        fontSize: 32,
        lineHeight: 1.3,
        color: "var(--slate)",
      }}
    >
      {activePage} canvas — heatmap mounts here
    </p>
  );
}

function TaskBoardSubstrate({
  currentTime,
  isDragging,
  openZoneId,
  onOpenZoneChange,
  onShowFix,
  fixedIssues,
  onRevert,
  onViewDetails,
}: {
  currentTime: number;
  isDragging: boolean;
  openZoneId: string | null;
  onOpenZoneChange: (id: string | null) => void;
  onShowFix: (id: string) => void;
  fixedIssues?: string[];
  onRevert?: (id: string) => void;
  onViewDetails?: (id: string) => void;
}) {
  const taskBoardIssues = useMemo<Issue[]>(
    () => (issuesData as Issue[]).filter((i) => i.page === "Task Board"),
    [],
  );

  const zones = useMemo<HotZone[]>(
    () =>
      taskBoardIssues.map((i) => ({
        id: i.id,
        severity: i.severity,
        affectedUsers: i.affectedUsers,
        position: i.position,
        peakDayOffset: i.peakDayOffset,
      })),
    [taskBoardIssues],
  );

  const diagnosisZones = useMemo<DiagnosisZone[]>(
    () =>
      taskBoardIssues.map((i) => ({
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
      })),
    [taskBoardIssues],
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 32, // 32px inset inside the canvas card
      }}
    >
      <div style={{ position: "absolute", inset: 0 }}>
        <TaskBoardWireframe fixedIssues={fixedIssues} />
      </div>
      <HeatmapLayer
        zones={zones}
        currentTime={currentTime}
        isDragging={isDragging}
        fixedIssues={fixedIssues}
      />
      <DiagnosisOverlay
        zones={diagnosisZones}
        openZoneId={openZoneId}
        onOpenChange={onOpenZoneChange}
        onShowFix={onShowFix}
        fixedIssues={fixedIssues}
        onRevert={onRevert}
        onViewDetails={onViewDetails}
      />
    </div>
  );
}
