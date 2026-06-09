export type ScanTab = "url" | "figma";

export type ValidationResult =
  | { ok: true; normalized: string; targetLabel: string }
  | { ok: false; reason: string };

export function validateScanTarget(
  raw: string,
  tab: ScanTab,
): ValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: false, reason: "Required" };

  try {
    const url = new URL(trimmed);
    if (tab === "figma" && !/figma\.com/i.test(url.hostname)) {
      return { ok: false, reason: "Expected a figma.com URL" };
    }
    return {
      ok: true,
      normalized: url.toString().replace(/\/$/, ""),
      targetLabel:
        tab === "figma"
          ? url.pathname.split("/").pop() || url.hostname
          : url.hostname,
    };
  } catch {
    return { ok: false, reason: "Not a valid URL" };
  }
}
