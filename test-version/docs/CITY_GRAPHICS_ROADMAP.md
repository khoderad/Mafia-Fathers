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

## Remaining visual milestones
1. Add building-level upgrade progression, district-specific architecture and unlockable landmark variants.
2. Expand facade variety with more roof gardens, HVAC details, shopfronts and lit interiors.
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

## Implemented: Isometric architecture pass 5

- Replaced the legacy flat-front building drawings with a reusable, original SVG isometric-building renderer for residential homes and apartments, shops, banks, City Hall, police, hospitals, courthouses, offices, towers, clubs, casinos, taxis and factories.
- Buildings now have distinct roof silhouettes, two shaded wall planes, raised foundations, floor bands, lit window variation, balconies, entrances, rooftop equipment and civic/commercial signs. Day and night maps use different window lighting.
- The renderer stays lightweight and works with the existing SVG camera, touch controls and map hit areas; public park landscaping remains on its existing renderer.
- Art direction takes inspiration from the bright, readable isometric city-builder genre while keeping all building shapes, palettes and details original. No SimCity BuildIt models, textures or other proprietary assets are used.
- This is stylized 2.5D/isometric vector art, not a real-time 3D mesh renderer or a full camera conversion. Device-level visual QA is still required.
