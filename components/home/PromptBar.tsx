"use client";

/**
 * PromptBar — single-line "Ask Pulse" row.
 *
 * F2 refactor of the original card-style prompt: ASK PULSE eyebrow,
 * flex-1 input, a `/` kbd hint pill, and a submit arrow that scales in
 * when the input has content. The chips are gone — their jobs moved to
 * always-visible surfaces (worst issue → TodaysPriority strip, what
 * degraded → WhatChangedPanel, show-me-the-fix → clickable friction
 * cards), which is the whole insight-forward thesis: answers on the
 * page, not behind a prompt.
 *
 * Honest interactivity (spec lock #1): free-text Enter never fake-routes.
 * The caller shows an inline hint below the input for 4 s instead.
 */

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";

type Props = {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Exposed so the global `/` shortcut can focus the input. */
  inputRef?: React.RefObject<HTMLInputElement | null>;
  /** Honest free-text response, rendered below the row. Null = hidden. */
  inlineHint?: string | null;
};

export function PromptBar({ onSubmit, inputRef, inlineHint }: Props) {
  const [value, setValue] = useState("");
  const hasContent = value.trim().length > 0;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    onSubmit(e);
    // Sub-3-char submissions no-op silently upstream (spec lock #1);
    // keep the user's text so the no-op doesn't eat their input.
    if (value.trim().length >= 3) setValue("");
  };

  return (
    <section>
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          background: "var(--cream)",
          border: "1px solid var(--warm-gray-50)",
          borderRadius: 10,
          padding: "10px 14px",
        }}
      >
        <label
          htmlFor="ask-pulse-input"
          style={{
            fontFamily: "var(--font-mono-display), var(--font-mono), monospace",
            fontSize: 9,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
            whiteSpace: "nowrap",
          }}
        >
          Ask Pulse
        </label>
        <input
          id="ask-pulse-input"
          ref={inputRef}
          type="text"
          name="q"
          aria-label="Ask Pulse"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask about your users. Try “what's my worst issue?”"
          className="prompt-input"
          style={{
            flex: 1,
            fontSize: 13,
            color: "var(--ink)",
            background: "transparent",
            border: 0,
            outline: 0,
            fontFamily: "var(--font-geist), sans-serif",
          }}
        />
        <span aria-hidden>
          <kbd
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: 10,
              padding: "2px 6px",
              background: "var(--warm-gray-50)",
              borderRadius: 4,
              color: "var(--graphite)",
            }}
          >
            /
          </kbd>
        </span>
        <button
          type="submit"
          aria-label="Submit prompt"
          tabIndex={hasContent ? 0 : -1}
          aria-hidden={!hasContent}
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            border: 0,
            background: "var(--accent)",
            color: "var(--cream)",
            display: "grid",
            placeItems: "center",
            opacity: hasContent ? 1 : 0,
            transform: hasContent ? "scale(1)" : "scale(0.8)",
            pointerEvents: hasContent ? "auto" : "none",
            transition:
              "opacity 160ms var(--ease-base), transform 160ms var(--ease-base)",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <ArrowRight size={14} strokeWidth={2.4} />
        </button>
      </form>
      {inlineHint && (
        <p
          role="status"
          style={{
            marginTop: 8,
            padding: "8px 14px",
            fontSize: 12,
            color: "var(--graphite)",
            background: "var(--warm-gray-50)",
            borderRadius: 8,
            fontFamily: "var(--font-geist), sans-serif",
            lineHeight: 1.45,
            animation: "paper-rise 240ms var(--ease-base)",
          }}
        >
          {inlineHint}
        </p>
      )}
      <style jsx>{`
        :global(.prompt-input::placeholder) {
          color: var(--slate);
          opacity: 0.7;
        }
      `}</style>
    </section>
  );
}
