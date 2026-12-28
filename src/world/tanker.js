import * as THREE from 'three';

function addHarborPierAndBuoys(scene, textures, isNight) {
  const harbor = new THREE.Group();
  harbor.name = 'nexora-harbor-pier';

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const pileGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.2, 8);
  const bollardGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.45, 8);

  const deckMat = new THREE.MeshStandardMaterial({
    color: '#9c7853',
    map: textures?.woodMap || null,
    bumpMap: textures?.woodBump || null,
    bumpScale: 0.09,
    roughness: 0.88,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#b8b6aa',
    map: textures?.sidewalkMap || null,
    bumpMap: textures?.sidewalkBump || null,
    bumpScale: 0.06,
    roughness: 0.92,
  });
  const pileMat = new THREE.MeshStandardMaterial({ color: '#4c3e2e', roughness: 0.96 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#394c57', roughness: 0.42, metalness: 0.68 });
  const craneYellow = new THREE.MeshStandardMaterial({ color: '#e6a825', roughness: 0.38, metalness: 0.35 });
  const containerMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: textures?.containerBump || null,
    bumpScale: 0.08,
    roughness: 0.52,
    metalness: 0.22,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: isNight ? '#fff0c1' : '#d7d2bd',
    emissive: isNight ? '#ffd477' : '#000000',
    emissiveIntensity: isNight ? 3.2 : 0,
  });
  lampMat.name = 'mf-ship-lamps';

  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    harbor.add(m);
    return m;
  };

  // Pier anchored cleanly off the west coast facing the shipping lane (generous clearance from ship at z=-70).
  const px = -14;
  const pzStart = -46.8;
  const pierLen = 11.4;
  const pierZ = pzStart - pierLen / 2;

  add(unitBox, concreteMat, px, -0.55, pierZ, 8.6, 0.72, pierLen);
  add(unitBox, deckMat, px, -0.15, pierZ, 8.1, 0.14, pierLen - 0.5);

  // Support pilings down into the sea.
  for (const sx of [-3.6, 0, 3.6]) {
    for (let k = 0; k < 4; k += 1) {
      add(pileGeo, pileMat, px + sx, -2.15, pzStart - 1.1 - k * 3.0);
    }
  }

  // Mooring bollards & edge harbor lights.
  for (const sx of [-3.75, 3.75]) {
    for (let k = 0; k < 3; k += 1) {
      const bz = pzStart - 1.8 - k * 3.6;
      add(bollardGeo, steelMat, px + sx, 0.14, bz);
    }
    const lz = pzStart - pierLen + 0.75;
    add(unitBox, steelMat, px + sx, 1.5, lz, 0.14, 3.0, 0.14);
    add(new THREE.SphereGeometry(0.24, 10, 8), lampMat, px + sx, 3.12, lz);
  }

  // Harbor gantry crane positioned back on the pier (no overlap with passing ship).
  const cz = pierZ - 1.4;
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-1.1, 1.1]) {
      add(unitBox, craneYellow, px + sx, 3.5, cz + sz, 0.34, 7.0, 0.34);
    }
    add(unitBox, craneYellow, px + sx, 7.1, cz, 0.36, 0.36, 2.7);
  }
  add(unitBox, craneYellow, px, 7.3, cz, 5.4, 0.42, 0.52);
  add(unitBox, craneYellow, px, 7.45, cz - 2.2, 0.62, 0.44, 5.8);
  add(unitBox, steelMat, px, 6.0, cz - 1.5, 0.9, 0.8, 0.9);
  add(unitBox, steelMat, px, 3.9, cz - 4.4, 0.08, 6.4, 0.08);
  add(unitBox, craneYellow, px, 0.95, cz - 4.4, 1.5, 0.25, 0.62);

  // Stacked shipping containers on the pier.
  const palette = ['#c93b32', '#266ca8', '#e3a52b', '#2d8259', '#d96e2c', '#e6e8e3'];
  const cList = [
    [-2.0, 0.42, -49.2, 0], [-2.0, 1.32, -49.2, 1], [-2.0, 0.42, -52.2, 2],
    [2.1, 0.42, -49.5, 3], [2.1, 0.42, -52.6, 4], [2.1, 1.32, -52.6, 5],
  ];
  const cMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.42, 0.88, 2.75), containerMat, cList.length);
  const d = new THREE.Object3D();
  cList.forEach(([cx, cy, czPos, ci], idx) => {
    d.position.set(px + cx, cy, czPos);
    d.rotation.set(0, 0, 0);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    cMesh.setMatrixAt(idx, d.matrix);
    cMesh.setColorAt(idx, new THREE.Color(palette[ci % palette.length]));
  });
  cMesh.instanceMatrix.needsUpdate = true;
  cMesh.instanceColor.needsUpdate = true;
  cMesh.castShadow = true;
  cMesh.receiveShadow = true;
  harbor.add(cMesh);

  // Bobbing navigation buoys flanking the shipping channel.
  const buoyGeo = new THREE.ConeGeometry(0.45, 1.0, 8);
  const buoyBaseGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.3, 10);
  const buoyCoords = [
    [-34, -61, '#d6392f'], [10, -61, '#26a662'], [-62, -62, '#e8b32a'],
  ];
  const buoys = buoyCoords.map(([bx, bz, col], idx) => {
    const g = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.2 });
    const base = new THREE.Mesh(buoyBaseGeo, steelMat);
    const cone = new THREE.Mesh(buoyGeo, bMat);
    cone.position.y = 0.62;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lampMat);
    tip.position.y = 1.22;
    g.add(base, cone, tip);
    g.position.set(bx, -2.18, bz);
    scene.add(g);
    return { g, phase: idx * 2.1 };
  });

  scene.add(harbor);
  return buoys;
}

