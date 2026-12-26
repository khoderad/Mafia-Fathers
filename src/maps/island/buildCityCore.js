import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';
import { registerInteractiveSpec } from './islandLayout.js';
import { LAND_Y, getTerrainHeight } from './islandMath.js';

function createBoxMesh(geo, mat, x, y, z, sx, sy, sz, ry = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Shared detailed helicopter builder for Hospital Rescue (#598) & Police (#600) & Bank Helipad (#597)
 */
function createHelicopterMesh(primaryMat, accentMat, glassMat, darkMat, unitBox) {
  const h = new THREE.Group();
  const cabin = createBoxMesh(unitBox, primaryMat, 0, 0.45, 0.1, 0.9, 0.72, 1.8);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), glassMat);
  nose.scale.set(0.95, 0.78, 1.35);
  nose.position.set(0, 0.44, 0.95);
  const tailBoom = createBoxMesh(unitBox, primaryMat, 0, 0.52, -1.55, 0.22, 0.24, 1.7);
  const tailFin = createBoxMesh(unitBox, accentMat, 0, 0.75, -2.32, 0.1, 0.65, 0.35);
  const skidL = createBoxMesh(unitBox, darkMat, -0.45, 0.06, 0.15, 0.08, 0.08, 1.9);
  const skidR = createBoxMesh(unitBox, darkMat, 0.45, 0.06, 0.15, 0.08, 0.08, 1.9);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 8), darkMat);
  mast.position.set(0, 0.92, 0.1);
  const rotorA = createBoxMesh(unitBox, darkMat, 0, 1.06, 0.1, 3.6, 0.04, 0.14);
  const rotorB = createBoxMesh(unitBox, darkMat, 0, 1.06, 0.1, 0.14, 0.04, 3.6);
  const stripe = createBoxMesh(unitBox, accentMat, 0, 0.36, 0.0, 0.94, 0.16, 1.65);
  h.add(cabin, nose, tailBoom, tailFin, skidL, skidR, mast, rotorA, rotorB, stripe);
  return { group: h, rotorA, rotorB };
}

/**
 * Shared parked service vehicles (Ambulances #598 / Police Cruisers #600 / Armored Bank Vans #597)
 */
function createServiceVehicle(bodyMat, stripeMat, roofLightColor, glassMat, darkMat, unitBox, isVan = false) {
  const v = new THREE.Group();
  const len = isVan ? 1.95 : 1.65;
  const h = isVan ? 0.62 : 0.4;
  const hull = createBoxMesh(unitBox, bodyMat, 0, h * 0.5 + 0.16, 0, 0.88, h, len);
  const belt = createBoxMesh(unitBox, stripeMat, 0, h * 0.46 + 0.16, 0, 0.91, 0.14, len * 0.95);
  const win = createBoxMesh(unitBox, glassMat, 0, h + 0.24, isVan ? 0.32 : 0.0, 0.78, 0.26, isVan ? 0.72 : 0.95);
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.1, 0.18),
    new THREE.MeshStandardMaterial({ color: roofLightColor, emissive: roofLightColor, emissiveIntensity: 1.6 })
  );
  lightBar.position.set(0, h + 0.4, 0.1);
  v.add(hull, belt, win, lightBar);
  for (const wx of [-0.42, 0.42]) {
    for (const wz of [-0.52, 0.52]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.16, wz);
      v.add(wheel);
    }
  }
  return v;
}

/**
 * Reference #596: Authentic Y-Plan Spiraled Setback Burj Khalifa Megatall Tower + Curved Waterfront Plaza Basin
 */
function buildBurjKhalifaLandmark(x, z, islandTex, mats, unitBox) {
  const g = new THREE.Group();
  g.position.set(x, LAND_Y + 0.08, z);
  const picked = [];
  const addM = (m) => {
    g.add(m);
    picked.push(m);
  };

  // Seamless landscaped waterfront plaza deck + turquoise curved lake & waterjet promenade
  const plazaPad = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.24, 32), mats.granite);
  plazaPad.position.y = 0.12;
  plazaPad.receiveShadow = true;
  g.add(plazaPad);

  const lakeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(8.1, 8.1, 0.18, 32, 1, false, -0.5, Math.PI * 1.15),
    mats.poolWater
  );
  lakeRing.position.y = 0.2;
  g.add(lakeRing);

  const burjMat = new THREE.MeshStandardMaterial({
    map: islandTex.skyBurj.map,
    roughnessMap: islandTex.skyBurj.roughnessMap,
    bumpMap: islandTex.skyBurj.bumpMap,
    bumpScale: 0.04,
    emissive: mats.isNight ? '#d8ecff' : '#000000',
    emissiveMap: islandTex.skyBurj.emissiveMap,
    emissiveIntensity: mats.isNight ? 0.85 : 0.0,
    roughness: 0.14,
    metalness: 0.82,
  });
  burjMat.name = 'mf-apartment-windows';

  // Flanking sleek curved podium pavilions
  [-1, 1].forEach((side) => {
    const pav = createBoxMesh(unitBox, mats.stone, side * 4.4, 1.25, 2.8, 3.0, 2.0, 4.2, side * 0.35);
    const pavGlass = createBoxMesh(unitBox, burjMat, side * 4.4, 1.3, 2.8, 3.1, 1.5, 4.3, side * 0.35);
    const roofLawn = createBoxMesh(unitBox, mats.roofGarden, side * 4.4, 2.3, 2.8, 2.6, 0.14, 3.7, side * 0.35);
    g.add(pav, pavGlass, roofLawn);
    picked.push(pavGlass);
  });

  // Central Hexagonal Core Shaft + Spiraled Setbacks scaled to frame cleanly (~50m spire)
  const coreRadius = 1.45;
  const centralCore = new THREE.Mesh(new THREE.CylinderGeometry(0.55, coreRadius, 38.0, 12), burjMat);
  centralCore.position.y = 19.2;
  centralCore.castShadow = true;
  centralCore.receiveShadow = true;
  addM(centralCore);

  const wingSetbacks = [
    [1.55, 7.2, 3.5],
    [1.35, 11.4, 3.0],
    [1.18, 16.2, 2.55],
    [1.0, 21.0, 2.15],
    [0.84, 26.0, 1.78],
    [0.68, 30.8, 1.42],
    [0.54, 35.2, 1.1],
  ];
  for (let w = 0; w < 3; w += 1) {
    const baseAngle = (w / 3) * Math.PI * 2 + 0.35;
    const ca = Math.cos(baseAngle);
    const sa = Math.sin(baseAngle);
    wingSetbacks.forEach(([wThick, tierH, reach], tierIdx) => {
      const h = tierH + w * 1.15 - tierIdx * 0.15;
      const lobe = new THREE.Mesh(
        new THREE.CylinderGeometry(wThick * 0.72, wThick * 0.85, h, 10),
        burjMat
      );
      lobe.position.set(ca * reach, h / 2 + 0.2, sa * reach);
      lobe.castShadow = true;
      lobe.receiveShadow = true;
      addM(lobe);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(wThick * 0.82, wThick * 0.82, 0.2, 10),
        mats.steelTrim
      );
      collar.position.set(ca * reach, h + 0.2, sa * reach);
      g.add(collar);
    });
  }

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 6.2, 10), mats.steelTrim);
  spireBase.position.y = 41.2;
  const spireNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 7.6, 8), mats.steelTrim);
  spireNeedle.position.y = 47.4;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mats.redBeacon);
  beacon.position.y = 51.3;
  g.add(spireBase, spireNeedle, beacon);
  picked.push(spireBase);

  return { group: g, picked, beacon };
}

