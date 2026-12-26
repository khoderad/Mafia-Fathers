import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';
import {
  LAND_Y,
  RING_ROAD_RADIUS,
  WATER_Y,
  getIslandSignedDist,
  getTerrainHeight,
} from './islandMath.js';

export function addIslandFoliage(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4d33', roughness: 0.94 });
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#8f7253', roughness: 0.9 });
  const broadleafMats = ['#2d7536', '#3d8f44', '#5aa84d'].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 })
  );
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1f542d', roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: '#398a3b', roughness: 0.82 });

  const broadleafSpots = [];
  const pineSpots = [];
  const palmSpots = [];

  // 1. Continuous Inner & Outer Ring Park Greenbelts & Boulevard Trees
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    // Skip main cardinal road apertures
    if (Math.abs(Math.sin(a * 2)) < 0.14) continue;
    const tx = Math.cos(a) * 16.9;
    const tz = Math.sin(a) * 16.9;
    broadleafSpots.push({ x: tx, y: LAND_Y + 0.1, z: tz, s: 0.85 + hash2(i, 1, 9) * 0.35, kind: i % 3 });
  }
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    if (Math.abs(Math.sin(a * 2)) < 0.12) continue;
    const rx = Math.cos(a) * (RING_ROAD_RADIUS - 3.6);
    const rz = Math.sin(a) * (RING_ROAD_RADIUS - 3.6);
    broadleafSpots.push({ x: rx, y: LAND_Y + 0.1, z: rz, s: 0.9 + hash2(i, 2, 11) * 0.4, kind: (i + 1) % 3 });
  }

  // 2. Dense NW Alpine Conifer Forest covering lower slopes cleanly outside road ribbon
  for (let i = 0; i < 240; i += 1) {
    const x = -84 + hash2(i, 1, 31) * 58;
    const z = -66 + hash2(i, 2, 37) * 70;
    const d = getIslandSignedDist(x, z);
    const distC = Math.hypot(x, z);
    if (d > -3.5 || distC < 47.0) continue;
    const y = getTerrainHeight(x, z);
    if (y > LAND_Y + 0.6 && y < 19.5) {
      pineSpots.push({ x, y, z, s: 0.9 + hash2(i, 3, 43) * 0.85 });
    }
  }

  // 3. Lush Coastal Palm Fringes along sandy coves, Villa Riviera & East Boardwalk Promenade
  for (let i = 0; i < 160; i += 1) {
    const a = (i / 160) * Math.PI * 2;
    // Skip NW mountain cliffs and SE concrete port interior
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
        s: 0.9 + hash2(i, 6, 29) * 0.45,
        lean: (hash2(i, 7, 31) - 0.5) * 0.24,
        rot: hash2(i, 8, 41) * Math.PI * 2,
      });
    }
  }
  // Extra Villa Neighborhood & Waterfront Palms
  for (let i = 0; i < 65; i += 1) {
    const x = -70 + hash2(i, 9, 53) * 52;
    const z = 14 + hash2(i, 10, 59) * 46;
    const d = getIslandSignedDist(x, z);
    if (d < -3.0 && Math.hypot(x, z) > 48.0) {
      const py = getTerrainHeight(x, z);
      if (py < 2.2) {
        palmSpots.push({ x, y: py, z, s: 0.85 + hash2(i, 11, 61) * 0.35, lean: 0.12, rot: i * 1.1 });
      }
    }
  }

  const dummy = new THREE.Object3D();

  // Instanced Broadleaf Trees (grouped across 3 rich canopy greens)
  if (broadleafSpots.length > 0) {
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 1.45, 7), trunkMat, broadleafSpots.length);
    trunks.castShadow = true;
    const canopyClusters = [0, 1, 2].map((k) => {
      const groupList = broadleafSpots.filter((t) => t.kind === k);
      const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.95, 1), broadleafMats[k], groupList.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return { groupList, mesh };
    });

    broadleafSpots.forEach((t, idx) => {
      dummy.position.set(t.x, t.y + 0.72 * t.s, t.z);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    scene.add(trunks);

    canopyClusters.forEach(({ groupList, mesh }) => {
      groupList.forEach((t, idx) => {
        dummy.position.set(t.x, t.y + 1.82 * t.s, t.z);
        dummy.rotation.set(0, idx * 1.3, 0);
        dummy.scale.set(t.s * 1.1, t.s * 0.92, t.s * 1.1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      scene.add(mesh);
    });
  }

  // Instanced Mountain Conifer Pines (two-tier cones + trunks)
  if (pineSpots.length > 0) {
    const pTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 6), trunkMat, pineSpots.length);
    const pLower = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 2.3, 7), pineMat, pineSpots.length);
    const pUpper = new THREE.InstancedMesh(new THREE.ConeGeometry(0.82, 1.9, 7), pineMat, pineSpots.length);
    pLower.castShadow = true;
    pUpper.castShadow = true;
    pineSpots.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 0.65 * p.s, p.z);
      dummy.rotation.set(0, i * 0.5, 0);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      pTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 2.0 * p.s, p.z);
      dummy.updateMatrix();
      pLower.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 3.1 * p.s, p.z);
      dummy.updateMatrix();
      pUpper.setMatrixAt(i, dummy.matrix);
    });
    [pTrunks, pLower, pUpper].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    scene.add(pTrunks, pLower, pUpper);
  }

  // Instanced Coastal Palms (curved trunks + multi-frond crowns)
  if (palmSpots.length > 0) {
    const palmTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.22, 3.3, 7), palmTrunkMat, palmSpots.length);
    const crownCount = palmSpots.length * 4;
    const fronds = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 0.65, 5), palmFrondMat, crownCount);
    palmTrunks.castShadow = true;
    fronds.castShadow = true;

    let fIdx = 0;
    palmSpots.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 1.55 * p.s, p.z);
      dummy.rotation.set(p.lean, p.rot, p.lean * 0.6);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      palmTrunks.setMatrixAt(i, dummy.matrix);

      const topX = p.x + Math.sin(p.lean) * 0.45 * p.s;
      const topY = p.y + 3.22 * p.s;
      const topZ = p.z + Math.sin(p.lean * 0.6) * 0.35 * p.s;
      for (let f = 0; f < 4; f += 1) {
        const fa = p.rot + (f / 4) * Math.PI * 2;
        dummy.position.set(topX + Math.cos(fa) * 0.55 * p.s, topY, topZ + Math.sin(fa) * 0.55 * p.s);
        dummy.rotation.set(0.35, fa, 0.15);
        dummy.scale.set(p.s * 1.1, p.s * 0.55, p.s * 0.42);
        dummy.updateMatrix();
        fronds.setMatrixAt(fIdx, dummy.matrix);
        fIdx += 1;
      }
    });
    palmTrunks.instanceMatrix.needsUpdate = true;
    fronds.instanceMatrix.needsUpdate = true;
    scene.add(palmTrunks, fronds);
  }
}
