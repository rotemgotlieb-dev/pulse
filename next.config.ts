import type { NextConfig } from "next";

// Hardcoded absolute root for the Pulse Next.js app. We previously tried
// `path.resolve(__dirname)` but the value is fragile depending on how the
// config gets loaded (ESM vs CJS, parent tool vs Next CLI directly), and
// Turbopack's CSS-loader chain ended up resolving `@import "tailwindcss"`
// against the stale parent /Users/rotemgotlieb/Desktop/Pulse package.json
// rather than this directory. Hardcoding the path is the most reliable
// pin until the leftover parent lockfile is removed.
const PULSE_ROOT = "/Users/rotemgotlieb/Desktop/Pulse/pulse";

const nextConfig: NextConfig = {
  turbopack: {
    root: PULSE_ROOT,
  },
  // Legacy output-tracing root some plugins still read from. Matches
  // turbopack.root so both code paths agree on "this folder is the app".
  outputFileTracingRoot: PULSE_ROOT,
};

export default nextConfig;
