"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  AlertCircle,
  Boxes,
  FileText,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useSidebar } from "./SidebarContext";
import clsx from "clsx";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/issues", label: "Issues", icon: AlertCircle },
  { href: "/components-health", label: "Components", icon: Boxes },
  { href: "/brief", label: "Weekly Brief", icon: FileText },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { isCollapsed, toggle } = useSidebar();

  return (
    <aside
      className="fixed left-0 top-0 h-screen bg-bg-card border-r border-border-subtle flex flex-col z-50 transition-all duration-300"
      style={{
        width: isCollapsed ? "var(--sidebar-collapsed)" : "var(--sidebar-width)",
        transitionTimingFunction: "var(--ease-out)",
      }}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-border-subtle">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-[var(--radius-md)] bg-accent flex items-center justify-center flex-shrink-0">
            <LayoutDashboard className="w-4 h-4 text-bg-app" strokeWidth={2.5} />
          </div>
          {!isCollapsed && (
            <span className="text-[18px] font-semibold tracking-tight text-text-primary whitespace-nowrap">
              Pulse
            </span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={clsx(
                "flex items-center gap-3 py-2.5 rounded-[var(--radius-md)] text-[14px] font-medium transition-all",
                isCollapsed ? "justify-center px-2" : "px-3",
                isActive
                  ? "bg-accent-dim text-accent border-l-2 border-accent"
                  : "text-text-secondary hover:bg-bg-hover hover:text-text-primary border-l-2 border-transparent"
              )}
              style={{ transitionDuration: "var(--duration-micro)" }}
            >
              <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
              {!isCollapsed && item.label}
            </Link>
          );
        })}
      </nav>

      {/* Theme Toggle */}
      <div className="px-2 pb-2">
        <button
          onClick={toggleTheme}
          title={isCollapsed ? (theme === "dark" ? "Light Mode" : "Dark Mode") : undefined}
          className={clsx(
            "flex items-center gap-3 w-full py-2.5 rounded-[var(--radius-md)] text-[14px] font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-all cursor-pointer",
            isCollapsed ? "justify-center px-2" : "px-3"
          )}
          style={{ transitionDuration: "var(--duration-micro)" }}
        >
          {theme === "dark" ? (
            <Sun className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
          ) : (
            <Moon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
          )}
          {!isCollapsed && (theme === "dark" ? "Light Mode" : "Dark Mode")}
        </button>
      </div>

      {/* Collapse Toggle */}
      <div className="px-2 pb-2">
        <button
          onClick={toggle}
          className={clsx(
            "flex items-center gap-3 w-full py-2.5 rounded-[var(--radius-md)] text-[14px] font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-all cursor-pointer",
            isCollapsed ? "justify-center px-2" : "px-3"
          )}
          style={{ transitionDuration: "var(--duration-micro)" }}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
          ) : (
            <PanelLeftClose className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
          )}
          {!isCollapsed && "Collapse"}
        </button>
      </div>

      {/* Footer */}
      {!isCollapsed && (
        <div className="px-4 py-4 border-t border-border-subtle">
          <p className="text-[11px] text-text-tertiary">
            Analyzing <span className="text-text-secondary">Streamline</span>
          </p>
        </div>
      )}
    </aside>
  );
}
