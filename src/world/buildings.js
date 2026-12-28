import * as THREE from 'three';
import {
  BLOCK_DEPTH,
  BLOCK_WIDTH,
  BUILDING_TYPE_COLORS,
  CITY_PALETTE,
  FIXED_PARK_FOOTPRINTS,
  HORIZONTAL_ROADS,
  MAP_SCALE,
  ROAD_BOUNDS,
  ROAD_WIDTH,
  TOWN_HALL_MAP_POINT,
  VERTICAL_ROADS,
  buildLotLayout,
  toWorld,
} from './cityPlan.js';

function addLandmarkArchitecture(scene, specs, isNight, unitBox, textures = null) {
  const mats = {
    stone: new THREE.MeshStandardMaterial({
      color: '#decbb0',
      map: textures?.facadeMap || null,
      bumpMap: textures?.facadeBump || null,
      bumpScale: 0.06,
      roughness: 0.78,
    }),
    trim: new THREE.MeshStandardMaterial({ color: '#f3e5cc', roughness: 0.65 }),
    brick: new THREE.MeshStandardMaterial({
      color: '#bc6f4d',
      map: textures?.roofMap || null,
      bumpMap: textures?.roofBump || null,
      bumpScale: 0.08,
      roughness: 0.88,
    }),
    blue: new THREE.MeshStandardMaterial({ color: '#2b5d99', roughness: 0.36, metalness: 0.32 }),
    glass: new THREE.MeshStandardMaterial({
      color: '#9ad8e8',
      map: textures?.windowMap || null,
      emissive: isNight ? '#ffbf58' : '#000000',
      emissiveMap: textures?.windowEmissiveMap || null,
      emissiveIntensity: isNight ? 1.1 : 0,
      roughness: 0.14,
      metalness: 0.52,
    }),
    dark: new THREE.MeshStandardMaterial({ color: '#2f3a44', roughness: 0.62, metalness: 0.25 }),
    gold: new THREE.MeshStandardMaterial({ color: '#e0b044', roughness: 0.26, metalness: 0.82 }),
    green: new THREE.MeshStandardMaterial({ color: '#3f7c46', roughness: 0.92 }),
    neon: new THREE.MeshStandardMaterial({
      color: '#b45aff',
      emissive: '#8f2fff',
      emissiveIntensity: isNight ? 3.8 : 0.18,
      roughness: 0.2,
    }),
    neonBlue: new THREE.MeshStandardMaterial({
      color: '#3ce2ff',
      emissive: '#14b4ff',
      emissiveIntensity: isNight ? 3.6 : 0.16,
      roughness: 0.2,
    }),
    red: new THREE.MeshStandardMaterial({ color: '#c44943', roughness: 0.62, metalness: 0.1 }),
    concrete: new THREE.MeshStandardMaterial({
      color: '#b2b0a4',
      map: textures?.sidewalkMap || null,
      bumpMap: textures?.sidewalkBump || null,
      bumpScale: 0.05,
      roughness: 0.92,
    }),
  };
  mats.neon.name = 'mf-neon-purple';
  mats.neonBlue.name = 'mf-neon-blue';
  mats.glass.name = 'mf-apartment-windows';

  const unitSphere = new THREE.IcosahedronGeometry(1, 1);
  const cylCache = new Map();
  const getCyl = (rt, rb, segments = 12) => {
    const key = `${rt}:${rb}:${segments}`;
    if (!cylCache.has(key)) cylCache.set(key, new THREE.CylinderGeometry(rt, rb, 1, segments));
    return cylCache.get(key);
  };

  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const box = (mat, x, y, z, sx, sy, sz, ry = 0) => add(unitBox, mat, x, y, z, sx, sy, sz, ry);
  const cylinder = (mat, x, y, z, rt, rb, h, segments = 12) =>
    add(getCyl(rt, rb, segments), mat, x, y, z, 1, h, 1);
  const sphere = (mat, x, y, z, r) => add(unitSphere, mat, x, y, z, r, r * 1.15, r);

  specs.forEach(({ lot, width: w, depth: d, height: h, type, seed }) => {
    const x = lot.x;
    const z = lot.z;
    const base = 0.82;
    const front = z + d / 2;

    if (type === 'club' || type === 'casino') {
      const nightlifeLight = new THREE.PointLight(type === 'club' ? '#a64cff' : '#39cfff', 0, 26, 2);
      nightlifeLight.name = 'mf-nightlife-point-light';
      nightlifeLight.userData.nightIntensity = type === 'club' ? 18 : 15;
      nightlifeLight.position.set(x, base + h * 0.68, front + 1.2);
      scene.add(nightlifeLight);

      const entranceLight = new THREE.PointLight(type === 'club' ? '#9c62ff' : '#318dff', 0, 14, 2);
      entranceLight.name = 'mf-nightlife-entrance-light';
      entranceLight.userData.nightIntensity = 10;
      entranceLight.position.set(x, base + 1.8, front + 2.2);
      scene.add(entranceLight);
    }

    if (type === 'townhall') {
      box(mats.concrete, x, base + 0.12, z, 6.65, 0.24, 7.25);
      box(mats.stone, x, base + 1.62, z - 0.05, 5.75, 2.95, 4.55);
      box(mats.trim, x, base + 3.12, z - 0.05, 5.95, 0.22, 4.72);
      box(mats.trim, x, base + 0.28, z + 0.12, 6.05, 0.22, 4.9);

      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j += 1) {
          const px = x + side * 2.58;
          const pz = z - 1.42 + j * 1.35;
          box(mats.trim, px, base + 1.7, pz, 0.22, 2.55, 0.24);
          box(mats.stone, px, base + 2.98, pz, 0.34, 0.13, 0.34);
          box(mats.stone, px, base + 0.42, pz, 0.34, 0.13, 0.34);
        }
        for (let j = 0; j < 2; j += 1) {
          const wx = x + side * (1.15 + j * 0.92);
          const wz = z + 2.245;
          box(mats.trim, wx, base + 1.95, wz, 0.64, 1.42, 0.12);
          box(mats.glass, wx, base + 1.98, wz + 0.075, 0.43, 1.16, 0.045);
          box(mats.gold, wx, base + 1.98, wz + 0.11, 0.045, 1.17, 0.035);
          box(mats.gold, wx, base + 1.98, wz + 0.12, 0.43, 0.045, 0.035);
          box(mats.trim, wx, base + 2.68, wz + 0.08, 0.7, 0.12, 0.12);
        }
      }

      box(mats.trim, x, base + 1.38, z + 2.34, 1.38, 2.08, 0.18);
      box(mats.dark, x, base + 1.36, z + 2.455, 0.92, 1.72, 0.07);
      box(mats.glass, x - 0.22, base + 1.38, z + 2.5, 0.36, 1.52, 0.035);
      box(mats.glass, x + 0.22, base + 1.38, z + 2.5, 0.36, 1.52, 0.035);
      cylinder(mats.gold, x, base + 0.52, z + 2.56, 0.055, 0.055, 0.12, 10);

      for (let k = 0; k < 5; k += 1) {
        box(mats.trim, x, base + 0.12 + k * 0.16, z + 2.82 + k * 0.22, 3.55 - k * 0.18, 0.16, 0.48);
      }
      for (let i = -1.5; i <= 1.5; i += 1) {
        const cx = x + i * 0.92;
        box(mats.trim, cx, base + 1.63, z + 2.05, 0.22, 2.55, 0.22);
        cylinder(mats.trim, cx, base + 1.68, z + 2.05, 0.16, 0.16, 2.35, 16);
        cylinder(mats.trim, cx, base + 0.49, z + 2.05, 0.24, 0.24, 0.2, 16);
        box(mats.trim, cx, base + 2.92, z + 2.05, 0.48, 0.18, 0.42);
        box(mats.gold, cx, base + 2.8, z + 2.05, 0.28, 0.055, 0.3);
      }
      box(mats.trim, x, base + 3.12, z + 2.04, 4.15, 0.32, 0.55);

      const pedShape = new THREE.Shape();
      pedShape.moveTo(-2.0, 0);
      pedShape.lineTo(2.0, 0);
      pedShape.lineTo(0, 1.22);
      pedShape.closePath();
      add(new THREE.ExtrudeGeometry(pedShape, { depth: 0.16, bevelEnabled: false }), mats.stone, x, base + 3.28, z + 2.22);
      box(mats.trim, x, base + 3.31, z + 2.41, 3.55, 0.1, 0.06);
      box(mats.gold, x, base + 3.88, z + 2.43, 0.075, 0.82, 0.075);
      box(mats.gold, x, base + 4.18, z + 2.43, 0.95, 0.07, 0.07);
      sphere(mats.gold, x, base + 4.24, z + 2.43, 0.1);
      for (const side of [-1, 1]) {
        box(mats.gold, x + side * 0.34, base + 3.98, z + 2.46, 0.035, 0.35, 0.035);
        cylinder(mats.gold, x + side * 0.34, base + 3.8, z + 2.48, 0.23, 0.23, 0.045, 16);
        const roof = box(mats.blue, x + side * 1.88, base + 3.43, z - 0.12, 2.05, 0.16, 4.72, side * 0.16);
        roof.rotation.z = side * 0.16;
        box(mats.trim, x + side * 1.88, base + 3.6, z - 0.12, 2.12, 0.1, 0.12);
      }
      box(mats.blue, x, base + 3.48, z - 1.82, 2.05, 0.16, 1.15);
      box(mats.trim, x, base + 3.6, z - 1.82, 2.16, 0.1, 0.12);

      cylinder(mats.trim, x, base + 4.08, z - 0.28, 1.28, 1.28, 0.92, 32);
      cylinder(mats.gold, x, base + 4.55, z - 0.28, 1.32, 1.32, 0.1, 32);
      add(new THREE.SphereGeometry(1.22, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), mats.blue, x, base + 4.6, z - 0.28, 1, 1.18, 1);
      const domeBase = base + 4.6;
      const domeR = 1.22;
      for (let a = 0; a < 8; a += 1) {
        const angle = (a * Math.PI) / 4;
        const pts = [];
        for (let j = 0; j <= 16; j += 1) {
          const phi = (j / 16) * (Math.PI / 2);
          pts.push(new THREE.Vector3(
            x + domeR * Math.sin(phi) * Math.cos(angle),
            domeBase + domeR * 1.18 * Math.cos(phi),
            z - 0.28 + domeR * Math.sin(phi) * Math.sin(angle)
          ));
        }
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.025, 6, false), mats.gold, 0, 0, 0);
      }
      cylinder(mats.gold, x, base + 5.88, z - 0.28, 0.055, 0.055, 0.34, 10);
      sphere(mats.gold, x, base + 6.08, z - 0.28, 0.1);
      box(mats.gold, x, base + 6.35, z - 0.28, 0.055, 0.52, 0.055);
      box(mats.blue, x + 0.3, base + 6.49, z - 0.28, 0.58, 0.3, 0.045);
      box(mats.gold, x + 0.3, base + 6.49, z - 0.245, 0.22, 0.035, 0.025);
    } else if (type === 'factory') {
      box(mats.brick, x, base + h * 0.48, z, w * 1.02, h * 0.9, d * 0.98);
      box(mats.blue, x, base + h + 0.12, z, w * 1.12, 0.42, d * 1.05);
      for (let i = -1; i <= 1; i += 1) {
        cylinder(mats.red, x + i * 1.25, base + h + 1.35, z - d * 0.2, 0.32, 0.38, 2.2, 12);
        box(mats.trim, x + i * 1.25, base + h + 1.35, z - d * 0.2, 0.66, 0.18, 0.7);
      }
      box(mats.dark, x, base + 1.25, front + 0.06, w * 0.43, 2.25, 0.16);
      box(mats.gold, x, base + 2.5, front + 0.15, w * 0.48, 0.22, 0.2);
      for (let i = 0; i < 7; i += 1) {
        box(i % 2 ? mats.dark : mats.gold, x - w * 0.22 + i * w * 0.073, base + 2.5, front + 0.27, 0.11, 0.2, 0.08);
      }
      cylinder(mats.concrete, x - w * 0.35, base + 1.4, front + 0.45, 0.28, 0.32, 2.8, 10);
      box(mats.dark, x + w * 0.36, base + 1.0, front + 0.4, 0.9, 0.8, 0.6);
    } else if (type === 'club') {
      const r = Math.min(w, d);
      cylinder(mats.dark, x, base + h * 0.48, z, r * 0.49, r * 0.49, h * 0.88, 24);
      cylinder(mats.glass, x, base + h * 0.5, z, r * 0.46, r * 0.46, h * 0.72, 24);
      cylinder(mats.neon, x, base + h * 0.78, z, r * 0.51, r * 0.51, 0.16, 24);
      cylinder(mats.neon, x, base + 0.8, z, r * 0.51, r * 0.51, 0.12, 24);
      box(mats.dark, x, base + h + 0.35, z, w * 0.72, 0.55, d * 0.55);
      box(mats.neon, x, base + h + 0.72, front + 0.15, w * 0.66, 0.16, 0.18);
      box(mats.neonBlue, x, base + h + 0.94, front + 0.17, w * 0.58, 0.075, 0.12);
      box(mats.gold, x, base + 0.5, front + 0.55, w * 0.3, 0.18, 0.2);
    } else if (type === 'casino' || type === 'tower') {
      const towerCount = type === 'casino' ? 2 : 1;
      for (let t = 0; t < towerCount; t += 1) {
        const tx = x + (t - (towerCount - 1) / 2) * w * 0.42;
        cylinder(mats.blue, tx, base + h * 0.58, z, 1.08, 1.22, h * 1.08, 16);
        for (let band = 0; band < 5; band += 1) {
          cylinder(mats.gold, tx, base + 0.6 + band * h * 0.22, z, 1.13, 1.13, 0.13, 16);
        }
        cylinder(mats.gold, tx, base + h + 0.9, z, 1.18, 1.18, 0.22, 16);
        for (let a = 0; a < 8; a += 1) {
          const ang = (a * Math.PI) / 4;
          box(mats.glass, tx + Math.cos(ang) * 1.02, base + h * 0.55, z + Math.sin(ang) * 1.02, 0.18, h * 0.62, 0.12, ang);
        }
      }
      box(mats.dark, x, base + 1.15, front + 0.15, w * 1.05, 1.9, d * 0.5);
      box(mats.gold, x, base + 2.1, front + 0.43, w * 0.7, 0.42, 0.18);
      box(mats.neon, x, base + 1.75, front + 0.56, w * 0.62, 0.12, 0.12);
      box(mats.neonBlue, x, base + 2.0, front + 0.58, w * 0.7, 0.075, 0.12);
    } else if (type === 'bank') {
      box(mats.stone, x, base + 0.2, z, w * 1.08, 0.4, d * 1.05);
      box(mats.gold, x, base + h * 0.82, front + 0.16, w * 1.05, 0.38, 0.35);
      for (let i = -1; i <= 1; i += 1) {
        cylinder(mats.trim, x + i * w * 0.28, base + h * 0.38, front + 0.32, 0.2, 0.24, h * 0.65, 12);
      }
      cylinder(mats.gold, x, base + h * 0.92, front + 0.43, 0.62, 0.62, 0.16, 20);
      box(mats.gold, x, base + h * 0.92, front + 0.55, 0.9, 0.08, 0.08);
    } else if (type === 'hospital') {
      box(mats.trim, x, base + h + 0.2, z, w * 0.34, 0.35, d * 0.34);
      box(mats.red, x, base + h + 0.45, z, 0.18, 0.75, 0.18);
      box(mats.red, x, base + h + 0.45, z, 0.75, 0.18, 0.18);
      cylinder(mats.green, x, base + h + 0.12, z, 1.35, 1.35, 0.14, 20);
      box(mats.trim, x, base + h + 0.28, z, 0.2, 0.06, 1.2);
    } else if (type === 'shop' || type === 'realtor' || type === 'gunshop' || type === 'taxi') {
      box(mats.glass, x, base + 1.2, front + 0.08, w * 0.76, 1.35, 0.12);
      box(mats.gold, x, base + 2.25, front + 0.16, w * 0.94, 0.36, 0.24);
      for (let a = 0; a < 6; a += 1) {
        box(a % 2 ? mats.red : mats.trim, x - w * 0.44 + a * w * 0.176, base + 1.95, front + 0.38, w * 0.15, 0.22, 0.48);
      }
      for (const side of [-1, 1]) {
        box(mats.green, x + side * w * 0.42, base + 0.42, front + 0.8, 0.55, 0.35, 0.55);
        sphere(mats.green, x + side * w * 0.42, base + 0.85, front + 0.8, 0.42);
      }
    } else if (type === 'police') {
      box(mats.blue, x, base + h + 0.25, z, w * 0.45, 0.3, d * 0.45);
      box(mats.gold, x, base + h + 0.48, z, 0.18, 0.5, 0.18);
    } else if (type === 'home' || type === 'largeHome') {
      const roofW = w * 1.1;
      const roofD = d * 1.08;
      add(
        new THREE.ConeGeometry(Math.max(roofW, roofD) * 0.78, 1.25, 4),
        seed % 3 === 0 ? mats.red : mats.brick,
        x,
        base + h + 0.62,
        z,
        1,
        1,
        roofD / roofW,
        Math.PI / 4
      );
      for (const side of [-1, 1]) {
        box(mats.trim, x + side * w * 0.44, base + 1.05, front + 0.3, 0.16, 0.12, 0.9);
      }
    }
  });
}

