import * as THREE from 'three';

export function addMountainAndMine(scene, landMaterial) {
  const mountainPeninsulaShape = new THREE.Shape();
  mountainPeninsulaShape.moveTo(42, 38);
  mountainPeninsulaShape.bezierCurveTo(49, 48, 57, 65, 73, 78);
  mountainPeninsulaShape.bezierCurveTo(91, 91, 113, 83, 119, 63);
  mountainPeninsulaShape.bezierCurveTo(125, 43, 114, 19, 96, 10);
  mountainPeninsulaShape.bezierCurveTo(78, 2, 57, 12, 47, 25);
  mountainPeninsulaShape.quadraticCurveTo(41, 31, 42, 38);
  const mountainPeninsulaGeometry = new THREE.ExtrudeGeometry(mountainPeninsulaShape, {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 20,
  });
  mountainPeninsulaGeometry.rotateX(-Math.PI / 2);
  const mountainPeninsula = new THREE.Mesh(mountainPeninsulaGeometry, landMaterial);
  mountainPeninsula.position.y = -1.17;
  scene.add(mountainPeninsula);

  const mountainCenter = new THREE.Vector2(77, -55);
  const mountainPeaks = [
    { x: -18, z: 1.2, height: 34, width: 8.2, depth: 12.5 },
    { x: 0, z: -1.0, height: 43, width: 8.8, depth: 13.5 },
    { x: 18, z: 1.8, height: 36, width: 8.0, depth: 12.0 },
  ];
  const oreFoothills = [
    { x: -8, z: 24, height: 8.5, width: 8, depth: 8 },
    { x: 0, z: 32, height: 6.0, width: 9, depth: 9 },
    { x: 8, z: 41, height: 3.8, width: 9, depth: 9 },
  ];

  const smoothMountain = (a, b, v) => {
    const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const mountainPoint = (x, z) =>
    new THREE.Vector2(mountainCenter.x + x, mountainCenter.y + z);

  const mountainHeightAt = (x, z) => {
    const radial = Math.sqrt((x / 31) ** 2 + (z / 60) ** 2);
    const footprint = 1 - smoothMountain(0.82, 1.08, radial);
    const shore = smoothMountain(-27, -9, z);
    const baseY = -2.52 + shore * 2.62;
    const backbone = 4.2 * Math.exp(-(((z - 1) / 13) ** 2)) * Math.exp(-((x / 29) ** 8));
    let peaks = 0;
    mountainPeaks.forEach((p, index) => {
      const dx = (x - p.x) / p.width;
      const dz = (z - p.z) / p.depth;
      const sharpPeak = Math.exp(-(Math.abs(dx) ** 1.65) - Math.abs(dz) ** 1.7);
      const subsidiaryRidge =
        0.16 *
        Math.exp(
          -(((x - p.x - (index - 1) * 3.2) / 4.2) ** 2) - ((z - p.z + 7) / 8) ** 2
        );
      peaks += p.height * (sharpPeak + subsidiaryRidge);
    });
    let oreRidges = 0;
    oreFoothills.forEach((hill) => {
      const dx = (x - hill.x) / hill.width;
      const dz = (z - hill.z) / hill.depth;
      oreRidges += hill.height * Math.exp(-(Math.abs(dx) ** 1.65) - Math.abs(dz) ** 1.7);
    });
    const foothill = 2.8 * Math.exp(-(((z - 2) / 20) ** 2)) * Math.exp(-((x / 33) ** 6));
    const rockRidges =
      1.0 * Math.sin(x * 1.16 + z * 0.52) +
      0.62 * Math.sin(x * 2.05 - z * 1.13) +
      0.34 * Math.cos(z * 1.82 + x * 0.31);
    const relief =
      backbone +
      foothill +
      peaks +
      oreRidges +
      rockRidges * (0.35 + Math.min(1, (backbone + peaks + oreRidges) / 22) * 1.5);
    return baseY + Math.max(0, relief) * footprint;
  };

  // Reduced vertex density slightly (96x138 vs 128x184) for smoother mobile load/FPS.
  const mountainColumns = 96;
  const mountainRows = 138;
  const mountainPositions = [];
  const mountainColors = [];
  const mountainIndices = [];
  const grassColor = new THREE.Color('#607d4f');
  const mossColor = new THREE.Color('#7f9859');
  const limestoneColor = new THREE.Color('#c3b79a');
  const shadowRockColor = new THREE.Color('#626c68');
  const shallowWaterColor = new THREE.Color('#73aeb0');
  const deepWaterColor = new THREE.Color('#397b8b');
  const sandColor = new THREE.Color('#c0b38c');
  const tmpRock = new THREE.Color();
  const tmpColor = new THREE.Color();
  const tmpShore = new THREE.Color();

  for (let row = 0; row < mountainRows; row += 1) {
    const z = -30 + (row / (mountainRows - 1)) * 92;
    for (let col = 0; col < mountainColumns; col += 1) {
      const x = -34 + (col / (mountainColumns - 1)) * 68;
      const world = mountainPoint(x, z);
      const radial = Math.sqrt((x / 31) ** 2 + (z / 60) ** 2);
      const rawY = mountainHeightAt(x, z);
      const edgeFade = 1 - smoothMountain(0.88, 1.12, radial);
      const y = THREE.MathUtils.lerp(-2.39, rawY, edgeFade);
      mountainPositions.push(world.x, y, world.y);

      const dx = (mountainHeightAt(x + 0.3, z) - mountainHeightAt(x - 0.3, z)) / 0.6;
      const dz = (mountainHeightAt(x, z + 0.3) - mountainHeightAt(x, z - 0.3)) / 0.6;
      const slope = Math.hypot(dx, dz);
      const localRelief = Math.max(0, y - (-2.52 + smoothMountain(-27, -9, z) * 2.62));
      const rockMix = THREE.MathUtils.clamp(
        Math.max(
          smoothMountain(4, 13, localRelief) * 0.96,
          smoothMountain(0.48, 1.25, slope) * 0.82
        ),
        0,
        0.98
      );
      const detail = (Math.sin(x * 2.2 + z * 0.9) + Math.cos(x * 0.84 - z * 2.4)) * 0.5;
      tmpRock.copy(limestoneColor).lerp(shadowRockColor, 0.28 + 0.17 * detail);
      tmpColor.copy(grassColor).lerp(tmpRock, rockMix);
      const mossPatch =
        Math.sin(x * 0.46 + Math.sin(z * 0.31) * 2.1) * Math.cos(z * 0.57 - x * 0.17);
      if (localRelief > 3 && localRelief < 25 && mossPatch > 0.12) {
        tmpColor.lerp(mossColor, 0.2 + 0.2 * mossPatch);
      }
      const seaMix = smoothMountain(0.82, 1.12, radial);
      if (z < -21) {
        tmpShore.copy(deepWaterColor).lerp(shallowWaterColor, smoothMountain(-30, -20, z));
      } else {
        tmpShore.copy(shallowWaterColor).lerp(sandColor, smoothMountain(-21, -10, z));
      }
      tmpColor.lerp(tmpShore, seaMix);
      mountainColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }
  for (let row = 0; row < mountainRows - 1; row += 1) {
    for (let col = 0; col < mountainColumns - 1; col += 1) {
      const a = row * mountainColumns + col;
      const b = a + 1;
      const c = a + mountainColumns;
      const d = c + 1;
      mountainIndices.push(a, c, b, b, c, d);
    }
  }
  const mountainGeometry = new THREE.BufferGeometry();
  mountainGeometry.setAttribute('position', new THREE.Float32BufferAttribute(mountainPositions, 3));
  mountainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(mountainColors, 3));
  mountainGeometry.setIndex(mountainIndices);
  mountainGeometry.computeVertexNormals();
  const mountainRange = new THREE.Mesh(
    mountainGeometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.01,
      side: THREE.DoubleSide,
    })
  );
  mountainRange.name = 'limestone-peaks-and-ore-foothills';
  scene.add(mountainRange);

  // Shared geometries & materials for mines, rails, and ore wagons.
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitRock = new THREE.DodecahedronGeometry(1, 1);
  const unitLamp = new THREE.SphereGeometry(0.13, 10, 8);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
  const axleGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.95, 10);

  const mineStone = new THREE.MeshStandardMaterial({ color: '#827d70', roughness: 1 });
  const mineStoneLight = new THREE.MeshStandardMaterial({ color: '#aaa18c', roughness: 1 });
  const mineStoneShadow = new THREE.MeshStandardMaterial({ color: '#514f48', roughness: 1 });
  const mineDark = new THREE.MeshStandardMaterial({ color: '#090f12', roughness: 1, side: THREE.DoubleSide });
  const mineRail = new THREE.MeshStandardMaterial({ color: '#343b3a', metalness: 0.48, roughness: 0.72 });
  const mineSleeper = new THREE.MeshStandardMaterial({ color: '#554735', roughness: 1 });
  const mineCartMetal = new THREE.MeshStandardMaterial({ color: '#493d31', metalness: 0.32, roughness: 0.82 });
  const mineOreMaterial = new THREE.MeshStandardMaterial({ color: '#77766d', roughness: 1 });
  const mineLampMaterial = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ff9d32', emissiveIntensity: 0.85 });
  const spoilLeftMat = new THREE.MeshStandardMaterial({ color: '#77766b', roughness: 1 });
  const spoilRightMat = new THREE.MeshStandardMaterial({ color: '#9a907a', roughness: 1 });

  const caveShape = new THREE.Shape();
  caveShape.moveTo(-1.72, 0);
  caveShape.lineTo(-1.78, 1.05);
  caveShape.quadraticCurveTo(-1.92, 1.88, -1.15, 2.52);
  caveShape.quadraticCurveTo(-0.45, 3.05, 0.22, 2.91);
  caveShape.quadraticCurveTo(1.15, 2.88, 1.67, 2.18);
  caveShape.quadraticCurveTo(1.94, 1.58, 1.78, 0);
  caveShape.closePath();
  const caveGeo = new THREE.ExtrudeGeometry(caveShape, { depth: 5.8, bevelEnabled: false, curveSegments: 16 });

  const mineRailZ = 17;
  const mineOreCarts = [];

  mountainPeaks.forEach((peak, index) => {
    const localX = peak.x;
    const localZ = peak.z + 10.8;
    const point = mountainPoint(localX, localZ);
    const portalBase = mountainHeightAt(localX, localZ) - 2.65;

    const caveVolume = new THREE.Mesh(caveGeo, mineDark);
    caveVolume.position.set(point.x, portalBase, point.y - 5.7);
    scene.add(caveVolume);

    const rimRocks = [
      [-1.9, 0.42, 0.62], [-1.88, 1.35, 0.52], [-1.45, 2.34, 0.58],
      [-0.62, 2.88, 0.52], [0.42, 2.94, 0.58], [1.35, 2.48, 0.62],
      [1.92, 1.48, 0.54], [1.88, 0.42, 0.6],
    ];
    rimRocks.forEach(([rx, ry, scale], rockIndex) => {
      const rock = new THREE.Mesh(unitRock, rockIndex % 3 === 0 ? mineStoneLight : mineStone);
      rock.position.set(point.x + rx, portalBase + ry, point.y + 0.05 + (rockIndex % 2) * 0.12);
      rock.scale.set(1.08 * scale, 1.22 * scale, 0.72 * scale);
      rock.rotation.set(0.12 * rockIndex, 0.31 * rockIndex, 0.18 * (rockIndex % 3));
      scene.add(rock);
    });
    const caveLintel = new THREE.Mesh(unitRock, mineStoneShadow);
    caveLintel.position.set(point.x, portalBase + 2.83, point.y - 0.04);
    caveLintel.scale.set(2.15 * 0.78, 0.58 * 0.78, 0.85 * 0.78);
    scene.add(caveLintel);

    for (const side of [-1, 1]) {
      const lamp = new THREE.Mesh(unitLamp, mineLampMaterial);
      lamp.position.set(point.x + side * 1.52, portalBase + 1.75, point.y + 0.42);
      scene.add(lamp);
      const bracket = new THREE.Mesh(unitBox, mineRail);
      bracket.scale.set(0.12, 0.38, 0.12);
      bracket.position.set(point.x + side * 1.52, portalBase + 1.48, point.y + 0.42);
      scene.add(bracket);
    }

    const branchPoints = [];
    for (let step = 0; step <= 20; step += 1) {
      const t = step / 20;
      const z = localZ + (mineRailZ - localZ) * t;
      const blend = t * t * (3 - 2 * t);
      const railY = THREE.MathUtils.lerp(portalBase + 0.12, mountainHeightAt(localX, z) + 0.28, blend);
      const p = mountainPoint(localX, z);
      branchPoints.push(new THREE.Vector3(p.x, railY, p.y));
    }
    for (const side of [-1, 1]) {
      const railPoints = branchPoints.map((p) => new THREE.Vector3(p.x + side * 0.62, p.y, p.z));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPoints, false, 'centripetal', 0.08), 36, 0.105, 6, false), mineRail));
    }
    for (let i = 1; i < branchPoints.length - 1; i += 2) {
      const p = branchPoints[i];
      const tie = new THREE.Mesh(unitBox, mineSleeper);
      tie.scale.set(1.72, 0.12, 0.24);
      tie.position.set(p.x, p.y - 0.13, p.z);
      scene.add(tie);
    }

    const cartZ = point.y + 1.85;
    const cartT = THREE.MathUtils.clamp((cartZ - localZ) / (mineRailZ - localZ), 0, 1);
    const cartBlend = cartT * cartT * (3 - 2 * cartT);
    const cartRailY = THREE.MathUtils.lerp(portalBase + 0.12, mountainHeightAt(localX, cartZ) + 0.28, cartBlend);
    const cartY = cartRailY + 0.42;
    const oreCartGroup = new THREE.Group();
    const oreLumps = [];

    const addPart = (mat, px, py, pz, sx, sy, sz) => {
      const m = new THREE.Mesh(unitBox, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(px, py, pz);
      oreCartGroup.add(m);
    };
    addPart(mineCartMetal, 0, 0, 0, 1.82, 0.2, 2.1);
    addPart(mineStoneShadow, 0, 0.17, 0, 1.68, 0.12, 1.92);
    for (const side of [-1, 1]) {
      addPart(mineCartMetal, side * 0.82, 0.52, 0, 0.14, 0.82, 2.05);
      addPart(mineCartMetal, 0, 0.52, side * 0.96, 1.72, 0.82, 0.14);
      const axle = new THREE.Mesh(axleGeo, mineRail);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, -0.04, side * 0.66);
      oreCartGroup.add(axle);
    }
    for (const wheelX of [-0.68, 0.68]) {
      for (const wheelZ of [-0.67, 0.67]) {
        const wheel = new THREE.Mesh(wheelGeo, mineRail);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wheelX, -0.14, wheelZ);
        oreCartGroup.add(wheel);
      }
    }
    for (let ore = 0; ore < 8; ore += 1) {
      const s = 0.28 + (ore % 3) * 0.07;
      const lump = new THREE.Mesh(unitRock, mineOreMaterial);
      lump.position.set(
        ((ore % 3) - 1) * 0.42,
        0.72 + (ore % 2) * 0.13,
        (Math.floor(ore / 3) - 1) * 0.48
      );
      lump.scale.set(1.1 * s, 0.8 * s, 0.95 * s);
      lump.rotation.set(0.2 * ore, 0.43 * ore, 0.17 * ore);
      lump.userData.baseScale = lump.scale.clone();
      oreCartGroup.add(lump);
      oreLumps.push(lump);
    }

    const cartOrigin = new THREE.Vector3(point.x, cartY, cartZ);
    oreCartGroup.position.copy(cartOrigin);
    scene.add(oreCartGroup);
    mineOreCarts.push({ group: oreCartGroup, index, start: cartOrigin.clone(), oreLumps });

    for (const side of [-1, 1]) {
      const s = 0.72 + index * 0.06;
      const heap = new THREE.Mesh(unitRock, side < 0 ? spoilLeftMat : spoilRightMat);
      const heapX = localX + side * 2.35;
      const heapZ = localZ + 2.6;
      const heapPoint = mountainPoint(heapX, heapZ);
      heap.position.set(heapPoint.x, mountainHeightAt(heapX, heapZ) + 0.25, heapPoint.y);
      heap.scale.set(1.35 * s, 0.72 * s, 1.05 * s);
      scene.add(heap);
    }
  });

  // Shared collector railway along the mountain face.
  const railCurvePoints = [];
  for (let x = -19.5; x <= 19.6; x += 1.2) {
    const z = mineRailZ + 0.12 * Math.sin(x * 0.12);
    const p = mountainPoint(x, z);
    railCurvePoints.push(new THREE.Vector3(p.x, mountainHeightAt(x, z) + 0.28, p.y));
  }
  const offsetTrack = (points, sign) =>
    points.map((p, i) => {
      const before = points[Math.max(0, i - 1)];
      const after = points[Math.min(points.length - 1, i + 1)];
      const tangent = new THREE.Vector2(after.x - before.x, after.z - before.z).normalize();
      return new THREE.Vector3(p.x - tangent.y * 0.62 * sign, p.y + 0.08, p.z + tangent.x * 0.62 * sign);
    });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetTrack(railCurvePoints, 1)), 72, 0.105, 6, false), mineRail));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetTrack(railCurvePoints, -1)), 72, 0.105, 6, false), mineRail));
  for (let x = -19.5; x <= 19.6; x += 1.8) {
    const z = mineRailZ + 0.12 * Math.sin(x * 0.12);
    const p = mountainPoint(x, z);
    const tie = new THREE.Mesh(unitBox, mineSleeper);
    tie.scale.set(1.75, 0.12, 0.24);
    tie.position.set(p.x, mountainHeightAt(x, z) + 0.12, p.y);
    scene.add(tie);
  }

  // Descending switchback to unloading depot.
  const mineExitLocalPoints = [[0, mineRailZ], [-8, 24], [0, 32], [8, 41], [0, 50]];
  const mineExitCurve = new THREE.CatmullRomCurve3(
    mineExitLocalPoints.map(([x, z]) => {
      const p = mountainPoint(x, z);
      return new THREE.Vector3(p.x, mountainHeightAt(x, z) + 0.42, p.y);
    }),
    false,
    'centripetal',
    0.12
  );
  const exitSamples = mineExitCurve.getPoints(90);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetTrack(exitSamples, 1)), 80, 0.11, 6, false), mineRail));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetTrack(exitSamples, -1)), 80, 0.11, 6, false), mineRail));
  for (let i = 3; i < exitSamples.length - 2; i += 5) {
    const p = exitSamples[i];
    const before = exitSamples[i - 1];
    const after = exitSamples[i + 1];
    const sleeper = new THREE.Mesh(unitBox, mineSleeper);
    sleeper.scale.set(1.85, 0.13, 0.25);
    sleeper.position.set(p.x, p.y - 0.13, p.z);
    sleeper.rotation.y = Math.atan2(after.x - before.x, after.z - before.z);
    scene.add(sleeper);
  }

  const depotLocal = mountainPoint(0, 52.2);
  const depotY = mountainHeightAt(0, 52.2);
  const depotPlatform = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.55, 9),
    new THREE.MeshStandardMaterial({ color: '#77796f', roughness: 0.94 })
  );
  depotPlatform.position.set(depotLocal.x, depotY - 0.38, depotLocal.y + 2.2);
  scene.add(depotPlatform);
  const hopper = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.8, 3.8),
    new THREE.MeshStandardMaterial({ color: '#555d5d', metalness: 0.35, roughness: 0.78 })
  );
  hopper.position.set(depotLocal.x + 3.6, depotY + 0.75, depotLocal.y + 2.2);
  scene.add(hopper);
  const hopperMouth = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 0.12, 2.7),
    new THREE.MeshStandardMaterial({ color: '#171d1d', roughness: 1 })
  );
  hopperMouth.position.set(depotLocal.x + 3.6, depotY + 1.68, depotLocal.y + 2.2);
  scene.add(hopperMouth);

  const unloadingOre = [];
  for (let i = 0; i < 12; i += 1) {
    const s = 0.34 + (i % 3) * 0.08;
    const rock = new THREE.Mesh(unitRock, mineOreMaterial);
    const angle = i * 2.399;
    const radius = 0.45 + 0.34 * Math.sqrt(i);
    rock.position.set(
      depotLocal.x + 3.6 + Math.cos(angle) * radius,
      depotY + 0.7 + (i % 4) * 0.17,
      depotLocal.y + 2.2 + Math.sin(angle) * radius
    );
    rock.userData.targetScale = s * 0.72;
    rock.scale.setScalar(0.001);
    scene.add(rock);
    unloadingOre.push(rock);
  }

  const mineHaulRoutes = mineOreCarts.map((cart) => {
    const peak = mountainPeaks[cart.index];
    const entranceZ = peak.z + 10.8 + 1.85;
    const localRoute = [
      [peak.x, entranceZ],
      [peak.x, mineRailZ],
      [peak.x * 0.72, mineRailZ],
      [peak.x * 0.35, mineRailZ],
      [0, mineRailZ],
      [-8, 24], [0, 32], [8, 41], [0, 50],
    ];
    const points = localRoute.map(([x, z]) => {
      const p = mountainPoint(x, z);
      return new THREE.Vector3(p.x, mountainHeightAt(x, z) + 0.42, p.y);
    });
    points[0].copy(cart.start);
    return new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.08);
  });

  const dispatch = { active: 0, progress: 0, mode: 'outbound', unload: 0 };

  const updateMineCarts = (delta) => {
    const activeCart = mineOreCarts[dispatch.active];
    const activeRoute = mineHaulRoutes[dispatch.active];
    if (!activeCart || !activeRoute) return;

    const haulSpeed = 0.075;
    if (dispatch.mode === 'outbound') {
      dispatch.progress = Math.min(1, dispatch.progress + delta * haulSpeed);
      const point = activeRoute.getPointAt(dispatch.progress);
      const tangent = activeRoute.getTangentAt(Math.min(0.999, dispatch.progress));
      activeCart.group.position.copy(point);
      activeCart.group.rotation.y = Math.atan2(tangent.x, tangent.z);
      if (dispatch.progress >= 1) {
        dispatch.mode = 'unloading';
        dispatch.unload = 0;
      }
    } else if (dispatch.mode === 'unloading') {
      dispatch.unload = Math.min(1, dispatch.unload + delta * 0.42);
      activeCart.group.rotation.z = -0.48 * dispatch.unload;
      const fade = Math.max(0, 1 - dispatch.unload * 1.35);
      activeCart.oreLumps.forEach((rock) => {
        rock.scale.copy(rock.userData.baseScale).multiplyScalar(fade);
      });
      unloadingOre.forEach((rock, i) => {
        const reveal = Math.min(1, Math.max(0, (dispatch.unload - (i / 12) * 0.55) * 2.2));
        rock.scale.setScalar(Math.max(0.001, rock.userData.targetScale * reveal));
      });
      if (dispatch.unload >= 1) {
        dispatch.mode = 'returning';
        dispatch.progress = 1;
        activeCart.group.rotation.z = 0;
      }
    } else if (dispatch.mode === 'returning') {
      dispatch.progress = Math.max(0, dispatch.progress - delta * haulSpeed);
      const point = activeRoute.getPointAt(dispatch.progress);
      const tangent = activeRoute.getTangentAt(Math.max(0.001, dispatch.progress));
      activeCart.group.position.copy(point);
      activeCart.group.rotation.y = Math.atan2(-tangent.x, -tangent.z);
      if (dispatch.progress <= 0) {
        activeCart.group.position.copy(activeCart.start);
        activeCart.group.rotation.set(0, 0, 0);
        activeCart.oreLumps.forEach((rock) => rock.scale.copy(rock.userData.baseScale));
        dispatch.active = (dispatch.active + 1) % mineOreCarts.length;
        dispatch.progress = 0;
        dispatch.mode = 'outbound';
      }
    }
  };

  return { mountainRange, updateMineCarts };
}
