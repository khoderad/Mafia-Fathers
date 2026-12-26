import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';
import { registerInteractiveSpec } from './islandLayout.js';
import { LAND_Y, WATER_Y } from './islandMath.js';

function boxMesh(geo, mat, x, y, z, sx, sy, sz, ry = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Reference #586 Vessel Builders:
 * 1) Luxury Motor Yacht, 2) Traditional Fishing Trawler, 3) Classic Sailboat, 4) Sport Speedboat
 */
function buildWatercraft(kind, mats, wakeMat, unitBox) {
  const g = new THREE.Group();

  if (kind === 'yacht') {
    const hull = boxMesh(unitBox, mats.white, 0, 0.42, 0, 2.1, 0.85, 6.2);
    const sheer = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.2, 8), mats.white);
    sheer.rotation.x = Math.PI / 2;
    sheer.scale.set(0.92, 1, 0.45);
    sheer.position.set(0, 0.44, 4.1);
    const blackStripe = boxMesh(unitBox, mats.darkMetal, 0, 0.48, -0.2, 2.16, 0.22, 5.2);
    const teakDeck = boxMesh(unitBox, mats.wood, 0, 0.88, 1.5, 1.75, 0.08, 2.4);
    const mainSalon = boxMesh(unitBox, mats.white, 0, 1.25, -0.8, 1.72, 0.72, 3.3);
    const salonGlass = boxMesh(unitBox, mats.shipWin, 0, 1.28, -0.5, 1.76, 0.42, 2.6);
    const flybridge = boxMesh(unitBox, mats.white, 0, 1.85, -1.2, 1.4, 0.38, 2.1);
    const radar = boxMesh(unitBox, mats.white, 0, 2.35, -1.4, 1.15, 0.14, 0.25);
    g.add(hull, sheer, blackStripe, teakDeck, mainSalon, salonGlass, flybridge, radar);
  } else if (kind === 'trawler') {
    const greenHull = new THREE.MeshStandardMaterial({ color: '#2b5e46', roughness: 0.75 });
    const hull = boxMesh(unitBox, greenHull, 0, 0.42, 0, 2.0, 0.9, 5.4);
    const trim = boxMesh(unitBox, mats.redHull, 0, 0.12, 0, 2.04, 0.28, 5.5);
    const wheelhouse = boxMesh(unitBox, mats.white, 0, 1.25, 0.7, 1.45, 1.0, 1.6);
    const whGlass = boxMesh(unitBox, mats.shipWin, 0, 1.4, 1.0, 1.48, 0.42, 1.1);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.9, 6), mats.steel);
    mast.position.set(0, 2.1, -0.35);
    const boom = boxMesh(unitBox, mats.steel, 0, 2.6, -1.25, 0.12, 0.12, 2.3);
    boom.rotation.x = 0.25;
    const netDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.3, 8), mats.darkMetal);
    netDrum.rotation.z = Math.PI / 2;
    netDrum.position.set(0, 1.1, -1.8);
    g.add(hull, trim, wheelhouse, whGlass, mast, boom, netDrum);
  } else if (kind === 'sailboat') {
    const hull = boxMesh(unitBox, mats.white, 0, 0.34, 0, 1.55, 0.72, 5.0);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.9, 8), mats.white);
    bow.rotation.x = Math.PI / 2;
    bow.scale.set(0.92, 1, 0.45);
    bow.position.set(0, 0.36, 3.4);
    const deck = boxMesh(unitBox, mats.wood, 0, 0.72, 0, 1.38, 0.06, 4.4);
    const cabin = boxMesh(unitBox, mats.white, 0, 0.92, -0.2, 1.05, 0.36, 1.9);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 5.6, 8), mats.steel);
    mast.position.set(0, 3.5, 0.2);
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(-2.1, 0.3);
    sailShape.lineTo(0, 4.6);
    sailShape.closePath();
    const mainsail = new THREE.Mesh(
      new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({ color: '#fbf8f0', roughness: 0.65, side: THREE.DoubleSide })
    );
    mainsail.rotation.y = Math.PI / 2;
    mainsail.position.set(0.06, 1.3, 0.15);
    g.add(hull, bow, deck, cabin, mast, mainsail);
  } else {
    // Sport Speedboat / Runabout (#586 Sample 4)
    const hull = boxMesh(unitBox, mats.white, 0, 0.28, 0, 1.45, 0.54, 4.2);
    const redHull = boxMesh(unitBox, mats.craneOrange, 0, 0.22, 0, 1.48, 0.3, 4.25);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 8), mats.white);
    bow.rotation.x = Math.PI / 2;
    bow.scale.set(0.96, 1, 0.42);
    bow.position.set(0, 0.3, 2.8);
    const windshield = boxMesh(unitBox, mats.shipWin, 0, 0.72, 0.35, 1.25, 0.34, 1.15);
    const seats = boxMesh(unitBox, mats.tanTrim, 0, 0.58, -0.45, 1.15, 0.26, 1.5);
    const ob1 = boxMesh(unitBox, mats.darkMetal, -0.28, 0.45, -2.18, 0.22, 0.45, 0.3);
    const ob2 = boxMesh(unitBox, mats.darkMetal, 0.28, 0.45, -2.18, 0.22, 0.45, 0.3);
    g.add(hull, redHull, bow, windshield, seats, ob1, ob2);
  }

  const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 9.5), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.04, -6.2);
  g.add(wake);

  return g;
}

