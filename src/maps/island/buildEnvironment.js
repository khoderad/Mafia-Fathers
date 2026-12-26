import * as THREE from 'three';
import { fbm2, hash2 } from '../../world/materials.js';
import {
  LAND_Y,
  WATER_Y,
  getIslandSignedDist,
  getMountainRiverCurve,
  getRiverDist,
  getTerrainHeight,
} from './islandMath.js';

const WORLD_SPAN_X = 240;
const WORLD_SPAN_Z = 210;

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

        float shallow = 1.0 - smoothstep(-1.5, 20.0, coastD);

        vec2 slope = waveSlope(p, uTime);
        vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);

        float c1 = sin(dot(p, vec2(0.28, 0.25)) + uTime * 0.88 + sin(p.x * 0.14 - p.y * 0.18) * 1.8);
        float c2 = sin(dot(p, vec2(-0.26, 0.33)) - uTime * 0.74 + cos(p.x * 0.16 + p.y * 0.12) * 1.6);
        float caustic = pow(clamp((c1 * 0.5 + 0.5) * (c2 * 0.5 + 0.5), 0.0, 1.0), 1.6) * shallow * (1.0 - uNight * 0.72);

        vec3 baseWater = mix(uDeepColor, uShallowColor, shallow * 0.95);
        baseWater += vec3(0.06, 0.15, 0.17) * (vWaveH * 1.8 + 0.14) + vec3(0.15, 0.28, 0.27) * caustic;

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 col = mix(baseWater, uSkyColor, clamp(fresnel * 0.54, 0.04, 0.6));

        vec3 H = normalize(uSunDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 32.0);
        float specSharp = pow(max(dot(N, H), 0.0), 210.0);
        col += uSunColor * (specBroad * mix(0.28, 0.15, uNight) + specSharp * mix(0.95, 0.45, uNight));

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

function buildSculptedTerrain(scene, textures) {
  const cols = 156;
  const rows = 136;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const lushGrass = new THREE.Color('#5a9846');
  const parklandGrass = new THREE.Color('#6db455');
  const darkAlpine = new THREE.Color('#2c5631');
  const rockLight = new THREE.Color('#8a8174');
  const rockSlate = new THREE.Color('#42484e');
  const snowWhite = new THREE.Color('#f4f8fc');
  const wetRiverBed = new THREE.Color('#58767d');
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
      uvs.push(u * 22, v * 20);

      const eps = 0.55;
      const hx = (getTerrainHeight(x + eps, z) - getTerrainHeight(x - eps, z)) / (eps * 2);
      const hz = (getTerrainHeight(x, z + eps) - getTerrainHeight(x, z - eps)) / (eps * 2);
      const slope = Math.hypot(hx, hz);
      const coastD = getIslandSignedDist(x, z);

      const grassVar = fbm2(x * 0.055 + 2.1, z * 0.055 - 1.3, 3, 7.1);
      tmpColor.copy(lushGrass).lerp(parklandGrass, THREE.MathUtils.smoothstep(grassVar, 0.35, 0.72));

      if (Math.hypot(x, z) < 42) {
        tmpColor.lerp(parklandGrass, 0.35);
      }

      const inQuay = x > 36 && x < 86 && z > 20 && z < 60 && coastD < -0.6;
      if (inQuay) {
        tmpColor.lerp(harborConcrete, 0.88);
      }

      // Wide golden sandy beaches tapering naturally to turf grass
      if (coastD > -9.8 && !inQuay) {
        const sandAmt = THREE.MathUtils.smoothstep(coastD, -9.8, -3.2);
        const wetMix = THREE.MathUtils.smoothstep(y, WATER_Y + 0.75, WATER_Y - 0.7);
        const sandCol = drySand.clone().lerp(wetSand, wetMix);
        tmpColor.lerp(sandCol, THREE.MathUtils.clamp(sandAmt, 0, 1));
      }

      // Reference #590 & #591 layered alpine granite cliffs + snow-capped crests
      if (y > 0.7) {
        const rel = y - 0.7;
        tmpColor.lerp(darkAlpine, THREE.MathUtils.smoothstep(rel, 0.3, 4.6) * 0.76);
        const strata = Math.sin(rel * 1.65 + grassVar * 3.8) * 0.5 + 0.5;
        const rockCol = rockLight.clone().lerp(rockSlate, 0.28 + 0.58 * strata);
        const rockMask = THREE.MathUtils.clamp(
          Math.max(
            THREE.MathUtils.smoothstep(rel, 3.6, 10.5) * 0.98,
            THREE.MathUtils.smoothstep(slope, 0.28, 0.72) * 0.96
          ),
          0,
          0.99
        );
        tmpColor.lerp(rockCol, rockMask);

        // Crisp alpine snowpack concentrated on upper 30% peaks & high ridges (#590 & #591)
        const snowThresh = 24.5 + (grassVar - 0.5) * 4.5;
        if (rel > snowThresh) {
          const snowSlopeHold = 1.0 - THREE.MathUtils.smoothstep(slope, 0.78, 1.48) * 0.55;
          const snowAmt = THREE.MathUtils.smoothstep(rel, snowThresh, snowThresh + 7.5) * snowSlopeHold;
          tmpColor.lerp(snowWhite, THREE.MathUtils.clamp(snowAmt, 0, 0.96));
        }

        tmpColor.multiplyScalar(0.86 + Math.min(0.14, rel * 0.004));
      }

      // Damp river bed boulders inside alpine gorge
      if (x < -48 && z < 4 && z > -34) {
        const { dist } = getRiverDist(x, z);
        if (dist < 2.6) {
          tmpColor.lerp(wetRiverBed, 1 - THREE.MathUtils.smoothstep(dist, 0.9, 2.6));
        }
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

  // Neutral grayscale micro-detail map so vertexColors render true white snow, gray granite, golden sand, and rich grass!
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures?.rockDetailMap || null,
    bumpMap: textures?.rockBump || textures?.grassBump || null,
    bumpScale: 0.24,
    roughness: 0.9,
    metalness: 0.02,
  });

  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.name = 'island-sculpted-terrain';
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  scene.add(terrainMesh);

  return terrainMesh;
}

