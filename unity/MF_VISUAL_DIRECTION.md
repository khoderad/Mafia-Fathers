# Mafia Fathers — 3D Building Art Direction

This visual direction is based on the user's uploaded building reference sheets.

## Core look
- Stylized, polished isometric 3D city-builder art; not photorealism and not flat 2D sprites.
- Strong, readable silhouettes with slightly exaggerated architectural features.
- Warm stone, brick and concrete contrasted with blue glass/roofs and selective gold or saturated accent colors.
- Layered geometry: foundations, raised sidewalks, parapets, cornices, window frames, balconies, canopies and roof equipment.
- Small environmental storytelling props around each footprint: planters, trees, lamps, benches, signs, parking bays, crates and service equipment.
- Soft daylight, ambient occlusion, clean contact shadows, controlled reflections and emissive signage for night-time landmarks.
- Consistent isometric presentation and consistent scale across front/side/back/top views.

## Reference-inspired building families
1. Industrial workshop: brick walls, curved blue roof, skylights, striped roller-door surround, twin chimneys, external pipes and loading props.
2. Courthouse: pale stone, blue central dome, classical columns, broad stairs, justice emblem and formal landscaping.
3. Nightclub: dark glass frontage, curved-looking massing, vivid neon bands, rooftop lounge and tropical planting.
4. Casino: tall blue-glass tower, gold vertical trim, crown/spire, illuminated entrance, red carpet and fountain/landscaping.
5. Bank: monumental entrance columns, gold signage, ATM machines and a visible vault/service door.
6. Commercial block: ground-floor retail glazing, upper-floor offices, striped awnings, rooftop HVAC, billboards and delivery access.
7. Taxi office: compact civic/commercial mass, clear dispatch sign, glass lobby and marked parking.
8. Hospital: clean white and pale teal facade, red emergency band, glass core, rooftop helipad and ambulance access.
9. Real-estate office: strong colored sign band, property display windows, rooftop solar/HVAC and landscaped frontage.
10. Residential towers: varied heights and footprints, balconies, glass corners, rooftop gardens, facade fins and planted podiums.

## Production rules
- Every building is a real 3D asset with front, rear, left, right and top geometry; do not use a single camera-facing billboard.
- Keep each asset's gameplay footprint explicit and compatible with the existing city grid. Do not alter the established map layout or the 48 main map sections while replacing building visuals.
- No pedestrian characters are to be added.
- Use shared materials and modular details where possible; use LODs, baked lighting where suitable, GPU instancing and texture atlases to keep Android performance practical.
- Build a hero asset first, validate it in Unity on the target camera, then expand the family. Concept sheets are visual targets, not proof that a production mesh or animation already exists.
