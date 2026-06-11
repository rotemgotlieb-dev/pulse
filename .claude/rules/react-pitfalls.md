# React / Next / Testing Pitfalls (Next 16, React 19, Vitest 4, jsdom)

### Vitest + React 19 harness
- Use `@vitejs/plugin-react@5`, not @6. v6 duplicates the React 19 JSX runtime (`ReactSharedInternals`), crashing with `TypeError: Cannot read properties of null (reading 'useState')` via `resolveDispatcher()`. v5 is babel-based: first compile ~120s, later runs <2s.
- When `useState` throws null, suspect duplicate React modules first: run `npm ls react`; count must be exactly 1. shadcn clobbering `lib/utils.ts` and plugin-react@6 both produced this identical symptom.
- Smoke-test the harness with `renderHook(() => useState(...))` before writing the suite.
- `vitest.setup.ts` already stubs jsdom gaps: `ResizeObserver` (no-op), pointer capture (`setPointerCapture`/`releasePointerCapture`/`hasPointerCapture`), `matchMedia` (no-match = motion allowed), and sets `IS_REACT_ACT_ENVIRONMENT = true`. Do not re-stub per test file.

### react-hotkeys-hook
- It matches `e.code` by default, so a binding for `/` never fires (`"slash" !== "/"`). Pass `useKey: true` for punctuation bindings (`/`, `?`, `:`).
- Shortcuts that must work while an input is focused need `enableOnFormTags: ["INPUT", "TEXTAREA"]` plus `preventDefault: true` (otherwise the hook eats the key or the browser inserts the character).
- In jsdom tests, set BOTH `key` and `code` on synthesized KeyboardEvents: `/` -> `Slash`, `j` -> `KeyJ`, `1` -> `Digit1`, `Escape` -> `Escape`.

### shadcn
- `npx shadcn init` unconditionally overwrites `app/globals.css` and `lib/utils.ts` (possibly `components/ui/`). Snapshot both first (`cp` / `git show HEAD:...`), run init, diff, restore project tokens/helpers, merge shadcn's additions (`twMerge` cn upgrade, `--background`/`--primary` vars).
- Keep a "shadcn compatibility layer" `@theme inline` block in `globals.css` mapping shadcn's expected tokens onto the Pulse palette so primitives render in project identity.
- The `[data-theme="dark"]` token block must sit BELOW the shadcn compat layer in `globals.css` so it wins specificity ties against `:root`.
- Any new dependency: snapshot known-touched files -> install -> diff/restore -> `npm run build` -> full test suite -> commit only after both pass.

### Next 16 hydration + build
- Never read session/localStorage during render; read in effects only. Server HTML has no storage, so render-time reads cause hydration mismatches.
- The pre-hydration theme `<script>` stays inline in `<head>` of `app/layout.tsx` (reads `pulse_theme`, stamps `data-theme` before paint). Moving it into the React tree causes a theme flash on reload. Do not replace with next-themes.
- `next build` is the canary; dev mode is permissive. It catches strict-TS errors and `useSearchParams` without a Suspense boundary that dev defers indefinitely. Run it on any branch touching strict TS or `useSearchParams`/`usePathname`.
- On state restore, explicit deep-link signals (URL params like `?drawer=`) beat persisted localStorage state. Skip the storage restore when the param exists.

### Portals and overlays
- Portal-rendered overlays (Tour, Help dialog, Toast) must anchor to `document.body` via `createPortal`. A sibling of `<main>` inherits its `opacity: 0; pointer-events: none` during compare-view fade and vanishes with the canvas.
- `pointer-events: none` on a fading parent lets hover-close grace timers fire unobstructed; cancel or restore open state at the takeover boundary.

### Pointer capture lifecycle
- Capture the pointer on the element that survives the gesture (the track), never on a handle that unmounts mid-gesture.
- Esc and any mode teardown must end in-flight drags: call `endDrag()` before the cancel handler, and make the state hook's `move()` a no-op when the mode is off, or the next pointermove resurrects the dead mode.
- `pointercancel` must never commit an action. Branch on `e.type === "pointercancel"`: tear down only; do not route it through the `pointerup` handler.
- Click-vs-drag slop scales by `pointerType`: 4px mouse, 10px touch.

### Toolchain gates
- The local ESLint install is broken (`cli.execute` error); do not use lint as a gate. `tsc --noEmit` + `vitest` are the verification gates.
- The dev server runs on port 3100 when another project holds 3000; capture scripts default to `http://localhost:3100` (`PULSE_BASE` overrides).

### Focus & one-shot animation gotchas (F2)
- `opacity:0` + `pointer-events:none` do NOT remove an element from the tab order or hide it from AT. To hide a visually-invisible control, add `tabIndex={-1}` + `aria-hidden`.
- `useReducedMotion()`'s first render value is always `false` (it flips in its own effect). When gating a one-shot animation that also consumes a sessionStorage gate, read `window.matchMedia("(prefers-reduced-motion: reduce)").matches` synchronously in the effect, and also gate the animation at render (`shouldPulse && !reducedMotion`).