/**
 * Reference #599: Sculptural Curved-Ribbon Cantilever Luxury Residential High-Rise + Sky Terrace + Rooftop Pool
 */
function buildSignatureCurvedHighRise(x, z, rot, mats, islandTex, unitBox) {
  const g = new THREE.Group();
  g.position.set(x, LAND_Y + 0.08, z);
  g.rotation.y = rot;
  const picked = [];
  const addM = (m) => {
    g.add(m);
    picked.push(m);
  };

  const glassMat = new THREE.MeshStandardMaterial({
    map: islandTex.skyscrapers[1].map,
    roughnessMap: islandTex.skyscrapers[1].roughnessMap,
    emissive: mats.isNight ? '#ffffff' : '#000000',
    emissiveMap: islandTex.skyscrapers[1].emissiveMap,
    emissiveIntensity: mats.isNight ? 1.15 : 0.0,
    roughness: 0.16,
    metalness: 0.72,
  });
  glassMat.name = 'mf-apartment-windows';

  // Curved glass podium lobby + canopy
  addM(createBoxMesh(unitBox, mats.granite, 0, 0.18, 0, 8.8, 0.36, 7.8));
  addM(createBoxMesh(unitBox, mats.stone, 0, 1.5, 0, 7.6, 2.6, 6.6));
  addM(createBoxMesh(unitBox, glassMat, 0, 1.5, 0, 7.75, 2.0, 6.75));
  addM(createBoxMesh(unitBox, mats.roofGarden, 0, 2.86, 0, 7.4, 0.14, 6.4));

  // Lower sculpted tower tier with sweeping wrap-around white floorplate bands
  for (let fl = 0; fl < 6; fl += 1) {
    const fy = 3.2 + fl * 2.1;
    const scaleBias = 1.0 - fl * 0.015;
    addM(createBoxMesh(unitBox, glassMat, 0, fy + 0.9, 0, 5.6 * scaleBias, 1.85, 5.2 * scaleBias));
    const slab = createBoxMesh(unitBox, mats.trim, 0, fy + 1.9, 0, 6.3 * scaleBias, 0.28, 5.9 * scaleBias);
    g.add(slab);
    // Corner green planter balcony
    const greens = createBoxMesh(unitBox, mats.hedge, 2.6 * scaleBias, fy + 1.65, 2.4 * scaleBias, 0.9, 0.36, 0.9);
    g.add(greens);
  }

  // Open mid-height Sky Terrace Garden cutout supported by corner piers (#599 landmark feature!)
  const skyDeckY = 16.0;
  g.add(createBoxMesh(unitBox, mats.roofGarden, 0, skyDeckY, 0, 5.8, 0.24, 5.4));
  for (const px of [-2.2, 2.2]) {
    for (const pz of [-2.0, 2.0]) {
      g.add(createBoxMesh(unitBox, mats.trim, px, skyDeckY + 1.25, pz, 0.45, 2.4, 0.45));
    }
  }
  for (let tx = -1.6; tx <= 1.6; tx += 1.6) {
    const treeTop = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), mats.hedge);
    treeTop.position.set(tx, skyDeckY + 0.72, 1.6);
    g.add(treeTop);
  }

  // Upper cantilevered penthouse wing + rooftop lap pool + solar + mini helipad (#599)
  for (let fl = 0; fl < 5; fl += 1) {
    const fy = skyDeckY + 2.4 + fl * 2.05;
    addM(createBoxMesh(unitBox, glassMat, -0.35, fy + 0.9, -0.25, 4.9, 1.8, 4.6));
    g.add(createBoxMesh(unitBox, mats.trim, -0.35, fy + 1.88, -0.25, 5.6, 0.26, 5.2));
  }
  const topY = skyDeckY + 2.4 + 5 * 2.05 + 0.2;
  g.add(createBoxMesh(unitBox, mats.poolWater, 1.1, topY + 0.14, 1.1, 2.2, 0.22, 1.4));
  const solar = createBoxMesh(unitBox, mats.solar, -1.2, topY + 0.24, -1.0, 1.9, 0.1, 1.5);
  solar.rotation.x = 0.2;
  g.add(solar);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.14, 16), mats.helipad);
  pad.position.set(-1.3, topY + 0.16, 1.2);
  g.add(pad);

  return { group: g, picked };
}

/**
 * Reference #597: Monumental Grand Central Bank (Limestone Colonnade + Pediment + Gold/Navy Curtain Tower + Skylight + Fountain)
 */
