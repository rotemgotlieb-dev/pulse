"use client";

/**
 * SettingsWireframe — two-column settings page skeleton.
 *
 * Left rail (200 px): six nav rows; one carries an `--accent` left border to
 * indicate active selection. Right panel: section header + three form rows
 * (label + input/toggle), followed by a second section with two more rows.
 *
 * The friction zones live on the toggle row (ISS-010) and on an input row
 * (ISS-004 / ISS-016).
 */

import {
  WireframeBar,
  WireframeInput,
  WireframeToggle,
} from "./wireframePrimitives";

const NAV_ITEMS = [
  { width: "70%", active: false },
  { width: "55%", active: false },
  { width: "62%", active: true }, // active row
  { width: "48%", active: false },
  { width: "66%", active: false },
  { width: "52%", active: false },
];

function FormRow({
  control = "input",
  toggleOn = false,
}: {
  control?: "input" | "toggle";
  toggleOn?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24,
        paddingTop: 14,
        paddingBottom: 14,
        borderBottom: "1px solid var(--warm-gray-50)",
      }}
    >
      <div style={{ flexBasis: "40%", display: "flex", flexDirection: "column", gap: 6 }}>
        <WireframeBar width="70%" height={8} opacity={0.55} />
        <WireframeBar width="90%" height={6} opacity={0.3} />
      </div>
      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
        {control === "input" ? <WireframeInput width="60%" /> : <WireframeToggle on={toggleOn} />}
      </div>
    </div>
  );
}

export function SettingsWireframe() {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        gap: 24,
      }}
    >
      {/* Left nav */}
      <aside
        style={{
          width: 180,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 4,
          paddingTop: 24,
        }}
      >
        {NAV_ITEMS.map((item, i) => (
          <div
            key={i}
            style={{
              borderLeft: item.active ? "2px solid var(--accent)" : "2px solid transparent",
              paddingLeft: 12,
              paddingTop: 10,
              paddingBottom: 10,
              background: item.active ? "var(--cream)" : "transparent",
              borderTopRightRadius: 6,
              borderBottomRightRadius: 6,
            }}
          >
            <WireframeBar
              width={item.width}
              height={8}
              opacity={item.active ? 0.7 : 0.4}
            />
          </div>
        ))}
      </aside>

      {/* Right panel */}
      <section
        style={{
          flex: 1,
          background: "var(--cream)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 14,
          padding: "28px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 28,
          minWidth: 0,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <WireframeBar width="35%" height={12} opacity={0.6} />
          <FormRow control="input" />
          <FormRow control="toggle" toggleOn />
          <FormRow control="input" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <WireframeBar width="40%" height={12} opacity={0.6} />
          <FormRow control="toggle" toggleOn={false} />
          <FormRow control="input" />
        </div>
      </section>
    </div>
  );
}
