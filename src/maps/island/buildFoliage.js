import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';
import {
  LAND_Y,
  RING_ROAD_RADIUS,
  WATER_Y,
  getIslandSignedDist,
  getTerrainHeight,
} from './islandMath.js';

/**
 * Reference #587 & #589 Organic Multi-Species Instanced Vegetation:
 * 1) Oak Tree (flared trunk + triple clustered irregular broadleaf crown)
 * 2) Alpine Pine Tree (tall bark trunk + 3 asymmetric evergreen tiers)
 * 3) Coconut Palm Tree (#587 curved trunk + coconut cluster + 6 drooping serrated palm fronds)
 * 4) Cherry Blossom Tree (#589 blush-pink multi-cluster park & plaza canopy)
 */
export function addIslandFoliage(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4a30', roughness: 0.94 });
  const darkTrunkMat = new THREE.MeshStandardMaterial({ color: '#4d3324', roughness: 0.92 });
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#8f7253', roughness: 0.9 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: '#5c4b23', roughness: 0.78 });

  const oakMats = ['#2d7536', '#3d8f44', '#5aa84d'].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 })
  );
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1f542d', roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: '#398a3b', roughness: 0.82 });
  const cherryMat = new THREE.MeshStandardMaterial({ color: '#f4a9c4', roughness: 0.84 });

  const oakSpots = [];
  const cherrySpots = [];
  const pineSpots = [];
  const palmSpots = [];

  // 1. Central Plaza & Ring Greenbelt Oaks + Cherry Blossoms (#589 Samples 1 & 4)
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    if (Math.abs(Math.sin(a * 2)) < 0.14) continue;
    const tx = Math.cos(a) * 16.9;
    const tz = Math.sin(a) * 16.9;
    const spot = { x: tx, y: LAND_Y + 0.1, z: tz, s: 0.88 + hash2(i, 1, 9) * 0.32, kind: i % 3, rot: hash2(i, 3, 5) * Math.PI * 2 };
    if (i % 4 === 0) cherrySpots.push(spot);
    else oakSpots.push(spot);
  }
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    if (Math.abs(Math.sin(a * 2)) < 0.12) continue;
    const rx = Math.cos(a) * (RING_ROAD_RADIUS - 3.6);
    const rz = Math.sin(a) * (RING_ROAD_RADIUS - 3.6);
    const spot = { x: rx, y: LAND_Y + 0.1, z: rz, s: 0.92 + hash2(i, 2, 11) * 0.38, kind: (i + 1) % 3, rot: hash2(i, 4, 7) * Math.PI * 2 };
    if (i % 6 === 0) cherrySpots.push(spot);
    else oakSpots.push(spot);
  }

  // Park pocket Oaks & Blossoms beside Burj Waterfront & Villas
  [
    [14.5, -14.0], [18.5, -11.5], [32.5, -24.5], [-10.0, -21.0],
    [-22.0, -14.0], [9.0, 21.0], [-10.0, 21.0], [16.5, 44.0], [-16.5, 44.0],
  ].forEach(([tx, tz], i) => {
    const spot = { x: tx, y: LAND_Y + 0.1, z: tz, s: 0.95 + (i % 3) * 0.12, kind: i % 3, rot: i * 1.1 };
    if (i % 2 === 0) cherrySpots.push(spot);
    else oakSpots.push(spot);
  });

  // 2. Dense NW Alpine Conifer Pines along lower/mid mountain slopes (#589 Sample 2 + #590 / #591)
  for (let i = 0; i < 270; i += 1) {
    const x = -85 + hash2(i, 1, 31) * 60;
    const z = -66 + hash2(i, 2, 37) * 70;
    const d = getIslandSignedDist(x, z);
    const distC = Math.hypot(x, z);
    if (d > -3.5 || distC < 47.0) continue;
    const y = getTerrainHeight(x, z);
    if (y > LAND_Y + 0.6 && y < 19.5) {
      pineSpots.push({ x, y, z, s: 0.92 + hash2(i, 3, 43) * 0.85, rot: hash2(i, 5, 19) * Math.PI * 2 });
    }
  }

  // 3. Reference #587 Coconut Palms curving along beaches, villas & waterfront boulevards
  for (let i = 0; i < 165; i += 1) {
    const a = (i / 165) * Math.PI * 2;
    if (a > -2.85 && a < -1.2) continue;
    if (a > 0.28 && a < 0.85) continue;
    let r = 52;
    while (r < 96 && getIslandSignedDist(Math.cos(a) * r, Math.sin(a) * r) < -3.4) {
      r += 1.2;
    }
    const px = Math.cos(a) * (r - 1.5 + (hash2(i, 4, 19) - 0.5) * 4.0);
    const pz = Math.sin(a) * (r - 1.5 + (hash2(i, 5, 23) - 0.5) * 4.0);
    const py = getTerrainHeight(px, pz);
    if (py > WATER_Y + 0.85 && py < 3.0) {
      palmSpots.push({
        x: px,
        y: py,
        z: pz,
        s: 0.9 + hash2(i, 6, 29) * 0.42,
        lean: 0.14 + hash2(i, 7, 31) * 0.16,
        rot: hash2(i, 8, 41) * Math.PI * 2,
      });
    }
  }
  for (let i = 0; i < 60; i += 1) {
    const x = -70 + hash2(i, 9, 53) * 52;
    const z = 14 + hash2(i, 10, 59) * 46;
    const d = getIslandSignedDist(x, z);
    if (d < -3.0 && Math.hypot(x, z) > 48.0) {
      const py = getTerrainHeight(x, z);
      if (py < 2.2) {
        palmSpots.push({ x, y: py, z, s: 0.86 + hash2(i, 11, 61) * 0.34, lean: 0.16, rot: i * 1.1 });
      }
    }
  }

  const dummy = new THREE.Object3D();

  // Multi-cluster Oak helper (#589 Sample 1)
  if (oakSpots.length > 0) {
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.2, 1.5, 7), trunkMat, oakSpots.length);
    trunks.castShadow = true;
    const canopyClusters = [0, 1, 2].map((k) => {
      const list = oakSpots.filter((t) => t.kind === k);
      const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 1), oakMats[k], list.length * 3);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return { list, mesh };
    });

    oakSpots.forEach((t, idx) => {
      dummy.position.set(t.x, t.y + 0.75 * t.s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    scene.add(trunks);

    const offsets = [
      [0, 2.05, 0, 1.15],
      [0.45, 1.72, 0.32, 0.88],
      [-0.42, 1.68, -0.35, 0.85],
    ];
    canopyClusters.forEach(({ list, mesh }) => {
      let cIdx = 0;
      list.forEach((t) => {
        const ca = Math.cos(t.rot);
        const sa = Math.sin(t.rot);
        offsets.forEach(([ox, oy, oz, os]) => {
          dummy.position.set(t.x + (ca * ox - sa * oz) * t.s, t.y + oy * t.s, t.z + (sa * ox + ca * oz) * t.s);
          dummy.rotation.set(0.1, t.rot, 0);
          dummy.scale.set(t.s * os * 1.12, t.s * os * 0.9, t.s * os * 1.12);
          dummy.updateMatrix();
          mesh.setMatrixAt(cIdx, dummy.matrix);
          cIdx += 1;
        });
      });
      mesh.instanceMatrix.needsUpdate = true;
      scene.add(mesh);
    });
  }

  // Multi-cluster Cherry Blossom Trees (#589 Sample 4)
  if (cherrySpots.length > 0) {
    const cTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.19, 1.45, 7), darkTrunkMat, cherrySpots.length);
    const cCrowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.76, 1), cherryMat, cherrySpots.length * 3);
    cTrunks.castShadow = true;
    cCrowns.castShadow = true;

    const offsets = [
      [0, 1.95, 0, 1.12],
      [0.44, 1.68, -0.3, 0.86],
      [-0.42, 1.66, 0.32, 0.84],
    ];
    let cIdx = 0;
    cherrySpots.forEach((t, idx) => {
      dummy.position.set(t.x, t.y + 0.72 * t.s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      cTrunks.setMatrixAt(idx, dummy.matrix);

      const ca = Math.cos(t.rot);
      const sa = Math.sin(t.rot);
      offsets.forEach(([ox, oy, oz, os]) => {
        dummy.position.set(t.x + (ca * ox - sa * oz) * t.s, t.y + oy * t.s, t.z + (sa * ox + ca * oz) * t.s);
        dummy.scale.set(t.s * os * 1.18, t.s * os * 0.84, t.s * os * 1.18);
        dummy.updateMatrix();
        cCrowns.setMatrixAt(cIdx, dummy.matrix);
        cIdx += 1;
      });
    });
    cTrunks.instanceMatrix.needsUpdate = true;
    cCrowns.instanceMatrix.needsUpdate = true;
    scene.add(cTrunks, cCrowns);
  }

  // Tiered Mountain Conifer Pines (#589 Sample 2)
  if (pineSpots.length > 0) {
    const pTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.21, 1.45, 6), trunkMat, pineSpots.length);
    const pLow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.18, 2.05, 7), pineMat, pineSpots.length);
    const pMid = new THREE.InstancedMesh(new THREE.ConeGeometry(0.92, 1.85, 7), pineMat, pineSpots.length);
    const pTop = new THREE.InstancedMesh(new THREE.ConeGeometry(0.62, 1.55, 7), pineMat, pineSpots.length);
    pLow.castShadow = true;
    pMid.castShadow = true;
    pTop.castShadow = true;

    pineSpots.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 0.72 * p.s, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      pTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 1.85 * p.s, p.z);
      dummy.updateMatrix();
      pLow.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 2.8 * p.s, p.z);
      dummy.updateMatrix();
      pMid.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 3.65 * p.s, p.z);
      dummy.updateMatrix();
      pTop.setMatrixAt(i, dummy.matrix);
    });
    [pTrunks, pLow, pMid, pTop].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    scene.add(pTrunks, pLow, pMid, pTop);
  }

  // Reference #587 Coconut Palms (curved trunk + coconut bunch + 6 arching fronds)
  if (palmSpots.length > 0) {
    const palmTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.22, 3.4, 7), palmTrunkMat, palmSpots.length);
    const coconuts = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), coconutMat, palmSpots.length);
    const frondCount = palmSpots.length * 6;
    const fronds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 0.55, 5), palmFrondMat, frondCount);
    palmTrunks.castShadow = true;
    fronds.castShadow = true;

    let fIdx = 0;
    palmSpots.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 1.6 * p.s, p.z);
      dummy.rotation.set(p.lean, p.rot, p.lean * 0.65);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      palmTrunks.setMatrixAt(i, dummy.matrix);

      const topX = p.x + Math.sin(p.lean) * 0.52 * p.s;
      const topY = p.y + 3.28 * p.s;
      const topZ = p.z + Math.sin(p.lean * 0.65) * 0.4 * p.s;

      dummy.position.set(topX, topY - 0.16 * p.s, topZ);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      coconuts.setMatrixAt(i, dummy.matrix);

      for (let f = 0; f < 6; f += 1) {
        const fa = p.rot + (f / 6) * Math.PI * 2;
        dummy.position.set(topX + Math.cos(fa) * 0.68 * p.s, topY, topZ + Math.sin(fa) * 0.68 * p.s);
        dummy.rotation.set(0.45, fa, 0.16);
        dummy.scale.set(p.s * 1.15, p.s * 0.48, p.s * 0.38);
        dummy.updateMatrix();
        fronds.setMatrixAt(fIdx, dummy.matrix);
        fIdx += 1;
      }
    });
    [palmTrunks, coconuts, fronds].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    scene.add(palmTrunks, coconuts, fronds);
  }
}