export function addIslandDistricts(scene, textures, islandTex, allocator, registry, isNight = false) {
  const group = new THREE.Group();
  group.name = 'island-port-and-entertainment';
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#c4c1b7',
    map: textures?.sidewalkMap || null,
    bumpMap: textures?.sidewalkBump || null,
    bumpScale: 0.05,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#b58a5e',
    map: islandTex.boardwalkMap || textures?.woodMap || null,
    bumpMap: textures?.woodBump || null,
    bumpScale: 0.05,
    roughness: 0.82,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: '#b86c4d',
    map: textures?.roofMap || null,
    bumpMap: textures?.roofBump || null,
    bumpScale: 0.08,
    roughness: 0.86,
  });
  const craneOrangeMat = new THREE.MeshStandardMaterial({ color: '#e05336', roughness: 0.42, metalness: 0.38 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#b4c0ca', roughness: 0.36, metalness: 0.62 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#27313b', roughness: 0.48, metalness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f5f6f7', roughness: 0.35, metalness: 0.14 });
  const tanTrimMat = new THREE.MeshStandardMaterial({ color: '#e3cba6', roughness: 0.68 });
  const navyMat = new THREE.MeshStandardMaterial({
    color: '#1b3d5c',
    bumpMap: textures?.hullBump || null,
    bumpScale: 0.06,
    roughness: 0.46,
    metalness: 0.35,
  });
  const redHullMat = new THREE.MeshStandardMaterial({ color: '#b43932', roughness: 0.55 });
  const yellowSafetyMat = new THREE.MeshStandardMaterial({ color: '#f3b73f', roughness: 0.55 });
  const awningMat = new THREE.MeshStandardMaterial({
    map: islandTex.carnivalStripesMap,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const neonPurpleMat = new THREE.MeshStandardMaterial({
    color: '#cf74ff',
    emissive: '#a12eff',
    emissiveIntensity: isNight ? 2.2 : 0.25,
    roughness: 0.18,
  });
  neonPurpleMat.name = 'mf-neon-purple';

  const neonBlueMat = new THREE.MeshStandardMaterial({
    color: '#4de4ff',
    emissive: '#14beff',
    emissiveIntensity: isNight ? 2.2 : 0.22,
    roughness: 0.18,
  });
  neonBlueMat.name = 'mf-neon-blue';

  const shipWinMat = new THREE.MeshStandardMaterial({
    color: '#88d6ef',
    emissive: isNight ? '#ffd480' : '#082032',
    emissiveIntensity: isNight ? 1.15 : 0.12,
    roughness: 0.12,
    metalness: 0.58,
  });
  shipWinMat.name = 'mf-ship-windows';

  // ============================================================================
  // PART A: CONTINUOUS SE PORT CONCRETE APRON, QUAY WALLS, CRANES, WAREHOUSES & SHIPS
  // ============================================================================
  const portGroup = new THREE.Group();
  portGroup.name = 'island-commercial-port';

  const northWharf = boxMesh(unitBox, concreteMat, 66.0, -0.5, 31.0, 42.0, 3.6, 10.0);
  const westWharf = boxMesh(unitBox, concreteMat, 47.0, -0.5, 45.5, 14.5, 3.6, 31.0);
  portGroup.add(northWharf, westWharf);

  // Yellow safety dock curbing + mooring bollards + rubber dock fenders along quay edges
  portGroup.add(boxMesh(unitBox, yellowSafetyMat, 66.0, LAND_Y + 0.34, 35.8, 38.0, 0.12, 0.35));
  portGroup.add(boxMesh(unitBox, yellowSafetyMat, 54.0, LAND_Y + 0.34, 46.5, 0.35, 0.12, 21.0));

  const pilingGeo = new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8);
  for (let px = 55; px <= 85; px += 4.2) {
    const pil = new THREE.Mesh(pilingGeo, darkMetalMat);
    pil.position.set(px, WATER_Y + 1.0, 35.9);
    portGroup.add(pil);
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.45, 8), darkMetalMat);
    bol.position.set(px, LAND_Y + 0.52, 35.4);
    portGroup.add(bol);
  }

  // Twin High-Detail Lattice Gantry Cranes on North Wharf (#595 / harbor)
  [64.5, 76.5].forEach((cx, idx) => {
    const crane = new THREE.Group();
    crane.position.set(cx, LAND_Y + 0.3, 33.5);
    const craneParts = [];
    const addCrane = (m) => { crane.add(m); craneParts.push(m); };

    for (const lx of [-1.6, 1.6]) {
      for (const lz of [-1.8, 1.8]) {
        addCrane(boxMesh(unitBox, craneOrangeMat, lx, 5.2, lz, 0.42, 10.4, 0.42));
      }
    }
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 5.2, 0, 3.6, 0.45, 3.8));
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 10.4, 0, 3.9, 0.55, 4.1));
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 9.6, 3.8, 1.35, 0.65, 13.8));
    // Operator cab suspended on gantry trolley
    addCrane(boxMesh(unitBox, whiteMat, 1.1, 8.8, 2.2, 0.85, 0.95, 1.05));
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 12.6, -0.8, 0.35, 4.4, 0.35));
    const stayF = boxMesh(unitBox, steelMat, 0, 11.8, 3.5, 0.12, 0.12, 9.6);
    stayF.rotation.x = 0.42;
    crane.add(stayF);
    addCrane(boxMesh(unitBox, steelMat, 0, 6.2, 7.2, 1.5, 0.45, 2.8));
    addCrane(boxMesh(unitBox, new THREE.MeshStandardMaterial({ color: idx === 0 ? '#2b8a9e' : '#e0a93b', roughness: 0.5 }), 0, 4.9, 7.2, 1.45, 1.25, 2.75));
    addCrane(boxMesh(unitBox, darkMetalMat, 0, 7.9, 7.2, 0.1, 3.2, 0.1));

    portGroup.add(crane);
    registerInteractiveSpec(registry, {
      id: `port-crane-${idx}`,
      name: `Harbor Logistics Crane ${idx + 1}`,
      type: 'factory',
      lotIndex: allocator.take('factory'),
      x: cx,
      y: LAND_Y + 0.3,
      z: 33.5,
      width: 6,
      depth: 10,
      height: 14,
      meshes: craneParts,
    });
  });

  // Symmetrical Gabled Brick & Corrugated Steel Port Warehouses + Loading Docks
  [
    { x: 46.5, z: 34.0, w: 6.4, d: 8.8, h: 3.4, type: 'factory', name: 'East Port Warehouse A' },
    { x: 46.0, z: 45.5, w: 6.2, d: 8.2, h: 3.4, type: 'factory', name: 'Marine Freight Depot' },
    { x: 64.0, z: 25.0, w: 8.5, d: 5.2, h: 3.8, type: 'taxi', name: 'Port Transit Terminal' },
  ].forEach((wh, idx) => {
    const g = new THREE.Group();
    g.position.set(wh.x, LAND_Y + 0.25, wh.z);
    const body = boxMesh(unitBox, brickMat, 0, wh.h / 2, 0, wh.w, wh.h, wh.d);

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-wh.w * 0.54, 0);
    roofShape.lineTo(0, 1.45);
    roofShape.lineTo(wh.w * 0.54, 0);
    roofShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(roofShape, { depth: wh.d + 0.4, bevelEnabled: false });
    gableGeo.translate(0, 0, -(wh.d + 0.4) / 2);
    const roof = new THREE.Mesh(gableGeo, steelMat);
    roof.position.y = wh.h;
    roof.castShadow = true;
    roof.receiveShadow = true;

    const door = boxMesh(unitBox, darkMetalMat, wh.w * 0.5 + 0.04, 1.15, 0, 0.14, 2.1, wh.d * 0.46);
    g.add(body, roof, door);
    portGroup.add(g);
    registerInteractiveSpec(registry, {
      id: `warehouse-${idx}`,
      name: wh.name,
      type: wh.type,
      lotIndex: allocator.take(wh.type),
      x: wh.x,
      y: LAND_Y + 0.25,
      z: wh.z,
      width: wh.w + 1,
      depth: wh.d + 1,
      height: wh.h + 2,
      meshes: [body, roof],
    });
  });

  // Cargo Container Ship moored under Twin Cranes
  const cargoShip = new THREE.Group();
  cargoShip.position.set(70.5, WATER_Y + 0.4, 41.8);
  const csHull = boxMesh(unitBox, navyMat, 0, 1.35, 0, 21.5, 2.3, 5.4);
  const csBow = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 3.6, 8), navyMat);
  csBow.rotation.z = Math.PI / 2;
  csBow.scale.set(0.65, 1, 1.05);
  csBow.position.set(11.4, 1.35, 0);
  const csWaterline = boxMesh(unitBox, redHullMat, 0, 0.28, 0, 22.0, 0.65, 5.5);
  const csBridge = boxMesh(unitBox, whiteMat, -8.2, 4.1, 0, 3.6, 3.4, 4.6);
  const csBridgeWin = boxMesh(unitBox, shipWinMat, -7.8, 5.2, 0, 2.9, 0.72, 4.72);
  const csFunnel = boxMesh(unitBox, craneOrangeMat, -9.2, 6.2, 0, 1.2, 1.8, 1.2);
  cargoShip.add(csHull, csBow, csWaterline, csBridge, csBridgeWin, csFunnel);
  portGroup.add(cargoShip);

  // Reference #595: Hero Luxury Cruise Liner (Flared Navy Bow, Red Boot Stripe, Stepped Cabins, Orange Lifeboats, Twin Pools, Slide & Winged Funnel)
  const cruiseGroup = new THREE.Group();
  cruiseGroup.position.set(57.5, WATER_Y + 0.4, 52.8);
  const crMeshes = [];
  const addCr = (m) => { cruiseGroup.add(m); crMeshes.push(m); };
  addCr(boxMesh(unitBox, navyMat, 0, 1.2, 0, 22.5, 2.1, 5.1));
  addCr(boxMesh(unitBox, redHullMat, 0, 0.24, 0, 22.9, 0.48, 5.22));
  const crBow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.4, 10), navyMat);
  crBow.rotation.z = -Math.PI / 2;
  crBow.position.set(13.8, 1.25, 0);
  crBow.scale.set(0.46, 1, 0.96);
  addCr(crBow);
  // White hull upper flank
  addCr(boxMesh(unitBox, whiteMat, 0.2, 2.55, 0, 22.6, 0.72, 5.05));
  // Lifeboats row along both port/starboard promenade decks (#595 signature orange lifeboats)
  for (let lb = -6.5; lb <= 5.5; lb += 2.4) {
    for (const sideZ of [-2.45, 2.45]) {
      const boat = boxMesh(unitBox, craneOrangeMat, lb, 2.55, sideZ, 1.35, 0.48, 0.56);
      addCr(boat);
    }
  }
  // 3 stepped white promenade cabin decks + glowing dark glass bridge
  [
    { y: 3.35, l: 19.2, w: 4.5, h: 1.05 },
    { y: 4.35, l: 15.8, w: 4.0, h: 0.95 },
    { y: 5.25, l: 11.4, w: 3.4, h: 0.85 },
  ].forEach((dk) => {
    addCr(boxMesh(unitBox, whiteMat, -0.8, dk.y, 0, dk.l, dk.h, dk.w));
    addCr(boxMesh(unitBox, shipWinMat, -0.8, dk.y + 0.05, 0, dk.l - 0.5, dk.h * 0.52, dk.w + 0.14));
  });
  // Twin Upper Turquoise Cruise Pools + Yellow Spiral Water Slide + Sun Deck + Iconic Funnel (#595)
  const cPoolMat = new THREE.MeshStandardMaterial({ color: '#31d8ea', roughness: 0.1 });
  addCr(boxMesh(unitBox, cPoolMat, 2.2, 5.72, 0, 2.4, 0.14, 1.7));
  addCr(boxMesh(unitBox, cPoolMat, -1.6, 5.72, 0, 2.0, 0.14, 1.5));
  addCr(boxMesh(unitBox, yellowSafetyMat, -3.5, 6.2, 0.65, 1.6, 0.85, 0.45));
  addCr(boxMesh(unitBox, neonBlueMat, -4.6, 6.55, 0, 1.7, 1.85, 1.5));
  addCr(boxMesh(unitBox, navyMat, -4.6, 7.55, 0, 2.5, 0.3, 1.8));
  addCr(boxMesh(unitBox, whiteMat, 0.6, 6.65, 0, 0.25, 2.1, 0.25));
  portGroup.add(cruiseGroup);

  registerInteractiveSpec(registry, {
    id: 'port-cruise-liner',
    name: 'Nexora Star Cruise Terminal',
    type: 'casino',
    lotIndex: allocator.take('casino'),
    x: 57.5,
    y: WATER_Y + 0.4,
    z: 52.8,
    width: 22,
    depth: 7,
    height: 7,
    meshes: crMeshes,
  });

  // Instanced Ribbed Shipping Containers
  const containerSlots = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const tiers = 1 + Math.floor(hash2(col, row, 88) * 2.4);
      for (let t = 0; t < tiers; t += 1) {
        containerSlots.push({ x: 53.5 + col * 3.1, y: LAND_Y + 0.3 + 0.65 + t * 1.28, z: 28.0 + row * 1.8 });
      }
    }
  }
  for (let col = 0; col < 5; col += 1) {
    for (let r = -1; r <= 1; r += 2) {
      const tiers = 1 + ((col + r) % 2 === 0 ? 1 : 0);
      for (let t = 0; t < tiers; t += 1) {
        containerSlots.push({ x: 64.5 + col * 3.05, y: WATER_Y + 3.0 + t * 1.28, z: 41.8 + r * 1.15 });
      }
    }
  }
  const containerMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: textures?.containerBump || null,
    bumpScale: 0.08,
    roughness: 0.62,
    metalness: 0.28,
  });
  const containerInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.65, 1.24, 1.28), containerMat, containerSlots.length);
  const cDummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  const cPalette = ['#d64541', '#2980b9', '#16a085', '#f39c12', '#2c3e50', '#c0392b', '#27ae60'];
  containerSlots.forEach((slot, idx) => {
    cDummy.position.set(slot.x, slot.y, slot.z);
    cDummy.rotation.set(0, 0, 0);
    cDummy.scale.set(1, 1, 1);
    cDummy.updateMatrix();
    containerInst.setMatrixAt(idx, cDummy.matrix);
    containerInst.setColorAt(idx, cCol.set(cPalette[idx % cPalette.length]));
  });
  containerInst.instanceMatrix.needsUpdate = true;
  if (containerInst.instanceColor) containerInst.instanceColor.needsUpdate = true;
  containerInst.castShadow = true;
  containerInst.receiveShadow = true;
  portGroup.add(containerInst);

  group.add(portGroup);

  // ============================================================================
  // PART B: 4 REFERENCE WATERCRAFT (#586) — YACHT, FISHING TRAWLER, SAILBOAT, SPEEDBOAT
  // ============================================================================
  const wakeMat = new THREE.MeshBasicMaterial({
    map: textures?.foamMap || null,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const boatMats = {
    white: whiteMat,
    darkMetal: darkMetalMat,
    wood: woodMat,
    shipWin: shipWinMat,
    redHull: redHullMat,
    steel: steelMat,
    craneOrange: craneOrangeMat,
    tanTrim: tanTrimMat,
  };

  // Moored Pier Fleet (static gentle bob beside beaches/canal)
  [
    { kind: 'sailboat', x: -79.5, z: 36.0, rot: 0.6 },
    { kind: 'sailboat', x: -30.0, z: 75.0, rot: 1.3 },
    { kind: 'trawler', x: 86.0, z: 58.0, rot: 2.4 },
    { kind: 'yacht', x: 4.5, z: -56.0, rot: 0.1 },
  ].forEach((m) => {
    const vessel = buildWatercraft(m.kind, boatMats, wakeMat, unitBox);
    vessel.position.set(m.x, WATER_Y + 0.05, m.z);
    vessel.rotation.y = m.rot;
    group.add(vessel);
  });

  // Animated Moving Fleet patrolling coastal seas with wakes (#586)
  const movingBoats = [
    { kind: 'yacht', cx: 18, cz: 84, rx: 52, rz: 14, speed: 0.19, phase: 0.2 },
    { kind: 'speedboat', cx: 92, cz: -32, rx: 14, rz: 28, speed: -0.34, phase: 2.1 },
    { kind: 'trawler', cx: -88, cz: 10, rx: 12, rz: 30, speed: 0.14, phase: 1.1 },
    { kind: 'sailboat', cx: 48, cz: -66, rx: 24, rz: 10, speed: -0.16, phase: 3.4 },
  ].map((cfg) => {
    const vessel = buildWatercraft(cfg.kind, boatMats, wakeMat, unitBox);
    group.add(vessel);
    return { ...cfg, mesh: vessel };
  });

  // ============================================================================
  // PART C: EAST ENTERTAINMENT BOARDWALK, FERRIS WHEEL, ROLLER COASTER & NEON CLUBS
  // ============================================================================
  const entGroup = new THREE.Group();
  entGroup.name = 'island-entertainment-district';

  const pierDeck = boxMesh(unitBox, woodMat, 79.0, LAND_Y + 0.18, 2.0, 29.0, 0.48, 28.0);
  pierDeck.receiveShadow = true;
  const pierApron = boxMesh(unitBox, concreteMat, 61.5, LAND_Y + 0.12, 2.0, 9.5, 0.38, 24.0);
  entGroup.add(pierDeck, pierApron);

  for (let px = 67; px <= 92; px += 4.8) {
    for (let pz = -10; pz <= 14; pz += 5.5) {
      const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.0, 7), darkMetalMat);
      pPost.position.set(px, WATER_Y + 1.15, pz);
      entGroup.add(pPost);
    }
  }

  // 1. GIANT ILLUMINATED FERRIS WHEEL
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(84.5, LAND_Y + 0.42, -4.0);
  const fwY = 10.6;
  const fwR = 8.4;
  for (const side of [-1.75, 1.75]) {
    const legA = boxMesh(unitBox, whiteMat, -fwY * 0.12, fwY * 0.5, side, 0.36, fwY * 1.12, 0.36);
    legA.rotation.z = 0.24;
    const legB = boxMesh(unitBox, whiteMat, fwY * 0.12, fwY * 0.5, side, 0.36, fwY * 1.12, 0.36);
    legB.rotation.z = -0.24;
    ferrisGroup.add(legA, legB);
  }

  const ferrisRotor = new THREE.Group();
  ferrisRotor.position.set(0, fwY, 0);
  ferrisGroup.add(ferrisRotor);

  [-0.95, 0.95].forEach((rz) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(fwR, 0.2, 8, 48), whiteMat);
    rim.position.z = rz;
    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(fwR - 0.55, 0.09, 6, 48), rz < 0 ? neonBlueMat : neonPurpleMat);
    neonRim.position.z = rz;
    ferrisRotor.add(rim, neonRim);
  });

  const gondolaCount = 16;
  const gondolaPalette = ['#f15b6c', '#3dc1d3', '#ffd166', '#9b5de5', '#00bbf9', '#00f5d4'];
  const gondolas = [];
  for (let i = 0; i < gondolaCount; i += 1) {
    const a = (i / gondolaCount) * Math.PI * 2;
    const cx = Math.cos(a) * fwR;
    const cy = Math.sin(a) * fwR;
    for (const sz of [-0.92, 0.92]) {
      const spoke = boxMesh(unitBox, steelMat, cx * 0.5, cy * 0.5, sz, 0.08, fwR, 0.08);
      spoke.rotation.z = a - Math.PI / 2;
      ferrisRotor.add(spoke);
    }
    const pod = new THREE.Group();
    pod.position.set(cx, cy, 0);
    const cabin = boxMesh(
      unitBox,
      new THREE.MeshStandardMaterial({ color: gondolaPalette[i % gondolaPalette.length], roughness: 0.35 }),
      0, -0.58, 0, 0.95, 0.85, 1.3
    );
    const hanger = boxMesh(unitBox, steelMat, 0, -0.25, 0, 0.08, 0.5, 1.75);
    pod.add(cabin, hanger);
    ferrisRotor.add(pod);
    gondolas.push(pod);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.0, 14), neonPurpleMat);
  axle.rotation.x = Math.PI / 2;
  ferrisRotor.add(axle);

  const fwHit = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 18.0, 12), new THREE.MeshBasicMaterial({ visible: false }));
  fwHit.position.y = 9.0;
  ferrisGroup.add(fwHit);
  entGroup.add(ferrisGroup);
  registerInteractiveSpec(registry, {
    id: 'ent-ferris-wheel',
    name: 'Skyline Boardwalk Ferris Wheel',
    type: 'club',
    lotIndex: allocator.take('club'),
    x: 84.5,
    y: LAND_Y + 0.4,
    z: -4.0,
    width: 11,
    depth: 8,
    height: 19,
    meshes: [fwHit],
  });

  // 2. TWISTING STEEL ROLLER COASTER + ANIMATED TRAIN
  const coasterCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(67.5, LAND_Y + 1.2, 6.0),
      new THREE.Vector3(73.0, LAND_Y + 8.8, 5.2),
      new THREE.Vector3(80.5, LAND_Y + 4.0, 4.8),
      new THREE.Vector3(88.5, LAND_Y + 6.4, 8.5),
      new THREE.Vector3(89.5, LAND_Y + 2.8, 13.8),
      new THREE.Vector3(81.5, LAND_Y + 5.2, 14.5),
      new THREE.Vector3(73.5, LAND_Y + 2.2, 12.6),
      new THREE.Vector3(67.2, LAND_Y + 1.4, 10.0),
    ],
    true,
    'catmullrom',
    0.45
  );
  const coasterMat = new THREE.MeshStandardMaterial({
    color: '#ff4f79',
    emissive: '#ff1654',
    emissiveIntensity: isNight ? 1.4 : 0.08,
    roughness: 0.28,
    metalness: 0.45,
  });
  coasterMat.name = 'mf-neon-purple';
  const coasterTrack = new THREE.Mesh(new THREE.TubeGeometry(coasterCurve, 96, 0.26, 8, true), coasterMat);
  coasterTrack.castShadow = true;
  entGroup.add(coasterTrack);

  const trackPts = coasterCurve.getSpacedPoints(26);
  for (let i = 0; i < trackPts.length; i += 1) {
    const p = trackPts[i];
    const h = p.y - (LAND_Y + 0.4);
    if (h > 0.3) {
      entGroup.add(boxMesh(unitBox, steelMat, p.x, LAND_Y + 0.4 + h / 2, p.z, 0.22, h, 0.22));
    }
  }

  const coasterCars = [];
  for (let c = 0; c < 4; c += 1) {
    const car = boxMesh(unitBox, c === 0 ? neonBlueMat : whiteMat, 0, 0, 0, 0.72, 0.56, 1.15);
    entGroup.add(car);
    coasterCars.push(car);
  }

  // 3. SPINNING CARNIVAL CAROUSEL PAVILION
  const carouselGroup = new THREE.Group();
  carouselGroup.position.set(69.5, LAND_Y + 0.42, -6.5);
  const carBase = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 0.45, 24), woodMat);
  carBase.position.y = 0.22;
  const carRotor = new THREE.Group();
  const carRoof = new THREE.Mesh(new THREE.ConeGeometry(3.75, 2.35, 20), awningMat);
  carRoof.position.y = 3.9;
  carRoof.castShadow = true;
  const carRim = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 8, 28), neonBlueMat);
  carRim.rotation.x = Math.PI / 2;
  carRim.position.y = 2.75;
  carRotor.add(carRoof, carRim);
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), neonPurpleMat);
    pole.position.set(Math.cos(a) * 2.4, 1.5, Math.sin(a) * 2.4);
    carRotor.add(pole);
  }
  carouselGroup.add(carBase, carRotor);
  entGroup.add(carouselGroup);

  // 4. MODERN SMOKED-GLASS NEON PURPLE & BLUE DISCO & NIGHTCLUBS
  const clubs = [
    { x: 54.5, z: -10.5, r: 4.4, h: 6.4, mat: neonPurpleMat, accent: neonBlueMat, type: 'club', name: 'Nebula Neon Disco' },
    { x: 55.0, z: 10.5, r: 4.8, h: 7.4, mat: neonBlueMat, accent: neonPurpleMat, type: 'casino', name: 'Boardwalk Velvet Club' },
    { x: 52.5, z: 0.2, r: 3.4, h: 4.8, mat: neonPurpleMat, accent: neonBlueMat, type: 'shop', name: 'Arcade & Music Pier' },
  ];
  const lightBeams = [];
  const clubGlassMat = new THREE.MeshStandardMaterial({
    color: '#111b2c',
    emissive: '#1e1036',
    emissiveIntensity: isNight ? 0.45 : 0.06,
    roughness: 0.08,
    metalness: 0.78,
  });

  clubs.forEach((cl, idx) => {
    const g = new THREE.Group();
    g.position.set(cl.x, LAND_Y + 0.15, cl.z);
    const meshes = [];
    const addM = (m) => { g.add(m); meshes.push(m); };

    addM(new THREE.Mesh(new THREE.CylinderGeometry(cl.r * 1.05, cl.r * 1.12, 0.65, 24), darkMetalMat));
    const core = new THREE.Mesh(new THREE.CylinderGeometry(cl.r * 0.92, cl.r * 0.96, cl.h, 24), darkMetalMat);
    core.position.y = cl.h / 2;
    core.castShadow = true;
    addM(core);

    const glassWrap = new THREE.Mesh(new THREE.CylinderGeometry(cl.r * 0.95, cl.r * 0.95, cl.h * 0.72, 24), clubGlassMat);
    glassWrap.position.y = cl.h * 0.48;
    addM(glassWrap);

    [cl.h * 0.25, cl.h * 0.58, cl.h * 0.92].forEach((ry, ringIdx) => {
      const nRing = new THREE.Mesh(new THREE.TorusGeometry(cl.r * 0.98, 0.14, 8, 28), ringIdx % 2 === 0 ? cl.mat : cl.accent);
      nRing.rotation.x = Math.PI / 2;
      nRing.position.y = ry;
      addM(nRing);
    });

    for (let b = 0; b < 6; b += 1) {
      const ang = (b / 6) * Math.PI * 2;
      addM(boxMesh(unitBox, b % 2 === 0 ? cl.mat : cl.accent, Math.cos(ang) * (cl.r * 0.98), cl.h * 0.52, Math.sin(ang) * (cl.r * 0.98), 0.16, cl.h * 0.65, 0.16));
    }

    const beamMat = new THREE.MeshBasicMaterial({
      color: idx % 2 === 0 ? '#bd5cff' : '#35dcff',
      transparent: true,
      opacity: isNight ? 0.2 : 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 16.0, 14, 1, true), beamMat);
    beam.position.set(0, cl.h + 7.5, 0);
    beam.rotation.x = Math.PI;
    beam.rotation.z = idx % 2 === 0 ? 0.22 : -0.22;
    g.add(beam);
    lightBeams.push(beam);

    const pLight = new THREE.PointLight(idx % 2 === 0 ? '#b74dff' : '#26d6ff', isNight ? 10 : 0, 22, 1.8);
    pLight.position.set(0, cl.h + 1.5, 0);
    pLight.userData.nightIntensity = 10;
    g.add(pLight);

    entGroup.add(g);
    registerInteractiveSpec(registry, {
      id: `club-arena-${idx}`,
      name: cl.name,
      type: cl.type,
      lotIndex: allocator.take(cl.type),
      x: cl.x,
      y: LAND_Y + 0.2,
      z: cl.z,
      width: cl.r * 2.2,
      depth: cl.r * 2.2,
      height: cl.h + 2,
      meshes,
    });
  });

  const pierGlowLight = new THREE.PointLight('#ff6be3', isNight ? 18 : 0, 34, 1.5);
  pierGlowLight.position.set(78, LAND_Y + 11, 2);
  pierGlowLight.userData.nightIntensity = 18;
  entGroup.add(pierGlowLight);

  group.add(entGroup);
  scene.add(group);

  let coasterT = 0;
  const cPos = new THREE.Vector3();
  const cTan = new THREE.Vector3();

  return {
    update(delta, elapsed, night = isNight) {
      ferrisRotor.rotation.z = elapsed * 0.24;
      for (let i = 0; i < gondolas.length; i += 1) {
        gondolas[i].rotation.z = -ferrisRotor.rotation.z;
      }
      carRotor.rotation.y = elapsed * 0.65;

      coasterT = (coasterT + delta * 0.14) % 1;
      for (let c = 0; c < coasterCars.length; c += 1) {
        const tCar = (coasterT - c * 0.025 + 1) % 1;
        coasterCurve.getPointAt(tCar, cPos);
        coasterCurve.getTangentAt(tCar, cTan);
        coasterCars[c].position.copy(cPos);
        coasterCars[c].lookAt(cPos.clone().add(cTan));
      }

      movingBoats.forEach((b) => {
        const a = elapsed * b.speed + b.phase;
        const nx = b.cx + Math.cos(a) * b.rx;
        const nz = b.cz + Math.sin(a) * b.rz;
        const dx = -Math.sin(a) * b.rx * b.speed;
        const dz = Math.cos(a) * b.rz * b.speed;
        b.mesh.position.set(nx, WATER_Y + Math.sin(elapsed * 2.1 + b.phase) * 0.08, nz);
        b.mesh.rotation.y = Math.atan2(dx, dz);
      });

      lightBeams.forEach((bm, idx) => {
        bm.material.opacity = night ? 0.22 + Math.sin(elapsed * 3.5 + idx) * 0.06 : 0;
        bm.rotation.z = Math.sin(elapsed * 1.4 + idx * 1.5) * 0.35;
      });
    },
  };
}
