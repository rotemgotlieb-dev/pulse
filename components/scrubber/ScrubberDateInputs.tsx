"use client";

/**
 * ScrubberDateInputs — keyboard- and assistive-tech-friendly alternative
 * to dragging the scrubber thumb.
 *
 * WCAG 2.5.7 (Dragging Movements) requires a single-pointer / non-drag
 * alternative for any drag-only control. This component renders two
 * native <input type="date"> controls behind a disclosure button so they
 * don't crowd the primary UI but ARE always one Tab away.
 *
 * Conversion model: the scrubber's state is "hours-ago" scalars. We map
 * the end-date and the start-date to that scalar via dateToHoursAgo,
 * keeping the source of truth in the parent component.
 *
 * The two inputs are LIVE-synced. Changing "End" moves the scrubber's
 * position; changing "Start" widens / narrows the window. Pass 1 only
 * exposes End (single-thumb model); Pass 3 will activate Start to drive
 * the compare-from time.
 */

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  dateToHoursAgo,
  hoursAgoToDate,
} from "@/lib/scrubberMetrics";

type Props = {
  /** Current scrubber position in hours-ago (single-thumb). */
  endHoursAgo: number;
  /** Callback fired when the user picks a new End date. */
  onEndChange: (hoursAgo: number) => void;
  /** Length of the visible window in hours (Pass 1 reads only, no setter). */
  windowHours: number;
};

function toDateInputValue(d: Date): string {
  // YYYY-MM-DD in local time — matches native input format.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromDateInputValue(s: string): Date | null {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function ScrubberDateInputs({
  endHoursAgo,
  onEndChange,
  windowHours,
}: Props) {
  const [open, setOpen] = useState(false);
  const startId = useId();
  const endId = useId();

  const now = new Date();
  const endDate = hoursAgoToDate(endHoursAgo, now);
  const startDate = hoursAgoToDate(endHoursAgo + windowHours, now);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="scrubber-date-inputs"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          background: "transparent",
          border: "1px dashed var(--warm-gray-100)",
          borderRadius: 999,
          color: "var(--graphite)",
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.04em",
          cursor: "pointer",
        }}
      >
        <span>Set range manually</span>
        <ChevronDown
          size={12}
          strokeWidth={2}
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 160ms var(--ease-base, ease)",
          }}
          aria-hidden
        />
      </button>

      {open && (
        <div
          id="scrubber-date-inputs"
          role="group"
          aria-label="Set scrubber range manually"
          style={{
            marginTop: 10,
            display: "flex",
            gap: 16,
            alignItems: "flex-end",
            padding: "10px 12px",
            background: "var(--paper)",
            border: "1px solid var(--warm-gray-50)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <label
            htmlFor={startId}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              fontSize: 11,
              color: "var(--slate)",
              fontFamily: "var(--font-mono), monospace",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Start
            <input
              id={startId}
              type="date"
              value={toDateInputValue(startDate)}
              max={toDateInputValue(endDate)}
              readOnly
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 13,
                padding: "4px 6px",
                border: "1px solid var(--warm-gray-100)",
                borderRadius: 6,
                background: "var(--cream)",
                color: "var(--graphite)",
              }}
              aria-readonly
              title="Start date is derived from End minus the window length"
            />
          </label>

          <label
            htmlFor={endId}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              fontSize: 11,
              color: "var(--slate)",
              fontFamily: "var(--font-mono), monospace",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            End
            <input
              id={endId}
              type="date"
              value={toDateInputValue(endDate)}
              max={toDateInputValue(now)}
              onChange={(e) => {
                const parsed = fromDateInputValue(e.target.value);
                if (!parsed) return;
                const next = Math.max(0, dateToHoursAgo(parsed, now));
                onEndChange(next);
              }}
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 13,
                padding: "4px 6px",
                border: "1px solid var(--warm-gray-100)",
                borderRadius: 6,
                background: "var(--cream)",
                color: "var(--ink)",
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
