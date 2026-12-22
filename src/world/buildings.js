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

function addLandmarkArchitecture(scene, specs, isNight, unitBox) {
  const mats = {
    stone: new THREE.MeshStandardMaterial({ color: '#d9c5a5', roughness: 0.86 }),
    trim: new THREE.MeshStandardMaterial({ color: '#f0dfc2', roughness: 0.72 }),
    brick: new THREE.MeshStandardMaterial({ color: '#b86e4e', roughness: 0.9 }),
    blue: new THREE.MeshStandardMaterial({ color: '#315b91', roughness: 0.5, metalness: 0.12 }),
    glass: new THREE.MeshStandardMaterial({ color: '#75bac7', roughness: 0.28, metalness: 0.12 }),
    dark: new THREE.MeshStandardMaterial({ color: '#39434a', roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d7a63d', roughness: 0.38, metalness: 0.55 }),
    green: new THREE.MeshStandardMaterial({ color: '#477d49', roughness: 1 }),
    neon: new THREE.MeshStandardMaterial({
      color: '#a64cff',
      emissive: '#8b32ff',
      emissiveIntensity: isNight ? 3.4 : 0.12,
      roughness: 0.25,
    }),
    neonBlue: new THREE.MeshStandardMaterial({
      color: '#39d7ff',
      emissive: '#16a9ff',
      emissiveIntensity: isNight ? 3.1 : 0.08,
      roughness: 0.24,
    }),
    red: new THREE.MeshStandardMaterial({ color: '#b94d48', roughness: 0.75 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#aaa99d', roughness: 0.95 }),
  };
  mats.neon.name = 'mf-neon-purple';
  mats.neonBlue.name = 'mf-neon-blue';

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

export function addCityDistrict(scene, isNight = false) {
  const { lotCenters, townHallAnchor } = buildLotLayout();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const roadMaterial = new THREE.MeshStandardMaterial({ color: '#343a38', roughness: 0.96 });
  const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: '#b8b6a7', roughness: 1 });
  const lanePaint = new THREE.MeshStandardMaterial({ color: '#e8d9a8', roughness: 0.9 });
  const curbMaterial = new THREE.MeshStandardMaterial({ color: '#ded8c5', roughness: 1 });

  // Build visible streets directly (removed redundant clone layer).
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
    streetGroup.add(mesh);
  };

  const { x1: rx1, x2: rx2, y1: ry1, y2: ry2 } = ROAD_BOUNDS;
  const drawStreet = (x1, y1, x2, y2) => {
    addRoad(x1, y1, x2, y2, ROAD_WIDTH + 0.42, sidewalkMaterial, 0.78, 0.16);
    addRoad(x1, y1, x2, y2, ROAD_WIDTH, roadMaterial, 0.91, 0.18);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const nx = (-dy / len) * ROAD_WIDTH * 0.43;
    const ny = (dx / len) * ROAD_WIDTH * 0.43;
    addRoad(x1 + nx, y1 + ny, x2 + nx, y2 + ny, 0.045, curbMaterial, 0.99, 0.045);
    addRoad(x1 - nx, y1 - ny, x2 - nx, y2 - ny, 0.045, curbMaterial, 0.88, 0.045);
    const steps = Math.max(1, Math.floor(len / 150));
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      const t2 = Math.min(1, t + 62 / len);
      addRoad(x1 + dx * t, y1 + dy * t, x1 + dx * t2, y1 + dy * t2, 0.055, lanePaint, 1.005, 0.025);
    }
  };
  HORIZONTAL_ROADS.forEach((y) => drawStreet(rx1, y, rx2, y));
  VERTICAL_ROADS.forEach((x) => drawStreet(x, ry1, x, ry2));
  drawStreet(rx1, ry1, rx2, ry1);
  drawStreet(rx2, ry1, rx2, ry2);
  drawStreet(rx2, ry2, rx1, ry2);
  drawStreet(rx1, ry2, rx1, ry1);
  scene.add(streetGroup);

  // Instanced street lamps.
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
    color: isNight ? '#fff0bd' : '#e6d7ae',
    emissive: isNight ? '#ffd36a' : '#6d6249',
    emissiveIntensity: isNight ? 3.2 : 0.16,
    roughness: 0.28,
  });
  lampGlowMaterial.name = 'mf-street-lamp';
  const lampPoolMaterial = new THREE.MeshBasicMaterial({
    color: '#ffd98a',
    transparent: true,
    opacity: isNight ? 0.28 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  lampPoolMaterial.name = 'mf-street-light-pool';

  const lampPoleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.09, 3.8, 7), new THREE.MeshStandardMaterial({ color: '#66736f', roughness: 0.72, metalness: 0.35 }), lampLocations.length);
  const lampArmMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.075, 0.09), new THREE.MeshStandardMaterial({ color: '#89918a', roughness: 0.65, metalness: 0.38 }), lampLocations.length);
  const lampHeadMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.16, 0.38), lampGlowMaterial, lampLocations.length);
  const lampPoolMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1.35, 16), lampPoolMaterial, lampLocations.length);
  const dummy = new THREE.Object3D();

  lampLocations.forEach((lamp, i) => {
    dummy.position.set(lamp.x, 2.82, lamp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoleMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lamp.x, 4.68, lamp.z);
    dummy.rotation.set(0, lamp.angle, 0);
    dummy.updateMatrix();
    lampArmMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lamp.x, 4.61, lamp.z);
    dummy.updateMatrix();
    lampHeadMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lamp.x, 1.025, lamp.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampPoolMesh.setMatrixAt(i, dummy.matrix);
  });
  lampPoleMesh.instanceMatrix.needsUpdate = true;
  lampArmMesh.instanceMatrix.needsUpdate = true;
  lampHeadMesh.instanceMatrix.needsUpdate = true;
  lampPoolMesh.instanceMatrix.needsUpdate = true;
  scene.add(lampPoleMesh, lampArmMesh, lampHeadMesh, lampPoolMesh);

  // Landscaped parks and civic plaza with shared geometries/materials.
  const parkMaterials = {
    grass: new THREE.MeshStandardMaterial({ color: '#4f8a4d', roughness: 1 }),
    path: new THREE.MeshStandardMaterial({ color: '#d8cfb9', roughness: 1 }),
    hedge: new THREE.MeshStandardMaterial({ color: '#2f6d3b', roughness: 1 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#76543a', roughness: 1 }),
    branch: new THREE.MeshStandardMaterial({ color: '#60452f', roughness: 1 }),
    leaves: ['#285f35', '#347641', '#438b43', '#5b9c4a', '#79ad54'].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.96 })
    ),
    flower: new THREE.MeshStandardMaterial({ color: '#e6a5bd', roughness: 0.8 }),
    water: new THREE.MeshStandardMaterial({ color: '#62b9cf', roughness: 0.22, metalness: 0.1 }),
    bench: new THREE.MeshStandardMaterial({ color: '#79543a', roughness: 0.9 }),
    gazeboRoof: new THREE.MeshStandardMaterial({ color: '#9b6946', roughness: 0.9 }),
    flowerBed: new THREE.MeshStandardMaterial({ color: '#557b45', roughness: 1 }),
    blooms: ['#e58b9b', '#f0c45e', '#d7a4d8'].map((color) => new THREE.MeshStandardMaterial({ color })),
    parkLamp: new THREE.MeshStandardMaterial({
      color: isNight ? '#fff0b0' : '#b0a77e',
      emissive: isNight ? '#ffd36a' : '#000000',
      emissiveIntensity: isNight ? 1.8 : 0,
    }),
  };
  parkMaterials.parkLamp.name = 'mf-park-lamp';

  const treeTrunkGeo = new THREE.CylinderGeometry(0.075, 0.14, 1.35, 7);
  const treeBranchGeo = new THREE.CylinderGeometry(0.025, 0.065, 1, 6);
  const treeLeafGeo = new THREE.IcosahedronGeometry(0.34, 1);
  const shrubGeo = new THREE.IcosahedronGeometry(0.22, 1);
  const bloomGeo = new THREE.IcosahedronGeometry(0.13, 0);
  const parkLampPoleGeo = new THREE.CylinderGeometry(0.045, 0.07, 1.55, 7);
  const parkLampGlowGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const gazeboRoofGeo = new THREE.ConeGeometry(1.25, 0.62, 4);
  const basinGeo = new THREE.CylinderGeometry(0.48, 0.58, 0.16, 12);
  const jetGeo = new THREE.CylinderGeometry(0.07, 0.11, 0.62, 8);
  const parkFountainGeo = new THREE.CylinderGeometry(0.58, 0.68, 0.18, 18);

  const upVec = new THREE.Vector3(0, 1, 0);
  const makeParkTree = (x, z, groundY, size = 1, seed = 0) => {
    const tree = new THREE.Group();
    tree.position.set(x, groundY, z);
    tree.scale.setScalar(size);
    const trunk = new THREE.Mesh(treeTrunkGeo, parkMaterials.trunk);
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
      const branch = new THREE.Mesh(treeBranchGeo, parkMaterials.branch);
      branch.position.copy(start).add(end).multiplyScalar(0.5);
      branch.scale.set(1, dir.length(), 1);
      branch.quaternion.setFromUnitVectors(upVec, dir.normalize());
      tree.add(branch);
    });
    const clusters = [
      [-0.48, 1.3, -0.12, 0.92], [0.45, 1.4, 0.1, 0.96], [-0.2, 1.66, 0.38, 0.88],
      [0.22, 1.78, -0.35, 0.92], [0.02, 2.02, 0.06, 0.94], [-0.66, 1.62, 0.22, 0.72],
      [0.66, 1.72, -0.18, 0.76], [-0.34, 2.02, -0.32, 0.7], [0.38, 2.12, 0.3, 0.72],
      [-0.04, 1.34, 0.54, 0.7], [0.05, 1.55, -0.58, 0.72], [-0.28, 2.3, 0.04, 0.66],
      [0.3, 2.34, -0.08, 0.66], [-0.72, 1.94, -0.18, 0.62], [0.72, 1.98, 0.18, 0.64],
    ];
    clusters.forEach(([cx, cy, cz, r], ci) => {
      const leaf = new THREE.Mesh(treeLeafGeo, parkMaterials.leaves[(seed + ci) % parkMaterials.leaves.length]);
      leaf.position.set(cx, cy, cz);
      leaf.scale.set(r * (0.88 + (ci % 4) * 0.045), r * 0.88, r * (0.9 + (ci % 3) * 0.05));
      leaf.rotation.set(cx * 0.45, cz * 0.4, cy * 0.08);
      tree.add(leaf);
    });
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
      scene.add(garden);

      const walkX = new THREE.Mesh(unitBox, parkMaterials.path);
      walkX.scale.set(pw * 0.82, 0.055, 0.62);
      walkX.position.set(lot.x, y + 0.11, lot.z);
      const walkZ = new THREE.Mesh(unitBox, parkMaterials.path);
      walkZ.scale.set(0.62, 0.06, pd * 0.82);
      walkZ.position.set(lot.x, y + 0.12, lot.z);
      scene.add(walkX, walkZ);

      const fountain = new THREE.Mesh(parkFountainGeo, parkMaterials.water);
      fountain.position.set(lot.x, y + 0.25, lot.z);
      scene.add(fountain);

      [[-pw * 0.34, -pd * 0.3], [pw * 0.34, -pd * 0.3], [-pw * 0.34, pd * 0.3], [pw * 0.34, pd * 0.3]].forEach(
        ([dx, dz], ti) => makeParkTree(lot.x + dx, lot.z + dz, y + 0.16, 0.78 + (ti % 2) * 0.12, parkIndex * 5 + ti)
      );
      for (let i = 0; i < 6; i += 1) {
        const shrub = new THREE.Mesh(shrubGeo, i % 2 ? parkMaterials.hedge : parkMaterials.flower);
        shrub.position.set(lot.x - pw * 0.35 + i * pw * 0.14, y + 0.34, lot.z + pd * 0.4);
        shrub.scale.set(1, 0.7, 1);
        scene.add(shrub);
      }
    });

  // Civic plaza around Town Hall.
  const civicCenter = toWorld(TOWN_HALL_MAP_POINT.x, TOWN_HALL_MAP_POINT.y);
  const civicPlaza = new THREE.Mesh(unitBox, new THREE.MeshStandardMaterial({ color: '#527d4e', roughness: 1 }));
  civicPlaza.scale.set(390 * MAP_SCALE, 0.2, 300 * MAP_SCALE);
  civicPlaza.position.set(civicCenter.x, 0.6, civicCenter.z);
  scene.add(civicPlaza);

  const civicPathA = new THREE.Mesh(unitBox, parkMaterials.path);
  civicPathA.scale.set(390 * MAP_SCALE * 0.88, 0.045, 1.05);
  civicPathA.position.set(civicCenter.x, 0.84, civicCenter.z);
  const civicPathB = new THREE.Mesh(unitBox, parkMaterials.path);
  civicPathB.scale.set(1.05, 0.045, 300 * MAP_SCALE * 0.86);
  civicPathB.position.set(civicCenter.x, 0.85, civicCenter.z);
  scene.add(civicPathA, civicPathB);

  const civicFountain = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.2, 0.24, 20),
    new THREE.MeshStandardMaterial({ color: '#76b9c5', roughness: 0.25, metalness: 0.12 })
  );
  civicFountain.position.set(civicCenter.x, 1.0, civicCenter.z);
  scene.add(civicFountain);

  [[-5.8, -4.2], [-5.8, 4.2], [5.8, -4.2], [5.8, 4.2], [-5.8, 0], [5.8, 0], [0, -4.2], [0, 4.2]].forEach(
    ([dx, dz], ti) => makeParkTree(civicCenter.x + dx, civicCenter.z + dz, 0.78, 0.96 + (ti % 3) * 0.08, 30 + ti)
  );
  [[-4.1, -1.7], [4.1, 1.7]].forEach(([dx, dz]) => {
    const bench = new THREE.Mesh(unitBox, parkMaterials.bench);
    bench.scale.set(1.15, 0.13, 0.34);
    bench.position.set(civicCenter.x + dx, 1.02, civicCenter.z + dz);
    scene.add(bench);
  });

  // Instanced civic buildings & roofs.
  const buildingIndices = lotCenters
    .filter((lot) => !['park', 'green', 'empty', 'occupied'].includes(lot.type))
    .map((lot) => lot.index);
  const buildings = new THREE.InstancedMesh(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84, metalness: 0.02 }),
    buildingIndices.length
  );
  const roofs = new THREE.InstancedMesh(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#b66b4b', roughness: 0.88 }),
    buildingIndices.length
  );
  const buildingColors = [];
  const buildingSpecs = [];

  buildingIndices.forEach((lotId, buildingIndex) => {
    const lot = lotCenters[lotId];
    const seed = lotId * 17 + 11;
    const width =
      lot.type === 'townhall' ? 6.9
      : lot.type === 'tower' ? 4.55
      : lot.type === 'skylineHome' ? 5.15
      : lot.type === 'largeHome' ? 4.65
      : 4.05 + (seed % 3) * 0.22;
    const depth =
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

    const color = new THREE.Color(BUILDING_TYPE_COLORS[lot.type] || CITY_PALETTE[seed % CITY_PALETTE.length]);
    buildingColors.push(color.clone());
    buildingSpecs.push({ lot, width, depth, height, type: lot.type, seed });
    const isResidential = lot.type === 'home' || lot.type === 'largeHome' || lot.type === 'skylineHome';

    dummy.position.set(lot.x, 0.72 + height / 2, lot.z);
    dummy.scale.set(isResidential ? 0 : width, height, depth);
    dummy.rotation.set(0, ((seed % 4) * Math.PI) / 2, 0);
    dummy.updateMatrix();
    buildings.setMatrixAt(buildingIndex, dummy.matrix);
    buildings.setColorAt(buildingIndex, color);

    dummy.position.set(lot.x, 0.72 + height + 0.09, lot.z);
    dummy.scale.set(isResidential ? 0 : width * 1.08, 0.18, depth * 1.08);
    dummy.rotation.set(0, 0, 0);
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

  const makeDetails = (material, matrices, colors) => {
    if (!matrices.length) return;
    const mesh = new THREE.InstancedMesh(unitBox, material, matrices.length);
    matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      if (colors) mesh.setColorAt(i, colors[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
  };

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.3,
    metalness: 0.08,
    emissive: isNight ? '#ffbf58' : '#000000',
    emissiveIntensity: isNight ? 0.95 : 0,
  });
  windowMaterial.name = 'mf-apartment-windows';
  const railMat = new THREE.MeshStandardMaterial({ color: '#dce4df', roughness: 0.36, metalness: 0.18 });

  makeDetails(windowMaterial, buckets.window, buckets.windowColor);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#e4ddce', roughness: 0.82 }), buckets.frame);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#b8ad99', roughness: 0.88 }), buckets.sill);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.82 }), buckets.band);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#b8a58d', roughness: 0.88 }), buckets.balconySlab);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#d7c6a9', roughness: 0.82 }), buckets.resCol);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#8c684b', roughness: 0.78 }), buckets.canopy);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#557b4b', roughness: 1 }), buckets.planter);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#294b59', roughness: 0.35, metalness: 0.25 }), buckets.solar);
  makeDetails(railMat, buckets.rail);
  makeDetails(railMat, buckets.post);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#6e9860', roughness: 1 }), buckets.roofGarden);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#9b7952', roughness: 0.7 }), buckets.pergola);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#594638', roughness: 0.8 }), buckets.door);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#d7c49b', roughness: 0.8 }), buckets.trim);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#8a9890', roughness: 0.75 }), buckets.roofDetail);
  makeDetails(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.12 }), buckets.sign, buckets.signColor);

  buildings.instanceMatrix.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
  scene.add(buildings, roofs);

  // Extruded residential building silhouettes.
  const residentialMeshes = [];
  const residentialFacadePalette = ['#d8d0bd', '#c7c1b2', '#b9b7a9', '#d5c7aa', '#b7c3b4', '#aebdc0', '#c9b9a1', '#ded8ca', '#a9b0aa', '#c3b9a9', '#b5c5c2', '#cfc4b4'];
  const skylinePalette = ['#7f9eaa', '#b7a58d', '#879d91', '#9cabb8', '#c0b9ad', '#718b9b', '#b6a08b', '#8b929b', '#c4c0b5'];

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
    const facadeColor = type === 'skylineHome' ? skylinePalette[seed % skylinePalette.length] : residentialFacadePalette[(seed * 7 + Math.floor(seed / 5)) % residentialFacadePalette.length];
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: facadeColor, roughness: 0.9, metalness: 0.005 }));
    mesh.position.set(lot.x, 0.72, lot.z - depth / 2);
    mesh.rotation.y = ((seed % 4) * Math.PI) / 2;
    mesh.userData.buildingIndex = index;
    scene.add(mesh);
    residentialMeshes.push(mesh);
  });

  addLandmarkArchitecture(scene, buildingSpecs, isNight, unitBox);

  // Permanent park footprints and furniture with shared geometries/materials.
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
  const parkPads = new THREE.InstancedMesh(unitBox, new THREE.MeshStandardMaterial({ color: '#567f52', roughness: 1 }), FIXED_PARK_FOOTPRINTS.length);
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

  const treeTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 6), new THREE.MeshStandardMaterial({ color: '#76553a' }), Math.max(1, parkLots.length * 2));
  const treeCanopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.72, 1), new THREE.MeshStandardMaterial({ color: '#477a4a', roughness: 1 }), Math.max(1, parkLots.length * 2));
  let treeIndex = 0;
  parkLots.forEach((lot) => {
    for (let i = 0; i < 2; i += 1) {
      const tx = lot.x + (i ? 1 : -1);
      const tz = lot.z + (i ? -0.8 : 0.8);
      dummy.position.set(tx, 1.1, tz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      treeTrunk.setMatrixAt(treeIndex, dummy.matrix);
      dummy.position.set(tx, 1.9, tz);
      dummy.scale.set(1, 1.15, 1);
      dummy.updateMatrix();
      treeCanopy.setMatrixAt(treeIndex, dummy.matrix);
      treeCanopy.setColorAt(treeIndex, new THREE.Color(i ? '#5d9650' : '#3f7546'));
      treeIndex += 1;
    }
  });
  treeTrunk.count = treeIndex;
  treeCanopy.count = treeIndex;
  treeTrunk.instanceMatrix.needsUpdate = true;
  treeCanopy.instanceMatrix.needsUpdate = true;
  if (treeCanopy.instanceColor) treeCanopy.instanceColor.needsUpdate = true;
  scene.add(treeTrunk, treeCanopy);

  parkLots.forEach((park, index) => {
    const r = park.radius || 5.2;
    const pathA = new THREE.Mesh(unitBox, parkMaterials.path);
    pathA.scale.set(r * 1.65, 0.035, 0.22);
    pathA.position.set(park.x, 0.7, park.z);
    const pathB = new THREE.Mesh(unitBox, parkMaterials.path);
    pathB.scale.set(0.22, 0.035, r * 1.65);
    pathB.position.set(park.x, 0.705, park.z);
    const basin = new THREE.Mesh(basinGeo, parkMaterials.water);
    basin.position.set(park.x, 0.82, park.z);
    const jet = new THREE.Mesh(jetGeo, parkMaterials.water);
    jet.position.set(park.x, 1.15, park.z);
    scene.add(pathA, pathB, basin, jet);

    for (let side = 0; side < 4; side += 1) {
      const angle = (side * Math.PI) / 2 + Math.PI / 4;
      const shrub = new THREE.Mesh(shrubGeo, parkMaterials.hedge);
      shrub.position.set(park.x + Math.cos(angle) * r * 0.78, 0.9, park.z + Math.sin(angle) * r * 0.78);
      shrub.scale.set(1.55, 1.08, 1.55);
      scene.add(shrub);
    }
    for (let side = -1; side <= 1; side += 2) {
      const bench = new THREE.Mesh(unitBox, parkMaterials.bench);
      bench.scale.set(0.9, 0.12, 0.28);
      bench.position.set(park.x + side * r * 0.72, 0.83, park.z - r * 0.72);
      const seatLeg = new THREE.Mesh(unitBox, parkMaterials.bench);
      seatLeg.scale.set(0.08, 0.34, 0.08);
      seatLeg.position.set(park.x + side * r * 0.72, 0.63, park.z - r * 0.72);
      scene.add(bench, seatLeg);
    }
    if (index % 3 === 0) {
      const gx = park.x - r * 0.42;
      const gz = park.z + r * 0.34;
      for (let post = 0; post < 4; post += 1) {
        const pillar = new THREE.Mesh(unitBox, curbMaterial);
        pillar.scale.set(0.12, 1.35, 0.12);
        pillar.position.set(gx + (post % 2 ? 1 : -1) * 0.72, 1.35, gz + (post < 2 ? 1 : -1) * 0.72);
        scene.add(pillar);
      }
      const roof = new THREE.Mesh(gazeboRoofGeo, parkMaterials.gazeboRoof);
      roof.position.set(gx, 2.2, gz);
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);
    }
    for (let bed = 0; bed < 3; bed += 1) {
      const flowerBed = new THREE.Mesh(unitBox, parkMaterials.flowerBed);
      flowerBed.scale.set(0.8, 0.18, 0.48);
      flowerBed.position.set(park.x + (bed - 1) * r * 0.48, 0.78, park.z + r * 0.62);
      scene.add(flowerBed);
      for (let flower = 0; flower < 3; flower += 1) {
        const bloom = new THREE.Mesh(bloomGeo, parkMaterials.blooms[flower]);
        bloom.position.set(park.x + (bed - 1) * r * 0.48 + (flower - 1) * 0.18, 0.94, park.z + r * 0.62);
        scene.add(bloom);
      }
    }
    for (let lamp = 0; lamp < 2; lamp += 1) {
      const lx = park.x + (lamp ? 1 : -1) * r * 0.88;
      const lz = park.z - r * 0.2;
      const pole = new THREE.Mesh(parkLampPoleGeo, roadMaterial);
      pole.position.set(lx, 1.25, lz);
      const glow = new THREE.Mesh(parkLampGlowGeo, parkMaterials.parkLamp);
      glow.position.set(lx, 2.08, lz);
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
