"use client";

import { useEffect, useState } from "react";

/**
 * Mirror of the inline definition in app/page.tsx. New components consume
 * this directly. Existing prop-drilling consumers (AIChase, CompareView,
 * WeeklyBriefDrawer, ComponentsDrawer) keep the prop-drilling pattern per
 * spec lock B7 — no refactor at F1; this hook is the path forward for
 * future components.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}
