import * as THREE from 'three';
import { MAP_SCALE, TOWN_HALL_MAP_POINT } from './cityPlan.js';

const ISLAND_PATH = [
  [470,105],[650,55,820,105],[1010,50,1190,95],[1380,45,1570,100],
  [1770,55,1940,120],[2290,170,2440,470],[2500,650,2450,850],
  [2510,1040,2455,1240],[2510,1450,2450,1660],[2500,1880,2440,2070],
  [2500,2320,2350,2580],[2240,2800,1980,2920],[1780,3020,1570,2990],
  [1350,3080,1160,3015],[950,3090,770,3015],[500,3060,290,2860],
  [95,2670,145,2420],[80,2200,140,1990],[80,1780,140,1570],
  [75,1360,135,1150],[70,920,150,710],[120,420,300,230],[380,145,470,105],
];

// High-craft animated ocean ShaderMaterial with multi-scale waves, Fresnel, shallow-water turquoise gradient & sun glints.
function createOceanShaderMaterial(islandCenter, isNight = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: isNight ? 1.0 : 0.0 },
      uDeepColor: { value: new THREE.Color(isNight ? '#091f38' : '#14779c') },
      uShallowColor: { value: new THREE.Color(isNight ? '#164d73' : '#35cbd1') },
      uSkyColor: { value: new THREE.Color(isNight ? '#173054' : '#c6eaf5') },
      uSunColor: { value: new THREE.Color(isNight ? '#9bc2f0' : '#fff5d8') },
      uSunDir: { value: new THREE.Vector3(-0.48, 0.72, 0.5).normalize() },
      uFogColor: { value: new THREE.Color(isNight ? '#0f1d36' : '#a9d0dc') },
      uFogNear: { value: 148 },
      uFogFar: { value: 320 },
      uIslandCenter: { value: new THREE.Vector2(islandCenter.x, islandCenter.y) },
      uMountainCenter: { value: new THREE.Vector2(77, -55) },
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
        h += wave(wp.xz, vec2(0.84, 0.54), 0.14, 0.75, 0.14);
        h += wave(wp.xz, vec2(-0.48, 0.88), 0.24, 1.05, 0.08);
        h += wave(wp.xz, vec2(0.32, -0.95), 0.43, 1.4, 0.04);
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
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec2 uIslandCenter;
      uniform vec2 uMountainCenter;

      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;

      vec2 waveSlope(vec2 p, float t) {
        vec2 g = vec2(0.0);
        vec2 d1 = vec2(0.84, 0.54);
        vec2 d2 = vec2(-0.48, 0.88);
        vec2 d3 = vec2(0.32, -0.95);
        vec2 d4 = vec2(0.95, -0.31);
        vec2 d5 = vec2(-0.77, -0.64);
        g += d1 * cos(dot(p, d1) * 0.21 + t * 0.92) * 0.062;
        g += d2 * cos(dot(p, d2) * 0.37 + t * 1.24) * 0.048;
        g += d3 * cos(dot(p, d3) * 0.68 + t * 1.65) * 0.036;
        g += d4 * cos(dot(p, d4) * 1.22 - t * 1.95) * 0.022;
        g += d5 * cos(dot(p, d5) * 2.1 + t * 2.4) * 0.014;
        return g;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        vec2 slope = waveSlope(p, uTime);
        vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Shallow turquoise water shelf around the main island & mountain peninsula.
        vec2 id = (p - uIslandCenter) / vec2(57.0, 44.0);
        float dIsland = length(id);
        vec2 md = (p - uMountainCenter) / vec2(37.0, 54.0);
        float dMountain = length(md);
        float dShore = min(dIsland, dMountain);
        float shallow = 1.0 - smoothstep(0.82, 1.52, dShore);

        // Organic diagonal caustic shimmer (zero rectangular grid artifacts).
        float c1 = sin(dot(p, vec2(0.31, 0.27)) + uTime * 0.85 + sin(p.x * 0.14 - p.y * 0.19) * 1.8);
        float c2 = sin(dot(p, vec2(-0.29, 0.34)) - uTime * 0.72 + cos(p.x * 0.17 + p.y * 0.13) * 1.6);
        float caustic = pow(clamp((c1 * 0.5 + 0.5) * (c2 * 0.5 + 0.5), 0.0, 1.0), 1.6) * shallow * (1.0 - uNight * 0.72);

        vec3 baseWater = mix(uDeepColor, uShallowColor, shallow * 0.94);
        baseWater += vec3(0.06, 0.14, 0.16) * (vWaveH * 1.8 + 0.14) + vec3(0.14, 0.26, 0.26) * caustic;

        // Fresnel sky reflection.
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 col = mix(baseWater, uSkyColor, clamp(fresnel * 0.52, 0.04, 0.58));

        // Crisp sun/moon specular sparkle on wave crests.
        vec3 H = normalize(uSunDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 34.0);
        float specSharp = pow(max(dot(N, H), 0.0), 210.0);
        col += uSunColor * (specBroad * mix(0.26, 0.14, uNight) + specSharp * mix(0.9, 0.42, uNight));

        // Soft coastal surf ring hugging the island & peninsula edges.
        float surfBand = 1.0 - smoothstep(0.84, 1.05, dShore);
        float surfRipple = sin(dShore * 52.0 - uTime * 2.1 + sin(dot(p, vec2(0.18, 0.21))) * 3.0) * 0.5 + 0.5;
        float foam = surfBand * smoothstep(0.55, 0.95, surfRipple) * mix(0.45, 0.22, uNight);

        // Delicate sparkling crest glints instead of chunky foam blotches.
        float ridgeFoam = smoothstep(0.22, 0.34, vWaveH + length(slope) * 0.65) * mix(0.18, 0.06, uNight);
        vec3 foamColor = mix(vec3(0.94, 0.99, 1.0), vec3(0.58, 0.72, 0.86), uNight);
        col = mix(col, foamColor, clamp(foam + ridgeFoam, 0.0, 0.6));

        // Distance fog blend.
        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        col = mix(col, uFogColor, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function addIslandAndOcean(scene, textures = null, isNight = false) {
  const mapPoint = (x, y) =>
    new THREE.Vector2((1350 - y) * MAP_SCALE, (x - 1300) * MAP_SCALE);
  const islandPoints = [mapPoint(470, 105)];
  let current = [470, 105];
  for (let i = 1; i < ISLAND_PATH.length; i += 1) {
    const seg = ISLAND_PATH[i];
    const control = [seg[0], seg[1]];
    const end = [seg[2], seg[3]];
    for (let step = 1; step <= 12; step += 1) {
      const t = step / 12;
      const mt = 1 - t;
      islandPoints.push(
        mapPoint(
          mt * mt * current[0] + 2 * mt * t * control[0] + t * t * end[0],
          mt * mt * current[1] + 2 * mt * t * control[1] + t * t * end[1]
        )
      );
    }
    current = end;
  }

  const islandCenter = islandPoints
    .reduce((sum, p) => sum.add(p), new THREE.Vector2())
    .multiplyScalar(1 / islandPoints.length);

  // High-resolution ocean mesh for smooth wave displacement.
  const oceanMaterial = createOceanShaderMaterial(islandCenter, isNight);
  const oceanGeo = new THREE.PlaneGeometry(460, 460, 72, 72);
  const ocean = new THREE.Mesh(oceanGeo, oceanMaterial);
  ocean.name = 'nexora-animated-ocean';
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -2.35;
  scene.add(ocean);

  const organicShorePoints = islandPoints.map((point) => {
    const dx = point.x - islandCenter.x;
    const dz = point.y - islandCenter.y;
    const angle = Math.atan2(dz, dx);
    const radius = Math.hypot(dx, dz);
    const ripple =
      0.34 * Math.sin(angle * 7 + 0.6) +
      0.2 * Math.sin(angle * 13 - 1.1) +
      0.1 * Math.sin(angle * 21 + 0.4);
    return new THREE.Vector2(
      islandCenter.x + Math.cos(angle) * (radius + ripple),
      islandCenter.y + Math.sin(angle) * (radius + ripple)
    );
  });

  const shorelineCurve = new THREE.CatmullRomCurve3(
    organicShorePoints.map((p) => new THREE.Vector3(p.x, 0, p.y)),
    true,
    'catmullrom',
    0.18
  );
  const smoothShore = shorelineCurve
    .getPoints(Math.max(240, organicShorePoints.length * 3))
    .map((p) => new THREE.Vector2(p.x, p.z));

  const islandShape = new THREE.Shape(smoothShore);
  const beachGeometry = new THREE.ExtrudeGeometry(islandShape, {
    depth: 1.55,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.28,
    bevelSegments: 2,
    curveSegments: 12,
  });
  beachGeometry.rotateX(-Math.PI / 2);
  const beach = new THREE.Mesh(
    beachGeometry,
    new THREE.MeshStandardMaterial({
      color: textures?.sandMap ? '#efe2c4' : '#cbb58a',
      map: textures?.sandMap || null,
      bumpMap: textures?.sandBump || null,
      bumpScale: 0.08,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  beach.position.y = -1.7;
  beach.receiveShadow = true;
  scene.add(beach);

  // Subtle wet-sand coastal skirt just above waterline for richer land-to-sea transition.
  const wetShorePts = smoothShore.map((p) => {
    const dx = p.x - islandCenter.x;
    const dz = p.y - islandCenter.y;
    const len = Math.hypot(dx, dz) || 1;
    return new THREE.Vector2(p.x + (dx / len) * 0.9, p.y + (dz / len) * 0.9);
  });
  const wetGeo = new THREE.ExtrudeGeometry(new THREE.Shape(wetShorePts), {
    depth: 0.35,
    bevelEnabled: false,
    curveSegments: 10,
  });
  wetGeo.rotateX(-Math.PI / 2);
  const wetShore = new THREE.Mesh(
    wetGeo,
    new THREE.MeshStandardMaterial({
      color: '#b7a17b',
      map: textures?.sandMap || null,
      bumpMap: textures?.sandBump || null,
      bumpScale: 0.025,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  wetShore.position.y = -2.18;
  wetShore.receiveShadow = true;
  scene.add(wetShore);

  const innerIslandPoints = smoothShore.map((point) => {
    const dx = point.x - islandCenter.x;
    const dz = point.y - islandCenter.y;
    const radius = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    const inset =
      1.35 + 0.22 * Math.sin(angle * 9 + 0.8) + 0.12 * Math.sin(angle * 17);
    return new THREE.Vector2(
      islandCenter.x + Math.cos(angle) * (radius - inset),
      islandCenter.y + Math.sin(angle) * (radius - inset)
    );
  });
  const landGeometry = new THREE.ExtrudeGeometry(
    new THREE.Shape(innerIslandPoints),
    {
      depth: 1.2,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.22,
      bevelSegments: 2,
      curveSegments: 12,
    }
  );
  landGeometry.rotateX(-Math.PI / 2);

  // Use shared PBR grass texture from materials library (fallback dummy texture if missing).
  const grassTexture = textures?.grassMap || (() => {
    const tex = new THREE.DataTexture(new Uint8Array([104, 140, 76, 255]), 1, 1, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  })();

  const landMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    bumpMap: textures?.grassBump || null,
    bumpScale: 0.12,
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0.0,
  });
  const land = new THREE.Mesh(landGeometry, landMaterial);
  land.position.y = -1.15;
  land.receiveShadow = true;
  scene.add(land);

  // Town Hall waterfront sandy cove.
  const townHallWorld = {
    x: (1350 - TOWN_HALL_MAP_POINT.y) * MAP_SCALE,
    z: (TOWN_HALL_MAP_POINT.x - 1300) * MAP_SCALE,
  };
  let coveIndex = 0;
  let coveDistance = Infinity;
  smoothShore.forEach((point, index) => {
    const d = point.distanceTo(new THREE.Vector2(townHallWorld.x, townHallWorld.z));
    if (d < coveDistance) {
      coveDistance = d;
      coveIndex = index;
    }
  });

  const coveHalfSamples = Math.floor(smoothShore.length / 8);
  const coveBoundary = [];
  const coveNormals = [];
  const covePositions = [];
  const coveUvs = [];
  const coveIndices = [];
  const crossShoreRows = 6;
  const beachReach = 13.8;
  const beachY = [-0.025, -0.035, -0.12, -0.42, -1.25, -2.62];

  for (let i = 0; i <= coveHalfSamples * 2; i += 1) {
    const offset = i - coveHalfSamples;
    const p =
      smoothShore[(coveIndex + offset + smoothShore.length) % smoothShore.length];
    const dx = p.x - islandCenter.x;
    const dz = p.y - islandCenter.y;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    const along = i / (coveHalfSamples * 2);
    const endFade = THREE.MathUtils.smoothstep(Math.min(along, 1 - along), 0, 0.14);
    coveBoundary.push(p);
    coveNormals.push({ nx, nz, along });
    const irregular = 0.48 * Math.sin(offset * 0.17) + 0.24 * Math.sin(offset * 0.39);
    for (let row = 0; row < crossShoreRows; row += 1) {
      const t = row / (crossShoreRows - 1);
      const distance = (beachReach + irregular) * endFade * t;
      const endSink = (1 - endFade) * 2.58;
      covePositions.push(p.x + nx * distance, beachY[row] - endSink, p.y + nz * distance);
      coveUvs.push(along * 8, t * 2);
    }
  }
  for (let i = 0; i < coveHalfSamples * 2; i += 1) {
    for (let row = 0; row < crossShoreRows - 1; row += 1) {
      const a = i * crossShoreRows + row;
      const b = a + crossShoreRows;
      coveIndices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const coveSandGeometry = new THREE.BufferGeometry();
  coveSandGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(covePositions, 3)
  );
  coveSandGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(coveUvs, 2));
  coveSandGeometry.setIndex(coveIndices);
  coveSandGeometry.computeVertexNormals();
  const coveSand = new THREE.Mesh(
    coveSandGeometry,
    new THREE.MeshStandardMaterial({
      color: '#f2dfb3',
      map: textures?.sandMap || null,
      bumpMap: textures?.sandBump || null,
      bumpScale: 0.06,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  coveSand.receiveShadow = true;
  scene.add(coveSand);

  // Soft shore foam bands along the sandy cove beach.
  const waveBands = [
    { start: 10.8, width: 0.85, speed: 0.34, phase: 0.0, opacity: 0.48, color: '#e4f8ff' },
    { start: 8.2, width: 0.62, speed: 0.29, phase: 1.9, opacity: 0.62, color: '#f0faff' },
    { start: 5.7, width: 0.42, speed: 0.24, phase: 3.7, opacity: 0.72, color: '#ffffff' },
  ].map((band) => {
    const vertCount = coveBoundary.length * 2;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    for (let v = 0; v < vertCount; v += 1) {
      normals[v * 3 + 1] = 1;
      uvs[v * 2] = (Math.floor(v / 2) / coveBoundary.length) * 6;
      uvs[v * 2 + 1] = v % 2;
    }
    const indices = [];
    for (let i = 0; i < coveBoundary.length - 1; i += 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      color: band.color,
      map: textures?.foamMap || null,
      transparent: true,
      opacity: band.opacity * (isNight ? 0.36 : 0.72),
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    material.name = 'mf-shore-foam';
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = 0.03;
    scene.add(mesh);
    return { ...band, mesh, positions };
  });

  const updateShoreWaves = (time) => {
    if (oceanMaterial.uniforms?.uTime) {
      oceanMaterial.uniforms.uTime.value = time;
    }
    for (let bandIndex = 0; bandIndex < waveBands.length; bandIndex += 1) {
      const band = waveBands[bandIndex];
      const travel = (time * band.speed + band.phase) % 4.6;
      const centerOffset = 10.6 - travel * 0.55;
      const positions = band.positions;
      for (let i = 0; i < coveBoundary.length; i += 1) {
        const p = coveBoundary[i];
        const { nx, nz, along } = coveNormals[i];
        const broken =
          Math.sin(along * 19 + time * 0.48 + band.phase) * 0.22 +
          Math.sin(along * 37 - time * 0.31 + band.phase) * 0.1;
        const drift = 0.18 * Math.sin(along * 10 + time * 0.22 + bandIndex);
        const center = centerOffset + broken + drift;
        const half =
          band.width * (0.68 + 0.32 * Math.sin(along * 23 + time * 0.35 + band.phase));
        const left = i * 6;
        const right = left + 3;
        positions[left] = p.x + nx * (center - half);
        positions[left + 1] = 0;
        positions[left + 2] = p.y + nz * (center - half);
        positions[right] = p.x + nx * (center + half);
        positions[right + 1] = 0;
        positions[right + 2] = p.y + nz * (center + half);
      }
      band.mesh.geometry.attributes.position.needsUpdate = true;
    }
  };

  return {
    oceanMaterial,
    landMaterial,
    grassTexture,
    innerIslandPoints,
    islandCenter,
    updateShoreWaves,
  };
}
