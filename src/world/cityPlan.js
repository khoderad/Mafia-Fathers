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

// Coastline reference mirrors the quadratic shoreline used by terrain.js.
const ISLAND_PATH = [
  [470,105],[650,55,820,105],[1010,50,1190,95],[1380,45,1570,100],
  [1770,55,1940,120],[2290,170,2440,470],[2500,650,2450,850],
  [2510,1040,2455,1240],[2510,1450,2450,1660],[2500,1880,2440,2070],
  [2500,2320,2350,2580],[2240,2800,1980,2920],[1780,3020,1570,2990],
  [1350,3080,1160,3015],[950,3090,770,3015],[500,3060,290,2860],
  [95,2670,145,2420],[80,2200,140,1990],[80,1780,140,1570],
  [75,1360,135,1150],[70,920,150,710],[120,420,300,230],[380,145,470,105],
];

function getIslandShoreSamples() {
  const points = [ISLAND_PATH[0]];
  let current = ISLAND_PATH[0];
  for (let i = 1; i < ISLAND_PATH.length; i += 1) {
    const segment = ISLAND_PATH[i];
    const control = [segment[0], segment[1]];
    const end = [segment[2], segment[3]];
    for (let step = 1; step <= 12; step += 1) {
      const t = step / 12;
      const mt = 1 - t;
      points.push([
        mt * mt * current[0] + 2 * mt * t * control[0] + t * t * end[0],
        mt * mt * current[1] + 2 * mt * t * control[1] + t * t * end[1],
      ]);
    }
    current = end;
  }
  return points;
}

const ISLAND_SHORE_SAMPLES = getIslandShoreSamples();
const COASTAL_BUILDING_SETBACK = 150;

function getShoreDistance(point) {
  let minimum = Infinity;
  for (let i = 0; i < ISLAND_SHORE_SAMPLES.length; i += 1) {
    const a = ISLAND_SHORE_SAMPLES[i];
    const b = ISLAND_SHORE_SAMPLES[(i + 1) % ISLAND_SHORE_SAMPLES.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1,
      ((point.x - a[0]) * dx + (point.y - a[1]) * dy) / lengthSq));
    minimum = Math.min(minimum, Math.hypot(point.x - a[0] - dx * t, point.y - a[1] - dy * t));
  }
  return minimum;
}

function isInsideIsland(point) {
  let inside = false;
  for (let i = 0, j = ISLAND_SHORE_SAMPLES.length - 1; i < ISLAND_SHORE_SAMPLES.length; j = i++) {
    const a = ISLAND_SHORE_SAMPLES[i];
    const b = ISLAND_SHORE_SAMPLES[j];
    if ((a[1] > point.y) !== (b[1] > point.y) &&
      point.x < ((b[0] - a[0]) * (point.y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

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

  // Move residential lots away from the shoreline into unoccupied inland plots.
  // Swap plot types rather than shifting coordinates, preserving the existing grid and spacing.
  const coastalHomes = lotCenters
    .filter((lot) => ['home', 'largeHome'].includes(lot.type))
    .filter((lot) => {
      const mapPoint = { x: 1300 + lot.z / MAP_SCALE, y: 1350 - lot.x / MAP_SCALE };
      return !isInsideIsland(mapPoint) || getShoreDistance(mapPoint) < COASTAL_BUILDING_SETBACK;
    })
    .sort((a, b) => a.index - b.index);

  for (const home of coastalHomes) {
    const destination = lotCenters
      .filter((lot) => ['occupied', 'park', 'empty'].includes(lot.type))
      .filter((lot) => {
        const mapPoint = { x: 1300 + lot.z / MAP_SCALE, y: 1350 - lot.x / MAP_SCALE };
        return isInsideIsland(mapPoint) && getShoreDistance(mapPoint) >= COASTAL_BUILDING_SETBACK;
      })
      .sort((a, b) => {
        const aDistance = Math.hypot(a.x - home.x, a.z - home.z);
        const bDistance = Math.hypot(b.x - home.x, b.z - home.z);
        return aDistance - bDistance || a.index - b.index;
      })[0];

    if (destination) {
      destination.type = home.type;
      // Leave a clear coastal buffer instead of relocating the park/occupied plot to the shoreline.
      home.type = 'empty';
    } else {
      home.type = 'empty';
    }
  }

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
