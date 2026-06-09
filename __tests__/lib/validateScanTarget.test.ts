import { describe, it, expect } from "vitest";
import { validateScanTarget } from "@/lib/validateScanTarget";

describe("validateScanTarget", () => {
  it("accepts a well-formed URL on the url tab", () => {
    const r = validateScanTarget("https://app.acmecorp.com/dashboard", "url");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.normalized).toBe("https://app.acmecorp.com/dashboard");
  });

  it("rejects a non-URL on the url tab", () => {
    const r = validateScanTarget("not a url", "url");
    expect(r.ok).toBe(false);
  });

  it("accepts a Figma file URL on the figma tab", () => {
    const r = validateScanTarget(
      "https://figma.com/file/abc123/Library",
      "figma",
    );
    expect(r.ok).toBe(true);
  });

  it("rejects empty input on either tab", () => {
    expect(validateScanTarget("", "url").ok).toBe(false);
    expect(validateScanTarget("   ", "figma").ok).toBe(false);
  });

  it("derives a friendly target label for stage copy interpolation", () => {
    const r = validateScanTarget("https://app.acmecorp.com/dashboard", "url");
    if (r.ok) expect(r.targetLabel).toBe("app.acmecorp.com");
  });
});
