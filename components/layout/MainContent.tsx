"use client";

import { useSidebar } from "./SidebarContext";

export function MainContent({ children }: { children: React.ReactNode }) {
  const { isCollapsed } = useSidebar();

  return (
    <main
      className="flex-1 transition-all duration-300"
      style={{
        marginLeft: isCollapsed ? "var(--sidebar-collapsed)" : "var(--sidebar-width)",
        transitionTimingFunction: "var(--ease-out)",
      }}
    >
      <div className="max-w-[var(--content-max)] mx-auto px-6 py-8">
        {children}
      </div>
    </main>
  );
}
