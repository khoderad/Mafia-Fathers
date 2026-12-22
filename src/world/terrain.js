import * as THREE from 'three';
import { MAP_SCALE, TOWN_HALL_MAP_POINT } from './cityPlan.js';

const ISLAND_PATH = [
  [470,105],[650,55,820,105],[1010,50,1190,95],[1380,45,1570,100],
  [1770,55,1940,120],[2290,170,2440,470],[2500,650,2450,850],
  [2510,1040,2455,1240],[2510,1450,2450,1660],[2500,1880,2440,2070],
  [2500,2320,2350,2580],[2240,2800,1980,2920],[1780,3020,1570,2990],
  [1350,3080,1160,3015],[950,3090,770,3015],[500,3060,290,2860],
  [95,2670,145,2420],[80,2200,140,1990],[80,1780,140,1570],
  [75,1360,135,1150],[70,920,150,710],[120,420,300,230],[380,145,470,105],
];

function createGrassTexture() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let gy = 0; gy < size; gy += 1) {
    for (let gx = 0; gx < size; gx += 1) {
      const i = (gy * size + gx) * 4;
      const noise =
        Math.sin(gx * 1.71 + gy * 0.83) * 5 +
        Math.sin(gx * 0.37 - gy * 1.19) * 4 +
        Math.sin((gx + gy) * 2.43) * 3;
      const blade = (gx * 13 + gy * 7) % 17 < 3 ? 7 : 0;
      pixels[i] = Math.max(0, Math.min(255, 104 + noise + blade));
      pixels[i + 1] = Math.max(0, Math.min(255, 137 + noise * 1.25 + blade));
      pixels[i + 2] = Math.max(0, Math.min(255, 77 + noise * 0.7));
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.24, 0.24);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function addIslandAndOcean(scene) {
  const oceanMaterial = new THREE.MeshStandardMaterial({
    color: '#397b8b',
    roughness: 0.78,
    metalness: 0.08,
    emissive: '#000000',
    emissiveIntensity: 0,
  });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), oceanMaterial);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -2.35;
  scene.add(ocean);

  const mapPoint = (x, y) =>
    new THREE.Vector2((1350 - y) * MAP_SCALE, (x - 1300) * MAP_SCALE);
  const islandPoints = [mapPoint(470, 105)];
  let current = [470, 105];
  for (let i = 1; i < ISLAND_PATH.length; i += 1) {
    const seg = ISLAND_PATH[i];
    const control = [seg[0], seg[1]];
    const end = [seg[2], seg[3]];
    for (let step = 1; step <= 12; step += 1) {
      const t = step / 12;
      const mt = 1 - t;
      islandPoints.push(
        mapPoint(
          mt * mt * current[0] + 2 * mt * t * control[0] + t * t * end[0],
          mt * mt * current[1] + 2 * mt * t * control[1] + t * t * end[1]
        )
      );
    }
    current = end;
  }

  const islandCenter = islandPoints
    .reduce((sum, p) => sum.add(p), new THREE.Vector2())
    .multiplyScalar(1 / islandPoints.length);

  const organicShorePoints = islandPoints.map((point) => {
    const dx = point.x - islandCenter.x;
    const dz = point.y - islandCenter.y;
    const angle = Math.atan2(dz, dx);
    const radius = Math.hypot(dx, dz);
    const ripple =
      0.34 * Math.sin(angle * 7 + 0.6) +
      0.2 * Math.sin(angle * 13 - 1.1) +
      0.1 * Math.sin(angle * 21 + 0.4);
    return new THREE.Vector2(
      islandCenter.x + Math.cos(angle) * (radius + ripple),
      islandCenter.y + Math.sin(angle) * (radius + ripple)
    );
  });

  const shorelineCurve = new THREE.CatmullRomCurve3(
    organicShorePoints.map((p) => new THREE.Vector3(p.x, 0, p.y)),
    true,
    'catmullrom',
    0.18
  );
  const smoothShore = shorelineCurve
    .getPoints(Math.max(240, organicShorePoints.length * 3))
    .map((p) => new THREE.Vector2(p.x, p.z));

  const islandShape = new THREE.Shape(smoothShore);
  const beachGeometry = new THREE.ExtrudeGeometry(islandShape, {
    depth: 1.55,
    bevelEnabled: false,
    curveSegments: 12,
  });
  beachGeometry.rotateX(-Math.PI / 2);
  const beach = new THREE.Mesh(
    beachGeometry,
    new THREE.MeshStandardMaterial({ color: '#cbb58a', roughness: 1 })
  );
  beach.position.y = -1.7;
  beach.receiveShadow = true;
  scene.add(beach);

  const innerIslandPoints = smoothShore.map((point) => {
    const dx = point.x - islandCenter.x;
    const dz = point.y - islandCenter.y;
    const radius = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    const inset =
      1.35 + 0.22 * Math.sin(angle * 9 + 0.8) + 0.12 * Math.sin(angle * 17);
    return new THREE.Vector2(
      islandCenter.x + Math.cos(angle) * (radius - inset),
      islandCenter.y + Math.sin(angle) * (radius - inset)
    );
  });
  const landGeometry = new THREE.ExtrudeGeometry(
    new THREE.Shape(innerIslandPoints),
    { depth: 1.2, bevelEnabled: false, curveSegments: 12 }
  );
  landGeometry.rotateX(-Math.PI / 2);

  const grassTexture = createGrassTexture();
  const landMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    color: '#ffffff',
    roughness: 1,
  });
  const land = new THREE.Mesh(landGeometry, landMaterial);
  land.position.y = -1.15;
  land.receiveShadow = true;
  scene.add(land);

  // Town Hall waterfront sandy cove.
  const townHallWorld = {
    x: (1350 - TOWN_HALL_MAP_POINT.y) * MAP_SCALE,
    z: (TOWN_HALL_MAP_POINT.x - 1300) * MAP_SCALE,
  };
  let coveIndex = 0;
  let coveDistance = Infinity;
  smoothShore.forEach((point, index) => {
    const d = point.distanceTo(new THREE.Vector2(townHallWorld.x, townHallWorld.z));
    if (d < coveDistance) {
      coveDistance = d;
      coveIndex = index;
    }
  });

  const coveHalfSamples = Math.floor(smoothShore.length / 8);
  const coveBoundary = [];
  const coveNormals = [];
  const covePositions = [];
  const coveIndices = [];
  const crossShoreRows = 6;
  const beachReach = 13.8;
  const beachY = [-0.025, -0.035, -0.12, -0.42, -1.25, -2.62];

  for (let i = 0; i <= coveHalfSamples * 2; i += 1) {
    const offset = i - coveHalfSamples;
    const p =
      smoothShore[(coveIndex + offset + smoothShore.length) % smoothShore.length];
    const dx = p.x - islandCenter.x;
    const dz = p.y - islandCenter.y;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    const along = i / (coveHalfSamples * 2);
    const endFade = THREE.MathUtils.smoothstep(Math.min(along, 1 - along), 0, 0.14);
    coveBoundary.push(p);
    coveNormals.push({ nx, nz, along });
    const irregular = 0.48 * Math.sin(offset * 0.17) + 0.24 * Math.sin(offset * 0.39);
    for (let row = 0; row < crossShoreRows; row += 1) {
      const t = row / (crossShoreRows - 1);
      const distance = (beachReach + irregular) * endFade * t;
      const endSink = (1 - endFade) * 2.58;
      covePositions.push(p.x + nx * distance, beachY[row] - endSink, p.y + nz * distance);
    }
  }
  for (let i = 0; i < coveHalfSamples * 2; i += 1) {
    for (let row = 0; row < crossShoreRows - 1; row += 1) {
      const a = i * crossShoreRows + row;
      const b = a + crossShoreRows;
      coveIndices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const coveSandGeometry = new THREE.BufferGeometry();
  coveSandGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(covePositions, 3)
  );
  coveSandGeometry.setIndex(coveIndices);
  coveSandGeometry.computeVertexNormals();
  const coveSand = new THREE.Mesh(
    coveSandGeometry,
    new THREE.MeshStandardMaterial({
      color: '#e4c995',
      roughness: 1,
      side: THREE.DoubleSide,
    })
  );
  coveSand.receiveShadow = true;
  scene.add(coveSand);

  // Soft shore foam bands: flat upward normals avoid per-frame computeVertexNormals().
  const waveBands = [
    { start: 10.8, width: 0.72, speed: 0.34, phase: 0.0, opacity: 0.44, color: '#d9efdf' },
    { start: 8.2, width: 0.52, speed: 0.29, phase: 1.9, opacity: 0.58, color: '#eaf4e8' },
    { start: 5.7, width: 0.34, speed: 0.24, phase: 3.7, opacity: 0.68, color: '#f5f2df' },
  ].map((band) => {
    const vertCount = coveBoundary.length * 2;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    for (let v = 0; v < vertCount; v += 1) normals[v * 3 + 1] = 1;
    const indices = [];
    for (let i = 0; i < coveBoundary.length - 1; i += 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      color: band.color,
      transparent: true,
      opacity: band.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = 0.025;
    scene.add(mesh);
    return { ...band, mesh, positions };
  });

  const updateShoreWaves = (time) => {
    for (let bandIndex = 0; bandIndex < waveBands.length; bandIndex += 1) {
      const band = waveBands[bandIndex];
      const travel = (time * band.speed + band.phase) % 7.2;
      const centerOffset = 11.2 - travel;
      const positions = band.positions;
      for (let i = 0; i < coveBoundary.length; i += 1) {
        const p = coveBoundary[i];
        const { nx, nz, along } = coveNormals[i];
        const broken =
          Math.sin(along * 19 + time * 0.48 + band.phase) * 0.22 +
          Math.sin(along * 37 - time * 0.31 + band.phase) * 0.1;
        const drift = 0.18 * Math.sin(along * 10 + time * 0.22 + bandIndex);
        const center = centerOffset + broken + drift;
        const half =
          band.width * (0.68 + 0.32 * Math.sin(along * 23 + time * 0.35 + band.phase));
        const left = i * 6;
        const right = left + 3;
        positions[left] = p.x + nx * (center - half);
        positions[left + 1] = 0;
        positions[left + 2] = p.y + nz * (center - half);
        positions[right] = p.x + nx * (center + half);
        positions[right + 1] = 0;
        positions[right + 2] = p.y + nz * (center + half);
      }
      band.mesh.geometry.attributes.position.needsUpdate = true;
    }
  };

  return {
    oceanMaterial,
    landMaterial,
    grassTexture,
    innerIslandPoints,
    islandCenter,
    updateShoreWaves,
  };
}