/**
 * Reference #590 & #591: Twin Cascading Waterfalls & Flowing Mountain River into NW Ocean Bay
 */
function addAlpineWaterfallsAndRiver(scene, islandTex) {
  const wfGroup = new THREE.Group();
  wfGroup.name = 'island-alpine-waterfalls';

  const waterfallTex = islandTex.waterfallMap.clone();
  waterfallTex.needsUpdate = true;
  const wfMat = new THREE.MeshBasicMaterial({
    map: waterfallTex,
    color: '#e5f8ff',
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const riverMat = new THREE.MeshStandardMaterial({
    color: '#46b8ce',
    emissive: '#104654',
    emissiveIntensity: 0.14,
    roughness: 0.12,
    metalness: 0.3,
    transparent: true,
    opacity: 0.88,
  });

  const mistMat = new THREE.MeshBasicMaterial({
    color: '#f2faff',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  // Main upper cascade down Matterhorn cliff + lower cascade into gorge pool (#591)
  const cliffRockMat = new THREE.MeshStandardMaterial({ color: '#7a756c', roughness: 0.92 });
  const cascades = [
    { x: -55.0, topY: 21.8, botY: 13.6, z: -27.2, w: 2.6, rotY: 0.55 },
    { x: -60.2, topY: 13.4, botY: 6.4, z: -20.5, w: 2.9, rotY: 0.62 },
  ];
  const mistRings = [];
  cascades.forEach((c) => {
    const h = c.topY - c.botY;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(c.w, h * 1.15, 4, 8), wfMat);
    sheet.position.set(c.x, c.botY + h * 0.48, c.z);
    sheet.rotation.y = c.rotY;
    sheet.rotation.x = -0.36;
    wfGroup.add(sheet);

    // Flanking rocky cliff buttresses cradling the waterfall chute cleanly into slope
    for (const side of [-1, 1]) {
      const buttress = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), cliffRockMat);
      buttress.scale.set(1.1, 2.2, 1.1);
      buttress.position.set(c.x + Math.cos(c.rotY) * side * (c.w * 0.68), c.botY + h * 0.35, c.z - Math.sin(c.rotY) * side * (c.w * 0.68));
      wfGroup.add(buttress);
    }

    const splash = new THREE.Mesh(new THREE.CylinderGeometry(c.w * 0.65, c.w * 0.85, 0.38, 14), mistMat);
    splash.position.set(c.x - 0.6, c.botY + 0.15, c.z + 0.6);
    wfGroup.add(splash);
    mistRings.push(splash);
  });

  // Flowing river ribbon seamlessly joining the coastal bay
  const riverCurve = getMountainRiverCurve();
  const pts = riverCurve.getSpacedPoints(48);
  const rPos = [];
  const rIdx = [];
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const prev = pts[Math.max(0, i - 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;
    const halfW = 1.65 + (i / (pts.length - 1)) * 1.4;
    const elev = Math.max(WATER_Y + 0.08, getTerrainHeight(p.x, p.z) + 0.42);
    rPos.push(p.x + nx * halfW, elev, p.z + nz * halfW, p.x - nx * halfW, elev, p.z - nz * halfW);
    if (i < pts.length - 1) {
      const a = i * 2;
      rIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  rGeo.setIndex(rIdx);
  rGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(rGeo, riverMat);
  wfGroup.add(riverMesh);

  // Subtle translucent mountain cloud collars on tallest summit (#591)
  const collarMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  [
    [-64, 29, -31, 5.8],
    [-51, 31, -35, 5.0],
    [-56, 33, -25, 4.4],
  ].forEach(([cx, cy, cz, cr]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 8), collarMat);
    puff.scale.set(1.6, 0.32, 1.3);
    puff.position.set(cx, cy, cz);
    wfGroup.add(puff);
  });

  scene.add(wfGroup);
  return { waterfallTex, mistRings, collarMat };
}

/**
 * Reference #592 Coastal Beaches (Cabanas, Lifeguard Tower, Volleyball Court, Surfboards, Kayaks & Umbrellas)
 * Placed continuously directly onto the island's sandy coastlines without artificial diorama borders.
 */
function addCoastalPiersAndBeachResorts(scene, textures, islandTex) {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#a37b52',
    map: textures?.woodMap || islandTex?.boardwalkMap || null,
    bumpMap: textures?.woodBump || null,
    bumpScale: 0.06,
    roughness: 0.84,
  });
  const teakMat = new THREE.MeshStandardMaterial({ color: '#8f653e', roughness: 0.78 });
  const pilingMat = new THREE.MeshStandardMaterial({ color: '#4f3a26', roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#918d82',
    map: textures?.sidewalkMap || null,
    bumpMap: textures?.rockBump || null,
    bumpScale: 0.12,
    roughness: 0.92,
  });
  const canvasMat = new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.85, side: THREE.DoubleSide });
  const thatchMat = new THREE.MeshStandardMaterial({ color: '#c4a66a', roughness: 0.95 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#e03e3e', roughness: 0.5 });

  // 1. Wooden Beach Piers + Mooring Bollards (#592 / #586)
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.7, 7);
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

        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.38, 7), pilingMat);
        bollard.position.set(px, 0.32, pz);
        g.add(bollard);
      }
    }
    scene.add(g);
  });

  // 2. Lifeguard Towers + Surfboard Racks + Volleyball Court (#592 Sample 3) placed seamlessly on South & West Beaches
  [
    { x: -17.0, z: 63.5, rot: -0.18 },
    { x: -69.5, z: 39.5, rot: 0.78 },
  ].forEach((lg) => {
    const ly = Math.max(WATER_Y + 0.45, getTerrainHeight(lg.x, lg.z));
    const g = new THREE.Group();
    g.position.set(lg.x, ly, lg.z);
    g.rotation.y = lg.rot;

    // 4 stilted legs + elevated booth + red flag + lifebuoy
    for (const lx of [-0.65, 0.65]) {
      for (const lz of [-0.65, 0.65]) {
        const leg = new THREE.Mesh(unitBox, teakMat);
        leg.scale.set(0.12, 1.65, 0.12);
        leg.position.set(lx, 0.82, lz);
        leg.castShadow = true;
        g.add(leg);
      }
    }
    const booth = new THREE.Mesh(unitBox, canvasMat);
    booth.scale.set(1.5, 1.35, 1.5);
    booth.position.y = 2.3;
    booth.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.6, 4), stoneMat);
    roof.position.y = 3.25;
    roof.rotation.y = Math.PI / 4;
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), stoneMat);
    flagPole.position.set(0.7, 3.4, 0.7);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.04), redMat);
    flag.position.set(0.96, 3.78, 0.7);
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 6, 14), redMat);
    buoy.position.set(0, 1.9, 0.78);
    g.add(booth, roof, flagPole, flag, buoy);

    // Surfboard rack alongside tower
    const surfColors = ['#f94144', '#f8961e', '#43aa8b', '#277da1'];
    surfColors.forEach((sc, idx) => {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 1.45, 0.06),
        new THREE.MeshStandardMaterial({ color: sc, roughness: 0.35 })
      );
      board.position.set(1.65 + idx * 0.38, 0.75, 0.1);
      board.rotation.x = -0.18;
      board.castShadow = true;
      g.add(board);
    });

    // Volleyball net posts & mesh net next to Lifeguard post
    const vPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 6), teakMat);
    vPostL.position.set(-3.2, 0.9, 1.2);
    const vPostR = vPostL.clone();
    vPostR.position.set(-6.6, 0.9, 1.2);
    const vNet = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.65),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    vNet.position.set(-4.9, 1.38, 1.2);
    g.add(vPostL, vPostR, vNet);

    scene.add(g);
  });

  // 3. Luxury Draped Beachfront Cabanas & Kayaks (#592 Samples 2 & 4)
  [
    { x: -5.5, z: 65.5, rot: -0.08 },
    { x: -49.0, z: 59.5, rot: 0.62 },
    { x: 24.0, z: 62.5, rot: -0.25 },
    { x: 80.5, z: -11.5, rot: -0.55 },
  ].forEach((cb) => {
    const cy = Math.max(WATER_Y + 0.42, getTerrainHeight(cb.x, cb.z));
    const g = new THREE.Group();
    g.position.set(cb.x, cy, cb.z);
    g.rotation.y = cb.rot;

    const base = new THREE.Mesh(unitBox, woodMat);
    base.scale.set(2.5, 0.22, 2.2);
    base.position.y = 0.12;
    g.add(base);
    for (const cx of [-1.1, 1.1]) {
      for (const cz of [-0.95, 0.95]) {
        const post = new THREE.Mesh(unitBox, teakMat);
        post.scale.set(0.11, 1.75, 0.11);
        post.position.set(cx, 1.0, cz);
        post.castShadow = true;
        g.add(post);
      }
    }
    const canopy = new THREE.Mesh(unitBox, canvasMat);
    canopy.scale.set(2.6, 0.12, 2.3);
    canopy.position.y = 1.9;
    canopy.castShadow = true;
    const cushion = new THREE.Mesh(unitBox, canvasMat);
    cushion.scale.set(2.1, 0.25, 1.8);
    cushion.position.y = 0.35;
    g.add(canopy, cushion);

    // Colorful beach kayaks pulled onto the shoreline nearby
    const k1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.1, 8), new THREE.MeshStandardMaterial({ color: '#f9a826', roughness: 0.38 }));
    k1.rotation.z = Math.PI / 2;
    k1.rotation.y = 0.45;
    k1.scale.set(0.55, 1, 1.2);
    k1.position.set(2.8, 0.18, 1.8);
    const k2 = k1.clone();
    k2.material = new THREE.MeshStandardMaterial({ color: '#2ea8d8', roughness: 0.38 });
    k2.position.set(3.4, 0.18, 2.35);
    g.add(k1, k2);

    scene.add(g);
  });

  // 4. SE Harbor Stone Breakwater Jetty + Coastal Beacon Lighthouse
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

  const lhGroup = new THREE.Group();
  lhGroup.position.set(92, WATER_Y + 1.25, 62);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.1, 1.2, 12), stoneMat);
  lhBase.position.y = 0.6;
  lhGroup.add(lhBase);
  ['#f8f4ea', '#dc4640', '#f8f4ea', '#dc4640'].forEach((col, i) => {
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
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 12), redMat);
  lhCap.position.y = 8.6;
  lhGroup.add(lantern, lhCap);
  scene.add(lhGroup);

  // 5. Instanced Beach Umbrellas + Sunbed Loungers (#592 Sample 1)
  const umbrellaSpots = [];
  for (let angle = -0.2; angle <= Math.PI * 1.08; angle += 0.11) {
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
        umbrellaSpots.push({ x: bx, y: by, z: bz, rot: -a + Math.PI / 2 });
      }
    }
  }
  [
    [79, -15], [82, -13], [80, -10], [83, -7], [78, -5],
  ].forEach(([bx, bz]) => {
    const by = getTerrainHeight(bx, bz);
    if (by > WATER_Y + 0.35) umbrellaSpots.push({ x: bx, y: by, z: bz, rot: 0.4 });
  });

  if (umbrellaSpots.length > 0) {
    const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), stoneMat, umbrellaSpots.length);
    const canopyInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.92, 0.45, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }), umbrellaSpots.length);
    const bedInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.16, 1.42), teakMat, umbrellaSpots.length * 2);
    const towelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.08, 1.22), canvasMat, umbrellaSpots.length * 2);

    const colors = ['#f15b6c', '#3dc1d3', '#f7b731', '#ff793f', '#706fd3', '#33d9b2'];
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    let bIdx = 0;

    umbrellaSpots.forEach((spot, idx) => {
      dummy.position.set(spot.x, spot.y + 0.65, spot.z);
      dummy.rotation.set(0, spot.rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(spot.x, spot.y + 1.32, spot.z);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
      canopyInst.setColorAt(idx, tmpCol.set(colors[idx % colors.length]));

      // Pair of coastal sunbeds tucked beneath each umbrella (#592 Sample 1)
      const ca = Math.cos(spot.rot);
      const sa = Math.sin(spot.rot);
      for (const side of [-0.46, 0.46]) {
        dummy.position.set(spot.x + ca * side, spot.y + 0.14, spot.z - sa * side);
        dummy.rotation.set(0, spot.rot, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bedInst.setMatrixAt(bIdx, dummy.matrix);

        dummy.position.set(spot.x + ca * side, spot.y + 0.24, spot.z - sa * side);
        dummy.updateMatrix();
        towelInst.setMatrixAt(bIdx, dummy.matrix);
        bIdx += 1;
      }
    });
    [poleInst, canopyInst, bedInst, towelInst].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    canopyInst.castShadow = true;
    scene.add(poleInst, canopyInst, bedInst, towelInst);
  }

  // 6. Instanced Coastal Boulders along NW rocky headlands & river gorge mouth
  const boulders = [];
  for (let i = 0; i < 95; i += 1) {
    const a = -3.0 + (i / 95) * 2.0;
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
      color: '#888378',
      bumpMap: textures?.rockBump || null,
      bumpScale: 0.16,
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

  const terrainMesh = buildSculptedTerrain(scene, textures);
  const wfSys = addAlpineWaterfallsAndRiver(scene, islandTex);
  addCoastalPiersAndBeachResorts(scene, textures, islandTex);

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
      wfSys.waterfallTex.offset.y = -elapsed * 1.45;
      wfSys.collarMat.opacity = night ? 0.04 : 0.22;
      wfSys.mistRings.forEach((m, idx) => {
        const s = 0.92 + Math.sin(elapsed * 4.2 + idx) * 0.12;
        m.scale.set(s, 1, s);
      });
      for (let i = 0; i < clouds.length; i += 1) {
        const puff = clouds[i];
        puff.position.x += puff.userData.speed * delta;
        if (puff.position.x > 145) puff.position.x = -145;
      }
    },
  };
}
