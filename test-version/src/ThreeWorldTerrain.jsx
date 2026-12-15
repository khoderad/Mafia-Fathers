import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Stage 2 renderer: island, sand shelf and ocean only.
// Coordinates are derived from the current SVG clip path. The source SVG art
// is rotated 90deg inside a 3500x2600 viewBox; this group applies that same
// transform once, keeping the existing map coordinate contract intact.
const ISLAND = [
  ['M',470,105],['Q',650,55,820,105],['Q',1010,50,1190,95],
  ['Q',1380,45,1570,100],['Q',1770,55,1940,120],['Q',2290,170,2440,470],
  ['Q',2500,650,2450,850],['Q',2510,1040,2455,1240],['Q',2510,1450,2450,1660],
  ['Q',2500,1880,2440,2070],['Q',2500,2320,2350,2580],['Q',2240,2800,1980,2920],
  ['Q',1780,3020,1570,2990],['Q',1350,3080,1160,3015],['Q',950,3090,770,3015],
  ['Q',500,3060,290,2860],['Q',95,2670,145,2420],['Q',80,2200,140,1990],
  ['Q',80,1780,140,1570],['Q',75,1360,135,1150],['Q',70,920,150,710],
  ['Q',120,420,300,230],['Q',380,145,470,105],['Z']
];

function makeIslandShape() {
  const shape = new THREE.Shape();
  for (const command of ISLAND) {
    if (command[0] === 'M') shape.moveTo(command[1], command[2]);
    else if (command[0] === 'Q') shape.quadraticCurveTo(...command.slice(1));
    else if (command[0] === 'Z') shape.closePath();
  }
  return shape;
}

function makeMapGroup() {
  const group = new THREE.Group();
  group.position.x = 3500;
  group.rotation.y = Math.PI / 2;
  return group;
}

