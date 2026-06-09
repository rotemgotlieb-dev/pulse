"use client";

/**
 * DiagnosisOverlay — orchestrates hover hit-targets, the popover diagnosis
 * card, and the leader line. Lives inside the heatmap container so its
 * coordinate system matches the heatmap exactly (zone positions are 0–100
 * percentages of this container).
 *
 * `openZoneId` is fully owned by the parent so the AI cursor-fly can open
 * a zone after its choreography completes. Hover delays (120 ms open,
 * 200 ms close grace) live here — the parent should pass simple `null`
 * or an issue id; the overlay applies the timing curve.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { computeZoneRadius } from "@/lib/utils";
import { DiagnosisCard, type DiagnosisCardData } from "./DiagnosisCard";
import { LeaderLine } from "./LeaderLine";
import type { HeatmapLayerId } from "@/components/canvas/LayerToggle";

export type DiagnosisZone = DiagnosisCardData & {
  affectedUsers: number;
  position: { x: number; y: number };
  page: string;
};

const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 200;
const CARD_WIDTH = 320;
/** Bridge padding (px) — gives the cursor a forgiving "tube" between the
 *  zone and the card so a slightly-off-axis movement doesn't fall outside
 *  the bridge. 24 px reads as ample without bleeding into adjacent zones. */
const BRIDGE_PAD = 24;
// Phase 7b: cards grew ~80-120 px taller. The estimate is only used for
// first-paint placement before useLayoutEffect refines it from offsetHeight.
const CARD_HEIGHT_EST = 360;

type Props = {
  zones: DiagnosisZone[];
  openZoneId: string | null;
  onOpenChange: (id: string | null) => void;
  onShowFix: (id: string) => void;
  /** Phase 9 — secondary "Apply fix here" CTA on broken cards. Triggers the
   *  in-place morph rather than navigating to the deep-dive page. */
  onApplyFix?: (id: string) => void;
  fixedIssues?: string[];
  onRevert?: (id: string) => void;
  onViewDetails?: (id: string) => void;
  /** Click on the Compare side-by-side affordance — parent decides whether
   *  to open the compare overlay or surface a coming-soon toast. */
  onCompare?: (id: string) => void;
  /** Click on a related-issue chip — parent handles scrubber jump + open. */
  onRelatedClick?: (id: string) => void;
  layer?: HeatmapLayerId;
  reducedMotion?: boolean;
};

type Placement = {
  left: number;
  top: number;
  side: "right" | "left" | "below";
  leaderFrom: { x: number; y: number };
};

/**
 * Card placement: right → left → below.
 *
 * The canvas card's right edge sits 32 px past the heatmap container, then
 * a 40 px grid gap to the side panel. We allow the card to extend up to
 * `OVERFLOW_BUFFER` past the container (into that 72 px corridor) before
 * giving up on a side placement and falling to BELOW. That corridor is
 * empty visual real estate at 1440 ≥ widths, so the card lands cleanly
 * even for centered zones like KanbanColumn (50 %, 50 %) — without that
 * relaxation, RIGHT and LEFT both fail and BELOW gets clamped upward into
 * the zone, collapsing the leader line to ~0 px.
 *
 * The canvas card's `overflow: hidden` is NOT applied (set on the wrapper
 * in app/page.tsx), so the card can paint over the gap area without being
 * clipped at the canvas card boundary.
 */
const OVERFLOW_BUFFER = 72;

function placeCard(
  zoneCenter: { x: number; y: number },
  zoneRadius: number,
  cardWidth: number,
  cardHeight: number,
  container: { w: number; h: number },
): Placement {
  const gap = 24;
  const safeTop = (top: number) => Math.max(0, Math.min(container.h - cardHeight, top));
  const yMid = zoneCenter.y - cardHeight / 2;

  // Right — preferred. Allow extension into the right inset / grid gap.
  const rLeft = zoneCenter.x + zoneRadius + gap;
  if (rLeft + cardWidth <= container.w + OVERFLOW_BUFFER) {
    const top = safeTop(yMid);
    return {
      left: rLeft,
      top,
      side: "right",
      leaderFrom: { x: rLeft, y: top + cardHeight / 2 },
    };
  }
  // Left — same buffer on the other side.
  const lLeft = zoneCenter.x - zoneRadius - gap - cardWidth;
  if (lLeft >= -OVERFLOW_BUFFER) {
    const top = safeTop(yMid);
    return {
      left: lLeft,
      top,
      side: "left",
      leaderFrom: { x: lLeft + cardWidth, y: top + cardHeight / 2 },
    };
  }
  // Below — last resort. No clamp on top: if it extends past the canvas
  // card, the now-permissive overflow lets the lower portion render onto
  // the scrubber strip rather than collapsing into the zone.
  const bLeft = Math.max(0, Math.min(container.w - cardWidth, zoneCenter.x - cardWidth / 2));
  const bTop = zoneCenter.y + zoneRadius + gap;
  return {
    left: bLeft,
    top: bTop,
    side: "below",
    leaderFrom: { x: bLeft + cardWidth / 2, y: bTop },
  };
}

