"use client";
import { useEffect, useState } from "react";

/**
 * Single source of truth for the unified mobile breakpoint per spec lock #6.
 * 768 px applies across home, deep-dive, /scan, and all drawers.
 * SSR-safe: initial render returns false; mount applies matchMedia.
 */
export function useViewportIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpoint]);
  return isMobile;
}