export default function ThreeWorldTerrain({ isNight = false }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#123d4c');

    const camera = new THREE.OrthographicCamera(-1750, 1750, 1300, -1300, 0.1, 9000);
    camera.position.set(1750, 4200, 0);
    camera.up.set(0, 0, 1);
    camera.lookAt(1750, 0, -1300);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarsePointer ? 1 : 1.2));
    renderer.setSize(1400, 1040, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#d8e9df', '#294a3b', 2.0));
    const sun = new THREE.DirectionalLight('#fff0ce', 2.2);
    sun.position.set(-900, 1800, 1100);
    scene.add(sun);

    const oceanMaterial = new THREE.MeshStandardMaterial({ color: '#15566b', roughness: 0.34, metalness: 0.08 });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(3500, 2600), oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(1750, -22, -1300);
    scene.add(ocean);

    // Low-contrast stylized water bands give the sea depth without a costly shader.
    const waterMaterial = new THREE.LineBasicMaterial({ color: '#a8d7d4', transparent: true, opacity: 0.19 });
    const waterGroup = new THREE.Group();
    for (let row = 0; row < 17; row += 1) {
      const points = [];
      const z = -90 - row * 150;
      for (let col = 0; col <= 70; col += 1) {
        const x = 70 + col * 48;
        points.push(new THREE.Vector3(x, -18 + Math.sin(col * 0.42 + row) * 1.2, z + Math.sin(col * 0.24 + row * 0.7) * 8));
      }
      waterGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), waterMaterial));
    }
    scene.add(waterGroup);

    const islandGroup = makeMapGroup();
    const islandShape = makeIslandShape();

    const sandGeometry = new THREE.ExtrudeGeometry(islandShape, {
      depth: 18, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 13, bevelThickness: 9, curveSegments: 8
    });
    sandGeometry.rotateX(-Math.PI / 2);
    const sand = new THREE.Mesh(sandGeometry, new THREE.MeshStandardMaterial({ color: '#d8bd83', roughness: 0.94 }));
    sand.position.y = -10;
    sand.receiveShadow = true;
    islandGroup.add(sand);

    const landGeometry = new THREE.ShapeGeometry(islandShape, 10);
    landGeometry.rotateX(-Math.PI / 2);
    const land = new THREE.Mesh(landGeometry, new THREE.MeshStandardMaterial({ color: '#718d61', roughness: 1 }));
    land.position.y = 8;
    land.receiveShadow = true;
    islandGroup.add(land);

    const shorelinePoints = islandShape.getPoints(180).map(point => new THREE.Vector3(point.x, 11, -point.y));
    shorelinePoints.push(shorelinePoints[0].clone());
    const shoreline = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(shorelinePoints),
      new THREE.LineBasicMaterial({ color: '#f0dca9', transparent: true, opacity: 0.75 })
    );
    islandGroup.add(shoreline);




    // Stage 3: convert the canonical street grid into Three.js road meshes.
    // Coordinates stay in the SVG map's original 3500x2600 space; the shared
    // map group applies the existing 90-degree orientation exactly once.
    const roads = new THREE.Group();
    const roadMaterial = new THREE.MeshStandardMaterial({ color: '#303936', roughness: 0.96 });
    const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: '#b8ad91', roughness: 1 });
    const curbMaterial = new THREE.MeshStandardMaterial({ color: '#d7c9a7', roughness: 0.92 });
    const markingMaterial = new THREE.MeshStandardMaterial({ color: '#e6d9ad', roughness: 0.9 });
    const roadY = 10.4;

    const addRoadStrip = (x1, y1, x2, y2, width, material, height, lift = 0) => {
      const horizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
      const length = Math.hypot(x2 - x1, y2 - y1);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(horizontal ? length : width, height, horizontal ? width : length),
        material
      );
      mesh.position.set((x1 + x2) / 2, roadY + lift, -((y1 + y2) / 2));
      roads.add(mesh);
      return mesh;
    };

    // Exact centerlines from CityMap.cityRoadSegments in App.jsx.
    const horizontalRoads = [650, 990, 1330, 1670, 2010];
    const verticalRoads = [630, 962, 1294, 1626, 1958];
    const roadWidth = 22;
    const sidewalkWidth = 4.5;
    const curbWidth = 1.4;

    horizontalRoads.forEach(y => {
      addRoadStrip(120, y, 2480, y, roadWidth, roadMaterial, 1.8);
      [-1, 1].forEach(side => {
        const offset = roadWidth / 2 + sidewalkWidth / 2;
        addRoadStrip(120, y + side * offset, 2480, y + side * offset, sidewalkWidth, sidewalkMaterial, 1.2, 1.1);
        addRoadStrip(120, y + side * (roadWidth / 2), 2480, y + side * (roadWidth / 2), curbWidth, curbMaterial, 1.4, 1.35);
      });
      // Broken center guide, deliberately subtle for the low-rise city scale.
      for (let x = 135; x < 2440; x += 74) {
        addRoadStrip(x, y, x + 34, y, 1.1, markingMaterial, 0.35, 1.15);
      }
    });

    verticalRoads.forEach(x => {
      addRoadStrip(x, 120, x, 3070, roadWidth, roadMaterial, 1.8);
      [-1, 1].forEach(side => {
        const offset = roadWidth / 2 + sidewalkWidth / 2;
        addRoadStrip(x + side * offset, 120, x + side * offset, 3070, sidewalkWidth, sidewalkMaterial, 1.2, 1.1);
        addRoadStrip(x + side * (roadWidth / 2), 120, x + side * (roadWidth / 2), 3070, curbWidth, curbMaterial, 1.4, 1.35);
      });
      for (let y = 135; y < 3040; y += 74) {
        addRoadStrip(x, y, x, y + 34, 1.1, markingMaterial, 0.35, 1.15);
      }
    });

    // A continuous outer boulevard frames the 6x6 block district.
    // Match the paved city perimeter in the SVG map (x=300..2300, y=320..2880).
    const boulevard = [
      [300, 320, 2300, 320], [2300, 320, 2300, 2880],
      [2300, 2880, 300, 2880], [300, 2880, 300, 320]
    ];
    boulevard.forEach(([x1, y1, x2, y2]) => {
      addRoadStrip(x1, y1, x2, y2, 42, roadMaterial, 1.8);
      const horizontal = y1 === y2;
      [-1, 1].forEach(side => {
        const offset = 21 + sidewalkWidth / 2;
        if (horizontal) {
          addRoadStrip(x1, y1 + side * offset, x2, y2 + side * offset, sidewalkWidth, sidewalkMaterial, 1.2, 1.1);
        } else {
          addRoadStrip(x1 + side * offset, y1, x2 + side * offset, y2, sidewalkWidth, sidewalkMaterial, 1.2, 1.1);
        }
      });
    });

    // Flattened junction pads make every crossing read as one connected surface.
    verticalRoads.forEach(x => horizontalRoads.forEach(y => {
      const junction = new THREE.Mesh(
        new THREE.BoxGeometry(roadWidth + 1, 1.9, roadWidth + 1),
        roadMaterial
      );
      junction.position.set(x, roadY + 0.05, -y);
      roads.add(junction);
      // Crosswalk bars on the two approaches, kept away from the junction center.
      for (let i = -2; i <= 2; i += 1) {
        const barA = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 3.5), markingMaterial);
        barA.position.set(x + i * 4, roadY + 1.18, -(y - 18));
        roads.add(barA);
        const barB = barA.clone();
        barB.position.z = -(y + 18);
        roads.add(barB);
        const barC = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.45, 1.6), markingMaterial);
        barC.position.set(x - 18, roadY + 1.18, -(y + i * 5));
        roads.add(barC);
        const barD = barC.clone();
        barD.position.x = x + 18;
        roads.add(barD);
      }
    }));


    islandGroup.add(roads);

    // Stage 7: native 3D street lamps, positioned beside the canonical roads.
    // The lamps use emissive heads at night and remain subdued during daytime.
    const streetLights = new THREE.Group();
    const poleGeometry = new THREE.CylinderGeometry(1.05, 1.55, 43, 7);
    const armGeometry = new THREE.BoxGeometry(13, 1.5, 2.4);
    const headGeometry = new THREE.BoxGeometry(8, 2.2, 4.2);
    const poleMaterial = new THREE.MeshStandardMaterial({ color: '#35433d', roughness: 0.82, metalness: 0.28 });
    const headMaterial = new THREE.MeshStandardMaterial({
      color: isNight ? '#fff0bd' : '#9a9c8b',
      emissive: '#ffd879',
      emissiveIntensity: isNight ? 3.1 : 0.06,
      roughness: 0.35
    });
    const addStreetLight = (x, y, rotate = false) => {
      const lamp = new THREE.Group();
      lamp.position.set(x, 0, -y);
      const pole = new THREE.Mesh(poleGeometry, poleMaterial);
      pole.position.y = 32.5;
      lamp.add(pole);
      const arm = new THREE.Mesh(armGeometry, poleMaterial);
      arm.position.set(rotate ? 0 : 5.2, 54, 0);
      if (rotate) arm.rotation.y = Math.PI / 2;
      lamp.add(arm);
      const head = new THREE.Mesh(headGeometry, headMaterial);
      head.position.set(rotate ? 0 : 10.1, 53.1, rotate ? -5.2 : 0);
      lamp.add(head);
      streetLights.add(lamp);
    };
    horizontalRoads.forEach(y => {
      for (let x = 245; x < 2420; x += 270) {
        addStreetLight(x, y - 27);
        addStreetLight(x, y + 27);
      }
    });
    verticalRoads.forEach(x => {
      for (let y = 235; y < 3000; y += 270) {
        addStreetLight(x - 27, y, true);
        addStreetLight(x + 27, y, true);
      }
    });
    islandGroup.add(streetLights);

    // Stage 4: five neighborhood parks placed inside existing city blocks.
    // Shared geometries/materials keep the mobile draw-call and memory cost low.
    const parks = new THREE.Group();
    const lawnMaterial = new THREE.MeshStandardMaterial({ color: '#527b4c', roughness: 1 });
    const pathMaterial = new THREE.MeshStandardMaterial({ color: '#c9bd9b', roughness: 1 });
    const soilMaterial = new THREE.MeshStandardMaterial({ color: '#6a5139', roughness: 1 });
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#765238', roughness: 1 });
    const leafMaterials = [
      new THREE.MeshStandardMaterial({ color: '#315f3b', roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: '#477849', roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: '#668b50', roughness: 1 })
    ];
    const benchMaterial = new THREE.MeshStandardMaterial({ color: '#76583e', roughness: 0.9 });
    const lawnGeometry = new THREE.BoxGeometry(118, 1.2, 118);
    const pathLongGeometry = new THREE.BoxGeometry(9, 0.8, 108);
    const pathCrossGeometry = new THREE.BoxGeometry(108, 0.8, 9);
    const treeTrunkGeometry = new THREE.CylinderGeometry(1.6, 2.3, 13, 6);
    const treeCrownGeometry = new THREE.ConeGeometry(8, 18, 7);
    const treeCrownSmallGeometry = new THREE.ConeGeometry(6, 13, 7);
    const benchSeatGeometry = new THREE.BoxGeometry(18, 2.2, 5);
    const benchLegGeometry = new THREE.BoxGeometry(2, 5, 2);
    // Five permanent parks derived from the exact park sectors in cityBuildingPlan.
    const parkCenters = [[2213,573],[1549,767],[553,1107],[1217,1787],[2213,2127]];

    parkCenters.forEach(([cx, cy], parkIndex) => {
      const park = new THREE.Group();
      park.position.set(cx, 0, -cy);
      const lawn = new THREE.Mesh(lawnGeometry, lawnMaterial);
      lawn.position.y = 9.1;
      park.add(lawn);

      const longPath = new THREE.Mesh(pathLongGeometry, pathMaterial);
      longPath.position.set(0, 10.0, 0);
      park.add(longPath);
      const crossPath = new THREE.Mesh(pathCrossGeometry, pathMaterial);
      crossPath.position.set(0, 10.0, 0);
      park.add(crossPath);

      // Small circular planting beds and low-poly trees around the paths.
      const treeSpots = [
        [-42,-42], [42,-42], [-42,42], [42,42]
      ];
      treeSpots.forEach(([tx,tz], treeIndex) => {
        const bed = new THREE.Mesh(new THREE.CylinderGeometry(6,6,1.4,10), soilMaterial);
        bed.position.set(tx, 10.0, tz);
        park.add(bed);
        const trunk = new THREE.Mesh(treeTrunkGeometry, trunkMaterial);
        trunk.position.set(tx, 16.5, tz);
        park.add(trunk);
        const crown = new THREE.Mesh(treeCrownGeometry, leafMaterials[(treeIndex + parkIndex) % leafMaterials.length]);
        crown.position.set(tx, 30, tz);
        park.add(crown);
        const crownTop = new THREE.Mesh(treeCrownSmallGeometry, leafMaterials[(treeIndex + parkIndex + 1) % leafMaterials.length]);
        crownTop.position.set(tx, 39, tz);
        park.add(crownTop);
      });

      // Two compact benches face the central cross path.
      [-1,1].forEach(side => {
        const seat = new THREE.Mesh(benchSeatGeometry, benchMaterial);
        seat.position.set(side * 36, 11.4, side * 27);
        park.add(seat);
        [-1,1].forEach(offset => {
          const leg = new THREE.Mesh(benchLegGeometry, trunkMaterial);
          leg.position.set(side * 36 + offset * 6, 8.8, side * 27);
          park.add(leg);
        });
      });

      parks.add(park);
    });

    islandGroup.add(parks);

    // Stage 5: native Three.js building models.
    // These placements intentionally mirror App.jsx's canonical 6x6 city plan:
    // same block origins, quarter-lot offsets, sector order and Town Hall anchor.
    const buildingRoot = new THREE.Group();
    const buildingMaterials = {
      plaster: ['#e7d8bd','#c7b18f','#d9c8a9','#b9c9bd'],
      brick: ['#b96f50','#8d5544','#c47c5b','#9d6651'],
      roof: ['#536574','#8a5545','#3c5264','#6c6254'],
      glass: ['#76b9c8','#5e9fb5','#8acbd2'],
      trim: '#eadfc8',
      dark: '#34434a',
      concrete: '#b7aa91',
      gold: '#d8b46b'
    };
    const matCache = new Map();
    const mat = (color, roughness = 0.88, metalness = 0) => {
      const key = color + ':' + roughness + ':' + metalness;
      if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
      return matCache.get(key);
    };
    const box = (parent, w, h, d, material, x, y, z, bevel = false) => {
      const geometry = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const buildingPlan = [
      ['home','home','home','home'], ['home','shop','police','home'],
      ['townhall','green','green','green'], ['home','home','home','home'],
      ['home','home','home','shop'], ['club','casino','tower','park'],
      ['shop','home','home','home'], ['home','home','hospital','bank'],
      ['largeHome','largeHome','largeHome','largeHome'], ['gunshop','park','court','home'],
      ['home','home','home','home'], ['home','home','home','home'],
      ['home','park','home','home'], ['club','home','home','home'],
      ['casino','home','home','home'], ['police','home','home','home'],
      ['gunshop','taxi','home','home'], ['shop','home','home','home'],
      ['gunshop','home','home','home'], ['home','home','home','home'],
      ['home','shop','home','home'], ['bank','hospital','home','home'],
      ['realtor','home','home','home'], ['realtor','home','home','home'],
      ['home','realtor','home','home'], ['shop','home','home','home'],
      ['taxi','park','home','home'], ['home','shop','home','home'],
      ['realtor','home','home','home'], ['taxi','home','home','home'],
      ['bank','home','home','home'], ['casino','home','home','home'],
      ['shop','home','home','home'], ['club','home','home','home'],
      ['gunshop','factory','home','home'], ['taxi','park','home','home']
    ];
    const paletteByType = {
      home: ['#ead8b8','#b97855','#8c5544'],
      largeHome: ['#e8e2d2','#9d9a8b','#536574'],
      shop: ['#f0d2a0','#b77a4e','#566d75'],
      gunshop: ['#c5c6bb','#69777b','#3e4c57'],
      hospital: ['#e7eee5','#91b2b8','#d6e6dc'],
      police: ['#dce5e4','#718b9b','#355573'],
      bank: ['#e8d8b6','#b18a51','#355466'],
      court: ['#e9dcc4','#a99778','#586572'],
      townhall: ['#ead7b4','#b48350','#536d80'],
      realtor: ['#b9d1cf','#5b7d83','#365564'],
      tower: ['#83bbc4','#326d80','#294f65'],
      factory: ['#bcb8a7','#707970','#555e59'],
      taxi: ['#eee0bd','#b59a61','#46676a'],
      club: ['#77799b','#414565','#292f4b'],
      casino: ['#efdbb5','#b7834b','#344e73']
    };
    const typeSpec = {
      home: { w: 42, d: 32, floors: 1 + 0, fh: 13, roof: 'gable' },
      largeHome: { w: 50, d: 38, floors: 5, fh: 13, roof: 'flat' },
      shop: { w: 48, d: 34, floors: 2, fh: 14, roof: 'flat' },
      gunshop: { w: 48, d: 34, floors: 2, fh: 14, roof: 'flat' },
      hospital: { w: 54, d: 38, floors: 4, fh: 14, roof: 'flat' },
      police: { w: 50, d: 36, floors: 4, fh: 14, roof: 'flat' },
      bank: { w: 52, d: 38, floors: 4, fh: 14, roof: 'flat' },
      court: { w: 58, d: 40, floors: 3, fh: 15, roof: 'pediment' },
      townhall: { w: 72, d: 52, floors: 3, fh: 16, roof: 'dome' },
      realtor: { w: 48, d: 34, floors: 6, fh: 14, roof: 'flat' },
      tower: { w: 50, d: 38, floors: 9, fh: 14, roof: 'crown' },
      factory: { w: 58, d: 42, floors: 2, fh: 15, roof: 'industrial' },
      taxi: { w: 46, d: 34, floors: 3, fh: 14, roof: 'flat' },
      club: { w: 50, d: 36, floors: 3, fh: 15, roof: 'flat' },
      casino: { w: 56, d: 40, floors: 7, fh: 14, roof: 'crown' }
    };
    const createBuilding = (type, x, z, seed) => {
      const spec = typeSpec[type] || typeSpec.home;
      const palette = paletteByType[type] || paletteByType.home;
      const [frontColor, sideColor, roofColor] = palette;
      const height = spec.floors * spec.fh;
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const lot = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 16, 2.2, spec.d + 16), mat('#7f9e63'));
      lot.position.y = 10.8;
      group.add(lot);
      // Main shell and a darker side return create readable volume at the oblique camera angle.
      box(group, spec.w, height, spec.d, mat(frontColor), 0, 12 + height / 2, 0);
      box(group, 2.2, height + 1, spec.d + 1, mat(sideColor), spec.w / 2 - 0.7, 12 + height / 2, 0);
      // Roof slab, parapet and service details.
      box(group, spec.w + 3, 3, spec.d + 3, mat(roofColor), 0, 13 + height, 0);
      if (spec.roof === 'gable') {
        const ridge = box(group, spec.w * 0.72, 2.5, 5, mat('#d7c4a0'), 0, 17 + height, 0);
        ridge.rotation.z = 0;
        const roofSlopeA = box(group, spec.w * 0.52, 2, spec.d * 0.62, mat(roofColor), -spec.w * 0.22, 15 + height, 0);
        roofSlopeA.rotation.z = -0.42;
        const roofSlopeB = box(group, spec.w * 0.52, 2, spec.d * 0.62, mat(roofColor), spec.w * 0.22, 15 + height, 0);
        roofSlopeB.rotation.z = 0.42;
      } else {
        const parapetMat = mat('#d8d0bd');
        box(group, spec.w + 3, 3, 2, parapetMat, 0, 15 + height, -spec.d / 2);
        box(group, spec.w + 3, 3, 2, parapetMat, 0, 15 + height, spec.d / 2);
        box(group, 2, 3, spec.d, parapetMat, -spec.w / 2, 15 + height, 0);
        box(group, 2, 3, spec.d, parapetMat, spec.w / 2, 15 + height, 0);
      }
      // Recessed windows and continuous floor bands on the visible front facade.
      const windowRows = spec.floors;
      const columns = type === 'home' ? 2 : 3;
      for (let row = 0; row < windowRows; row += 1) {
        const y = 15 + row * spec.fh;
        for (let col = 0; col < columns; col += 1) {
          const wx = -spec.w / 2 + (col + 1) * spec.w / (columns + 1);
          box(group, Math.max(4.5, spec.w / 8), Math.min(7.5, spec.fh * 0.52), 0.9,
            mat(buildingMaterials.glass[(seed + row + col) % buildingMaterials.glass.length], 0.32, 0.08),
            wx, y + spec.fh * 0.48, spec.d / 2 + 0.55);
          box(group, 1, Math.min(8, spec.fh * 0.58), 0.7, mat(buildingMaterials.trim), wx, y + spec.fh * 0.48, spec.d / 2 + 1.05);
        }
        if (row > 0) box(group, spec.w + 1, 1.2, 0.8, mat('#e6d9c0'), 0, 12 + row * spec.fh, spec.d / 2 + 0.55);
      }
      // Ground-floor entrance, stoop and storefront glazing.
      box(group, type === 'home' ? 7 : 10, Math.min(12, spec.fh * 0.85), 1.2, mat('#4c4037'), spec.w * 0.24, 17, spec.d / 2 + 0.9);
      if (['shop','gunshop','hospital','police','bank','club','casino','taxi'].includes(type)) {
        box(group, spec.w * 0.62, 5, 1.1, mat(type === 'club' || type === 'casino' ? '#d34f91' : '#d8b66e', 0.55, 0.05), -spec.w * 0.04, 25, spec.d / 2 + 1.2);
      }
      if (type === 'townhall') {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(12, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2), mat('#80adb0', 0.48, 0.1));
        dome.position.set(0, 16 + height, 0);
        group.add(dome);
        box(group, spec.w * 0.56, 4, 3, mat('#d6c49c'), 0, 14 + height, spec.d / 2 + 1);
      }
      if (type === 'court') {
        const pediment = new THREE.Mesh(new THREE.ConeGeometry(spec.w * 0.34, 12, 3), mat('#d8c49c'));
        pediment.rotation.y = Math.PI;
        pediment.position.set(0, 17 + height, spec.d / 2);
        group.add(pediment);
      }
      if (type === 'factory') {
        [-1,1].forEach(side => {
          const chimney = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 17, 7), mat('#985d49'));
          chimney.position.set(side * spec.w * 0.28, 22 + height, -spec.d * 0.18);
          group.add(chimney);
        });
      }
      if (type === 'tower' || type === 'casino') {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.55, 5, spec.d * 0.55), mat('#d8b66e', 0.5, 0.12));
        crown.position.y = 17 + height;
        group.add(crown);
      }
      if (type === 'home' && seed % 2 === 0) {
        box(group, 15, 2, 9, mat('#e7dfca'), spec.w * 0.18, 19, spec.d / 2 + 5);
        box(group, 15, 1, 1.2, mat('#e7dfca'), spec.w * 0.18, 21, spec.d / 2 + 9);
      }
      return group;
    };
    buildingPlan.forEach((row, index) => {
      const ri = Math.floor(index / 6);
      const ci = index % 6;
      row.forEach((type, sector) => {
        if (type === 'green' || type === 'park') return;
        const isTownHall = type === 'townhall';
        const blockX = 330 + ci * 332;
        const blockY = 350 + ri * 340;
        const px = isTownHall ? 1144 : blockX + 12 + (sector % 2) * 146 + 65;
        const py = isTownHall ? 500 : blockY + 12 + Math.floor(sector / 2) * 146 + 65;
        const seed = ri * 13 + ci * 7 + sector * 3;
        const building = createBuilding(type, px, -py, seed);
        buildingRoot.add(building);
      });
    });
    islandGroup.add(buildingRoot);

    // Stage 8: native 3D traffic follows the same 4x4 block loops as CityMap.
    const trafficRoot = new THREE.Group();
    const carBodyGeometry = new THREE.BoxGeometry(34, 7, 17);
    const carCabinGeometry = new THREE.BoxGeometry(18, 6, 14);
    const carWheelGeometry = new THREE.CylinderGeometry(3.2, 3.2, 2.4, 8);
    const carGlassMaterial = mat('#8fc6d1', 0.28, 0.12);
    const tireMaterial = mat('#20272a', 0.95);
    const headlampMaterial = new THREE.MeshStandardMaterial({
      color: '#fff3c2', emissive: '#fff0b0', emissiveIntensity: isNight ? 2.4 : 0.16
    });
    const tailLampMaterial = new THREE.MeshStandardMaterial({
      color: '#e64b43', emissive: '#d52e28', emissiveIntensity: isNight ? 1.1 : 0.08
    });
    const trafficRoutes = [];
    const trafficVerticals = [630, 962, 1294, 1626, 1958];
    const trafficHorizontals = [650, 990, 1330, 1670, 2010];
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const left = trafficVerticals[col] + 24;
        const right = trafficVerticals[col + 1] + 8;
        const top = trafficHorizontals[row] + 28;
        const bottom = trafficHorizontals[row + 1] + 12;
        const points = [[left, top], [right, top], [right, bottom], [left, bottom]];
        const lengths = points.map((point, index) => {
          const next = points[(index + 1) % points.length];
          return Math.hypot(next[0] - point[0], next[1] - point[1]);
        });
        const total = lengths.reduce((sum, length) => sum + length, 0);
        trafficRoutes.push({ points, lengths, total });
      }
    }
    const trafficAgents = [];
    const carColors = ['#d84e45','#328bc0','#e3ad42','#e7e5d9','#3b9b70','#8d6cc1','#d67a38','#4daeb0'];
    for (let index = 0; index < 32; index += 1) {
      const routeIndex = index % trafficRoutes.length;
      const route = trafficRoutes[routeIndex];
      const car = new THREE.Group();
      const body = new THREE.Mesh(carBodyGeometry, mat(carColors[index % carColors.length]));
      body.position.y = 18.5;
      car.add(body);
      const cabin = new THREE.Mesh(carCabinGeometry, carGlassMaterial);
      cabin.position.set(-1, 24.5, 0);
      car.add(cabin);
      for (const side of [-1, 1]) {
        for (const axle of [-1, 1]) {
          const wheel = new THREE.Mesh(carWheelGeometry, tireMaterial);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(axle * 10, 15.5, side * 8.2);
          car.add(wheel);
        }
      }
      for (const side of [-1, 1]) {
        const front = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 3.6), headlampMaterial);
        front.position.set(17.2, 19, side * 5.2);
        car.add(front);
        const rear = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 3.6), tailLampMaterial);
        rear.position.set(-17.2, 19, side * 5.2);
        car.add(rear);
      }
      const progress = route.total * (Math.floor(index / trafficRoutes.length) / 2 + (routeIndex / trafficRoutes.length)) % route.total;
      trafficRoot.add(car);
      trafficAgents.push({ mesh: car, route, progress, speed: 43 + (index % 5) * 5 });
    }
    islandGroup.add(trafficRoot);

    // Stage 9: lightweight low-poly pedestrians circulate around park paths
    // and along sidewalk edges; the player and online markers remain React UI.
    const pedestrianRoot = new THREE.Group();
    const pedestrianMaterials = ['#c7a06b','#547e9a','#9b6b61','#66865d','#d0c7ae'];
    const pedestrianAgents = [];
    const personBodyGeometry = new THREE.CylinderGeometry(2.6, 3.2, 10, 6);
    const personHeadGeometry = new THREE.SphereGeometry(3.1, 7, 6);
    const personLegGeometry = new THREE.CylinderGeometry(1.05, 1.2, 7, 5);
    for (let index = 0; index < 20; index += 1) {
      const [cx, cy] = parkCenters[Math.floor(index / 4)];
      const route = [
        [cx - 43, cy - 43], [cx + 43, cy - 43],
        [cx + 43, cy + 43], [cx - 43, cy + 43]
      ];
      const person = new THREE.Group();
      const clothing = mat(pedestrianMaterials[index % pedestrianMaterials.length]);
      const torso = new THREE.Mesh(personBodyGeometry, clothing);
      torso.position.y = 20;
      person.add(torso);
      const head = new THREE.Mesh(personHeadGeometry, mat('#c99d78'));
      head.position.y = 27;
      person.add(head);
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(personLegGeometry, tireMaterial);
        leg.position.set(side * 1.4, 11.5, 0);
        person.add(leg);
      }
      pedestrianRoot.add(person);
      pedestrianAgents.push({ mesh: person, route, progress: index * 19, speed: 7 + (index % 4) * 1.5 });
    }
    islandGroup.add(pedestrianRoot);

    scene.add(islandGroup);
    let animationFrame = 0;
    let previousFrameTime = 0;
    let lastRenderTime = 0;
    const animateWorld = (time) => {
      // Cap the animated world at 30 FPS to protect mobile thermals and battery.
      if (time - lastRenderTime < 33) {
        animationFrame = requestAnimationFrame(animateWorld);
        return;
      }
      const delta = Math.min(0.05, previousFrameTime ? (time - previousFrameTime) / 1000 : 0);
      previousFrameTime = time;
      lastRenderTime = time;
      trafficAgents.forEach(agent => {
        agent.progress = (agent.progress + agent.speed * delta) % agent.route.total;
        let distance = agent.progress;
        let segment = 0;
        while (segment < agent.route.lengths.length - 1 && distance >= agent.route.lengths[segment]) {
          distance -= agent.route.lengths[segment];
          segment += 1;
        }
        const start = agent.route.points[segment];
        const end = agent.route.points[(segment + 1) % agent.route.points.length];
        const t = distance / (agent.route.lengths[segment] || 1);
        const x = start[0] + (end[0] - start[0]) * t;
        const y = start[1] + (end[1] - start[1]) * t;
        agent.mesh.position.set(x, 0, -y);
        agent.mesh.rotation.y = Math.atan2(end[1] - start[1], end[0] - start[0]);
      });
      pedestrianAgents.forEach(agent => {
        const sideLengths = agent.route.map((point, index) => {
          const next = agent.route[(index + 1) % agent.route.length];
          return Math.hypot(next[0] - point[0], next[1] - point[1]);
        });
        const total = sideLengths.reduce((sum, length) => sum + length, 0);
        agent.progress = (agent.progress + agent.speed * delta) % total;
        let distance = agent.progress;
        let segment = 0;
        while (segment < sideLengths.length - 1 && distance >= sideLengths[segment]) {
          distance -= sideLengths[segment];
          segment += 1;
        }
        const start = agent.route[segment];
        const end = agent.route[(segment + 1) % agent.route.length];
        const t = distance / (sideLengths[segment] || 1);
        agent.mesh.position.set(start[0] + (end[0] - start[0]) * t, 0, -(start[1] + (end[1] - start[1]) * t));
        agent.mesh.rotation.y = Math.atan2(end[1] - start[1], end[0] - start[0]);
      });
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(animateWorld);
    };
    animationFrame = requestAnimationFrame(animateWorld);

    return () => {
      scene.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      cancelAnimationFrame(animationFrame);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className="mf-three-terrain" aria-label="Three.js island and ocean preview" />;
}
