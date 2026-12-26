import * as THREE from 'three';
import { fbm2, ridgedFbm2 } from '../../world/materials.js';

export const WATER_Y = -2.25;
export const LAND_Y = 0.0;

// Ring Highway and Elevated Monorail radii matching canonical island layout
export const RING_ROAD_RADIUS = 43.2;
export const RING_ROAD_WIDTH = 4.2;
export const MONORAIL_RADIUS = 46.8;
export const INNER_PLAZA_RADIUS = 16.2;
export const INNER_RING_RADIUS = 23.0;
export const OUTER_RING_RADIUS = 33.4;

// Reference #590 & #591 alpine summits in NW mountain massif
export const HERO_PEAKS = [
  { x: -58, z: -32, height: 42.5, rx: 16.5, rz: 14.5 }, // Tall Matterhorn-style spire (#591)
  { x: -42, z: -46, height: 32.5, rx: 13.5, rz: 12.0 }, // Flanking lower crag peak (#590)
  { x: -74, z: -18, height: 25.0, rx: 13.0, rz: 11.5 }, // West bluff ridge
  { x: -50, z: -17, height: 13.5, rx: 11.0, rz: 10.0 }, // Foothill shoulder
];

export const BOARDWALK_CENTER = { x: 75.5, z: 2.0 };

// Switchback mountain scenic drive climbing up the NW peak & crossing waterfall gorge bridge
export const MOUNTAIN_ROAD_WAYPOINTS = [
  [-41.5, -9.5],
  [-48.0, -7.2],
  [-57.5, -10.0],
  [-66.5, -16.2],
  [-63.5, -24.0],
  [-53.0, -25.8],
  [-44.5, -31.0],
  [-49.5, -37.2],
  [-58.5, -35.8],
];

// Mountain stream & waterfall gorge path (#590 / #591) winding down into NW coastal bay
export const MOUNTAIN_RIVER_POINTS = [
  [-55.0, -28.0],
  [-59.5, -21.5],
  [-64.5, -14.5],
  [-70.5, -9.5],
  [-78.0, -5.5],
  [-86.0, -2.5],
];

const smooth = (a, b, v) => {
  const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function distToSegmentSq(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-6 ? THREE.MathUtils.clamp((wx * vx + wz * vz) / lenSq, 0, 1) : 0;
  const cx = ax + t * vx;
  const cz = az + t * vz;
  const dx = px - cx;
  const dz = pz - cz;
  return { distSq: dx * dx + dz * dz, t };
}

let cachedMountainSamples = null;
export function getMountainRoadCurve() {
  return new THREE.CatmullRomCurve3(
    MOUNTAIN_ROAD_WAYPOINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.45
  );
}

function getMountainSamples() {
  if (!cachedMountainSamples) {
    cachedMountainSamples = getMountainRoadCurve().getPoints(90);
  }
  return cachedMountainSamples;
}

let cachedRiverSamples = null;
export function getMountainRiverCurve() {
  return new THREE.CatmullRomCurve3(
    MOUNTAIN_RIVER_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.45
  );
}

function getRiverSamples() {
  if (!cachedRiverSamples) {
    cachedRiverSamples = getMountainRiverCurve().getPoints(48);
  }
  return cachedRiverSamples;
}

export function getRiverDist(x, z) {
  const pts = getRiverSamples();
  let bestSq = Infinity;
  let bestT = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const res = distToSegmentSq(x, z, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z);
    if (res.distSq < bestSq) {
      bestSq = res.distSq;
      bestT = (i + res.t) / (pts.length - 1);
    }
  }
  return { dist: Math.sqrt(bestSq), t: bestT };
}

export function getIslandSignedDist(x, z) {
  const angle = Math.atan2(z, x);
  const r = Math.hypot(x, z);

  const rx = 86.0;
  const rz = 69.0;
  const baseRadius = (rx * rz) / Math.hypot(rz * Math.cos(angle), rx * Math.sin(angle));

  const nwAngleDiff = Math.atan2(Math.sin(angle + 2.48), Math.cos(angle + 2.48));
  const nwHeadland = 15.5 * Math.exp(-(nwAngleDiff * nwAngleDiff) / 0.24);

  const seAngleDiff = Math.atan2(Math.sin(angle - 0.48), Math.cos(angle - 0.48));
  const sePortPeninsula = 8.5 * Math.exp(-(seAngleDiff * seAngleDiff) / 0.16);

  const coastWave =
    2.4 * Math.sin(angle * 5 + 0.7) +
    1.35 * Math.cos(angle * 9 - 0.9) +
    0.65 * Math.sin(angle * 17 + 0.2);

  let d = r - (baseRadius + nwHeadland + sePortPeninsula + coastWave);

  if (z < -42 && Math.abs(x - 3.5) < 12) {
    const canalD = 6.2 - Math.abs(x - 3.5);
    const northReach = smooth(-38, -48, z);
    d = Math.max(d, canalD * northReach - 1.5);
  }

  const bayMask = Math.exp(-Math.pow((z - 1.5) / 20.5, 2));
  if (x > 58) {
    d = Math.max(d, x - (86.0 - 20.5 * bayMask));
  }

  const inHarborX = x > 54 && x < 92;
  const inHarborZ = z > 35 && z < 60;
  if (inHarborX && inHarborZ) {
    const bx = Math.min(x - 54, 92 - x);
    const bz = Math.min(z - 35, 60 - z);
    d = Math.max(d, Math.min(bx, bz));
  }

  return d;
}

