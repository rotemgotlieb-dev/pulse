"use client";

/**
 * CanvasStage — switches the canvas-card content by active page.
 *
 * Phase 2: Task Board renders the procedural wireframe + breathing heatmap.
 * Other pages still show the italic-serif placeholder so the substrate work
 * doesn't regress them.
 */

import { useMemo } from "react";
import issuesData from "@/data/issues.json";
import { TaskBoardWireframe } from "@/components/wireframes/TaskBoardWireframe";
import { HeatmapLayer, type HotZone } from "./HeatmapLayer";
import type { Severity } from "@/lib/utils";

type Issue = {
  id: string;
  page: string;
  severity: Severity;
  affectedUsers: number;
  position: { x: number; y: number };
  peakDayOffset: number;
};

type StageProps = {
  activePage: string;
  /** Hours ago: 0 = now, 168 = 7 days ago. */
  currentTime?: number;
  isDragging?: boolean;
};

export function CanvasStage({ activePage, currentTime = 0, isDragging = false }: StageProps) {
  if (activePage === "Task Board") {
    return <TaskBoardSubstrate currentTime={currentTime} isDragging={isDragging} />;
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
}: {
  currentTime: number;
  isDragging: boolean;
}) {
  const zones = useMemo<HotZone[]>(() => {
    return (issuesData as Issue[])
      .filter((i) => i.page === "Task Board")
      .map((i) => ({
        id: i.id,
        severity: i.severity,
        affectedUsers: i.affectedUsers,
        position: i.position,
        peakDayOffset: i.peakDayOffset,
      }));
  }, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 32, // 32px inset inside the canvas card
      }}
    >
      <div style={{ position: "absolute", inset: 0 }}>
        <TaskBoardWireframe />
      </div>
      <HeatmapLayer
        zones={zones}
        currentTime={currentTime}
        isDragging={isDragging}
      />
    </div>
  );
}
