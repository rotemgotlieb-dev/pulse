"use client";

/**
 * OnboardingWireframe — centered 480px multi-step form skeleton.
 *
 * Recognizable as onboarding within a second: 4 progress dots up top with the
 * second filled, a heading bar, two stacked inputs, a row of toggles, and
 * Back / Continue buttons at the bottom. The hot zones land on the inputs
 * (ISS-005 — validation), the progress stepper (ISS-012), and the Continue
 * button (ISS-001 — disabled-state friction).
 */

import {
  WireframeBar,
  WireframeButton,
  WireframeInput,
  WireframeToggle,
} from "./wireframePrimitives";

export function OnboardingWireframe() {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        placeItems: "center",
      }}
    >
      <div
        style={{
          width: "min(480px, 80%)",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        {/* Progress dots */}
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {[0, 1, 2, 3].map((i) => {
            const active = i === 1;
            return (
              <span
                key={i}
                style={{
                  width: active ? 10 : 8,
                  height: active ? 10 : 8,
                  borderRadius: 999,
                  background: active ? "var(--accent)" : "var(--warm-gray-100)",
                  boxShadow: active
                    ? "0 0 0 1px var(--accent), 0 0 0 4px rgba(240,120,86,0.12)"
                    : undefined,
                }}
              />
            );
          })}
        </div>

        {/* Title + subtitle */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
          <WireframeBar width="60%" height={20} opacity={0.55} />
          <WireframeBar width="40%" height={10} opacity={0.35} />
        </div>

        {/* Inputs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <WireframeInput />
          <WireframeInput />
        </div>

        {/* Toggle row */}
        <div
          style={{
            display: "flex",
            gap: 28,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {[true, false, true].map((on, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flex: 1,
              }}
            >
              <WireframeToggle on={on} />
              <WireframeBar width="60%" height={6} opacity={0.4} />
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8,
          }}
        >
          <WireframeButton variant="secondary" width={84} />
          <WireframeButton variant="primary" width={140} />
        </div>
      </div>
    </div>
  );
}