export function addCityDistrict(scene, isNight = false, textures = null) {
  const { lotCenters, townHallAnchor } = buildLotLayout();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const roadMaterial = new THREE.MeshStandardMaterial({
    color: '#2d3338',
    map: textures?.asphaltMap || null,
    bumpMap: textures?.asphaltBump || null,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.04,
  });
  const sidewalkMaterial = new THREE.MeshStandardMaterial({
    color: '#d4cfc1',
    map: textures?.sidewalkMap || null,
    bumpMap: textures?.sidewalkBump || null,
    bumpScale: 0.05,
    roughness: 0.94,
  });
  const lanePaint = new THREE.MeshStandardMaterial({ color: '#eedda4', roughness: 0.85 });
  const crosswalkPaint = new THREE.MeshStandardMaterial({ color: '#f2eee2', roughness: 0.82 });
  const curbMaterial = new THREE.MeshStandardMaterial({ color: '#e2dcd0', roughness: 0.95 });

  // Build visible streets directly with shadow reception.
  const streetGroup = new THREE.Group();
  streetGroup.name = 'street-layer-visible';
  const addRoad = (x1, y1, x2, y2, width, material, height, thickness) => {
    const a = toWorld(x1, y1);
    const b = toWorld(x2, y2);
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const mesh = new THREE.Mesh(unitBox, material);
    mesh.scale.set(width, thickness, length);
    mesh.position.set((a.x + b.x) / 2, height, (a.z + b.z) / 2);
    mesh.rotation.y = -Math.atan2(b.x - a.x, b.z - a.z);
    mesh.receiveShadow = true;
    streetGroup.add(mesh);
  };

  const { x1: rx1, x2: rx2, y1: ry1, y2: ry2 } = ROAD_BOUNDS;
  const drawStreet = (x1, y1, x2, y2) => {
    addRoad(x1, y1, x2, y2, ROAD_WIDTH + 0.56, sidewalkMaterial, 0.78, 0.16);
    addRoad(x1, y1, x2, y2, ROAD_WIDTH, roadMaterial, 0.91, 0.18);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const nx = (-dy / len) * ROAD_WIDTH * 0.44;
    const ny = (dx / len) * ROAD_WIDTH * 0.44;
    addRoad(x1 + nx, y1 + ny, x2 + nx, y2 + ny, 0.055, curbMaterial, 0.99, 0.045);
    addRoad(x1 - nx, y1 - ny, x2 - nx, y2 - ny, 0.055, curbMaterial, 0.99, 0.045);
    const steps = Math.max(1, Math.floor(len / 150));
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      const t2 = Math.min(1, t + 62 / len);
      addRoad(x1 + dx * t, y1 + dy * t, x1 + dx * t2, y1 + dy * t2, 0.055, lanePaint, 1.006, 0.02);
    }
  };
  HORIZONTAL_ROADS.forEach((y) => drawStreet(rx1, y, rx2, y));
  VERTICAL_ROADS.forEach((x) => drawStreet(x, ry1, x, ry2));
  drawStreet(rx1, ry1, rx2, ry1);
  drawStreet(rx2, ry1, rx2, ry2);
  drawStreet(rx2, ry2, rx1, ry2);
  drawStreet(rx1, ry2, rx1, ry1);
  scene.add(streetGroup);

  // Raised-to-road-level asphalt junction pads visually connect each crossing.
  const junctionMaterial = new THREE.MeshStandardMaterial({ color: '#30373d', map: textures?.asphaltMap || null, roughness: 0.9 });
  const junctionMesh = new THREE.InstancedMesh(unitBox, junctionMaterial, HORIZONTAL_ROADS.length * VERTICAL_ROADS.length);
  const junctionDummy = new THREE.Object3D();
  let junctionIndex = 0;
  HORIZONTAL_ROADS.forEach((hy) => {
    VERTICAL_ROADS.forEach((vx) => {
      const point = toWorld(vx, hy);
      junctionDummy.position.set(point.x, 1.006, point.z);
      junctionDummy.scale.set(ROAD_WIDTH + 0.22, 0.025, ROAD_WIDTH + 0.22);
      junctionDummy.rotation.set(0, 0, 0);
      junctionDummy.updateMatrix();
      junctionMesh.setMatrixAt(junctionIndex++, junctionDummy.matrix);
    });
  });
  junctionMesh.instanceMatrix.needsUpdate = true;
  junctionMesh.receiveShadow = true;
  junctionMesh.name = '25-connected-road-junctions';
  scene.add(junctionMesh);

  // Crisp instanced zebra crosswalks at all 25 major intersections.
  const cwMatrices = [];
  const cwDummy = new THREE.Object3D();
  HORIZONTAL_ROADS.forEach((hy) => {
    VERTICAL_ROADS.forEach((vx) => {
      const p = toWorld(vx, hy);
      for (const offset of [-0.95, 0.95]) {
        for (let s = -2; s <= 2; s += 1) {
          // Across horizontal road (bars along x)
          cwDummy.position.set(p.x + s * 0.21, 1.03, p.z + offset);
          cwDummy.scale.set(0.11, 0.015, 0.42);
          cwDummy.rotation.set(0, 0, 0);
          cwDummy.updateMatrix();
          cwMatrices.push(cwDummy.matrix.clone());
          // Across vertical road (bars along z)
          cwDummy.position.set(p.x + offset, 1.03, p.z + s * 0.21);
          cwDummy.scale.set(0.42, 0.015, 0.11);
          cwDummy.updateMatrix();
          cwMatrices.push(cwDummy.matrix.clone());
        }
      }
    });
  });
  const crosswalkMesh = new THREE.InstancedMesh(unitBox, crosswalkPaint, cwMatrices.length);
  cwMatrices.forEach((m, i) => crosswalkMesh.setMatrixAt(i, m));
  crosswalkMesh.instanceMatrix.needsUpdate = true;
  crosswalkMesh.receiveShadow = true;
  scene.add(crosswalkMesh);

  // Instanced street lamps with soft radial light pools at night.
  const lampLocations = [];
  const addLampRun = (x1, y1, x2, y2) => {
    const a = toWorld(x1, y1);
    const b = toWorld(x2, y2);
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const steps = Math.max(2, Math.floor(len / 10.5));
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const cx = a.x + dx * t;
      const cz = a.z + dz * t;
      for (const side of [-1, 1]) {
        lampLocations.push({
          x: cx + nx * side * 1.12,
          z: cz + nz * side * 1.12,
          angle: Math.atan2(-nx * side, nz * side),
        });
      }
    }
  };
  HORIZONTAL_ROADS.forEach((y) => addLampRun(rx1, y, rx2, y));
  VERTICAL_ROADS.forEach((x) => addLampRun(x, ry1, x, ry2));
  addLampRun(rx1, ry1, rx2, ry1);
  addLampRun(rx2, ry1, rx2, ry2);
  addLampRun(rx2, ry2, rx1, ry2);
  addLampRun(rx1, ry2, rx1, ry1);

  const lampGlowMaterial = new THREE.MeshStandardMaterial({
    color: isNight ? '#fff3c4' : '#e6d7ae',
    emissive: isNight ? '#ffd36a' : '#6d6249',
    emissiveIntensity: isNight ? 3.4 : 0.16,
    roughness: 0.28,
  });
  lampGlowMaterial.name = 'mf-street-lamp';
  const lampPoolMaterial = new THREE.MeshBasicMaterial({
    color: '#ffdb8a',
    map: textures?.lampGlowMap || null,
    transparent: true,
    opacity: isNight ? 0.42 : 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  lampPoolMaterial.name = 'mf-street-light-pool';

  const lampPoleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.095, 3.85, 8), new THREE.MeshStandardMaterial({ color: '#465258', roughness: 0.48, metalness: 0.65 }), lampLocations.length);
  const lampArmMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.075, 0.09), new THREE.MeshStandardMaterial({ color: '#616f75', roughness: 0.45, metalness: 0.65 }), lampLocations.length);
  const lampHeadMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.16, 0.38), lampGlowMaterial, lampLocations.length);
  const lampPoolMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.9, 3.9), lampPoolMaterial, lampLocations.length);
  lampPoleMesh.castShadow = true;
  const dummy = new THREE.Object3D();

  lampLocations.forEach((lamp, i) => {
    dummy.position.set(lamp.x, 2.82, lamp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lamp.x, 4.7, lamp.z);
    dummy.rotation.set(0, lamp.angle, 0);
    dummy.updateMatrix();
    lampArmMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lamp.x, 4.62, lamp.z);
    dummy.updateMatrix();
    lampHeadMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lamp.x, 1.03, lamp.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampPoolMesh.setMatrixAt(i, dummy.matrix);
  });
  lampPoleMesh.instanceMatrix.needsUpdate = true;
  lampArmMesh.instanceMatrix.needsUpdate = true;
  lampHeadMesh.instanceMatrix.needsUpdate = true;
  lampPoolMesh.instanceMatrix.needsUpdate = true;
  scene.add(lampPoleMesh, lampArmMesh, lampHeadMesh, lampPoolMesh);

  // Landscaped parks and civic plaza with PBR textures & multi-species foliage.
  const parkMaterials = {
    grass: new THREE.MeshStandardMaterial({
      color: '#6ca85a',
      map: textures?.parkGrassMap || null,
      bumpMap: textures?.grassBump || null,
      bumpScale: 0.06,
      roughness: 0.94,
    }),
    path: new THREE.MeshStandardMaterial({
      color: '#e5ddca',
      map: textures?.sidewalkMap || null,
      bumpMap: textures?.sidewalkBump || null,
      bumpScale: 0.04,
      roughness: 0.88,
    }),
    hedge: new THREE.MeshStandardMaterial({ color: '#2b6b38', roughness: 0.92 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#6b4c32', roughness: 0.96 }),
    branch: new THREE.MeshStandardMaterial({ color: '#593f29', roughness: 0.96 }),
    leaves: ['#255c31', '#31763d', '#3f8a42', '#579c4a', '#75b054'].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
    ),
    cypress: new THREE.MeshStandardMaterial({ color: '#214d2e', roughness: 0.9 }),
    palmFrond: new THREE.MeshStandardMaterial({ color: '#3b8338', roughness: 0.82, side: THREE.DoubleSide }),
    rock: new THREE.MeshStandardMaterial({ color: '#9c9687', bumpMap: textures?.rockBump || null, bumpScale: 0.1, roughness: 0.92 }),
    flower: new THREE.MeshStandardMaterial({ color: '#e69ab8', roughness: 0.8 }),
    water: new THREE.MeshStandardMaterial({ color: '#47b8d4', roughness: 0.14, metalness: 0.35 }),
    bench: new THREE.MeshStandardMaterial({
      color: '#8f633f',
      map: textures?.woodMap || null,
      bumpMap: textures?.woodBump || null,
      bumpScale: 0.04,
      roughness: 0.84,
    }),
    iron: new THREE.MeshStandardMaterial({ color: '#2a3338', roughness: 0.5, metalness: 0.72 }),
    gazeboRoof: new THREE.MeshStandardMaterial({
      color: '#a36442',
      map: textures?.roofMap || null,
      bumpMap: textures?.roofBump || null,
      bumpScale: 0.06,
      roughness: 0.86,
    }),
    flowerBed: new THREE.MeshStandardMaterial({ color: '#4e7840', roughness: 0.96 }),
    blooms: ['#ec7c96', '#f7ca57', '#d88fe8', '#ff9966'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.72 })),
    parkLamp: new THREE.MeshStandardMaterial({
      color: isNight ? '#fff0b0' : '#b0a77e',
      emissive: isNight ? '#ffd36a' : '#000000',
      emissiveIntensity: isNight ? 2.4 : 0,
    }),
  };
  parkMaterials.parkLamp.name = 'mf-park-lamp';

  const treeTrunkGeo = new THREE.CylinderGeometry(0.07, 0.145, 1.38, 7);
  const treeBranchGeo = new THREE.CylinderGeometry(0.025, 0.062, 1, 6);
  const treeLeafGeo = new THREE.IcosahedronGeometry(0.36, 1);
  const cypressGeoA = new THREE.ConeGeometry(0.46, 1.75, 8);
  const cypressGeoB = new THREE.ConeGeometry(0.34, 1.55, 8);
  const palmSegGeo = new THREE.CylinderGeometry(0.075, 0.115, 0.55, 7);
  const palmFrondGeo = new THREE.BoxGeometry(0.24, 0.035, 1.25);
  const shrubGeo = new THREE.IcosahedronGeometry(0.24, 1);
  const bloomGeo = new THREE.IcosahedronGeometry(0.12, 0);
  const boulderParkGeo = new THREE.DodecahedronGeometry(0.28, 1);
  const parkLampPoleGeo = new THREE.CylinderGeometry(0.045, 0.07, 1.6, 8);
  const parkLampGlowGeo = new THREE.SphereGeometry(0.17, 10, 8);
  const gazeboRoofGeo = new THREE.ConeGeometry(1.32, 0.68, 6);
  const basinGeo = new THREE.CylinderGeometry(0.56, 0.68, 0.18, 20);
  const rimGeo = new THREE.TorusGeometry(0.6, 0.07, 8, 20);
  const jetGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.72, 10);
  const parkFountainGeo = new THREE.CylinderGeometry(0.62, 0.74, 0.2, 20);
  const shadowPlaneGeo = new THREE.PlaneGeometry(1, 1);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    map: textures?.softShadowMap || null,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  const upVec = new THREE.Vector3(0, 1, 0);
  const addShadowMesh = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  const buildingLotCenters = lotCenters.filter(
    (lot) => !['park', 'green', 'empty', 'occupied'].includes(lot.type)
  );
  const placedTreeFootprints = [];
  const isTreeOnRoad = (x, z, radius) => {
    const mapX = 1300 + z / MAP_SCALE;
    const mapY = 1350 - x / MAP_SCALE;
    const roadHalfWidth = (ROAD_WIDTH / 2 + radius) / MAP_SCALE;
    const within = (value, min, max) => value >= min - roadHalfWidth && value <= max + roadHalfWidth;
    const horizontal = within(mapX, ROAD_BOUNDS.x1, ROAD_BOUNDS.x2) &&
      HORIZONTAL_ROADS.some((roadY) => Math.abs(mapY - roadY) < roadHalfWidth);
    const vertical = within(mapY, ROAD_BOUNDS.y1, ROAD_BOUNDS.y2) &&
      VERTICAL_ROADS.some((roadX) => Math.abs(mapX - roadX) < roadHalfWidth);
    const perimeter =
      (within(mapY, ROAD_BOUNDS.y1, ROAD_BOUNDS.y2) &&
        (Math.abs(mapX - ROAD_BOUNDS.x1) < roadHalfWidth || Math.abs(mapX - ROAD_BOUNDS.x2) < roadHalfWidth)) ||
      (within(mapX, ROAD_BOUNDS.x1, ROAD_BOUNDS.x2) &&
        (Math.abs(mapY - ROAD_BOUNDS.y1) < roadHalfWidth || Math.abs(mapY - ROAD_BOUNDS.y2) < roadHalfWidth));
    return horizontal || vertical || perimeter;
  };
  const makeParkTree = (x, z, groundY, size = 1, seed = 0, species = 'auto') => {
    const treeRadius = 1.45 * size;
    // Keep tree canopies clear of building lots, asphalt, and previously placed trees.
    const overlapsBuilding = buildingLotCenters.some((lot) =>
      Math.hypot(lot.x - x, lot.z - z) < 4.8 + size * 0.9
    );
    const overlapsTree = placedTreeFootprints.some((tree) =>
      Math.hypot(tree.x - x, tree.z - z) < tree.radius + treeRadius + 0.25
    );
    if (overlapsBuilding || overlapsTree || isTreeOnRoad(x, z, treeRadius)) return;
    placedTreeFootprints.push({ x, z, radius: treeRadius });
    const pick = species === 'auto' ? (seed % 5 === 0 ? 'palm' : seed % 3 === 0 ? 'cypress' : 'oak') : species;
    const tree = new THREE.Group();
    tree.position.set(x, groundY, z);
    tree.scale.setScalar(size);

    if (pick === 'cypress') {
      const trunk = addShadowMesh(new THREE.Mesh(treeTrunkGeo, parkMaterials.trunk));
      trunk.scale.set(0.85, 0.55, 0.85);
      trunk.position.y = 0.36;
      const lower = addShadowMesh(new THREE.Mesh(cypressGeoA, parkMaterials.cypress));
      lower.position.y = 1.48;
      const upper = addShadowMesh(new THREE.Mesh(cypressGeoB, parkMaterials.leaves[1]));
      upper.position.y = 2.45;
      tree.add(trunk, lower, upper);
    } else if (pick === 'palm') {
      let px = 0;
      let py = 0;
      for (let s = 0; s < 5; s += 1) {
        const seg = addShadowMesh(new THREE.Mesh(palmSegGeo, parkMaterials.trunk));
        const tilt = 0.08 + s * 0.04;
        seg.position.set(px + Math.sin(seed) * 0.04 * s, py + 0.27, Math.cos(seed) * 0.04 * s);
        seg.rotation.z = -tilt * Math.sin(seed);
        seg.rotation.x = tilt * Math.cos(seed);
        tree.add(seg);
        px += Math.sin(seed) * 0.085;
        py += 0.49;
      }
      for (let f = 0; f < 7; f += 1) {
        const ang = (f / 7) * Math.PI * 2 + seed * 0.3;
        const frondPivot = new THREE.Group();
        frondPivot.position.set(px, py + 0.05, Math.cos(seed) * 0.16);
        frondPivot.rotation.y = ang;
        const frond = addShadowMesh(new THREE.Mesh(palmFrondGeo, parkMaterials.palmFrond));
        frond.position.set(0, 0.06, 0.58);
        frond.rotation.x = 0.38;
        frondPivot.add(frond);
        tree.add(frondPivot);
      }
    } else {
      const trunk = addShadowMesh(new THREE.Mesh(treeTrunkGeo, parkMaterials.trunk));
      trunk.position.y = 0.68;
      tree.add(trunk);
      const branchEnds = [
        [-0.48, 1.32, -0.12], [0.46, 1.42, 0.12], [-0.18, 1.72, 0.38],
        [0.24, 1.82, -0.36], [0.02, 2.02, 0.08],
      ];
      branchEnds.forEach(([bx, by, bz]) => {
        const end = new THREE.Vector3(bx, by, bz);
        const start = new THREE.Vector3(0, 0.78, 0);
        const dir = end.clone().sub(start);
        const branch = addShadowMesh(new THREE.Mesh(treeBranchGeo, parkMaterials.branch));
        branch.position.copy(start).add(end).multiplyScalar(0.5);
        branch.scale.set(1, dir.length(), 1);
        branch.quaternion.setFromUnitVectors(upVec, dir.normalize());
        tree.add(branch);
      });
      const clusters = [
        [-0.48, 1.32, -0.12, 0.94], [0.45, 1.4, 0.1, 0.98], [-0.2, 1.66, 0.38, 0.9],
        [0.22, 1.78, -0.35, 0.92], [0.02, 2.02, 0.06, 0.96], [-0.66, 1.62, 0.22, 0.74],
        [0.66, 1.72, -0.18, 0.78], [-0.34, 2.02, -0.32, 0.72], [0.38, 2.12, 0.3, 0.74],
        [-0.04, 1.34, 0.54, 0.72], [0.05, 1.55, -0.58, 0.74], [-0.28, 2.32, 0.04, 0.68],
        [0.3, 2.34, -0.08, 0.68],
      ];
      clusters.forEach(([cx, cy, cz, r], ci) => {
        const leaf = addShadowMesh(new THREE.Mesh(treeLeafGeo, parkMaterials.leaves[(seed + ci) % parkMaterials.leaves.length]));
        leaf.position.set(cx, cy, cz);
        leaf.scale.set(r * (0.9 + (ci % 4) * 0.045), r * 0.88, r * (0.92 + (ci % 3) * 0.05));
        leaf.rotation.set(cx * 0.45, cz * 0.4, cy * 0.08);
        tree.add(leaf);
      });
    }
    scene.add(tree);
  };

  lotCenters
    .filter((lot) => lot.isPark)
    .forEach((lot, parkIndex) => {
      const pw = BLOCK_DEPTH / 2 - 0.8;
      const pd = BLOCK_WIDTH / 2 - 0.8;
      const y = 0.56;
      const garden = new THREE.Mesh(unitBox, parkMaterials.grass);
      garden.scale.set(pw, 0.16, pd);
      garden.position.set(lot.x, y, lot.z);
      garden.receiveShadow = true;
      scene.add(garden);

      const walkX = new THREE.Mesh(unitBox, parkMaterials.path);
      walkX.scale.set(pw * 0.84, 0.055, 0.68);
      walkX.position.set(lot.x, y + 0.11, lot.z);
      walkX.receiveShadow = true;
      const walkZ = new THREE.Mesh(unitBox, parkMaterials.path);
      walkZ.scale.set(0.68, 0.06, pd * 0.84);
      walkZ.position.set(lot.x, y + 0.12, lot.z);
      walkZ.receiveShadow = true;
      scene.add(walkX, walkZ);

      const fountain = addShadowMesh(new THREE.Mesh(parkFountainGeo, parkMaterials.water));
      fountain.position.set(lot.x, y + 0.25, lot.z);
      const fRim = new THREE.Mesh(rimGeo, curbMaterial);
      fRim.rotation.x = Math.PI / 2;
      fRim.position.set(lot.x, y + 0.34, lot.z);
      scene.add(fountain, fRim);

      [
        [-pw * 0.35, -pd * 0.31, 'oak'],
        [pw * 0.35, -pd * 0.31, parkIndex % 2 ? 'palm' : 'cypress'],
        [-pw * 0.35, pd * 0.31, parkIndex % 2 ? 'cypress' : 'oak'],
        [pw * 0.35, pd * 0.31, 'oak'],
        [0, -pd * 0.36, 'cypress'],
      ].forEach(([dx, dz, sp], ti) =>
        makeParkTree(lot.x + dx, lot.z + dz, y + 0.16, 0.82 + (ti % 2) * 0.14, parkIndex * 7 + ti, sp)
      );

      // Decorative limestone boulders
      [[-pw * 0.18, pd * 0.18], [pw * 0.22, -pd * 0.16]].forEach(([bx, bz], bi) => {
        const rock = addShadowMesh(new THREE.Mesh(boulderParkGeo, parkMaterials.rock));
        rock.position.set(lot.x + bx, y + 0.22, lot.z + bz);
        rock.scale.set(1.1 + bi * 0.2, 0.65, 0.85);
        rock.rotation.set(0.2, bi * 1.4, 0.1);
        scene.add(rock);
      });

      for (let i = 0; i < 6; i += 1) {
        const shrub = addShadowMesh(new THREE.Mesh(shrubGeo, i % 2 ? parkMaterials.hedge : parkMaterials.blooms[i % parkMaterials.blooms.length]));
        shrub.position.set(lot.x - pw * 0.35 + i * pw * 0.14, y + 0.32, lot.z + pd * 0.41);
        shrub.scale.set(1.08, 0.72, 1.05);
        scene.add(shrub);
      }
    });

  // Civic plaza around Town Hall.
  const civicCenter = toWorld(TOWN_HALL_MAP_POINT.x, TOWN_HALL_MAP_POINT.y);
  const civicPlaza = new THREE.Mesh(unitBox, parkMaterials.grass);
  civicPlaza.scale.set(390 * MAP_SCALE, 0.2, 300 * MAP_SCALE);
  civicPlaza.position.set(civicCenter.x, 0.6, civicCenter.z);
  civicPlaza.receiveShadow = true;
  scene.add(civicPlaza);

  const civicPathA = new THREE.Mesh(unitBox, parkMaterials.path);
  civicPathA.scale.set(390 * MAP_SCALE * 0.88, 0.045, 1.15);
  civicPathA.position.set(civicCenter.x, 0.84, civicCenter.z);
  civicPathA.receiveShadow = true;
  const civicPathB = new THREE.Mesh(unitBox, parkMaterials.path);
  civicPathB.scale.set(1.15, 0.045, 300 * MAP_SCALE * 0.86);
  civicPathB.position.set(civicCenter.x, 0.85, civicCenter.z);
  civicPathB.receiveShadow = true;
  scene.add(civicPathA, civicPathB);

  const civicFountain = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.2, 0.24, 24),
    parkMaterials.water
  );
  civicFountain.position.set(civicCenter.x, 1.0, civicCenter.z);
  const civicRim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.1, 10, 28), curbMaterial);
  civicRim.rotation.x = Math.PI / 2;
  civicRim.position.set(civicCenter.x, 1.12, civicCenter.z);
  scene.add(civicFountain, civicRim);

  [
    [-5.8, -4.2, 'palm'], [-5.8, 4.2, 'palm'], [5.8, -4.2, 'palm'], [5.8, 4.2, 'palm'],
    [-5.8, 0, 'oak'], [5.8, 0, 'oak'], [0, -4.2, 'cypress'], [0, 4.2, 'cypress'],
  ].forEach(([dx, dz, sp], ti) => makeParkTree(civicCenter.x + dx, civicCenter.z + dz, 0.78, 0.96 + (ti % 3) * 0.08, 30 + ti, sp));
  [[-4.1, -1.7], [4.1, 1.7]].forEach(([dx, dz]) => {
    const bench = addShadowMesh(new THREE.Mesh(unitBox, parkMaterials.bench));
    bench.scale.set(1.2, 0.12, 0.34);
    bench.position.set(civicCenter.x + dx, 1.02, civicCenter.z + dz);
    const back = addShadowMesh(new THREE.Mesh(unitBox, parkMaterials.bench));
    back.scale.set(1.2, 0.24, 0.06);
    back.position.set(civicCenter.x + dx, 1.18, civicCenter.z + dz - 0.14);
    scene.add(bench, back);
  });

  // Instanced civic buildings & roofs with PBR textures & shadow casting.
  const buildingIndices = lotCenters
    .filter((lot) => !['park', 'green', 'empty', 'occupied'].includes(lot.type))
    .map((lot) => lot.index);
  const buildings = new THREE.InstancedMesh(
    unitBox,
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures?.facadeMap || null,
      bumpMap: textures?.facadeBump || null,
      bumpScale: 0.06,
      roughness: 0.76,
      metalness: 0.06,
    }),
    buildingIndices.length
  );
  buildings.castShadow = true;
  buildings.receiveShadow = true;
  const roofs = new THREE.InstancedMesh(
    unitBox,
    new THREE.MeshStandardMaterial({
      color: '#c47550',
      map: textures?.roofMap || null,
      bumpMap: textures?.roofBump || null,
      bumpScale: 0.08,
      roughness: 0.84,
    }),
    buildingIndices.length
  );
  roofs.castShadow = true;
  roofs.receiveShadow = true;
  const buildingColors = [];
  const buildingSpecs = [];
  const BUILDING_CLEARANCE = 0.65;
  const footprintExtents = (spec) => {
    const rotation = spec.rotation || 0;
    const cos = Math.abs(Math.cos(rotation));
    const sin = Math.abs(Math.sin(rotation));
    return {
      // Include roof overhangs, balconies, canopies and facade details in the occupied envelope.
      halfX: (cos * (spec.width + 0.9) + sin * (spec.depth + 0.9)) / 2,
      halfZ: (sin * (spec.width + 0.9) + cos * (spec.depth + 0.9)) / 2,
    };
  };
  const hasBuildingClearance = (candidate) => {
    const extents = footprintExtents(candidate);
    return buildingSpecs.every((existing) => {
      const other = footprintExtents(existing);
      const overlapX = Math.abs(candidate.lot.x - existing.lot.x) < extents.halfX + other.halfX + BUILDING_CLEARANCE;
      const overlapZ = Math.abs(candidate.lot.z - existing.lot.z) < extents.halfZ + other.halfZ + BUILDING_CLEARANCE;
      return !(overlapX && overlapZ);
    });
  };

  buildingIndices.forEach((lotId, buildingIndex) => {
    const lot = lotCenters[lotId];
    const seed = lotId * 17 + 11;
    let width =
      lot.type === 'townhall' ? 6.9
      : lot.type === 'tower' ? 4.55
      : lot.type === 'skylineHome' ? 5.15
      : lot.type === 'largeHome' ? 4.65
      : 4.05 + (seed % 3) * 0.22;
    let depth =
      lot.type === 'townhall' ? 7.6
      : lot.type === 'tower' ? 4.55
      : lot.type === 'skylineHome' ? 4.95
      : 4.0 + (seed % 4) * 0.2;
    const height =
      lot.type === 'tower' ? (seed % 2 ? 20 : 16)
      : lot.type === 'skylineHome' ? 14.8 + (seed % 4) * 0.9
      : lot.type === 'largeHome' ? 8.0 + (seed % 3) * 0.65
      : lot.type === 'home' ? 5.2 + (seed % 3) * 0.55
      : lot.type === 'townhall' ? 7.4
      : lot.type === 'factory' ? 5.8
      : lot.type === 'hospital' || lot.type === 'police' || lot.type === 'bank' ? 5.2
      : 3.6 + (seed % 4) * 0.58;

    const isResidential = lot.type === 'home' || lot.type === 'largeHome' || lot.type === 'skylineHome';
    const rotation = isResidential ? 0 : ((seed % 4) * Math.PI) / 2;
    const candidate = { lot, width, depth, rotation };
    // Preserve the lot center; shrink only the footprint if a future city-plan edit violates clearance.
    let fitAttempts = 0;
    while (!hasBuildingClearance(candidate) && fitAttempts < 24) {
      candidate.width *= 0.94;
      candidate.depth *= 0.94;
      fitAttempts += 1;
    }
    width = candidate.width;
    depth = candidate.depth;
    const color = new THREE.Color(BUILDING_TYPE_COLORS[lot.type] || CITY_PALETTE[seed % CITY_PALETTE.length]);
    buildingColors.push(color.clone());
    buildingSpecs.push({ lot, width, depth, height, type: lot.type, seed, rotation, clearance: BUILDING_CLEARANCE });

    dummy.position.set(lot.x, 0.72 + height / 2, lot.z);
    dummy.scale.set(isResidential ? 0 : width, height, depth);
    dummy.rotation.set(0, rotation, 0);
    dummy.updateMatrix();
    buildings.setMatrixAt(buildingIndex, dummy.matrix);
    buildings.setColorAt(buildingIndex, color);

    dummy.position.set(lot.x, 0.72 + height + 0.09, lot.z);
    dummy.scale.set(isResidential ? 0 : width * 1.08, 0.18, depth * 1.08);
    dummy.rotation.set(0, rotation, 0);
    dummy.updateMatrix();
    roofs.setMatrixAt(buildingIndex, dummy.matrix);

    const residentialRoof = ['#b85f43', '#c77a4e', '#9b6650', '#d0a36f', '#6f8278', '#8e7770'];
    const civicRoof = ['#8c7770', '#a58b69', '#6f8278', '#b38b62'];
    const roofColor = isResidential
      ? residentialRoof[(seed + Math.floor(seed / 7)) % residentialRoof.length]
      : civicRoof[seed % civicRoof.length];
    roofs.setColorAt(buildingIndex, new THREE.Color(roofColor));
  });

  // Instanced architectural detail pass.
  const buckets = {
    window: [], windowColor: [], frame: [], sill: [], balconySlab: [],
    resCol: [], canopy: [], solar: [], planter: [], rail: [], post: [],
    band: [], roofGarden: [], pergola: [], door: [], trim: [], roofDetail: [],
    sign: [], signColor: [],
  };
  const dd = new THREE.Object3D();
  const push = (key, px, py, pz, sx, sy, sz, rx = 0) => {
    dd.position.set(px, py, pz);
    dd.scale.set(sx, sy, sz);
    dd.rotation.set(rx, 0, 0);
    dd.updateMatrix();
    buckets[key].push(dd.matrix.clone());
  };
  const glassColors = ['#9bcbd0', '#6fa7b5', '#d8c18d', '#82b8bd'];
  const signMap = {
    police: '#3e77a4', hospital: '#d34d4d', bank: '#d7b14f', townhall: '#b68b51',
    casino: '#b84b87', club: '#76549a', gunshop: '#a84d42', factory: '#8c6b4c',
  };

  buildingSpecs.forEach(({ lot, width, depth, height, type, seed }) => {
    const base = 0.72;
    const floors =
      type === 'tower' ? (seed % 2 ? 12 : 9)
      : type === 'skylineHome' ? 13 + (seed % 4)
      : type === 'casino' ? 5
      : type === 'largeHome' ? 5 + (seed % 2)
      : type === 'home' ? 4 + (seed % 2)
      : type === 'realtor' ? 4
      : type === 'hospital' || type === 'police' || type === 'bank' || type === 'club' || type === 'taxi' ? 3
      : 2;
    const rows = type === 'skylineHome' ? floors : Math.min(floors, 7);
    const cols = type === 'tower' || type === 'skylineHome' ? 3 : 2;
    const floorH = height / rows;
    const glass = new THREE.Color(glassColors[Math.abs(seed) % glassColors.length]);
    const residential = type === 'home' || type === 'largeHome' || type === 'skylineHome';

    if (residential) {
      const balconyCount = type === 'largeHome' || type === 'skylineHome' ? 2 : 1;
      for (let floor = 1; floor < rows; floor += 1) {
        const level = base + floor * floorH;
        push('band', lot.x, level, lot.z, width * 1.04, 0.12, depth * 1.04);
        for (let b = 0; b < balconyCount; b += 1) {
          const bx = lot.x + (balconyCount === 1 ? 0 : b === 0 ? -width * 0.24 : width * 0.24);
          const bw = balconyCount === 1 ? width * 0.54 : width * 0.42;
          const bz = lot.z + depth / 2 + 0.38;
          push('balconySlab', bx, level - 0.1, bz, bw, 0.14, 0.82);
          push('rail', bx, level + 0.34, bz + 0.36, bw, 0.075, 0.075);
          for (const side of [-1, 1]) push('post', bx + side * (bw / 2 - 0.04), level + 0.34, bz + 0.04, 0.07, 0.62, 0.62);
          for (let p = 1; p < 4; p += 1) push('post', bx - bw / 2 + (bw * p) / 4, level + 0.34, bz + 0.36, 0.045, 0.62, 0.045);
        }
      }
      for (const side of [-1, 1]) {
        push('resCol', lot.x + side * width * 0.43, base + height * 0.52, lot.z + depth / 2 + 0.075, 0.16, height * 0.94, 0.18);
        push('planter', lot.x + side * width * 0.38, base + 0.34, lot.z + depth / 2 + 0.24, 0.62, 0.46, 0.42);
        push('roofGarden', lot.x + side * width * 0.32, base + height + 0.22, lot.z - depth * 0.22, 0.48, 0.38, 0.72);
      }
      push('canopy', lot.x, base + 0.18, lot.z + depth / 2 + 0.17, width * 0.72, 0.16, 0.52);
      for (let panel = 0; panel < 2; panel += 1) {
        push('solar', lot.x + (panel ? 0.48 : -0.48), base + height + 0.28, lot.z - depth * 0.24, width * 0.28, 0.075, depth * 0.34, -0.12);
      }
      if (seed % 2 === 0) {
        for (let beam = 0; beam < 3; beam += 1) {
          push('pergola', lot.x - width * 0.28 + beam * width * 0.28, base + height + 0.62, lot.z - depth * 0.2, 0.09, 0.08, depth * 0.55);
        }
      }
    }

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const y = base + floorH * (row + 0.52);
        const frontX = lot.x + (col - (cols - 1) / 2) * (width / (cols + 0.55));
        const frontZ = lot.z + depth / 2 + 0.012;
        const winH = Math.min(0.9, floorH * 0.52);
        const winW = type === 'tower' || type === 'skylineHome' ? 0.68 : 0.64;

        push('window', frontX, y, frontZ, winW, winH, 0.09);
        buckets.windowColor.push(isNight ? new THREE.Color('#fff0c2') : (seed + row + col) % 6 === 0 ? new THREE.Color('#f5d58b') : glass);
        push('frame', frontX, y, frontZ - 0.055, winW + 0.18, winH + 0.16, 0.07);
        push('sill', frontX, y - winH * 0.58, frontZ + 0.075, winW + 0.24, 0.09, 0.22);

        const sideX = lot.x + width / 2 + 0.012;
        const sideZ = lot.z + (col - (cols - 1) / 2) * (depth / (cols + 0.55));
        push('window', sideX, y, sideZ, 0.09, winH, winW);
        buckets.windowColor.push(isNight ? new THREE.Color('#fff0c2') : (seed + row + col + 2) % 7 === 0 ? new THREE.Color('#f5d58b') : glass);
        push('frame', sideX - 0.055, y, sideZ, 0.07, winH + 0.16, winW + 0.18);
        push('sill', sideX + 0.075, y - winH * 0.58, sideZ, 0.22, 0.09, winW + 0.24);
      }
    }

    push('door', lot.x, base + Math.min(0.72, floorH * 0.52), lot.z + depth / 2 + 0.045, 0.78, Math.min(1.55, floorH * 0.78), 0.12);
    push('trim', lot.x, base + 0.08, lot.z + depth / 2 + 0.08, width * 0.82, 0.18, 0.22);

    if (type === 'factory') {
      for (let n = 0; n < 2; n += 1) push('roofDetail', lot.x + (n ? 0.48 : -0.48), base + height + 0.42, lot.z - 0.15, 0.48, 1.25, 0.48);
    } else if (['tower', 'skylineHome', 'casino', 'club', 'bank', 'hospital', 'police', 'townhall'].includes(type)) {
      push('roofDetail', lot.x, base + height + 0.35, lot.z, type === 'tower' ? 0.9 : 0.72, 0.9, type === 'tower' ? 0.9 : 0.72);
    }
    if (signMap[type]) {
      push('sign', lot.x, base + Math.min(1.7, height * 0.35), lot.z + depth / 2 + 0.095, type === 'hospital' ? 1.15 : 1.0, 0.32, 0.12);
      buckets.signColor.push(new THREE.Color(signMap[type]));
    }
  });

  const makeDetails = (material, matrices, colors, cast = false) => {
    if (!matrices.length) return;
    const mesh = new THREE.InstancedMesh(unitBox, material, matrices.length);
    matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      if (colors) mesh.setColorAt(i, colors[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures?.windowMap || null,
    roughness: 0.14,
    metalness: 0.52,
    emissive: isNight ? '#ffbf58' : '#000000',
    emissiveMap: textures?.windowEmissiveMap || null,
    emissiveIntensity: isNight ? 1.25 : 0,
  });
  windowMaterial.name = 'mf-apartment-windows';
  const railMat = new THREE.MeshStandardMaterial({ color: '#dce4df', roughness: 0.3, metalness: 0.52 });

  makeDetails(windowMaterial, buckets.window, buckets.windowColor);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#e4ddce', roughness: 0.78 }), buckets.frame);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#b8ad99', roughness: 0.86 }), buckets.sill);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.8 }), buckets.band, null, true);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#b8a58d', roughness: 0.84 }), buckets.balconySlab, null, true);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#d7c6a9', roughness: 0.8 }), buckets.resCol, null, true);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#8c684b', roughness: 0.74 }), buckets.canopy, null, true);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#557b4b', roughness: 0.96 }), buckets.planter);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#1b3e54', roughness: 0.18, metalness: 0.72 }), buckets.solar);
  makeDetails(railMat, buckets.rail);
  makeDetails(railMat, buckets.post);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#5f9452', roughness: 0.95 }), buckets.roofGarden);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#9b7952', map: textures?.woodMap || null, roughness: 0.74 }), buckets.pergola, null, true);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#594638', roughness: 0.76 }), buckets.door);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#d7c49b', roughness: 0.78 }), buckets.trim);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#7e8c8b', roughness: 0.58, metalness: 0.42 }), buckets.roofDetail, null, true);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0.25 }), buckets.sign, buckets.signColor);

  buildings.instanceMatrix.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
  scene.add(buildings, roofs);

  // Soft AO contact-shadow grounding pads under every building footprint.
  const aoPadMesh = new THREE.InstancedMesh(shadowPlaneGeo, contactShadowMat, buildingSpecs.length);
  const aoDummy = new THREE.Object3D();
  buildingSpecs.forEach(({ lot, width, depth }, i) => {
    aoDummy.position.set(lot.x, 0.735, lot.z);
    aoDummy.rotation.set(-Math.PI / 2, 0, 0);
    aoDummy.scale.set(width * 1.48, depth * 1.48, 1);
    aoDummy.updateMatrix();
    aoPadMesh.setMatrixAt(i, aoDummy.matrix);
  });
  aoPadMesh.instanceMatrix.needsUpdate = true;
  scene.add(aoPadMesh);

  // Extruded residential building silhouettes with PBR facade bump & shadows.
  const residentialMeshes = [];
  const residentialFacadePalette = ['#e6d5b8', '#d4c3aa', '#c9b29a', '#dfd0b2', '#b9cbb8', '#adc2cc', '#d4ba96', '#e8dfd0', '#b2bab2', '#ccbca6', '#acc4c4', '#d8c7b0'];
  const skylinePalette = ['#5f8da3', '#b89f82', '#6f9188', '#7d9ab5', '#b8b0a3', '#52788f', '#b5977d', '#758594', '#a8b5bd'];

  buildingSpecs.forEach(({ lot, width, depth, height, type, seed }, index) => {
    if (type !== 'home' && type !== 'largeHome' && type !== 'skylineHome') return;
    const floors = type === 'skylineHome' ? 10 + (seed % 6) : type === 'largeHome' ? 5 + (seed % 2) : 4 + (seed % 2);
    const floorH = height / floors;
    const profile = new THREE.Shape();
    const left = -width / 2;
    const right = width / 2;
    const setback = width * (type === 'skylineHome' ? 0.12 : type === 'largeHome' ? 0.105 : 0.075);
    const roofStyle = seed % 5;
    const roofLift = roofStyle === 0 ? 0.34 : roofStyle === 1 ? 0.18 : roofStyle === 2 ? 0.42 : 0.12;
    let points;
    if (type === 'skylineHome') {
      const shoulder = height - floorH * (1.15 + (seed % 3) * 0.18);
      const narrow = width * (0.24 + (seed % 3) * 0.035);
      if (roofStyle === 0) points = [[left, 0], [right, 0], [right, shoulder], [right - setback, shoulder], [right - setback, height - floorH * 0.35], [left + setback, height - floorH * 0.35], [left + setback, shoulder], [left, shoulder]];
      else if (roofStyle === 1) points = [[left, 0], [right, 0], [right - setback * 0.35, shoulder], [right - setback * 1.5, height], [left + setback * 1.5, height], [left + setback * 0.35, shoulder]];
      else if (roofStyle === 2) points = [[left, 0], [right, 0], [right, shoulder], [right - setback, shoulder], [right - setback, height - floorH * 0.65], [narrow, height - floorH * 0.65], [narrow, height + roofLift], [-narrow, height + roofLift], [-narrow, height - floorH * 0.65], [left + setback, height - floorH * 0.65], [left + setback, shoulder], [left, shoulder]];
      else if (roofStyle === 3) points = [[left, 0], [right, 0], [right, shoulder], [right - setback * 0.7, shoulder], [right - setback * 0.7, height], [left + setback * 1.7, height], [left + setback * 1.7, height - floorH * 0.45], [left, height - floorH * 0.45]];
      else points = [[left, 0], [right, 0], [right, shoulder], [right - setback, shoulder], [right - setback, height], [left + setback * 0.55, height], [left + setback * 0.55, shoulder], [left, shoulder]];
    } else {
      points = [[left, 0], [right, 0], [right, height - floorH * 0.72], [right - setback, height - floorH * 0.72], [right - setback, height - floorH * 0.18], [right - setback * 1.25, height - floorH * 0.18], [right - setback * 1.25, height]];
      if (roofStyle === 0) points.push([0, height + roofLift], [left + setback * 1.25, height]);
      else if (roofStyle === 1 || roofStyle === 3) points.push([left + setback * 1.25, height], [left + setback * 1.25, height - floorH * 0.18]);
      else if (roofStyle === 2) points.push([left + setback * 1.25, height + roofLift], [left + setback * 1.25, height]);
      else points.push([left + setback * 1.25, height + 0.22], [left + setback * 0.45, height + 0.22], [left + setback * 0.45, height]);
    }
    points.forEach(([px, py], i) => (i === 0 ? profile.moveTo(px, py) : profile.lineTo(px, py)));
    profile.closePath();
    const geometry = new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.045, bevelThickness: 0.045, curveSegments: 2 });
    // Center extrusion around local z=0 so facade, windows, balconies, roofs, and shadows align flush!
    geometry.translate(0, 0, -depth / 2);
    const facadeColor = type === 'skylineHome' ? skylinePalette[seed % skylinePalette.length] : residentialFacadePalette[(seed * 7 + Math.floor(seed / 5)) % residentialFacadePalette.length];
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: facadeColor,
        map: textures?.facadeMap || null,
        bumpMap: textures?.facadeBump || null,
        bumpScale: 0.06,
        roughness: type === 'skylineHome' ? 0.56 : 0.84,
        metalness: type === 'skylineHome' ? 0.22 : 0.02,
      })
    );
    mesh.position.set(lot.x, 0.72, lot.z);
    mesh.rotation.y = 0;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.buildingIndex = index;
    scene.add(mesh);
    residentialMeshes.push(mesh);
  });

  addLandmarkArchitecture(scene, buildingSpecs, isNight, unitBox, textures);

  // Permanent park footprints and lush multi-species park furniture (removed old ball-on-stick trees!).
  const parkLots = [
    ...lotCenters.filter((lot) => lot.isPark),
    ...FIXED_PARK_FOOTPRINTS.map((park, index) => ({
      ...toWorld(park.x, park.y),
      isPark: true,
      index: -1 - index,
      type: 'park',
      radius: park.rx * MAP_SCALE,
    })),
  ];
  const parkPads = new THREE.InstancedMesh(unitBox, parkMaterials.grass, FIXED_PARK_FOOTPRINTS.length);
  parkPads.receiveShadow = true;
  FIXED_PARK_FOOTPRINTS.forEach((park, index) => {
    const p = toWorld(park.x, park.y);
    dummy.position.set(p.x, 0.58, p.z);
    dummy.scale.set(park.rx * 2 * MAP_SCALE, 0.18, park.ry * 2 * MAP_SCALE);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    parkPads.setMatrixAt(index, dummy.matrix);
  });
  parkPads.instanceMatrix.needsUpdate = true;
  scene.add(parkPads);

  // Replace primitive lollipop trees with varied natural oaks, cypress & palms on fixed parks.
  FIXED_PARK_FOOTPRINTS.forEach((park, pIdx) => {
    const p = toWorld(park.x, park.y);
    const r = park.rx * MAP_SCALE;
    [
      [-r * 0.58, -r * 0.52, 'oak'],
      [r * 0.58, -r * 0.48, pIdx % 2 ? 'palm' : 'cypress'],
      [-r * 0.54, r * 0.52, 'cypress'],
      [r * 0.54, r * 0.54, 'oak'],
    ].forEach(([dx, dz, sp], ti) =>
      makeParkTree(p.x + dx, p.z + dz, 0.68, 0.78 + (ti % 2) * 0.14, 100 + pIdx * 9 + ti, sp)
    );
  });

  parkLots.forEach((park, index) => {
    const r = park.radius || 5.2;
    const pathA = new THREE.Mesh(unitBox, parkMaterials.path);
    pathA.scale.set(r * 1.65, 0.035, 0.28);
    pathA.position.set(park.x, 0.7, park.z);
    pathA.receiveShadow = true;
    const pathB = new THREE.Mesh(unitBox, parkMaterials.path);
    pathB.scale.set(0.28, 0.035, r * 1.65);
    pathB.position.set(park.x, 0.705, park.z);
    pathB.receiveShadow = true;
    const basin = addShadowMesh(new THREE.Mesh(basinGeo, parkMaterials.water));
    basin.position.set(park.x, 0.82, park.z);
    const fRim = new THREE.Mesh(rimGeo, curbMaterial);
    fRim.rotation.x = Math.PI / 2;
    fRim.position.set(park.x, 0.9, park.z);
    const jet = new THREE.Mesh(jetGeo, parkMaterials.water);
    jet.position.set(park.x, 1.18, park.z);
    scene.add(pathA, pathB, basin, fRim, jet);

    for (let side = 0; side < 4; side += 1) {
      const angle = (side * Math.PI) / 2 + Math.PI / 4;
      const shrub = addShadowMesh(new THREE.Mesh(shrubGeo, parkMaterials.hedge));
      shrub.position.set(park.x + Math.cos(angle) * r * 0.78, 0.86, park.z + Math.sin(angle) * r * 0.78);
      shrub.scale.set(1.5, 1.0, 1.45);
      scene.add(shrub);
    }
    for (let side = -1; side <= 1; side += 2) {
      const bx = park.x + side * r * 0.68;
      const bz = park.z - r * 0.68;
      const bench = addShadowMesh(new THREE.Mesh(unitBox, parkMaterials.bench));
      bench.scale.set(0.95, 0.1, 0.3);
      bench.position.set(bx, 0.84, bz);
      const back = addShadowMesh(new THREE.Mesh(unitBox, parkMaterials.bench));
      back.scale.set(0.95, 0.22, 0.05);
      back.position.set(bx, 0.98, bz - 0.13);
      for (const ls of [-0.36, 0.36]) {
        const seatLeg = new THREE.Mesh(unitBox, parkMaterials.iron);
        seatLeg.scale.set(0.06, 0.3, 0.26);
        seatLeg.position.set(bx + ls, 0.7, bz);
        scene.add(seatLeg);
      }
      scene.add(bench, back);
    }
    if (index % 3 === 0) {
      const gx = park.x - r * 0.42;
      const gz = park.z + r * 0.34;
      for (let post = 0; post < 4; post += 1) {
        const pillar = addShadowMesh(new THREE.Mesh(unitBox, curbMaterial));
        pillar.scale.set(0.12, 1.38, 0.12);
        pillar.position.set(gx + (post % 2 ? 1 : -1) * 0.72, 1.35, gz + (post < 2 ? 1 : -1) * 0.72);
        scene.add(pillar);
      }
      const roof = addShadowMesh(new THREE.Mesh(gazeboRoofGeo, parkMaterials.gazeboRoof));
      roof.position.set(gx, 2.25, gz);
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);
    }
    for (let bed = 0; bed < 3; bed += 1) {
      const flowerBed = new THREE.Mesh(unitBox, parkMaterials.flowerBed);
      flowerBed.scale.set(0.84, 0.16, 0.5);
      flowerBed.position.set(park.x + (bed - 1) * r * 0.48, 0.76, park.z + r * 0.62);
      flowerBed.receiveShadow = true;
      scene.add(flowerBed);
      for (let flower = 0; flower < 3; flower += 1) {
        const bloom = new THREE.Mesh(bloomGeo, parkMaterials.blooms[(bed + flower) % parkMaterials.blooms.length]);
        bloom.position.set(park.x + (bed - 1) * r * 0.48 + (flower - 1) * 0.2, 0.91, park.z + r * 0.62);
        scene.add(bloom);
      }
    }
    for (let lamp = 0; lamp < 2; lamp += 1) {
      const lx = park.x + (lamp ? 1 : -1) * r * 0.88;
      const lz = park.z - r * 0.2;
      const pole = addShadowMesh(new THREE.Mesh(parkLampPoleGeo, parkMaterials.iron));
      pole.position.set(lx, 1.25, lz);
      const glow = new THREE.Mesh(parkLampGlowGeo, parkMaterials.parkLamp);
      glow.position.set(lx, 2.1, lz);
      scene.add(pole, glow);
    }
  });

  return {
    buildings,
    buildingColors,
    buildingSpecs,
    residentialMeshes,
    townHallAnchor,
    buildingCount: buildingIndices.length,
  };
}
