import { describe, it, expect } from "vitest";
import { parseRecentSpike } from "@/lib/parseRecentSpike";

describe("parseRecentSpike", () => {
  it("parses a single positive spike", () => {
    expect(parseRecentSpike("+23%")).toBe(23);
  });

  it("parses a single negative spike", () => {
    expect(parseRecentSpike("-14%")).toBe(-14);
  });

  it("parses a single Unicode minus sign", () => {
    expect(parseRecentSpike("−14%")).toBe(-14);
  });

  it("returns the SECOND value for chained spikes (projected wins) per lock M1", () => {
    expect(parseRecentSpike("+23% → -84%")).toBe(-84);
    expect(parseRecentSpike("+50% -> -10%")).toBe(-10);
  });

  it("returns 0 for Steady", () => {
    expect(parseRecentSpike("Steady")).toBe(0);
  });

  it("returns null for malformed input", () => {
    expect(parseRecentSpike("definitely not a spike")).toBeNull();
    expect(parseRecentSpike("")).toBeNull();
    expect(parseRecentSpike("23")).toBeNull();
    expect(parseRecentSpike(null)).toBeNull();
    expect(parseRecentSpike(undefined)).toBeNull();
  });

  it("handles whitespace gracefully", () => {
    expect(parseRecentSpike("  +12%  ")).toBe(12);
    expect(parseRecentSpike("+23%  →  -84%")).toBe(-84);
  });
});
