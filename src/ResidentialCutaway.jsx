import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function hashStr(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Building-type architectural palettes so every building class looks distinct
function getBuildingPalette(buildingType = 'home', buildingSeed = 0) {
  const t = String(buildingType || 'home').toLowerCase();
  if (t.includes('skyline') || t.includes('tower')) {
    return {
      shell: '#334155',
      slab: '#475569',
      wallVacant: '#cbd5e1',
      wallOwned: '#e2e8f0',
      wallSelf: '#dbeafe',
      floorHall: '#64748b',
      floorWood: '#6b4f3a',
      accent: '#38bdf8',
      skyTop: '#0b1d36',
      skyBot: '#1d4ed8',
      roof: '#1e293b',
    };
  }
  if (t.includes('large')) {
    return {
      shell: '#3b4a59',
      slab: '#526273',
      wallVacant: '#d8d3c9',
      wallOwned: '#e6dfd3',
      wallSelf: '#dceefe',
      floorHall: '#808b96',
      floorWood: '#8c623d',
      accent: '#22d3ee',
      skyTop: '#0f2238',
      skyBot: '#1e3a5f',
      roof: '#2c3a47',
    };
  }
  // Distinct subtle hue shifts for standard residential buildings
  const tints = [
    { shell: '#424f5c', slab: '#606d7a', wallVacant: '#d8d3c8', wallOwned: '#ece5d8', floorWood: '#9c6e44' },
    { shell: '#4a4a55', slab: '#686772', wallVacant: '#d6d4cf', wallOwned: '#eae6de', floorWood: '#8d6242' },
    { shell: '#3d5159', slab: '#5a6f78', wallVacant: '#d2d8d9', wallOwned: '#e4ebe8', floorWood: '#7f5b3f' },
  ];
  const pick = tints[Math.abs(Number(buildingSeed) || 0) % tints.length];
  return {
    ...pick,
    wallSelf: '#dff1ff',
    floorHall: '#87939e',
    accent: '#38bdf8',
    skyTop: '#0c1f36',
    skyBot: '#214568',
    roof: '#303b46',
  };
}

export default function ResidentialCutaway({
  floors = 5,
  units = [],
  currentUserId = null,
  buildingType = 'home',
  buildingSeed = 0,
  selectedFloor = null,
}) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const count = Math.max(1, Math.min(20, Number(floors) || 1));
    const palette = getBuildingPalette(buildingType, buildingSeed);

    const floorH = 1.68;
    const totalW = 6.2;
    const roofH = 0.38;
    const totalH = count * floorH;
    const depth = 2.6;
    const wallT = 0.14;
    const hallW = 2.05; // Left bay: stairwell + elevator shaft
    const roomW = totalW - hallW - wallT * 3;
    const hallCenterX = -totalW / 2 + wallT + hallW / 2;
    const dividerX = -totalW / 2 + wallT + hallW + wallT / 2;
    const roomCenterX = dividerX + wallT / 2 + roomW / 2;

    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.appendChild(renderer.domElement);

    const handleContextLost = (e) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Exact orthographic vertical mapping: frustum is relative to camera Y, so
    // [-halfH, +halfH] centered at y=halfH maps world [0, totalH+roofH] edge-to-edge!
    const halfW = (totalW + 0.24) / 2;
    const halfH = (totalH + roofH) / 2;
    const camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 40);
    camera.position.set(0, halfH, 12);
    camera.lookAt(0, halfH, 0);

    // Lighting for warm architectural interior & cool exterior shell
    scene.add(new THREE.HemisphereLight('#e0f2fe', '#1e293b', 1.65));
    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.8);
    keyLight.position.set(5, totalH + 6, 10);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.9);
    rimLight.position.set(-7, totalH * 0.6, 6);
    scene.add(rimLight);

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitSphere = new THREE.SphereGeometry(1, 12, 10);
    const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10);

    const matCache = new Map();
    const stdMat = (color, roughness = 0.78, metalness = 0.05, emissive = '#000000', emissiveIntensity = 0) => {
      const key = `${color}|${roughness}|${metalness}|${emissive}|${emissiveIntensity}`;
      if (!matCache.has(key)) {
        matCache.set(key, new THREE.MeshStandardMaterial({
          color, roughness, metalness, emissive, emissiveIntensity,
        }));
      }
      return matCache.get(key);
    };

    const mShell = stdMat(palette.shell, 0.72, 0.12);
    const mSlab = stdMat(palette.slab, 0.68, 0.1);
    const mRoof = stdMat(palette.roof, 0.7, 0.15);
    const mHallFloor = stdMat(palette.floorHall, 0.62, 0.08);
    const mHallWall = stdMat('#c7ced6', 0.85, 0.02);
    const mStair = stdMat('#9aa6b2', 0.72, 0.06);
    const mRail = stdMat('#475569', 0.4, 0.6);
    const mElevFrame = stdMat('#334155', 0.35, 0.75);
    const mElevDoor = stdMat('#b8c4d0', 0.28, 0.72);
    const mElevGap = stdMat('#1e293b', 0.4, 0.5);
    const mElevLed = stdMat('#38bdf8', 0.2, 0.2, '#38bdf8', 1.4);
    const mWoodFloor = stdMat(palette.floorWood, 0.62, 0.06);
    const mDoor = stdMat('#8a5a36', 0.65, 0.05);
    const mDoorKnob = stdMat('#e2c078', 0.25, 0.85);
    const mBox = stdMat('#c49a6c', 0.86, 0.0);
    const mBoxDark = stdMat('#a97d50', 0.88, 0.0);
    const mTape = stdMat('#e5d5b5', 0.6, 0.0);
    const mSofa = stdMat('#64748b', 0.88, 0.0);
    const mSofaLight = stdMat('#7f8fa4', 0.86, 0.0);
    const mRug = stdMat('#475569', 0.94, 0.0);
    const mTable = stdMat('#7c5232', 0.58, 0.08);
    const mCabinet = stdMat('#f1f5f9', 0.52, 0.08);
    const mPlantPot = stdMat('#b4654a', 0.78, 0.0);
    const mLeaf = stdMat('#3d8b5a', 0.74, 0.0);
    const mWindowSky = stdMat(palette.skyBot, 0.2, 0.1, palette.skyBot, 0.55);
    const mWindowFrame = stdMat('#1e293b', 0.4, 0.5);
    const mLampGlow = stdMat('#fef3c7', 0.2, 0.0, '#fde68a', 1.5);
    const mCyanGlow = stdMat('#7dd3fc', 0.15, 0.1, '#38bdf8', 1.8);
    const mScreenGlow = stdMat('#60a5fa', 0.2, 0.1, '#38bdf8', 1.6);
    const mSkin = stdMat('#e0a984', 0.72, 0.0);
    const mHair = stdMat('#27272a', 0.8, 0.0);
    const mShirt = stdMat('#2563eb', 0.75, 0.0);
    const mShirtAlt = stdMat('#0d9488', 0.75, 0.0);
    const mPants = stdMat('#1e293b', 0.85, 0.0);
    const mArt1 = stdMat('#93c5fd', 0.5, 0.0, '#38bdf8', 0.25);
    const mArt2 = stdMat('#cbd5e1', 0.6, 0.0);

    const root = new THREE.Group();
    scene.add(root);
    const walkers = [];

    const addBox = (mat, x, y, z, sx, sy, sz, parent = root) => {
      const m = new THREE.Mesh(unitBox, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    };
    const addSphere = (mat, x, y, z, r, parent = root) => {
      const m = new THREE.Mesh(unitSphere, mat);
      m.position.set(x, y, z);
      m.scale.setScalar(r);
      parent.add(m);
      return m;
    };
    const addCyl = (mat, x, y, z, r, h, parent = root) => {
      const m = new THREE.Mesh(unitCyl, mat);
      m.position.set(x, y, z);
      m.scale.set(r, h, r);
      parent.add(m);
      return m;
    };

    const addMovingBoxes = (x0, floorY) => {
      // Neat stacked cardboard boxes in corner indicating vacant unit
      addBox(mBox, x0, floorY + 0.2, 0.12, 0.44, 0.36, 0.42);
      addBox(mTape, x0, floorY + 0.382, 0.12, 0.44, 0.015, 0.08);
      addBox(mBoxDark, x0 + 0.46, floorY + 0.17, 0.18, 0.38, 0.3, 0.38);
      addBox(mTape, x0 + 0.46, floorY + 0.322, 0.18, 0.38, 0.015, 0.07);
      addBox(mBoxDark, x0 + 0.18, floorY + 0.16, -0.32, 0.4, 0.32, 0.38);
      addBox(mBox, x0 + 0.08, floorY + 0.52, 0.1, 0.36, 0.28, 0.34);
      addBox(mTape, x0 + 0.08, floorY + 0.662, 0.1, 0.36, 0.015, 0.06);
      addBox(mBox, x0 + 0.44, floorY + 0.45, 0.18, 0.3, 0.24, 0.3);
    };

    const addPlant = (x, floorY, z) => {
      addCyl(mPlantPot, x, floorY + 0.13, z, 0.11, 0.22);
      addSphere(mLeaf, x, floorY + 0.34, z, 0.15);
      addSphere(mLeaf, x + 0.07, floorY + 0.41, z - 0.03, 0.1);
      addSphere(mLeaf, x - 0.07, floorY + 0.39, z + 0.04, 0.1);
    };

    const addWallWindow = (x, y, w, h, z) => {
      addBox(mWindowFrame, x, y, z, w + 0.08, h + 0.08, 0.06);
      addBox(mWindowSky, x, y, z + 0.018, w, h, 0.03);
      addBox(mWindowFrame, x, y, z + 0.035, 0.035, h, 0.025);
      addBox(mWindowFrame, x, y, z + 0.035, w, 0.03, 0.025);
    };

    const addSofa = (x, floorY, z, mat) => {
      addBox(mat, x, floorY + 0.17, z, 1.25, 0.28, 0.55);
      addBox(mat, x, floorY + 0.38, z - 0.21, 1.25, 0.32, 0.15);
      addBox(mat, x - 0.58, floorY + 0.27, z, 0.12, 0.24, 0.55);
      addBox(mat, x + 0.58, floorY + 0.27, z, 0.12, 0.24, 0.55);
    };

    // Build roof parapet & elevator penthouse
    addBox(mRoof, 0, totalH + 0.08, 0, totalW + 0.22, 0.18, depth + 0.14);
    addBox(mShell, hallCenterX + 0.25, totalH + 0.26, -0.25, 1.15, 0.24, 1.1);
    addBox(mCyanGlow, 0, totalH + 0.175, depth / 2 + 0.03, totalW + 0.22, 0.025, 0.03);

    // Side structural walls spanning full height
    addBox(mShell, -totalW / 2 + wallT / 2, totalH / 2, 0, wallT, totalH, depth);
    addBox(mShell, totalW / 2 - wallT / 2, totalH / 2, 0, wallT, totalH, depth);

    for (let f = 1; f <= count; f += 1) {
      const y = (f - 1) * floorH;
      const innerH = floorH - 0.12;
      const floorTop = y + 0.1;
      const ceilY = y + floorH - 0.06;

      const unit = units.find((u) => Number(u.floor_number) === f);
      const isOwned = Boolean(unit?.owner_id);
      const isMine = Boolean(isOwned && currentUserId && unit.owner_id === currentUserId);
      const isHighlighted = isMine || (selectedFloor !== null && Number(selectedFloor) === f);

      // Floor slab & ceiling soffit
      addBox(mSlab, 0, y + 0.05, 0, totalW, 0.1, depth);
      addBox(mHallFloor, hallCenterX, floorTop + 0.01, 0, hallW, 0.02, depth - 0.1);
      addBox(mWoodFloor, roomCenterX, floorTop + 0.01, 0, roomW, 0.02, depth - 0.1);

      // Back walls
      addBox(mHallWall, hallCenterX, y + floorH / 2, -depth / 2 + 0.06, hallW, innerH, 0.12);
      const roomWallMat = isMine ? stdMat(palette.wallSelf, 0.8, 0.02) : isOwned ? stdMat(palette.wallOwned, 0.82, 0.02) : stdMat(palette.wallVacant, 0.84, 0.02);
      addBox(roomWallMat, roomCenterX, y + floorH / 2, -depth / 2 + 0.06, roomW, innerH, 0.12);

      // Partition wall between stairwell/elevator hall and apartment interior + apartment entry door
      addBox(mShell, dividerX, y + floorH / 2, 0, wallT, innerH, depth - 0.06);
      addBox(mDoor, dividerX + wallT / 2 + 0.015, floorTop + 0.48, -0.35, 0.04, 0.94, 0.56);
      addSphere(mDoorKnob, dividerX + wallT / 2 + 0.04, floorTop + 0.44, -0.15, 0.03);

      // Ceiling lights
      if (isMine) {
        addBox(mCyanGlow, roomCenterX, ceilY - 0.02, 0, roomW - 0.35, 0.035, 0.85);
      } else {
        addBox(mLampGlow, roomCenterX - 0.8, ceilY - 0.02, -0.1, 0.42, 0.025, 0.16);
        addBox(mLampGlow, roomCenterX + 0.8, ceilY - 0.02, -0.1, 0.42, 0.025, 0.16);
      }
      addBox(mLampGlow, hallCenterX, ceilY - 0.02, 0.1, 0.36, 0.025, 0.14);

      // ---------- LEFT BAY: Stairwell + Elevator ----------
      const elevX = hallCenterX + 0.48;
      addBox(mElevFrame, elevX, floorTop + 0.52, -depth / 2 + 0.14, 0.68, 1.02, 0.08);
      addBox(mElevDoor, elevX - 0.145, floorTop + 0.48, -depth / 2 + 0.18, 0.27, 0.92, 0.04);
      addBox(mElevDoor, elevX + 0.145, floorTop + 0.48, -depth / 2 + 0.18, 0.27, 0.92, 0.04);
      addBox(mElevGap, elevX, floorTop + 0.48, -depth / 2 + 0.188, 0.02, 0.92, 0.04);
      addBox(mElevLed, elevX, floorTop + 1.06, -depth / 2 + 0.18, 0.18, 0.055, 0.03);

      // Stepped staircase flight & handrail on left side of hall
      const stairX0 = hallCenterX - 0.72;
      const steps = 6;
      for (let s = 0; s < steps; s += 1) {
        const sx = stairX0 + s * 0.135;
        const sy = floorTop + (s + 0.5) * (floorH / (steps + 1));
        addBox(mStair, sx, sy - 0.05, -0.35, 0.15, 0.1, 0.65);
      }
      const rail = addBox(mRail, stairX0 + 0.34, floorTop + 0.82, 0.0, 0.95, 0.03, 0.03);
      rail.rotation.z = 0.68;

      if (f % 2 === 1) {
        addPlant(hallCenterX - 0.78, floorTop, 0.55);
      }

      // ---------- RIGHT BAY: State-driven unit interior ----------
      if (!isOwned) {
        // Vacant unit: stacked cardboard moving boxes in corner
        const boxRight = f % 2 === 0;
        addMovingBoxes(boxRight ? roomCenterX + 0.72 : roomCenterX - 1.15, floorTop);
        addWallWindow(roomCenterX + (boxRight ? -0.5 : 0.5), floorTop + 0.78, 1.05, 0.68, -depth / 2 + 0.14);
      } else {
        // Owned unit: deterministic variety among 3 states (or premium cyan suite for player's own unit)
        const variant = isMine ? 3 : (hashStr(unit?.id || `${f}`) % 3);

        if (variant === 3) {
          // Player's OWN unit: modern gaming/living room with neon cyan glow
          addWallWindow(roomCenterX + 0.85, floorTop + 0.76, 1.15, 0.78, -depth / 2 + 0.14);
          addBox(mTable, roomCenterX - 0.95, floorTop + 0.36, -0.55, 1.05, 0.05, 0.45);
          addBox(mScreenGlow, roomCenterX - 1.12, floorTop + 0.56, -0.66, 0.36, 0.24, 0.04);
          addBox(mScreenGlow, roomCenterX - 0.72, floorTop + 0.56, -0.66, 0.34, 0.22, 0.04);
          addBox(mRug, roomCenterX + 0.65, floorTop + 0.025, 0.25, 1.45, 0.02, 0.88);
          addSofa(roomCenterX + 0.65, floorTop, -0.25, mSofaLight);
          addBox(mTable, roomCenterX + 0.65, floorTop + 0.15, 0.38, 0.56, 0.05, 0.3);
          addBox(mArt1, roomCenterX - 0.08, floorTop + 0.86, -depth / 2 + 0.14, 0.52, 0.38, 0.03);
          addPlant(roomCenterX + 1.46, floorTop, 0.2);
        } else if (variant === 0) {
          // State 1: Character sitting on sofa
          addWallWindow(roomCenterX + 0.82, floorTop + 0.76, 1.15, 0.78, -depth / 2 + 0.14);
          addBox(mRug, roomCenterX - 0.25, floorTop + 0.025, 0.2, 1.55, 0.02, 0.95);
          addSofa(roomCenterX - 0.25, floorTop, -0.25, mSofa);
          addBox(mTable, roomCenterX - 0.25, floorTop + 0.14, 0.36, 0.58, 0.05, 0.3);
          addBox(mArt2, roomCenterX - 0.25, floorTop + 0.86, -depth / 2 + 0.14, 0.62, 0.36, 0.03);
          addPlant(roomCenterX - 1.35, floorTop, 0.1);
          // Seated character on sofa
          addBox(mPants, roomCenterX - 0.2, floorTop + 0.29, -0.02, 0.28, 0.12, 0.32);
          addBox(mShirt, roomCenterX - 0.2, floorTop + 0.48, -0.14, 0.26, 0.32, 0.2);
          addSphere(mSkin, roomCenterX - 0.2, floorTop + 0.73, -0.14, 0.105);
          addSphere(mHair, roomCenterX - 0.2, floorTop + 0.78, -0.16, 0.102);
        } else if (variant === 1) {
          // State 2: Character walking inside unit + kitchen/dining table
          addWallWindow(roomCenterX - 0.6, floorTop + 0.76, 1.05, 0.72, -depth / 2 + 0.14);
          addBox(mCabinet, roomCenterX + 0.85, floorTop + 0.34, -0.45, 1.18, 0.66, 0.46);
          addBox(mCabinet, roomCenterX + 0.85, floorTop + 1.02, -0.68, 1.18, 0.4, 0.24);
          addBox(mTable, roomCenterX - 0.9, floorTop + 0.34, 0.12, 0.92, 0.05, 0.56);
          addBox(mTable, roomCenterX - 1.25, floorTop + 0.17, 0.12, 0.06, 0.34, 0.06);
          addBox(mTable, roomCenterX - 0.55, floorTop + 0.17, 0.12, 0.06, 0.34, 0.06);

          // Animated walking character group
          const walker = new THREE.Group();
          walker.position.set(roomCenterX, floorTop, 0.22);
          const legL = addBox(mPants, -0.06, 0.19, 0, 0.09, 0.36, 0.1, walker);
          const legR = addBox(mPants, 0.06, 0.19, 0, 0.09, 0.36, 0.1, walker);
          addBox(mShirtAlt, 0, 0.52, 0, 0.24, 0.34, 0.16, walker);
          addSphere(mSkin, 0, 0.78, 0, 0.1, walker);
          addSphere(mHair, 0, 0.82, -0.02, 0.098, walker);
          root.add(walker);
          walkers.push({ group: walker, legL, legR, minX: roomCenterX - 0.28, maxX: roomCenterX + 0.55, phase: f * 1.4 });
        } else {
          // State 3: Furnished home layout (dining + sofa + art + plant)
          addWallWindow(roomCenterX + 0.85, floorTop + 0.76, 1.12, 0.74, -depth / 2 + 0.14);
          addBox(mRug, roomCenterX + 0.62, floorTop + 0.025, 0.2, 1.38, 0.02, 0.86);
          addSofa(roomCenterX + 0.62, floorTop, -0.25, mSofaLight);
          addBox(mTable, roomCenterX - 0.92, floorTop + 0.34, 0.12, 0.92, 0.05, 0.55);
          addBox(mTable, roomCenterX - 1.24, floorTop + 0.17, 0.12, 0.06, 0.34, 0.06);
          addBox(mTable, roomCenterX - 0.6, floorTop + 0.17, 0.12, 0.06, 0.34, 0.06);
          addBox(mCabinet, roomCenterX - 0.18, floorTop + 0.55, -depth / 2 + 0.22, 0.36, 0.98, 0.24);
          addBox(mArt2, roomCenterX + 0.1, floorTop + 0.88, -depth / 2 + 0.14, 0.42, 0.32, 0.03);
          addPlant(roomCenterX + 1.45, floorTop, 0.15);
        }
      }

      // Highlighted glowing neon-cyan floor border for the player's own unit!
      if (isHighlighted) {
        const frame = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(totalW + 0.06, floorH - 0.02, depth + 0.06)),
          new THREE.LineBasicMaterial({ color: '#38bdf8', linewidth: 2 })
        );
        frame.position.set(0, y + floorH / 2, 0);
        root.add(frame);
        addBox(mCyanGlow, 0, y + 0.03, depth / 2 + 0.015, totalW + 0.06, 0.04, 0.03);
        addBox(mCyanGlow, 0, y + floorH - 0.03, depth / 2 + 0.015, totalW + 0.06, 0.04, 0.03);
      }
    }

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let raf = 0;
    const t0 = performance.now();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (document.hidden) return;
      const t = (performance.now() - t0) / 1000;
      for (const wk of walkers) {
        const s = Math.sin(t * 0.75 + wk.phase);
        wk.group.position.x = (wk.minX + wk.maxX) / 2 + s * ((wk.maxX - wk.minX) / 2);
        wk.legL.rotation.x = Math.sin(t * 4.5 + wk.phase) * 0.35;
        wk.legR.rotation.x = -Math.sin(t * 4.5 + wk.phase) * 0.35;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      unitBox.dispose();
      unitSphere.dispose();
      unitCyl.dispose();
      matCache.forEach((m) => m.dispose());
      scene.traverse((o) => {
        if (o.geometry && o.geometry !== unitBox && o.geometry !== unitSphere && o.geometry !== unitCyl) {
          o.geometry.dispose();
        }
        if (o.material && !matCache.has(o.material)) {
          const list = Array.isArray(o.material) ? o.material : [o.material];
          list.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [floors, units, currentUserId, buildingType, buildingSeed, selectedFloor]);

  return (
    <div
      ref={hostRef}
      className="nx-cutaway-canvas-host"
      aria-label="3D cutaway building view"
    />
  );
}
