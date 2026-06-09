"use client";

/**
 * LeftRail — global rail mounted on every primary surface (home + /scan).
 *
 * Phase 12: extracted from app/page.tsx so /scan can mount the same chrome
 * with a different active item. Adds a fourth icon (ScanLine) between
 * Components and Brief that routes to /scan.
 *
 * Drawer state is owned by whichever page currently mounts the rail.
 * On home (`activeRoute="dashboard"`) the Components + Brief icons toggle
 * their drawers in place. On /scan (`activeRoute="scan"`) those icons
 * route back to `/` and open the corresponding drawer there via a
 * URL-search-param hand-off (`?drawer=components` / `?drawer=brief`).
 *
 * The Scan icon is a route, never a drawer — it always navigates to
 * `/scan`. The home Dashboard icon routes to `/` (and clears any open
 * drawer when clicked from home).
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Layers, FileText, ScanLine } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export type DrawerId = "components" | "brief" | null;
export type RailRoute = "dashboard" | "scan";

type Props = {
  activeRoute: RailRoute;
  openDrawer?: DrawerId;
  onOpenDrawer?: (id: DrawerId) => void;
};

type Item = {
  Icon: typeof Activity;
  label: string;
  /** Highlighted when this matches `activeRoute`. */
  route: RailRoute;
  /** If set, clicking on home toggles this drawer; on /scan routes to
   *  `/?drawer=...` so the home page can open it on mount. */
  drawerId: Exclude<DrawerId, null> | null;
};

const ITEMS: Item[] = [
  { Icon: Activity, label: "Dashboard",  route: "dashboard", drawerId: null },
  { Icon: Layers,   label: "Components", route: "dashboard", drawerId: "components" },
  { Icon: ScanLine, label: "Scan a URL or Figma file", route: "scan", drawerId: null },
  { Icon: FileText, label: "Brief",      route: "dashboard", drawerId: "brief" },
];

export function LeftRail({ activeRoute, openDrawer = null, onOpenDrawer }: Props) {
  const router = useRouter();
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <aside
      className="shrink-0 border-r flex flex-col items-center"
      style={{
        width: "var(--rail-width)",
        borderColor: "var(--warm-gray-50)",
        background: "var(--paper)",
      }}
    >
      <div
        className="pt-6 pb-8 leading-none"
        style={{
          fontFamily: "var(--font-mono-display)",
          fontSize: 17,
          fontWeight: 600,
          letterSpacing: "-0.02em",
          color: "var(--ink)",
        }}
      >
        Pulse
      </div>
      <nav className="flex flex-col gap-2 mt-2">
        {ITEMS.map(({ Icon, label, route, drawerId }) => {
          const drawerOpen = drawerId !== null && openDrawer === drawerId;
          const isActive = route === activeRoute && !drawerOpen;

          const onClick = () => {
            if (drawerId) {
              if (activeRoute === "scan") {
                router.push(`/?drawer=${drawerId}`);
              } else {
                onOpenDrawer?.(openDrawer === drawerId ? null : drawerId);
              }
              return;
            }
            // Route-only items
            if (route === "scan") {
              if (activeRoute !== "scan") router.push("/scan");
              return;
            }
            // Dashboard
            if (activeRoute !== "dashboard") {
              router.push("/");
            } else {
              onOpenDrawer?.(null);
            }
          };

          const tooltipText = label === "Scan a URL or Figma file" ? label : label;
          return (
            <div
              key={label}
              style={{ position: "relative" }}
              onMouseEnter={() => setHovered(label)}
              onMouseLeave={() => setHovered((h) => (h === label ? null : h))}
              onFocus={() => setHovered(label)}
              onBlur={() => setHovered((h) => (h === label ? null : h))}
            >
              <button
                type="button"
                aria-label={label}
                aria-pressed={drawerOpen}
                onClick={onClick}
                className="relative grid place-items-center transition-colors"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: isActive || drawerOpen ? "var(--cream)" : "transparent",
                  color: isActive || drawerOpen ? "var(--ink)" : "var(--graphite)",
                  transitionDuration: "var(--dur-micro)",
                  transitionTimingFunction: "var(--ease-base)",
                  cursor: "pointer",
                  border: 0,
                }}
                onMouseEnter={(e) => {
                  if (!(isActive || drawerOpen)) e.currentTarget.style.color = "var(--ink)";
                }}
                onMouseLeave={(e) => {
                  if (!(isActive || drawerOpen)) e.currentTarget.style.color = "var(--graphite)";
                }}
              >
                <Icon size={18} strokeWidth={1.6} />
                {drawerOpen && (
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      top: 6,
                      right: 6,
                      width: 4,
                      height: 4,
                      borderRadius: 999,
                      background: "var(--accent)",
                    }}
                  />
                )}
              </button>
              <span
                role="tooltip"
                aria-hidden={hovered !== label}
                style={{
                  position: "absolute",
                  left: "calc(100% + 6px)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "var(--ink)",
                  color: "var(--paper)",
                  fontFamily: "var(--font-mono-display)",
                  fontSize: 11,
                  letterSpacing: "0.02em",
                  padding: "4px 8px",
                  borderRadius: 6,
                  whiteSpace: "nowrap",
                  boxShadow: "var(--shadow-card)",
                  opacity: hovered === label ? 1 : 0,
                  transition: "opacity 200ms var(--ease-base)",
                  pointerEvents: "none",
                  zIndex: 60,
                }}
              >
                {tooltipText}
              </span>
            </div>
          );
        })}
      </nav>
      <div style={{ marginTop: "auto", padding: "16px 0 16px" }}>
        <ThemeToggle />
      </div>
    </aside>
  );
}
