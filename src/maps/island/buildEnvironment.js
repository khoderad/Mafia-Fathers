import * as THREE from 'three';
import { fbm2, hash2 } from '../../world/materials.js';
import {
  LAND_Y,
  WATER_Y,
  getIslandSignedDist,
  getTerrainHeight,
} from './islandMath.js';

const WORLD_SPAN_X = 240;
const WORLD_SPAN_Z = 210;

/**
 * Bakes a smooth 128x128 signed coast distance lookup texture so the ocean shader
 * hugs every bay, mountain cape, harbor basin, and north canal with turquoise reef shallows.
 */
function createCoastDistanceTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row += 1) {
    const v = row / (size - 1);
    const z = (v - 0.5) * WORLD_SPAN_Z;
    for (let col = 0; col < size; col += 1) {
      const u = col / (size - 1);
      const x = (u - 0.5) * WORLD_SPAN_X;
      const d = getIslandSignedDist(x, z);
      // Map [-30..+45] -> [0..255]
      const norm = THREE.MathUtils.clamp((d + 30) / 75, 0, 1);
      const byte = Math.round(norm * 255);
      const idx = (row * size + col) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createIslandOceanMaterial(coastTex, isNight = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: isNight ? 1.0 : 0.0 },
      uCoastMap: { value: coastTex },
      uWorldSpan: { value: new THREE.Vector2(WORLD_SPAN_X, WORLD_SPAN_Z) },
      uDeepColor: { value: new THREE.Color(isNight ? '#081b32' : '#0f6b94') },
      uShallowColor: { value: new THREE.Color(isNight ? '#154e73' : '#2fd2d6') },
      uSkyColor: { value: new THREE.Color(isNight ? '#152b4f' : '#c9ecf7') },
      uSunColor: { value: new THREE.Color(isNight ? '#9dc5f2' : '#fff5d8') },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.72, 0.52).normalize() },
      uFogColor: { value: new THREE.Color(isNight ? '#0f1d36' : '#a9d0dc') },
      uFogNear: { value: 185 },
      uFogFar: { value: 420 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;

      float wave(vec2 p, vec2 dir, float freq, float speed, float amp) {
        return sin(dot(p, dir) * freq + uTime * speed) * amp;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float h = 0.0;
        h += wave(wp.xz, vec2(0.84, 0.54), 0.13, 0.72, 0.14);
        h += wave(wp.xz, vec2(-0.52, 0.85), 0.22, 1.08, 0.08);
        h += wave(wp.xz, vec2(0.28, -0.96), 0.41, 1.42, 0.04);
        wp.y += h;
        vWorldPos = wp.xyz;
        vWaveH = h;
        vec4 mvPos = viewMatrix * wp;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      uniform sampler2D uCoastMap;
      uniform vec2 uWorldSpan;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;

      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;

      vec2 waveSlope(vec2 p, float t) {
        vec2 g = vec2(0.0);
        vec2 d1 = vec2(0.84, 0.54);
        vec2 d2 = vec2(-0.52, 0.85);
        vec2 d3 = vec2(0.28, -0.96);
        vec2 d4 = vec2(0.95, -0.31);
        vec2 d5 = vec2(-0.77, -0.64);
        g += d1 * cos(dot(p, d1) * 0.20 + t * 0.90) * 0.062;
        g += d2 * cos(dot(p, d2) * 0.36 + t * 1.25) * 0.048;
        g += d3 * cos(dot(p, d3) * 0.65 + t * 1.65) * 0.036;
        g += d4 * cos(dot(p, d4) * 1.18 - t * 1.95) * 0.022;
        g += d5 * cos(dot(p, d5) * 2.05 + t * 2.4) * 0.014;
        return g;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        vec2 uvCoast = clamp((p / uWorldSpan) + 0.5, 0.002, 0.998);
        float coastNorm = texture2D(uCoastMap, uvCoast).r;
        float coastD = coastNorm * 75.0 - 30.0;

        float shallow = 1.0 - smoothstep(-1.5, 19.0, coastD);

        vec2 slope = waveSlope(p, uTime);
        vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Soft animated turquoise lagoon caustics near coves & boardwalk
        float c1 = sin(dot(p, vec2(0.28, 0.25)) + uTime * 0.88 + sin(p.x * 0.14 - p.y * 0.18) * 1.8);
        float c2 = sin(dot(p, vec2(-0.26, 0.33)) - uTime * 0.74 + cos(p.x * 0.16 + p.y * 0.12) * 1.6);
        float caustic = pow(clamp((c1 * 0.5 + 0.5) * (c2 * 0.5 + 0.5), 0.0, 1.0), 1.6) * shallow * (1.0 - uNight * 0.72);

        vec3 baseWater = mix(uDeepColor, uShallowColor, shallow * 0.95);
        baseWater += vec3(0.06, 0.15, 0.17) * (vWaveH * 1.8 + 0.14) + vec3(0.15, 0.28, 0.27) * caustic;

        // Fresnel grazing sky bounce
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 col = mix(baseWater, uSkyColor, clamp(fresnel * 0.54, 0.04, 0.6));

        // Sunlight specular sparkle
        vec3 H = normalize(uSunDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 32.0);
        float specSharp = pow(max(dot(N, H), 0.0), 210.0);
        col += uSunColor * (specBroad * mix(0.28, 0.15, uNight) + specSharp * mix(0.95, 0.45, uNight));

        // Shoreline surf bands hugging exact SDF contours
        float surfMask = (1.0 - smoothstep(0.0, 5.5, abs(coastD - 0.8)));
        float surfWave = sin(coastD * 2.2 - uTime * 2.2 + sin(dot(p, vec2(0.18, 0.21))) * 2.6) * 0.5 + 0.5;
        float foam = surfMask * smoothstep(0.45, 0.92, surfWave) * mix(0.58, 0.26, uNight);

        float crestFoam = smoothstep(0.22, 0.34, vWaveH + length(slope) * 0.65) * mix(0.16, 0.05, uNight);
        vec3 foamColor = mix(vec3(0.96, 0.99, 1.0), vec3(0.62, 0.76, 0.88), uNight);
        col = mix(col, foamColor, clamp(foam + crestFoam, 0.0, 0.65));

        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        col = mix(col, uFogColor, fogFactor);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function buildSculptedTerrain(scene, textures, islandTex) {
  const cols = 148;
  const rows = 128;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const lushGrass = new THREE.Color('#5a9846');
  const parklandGrass = new THREE.Color('#6db455');
  const darkAlpine = new THREE.Color('#2d5932');
  const mossColor = new THREE.Color('#7ca34b');
  const rockLight = new THREE.Color('#b6ac99');
  const rockSlate = new THREE.Color('#4f5960');
  const ridgeCap = new THREE.Color('#e8e1d5');
  const drySand = new THREE.Color('#efd9aa');
  const wetSand = new THREE.Color('#b79b6f');
  const harborConcrete = new THREE.Color('#adb0ab');
  const tmpColor = new THREE.Color();

  for (let r = 0; r < rows; r += 1) {
    const v = r / (rows - 1);
    const z = (v - 0.5) * WORLD_SPAN_Z;
    for (let c = 0; c < cols; c += 1) {
      const u = c / (cols - 1);
      const x = (u - 0.5) * WORLD_SPAN_X;
      const y = getTerrainHeight(x, z);
      positions.push(x, y, z);
      uvs.push(u * 20, v * 18);

      const eps = 0.55;
      const hx = (getTerrainHeight(x + eps, z) - getTerrainHeight(x - eps, z)) / (eps * 2);
      const hz = (getTerrainHeight(x, z + eps) - getTerrainHeight(x, z - eps)) / (eps * 2);
      const slope = Math.hypot(hx, hz);
      const coastD = getIslandSignedDist(x, z);

      // Start with rich tonal grass variation across the island
      const grassVar = fbm2(x * 0.055 + 2.1, z * 0.055 - 1.3, 3, 7.1);
      tmpColor.copy(lushGrass).lerp(parklandGrass, THREE.MathUtils.smoothstep(grassVar, 0.35, 0.72));

      // Gentle suburban lawn sheen near villas & central core
      if (Math.hypot(x, z) < 42) {
        tmpColor.lerp(parklandGrass, 0.35);
      }

      // SE industrial harbor concrete apron tint
      const inQuay = x > 36 && x < 86 && z > 20 && z < 60 && coastD < -0.6;
      if (inQuay) {
        tmpColor.lerp(harborConcrete, 0.88);
      }

      // Sunlit golden sandy beaches tapering inland into grass & outward into wet surf sand
      if (coastD > -9.4 && !inQuay) {
        const sandAmt = THREE.MathUtils.smoothstep(coastD, -9.4, -3.4);
        const wetMix = THREE.MathUtils.smoothstep(y, WATER_Y + 0.75, WATER_Y - 0.7);
        const sandCol = drySand.clone().lerp(wetSand, wetMix);
        tmpColor.lerp(sandCol, THREE.MathUtils.clamp(sandAmt, 0, 1));
      }

      // Mountain alpine gradient: emerald forest slope -> strata cliffs -> highland crag caps
      if (y > 0.9) {
        const rel = y - 0.9;
        tmpColor.lerp(darkAlpine, THREE.MathUtils.smoothstep(rel, 0.5, 5.5) * 0.78);
        const strata = Math.sin(rel * 1.45 + grassVar * 3.4) * 0.5 + 0.5;
        const rockCol = rockLight.clone().lerp(rockSlate, 0.25 + 0.52 * strata);
        const rockMask = THREE.MathUtils.clamp(
          Math.max(
            THREE.MathUtils.smoothstep(rel, 2.2, 9.5) * 0.98,
            THREE.MathUtils.smoothstep(slope, 0.24, 0.68) * 0.95
          ),
          0,
          0.98
        );
        tmpColor.lerp(rockCol, rockMask);
        if (rel > 2.0 && rel < 13 && slope < 0.45) {
          tmpColor.lerp(mossColor, 0.28);
        }
        if (rel > 18) {
          tmpColor.lerp(ridgeCap, THREE.MathUtils.smoothstep(rel, 18, 33) * 0.84);
        }
        // Subtle crevice AO
        tmpColor.multiplyScalar(0.86 + Math.min(0.14, rel * 0.004));
      }

      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let r = 0; r < rows - 1; r += 1) {
    for (let c = 0; c < cols - 1; c += 1) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures?.grassMap || null,
    bumpMap: textures?.rockBump || textures?.grassBump || null,
    bumpScale: 0.16,
    roughness: 0.93,
    metalness: 0.01,
  });

  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.name = 'island-sculpted-terrain';
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  scene.add(terrainMesh);

  return terrainMesh;
}

function addCoastalPiersAndUmbrellas(scene, textures, islandTex) {
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#a37b52',
    map: textures?.woodMap || islandTex?.boardwalkMap || null,
    bumpMap: textures?.woodBump || null,
    bumpScale: 0.06,
    roughness: 0.85,
  });
  const pilingMat = new THREE.MeshStandardMaterial({ color: '#4f3a26', roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#918d82',
    map: textures?.sidewalkMap || null,
    bumpMap: textures?.rockBump || null,
    bumpScale: 0.12,
    roughness: 0.92,
  });
  const boatHullMat = new THREE.MeshStandardMaterial({ color: '#f6f3ec', roughness: 0.35, metalness: 0.08 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6, side: THREE.DoubleSide });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.7, 7);

  // Wooden coastal beach piers (West beach, SW Villa cove, South resort beach, North marina cove)
  const piers = [
    { x: -75.5, z: 32.0, angle: 0.6, len: 14.0, w: 2.3 },
    { x: -34.0, z: 65.5, angle: 1.32, len: 13.5, w: 2.2 },
    { x: 11.0, z: 66.8, angle: 1.66, len: 12.5, w: 2.2 },
    { x: 2.5, z: -48.5, angle: -1.55, len: 12.0, w: 2.4 },
  ];

  piers.forEach((p) => {
    const g = new THREE.Group();
    g.position.set(p.x, WATER_Y + 0.62, p.z);
    g.rotation.y = p.angle;

    const deck = new THREE.Mesh(unitBox, woodMat);
    deck.scale.set(p.len, 0.24, p.w);
    deck.position.x = p.len * 0.45;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // Crosshead T-end dock
    const tBar = new THREE.Mesh(unitBox, woodMat);
    tBar.scale.set(2.4, 0.24, p.w * 2.5);
    tBar.position.x = p.len * 0.92;
    tBar.castShadow = true;
    g.add(tBar);

    for (let px = 1.5; px <= p.len * 0.92; px += 3.0) {
      for (const pz of [-p.w * 0.42, p.w * 0.42]) {
        const post = new THREE.Mesh(poleGeo, pilingMat);
        post.position.set(px, -0.75, pz);
        post.castShadow = true;
        g.add(post);
      }
    }

    // Small moored recreational sailboat beside the T-pier
    const boat = new THREE.Group();
    boat.position.set(p.len * 0.8, -0.25, p.w * 1.45);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 3.6, 8), boatHullMat);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(0.65, 1, 1.35);
    hull.castShadow = true;
    boat.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.8, 6), pilingMat);
    mast.position.set(0.1, 2.0, 0);
    boat.add(mast);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.0), sailMat);
    sail.position.set(-0.65, 2.15, 0);
    sail.rotation.y = 0.25;
    boat.add(sail);
    g.add(boat);

    scene.add(g);
  });

  // SE Commercial Harbor Stone Breakwater Jetty + Coastal Beacon Lighthouse
  const jettyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(88, WATER_Y + 0.35, 34),
    new THREE.Vector3(98, WATER_Y + 0.35, 38),
    new THREE.Vector3(101, WATER_Y + 0.35, 51),
    new THREE.Vector3(92, WATER_Y + 0.35, 62),
  ]);
  const jettySamples = jettyCurve.getPoints(20);
  for (let i = 0; i < jettySamples.length - 1; i += 1) {
    const a = jettySamples[i];
    const b = jettySamples[i + 1];
    const segLen = a.distanceTo(b) + 0.8;
    const arm = new THREE.Mesh(unitBox, stoneMat);
    arm.position.set((a.x + b.x) / 2, WATER_Y + 0.52, (a.z + b.z) / 2);
    arm.scale.set(3.2, 1.55, segLen);
    arm.rotation.y = -Math.atan2(b.x - a.x, b.z - a.z);
    arm.castShadow = true;
    arm.receiveShadow = true;
    scene.add(arm);
  }

  // Harbor entrance striped lighthouse at breakwater tip (92, 62)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(92, WATER_Y + 1.25, 62);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.1, 1.2, 12), stoneMat);
  lhBase.position.y = 0.6;
  lhGroup.add(lhBase);
  const redWhite = ['#f8f4ea', '#dc4640', '#f8f4ea', '#dc4640'];
  redWhite.forEach((col, i) => {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12 - i * 0.14, 1.26 - i * 0.14, 1.5, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    seg.position.y = 1.9 + i * 1.48;
    seg.castShadow = true;
    lhGroup.add(seg);
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffe9a6',
    emissive: '#ffd260',
    emissiveIntensity: 3.0,
    roughness: 0.15,
  });
  lanternMat.name = 'mf-ship-lamps';
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.0, 12), lanternMat);
  lantern.position.y = 7.7;
  lhGroup.add(lantern);
  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 1.0, 12),
    new THREE.MeshStandardMaterial({ color: '#c43e38', roughness: 0.5 })
  );
  lhCap.position.y = 8.6;
  lhGroup.add(lhCap);
  scene.add(lhGroup);

  // Instanced Beach Umbrellas along West, South, and East sandy beaches
  const umbrellaSpots = [];
  for (let angle = -0.2; angle <= Math.PI * 1.08; angle += 0.1) {
    // South + West arc (skip harbor pocket)
    if (angle > 0.25 && angle < 0.72) continue;
    for (let j = 0; j < 2; j += 1) {
      const a = angle + j * 0.032;
      let rProbe = 55;
      while (rProbe < 105 && getIslandSignedDist(Math.cos(a) * rProbe, Math.sin(a) * rProbe) < -1.2) {
        rProbe += 1.2;
      }
      const bx = Math.cos(a) * (rProbe - 2.3);
      const bz = Math.sin(a) * (rProbe - 2.3);
      const by = getTerrainHeight(bx, bz);
      if (by > WATER_Y + 0.45 && by < LAND_Y + 0.3) {
        umbrellaSpots.push({ x: bx, y: by, z: bz });
      }
    }
  }
  // Extra umbrellas near East amusement cove sand
  [
    [79, -15], [82, -13], [80, -10], [83, -7], [78, -5],
  ].forEach(([bx, bz]) => {
    const by = getTerrainHeight(bx, bz);
    if (by > WATER_Y + 0.35) umbrellaSpots.push({ x: bx, y: by, z: bz });
  });

  if (umbrellaSpots.length > 0) {
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: '#e6ded0', roughness: 0.6 }),
      umbrellaSpots.length
    );
    const canopyInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.92, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }),
      umbrellaSpots.length
    );
    const colors = ['#f15b6c', '#3dc1d3', '#f7b731', '#ff793f', '#706fd3', '#33d9b2'];
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    umbrellaSpots.forEach((spot, idx) => {
      dummy.position.set(spot.x, spot.y + 0.65, spot.z);
      dummy.rotation.set(0, hash2(idx, 1, 9) * Math.PI, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(spot.x, spot.y + 1.32, spot.z);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
      canopyInst.setColorAt(idx, tmpCol.set(colors[idx % colors.length]));
    });
    poleInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    canopyInst.castShadow = true;
    scene.add(poleInst, canopyInst);
  }

  // Instanced coastal boulders around NW cliff capes and stone breakwater
  const boulders = [];
  for (let i = 0; i < 85; i += 1) {
    const a = -2.95 + (i / 85) * 1.95; // NW cliff arc & rocky shores
    let r = 68;
    while (r < 112 && getIslandSignedDist(Math.cos(a) * r, Math.sin(a) * r) < 0.2) r += 1.0;
    const rx = Math.cos(a) * (r + (hash2(i, 3, 21) - 0.5) * 3.5);
    const rz = Math.sin(a) * (r + (hash2(i, 5, 29) - 0.5) * 3.5);
    boulders.push({
      x: rx,
      y: Math.max(WATER_Y - 0.1, getTerrainHeight(rx, rz)),
      z: rz,
      s: 0.9 + hash2(i, 7, 13) * 1.9,
      rot: hash2(i, 9, 17) * Math.PI * 2,
    });
  }
  const boulderMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({
      color: '#8e897c',
      bumpMap: textures?.rockBump || null,
      bumpScale: 0.15,
      roughness: 0.94,
    }),
    boulders.length
  );
  const bDummy = new THREE.Object3D();
  boulders.forEach((b, idx) => {
    bDummy.position.set(b.x, b.y + 0.15, b.z);
    bDummy.rotation.set(b.rot * 0.4, b.rot, 0);
    bDummy.scale.set(b.s * 1.2, b.s * 0.72, b.s);
    bDummy.updateMatrix();
    boulderMesh.setMatrixAt(idx, bDummy.matrix);
  });
  boulderMesh.instanceMatrix.needsUpdate = true;
  boulderMesh.castShadow = true;
  boulderMesh.receiveShadow = true;
  scene.add(boulderMesh);
}

