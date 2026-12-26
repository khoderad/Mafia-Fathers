import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';
import { registerInteractiveSpec } from './islandLayout.js';
import {
  LAND_Y,
  getTerrainHeight,
} from './islandMath.js';

function createBoxMesh(geo, mat, x, y, z, sx, sy, sz, ry = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function addIslandCityCore(scene, textures, islandTex, allocator, registry, isNight = false) {
  const coreGroup = new THREE.Group();
  coreGroup.name = 'island-city-core';
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#ede3cf',
    map: textures?.facadeMap || null,
    bumpMap: textures?.facadeBump || null,
    bumpScale: 0.05,
    roughness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8f2e4', roughness: 0.58 });
  const graniteMat = new THREE.MeshStandardMaterial({
    color: '#d4cfc2',
    map: islandTex.plazaMap,
    roughness: 0.85,
  });
  const parkGrassMat = new THREE.MeshStandardMaterial({
    color: '#63b04d',
    map: textures?.parkGrassMap || null,
    bumpMap: textures?.grassBump || null,
    bumpScale: 0.05,
    roughness: 0.92,
  });
  const roofGardenMat = new THREE.MeshStandardMaterial({
    color: '#5ca94b',
    map: textures?.parkGrassMap || null,
    roughness: 0.9,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2b7338', roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab749', roughness: 0.25, metalness: 0.82 });
  const domeGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#6ad8f5',
    emissive: '#1d7698',
    emissiveIntensity: isNight ? 1.15 : 0.24,
    roughness: 0.08,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  domeGlassMat.name = 'mf-ship-windows';

  const winMat = new THREE.MeshStandardMaterial({
    color: '#8ccce0',
    map: textures?.windowMap || null,
    emissive: isNight ? '#ffca6b' : '#000000',
    emissiveMap: textures?.windowEmissiveMap || null,
    emissiveIntensity: isNight ? 1.2 : 0.0,
    roughness: 0.14,
    metalness: 0.5,
  });
  winMat.name = 'mf-apartment-windows';

  const steelTrimMat = new THREE.MeshStandardMaterial({ color: '#c7d3dd', roughness: 0.32, metalness: 0.72 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#333e48', roughness: 0.45, metalness: 0.58 });
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: '#ff4242',
    emissive: '#ff1f1f',
    emissiveIntensity: 3.4,
    roughness: 0.2,
  });

  // ==========================================================
  // 1. CENTRAL CIRCULAR PARK PLAZA & FLAGSHIP NEOCLASSICAL TOWN HALL (0, 0)
  // ==========================================================
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.6, 0.3, 64), parkGrassMat);
  plazaBase.position.set(0, LAND_Y + 0.16, 0);
  plazaBase.receiveShadow = true;
  coreGroup.add(plazaBase);

  const stoneOuterWalk = new THREE.Mesh(new THREE.RingGeometry(13.6, 15.0, 64), graniteMat);
  stoneOuterWalk.rotation.x = -Math.PI / 2;
  stoneOuterWalk.position.y = LAND_Y + 0.32;
  stoneOuterWalk.receiveShadow = true;
  coreGroup.add(stoneOuterWalk);

  const innerCourt = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.34, 48), graniteMat);
  innerCourt.position.set(0, LAND_Y + 0.22, 0);
  innerCourt.receiveShadow = true;
  coreGroup.add(innerCourt);

  // 8 radial landscaped walkways + manicured floral beds
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#e96488', roughness: 0.85 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const path = createBoxMesh(unitBox, graniteMat, Math.cos(a) * 11.4, LAND_Y + 0.31, Math.sin(a) * 11.4, 1.4, 0.08, 6.2, -a + Math.PI / 2);
    coreGroup.add(path);

    const fa = a + Math.PI / 8;
    const hedge = createBoxMesh(unitBox, hedgeMat, Math.cos(fa) * 11.2, LAND_Y + 0.48, Math.sin(fa) * 11.2, 2.8, 0.42, 0.9, -fa);
    const bed = createBoxMesh(unitBox, flowerMat, Math.cos(fa) * 11.2, LAND_Y + 0.45, Math.sin(fa) * 11.2, 1.8, 0.36, 0.45, -fa);
    coreGroup.add(hedge, bed);
  }

  // Animated Central Fountain South Forecourt (0, 10.6)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, LAND_Y + 0.35, 10.6);
  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.35, 28), stoneMat);
  fRim.receiveShadow = true;
  fountainGroup.add(fRim);
  const waterPoolMat = new THREE.MeshStandardMaterial({
    color: '#3bd6eb',
    map: islandTex.poolMap,
    roughness: 0.12,
    metalness: 0.3,
  });
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.38, 28), waterPoolMat);
  fountainGroup.add(fWater);
  const fPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.15, 16), trimMat);
  fPedestal.position.y = 0.5;
  fountainGroup.add(fPedestal);
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.45, 0.25, 20), trimMat);
  fBowl.position.y = 0.92;
  fountainGroup.add(fBowl);
  const sprayMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.25, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: '#c4f8ff', transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  sprayMesh.position.y = 1.65;
  fountainGroup.add(sprayMesh);
  coreGroup.add(fountainGroup);

  // Flagship Town Hall Architecture (0, LAND_Y + 0.38, 0)
  const thGroup = new THREE.Group();
  thGroup.position.set(0, LAND_Y + 0.38, -0.8);
  const thMeshes = [];
  const pushTh = (m) => {
    thGroup.add(m);
    thMeshes.push(m);
  };

  pushTh(createBoxMesh(unitBox, graniteMat, 0, 0.35, 0, 12.6, 0.7, 9.6));
  pushTh(createBoxMesh(unitBox, trimMat, 0, 0.22, 5.1, 6.4, 0.42, 1.4)); // Grand south staircase base
  pushTh(createBoxMesh(unitBox, trimMat, 0, 0.45, 4.7, 5.8, 0.36, 0.9));

  // Main Neoclassical Body + Flanking Wings
  pushTh(createBoxMesh(unitBox, stoneMat, 0, 2.25, 0, 10.8, 3.2, 7.6));
  pushTh(createBoxMesh(unitBox, winMat, 0, 2.35, 0, 10.92, 2.1, 6.8));
  pushTh(createBoxMesh(unitBox, trimMat, 0, 3.92, 0, 11.2, 0.34, 8.0)); // Cornice

  // Front Portico with 6 Fluted Columns & Classical Pediment
  pushTh(createBoxMesh(unitBox, stoneMat, 0, 2.25, 4.2, 5.4, 3.0, 1.4));
  const colGeo = new THREE.CylinderGeometry(0.19, 0.23, 3.1, 14);
  for (let i = -2.5; i <= 2.5; i += 1) {
    const c = new THREE.Mesh(colGeo, trimMat);
    c.position.set(i * 0.95, 2.2, 4.85);
    c.castShadow = true;
    pushTh(c);
  }
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.35, 4), trimMat);
  pediment.position.set(0, 4.45, 4.35);
  pediment.rotation.y = Math.PI / 4;
  pediment.scale.set(1.3, 0.85, 0.52);
  pediment.castShadow = true;
  pushTh(pediment);

  // Rotunda Drum + Illuminated Cyan Glass Dome + Golden Ribs + Lantern Finial + Flag
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.35, 2.0, 28), stoneMat);
  drum.position.set(0, 5.0, -0.2);
  drum.castShadow = true;
  pushTh(drum);
  const drumTrim = new THREE.Mesh(new THREE.CylinderGeometry(3.28, 3.28, 0.24, 28), goldMat);
  drumTrim.position.set(0, 6.02, -0.2);
  pushTh(drumTrim);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.85, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), domeGlassMat);
  dome.position.set(0, 6.1, -0.2);
  dome.scale.set(1, 1.15, 1);
  dome.castShadow = true;
  pushTh(dome);

  for (let a = 0; a < 8; a += 1) {
    const ang = (a / 8) * Math.PI * 2;
    const pts = [];
    for (let k = 0; k <= 12; k += 1) {
      const phi = (k / 12) * Math.PI * 0.5;
      pts.push(new THREE.Vector3(
        2.88 * Math.sin(phi) * Math.cos(ang),
        6.1 + 2.88 * 1.15 * Math.cos(phi),
        -0.2 + 2.88 * Math.sin(phi) * Math.sin(ang)
      ));
    }
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.055, 6, false), goldMat);
    pushTh(rib);
  }
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.9, 12), trimMat);
  cupola.position.set(0, 9.75, -0.2);
  pushTh(cupola);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.9, 8), goldMat);
  spire.position.set(0, 11.0, -0.2);
  pushTh(spire);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.06), new THREE.MeshStandardMaterial({ color: '#1b8ce0', roughness: 0.5 }));
  flag.position.set(0.58, 11.6, -0.2);
  thGroup.add(flag);

  coreGroup.add(thGroup);
  registerInteractiveSpec(registry, {
    id: 'island-townhall',
    name: 'Nexora Town Hall',
    type: 'townhall',
    lotIndex: allocator.take('townhall'),
    x: 0,
    y: LAND_Y + 0.38,
    z: -0.8,
    width: 13.5,
    depth: 11.0,
    height: 12.0,
    meshes: thMeshes,
  });

  // ==========================================================
  // 2. MID-RISE COURTYARD APARTMENTS WITH GREEN ROOF GARDENS
  // ==========================================================
  const apartmentMats = islandTex.apartments.map((pal) => {
    const m = new THREE.MeshStandardMaterial({
      map: pal.map,
      bumpMap: pal.bumpMap,
      bumpScale: 0.06,
      emissive: isNight ? '#ffca74' : '#000000',
      emissiveMap: pal.emissiveMap,
      emissiveIntensity: isNight ? 1.15 : 0.0,
      roughness: 0.52,
      metalness: 0.12,
    });
    m.name = 'mf-apartment-windows';
    return m;
  });

  const blockSpots = [
    // Inner apartment loop (flanking central park, open north canal)
    { angle: 0.55, r: 22.8, w: 7.4, d: 6.2, h: 6.8, style: 0, type: 'largeHome' },
    { angle: 1.05, r: 22.8, w: 7.2, d: 6.4, h: 7.6, style: 1, type: 'largeHome' },
    { angle: 2.08, r: 22.8, w: 7.4, d: 6.2, h: 6.4, style: 2, type: 'home' },
    { angle: 2.6, r: 22.8, w: 7.2, d: 6.4, h: 7.2, style: 0, type: 'largeHome' },
    { angle: -2.6, r: 23.0, w: 6.8, d: 5.8, h: 8.2, style: 1, type: 'largeHome' },
    { angle: -0.52, r: 23.0, w: 6.8, d: 5.8, h: 8.4, style: 2, type: 'largeHome' },
    // Outer apartment loop with courtyard U-layouts
    { angle: 0.34, r: 34.4, w: 8.6, d: 7.2, h: 8.4, style: 1, type: 'largeHome' },
    { angle: 0.88, r: 34.4, w: 8.8, d: 7.0, h: 9.2, style: 0, type: 'skylineHome' },
    { angle: 1.25, r: 34.8, w: 7.6, d: 6.8, h: 7.8, style: 2, type: 'shop' },
    { angle: 1.92, r: 34.8, w: 7.6, d: 6.8, h: 7.6, style: 1, type: 'realtor' },
    { angle: 2.34, r: 34.4, w: 8.8, d: 7.0, h: 8.8, style: 0, type: 'largeHome' },
    { angle: 2.8, r: 34.4, w: 8.4, d: 7.0, h: 7.4, style: 2, type: 'home' },
    { angle: -2.85, r: 34.4, w: 8.2, d: 6.8, h: 8.0, style: 0, type: 'taxi' },
    { angle: -0.32, r: 34.6, w: 8.2, d: 6.8, h: 8.8, style: 1, type: 'shop' },
  ];

  blockSpots.forEach((b, idx) => {
    const bx = Math.cos(b.angle) * b.r;
    const bz = Math.sin(b.angle) * b.r;
    const g = new THREE.Group();
    g.position.set(bx, LAND_Y + 0.1, bz);
    g.rotation.y = -b.angle + Math.PI / 2;

    const pickedMeshes = [];
    const fMat = apartmentMats[b.style % apartmentMats.length];

    // Landscaped concrete podium terrace
    const podium = createBoxMesh(unitBox, graniteMat, 0, 0.35, 0, b.w + 0.8, 0.7, b.d + 0.8);
    g.add(podium);
    pickedMeshes.push(podium);

    // U-shaped courtyard building wings (north, left, right wings leaving a landscaped central court)
    const wingH = b.h;
    const northWing = createBoxMesh(unitBox, fMat, 0, 0.7 + wingH / 2, -b.d * 0.28, b.w, wingH, b.d * 0.38);
    const leftWing = createBoxMesh(unitBox, fMat, -b.w * 0.33, 0.7 + (wingH * 0.88) / 2, b.d * 0.12, b.w * 0.34, wingH * 0.88, b.d * 0.65);
    const rightWing = createBoxMesh(unitBox, fMat, b.w * 0.33, 0.7 + (wingH * 0.88) / 2, b.d * 0.12, b.w * 0.34, wingH * 0.88, b.d * 0.65);
    g.add(northWing, leftWing, rightWing);
    pickedMeshes.push(northWing, leftWing, rightWing);

    // Roof Cornices + Lush Green Roof Gardens on top of wings!
    const roofCap = createBoxMesh(unitBox, trimMat, 0, 0.7 + wingH + 0.14, -b.d * 0.28, b.w + 0.25, 0.28, b.d * 0.42);
    const greenRoofN = createBoxMesh(unitBox, roofGardenMat, 0, 0.7 + wingH + 0.32, -b.d * 0.28, b.w * 0.78, 0.14, b.d * 0.26);
    const greenRoofL = createBoxMesh(unitBox, roofGardenMat, -b.w * 0.33, 0.7 + wingH * 0.88 + 0.16, b.d * 0.12, b.w * 0.24, 0.14, b.d * 0.5);
    const greenRoofR = createBoxMesh(unitBox, roofGardenMat, b.w * 0.33, 0.7 + wingH * 0.88 + 0.16, b.d * 0.12, b.w * 0.24, 0.14, b.d * 0.5);
    const courtLawn = createBoxMesh(unitBox, parkGrassMat, 0, 0.74, b.d * 0.18, b.w * 0.3, 0.12, b.d * 0.44);
    const penthouse = createBoxMesh(unitBox, stoneMat, 0, 0.7 + wingH + 0.58, -b.d * 0.28, b.w * 0.24, 0.55, b.d * 0.18);
    g.add(roofCap, greenRoofN, greenRoofL, greenRoofR, courtLawn, penthouse);

    // Mini roof shrubs
    for (let s = -1; s <= 1; s += 2) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), hedgeMat);
      bush.position.set(s * b.w * 0.25, 0.7 + wingH + 0.55, -b.d * 0.28);
      g.add(bush);
    }

    coreGroup.add(g);
    registerInteractiveSpec(registry, {
      id: `apt-${idx}`,
      name: `Core Block ${idx + 1}`,
      type: b.type,
      lotIndex: allocator.take(b.type),
      x: bx,
      y: LAND_Y + 0.1,
      z: bz,
      width: b.w,
      depth: b.d,
      height: wingH,
      meshes: pickedMeshes,
    });
  });

  // ==========================================================
  // 3. NORTH & NORTHEAST GLASS SKYSCRAPER DISTRICT + TWIN SKYBRIDGE TOWERS
  // ==========================================================
  const glassTowerMats = islandTex.skyscrapers.map((sk) => {
    const m = new THREE.MeshStandardMaterial({
      map: sk.map,
      roughnessMap: sk.roughnessMap,
      bumpMap: sk.bumpMap,
      bumpScale: 0.04,
      emissive: isNight ? '#ffffff' : '#000000',
      emissiveMap: sk.emissiveMap,
      emissiveIntensity: isNight ? 1.15 : 0.0,
      roughness: 0.18,
      metalness: 0.76,
    });
    m.name = 'mf-apartment-windows';
    return m;
  });

  const skylineSpecs = [
    // Hero North Canal Twin Glass Towers with Skybridge
    { x: -6.8, z: -30.5, w: 6.4, d: 6.2, h: 30.0, mat: 0, rot: 0, style: 'twin-left', type: 'skylineHome', name: 'Canal Twin West' },
    { x: 10.6, z: -30.5, w: 6.4, d: 6.2, h: 31.0, mat: 0, rot: 0, style: 'twin-right', type: 'tower', name: 'Canal Twin East' },
    // NE Slanted-Spire Apex Flagship Tower (matches tall slanted right tower in reference image!)
    { x: 24.5, z: -22.5, w: 7.4, d: 6.8, h: 42.0, mat: 2, rot: -0.35, style: 'slanted-spire', type: 'tower', name: 'Nexora Apex Tower' },
    // Iconic stepped modern towers curving around N & NE inner skyline
    { x: 19.5, z: -32.0, w: 6.0, d: 6.0, h: 27.5, mat: 1, rot: 0.25, style: 'setback', type: 'skylineHome', name: 'Emerald Heights' },
    { x: 31.0, z: -13.5, w: 6.4, d: 6.0, h: 26.0, mat: 0, rot: -0.45, style: 'cyl-glass', type: 'casino', name: 'Harborview Grand' },
    { x: 13.5, z: -19.5, w: 5.8, d: 5.8, h: 23.0, mat: 2, rot: 0.15, style: 'helipad', type: 'skylineHome', name: 'Skyline Residences' },
    { x: -19.2, z: -24.5, w: 6.8, d: 6.4, h: 28.5, mat: 1, rot: 0.35, style: 'setback', type: 'skylineHome', name: 'Summit Azure' },
    { x: -29.5, z: -16.0, w: 6.2, d: 5.8, h: 21.5, mat: 2, rot: 0.6, style: 'slanted-spire', type: 'skylineHome', name: 'Ridgegate Tower' },
    { x: -15.5, z: -14.2, w: 6.6, d: 6.0, h: 17.5, mat: 0, rot: 0.18, style: 'bank-hq', type: 'bank', name: 'Nexora Central Bank' },
    { x: -29.5, z: 9.5, w: 6.8, d: 6.2, h: 10.5, mat: 2, rot: -0.2, style: 'police-hq', type: 'police', name: 'Metropolitan Police HQ' },
    { x: 27.5, z: 12.5, w: 7.4, d: 6.6, h: 11.5, mat: 0, rot: 0.2, style: 'hospital-hq', type: 'hospital', name: 'St. Nexora Medical Center' },
  ];

  const beaconMeshes = [];
  skylineSpecs.forEach((s, idx) => {
    const g = new THREE.Group();
    g.position.set(s.x, LAND_Y + 0.1, s.z);
    g.rotation.y = s.rot;
    const picked = [];
    const gMat = glassTowerMats[s.mat % glassTowerMats.length];

    // Landscaped glass lobby podium
    const lobby = createBoxMesh(unitBox, stoneMat, 0, 1.1, 0, s.w + 1.4, 2.2, s.d + 1.4);
    const lobbyGlass = createBoxMesh(unitBox, gMat, 0, 1.1, 0, s.w + 1.5, 1.7, s.d + 1.5);
    const greenDeck = createBoxMesh(unitBox, roofGardenMat, 0, 2.24, 0, s.w + 1.2, 0.12, s.d + 1.2);
    g.add(lobby, lobbyGlass, greenDeck);
    picked.push(lobbyGlass);

    if (s.style === 'cyl-glass') {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(s.w * 0.44, s.w * 0.5, s.h - 2.0, 24), gMat);
      cyl.position.y = 2.0 + (s.h - 2.0) / 2;
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      g.add(cyl);
      picked.push(cyl);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(s.w * 0.46, s.w * 0.46, 0.4, 24), steelTrimMat);
      cap.position.y = s.h + 0.1;
      g.add(cap);
    } else {
      const lowerH = s.style === 'setback' ? s.h * 0.62 : s.h - 2.0;
      const body = createBoxMesh(unitBox, gMat, 0, 2.0 + lowerH / 2, 0, s.w, lowerH, s.d);
      g.add(body);
      picked.push(body);

      // Vertical exoskeleton steel fins
      for (const side of [-1, 1]) {
        const fin = createBoxMesh(unitBox, steelTrimMat, side * (s.w * 0.51), 2.0 + lowerH / 2, 0, 0.22, lowerH, s.d * 0.68);
        g.add(fin);
      }

      if (s.style === 'setback') {
        const upperH = s.h * 0.38;
        const deck = createBoxMesh(unitBox, roofGardenMat, 0, 2.0 + lowerH + 0.12, 0, s.w * 0.94, 0.18, s.d * 0.94);
        const upper = createBoxMesh(unitBox, gMat, 0, 2.0 + lowerH + upperH / 2, 0, s.w * 0.72, upperH, s.d * 0.72);
        const rim = createBoxMesh(unitBox, steelTrimMat, 0, 2.0 + s.h + 0.12, 0, s.w * 0.75, 0.32, s.d * 0.75);
        g.add(deck, upper, rim);
        picked.push(upper);
      } else if (s.style === 'slanted-spire') {
        const wedge = new THREE.Mesh(new THREE.ConeGeometry(s.w * 0.62, 6.8, 4), gMat);
        wedge.position.y = s.h + 3.2;
        wedge.rotation.y = Math.PI / 4;
        wedge.scale.set(1, 1, s.d / s.w);
        wedge.castShadow = true;
        g.add(wedge);
        picked.push(wedge);

        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 7.5, 8), steelTrimMat);
        ant.position.y = s.h + 8.5;
        g.add(ant);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), redBeaconMat);
        beacon.position.y = s.h + 12.3;
        g.add(beacon);
        beaconMeshes.push(beacon);
      } else {
        const cornice = createBoxMesh(unitBox, steelTrimMat, 0, s.h + 0.18, 0, s.w + 0.25, 0.35, s.d + 0.25);
        const roofPark = createBoxMesh(unitBox, roofGardenMat, 0, s.h + 0.4, 0, s.w * 0.82, 0.15, s.d * 0.82);
        g.add(cornice, roofPark);
      }

      if (s.style === 'helipad' || s.style === 'hospital-hq') {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 20), darkMetalMat);
        pad.position.y = s.h + 0.52;
        g.add(pad);
        if (s.style === 'hospital-hq') {
          const crossMat = new THREE.MeshStandardMaterial({ color: '#e63946', emissive: '#ff424f', emissiveIntensity: 0.7 });
          g.add(createBoxMesh(unitBox, crossMat, 0, s.h + 0.65, 0, 1.8, 0.12, 0.48));
          g.add(createBoxMesh(unitBox, crossMat, 0, s.h + 0.65, 0, 0.48, 0.12, 1.8));
        }
      }
      if (s.style === 'police-hq') {
        const badge = new THREE.Mesh(
          new THREE.BoxGeometry(s.w * 0.45, 0.45, 0.45),
          new THREE.MeshStandardMaterial({ color: '#2b6cb0', emissive: '#3182ce', emissiveIntensity: 1.4 })
        );
        badge.position.set(0, s.h + 0.45, s.d * 0.38);
        g.add(badge);
      }
    }

    coreGroup.add(g);
    registerInteractiveSpec(registry, {
      id: `tower-${idx}`,
      name: s.name,
      type: s.type,
      lotIndex: allocator.take(s.type),
      x: s.x,
      y: LAND_Y + 0.1,
      z: s.z,
      width: s.w + 1.5,
      depth: s.d + 1.5,
      height: s.h,
      meshes: picked,
    });
  });

  // Iconic Double-Deck Glazed Skybridge connecting Canal Twin East & West Towers
  const bridgeFrame = createBoxMesh(unitBox, darkMetalMat, 1.9, LAND_Y + 18.2, -30.5, 11.4, 2.3, 2.9);
  const bridgeGlass = createBoxMesh(unitBox, domeGlassMat, 1.9, LAND_Y + 18.2, -30.5, 10.9, 1.5, 3.04);
  const bridgeFloorBeam = createBoxMesh(unitBox, steelTrimMat, 1.9, LAND_Y + 18.2, -30.5, 11.5, 0.24, 3.12);
  coreGroup.add(bridgeFrame, bridgeGlass, bridgeFloorBeam);
  for (let bx = -2.2; bx <= 6.0; bx += 2.05) {
    coreGroup.add(createBoxMesh(unitBox, steelTrimMat, bx, LAND_Y + 18.2, -30.5, 0.16, 2.35, 3.16));
  }

  // ==========================================================
  // 4. COASTAL VILLAS WITH POOLS & GARDENS (THREE.InstancedMesh)
  // ==========================================================
  const villaLocations = [
    // SW Coastal Villa Riviera
    { x: -64, z: 22, rot: 0.4 }, { x: -56, z: 27, rot: 0.45 }, { x: -48, z: 23, rot: 0.3 },
    { x: -69, z: 32, rot: 0.65 }, { x: -61, z: 36, rot: 0.55 }, { x: -52, z: 35, rot: 0.4 },
    { x: -42, z: 33, rot: 0.2 }, { x: -65, z: 45, rot: 0.72 }, { x: -56, z: 44, rot: 0.6 },
    { x: -47, z: 43, rot: 0.5 }, { x: -37, z: 44, rot: 0.35 }, { x: -54, z: 53, rot: 0.8 },
    { x: -45, z: 53, rot: 0.7 }, { x: -35, z: 54, rot: 0.55 }, { x: -24, z: 56, rot: 0.3 },
    { x: -29, z: 45, rot: 0.25 }, { x: -19, z: 49, rot: 0.1 }, { x: -13, z: 56, rot: 0.05 },
    { x: -72, z: 16, rot: 0.5 }, { x: -62, z: 12, rot: 0.35 },
    // South Waterfront Estates
    { x: 10, z: 53, rot: -0.1 }, { x: 18, z: 52, rot: -0.15 }, { x: 26, z: 51, rot: -0.25 },
    { x: 35, z: 49, rot: -0.4 },
    // NE Scenic Peninsula Villas
    { x: 48, z: -40, rot: -0.5 }, { x: 56, z: -38, rot: -0.4 }, { x: 64, z: -34, rot: -0.3 },
    { x: 52, z: -30, rot: -0.55 }, { x: 61, z: -26, rot: -0.35 }, { x: 69, z: -24, rot: -0.25 },
    { x: 55, z: -20, rot: -0.2 }, { x: 64, z: -16, rot: -0.1 }, { x: 58, z: -46, rot: -0.4 },
    { x: 42, z: -46, rot: -0.3 },
  ].map((v) => ({
    ...v,
    y: Math.max(LAND_Y + 0.06, getTerrainHeight(v.x, v.z)),
  }));

  const vWallMat = new THREE.MeshStandardMaterial({ color: '#f7f0e4', roughness: 0.72 });
  const vRoofMat = new THREE.MeshStandardMaterial({
    color: '#cf684a',
    map: textures?.roofMap || null,
    bumpMap: textures?.roofBump || null,
    bumpScale: 0.07,
    roughness: 0.78,
  });
  const vPoolMat = new THREE.MeshStandardMaterial({
    color: '#2be7fb',
    map: islandTex.poolMap,
    emissive: isNight ? '#1ec4de' : '#106478',
    emissiveIntensity: isNight ? 0.85 : 0.28,
    roughness: 0.08,
    metalness: 0.28,
  });
  vPoolMat.name = 'mf-ship-windows';
  const vDeckMat = new THREE.MeshStandardMaterial({ color: '#efe5d2', roughness: 0.85 });

  const vCount = villaLocations.length;
  const vBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(3.1, 1.55, 2.4), vWallMat, vCount);
  const vWings = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.15, 2.6), vWallMat, vCount);
  const vRoofs = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 1.05, 4), vRoofMat, vCount);
  const vDecks = new THREE.InstancedMesh(new THREE.BoxGeometry(6.0, 0.22, 5.6), vDeckMat, vCount);
  const vPools = new THREE.InstancedMesh(new THREE.BoxGeometry(2.45, 0.28, 1.65), vPoolMat, vCount);
  const vHedges = new THREE.InstancedMesh(new THREE.BoxGeometry(6.25, 0.45, 5.85), hedgeMat, vCount);
  vBodies.castShadow = true;
  vBodies.receiveShadow = true;
  vWings.castShadow = true;
  vRoofs.castShadow = true;

  const dummy = new THREE.Object3D();
  const roofTints = ['#c96548', '#b8543d', '#496e8c', '#c8804a'];
  const col = new THREE.Color();

  villaLocations.forEach((v, i) => {
    const sc = 1.05 + hash2(i, 1, 17) * 0.22;
    const ca = Math.cos(v.rot);
    const sa = Math.sin(v.rot);

    dummy.position.set(v.x, v.y + 0.09, v.z);
    dummy.rotation.set(0, v.rot, 0);
    dummy.scale.set(sc, 1, sc);
    dummy.updateMatrix();
    vHedges.setMatrixAt(i, dummy.matrix);

    dummy.position.set(v.x, v.y + 0.22, v.z);
    dummy.updateMatrix();
    vDecks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(v.x - ca * 0.8 * sc, v.y + 1.0, v.z + sa * 0.8 * sc);
    dummy.updateMatrix();
    vBodies.setMatrixAt(i, dummy.matrix);

    dummy.position.set(v.x + ca * 0.55 * sc, v.y + 0.8, v.z - sa * 0.55 * sc);
    dummy.updateMatrix();
    vWings.setMatrixAt(i, dummy.matrix);

    dummy.position.set(v.x - ca * 0.8 * sc, v.y + 2.26, v.z + sa * 0.8 * sc);
    dummy.rotation.set(0, v.rot + Math.PI / 4, 0);
    dummy.scale.set(sc, 1, sc * 0.84);
    dummy.updateMatrix();
    vRoofs.setMatrixAt(i, dummy.matrix);
    vRoofs.setColorAt(i, col.set(roofTints[i % roofTints.length]));

    // Sparkling turquoise swimming pool in front/side villa courtyard
    dummy.position.set(v.x + ca * 1.45 * sc + sa * 1.45 * sc, v.y + 0.34, v.z - sa * 1.45 * sc + ca * 1.45 * sc);
    dummy.rotation.set(0, v.rot, 0);
    dummy.scale.set(sc, 1, sc);
    dummy.updateMatrix();
    vPools.setMatrixAt(i, dummy.matrix);
  });
  [vHedges, vDecks, vBodies, vWings, vRoofs, vPools].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
  });
  if (vRoofs.instanceColor) vRoofs.instanceColor.needsUpdate = true;
  coreGroup.add(vHedges, vDecks, vBodies, vWings, vRoofs, vPools);

  // Register 4 clickable Villa Estate Hubs (so clicking villa clusters lets players open property/realtor panels!)
  [
    { x: -56, z: 36, type: 'home', name: 'Sunset Cove Villas' },
    { x: -45, z: 53, type: 'realtor', name: 'Coastal Villa Realty' },
    { x: 56, z: -30, type: 'largeHome', name: 'North Cliff Estates' },
    { x: 18, z: 52, type: 'home', name: 'Bayfront Villas' },
  ].forEach((hub, idx) => {
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 3.2, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(hub.x, LAND_Y + 1.6, hub.z);
    coreGroup.add(hit);
    registerInteractiveSpec(registry, {
      id: `villa-hub-${idx}`,
      name: hub.name,
      type: hub.type,
      lotIndex: allocator.take(hub.type),
      x: hub.x,
      y: LAND_Y,
      z: hub.z,
      width: 11,
      depth: 11,
      height: 4,
      meshes: [hit],
    });
  });

  scene.add(coreGroup);

  return {
    update(elapsed, night = isNight) {
      // Gently pulse central fountain water spray & animate Town Hall flag
      sprayMesh.scale.y = 0.9 + Math.sin(elapsed * 5.2) * 0.12;
      flag.rotation.y = Math.sin(elapsed * 3.8) * 0.25;
      // Blink rooftop red aviation beacons at night
      const blink = Math.sin(elapsed * 3.2) > 0.2 ? 4.2 : 0.6;
      beaconMeshes.forEach((b) => {
        b.material.emissiveIntensity = night ? blink : 1.0;
      });
    },
  };
}