function buildGrandBankLandmark(x, z, rot, mats, islandTex, unitBox) {
  const g = new THREE.Group();
  g.position.set(x, LAND_Y + 0.08, z);
  g.rotation.y = rot;
  const picked = [];
  const addM = (m) => {
    g.add(m);
    picked.push(m);
  };

  // Continuous paved forecourt seamlessly meeting boulevard edge
  const deck = createBoxMesh(unitBox, mats.granite, 0, 0.18, 0.4, 13.4, 0.36, 11.4);
  g.add(deck);

  // Main Limestone Banking Hall Podium + Curtain Wall Financial Tower (#597)
  addM(createBoxMesh(unitBox, mats.stone, 0, 1.95, 0.2, 10.6, 3.6, 7.6));
  const towerGlassMat = new THREE.MeshStandardMaterial({
    map: islandTex.skyscrapers[0].map,
    roughnessMap: islandTex.skyscrapers[0].roughnessMap,
    emissive: mats.isNight ? '#ffffff' : '#000000',
    emissiveMap: islandTex.skyscrapers[0].emissiveMap,
    emissiveIntensity: mats.isNight ? 1.15 : 0.0,
    roughness: 0.15,
    metalness: 0.68,
  });
  towerGlassMat.name = 'mf-apartment-windows';

  addM(createBoxMesh(unitBox, towerGlassMat, -0.8, 7.4, -0.8, 6.8, 8.2, 5.4));
  // Side wing
  addM(createBoxMesh(unitBox, towerGlassMat, 3.4, 5.5, -1.2, 3.8, 5.0, 4.6));
  // Golden vertical corner pilasters & cornice crown (#597 signature!)
  for (const gx of [-4.2, -0.8, 2.6]) {
    g.add(createBoxMesh(unitBox, mats.gold, gx, 7.4, 1.96, 0.28, 8.4, 0.18));
  }
  g.add(createBoxMesh(unitBox, mats.gold, -0.8, 11.65, -0.8, 7.2, 0.42, 5.8));

  // Glass Pyramid Skylight on main tower + Solar array + Helipad on side/roof
  const skylight = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.65, 4), mats.domeGlass);
  skylight.position.set(-0.8, 12.6, -0.8);
  skylight.rotation.y = Math.PI / 4;
  addM(skylight);

  const bankSolar = createBoxMesh(unitBox, mats.solar, 3.4, 8.15, -1.2, 2.8, 0.12, 3.0);
  bankSolar.rotation.x = 0.2;
  g.add(bankSolar);

  const bankPad = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.16, 18), mats.helipad);
  bankPad.position.set(-2.2, 11.92, -1.2);
  g.add(bankPad);

  // Neoclassical Front Portico (6 fluted limestone columns + pediment + stairs)
  g.add(createBoxMesh(unitBox, mats.trim, 0, 0.48, 4.2, 5.8, 0.56, 1.5));
  const colGeo = new THREE.CylinderGeometry(0.18, 0.22, 3.0, 12);
  for (let i = -2.5; i <= 2.5; i += 1) {
    const col = new THREE.Mesh(colGeo, mats.trim);
    col.position.set(i * 0.95, 2.1, 4.55);
    col.castShadow = true;
    addM(col);
  }
  const porticoDeck = createBoxMesh(unitBox, mats.trim, 0, 3.72, 4.2, 6.2, 0.28, 1.4);
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.35, 4), mats.stone);
  pediment.position.set(0, 4.4, 4.2);
  pediment.rotation.y = Math.PI / 4;
  pediment.scale.set(1.25, 0.85, 0.42);
  pediment.castShadow = true;
  addM(porticoDeck);
  addM(pediment);

  // BANK header signs + Gold Emblem + Green Stock Ticker Band (#597)
  const signMat = new THREE.MeshStandardMaterial({ map: islandTex.bankSignMap, roughness: 0.4 });
  const tickerMat = new THREE.MeshStandardMaterial({
    map: islandTex.tickerSignMap,
    emissive: '#22c55e',
    emissiveMap: islandTex.tickerSignMap,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  g.add(createBoxMesh(unitBox, signMat, -0.8, 10.65, 1.98, 4.4, 1.15, 0.14));
  g.add(createBoxMesh(unitBox, tickerMat, -0.8, 4.85, 1.98, 5.4, 0.56, 0.12));
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 6), mats.gold);
  shield.rotation.x = Math.PI / 2;
  shield.position.set(-0.8, 8.6, 1.98);
  g.add(shield);

  // Forecourt Fountain Pool + 3 Flagpoles + Parked Armored Cash Vans (#597)
  const fRing = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.32, 20), mats.trim);
  fRing.position.set(-4.2, 0.42, 4.6);
  const fWat = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.36, 20), mats.poolWater);
  fWat.position.set(-4.2, 0.44, 4.6);
  g.add(fRing, fWat);

  const van1 = createServiceVehicle(mats.white, mats.hedge, '#43e675', mats.glass, mats.darkMetal, unitBox, true);
  van1.position.set(4.6, 0.36, 3.6);
  van1.rotation.y = 0.25;
  g.add(van1);

  return { group: g, picked };
}

/**
 * Reference #598: St. Nexora Medical Center / Hospital
 * (Cross-wing white/teal curtain wall complex + Curved glass portico + Emergency wing + Ambulances + Helipad & Rescue Helicopter)
 */
function buildHospitalLandmark(x, z, rot, mats, islandTex, unitBox) {
  const g = new THREE.Group();
  g.position.set(x, LAND_Y + 0.08, z);
  g.rotation.y = rot;
  const picked = [];
  const addM = (m) => {
    g.add(m);
    picked.push(m);
  };

  const hospGlassMat = new THREE.MeshStandardMaterial({
    map: islandTex.skyscrapers[1].map,
    emissive: mats.isNight ? '#b5f3ff' : '#000000',
    emissiveMap: islandTex.skyscrapers[1].emissiveMap,
    emissiveIntensity: mats.isNight ? 1.15 : 0.0,
    roughness: 0.16,
    metalness: 0.52,
  });
  hospGlassMat.name = 'mf-apartment-windows';

  g.add(createBoxMesh(unitBox, mats.granite, 0, 0.16, 0, 14.5, 0.32, 13.5));

  // Cross-wing Hospital Main Spine + East/West Medical Wards (#598)
  addM(createBoxMesh(unitBox, mats.trim, 0, 4.5, 0, 4.8, 8.6, 11.2));
  addM(createBoxMesh(unitBox, hospGlassMat, 0, 4.5, 0, 5.0, 7.6, 9.8));

  addM(createBoxMesh(unitBox, mats.trim, 0, 4.0, -0.5, 11.6, 7.6, 4.4));
  addM(createBoxMesh(unitBox, hospGlassMat, 0, 4.0, -0.5, 10.4, 6.6, 4.6));

  // Sweeping Curved Glass Entrance Canopy & Circular Entry Fountain (#598)
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.25, 20, 1, false, -Math.PI * 0.5, Math.PI),
    mats.domeGlass
  );
  canopy.position.set(0, 2.35, 5.6);
  canopy.rotation.y = Math.PI;
  addM(canopy);
  for (const cx of [-2.4, 0, 2.4]) {
    g.add(createBoxMesh(unitBox, mats.steelTrim, cx, 1.25, 6.4, 0.18, 2.2, 0.18));
  }

  // Red EMERGENCY Wing + Overhead Sign + Parked Ambulances (#598)
  addM(createBoxMesh(unitBox, mats.trim, 4.8, 1.55, 3.4, 3.8, 2.6, 3.4));
  const emBand = createBoxMesh(unitBox, mats.emergencySign, 4.8, 2.65, 5.15, 3.4, 0.6, 0.12);
  g.add(emBand);

  const ambRed = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.4 });
  [-1, 1].forEach((offset, idx) => {
    const amb = createServiceVehicle(mats.white, ambRed, '#ff3344', mats.glass, mats.darkMetal, unitBox, true);
    amb.position.set(4.1 + idx * 1.45, 0.34, 5.8);
    g.add(amb);
  });

  // Illuminated Red Cross Medical Medallions on Parapet Walls
  const crossMat = new THREE.MeshStandardMaterial({
    map: islandTex.medicalCrossMap,
    emissive: '#ff424f',
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  g.add(createBoxMesh(unitBox, crossMat, 0, 8.2, 5.68, 1.35, 1.35, 0.14));
  g.add(createBoxMesh(unitBox, crossMat, -5.85, 7.2, -0.5, 0.14, 1.25, 1.25));

  // Corner Rooftop Helipad + Red/White Rescue Helicopter + Solar Panels (#598)
  const hSolar = createBoxMesh(unitBox, mats.solar, 3.6, 7.95, -0.5, 3.2, 0.12, 2.8);
  hSolar.rotation.x = 0.2;
  g.add(hSolar);

  const hPad = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.18, 20), mats.helipad);
  hPad.position.set(-3.8, 7.9, -0.5);
  addM(hPad);

  const medHeli = createHelicopterMesh(mats.white, ambRed, mats.glass, mats.darkMetal, unitBox);
  medHeli.group.position.set(-3.8, 8.0, -0.5);
  medHeli.group.scale.setScalar(0.85);
  medHeli.group.rotation.y = 0.6;
  g.add(medHeli.group);

  // Entry garden fountain
  const hFountRim = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.28, 18), mats.trim);
  hFountRim.position.set(-3.8, 0.38, 4.6);
  const hFountWat = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.32, 18), mats.poolWater);
  hFountWat.position.set(-3.8, 0.4, 4.6);
  g.add(hFountRim, hFountWat);

  return { group: g, picked, rotors: [medHeli] };
}

