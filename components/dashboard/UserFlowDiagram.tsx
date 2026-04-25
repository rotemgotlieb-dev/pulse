"use client";

import { useState, useEffect, useCallback } from "react";
import { formatNumber } from "@/lib/utils";
import type { WireframePage } from "@/components/wireframes";

interface FlowNode {
  id: WireframePage;
  label: string;
  users: number;
  score: number;
  issues: number;
}

interface FlowEdge {
  from: WireframePage;
  to: WireframePage;
  percentage: number;
  dropOff: number;
}

const nodes: FlowNode[] = [
  { id: "Onboarding", label: "Onboarding", users: 12400, score: 69, issues: 3 },
  { id: "Dashboard", label: "Dashboard", users: 10800, score: 88, issues: 3 },
  { id: "Task Board", label: "Task Board", users: 9200, score: 71, issues: 5 },
  { id: "Project View", label: "Project View", users: 5600, score: 82, issues: 2 },
  { id: "Settings", label: "Settings", users: 3400, score: 76, issues: 3 },
];

const edges: FlowEdge[] = [
  { from: "Onboarding", to: "Dashboard", percentage: 87, dropOff: 13 },
  { from: "Dashboard", to: "Task Board", percentage: 85, dropOff: 15 },
  { from: "Task Board", to: "Project View", percentage: 61, dropOff: 39 },
  { from: "Project View", to: "Settings", percentage: 61, dropOff: 39 },
];

function getScoreColor(score: number): string {
  if (score >= 80) return "var(--accent)";
  if (score >= 60) return "var(--warning)";
  return "var(--critical)";
}

interface UserFlowDiagramProps {
  onPageSelect?: (page: WireframePage) => void;
  activePage?: WireframePage;
}

export function UserFlowDiagram({ onPageSelect, activePage }: UserFlowDiagramProps) {
  const [hoveredNode, setHoveredNode] = useState<WireframePage | null>(null);
  const [animationPhase, setAnimationPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setAnimationPhase(1), 100);
    const t2 = setTimeout(() => setAnimationPhase(2), 600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const handleClick = useCallback((page: WireframePage) => {
    onPageSelect?.(page);
  }, [onPageSelect]);

  const nodeWidth = 140;
  const nodeHeight = 72;
  const gap = 36;
  const totalWidth = nodes.length * nodeWidth + (nodes.length - 1) * gap;
  const svgHeight = 110;

  return (
    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-[14px] font-semibold text-text-primary">User Journey Flow</h3>
          <p className="text-[11px] text-text-tertiary mt-0.5">Primary navigation path across Streamline</p>
        </div>
        <span className="text-[10px] font-mono text-text-tertiary">
          {formatNumber(nodes[0].users)} users entered
        </span>
      </div>

      <div className="overflow-x-auto">
        <div style={{ minWidth: totalWidth + 20 }} className="relative">
          {/* SVG arrows layer */}
          <svg
            width={totalWidth + 20}
            height={svgHeight}
            className="absolute top-0 left-0"
            style={{ pointerEvents: "none" }}
          >
            {edges.map((edge, i) => {
              const x1 = 10 + i * (nodeWidth + gap) + nodeWidth;
              const x2 = 10 + (i + 1) * (nodeWidth + gap);
              const midX = (x1 + x2) / 2;
              const y = svgHeight / 2;
              const dimmed = hoveredNode !== null && hoveredNode !== edge.from && hoveredNode !== edge.to;

              return (
                <g
                  key={`${edge.from}-${edge.to}`}
                  style={{
                    opacity: animationPhase >= 2 ? (dimmed ? 0.2 : 1) : 0,
                    transition: "opacity 300ms ease",
                  }}
                >
                  {/* Arrow path */}
                  <path
                    d={`M ${x1} ${y} C ${midX} ${y}, ${midX} ${y}, ${x2} ${y}`}
                    fill="none"
                    stroke="var(--border-default)"
                    strokeWidth="2"
                    strokeDasharray={animationPhase >= 2 ? "0" : `${x2 - x1}`}
                    strokeDashoffset={animationPhase >= 2 ? "0" : `${x2 - x1}`}
                    style={{ transition: "stroke-dashoffset 500ms ease" }}
                  />
                  {/* Arrowhead */}
                  <polygon
                    points={`${x2 - 1},${y} ${x2 - 7},${y - 4} ${x2 - 7},${y + 4}`}
                    fill="var(--border-default)"
                  />
                  {/* Flow percentage */}
                  <text
                    x={midX}
                    y={y - 10}
                    textAnchor="middle"
                    className="text-[13px] font-mono font-semibold"
                    fill="var(--text-secondary)"
                  >
                    {edge.percentage}%
                  </text>
                  {/* Drop-off indicator */}
                  {edge.dropOff > 20 && (
                    <>
                      <line
                        x1={midX}
                        y1={y + 6}
                        x2={midX}
                        y2={y + 20}
                        stroke={edge.dropOff > 30 ? "var(--critical)" : "var(--warning)"}
                        strokeWidth="1.5"
                        strokeDasharray="3,2"
                        opacity="0.7"
                      />
                      {/* Downward arrow */}
                      <polygon
                        points={`${midX},${y + 24} ${midX - 3},${y + 20} ${midX + 3},${y + 20}`}
                        fill={edge.dropOff > 30 ? "var(--critical)" : "var(--warning)"}
                        opacity="0.7"
                      />
                      <text
                        x={midX}
                        y={y + 36}
                        textAnchor="middle"
                        className="text-[10px] font-mono font-semibold"
                        fill={edge.dropOff > 30 ? "var(--critical)" : "var(--warning)"}
                        opacity="0.9"
                      >
                        -{edge.dropOff}%
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Node cards */}
          <div className="relative flex gap-[36px] px-[10px]" style={{ height: svgHeight }}>
            {nodes.map((node, i) => {
              const isActive = activePage === node.id;
              const isHovered = hoveredNode === node.id;
              const dimmed = hoveredNode !== null && !isHovered;
              const scoreColor = getScoreColor(node.score);

              return (
                <button
                  key={node.id}
                  onClick={() => handleClick(node.id)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  className="flex-shrink-0 rounded-[var(--radius-md)] border p-3 text-left cursor-pointer transition-all"
                  style={{
                    width: nodeWidth,
                    height: nodeHeight,
                    marginTop: (svgHeight - nodeHeight) / 2,
                    background: isActive ? "var(--accent-dim)" : "var(--bg-hover)",
                    borderColor: isActive ? "var(--accent)" : isHovered ? "var(--border-default)" : "var(--border-subtle)",
                    opacity: animationPhase >= 1 ? (dimmed ? 0.35 : 1) : 0,
                    transform: animationPhase >= 1 ? "translateY(0)" : "translateY(8px)",
                    transition: "all 300ms var(--ease-out)",
                    transitionDelay: animationPhase >= 1 ? `${i * 80}ms` : "0ms",
                  }}
                >
                  <p className="text-[12px] font-semibold text-text-primary truncate leading-tight">{node.label}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-mono text-text-tertiary">{formatNumber(node.users)}</span>
                    <span className="text-[11px] font-mono font-semibold" style={{ color: scoreColor }}>{node.score}</span>
                  </div>
                  {node.issues > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: node.score < 75 ? "var(--critical)" : "var(--warning)" }} />
                      <span className="text-[9px] text-text-tertiary">{node.issues} issues</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