function rawMountainElevation(x, z) {
  let h = 0;

  for (let i = 0; i < HERO_PEAKS.length; i += 1) {
    const p = HERO_PEAKS[i];
    const dx = (x - p.x) / p.rx;
    const dz = (z - p.z) / p.rz;
    const radial = Math.sqrt(dx * dx + dz * dz);
    const peak = Math.exp(-Math.pow(radial, 1.38));
    const ridge = 0.26 * Math.exp(-Math.pow((x - p.x - 3.8) / (p.rx * 0.55), 2) - Math.pow((z - p.z + 4.2) / (p.rz * 0.55), 2));
    h += p.height * (peak + ridge);
  }

  // Dramatic craggy strata + Matterhorn facet sculpting (#590 & #591)
  if (h > 0.7) {
    const ridge = ridgedFbm2(x * 0.095 + 2.7, z * 0.095 - 1.4, 3, 18.2);
    const detail = fbm2(x * 0.21 - 3.1, z * 0.21 + 4.9, 3, 31.4);
    const mask = smooth(1.0, 9.0, h);
    const strata = h > 5 ? Math.sin(h * 0.68 + detail * 1.6) * 0.42 : 0;
    h += (ridge * 1.85 + (detail - 0.5) * 1.15) * (0.45 + mask * 4.4) + strata * mask;
  }

  const distCenter = Math.hypot(x, z);
  const cityFlatMask = smooth(45.5, 53.0, distCenter);
  return h * cityFlatMask;
}

export function getTerrainHeight(x, z) {
  const coastD = getIslandSignedDist(x, z);

  if (coastD >= 4.5) {
    return -5.2;
  }

  let baseH;
  if (coastD > 0) {
    const t = 1 - smooth(0, 4.5, coastD);
    baseH = THREE.MathUtils.lerp(-5.2, WATER_Y + 0.1, t);
  } else if (coastD > -6.5) {
    const t = smooth(0, -6.5, coastD);
    baseH = THREE.MathUtils.lerp(WATER_Y + 0.1, LAND_Y + 0.06, t);
  } else {
    baseH = LAND_Y + 0.06;
  }

  const inQuay = x > 36 && x < 86 && z > 20 && z < 60 && coastD < -0.5;
  if (inQuay) {
    baseH = Math.max(baseH, LAND_Y + 0.25);
  }

  const neLift = smooth(49, 60, Math.hypot(x - 10, z + 10)) * smooth(30, 52, x) * smooth(-12, -46, z) * smooth(-2, -8, coastD);
  baseH += neLift * 1.1;

  const mtn = rawMountainElevation(x, z) * smooth(-1.5, -6.0, coastD);
  let totalH = baseH + mtn;

  // Carve alpine river gorge channel cleanly down NW flank into ocean (#590 & #591)
  if (x < -48 && z < 4 && z > -34) {
    const { dist, t } = getRiverDist(x, z);
    if (dist < 4.5) {
      const bankCarve = 1 - smooth(1.2, 4.5, dist);
      const bedElev = THREE.MathUtils.lerp(13.5, WATER_Y - 0.85, Math.pow(t, 0.72));
      totalH = THREE.MathUtils.lerp(totalH, Math.min(totalH, bedElev), bankCarve * 0.86);
    }
  }

  // Smooth switchback road shelf across mountainside
  if (x < -34 && z < -4 && coastD < -2.0 && totalH > 0.4) {
    const pts = getMountainSamples();
    let bestSq = Infinity;
    let bestIdx = 0;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const res = distToSegmentSq(x, z, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z);
      if (res.distSq < bestSq) {
        bestSq = res.distSq;
        bestIdx = i + res.t;
      }
    }
    const dRoad = Math.sqrt(bestSq);
    if (dRoad < 4.8) {
      const i0 = Math.floor(bestIdx);
      const i1 = Math.min(pts.length - 1, i0 + 1);
      const f = bestIdx - i0;
      const rx = THREE.MathUtils.lerp(pts[i0].x, pts[i1].x, f);
      const rz = THREE.MathUtils.lerp(pts[i0].z, pts[i1].z, f);
      const rawRoadH = LAND_Y + 0.14 + rawMountainElevation(rx, rz) * 0.72;
      const roadBlend = 1 - smooth(1.6, 4.8, dRoad);
      totalH = THREE.MathUtils.lerp(totalH, rawRoadH, roadBlend);
    }
  }

  return totalH;
}

export function getMountainRoadHeight(x, z) {
  return LAND_Y + 0.2 + rawMountainElevation(x, z) * 0.72;
}
