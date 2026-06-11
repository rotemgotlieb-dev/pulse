import type { NextConfig } from "next";

// Pin Turbopack's root to THIS directory. A bare (un-pinned) root lets
// Turbopack walk up and infer the stale parent /Users/.../Pulse
// package.json, which made the CSS-loader chain resolve
// `@import "tailwindcss"` against the wrong package. `import.meta.dirname`
// (Node 20.11+) is the config file's own directory, so it is correct on
// this machine AND on any build box (Vercel) — unlike a hardcoded
// absolute path, which only exists locally. `__dirname` is undefined in
// the ESM context Next loads this config in, which is why the earlier
// attempt was unreliable.
const PULSE_ROOT = import.meta.dirname;

const nextConfig: NextConfig = {
  turbopack: {
    root: PULSE_ROOT,
  },
  // Legacy output-tracing root some plugins still read from. Matches
  // turbopack.root so both code paths agree on "this folder is the app".
  outputFileTracingRoot: PULSE_ROOT,
};

export default nextConfig;
