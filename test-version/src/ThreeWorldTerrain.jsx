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

    const camera = new THREE.OrthographicCamera(0, 3500, 0, 2600, 0.1, 9000);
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

    // A restrained inner grass tint adds a natural transition from beach to land.
    const innerShape = islandShape.clone();
    const innerGeometry = new THREE.ShapeGeometry(innerShape, 10);
    innerGeometry.rotateX(-Math.PI / 2);
    const innerLand = new THREE.Mesh(innerGeometry, new THREE.MeshStandardMaterial({ color: '#78966a', roughness: 1 }));
    innerLand.scale.set(0.985, 1, 0.985);
    innerLand.position.y = 9;
    islandGroup.add(innerLand);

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
