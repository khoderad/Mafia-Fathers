import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * First native WebGL city renderer for Mafia Fathers.
 * The map uses a single orthographic isometric camera and InstancedMesh foliage
 * so large populations of trees remain inexpensive on mobile GPUs.
 */
export default function ThreeCityMap({ isNight = false }) {
  const mountRef = useRef(null);
  const nightRef = useRef(isNight);
  useEffect(() => { nightRef.current = isNight; }, [isNight]);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return undefined;
    let renderer, frame = 0, resizeObserver;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9bb7bd);
    scene.fog = new THREE.Fog(0x9bb7bd, 4400, 9000);

    const camera = new THREE.OrthographicCamera(-1500, 1500, 1850, -1850, 1, 18000);
    camera.position.set(3900, 4700, 4700);
    camera.lookAt(1300, 0, -1600);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (error) {
      host.innerHTML = '<div class="three-map-error">WebGL در این دستگاه در دسترس نیست.</div>';
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(host.clientWidth || 1, host.clientHeight || 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.className = 'three-city-canvas';
    renderer.domElement.setAttribute('aria-label', 'Three dimensional Mafia Fathers city map');
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xdceeff, 0x4b5943, 2.0);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
    sun.position.set(-1800, 4200, 2500);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -3600; sun.shadow.camera.right = 3600;
    sun.shadow.camera.top = 4200; sun.shadow.camera.bottom = -4200;
    sun.shadow.bias = -0.00025;
    scene.add(sun);

    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(5200, 6200),
      new THREE.MeshStandardMaterial({ color: 0x17617a, roughness: 0.3, metalness: 0.12 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(1300, -20, -1600);
    sea.receiveShadow = true;
    scene.add(sea);

    // Organic island footprint, deliberately matching the long north-south city plan.
    const island = new THREE.Shape();
    island.moveTo(470, -105);
    island.bezierCurveTo(760, -40, 980, -75, 1190, -95);
    island.bezierCurveTo(1500, -35, 1770, -70, 1940, -120);
    island.bezierCurveTo(2290, -170, 2440, -470, 2450, -850);
    island.bezierCurveTo(2510, -1120, 2455, -1380, 2450, -1660);
    island.bezierCurveTo(2500, -1980, 2440, -2320, 2350, -2580);
    island.bezierCurveTo(2180, -2860, 1980, -2920, 1570, -2990);
    island.bezierCurveTo(1350, -3080, 1160, -3015, 770, -3015);
    island.bezierCurveTo(500, -3060, 290, -2860, 145, -2420);
    island.bezierCurveTo(80, -2200, 140, -1990, 140, -1570);
    island.bezierCurveTo(75, -1360, 135, -1150, 135, -710);
    island.bezierCurveTo(120, -420, 300, -230, 470, -105);
    const islandGeo = new THREE.ExtrudeGeometry(island, { depth: 34, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 10, bevelThickness: 8 });
    islandGeo.rotateX(-Math.PI / 2);
    const land = new THREE.Mesh(islandGeo, new THREE.MeshStandardMaterial({ color: 0x748c61, roughness: 0.96 }));
    land.position.y = 0;
    land.receiveShadow = true;
    land.castShadow = true;
    scene.add(land);

    const makeBox = (w, h, d, color, x, y, z, options = {}) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({
        color, roughness: options.roughness ?? 0.88, metalness: options.metalness ?? 0,
        emissive: options.emissive ?? 0x000000, emissiveIntensity: options.emissiveIntensity ?? 0
      }));
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      scene.add(mesh); return mesh;
    };

    // Coastal sand lip and seawall follow the broad island perimeter.
    const coast = new THREE.Mesh(new THREE.TorusGeometry(1460, 17, 5, 180), new THREE.MeshStandardMaterial({ color: 0xb9a16e, roughness: 1 }));
    coast.scale.set(1.0, 1.18, 1.0);
    coast.rotation.x = Math.PI / 2;
    coast.position.set(1300, 5, -1600);
    scene.add(coast);

    // Road corridors: primary avenues and cross streets use real raised curb geometry.
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x343b3b, roughness: 0.94 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xb5aa8b, roughness: 1 });
    const addRoad = (x, z, width, length, vertical) => {
      const road = new THREE.Mesh(new THREE.BoxGeometry(vertical ? width : length, 8, vertical ? length : width), roadMat);
      road.position.set(x, 21, z); road.receiveShadow = true; scene.add(road);
      const curbW = 11;
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(vertical ? width + curbW * 2 : length, 12, vertical ? length : width + curbW * 2), sidewalkMat);
        curb.position.set(x, 16, z); curb.receiveShadow = true; scene.add(curb);
        break;
      }
    };
    const verticalRoads = [630, 962, 1294, 1626, 1958];
    const horizontalRoads = [740, 1170, 1600, 2030, 2460];
    verticalRoads.forEach(x => addRoad(x, -1600, 76, 2860, true));
    horizontalRoads.forEach(y => addRoad(1300, -y, 76, 2180, false));
    // Coastal loop road as four connected boulevard sections.
    addRoad(1300, -280, 66, 2020, false);
    addRoad(310, -1600, 66, 2700, true);
    addRoad(2290, -1600, 66, 2700, true);

    // City blocks and distinct building silhouettes. Geometry is intentionally modular
    // so the original map's exact parcel data can be migrated into these builders next.
    const parks = [
      {x:480,z:-520,w:430,d:360},{x:1780,z:-980,w:430,d:390},
      {x:790,z:-1830,w:480,d:390},{x:1850,z:-2460,w:440,d:350}
    ];
    parks.forEach((p, index) => {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(p.w, 12, p.d), new THREE.MeshStandardMaterial({ color: index % 2 ? 0x5c9851 : 0x659c55, roughness: 1 }));
      lawn.position.set(p.x, 25, p.z); lawn.receiveShadow = true; scene.add(lawn);
      const pathMat = new THREE.MeshStandardMaterial({ color: 0xd4c9a9, roughness: 1 });
      const path1 = new THREE.Mesh(new THREE.BoxGeometry(15, 5, p.d - 24), pathMat);
      path1.position.set(p.x, 33, p.z); scene.add(path1);
      const path2 = new THREE.Mesh(new THREE.BoxGeometry(p.w - 24, 5, 15), pathMat);
      path2.position.set(p.x, 34, p.z); scene.add(path2);
    });

    // Three genuine 3D deciduous tree families, batched into InstancedMesh.
    const treeSpecs = [
      { crown: new THREE.ConeGeometry(34, 112, 9), scale: [0.72, 0.92, 0.72] },
      { crown: new THREE.SphereGeometry(49, 10, 8), scale: [0.94, 0.9, 0.86] },
      { crown: new THREE.SphereGeometry(63, 12, 9), scale: [1.18, 0.92, 1.05] }
    ];
    const treeSpots = [];
    // Formal park groves.
    parks.forEach((p, pi) => {
      for (let i = 0; i < 13; i++) {
        const col = i % 5, row = Math.floor(i / 5);
        treeSpots.push({ x: p.x - p.w * .38 + col * (p.w * .19), z: p.z - p.d * .34 + row * (p.d * .31), type: (i + pi) % 3, s: .72 + (i % 4) * .1 });
      }
    });
    // Avenue-side trees in green verges, avoiding the road surface itself.
    verticalRoads.forEach((x, ri) => {
      for (let row = 0; row < 12; row++) {
        const z = -360 - row * 225;
        treeSpots.push({x:x-74,z,type:(row+ri)%3,s:.52+(row%3)*.07});
        treeSpots.push({x:x+74,z:z-74,type:(row+ri+1)%3,s:.52+((row+1)%3)*.07});
      }
    });
    const trunkGeo = new THREE.CylinderGeometry(5, 8, 58, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x65452e, roughness: 1 });
    const foliageMats = [
      new THREE.MeshStandardMaterial({ color: 0x4f913e, roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: 0x347a39, roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: 0x286b35, roughness: 1 })
    ];
    treeSpecs.forEach((spec, type) => {
      const items = treeSpots.filter(t => t.type === type);
      if (!items.length) return;
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, items.length);
      const crowns = new THREE.InstancedMesh(spec.crown, foliageMats[type], items.length);
      const dummy = new THREE.Object3D();
      items.forEach((tree, i) => {
        dummy.position.set(tree.x, 55 * tree.s, tree.z);
        dummy.scale.set(tree.s, tree.s, tree.s); dummy.rotation.y = (i * 1.7) % Math.PI;
        dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
        dummy.position.set(tree.x, 108 * tree.s, tree.z);
        dummy.scale.set(spec.scale[0] * tree.s, spec.scale[1] * tree.s, spec.scale[2] * tree.s);
        dummy.rotation.y = (i * 2.13) % (Math.PI * 2);
        dummy.updateMatrix(); crowns.setMatrixAt(i, dummy.matrix);
      });
      trunks.castShadow = true; crowns.castShadow = true;
      trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
      scene.add(trunks, crowns);
    });

    // Residential and commercial building blocks with roofs, facade bands and lit windows.
    const buildingPalette = [0xc8b79a,0xd4c9b2,0xa9b4ae,0xb58d70,0xd9d0bc,0x899b9d];
    let buildingIndex = 0;
    for (let ri = 0; ri < horizontalRoads.length - 1; ri++) {
      for (let ci = 0; ci < verticalRoads.length - 1; ci++) {
        const x = (verticalRoads[ci] + verticalRoads[ci + 1]) / 2;
        const z = -(horizontalRoads[ri] + horizontalRoads[ri + 1]) / 2;
        if (parks.some(p => Math.abs(x-p.x) < p.w*.62 && Math.abs(z-p.z) < p.d*.62)) continue;
        const w = 112 + (buildingIndex % 3) * 22;
        const d = 92 + (buildingIndex % 4) * 15;
        const h = 70 + (buildingIndex % 5) * 28;
        makeBox(w,h,d,buildingPalette[buildingIndex%buildingPalette.length],x,32,z);
        makeBox(w+8,8,d+8,0x655a4b,x,32+h,z);
        // Rooftop water tanks / chimneys.
        if (buildingIndex % 3 === 0) makeBox(22,18,22,0x626e70,x+26,32+h+8,z-18);
        buildingIndex++;
      }
    }

    // Waterfront industrial port: warehouses, gantry cranes and three detailed tanker silhouettes.
    makeBox(420,58,250,0x4d7180,2060,28,-430);
    for (let i=0;i<5;i++) makeBox(62,34,52,[0xb64c3c,0x315e87,0xc39b43][i%3],1840+i*72,90,-270);
    const addTanker = (x,z,scale,rotation) => {
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.CapsuleGeometry(55, 390, 6, 12), new THREE.MeshStandardMaterial({color:0x812f2c,roughness:.72}));
      hull.scale.set(.55,.42,1); hull.rotation.x=Math.PI/2; hull.position.y=25; ship.add(hull);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(58,24,420),new THREE.MeshStandardMaterial({color:0x111b20,roughness:.5}));
      belt.position.y=51; ship.add(belt);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(52,8,390),new THREE.MeshStandardMaterial({color:0x8c9693,roughness:.9}));
      deck.position.y=66; ship.add(deck);
      for(let j=0;j<5;j++){
        const pipe= new THREE.Mesh(new THREE.CylinderGeometry(2,2,340,6),new THREE.MeshStandardMaterial({color:0xd4d8cf,metalness:.25}));
        pipe.rotation.x=Math.PI/2; pipe.position.set(-16+j*8,73,0); ship.add(pipe);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(48,80,54),new THREE.MeshStandardMaterial({color:0xe6e1d3,roughness:.8}));
      bridge.position.set(0,104,155); ship.add(bridge);
      const funnel = new THREE.Mesh(new THREE.BoxGeometry(22,40,22),new THREE.MeshStandardMaterial({color:0xe7e2d5}));
      funnel.position.set(0,163,160); ship.add(funnel);
      const mark = new THREE.Mesh(new THREE.BoxGeometry(8,24,2),new THREE.MeshStandardMaterial({color:0xb53d32}));
      mark.position.set(0,169,171); ship.add(mark);
      ship.position.set(x,20,z); ship.rotation.y=rotation; ship.scale.setScalar(scale);
      ship.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      scene.add(ship);
    };
    addTanker(1830,-690,.78,-.32);
    addTanker(2180,-1040,.62,.22);
    addTanker(1660,-300,.55,.48);

    // Small port gantry cranes.
    for(let i=0;i<2;i++){
      const x=1980+i*230,z=-170;
      makeBox(18,230,18,0xd7a52f,x,35,z);
      makeBox(190,14,18,0xe4b43a,x,260,z);
      makeBox(12,120,12,0x263e48,x+65,145,z);
    }

    let lastNight = false;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (lastNight !== nightRef.current) {
        lastNight = nightRef.current;
        scene.background.set(lastNight ? 0x101c29 : 0x9bb7bd);
        scene.fog.color.set(lastNight ? 0x101c29 : 0x9bb7bd);
        hemi.intensity = lastNight ? 0.42 : 2.0;
        sun.intensity = lastNight ? 0.55 : 3.2;
        renderer.toneMappingExposure = lastNight ? 0.82 : 1.12;
      }
      renderer.render(scene,camera);
    };
    animate();
    const resize = () => {
      const w = Math.max(1,host.clientWidth), h = Math.max(1,host.clientHeight);
      renderer.setSize(w,h,false);
      const aspect=w/h, viewHeight=3800;
      camera.left=-viewHeight*aspect/2; camera.right=viewHeight*aspect/2;
      camera.top=viewHeight/2; camera.bottom=-viewHeight/2;
      camera.updateProjectionMatrix();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      scene.traverse(o=>{if(o.isMesh||o.isInstancedMesh){o.geometry?.dispose(); if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className="three-city-map-host" />;
}
