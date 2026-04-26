"use client";

/**
 * Wireframe primitives — small HTML/CSS building blocks for the procedural
 * page-substrate wireframes (Onboarding, Settings, Dashboard, Project View).
 *
 * These intentionally do not use SVG: page-substrate wireframes are layout-
 * heavy (centered max-width forms, two-column layouts, four-up metric grids)
 * and HTML/flex/grid express that more cleanly than SVG transforms. The
 * blueprint vocabulary stays the same as TaskBoardWireframe — cream surfaces,
 * hairline `--warm-gray-100` borders, slate text bars at 35% opacity.
 *
 * No hex literals — every paint is a CSS variable.
 */

import type { CSSProperties, ReactNode } from "react";

const BAR_TEXT_OPACITY = 0.35;

export function WireframeBar({
  width = "100%",
  height = 6,
  opacity = BAR_TEXT_OPACITY,
  style,
}: {
  width?: number | string;
  height?: number;
  opacity?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden
      style={{
        width,
        height,
        background: "var(--slate)",
        opacity,
        borderRadius: height / 2,
        ...style,
      }}
    />
  );
}

export function WireframeCard({
  children,
  padding = 16,
  style,
}: {
  children?: ReactNode;
  padding?: number | string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 10,
        padding,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function WireframeButton({
  variant = "secondary",
  width = 96,
  style,
}: {
  variant?: "primary" | "secondary";
  width?: number | string;
  style?: CSSProperties;
}) {
  const isPrimary = variant === "primary";
  return (
    <div
      aria-hidden
      style={{
        width,
        height: 32,
        borderRadius: 999,
        background: isPrimary ? "var(--ink)" : "var(--cream)",
        border: isPrimary
          ? "1px solid var(--ink)"
          : "1px solid var(--warm-gray-100)",
        display: "grid",
        placeItems: "center",
        ...style,
      }}
    >
      <WireframeBar
        width={Math.max(28, (typeof width === "number" ? width : 96) * 0.45)}
        height={6}
        opacity={isPrimary ? 0.55 : 0.45}
        style={isPrimary ? { background: "var(--paper)" } : undefined}
      />
    </div>
  );
}

export function WireframeInput({
  width = "100%",
  style,
}: {
  width?: number | string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden
      style={{
        width,
        height: 38,
        background: "var(--paper)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 8,
        display: "flex",
        alignItems: "center",
        paddingLeft: 12,
        gap: 8,
        ...style,
      }}
    >
      {/* Cursor */}
      <span
        style={{
          display: "inline-block",
          width: 1,
          height: 14,
          background: "var(--graphite)",
          opacity: 0.7,
        }}
      />
      <WireframeBar width="40%" height={6} opacity={0.3} />
    </div>
  );
}

export function WireframeToggle({
  on = false,
  style,
}: {
  on?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden
      style={{
        width: 36,
        height: 20,
        borderRadius: 999,
        background: on ? "var(--ink)" : "var(--warm-gray-100)",
        border: "1px solid var(--warm-gray-100)",
        position: "relative",
        flexShrink: 0,
        transition: "background 200ms var(--ease-base)",
        ...style,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 1,
          left: on ? 17 : 1,
          width: 16,
          height: 16,
          borderRadius: 999,
          background: "var(--cream)",
          boxShadow: "0 1px 2px rgba(40,30,20,0.15)",
          transition: "left 200ms var(--ease-base)",
        }}
      />
    </div>
  );
}
