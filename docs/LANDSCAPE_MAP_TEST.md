# Landscape map test build

This folder is an isolated working copy of the project for the landscape-map preview. New map work is applied here; the original project files at the repository root are not part of this pass.

## Included changes

- Rotates the existing city coordinate plane into a horizontal island view and updates map pan, tap-to-walk, follow-camera, markers, and pedestrian coordinates to match.
- Keeps a 6 × 6 block plan. Each block has four square 130 × 130 plot faces, with a uniform scale on building artwork so the structures are not stretched to fit.
- Extends the sea background to the full landscape canvas; keeps the coast and harbor in the same coordinate transform.
- Preserves pointer capture, one-frame pan updates, pinch zoom, and wheel/button controls. On coarse-pointer / mobile devices it also reduces the moving traffic and pedestrian counts and disables decorative map animations to lighten Chrome rendering.

## 70% zoom-out behavior

The selected interpretation is that approximately 70% of the map's full rectangular area is visible at the minimum zoom. The minimum is calculated from the current viewport dimensions and applied consistently to pinch, wheel, zoom buttons, double-click zoom, resize fitting, and the maximum-area control. The remaining map area is reachable by panning.
