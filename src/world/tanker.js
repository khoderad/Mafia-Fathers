import * as THREE from 'three';

export function addOilTanker(scene, isNight = false) {
  // Procedural oil tanker; local +Z is stern, pointed bow faces -Z.
  const ship = new THREE.Group();
  ship.name = 'oil-tanker';

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  const unitSphere = new THREE.SphereGeometry(1, 10, 8);

  const hullRed = new THREE.MeshStandardMaterial({ color: '#762c2b', roughness: 0.82, metalness: 0.12 });
  const hullBlack = new THREE.MeshStandardMaterial({ color: '#101820', roughness: 0.58, metalness: 0.18 });
  const deckMat = new THREE.MeshStandardMaterial({ color: '#7d8587', roughness: 0.88, metalness: 0.12 });
  const deckLight = new THREE.MeshStandardMaterial({ color: '#aab0ad', roughness: 0.8, metalness: 0.08 });
  const white = new THREE.MeshStandardMaterial({ color: '#e8e8df', roughness: 0.78 });
  const whiteShade = new THREE.MeshStandardMaterial({ color: '#c9d0ce', roughness: 0.82 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#233d4a',
    roughness: 0.28,
    metalness: 0.12,
    emissive: isNight ? '#6da4b8' : '#07131a',
    emissiveIntensity: isNight ? 0.65 : 0.04,
  });
  windowMat.name = 'mf-ship-windows';
  const yellow = new THREE.MeshStandardMaterial({ color: '#e5b72d', roughness: 0.48, metalness: 0.24 });
  const blue = new THREE.MeshStandardMaterial({ color: '#214d79', roughness: 0.52, metalness: 0.2 });
  const red = new THREE.MeshStandardMaterial({ color: '#bd392f', roughness: 0.62 });
  const dark = new THREE.MeshStandardMaterial({ color: '#333b3d', roughness: 0.86, metalness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: '#b8a05b', roughness: 0.45, metalness: 0.58 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: isNight ? '#fff0c1' : '#d7d2bd',
    emissive: isNight ? '#ffd477' : '#000000',
    emissiveIntensity: isNight ? 2.8 : 0,
  });
  lampMat.name = 'mf-ship-lamps';

  const box = (mat, x, y, z, sx, sy, sz, ry = 0) => {
    const m = new THREE.Mesh(unitBox, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = ry;
    ship.add(m);
    return m;
  };
  const cyl = (mat, x, y, z, rTop, rBottom, height, rx = 0) => {
    const geo = rTop === rBottom ? unitCyl : new THREE.CylinderGeometry(rTop, rBottom, 1, 12);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(rTop === rBottom ? rTop : 1, height, rTop === rBottom ? rTop : 1);
    m.rotation.x = rx;
    ship.add(m);
    return m;
  };
  const sphere = (mat, x, y, z, r) => {
    const m = new THREE.Mesh(unitSphere, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(r);
    ship.add(m);
    return m;
  };

  const length = 36;
  const halfLength = length / 2;
  const stations = [
    [-1.0, 0.1], [-0.94, 0.36], [-0.82, 0.62], [-0.62, 0.82],
    [-0.35, 0.94], [0.0, 1.0], [0.36, 1.0], [0.66, 0.96], [0.86, 0.88], [1.0, 0.76],
  ];
  const makeHullBand = (lowerY, lowerWidth, upperY, upperWidth, material) => {
    const vertices = [];
    const indices = [];
    for (const side of [-1, 1]) {
      const offset = vertices.length / 3;
      stations.forEach(([t, w]) => {
        const z = t * halfLength;
        const baseW = 3.35 * w;
        vertices.push(side * baseW * lowerWidth, lowerY, z);
        vertices.push(side * baseW * upperWidth, upperY, z);
      });
      for (let i = 0; i < stations.length - 1; i += 1) {
        const a = offset + i * 2;
        const b = a + 2;
        if (side === 1) indices.push(a, b, a + 1, b, b + 1, a + 1);
        else indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    material.side = THREE.DoubleSide;
    ship.add(new THREE.Mesh(geo, material));
  };
  makeHullBand(-1.48, 0.24, -0.1, 0.91, hullRed);
  makeHullBand(-0.1, 0.91, 0.92, 1.0, hullBlack);

  box(hullRed, 0, -1.43, 0.35, 1.75, 0.22, 29.8);
  box(deckMat, 0, 0.91, 0, 6.45, 0.18, 34.4);
  box(hullBlack, 0, 0.99, 0, 6.65, 0.16, 34.7);
  box(deckMat, 0, 1.085, 0, 6.25, 0.08, 33.9);

  for (const side of [-1, 1]) {
    box(hullBlack, side * 3.13, 1.1, 0, 0.16, 0.36, 32.9);
    for (let i = 0; i <= 26; i += 1) {
      cyl(whiteShade, side * 3.02, 1.37, -15.8 + i * 1.22, 0.025, 0.025, 0.55);
    }
    cyl(whiteShade, side * 3.02, 1.64, 0, 0.025, 0.025, 32, Math.PI / 2);
  }

  for (const side of [-1, 1]) {
    cyl(deckLight, side * 1.28, 1.28, 0.2, 0.075, 0.075, 25.8, Math.PI / 2);
    cyl(deckLight, side * 1.75, 1.22, -0.5, 0.055, 0.055, 24.5, Math.PI / 2);
    for (let i = 0; i < 9; i += 1) {
      const z = -12.3 + i * 3.05;
      box(dark, side * 1.48, 1.2, z, 0.82, 0.12, 0.48);
      cyl(deckLight, side * 1.48, 1.48, z, 0.09, 0.09, 0.52);
    }
  }
  for (let i = 0; i < 7; i += 1) {
    const z = -10.8 + i * 3.45;
    box(deckLight, 0, 1.17, z, 2.1, 0.11, 0.34);
    for (const side of [-1, 1]) box(dark, side * 0.72, 1.34, z, 0.12, 0.32, 0.12);
  }

  for (const z of [-8.7, -1.0, 6.8]) {
    for (const side of [-1, 1]) {
      const x = side * 2.15;
      cyl(whiteShade, x, 1.65, z, 0.13, 0.16, 1.05);
      box(whiteShade, x + side * 0.3, 2.13, z, 0.72, 0.13, 0.15, side * 0.22);
      cyl(whiteShade, x + side * 0.56, 1.85, z, 0.035, 0.035, 0.62);
      cyl(yellow, x + side * 0.56, 1.52, z, 0.09, 0.09, 0.1);
    }
  }

  box(whiteShade, 0, 1.18, -16.0, 2.6, 0.18, 2.2);
  for (const side of [-1, 1]) {
    cyl(dark, side * 1.48, 1.3, -15.1, 0.23, 0.23, 0.82, Math.PI / 2);
    box(dark, side * 1.48, 1.53, -15.1, 0.65, 0.12, 0.16);
  }
  cyl(white, 0, 2.65, -15.1, 0.075, 0.1, 3.0);
  box(white, 0, 3.95, -15.1, 0.65, 0.1, 0.1);
  box(red, 0.36, 3.8, -15.1, 0.58, 0.32, 0.035);
  sphere(yellow, 0, 4.22, -15.1, 0.1);

  box(white, 0, 2.05, 13.15, 4.75, 2.05, 6.2);
  box(whiteShade, 0, 3.2, 13.15, 4.95, 0.22, 6.38);
  box(white, 0, 3.95, 14.15, 4.25, 1.42, 4.05);
  box(whiteShade, 0, 4.72, 14.15, 4.48, 0.18, 4.25);
  box(white, 0, 5.25, 13.65, 3.75, 0.95, 3.15);
  box(whiteShade, 0, 5.78, 13.65, 4.05, 0.15, 3.35);
  box(white, 0, 6.18, 13.65, 2.95, 0.68, 2.15);

  box(windowMat, 0, 6.22, 12.54, 2.45, 0.32, 0.045);
  for (const side of [-1, 1]) {
    box(windowMat, side * 1.89, 5.28, 13.72, 0.045, 0.48, 2.75);
    box(windowMat, side * 2.14, 3.98, 13.55, 0.045, 0.58, 4.25);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        box(windowMat, side * 2.405, 2.15 + row * 0.48, 11.15 + col * 1.65, 0.035, 0.19, 0.55);
      }
    }
  }
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      box(windowMat, -1.45 + col * 0.96, 4.02 + row * 0.44, 12.09, 0.34, 0.19, 0.035);
    }
  }

  cyl(white, 0, 7.15, 15.1, 0.82, 0.98, 2.05);
  cyl(blue, 0, 7.55, 15.1, 0.91, 0.91, 0.3);
  cyl(yellow, 0, 7.8, 15.1, 0.92, 0.92, 0.12);
  cyl(blue, 0, 8.0, 15.1, 0.84, 0.84, 0.2);
  cyl(dark, 0, 8.28, 15.1, 0.6, 0.72, 0.38);
  box(red, 0.48, 7.05, 14.61, 0.13, 0.75, 0.07);
  box(red, 0.67, 7.34, 14.61, 0.52, 0.13, 0.07);

  cyl(white, 0, 7.35, 12.65, 0.07, 0.09, 2.3);
  box(white, 0, 8.15, 12.65, 1.25, 0.1, 0.1);
  cyl(white, 0, 8.55, 12.65, 0.035, 0.035, 0.95);
  box(white, 0, 8.98, 12.65, 0.8, 0.06, 0.06);
  for (const side of [-1, 1]) {
    cyl(white, side * 1.25, 6.78, 12.45, 0.035, 0.035, 1.2);
    sphere(lampMat, side * 1.25, 7.42, 12.45, 0.11);
  }

  const capsuleGeo = new THREE.CapsuleGeometry(0.42, 1.12, 3, 8);
  for (const side of [-1, 1]) {
    const boat = new THREE.Mesh(capsuleGeo, red);
    boat.rotation.z = Math.PI / 2;
    boat.position.set(side * 2.75, 2.55, 9.3);
    ship.add(boat);
    cyl(whiteShade, side * 2.62, 2.95, 9.3, 0.045, 0.045, 1.35);
    cyl(dark, side * 1.45, 1.43, 16.0, 0.24, 0.24, 0.95, Math.PI / 2);
    cyl(deckLight, side * 1.45, 1.68, 16.0, 0.1, 0.1, 0.95, Math.PI / 2);
  }

  box(hullRed, 0, -0.35, 18.05, 0.35, 1.9, 0.45);
  cyl(gold, 0, -1.15, 18.35, 0.12, 0.12, 1.4, Math.PI / 2);
  const propeller = new THREE.Group();
  propeller.position.set(0, -1.22, 18.95);
  for (let i = 0; i < 4; i += 1) {
    const blade = new THREE.Mesh(unitBox, gold);
    blade.scale.set(0.28, 1.02, 0.1);
    blade.rotation.z = (i * Math.PI) / 2 + 0.35;
    blade.position.y = 0.52;
    propeller.add(blade);
  }
  sphere(gold, 0, -1.22, 18.95, 0.24);
  ship.add(propeller);

  for (const side of [-1, 1]) {
    sphere(side === 1 ? red : lampMat, side * 2.95, 1.42, -14.5, 0.13);
    for (const z of [-11, -4, 3, 10]) {
      cyl(whiteShade, side * 2.62, 1.48, z, 0.025, 0.025, 0.72);
      sphere(lampMat, side * 2.62, 1.88, z, 0.09);
    }
  }

  const beaconPivot = new THREE.Group();
  beaconPivot.name = 'mf-ship-rotating-beacon';
  beaconPivot.position.set(0, 8.72, 13.65);
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.16, 12), whiteShade);
  beaconBase.position.y = 0.12;
  beaconPivot.add(beaconBase);
  const beaconLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 8),
    new THREE.MeshBasicMaterial({ color: '#fff2bd' })
  );
  beaconLens.position.y = 0.32;
  beaconPivot.add(beaconLens);
  const beaconBeamMaterial = new THREE.MeshBasicMaterial({
    color: '#dff5ff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  beaconBeamMaterial.name = 'mf-ship-beacon-beam';
  const beaconBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.52, 4.2, 12, 1, true),
    beaconBeamMaterial
  );
  beaconBeam.rotation.z = -Math.PI / 2;
  beaconBeam.position.set(2.05, 0.3, 0);
  beaconPivot.add(beaconBeam);
  ship.add(beaconPivot);

  const beaconLight = new THREE.PointLight('#dff5ff', 0, 22, 2);
  beaconLight.name = 'mf-ship-beacon-light';
  beaconLight.userData.nightIntensity = 8;
  beaconLight.position.set(0, 9.05, 13.65);
  ship.add(beaconLight);

  // Foam wake ribbons sit just above ocean surface (local y ~0.06), no computeVertexNormals needed.
  const wakeBands = [
    { start: -0.22, end: -5.2, width: 0.105, phase: 0.25, length: 15.5 },
    { start: -0.12, end: -3.1, width: 0.115, phase: 1.55, length: 14.2 },
    { start: 0.0, end: 0.0, width: 0.095, phase: 2.7, length: 12.8 },
    { start: 0.12, end: 3.1, width: 0.115, phase: 3.8, length: 14.2 },
    { start: 0.22, end: 5.2, width: 0.105, phase: 5.1, length: 15.5 },
  ].map((spec) => {
    const segments = 48;
    const positions = new Float32Array((segments + 1) * 2 * 3);
    const indices = [];
    for (let i = 0; i < segments; i += 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      color: '#dff5fb',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ribbon = new THREE.Mesh(geometry, material);
    ribbon.frustumCulled = false;
    ship.add(ribbon);
    return { ribbon, positions, segments, ...spec };
  });

  const voyageRoute = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(25, -2.35, -70),
      new THREE.Vector3(0, -2.35, -70),
      new THREE.Vector3(-42, -2.35, -70),
      new THREE.Vector3(-76, -2.35, -70),
      new THREE.Vector3(-87, -2.35, -76),
      new THREE.Vector3(-87, -2.35, -84),
      new THREE.Vector3(-76, -2.35, -90),
      new THREE.Vector3(-42, -2.35, -90),
      new THREE.Vector3(0, -2.35, -90),
      new THREE.Vector3(25, -2.35, -90),
      new THREE.Vector3(36, -2.35, -84),
      new THREE.Vector3(36, -2.35, -76),
    ],
    true,
    'centripetal',
    0.35
  );
  const voyageLength = voyageRoute.getLength();

  ship.position.set(25, -2.35, -70);
  ship.rotation.y = Math.PI / 2;
  scene.add(ship);

  const updateTanker = (elapsed) => {
    beaconPivot.rotation.y = elapsed * 1.35;
    const progress = ((elapsed * 1.55) / voyageLength) % 1;
    const point = voyageRoute.getPointAt(progress);
    const tangent = voyageRoute.getTangentAt(progress);
    ship.position.copy(point);
    ship.rotation.y = Math.atan2(-tangent.x, -tangent.z);
    ship.position.y += Math.sin(elapsed * 0.72) * 0.035;
    ship.rotation.z = Math.sin(elapsed * 0.53) * 0.0012;
    ship.rotation.x = Math.sin(elapsed * 0.61 + 0.8) * 0.001;

    for (let b = 0; b < wakeBands.length; b += 1) {
      const { positions, segments, start, end, width, phase, length: len, ribbon } = wakeBands[b];
      for (let i = 0; i <= segments; i += 1) {
        const t = i / segments;
        const z = 18.75 + t * len;
        const fan = start + (end - start) * t;
        const ripple =
          Math.sin(t * 17 - elapsed * 1.15 + phase) * 0.22 +
          Math.sin(t * 29 + elapsed * 0.82 + phase) * 0.085;
        const center = fan + ripple * Math.sin(Math.PI * (0.12 + t * 0.88));
        const half = width * (0.82 + 0.18 * Math.sin(t * 13 - elapsed * 1.3 + phase) ** 2);
        const y = 0.06 + 0.015 * Math.sin(t * 19 - elapsed * 1.25 + phase);
        const left = i * 6;
        positions[left] = center - half;
        positions[left + 1] = y;
        positions[left + 2] = z;
        positions[left + 3] = center + half;
        positions[left + 4] = y;
        positions[left + 5] = z;
      }
      ribbon.geometry.attributes.position.needsUpdate = true;
    }
  };

  return { ship, updateTanker };
}
