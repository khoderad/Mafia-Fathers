import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';
import {
  LAND_Y,
  MONORAIL_RADIUS,
  RING_ROAD_RADIUS,
  RING_ROAD_WIDTH,
  getMountainRoadCurve,
  getMountainRoadHeight,
} from './islandMath.js';

function createRoadRibbonGeometry(points, width, yFn, uvScale = 0.08, segments = 64) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.35);
  const sampled = curve.getSpacedPoints(segments);
  const positions = [];
  const uvs = [];
  const indices = [];
  const half = width * 0.5;
  let dist = 0;

  for (let i = 0; i < sampled.length; i += 1) {
    const p = sampled[i];
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(sampled.length - 1, i + 1)];
    if (i > 0) dist += p.distanceTo(sampled[i - 1]);

    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;

    const lx = p.x + nx * half;
    const lz = p.z + nz * half;
    const rx = p.x - nx * half;
    const rz = p.z - nz * half;
    const ly = yFn(lx, lz, i, sampled.length);
    const ry = yFn(rx, rz, i, sampled.length);

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, dist * uvScale, 1, dist * uvScale);

    if (i < sampled.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geometry: geo, curve };
}

function createClosedRingRibbon(radius, width, y, segments = 128, uvRepeats = 24) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const rIn = radius - width * 0.5;
  const rOut = radius + width * 0.5;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const ang = t * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    positions.push(ca * rIn, y, sa * rIn, ca * rOut, y, sa * rOut);
    uvs.push(0, t * uvRepeats, 1, t * uvRepeats);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function addIslandTransport(scene, textures, islandTex, isNight = false) {
  const roadMat = new THREE.MeshStandardMaterial({
    map: islandTex.highwayMap,
    bumpMap: textures?.asphaltBump || null,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.04,
  });

  const blvdMat = new THREE.MeshStandardMaterial({
    map: islandTex.boulevardMap,
    bumpMap: textures?.asphaltBump || null,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.03,
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#d6d1c3',
    map: textures?.sidewalkMap || null,
    bumpMap: textures?.sidewalkBump || null,
    bumpScale: 0.04,
    roughness: 0.92,
  });

  const group = new THREE.Group();
  group.name = 'island-transport-network';

  // 1. Main Ring Highway + wide sidewalks
  const ringSidewalk = new THREE.Mesh(
    createClosedRingRibbon(RING_ROAD_RADIUS, RING_ROAD_WIDTH + 1.4, LAND_Y + 0.09, 128, 36),
    sidewalkMat
  );
  ringSidewalk.receiveShadow = true;
  const ringHighway = new THREE.Mesh(
    createClosedRingRibbon(RING_ROAD_RADIUS, RING_ROAD_WIDTH, LAND_Y + 0.145, 128, 28),
    roadMat
  );
  ringHighway.receiveShadow = true;
  group.add(ringSidewalk, ringHighway);

  // Inner Plaza Boulevard Loop & Mid Residential Ring Loop
  [16.2, 28.4].forEach((r, idx) => {
    const sw = new THREE.Mesh(
      createClosedRingRibbon(r, idx === 0 ? 3.2 : 3.4, LAND_Y + 0.085, 96, 22),
      sidewalkMat
    );
    sw.receiveShadow = true;
    const rd = new THREE.Mesh(
      createClosedRingRibbon(r, idx === 0 ? 2.2 : 2.4, LAND_Y + 0.13, 96, 16),
      blvdMat
    );
    rd.receiveShadow = true;
    group.add(sw, rd);
  });

  // 2. Radial boulevards & district avenues
  const flatY = () => LAND_Y + 0.125;
  const flatSwY = () => LAND_Y + 0.08;
  const roadPaths = [
    { pts: [[0, 16.2], [0, 43.2], [0, 56.5]], w: 3.1, mat: blvdMat },
    { pts: [[0, -16.2], [2.5, -30.0], [3.5, -45.5]], w: 2.9, mat: blvdMat },
    { pts: [[16.2, 0], [43.2, 0], [56.0, 1.0], [67.0, 1.8]], w: 3.2, mat: blvdMat },
    { pts: [[-16.2, 0], [-43.2, 0], [-61.0, 4.0], [-74.0, 10.0]], w: 2.8, mat: blvdMat },
    { pts: [[26.0, 34.0], [37.5, 25.0], [54.0, 29.0], [72.0, 32.0]], w: 3.3, mat: blvdMat },
    { pts: [[-42.0, 11.0], [-56.0, 18.0], [-62.0, 35.0], [-50.0, 50.0], [-28.0, 58.0], [0, 56.5]], w: 2.3, mat: blvdMat },
    { pts: [[0, 56.5], [22.0, 58.0], [42.0, 51.0], [48.0, 32.0]], w: 2.2, mat: blvdMat },
    { pts: [[28.5, -32.0], [42.5, -38.0], [58.0, -34.0], [67.5, -18.0], [59.0, -2.0]], w: 2.2, mat: blvdMat },
  ];

  const vehicleRoutes = [];
  roadPaths.forEach((rp, idx) => {
    const vectors = rp.pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const sw = createRoadRibbonGeometry(vectors, rp.w + 0.9, flatSwY, 0.08, 48);
    const rd = createRoadRibbonGeometry(vectors, rp.w, flatY, 0.075, 48);
    const swMesh = new THREE.Mesh(sw.geometry, sidewalkMat);
    const rdMesh = new THREE.Mesh(rd.geometry, rp.mat);
    swMesh.receiveShadow = true;
    rdMesh.receiveShadow = true;
    group.add(swMesh, rdMesh);
    if (idx < 5) vehicleRoutes.push(rd.curve);
  });

  // Crisp Instanced Zebra Crosswalks at Ring Highway & Cardinal Boulevard Junctions
  const crosswalkPaint = new THREE.MeshStandardMaterial({ color: '#f3efe4', roughness: 0.8 });
  const cwMatrices = [];
  const cwDummy = new THREE.Object3D();
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang) => {
    [16.2, 28.4, RING_ROAD_RADIUS].forEach((r) => {
      const ix = Math.cos(ang) * r;
      const iz = Math.sin(ang) * r;
      for (const offset of [-1.8, 1.8]) {
        for (let s = -2; s <= 2; s += 1) {
          cwDummy.position.set(ix + Math.cos(ang) * offset - Math.sin(ang) * s * 0.35, LAND_Y + 0.16, iz + Math.sin(ang) * offset + Math.cos(ang) * s * 0.35);
          cwDummy.rotation.set(0, -ang, 0);
          cwDummy.scale.set(0.65, 0.02, 0.18);
          cwDummy.updateMatrix();
          cwMatrices.push(cwDummy.matrix.clone());
        }
      }
    });
  });
  const cwInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), crosswalkPaint, cwMatrices.length);
  cwMatrices.forEach((m, i) => cwInst.setMatrixAt(i, m));
  cwInst.instanceMatrix.needsUpdate = true;
  group.add(cwInst);

  // South Roundabout island & Fountain Plinth at (0, 56.5)
  const rbtRing = new THREE.Mesh(createClosedRingRibbon(4.2, 2.8, LAND_Y + 0.14, 36, 6), blvdMat);
  rbtRing.receiveShadow = true;
  const rbtIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.8, 0.42, 24),
    new THREE.MeshStandardMaterial({ color: '#5c9d49', roughness: 0.92 })
  );
  rbtIsland.position.set(0, LAND_Y + 0.22, 56.5);
  rbtIsland.receiveShadow = true;
  group.add(rbtRing, rbtIsland);

  // 3. Winding NW Switchback Mountain Road + Stone Retaining Bed + Timber Waterfall Gorge Bridge (#591)
  const mtnCurve = getMountainRoadCurve();
  const mtnPts = mtnCurve.getPoints(90);
  const mtnBed = createRoadRibbonGeometry(
    mtnPts,
    3.2,
    (x, z) => Math.max(LAND_Y + 0.14, getMountainRoadHeight(x, z) + 0.45),
    0.09,
    90
  );
  const mtnBedMesh = new THREE.Mesh(mtnBed.geometry, sidewalkMat);
  mtnBedMesh.receiveShadow = true;
  mtnBedMesh.castShadow = true;
  group.add(mtnBedMesh);

  const mtnRibbon = createRoadRibbonGeometry(
    mtnPts,
    2.4,
    (x, z) => Math.max(LAND_Y + 0.22, getMountainRoadHeight(x, z) + 0.58),
    0.09,
    90
  );
  const mtnRoadMesh = new THREE.Mesh(mtnRibbon.geometry, blvdMat);
  mtnRoadMesh.receiveShadow = true;
  mtnRoadMesh.castShadow = true;
  group.add(mtnRoadMesh);

  // Timber Trestle Bridge spanning Waterfall Gorge (#591 reference) at (-59.5, -21.5)
  const woodBridgeMat = new THREE.MeshStandardMaterial({ color: '#8f653e', roughness: 0.85 });
  const bridgeY = getMountainRoadHeight(-59.5, -21.5) + 0.65;
  const trestleDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 2.7), woodBridgeMat);
  trestleDeck.position.set(-59.5, bridgeY, -21.5);
  trestleDeck.rotation.y = 0.62;
  trestleDeck.castShadow = true;
  group.add(trestleDeck);

  // Guard bollards
  const mtnPosts = [];
  for (let i = 4; i < mtnPts.length - 4; i += 3) {
    const p = mtnPts[i];
    const next = mtnPts[i + 1];
    const len = Math.hypot(next.x - p.x, next.z - p.z) || 1;
    const nx = -(next.z - p.z) / len;
    const nz = (next.x - p.x) / len;
    for (const s of [-1, 1]) {
      const px = p.x + nx * s * 1.25;
      const pz = p.z + nz * s * 1.25;
      mtnPosts.push({ x: px, y: getMountainRoadHeight(px, pz) + 0.64, z: pz });
    }
  }
  const postInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.45, 6),
    new THREE.MeshStandardMaterial({ color: '#e6dfd0', roughness: 0.75 }),
    mtnPosts.length
  );
  const dummy = new THREE.Object3D();
  mtnPosts.forEach((pt, idx) => {
    dummy.position.set(pt.x, pt.y, pt.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.castShadow = true;
  group.add(postInst);

  // Mountain Timber Scenic Overlook Deck (#590 reference)
  const topPt = mtnPts[mtnPts.length - 1];
  const deckY = getMountainRoadHeight(topPt.x, topPt.z) + 0.62;
  const overlook = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.48, 16), woodBridgeMat);
  overlook.position.set(topPt.x, deckY, topPt.z);
  overlook.castShadow = true;
  overlook.receiveShadow = true;
  group.add(overlook);

  // 4. Elevated Ring Monorail Viaduct, 2 Glass-Arched Stations, Support Pylons & 2 Animated Trains
  const monorailY = 4.9;
  const railMat = new THREE.MeshStandardMaterial({ color: '#dce3eb', roughness: 0.38, metalness: 0.45 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: '#bcc5cf', roughness: 0.55, metalness: 0.25 });
  const neonRailMat = new THREE.MeshStandardMaterial({
    color: '#46dcff',
    emissive: '#1ab8ff',
    emissiveIntensity: isNight ? 2.2 : 0.25,
    roughness: 0.2,
  });
  neonRailMat.name = 'mf-neon-blue';

  const railTrack = new THREE.Mesh(new THREE.TorusGeometry(MONORAIL_RADIUS, 0.48, 8, 128), railMat);
  railTrack.rotation.x = Math.PI / 2;
  railTrack.position.y = monorailY;
  railTrack.scale.set(1, 1, 0.72);
  railTrack.castShadow = true;

  const neonTrack = new THREE.Mesh(new THREE.TorusGeometry(MONORAIL_RADIUS, 0.12, 6, 128), neonRailMat);
  neonTrack.rotation.x = Math.PI / 2;
  neonTrack.position.y = monorailY - 0.38;
  group.add(railTrack, neonTrack);

  const pylonCount = 34;
  const pylonCols = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.45, monorailY - 0.2, 10), pylonMat, pylonCount);
  const pylonCaps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.42, 0.8), pylonMat, pylonCount);
  pylonCols.castShadow = true;
  pylonCaps.castShadow = true;
  for (let i = 0; i < pylonCount; i += 1) {
    const ang = (i / pylonCount) * Math.PI * 2;
    const px = Math.cos(ang) * MONORAIL_RADIUS;
    const pz = Math.sin(ang) * MONORAIL_RADIUS;
    dummy.position.set(px, (monorailY - 0.2) / 2, pz);
    dummy.rotation.set(0, -ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pylonCols.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, monorailY - 0.42, pz);
    dummy.updateMatrix();
    pylonCaps.setMatrixAt(i, dummy.matrix);
  }
  pylonCols.instanceMatrix.needsUpdate = true;
  pylonCaps.instanceMatrix.needsUpdate = true;
  group.add(pylonCols, pylonCaps);

  const glassCanopyMat = new THREE.MeshPhysicalMaterial({
    color: '#9ee4fa',
    roughness: 0.1,
    metalness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.64,
  });
  [0, Math.PI].forEach((ang) => {
    const st = new THREE.Group();
    const sx = Math.cos(ang) * MONORAIL_RADIUS;
    const sz = Math.sin(ang) * MONORAIL_RADIUS;
    st.position.set(sx, LAND_Y, sz);
    st.rotation.y = -ang;

    const platform = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 9.6), sidewalkMat);
    platform.position.y = monorailY - 0.45;
    platform.castShadow = true;
    const concourse = new THREE.Mesh(new THREE.BoxGeometry(2.4, monorailY - 0.7, 4.4), pylonMat);
    concourse.position.y = (monorailY - 0.7) / 2;
    concourse.castShadow = true;
    const arch = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 9.2, 16, 1, false, 0, Math.PI),
      glassCanopyMat
    );
    arch.rotation.x = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.y = monorailY + 0.1;
    const band = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 9.8), neonRailMat);
    band.position.y = monorailY - 0.18;
    st.add(platform, concourse, arch, band);
    group.add(st);
  });

  const trainWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f8fc', roughness: 0.24, metalness: 0.35 });
  const trainGlassMat = new THREE.MeshStandardMaterial({
    color: '#1b354b',
    emissive: isNight ? '#7edbff' : '#102436',
    emissiveIntensity: isNight ? 0.9 : 0.15,
    roughness: 0.12,
    metalness: 0.6,
  });
  trainGlassMat.name = 'mf-car-glass';

  const trains = [
    { angle: 0.4, speed: 0.12, cars: [] },
    { angle: 3.55, speed: -0.105, cars: [] },
  ];
  trains.forEach((tr) => {
    for (let c = 0; c < 3; c += 1) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 2.75), trainWhiteMat);
      body.castShadow = true;
      const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 2.35), trainGlassMat);
      cabinWin.position.y = 0.08;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 2.76), neonRailMat);
      trim.position.y = -0.32;
      car.add(body, cabinWin, trim);
      group.add(car);
      tr.cars.push(car);
    }
  });

  // 5. Instanced Street Lamps + Traffic Lights at Ring Highway Junctions
  const lampPoints = [];
  for (let i = 0; i < 40; i += 1) {
    const ang = (i / 40) * Math.PI * 2;
    lampPoints.push({ x: Math.cos(ang) * (RING_ROAD_RADIUS - 2.35), z: Math.sin(ang) * (RING_ROAD_RADIUS - 2.35), ang: -ang });
  }
  for (let i = 0; i < 20; i += 1) {
    const ang = (i / 20) * Math.PI * 2;
    lampPoints.push({ x: Math.cos(ang) * 16.2 * 0.9, z: Math.sin(ang) * 16.2 * 0.9, ang: -ang });
  }
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: isNight ? '#fff4ca' : '#e4d5ae',
    emissive: isNight ? '#ffd36a' : '#6d6249',
    emissiveIntensity: isNight ? 3.5 : 0.16,
    roughness: 0.28,
  });
  lampGlowMat.name = 'mf-street-lamp';
  const lampPoolMat = new THREE.MeshBasicMaterial({
    color: '#ffd985',
    map: textures?.lampGlowMap || null,
    transparent: true,
    opacity: isNight ? 0.44 : 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  lampPoolMat.name = 'mf-street-light-pool';

  const lampPoles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.08, 3.3, 7), pylonMat, lampPoints.length);
  const lampHeads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.14, 0.3), lampGlowMat, lampPoints.length);
  const lampPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.2, 4.2), lampPoolMat, lampPoints.length);
  lampPoles.castShadow = true;
  lampPoints.forEach((lp, i) => {
    dummy.position.set(lp.x, LAND_Y + 1.65, lp.z);
    dummy.rotation.set(0, lp.ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lp.x, LAND_Y + 3.32, lp.z);
    dummy.updateMatrix();
    lampHeads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lp.x, LAND_Y + 0.17, lp.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampPools.setMatrixAt(i, dummy.matrix);
  });
  lampPoles.instanceMatrix.needsUpdate = true;
  lampHeads.instanceMatrix.needsUpdate = true;
  lampPools.instanceMatrix.needsUpdate = true;
  group.add(lampPoles, lampHeads, lampPools);

  // 6. Reference #588: 4 Distinct Multi-Part Traffic Vehicle Models (Sedan, Family SUV, City Taxi Cab, Crimson Sports Coupe)
  const carCount = 40;
  const carBodyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.22,
    metalness: 0.62,
    emissive: '#101822',
    emissiveIntensity: 0.1,
  });
  carBodyMat.name = 'mf-car-paint';
  const carHeadMat = new THREE.MeshBasicMaterial({
    color: '#fff4be',
    transparent: true,
    opacity: isNight ? 0.95 : 0.22,
  });
  carHeadMat.name = 'mf-car-headlamp';
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1c2026', roughness: 0.8 });
  const taxiSignMat = new THREE.MeshStandardMaterial({ color: '#ffe169', emissive: '#ffbe0b', emissiveIntensity: 1.1 });

  const carBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.86, 0.34, 1.65), carBodyMat, carCount);
  const carCabins = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.74, 0.28, 0.95),
    new THREE.MeshStandardMaterial({ color: '#1a2c3d', roughness: 0.12, metalness: 0.68 }),
    carCount
  );
  const wheelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.94, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const carWheels = new THREE.InstancedMesh(wheelGeo, wheelMat, carCount * 2);
  const carLights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.68, 0.11, 0.1), carHeadMat, carCount);
  const taxiTopCount = 10;
  const taxiToppers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.12, 0.2), taxiSignMat, taxiTopCount);
  carBodies.castShadow = true;

  // Map colors faithfully to #588 samples: Blue Sedan, Silver SUV, Yellow Taxi Cab, Crimson Sports Coupe
  const vehicleSpecs = ['#1f5ea8', '#aeb7c2', '#f5b82e', '#d62828'];
  const tmpCol = new THREE.Color();
  const cars = [];
  let taxiCursor = 0;

  for (let i = 0; i < carCount; i += 1) {
    const kindIdx = i % 4; // 0: sedan, 1: suv, 2: taxi, 3: sports coupe
    carBodies.setColorAt(i, tmpCol.set(vehicleSpecs[kindIdx]));
    const mode = i < 28 ? 'ring' : 'avenue';
    const laneSign = i % 2 === 0 ? 1 : -1;
    const isTaxi = kindIdx === 2 && taxiCursor < taxiTopCount;
    const taxiIdx = isTaxi ? taxiCursor++ : -1;

    cars.push({
      kindIdx,
      taxiIdx,
      mode,
      laneSign,
      t: hash2(i, 1, 77),
      speed: mode === 'ring' ? (0.028 + hash2(i, 2, 13) * 0.018) * laneSign : 0.075 + hash2(i, 2, 19) * 0.04,
      routeIdx: i % vehicleRoutes.length,
    });
  }
  if (carBodies.instanceColor) carBodies.instanceColor.needsUpdate = true;
  group.add(carBodies, carCabins, carWheels, carLights, taxiToppers);

  scene.add(group);

  const carPos = new THREE.Vector3();
  const carTan = new THREE.Vector3();

  return {
    vehicleCount: carCount,
    update(delta) {
      trains.forEach((tr) => {
        tr.angle += tr.speed * delta;
        const dir = Math.sign(tr.speed);
        tr.cars.forEach((car, idx) => {
          const carAngle = tr.angle - dir * idx * 0.068;
          car.position.set(
            Math.cos(carAngle) * MONORAIL_RADIUS,
            monorailY + 0.56,
            Math.sin(carAngle) * MONORAIL_RADIUS
          );
          car.rotation.y = -carAngle + (dir > 0 ? 0 : Math.PI);
        });
      });

      for (let i = 0; i < cars.length; i += 1) {
        const c = cars[i];
        c.t = (c.t + c.speed * delta + 1) % 1;
        let heading = 0;
        if (c.mode === 'ring') {
          const ang = c.t * Math.PI * 2;
          const r = RING_ROAD_RADIUS + c.laneSign * 0.95;
          carPos.set(Math.cos(ang) * r, LAND_Y + 0.34, Math.sin(ang) * r);
          heading = -ang + (c.laneSign > 0 ? 0 : Math.PI);
        } else {
          const curve = vehicleRoutes[c.routeIdx];
          curve.getPointAt(c.t, carPos);
          curve.getTangentAt(c.t, carTan);
          carPos.x += -carTan.z * 0.55;
          carPos.z += carTan.x * 0.55;
          carPos.y = LAND_Y + 0.34;
          heading = Math.atan2(carTan.x, carTan.z);
        }

        // Distinctive proportions per vehicle class (#588)
        const scaleBodyY = c.kindIdx === 1 ? 1.28 : c.kindIdx === 3 ? 0.78 : 1.0;
        const scaleCabLen = c.kindIdx === 1 ? 1.32 : c.kindIdx === 3 ? 0.74 : 1.0;

        dummy.position.copy(carPos);
        dummy.rotation.set(0, heading, 0);
        dummy.scale.set(1, scaleBodyY, 1);
        dummy.updateMatrix();
        carBodies.setMatrixAt(i, dummy.matrix);

        dummy.position.set(carPos.x, carPos.y + 0.24 * scaleBodyY, carPos.z);
        dummy.scale.set(1, scaleBodyY, scaleCabLen);
        dummy.updateMatrix();
        carCabins.setMatrixAt(i, dummy.matrix);

        // Front & Rear wheel axle assemblies (geometry already rotated horizontally)
        const fx = Math.sin(heading) * 0.5;
        const fz = Math.cos(heading) * 0.5;
        dummy.rotation.set(0, heading, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(carPos.x + fx, carPos.y - 0.14, carPos.z + fz);
        dummy.updateMatrix();
        carWheels.setMatrixAt(i * 2, dummy.matrix);

        dummy.position.set(carPos.x - fx, carPos.y - 0.14, carPos.z - fz);
        dummy.updateMatrix();
        carWheels.setMatrixAt(i * 2 + 1, dummy.matrix);

        dummy.position.set(carPos.x + Math.sin(heading) * 0.84, carPos.y, carPos.z + Math.cos(heading) * 0.84);
        dummy.rotation.set(0, heading, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        carLights.setMatrixAt(i, dummy.matrix);

        if (c.taxiIdx >= 0) {
          dummy.position.set(carPos.x, carPos.y + 0.44, carPos.z);
          dummy.updateMatrix();
          taxiToppers.setMatrixAt(c.taxiIdx, dummy.matrix);
        }
      }
      carBodies.instanceMatrix.needsUpdate = true;
      carCabins.instanceMatrix.needsUpdate = true;
      carWheels.instanceMatrix.needsUpdate = true;
      carLights.instanceMatrix.needsUpdate = true;
      taxiToppers.instanceMatrix.needsUpdate = true;
    },
  };
}
