# Nexora City — City Graphics Roadmap

## Implemented: Isometric graphics pass 1

The current browser map is rendered as SVG on the iPhone/Safari path. This pass upgrades the existing 2.5D/isometric vector scene without introducing a heavyweight WebGL dependency on mobile.

### Included in the current source
- Layered ocean colors, subtle surface texture, moving ripple strokes, animated shoreline foam and coastal shimmer.
- Eight additional signature building models with distinct brick, glass, stone and industrial palettes, different heights/floor counts, facade windows, shadows and rooftop details.
- More varied residential house colors, doors, windows, balconies and rooftop equipment.
- Layered tree canopies, trunks, highlights and stronger canopy shadows.
- More detailed pedestrian silhouettes with clothing variation and walking paths.
- More detailed car, truck and motorcycle silhouettes with glass, wheels, headlights and tail lights.
- Additional street lamps, crossing signals, parking bay marks, benches and bus shelters.
- Roadside curb lines and improved map lighting effects.
- Reduced-motion CSS support for the new water and lighting effects.

## Validation and deployment status
- Source changes are committed to the repository default branch.
- GitHub Actions web build passed on run #10 for the latest source commit in this pass (`e29fbfd81ccbeac77932504fc65247775fb7d350`).
- No browser screenshot or device-level visual QA has been completed yet.
- No Cloudflare deployment has been performed as part of this graphics pass.
- No APK was generated; Android workflow remains manual-only.


## Implemented: Isometric graphics pass 2

- Added six distinct storefront models with shop signs, awnings, glass shopfronts, doors and warm exterior lighting.
- Added waterfront pier details and shoreline rocks to break up the flat island edge.
- Added further road-side details: curb lines, parking bay marks, benches and bus shelters.
- Expanded residential facades with varied wall palettes, more windows, doors, balconies and rooftop equipment.
- Final source commit for this pass: `1714700f82f6b975ab69099a744d6c6092a08624`.
- GitHub Actions web build passed on run #11 for source commit `1e0584806a84e02f8b99e6d1227419e70d22037f`.


## Implemented: Isometric graphics pass 3

- Added recognizable landmark silhouettes: a glass high-rise, church, marquee theatre and industrial factory.
- Corrected the shoreline layer so the animated surf follows the full scaled island outline.
- Final source commit: `3f6d7c268925f42a1bb9aeb52cf5810bd1926c86`.
- GitHub Actions web build passed on run #16.

## Next visual milestone: high-detail city asset pass
1. Replace remaining generic procedural blocks with a larger catalog of distinct building silhouettes and architectural themes.
2. Add richer facade elements: balconies, roof gardens, HVAC, signage, awnings, shopfronts and lit interiors.
3. Improve road realism with lane arrows, turning lanes, sidewalks, crosswalk islands, traffic behavior and vehicle variety.
4. Add tree species, park furniture, waterfront promenades, piers, rocks, sand transitions and layered wave foam.
5. Add ambient city life: pedestrians with varied silhouettes, crossing behavior, parked cars and moving traffic density.
6. Run screenshot-based visual review on iPhone and desktop at overview and close zoom levels; tune performance and detail density before shipping.

## Art direction
Aim for a polished SimCity BuildIt-inspired isometric city-builder presentation while preserving Nexora City's 1920s New York / Little Italy identity. Use original game assets and procedural vector artwork; do not copy SimCity proprietary models or textures.


## Implemented: Limited beta graphics pass 4
- Rebuilt the four public park spaces with layered lawns, paved walking paths, ornamental ponds/fountains, flower beds, benches, lamps and multi-layer tree canopies.
- Increased the visual footprint and drop-shadow depth of residential houses and towers for improved readability at normal zoom.
- Added premium depth/shadow treatment for park assets and building silhouettes.
- The city remains a custom SVG/2.5D scene. This is **not yet a full 3D/isometric camera conversion**; that requires coordinated projection and input/player-coordinate changes and must be separately implemented and visually tested.
- Device-level screenshot QA remains a required beta gate.


## Three.js migration — foundation milestone
- Added Three.js as a runtime dependency and introduced `src/ThreeCityMap.jsx`, a native WebGL renderer using an orthographic isometric camera.
- The renderer includes an island mesh, surrounding water, boulevard/avenue geometry, park lawns and paths, procedural building masses, three InstancedMesh deciduous-tree families, port cranes and three tanker meshes.
- A separate preview route is available at `?renderer=three`; the established SVG map remains the default production renderer while asset parity and interaction migration are completed.
- This is the first 3D foundation, **not completion of the full map conversion**. Remaining work: migrate exact existing parcel/building coordinates and architecture, roads/markings, shoreline/beach/harbor assets, traffic, pedestrians, labels, selection hit-testing, player movement and night lighting into Three.js; then remove the SVG renderer after device QA.
- Preserve the existing map data and business interactions during migration. Do not delete the SVG fallback until the Three.js scene passes visual and interaction parity checks on iPhone and desktop.
