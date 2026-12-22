// Canonical Nexora City map plan and coordinate contract.
// All horizontal/vertical street centerlines match supabase/migrations/
// 20261221063917_create_nexora_city_street_directory_and_property_addresses_v1.sql.

export const MAP_SCALE = 0.04;

export const toWorld = (x, y) => ({
  x: (1350 - y) * MAP_SCALE,
  z: (x - 1300) * MAP_SCALE,
});

export const COLUMNS = [
  [330, 630],
  [662, 962],
  [994, 1294],
  [1326, 1626],
  [1658, 1958],
  [1990, 2290],
];

export const ROWS = [
  [350, 740],
  [780, 1170],
  [1210, 1600],
  [1640, 2030],
  [2070, 2460],
  [2500, 2890],
];

// Sunset Avenue (main_h_04) aligned with Supabase city_streets (map_y = 2050).
export const HORIZONTAL_ROADS = [760, 1190, 1620, 2050, 2480];
export const VERTICAL_ROADS = [646, 978, 1310, 1642, 1974];

export const ROAD_BOUNDS = {
  x1: 430,
  x2: 2190,
  y1: 500,
  y2: 2700,
};

export const TOWN_HALL_MAP_POINT = { x: 1144, y: 545 };

export const BLOCK_WIDTH = 300 * MAP_SCALE;
export const BLOCK_DEPTH = 390 * MAP_SCALE;
export const ROAD_WIDTH = 32 * MAP_SCALE;

export const CITY_PALETTE = [
  '#d7b889', '#c98e69', '#a8b8b2', '#d5c8a7', '#8faeb5', '#b6a0c6', '#c5a16b',
];

export const BUILDING_TYPE_COLORS = {
  home: '#c8c0aa',
  largeHome: '#b9b29f',
  skylineHome: '#789ba8',
  shop: '#b9a58a',
  police: '#8faeb5',
  hospital: '#d5c8a7',
  bank: '#c5a16b',
  townhall: '#d7c6a5',
  club: '#766b7d',
  casino: '#9b8b70',
  tower: '#8faeb5',
  gunshop: '#a8b8b2',
  court: '#b6b0a0',
  taxi: '#c6b36f',
  realtor: '#a9957e',
  factory: '#8c9995',
};

// Exact 12 x 12 plot order (6 x 6 blocks, 4 plots per block = 144 lots).
export const CITY_PLAN = [
  ['home','home','home','home','townhall','occupied','home','home','taxi','bank','club','casino'],
  ['home','home','home','home','occupied','occupied','home','home','home','home','shop','park'],
  ['shop','home','home','home','factory','factory','gunshop','park','home','home','hospital','home'],
  ['home','park','club','home','home','casino','home','police','home','home','gunshop','shop'],
  ['gunshop','home','home','home','shop','park','home','bank','casino','home','home','realtor'],
  ['home','realtor','shop','home','home','taxi','home','police','home','shop','shop','home'],
  ['bank','home','casino','home','home','shop','club','home','gunshop','home','park','home'],
  ['home','home','home','home','home','home','home','home','home','home','home','home'],
  ['home','home','home','home','home','home','home','home','home','home','home','home'],
  ['home','home','home','home','home','home','home','home','home','home','home','home'],
  ['home','home','home','home','home','home','home','home','home','home','home','home'],
  ['home','home','home','home','home','home','home','home','home','home','home','home'],
];

export const FIXED_PARK_FOOTPRINTS = [
  { x: 2213, y: 573, rx: 130, ry: 165 },
  { x: 1549, y: 767, rx: 130, ry: 165 },
  { x: 553, y: 1107, rx: 130, ry: 165 },
  { x: 1217, y: 1787, rx: 130, ry: 165 },
  { x: 2213, y: 2127, rx: 130, ry: 165 },
  { x: 1217, y: 427, rx: 130, ry: 165 },
  { x: 1071, y: 573, rx: 130, ry: 165 },
  { x: 1217, y: 573, rx: 130, ry: 165 },
];

export function buildLotLayout() {
  const lotCenters = [];
  let lotIndex = 0;

  ROWS.forEach(([y1], blockRow) => {
    COLUMNS.forEach(([x1], blockCol) => {
      for (let sector = 0; sector < 4; sector += 1) {
        const col = sector % 2;
        const row = Math.floor(sector / 2);
        const gridRow = blockRow * 2 + row;
        const gridCol = blockCol * 2 + col;
        const x = x1 + 77 + col * 146;
        const y = y1 + 107 + row * 190;
        const type = CITY_PLAN[gridRow][gridCol];
        const center =
          type === 'townhall'
            ? toWorld(TOWN_HALL_MAP_POINT.x, TOWN_HALL_MAP_POINT.y)
            : toWorld(x, y);
        const isPark = type === 'park' || type === 'green';
        lotCenters.push({ x: center.x, z: center.z, isPark, index: lotIndex, type });
        lotIndex += 1;
      }
    });
  });

  // Promote 6 landmark-adjacent residential lots + deterministic share to skyline towers.
  const townHallAnchor = toWorld(TOWN_HALL_MAP_POINT.x, TOWN_HALL_MAP_POINT.y);
  const residentialLots = lotCenters.filter(
    (lot) => lot.type === 'home' || lot.type === 'largeHome'
  );
  const landmarkTowers = residentialLots
    .map((lot) => ({
      ...lot,
      distance: Math.hypot(lot.x - townHallAnchor.x, lot.z - townHallAnchor.z),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 6);

  const stableRandom = (lot) => {
    const value = Math.sin((lot.index + 1) * 127.1 + 311.7) * 43758.5453123;
    return value - Math.floor(value);
  };

  const targetTowerCount = Math.max(
    landmarkTowers.length,
    Math.ceil(residentialLots.length * 0.25)
  );
  const selectedIds = new Set(landmarkTowers.map((lot) => lot.index));
  const randomCandidates = residentialLots
    .filter((lot) => !selectedIds.has(lot.index))
    .sort((a, b) => stableRandom(a) - stableRandom(b));

  for (const lot of randomCandidates) {
    if (selectedIds.size >= targetTowerCount) break;
    selectedIds.add(lot.index);
  }
  selectedIds.forEach((index) => {
    lotCenters[index].type = 'skylineHome';
  });

  return { lotCenters, townHallAnchor };
}
