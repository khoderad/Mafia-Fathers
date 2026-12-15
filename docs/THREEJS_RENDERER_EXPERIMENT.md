# Three.js city-renderer experiment

This branch adds an isolated Three.js renderer to the existing `test-version/` visual lab. It does not replace the production SVG map or change the live game, Supabase schema, economy, authentication, player coordinates, or Cloudflare production settings.

## What is included
- Three.js `0.187.0` with `OrbitControls`.
- An orthographic/isometric city scene with an ocean, beveled island, 6×6 blocks, road markings, 144 plots, instanced buildings, roofs and park trees.
- Touch and mouse camera controls plus tap-to-select building interaction.
- A comparison switch between the current SVG renderer and the Three.js experiment.

## Validation
Run `npm install` and `npm run build` from `test-version/`. This renderer is a visual prototype with procedural 3D assets; it is not connected to live player, ownership, economy or building records. Do not merge it into production until visual QA, mobile performance checks, and coordinate/interaction integration are completed.
