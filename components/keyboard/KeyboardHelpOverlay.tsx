"use client";

/**
 * KeyboardHelpOverlay — modal cheat-sheet for Pulse's global keyboard
 * surface. Opens on `?` (Shift+/), Esc to close.
 *
 * Built on the shadcn Dialog primitive (radix-ui under the hood) so we
 * get focus trapping, scroll lock, and Escape handling for free without
 * re-implementing them. Styled with Pulse tokens (no shadcn defaults).
 *
 * The hot key is registered by the caller via useKeyboardShortcuts —
 * this component is a pure controlled overlay.
 */

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type Shortcut = {
  combo: string;
  description: string;
};

const SECTIONS: { title: string; items: Shortcut[] }[] = [
  {
    title: "Navigate",
    items: [
      { combo: "/", description: "Focus the AI prompt" },
      { combo: "J", description: "Next issue" },
      { combo: "K", description: "Previous issue" },
      { combo: "Esc", description: "Close any open overlay" },
    ],
  },
  {
    title: "Heatmap layers",
    items: [
      { combo: "1", description: "Friction" },
      { combo: "2", description: "Rage clicks" },
      { combo: "3", description: "Dead clicks" },
      { combo: "4", description: "Attention" },
    ],
  },
  {
    title: "Time scrubber",
    items: [
      { combo: "← →", description: "Step 1 day (focus a playhead first)" },
      { combo: "PgUp PgDn", description: "Jump 3 days" },
      { combo: "Home / End", description: "Now / oldest day" },
      { combo: "Enter on +", description: "Drop a compare playhead" },
      { combo: "Esc", description: "Cancel compare, restore position" },
    ],
  },
  {
    title: "Help",
    items: [{ combo: "?", description: "Show this help overlay" }],
  },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function KeyboardHelpOverlay({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[480px]"
        style={{
          background: "var(--cream)",
          color: "var(--ink)",
          border: "1px solid var(--warm-gray-50)",
          boxShadow: "var(--shadow-float)",
          borderRadius: "var(--radius-md)",
          padding: "24px 28px",
        }}
      >
        <DialogHeader>
          <DialogTitle
            style={{
              fontFamily: "var(--font-mono-display)",
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: "-0.01em",
              color: "var(--ink)",
            }}
          >
            Keyboard shortcuts
          </DialogTitle>
          <DialogDescription
            style={{
              fontSize: 13,
              color: "var(--graphite)",
              marginTop: 2,
            }}
          >
            Move through Pulse without touching the mouse.
          </DialogDescription>
        </DialogHeader>
        <div
          style={{
            marginTop: 16,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h3
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--slate)",
                  marginBottom: 8,
                }}
              >
                {section.title}
              </h3>
              <ul
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  margin: 0,
                  padding: 0,
                  listStyle: "none",
                }}
              >
                {section.items.map((item) => (
                  <li
                    key={item.combo}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <span style={{ fontSize: 13, color: "var(--ink)" }}>
                      {item.description}
                    </span>
                    <kbd
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: "var(--warm-gray-50)",
                        color: "var(--ink)",
                        border: "1px solid var(--warm-gray-100)",
                        minWidth: 26,
                        textAlign: "center",
                        boxShadow: "0 1px 0 rgba(40, 30, 20, 0.04)",
                      }}
                    >
                      {item.combo}
                    </kbd>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p
          style={{
            marginTop: 18,
            fontSize: 11,
            color: "var(--slate)",
            fontFamily: "var(--font-mono)",
            letterSpacing: "0.02em",
          }}
        >
          Press Esc to close
        </p>
      </DialogContent>
    </Dialog>
  );
}
