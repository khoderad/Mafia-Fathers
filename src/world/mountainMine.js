import * as THREE from 'three';
import { fbm2, ridgedFbm2, hash2 } from './materials.js';

export function addMountainAndMine(scene, landMaterial, textures = null) {
  const mountainPeninsulaShape = new THREE.Shape();
  mountainPeninsulaShape.moveTo(42, 38);
  mountainPeninsulaShape.bezierCurveTo(49, 48, 57, 65, 73, 78);
  mountainPeninsulaShape.bezierCurveTo(91, 91, 113, 83, 119, 63);
  mountainPeninsulaShape.bezierCurveTo(125, 43, 114, 19, 96, 10);
  mountainPeninsulaShape.bezierCurveTo(78, 2, 57, 12, 47, 25);
  mountainPeninsulaShape.quadraticCurveTo(41, 31, 42, 38);
  const mountainPeninsulaGeometry = new THREE.ExtrudeGeometry(mountainPeninsulaShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelSize: 0.35,
    bevelThickness: 0.14,
    bevelSegments: 2,
    curveSegments: 20,
  });
  mountainPeninsulaGeometry.rotateX(-Math.PI / 2);
  const mountainPeninsula = new THREE.Mesh(mountainPeninsulaGeometry, landMaterial);
  mountainPeninsula.position.y = -1.17;
  mountainPeninsula.receiveShadow = true;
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
      const sharpPeak = Math.exp(-(Math.abs(dx) ** 1.52) - Math.abs(dz) ** 1.58);
      const subsidiaryRidge =
        0.2 *
        Math.exp(
          -(((x - p.x - (index - 1) * 3.4) / 4.0) ** 2) - ((z - p.z + 7.2) / 7.8) ** 2
        );
      peaks += p.height * (sharpPeak + subsidiaryRidge);
    });
    let oreRidges = 0;
    oreFoothills.forEach((hill) => {
      const dx = (x - hill.x) / hill.width;
      const dz = (z - hill.z) / hill.depth;
      oreRidges += hill.height * Math.exp(-(Math.abs(dx) ** 1.6) - Math.abs(dz) ** 1.65);
    });
    const foothill = 2.8 * Math.exp(-(((z - 2) / 20) ** 2)) * Math.exp(-((x / 33) ** 6));
    // Ridged FBM crags + geological terracing for natural jagged mountain silhouettes.
    const ridgeA = ridgedFbm2(x * 0.085 + 3.1, z * 0.085 - 1.7, 3, 12.4);
    const ridgeB = fbm2(x * 0.21 - 5.2, z * 0.21 + 4.3, 3, 27.8);
    const cragStrength = 0.25 + Math.min(1, (backbone + peaks + oreRidges) / 18) * 3.4;
    const rawRelief = backbone + foothill + peaks + oreRidges;
    const strataStep = rawRelief > 7 ? Math.sin(rawRelief * 0.58 + ridgeB * 1.4) * 0.28 : 0;
    // Keep mine corridor near z=17 relatively calm so rails hug cleanly.
    const railCalm = 1 - smoothMountain(4.0, 0.5, Math.abs(z - 17)) * 0.68;
    const relief = rawRelief + (ridgeA * 1.35 + (ridgeB - 0.5) * 0.95) * cragStrength * railCalm + strataStep * railCalm;
    return baseY + Math.max(0, relief) * footprint;
  };

  // High-detail geological mesh (108 x 148) with UVs for rock strata bump & crisp shading.
  const mountainColumns = 108;
  const mountainRows = 148;
  const mountainPositions = [];
  const mountainColors = [];
  const mountainUvs = [];
  const mountainIndices = [];

  const grassColor = new THREE.Color('#4f7443');
  const darkPineSlope = new THREE.Color('#395c34');
  const mossColor = new THREE.Color('#6f8b4e');
  const screeColor = new THREE.Color('#8e8673');
  const limestoneColor = new THREE.Color('#c6baa0');
  const slateColor = new THREE.Color('#626a6d');
  const graniteCapColor = new THREE.Color('#e1dbd0');
  const shallowWaterColor = new THREE.Color('#4c9da5');
  const deepWaterColor = new THREE.Color('#195d74');
  const sandColor = new THREE.Color('#ceb98e');

  const tmpRock = new THREE.Color();
  const tmpColor = new THREE.Color();
  const tmpShore = new THREE.Color();

  for (let row = 0; row < mountainRows; row += 1) {
    const vr = row / (mountainRows - 1);
    const z = -30 + vr * 92;
    for (let col = 0; col < mountainColumns; col += 1) {
      const uc = col / (mountainColumns - 1);
      const x = -34 + uc * 68;
      const world = mountainPoint(x, z);
      const radial = Math.sqrt((x / 31) ** 2 + (z / 60) ** 2);
      const rawY = mountainHeightAt(x, z);
      const edgeFade = 1 - smoothMountain(0.88, 1.12, radial);
      const y = THREE.MathUtils.lerp(-2.39, rawY, edgeFade);
      mountainPositions.push(world.x, y, world.y);
      mountainUvs.push(uc, vr);

      const dx = (mountainHeightAt(x + 0.32, z) - mountainHeightAt(x - 0.32, z)) / 0.64;
      const dz = (mountainHeightAt(x, z + 0.32) - mountainHeightAt(x, z - 0.32)) / 0.64;
      const slope = Math.hypot(dx, dz);
      const localRelief = Math.max(0, y - (-2.52 + smoothMountain(-27, -9, z) * 2.62));
      const strataBand = Math.sin(localRelief * 1.1 + fbm2(x * 0.16, z * 0.16, 2, 5.1) * 3.0) * 0.5 + 0.5;
      const rockMix = THREE.MathUtils.clamp(
        Math.max(
          smoothMountain(3.2, 12.0, localRelief) * 0.96,
          smoothMountain(0.45, 1.15, slope) * 0.88
        ),
        0,
        0.99
      );

      tmpRock.copy(limestoneColor).lerp(slateColor, 0.25 + 0.42 * strataBand);
      if (localRelief > 2.5 && localRelief < 11 && slope > 0.4) {
        tmpRock.lerp(screeColor, 0.35);
      }
      // Subtle ambient occlusion darkening in deep gullies.
      const gullyAo = THREE.MathUtils.clamp(0.84 + (slope * 0.08) + smoothMountain(8, 28, localRelief) * 0.12, 0.72, 1.0);
      tmpColor.copy(grassColor).lerp(darkPineSlope, smoothMountain(1.5, 6.5, localRelief) * 0.55);
      tmpColor.lerp(tmpRock, rockMix);
      const mossPatch = fbm2(x * 0.2 + 1.3, z * 0.2 - 2.1, 2, 41.2);
      if (localRelief > 2.2 && localRelief < 20 && mossPatch > 0.52 && slope < 1.15) {
        tmpColor.lerp(mossColor, (mossPatch - 0.52) * 0.85);
      }
      // High pale-limestone / dusted ridge caps on the tall peaks.
      const capMix = smoothMountain(24, 38, localRelief) * (1 - smoothMountain(1.2, 2.2, slope) * 0.35);
      tmpColor.lerp(graniteCapColor, capMix * 0.82);
      tmpColor.multiplyScalar(gullyAo);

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
  mountainGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(mountainUvs, 2));
  mountainGeometry.setIndex(mountainIndices);
  mountainGeometry.computeVertexNormals();
  const mountainRange = new THREE.Mesh(
    mountainGeometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: textures?.rockDetailMap || null,
      bumpMap: textures?.rockBump || null,
      bumpScale: 0.42,
      roughness: 0.92,
      metalness: 0.03,
      side: THREE.DoubleSide,
    })
  );
  mountainRange.name = 'limestone-peaks-and-ore-foothills';
  mountainRange.castShadow = true;
  mountainRange.receiveShadow = true;
  scene.add(mountainRange);

  // Scatter natural rock boulders & alpine pines across the lower mountain slopes (InstancedMesh).
  const boulderGeo = new THREE.DodecahedronGeometry(0.65, 1);
  // Perturb boulder vertices once for organic angular rocks.
  const bPos = boulderGeo.attributes.position;
  for (let i = 0; i < bPos.count; i += 1) {
    const vx = bPos.getX(i);
    const vy = bPos.getY(i);
    const vz = bPos.getZ(i);
    const n = 0.78 + hash2(vx * 3.1, vz * 2.7 + vy, 88) * 0.42;
    bPos.setXYZ(i, vx * n, vy * n * 0.78, vz * n);
  }
  boulderGeo.computeVertexNormals();
  const boulderMat = new THREE.MeshStandardMaterial({
    color: '#9e9788',
    bumpMap: textures?.rockBump || null,
    bumpScale: 0.16,
    roughness: 0.94,
  });

  const pineTrunkGeo = new THREE.CylinderGeometry(0.08, 0.15, 0.95, 6);
  const pineTierGeoA = new THREE.ConeGeometry(0.75, 1.4, 7);
  const pineTierGeoB = new THREE.ConeGeometry(0.56, 1.25, 7);
  const pineTierGeoC = new THREE.ConeGeometry(0.36, 1.0, 7);
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.96 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });

  const boulderMatrices = [];
  const boulderColors = [];
  const pineTransforms = [];
  const tmpDummy = new THREE.Object3D();

  for (let i = 0; i < 62; i += 1) {
    const lx = (hash2(i, 1, 301) - 0.5) * 56;
    const lz = -16 + hash2(i, 2, 302) * 66;
    if (Math.abs(lz - 17) < 4.5 && Math.abs(lx) < 22) continue;
    const rad = Math.sqrt((lx / 30) ** 2 + (lz / 56) ** 2);
    if (rad > 0.92) continue;
    const h = mountainHeightAt(lx, lz);
    if (h < 0.25 || h > 16) continue;
    const wp = mountainPoint(lx, lz);
    const s = 0.55 + hash2(i, 3, 303) * 1.45;
    tmpDummy.position.set(wp.x, h - 0.12 * s, wp.y);
    tmpDummy.rotation.set(hash2(i, 4, 304) * 0.5, hash2(i, 5, 305) * Math.PI * 2, hash2(i, 6, 306) * 0.5);
    tmpDummy.scale.set(s * 1.15, s * 0.72, s * 0.95);
    tmpDummy.updateMatrix();
    boulderMatrices.push(tmpDummy.matrix.clone());
    boulderColors.push(new THREE.Color(i % 3 === 0 ? '#787b78' : i % 2 === 0 ? '#a89f8d' : '#c0b49c'));
  }

  for (let i = 0; i < 72; i += 1) {
    const lx = (hash2(i, 1, 411) - 0.5) * 52;
    const lz = -12 + hash2(i, 2, 412) * 62;
    if (Math.abs(lz - 17) < 5.2 && Math.abs(lx) < 22) continue;
    if (Math.abs(lx) < 12 && lz > 20 && lz < 54) continue; // Keep mine switchback clear
    const rad = Math.sqrt((lx / 29) ** 2 + (lz / 54) ** 2);
    if (rad > 0.88) continue;
    const h = mountainHeightAt(lx, lz);
    if (h < 0.35 || h > 12.5) continue;
    const wp = mountainPoint(lx, lz);
    const scale = 0.78 + hash2(i, 3, 413) * 0.75;
    pineTransforms.push({ x: wp.x, y: h - 0.12, z: wp.y, scale, seed: i });
  }

  if (boulderMatrices.length) {
    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderMatrices.length);
    boulderMatrices.forEach((m, i) => {
      boulders.setMatrixAt(i, m);
      boulders.setColorAt(i, boulderColors[i]);
    });
    boulders.instanceMatrix.needsUpdate = true;
    boulders.instanceColor.needsUpdate = true;
    boulders.castShadow = true;
    boulders.receiveShadow = true;
    scene.add(boulders);
  }

  if (pineTransforms.length) {
    const n = pineTransforms.length;
    const trunks = new THREE.InstancedMesh(pineTrunkGeo, pineTrunkMat, n);
    const tierA = new THREE.InstancedMesh(pineTierGeoA, pineLeafMat, n);
    const tierB = new THREE.InstancedMesh(pineTierGeoB, pineLeafMat, n);
    const tierC = new THREE.InstancedMesh(pineTierGeoC, pineLeafMat, n);
    const pineShades = ['#2d5630', '#386839', '#244729', '#42703f'];

    pineTransforms.forEach((pt, i) => {
      const col = new THREE.Color(pineShades[pt.seed % pineShades.length]);
      tmpDummy.position.set(pt.x, pt.y + 0.45 * pt.scale, pt.z);
      tmpDummy.rotation.set(0, pt.seed * 0.7, 0);
      tmpDummy.scale.setScalar(pt.scale);
      tmpDummy.updateMatrix();
      trunks.setMatrixAt(i, tmpDummy.matrix);

      tmpDummy.position.set(pt.x, pt.y + 1.35 * pt.scale, pt.z);
      tmpDummy.updateMatrix();
      tierA.setMatrixAt(i, tmpDummy.matrix);
      tierA.setColorAt(i, col);

      tmpDummy.position.set(pt.x, pt.y + 2.15 * pt.scale, pt.z);
      tmpDummy.updateMatrix();
      tierB.setMatrixAt(i, tmpDummy.matrix);
      tierB.setColorAt(i, col.clone().multiplyScalar(1.08));

      tmpDummy.position.set(pt.x, pt.y + 2.85 * pt.scale, pt.z);
      tmpDummy.updateMatrix();
      tierC.setMatrixAt(i, tmpDummy.matrix);
      tierC.setColorAt(i, col.clone().multiplyScalar(1.16));
    });
    [trunks, tierA, tierB, tierC].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    });
  }

  // Shared geometries & materials for mines, rails, and ore wagons.
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitRock = new THREE.DodecahedronGeometry(1, 1);
  const unitLamp = new THREE.SphereGeometry(0.14, 10, 8);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
  const axleGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.95, 10);

  const mineStone = new THREE.MeshStandardMaterial({ color: '#827d70', bumpMap: textures?.rockBump || null, bumpScale: 0.14, roughness: 0.96 });
  const mineStoneLight = new THREE.MeshStandardMaterial({ color: '#aaa18c', bumpMap: textures?.rockBump || null, bumpScale: 0.12, roughness: 0.94 });
  const mineStoneShadow = new THREE.MeshStandardMaterial({ color: '#514f48', roughness: 0.98 });
  const mineDark = new THREE.MeshStandardMaterial({ color: '#070c10', roughness: 1, side: THREE.DoubleSide });
  const mineRail = new THREE.MeshStandardMaterial({ color: '#3b4548', metalness: 0.65, roughness: 0.42 });
  const mineSleeper = new THREE.MeshStandardMaterial({ color: '#59442e', map: textures?.woodMap || null, roughness: 0.94 });
  const mineTimber = new THREE.MeshStandardMaterial({ color: '#6b4c30', map: textures?.woodMap || null, bumpMap: textures?.woodBump || null, bumpScale: 0.08, roughness: 0.92 });
  const mineCartMetal = new THREE.MeshStandardMaterial({ color: '#4d3e31', metalness: 0.45, roughness: 0.68 });
  const mineOreMaterial = new THREE.MeshStandardMaterial({ color: '#8b8a7d', roughness: 0.72, metalness: 0.22 });
  const mineLampMaterial = new THREE.MeshStandardMaterial({ color: '#ffdf8c', emissive: '#ffa133', emissiveIntensity: 0.95 });
  mineLampMaterial.name = 'mf-mine-lamp';
  const spoilLeftMat = new THREE.MeshStandardMaterial({ color: '#77766b', roughness: 0.96 });
  const spoilRightMat = new THREE.MeshStandardMaterial({ color: '#9a907a', roughness: 0.96 });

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

    // Timber mine entrance bracing beams for authentic industrial craft.
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(unitBox, mineTimber);
      post.scale.set(0.32, 2.7, 0.34);
      post.position.set(point.x + side * 1.48, portalBase + 1.32, point.y + 0.16);
      post.castShadow = true;
      scene.add(post);
    }
    const headerBeam = new THREE.Mesh(unitBox, mineTimber);
    headerBeam.scale.set(3.45, 0.32, 0.4);
    headerBeam.position.set(point.x, portalBase + 2.68, point.y + 0.18);
    headerBeam.castShadow = true;
    scene.add(headerBeam);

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
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    });
    const caveLintel = new THREE.Mesh(unitRock, mineStoneShadow);
    caveLintel.position.set(point.x, portalBase + 2.83, point.y - 0.04);
    caveLintel.scale.set(2.15 * 0.78, 0.58 * 0.78, 0.85 * 0.78);
    scene.add(caveLintel);

    for (const side of [-1, 1]) {
      const lamp = new THREE.Mesh(unitLamp, mineLampMaterial);
      lamp.position.set(point.x + side * 1.52, portalBase + 1.75, point.y + 0.44);
      scene.add(lamp);
      const bracket = new THREE.Mesh(unitBox, mineRail);
      bracket.scale.set(0.12, 0.38, 0.12);
      bracket.position.set(point.x + side * 1.52, portalBase + 1.48, point.y + 0.44);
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
    // Two independent tracks: outbound and return. Each track has its own rail pair.
    const trackLaneOffset = 1.35;
    const offsetTrack = (points, laneSide, railSide) => points.map((p, i) => {
      const before = points[Math.max(0, i - 1)];
      const after = points[Math.min(points.length - 1, i + 1)];
      const tangent = new THREE.Vector2(after.x - before.x, after.z - before.z).normalize();
      const offset = laneSide * trackLaneOffset + railSide * 0.62;
      return new THREE.Vector3(p.x - tangent.y * offset, p.y + 0.08, p.z + tangent.x * offset);
    });
    for (const laneSide of [-1, 1]) {
      for (const railSide of [-1, 1]) {
        const railPoints = offsetTrack(branchPoints, laneSide, railSide);
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPoints, false, 'centripetal', 0.08), 36, 0.105, 6, false), mineRail));
      }
    }
    for (let i = 1; i < branchPoints.length - 1; i += 2) {
      const p = branchPoints[i];
      for (const laneSide of [-1, 1]) {
        const tangent = new THREE.Vector2(branchPoints[Math.min(branchPoints.length - 1, i + 1)].x - branchPoints[i - 1].x,
          branchPoints[Math.min(branchPoints.length - 1, i + 1)].z - branchPoints[i - 1].z).normalize();
        const tie = new THREE.Mesh(unitBox, mineSleeper);
        tie.scale.set(1.72, 0.12, 0.24);
        tie.position.set(p.x - tangent.y * laneSide * trackLaneOffset, p.y - 0.13, p.z + tangent.x * laneSide * trackLaneOffset);
        scene.add(tie);
      }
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
      m.castShadow = true;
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

    const cartOrigin = new THREE.Vector3(point.x + trackLaneOffset, cartY, cartZ);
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
      heap.receiveShadow = true;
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
  const trackLaneOffset = 1.35;
  const offsetTrack = (points, laneSide, railSide) =>
    points.map((p, i) => {
      const before = points[Math.max(0, i - 1)];
      const after = points[Math.min(points.length - 1, i + 1)];
      const tangent = new THREE.Vector2(after.x - before.x, after.z - before.z).normalize();
      const offset = laneSide * trackLaneOffset + railSide * 0.62;
      return new THREE.Vector3(p.x - tangent.y * offset, p.y + 0.08, p.z + tangent.x * offset);
    });
  for (const laneSide of [-1, 1]) {
    for (const railSide of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3(offsetTrack(railCurvePoints, laneSide, railSide));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.105, 6, false), mineRail));
    }
  }
  for (let x = -19.5; x <= 19.6; x += 1.8) {
    const z = mineRailZ + 0.12 * Math.sin(x * 0.12);
    const p = mountainPoint(x, z);
    const before = mountainPoint(Math.max(-19.5, x - 0.6), mineRailZ + 0.12 * Math.sin(Math.max(-19.5, x - 0.6) * 0.12));
    const after = mountainPoint(Math.min(19.6, x + 0.6), mineRailZ + 0.12 * Math.sin(Math.min(19.6, x + 0.6) * 0.12));
    const tangent = new THREE.Vector2(after.x - before.x, after.y - before.y).normalize();
    for (const laneSide of [-1, 1]) {
      const tie = new THREE.Mesh(unitBox, mineSleeper);
      tie.scale.set(0.24, 0.12, 1.75);
      tie.position.set(p.x - tangent.y * laneSide * trackLaneOffset, mountainHeightAt(x, z) + 0.12, p.y + tangent.x * laneSide * trackLaneOffset);
      tie.rotation.y = Math.atan2(-tangent.x, -tangent.y);
      scene.add(tie);
    }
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
  for (const laneSide of [-1, 1]) {
    for (const railSide of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3(offsetTrack(exitSamples, laneSide, railSide));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.11, 6, false), mineRail));
    }
  }
  for (let i = 3; i < exitSamples.length - 2; i += 5) {
    const p = exitSamples[i];
    const before = exitSamples[i - 1];
    const after = exitSamples[i + 1];
    const tangent = new THREE.Vector2(after.x - before.x, after.z - before.z).normalize();
    for (const laneSide of [-1, 1]) {
      const sleeper = new THREE.Mesh(unitBox, mineSleeper);
      sleeper.scale.set(1.85, 0.13, 0.25);
      sleeper.position.set(p.x - tangent.y * laneSide * trackLaneOffset, p.y - 0.13, p.z + tangent.x * laneSide * trackLaneOffset);
      sleeper.rotation.y = Math.atan2(-tangent.x, -tangent.y);
      scene.add(sleeper);
    }
  }

  const depotLocal = mountainPoint(0, 52.2);
  const depotY = mountainHeightAt(0, 52.2);
  const depotPlatform = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.55, 9),
    new THREE.MeshStandardMaterial({ color: '#77796f', map: textures?.sidewalkMap || null, roughness: 0.94 })
  );
  depotPlatform.position.set(depotLocal.x, depotY - 0.38, depotLocal.y + 2.2);
  depotPlatform.receiveShadow = true;
  scene.add(depotPlatform);
  const hopper = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.8, 3.8),
    new THREE.MeshStandardMaterial({ color: '#4d5b61', metalness: 0.55, roughness: 0.52 })
  );
  hopper.position.set(depotLocal.x + 3.6, depotY + 0.75, depotLocal.y + 2.2);
  hopper.castShadow = true;
  hopper.receiveShadow = true;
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
      point.x -= tangent.z * trackLaneOffset;
      point.z += tangent.x * trackLaneOffset;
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
      point.x += tangent.z * trackLaneOffset;
      point.z -= tangent.x * trackLaneOffset;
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
