import { buildLotLayout } from '../../world/cityPlan.js';

/**
 * Provides canonical city_buildings lotIndex mapping from production CITY_PLAN
 * so every interactive structure on /test-island connects seamlessly to
 * Supabase residential_units, commercial stores, civic modals, and City Directory.
 */
export function createLotAllocator() {
  const { lotCenters } = buildLotLayout();
  const byType = new Map();
  lotCenters.forEach((lot) => {
    const list = byType.get(lot.type) || [];
    list.push(lot.index);
    byType.set(lot.type, list);
  });

  const cursors = new Map();
  const take = (type, fallbackType = 'home') => {
    const pool = byType.get(type)?.length
      ? byType.get(type)
      : (byType.get(fallbackType) || [0]);
    const idx = cursors.get(type) || 0;
    cursors.set(type, idx + 1);
    return pool[idx % pool.length];
  };

  return { take, lotCenters };
}

export function registerInteractiveSpec(registry, {
  id,
  name,
  type,
  lotIndex,
  x,
  y = 0,
  z,
  width = 6,
  depth = 6,
  height = 8,
  meshes = [],
}) {
  const spec = {
    id,
    name,
    type,
    lotIndex,
    x,
    y,
    z,
    width,
    depth,
    height,
    meshes,
  };
  registry.specs.push(spec);
  const specIdx = registry.specs.length - 1;
  meshes.forEach((mesh) => {
    if (!mesh) return;
    mesh.userData.islandSpecIndex = specIdx;
    registry.pickables.push(mesh);
  });
  return specIdx;
}
