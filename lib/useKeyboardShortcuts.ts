"use client";

/**
 * useKeyboardShortcuts — single homegrown wrapper around react-hotkeys-hook
 * that owns Pulse's global shortcut surface so we register each key in one
 * place. Callers pass per-shortcut callbacks; pass `undefined` to leave a
 * shortcut unbound for the current screen.
 *
 * Keys (spec § Keyboard surface):
 *  - `/`        focus the AI prompt input (works even when a text field is
 *               focused, via `enableOnFormTags`)
 *  - `j` / `k`  step issue cursor down / up
 *  - `Esc`      close any open overlay (caller decides which one)
 *  - `1` / `2` / `3` / `4`   switch heatmap layer
 *               (1=friction, 2=rage, 3=dead, 4=attention)
 *  - `?`        open the keyboard help overlay (Shift+/ on US layouts)
 *
 * react-hotkeys-hook by default suppresses shortcuts when a form element
 * is focused. The `/` shortcut explicitly opts in to `enableOnFormTags`
 * so the canvas can capture it even while the prompt textarea has focus
 * (the input clears its value before re-focusing — see app/page.tsx).
 */

import { useHotkeys } from "react-hotkeys-hook";

export type LayerNumber = 1 | 2 | 3 | 4;

export type KeyboardShortcutHandlers = {
  /** `/` — focus AI prompt input. */
  onFocusPrompt?: () => void;
  /** `j` — next issue in sorted list. */
  onNextIssue?: () => void;
  /** `k` — previous issue in sorted list. */
  onPrevIssue?: () => void;
  /** `Escape` — close current overlay (caller decides which). */
  onEscape?: () => void;
  /** `1` / `2` / `3` / `4` — switch heatmap layer. */
  onSelectLayer?: (n: LayerNumber) => void;
  /** `?` / `Shift+/` — open keyboard help overlay. */
  onShowHelp?: () => void;
};

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers) {
  const {
    onFocusPrompt,
    onNextIssue,
    onPrevIssue,
    onEscape,
    onSelectLayer,
    onShowHelp,
  } = handlers;

  // `/` — focusable from inside text inputs too. preventDefault stops the
  // browser from inserting the slash character when the prompt is focused.
  useHotkeys(
    "/",
    (e) => {
      if (!onFocusPrompt) return;
      e.preventDefault();
      onFocusPrompt();
    },
    {
      enableOnFormTags: ["INPUT", "TEXTAREA"],
      preventDefault: true,
      // `useKey` makes the matcher read e.key directly instead of the
      // mapped e.code. Critical for punctuation like `/` whose KeyboardEvent
      // code is "Slash", which would never equal "/".
      useKey: true,
    },
    [onFocusPrompt],
  );

  useHotkeys(
    "j",
    (e) => {
      if (!onNextIssue) return;
      e.preventDefault();
      onNextIssue();
    },
    {},
    [onNextIssue],
  );

  useHotkeys(
    "k",
    (e) => {
      if (!onPrevIssue) return;
      e.preventDefault();
      onPrevIssue();
    },
    {},
    [onPrevIssue],
  );

  useHotkeys(
    "escape",
    () => {
      if (!onEscape) return;
      onEscape();
    },
    { enableOnFormTags: ["INPUT", "TEXTAREA"] },
    [onEscape],
  );

  useHotkeys(
    "1",
    (e) => {
      if (!onSelectLayer) return;
      e.preventDefault();
      onSelectLayer(1);
    },
    {},
    [onSelectLayer],
  );

  useHotkeys(
    "2",
    (e) => {
      if (!onSelectLayer) return;
      e.preventDefault();
      onSelectLayer(2);
    },
    {},
    [onSelectLayer],
  );

  useHotkeys(
    "3",
    (e) => {
      if (!onSelectLayer) return;
      e.preventDefault();
      onSelectLayer(3);
    },
    {},
    [onSelectLayer],
  );

  useHotkeys(
    "4",
    (e) => {
      if (!onSelectLayer) return;
      e.preventDefault();
      onSelectLayer(4);
    },
    {},
    [onSelectLayer],
  );

  // `?` lands as Shift+/ on US layouts. Use `useKey` so the matcher reads
  // `e.key` ("?") directly instead of trying to map "Slash" via the
  // modifier-aware code path.
  useHotkeys(
    "?",
    (e) => {
      if (!onShowHelp) return;
      e.preventDefault();
      onShowHelp();
    },
    { useKey: true },
    [onShowHelp],
  );
}