export function addOilTanker(scene, isNight = false, textures = null) {
  const buoys = addHarborPierAndBuoys(scene, textures, isNight);

  // High-detail Cargo / Container Tanker Vessel; local +Z is stern, pointed bow faces -Z.
  const ship = new THREE.Group();
  ship.name = 'oil-tanker';

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 12);
  const unitSphere = new THREE.SphereGeometry(1, 10, 8);

  const hullRed = new THREE.MeshStandardMaterial({
    color: '#882c2a',
    bumpMap: textures?.hullBump || null,
    bumpScale: 0.05,
    roughness: 0.58,
    metalness: 0.32,
  });
  const hullBlack = new THREE.MeshStandardMaterial({
    color: '#131f2c',
    bumpMap: textures?.hullBump || null,
    bumpScale: 0.06,
    roughness: 0.42,
    metalness: 0.45,
  });
  const deckMat = new THREE.MeshStandardMaterial({ color: '#6b777d', roughness: 0.78, metalness: 0.22 });
  const deckLight = new THREE.MeshStandardMaterial({ color: '#adb6b8', roughness: 0.62, metalness: 0.35 });
  const white = new THREE.MeshStandardMaterial({ color: '#eef0ea', roughness: 0.58, metalness: 0.08 });
  const whiteShade = new THREE.MeshStandardMaterial({ color: '#cbd3d4', roughness: 0.65, metalness: 0.14 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#254c61',
    roughness: 0.14,
    metalness: 0.65,
    emissive: isNight ? '#8cd8f5' : '#07131a',
    emissiveIntensity: isNight ? 1.1 : 0.06,
  });
  windowMat.name = 'mf-ship-windows';
  const yellow = new THREE.MeshStandardMaterial({ color: '#edb92f', roughness: 0.4, metalness: 0.32 });
  const blue = new THREE.MeshStandardMaterial({ color: '#1b5086', roughness: 0.42, metalness: 0.32 });
  const red = new THREE.MeshStandardMaterial({ color: '#c93a30', roughness: 0.52, metalness: 0.12 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b343b', roughness: 0.68, metalness: 0.42 });
  const gold = new THREE.MeshStandardMaterial({ color: '#cfa948', roughness: 0.28, metalness: 0.8 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: isNight ? '#fff0c1' : '#d7d2bd',
    emissive: isNight ? '#ffd477' : '#000000',
    emissiveIntensity: isNight ? 3.2 : 0,
  });
  lampMat.name = 'mf-ship-lamps';

  const containerMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: textures?.containerBump || null,
    bumpScale: 0.09,
    roughness: 0.48,
    metalness: 0.28,
  });

  const box = (mat, x, y, z, sx, sy, sz, ry = 0) => {
    const m = new THREE.Mesh(unitBox, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    ship.add(m);
    return m;
  };
  const cyl = (mat, x, y, z, rTop, rBottom, height, rx = 0) => {
    const geo = rTop === rBottom ? unitCyl : new THREE.CylinderGeometry(rTop, rBottom, 1, 14);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(rTop === rBottom ? rTop : 1, height, rTop === rBottom ? rTop : 1);
    m.rotation.x = rx;
    m.castShadow = true;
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
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    ship.add(mesh);
  };
  makeHullBand(-1.48, 0.24, -0.1, 0.91, hullRed);
  makeHullBand(-0.1, 0.91, 0.94, 1.0, hullBlack);

  // Subtle white waterline Plimsoll stripe.
  makeHullBand(-0.12, 0.915, 0.04, 0.935, white);

  // Bulbous bow prow.
  const bulb = new THREE.Mesh(unitSphere, hullRed);
  bulb.position.set(0, -0.78, -18.0);
  bulb.scale.set(0.68, 0.56, 1.35);
  ship.add(bulb);

  box(hullRed, 0, -1.43, 0.35, 1.75, 0.22, 29.8);
  box(deckMat, 0, 0.91, 0, 6.45, 0.18, 34.4);
  box(hullBlack, 0, 0.99, 0, 6.65, 0.16, 34.7);
  box(deckMat, 0, 1.085, 0, 6.25, 0.08, 33.9);

  // Side gunwales & railings.
  for (const side of [-1, 1]) {
    box(hullBlack, side * 3.13, 1.1, 0, 0.16, 0.36, 32.9);
    for (let i = 0; i <= 26; i += 1) {
      cyl(whiteShade, side * 3.02, 1.37, -15.8 + i * 1.22, 0.025, 0.025, 0.55);
    }
    cyl(whiteShade, side * 3.02, 1.64, 0, 0.025, 0.025, 32, Math.PI / 2);
  }

  // Stacked colorful corrugated cargo containers on the main deck (InstancedMesh!).
  const containerPalette = ['#c9382e', '#1f64a3', '#e8a828', '#2c8a5e', '#d66929', '#e8e8e2', '#526575'];
  const containerMatrices = [];
  const containerColors = [];
  const cd = new THREE.Object3D();
  const zBays = [-11.8, -8.5, -5.2, -1.9, 1.4, 4.7, 8.0];
  const xLanes = [-1.8, 0, 1.8];
  let cSeed = 0;
  zBays.forEach((bz, bi) => {
    xLanes.forEach((bx, xi) => {
      const tiers = bi === 0 || bi === 6 ? 2 : (cSeed % 3 === 0 ? 3 : 2);
      for (let t = 0; t < tiers; t += 1) {
        cd.position.set(bx, 1.56 + t * 0.88, bz);
        cd.rotation.set(0, 0, 0);
        cd.scale.set(1, 1, 1);
        cd.updateMatrix();
        containerMatrices.push(cd.matrix.clone());
        containerColors.push(new THREE.Color(containerPalette[(cSeed + t * 2 + xi) % containerPalette.length]));
      }
      cSeed += 1;
    });
  });
  const deckContainers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.56, 0.84, 2.95), containerMat, containerMatrices.length);
  containerMatrices.forEach((m, i) => {
    deckContainers.setMatrixAt(i, m);
    deckContainers.setColorAt(i, containerColors[i]);
  });
  deckContainers.instanceMatrix.needsUpdate = true;
  deckContainers.instanceColor.needsUpdate = true;
  deckContainers.castShadow = true;
  deckContainers.receiveShadow = true;
  ship.add(deckContainers);

  // Twin deck cargo cranes straddling the container bays.
  for (const cz of [-6.8, 3.0]) {
    cyl(yellow, 0, 2.8, cz, 0.22, 0.28, 3.4);
    box(yellow, 0, 4.5, cz - 1.6, 0.24, 0.24, 3.6);
    cyl(dark, 0, 3.8, cz - 3.3, 0.04, 0.04, 1.4);
  }

  // Forecastle, anchors, and forward mast.
  box(whiteShade, 0, 1.18, -16.0, 2.6, 0.18, 2.2);
  for (const side of [-1, 1]) {
    cyl(dark, side * 1.48, 1.3, -15.1, 0.23, 0.23, 0.82, Math.PI / 2);
    box(dark, side * 1.48, 1.53, -15.1, 0.65, 0.12, 0.16);
  }
  cyl(white, 0, 2.65, -15.1, 0.075, 0.1, 3.0);
  box(white, 0, 3.95, -15.1, 0.65, 0.1, 0.1);
  box(red, 0.36, 3.8, -15.1, 0.58, 0.32, 0.035);
  sphere(yellow, 0, 4.22, -15.1, 0.1);

  // Multi-deck bridge superstructure with wing lookouts.
  box(white, 0, 2.05, 13.15, 4.75, 2.05, 6.2);
  box(whiteShade, 0, 3.2, 13.15, 4.95, 0.22, 6.38);
  box(white, 0, 3.95, 14.15, 4.25, 1.42, 4.05);
  box(whiteShade, 0, 4.72, 14.15, 4.48, 0.18, 4.25);
  box(white, 0, 5.25, 13.65, 3.75, 0.95, 3.15);
  box(whiteShade, 0, 5.78, 13.65, 4.05, 0.15, 3.35);
  // Winged navigation bridge overhang.
  box(white, 0, 6.18, 13.65, 5.1, 0.68, 2.15);

  box(windowMat, 0, 6.22, 12.54, 4.55, 0.34, 0.05);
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

  // Smokestack funnel + radar domes.
  cyl(white, 0, 7.15, 15.1, 0.82, 0.98, 2.05);
  cyl(blue, 0, 7.55, 15.1, 0.91, 0.91, 0.3);
  cyl(yellow, 0, 7.8, 15.1, 0.92, 0.92, 0.12);
  cyl(blue, 0, 8.0, 15.1, 0.84, 0.84, 0.2);
  cyl(dark, 0, 8.28, 15.1, 0.6, 0.72, 0.38);
  sphere(white, -1.5, 6.82, 13.7, 0.32);
  sphere(white, 1.5, 6.82, 13.7, 0.32);

  cyl(white, 0, 7.35, 12.65, 0.07, 0.09, 2.3);
  box(white, 0, 8.15, 12.65, 1.25, 0.1, 0.1);
  cyl(white, 0, 8.55, 12.65, 0.035, 0.035, 0.95);
  box(white, 0, 8.98, 12.65, 0.8, 0.06, 0.06);
  for (const side of [-1, 1]) {
    cyl(white, side * 1.25, 6.78, 12.45, 0.035, 0.035, 1.2);
    sphere(lampMat, side * 1.25, 7.42, 12.45, 0.11);
  }

  // Lifeboats & davits.
  const capsuleGeo = new THREE.CapsuleGeometry(0.42, 1.12, 3, 8);
  for (const side of [-1, 1]) {
    const boat = new THREE.Mesh(capsuleGeo, red);
    boat.rotation.z = Math.PI / 2;
    boat.position.set(side * 2.75, 2.55, 9.3);
    boat.castShadow = true;
    ship.add(boat);
    cyl(whiteShade, side * 2.62, 2.95, 9.3, 0.045, 0.045, 1.35);
    cyl(dark, side * 1.45, 1.43, 16.0, 0.24, 0.24, 0.95, Math.PI / 2);
    cyl(deckLight, side * 1.45, 1.68, 16.0, 0.1, 0.1, 0.95, Math.PI / 2);
  }

  // Rudder & propeller.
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

  // Navigation lamps (port red, starboard green-glow).
  const greenNav = new THREE.MeshStandardMaterial({ color: '#45ff9a', emissive: '#18e674', emissiveIntensity: isNight ? 2.8 : 0.35 });
  sphere(red, -2.95, 1.42, -14.5, 0.14);
  sphere(greenNav, 2.95, 1.42, -14.5, 0.14);
  for (const side of [-1, 1]) {
    for (const z of [-11, -4, 3, 10]) {
      cyl(whiteShade, side * 2.62, 1.48, z, 0.025, 0.025, 0.72);
      sphere(lampMat, side * 2.62, 1.88, z, 0.09);
    }
  }

  // Rotating bridge beacon.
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
    opacity: isNight ? 0.42 : 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  beaconBeamMaterial.name = 'mf-ship-beacon-beam';
  const beaconBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.58, 4.8, 12, 1, true),
    beaconBeamMaterial
  );
  beaconBeam.rotation.z = -Math.PI / 2;
  beaconBeam.position.set(2.35, 0.3, 0);
  beaconPivot.add(beaconBeam);
  ship.add(beaconPivot);

  const beaconLight = new THREE.PointLight('#dff5ff', isNight ? 12 : 0, 26, 2);
  beaconLight.name = 'mf-ship-beacon-light';
  beaconLight.userData.nightIntensity = 12;
  beaconLight.position.set(0, 9.05, 13.65);
  ship.add(beaconLight);

  // Soft feathered sea-foam V-wake behind the stern.
  const wakeBands = [
    { start: -0.9, end: -6.8, width: 1.05, phase: 0.25, length: 17.5, opacity: 0.34 },
    { start: 0.0, end: 0.0, width: 2.35, phase: 1.85, length: 16.5, opacity: 0.44 },
    { start: 0.9, end: 6.8, width: 1.05, phase: 3.4, length: 17.5, opacity: 0.34 },
  ].map((spec) => {
    const segments = 40;
    const positions = new Float32Array((segments + 1) * 2 * 3);
    const uvs = new Float32Array((segments + 1) * 2 * 2);
    const indices = [];
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      uvs[i * 4] = t;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = t;
      uvs[i * 4 + 3] = 1;
    }
    for (let i = 0; i < segments; i += 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      color: '#e8faff',
      map: textures?.foamMap || null,
      transparent: true,
      opacity: spec.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ribbon = new THREE.Mesh(geometry, material);
    ribbon.frustumCulled = false;
    ship.add(ribbon);
    return { ribbon, positions, segments, ...spec };
  });

  // Bow foam spray collar hugging the stem.
  const bowSpray = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 2.2, 16, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({
      color: '#eefcff',
      map: textures?.foamMap || null,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  bowSpray.rotation.x = -Math.PI / 2;
  bowSpray.position.set(0, 0.08, -16.8);
  ship.add(bowSpray);

  const voyageRoute = new THREE.CatmullRomCurve3(
    [
      // Keep the entire vessel route in the offshore shipping corridor.
      // The mountain peninsula begins east of x≈43; this route stays west of it,
      // with enough clearance for the full hull while remaining well beyond the coast.
      new THREE.Vector3(5, -2.35, -72),
      new THREE.Vector3(-14, -2.35, -72),
      new THREE.Vector3(-48, -2.35, -72),
      new THREE.Vector3(-82, -2.35, -72),
      new THREE.Vector3(-94, -2.35, -78),
      new THREE.Vector3(-94, -2.35, -88),
      new THREE.Vector3(-82, -2.35, -96),
      new THREE.Vector3(-48, -2.35, -96),
      new THREE.Vector3(-14, -2.35, -96),
      new THREE.Vector3(5, -2.35, -96),
      new THREE.Vector3(12, -2.35, -88),
      new THREE.Vector3(12, -2.35, -78),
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
    propeller.rotation.z = elapsed * 4.2;
    const progress = ((elapsed * 1.55) / voyageLength) % 1;
    const point = voyageRoute.getPointAt(progress);
    const tangent = voyageRoute.getTangentAt(progress);
    ship.position.copy(point);
    ship.rotation.y = Math.atan2(-tangent.x, -tangent.z);
    ship.position.y += Math.sin(elapsed * 0.72) * 0.065;
    ship.rotation.z = Math.sin(elapsed * 0.53) * 0.008;
    ship.rotation.x = Math.sin(elapsed * 0.61 + 0.8) * 0.004;

    bowSpray.scale.set(1 + Math.sin(elapsed * 2.1) * 0.08, 1 + Math.cos(elapsed * 1.9) * 0.1, 1);

    for (let i = 0; i < buoys.length; i += 1) {
      const b = buoys[i];
      b.g.position.y = -2.18 + Math.sin(elapsed * 1.2 + b.phase) * 0.11;
      b.g.rotation.z = Math.sin(elapsed * 0.9 + b.phase) * 0.08;
    }

    for (let b = 0; b < wakeBands.length; b += 1) {
      const { positions, segments, start, end, width, phase, length: len, ribbon } = wakeBands[b];
      for (let i = 0; i <= segments; i += 1) {
        const t = i / segments;
        const z = 18.75 + t * len;
        const fan = start + (end - start) * t;
        const ripple =
          Math.sin(t * 17 - elapsed * 1.15 + phase) * 0.26 +
          Math.sin(t * 29 + elapsed * 0.82 + phase) * 0.095;
        const center = fan + ripple * Math.sin(Math.PI * (0.12 + t * 0.88));
        const half = width * (0.55 + t * 1.15) * (0.85 + 0.15 * Math.sin(t * 13 - elapsed * 1.3 + phase));
        const y = 0.09 + 0.02 * Math.sin(t * 19 - elapsed * 1.25 + phase);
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
