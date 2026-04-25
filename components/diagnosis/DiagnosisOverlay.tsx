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

export type DiagnosisZone = DiagnosisCardData & {
  affectedUsers: number;
  position: { x: number; y: number };
  page: string;
};

const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 200;
const CARD_WIDTH = 320;
const CARD_HEIGHT_EST = 230;

type Props = {
  zones: DiagnosisZone[];
  openZoneId: string | null;
  onOpenChange: (id: string | null) => void;
  onShowFix: (id: string) => void;
};

type Placement = {
  left: number;
  top: number;
  side: "right" | "left" | "below";
  leaderFrom: { x: number; y: number };
};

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

  // Right
  const rLeft = zoneCenter.x + zoneRadius + gap;
  if (rLeft + cardWidth <= container.w) {
    const top = safeTop(yMid);
    return {
      left: rLeft,
      top,
      side: "right",
      leaderFrom: { x: rLeft, y: top + cardHeight / 2 },
    };
  }
  // Left
  const lLeft = zoneCenter.x - zoneRadius - gap - cardWidth;
  if (lLeft >= 0) {
    const top = safeTop(yMid);
    return {
      left: lLeft,
      top,
      side: "left",
      leaderFrom: { x: lLeft + cardWidth, y: top + cardHeight / 2 },
    };
  }
  // Below
  const bLeft = Math.max(0, Math.min(container.w - cardWidth, zoneCenter.x - cardWidth / 2));
  const bTop = Math.min(container.h - cardHeight, zoneCenter.y + zoneRadius + gap);
  return {
    left: bLeft,
    top: bTop,
    side: "below",
    leaderFrom: { x: bLeft + cardWidth / 2, y: bTop },
  };
}

export function DiagnosisOverlay({ zones, openZoneId, onOpenChange, onShowFix }: Props) {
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
      {/* Hit targets */}
      {zones.map((z) => {
        const r = computeZoneRadius(z.affectedUsers, allUsers);
        const size = r * 2;
        return (
          <button
            key={z.id}
            type="button"
            data-zone-id={z.id}
            aria-label={`Diagnosis: ${z.component} — ${z.title}`}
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
            onShowFix={onShowFix}
          />
        </div>
      )}
    </div>
  );
}
