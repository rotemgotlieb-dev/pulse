import "@testing-library/jest-dom/vitest";

// React 19 testing-library compat: tell React it's running inside an
// act() environment so renderHook + render's internal act() works.
// See https://react.dev/blog/2024/04/25/react-19-upgrade-guide#test-utilities
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
