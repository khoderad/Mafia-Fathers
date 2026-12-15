# Mafia Fathers — Three.js World Migration

## Safety baseline

- Backup branch: `backup/backup-2-before-threejs-migration`
- Migration working branch: `migration/threejs-world`
- Baseline commit: `c29455304f54af6f17c9175994178ee934751e0e`
- The production/default branch is not modified by this migration.
- Keep the existing SVG map available until the Three.js replacement has passed visual, interaction, and mobile checks.

## Audit: current renderer

### Main map is SVG

- `test-version/src/App.jsx` contains the live map SVG.
- SVG root uses `viewBox="0 0 3500 2600"`.
- The map art is nested in `g.landscape-map-art` with `transform="translate(3500 0) rotate(90)"`.
- The map is inside the existing `.map-shell > .map-world > .phaser-host` hierarchy.
- The current React camera state (`view.x`, `view.y`, `view.zoom`) controls the `.map-world` transform. Pointer drag, wheel, double-click, zoom buttons, fit-to-map and mobile orientation handling are in App.jsx.
- Building placement, admin editing, player position and presence data are still expressed in the existing map coordinate system. These are gameplay contracts and must not be changed during the renderer migration.

### SVG-based map elements

- `CityBuilding3D.jsx` returns SVG geometry; despite its name, it is not a Three.js renderer.
- `PedestrianLayer.jsx` creates SVG nodes with `document.createElementNS('http://www.w3.org/2000/svg', ...)`.
- The main map's terrain, sea, island outline, roads, blocks, landscaping, building lots and many ambient details are authored in SVG within App.jsx.

### Existing Three.js code

- `ThreeCityPreview.jsx` is a separate Three.js scene and is not mounted by the live map in App.jsx.
- It already imports Three.js, OrbitControls and FBXLoader and contains reusable mesh/material/lighting patterns.
- Three.js dependency is already present in `test-version/package.json` as `three@^0.187.0`.

## Migration architecture

1. Preserve the existing map coordinate system as the canonical gameplay coordinate system.
2. Build the new Three.js world as a renderer behind a stable React interface; do not move economy, ownership, player presence, admin editing or Supabase logic into the renderer.
3. Convert map coordinates to Three.js world coordinates in one documented adapter. Keep the 90-degree art orientation accounted for exactly once.
4. Keep camera gestures and zoom behavior stable. Avoid two independent camera systems controlling the same map.
5. Give map objects stable IDs matching current building/lot/player IDs so raycast picking can call existing React handlers.
6. Keep the SVG map as a fallback until the new renderer is feature-complete and verified on iPhone-sized viewports.
7. Dispose geometries, materials, textures, animation frames, observers and WebGL resources on unmount. Cap pixel ratio for mobile performance.

## Ordered implementation stages

- Stage 1 — baseline audit, backup, branch isolation, coordinate and interaction contract.
- Stage 2 — Three.js terrain, island/coast/beach and ocean.
- Stage 3 — road surfaces, intersections, sidewalks and parks.
- Stage 4 — native Three.js building meshes on the canonical 36-block / 144-sector plan.
- Stage 5 — establish the shared Three.js world scene and preserve the SVG gameplay coordinate contract.
- Stage 6 — align Three.js road centerlines and park footprints with the exact canonical CityMap coordinates.
- Stage 7 — add native 3D street lamps and connect emissive lamp state to the existing day/night clock.
- Stage 8 — add animated 3D traffic using the same 4×4 block-loop concept as the existing traffic system.
- Stage 9 — add low-poly pedestrian agents following paths within the five canonical parks. React player/presence markers remain UI overlays.
- Stage 10 — mount the full Three.js preview inside the existing map shell so pan, zoom, touch gestures, audio and React interaction overlays continue to use the existing camera and state.
- Stage 11 — cap mobile pixel ratio and animation rate, run production build and mobile preview checks, compare against the SVG baseline, then seek approval before any default-renderer cutover.

## Acceptance gates

A stage is not complete until:
- Vite production build succeeds.
- The migration branch preview loads without console/runtime errors.
- Existing map controls and gameplay data remain functional.
- Mobile portrait layout is checked.
- The visual result is compared against the preserved SVG baseline.
- The user approves the stage before removing or hiding its SVG equivalent.
## Acceptance gates

A stage is not complete until:
- Vite production build succeeds.
- The migration branch preview loads without console/runtime errors.
- Existing map controls and gameplay data remain functional.
- Mobile portrait layout is checked.
- The visual result is compared against the preserved SVG baseline.
- The user approves the stage before removing or hiding its SVG equivalent.

## Current status

Stages 1–5 have their baseline, terrain, roads/parks prototypes and initial building meshes in the opt-in renderer. Stage 6 now uses the canonical road centerlines from `App.jsx` and the five park sectors from the canonical city plan. Stage 7 adds native street lamps whose emissive heads follow the existing night/day state. Stage 8 adds animated low-poly vehicles following block-loop routes; Stage 9 adds pedestrian agents on paths inside the five parks. Stage 10 exposes this combined renderer as `?threeWorld=full` inside the existing `.map-shell > .map-world > .phaser-host` hierarchy; the React camera and interaction overlays remain in place. Stage 11 caps the renderer pixel ratio on coarse-pointer devices and the animated world at 30 FPS.

**Important:** these are implementation changes, not yet a visually approved migration. The regular game still uses the original SVG renderer by default. The Three.js world remains opt-in until the latest CI build, mobile screenshot, visual alignment and gameplay interaction checks pass. Production/default branch remains untouched.
