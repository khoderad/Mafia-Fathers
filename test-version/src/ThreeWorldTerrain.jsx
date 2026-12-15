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

export default function ThreeWorldTerrain() {
  const mountRef = useRef(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#123d4c');

    const camera = new THREE.OrthographicCamera(-1750, 1750, 1300, -1300, 0.1, 9000);
    camera.position.set(1750, 4200, -1300);
    camera.up.set(0, 0, 1);
    camera.lookAt(1750, 0, -1300);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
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

    const horizontalRoads = [670, 1010, 1350, 1690, 2030];
    const verticalRoads = [646, 978, 1310, 1642, 1974];
    const roadWidth = 22;
    const sidewalkWidth = 4.5;
    const curbWidth = 1.4;

    horizontalRoads.forEach(y => {
      addRoadStrip(300, y, 2300, y, roadWidth, roadMaterial, 1.8);
      [-1, 1].forEach(side => {
        const offset = roadWidth / 2 + sidewalkWidth / 2;
        addRoadStrip(300, y + side * offset, 2300, y + side * offset, sidewalkWidth, sidewalkMaterial, 1.2, 1.1);
        addRoadStrip(300, y + side * (roadWidth / 2), 2300, y + side * (roadWidth / 2), curbWidth, curbMaterial, 1.4, 1.35);
      });
      // Broken center guide, deliberately subtle for the low-rise city scale.
      for (let x = 315; x < 2290; x += 74) {
        addRoadStrip(x, y, x + 34, y, 1.1, markingMaterial, 0.35, 1.15);
      }
    });

    verticalRoads.forEach(x => {
      addRoadStrip(x, 300, x, 2900, roadWidth, roadMaterial, 1.8);
      [-1, 1].forEach(side => {
        const offset = roadWidth / 2 + sidewalkWidth / 2;
        addRoadStrip(x + side * offset, 300, x + side * offset, 2900, sidewalkWidth, sidewalkMaterial, 1.2, 1.1);
        addRoadStrip(x + side * (roadWidth / 2), 300, x + side * (roadWidth / 2), 2900, curbWidth, curbMaterial, 1.4, 1.35);
      });
      for (let y = 315; y < 2890; y += 74) {
        addRoadStrip(x, y, x, y + 34, 1.1, markingMaterial, 0.35, 1.15);
      }
    });

    // A continuous outer boulevard frames the 6x6 block district.
    const boulevard = [
      [285, 285, 2315, 285], [2315, 285, 2315, 2915],
      [2315, 2915, 285, 2915], [285, 2915, 285, 285]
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

    // Stage 4: four neighborhood parks placed inside existing city blocks.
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
    const lawnGeometry = new THREE.BoxGeometry(190, 1.2, 194);
    const pathLongGeometry = new THREE.BoxGeometry(12, 0.8, 178);
    const pathCrossGeometry = new THREE.BoxGeometry(174, 0.8, 12);
    const treeTrunkGeometry = new THREE.CylinderGeometry(2.1, 3.1, 17, 6);
    const treeCrownGeometry = new THREE.ConeGeometry(12, 25, 7);
    const treeCrownSmallGeometry = new THREE.ConeGeometry(9, 19, 7);
    const benchSeatGeometry = new THREE.BoxGeometry(18, 2.2, 5);
    const benchLegGeometry = new THREE.BoxGeometry(2, 5, 2);
    const parkCenters = [[812,1180],[1476,840],[1808,1520],[1144,1860]];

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
        [-67,-69], [67,-69], [-67,69], [67,69], [-70,0], [70,0]
      ];
      treeSpots.forEach(([tx,tz], treeIndex) => {
        const bed = new THREE.Mesh(new THREE.CylinderGeometry(9,9,1.4,10), soilMaterial);
        bed.position.set(tx, 10.0, tz);
        park.add(bed);
        const trunk = new THREE.Mesh(treeTrunkGeometry, trunkMaterial);
        trunk.position.set(tx, 18.5, tz);
        park.add(trunk);
        const crown = new THREE.Mesh(treeCrownGeometry, leafMaterials[(treeIndex + parkIndex) % leafMaterials.length]);
        crown.position.set(tx, 37, tz);
        park.add(crown);
        const crownTop = new THREE.Mesh(treeCrownSmallGeometry, leafMaterials[(treeIndex + parkIndex + 1) % leafMaterials.length]);
        crownTop.position.set(tx, 48, tz);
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

    scene.add(islandGroup);
    renderer.render(scene, camera);

    return () => {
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
  }, []);

  return <div ref={mountRef} className="mf-three-terrain" aria-label="Three.js island and ocean preview" />;
}
