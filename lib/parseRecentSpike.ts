/**
 * Parses an `evidence.recentSpike` string into a numeric percent delta.
 *
 * Semantics per spec lock M1:
 *  - Single spike like "+23%" → 23
 *  - Chained spike like "+23% → -84%" → -84 (SECOND value, the projected)
 *  - "Steady" → 0
 *  - Malformed / empty / null / undefined → null
 *
 * The chained semantics mean an issue with a landed fix (positive original,
 * negative projected) ranks LOW in priority — fixed issues do not keep
 * resurfacing in Today's Priority.
 */
const SPIKE_RE = /([+\-−])(\d+(?:\.\d+)?)%/g;

export function parseRecentSpike(
  spike: string | null | undefined,
): number | null {
  if (spike === null || spike === undefined) return null;
  const trimmed = spike.trim();
  if (trimmed.length === 0) return null;
  if (trimmed === "Steady") return 0;

  const matches = Array.from(trimmed.matchAll(SPIKE_RE));
  if (matches.length === 0) return null;

  // Chained → take SECOND. Single → take first (which is also "last").
  const target = matches[matches.length - 1];
  const sign = target[1] === "+" ? 1 : -1;
  const magnitude = parseFloat(target[2]);
  return sign * magnitude;
}
