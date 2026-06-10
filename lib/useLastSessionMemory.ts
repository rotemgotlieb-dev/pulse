"use client";

/**
 * useLastSessionMemory — persists a small "where I left off" snapshot to
 * localStorage between visits so returning users land exactly where they
 * walked away. Read on mount, write debounced 200 ms after any change.
 *
 * Snapshot shape:
 *   - layer: which heatmap layer was active (friction/rage/dead/attention)
 *   - dateRangeKey: which scrubber pill ('today' | '7d' | '30d')
 *   - selectedIssueId: most recent flown-to issue id (or null)
 *   - openDrawer: 'components' | 'brief' | null
 *
 * The snapshot is intentionally surface-only — it never restores
 * mid-cascade state like an open Generate Fix modal. The principle is
 * "same room, same lights" not "frozen frame".
 *
 * Reads happen synchronously through a useState initializer (no flash of
 * default state on first paint). Writes are debounced because layer/
 * date-range/issue can change in tight bursts (J/K spam, layer cycle).
 */

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "pulse_session";
const DEBOUNCE_MS = 200;

export type SessionSnapshot = {
  layer?: "friction" | "rageClicks" | "deadClicks" | "attention";
  /** F2: active page tab. Restored over the severity-sorted default. */
  activePage?: string;
  dateRangeKey?: "today" | "7d" | "30d";
  selectedIssueId?: string | null;
  openDrawer?: "components" | "brief" | null;
};

function readSnapshot(): SessionSnapshot {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as SessionSnapshot;
    return {};
  } catch {
    // Corrupt JSON or localStorage blocked — degrade silently.
    return {};
  }
}

function writeSnapshot(snapshot: SessionSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Quota exceeded or private mode — ignore.
  }
}

export function useLastSessionMemory(): {
  snapshot: SessionSnapshot;
  update: (patch: Partial<SessionSnapshot>) => void;
} {
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() =>
    typeof window === "undefined" ? {} : readSnapshot(),
  );
  const timeoutRef = useRef<number | null>(null);

  // Memoized with empty deps because the closure only touches the stable
  // setSnapshot identity (React guarantees this) and the timeoutRef ref
  // object. Without useCallback, the consumer effect in app/page.tsx that
  // lists `update` as a dependency re-runs every render — and since the
  // effect calls update() → setState → re-render → new update identity,
  // it loops infinitely and trips the React maximum-update-depth guard.
  const update = useCallback((patch: Partial<SessionSnapshot>) => {
    setSnapshot((prev) => {
      const next = { ...prev, ...patch };
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        writeSnapshot(next);
        timeoutRef.current = null;
      }, DEBOUNCE_MS);
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { snapshot, update };
}
