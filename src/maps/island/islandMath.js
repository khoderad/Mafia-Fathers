import * as THREE from 'three';
import { fbm2, ridgedFbm2 } from '../../world/materials.js';

export const WATER_Y = -2.25;
export const LAND_Y = 0.0;

// Ring Highway and Elevated Monorail radii matching reference city map
export const RING_ROAD_RADIUS = 43.2;
export const RING_ROAD_WIDTH = 4.2;
export const MONORAIL_RADIUS = 46.8;
export const INNER_PLAZA_RADIUS = 16.2;
export const INNER_RING_RADIUS = 23.0;
export const OUTER_RING_RADIUS = 33.4;

export const HERO_PEAKS = [
  { x: -58, z: -32, height: 39.5, rx: 16.5, rz: 14.5 },
  { x: -43, z: -45, height: 31.0, rx: 14.0, rz: 12.5 },
  { x: -73, z: -18, height: 24.5, rx: 13.5, rz: 12.0 },
  { x: -50, z: -18, height: 14.5, rx: 11.5, rz: 10.5 },
];

export const BOARDWALK_CENTER = { x: 75.5, z: 2.0 };

// Switchback mountain scenic drive climbing up the NW peak before descending to the ring road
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

const smooth = (a, b, v) => {
  const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Distance to polyline segment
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
    const curve = getMountainRoadCurve();
    cachedMountainSamples = curve.getPoints(90);
  }
  return cachedMountainSamples;
}

/**
 * Signed coast distance (< 0 inside main landmass, 0 at shore, > 0 in open sea).
 * Crafted to match reference artwork:
 * - Large rounded urban island core
 * - NW rocky headland peninsula
 * - North scenic canal bay between skyscrapers & marina headland
 * - East crescent cove separating NE coast & SE port
 * - SE dredged rectangular harbor basin
 * - Smooth W/SW golden beach coves
 */
export function getIslandSignedDist(x, z) {
  // Base organic coastline radius as a function of polar angle
  const angle = Math.atan2(z, x);
  const r = Math.hypot(x, z);

  // Directional asymmetry: wider East/West (~86), generous North/South (~68-74)
  const rx = 86.0;
  const rz = 69.0;
  const baseRadius = (rx * rz) / Math.hypot(rz * Math.cos(angle), rx * Math.sin(angle));

  // Headland bulge toward NW mountains (angle around -2.4 rad)
  const nwAngleDiff = Math.atan2(Math.sin(angle + 2.48), Math.cos(angle + 2.48));
  const nwHeadland = 15.5 * Math.exp(-(nwAngleDiff * nwAngleDiff) / 0.24);

  // SE Commercial Port headland bulge (angle around +0.46 rad)
  const seAngleDiff = Math.atan2(Math.sin(angle - 0.48), Math.cos(angle - 0.48));
  const sePortPeninsula = 8.5 * Math.exp(-(seAngleDiff * seAngleDiff) / 0.16);

  // Gentle organic coastline bays
  const coastWave =
    2.4 * Math.sin(angle * 5 + 0.7) +
    1.35 * Math.cos(angle * 9 - 0.9) +
    0.65 * Math.sin(angle * 17 + 0.2);

  let d = r - (baseRadius + nwHeadland + sePortPeninsula + coastWave);

  // Carve North Waterfront Bay & Canal leading toward twin glass towers
  // North canal inlet: x near [0..8], z from -46 out to ocean
  if (z < -42 && Math.abs(x - 3.5) < 12) {
    const canalD = 6.2 - Math.abs(x - 3.5);
    const northReach = smooth(-38, -48, z);
    d = Math.max(d, canalD * northReach - 1.5);
  }

  // Carve East Entertainment Crescent Bay behind boardwalk pier & Ferris wheel
  const bayMask = Math.exp(-Math.pow((z - 1.5) / 20.5, 2));
  if (x > 58) {
    d = Math.max(d, x - (86.0 - 20.5 * bayMask));
  }

  // Carve SE Harbor Basin slip for berthed cruise & cargo ships
  const inHarborX = x > 54 && x < 92;
  const inHarborZ = z > 35 && z < 60;
  if (inHarborX && inHarborZ) {
    const bx = Math.min(x - 54, 92 - x);
    const bz = Math.min(z - 35, 60 - z);
    const harborDepth = Math.min(bx, bz);
    d = Math.max(d, harborDepth);
  }

  return d;
}