export function DiagnosisOverlay({
  zones,
  openZoneId,
  onOpenChange,
  onShowFix,
  onApplyFix,
  fixedIssues,
  onRevert,
  onViewDetails,
  onCompare,
  onRelatedClick,
  layer = "friction",
  reducedMotion = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [cardHeight, setCardHeight] = useState(CARD_HEIGHT_EST);

  // Track container size
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const update = () => {
      const r = el.getBoundingClientRect();
      setContainerSize({ w: r.width, h: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Refine card height once it has rendered
  useLayoutEffect(() => {
    if (cardRef.current) {
      const h = cardRef.current.offsetHeight;
      if (h && Math.abs(h - cardHeight) > 4) setCardHeight(h);
    }
  }, [openZoneId, cardHeight]);

  const cancelOpen = () => {
    if (openTimerRef.current) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };
  const cancelClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => () => { cancelOpen(); cancelClose(); }, []);

  const requestOpen = useCallback((id: string) => {
    cancelClose();
    if (openZoneId === id) return;
    if (openZoneId !== null) {
      // already open — switch immediately (cross-fade via DiagnosisCard remount)
      cancelOpen();
      onOpenChange(id);
      return;
    }
    cancelOpen();
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      onOpenChange(id);
    }, HOVER_OPEN_MS);
  }, [openZoneId, onOpenChange]);

  const requestClose = useCallback(() => {
    cancelOpen();
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onOpenChange(null);
    }, HOVER_CLOSE_MS);
  }, [onOpenChange]);

  const onCardEnter = () => cancelClose();
  const onCardLeave = () => requestClose();

  const allUsers = zones.map((z) => z.affectedUsers);
  const openZone = openZoneId ? zones.find((z) => z.id === openZoneId) ?? null : null;

  let placement: Placement | null = null;
  let zoneCenterPx: { x: number; y: number } | null = null;
  if (openZone && containerSize.w > 0 && containerSize.h > 0) {
    zoneCenterPx = {
      x: (openZone.position.x / 100) * containerSize.w,
      y: (openZone.position.y / 100) * containerSize.h,
    };
    const zoneRadius = computeZoneRadius(openZone.affectedUsers, allUsers);
    placement = placeCard(zoneCenterPx, zoneRadius, CARD_WIDTH, cardHeight, containerSize);
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none", // children opt in
      }}
    >
      {/* Hit-target layer — clipped to the heatmap container so a zone near
          the top edge (e.g. y=5%) does not stick out past the canvas card and
          intercept clicks on whatever sits above (page tabs, layer toggle).
          The diagnosis card + leader line are siblings of this clip, so they
          remain free to render into the right-gap corridor. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
      {zones.map((z) => {
        const r = computeZoneRadius(z.affectedUsers, allUsers);
        const size = r * 2;
        return (
          <button
            key={z.id}
            type="button"
            data-zone-id={z.id}
            aria-label={`Diagnosis: ${z.component} · ${z.title}`}
            onPointerEnter={() => requestOpen(z.id)}
            onPointerLeave={requestClose}
            onFocus={() => requestOpen(z.id)}
            onBlur={requestClose}
            style={{
              position: "absolute",
              left: `${z.position.x}%`,
              top: `${z.position.y}%`,
              transform: "translate(-50%, -50%)",
              width: size,
              height: size,
              borderRadius: 999,
              background: "transparent",
              border: 0,
              padding: 0,
              cursor: "pointer",
              pointerEvents: "auto",
              outline: "none",
            }}
          />
        );
      })}
      </div>

      {/* Hover bridge — Phase 10. An invisible rectangle spanning from the
          zone center to the card's leader-line attachment, padded `BRIDGE_PAD`
          on each side, that participates in the open/close timing the same
          way the card itself does (enter cancels close, leave starts close).
          Without this the 200 ms close grace fires while the cursor crosses
          cool space between the zone and the card.

          The bridge sits BEHIND the card (rendered before it as a sibling of
          the clip layer) so the card's own handlers still win when the
          cursor lands on the card. The bridge is never rendered when card
          is closed. */}
      {placement && zoneCenterPx && (
        <div
          aria-hidden
          onPointerEnter={onCardEnter}
          onPointerLeave={onCardLeave}
          style={{
            position: "absolute",
            left: Math.min(zoneCenterPx.x, placement.leaderFrom.x) - BRIDGE_PAD,
            top: Math.min(zoneCenterPx.y, placement.leaderFrom.y) - BRIDGE_PAD,
            width: Math.abs(placement.leaderFrom.x - zoneCenterPx.x) + 2 * BRIDGE_PAD,
            height: Math.abs(placement.leaderFrom.y - zoneCenterPx.y) + 2 * BRIDGE_PAD,
            pointerEvents: "auto",
          }}
        />
      )}

      {/* Leader line */}
      {placement && zoneCenterPx && (
        <LeaderLine
          from={placement.leaderFrom}
          to={zoneCenterPx}
          width={containerSize.w}
          height={containerSize.h}
          open={!!openZoneId}
        />
      )}

      {/* Card */}
      {openZone && placement && (
        <div
          ref={cardRef}
          onPointerEnter={onCardEnter}
          onPointerLeave={onCardLeave}
          style={{
            position: "absolute",
            left: placement.left,
            top: placement.top,
            transition: "left 100ms var(--ease-base), top 100ms var(--ease-base)",
            pointerEvents: "auto",
          }}
        >
          <DiagnosisCard
            key={openZone.id}
            data={openZone}
            open={!!openZoneId}
            isFixed={fixedIssues?.includes(openZone.id) ?? false}
            onShowFix={onShowFix}
            onApplyFix={onApplyFix}
            onRevert={onRevert}
            onViewDetails={onViewDetails}
            onCompare={onCompare}
            onRelatedClick={onRelatedClick}
            layer={layer}
            reducedMotion={reducedMotion}
          />
        </div>
      )}
    </div>
  );
}