/**
 * Reference #600: Metropolitan Police Headquarters
 * (Navy Central Spine + Symmetrical Wings + POLICE sign & badge + Motor Pool Yard + Patrol Cruisers + SWAT Vans + Police Helicopter)
 */
function buildPoliceLandmark(x, z, rot, mats, islandTex, unitBox) {
  const g = new THREE.Group();
  g.position.set(x, LAND_Y + 0.08, z);
  g.rotation.y = rot;
  const picked = [];
  const addM = (m) => {
    g.add(m);
    picked.push(m);
  };

  const navyMat = new THREE.MeshStandardMaterial({ color: '#1b365d', roughness: 0.42, metalness: 0.28 });
  const polGlass = new THREE.MeshStandardMaterial({
    map: islandTex.skyscrapers[0].map,
    emissive: mats.isNight ? '#8ed4ff' : '#000000',
    emissiveMap: islandTex.skyscrapers[0].emissiveMap,
    emissiveIntensity: mats.isNight ? 1.1 : 0.0,
    roughness: 0.16,
    metalness: 0.56,
  });
  polGlass.name = 'mf-apartment-windows';

  // Continuous paved courtyard seamlessly joined to curb
  g.add(createBoxMesh(unitBox, mats.granite, 0, 0.16, 0, 14.0, 0.32, 12.2));

  // Symmetrical White Wings + Dark Navy Central Tower Core (#600)
  addM(createBoxMesh(unitBox, mats.trim, -3.3, 4.2, -0.6, 3.6, 8.0, 4.6));
  addM(createBoxMesh(unitBox, polGlass, -3.3, 4.2, -0.6, 3.2, 6.9, 4.74));

  addM(createBoxMesh(unitBox, mats.trim, 3.3, 4.2, -0.6, 3.6, 8.0, 4.6));
  addM(createBoxMesh(unitBox, polGlass, 3.3, 4.2, -0.6, 3.2, 6.9, 4.74));

  addM(createBoxMesh(unitBox, navyMat, 0, 4.8, -0.4, 3.2, 9.2, 5.2));
  addM(createBoxMesh(unitBox, polGlass, 0, 4.8, -0.4, 2.5, 8.0, 5.34));

  // Ground Entrance Portico
  addM(createBoxMesh(unitBox, mats.trim, 0, 1.35, 2.7, 3.8, 2.4, 1.6));
  g.add(createBoxMesh(unitBox, navyMat, 0, 2.55, 2.8, 4.0, 0.32, 1.75));

  // Crisp POLICE sign + Gold Shield Emblem + Rooftop Blue Strobes (#600)
  const pSignMat = new THREE.MeshStandardMaterial({ map: islandTex.policeSignMap, roughness: 0.35 });
  g.add(createBoxMesh(unitBox, pSignMat, 0, 8.4, 2.28, 2.9, 0.85, 0.14));
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 6), mats.gold);
  shield.rotation.x = Math.PI / 2;
  shield.position.set(0, 7.1, 2.28);
  g.add(shield);

  // Rooftop Helipad + Comms Mast + Blue Strobe Beacons + Police Helicopter (#600)
  const beaconBlueMat = new THREE.MeshStandardMaterial({
    color: '#32a8ff',
    emissive: '#148aff',
    emissiveIntensity: 3.0,
  });
  beaconBlueMat.name = 'mf-neon-blue';
  for (const bx of [-4.6, 4.6]) {
    g.add(createBoxMesh(unitBox, beaconBlueMat, bx, 8.4, -0.6, 0.36, 0.36, 0.36));
  }
  g.add(createBoxMesh(unitBox, mats.solar, -3.3, 8.35, -0.6, 2.4, 0.12, 2.6));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 2.8, 8), mats.steelTrim);
  mast.position.set(0, 10.8, -0.8);
  g.add(mast);

  const pPad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.18, 18), mats.helipad);
  pPad.position.set(3.3, 8.32, -0.6);
  addM(pPad);

  const polHeli = createHelicopterMesh(navyMat, mats.trim, mats.glass, mats.darkMetal, unitBox);
  polHeli.group.position.set(3.3, 8.42, -0.6);
  polHeli.group.scale.setScalar(0.8);
  polHeli.group.rotation.y = -0.5;
  g.add(polHeli.group);

  // Parked Police Cruisers & SWAT Vans along front bay + side fence (#600)
  [-3.8, -2.4, 2.6].forEach((px, idx) => {
    const cruiser = createServiceVehicle(navyMat, mats.trim, '#38bdf8', mats.glass, mats.darkMetal, unitBox, idx === 2);
    cruiser.position.set(px, 0.34, 4.3);
    cruiser.rotation.y = idx === 2 ? -0.25 : 0.25;
    g.add(cruiser);
  });

  // Security perimeter low fence along sides
  for (const fx of [-6.6, 6.6]) {
    g.add(createBoxMesh(unitBox, mats.darkMetal, fx, 0.72, 0.2, 0.14, 0.85, 10.5));
  }

  return { group: g, picked, rotors: [polHeli] };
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
  const cedarMat = new THREE.MeshStandardMaterial({
    color: '#c4834e',
    map: islandTex.cedarMap,
    roughness: 0.78,
  });
  const stoneWallMat = new THREE.MeshStandardMaterial({
    color: '#b8aa93',
    map: islandTex.stoneWallMap,
    roughness: 0.88,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2b7338', roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab749', roughness: 0.25, metalness: 0.82 });
  const solarMat = new THREE.MeshStandardMaterial({
    map: islandTex.solarMap,
    roughness: 0.22,
    metalness: 0.65,
  });
  const helipadMat = new THREE.MeshStandardMaterial({
    map: islandTex.helipadMap,
    roughness: 0.85,
  });
  const emergencySignMat = new THREE.MeshStandardMaterial({
    map: islandTex.emergencySignMap,
    emissive: '#991b1b',
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: '#34e0f2',
    map: islandTex.poolMap,
    emissive: isNight ? '#199bb5' : '#08404d',
    emissiveIntensity: isNight ? 0.78 : 0.16,
    roughness: 0.08,
    metalness: 0.28,
  });
  poolWaterMat.name = 'mf-ship-windows';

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

  const mats = {
    isNight,
    stone: stoneMat,
    trim: trimMat,
    granite: graniteMat,
    roofGarden: roofGardenMat,
    cedar: cedarMat,
    hedge: hedgeMat,
    gold: goldMat,
    solar: solarMat,
    helipad: helipadMat,
    emergencySign: emergencySignMat,
    poolWater: poolWaterMat,
    domeGlass: domeGlassMat,
    glass: winMat,
    white: trimMat,
    steelTrim: steelTrimMat,
    darkMetal: darkMetalMat,
    redBeacon: redBeaconMat,
  };

  const helicopterRotors = [];
  const beaconMeshes = [];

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

  const flowerMat = new THREE.MeshStandardMaterial({ color: '#e96488', roughness: 0.85 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    coreGroup.add(createBoxMesh(unitBox, graniteMat, Math.cos(a) * 11.4, LAND_Y + 0.31, Math.sin(a) * 11.4, 1.4, 0.08, 6.2, -a + Math.PI / 2));

    const fa = a + Math.PI / 8;
    coreGroup.add(createBoxMesh(unitBox, hedgeMat, Math.cos(fa) * 11.2, LAND_Y + 0.48, Math.sin(fa) * 11.2, 2.8, 0.42, 0.9, -fa));
    coreGroup.add(createBoxMesh(unitBox, flowerMat, Math.cos(fa) * 11.2, LAND_Y + 0.45, Math.sin(fa) * 11.2, 1.8, 0.36, 0.45, -fa));
    // Park benches flanking walkways
    coreGroup.add(createBoxMesh(unitBox, cedarMat, Math.cos(a + 0.14) * 12.6, LAND_Y + 0.45, Math.sin(a + 0.14) * 12.6, 0.95, 0.28, 0.38, -a));
  }

  // Animated Central Fountain South Forecourt (0, 10.6)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, LAND_Y + 0.35, 10.6);
  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.35, 28), stoneMat);
  fRim.receiveShadow = true;
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.38, 28), poolWaterMat);
  const fPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.15, 16), trimMat);
  fPedestal.position.y = 0.5;
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.45, 0.25, 20), trimMat);
  fBowl.position.y = 0.92;
  const sprayMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.25, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: '#c4f8ff', transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  sprayMesh.position.y = 1.65;
  fountainGroup.add(fRim, fWater, fPedestal, fBowl, sprayMesh);
  coreGroup.add(fountainGroup);

  // Flagship Town Hall Architecture (0, LAND_Y + 0.38, -0.8)
  const thGroup = new THREE.Group();
  thGroup.position.set(0, LAND_Y + 0.38, -0.8);
  const thMeshes = [];
  const pushTh = (m) => { thGroup.add(m); thMeshes.push(m); };

  pushTh(createBoxMesh(unitBox, graniteMat, 0, 0.35, 0, 12.6, 0.7, 9.6));
  pushTh(createBoxMesh(unitBox, trimMat, 0, 0.22, 5.1, 6.4, 0.42, 1.4));
  pushTh(createBoxMesh(unitBox, trimMat, 0, 0.45, 4.7, 5.8, 0.36, 0.9));
  pushTh(createBoxMesh(unitBox, stoneMat, 0, 2.25, 0, 10.8, 3.2, 7.6));
  pushTh(createBoxMesh(unitBox, winMat, 0, 2.35, 0, 10.92, 2.1, 6.8));
  pushTh(createBoxMesh(unitBox, trimMat, 0, 3.92, 0, 11.2, 0.34, 8.0));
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
    pushTh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.055, 6, false), goldMat));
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
  // 2. MID-RISE COURTYARD APARTMENTS (#593) WITH BALCONIES, SOLAR, PLAYGROUND & WOOD ROOF PERGOLAS
  // ==========================================================
  const apartmentMats = islandTex.apartments.map((pal) => {
    const m = new THREE.MeshStandardMaterial({
      map: pal.map,
      bumpMap: pal.bumpMap,
      bumpScale: 0.06,
      emissive: isNight ? '#ffca74' : '#000000',
      emissiveMap: pal.emissiveMap,
      emissiveIntensity: isNight ? 1.15 : 0.0,
      roughness: 0.54,
      metalness: 0.1,
    });
    m.name = 'mf-apartment-windows';
    return m;
  });

  const blockSpots = [
    { angle: 0.55, r: 22.8, w: 7.4, d: 6.2, h: 6.8, style: 0, type: 'largeHome' },
    { angle: 1.05, r: 22.8, w: 7.2, d: 6.4, h: 7.6, style: 1, type: 'largeHome' },
    { angle: 2.08, r: 22.8, w: 7.4, d: 6.2, h: 6.4, style: 2, type: 'home' },
    { angle: 2.6, r: 22.8, w: 7.2, d: 6.4, h: 7.2, style: 0, type: 'largeHome' },
    { angle: -0.5, r: 23.2, w: 6.8, d: 5.8, h: 8.4, style: 2, type: 'largeHome' },
    { angle: 0.88, r: 34.4, w: 8.8, d: 7.0, h: 9.2, style: 0, type: 'skylineHome' },
    { angle: 1.25, r: 34.8, w: 7.6, d: 6.8, h: 7.8, style: 2, type: 'shop' },
    { angle: 1.92, r: 34.8, w: 7.6, d: 6.8, h: 7.6, style: 1, type: 'realtor' },
    { angle: 2.34, r: 34.4, w: 8.8, d: 7.0, h: 8.8, style: 0, type: 'largeHome' },
    { angle: -2.85, r: 34.4, w: 8.2, d: 6.8, h: 8.0, style: 0, type: 'taxi' },
    { angle: -0.26, r: 34.6, w: 8.2, d: 6.8, h: 8.8, style: 1, type: 'shop' },
  ];

  const playgroundRedMat = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.45 });
  const playgroundYellowMat = new THREE.MeshStandardMaterial({ color: '#f4a261', roughness: 0.45 });

  blockSpots.forEach((b, idx) => {
    const bx = Math.cos(b.angle) * b.r;
    const bz = Math.sin(b.angle) * b.r;
    const g = new THREE.Group();
    g.position.set(bx, LAND_Y + 0.08, bz);
    g.rotation.y = -b.angle + Math.PI / 2;

    const pickedMeshes = [];
    const fMat = apartmentMats[b.style % apartmentMats.length];

    // Continuous paved sidewalk base flush with road height
    const podium = createBoxMesh(unitBox, graniteMat, 0, 0.14, 0, b.w + 1.4, 0.28, b.d + 1.4);
    g.add(podium);
    pickedMeshes.push(podium);

    const wingH = b.h;
    const northWing = createBoxMesh(unitBox, fMat, 0, 0.28 + wingH / 2, -b.d * 0.28, b.w, wingH, b.d * 0.38);
    const leftWing = createBoxMesh(unitBox, fMat, -b.w * 0.33, 0.28 + (wingH * 0.88) / 2, b.d * 0.12, b.w * 0.34, wingH * 0.88, b.d * 0.65);
    const rightWing = createBoxMesh(unitBox, fMat, b.w * 0.33, 0.28 + (wingH * 0.88) / 2, b.d * 0.12, b.w * 0.34, wingH * 0.88, b.d * 0.65);
    g.add(northWing, leftWing, rightWing);
    pickedMeshes.push(northWing, leftWing, rightWing);

    // Protruding glass corner balconies with green planters (#593!)
    const stories = Math.max(2, Math.floor(wingH / 1.8));
    for (let fl = 1; fl < stories; fl += 1) {
      const by = 0.28 + fl * 1.75;
      for (const side of [-1, 1]) {
        g.add(createBoxMesh(unitBox, trimMat, side * b.w * 0.38, by, b.d * 0.45, b.w * 0.26, 0.14, 0.55));
        g.add(createBoxMesh(unitBox, domeGlassMat, side * b.w * 0.38, by + 0.24, b.d * 0.7, b.w * 0.26, 0.35, 0.08));
      }
    }

    // Ground floor retail awning / entrance glass canopy (#593)
    g.add(createBoxMesh(unitBox, cedarMat, -b.w * 0.33, 1.85, b.d * 0.49, b.w * 0.28, 0.14, 0.75));
    g.add(createBoxMesh(unitBox, domeGlassMat, 0, 1.95, -b.d * 0.06, b.w * 0.32, 0.12, 0.85));

    // Rooftop timber pergola + green garden terrace + solar array + HVAC unit (#593)
    g.add(createBoxMesh(unitBox, trimMat, 0, 0.28 + wingH + 0.12, -b.d * 0.28, b.w + 0.25, 0.24, b.d * 0.42));
    g.add(createBoxMesh(unitBox, roofGardenMat, 0, 0.28 + wingH + 0.28, -b.d * 0.28, b.w * 0.76, 0.12, b.d * 0.24));
    const pergola = createBoxMesh(unitBox, cedarMat, -b.w * 0.22, 0.28 + wingH + 0.95, -b.d * 0.28, b.w * 0.28, 0.1, b.d * 0.22);
    const solar = createBoxMesh(unitBox, solarMat, b.w * 0.22, 0.28 + wingH + 0.42, -b.d * 0.28, b.w * 0.28, 0.1, b.d * 0.22);
    solar.rotation.x = 0.22;
    const penthouse = createBoxMesh(unitBox, stoneMat, 0, 0.28 + wingH + 0.56, -b.d * 0.28, b.w * 0.22, 0.52, b.d * 0.18);
    g.add(pergola, solar, penthouse);
    g.add(createBoxMesh(unitBox, roofGardenMat, -b.w * 0.33, 0.28 + wingH * 0.88 + 0.14, b.d * 0.12, b.w * 0.24, 0.12, b.d * 0.5));
    g.add(createBoxMesh(unitBox, roofGardenMat, b.w * 0.33, 0.28 + wingH * 0.88 + 0.14, b.d * 0.12, b.w * 0.24, 0.12, b.d * 0.5));

    // Landscaped Interior Courtyard + Children's Playground Slide & Swing (#593 Rear-Left!)
    g.add(createBoxMesh(unitBox, parkGrassMat, 0, 0.32, b.d * 0.18, b.w * 0.32, 0.12, b.d * 0.46));
    g.add(createBoxMesh(unitBox, playgroundRedMat, 0, 0.72, b.d * 0.14, 0.55, 0.65, 0.55));
    const slideRamp = createBoxMesh(unitBox, playgroundYellowMat, 0.48, 0.58, b.d * 0.14, 0.65, 0.08, 0.28);
    slideRamp.rotation.z = -0.55;
    g.add(slideRamp);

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
  // 3. NORTH & NORTHEAST SIGNATURE SKYSCRAPERS (#596 BURJ + #599 CURVED TOWER) & CIVIC HQs (#597 / #598 / #600)
  // ==========================================================

  // A. Burj Khalifa Flagship Spire Tower at (24.5, -22.5) (#596)
  const burj = buildBurjKhalifaLandmark(24.5, -22.5, islandTex, mats, unitBox);
  coreGroup.add(burj.group);
  beaconMeshes.push(burj.beacon);
  registerInteractiveSpec(registry, {
    id: 'tower-burj-apex',
    name: 'Nexora Apex Tower',
    type: 'tower',
    lotIndex: allocator.take('tower'),
    x: 24.5,
    y: LAND_Y + 0.1,
    z: -22.5,
    width: 12,
    depth: 12,
    height: 62,
    meshes: burj.picked,
  });

  // B. Two Signature Curved Cantilever Residential High-Rises (#599)
  [
    { x: -19.2, z: -24.5, rot: 0.35, type: 'skylineHome', name: 'Summit Azure Residences' },
    { x: 19.5, z: -32.0, rot: -0.25, type: 'skylineHome', name: 'Emerald Cantilever Tower' },
  ].forEach((cSpec, idx) => {
    const ch = buildSignatureCurvedHighRise(cSpec.x, cSpec.z, cSpec.rot, mats, islandTex, unitBox);
    coreGroup.add(ch.group);
    registerInteractiveSpec(registry, {
      id: `tower-curved-${idx}`,
      name: cSpec.name,
      type: cSpec.type,
      lotIndex: allocator.take(cSpec.type),
      x: cSpec.x,
      y: LAND_Y + 0.1,
      z: cSpec.z,
      width: 9,
      depth: 8,
      height: 29,
      meshes: ch.picked,
    });
  });

  // C. Remaining North/NE Glass Skyscrapers + Canal Twin Skybridge Towers
  const glassTowerMats = islandTex.skyscrapers.map((sk) => {
    const m = new THREE.MeshStandardMaterial({
      map: sk.map,
      roughnessMap: sk.roughnessMap,
      bumpMap: sk.bumpMap,
      bumpScale: 0.04,
      emissive: isNight ? '#ffffff' : '#000000',
      emissiveMap: sk.emissiveMap,
      emissiveIntensity: isNight ? 1.15 : 0.0,
      roughness: 0.16,
      metalness: 0.76,
    });
    m.name = 'mf-apartment-windows';
    return m;
  });

  const extraTowers = [
    { x: -6.8, z: -30.5, w: 6.4, d: 6.2, h: 30.0, mat: 0, rot: 0, style: 'twin', type: 'skylineHome', name: 'Canal Twin West' },
    { x: 10.6, z: -30.5, w: 6.4, d: 6.2, h: 31.0, mat: 0, rot: 0, style: 'twin', type: 'tower', name: 'Canal Twin East' },
    { x: 31.0, z: -13.5, w: 6.4, d: 6.0, h: 25.0, mat: 0, rot: -0.45, style: 'cyl-glass', type: 'casino', name: 'Harborview Grand' },
    { x: 13.5, z: -19.5, w: 5.8, d: 5.8, h: 23.0, mat: 2, rot: 0.15, style: 'helipad', type: 'skylineHome', name: 'Skyline Residences' },
    { x: -29.5, z: -16.0, w: 6.2, d: 5.8, h: 21.5, mat: 2, rot: 0.6, style: 'slanted-spire', type: 'skylineHome', name: 'Ridgegate Tower' },
  ];

  extraTowers.forEach((s, idx) => {
    const g = new THREE.Group();
    g.position.set(s.x, LAND_Y + 0.08, s.z);
    g.rotation.y = s.rot;
    const picked = [];
    const gMat = glassTowerMats[s.mat % glassTowerMats.length];

    g.add(createBoxMesh(unitBox, graniteMat, 0, 0.16, 0, s.w + 1.8, 0.32, s.d + 1.8));
    const lobbyGlass = createBoxMesh(unitBox, gMat, 0, 1.25, 0, s.w + 1.4, 1.9, s.d + 1.4);
    const greenDeck = createBoxMesh(unitBox, roofGardenMat, 0, 2.24, 0, s.w + 1.2, 0.12, s.d + 1.2);
    g.add(lobbyGlass, greenDeck);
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
      const body = createBoxMesh(unitBox, gMat, 0, 2.0 + (s.h - 2.0) / 2, 0, s.w, s.h - 2.0, s.d);
      g.add(body);
      picked.push(body);
      for (const side of [-1, 1]) {
        g.add(createBoxMesh(unitBox, steelTrimMat, side * (s.w * 0.51), 2.0 + (s.h - 2.0) / 2, 0, 0.22, s.h - 2.0, s.d * 0.68));
      }
      if (s.style === 'slanted-spire') {
        const wedge = new THREE.Mesh(new THREE.ConeGeometry(s.w * 0.62, 6.2, 4), gMat);
        wedge.position.y = s.h + 3.0;
        wedge.rotation.y = Math.PI / 4;
        wedge.scale.set(1, 1, s.d / s.w);
        wedge.castShadow = true;
        g.add(wedge);
        picked.push(wedge);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 6.5, 8), steelTrimMat);
        ant.position.y = s.h + 7.8;
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), redBeaconMat);
        beacon.position.y = s.h + 11.1;
        g.add(ant, beacon);
        beaconMeshes.push(beacon);
      } else {
        g.add(createBoxMesh(unitBox, steelTrimMat, 0, s.h + 0.18, 0, s.w + 0.25, 0.35, s.d + 0.25));
        g.add(createBoxMesh(unitBox, roofGardenMat, 0, s.h + 0.4, 0, s.w * 0.82, 0.15, s.d * 0.82));
      }
      if (s.style === 'helipad') {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.16, 20), helipadMat);
        pad.position.y = s.h + 0.52;
        g.add(pad);
      }
    }

    coreGroup.add(g);
    registerInteractiveSpec(registry, {
      id: `tower-extra-${idx}`,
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

  // Twin Glazed Skybridge Truss across North Canal
  coreGroup.add(createBoxMesh(unitBox, darkMetalMat, 1.9, LAND_Y + 18.2, -30.5, 11.4, 2.3, 2.9));
  coreGroup.add(createBoxMesh(unitBox, domeGlassMat, 1.9, LAND_Y + 18.2, -30.5, 10.9, 1.5, 3.04));
  coreGroup.add(createBoxMesh(unitBox, steelTrimMat, 1.9, LAND_Y + 18.2, -30.5, 11.5, 0.24, 3.12));
  for (let bx = -2.2; bx <= 6.0; bx += 2.05) {
    coreGroup.add(createBoxMesh(unitBox, steelTrimMat, bx, LAND_Y + 18.2, -30.5, 0.16, 2.35, 3.16));
  }

  // D. Flagship Grand Central Bank (#597) at (-18.5, -13.0)
  const bank = buildGrandBankLandmark(-18.5, -13.0, 0.25, mats, islandTex, unitBox);
  coreGroup.add(bank.group);
  registerInteractiveSpec(registry, {
    id: 'landmark-bank',
    name: 'Nexora Central Bank',
    type: 'bank',
    lotIndex: allocator.take('bank'),
    x: -18.5,
    y: LAND_Y + 0.1,
    z: -13.0,
    width: 13,
    depth: 11,
    height: 14,
    meshes: bank.picked,
  });

  // E. St. Nexora Medical Center / Hospital (#598) at (31.8, 11.2)
  const hosp = buildHospitalLandmark(31.8, 11.2, -0.32, mats, islandTex, unitBox);
  coreGroup.add(hosp.group);
  helicopterRotors.push(...hosp.rotors);
  registerInteractiveSpec(registry, {
    id: 'landmark-hospital',
    name: 'St. Nexora Medical Center',
    type: 'hospital',
    lotIndex: allocator.take('hospital'),
    x: 31.8,
    y: LAND_Y + 0.1,
    z: 11.2,
    width: 14,
    depth: 13,
    height: 11,
    meshes: hosp.picked,
  });

  // F. Metropolitan Police Headquarters (#600) at (-32.0, 10.6)
  const pol = buildPoliceLandmark(-32.0, 10.6, 0.32, mats, islandTex, unitBox);
  coreGroup.add(pol.group);
  helicopterRotors.push(...pol.rotors);
  registerInteractiveSpec(registry, {
    id: 'landmark-police',
    name: 'Metropolitan Police HQ',
    type: 'police',
    lotIndex: allocator.take('police'),
    x: -32.0,
    y: LAND_Y + 0.1,
    z: 10.6,
    width: 13,
    depth: 12,
    height: 12,
    meshes: pol.picked,
  });

  // ==========================================================
  // 4. LUXURY COASTAL VILLAS (#594) WITH STONE WALLS, CEDAR PERGOLAS, SOLAR & POOLS (THREE.InstancedMesh)
  // ==========================================================
  const villaLocations = [
    { x: -64, z: 22, rot: 0.4 }, { x: -56, z: 27, rot: 0.45 }, { x: -48, z: 23, rot: 0.3 },
    { x: -69, z: 32, rot: 0.65 }, { x: -61, z: 36, rot: 0.55 }, { x: -52, z: 35, rot: 0.4 },
    { x: -42, z: 33, rot: 0.2 }, { x: -65, z: 45, rot: 0.72 }, { x: -56, z: 44, rot: 0.6 },
    { x: -47, z: 43, rot: 0.5 }, { x: -37, z: 44, rot: 0.35 }, { x: -54, z: 53, rot: 0.8 },
    { x: -45, z: 53, rot: 0.7 }, { x: -35, z: 54, rot: 0.55 }, { x: -24, z: 56, rot: 0.3 },
    { x: -29, z: 45, rot: 0.25 }, { x: -19, z: 49, rot: 0.1 }, { x: -13, z: 56, rot: 0.05 },
    { x: -72, z: 16, rot: 0.5 }, { x: -62, z: 12, rot: 0.35 },
    { x: 10, z: 53, rot: -0.1 }, { x: 18, z: 52, rot: -0.15 }, { x: 26, z: 51, rot: -0.25 },
    { x: 35, z: 49, rot: -0.4 },
    { x: 48, z: -40, rot: -0.5 }, { x: 56, z: -38, rot: -0.4 }, { x: 64, z: -34, rot: -0.3 },
    { x: 52, z: -30, rot: -0.55 }, { x: 61, z: -26, rot: -0.35 }, { x: 69, z: -24, rot: -0.25 },
    { x: 55, z: -20, rot: -0.2 }, { x: 64, z: -16, rot: -0.1 }, { x: 58, z: -46, rot: -0.4 },
    { x: 42, z: -46, rot: -0.3 },
  ].map((v) => ({
    ...v,
    y: Math.max(LAND_Y + 0.06, getTerrainHeight(v.x, v.z)),
  }));

  const vCount = villaLocations.length;
  const vWallMat = new THREE.MeshStandardMaterial({ color: '#f7f1e5', roughness: 0.7 });
  const vUpperMat = new THREE.MeshStandardMaterial({ color: '#e6d8c3', roughness: 0.65 });
  const vLawnMat = new THREE.MeshStandardMaterial({ color: '#589e48', roughness: 0.92 });

  const vWalls = new THREE.InstancedMesh(new THREE.BoxGeometry(6.3, 0.42, 5.9), stoneWallMat, vCount);
  const vLawns = new THREE.InstancedMesh(new THREE.BoxGeometry(5.9, 0.14, 5.5), vLawnMat, vCount);
  const vMain = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 1.5, 2.3), vWallMat, vCount);
  const vUpperWing = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 2.45, 2.0), vUpperMat, vCount);
  const vStonePier = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 2.65, 2.2), stoneWallMat, vCount);
  const vCedarPergola = new THREE.InstancedMesh(new THREE.BoxGeometry(1.85, 0.14, 1.85), cedarMat, vCount);
  const vSolar = new THREE.InstancedMesh(new THREE.BoxGeometry(1.35, 0.08, 1.1), solarMat, vCount);
  const vPools = new THREE.InstancedMesh(new THREE.BoxGeometry(2.35, 0.24, 1.52), poolWaterMat, vCount);
  const vLoungers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.18, 0.55), trimMat, vCount);

  [vWalls, vMain, vUpperWing, vStonePier, vCedarPergola].forEach((inst) => {
    inst.castShadow = true;
    inst.receiveShadow = true;
  });

  const dummy = new THREE.Object3D();
  villaLocations.forEach((v, i) => {
    const sc = 1.04 + hash2(i, 1, 17) * 0.2;
    const ca = Math.cos(v.rot);
    const sa = Math.sin(v.rot);
    const rotPos = (lx, ly, lz) => [v.x + (ca * lx + sa * lz) * sc, v.y + ly, v.z + (-sa * lx + ca * lz) * sc];

    dummy.position.set(...rotPos(0, 0.21, 0));
    dummy.rotation.set(0, v.rot, 0);
    dummy.scale.set(sc, 1, sc);
    dummy.updateMatrix();
    vWalls.setMatrixAt(i, dummy.matrix);

    dummy.position.set(...rotPos(0, 0.16, 0));
    dummy.updateMatrix();
    vLawns.setMatrixAt(i, dummy.matrix);

    // Main L-shaped modern stucco residence + 2nd-story cantilevered balcony wing (#594)
    dummy.position.set(...rotPos(-0.85, 0.96, -0.7));
    dummy.updateMatrix();
    vMain.setMatrixAt(i, dummy.matrix);

    dummy.position.set(...rotPos(-1.15, 1.44, -0.5));
    dummy.updateMatrix();
    vUpperWing.setMatrixAt(i, dummy.matrix);

    // Vertical stacked-stone architectural pier (#594 center feature)
    dummy.position.set(...rotPos(-0.1, 1.54, -0.6));
    dummy.updateMatrix();
    vStonePier.setMatrixAt(i, dummy.matrix);

    // Cedar slat pergola gazebo over backyard deck
    dummy.position.set(...rotPos(1.55, 1.25, -1.2));
    dummy.updateMatrix();
    vCedarPergola.setMatrixAt(i, dummy.matrix);

    // Rooftop solar panel array (#594)
    dummy.position.set(...rotPos(-1.15, 2.74, -0.5));
    dummy.rotation.set(0.18, v.rot, 0);
    dummy.updateMatrix();
    vSolar.setMatrixAt(i, dummy.matrix);

    // Backyard Turquoise Swimming Pool + Sun Loungers
    dummy.position.set(...rotPos(1.4, 0.28, 1.35));
    dummy.rotation.set(0, v.rot, 0);
    dummy.updateMatrix();
    vPools.setMatrixAt(i, dummy.matrix);

    dummy.position.set(...rotPos(-0.35, 0.34, 1.65));
    dummy.updateMatrix();
    vLoungers.setMatrixAt(i, dummy.matrix);
  });

  [vWalls, vLawns, vMain, vUpperWing, vStonePier, vCedarPergola, vSolar, vPools, vLoungers].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
  });
  coreGroup.add(vWalls, vLawns, vMain, vUpperWing, vStonePier, vCedarPergola, vSolar, vPools, vLoungers);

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
      sprayMesh.scale.y = 0.9 + Math.sin(elapsed * 5.2) * 0.12;
      flag.rotation.y = Math.sin(elapsed * 3.8) * 0.25;
      const blink = Math.sin(elapsed * 3.2) > 0.2 ? 4.2 : 0.6;
      beaconMeshes.forEach((b) => {
        b.material.emissiveIntensity = night ? blink : 1.0;
      });
      helicopterRotors.forEach((r) => {
        r.rotorA.rotation.y = elapsed * 2.2;
        r.rotorB.rotation.y = elapsed * 2.2;
      });
    },
  };
}
