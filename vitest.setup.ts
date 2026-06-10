import "@testing-library/jest-dom/vitest";

// React 19 testing-library compat: tell React it's running inside an
// act() environment so renderHook + render's internal act() works.
// See https://react.dev/blog/2024/04/25/react-19-upgrade-guide#test-utilities
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has no ResizeObserver. HeroScrubber observes its track width;
// a no-op stub keeps the default 720px fallback width in tests.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

// jsdom has no pointer capture. The scrubber's drag lifecycle calls
// these on the track element; no-op stubs let pointer-event tests run.
if (typeof Element.prototype.setPointerCapture !== "function") {
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.hasPointerCapture = () => false;
}

// jsdom has no matchMedia. Components consume it via useReducedMotion;
// a static no-match stub means "motion allowed" in tests, matching the
// hook's default. addEventListener/removeEventListener are no-ops.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
