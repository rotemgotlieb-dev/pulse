import { describe, it, expect } from "vitest";

describe("vitest harness", () => {
  it("runs", () => {
    expect(1 + 1).toBe(2);
  });

  it("has jsdom DOM", () => {
    const div = document.createElement("div");
    div.textContent = "hello";
    expect(div.textContent).toBe("hello");
  });

  it("resolves @ alias", async () => {
    const { cn } = await import("@/lib/utils");
    expect(cn("a", "b")).toBe("a b");
  });

  it("resolves Pulse helpers from @/lib/utils (preserved post-shadcn)", async () => {
    const { computeZoneRadius, getSeverityColor, formatNumber } = await import(
      "@/lib/utils"
    );
    expect(computeZoneRadius(100, [50, 100, 200])).toBeGreaterThan(0);
    expect(getSeverityColor("critical")).toBe("var(--sev-critical)");
    expect(formatNumber(1500)).toBe("1.5k");
  });
});
