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

export function addIslandDistricts(scene, textures, islandTex, allocator, registry, isNight = false) {
  const group = new THREE.Group();
  group.name = 'island-port-and-entertainment';
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#c2bfb4',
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
  const navyMat = new THREE.MeshStandardMaterial({
    color: '#1b3d5c',
    bumpMap: textures?.hullBump || null,
    bumpScale: 0.06,
    roughness: 0.46,
    metalness: 0.35,
  });
  const redHullMat = new THREE.MeshStandardMaterial({ color: '#a83630', roughness: 0.58 });
  const awningMat = new THREE.MeshStandardMaterial({
    map: islandTex.carnivalStripesMap,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const neonPurpleMat = new THREE.MeshStandardMaterial({
    color: '#cf74ff',
    emissive: '#a12eff',
    emissiveIntensity: isNight ? 3.9 : 0.25,
    roughness: 0.18,
  });
  neonPurpleMat.name = 'mf-neon-purple';

  const neonBlueMat = new THREE.MeshStandardMaterial({
    color: '#4de4ff',
    emissive: '#14beff',
    emissiveIntensity: isNight ? 3.8 : 0.22,
    roughness: 0.18,
  });
  neonBlueMat.name = 'mf-neon-blue';

  const shipWinMat = new THREE.MeshStandardMaterial({
    color: '#9ce6ff',
    emissive: isNight ? '#ffd480' : '#082032',
    emissiveIntensity: isNight ? 1.2 : 0.12,
    roughness: 0.12,
    metalness: 0.55,
  });
  shipWinMat.name = 'mf-ship-windows';

  // ============================================================================
  // PART A: SOUTHEAST COMMERCIAL PORT, CRANES, WAREHOUSES, CONTAINERS & SHIPS
  // ============================================================================
  const portGroup = new THREE.Group();
  portGroup.name = 'island-commercial-port';

  // Sturdily constructed wharf deck aprons framing the dredged slip (x: 54..92, z: 35..60)
  const northWharf = boxMesh(unitBox, concreteMat, 66.0, -0.5, 31.0, 42.0, 3.6, 10.0);
  const westWharf = boxMesh(unitBox, concreteMat, 47.0, -0.5, 45.5, 14.5, 3.6, 31.0);
  portGroup.add(northWharf, westWharf);

  // Wharf pilings along water edge
  const pilingGeo = new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8);
  for (let px = 56; px <= 84; px += 4.5) {
    const pil = new THREE.Mesh(pilingGeo, darkMetalMat);
    pil.position.set(px, WATER_Y + 1.0, 35.8);
    portGroup.add(pil);
  }

  // Twin Towering Orange-Red Lattice Gantry Cranes on the North Wharf (overlooking Cargo Ship)
  [64.5, 76.5].forEach((cx, idx) => {
    const crane = new THREE.Group();
    crane.position.set(cx, LAND_Y + 0.3, 33.5);
    const craneParts = [];
    const addCrane = (m) => { crane.add(m); craneParts.push(m); };

    // 4 A-frame legs
    for (const lx of [-1.6, 1.6]) {
      for (const lz of [-1.8, 1.8]) {
        addCrane(boxMesh(unitBox, craneOrangeMat, lx, 5.2, lz, 0.42, 10.4, 0.42));
      }
    }
    // Cross trusses & machinery deck
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 5.2, 0, 3.6, 0.45, 3.8));
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 10.4, 0, 3.9, 0.55, 4.1));
    // Long cantilevered steel boom overhanging harbor slip (+Z toward Cargo Ship)
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 9.6, 3.8, 1.35, 0.65, 13.8));
    // Stay cables & top A-frame mast
    addCrane(boxMesh(unitBox, craneOrangeMat, 0, 12.6, -0.8, 0.35, 4.4, 0.35));
    const stayF = boxMesh(unitBox, steelMat, 0, 11.8, 3.5, 0.12, 0.12, 9.6);
    stayF.rotation.x = 0.42;
    crane.add(stayF);
    // Suspended container spreader + container over water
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

  // Gabled Brick/Steel Port Warehouses + Harbor Master Office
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

  // Cargo Container Ship moored under Twin Gantry Cranes (70.5, 42.0)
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

  // Detailed Multi-Deck White Cruise Liner moored at South-West Berth (57.0, 52.8)
  const cruiseGroup = new THREE.Group();
  cruiseGroup.position.set(57.2, WATER_Y + 0.4, 52.8);
  const crMeshes = [];
  const addCr = (m) => { cruiseGroup.add(m); crMeshes.push(m); };
  addCr(boxMesh(unitBox, whiteMat, 0, 1.4, 0, 22.0, 2.4, 5.0));
  const crBow = new THREE.Mesh(new THREE.ConeGeometry(2.55, 5.2, 10), whiteMat);
  crBow.rotation.z = -Math.PI / 2;
  crBow.position.set(13.4, 1.45, 0);
  crBow.scale.set(0.5, 1, 0.96);
  addCr(crBow);
  addCr(boxMesh(unitBox, navyMat, 0, 0.35, 0, 22.4, 0.7, 5.12));
  // 3 stepped promenade cabin decks with lit glass bands
  [
    { y: 3.1, l: 18.0, w: 4.4, h: 1.25 },
    { y: 4.2, l: 14.5, w: 3.9, h: 1.1 },
    { y: 5.15, l: 10.2, w: 3.2, h: 0.95 },
  ].forEach((dk) => {
    addCr(boxMesh(unitBox, whiteMat, -1.0, dk.y, 0, dk.l, dk.h, dk.w));
    addCr(boxMesh(unitBox, shipWinMat, -1.0, dk.y + 0.05, 0, dk.l - 0.5, dk.h * 0.5, dk.w + 0.14));
  });
  // Cruise pool & funnels
  addCr(boxMesh(unitBox, new THREE.MeshStandardMaterial({ color: '#31d8ea', roughness: 0.12 }), 2.2, 5.68, 0, 2.6, 0.14, 1.8));
  addCr(boxMesh(unitBox, neonBlueMat, -4.5, 6.45, 0, 1.5, 1.7, 1.4));
  addCr(boxMesh(unitBox, whiteMat, -1.2, 6.6, 0, 0.25, 2.2, 0.25));
  portGroup.add(cruiseGroup);
  registerInteractiveSpec(registry, {
    id: 'port-cruise-liner',
    name: 'Nexora Star Cruise Terminal',
    type: 'casino',
    lotIndex: allocator.take('casino'),
    x: 57.2,
    y: WATER_Y + 0.4,
    z: 52.8,
    width: 22,
    depth: 7,
    height: 7,
    meshes: crMeshes,
  });

  // Instanced Ribbed Shipping Containers (Terminal stacks + Cargo Ship deck load)
  const containerSlots = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const tiers = 1 + Math.floor(hash2(col, row, 88) * 2.4);
      for (let t = 0; t < tiers; t += 1) {
        containerSlots.push({
          x: 53.5 + col * 3.1,
          y: LAND_Y + 0.3 + 0.65 + t * 1.28,
          z: 28.0 + row * 1.8,
          rot: 0,
        });
      }
    }
  }
  for (let col = 0; col < 5; col += 1) {
    for (let r = -1; r <= 1; r += 2) {
      const tiers = 1 + ((col + r) % 2 === 0 ? 1 : 0);
      for (let t = 0; t < tiers; t += 1) {
        containerSlots.push({
          x: 64.5 + col * 3.05,
          y: WATER_Y + 3.0 + t * 1.28,
          z: 41.8 + r * 1.15,
          rot: 0,
        });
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
    cDummy.rotation.set(0, slot.rot, 0);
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
  // PART B: ANIMATED OFFSHORE YACHTS & SPEEDBOATS WITH FOAM WAKES
  // ============================================================================
  const boatConfigs = [
    { cx: 18, cz: 82, rx: 48, rz: 14, speed: 0.22, phase: 0.2 },
    { cx: 92, cz: -28, rx: 14, rz: 30, speed: -0.26, phase: 2.1 },
  ];
  const wakeMat = new THREE.MeshBasicMaterial({
    map: textures?.foamMap || null,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const activeBoats = boatConfigs.map((cfg) => {
    const boat = new THREE.Group();
    const hull = boxMesh(unitBox, whiteMat, 0, 0.28, 0, 1.45, 0.65, 4.2);
    const cabin = boxMesh(unitBox, shipWinMat, 0, 0.78, -0.35, 1.05, 0.5, 1.8);
    const stripe = boxMesh(unitBox, navyMat, 0, 0.35, 0, 1.5, 0.14, 4.25);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.2), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.04, -5.8);
    boat.add(hull, cabin, stripe, wake);
    group.add(boat);
    return { ...cfg, mesh: boat };
  });

  // ============================================================================
  // PART C: EAST ENTERTAINMENT BOARDWALK, FERRIS WHEEL, ROLLER COASTER & DISCO
  // ============================================================================
  const entGroup = new THREE.Group();
  entGroup.name = 'island-entertainment-district';

  // Main Timber Amusement Pier bridging smoothly off East Cove & Shore (63..93, -12..+18)
  const pierDeck = boxMesh(unitBox, woodMat, 79.0, LAND_Y + 0.18, 2.0, 29.0, 0.48, 28.0);
  pierDeck.receiveShadow = true;
  entGroup.add(pierDeck);
  const pierApron = boxMesh(unitBox, concreteMat, 61.5, LAND_Y + 0.12, 2.0, 9.5, 0.38, 24.0);
  entGroup.add(pierApron);

  // Under-pier sturdy timber support pilings
  for (let px = 67; px <= 92; px += 4.8) {
    for (let pz = -10; pz <= 14; pz += 5.5) {
      const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.0, 7), darkMetalMat);
      pPost.position.set(px, WATER_Y + 1.15, pz);
      entGroup.add(pPost);
    }
  }

  // 1. GIANT ILLUMINATED FERRIS WHEEL (x: 84.5, z: -4.0)
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(84.5, LAND_Y + 0.42, -4.0);
  const fwY = 10.6;
  const fwR = 8.4;
  // Crisp white steel A-frame support legs
  for (const side of [-1.75, 1.75]) {
    const legA = boxMesh(unitBox, whiteMat, 0, fwY * 0.5, side, 0.36, fwY * 1.12, 0.36);
    legA.rotation.z = 0.24;
    legA.position.x = -fwY * 0.12;
    const legB = boxMesh(unitBox, whiteMat, 0, fwY * 0.5, side, 0.36, fwY * 1.12, 0.36);
    legB.rotation.z = -0.24;
    legB.position.x = fwY * 0.12;
    ferrisGroup.add(legA, legB);
  }

  const ferrisRotor = new THREE.Group();
  ferrisRotor.position.set(0, fwY, 0);
  ferrisGroup.add(ferrisRotor);

  // Dual steel outer wheel rims + glowing cyan/purple light rings
  [-0.95, 0.95].forEach((rz) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(fwR, 0.2, 8, 48), whiteMat);
    rim.position.z = rz;
    ferrisRotor.add(rim);
    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(fwR - 0.55, 0.09, 6, 48), rz < 0 ? neonBlueMat : neonPurpleMat);
    neonRim.position.z = rz;
    ferrisRotor.add(neonRim);
  });

  // 16 Radial spokes + 16 pivoting upright colorful passenger gondolas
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

  // Invisible interactive hit box + register as playable Club/Carnival hub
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

  // 2. TWISTING STEEL ROLLER COASTER + ANIMATED TRAIN (x: 68..91, z: +4..+15)
  const coasterCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(67.5, LAND_Y + 1.2, 6.0),
      new THREE.Vector3(73.0, LAND_Y + 8.8, 5.2),  // Soaring camelback peak
      new THREE.Vector3(80.5, LAND_Y + 4.0, 4.8),  // Fast dip
      new THREE.Vector3(88.5, LAND_Y + 6.4, 8.5),  // Banked seaward turn
      new THREE.Vector3(89.5, LAND_Y + 2.8, 13.8), // Lower helix bend
      new THREE.Vector3(81.5, LAND_Y + 5.2, 14.5), // Double airtime hill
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

  // Coaster support columns down to pier deck
  const trackPts = coasterCurve.getSpacedPoints(26);
  for (let i = 0; i < trackPts.length; i += 1) {
    const p = trackPts[i];
    const h = p.y - (LAND_Y + 0.4);
    if (h > 0.3) {
      const col = boxMesh(unitBox, steelMat, p.x, LAND_Y + 0.4 + h / 2, p.z, 0.22, h, 0.22);
      entGroup.add(col);
    }
  }

  // Animated 4-car Coaster Train
  const coasterCars = [];
  for (let c = 0; c < 4; c += 1) {
    const car = boxMesh(
      unitBox,
      c === 0 ? neonBlueMat : whiteMat,
      0, 0, 0, 0.72, 0.56, 1.15
    );
    entGroup.add(car);
    coasterCars.push(car);
  }

  // 3. SPINNING CARNIVAL CAROUSEL PAVILION (x: 69.5, z: -6.5)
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

  // 4. MODERN NEON PURPLE & BLUE DISCO ARENAS + NIGHTCLUB ESPLANADE (x: 53..62, z: -11..+14)
  const clubs = [
    { x: 54.5, z: -10.5, r: 4.4, h: 6.4, mat: neonPurpleMat, accent: neonBlueMat, type: 'club', name: 'Nebula Neon Disco' },
    { x: 55.0, z: 10.5, r: 4.8, h: 7.4, mat: neonBlueMat, accent: neonPurpleMat, type: 'casino', name: 'Boardwalk Velvet Club' },
    { x: 52.5, z: 0.2, r: 3.4, h: 4.8, mat: neonPurpleMat, accent: neonBlueMat, type: 'shop', name: 'Arcade & Music Pier' },
  ];
  const clubLightPoints = [];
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

    // Smoked obsidian glass curtain wrap + crisp purple & cyan neon rings + vertical neon fins
    const glassWrap = new THREE.Mesh(new THREE.CylinderGeometry(cl.r * 0.95, cl.r * 0.95, cl.h * 0.72, 24), clubGlassMat);
    glassWrap.position.y = cl.h * 0.48;
    addM(glassWrap);

    [cl.h * 0.25, cl.h * 0.58, cl.h * 0.92].forEach((ry, ringIdx) => {
      const nRing = new THREE.Mesh(
        new THREE.TorusGeometry(cl.r * 0.98, 0.14, 8, 28),
        ringIdx % 2 === 0 ? cl.mat : cl.accent
      );
      nRing.rotation.x = Math.PI / 2;
      nRing.position.y = ry;
      addM(nRing);
    });

    for (let b = 0; b < 6; b += 1) {
      const ang = (b / 6) * Math.PI * 2;
      const strip = boxMesh(
        unitBox,
        b % 2 === 0 ? cl.mat : cl.accent,
        Math.cos(ang) * (cl.r * 0.98),
        cl.h * 0.52,
        Math.sin(ang) * (cl.r * 0.98),
        0.16,
        cl.h * 0.65,
        0.16
      );
      addM(strip);
    }

    // Translucent upward disco sky-beams visible at night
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

    // Balanced night PointLight illuminating boardwalk cleanly without overexposure
    const pLight = new THREE.PointLight(idx % 2 === 0 ? '#b74dff' : '#26d6ff', isNight ? 10 : 0, 22, 1.8);
    pLight.position.set(0, cl.h + 1.5, 0);
    pLight.userData.nightIntensity = 10;
    g.add(pLight);
    clubLightPoints.push(pLight);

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

  // Night festival PointLight over Ferris Wheel & Roller Coaster
  const pierGlowLight = new THREE.PointLight('#ff6be3', isNight ? 20 : 0, 34, 1.5);
  pierGlowLight.position.set(78, LAND_Y + 11, 2);
  pierGlowLight.userData.nightIntensity = 20;
  entGroup.add(pierGlowLight);

  group.add(entGroup);
  scene.add(group);

  let coasterT = 0;
  const cPos = new THREE.Vector3();
  const cTan = new THREE.Vector3();

  return {
    update(delta, elapsed, night = isNight) {
      // Rotate Ferris Wheel & counter-rotate gondolas so cabins stay upright!
      const wheelSpeed = 0.24;
      ferrisRotor.rotation.z = elapsed * wheelSpeed;
      for (let i = 0; i < gondolas.length; i += 1) {
        gondolas[i].rotation.z = -ferrisRotor.rotation.z;
      }

      // Rotate Carousel
      carRotor.rotation.y = elapsed * 0.65;

      // Animate Roller Coaster Train
      coasterT = (coasterT + delta * 0.14) % 1;
      for (let c = 0; c < coasterCars.length; c += 1) {
        const tCar = (coasterT - c * 0.025 + 1) % 1;
        coasterCurve.getPointAt(tCar, cPos);
        coasterCurve.getTangentAt(tCar, cTan);
        coasterCars[c].position.copy(cPos);
        coasterCars[c].lookAt(cPos.clone().add(cTan));
      }

      // Animate offshore yachts & wakes
      activeBoats.forEach((b) => {
        const a = elapsed * b.speed + b.phase;
        const nx = b.cx + Math.cos(a) * b.rx;
        const nz = b.cz + Math.sin(a) * b.rz;
        const dx = -Math.sin(a) * b.rx * b.speed;
        const dz = Math.cos(a) * b.rz * b.speed;
        b.mesh.position.set(nx, WATER_Y + Math.sin(elapsed * 2.1 + b.phase) * 0.08, nz);
        b.mesh.rotation.y = Math.atan2(dx, dz);
      });

      // Animate Disco sky-beams gently swaying & visible at night
      lightBeams.forEach((bm, idx) => {
        bm.material.opacity = night ? 0.22 + Math.sin(elapsed * 3.5 + idx) * 0.06 : 0;
        bm.rotation.z = Math.sin(elapsed * 1.4 + idx * 1.5) * 0.35;
      });
    },
  };
}
