import { describe, it, expect } from "vitest";
import { getMostRecentMondaySunday } from "@/lib/weekRange";

describe("getMostRecentMondaySunday", () => {
  it("returns Monday-Sunday range for the week containing the given date", () => {
    // Wednesday May 28 2025 → week starts Monday May 26
    const r = getMostRecentMondaySunday(new Date(2025, 4, 28));
    expect(r.label).toBe("Week of May 26 · June 1, 2025");
  });

  it("returns the same week when called with a Monday", () => {
    const r = getMostRecentMondaySunday(new Date(2025, 4, 26));
    expect(r.start.getDate()).toBe(26);
    expect(r.end.getDate()).toBe(1); // Sunday June 1
  });

  it("uses middle dot separator (not em dash)", () => {
    const r = getMostRecentMondaySunday(new Date(2025, 4, 28));
    expect(r.label.includes("—")).toBe(false);
    expect(r.label.includes("·")).toBe(true);
  });
});
