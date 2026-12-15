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

- Stage 1 — baseline audit, backup, branch isolation, coordinate and interaction contract. (This document records the audit.)
- Stage 2 — Three.js terrain, island/coast/beach and ocean, initially as a non-interactive renderer layer.
- Stage 3 — road surfaces, intersections, sidewalks and parks. Initial Three.js roads and four neighborhood park prototypes are implemented in the opt-in terrain renderer.
- Stage 4 — buildings and lot identity/picking.
- Stage 5 — vehicles and pedestrians.
- Stage 6 — unified camera, touch gestures and portrait mobile behavior.
- Stage 7 — connect existing building interactions, admin tools, player/presence and game state.
- Stage 8 — night/day lighting, audio integration, performance profiling and staged SVG retirement.

## Acceptance gates

A stage is not complete until:
- Vite production build succeeds.
- The migration branch preview loads without console/runtime errors.
- Existing map controls and gameplay data remain functional.
- Mobile portrait layout is checked.
- The visual result is compared against the preserved SVG baseline.
- The user approves the stage before removing or hiding its SVG equivalent.

## Current status

Stage 1 audit and branch isolation are complete. Stage 2 terrain renderer is available as an opt-in preview (`?threeWorld=terrain`): island, sand shelf, grass surface and ocean/water lines. Stage 3 now includes ten grid road corridors, an outer boulevard, raised sidewalks/curbs, lane guides, 25 junction pads with crosswalk bars, and four low-poly neighborhood park prototypes with paths, planting beds, trees and benches. Stage 4 initial building meshes have now been added: 36-block/four-sector canonical plan, exact Town Hall anchor, differentiated residential/commercial/civic/industrial silhouettes, floor-by-floor facade windows, roof parapets, storefront bands, civic domes/pediments, factory chimneys and tower/casino crowns. The camera has a modest oblique angle to expose building volume while retaining the same map coordinate transform. Geometry uses the existing map coordinate space and shared 90-degree orientation transform. The audio HUD has also been mounted as a sibling overlay to the zoomable map world, with responsive sizing, safe-area spacing and a scrollable settings panel. The default renderer remains SVG; Three.js remains opt-in pending build and mobile visual verification.