export function addIslandEnvironment(scene, textures, islandTex, isNight = false) {
  const coastTex = createCoastDistanceTexture();
  const oceanMaterial = createIslandOceanMaterial(coastTex, isNight);
  const oceanGeo = new THREE.PlaneGeometry(520, 520, 56, 56);
  const ocean = new THREE.Mesh(oceanGeo, oceanMaterial);
  ocean.name = 'island-animated-ocean';
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = WATER_Y;
  scene.add(ocean);

  const terrainMesh = buildSculptedTerrain(scene, textures, islandTex);
  addCoastalPiersAndUmbrellas(scene, textures, islandTex);

  // Subtle twinkling star sphere at night + soft high clouds by day
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 420; i += 1) {
    const theta = hash2(i, 1, 51) * Math.PI * 2;
    const phi = Math.acos(0.18 + hash2(i, 2, 67) * 0.78);
    const radius = 250;
    starPos.push(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#e8f3ff',
    size: 1.4,
    transparent: true,
    opacity: isNight ? 0.82 : 0.0,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.name = 'island-night-stars';
  scene.add(stars);

  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    map: textures?.cloudMap || null,
    transparent: true,
    opacity: isNight ? 0.03 : 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  cloudMat.name = 'mf-cloud-puff';
  const cloudGeo = new THREE.PlaneGeometry(1, 1);
  const clouds = [];
  for (let i = 0; i < 7; i += 1) {
    const puff = new THREE.Mesh(cloudGeo, cloudMat);
    const sc = 24 + (i % 3) * 11;
    puff.scale.set(sc * 1.7, sc * 0.85, 1);
    puff.rotation.x = -Math.PI / 2;
    puff.position.set(-125 + i * 42, 54 + (i % 2) * 9, i % 2 === 0 ? -95 : 85);
    puff.userData.speed = 0.55 + (i % 3) * 0.22;
    scene.add(puff);
    clouds.push(puff);
  }

  return {
    oceanMaterial,
    terrainMesh,
    starMat,
    coastTex,
    update(elapsed, delta, night) {
      oceanMaterial.uniforms.uTime.value = elapsed;
      starMat.opacity = night ? 0.82 : 0.0;
      for (let i = 0; i < clouds.length; i += 1) {
        const puff = clouds[i];
        puff.position.x += puff.userData.speed * delta;
        if (puff.position.x > 145) puff.position.x = -145;
      }
    },
  };
}
