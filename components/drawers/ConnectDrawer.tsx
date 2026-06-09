"use client";

/**
 * ConnectDrawer — two-step "Connect a workspace" flow opened from the
 * Connect call-to-action in the upper-right of the canvas. Reuses the
 * homegrown Drawer primitive so the chrome, animations, focus model,
 * and Esc handling match the Components / Brief drawers.
 *
 * Step 1: source picker (Figma / Codebase / Production app).
 * Step 2: workspace picker (three mock workspaces from data/mock-workspaces.json).
 *
 * On confirm: writes the selected workspace id to localStorage under
 * `pulse_connected_workspace` and calls onConnected so the caller can
 * dismiss + show a success affordance. Honest interactivity — no fake
 * loading spinner, no "Coming soon" toast.
 */

import { useState } from "react";
import { Figma, Code2, Globe, Check, ChevronLeft } from "lucide-react";
import { Drawer } from "./Drawer";
import workspaces from "@/data/mock-workspaces.json";

type Source = "figma" | "codebase" | "production";

const SOURCES: { id: Source; Icon: typeof Figma; label: string; hint: string }[] = [
  {
    id: "figma",
    Icon: Figma,
    label: "Figma file",
    hint: "Connect a design system or library file to surface component-level friction.",
  },
  {
    id: "codebase",
    Icon: Code2,
    label: "Codebase",
    hint: "Point Pulse at a repo or Storybook URL to map issues onto your code components.",
  },
  {
    id: "production",
    Icon: Globe,
    label: "Production app",
    hint: "Add a tracking snippet to your live site so Pulse can listen to real user friction.",
  },
];

type Props = {
  open: boolean;
  onClose: () => void;
  reducedMotion?: boolean;
  /** Called when the user confirms a workspace; arg is the workspace id. */
  onConnected?: (workspaceId: string) => void;
};

export function ConnectDrawer({
  open,
  onClose,
  reducedMotion,
  onConnected,
}: Props) {
  const [source, setSource] = useState<Source | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  const reset = () => {
    setSource(null);
    setWorkspaceId(null);
  };

  const handleClose = () => {
    onClose();
    // Reset after the close animation finishes (Drawer animates out over 240ms).
    window.setTimeout(reset, 280);
  };

  const handleConfirm = () => {
    if (!workspaceId) return;
    try {
      localStorage.setItem("pulse_connected_workspace", workspaceId);
    } catch {
      // Privacy-mode / quota — proceed regardless so the UI doesn't stall.
    }
    onConnected?.(workspaceId);
    handleClose();
  };

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title={source === null ? "Connect a source" : "Pick a workspace"}
      eyebrow="Connect"
      subtitle={
        source === null
          ? "Pulse listens to real friction. Wire it up to start."
          : "Choose where Pulse should pull components from."
      }
      reducedMotion={reducedMotion}
    >
      <div style={{ padding: "20px 24px 28px" }}>
        {source === null ? (
          <SourcePicker onPick={setSource} />
        ) : (
          <WorkspacePicker
            sourceLabel={
              SOURCES.find((s) => s.id === source)?.label ?? "Source"
            }
            selectedId={workspaceId}
            onSelect={setWorkspaceId}
            onBack={() => setSource(null)}
            onConfirm={handleConfirm}
          />
        )}
      </div>
    </Drawer>
  );
}

function SourcePicker({ onPick }: { onPick: (s: Source) => void }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {SOURCES.map(({ id, Icon, label, hint }) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 14,
            padding: "16px 18px",
            background: "var(--paper)",
            border: "1px solid var(--warm-gray-50)",
            borderRadius: "var(--radius-md)",
            textAlign: "left",
            cursor: "pointer",
            transition: "background 120ms var(--ease-base), border-color 120ms var(--ease-base)",
            color: "var(--ink)",
            fontFamily: "var(--font-geist), sans-serif",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--cream)";
            e.currentTarget.style.borderColor = "var(--warm-gray-100)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "var(--paper)";
            e.currentTarget.style.borderColor = "var(--warm-gray-50)";
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: "var(--warm-gray-50)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <Icon size={17} strokeWidth={1.7} aria-hidden />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{label}</div>
            <div
              style={{
                fontSize: 12.5,
                color: "var(--graphite)",
                marginTop: 3,
                lineHeight: 1.4,
              }}
            >
              {hint}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

function WorkspacePicker({
  sourceLabel,
  selectedId,
  onSelect,
  onBack,
  onConfirm,
}: {
  sourceLabel: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <button
        type="button"
        onClick={onBack}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          background: "transparent",
          border: 0,
          color: "var(--graphite)",
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          letterSpacing: "0.04em",
          cursor: "pointer",
          padding: 0,
          alignSelf: "flex-start",
        }}
      >
        <ChevronLeft size={13} strokeWidth={2} aria-hidden />
        {sourceLabel}
      </button>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {workspaces.map((w) => {
          const isSelected = selectedId === w.id;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => onSelect(w.id)}
              aria-pressed={isSelected}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 16px",
                background: isSelected ? "var(--cream)" : "var(--paper)",
                border: `1px solid ${
                  isSelected ? "var(--accent)" : "var(--warm-gray-50)"
                }`,
                borderRadius: "var(--radius-md)",
                cursor: "pointer",
                transition: "border-color 140ms var(--ease-base), background 140ms var(--ease-base)",
                color: "var(--ink)",
                fontFamily: "var(--font-geist), sans-serif",
                textAlign: "left",
              }}
            >
              <div
                aria-hidden
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: w.thumbnailColor,
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{w.name}</div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--graphite)",
                    marginTop: 2,
                    fontFamily: "var(--font-mono)",
                    letterSpacing: "0.02em",
                  }}
                >
                  {w.componentCount} components
                </div>
              </div>
              {isSelected && (
                <Check
                  size={16}
                  strokeWidth={2}
                  color="var(--accent)"
                  aria-hidden
                />
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!selectedId}
        onClick={onConfirm}
        style={{
          marginTop: 4,
          padding: "12px 18px",
          background: selectedId ? "var(--ink)" : "var(--warm-gray-100)",
          color: selectedId ? "var(--paper)" : "var(--slate)",
          border: 0,
          borderRadius: "var(--radius-md)",
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 14,
          fontWeight: 600,
          cursor: selectedId ? "pointer" : "not-allowed",
          transition: "background 140ms var(--ease-base), color 140ms var(--ease-base)",
        }}
      >
        Connect
      </button>
    </div>
  );
}
