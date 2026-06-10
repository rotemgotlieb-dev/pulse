"use client";

/**
 * TodaysPriority — the first content row of the home page and the answer
 * to the persona's 3-second JTBD: "what is the worst thing I need to fix
 * today?" The page leads with the answer; exploration comes second.
 *
 * Loaded state: a warm-tinted strip with a character-by-character
 * type-in (25 ms/char) on the first paint per tab session, gated by
 * sessionStorage.pulse_priority_typed so reloads within the tab render
 * statically. The whole strip is a link to the issue deep-dive.
 *
 * Empty state (getTodaysPriority returns null): a quiet "No critical
 * issues open. Nice work." — no typewriter, no link, and it does NOT
 * set the sessionStorage gate, so a later-appearing priority still gets
 * its type-in moment.
 *
 * prefers-reduced-motion renders the full text immediately (no caret).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { Issue } from "@/lib/selectors";

const TYPE_CHAR_MS = 25;
const TYPED_KEY = "pulse_priority_typed";

type Props = {
  issue: Issue | null;
};

export function TodaysPriority({ issue }: Props) {
  if (!issue) return <EmptyState />;
  return <LoadedState issue={issue} />;
}

function EmptyState() {
  return (
    <div className="todays-priority empty" role="status">
      <span className="priority-tag">Today&apos;s priority</span>
      <span className="priority-msg quiet">
        No critical issues open. Nice work.
      </span>
    </div>
  );
}

function LoadedState({ issue }: { issue: Issue }) {
  const reducedMotion = useReducedMotion();
  const fullMessage = composePriorityMessage(issue);
  const alreadyTyped =
    typeof window !== "undefined" &&
    sessionStorage.getItem(TYPED_KEY) === "true";
  const [typed, setTyped] = useState(alreadyTyped ? fullMessage : "");

  useEffect(() => {
    if (alreadyTyped) return;
    if (reducedMotion) {
      // Reduced motion: full text immediately, still mark the session so
      // the gate behaves identically for subsequent renders.
      setTyped(fullMessage);
      sessionStorage.setItem(TYPED_KEY, "true");
      return;
    }
    let i = 0;
    let timer = 0;
    const tick = () => {
      i += 1;
      setTyped(fullMessage.slice(0, i));
      if (i >= fullMessage.length) {
        sessionStorage.setItem(TYPED_KEY, "true");
        return;
      }
      timer = window.setTimeout(tick, TYPE_CHAR_MS);
    };
    timer = window.setTimeout(tick, TYPE_CHAR_MS);
    return () => window.clearTimeout(timer);
  }, [alreadyTyped, fullMessage, reducedMotion]);

  const typing = typed.length < fullMessage.length;

  return (
    <Link
      href={`/issues/${issue.id}`}
      className="todays-priority loaded"
      data-tour="priority"
      aria-label={`Open issue ${issue.id}: ${issue.title}`}
    >
      <span className="priority-tag">Today&apos;s priority</span>
      <span className="priority-msg">
        <span className="priority-dot" aria-hidden />
        {typed}
        {typing && !reducedMotion && (
          <span className="priority-caret" aria-hidden />
        )}
      </span>
      <span className="priority-cta">Open issue →</span>
    </Link>
  );
}

/**
 * "KanbanColumn drag targets on Task Board columns are too narrow for
 * reliable interaction, failing 9.8k users." — component leads, title
 * follows with its leading capital folded down so the strip reads as
 * one sentence.
 */
function composePriorityMessage(issue: Issue): string {
  const usersK =
    issue.affectedUsers >= 1000
      ? `${(issue.affectedUsers / 1000).toFixed(1).replace(/\.0$/, "")}k`
      : String(issue.affectedUsers);
  const title = issue.title
    .toLowerCase()
    .startsWith(issue.component.toLowerCase())
    ? issue.title.slice(issue.component.length).trim()
    : issue.title.charAt(0).toLowerCase() + issue.title.slice(1);
  return `${issue.component} ${title}, failing ${usersK} users.`;
}
