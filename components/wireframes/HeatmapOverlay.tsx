"use client";

import { useRef, useEffect, useState } from "react";

interface HeatmapIssue {
  id: string;
  severity: string;
  position: { x: number; y: number };
}

interface HeatmapOverlayProps {
  issues: HeatmapIssue[];
  visible: boolean;
}

function severityWeight(s: string): number {
  switch (s) {
    case "critical": return 4;
    case "high": return 3;
    case "medium": return 2;
    default: return 1;
  }
}

function intensityToColor(value: number): { r: number; g: number; b: number } {
  // Thermal color scale: yellow → orange → red → deep red
  if (value < 64) return { r: 255, g: 255, b: 0 };
  if (value < 128) return { r: 255, g: Math.round(255 - (value - 64) * 2.5), b: 0 };
  if (value < 192) return { r: 255, g: Math.round(90 - (value - 128) * 1.4), b: 0 };
  return { r: Math.round(255 - (value - 192) * 0.5), g: 0, b: 0 };
}

function drawHeatmap(ctx: CanvasRenderingContext2D, width: number, height: number, issues: HeatmapIssue[]) {
  ctx.clearRect(0, 0, width, height);

  // Temp canvas for intensity accumulation
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = width;
  tempCanvas.height = height;
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) return;

  // Draw radial gradient blobs for each issue
  issues.forEach((issue) => {
    const x = (issue.position.x / 100) * width;
    const y = (issue.position.y / 100) * height;
    const weight = severityWeight(issue.severity);
    const radius = 40 + weight * 25;

    const gradient = tempCtx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(0, 0, 0, ${0.15 + weight * 0.08})`);
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    tempCtx.fillStyle = gradient;
    tempCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  });

  // Read intensity data and map to thermal colors
  const intensityData = tempCtx.getImageData(0, 0, width, height);
  const outputData = ctx.createImageData(width, height);

  for (let i = 0; i < intensityData.data.length; i += 4) {
    const intensity = intensityData.data[i + 3]; // Alpha channel = accumulated intensity
    if (intensity > 0) {
      const { r, g, b } = intensityToColor(intensity);
      outputData.data[i] = r;
      outputData.data[i + 1] = g;
      outputData.data[i + 2] = b;
      outputData.data[i + 3] = Math.min(intensity * 1.5, 180);
    }
  }

  ctx.putImageData(outputData, 0, 0);
}

export function HeatmapOverlay({ issues, visible }: HeatmapOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Observe container size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const { width, height } = entry.contentRect;
        setDimensions({ width: Math.round(width), height: Math.round(height) });
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Draw heatmap when dimensions or issues change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || dimensions.width === 0 || dimensions.height === 0) return;

    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (issues.length > 0) {
      drawHeatmap(ctx, dimensions.width, dimensions.height, issues);
    }
  }, [dimensions, issues]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none rounded-[var(--radius-lg)] overflow-hidden"
      style={{
        opacity: visible ? 0.55 : 0,
        transition: visible
          ? "opacity 800ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "opacity 300ms ease-in",
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full heatmap-canvas"
        style={{ mixBlendMode: "multiply" }}
      />
    </div>
  );
}
