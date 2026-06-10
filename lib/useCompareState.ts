"use client";

/**
 * useCompareState — the Pass 3 compare-mode state machine.
 *
 * Compare is a scoped drag-handle interaction, not a global mode: the
 * user pulls a "+" handle off the scrubber thumb to drop a second
 * playhead (`compareTime`), and the two thumbs define the two windows
 * being diffed. The main thumb (`currentTime`) stays owned by the page;
 * this hook only reads it for snapshots.
 *
 * Exit semantics, per the instrument-upgrade spec:
 *  - Esc → `cancelRestore()`: restores the main thumb to where it was
 *    when compare began. Esc must NOT silently commit timestamps.
 *  - "Exit compare" button → `exitKeep()`: drops the compare thumb and
 *    keeps the main thumb wherever the user left it.
 */

import { useCallback, useRef, useState } from "react";
import { TRACK_HOURS } from "@/lib/scrubberMetrics";

/** Default spawn distance between the thumbs, in hours (2 days). */
const SPAWN_OFFSET_HOURS = 48;

type Args = {
  /** Main thumb position, hours-ago. Owned by the caller. */
  currentTime: number;
  /** Used only by cancelRestore() to rewind the main thumb. */
  setCurrentTime: (hoursAgo: number) => void;
  /** Track length in hours. Defaults to the 7-day scrubber track. */
  totalHours?: number;
};

export type CompareState = {
  /** Compare thumb position, hours-ago. Null = compare mode off. */
  compareTime: number | null;
  isComparing: boolean;
  /** Spawn the compare thumb. `at` overrides the default 48h-older spawn. */
  enter: (at?: number) => void;
  /** Reposition the compare thumb (clamped to the track). */
  move: (hoursAgo: number) => void;
  /** Exit compare, keeping the main thumb where it is. */
  exitKeep: () => void;
  /** Exit compare, rewinding the main thumb to its position at enter. */
  cancelRestore: () => void;
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function useCompareState({
  currentTime,
  setCurrentTime,
  totalHours = TRACK_HOURS,
}: Args): CompareState {
  const [compareTime, setCompareTime] = useState<number | null>(null);
  // Main-thumb position captured at enter, so Esc can rewind it.
  const snapshotRef = useRef<number | null>(null);

  const isComparing = compareTime !== null;

  const enter = useCallback(
    (at?: number) => {
      if (compareTime !== null) return;
      snapshotRef.current = currentTime;
      // Prefer spawning on the older side (the natural "compare against
      // the past" gesture); fall back to newer when the track runs out.
      const spawn =
        at ??
        (currentTime + SPAWN_OFFSET_HOURS <= totalHours
          ? currentTime + SPAWN_OFFSET_HOURS
          : currentTime - SPAWN_OFFSET_HOURS);
      setCompareTime(clamp(spawn, 0, totalHours));
    },
    [compareTime, currentTime, totalHours],
  );

  const move = useCallback(
    (hoursAgo: number) => {
      // Guard: a move arriving after cancel/exit must not resurrect
      // compare mode (e.g. a still-captured pointer drag whose Esc
      // already tore the mode down — the snapshot is gone by then).
      setCompareTime((prev) =>
        prev === null ? null : clamp(hoursAgo, 0, totalHours),
      );
    },
    [totalHours],
  );

  const exitKeep = useCallback(() => {
    snapshotRef.current = null;
    setCompareTime(null);
  }, []);

  const cancelRestore = useCallback(() => {
    if (compareTime === null) return;
    if (snapshotRef.current !== null) {
      setCurrentTime(snapshotRef.current);
    }
    snapshotRef.current = null;
    setCompareTime(null);
  }, [compareTime, setCurrentTime]);

  return { compareTime, isComparing, enter, move, exitKeep, cancelRestore };
}
