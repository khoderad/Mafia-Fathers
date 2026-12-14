import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const palette = ['#d7b889', '#c98e69', '#a8b8b2', '#d5c8a7', '#8faeb5', '#b6a0c6', '#c5a16b'];

function roundedIsland(width, depth, radius) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 + radius, -depth / 2);
  shape.lineTo(width / 2 - radius, -depth / 2);
  shape.quadraticCurveTo(width / 2, -depth / 2, width / 2, -depth / 2 + radius);
  shape.lineTo(width / 2, depth / 2 - radius);
  shape.quadraticCurveTo(width / 2, depth / 2, width / 2 - radius, depth / 2);
  shape.lineTo(-width / 2 + radius, depth / 2);
  shape.quadraticCurveTo(-width / 2, depth / 2, -width / 2, depth / 2 - radius);
  shape.lineTo(-width / 2, -depth / 2 + radius);
  shape.quadraticCurveTo(-width / 2, -depth / 2, -width / 2 + radius, -depth / 2);
  return shape;
}

function addFlatPlane(scene, width, depth, y, material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function addInstancedCity(scene) {
  const columns = 6;
  const rows = 6;
  const blockWidth = 9.6;
  const blockDepth = 11.2;
  const road = 2.6;
  const worldWidth = columns * blockWidth + (columns + 1) * road;
  const worldDepth = rows * blockDepth + (rows + 1) * road;
  const firstX = -worldWidth / 2 + road + blockWidth / 2;
  const firstZ = -worldDepth / 2 + road + blockDepth / 2;

  const roadMaterial = new THREE.MeshStandardMaterial({ color: '#343a38', roughness: 0.96 });
  for (let c = 0; c <= columns; c += 1) {
    const x = -worldWidth / 2 + road / 2 + c * (blockWidth + road);
    addFlatPlane(scene, road, worldDepth, 0.42, roadMaterial).position.x = x;
  }
  for (let r = 0; r <= rows; r += 1) {
    const z = -worldDepth / 2 + road / 2 + r * (blockDepth + road);
    addFlatPlane(scene, worldWidth, road, 0.43, roadMaterial).position.z = z;
  }

  const dashMaterial = new THREE.MeshStandardMaterial({ color: '#d9c99c', roughness: 1 });
  const verticalDashCount = (columns + 1) * Math.ceil((worldDepth - 3) / 3.2);
  const verticalDashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.025, 0.72), dashMaterial, verticalDashCount);
  const horizontalDashCount = (rows + 1) * Math.ceil((worldWidth - 3) / 3.2);
  const horizontalDashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.025, 0.09), dashMaterial, horizontalDashCount);
  const dashDummy = new THREE.Object3D();
  let verticalIndex = 0;
  let horizontalIndex = 0;
  for (let c = 0; c <= columns; c += 1) {
    const x = -worldWidth / 2 + road / 2 + c * (blockWidth + road);
    for (let z = -worldDepth / 2 + 2; z < worldDepth / 2 - 1; z += 3.2) {
      dashDummy.position.set(x, 0.47, z);
      dashDummy.updateMatrix();
      verticalDashes.setMatrixAt(verticalIndex++, dashDummy.matrix);
    }
  }
  for (let r = 0; r <= rows; r += 1) {
    const z = -worldDepth / 2 + road / 2 + r * (blockDepth + road);
    for (let x = -worldWidth / 2 + 2; x < worldWidth / 2 - 1; x += 3.2) {
      dashDummy.position.set(x, 0.48, z);
      dashDummy.updateMatrix();
      horizontalDashes.setMatrixAt(horizontalIndex++, dashDummy.matrix);
    }
  }
  verticalDashes.count = verticalIndex;
  horizontalDashes.count = horizontalIndex;
  verticalDashes.instanceMatrix.needsUpdate = true;
  horizontalDashes.instanceMatrix.needsUpdate = true;
  scene.add(verticalDashes, horizontalDashes);

  const lotGeometry = new THREE.BoxGeometry(1, 0.18, 1);
  const lotMaterial = new THREE.MeshStandardMaterial({ color: '#719064', roughness: 1 });
  const lots = new THREE.InstancedMesh(lotGeometry, lotMaterial, 144);
  const dummy = new THREE.Object3D();
  const lotCenters = [];
  let lotIndex = 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const blockX = firstX + col * (blockWidth + road);
      const blockZ = firstZ + row * (blockDepth + road);
      for (let subRow = 0; subRow < 2; subRow += 1) {
        for (let subCol = 0; subCol < 2; subCol += 1) {
          const x = blockX + (subCol - 0.5) * (blockWidth / 2);
          const z = blockZ + (subRow - 0.5) * (blockDepth / 2);
          const lotWidth = blockWidth / 2 - 0.28;
          const lotDepth = blockDepth / 2 - 0.28;
          const isPark = lotIndex % 19 === 4 || lotIndex % 23 === 8;
          dummy.position.set(x, 0.58, z);
          dummy.scale.set(lotWidth, 1, lotDepth);
          dummy.updateMatrix();
          lots.setMatrixAt(lotIndex, dummy.matrix);
          lots.setColorAt(lotIndex, new THREE.Color(isPark ? '#567f52' : lotIndex % 3 ? '#809b70' : '#8aa477'));
          lotCenters.push({ x, z, lotWidth, lotDepth, isPark, index: lotIndex });
          lotIndex += 1;
        }
      }
    }
  }
  lots.instanceMatrix.needsUpdate = true;
  if (lots.instanceColor) lots.instanceColor.needsUpdate = true;
  scene.add(lots);

  const buildingGeometry = new THREE.BoxGeometry(1, 1, 1);
  const buildingMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84, metalness: 0.02 });
  const roofGeometry = new THREE.BoxGeometry(1, 1, 1);
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#46514d', roughness: 0.9 });
  const buildingCount = lotCenters.filter(lot => !lot.isPark && lot.index % 5 !== 0).length;
  const buildings = new THREE.InstancedMesh(buildingGeometry, buildingMaterial, buildingCount);
  const roofs = new THREE.InstancedMesh(roofGeometry, roofMaterial, buildingCount);
  const buildingColors = [];
  let buildingIndex = 0;

  lotCenters.forEach(lot => {
    if (lot.isPark || lot.index % 5 === 0) return;
    const seed = lot.index * 17 + 11;
    const width = 1.45 + (seed % 5) * 0.25;
    const depth = 1.65 + (seed % 4) * 0.28;
    const height = 2.2 + (seed % 7) * 0.72;
    const x = lot.x + ((seed % 3) - 1) * 0.22;
    const z = lot.z + (((seed >> 2) % 3) - 1) * 0.22;
    const color = new THREE.Color(palette[seed % palette.length]);
    buildingColors.push(color.clone());

    dummy.position.set(x, 0.72 + height / 2, z);
    dummy.scale.set(width, height, depth);
    dummy.rotation.set(0, (seed % 4) * Math.PI / 2, 0);
    dummy.updateMatrix();
    buildings.setMatrixAt(buildingIndex, dummy.matrix);
    buildings.setColorAt(buildingIndex, color);

    dummy.position.set(x, 0.72 + height + 0.09, z);
    dummy.scale.set(width * 1.08, 0.18, depth * 1.08);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    roofs.setMatrixAt(buildingIndex, dummy.matrix);
    roofs.setColorAt(buildingIndex, new THREE.Color(seed % 4 === 0 ? '#334e55' : seed % 3 === 0 ? '#6d4d43' : '#46514d'));
    buildingIndex += 1;
  });

  buildings.instanceMatrix.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
  buildings.userData.baseColors = buildingColors;
  scene.add(buildings, roofs);

  const treeTrunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.18, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: '#76553a' }),
    30
  );
  const treeCanopy = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.72, 1),
    new THREE.MeshStandardMaterial({ color: '#477a4a', roughness: 1 }),
    30
  );
  let treeIndex = 0;
  lotCenters.filter(lot => lot.isPark).forEach(lot => {
    for (let i = 0; i < 2 && treeIndex < 30; i += 1) {
      const x = lot.x + (i ? 1 : -1);
      const z = lot.z + (i ? -0.8 : 0.8);
      dummy.position.set(x, 1.1, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      treeTrunk.setMatrixAt(treeIndex, dummy.matrix);
      dummy.position.set(x, 1.9, z);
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

  return { buildings, buildingColors, buildingCount };
}

export default function ThreeCityPreview({ onSelect }) {
  const hostRef = useRef(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8eb6bd');
    scene.fog = new THREE.Fog('#8eb6bd', 115, 245);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    const camera = new THREE.OrthographicCamera(-55, 55, 55, -55, 0.1, 500);
    camera.position.set(72, 88, 92);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.minPolarAngle = Math.PI / 5.2;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minZoom = 0.62;
    controls.maxZoom = 2.3;
    controls.zoomSpeed = 0.8;
    controls.rotateSpeed = 0.55;
    controls.panSpeed = 0.7;
    controls.screenSpacePanning = true;
    controls.update();

    scene.add(new THREE.HemisphereLight('#e5f1ee', '#455343', 2.1));
    const sun = new THREE.DirectionalLight('#fff0d4', 2.4);
    sun.position.set(-48, 85, 55);
    scene.add(sun);
    const fill = new THREE.DirectionalLight('#a9d2dc', 0.8);
    fill.position.set(55, 35, -45);
    scene.add(fill);

    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({ color: '#397b8b', roughness: 0.78, metalness: 0.08 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -2.35;
    scene.add(ocean);

    const beachGeometry = new THREE.ExtrudeGeometry(roundedIsland(88, 100, 13), {
      depth: 2.3, bevelEnabled: true, bevelSegments: 3, steps: 1,
      bevelSize: 1.1, bevelThickness: 0.65, curveSegments: 8
    });
    beachGeometry.rotateX(-Math.PI / 2);
    const beach = new THREE.Mesh(beachGeometry, new THREE.MeshStandardMaterial({ color: '#d8c18c', roughness: 1 }));
    beach.position.y = -1.7;
    scene.add(beach);

    const landGeometry = new THREE.ExtrudeGeometry(roundedIsland(83, 95, 12), {
      depth: 1.2, bevelEnabled: true, bevelSegments: 2, steps: 1,
      bevelSize: 0.45, bevelThickness: 0.35, curveSegments: 8
    });
    landGeometry.rotateX(-Math.PI / 2);
    const land = new THREE.Mesh(landGeometry, new THREE.MeshStandardMaterial({ color: '#6f8b61', roughness: 1 }));
    land.position.y = -0.15;
    scene.add(land);

    const city = addInstancedCity(scene);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart = null;
    let selectedIndex = null;

    const handlePointerDown = event => {
      pointerStart = { x: event.clientX, y: event.clientY };
    };
    const handlePointerUp = event => {
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) {
        pointerStart = null;
        return;
      }
      pointerStart = null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(city.buildings, false)[0];
      if (!hit || hit.instanceId === undefined) return;
      if (selectedIndex !== null) city.buildings.setColorAt(selectedIndex, city.buildingColors[selectedIndex]);
      selectedIndex = hit.instanceId;
      city.buildings.setColorAt(selectedIndex, new THREE.Color('#ffe1a0'));
      city.buildings.instanceColor.needsUpdate = true;
      setSelected(selectedIndex + 1);
      onSelect?.(selectedIndex + 1);
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      const aspect = width / height;
      const frustumHeight = 96;
      camera.left = -frustumHeight * aspect / 2;
      camera.right = frustumHeight * aspect / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(host);
    window.addEventListener('resize', resize);

    let frame = 0;
    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      scene.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onSelect]);

  return (
    <section style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#8eb6bd' }}>
      <div ref={hostRef} aria-label="Interactive Three.js isometric city map" style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', top: 118, left: 14, zIndex: 5, padding: '9px 12px', color: '#f0e5cf', background: '#151914dd', border: '1px solid #b89a6555', pointerEvents: 'none', fontSize: 10, letterSpacing: 1.2 }}>
        <strong>THREE.JS RENDERER · 3D TEST</strong>
        <div style={{ marginTop: 4, color: '#c3b38f', fontSize: 8 }}>144 PLOTS · 6 × 6 BLOCKS · LIVE CAMERA</div>
      </div>
      <div style={{ position: 'absolute', left: 14, bottom: 76, zIndex: 5, color: '#f0e5cf', background: '#151914d9', border: '1px solid #b89a6555', padding: '8px 10px', fontSize: 9, pointerEvents: 'none' }}>
        Drag: rotate · Two fingers: zoom / pan · Tap a building: select
      </div>
      <div style={{ position: 'absolute', right: 14, bottom: 76, zIndex: 5, color: '#f0e5cf', background: '#151914d9', border: '1px solid #b89a6555', padding: '8px 10px', fontSize: 9, pointerEvents: 'none' }}>
        {selected ? 'Selected building #' + selected : 'Three.js preview · no live game data'}
      </div>
    </section>
  );
}