function rawMountainElevation(x, z) {
  // Only NW quadrant (-96..-26, -72..+8) rises cleanly into alpine hills
  const edgeCalm = 1 - smooth(41.5, 45.5, Math.hypot(x, z));
  let h = 0;

  for (let i = 0; i < HERO_PEAKS.length; i += 1) {
    const p = HERO_PEAKS[i];
    const dx = (x - p.x) / p.rx;
    const dz = (z - p.z) / p.rz;
    const radial = Math.sqrt(dx * dx + dz * dz);
    const peak = Math.exp(-Math.pow(radial, 1.48));
    // Flanking buttress ridge
    const ridge = 0.24 * Math.exp(-Math.pow((x - p.x - 4) / (p.rx * 0.6), 2) - Math.pow((z - p.z + 4) / (p.rz * 0.6), 2));
    h += p.height * (peak + ridge);
  }

  // Crisp rocky crag modulation via ridged FBM
  if (h > 0.8) {
    const ridge = ridgedFbm2(x * 0.08 + 2.7, z * 0.08 - 1.4, 3, 18.2);
    const detail = fbm2(x * 0.19 - 3.1, z * 0.19 + 4.9, 3, 31.4);
    const mask = smooth(1.2, 10.0, h);
    const strata = h > 6 ? Math.sin(h * 0.62 + detail * 1.5) * 0.34 : 0;
    h += (ridge * 1.45 + (detail - 0.5) * 0.95) * (0.4 + mask * 3.8) + strata * mask;
  }

  // Keep the inner city & ring highway completely flat
  const distCenter = Math.hypot(x, z);
  const cityFlatMask = smooth(45.5, 53.0, distCenter);
  return h * cityFlatMask * (1 - edgeCalm * 0.0);
}

/**
 * Unified island surface elevation at (x, z).
 * Smoothly blends deep seabed (-5.5) -> sandy beach -> urban plateau (+0.05) -> NW peaks (+40)
 * while carving a smooth road bench for the mountain switchback highway!
 */
export function getTerrainHeight(x, z) {
  const coastD = getIslandSignedDist(x, z);

  // Submerged continental shelf -> shoreline -> coastal bluff/plateau
  if (coastD >= 4.5) {
    return -5.2;
  }

  let baseH;
  if (coastD > 0) {
    // Underwater sandy shoal sloping gently toward surf line
    const t = 1 - smooth(0, 4.5, coastD);
    baseH = THREE.MathUtils.lerp(-5.2, WATER_Y + 0.1, t);
  } else if (coastD > -5.5) {
    // Golden sandy beach slope rising softly to island grass plateau
    const t = smooth(0, -5.5, coastD);
    baseH = THREE.MathUtils.lerp(WATER_Y + 0.1, LAND_Y + 0.06, t);
  } else {
    baseH = LAND_Y + 0.06;
  }

  // Keep SE industrial harbor quay flat concrete
  const inQuay = x > 36 && x < 86 && z > 20 && z < 60 && coastD < -0.5;
  if (inQuay) {
    baseH = Math.max(baseH, LAND_Y + 0.25);
  }

  // Keep NE slight villa bluff slightly elevated (+0.5m) for visual layering
  const neLift = smooth(49, 60, Math.hypot(x - 10, z + 10)) * smooth(30, 52, x) * smooth(-12, -46, z) * smooth(-2, -8, coastD);
  baseH += neLift * 1.1;

  // NW mountain elevation outside urban ring road
  const mtn = rawMountainElevation(x, z) * smooth(-1.5, -6.0, coastD);
  let totalH = baseH + mtn;

  // Flatten curved mountain road shelf smoothly onto the mountainside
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
